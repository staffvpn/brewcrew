// Настраиваемая версия: настройки игры хранятся в D1 как версии (черновик → публикация → откат).
// Редактируется каталог магазина (названия, описания, цены, архив); applyCfg подмешивает опубликованное в SHOP.
import { SHOP } from './_lib.js';
import BC2 from './_bc2defaults.js';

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
    env.DB.prepare('CREATE TABLE IF NOT EXISTS cfg_flags (key TEXT PRIMARY KEY, val TEXT, by_id INTEGER, at INTEGER)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS admin_log (id INTEGER PRIMARY KEY AUTOINCREMENT, by_id INTEGER NOT NULL, kind TEXT NOT NULL, scope TEXT NOT NULL, targets TEXT, params TEXT, n INTEGER NOT NULL DEFAULT 0, at INTEGER NOT NULL, undone_at INTEGER)'),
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

// ---------- bc2: таблицы данных ----------
// Формат в настройках: bc2: { ИМЯ: { m: 'r', v: значение } }                — таблица целиком (только если в ней нет кода)
//                       bc2: { ИМЯ: { m: 'p', s: [ { p: ['0','price'], v: 150 } ] } } — правка отдельных значений
export const BC2_DEFAULTS = BC2;
const BAD = new Set(['__proto__', 'constructor', 'prototype']);
const isLocked = x => x && typeof x === 'object' && !Array.isArray(x) && '$code' in x;
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const MAX_STR = 3000, MAX_ONE = 120 * 1024, MAX_TOTAL = 700 * 1024, MAX_PATCH = 4000;

function sanitizeValue(v, depth = 0) { // копия без служебных ключей; строки ограничены по длине
  if (depth > 12) return undefined;
  if (v === null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'string') return v.slice(0, MAX_STR);
  if (Array.isArray(v)) { const a = v.map(x => sanitizeValue(x, depth + 1)); return a.some(x => x === undefined) ? undefined : a; }
  if (v && typeof v === 'object') {
    const o = {};
    for (const k of Object.keys(v)) { if (BAD.has(k)) return undefined; const c = sanitizeValue(v[k], depth + 1); if (c === undefined) return undefined; o[k] = c; }
    return o;
  }
  return undefined;
}
// Форма значения не должна меняться: массив остаётся массивом, объект — объектом, у правок значений тип прежний.
function leafAt(def, path) {
  let x = def;
  for (const k of path) {
    if (x === null || typeof x !== 'object' || isLocked(x)) return { ok: false };
    if (Array.isArray(x)) { if (!/^\d+$/.test(String(k)) || Number(k) >= x.length) return { ok: false }; x = x[Number(k)]; }
    else { if (!Object.prototype.hasOwnProperty.call(x, k)) return { ok: false }; x = x[k]; }
  }
  return (x !== null && typeof x === 'object') ? { ok: false } : { ok: true, v: x };
}

export function cleanBc2(input) {
  const out = {}; let total = 0;
  if (!input || typeof input !== 'object' || Array.isArray(input)) return out;
  for (const name of Object.keys(input)) {
    const d = BC2[name], o = input[name];
    if (!Object.prototype.hasOwnProperty.call(BC2, name) || !d || !o || typeof o !== 'object') continue;
    let c = null;
    if (o.m === 'r' && d.pure) {
      const v = sanitizeValue(o.v);
      if (v !== undefined && Array.isArray(v) === Array.isArray(d.value) && v && typeof v === 'object' && !same(v, d.value)) c = { m: 'r', v };
    } else if (o.m === 'p' && Array.isArray(o.s)) {
      const seen = new Set(), s = [];
      for (const e of o.s.slice(0, MAX_PATCH)) {
        if (!e || !Array.isArray(e.p) || !e.p.length || e.p.length > 10 || e.p.some(k => (typeof k !== 'string' && !Number.isInteger(k)) || BAD.has(String(k)))) continue;
        const path = e.p.map(String), id = JSON.stringify(path); if (seen.has(id)) continue;
        const leaf = leafAt(d.value, path); if (!leaf.ok) continue;
        let v = e.v;
        if (typeof leaf.v === 'number') { if (typeof v !== 'number' || !Number.isFinite(v) || Math.abs(v) > 1e12) continue; }
        else if (typeof leaf.v === 'string') { if (typeof v !== 'string') continue; v = v.slice(0, MAX_STR); }
        else if (typeof leaf.v === 'boolean') { if (typeof v !== 'boolean') continue; }
        else if (leaf.v === null) { if (v !== null) continue; }
        if (v === leaf.v) continue;
        seen.add(id); s.push({ p: path, v });
      }
      if (s.length) c = { m: 'p', s };
    }
    if (!c) continue;
    const size = JSON.stringify(c).length; if (size > MAX_ONE || total + size > MAX_TOTAL) continue;
    total += size; out[name] = c;
  }
  return out;
}

// ---------- какая игра открывается: main (основная) | testers (bc2 только у тестеров) | all (bc2 у всех) ----------
export const VARIANT_MODES = ['main', 'testers', 'all'];
export async function getVariant(env) {
  const rows = ((await env.DB.prepare("SELECT key, val, by_id, at FROM cfg_flags WHERE key IN ('variant', 'testers')").all()).results) || [];
  const m = Object.fromEntries(rows.map(r => [r.key, r]));
  let testers = []; try { const t = JSON.parse((m.testers && m.testers.val) || '[]'); if (Array.isArray(t)) testers = t.filter(Number.isSafeInteger).slice(0, 200); } catch {}
  const mode = m.variant && VARIANT_MODES.includes(m.variant.val) ? m.variant.val : 'main';
  return { mode, testers, at: (m.variant && m.variant.at) || 0, by: (m.variant && m.variant.by_id) || null };
}
export async function setVariant(env, by, mode, testers) {
  const now = Date.now(), st = [];
  st.push(env.DB.prepare("INSERT INTO cfg_flags (key, val, by_id, at) VALUES ('variant', ?1, ?2, ?3) ON CONFLICT(key) DO UPDATE SET val = ?1, by_id = ?2, at = ?3").bind(mode, by, now));
  if (Array.isArray(testers)) st.push(env.DB.prepare("INSERT INTO cfg_flags (key, val, by_id, at) VALUES ('testers', ?1, ?2, ?3) ON CONFLICT(key) DO UPDATE SET val = ?1, by_id = ?2, at = ?3").bind(JSON.stringify(testers.filter(Number.isSafeInteger).slice(0, 200)), by, now));
  st.push(env.DB.prepare("INSERT INTO admin_log (by_id, kind, scope, targets, params, n, at) VALUES (?1, 'variant', 'all', NULL, ?2, 0, ?3)").bind(by, JSON.stringify({ mode, testers: Array.isArray(testers) ? testers : undefined }), now));
  await env.DB.batch(st);
}
export const variantFor = (v, uid) => v.mode === 'all' || (v.mode === 'testers' && Number.isSafeInteger(uid) && v.testers.includes(uid)) ? 'bc2' : 'main';
