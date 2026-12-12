// Страница bc2 с вшитыми настройками из редактора. Используется на /bc2/ и на / (когда bc2 включён вместо основной игры).
import { ensureCfg, readPublished, cleanBc2 } from './_cfg.js';
const esc = s => s.replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029');

// asRoot: страница отдаётся по адресу «/», поэтому добавляем <base>, чтобы картинки и ссылки шли из /bc2/ как раньше.
export async function bc2Page(asset, env, { asRoot = false, plain = false } = {}) {
  try {
    if (asset.status !== 200 || !/text\/html/.test(asset.headers.get('content-type') || '')) return asset;
    const res = new Response(asset.body, asset); res.headers.set('cache-control', 'no-cache');
    let head = asRoot ? '<base href="/bc2/">' : '';
    if (!plain && env.DB) {
      await ensureCfg(env);
      const pub = await readPublished(env), bc2 = cleanBc2(pub.data.bc2);
      if (Object.keys(bc2).length) head += '<script>window.BC2_CFG_DATA=' + esc(JSON.stringify({ v: pub.version, bc2 })) + ';</script>';
    }
    if (!head) return res;
    return new HTMLRewriter().on('head', { element(e) { e.prepend(head, { html: true }); } }).transform(res);
  } catch { return asset; }
}
