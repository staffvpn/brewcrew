// Настраиваемая версия: настройки игры хранятся в D1 как версии (черновик → публикация → откат).
// Редактируется каталог магазина (названия, описания, цены, архив); applyCfg подмешивает опубликованное в SHOP.
import { SHOP } from './_lib.js';

// Исходный каталог из кода: снимок до любых настроек. Редактор сравнивает с ним, а applyCfg возвращает к нему.
export const BASE = structuredClone(SHOP);
const FIELDS = ['title', 'desc', 'gamePrice', 'stars', 'archived'];
let applied = { version: -1, skus: [], checkedAt: 0, ready: false };
const TTL = 15000;

// Подмешивает опубликованные настройки в SHOP. Дальше весь сервер (магазин, счета, оплата, админка)
// видит одни и те же цены. Если настройки недоступны, остаются значения из кода.
export async function applyCfg(env) {
  if (!env || !env.DB) return;
  const now = Date.now();
  if (now - applied.checkedAt < TTL) return;
  applied.checkedAt = now;
  try {
    if (!applied.ready) { await ensureCfg(env); applied.ready = true; }
    const r = await env.DB.prepare('SELECT id, data FROM cfg_versions ORDER BY id DESC LIMIT 1').first();
    const version = r ? r.id : 0;
    if (version === applied.version) return;
    for (const sku of applied.skus) for (const f of FIELDS) { // вернуть то, что меняли раньше
      if (BASE[sku] && f in BASE[sku]) SHOP[sku][f] = BASE[sku][f]; else if (SHOP[sku]) delete SHOP[sku][f];
    }
    const shop = cleanShop(parse(r && r.data).shop);
    for (const [sku, o] of Object.entries(shop)) Object.assign(SHOP[sku], o);
    applied.skus = Object.keys(shop); applied.version = version;
  } catch { /* оставляем текущие значения */ }
}

export async function ensureCfg(env) {
  await env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS cfg_versions (id INTEGER PRIMARY KEY AUTOINCREMENT, data TEXT NOT NULL, by_id INTEGER, at INTEGER NOT NULL, note TEXT)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS cfg_draft (id INTEGER PRIMARY KEY CHECK (id = 1), data TEXT NOT NULL, by_id INTEGER, at INTEGER NOT NULL)'),
  ]);
}

const parse = s => { try { const d = JSON.parse(s || '{}'); return d && typeof d === 'object' ? d : {}; } catch { return {}; } };

export async function readPublished(env) {
  const r = await env.DB.prepare('SELECT id, data, at, note FROM cfg_versions ORDER BY id DESC LIMIT 1').first();
  return r ? { version: r.id, at: r.at, note: r.note, data: parse(r.data) } : { version: 0, at: 0, note: null, data: {} };
}

export async function readDraft(env) {
  const r = await env.DB.prepare('SELECT data, at FROM cfg_draft WHERE id = 1').first();
  return r ? { at: r.at, data: parse(r.data) } : null;
}

// Оставляет только известные товары и допустимые поля; значения, равные исходным, отбрасываются.
export function cleanShop(input) {
  const out = {};
  if (!input || typeof input !== 'object') return out;
  for (const [sku, o] of Object.entries(input)) {
    const base = BASE[sku];
    if (!base || !o || typeof o !== 'object') continue;
    const c = {}, game = base.currency === 'GAME';
    if (typeof o.title === 'string') { const v = o.title.trim().slice(0, 80); if (v && v !== base.title) c.title = v; }
    if (typeof o.desc === 'string') { const v = o.desc.trim().slice(0, 300); if (v && v !== base.desc) c.desc = v; }
    if (game && Number.isInteger(o.gamePrice) && o.gamePrice >= 0 && o.gamePrice <= 1e9 && o.gamePrice !== (base.gamePrice ?? 0)) c.gamePrice = o.gamePrice;
    // Telegram принимает счета от 1 звезды; у товаров за игровую валюту звёзды не меняем.
    if (!game && Number.isInteger(o.stars) && o.stars >= 1 && o.stars <= 100000 && o.stars !== (base.stars ?? 0)) c.stars = o.stars;
    if (typeof o.archived === 'boolean' && o.archived !== !!base.archived) c.archived = o.archived;
    if (Object.keys(c).length) out[sku] = c;
  }
  return out;
}

export function catalog() {
  return Object.entries(BASE).map(([sku, p]) => ({
    sku, title: p.title || sku, desc: p.desc || '', category: p.category || '',
    currency: p.currency || 'XTR', stars: p.stars || 0, gamePrice: p.gamePrice || 0, archived: !!p.archived,
  }));
}
