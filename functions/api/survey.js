// POST /api/survey — анкета игроков (страница /survey/). Ответ можно отправить и без Telegram, тогда ник вводят вручную.
import { json, verifyInitData } from '../_lib.js';

const SID = 'dec26b';
const clip = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');

export async function onRequestPost({ request, env }) {
  if (!env.DB) return json({ ok: false }, 503);
  let body; try { body = await request.json(); } catch { return json({ ok: false }, 400); }
  const a = body && body.answers; if (!a || typeof a !== 'object') return json({ ok: false }, 400);
  const clean = {};
  for (const [k, v] of Object.entries(a).slice(0, 40)) {
    if (Array.isArray(v)) clean[clip(k, 20)] = v.slice(0, 12).map(x => clip(String(x), 120));
    else if (v && typeof v === 'object') { const o = {}; for (const [k2, v2] of Object.entries(v).slice(0, 12)) o[clip(k2, 40)] = clip(String(v2), 40); clean[clip(k, 20)] = o; }
    else clean[clip(k, 20)] = clip(String(v ?? ''), 2000);
  }
  let user = null; try { if (body.initData && env.BOT_TOKEN) user = await verifyInitData(body.initData, env.BOT_TOKEN); } catch {}
  const ip = request.headers.get('cf-connecting-ip') || '';
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ip + 'bc-survey'));
  const ipHash = [...new Uint8Array(buf)].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
  const recent = await env.DB.prepare('SELECT COUNT(*) n FROM survey WHERE ip_hash = ?1 AND at > ?2').bind(ipHash, Date.now() - 3600000).first();
  if (recent && recent.n >= 5) return json({ ok: false, error: 'too many' }, 429);
  await env.DB.prepare('INSERT INTO survey (sid, tg_id, username, nick, answers, ip_hash, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
    .bind(SID, user ? user.id : null, user ? (user.username || null) : null, clip(body.nick, 60), JSON.stringify(clean), ipHash, Date.now()).run();
  return json({ ok: true });
}
