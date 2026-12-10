// GET /api/cfg — опубликованные настройки игры (версия и изменения каталога).
import { json } from '../_lib.js';
import { ensureCfg, readPublished } from '../_cfg.js';
export async function onRequestGet({ env }) {
  if (!env.DB) return json({ ok: false, error: 'not configured' }, 503);
  try { await ensureCfg(env); const p = await readPublished(env); return json({ ok: true, version: p.version, at: p.at, shop: p.data.shop || {} }); }
  catch { return json({ ok: false, error: 'config unavailable' }, 500); }
}
