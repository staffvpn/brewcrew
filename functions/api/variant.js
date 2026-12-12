// GET /api/variant?uid=… — какую игру открыть этому игроку: «main» или «bc2».
import { json } from '../_lib.js';
import { ensureCfg, getVariant, variantFor } from '../_cfg.js';
export async function onRequestGet({ request, env }) {
  const r = n => { const x = json(n); x.headers.set('cache-control', 'no-store'); return x; };
  if (!env.DB) return r({ ok: true, v: 'main' });
  try { await ensureCfg(env); const v = await getVariant(env); return r({ ok: true, v: variantFor(v, Number(new URL(request.url).searchParams.get('uid'))) }); }
  catch { return r({ ok: true, v: 'main' }); }
}
