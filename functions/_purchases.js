import {restrictions,adminSnapshot,WINTER_REWARD_IDS} from './_admin-assets.js';
import { STORE_ITEMS } from './_store.js';
import { ADMINS, sezId, sezBounds } from './_lib.js';

export function adminTestEnabled(env, userId) {
  // Отключено 16.11: админы покупают как обычные игроки. Включить: env.ADMIN_TEST_PURCHASES === '1'.
  return env.ADMIN_TEST_PURCHASES === '1' && ADMINS.includes(userId);
}

export async function seasonBoostError(env, userId, now = Date.now()) {
  const [start,end] = sezBounds(sezId(now));
  const [block, {results = []}] = await Promise.all([
    restrictions(env,userId),
    env.DB.prepare("SELECT item FROM purchases WHERE tg_id=?1 AND item IN ('pass','pass15','pass_boost15') AND (refunded=0 OR item='pass_boost15') AND created_at>=?2 AND created_at<?3")
      .bind(userId,start,end).all(),
  ]);
  if (block.pass_boost15) return 'Доступ к дополнительным ступеням отозван.';
  if (results.some(r=>r.item==='pass_boost15'||r.item==='pass15'&&!block.pass15)) return 'Дополнительные ступени уже куплены в этом сезоне.';
  if (!results.some(r=>r.item==='pass'&&!block.pass)) return 'Сначала активируй пропуск текущего сезона.';
  const rank = await env.DB.prepare('SELECT sp FROM season WHERE season=?1 AND tg_id=?2').bind(sezId(now),userId).first();
  if (Number(rank?.sp)>=8000) return 'Ты уже на 50-й ступени.';
  return null;
}

export async function purchaseState(env, userId) {
  const blocked=await restrictions(env,userId);
  const previous=await adminSnapshot(env,userId);
  const recoveredRewards=['reward_gold','reward_pet'].filter(k=>previous?.owned?.includes(k)&&!blocked[k]);
  const rows = (await env.DB.prepare(`SELECT p.charge_id,p.item,p.stars,p.created_at,p.expires_at,CAST(c.val AS INTEGER) AS level_points
    FROM purchases p LEFT JOIN cache c ON p.item='pass_level' AND c.key='pass_level_receipt_' || p.charge_id
    WHERE p.tg_id=?1 AND p.refunded=0`).bind(userId).all()).results || [];
  const active=rows.filter(r=>!blocked[r.item]);
  rows.splice(0,rows.length,...active);
  const now = Date.now();
  const season=sezId(now), [start,end]=sezBounds(season);
  const points=rows.filter(r=>r.item==='pass_level'&&r.created_at>=start&&r.created_at<end)
    .reduce((sum,r)=>sum+(r.level_points||0),0);
  const seasonCredits={season,points};
  const subUntil = rows.filter(r => r.item === 'sub_owner').reduce((a, r) => Math.max(a, r.expires_at || 0), 0);
  const interiors = [...new Set(rows.filter(r => r.item.startsWith('int_')).map(r => r.item).concat(rows.some(r => r.item === 'starter') ? ['int_soviet'] : []))].filter(k=>!blocked[k]);
  const tips = rows.filter(r => r.item.startsWith('tip_')).reduce((a, r) => a + r.stars, 0);
  const renames = rows.filter(r => r.item === 'rename').length;
  const frames = [...new Set(rows.filter(r => r.item.startsWith('frame_')).map(r => r.item))];
  const passes = rows.filter(r => r.item === 'pass' || r.item === 'pass15').map(r => ({ id: String(r.charge_id).slice(-24), season: sezId(r.created_at), plus: r.item === 'pass15' ? 15 : 0 }));
  for(const season of new Set(active.filter(r=>r.item==='pass_boost15').map(r=>sezId(r.created_at)))){
    if(passes.some(p=>p.season===season)&&!passes.some(p=>p.season===season&&p.plus>0))
      passes.push({id:'boost15:'+season,season,plus:15,upgrade:true});
  }
  if (adminTestEnabled(env, userId)&&!blocked.pass&&!blocked.pass15) passes.push({ id: 'admin_full:' + userId + ':' + sezId(now), season: sezId(now), plus: 0, full: true });
  const extras = [...new Set(rows.filter(r => ['flagship', 'uniform', 'music', 'starter'].includes(r.item)).map(r => r.item))];
  const skins = [...new Set(rows.map(r=>r.item))].map(k=>STORE_ITEMS[k]).filter(p=>p&&p.category!=='style'&&p.category!=='lux').map(p=>({category:p.category,id:p.skin,at:Math.max(0,...rows.filter(r=>STORE_ITEMS[r.item]===p).map(r=>r.created_at||0))}));
  const lux = [...new Set(rows.filter(r => r.item.startsWith('lux_')).map(r => r.item.slice(4)))];
  return { ok: true, adminTest: adminTestEnabled(env, userId), seasonCredits, skins, rewards:[...new Set(recoveredRewards.concat(['reward_gold','reward_pet',...WINTER_REWARD_IDS].filter(k=>Object.hasOwn(blocked,k)&&!blocked[k])))], blocked:Object.keys(blocked).filter(k=>blocked[k]), lux, sub: subUntil > now ? subUntil : 0, interiors, tips, renames, passes, frames, extras };
}
