// Настраиваемая версия: опубликованные настройки подмешиваются в SHOP и откатываются назад.
import assert from 'node:assert/strict';
import { SHOP } from '../functions/_lib.js';
import { BASE, applyCfg, cleanShop } from '../functions/_cfg.js';

const game = Object.keys(BASE).find(k => BASE[k].currency === 'GAME');
const star = Object.keys(BASE).find(k => BASE[k].currency !== 'GAME' && BASE[k].stars > 1);
let row = null, reads = 0;
const env = { DB: {
  prepare(sql) { return { first: async () => { reads++; return /FROM cfg_versions/.test(sql) ? row : null; }, run: async () => ({}) }; },
  batch: async () => [],
} };
const realNow = Date.now; let clock = realNow();
const tick = () => { clock += 20000; Date.now = () => clock; return () => { Date.now = realNow; }; };
const run = async () => { const off = tick(); try { await applyCfg(env); } finally { off(); } };

// валидация
assert.deepEqual(cleanShop({ nope: { stars: 5 } }), {}, 'неизвестный товар отбрасывается');
assert.deepEqual(cleanShop({ [star]: { stars: 0 } }), {}, 'звёзд меньше 1 не принимаем');
assert.deepEqual(cleanShop({ [game]: { stars: 77 } }), {}, 'у товара за игровую валюту звёзды не меняем');
assert.deepEqual(cleanShop({ [star]: { gamePrice: 5 } }), {}, 'у товара за звёзды игровая цена не меняется');
assert.deepEqual(cleanShop({ [game]: { gamePrice: BASE[game].gamePrice } }), {}, 'значение как в коде — не изменение');
assert.equal(cleanShop({ [game]: { gamePrice: 1.5 } })[game], undefined, 'нецелая цена отбрасывается');

// применение
row = { id: 1, data: JSON.stringify({ shop: { [game]: { gamePrice: 999, title: 'Тест', archived: true }, [star]: { stars: 7 } } }) };
await run();
assert.equal(SHOP[game].gamePrice, 999); assert.equal(SHOP[game].title, 'Тест'); assert.equal(SHOP[game].archived, true);
assert.equal(SHOP[star].stars, 7);
assert.equal(BASE[game].gamePrice === 999, false, 'снимок исходного каталога не меняется');

// та же версия — повторно не применяем
const before = reads; await run(); assert.equal(reads, before + 1);

// новая версия: прежние правки откатываются, новые применяются
row = { id: 2, data: JSON.stringify({ shop: { [star]: { stars: 9 } } }) };
await run();
assert.equal(SHOP[game].gamePrice, BASE[game].gamePrice); assert.equal(SHOP[game].title, BASE[game].title);
assert.equal(!!SHOP[game].archived, !!BASE[game].archived);
assert.equal(SHOP[star].stars, 9);

// пустая версия — всё как в коде; битый JSON не ломает
row = { id: 3, data: '{}' }; await run(); assert.equal(SHOP[star].stars, BASE[star].stars);
row = { id: 4, data: 'not json' }; await run(); assert.equal(SHOP[star].stars, BASE[star].stars);

// база недоступна — остаются текущие значения
const bad = { DB: { prepare() { throw new Error('down'); }, batch: async () => { throw new Error('down'); } } };
const off = tick(); await applyCfg(bad); off();
assert.equal(SHOP[star].stars, BASE[star].stars);
console.log('cfg-shop: ok');
