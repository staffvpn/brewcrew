// Панель игроков: поиск, карточка, выдачи, журнал и отмена. Работает через те же очереди, что и админка в боте:
// состояние игры лежит на устройстве, поэтому деньги и уровни ставятся в admin_ops, а предметы — строкой в purchases + операция «ent».
import { staffChange } from './_player-diagnostics.js';
import { SHOP } from './_lib.js';
import { cafeNameExpr, cafeNameQuery } from './_cafe-public.js';

const ACTIVE = 'COALESCE(banned,0) = 0';
export const MONEY_LEGS = ['Зачисление от инвестора', 'Отправили шейхи', 'Возврат НДС', 'Наследство двоюродной тёти', 'Компенсация от поставщика'];
const SPECIAL = { sub_owner: { title: 'Подписка владельца (30 дней)', days: 30 }, pass: { title: 'Сезонный пропуск' } };
const MAX_LIST = 200;
const int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const ph = n => Array(n).fill('?').join(',');

export function grantable() {
  const out = Object.entries(SHOP).filter(([id, p]) => !p.cash && !p.archived && !p.dynamicPrice && !SPECIAL[id] && id !== 'pass15').map(([id, p]) => ({ id, title: p.title || id, category: p.category || '', currency: p.currency || 'XTR', only_main: /^(skin_|lux_)/.test(id) }));
  return [...Object.entries(SPECIAL).filter(([id]) => SHOP[id]).map(([id, s]) => ({ id, title: s.title, category: 'special', currency: 'XTR', only_main: false })), ...out];
}

const cols = 'tg_id, username, first_name, cafe, city, level, money, earned, rooms, franchises, last_seen, created_at, sessions, banned';
export async function search(env, q) {
  q = String(q || '').trim().replace(/^@/, '').slice(0, 60);
  if (!q) return ((await env.DB.prepare(`SELECT ${cols} FROM players ORDER BY last_seen DESC LIMIT 30`).all()).results) || [];
  if (/^\d{3,15}$/.test(q)) { const r = await env.DB.prepare(`SELECT ${cols} FROM players WHERE tg_id = ?1`).bind(Number(q)).first(); if (r) return [r]; }
  const term = '%' + cafeNameQuery(q) + '%';
  return ((await env.DB.prepare(`SELECT ${cols} FROM players p WHERE ${cafeNameExpr('p.cafe')} LIKE ?1 ESCAPE '\\' OR ${cafeNameExpr('p.first_name')} LIKE ?1 ESCAPE '\\' OR lower(p.username) LIKE ?1 ESCAPE '\\' ORDER BY p.last_seen DESC LIMIT 30`).bind(term).all()).results) || [];
}

export async function card(env, id) {
  const p = await env.DB.prepare(`SELECT ${cols}, referrer, play_seconds, bankrupt FROM players WHERE tg_id = ?1`).bind(id).first();
  if (!p) return null;
  const [pur, pend, ops, badges] = await Promise.all([
    env.DB.prepare('SELECT charge_id, item, stars, created_at, expires_at, refunded, gift_from FROM purchases WHERE tg_id = ?1 ORDER BY created_at DESC LIMIT 40').bind(id).all(),
    env.DB.prepare('SELECT COUNT(*) n FROM admin_ops WHERE tg_id = ?1 AND applied_at IS NULL').bind(id).first(),
    env.DB.prepare('SELECT id, op, amount, text, created_at, applied_at, by_admin FROM admin_ops WHERE tg_id = ?1 ORDER BY id DESC LIMIT 15').bind(id).all(),
    env.DB.prepare('SELECT id, name, at FROM bc2_badges WHERE tg_id = ?1 ORDER BY id DESC LIMIT 20').bind(id).all().catch(() => ({ results: [] })),
  ]);
  const purchases = (pur.results || []).map(r => ({ ...r, title: (SHOP[r.item] && SHOP[r.item].title) || r.item, admin: /^adm/.test(r.charge_id) }));
  return { player: p, purchases, pending: (pend && pend.n) || 0, ops: ops.results || [], badges: badges.results || [] };
}

function target(scope, ids) {
  if (scope === 'all') return { where: ACTIVE, binds: [], label: 'все активные игроки' };
  return { where: `tg_id IN (${ph(ids.length)})`, binds: ids, label: ids.length + ' игр.' };
}
export function parseTargets(body) {
  const scope = body.scope === 'all' ? 'all' : body.scope === 'list' ? 'list' : 'one';
  if (scope === 'all') return { scope, ids: [] };
  const raw = scope === 'one' ? [body.id] : Array.isArray(body.ids) ? body.ids : String(body.ids || '').split(/[\s,;]+/);
  const ids = [...new Set(raw.map(Number).filter(n => Number.isSafeInteger(n) && n > 0))].slice(0, MAX_LIST);
  return { scope, ids };
}
export async function count(env, scope, ids) {
  const t = target(scope, ids);
  return ((await env.DB.prepare(`SELECT COUNT(*) n FROM players WHERE ${t.where}`).bind(...t.binds).first()) || {}).n || 0;
}

const KINDS = {
  money_give: { op: 'give', title: 'Начислить деньги' }, money_take: { op: 'take', title: 'Списать деньги' }, money_set: { op: 'set', title: 'Установить баланс' },
  level: { op: 'level', title: 'Выдать уровень' }, badge: { op: 'badge', title: 'Выдать значок' }, msg: { op: 'msg', title: 'Сообщение в игре' },
  staff_give: {op:'custom_staff',title:'Выдать сотрудника'}, staff_edit: {op:'custom_staff',title:'Изменить сотрудника'}, staff_remove: {op:'custom_staff',title:'Убрать сотрудника'},
  item_give: { title: 'Выдать предмет' }, item_take: { title: 'Забрать выданный предмет' },
};
export const KIND_TITLES = Object.fromEntries(Object.entries(KINDS).map(([k, v]) => [k, v.title]));

export function validate(body) {
  const k = KINDS[body.kind]; if (!k) return { error: 'Неизвестное действие' };
  const { scope, ids } = parseTargets(body);
  if (scope !== 'all' && !ids.length) return { error: 'Не выбран ни один игрок' };
  if (scope === 'all' && body.kind === 'item_take') return { error: 'Забирать предметы можно только у выбранных игроков' };
  if (scope === 'all' && body.confirm !== 'ВСЕМ') return { error: 'Для действия «всем» нужно подтверждение' };
  const p = {};
  if(body.kind.startsWith('staff_')){
    const employee=staffChange(body);
    if(scope!=='one'||!employee)return {error:'Выберите одного игрока и верно заполните данные сотрудника.'};
    return {scope,ids,p:{...employee,kind:body.kind},kind:body.kind};
  }
  if (body.kind.startsWith('money_')) {
    const a = Number(body.amount); if (!int(a, body.kind === 'money_set' ? 0 : 1, 1e9)) return { error: 'Сумма: целое число от ' + (body.kind === 'money_set' ? 0 : 1) + ' до 1 000 000 000' };
    p.amount = a; p.text = String(body.text || '').trim().slice(0, 60) || null;
  } else if (body.kind === 'level') { const a = Number(body.amount); if (!int(a, 1, 60)) return { error: 'Уровень: от 1 до 60' }; p.amount = a; p.text = null; }
  else if (body.kind === 'badge') { const t = String(body.text || '').trim().slice(0, 40); if (!t) return { error: 'Нужно название значка' }; p.amount = null; p.text = t; }
  else if (body.kind === 'msg') { const t = String(body.text || '').trim().slice(0, 500); if (!t) return { error: 'Нужен текст сообщения' }; p.amount = null; p.text = t; }
  else { const item = String(body.item || ''); if (!Object.hasOwn(SHOP,item) || SHOP[item].cash || SHOP[item].archived || SHOP[item].dynamicPrice || item === 'pass15') return { error: 'Такого предмета нет' }; p.item = item; }
  return { scope, ids, p, kind: body.kind };
}

export async function act(env, by, v) {
  const now = Date.now(), t = target(v.scope, v.ids);
  const log = await env.DB.prepare('INSERT INTO admin_log (by_id, kind, scope, targets, params, n, at) VALUES (?1, ?2, ?3, ?4, ?5, 0, ?6)')
    .bind(by, v.kind, v.scope, v.scope === 'all' ? null : JSON.stringify(v.ids), JSON.stringify(v.p), now).run();
  const logId = log.meta && log.meta.last_row_id;
  let n = 0;
  if (v.kind === 'item_give') {
    const exp = SPECIAL[v.p.item] && SPECIAL[v.p.item].days ? now + SPECIAL[v.p.item].days * 86400000 : null;
    const [r] = await env.DB.batch([
      env.DB.prepare(`INSERT OR IGNORE INTO purchases (charge_id, tg_id, item, stars, created_at, expires_at) SELECT 'adm' || ? || '_' || ? || '_' || tg_id, tg_id, ?, 0, ?, ? FROM players WHERE ${t.where}`).bind(String(logId), v.p.item, v.p.item, now, exp, ...t.binds),
      env.DB.prepare(`INSERT INTO admin_ops (tg_id, op, amount, text, created_at, by_admin) SELECT tg_id, 'ent', NULL, NULL, ?, ? FROM players WHERE ${t.where}`).bind(now, by, ...t.binds),
    ]);
    n = (r.meta && r.meta.changes) || 0;
  } else if (v.kind === 'item_take') {
    const [r] = await env.DB.batch([
      env.DB.prepare(`UPDATE purchases SET refunded = 1 WHERE refunded = 0 AND item = ? AND (charge_id LIKE 'adm%') AND tg_id IN (${ph(v.ids.length)})`).bind(v.p.item, ...v.ids),
      env.DB.prepare(`INSERT INTO admin_ops (tg_id, op, amount, text, created_at, by_admin) SELECT tg_id, 'ent', NULL, NULL, ?, ? FROM players WHERE ${t.where}`).bind(now, by, ...t.binds),
    ]);
    n = (r.meta && r.meta.changes) || 0;
    if (!n) { await env.DB.prepare('DELETE FROM admin_log WHERE id = ?1').bind(logId).run(); await env.DB.prepare("DELETE FROM admin_ops WHERE created_at = ?1 AND by_admin = ?2 AND op = 'ent' AND applied_at IS NULL").bind(now, by).run(); return { ok: false, error: 'У выбранных игроков нет таких предметов, выданных администрацией. Купленное за Stars забрать нельзя.' }; }
  } else {
    const text = v.kind === 'money_give' && !v.p.text ? MONEY_LEGS[Math.floor(Math.random() * MONEY_LEGS.length)] : v.kind.startsWith('staff_') ? JSON.stringify(v.p) : v.p.text;
    const [r] = await env.DB.batch([env.DB.prepare(`INSERT INTO admin_ops (tg_id, op, amount, text, created_at, by_admin) SELECT tg_id, ?, ?, ?, ?, ? FROM players WHERE ${t.where}`).bind(KINDS[v.kind].op, v.p.amount??null, text, now, by, ...t.binds)]);
    n = (r.meta && r.meta.changes) || 0;
  }
  await env.DB.prepare('UPDATE admin_log SET n = ?1 WHERE id = ?2').bind(n, logId).run();
  return { ok: true, id: logId, n };
}

export async function journal(env, limit = 40) {
  const rows = ((await env.DB.prepare("SELECT id, by_id, kind, scope, targets, params, n, at, undone_at FROM admin_log ORDER BY id DESC LIMIT ?1").bind(Math.min(100, limit)).all()).results) || [];
  return rows.map(r => {
    let p = {}; try { p = JSON.parse(r.params || '{}'); } catch {}
    const ids = r.targets ? JSON.parse(r.targets) : null;
    return { id: r.id, by: r.by_id, kind: r.kind, title: KIND_TITLES[r.kind] || (r.kind === 'variant' ? 'Переключение игры' : r.kind), scope: r.scope, ids: ids && ids.slice(0, 8), idsTotal: ids ? ids.length : null,
      item: p.item || null, amount: p.amount ?? null, text: p.text || (r.kind.startsWith('staff_')?[p.name||p.target,p.role,p.sex==='f'?'женский':'мужской',p.level?'ур. '+p.level:null,p.legendary?'легендарный':null,p.variant].filter(Boolean).join(' · '):null), mode: p.mode || null, n: r.n, at: r.at, undone: !!r.undone_at, canUndo: !r.undone_at && ['money_give', 'money_take', 'item_give', 'item_take'].includes(r.kind) };
  });
}

export async function undo(env, by, logId) {
  const r = await env.DB.prepare('SELECT * FROM admin_log WHERE id = ?1').bind(logId).first();
  if (!r) return { ok: false, error: 'Записи нет' };
  if (r.undone_at) return { ok: false, error: 'Уже отменено' };
  const p = JSON.parse(r.params || '{}'), ids = r.targets ? JSON.parse(r.targets) : null, now = Date.now();
  const inList = ids ? ` AND tg_id IN (${ph(ids.length)})` : '', lb = ids || [];
  let n = 0;
  if (r.kind === 'money_give' || r.kind === 'money_take') {
    const op = r.kind === 'money_give' ? 'give' : 'take', back = r.kind === 'money_give' ? 'take' : 'give';
    const [d, i] = await env.DB.batch([
      env.DB.prepare(`DELETE FROM admin_ops WHERE by_admin = ? AND created_at = ? AND op = ? AND applied_at IS NULL${inList}`).bind(r.by_id, r.at, op, ...lb),
      env.DB.prepare(`INSERT INTO admin_ops (tg_id, op, amount, text, created_at, by_admin) SELECT tg_id, ?, amount, ?, ?, ? FROM admin_ops WHERE by_admin = ? AND created_at = ? AND op = ? AND applied_at IS NOT NULL${inList}`).bind(back, r.kind === 'money_give' ? 'Отмена начисления администрацией' : 'Возврат списанного администрацией', now, by, r.by_id, r.at, op, ...lb),
    ]);
    n = ((d.meta && d.meta.changes) || 0) + ((i.meta && i.meta.changes) || 0);
  } else if (r.kind === 'item_give') {
    const like = 'adm' + r.id + '\\_%';
    const u = await env.DB.prepare("UPDATE purchases SET refunded = 1 WHERE charge_id LIKE ?1 ESCAPE '\\' AND refunded = 0").bind(like).run();
    n = (u.meta && u.meta.changes) || 0;
    await env.DB.prepare("INSERT INTO admin_ops (tg_id, op, amount, text, created_at, by_admin) SELECT DISTINCT tg_id, 'ent', NULL, NULL, ?1, ?2 FROM purchases WHERE charge_id LIKE ?3 ESCAPE '\\'").bind(now, by, like).run();
  } else if (r.kind === 'item_take') {
    const [u] = await env.DB.batch([env.DB.prepare(`UPDATE purchases SET refunded = 0 WHERE refunded = 1 AND item = ? AND charge_id LIKE 'adm%'${inList}`).bind(p.item, ...lb)]);
    n = (u.meta && u.meta.changes) || 0;
    await env.DB.prepare(`INSERT INTO admin_ops (tg_id, op, amount, text, created_at, by_admin) SELECT tg_id, 'ent', NULL, NULL, ?, ? FROM players WHERE 1 = 1${inList}`).bind(now, by, ...lb).run();
  } else return { ok: false, error: 'Это действие отменить нельзя' };
  await env.DB.prepare('UPDATE admin_log SET undone_at = ?1 WHERE id = ?2').bind(now, r.id).run();
  return { ok: true, n };
}
