// «/» — главная страница. По умолчанию основная игра; если в редакторе включён bc2 для всех, отдаётся bc2.
// ?main=1 всегда открывает основную игру, ?bc2=1 — bc2 (для проверки).
import { ensureCfg, getVariant } from './_cfg.js';
import { bc2Page } from './_bc2page.js';
export async function onRequest({ request, env }) {
  try { return await page(request, env); } catch { return env.ASSETS.fetch(request); } // что бы ни случилось, игроки получают основную страницу
}

async function page(request, env) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return env.ASSETS.fetch(request);
  const url = new URL(request.url);
  let useBc2 = false;
  try {
    if (url.searchParams.has('main')) useBc2 = false;
    else if (url.searchParams.has('bc2')) useBc2 = true;
    else if (env.DB) { await ensureCfg(env); useBc2 = (await getVariant(env)).mode === 'all'; }
  } catch { useBc2 = false; }
  if (!useBc2) { const r = await env.ASSETS.fetch(request); const out = new Response(r.body, r); out.headers.set('cache-control', 'no-cache'); return out; }
  const u = new URL(request.url); u.pathname = '/bc2/';
  const asset = await env.ASSETS.fetch(new Request(u.toString(), request));
  return bc2Page(asset, env, { asRoot: true });
}
