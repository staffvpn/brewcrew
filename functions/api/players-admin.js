import { diagnostics, staffRoles } from '../_player-diagnostics.js';
// POST /api/players-admin — панель игроков (только ADMINS). Подпись Telegram проверяется при каждом запросе.
// action: search | card | catalog | preview | act | journal | undo
import { json, verifyInitData, ADMINS } from '../_lib.js';
import { ensureCfg } from '../_cfg.js';
import { search, card, grantable, parseTargets, count, validate, act, journal, undo } from '../_players.js';

export async function onRequestPost({ request, env }) {
  if (!env.BOT_TOKEN || !env.DB) return json({ ok: false, error: 'not configured' }, 503);
  let body; try { body = await request.json(); } catch { return json({ ok: false, error: 'bad JSON' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ ok: false }, 400);
  const user = await verifyInitData(body.initData, env.BOT_TOKEN);
  if (!user || !user.id) return json({ ok: false, error: 'bad initData' }, 401);
  if (!ADMINS.includes(user.id)) return json({ ok: false, error: 'Только для администраторов' }, 403);
  await ensureCfg(env);
  try {
    switch (body.action) {
      case 'search': return json({ ok: true, players: await search(env, body.q) });
      case 'card': { const c = await card(env, Number(body.id)); return c ? json({ ok: true, ...c }) : json({ ok: false, error: 'Игрок не найден' }, 404); }
      case 'diagnostics': {
        const id=Number(body.id);
        if(!Number.isSafeInteger(id)||id<1) return json({ok:false,error:'Игрок не указан'},400);
        return json({ok:true,roles:staffRoles,...await diagnostics(env,id)});
      }
      case 'catalog': return json({ ok: true, items: grantable() });
      case 'preview': { const { scope, ids } = parseTargets(body); return json({ ok: true, n: await count(env, scope, ids) }); }
      case 'act': { const v = validate(body); if (v.error) return json({ ok: false, error: v.error }, 400); return json(await act(env, user.id, v)); }
      case 'journal': return json({ ok: true, log: await journal(env, Number(body.limit) || 40) });
      case 'undo': return json(await undo(env, user.id, Number(body.id)));
    }
  } catch (e) { return json({ ok: false, error: 'Ошибка базы данных' }, 500); }
  return json({ ok: false, error: 'unknown action' }, 400);
}
