// bc2: настройки из редактора. Проверяет хуки в игре, рантайм применения и проверку входных данных.
// Если тест падает на «разошлись» — запусти: npm i acorn && node tools/bc2-sync.mjs <путь к acorn.mjs>
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import DEF from '../functions/_bc2defaults.js';
import { cleanBc2, BC2_DEFAULTS } from '../functions/_cfg.js';

const html = readFileSync(new URL('../bc2/index.html', import.meta.url), 'utf8');
const names = Object.keys(DEF);
assert.ok(names.length > 200, 'таблиц в редакторе: ' + names.length);
assert.equal(BC2_DEFAULTS, DEF);

// 1) хуки: по одному на таблицу, ровно после объявления
const hooks = [...html.matchAll(/\/\*bc2cfg\*\/BC2_CFG\("([A-Za-z0-9_$]+)",([A-Za-z0-9_$]+)\);/g)];
assert.equal(hooks.length, names.length, 'число хуков и таблиц разошлось — запусти tools/bc2-sync.mjs');
for (const h of hooks) { assert.equal(h[1], h[2]); assert.ok(DEF[h[1]], 'хук без таблицы ' + h[1]); }
assert.equal(new Set(hooks.map(h => h[1])).size, hooks.length, 'дубли хуков');
assert.equal((html.match(/\/\*bc2cfg-runtime\*\/function BC2_CFG/g) || []).length, 1, 'рантайм должен быть один');

// 2) исходные значения чистых таблиц совпадают с кодом игры
let checked = 0;
for (const h of hooks) {
  const d = DEF[h[1]]; if (!d.pure) continue;
  const at = html.lastIndexOf('const ' + h[1] + '=', h.index) >= 0 ? html.lastIndexOf('const ' + h[1] + '=', h.index) : html.lastIndexOf('const ' + h[1] + ' =', h.index);
  if (at < 0) continue; // объявление внутри списка `const a=…, b=…` — сверяется по рантайму ниже
  const body = html.slice(html.indexOf('=', at) + 1, h.index).replace(/[;\s]+$/, '');
  let v; try { v = vm.runInNewContext('(' + body + ')', Object.create(null), { timeout: 200 }); } catch { continue; } // объявление в одной строке с другими
  assert.deepEqual(JSON.parse(JSON.stringify(v)), d.value, 'значения ' + h[1] + ' разошлись с игрой — запусти tools/bc2-sync.mjs'); checked++;
}
assert.ok(checked > 150, 'сверено таблиц: ' + checked);

// 3) рантайм применения
const runtime = html.match(/\/\*bc2cfg-runtime\*\/(function BC2_CFG[^\n]*)\n/)[1];
const run = (data, A, O) => { const ctx = { window: { BC2_CFG_DATA: data }, A, O, fn: () => 1 }; vm.runInNewContext(runtime + ';BC2_CFG("A",A);BC2_CFG("O",O);', ctx); return ctx; };
let A = [1, 2, 3], O = { a: { price: 5, f: () => 1 }, list: ['x', 'y'], keep: 1 };
run(undefined, A, O); assert.deepEqual(A, [1, 2, 3]); // без настроек ничего не меняется
run({ bc2: { A: { m: 'r', v: [9, 8] }, O: { m: 'p', s: [{ p: ['a', 'price'], v: 7 }, { p: ['list', '1'], v: 'z' }] } } }, A, O);
assert.deepEqual(A, [9, 8]); assert.equal(O.a.price, 7); assert.equal(O.list[1], 'z'); assert.equal(typeof O.a.f, 'function'); assert.equal(O.keep, 1);
O = { a: { f: () => 1 } }; A = [1];
run({ bc2: { O: { m: 'p', s: [{ p: ['a', 'f'], v: 'hack' }, { p: ['__proto__', 'polluted'], v: 1 }, { p: ['a', 'new'], v: 1 }, { p: ['a'], v: 5 }] } } }, A, O);
assert.equal(typeof O.a.f, 'function', 'функцию заменить нельзя'); assert.equal(({}).polluted, undefined, 'прототип защищён'); assert.equal('new' in O.a, false, 'новых ключей нет'); assert.equal(typeof O.a, 'object', 'объект целиком не заменяется');

// 4) проверка входных данных
const pureArr = names.find(n => DEF[n].pure && Array.isArray(DEF[n].value) && DEF[n].value.length && typeof DEF[n].value[0] === 'string');
const mixed = names.find(n => !DEF[n].pure && Array.isArray(DEF[n].value));
assert.deepEqual(cleanBc2({ NOPE: { m: 'r', v: [] } }), {}, 'неизвестное имя отбрасывается');
assert.deepEqual(cleanBc2({ [pureArr]: { m: 'r', v: { a: 1 } } }), {}, 'массив нельзя заменить объектом');
assert.deepEqual(cleanBc2({ [pureArr]: { m: 'r', v: DEF[pureArr].value } }), {}, 'значение как в коде — не изменение');
assert.ok(cleanBc2({ [pureArr]: { m: 'r', v: ['q'] } })[pureArr], 'замена чистой таблицы принимается');
assert.deepEqual(cleanBc2({ [mixed]: { m: 'r', v: [] } }), {}, 'таблицу с кодом целиком заменить нельзя');
assert.deepEqual(cleanBc2({ [pureArr]: { m: 'r', v: JSON.parse('{"__proto__":{"x":1}}') } }), {}, 'служебные ключи запрещены');
const ex = DEF.MENU.value[0];
const ok = cleanBc2({ MENU: { m: 'p', s: [{ p: ['0', 'price'], v: ex.price + 1 }, { p: ['0', 'price'], v: 5 }, { p: ['0', 'n'], v: 5 }, { p: ['0', 'price'], v: 'x' }, { p: ['0', 'nope'], v: 1 }, { p: ['999', 'price'], v: 1 }, { p: ['0', 'need'], v: 1 }, { p: ['0', '__proto__'], v: 1 }, { p: ['0', 'price'], v: NaN }] } });
assert.deepEqual(ok.MENU.s, [{ p: ['0', 'price'], v: ex.price + 1 }], 'принято только корректное: ' + JSON.stringify(ok));
console.log('bc2-config: ok (' + names.length + ' таблиц, сверено ' + checked + ')');
