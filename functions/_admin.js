import {goalInfo} from './_goal.js';
import {adminPanel,adminPanelPage,adminIconsView} from './_admin-ui.js';
import {ASSET_GROUPS,ADMIN_ASSETS,adminSnapshot,assetEntries,validateAssetAction,applyAssetAction,restrictions} from './_admin-assets.js';
import {cafeNameExpr,cafeNameQuery} from './_cafe-public.js';
// Админка в боте: одна панель-сообщение с кнопками, которое редактируется на месте.
// Состояние игры хранится на устройстве игрока, поэтому изменения ставятся в очередь (admin_ops)
// и применяются игрой при следующем выходе на связь.
import { ADMINS, tgApi, mskDay, SHOP, bindReferrer, sezId, sezBounds, SEZ_NAMES } from './_lib.js';
import { getMaint, setMaint, MAINT_TEXT } from './_maint.js';
import { post as channelPost } from './_channel.js';
import { promoCallback, promoInput, promoPostText } from './_promo.js';
import { GUIDE } from './_guide.js';
import { statsText } from './_stats.js';

const fmt = n => Math.round(Number(n) || 0).toLocaleString('ru-RU').replace(/ |,/g, ' ');
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const CITY = { msk: 'Москва', spb: 'Петербург', kzn: 'Казань', sochi: 'Сочи', nsk: 'Новосибирск', kgd: 'Калининград' };
const ago = ts => { if (!ts) return 'никогда'; const m = Math.round((Date.now() - ts) / 60000); if (m < 2) return 'только что'; if (m < 60) return m + ' мин назад'; const h = Math.round(m / 60); if (h < 48) return h + ' ч назад'; return Math.round(h / 24) + ' дн назад'; };
const short = ts => { if (!ts) return '—'; const m = Math.round((Date.now() - ts) / 60000); if (m < 3) return 'в игре'; if (m < 60) return m + ' мин'; const h = Math.round(m / 60); if (h < 48) return h + ' ч'; return Math.round(h / 24) + ' дн'; };
const when = ts => new Date(ts).toLocaleString('ru-RU', { timeZone: 'Europe/Moscow', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
const OPN = { refgift: 'Реферальный бонус', level: 'Уровень', cash: 'Покупка денег', give: 'Начислено', take: 'Списано', set: 'Баланс', wipe: 'Удаление', ent: 'Покупки обновлены', msg: 'Сообщение', fpraise: 'Похвала от друга', fgift: 'Чаевые от друга', fprank: 'Таракан от друга', rename: 'Переименование', staff: 'Легенда в команду', grant: 'Выдано', xp: 'Опыт', sp: 'Очки сезона', badge: 'Значок', badgepin: 'Закреплённый значок', badgeunpin: 'Снято закрепление значка', manage:'Изменение имущества' };
const STYLES = Object.entries(SHOP).filter(([id])=>id.startsWith('int_')||/^frame_coffee_/.test(id)).map(([id,p])=>[id,p.title]);
const COVERS = [['updates.jpg', 'Обновления'], ['events.jpg', 'События'], ['banner.jpg', 'Баннер'], ['hall.jpg', 'Новый зал']];
const PAGE = 10;
const MONEY_LEGS = ['Зачисление от инвестора', 'Отправили шейхи', 'Возврат НДС', 'Наследство двоюродной тёти', 'Компенсация от поставщика'];
const ONLINE_MS = 3 * 60000;
const ACTIVE_PLAYER = 'COALESCE(banned,0) = 0';
const B = (text, data) => ({ text, callback_data: data });
const HOME = [B('Главное', 'p:home')];

export function parseAmount(s) {
  if (!s) return NaN;
  let t = String(s).toLowerCase().replace(/\s|_/g, '').replace(',', '.');
  let mul = 1;
  if (/(млн|m|kk)$/.test(t)) { mul = 1e6; t = t.replace(/(млн|m|kk)$/, ''); }
  else if (/(к|k|тыс)$/.test(t)) { mul = 1e3; t = t.replace(/(к|k|тыс)$/, ''); }
  const n = Number(t) * mul;
  return Number.isFinite(n) ? Math.round(n) : NaN;
}
async function addOp(env, id, op, amount, text, by) {
  await env.DB.prepare('INSERT INTO admin_ops (tg_id, op, amount, text, created_at, by_admin) VALUES (?1, ?2, ?3, ?4, ?5, ?6)').bind(id, op, amount ?? null, text ?? null, Date.now(), by).run();
}
async function findPlayers(env, q) {
  q = String(q || '').trim().replace(/^@/, '');
  if (!q) return [];
  if (/^\d{3,15}$/.test(q)) { const r = await env.DB.prepare('SELECT * FROM players WHERE tg_id = ?1').bind(Number(q)).first(); if (r) return [r]; }
  const term='%'+cafeNameQuery(q)+'%';
  return (await env.DB.prepare(`SELECT p.* FROM players p WHERE ${cafeNameExpr('p.cafe')} LIKE ?1 ESCAPE '\\' OR ${cafeNameExpr('p.first_name')} LIKE ?1 ESCAPE '\\' OR lower(p.username) LIKE ?1 ESCAPE '\\' ORDER BY p.last_seen DESC LIMIT 12`).bind(term).all()).results||[];
}
const playerBtn = p => B(`${(p.first_name || '?').slice(0, 16)} · «${(p.cafe || '?').slice(0, 16)}» · ур. ${p.level} · ${short(p.last_seen)}${p.banned ? ' · бан' : ''}`, 'p:u:' + p.tg_id);

/* ---------- состояние ожидания ввода ---------- */
async function getState(env, id) { if(env.control)return env.control.state; return await env.DB.prepare('SELECT * FROM admin_state WHERE tg_id = ?1').bind(id).first(); }
async function setState(env, id, mode, data, chat, msg) { if(env.control){env.control.state={mode,data:data?JSON.stringify(data):null,chat,msg_id:msg,at:Date.now()};return;} await env.DB.prepare('INSERT OR REPLACE INTO admin_state (tg_id, mode, data, chat, msg_id, at) VALUES (?1, ?2, ?3, ?4, ?5, ?6)').bind(id, mode, data ? JSON.stringify(data) : null, chat, msg, Date.now()).run(); }
async function clearState(env, id) { if(env.control){env.control.state=null;return;} await env.DB.prepare('UPDATE admin_state SET mode = NULL, data = NULL WHERE tg_id = ?1').bind(id).run(); }
const ask = (title, hint, back) => ({ text: `<b>${title}</b>\n\n${hint}\n\n<i>Жду сообщение. Можно нажать «Отмена».</i>`, kb: [[B('Отмена', back || 'p:home')]] });

/* ---------- экраны ---------- */
async function vHome(env) {
  const now = Date.now(), today = Date.parse(mskDay(now) + 'T00:00:00+03:00');
  const q = (sql, ...b) => env.DB.prepare(sql).bind(...b).first();
  const [total, online, newT, actT, pay] = await Promise.all([
    q('SELECT COUNT(*) n FROM players'), q('SELECT COUNT(*) n FROM players WHERE '+ACTIVE_PLAYER+' AND last_seen >= ?1', now - ONLINE_MS),
    q('SELECT COUNT(*) n FROM players WHERE created_at >= ?1', today), q('SELECT COUNT(*) n FROM players WHERE last_seen >= ?1', today),
    q('SELECT COALESCE(SUM(CASE WHEN created_at >= ?1 THEN stars ELSE 0 END),0) t, COALESCE(SUM(CASE WHEN created_at >= ?2 THEN stars ELSE 0 END),0) w, COALESCE(SUM(stars),0) a FROM purchases WHERE refunded = 0 AND stars > 0', today, now - 7 * 86400000)
  ]);
  const lines = [
    '<b>Brew Crew · управление</b>', '',
    '<b>Игроки</b>',
    `👥 Активны за 3 минуты: <b>${fmt(online.n)}</b>`,
    `📅 Сегодня: <b>${fmt(actT.n)}</b> · новых: <b>${fmt(newT.n)}</b>`,
    `☕ Всего: <b>${fmt(total.n)}</b>`, '',
    '<b>Поступления в Stars</b>',
    `⭐ Сегодня: <b>${fmt(pay.t)}</b> · 7 дней: <b>${fmt(pay.w)}</b> · всего: <b>${fmt(pay.a)}</b>`,
  ];
  return {metrics:{online:online.n,today:actT.n,newPlayers:newT.n,total:total.n,stars:pay.t,week:pay.w,allStars:pay.a},banner:'admin/home.png',text:lines.join('\n'),kb:[
    [B('Найти игрока','p:find'),B('Все игроки','p:pl:last:0')],
    [B('Сообщения','p:messages'),B('Отчёты','p:reports')],
    [B('Настройки','p:ops'),B('Обновить','p:home')],
    [B('Цель района','p:goal')],
  ]};
}
function vReports(){
  return {text:'<b>Отчёты</b>\n\nИгроки, сезон, покупки и поставки.',kb:[
    [B('Возвраты игроков','p:retention')],
    [B('Статистика игры','p:stats:7'),B('Сейчас в игре','p:pl:on:0')],
    [B('Сезон и пропуск','p:sz'),B('Покупки','p:buy')],
    [B('Поставки','p:supstats'),B('Рефералы','p:refs')],
    HOME,
  ]};
}
function vMessages(){
  return {text:'<b>Сообщения</b>\n\nВыбери получателей. Перед отправкой увидишь текст и кому он уйдёт.',kb:[
    [B('Отправить всем игрокам','p:all')],
    [B('Выбрать игрока','p:find')],
    HOME,
  ]};
}
const SORTS = { last: ['По последнему входу', 'ORDER BY last_seen DESC'], new: ['Новые', 'ORDER BY created_at DESC'], rich: ['По заработку', 'ORDER BY earned DESC'], lvl: ['По уровню', 'ORDER BY level DESC, earned DESC'], on: ['Сейчас в игре', 'ORDER BY last_seen DESC'] };
async function vMaint(env, note) {
  const m = await getMaint(env);
  const since = m.on && m.at ? ` с ${new Date(m.at + 3 * 3600000).toISOString().slice(11, 16)} МСК` : '';
  return { text: `<b>Техработы: ${m.on ? 'ВКЛЮЧЕНЫ' + since : 'выключены'}</b>${note ? '\n\n' + note : ''}\n\nКогда включены, игроки видят заглушку с этим текстом и кнопкой канала, игра у них на паузе и ничего не сохраняет на сервер. Ты и второй админ играете как обычно. Включение и выключение проверяется каждые 15 секунд. Перед включением сохраняются резервные копии кофеен. Время техработ исключается из офлайн-расчёта. Новые функции сначала проверяйте в Админской.\n\n<b>Текст заглушки:</b>\n${esc(m.text)}`,
    kb: [[m.on ? B('Выключить техработы', 'p:mt0') : B('Включить техработы', 'p:mt1')], [B('Изменить текст', 'p:mtx'), B('Текст по умолчанию', 'p:mtd')], HOME] };
}
async function vPlayers(env, sort, page) {
  const s = Object.hasOwn(SORTS,sort) ? sort : 'last'; page = Math.max(0, page | 0);
  const where = s === 'on' ? 'WHERE '+ACTIVE_PLAYER+' AND last_seen >= ' + (Date.now() - ONLINE_MS) : '';
  const total = (await env.DB.prepare(`SELECT COUNT(*) n FROM players ${where}`).first()).n;
  const pages = Math.max(1, Math.ceil(total / PAGE));
  page = Math.min(page,pages-1);
  const rows = (await env.DB.prepare(`SELECT * FROM players ${where} ${SORTS[s][1]}, tg_id ASC LIMIT ${PAGE} OFFSET ${page * PAGE}`).all()).results || [];
  const kb = rows.map(p => [playerBtn(p)]);
  const nav = []; if (page > 0) nav.push(B('‹ Назад', `p:pl:${s}:${page - 1}`)); nav.push(B(`${page + 1} из ${pages}`, `p:pl:${s}:${page}`)); if (page < pages - 1) nav.push(B('Дальше ›', `p:pl:${s}:${page + 1}`));
  kb.push(nav);
  kb.push(Object.keys(SORTS).filter(k => k !== s && k !== 'on').slice(0, 3).map(k => B(SORTS[k][0], `p:pl:${k}:0`)));
  kb.push([B('Найти игрока', 'p:find'), ...HOME]);
  return { text: `<b>${SORTS[s][0]}</b> · ${s === 'on' ? 'в игре' : 'всего'}: ${total}${rows.length ? '' : '\n\nНикого.'}\n\nНажми на игрока, чтобы открыть карточку.`, kb };
}
async function vCard(env, id, note) {
  const p = await env.DB.prepare('SELECT * FROM players WHERE tg_id = ?1').bind(id).first();
  if (!p) return { text: `Игрок <code>${id}</code> не найден. Возможно, аккаунт удалён.`, kb: [[B('‹ К списку', 'p:pl:last:0'), ...HOME]] };
  const [pend, pay, sub] = await Promise.all([
    env.DB.prepare('SELECT COUNT(*) n FROM admin_ops WHERE tg_id = ?1 AND applied_at IS NULL').bind(id).first(),
    env.DB.prepare('SELECT COALESCE(SUM(stars),0) s, COUNT(*) n FROM purchases WHERE tg_id = ?1 AND refunded = 0 AND stars > 0').bind(id).first(),
    env.DB.prepare("SELECT MAX(expires_at) e FROM purchases WHERE tg_id = ?1 AND item = 'sub_owner' AND refunded = 0").bind(id).first(),
  ]);
  const lines = [
    `<b>☕ ${esc(p.cafe || 'Кофейня без названия')}</b>`,
    `${esc(p.first_name || 'Игрок')}${p.username ? ' · @'+esc(p.username) : ''}${p.banned ? ' · заблокирован' : ''}`,
    `ID <code>${p.tg_id}</code> · ${ago(p.last_seen)}`, '',
    `📈 Уровень <b>${p.level}</b> · залов ${p.rooms || 1}`,
    `💰 Баланс при последней синхронизации: <b>${fmt(p.money)} ₽</b>`,
    `⭐ Покупок: ${pay.n} · оплачено ${fmt(pay.s)} Stars`,
    ...(sub?.e>Date.now() ? ['🔑 Подписка до '+new Date(sub.e).toLocaleDateString('ru-RU',{timeZone:'Europe/Moscow'})] : []),
    ...(pend.n ? ['📋 Операций в очереди: '+pend.n] : []),
    ...(note ? ['', '<i>'+esc(note)+'</i>'] : []),
  ];
  return {banner:'admin/account.png',text:lines.join('\n'),kb:[
    [B('Отправить сообщение','p:umsg:'+id)],
    [B('Баланс','p:um:'+id),B('Имущество и награды','p:inv:'+id)],
    [B('Аккаунт и связи','p:account:'+id)],
    [B('‹ Все игроки','p:pl:last:0'),B('Обновить','p:u:'+id),...HOME],
  ]};
}
async function vFriends(env, id) {
  const rows = (await env.DB.prepare('SELECT tg_id, first_name, username, cafe, city, level, earned, last_seen, created_at, sessions, ref_paid FROM players WHERE referrer = ?1 ORDER BY created_at DESC LIMIT 30').bind(id).all()).results || [];
  const lines = [`<b>Друзья игрока</b> <code>${id}</code>`, ''];
  if (!rows.length) lines.push('Никого не привёл.');
  rows.forEach((f, i) => lines.push(`${i + 1}. <b>${esc(f.first_name || '?')}</b>${f.username ? ' @' + esc(f.username) : ''} · «${esc(f.cafe || 'не открыл')}» · ур. ${f.level} · ${fmt(f.earned)} ₽ · заходов ${f.sessions} · ${short(f.last_seen)}${f.ref_paid ? ' · награда выдана' : ''}`));
  const kb = []; for (let i = 0; i < rows.length && i < 20; i += 2) kb.push(rows.slice(i, i + 2).map(f => B((f.first_name || '?').slice(0, 18) + ' · ' + f.level, 'p:u:' + f.tg_id)));
  kb.push([B('‹ Карточка', 'p:u:' + id), ...HOME]);
  return { text: lines.join('\n'), kb };
}
const SEASON_PURCHASES = "item IN ('pass','pass15','pass_boost15') AND refunded = 0 AND created_at >= ?2 AND created_at < ?3";
const ACTIVE_SEASON_PASSES = `WITH active_passes AS (
  SELECT u.tg_id, MAX(u.item IN ('pass15','pass_boost15')) plus
  FROM purchases u
  LEFT JOIN cache b ON b.key = 'admin_entitlements_' || u.tg_id
  WHERE ${SEASON_PURCHASES}
    AND NOT COALESCE(json_extract(CASE WHEN json_valid(b.val) THEN b.val ELSE '{}' END, '$.' || u.item), 0)
  GROUP BY u.tg_id HAVING MAX(u.item IN ('pass','pass15'))=1
)`;
function seasonPlayerButtons(rows) {
  const kb = [];
  for (let i = 0; i < Math.min(rows.length, 10); i += 2)
    kb.push(rows.slice(i, i + 2).map(r => B((r.first_name || '?').slice(0, 16) + ' · ' + r.sp, 'p:u:' + r.tg_id)));
  return kb;
}
async function vSeason(env) {
  const sz = sezId(), [start, end] = sezBounds(sz);
  const [rank, totals] = await Promise.all([
    env.DB.prepare(`${ACTIVE_SEASON_PASSES}
      SELECT s.tg_id,s.sp,s.cafe,s.first_name,p.badge_name,a.tg_id IS NOT NULL pass
      FROM season s LEFT JOIN players p ON p.tg_id=s.tg_id LEFT JOIN active_passes a ON a.tg_id=s.tg_id
      WHERE s.season=?1 ORDER BY s.sp DESC,s.tg_id LIMIT 20`).bind(sz,start,end).all(),
    env.DB.prepare(`${ACTIVE_SEASON_PASSES}
      SELECT COUNT(CASE WHEN item!='pass_boost15' AND stars > 0 THEN 1 END) paid,
        COUNT(CASE WHEN item!='pass_boost15' AND stars = 0 THEN 1 END) granted,
        COALESCE(SUM(CASE WHEN item!='pass_boost15' THEN stars END),0) stars,
        COUNT(CASE WHEN item='pass_boost15' AND stars > 0 THEN 1 END) boosts,
        COALESCE(SUM(CASE WHEN item='pass_boost15' THEN stars END),0) boost_stars,
        (SELECT COUNT(*) FROM active_passes) owners,
        (SELECT COUNT(*) FROM season WHERE season = ?1) players
      FROM purchases WHERE ${SEASON_PURCHASES}`).bind(sz,start,end).first()
  ]);
  const rows = rank.results || [];
  const lines = [`<b>Сезон «${esc(SEZ_NAMES[sz] || sz)}»</b>`, '',
    `Оплачено: ${fmt(totals.paid)} · Stars: ${fmt(totals.stars)}`,
    `Выдано без оплаты: ${fmt(totals.granted)} · действующих владельцев: ${fmt(totals.owners)}`,
    `Апгрейдов +15 куплено: ${fmt(totals.boosts)} · Stars: ${fmt(totals.boost_stars)}`,
    `Игроков в рейтинге: ${fmt(totals.players)} · в топ-20 с пропуском: ${rows.filter(r=>r.pass).length}`, '',
    '<b>Топ по очкам сезона</b>'];
  if (!rows.length) lines.push('Пока пусто.');
  rows.forEach((r, i) => lines.push(`${i + 1}. «${esc(r.cafe || '?')}» — ${esc(r.first_name || '')} · ${fmt(r.sp)} оч. · ступень ${Math.min(50, Math.floor(r.sp / 160))}${r.pass ? ' · <b>пропуск</b>' : ''}${r.badge_name ? ' · ' + esc(r.badge_name) : ''}`));
  return { text: lines.join('\n'), kb: [...seasonPlayerButtons(rows),[B('Только с пропуском','p:szp'),B('Обновить','p:sz')],HOME] };
}
async function vSeasonPass(env) {
  const sz = sezId(), [start, end] = sezBounds(sz);
  const rows = (await env.DB.prepare(`${ACTIVE_SEASON_PASSES}
    SELECT a.tg_id, p.first_name, p.cafe, COALESCE(s.sp, 0) sp, a.plus
    FROM active_passes a LEFT JOIN players p ON p.tg_id=a.tg_id
    LEFT JOIN season s ON s.tg_id=a.tg_id AND s.season=?1
    ORDER BY sp DESC,a.tg_id LIMIT 30`).bind(sz,start,end).all()).results || [];
  const lines = [`<b>Владельцы пропуска «${esc(SEZ_NAMES[sz] || sz)}»</b>`, ''];
  if (!rows.length) lines.push('Действующих пропусков пока нет.');
  rows.forEach((r, i) => lines.push(`${i + 1}. «${esc(r.cafe || '?')}» — ${esc(r.first_name || r.tg_id)} · ${fmt(r.sp)} оч. · ступень ${Math.min(50, Math.floor(r.sp / 160))}${r.plus ? ' · +15' : ''}`));
  return { text:lines.join('\n'),kb:[...seasonPlayerButtons(rows),[B('‹ Сезон','p:sz'),B('Обновить','p:szp')],HOME] };
}
async function vRefs(env) {
  const rows = (await env.DB.prepare('SELECT r.referrer id, COUNT(*) n, COALESCE(SUM(CASE WHEN r.level >= 3 OR r.ref_paid = 1 THEN 1 ELSE 0 END),0) act, COALESCE(SUM(r.ref_paid),0) paid, p.first_name, p.cafe FROM players r LEFT JOIN players p ON p.tg_id = r.referrer WHERE r.referrer IS NOT NULL GROUP BY r.referrer ORDER BY n DESC LIMIT 20').all()).results || [];
  const last = (await env.DB.prepare('SELECT tg_id, first_name, cafe, level, created_at, referrer FROM players WHERE referrer IS NOT NULL ORDER BY created_at DESC LIMIT 10').all()).results || [];
  const lines = ['<b>Рефералы</b>', '', '<b>Кто больше привёл</b>'];
  if (!rows.length) lines.push('Пока никто никого не привёл.');
  rows.forEach((r, i) => lines.push(`${i + 1}. ${esc(r.first_name || '?')} («${esc(r.cafe || '?')}») — ${r.n}, достигли 3 ур.: ${r.act}, наград ${r.paid}`));
  if (last.length) { lines.push('', '<b>Последние пришедшие по ссылке</b>'); last.forEach(f => lines.push(`${esc(f.first_name || '?')} · ур. ${f.level} · ${when(f.created_at)} · от <code>${f.referrer}</code>`)); }
  let log = []; try { log = (await env.DB.prepare('SELECT l.tg_id, l.ref, l.src, l.res, l.at, p.first_name FROM ref_log l LEFT JOIN players p ON p.tg_id = l.tg_id ORDER BY l.id DESC LIMIT 10').all()).results || []; } catch {}
  const RES = { ok: 'засчитан', self: 'своя ссылка', no_inviter: 'пригласивший не найден', circular: 'пригласивший сам пришёл от него', has_other: 'уже от другого', too_old: 'старый игрок' };
  const SRC = { bot: 'бот', app: 'игра', admin: 'админ' };
  if (log.length) { lines.push('', '<b>Журнал переходов по ссылкам</b>'); log.forEach(l => lines.push(`${when(l.at)} · ${esc(l.first_name || l.tg_id)} → <code>${l.ref}</code> · ${SRC[l.src] || l.src || ''} · ${RES[l.res] || l.res}`)); }
  const kb = []; for (let i = 0; i < rows.length && i < 10; i += 2) kb.push(rows.slice(i, i + 2).map(r => B((r.first_name || '?').slice(0, 18) + ' · ' + r.n, 'p:ufr:' + r.id)));
  kb.push([B('Обновить', 'p:refs'), ...HOME]);
  return { text: lines.join('\n'), kb };
}
const vMoney = id => ({ text: '<b>Деньги игрока</b>\n\nКнопки сразу ставят операцию в очередь. «Своя сумма» — пришли число: 50000, 250к, 1.5млн.', kb: [
  [B('+100 тыс', `p:mg:${id}:100000`), B('+1 млн', `p:mg:${id}:1000000`), B('+10 млн', `p:mg:${id}:10000000`)],
  [B('−100 тыс', `p:mt:${id}:100000`), B('−1 млн', `p:mt:${id}:1000000`), B('Обнулить', `p:mz:${id}`)],
  [B('Начислить свою', `p:mc:${id}:give`), B('Списать свою', `p:mc:${id}:take`), B('Поставить ровно', `p:mc:${id}:set`)],
  [B('‹ Карточка', 'p:u:' + id), ...HOME]] });
async function vStyles(env, id) {
  const owned = ((await env.DB.prepare("SELECT item FROM purchases WHERE tg_id = ?1 AND (item LIKE 'int_%' OR item LIKE 'frame_%') AND refunded = 0").bind(id).all()).results || []).map(r => r.item);
  return { text: '<b>Стили, рамки и подписка</b>\n\nВыданное появится у игрока при входе. Стиль и рамка включаются в Настройках игры.', kb: [
    ...STYLES.map(([k, n]) => [B(owned.includes(k) ? n + ' · уже есть' : 'Выдать «' + n + '»', owned.includes(k) ? 'p:ust:' + id : `p:gi:${id}:${k}`)]),
    [B('Подписка «Владелец» +30 дней', `p:gs:${id}`)],
    [B('Пропуск текущего сезона', `p:gp:${id}`)],
    [B('‹ Карточка', 'p:u:' + id), ...HOME]] };
}
const GRANTS = { upg5: 'Основной зал: улучшения +5', stock: 'Полный склад', rep: 'Рейтинг +0,5', party: 'Команде настроение 100', kitchen: 'Кухня +1 ступень', buyout: 'Выкуп помещения', roaster: 'Своя обжарка', goldm: 'Золотая кофемашина' };
const DECOR_N = {};
function opSummary(o){if(o.op==='manage'){try{const d=JSON.parse(o.text);return ({give:'➕ Выдано',take:'➖ Изъято',set:'✏️ Установлено'}[d.action]||'Изменено')+' · '+esc(d.title)+(['resource','stock','upgrade','supplier'].includes(d.kind)?' · '+d.amount:'');}catch{}}return esc(OPN[o.op]||o.op)+(o.amount!=null&&o.op!=='msg'?' '+fmt(o.amount):'');}
async function vHistory(env,id){const rows=(await env.DB.prepare('SELECT * FROM admin_ops WHERE tg_id=?1 ORDER BY id DESC LIMIT 12').bind(id).all()).results||[];return {text:'<b>История операций</b>\n\n'+(rows.length?rows.map(o=>when(o.created_at)+' · '+opSummary(o)+(o.applied_at?' · ✅ применено':' · ⏳ ожидает')).join('\n'):'Пока нет операций.'),kb:[[B('‹ Карточка','p:u:'+id),...HOME]]};}
async function vChannel(env) {
  if (!env.CHANNEL_ID) return { text: 'Канал не подключён: нет CHANNEL_ID в настройках Cloudflare.', kb: [HOME] };
  const r = (await env.DB.prepare("SELECT key, at, msg_id, caption FROM posts WHERE key != 'record' AND msg_id IS NOT NULL ORDER BY at DESC LIMIT 10").all()).results || [];
  return { text: '<b>Канал</b>\n\nПосты бота, которые можно править или удалять. Старые посты без номера здесь не показываются.', kb: [
    ...r.map(p => [B(`${when(p.at)} · ${String(p.caption || p.key).replace(/<[^>]+>/g, '').slice(0, 34)}`, 'p:po:' + p.key.slice(0, 50))]),
    [B('Новый пост', 'p:pn')], [...HOME]] };
}
async function vPost(env, key) {
  const p = await env.DB.prepare('SELECT * FROM posts WHERE key = ?1').bind(key).first();
  if (!p) return { text: 'Пост не найден.', kb: [[B('‹ Канал', 'p:ch'), ...HOME]] };
  return { text: `<b>Пост от ${when(p.at)}</b>\n\n${p.caption || '(без текста)'}`, kb: [[B('Изменить текст', 'p:pe:' + key.slice(0, 50)), B('Удалить', 'p:pd:' + key.slice(0, 50))], [B('‹ Канал', 'p:ch'), ...HOME]] };
}

const SUPPLIER_STATE = `WITH saves AS (
  SELECT at, CASE WHEN json_valid(val) THEN val ELSE '{}' END AS doc
  FROM cache WHERE key GLOB 'full_save_*_current'
), wallets AS (
  SELECT at, json_extract(doc,'$.data.supplierDrops.cupBalance') cups,
    json_extract(doc,'$.data.supplierDrops.opened') opened
  FROM saves WHERE json_type(doc,'$.data.supplierDrops.cupBalance')='integer'
)`;
async function vSupplierStats(env) {
  const row=await env.DB.prepare(`${SUPPLIER_STATE}
    SELECT count(*) players, COALESCE(sum(max(cups,0)),0) cups,
      COALESCE(sum(max(COALESCE(opened,0),0)),0) opened, max(at) last
    FROM wallets`).first();
  const lines=['<b>Поставки с сюрпризом</b>','',
    `Кофеен с данными о поставках: ${fmt(row.players)}`,
    `Мешков открыто за всё время: ${fmt(row.opened)}`,
    `Стаканов на балансах: ${fmt(row.cups)}`,
    '',row.last?`Последнее сохранение: ${when(row.last)} МСК. Цифры по последним серверным сохранениям.`:'Сохранений с общим балансом пока нет.'];
  return {text:lines.join('\n'),kb:[[B('Обновить','p:supstats'),...HOME]]};
}
async function vBuys(env) {
  const r = (await env.DB.prepare('SELECT b.*, p.first_name, p.cafe FROM purchases b LEFT JOIN players p ON p.tg_id = b.tg_id ORDER BY b.created_at DESC,b.charge_id LIMIT 15').all()).results || [];
  return { text: '<b>Покупки</b>\n\n' + (r.length ? r.map(b => `${when(b.created_at)} · ${esc(b.first_name || b.tg_id)} · ${esc((SHOP[b.item] || {}).title || b.item)} · ${b.stars > 0 ? fmt(b.stars) + ' Stars' : 'без оплаты'}${b.gift_from ? ' · подарок' : ''}${b.refunded ? ' · возврат' : ''}`).join('\n') : 'Пока ничего.'), kb: [[B('Обновить', 'p:buy'), ...HOME]] };
}
const confirm = (title, yes, no) => ({ text: `<b>${title}</b>\n\nТочно?`, kb: [[B('Да', yes), B('Нет', no)]] });

/* ---------- сообщения игрокам ---------- */
const MESSAGE_LIMIT = 500;
const messageText = text => 'Сообщение от команды Brew Crew:\n\n' + text;
async function messageRecipient(env,id){
  return env.DB.prepare('SELECT tg_id,first_name,cafe FROM players WHERE tg_id=?1').bind(id).first();
}
function messagePrompt(id, error = ''){
  const back=id?'p:u:'+id:'p:messages';
  return ask(id?'Сообщение игроку':'Сообщение всем игрокам',
    (error?esc(error)+'\n\n':'')+'Пришли текст одним сообщением, до '+MESSAGE_LIMIT+' символов.',back);
}
async function deliverPlayerMessage(env,id,message){
  try{
    return (await tgApi(env,'sendMessage',{chat_id:id,text:messageText(message)}))?.ok===true;
  }catch{
    return false;
  }
}
async function broadcast(env,msg,now,total){
  if(!total)return '<b>Рассылка не отправлена</b>\n\nПолучателей нет.';
  const cutoff=now-ONLINE_MS;
  const [recipients,offline]=await Promise.all([
    env.DB.prepare(`SELECT tg_id FROM players WHERE ${ACTIVE_PLAYER} AND (last_seen IS NULL OR last_seen<?1)
      ORDER BY last_seen DESC LIMIT 600`).bind(cutoff).all(),
    env.DB.prepare(`SELECT COUNT(*) n FROM players WHERE ${ACTIVE_PLAYER} AND (last_seen IS NULL OR last_seen<?1)`).bind(cutoff).first(),
  ]);
  let delivered=0,rejected=0;
  for(const p of recipients.results||[]){
    if(Date.now()-now>22000)break;
    if(await deliverPlayerMessage(env,p.tg_id,msg))delivered++;else rejected++;
    await new Promise(resolve=>setTimeout(resolve,40));
  }
  const remaining=Math.max(0,Number(offline?.n)-delivered-rejected);
  return ['<b>Рассылка поставлена в очередь</b>','',
    `Получат в игре при синхронизации: <b>${fmt(total)}</b>`,
    `Доставлено в Telegram: <b>${fmt(delivered)}</b>`,
    ...(rejected?[`Telegram не доставил: ${fmt(rejected)}`]:[]),
    ...(remaining?[`Ожидают входа в игру: ${fmt(remaining)}`]:[]),
  ].join('\n');
}

/* Current catalogue and an explicit review step for every inventory change. */
async function vInventory(env,id,note){
 const [snap,p,wallet]=await Promise.all([
   adminSnapshot(env,id),
   env.DB.prepare('SELECT cafe FROM players WHERE tg_id=?1').bind(id).first(),
   env.DB.prepare(`SELECT at, json_extract(val,'$.data.supplierDrops.cupBalance') cups,
     json_extract(val,'$.data.supplierDrops.opened') opened FROM cache WHERE key=?1
     AND json_type(CASE WHEN json_valid(val) THEN val ELSE '{}' END,'$.data.supplierDrops.cupBalance')='integer'`)
     .bind('full_save_'+id+'_current').first(),
 ]);
 const supplierLine=wallet?'\n\nПоставки: '+fmt(wallet.cups)+' стаканов · открыто '+fmt(wallet.opened)+' · сохранение '+when(wallet.at)+' МСК.':'';
 return {banner:'admin/inventory.png',text:'<b>Имущество · «'+esc(p?.cafe||id)+'»</b>\n\n'+(note?esc(note)+'\n\n':'')+'Выбери раздел, затем предмет и действие. Перед изменением появится подтверждение с игроком и точным количеством.\n\n'+(snap?'Снимок инвентаря: '+when(snap.at)+'. Сотрудники: '+snap.staff.length+' · предметы в рюкзаке: '+snap.inventory.length:'Игрок ещё не прислал инвентарь. Каталог выдачи доступен; личные предметы появятся после его входа.')+supplierLine+'\n\nИзъятие покупки отзывает доступ. Звёзды игроку автоматически не возвращаются.',kb:[...Object.entries(ASSET_GROUPS).reduce((rows,[k,n],i)=>{if(i%2===0)rows.push([]);rows.at(-1).push(B(n,'p:agroup:'+id+':'+k+':0'));return rows;},[]),[B('Найти предмет','p:afind:'+id),B('Выдать сотрудника','p:glmenu:'+id)],[B('‹ Карточка','p:u:'+id),...HOME]]};
}
async function vAssetPage(env,id,group,page=0){
 if(!ASSET_GROUPS[group])return vInventory(env,id);const entries=await assetEntries(env,id,group);page=Math.max(0,Math.min(Math.ceil(entries.length/8)-1,Number(page)||0));
 const start=page*8,kb=entries.slice(start,start+8).map((a,i)=>[B(a.title,'p:ait:'+id+':'+group+':'+(start+i))]);
 const nav=[];if(page>0)nav.push(B('‹ Назад','p:agroup:'+id+':'+group+':'+(page-1)));if(start+8<entries.length)nav.push(B('Дальше ›','p:agroup:'+id+':'+group+':'+(page+1)));if(nav.length)kb.push(nav);if(group==='badges')kb.push([B('Закрепить значок','p:pin:'+id),B('Снять закрепление','p:unpin:'+id)]);kb.push([B('‹ Имущество','p:inv:'+id),...HOME]);
 return{banner:'admin/'+({resources:'resources',staff:'staff',inventory:'items',badges:'badges'}[group]||'inventory')+'.png',text:'<b>'+esc(ASSET_GROUPS[group])+'</b>\n\n'+(entries.length?'Выбери предмет. Страница '+(page+1)+' из '+Math.ceil(entries.length/8)+'.':'Пока пусто. Снимок обновится при следующем входе игрока.')+(group==='resources'?'\nЕдиницы указаны в названии: для зерна — граммы, для молока и сиропа — миллилитры.':''),kb};
}
async function vAssetDetail(env,id,group,index){
 const a=(await assetEntries(env,id,group))[index];if(!a)return vAssetPage(env,id,group,0);const snap=await adminSnapshot(env,id);const block=await restrictions(env,id);let state='';
 if(a.kind==='product'){const p=SHOP[a.id];const row=await env.DB.prepare('SELECT 1 x FROM purchases WHERE tg_id=?1 AND item=?2 AND refunded=0').bind(id,a.id).first();const own=!!row||snap?.owned?.includes(a.id)||p.category&&snap?.owned?.includes(p.category+':'+p.skin);state=block[a.id]?'Доступ отозван':own?'Есть у игрока':'Не найден в последнем снимке';}
 if(a.kind==='reward')state=block[a.id]?'Доступ отозван':Object.hasOwn(block,a.id)||snap?.owned?.includes(a.id)?'Выдано игроку':'Не найдено в снимке';
 if(a.kind==='resource'){if(a.id==='money'||a.id==='level'){const p=await env.DB.prepare('SELECT money,level FROM players WHERE tg_id=?1').bind(id).first();state='По последнему снимку: '+fmt(a.id==='money'&&snap?snap.cash:p?.[a.id]||0);}else state='По снимку: '+fmt(snap?.[a.id]||0);}
 if(a.kind==='supplier')state='Архивные открытия: '+fmt(snap?.suppliers?.[a.id]||0)+'. Текущий баланс стаканов отображается в карточке имущества.';
 if(a.kind==='stock')state='По снимку: '+fmt(snap?.stock?.[a.id]||0);
 const amount=['resource','stock','upgrade','supplier'].includes(a.kind);const onlyTake=['staff','inventory','badge'].includes(a.kind);const choices=['staffgift','consumable','badgegift'].includes(a.kind)?['give']:a.kind==='resource'&&a.id==='level'?['set']:onlyTake?['take']:amount?['give','take','set']:['give','take'];
 return{banner:'admin/'+({resources:'resources',staff:'staff',inventory:'items',badges:'badges'}[group]||'inventory')+'.png',text:'<b>'+esc(a.title)+'</b>\n\n'+state+'\n\n'+(onlyTake?'Будет удалён именно выбранный объект.':amount?'Можно добавить, списать или установить точное значение.':a.kind==='product'?'Выдача бесплатная. Отзыв доступа не делает возврат платежа.':'Изменение применится при следующем выходе игры на связь.'),kb:[...choices.map(action=>[B({give:'Выдать',take:'Изъять',set:'Установить значение'}[action],'p:ap:'+id+':'+group+':'+index+':'+action)]),[B('‹ Назад','p:agroup:'+id+':'+group+':'+Math.floor(index/8)),...HOME]]};
}
async function assetConfirmation(env,id,data,admin){
 const d=validateAssetAction(data);if(!d)return{text:'Некорректное действие.',kb:[HOME]};const token=crypto.randomUUID().replaceAll('-','').slice(0,20);const player=await env.DB.prepare('SELECT cafe,first_name FROM players WHERE tg_id=?1').bind(id).first();if(!player)return{text:'Игрок не найден.',kb:[HOME]};
 await env.DB.prepare('INSERT INTO cache(key,val,at)VALUES(?1,?2,?3)').bind('admin_draft_'+token,JSON.stringify({admin,id,data:d,until:Date.now()+15*60000}),Date.now()).run();
 return{banner:'admin/confirm.png',text:'<b>Проверь изменение</b>\n\nИгрок: <b>'+esc(player.first_name||id)+'</b> · <code>'+id+'</code>\nКофейня: «'+esc(player.cafe||'?')+'»\nДействие: <b>'+{give:'выдать',take:'изъять',set:'установить'}[d.action]+'</b>\nОбъект: <b>'+esc(d.title)+'</b>'+(['resource','stock','upgrade','supplier'].includes(d.kind)?'\nКоличество / значение: <b>'+String(d.amount)+'</b>':'')+'\n\nПрименится при следующем выходе игры на связь. Действие попадёт в журнал.',kb:[[B('Подтвердить '+(d.action==='take'?'изъятие':'изменение'),'p:ago:'+token)],[B('Отмена','p:inv:'+id)]]};
}

/* ---------- вход: команда /admin ---------- */
let ORIGIN = 'https://brewcrew.pages.dev';
export async function adminCommand(env, chat, from, text, origin) {
  if (origin) ORIGIN = origin;
  const c = text.split(/\s+/)[0].toLowerCase().replace(/@\w+$/, '');
  if (c !== '/admin') return false;
  if (!ADMINS.includes(from)) { await tgApi(env, 'sendMessage', { chat_id: chat, text: 'Эта команда только для администраторов.' }); return true; }
  if(chat!==from)return true;
  await clearState(env, from);
  if(!/^\/admin(?:@\w+)?\s+menu$/i.test(text.trim())){
    const launch=await tgApi(env,'sendMessage',{chat_id:chat,text:'BREW CREW · Управление',reply_markup:{inline_keyboard:[
      [{text:'Открыть панель',web_app:{url:origin+'/control'}}],
      [B('Меню в чате','p:home')]
    ]}});
    if(launch?.ok)return true;
  }
  const v = await vHome(env);
  const r = await adminPanel(env,'sendMessage',{chat_id:chat},v,from);
  if (r && r.ok) await setState(env, from, null, null, chat, r.result.message_id);
  return true;
}

/* ---------- вход: текст от админа, когда панель ждёт ввод ---------- */
export async function adminInput(env, chat, from, msgId, text) {
  if (!ADMINS.includes(from)) return false;
  const st = await getState(env, from);
  if (!st || !st.mode) return false;
  const data = st.data ? JSON.parse(st.data) : {};
  const show = async v => { if(env.control){env.control.view=v;return;} await tgApi(env, 'deleteMessage', { chat_id: chat, message_id: msgId }); if (st.msg_id) { const r = await adminPanel(env,'editMessageText',{chat_id:st.chat,message_id:st.msg_id,screen:st.mode},v,from); if (r && r.ok) return; } const r2 = await adminPanel(env,'sendMessage',{chat_id:chat},v,from); if (r2 && r2.ok) await env.DB.prepare('UPDATE admin_state SET msg_id=?1 WHERE tg_id=?2 AND chat=?3 AND msg_id=?4').bind(r2.result.message_id,from,st.chat,st.msg_id).run(); };
  const done = async v => { await clearState(env, from); await show(v); };
  const m = st.mode;
  if(m==='pin_title'){const t=String(text).trim();if(t.length<2||t.length>40){await show(ask('Закреплённый значок','Нужно от 2 до 40 символов.','p:agroup:'+data.id+':badges:0'));return true;}await setState(env,from,'pin_dur',{id:data.id,title:t},st.chat,st.msg_id);await show({text:'<b>Закрепить «'+esc(t)+'»</b>\n\nНа какой срок?',kb:[[B('1 день','p:pind:'+data.id+':1'),B('3 дня','p:pind:'+data.id+':3'),B('7 дней','p:pind:'+data.id+':7')],[B('30 дней','p:pind:'+data.id+':30'),B('Навсегда','p:pind:'+data.id+':0')],[B('Отмена','p:agroup:'+data.id+':badges:0')]]});return true;}
  if(m==='asset_badge'){const title=String(text).trim();if(title.length<2||title.length>40){await show(ask('Название значка','Нужно от 2 до 40 символов.','p:inv:'+data.id));return true;}await done(await assetConfirmation(env,data.id,{kind:'badgegift',id:'newbadge',action:'give',title},from));return true;}
  if(m==='asset_amount'){
    const amount=data.data?.id==='rep'?Number(String(text).replace(',','.')):parseAmount(text),d=validateAssetAction({...data.data,amount});
    if(!d){await show(ask('Количество','Пришли целое неотрицательное число в пределах лимита.','p:inv:'+data.id));return true;}
    await done(await assetConfirmation(env,data.id,d,from));return true;
  }
  if(m==='asset_find'){
    const q=String(text).trim().toLowerCase();if(q.length<2){await show(ask('Найти предмет','Введи хотя бы две буквы.','p:inv:'+data.id));return true;}
    const matches=ADMIN_ASSETS.filter(x=>x.title.toLowerCase().includes(q)).slice(0,12);
    await done({banner:'admin/search.png',text:'<b>Поиск предмета</b>\n\n'+(matches.length?'Выбери результат.':'Не найдено. Попробуй другое название.'),kb:[...matches.map(a=>[B(a.title,'p:ait:'+data.id+':'+a.group+':'+ADMIN_ASSETS.filter(x=>x.group===a.group).indexOf(a))]),[B('Искать ещё','p:afind:'+data.id),B('‹ Имущество','p:inv:'+data.id)]]});return true;
  }
  if (m === 'find') { const r = await findPlayers(env, text); if (r.length === 1) { await done(await vCard(env, r[0].tg_id)); return true; } { await done({ text: r.length ? `<b>Нашлось: ${r.length}</b>\n\nВыбери игрока.` : 'Никого не нашлось. Попробуй ID, @ник, имя или название кофейни.', kb: [...r.map(p => [playerBtn(p)]), [B('Искать ещё', 'p:find'), ...HOME]] }); return true; } }
  if (m === 'mt') { const tx = String(text).trim().slice(0, 300); if (tx.length < 5) { await show({ text: 'Слишком коротко, пришли текст ещё раз.', kb: [[B('Отмена', 'p:mt')]] }); return true; } await setMaint(env, { text: tx }, from); await done(await vMaint(env, 'Текст обновлён.')); return true; }
  if (m === 'prcode' || m === 'pramt' || m === 'prleg') return await promoInput(env, m, text, from, show, done);
  if (m === 'leg') { const dr = await env.DB.prepare('SELECT val FROM cache WHERE key = ?1').bind('legdraft_' + from).first(); const d = dr ? JSON.parse(dr.val) : null; if (!d) { await done(await vHome(env)); return true; } const leg = String(text).slice(0, 80); await addOp(env, d.id, 'give', d.amount, leg, from); await done(await vCard(env, d.id, `Начислено: ${fmt(d.amount)} ₽ · ${leg}`)); return true; }
  if (m === 'amt' && data.op === 'give') { const a = parseAmount(text); if (!Number.isFinite(a) || a <= 0 || a > 1e12) { await show({ text: 'Не понял сумму. Примеры: 50000, 250к, 1.5млн', kb: [[B('Отмена', 'p:u:' + data.id)]] }); return true; }
    await env.DB.prepare('INSERT INTO cache (key, val, at) VALUES (?1, ?2, ?3) ON CONFLICT(key) DO UPDATE SET val = ?2, at = ?3').bind('legdraft_' + from, JSON.stringify({ id: data.id, amount: a }), Date.now()).run();
    await done({ text: `<b>${fmt(a)} ₽</b>

Как это появится в отчёте игрока? Игроки отыгрывают роль, поэтому у денег должна быть причина.`, kb: [...MONEY_LEGS.map((l, i) => [B(l, 'p:lg:' + i)]), [B('Случайная', 'p:lg:r'), B('Своя', 'p:lgc')], [B('Отмена', 'p:u:' + data.id)]] }); return true; }
  if (m === 'amt') { const a = parseAmount(text); if (!Number.isFinite(a) || a < 0 || a > 1e12) { await show({ text: 'Не понял сумму. Примеры: 50000, 250к, 1.5млн', kb: [[B('Отмена', 'p:u:' + data.id)]] }); return true; } await addOp(env, data.id, data.op, a, null, from); { await done(await vCard(env, data.id, `${OPN[data.op]}: ${fmt(a)} ₽. Применится при входе игрока`)); return true; } }
  if (m === 'ref') { const rid = Number(String(text).replace(/\D/g, '')); const p = await env.DB.prepare('SELECT tg_id, first_name, username FROM players WHERE tg_id = ?1').bind(data.id).first(); const ok = rid && p ? await bindReferrer(env, { id: p.tg_id, first_name: p.first_name, username: p.username }, rid, 'admin', true) : false; await done(await vCard(env, data.id, ok ? 'Привязан к ' + rid + '. Бонусы начислены' : 'Не получилось: проверь ID пригласившего')); return true; }
  if (m === 'sp') { const n = parseInt(String(text).replace(/\s/g, ''), 10); if (!(n >= 1 && n <= 100000)) { await show({ text: 'Нужно число от 1 до 100 000.', kb: [[B('Отмена', 'p:gv:' + data.id)]] }); return true; } await addOp(env, data.id, 'sp', n, null, from); await done(await vInventory(env,data.id, 'Очки сезона +' + n + ' придут при входе')); return true; }
  if (m === 'bd') { const t = String(text).trim().slice(0, 40); if (t.length < 2) { await show({ text: 'Слишком коротко.', kb: [[B('Отмена', 'p:gv:' + data.id)]] }); return true; } await addOp(env, data.id, 'badge', null, t, from); await done(await vInventory(env,data.id, 'Значок «' + t + '» придёт при входе')); return true; }
  if (m === 'xp') { const n = parseInt(String(text).replace(/\s/g, ''), 10); if (!(n >= 1 && n <= 1000000)) { await show({ text: 'Нужно число от 1 до 1 000 000.', kb: [[B('Отмена', 'p:gv:' + data.id)]] }); return true; } await addOp(env, data.id, 'xp', n, null, from); await done(await vInventory(env,data.id, 'Опыт +' + n + ' придёт при входе')); return true; }
  if (m === 'lvl') { const n = parseInt(text, 10); if (!(n >= 1 && n <= 60)) { await show({ text: 'Нужно число от 1 до 60.', kb: [[B('Отмена', 'p:u:' + data.id)]] }); return true; } await addOp(env, data.id, 'level', n, null, from); await env.DB.prepare('UPDATE players SET level = ?2 WHERE tg_id = ?1').bind(data.id, n).run(); { await done(await vCard(env, data.id, 'Уровень ' + n + ' поставится при входе игрока')); return true; } }
  if (m === 'ren') { const nn = text.trim().slice(0, 28); if (nn.length < 2) { await show({ text: 'Слишком коротко. Пришли новое название ещё раз.', kb: [[B('Отмена', 'p:u:' + data.id)]] }); return true; } await addOp(env, data.id, 'rename', null, nn, from); await env.DB.prepare('UPDATE players SET cafe = ?2 WHERE tg_id = ?1').bind(data.id, nn).run(); { await done(await vCard(env, data.id, 'Название поменяется в игре при входе')); return true; } }
  if (m === 'msg' || m === 'all') {
    const id=m==='msg'?data.id:null;
    const message=String(text).trim();
    if(!message||message.length>MESSAGE_LIMIT){
      await show(messagePrompt(id,'Нужно от 1 до '+MESSAGE_LIMIT+' символов.'));
      return true;
    }
    const recipient=id?await messageRecipient(env,id):null;
    if(id&&!recipient){await done(await vCard(env,id));return true;}
    const total=id?1:(await env.DB.prepare('SELECT COUNT(*) n FROM players WHERE '+ACTIVE_PLAYER).first()).n;
    if(!total){await done(vMessages());return true;}
    const token=crypto.randomUUID().replaceAll('-','').slice(0,16);
    await setState(env,from,'msg_ready',{id,message,token},st.chat,st.msg_id);
    const target=recipient?`${esc(recipient.first_name || id)} · «${esc(recipient.cafe || '—')}»`:`Все игроки · ${fmt(total)}`;
    await show({text:`<b>Проверь сообщение</b>\n\nПолучатель: <b>${target}</b>\n\n${esc(message)}`,kb:[
      [B(id?'Отправить игроку':'Отправить всем','p:msggo:'+token)],
      [B('Изменить текст',id?'p:umsg:'+id:'p:all'),B('Отмена',id?'p:u:'+id:'p:messages')],
    ]});
    return true;
  }
  if (m === 'pedit') { const p = await env.DB.prepare('SELECT msg_id FROM posts WHERE key = ?1').bind(data.key).first(); const r = p && p.msg_id ? await tgApi(env, 'editMessageCaption', { chat_id: env.CHANNEL_ID, message_id: p.msg_id, caption: text, parse_mode: 'HTML' }) : null; if (r && r.ok) await env.DB.prepare('UPDATE posts SET caption = ?2 WHERE key = ?1').bind(data.key, text).run(); await clearState(env, from); const v = await vPost(env, data.key); v.text = (r && r.ok ? '<i>Пост исправлен</i>\n\n' : '<i>Не получилось: ' + esc((r && r.description) || 'пост не найден') + '</i>\n\n') + v.text; await show(v); return true; }
  if (m === 'pnew') {
    await setState(env, from, 'pnewok', { img: data.img, text: text.slice(0, 1000) }, st.chat, st.msg_id);
    await show({ text: `<b>Превью поста</b> · обложка ${esc((COVERS.find(c => c[0] === data.img) || [0, ''])[1])}\n\n${text.slice(0, 1000)}`, kb: [[B('Опубликовать', 'p:pngo'), B('Изменить текст', 'p:pc:' + data.img)], [B('Отмена', 'p:ch')]] }); return true;
  }
  return false;
}

/* ---------- кнопки панели ---------- */
export async function adminCallback(env, cq) {
  const from = cq.from.id;
  const answer = (text, alert) => env.control ? (env.control.notice=text||'') : tgApi(env, 'answerCallbackQuery', { callback_query_id: cq.id, text: text || '', show_alert: !!alert });
  if (!ADMINS.includes(from)) { await answer('Только для администраторов'); return; }
  const chat = cq.message.chat.id, mid = cq.message.message_id;
  const parts = String(cq.data || '').split(':'); const act = parts[1];
  const edit = v => env.control ? (env.control.view=v) : adminPanel(env,'editMessageText',{chat_id:chat,message_id:mid,screen:act},v,from);
  const wait = async (mode, data, v) => { await setState(env, from, mode, data, chat, mid); await edit(v); await answer(''); };
  if (parts[0] !== 'p') { await answer('Старая кнопка. Открой /admin'); return; }
  if(act==='pg'){const ok=await adminPanelPage(env,cq);return answer(ok?'':'Страница устарела. Открой раздел заново.');}
  if(act==='icons'){await edit(await adminIconsView(env,from));return answer('');}
  const id = Number(parts[2]);
  // любое нажатие сбрасывает ожидание ввода, кроме подтверждений
  if (!['msggo', 'pngo', 'pind'].includes(act)) await setState(env, from, null, null, chat, mid);
  if (act === 'mt') { await edit(await vMaint(env)); return answer(''); }
  if (act === 'mt1') { await setMaint(env, { on: true }, from); await edit(await vMaint(env, 'Включено. Игроки увидят заглушку в течение минуты.')); return answer('Техработы включены'); }
  if (act === 'mt0') { await setMaint(env, { on: false }, from); await edit(await vMaint(env, 'Выключено. Игра у всех продолжится в течение минуты.')); return answer('Техработы выключены'); }
  if (act === 'mtd') { await setMaint(env, { text: MAINT_TEXT }, from); await edit(await vMaint(env, 'Вернул текст по умолчанию.')); return answer(''); }
  if (act === 'mtx') return wait('mt', {}, { text: 'Пришли новый текст заглушки одним сообщением (до 300 знаков). Например: «Обновляемся, вернёмся к 15:00 по Москве».', kb: [[B('Отмена', 'p:mt')]] });
  if (act === 'gd' || act === 'gdv' || act === 'gdi') {
    const vi = Math.max(0, Math.min(GUIDE.length - 1, Number(parts[2]) || 0)), G = GUIDE[vi];
    if (act === 'gdi') { const it = G.items[Number(parts[3]) || 0]; if (!it) return answer('Нет такого');
      await edit({ text: `<b>${esc(it.t)}</b>\n<i>Обновление ${G.v}</i>\n\n${esc(it.x)}`, kb: [[B('Назад', 'p:gdv:' + vi)], HOME] }); return answer(''); }
    const rows = G.items.map((it, i) => [B(it.t, 'p:gdi:' + vi + ':' + i)]);
    const vers = GUIDE.map((g, i) => B((i === vi ? '· ' : '') + g.v, 'p:gdv:' + i));
    await edit({ text: `<b>Что нового · ${G.v}</b> (${G.date})\n\nНажми на пункт, чтобы увидеть, как это работает и где найти в игре.`, kb: [...rows, vers, HOME] }); return answer('');
  }
  if (act && act.startsWith('pr')) {
    if (act === 'prp') { const pr = await env.DB.prepare('SELECT * FROM promos WHERE code = ?1').bind(parts[2]).first(); if (!pr) return answer('Нет такого'); const ok = await channelPost(env, ORIGIN, 'promo.jpg', promoPostText(pr)); return answer(ok ? 'Опубликовано в канале' : 'Не получилось опубликовать', !ok); }
    const r = await promoCallback(env, act, parts, from, edit, wait, ask, answer); if (r !== null) return r;
  }
  if (act === 'lg') { const dr = await env.DB.prepare('SELECT val FROM cache WHERE key = ?1').bind('legdraft_' + from).first(); const d = dr ? JSON.parse(dr.val) : null; if (!d) { await edit(await vHome(env)); return answer('Черновик потерян'); } const leg = parts[2] === 'r' ? null : MONEY_LEGS[Number(parts[2])] || null; await addOp(env, d.id, 'give', d.amount, leg, from); await edit(await vCard(env, d.id, `Начислено: ${fmt(d.amount)} ₽ · ${leg || 'случайная легенда'}`)); return answer('Готово'); }
  if (act === 'lgc') return wait('leg', null, ask('Своя легенда', 'Пришли, как это будет выглядеть в отчёте игрока. Например: «Отправили шейхи».', 'p:home'));
  if(act==='ops'){await edit({banner:'admin/home.png',text:'<b>Настройки</b>\n\nКанал, акции и обслуживание игры.',kb:[[B('Канал','p:ch'),B('Промокоды','p:prl')],[B('Техработы','p:mt')],HOME]});return answer('');}
  if(act==='account'){const p=await env.DB.prepare('SELECT banned FROM players WHERE tg_id=?1').bind(id).first();await edit({banner:'admin/account.png',text:'<b>Аккаунт игрока</b>\n\nИзменения аккаунта и связи с другими игроками.',kb:[[B('Переименовать','p:uren:'+id),B('Друзья','p:ufr:'+id)],[B('Изменить пригласившего','p:uref:'+id),B('Уровень','p:ulvl:'+id)],[B(p?.banned?'Разбанить':'Забанить','p:uban:'+id),B('Удалить аккаунт','p:udel:'+id)],[B('Операции игрока','p:uh:'+id)],[B('‹ Карточка','p:u:'+id),...HOME]]});return answer('');}
  if(act==='gi'||act==='gp'||act==='gs'){const sku=act==='gi'?parts[3]:act==='gp'?'pass':'sub_owner';await edit(await assetConfirmation(env,id,{kind:'product',id:sku,action:'give'},from));return answer('');}
  if(['ulvl','uxp','usp'].includes(act)){const resource={ulvl:'level',uxp:'xp',usp:'sp'}[act];return wait('asset_amount',{id,data:{kind:'resource',id:resource,action:resource==='level'?'set':'give'}},ask('Изменить '+{level:'уровень',xp:'опыт',sp:'очки сезона'}[resource],'Пришли новое значение / количество. Далее будет подтверждение.','p:inv:'+id));}
  if(act==='um'){await edit(await vAssetDetail(env,id,'resources',0));return answer('');}
  if(act==='inv'||act==='gv'||act==='ust'){await edit(await vInventory(env,id));return answer('');}
  if(act==='agroup'){await edit(await vAssetPage(env,id,parts[3],parts[4]));return answer('');}
  if(act==='ait'){await edit(await vAssetDetail(env,id,parts[3],Number(parts[4])));return answer('');}
  if(act==='afind')return wait('asset_find',{id},ask('Найти предмет','Пришли название из магазина.','p:inv:'+id));
  if(act==='pin')return wait('pin_title',{id},ask('Закреплённый значок','Пришли название от 2 до 40 символов. Значок будет показан рядом с кофейней, игрок не сможет его снять или сменить, пока не истечёт срок или ты не снимешь закрепление.','p:agroup:'+id+':badges:0'));
  if(act==='pind'){const st=await getState(env,from);const t=st&&st.data?JSON.parse(st.data).title:null;if(!t)return answer('Начни заново: «Закрепить значок»',true);const days=[0,1,3,7,30].includes(Number(parts[3]))?Number(parts[3]):3;await addOp(env,id,'badgepin',days,t,from);await setState(env,from,null,null,chat,mid);await edit(await vAssetPage(env,id,'badges',0));return answer('Значок «'+t+'» закреплён'+(days?' на '+days+' дн.':' навсегда')+'. Применится при входе игрока',true);}
  if(act==='unpin'){await addOp(env,id,'badgeunpin',null,null,from);await edit(await vAssetPage(env,id,'badges',0));return answer('Закрепление снимется при входе игрока',true);}
  if(act==='gl'){const level=[10,20,30].includes(Number(parts[3]))?Number(parts[3]):20;await edit(await assetConfirmation(env,id,{id:'legend'+level,kind:'staffgift',action:'give'},from));return answer('');}
  if(act==='glmenu'){await edit({text:'<b>Выдать сотрудника</b>\n\nСотрудник выйдет на смену при входе игрока.',kb:[[B('Легенда 10 уровня','p:gl:'+id+':10'),B('20 уровня','p:gl:'+id+':20')],[B('30 уровня','p:gl:'+id+':30')],[B('‹ Имущество','p:inv:'+id)]]});return answer('');}
  if(act==='ap'){
    const a=(await assetEntries(env,id,parts[3]))[Number(parts[4])];if(!a)return answer('Предмет не найден');
    if(a.kind==='badgegift')return wait('asset_badge',{id},ask('Название значка','Пришли название от 2 до 40 символов.','p:inv:'+id));
    const d={id:a.id,kind:a.kind,title:a.title,action:parts[5]};
    if(['resource','stock','upgrade','supplier'].includes(a.kind))return wait('asset_amount',{id,data:d},ask(a.title,'Действие: '+({give:'добавить',take:'списать',set:'установить'}[d.action]||'?')+'. Пришли количество'+(a.max?' (максимум '+fmt(a.max)+')':'')+'.','p:inv:'+id));
    await edit(await assetConfirmation(env,id,d,from));return answer('');
  }
  if(act==='ago'){
    const token=parts[2];if(!/^[a-f0-9]{20}$/.test(token))return answer('Некорректное подтверждение');
    const row=await env.DB.prepare('SELECT val FROM cache WHERE key=?1').bind('admin_draft_'+token).first();let draft;try{draft=JSON.parse(row?.val||'null');}catch{}
    if(!draft||draft.admin!==from||draft.until<Date.now())return answer('Подтверждение устарело. Выбери действие заново.',true);
    try{const changed=await applyAssetAction(env,draft.id,draft.data,from,token);await edit(await vInventory(env,draft.id,changed?'Изменение записано. Применится при выходе игры на связь.':'Это действие уже выполнено.'));return answer(changed?'Готово':'Уже выполнено');}catch(e){return answer(e.message,true);}
  }
  switch (act) {
    case 'retention': {
      const day=86400000, start=Date.parse(mskDay(Date.now())+'T00:00:00+03:00');
      const lines=['<b>Возвраты игроков</b>','7 полных дней регистраций для каждого периода. Время московское.'];
      for(const gap of [1,7]){
        const until=start-gap*day,since=until-7*day;
        const row=await env.DB.prepare(`SELECT COUNT(*) total,COUNT(d.tg_id) seen FROM players p
          LEFT JOIN days d ON d.tg_id=p.tg_id AND d.day=date(p.created_at/1000,'unixepoch','+3 hours',?3)
          WHERE p.created_at>=?1 AND p.created_at<?2 AND p.tg_id NOT IN (${ADMINS.join(',')})`)
          .bind(since,until,'+'+gap+' days').first();
        lines.push('',gap===1?'На следующий день':'На седьмой день',
          row.total?(100*row.seen/row.total).toFixed(1).replace('.',',')+'% · '+fmt(row.seen)+' из '+fmt(row.total):'Нет регистраций',
          'Регистрации '+mskDay(since)+' — '+mskDay(until-1));
      }
      await edit({text:lines.join('\n'),kb:[[B('Обновить','p:retention'),B('Отчёты','p:reports')],HOME]});return answer('');
    }
    case 'goal': {
      const g=await goalInfo(env,true);
      await edit({text:['<b>Золотой стакан</b>',fmt(g.total)+' / '+fmt(g.target)+' стаканов',
        'Осталось '+fmt(Math.max(0,g.target-g.total))+' · участников '+fmt(g.players),
        'До '+when(g.until)+' МСК','',...g.top.map((x,i)=>(i+1)+'. '+esc(x.cafe||'Без названия')+' · '+fmt(x.cups))].join('\n'),kb:[[B('Обновить','p:goal')],HOME]});
      return answer('');
    }
    case 'home': await edit(await vHome(env)); return answer('');
    case 'pl': await edit(await vPlayers(env, parts[2], Number(parts[3]))); return answer('');
    case 'find': return wait('find', null, ask('Найти игрока', 'Пришли ID, @ник, имя или название кофейни.'));
    case 'u': await edit(await vCard(env, id)); return answer('');
    case 'um': await edit(vMoney(id)); return answer('');
    case 'mg': case 'mt': { const op = act === 'mg' ? 'give' : 'take'; await addOp(env, id, op, Number(parts[3]), null, from); await edit(await vCard(env, id, `${OPN[op]}: ${fmt(parts[3])} ₽`)); return answer('Готово'); }
    case 'mz': await edit(confirm('Обнулить баланс игрока', 'p:mz2:' + id, 'p:um:' + id)); return answer('');
    case 'mz2': await addOp(env, id, 'set', 0, null, from); await edit(await vCard(env, id, 'Баланс будет обнулён')); return answer('Готово');
    case 'mc': { const op = parts[3]; const t = { give: 'Начислить свою сумму', take: 'Списать свою сумму', set: 'Поставить баланс ровно' }[op]; return wait('amt', { id, op }, ask(t, 'Пришли сумму: 50000, 250к, 1.5млн.', 'p:u:' + id)); }
    case 'umsg':
      if(!await messageRecipient(env,id)){await edit(await vCard(env,id));return answer('Игрок не найден.');}
      return wait('msg',{id},messagePrompt(id));
    case 'uren': return wait('ren', { id }, ask('Переименовать кофейню', 'Пришли новое название, до 28 символов.', 'p:u:' + id));
    case 'uh': await edit(await vHistory(env, id)); return answer('');
    case 'ufr': await edit(await vFriends(env, id)); return answer('');
    case 'refs': await edit(await vRefs(env)); return answer('');
    case 'stats': {
      const days = [1,7,30].includes(Number(parts[2])) ? Number(parts[2]) : 7;
      await edit({text:await statsText(env,days),kb:[
        [B('Сегодня','p:stats:1'),B('7 дней','p:stats:7'),B('30 дней','p:stats:30')],
        [B('Обновить','p:stats:'+days),...HOME]
      ]});
      return answer('');
    }
    case 'supstats': await edit(await vSupplierStats(env)); return answer('');
    case 'sz': await edit(await vSeason(env)); return answer('');
    case 'szp': await edit(await vSeasonPass(env)); return answer('');
    case 'uref': return wait('ref', { id }, ask('Привязать к пригласившему', 'Пришли ID игрока, который пригласил. Другу придёт 100 000 ₽, пригласившему 150 000 ₽, когда друг дойдёт до 3 уровня (если уже дошёл — сразу).', 'p:u:' + id));
    case 'ulvl': return wait('lvl', { id }, ask('Выдать уровень', 'Пришли номер уровня от 1 до 60. Уровень поставится при входе игрока.', 'p:u:' + id));
    case 'ust': await edit(await vStyles(env, id)); return answer('');
    case 'gi': { const k = parts[3]; if (!STYLES.some(s => s[0] === k)) return answer('Нет такого стиля'); await env.DB.prepare('INSERT OR IGNORE INTO purchases (charge_id, tg_id, item, stars, created_at, expires_at) VALUES (?1, ?2, ?3, 0, ?4, NULL)').bind('admin_' + k + '_' + id, id, k, Date.now()).run(); await addOp(env, id, 'ent', null, null, from); await edit(await vStyles(env, id)); return answer('Стиль выдан'); }
    case 'gp': { const has = await env.DB.prepare("SELECT 1 FROM purchases WHERE tg_id = ?1 AND item IN ('pass','pass15') AND created_at >= ?2 AND refunded = 0").bind(id, Date.now() - 31 * 86400000).first(); if (!has) { await env.DB.prepare('INSERT INTO purchases (charge_id, tg_id, item, stars, created_at) VALUES (?1, ?2, ?3, 0, ?4)').bind('admin_' + Date.now() + '_' + id, id, 'pass', Date.now()).run(); await addOp(env, id, 'ent', null, null, from); } await edit(await vCard(env, id, has ? 'Пропуск уже есть' : 'Пропуск сезона выдан. Появится при входе')); return answer('Готово'); }
    case 'gs': { const cur = await env.DB.prepare("SELECT MAX(expires_at) e FROM purchases WHERE tg_id = ?1 AND item = 'sub_owner' AND refunded = 0").bind(id).first(); const base = Math.max(Date.now(), (cur && cur.e) || 0); await env.DB.prepare('INSERT INTO purchases (charge_id, tg_id, item, stars, created_at, expires_at) VALUES (?1, ?2, ?3, 0, ?4, ?5)').bind('admin_' + Date.now() + '_' + id, id, 'sub_owner', Date.now(), base + 30 * 86400000).run(); await addOp(env, id, 'ent', null, null, from); await edit(await vCard(env, id, 'Подписка продлена на 30 дней')); return answer('Готово'); }
    case 'gv': await edit(await vInventory(env,id)); return answer('');
    case 'gr': { const k = parts[3]; const nm = GRANTS[k] || (k.startsWith('decor-') && DECOR_N[k.slice(6)]); if (!nm) return answer('Нет такого'); await addOp(env, id, 'grant', null, k, from); await edit(await vInventory(env,id, 'Выдано: ' + nm)); return answer('Готово'); }
    case 'gl': { const n = Math.max(5, Math.min(50, Number(parts[3]) || 20)); await addOp(env, id, 'staff', n, 'Подарок от администрации.', from); await edit(await vInventory(env,id, 'Легенда ' + n + ' уровня выйдет на смену')); return answer('Готово'); }
    case 'usp': return wait('sp', { id }, ask('Очки сезона', 'Пришли количество очков. Одна ступень пропуска — 160 очков.', 'p:gv:' + id));
    case 'ubd': return wait('bd', { id }, ask('Значок', 'Пришли название значка, до 40 символов. Например: «Друг разработчиков».', 'p:gv:' + id));
    case 'uxp': return wait('xp', { id }, ask('Выдать опыт', 'Пришли количество опыта, например 500.', 'p:gv:' + id));
    case 'uleg': await edit(confirm('Отправить легенду 20 уровня в команду', 'p:uleg2:' + id, 'p:u:' + id)); return answer('');
    case 'uleg2': await addOp(env, id, 'staff', 20, 'Подарок от администрации.', from); await edit(await vCard(env, id, 'Легенда выйдет на смену при входе игрока')); return answer('Готово');
    case 'uban': { const p = await env.DB.prepare('SELECT banned FROM players WHERE tg_id = ?1').bind(id).first(); await edit(confirm(p && p.banned ? 'Разбанить игрока' : 'Забанить игрока', 'p:uban2:' + id, 'p:u:' + id)); return answer(''); }
    case 'uban2': { const p = await env.DB.prepare('SELECT banned FROM players WHERE tg_id = ?1').bind(id).first(); const nb = p && p.banned ? 0 : 1; await env.DB.prepare('UPDATE players SET banned = ?2 WHERE tg_id = ?1').bind(id, nb).run(); await edit(await vCard(env, id, nb ? 'Забанен' : 'Разбанен')); return answer('Готово'); }
    case 'ucan': { const r = await env.DB.prepare('DELETE FROM admin_ops WHERE tg_id = ?1 AND applied_at IS NULL').bind(id).run(); await edit(await vCard(env, id, 'Отменено операций: ' + ((r.meta && r.meta.changes) || 0))); return answer('Готово'); }
    case 'udel': await edit(confirm('Удалить аккаунт навсегда. Сохранение сотрётся на устройстве при следующем входе', 'p:udel2:' + id, 'p:u:' + id)); return answer('');
    case 'udel2':
      await env.DB.prepare('DELETE FROM admin_ops WHERE tg_id = ?1 AND applied_at IS NULL').bind(id).run();
      await addOp(env, id, 'wipe', null, null, from);
      await env.DB.batch([env.DB.prepare('UPDATE players SET money = 0, earned = 0, level = 1, rooms = 1, cafe = NULL WHERE tg_id = ?1').bind(id), env.DB.prepare('DELETE FROM reminders WHERE tg_id = ?1').bind(id)]);
      await edit({ text: `Аккаунт <code>${id}</code> удаляется. Запись исчезнет, когда игрок зайдёт в игру.`, kb: [[B('‹ Все игроки', 'p:pl:last:0'), ...HOME]] }); return answer('Готово');
    case 'reports': await edit(vReports()); return answer('');
    case 'messages': case 'allgo': await edit(vMessages()); return answer('');
    case 'all': return wait('all',null,messagePrompt());
    case 'msggo': {
      const st=await getState(env,from);
      const draft=st?.mode==='msg_ready'&&st.data?JSON.parse(st.data):null;
      if(!draft||draft.token!==parts[2]||st.chat!==chat||st.msg_id!==mid||st.at<Date.now()-15*60000)
        return answer('Сообщение уже отправлено или черновик устарел.',true);
      const now=Date.now();
      const [used,queued]=await env.DB.batch([
        env.control ? env.DB.prepare('DELETE FROM cache WHERE key=?1 AND val=?2').bind(env.control.key,env.control.lock) : env.DB.prepare("UPDATE admin_state SET mode=NULL,data=NULL WHERE tg_id=?1 AND mode='msg_ready' AND data=?2")
          .bind(from,st.data),
        env.DB.prepare(`INSERT INTO admin_ops (tg_id,op,amount,text,created_at,by_admin)
          SELECT tg_id,'msg',NULL,?1,?2,?3 FROM players
          WHERE changes()=1 AND ((?4 IS NULL AND ${ACTIVE_PLAYER}) OR tg_id=?4)`)
          .bind(draft.message,now,from,draft.id),
      ]);
      if(!used.meta?.changes)return answer('Черновик уже обработан.',true);
      await answer('Отправляю…');
      const total=Number(queued.meta?.changes)||0;
      if(draft.id){
        if(!total){await edit(await vCard(env,draft.id));return;}
        const delivered=await deliverPlayerMessage(env,draft.id,draft.message);
        await edit(await vCard(env,draft.id,delivered?'Доставлено в Telegram. В игре появится при синхронизации.':'Появится в игре при синхронизации. Telegram не доставил сообщение.'));
      }else{
        await edit({text:await broadcast(env,draft.message,now,total),kb:[[B('‹ Сообщения','p:messages')],HOME]});
      }
      return;
    }
    case 'ch': await edit(await vChannel(env)); return answer('');
    case 'po': await edit(await vPost(env, parts.slice(2).join(':'))); return answer('');
    case 'pe': { const key = parts.slice(2).join(':'); return wait('pedit', { key }, ask('Изменить текст поста', 'Пришли новый текст целиком. Можно с переносами строк и HTML-тегами &lt;b&gt;.', 'p:po:' + key)); }
    case 'pd': { const key = parts.slice(2).join(':'); await edit(confirm('Удалить пост из канала', 'p:pd2:' + key, 'p:po:' + key)); return answer(''); }
    case 'pd2': { const key = parts.slice(2).join(':'); const p = await env.DB.prepare('SELECT msg_id FROM posts WHERE key = ?1').bind(key).first(); const r = p && p.msg_id ? await tgApi(env, 'deleteMessage', { chat_id: env.CHANNEL_ID, message_id: p.msg_id }) : null; await env.DB.prepare('UPDATE posts SET msg_id = NULL, caption = NULL WHERE key = ?1').bind(key).run(); await edit(await vChannel(env)); return answer(r && r.ok ? 'Удалён' : 'В канале уже нет'); }
    case 'pn': await edit({ text: '<b>Новый пост</b>\n\nВыбери обложку.', kb: [...COVERS.map(([f, n]) => [B(n, 'p:pc:' + f)]), [B('‹ Канал', 'p:ch')]] }); return answer('');
    case 'pc': { const img = parts[2]; return wait('pnew', { img }, ask('Текст поста', 'Пришли текст. Можно с переносами строк и &lt;b&gt;жирным&lt;/b&gt;. Перед публикацией будет превью.', 'p:ch')); }
    case 'pngo': {
      const st = await getState(env, from); const d = st && st.data ? JSON.parse(st.data) : null;
      if (!st || st.mode !== 'pnewok' || !d) { await edit(await vChannel(env)); return answer('Превью устарело'); }
      await clearState(env, from);
      const ok = await channelPost(env, ORIGIN, d.img, d.text);
      // post() запоминает номер сообщения в LASTPOST через mark(), здесь пишем вручную
      await env.DB.prepare('INSERT INTO posts (key, at, ok, msg_id, caption) VALUES (?1, ?2, ?3, ?4, ?5)').bind('manual_' + Date.now(), Date.now(), ok ? 1 : 0, ok && ok.id ? ok.id : null, d.text).run();
      const v = await vChannel(env); v.text = (ok ? '<i>Опубликовано</i>\n\n' : '<i>Не получилось опубликовать</i>\n\n') + v.text; await edit(v); return answer(ok ? 'Опубликовано' : 'Ошибка');
    }
    case 'tour': await edit(vReports());return answer('');
    case 'buy': await edit(await vBuys(env)); return answer('');
    case 'log': await edit(await vHome(env)); return answer('');
  }
  await answer('');
}

// Игра забирает команды при отметке онлайн.
export async function opsFor(env, id, supportsManaged = false) {
  return (await env.DB.prepare("SELECT id,op,amount,text FROM admin_ops WHERE tg_id=?1 AND applied_at IS NULL AND (op!='manage' OR ?2=1) AND (op!='manage' OR ?3>=2 OR COALESCE(json_extract(CASE WHEN json_valid(text) THEN text ELSE '{}' END,'$.kind'),'')!='supplier') ORDER BY id LIMIT 20").bind(id,supportsManaged?1:0,Number(supportsManaged)||0).all()).results||[];
}
export async function ackOps(env, id, ids) {
  ids = (Array.isArray(ids) ? ids : []).map(Number).filter(Number.isFinite).slice(0, 20);
  if (!ids.length) return;
  const ph = ids.map((_, i) => '?' + (i + 2)).join(',');
  const wiped = await env.DB.prepare(`SELECT COUNT(*) n FROM admin_ops WHERE tg_id = ?1 AND op = 'wipe' AND applied_at IS NULL AND id IN (${ph})`).bind(id, ...ids).first();
  await env.DB.prepare(`UPDATE admin_ops SET applied_at = ${Date.now()} WHERE tg_id = ?1 AND applied_at IS NULL AND id IN (${ph})`).bind(id, ...ids).run();
  if (wiped && wiped.n) await env.DB.batch([
    env.DB.prepare('DELETE FROM players WHERE tg_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM days WHERE tg_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM reminders WHERE tg_id = ?1').bind(id),
    env.DB.prepare('DELETE FROM cache WHERE key IN (?1,?2)').bind('full_save_'+id+'_current','full_save_'+id+'_previous')
  ]);
  if(wiped&&wiped.n)try{await env.DB.prepare('DELETE FROM cash_ledger WHERE tg_id=?1').bind(id).run();}catch{}
}
