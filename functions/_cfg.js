// Настраиваемая версия: настройки игры хранятся в D1 как версии (черновик → публикация → откат).
// Сейчас редактируется каталог магазина (названия, описания, цены, архив). Игра пока их не читает.
import { SHOP } from './_lib.js';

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
    const base = SHOP[sku];
    if (!base || !o || typeof o !== 'object') continue;
    const c = {};
    if (typeof o.title === 'string') { const v = o.title.trim().slice(0, 80); if (v && v !== base.title) c.title = v; }
    if (typeof o.desc === 'string') { const v = o.desc.trim().slice(0, 300); if (v && v !== base.desc) c.desc = v; }
    if (Number.isInteger(o.gamePrice) && o.gamePrice >= 0 && o.gamePrice <= 1e9 && o.gamePrice !== (base.gamePrice ?? 0)) c.gamePrice = o.gamePrice;
    if (Number.isInteger(o.stars) && o.stars >= 0 && o.stars <= 100000 && o.stars !== (base.stars ?? 0)) c.stars = o.stars;
    if (typeof o.archived === 'boolean' && o.archived !== !!base.archived) c.archived = o.archived;
    if (Object.keys(c).length) out[sku] = c;
  }
  return out;
}

export function catalog() {
  return Object.entries(SHOP).map(([sku, p]) => ({
    sku, title: p.title || sku, desc: p.desc || '', category: p.category || '',
    currency: p.currency || 'XTR', stars: p.stars || 0, gamePrice: p.gamePrice || 0, archived: !!p.archived,
  }));
}
