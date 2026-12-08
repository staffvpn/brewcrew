// GET /api/bc2badges — особые значки игрока в Brew Crew 2 (выдаёт команда командой /badge в боте)
import { json, verifyInitData } from '../_lib.js';

export async function onRequestGet({ request, env }) {
  if (!env.DB || !env.BOT_TOKEN) return json({ ok: false }, 503);
  const initData = request.headers.get('x-init-data') || '';
  let user = null; try { user = await verifyInitData(initData, env.BOT_TOKEN); } catch {}
  if (!user) return json({ ok: false }, 401);
  const r = await env.DB.prepare('SELECT id, name, descr, at FROM bc2_badges WHERE tg_id = ?1 ORDER BY id').bind(user.id).all();
  return json({ ok: true, items: r.results || [] });
}
