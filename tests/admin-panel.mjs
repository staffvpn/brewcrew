// Панель игроков и переключатель игры: выдачи, отмены, журнал, режимы. База — SQLite в памяти.
import assert from 'node:assert/strict';
import { collectDiagnostics, diagnostics } from '../functions/_player-diagnostics.js';
import { opsFor } from '../functions/_admin.js';
import { DatabaseSync } from 'node:sqlite';
import { act, undo, journal, validate, search, card, count } from '../functions/_players.js';
import { ensureCfg, getVariant, setVariant, variantFor } from '../functions/_cfg.js';

const sql = new DatabaseSync(':memory:');
function stmt(q) { // минимальная замена D1 поверх SQLite
  let binds = [];
  return {
    bind(...b) { binds = b; return this; },
    async run() { const r = sql.prepare(q).run(...binds); return { meta: { changes: Number(r.changes), last_row_id: Number(r.lastInsertRowid) } }; },
    async first() { return sql.prepare(q).get(...binds) || null; },
    async all() { return { results: sql.prepare(q).all(...binds) }; },
  };
}
const DB = { prepare: stmt, async batch(list) { const out = []; for (const s of list) out.push(await s.run()); return out; } };
const env = { DB };
sql.exec(`CREATE TABLE players (tg_id INTEGER PRIMARY KEY, username TEXT, first_name TEXT, created_at INTEGER NOT NULL DEFAULT 1, last_seen INTEGER NOT NULL DEFAULT 1, sessions INTEGER DEFAULT 1, cafe TEXT, city TEXT, level INTEGER DEFAULT 1, money REAL DEFAULT 0, earned REAL DEFAULT 0, rooms INTEGER DEFAULT 1, franchises INTEGER DEFAULT 0, banned INTEGER DEFAULT 0, referrer INTEGER, play_seconds INTEGER DEFAULT 0, bankrupt INTEGER DEFAULT 0);
CREATE TABLE cache (key TEXT PRIMARY KEY, val TEXT, at INTEGER);
CREATE TABLE cash_ledger (id INTEGER PRIMARY KEY, tg_id INTEGER, day INTEGER, delta REAL, at INTEGER, search TEXT);
CREATE TABLE purchases (charge_id TEXT PRIMARY KEY, tg_id INTEGER NOT NULL, item TEXT NOT NULL, stars INTEGER NOT NULL, created_at INTEGER NOT NULL, expires_at INTEGER, refunded INTEGER DEFAULT 0, gift_from INTEGER);
CREATE TABLE admin_ops (id INTEGER PRIMARY KEY AUTOINCREMENT, tg_id INTEGER NOT NULL, op TEXT NOT NULL, amount REAL, text TEXT, created_at INTEGER NOT NULL, applied_at INTEGER, by_admin INTEGER);
CREATE TABLE bc2_badges (id INTEGER PRIMARY KEY AUTOINCREMENT, tg_id INTEGER NOT NULL, name TEXT NOT NULL, at INTEGER);
INSERT INTO players (tg_id, first_name, cafe, level) VALUES (1,'Анна','Пенка',5),(2,'Борис','Зерно',9),(3,'Вера','Без молока',2),(4,'Бан','X',1);
UPDATE players SET banned = 1 WHERE tg_id = 4;
INSERT INTO purchases VALUES ('real_1', 1, 'int_loft', 150, 1, NULL, 0, NULL);`);
await ensureCfg(env);
const ops = (id, op) => sql.prepare('SELECT * FROM admin_ops WHERE tg_id = ? AND op = ?').all(id, op);
const bought = (id, item) => sql.prepare('SELECT * FROM purchases WHERE tg_id = ? AND item = ?').get(id, item);

// проверка входных данных
for (const bad of [{ kind: 'nope' }, { kind: 'money_give', scope: 'one', id: 1, amount: 0 }, { kind: 'money_give', scope: 'one', id: 1, amount: 2e9 }, { kind: 'money_give', scope: 'one', id: 1, amount: 1.5 },
  { kind: 'money_give', scope: 'one' }, { kind: 'level', scope: 'one', id: 1, amount: 61 }, { kind: 'badge', scope: 'one', id: 1, text: ' ' }, { kind: 'item_give', scope: 'one', id: 1, item: 'zzz' },
  { kind: 'badge', scope: 'all', text: 'x' }, { kind: 'item_take', scope: 'all', item: 'int_loft', confirm: 'ВСЕМ' }]) assert.ok(validate(bad).error, 'должно быть отклонено: ' + JSON.stringify(bad));
assert.ok(!validate({ kind: 'money_set', scope: 'one', id: 1, amount: 0 }).error, 'баланс можно выставить в 0');
assert.deepEqual(validate({ kind: 'level', scope: 'list', ids: '1 2,2 x -3 3', amount: 7 }).ids, [1, 2, 3], 'список ID очищается');

// деньги: выдача, отмена до применения и после
const g = validate({ kind: 'money_give', scope: 'one', id: 1, amount: 500, text: 'Премия' });
let r = await act(env, 9, g); assert.equal(r.n, 1);
assert.equal(ops(1, 'give')[0].amount, 500);
r = await undo(env, 9, r.id); assert.ok(r.ok); assert.equal(ops(1, 'give').length, 0, 'неприменённая операция удалена');
r = await act(env, 9, g); sql.exec("UPDATE admin_ops SET applied_at = 1 WHERE op = 'give'");
const u = await undo(env, 9, r.id); assert.ok(u.ok); assert.equal(ops(1, 'take')[0].amount, 500, 'для применённой создана компенсация');
assert.equal((await undo(env, 9, r.id)).ok, false, 'повторная отмена запрещена');

// предметы: выдача, отзыв, возврат; купленное не трогается
r = await act(env, 9, validate({ kind: 'item_give', scope: 'one', id: 2, item: 'int_loft' }));
const row = bought(2, 'int_loft'); assert.ok(/^adm\d+_int_loft_2$/.test(row.charge_id), 'код платежа без «.0»: ' + row.charge_id);
assert.equal(ops(2, 'ent').length, 1);
const logId = r.id; r = await undo(env, 9, logId); assert.ok(r.ok); assert.equal(bought(2, 'int_loft').refunded, 1, 'выдача отменена');
assert.equal(bought(1, 'int_loft').refunded, 0, 'покупка за Stars не затронута');
r = await act(env, 9, validate({ kind: 'item_take', scope: 'one', id: 1, item: 'int_loft' })); assert.equal(r.ok, false, 'купленное забрать нельзя');
await act(env, 9, validate({ kind: 'item_give', scope: 'one', id: 3, item: 'sub_owner' }));
const sub = bought(3, 'sub_owner'); assert.ok(sub.expires_at > Date.now() + 29 * 864e5, 'подписка на 30 дней');
r = await act(env, 9, validate({ kind: 'item_take', scope: 'list', ids: [3], item: 'sub_owner' })); assert.equal(r.n, 1); assert.equal(bought(3, 'sub_owner').refunded, 1);
r = await undo(env, 9, r.id); assert.ok(r.ok); assert.equal(bought(3, 'sub_owner').refunded, 0, 'отмена изъятия возвращает');

// массовое: бан исключён, подтверждение обязательно, число получателей
assert.equal(await count(env, 'all', []), 3);
r = await act(env, 9, validate({ kind: 'badge', scope: 'all', text: 'Тест', confirm: 'ВСЕМ' })); assert.equal(r.n, 3);
assert.equal(ops(4, 'badge').length, 0, 'заблокированный не получает');
r = await act(env, 9, validate({ kind: 'level', scope: 'list', ids: [1, 2, 777], amount: 12 })); assert.equal(r.n, 2, 'несуществующие игроки пропускаются');

// журнал и поиск
const log = await journal(env, 50); assert.ok(log.length >= 7 && log[0].title);
assert.ok(log.find(l => l.kind === 'badge' && !l.canUndo), 'значок отменить нельзя');
assert.deepEqual((await search(env, 'пенк')).map(p => p.tg_id), [1], 'поиск по кофейне без учёта регистра');
assert.equal((await card(env, 1)).purchases.length, 1);
assert.equal(await card(env, 99), null);

// переключатель
let v = await getVariant(env); assert.deepEqual([v.mode, v.testers], ['main', []]);
assert.equal(variantFor(v, 1), 'main');
await setVariant(env, 9, 'testers', [1, 'x', -2.5, 5]); v = await getVariant(env);
assert.deepEqual(v.testers, [1, 5]); assert.equal(variantFor(v, 1), 'bc2'); assert.equal(variantFor(v, 2), 'main'); assert.equal(variantFor(v, NaN), 'main');
await setVariant(env, 9, 'all'); v = await getVariant(env); assert.equal(variantFor(v, 2), 'bc2'); assert.deepEqual(v.testers, [1, 5], 'список тестеров сохраняется');
await setVariant(env, 9, 'main'); assert.equal(variantFor(await getVariant(env), 1), 'main');
const command={kind:'staff_give',scope:'one',id:1,variant:'bc2',role:'Повар',sex:'f',level:27,legendary:true,name:'Ира'};
assert.ok(validate({...command,scope:'all',confirm:'ВСЕМ'}).error);
assert.ok(validate({...command,level:51}).error);
assert.ok(validate({...command,role:'неизвестно'}).error);
assert.ok(validate({...command,kind:'staff_edit'}).error);
assert.ok(validate({...command,kind:'staff_remove',staffId:'custom-123'}).p.target);
assert.equal((await act(env,9,validate(command))).n,1);
assert.ok(!(await opsFor(env,1,2)).some(o=>o.op==='custom_staff'));
assert.ok(!(await opsFor(env,1,4,'main')).some(o=>o.op==='custom_staff'));
const op=(await opsFor(env,1,4,'bc2')).find(o=>o.op==='custom_staff');
assert.deepEqual(JSON.parse(op.text),{variant:'bc2',target:'',role:'Повар',sex:'f',level:27,legendary:true,name:'Ира',kind:'staff_give'});
const now=Date.now(), event={id:'a14b3262-29a4-4f4b-94ee-c044741fb340',type:'departure',day:63,at:now,detail:'Ира · Бариста · устала'};
const stats={adminProtocol:4,variant:'main',diagnostics:[event],team:[{id:'s1',name:'Ира',role:'Бариста',sex:'f',level:8,legendary:false}]};
assert.deepEqual(await collectDiagnostics(env,1,stats,now),[event.id]);
await collectDiagnostics(env,1,stats,now+1);
const result=await diagnostics(env,1);
assert.equal(result.events.length,1);
assert.equal(result.events[0].detail,event.detail);
assert.equal(result.teams[0].staff[0].role,'Бариста');
assert.equal((await diagnostics(env,2)).events.length,0);
console.log('admin-panel: staff validation, variant-specific queue, private deduplicated diagnostics and existing admin functions passed');
