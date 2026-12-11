// /bc2/ — страница игры с вшитыми опубликованными настройками (таблицы данных из редактора).
// Без настроек, при ошибке базы или с ?nocfg=1 отдаётся обычная страница.
import { ensureCfg, readPublished, cleanBc2 } from '../_cfg.js';

const esc = s => s.replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

export async function onRequestGet({ request, env }) {
  const asset = await env.ASSETS.fetch(request);
  try {
    const url = new URL(request.url);
    if (url.searchParams.has('nocfg') || !env.DB || asset.status !== 200 || !/text\/html/.test(asset.headers.get('content-type') || '')) return asset;
    await ensureCfg(env);
    const pub = await readPublished(env), bc2 = cleanBc2(pub.data.bc2);
    const res = new Response(asset.body, asset); res.headers.set('cache-control', 'no-cache');
    if (!Object.keys(bc2).length) return res;
    const data = esc(JSON.stringify({ v: pub.version, bc2 }));
    return new HTMLRewriter().on('head', { element(e) { e.prepend('<script>window.BC2_CFG_DATA=' + data + ';</script>', { html: true }); } }).transform(res);
  } catch { return asset; }
}
