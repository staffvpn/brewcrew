// POST /api/cfg-admin — редактор настроек (только ADMINS). Подпись Telegram проверяется при каждом запросе.
// action: load | save | publish | rollback | history
import { json, verifyInitData, ADMINS } from '../_lib.js';
import { ensureCfg, readPublished, readDraft, cleanShop, cleanBc2, catalog, BC2_DEFAULTS, getVariant, setVariant, VARIANT_MODES } from '../_cfg.js';

export async function onRequestPost({ request, env }) {
  if (!env.BOT_TOKEN || !env.DB) return json({ ok: false, error: 'not configured' }, 503);
  let body; try { body = await request.json(); } catch { return json({ ok: false, error: 'bad JSON' }, 400); }
  if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ ok: false }, 400);
  const user = await verifyInitData(body.initData, env.BOT_TOKEN);
  if (!user || !user.id) return json({ ok: false, error: 'bad initData' }, 401);
  if (!ADMINS.includes(user.id)) return json({ ok: false, error: 'Только для администраторов' }, 403);
  await ensureCfg(env);
  const now = Date.now();

  if (body.action === 'load') {
    const pub = await readPublished(env), dr = await readDraft(env);
    return json({ ok: true, catalog: catalog(), published: { version: pub.version, at: pub.at, shop: pub.data.shop || {}, bc2: pub.data.bc2 || {} },
      draft: dr ? { at: dr.at, shop: dr.data.shop || {}, bc2: dr.data.bc2 || {} } : null });
  }
  if (body.action === 'variant_get') return json({ ok: true, ...(await getVariant(env)) });
  if (body.action === 'variant_set') {
    if (!VARIANT_MODES.includes(body.mode)) return json({ ok: false, error: 'bad mode' }, 400);
    if (body.mode === 'all' && body.confirm !== 'BC2') return json({ ok: false, error: 'Нужно подтверждение' }, 400);
    const testers = Array.isArray(body.testers) ? [...new Set(body.testers.map(Number).filter(n => Number.isSafeInteger(n) && n > 0))].slice(0, 200) : undefined;
    await setVariant(env, user.id, body.mode, testers);
    return json({ ok: true, ...(await getVariant(env)) });
  }
  if (body.action === 'bc2defaults') return json({ ok: true, tables: BC2_DEFAULTS });
  if (body.action === 'save') {
    const shop = cleanShop(body.shop), bc2 = cleanBc2(body.bc2);
    await env.DB.prepare('INSERT INTO cfg_draft (id, data, by_id, at) VALUES (1, ?1, ?2, ?3) ON CONFLICT(id) DO UPDATE SET data = ?1, by_id = ?2, at = ?3')
      .bind(JSON.stringify({ shop, bc2 }), user.id, now).run();
    return json({ ok: true, shop, bc2, at: now });
  }
  if (body.action === 'publish') {
    const dr = await readDraft(env);
    if (!dr) return json({ ok: false, error: 'Нет черновика' }, 400);
    const note = typeof body.note === 'string' ? body.note.slice(0, 120) : null;
    const r = await env.DB.prepare('INSERT INTO cfg_versions (data, by_id, at, note) VALUES (?1, ?2, ?3, ?4)').bind(JSON.stringify(dr.data), user.id, now, note).run();
    return json({ ok: true, version: r.meta && r.meta.last_row_id, at: now });
  }
  if (body.action === 'rollback') {
    const v = Number(body.version);
    if (!Number.isInteger(v) || v < 1) return json({ ok: false, error: 'bad version' }, 400);
    const row = await env.DB.prepare('SELECT data FROM cfg_versions WHERE id = ?1').bind(v).first();
    if (!row) return json({ ok: false, error: 'Версии нет' }, 404);
    const r = await env.DB.prepare('INSERT INTO cfg_versions (data, by_id, at, note) VALUES (?1, ?2, ?3, ?4)').bind(row.data, user.id, now, 'Откат к версии ' + v).run();
    await env.DB.prepare('INSERT INTO cfg_draft (id, data, by_id, at) VALUES (1, ?1, ?2, ?3) ON CONFLICT(id) DO UPDATE SET data = ?1, by_id = ?2, at = ?3').bind(row.data, user.id, now).run();
    return json({ ok: true, version: r.meta && r.meta.last_row_id, at: now });
  }
  if (body.action === 'history') {
    const rows = ((await env.DB.prepare('SELECT id, by_id, at, note FROM cfg_versions ORDER BY id DESC LIMIT 20').all()).results) || [];
    return json({ ok: true, versions: rows });
  }
  return json({ ok: false, error: 'unknown action' }, 400);
}
