// POST /api/duel — дуэли «Помнить заказ»: вызов, игра, ответ, итог. Ставки и очки — на сервере.
import { json, verifyInitData, tgApi, getBot, sezId, mskDay } from '../_lib.js';
import { publicGuests, scoreDuel } from '../_duel.js';
import { post } from '../_channel.js';

const DAY = 86400000, PLAY_WIN = 30 * 60000, MIN_STAKE = 10000, LOUD_STAKE = 200000, FEE = 0.1;
const pidOf = id => (Number(id) * 3 + 7).toString(36);
const idOf = pid => { const n = parseInt(String(pid || ''), 36); return Number.isFinite(n) && (n - 7) % 3 === 0 ? (n - 7) / 3 : 0; };
const escH = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/,/g, ' ');

async function appLink(env) { const bot = await getBot(env); return bot ? `https://t.me/${bot.username}${env.APP_SHORT ? '/' + env.APP_SHORT : ''}?${env.APP_SHORT ? 'startapp' : 'start'}=duel` : null; }
async function dm(env, to, text) { try { await tgApi(env, 'sendMessage', { chat_id: to, text: text + '\n\nЗайди в игру: дуэли в «Зал → Дела».', parse_mode: 'HTML' }); } catch {} }
async function pay(env, to, amount, text, now) { if (amount > 0) await env.DB.prepare("INSERT INTO admin_ops (tg_id, op, amount, text, created_at, by_admin) VALUES (?1, 'duelpay', ?2, ?3, ?4, 0)").bind(to, Math.round(amount), text, now).run(); }

// Просроченные вызовы: не сыграл вызывающий — отмена; не ответил соперник — сгорает; принял и не доиграл — ноль очков
export async function duelSweep(env, origin, now = Date.now()) {
  const late = (await env.DB.prepare("SELECT * FROM duel WHERE (status = 'a_play' AND created_at < ?1) OR (status = 'open' AND a_at < ?2) OR (status = 'b_play' AND b_start < ?1) LIMIT 20").bind(now - PLAY_WIN, now - DAY).all()).results || [];
  for (const d of late) {
    if (d.status === 'a_play') { const u = await env.DB.prepare("UPDATE duel SET status = 'cancelled', done_at = ?2 WHERE id = ?1 AND status = 'a_play'").bind(d.id, now).run(); if (u.meta.changes) await pay(env, d.a, d.stake, 'Ставка вернулась: дуэль не начата', now); }
    else if (d.status === 'open') { const u = await env.DB.prepare("UPDATE duel SET status = 'expired', done_at = ?2 WHERE id = ?1 AND status = 'open'").bind(d.id, now).run(); if (u.meta.changes) { await pay(env, d.a, d.stake, 'Ставка вернулась: «' + (d.b_cafe || '?') + '» струсили', now); await dm(env, d.a, `«${escH(d.b_cafe)}» струсили: за сутки так и не ответили на вызов. Вызов закрыт${d.stake ? ', ставка ' + fmt(d.stake) + ' ₽ вернулась' : ''}.`); await dm(env, d.b, `Вызов от «${escH(d.a_cafe)}» сгорел: ты не ответил за сутки. В районе уже шепчутся, что ты струсил.`); } }
    else if (d.status === 'b_play') await resolve(env, origin, d, 0, JSON.stringify({ total: 0, det: [], late: 1 }), now);
  }
}

async function resolve(env, origin, d, bScore, bDet, now) {
  const u = await env.DB.prepare("UPDATE duel SET status = 'done', b_score = ?2, b_det = ?3, done_at = ?4, winner = ?5 WHERE id = ?1 AND status = 'b_play'")
    .bind(d.id, bScore, bDet, now, d.a_score > bScore ? d.a : bScore > d.a_score ? d.b : 0).run();
  if (!u.meta.changes) return null;
  const win = d.a_score > bScore ? d.a : bScore > d.a_score ? d.b : 0, lose = win === d.a ? d.b : win === d.b ? d.a : 0;
  const winCafe = win === d.a ? d.a_cafe : d.b_cafe, loseCafe = win === d.a ? d.b_cafe : d.a_cafe;
  const prize = Math.round(d.stake * 2 * (1 - FEE));
  if (win) await pay(env, win, prize, 'Дуэль с «' + (loseCafe || '?') + '»: победа', now);
  else { await pay(env, d.a, d.stake, 'Дуэль: ничья, ставка вернулась', now); await pay(env, d.b, d.stake, 'Дуэль: ничья, ставка вернулась', now); }
  // рейтинг дуэлей
  const ps = (await env.DB.prepare('SELECT tg_id, duel_r FROM players WHERE tg_id IN (?1, ?2)').bind(d.a, d.b).all()).results || [];
  const ra = (ps.find(p => p.tg_id === d.a) || {}).duel_r || 1000, rb = (ps.find(p => p.tg_id === d.b) || {}).duel_r || 1000;
  const ea = 1 / (1 + Math.pow(10, (rb - ra) / 400)), sa = win === d.a ? 1 : win === d.b ? 0 : 0.5, K = 32;
  const na = Math.round(ra + K * (sa - ea)), nb = Math.round(rb + K * ((1 - sa) - (1 - ea)));
  await env.DB.batch([
    env.DB.prepare('UPDATE players SET duel_r = ?2, duel_w = duel_w + ?3, duel_l = duel_l + ?4 WHERE tg_id = ?1').bind(d.a, na, sa === 1 ? 1 : 0, sa === 0 ? 1 : 0),
    env.DB.prepare('UPDATE players SET duel_r = ?2, duel_w = duel_w + ?3, duel_l = duel_l + ?4 WHERE tg_id = ?1').bind(d.b, nb, sa === 0 ? 1 : 0, sa === 1 ? 1 : 0)
  ]);
  const line = `«${escH(d.a_cafe)}» ${d.a_score} : ${bScore} «${escH(d.b_cafe)}»`;
  const res = win ? `Победа «${escH(winCafe)}»${d.stake ? ', выигрыш ' + fmt(prize) + ' ₽' : ''}.` : 'Ничья, ставки вернулись.';
  await dm(env, d.a, `Дуэль «Помнить заказ» закончилась.\n${line}\n${res}`);
  await dm(env, d.b, `Дуэль «Помнить заказ» закончилась.\n${line}\n${res}`);
  // громкий пост: большая ставка, победа над топ-3, разгром или выигранный реванш
  if (false && win && env.CHANNEL_ID) { // мгновенные посты выключены: теперь сводка дня в 21:00
    let loud = '';
    if (d.stake >= LOUD_STAKE) loud = 'stake';
    else if (Math.abs(d.a_score - bScore) >= 20) loud = 'crush';
    else if (d.rematch && win === d.a) loud = 'rematch';
    else { const top = (await env.DB.prepare('SELECT tg_id FROM season WHERE season = ?1 ORDER BY sp DESC LIMIT 3').bind(sezId(now)).all()).results || []; if (top.some(t => t.tg_id === lose)) loud = 'top'; }
    if (loud) {
      const ws = Math.max(d.a_score, bScore), ls = Math.min(d.a_score, bScore);
      const head = { stake: 'Дуэль на крупную ставку', crush: 'Разгром в дуэли', rematch: 'Реванш удался', top: 'Топ сезона пошатнулся' }[loud];
      const tail = loud === 'top' ? `«${escH(loseCafe)}» сейчас в топ-3 сезона, но память подвела.` : loud === 'rematch' ? `«${escH(winCafe)}» проиграли прошлый раз и вернулись за своим.` : loud === 'crush' ? `Пять гостей, ${ws} очков из 50 против ${ls}. Кто-то перепутал раф с американо.` : 'Ставку забрали целиком.';
      const html = `<b>${head}</b>\n\nКофейня «${escH(winCafe)}» обыграла «${escH(loseCafe)}» в «Помнить заказ»: ${ws} на ${ls}.${d.stake ? `\nВыигрыш: ${fmt(prize)} ₽.` : ''}\n${tail}\n\nВызвать на дуэль можно из рейтинга сезона в игре.`;
      try { const r = await post(env, origin, 'events.jpg', html); if (r) await env.DB.prepare('UPDATE duel SET posted = ?2 WHERE id = ?1').bind(d.id, r.id).run(); } catch {}
    }
  }
  return { win, prize, a: d.a_score, b: bScore, rA: na, rB: nb };
}

export async function onRequestPost() { return json({ok:false,error:'Режим закрыт'},410); }
