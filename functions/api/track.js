import {collectDiagnostics} from '../_player-diagnostics.js';
import {guardNewCafe} from '../_recovery.js';
import {safeAdminSnapshot} from '../_admin-assets.js';
import { publicCafe } from '../_cafe-public.js';
// POST /api/track — игра раз в минуту сообщает, что игрок онлайн, и его краткие показатели.
import { json, mskDay, verifyInitData, dispatchReminders, ADMINS, tgApi, parseRef, bindReferrer, payReferrer, sezId } from '../_lib.js';
import { promoWatch } from '../_promo.js';
import { opsFor } from '../_admin.js';
import { channelTick, tourWeek, post as channelPost, worldInfo } from '../_channel.js';
import { goalTrack, goalInfo } from '../_goal.js';
import { winbackTick } from '../_winback.js';
import { getMaint } from '../_maint.js';
import { srcTrack } from '../_stats.js';

const num = (v, max = 1e15) => { const n = Number(v); return Number.isFinite(n) ? Math.max(0, Math.min(n, max)) : 0; };
const str = (v, len = 40) => (typeof v === 'string' ? v.slice(0, len) : null);

export async function onRequestPost({ request, env, waitUntil }) {
  if (!env.DB || !env.BOT_TOKEN) return json({ ok: false, error: 'not configured' }, 503);
  let body;
  try { body = await request.json(); } catch { return json({ ok: false }, 400); }
  const user = await verifyInitData(body.initData, env.BOT_TOKEN);
  if (!user || !user.id) return json({ ok: false, error: 'bad initData' }, 401);
  if (!ADMINS.includes(user.id)) { const mt = await getMaint(env); if (mt.on) return json({ ok: true, maint: true, text: mt.text }); }
  const s = body.stats || {};
  const recoveryBlock=await guardNewCafe(env,user.id,s);if(recoveryBlock)return recoveryBlock;
  const now = Date.now();
  const dt = Math.round(num(s.dt, 120));
  const referrer = null, refId = parseRef(s.ref);
  await env.DB.batch([
    env.DB.prepare(`INSERT INTO players (tg_id, username, first_name, lang, created_at, last_seen, sessions, cafe, city, level, money, earned, rooms, franchises, bankrupt, play_seconds, referrer)
      VALUES (?1, ?2, ?3, ?4, ?5, ?5, 1, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14, ?16)
      ON CONFLICT(tg_id) DO UPDATE SET username = ?2, first_name = ?3, lang = ?4, last_seen = ?5,
        sessions = sessions + (CASE WHEN ?15 = 1 THEN 1 ELSE 0 END), cafe = ?6, city = ?7, level = ?8, money = ?9, earned = ?10,
        rooms = ?11, franchises = ?12, bankrupt = ?13, play_seconds = play_seconds + ?14,
        best_day = MAX(COALESCE(best_day,0), ?17), snap = COALESCE(?18, snap), badge_name = ?19`)
      .bind(user.id, str(user.username), str(user.first_name), str(user.language_code, 8), now,
        str(s.cafe), str(s.city, 20), Math.round(num(s.level, 1e6)), num(s.money), num(s.earned), Math.round(num(s.rooms, 100)),
        Math.round(num(s.franchises, 1e4)), Math.round(num(s.bankrupt, 1e4)), dt, s.start ? 1 : 0, referrer,
        Math.min(num(s.best), 5e9), s.snap && typeof s.snap === 'object' ? JSON.stringify(s.snap).slice(0, 400) : null, typeof s.bdn === 'string' ? s.bdn.slice(0, 40) : null),
    env.DB.prepare('INSERT OR IGNORE INTO days (day, tg_id) VALUES (?1, ?2)').bind(mskDay(now), user.id)
  ]);
  await srcTrack(env, user.id, body.initData, now);
  if(s.adminInventory){const snap=safeAdminSnapshot(s.adminInventory);if(snap)await env.DB.prepare('INSERT OR REPLACE INTO cache(key,val,at) VALUES(?1,?2,?3)').bind('admin_inventory_'+user.id,JSON.stringify(snap),now).run();}
  // 9.3: витрина кофейни для просмотра другими игроками
  if (s.view && typeof s.view === 'object') { try { const data = JSON.stringify(publicCafe(s.view));
    await env.DB.prepare("INSERT INTO cafe_view (tg_id, vk, data, at) VALUES (?1, lower(hex(randomblob(6))), ?2, ?3) ON CONFLICT(tg_id) DO UPDATE SET data = ?2, at = ?3").bind(user.id, data, now).run(); } catch {} }
  // рефералы: привязка нового игрока и награда пригласившему за 3 уровень
  try { if (refId) await bindReferrer(env, user, refId, 'app'); await payReferrer(env, user.id); } catch {}
  // «Кофейня недели района» — пост в канал, раз в неделю на игрока
  if (s.star && env.CHANNEL_ID) {
    const key = 'star_' + user.id + '_' + tourWeek(now);
    const was = await env.DB.prepare('SELECT key FROM posts WHERE key = ?1').bind(key).first();
    if (!was) {
      const name = str(s.cafe) || 'Без названия';
      const okp = await channelPost(env, new URL(request.url).origin, 'events.jpg', `<b>Кофейня недели района</b>\n\n«${name.replace(/[&<>]/g, '')}» отработала три золотые смены подряд: ни одного скандала, чистый зал, все задания сделаны.\n\nРайон говорит только о ней. Кто следующий?`);
      await env.DB.prepare('INSERT OR REPLACE INTO posts (key, at, ok, msg_id, caption) VALUES (?1, ?2, ?3, ?4, ?5)').bind(key, now, okp ? 1 : 0, okp && okp.id ? okp.id : null, 'Кофейня недели: ' + name).run();
    }
  }
  // продажа сети: старая кофейня уходит из рейтинга сезона
  if (Number(s.sold) > 0) { try { const sk = 'sold_' + user.id + '_' + Math.round(Number(s.sold)); const was = await env.DB.prepare('SELECT key FROM cache WHERE key = ?1').bind(sk).first();
      if (!was) { await env.DB.prepare('INSERT OR IGNORE INTO cache (key, val, at) VALUES (?1, ?2, ?3)').bind(sk, '1', now).run(); await env.DB.prepare('UPDATE players SET best_day = ?2, earned = 0 WHERE tg_id = ?1').bind(user.id, Math.max(0, Number(s.bd_new) || 0)).run(); } } catch {} }
  if (Number(s.sold) > 0) { try { const r = await env.DB.prepare('DELETE FROM season WHERE tg_id = ?1 AND season = ?2 AND updated_at < ?3').bind(user.id, sezId(now), Math.min(Number(s.sold), now)).run(); if (r && r.meta && r.meta.changes) await env.DB.prepare('DELETE FROM cache WHERE key = ?1').bind('sz3_' + sezId(now)).run(); } catch {} }
  // сезон: очки за месяц
  if (!ADMINS.includes(user.id) && s.sz === sezId(now) && Number.isFinite(Number(s.sp))) {
    await env.DB.prepare(`INSERT INTO season (season, tg_id, sp, cafe, city, first_name, badge, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)
      ON CONFLICT(season, tg_id) DO UPDATE SET sp = ?3, cafe = ?4, city = ?5, first_name = ?6, badge = ?7, updated_at = ?8
      WHERE season.sp IS NOT ?3 OR season.badge IS NOT ?7 OR season.cafe IS NOT ?4`).bind(s.sz, user.id, Math.max(0, Math.min(1e7, Math.round(Number(s.sp)))), str(s.cafe), str(s.city, 20), str(user.first_name), s.bd ? 1 : 0, now).run();
  }
  // трофей: первый владелец золотой кофемашины попадает в канал
  if (s.trophy && env.CHANNEL_ID) {
    const was = await env.DB.prepare("SELECT key FROM posts WHERE key = 'trophy_first'").first();
    if (!was) { const name = (str(s.cafe) || 'Без названия').replace(/[&<>]/g, ''); const okp = await channelPost(env, new URL(request.url).origin, 'events.jpg', `<b>Первая золотая кофемашина района</b>\n\nКофейня «${name}» купила трофей за 50 миллионов. Кофе от этого не стал вкуснее, но фотографируют его теперь чаще, чем бариста.`);
      await env.DB.prepare('INSERT OR REPLACE INTO posts (key, at, ok, msg_id, caption) VALUES (?1, ?2, ?3, ?4, ?5)').bind('trophy_first', now, okp ? 1 : 0, okp && okp.id ? okp.id : null, 'Золотая кофемашина: ' + name).run(); }
  }
  // особый гость недели: итог игрока
  if (!ADMINS.includes(user.id) && s.bs && typeof s.bs === 'object' && s.bs.w === tourWeek(now)) {
    try { await env.DB.prepare('INSERT OR IGNORE INTO boss (week, tg_id, boss, pass, res, cafe, first_name, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)').bind(s.bs.w, user.id, str(s.bs.id, 20), Math.max(0, Math.min(3, Math.round(Number(s.bs.pass) || 0))), str(s.bs.res, 10), str(s.cafe), str(user.first_name), now).run(); } catch {}
  }
  // грубые ответы на отзывы: игра сама помечает по списку слов, сервер только пересылает админам, ничего не хранит
  if (Array.isArray(s.rude) && s.rude.length && !ADMINS.includes(user.id)) {
    const e = v => String(v || '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    const items = s.rude.slice(0, 3).filter(x => x && typeof x.t === 'string');
    if (items.length) {
      const who = (user.username ? '@' + user.username : e(user.first_name)) + ' · «' + e(str(s.cafe)) + '» · id ' + user.id;
      const text = '<b>Грубый ответ на отзыв</b>\n' + who + '\n\n' + items.map(x => 'Отзыв (' + Math.max(1, Math.min(5, Number(x.s) || 0)) + '★): «' + e(String(x.r || '').slice(0, 120)) + '»\nОтвет: «' + e(x.t.slice(0, 280)) + '»').join('\n\n');
      const send = Promise.all(ADMINS.map(a => tgApi(env, 'sendMessage', { chat_id: a, text, parse_mode: 'HTML', reply_markup: { inline_keyboard: [[{ text: 'Карточка игрока', callback_data: 'p:u:' + user.id }]] } }).catch(() => {})));
      if (waitUntil) waitUntil(send); else await send;
    }
  }
  // общая цель: миллион стаканов
  try { await goalTrack(env, user.id, s.gc, dt); } catch {}
  let goal = null; try { goal = await goalInfo(env, false); } catch {}
  let world = null; try { world = await worldInfo(env); } catch {}
  const origin = new URL(request.url).origin;
  if (waitUntil) waitUntil(promoWatch(env, user.id).catch(() => {})); else { try { await promoWatch(env, user.id); } catch {} }
  if (waitUntil) { waitUntil(dispatchReminders(env)); waitUntil(channelTick(env, origin)); waitUntil(winbackTick(env).catch(() => {})); } else await dispatchReminders(env);
  const me = await env.DB.prepare('SELECT banned FROM players WHERE tg_id = ?1').bind(user.id).first();
  let diagnosticsAck=[];
  try { diagnosticsAck=await collectDiagnostics(env,user.id,s,now); } catch {}
  let ops = [];
  try { ops = await opsFor(env, user.id, Math.max(0,Number(s.adminProtocol)||0),s.variant); } catch {}
  return json({ ok: true, banned: Boolean(me && me.banned), ops, goal, world, diagnosticsAck });
}
