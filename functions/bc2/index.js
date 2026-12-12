// /bc2/ — страница игры с вшитыми опубликованными настройками. С ?nocfg=1 отдаётся без настроек.
import { bc2Page } from '../_bc2page.js';
export async function onRequestGet({ request, env }) {
  const asset = await env.ASSETS.fetch(request);
  return bc2Page(asset, env, { plain: new URL(request.url).searchParams.has('nocfg') });
}
