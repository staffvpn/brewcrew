import {seasonClosed} from './_lib.js';
// Канал игры: бот сам публикует запуск, обновления, праздничные события и цель района.
// Вызывается фоном из /api/track и вебхука. Ничего не делает, пока не задан CHANNEL_ID.
import { tgApi, getBot, mskDay, ADMINS, sezId, SEZ_NAMES } from './_lib.js';
import { GOAL, goalInfo } from './_goal.js';
import { REL10_AT, rel10Off } from './api/league.js';
import { statsTick } from './_stats.js';
import { feedTick } from './_feed.js';

export const UNPOST = ['ver_8.5'];
export const VERSION = '9.4';
export const VERSION_TITLE = 'истории команды';
export const VERSION_IMG = 'updates.jpg';
export const VERSION_TAIL = 'Нашли что-то кривое — пишите в поддержку, поправим.';
export const VERSION_SHORT = 'Истории постоянных гостей, драмы команды, увольнения по идиотским причинам и свои ответы на отзывы.';
export const VERSION_INTRO = '';
// Обновление 10 публикуется само 1 декабря 2026 в 12:00 МСК (если не выключено командой /rel10off)
export const R10 = {
  v: '10', title: 'соперники, лига и своя обжарка', img: 'updates.jpg',
  short: 'Напротив открывается сеть «Кофе Кофе», появилась лига кофеен, свой обжарочный цех. 5 декабря стартует зимний пропуск, 20 декабря начнётся новогодняя история.',
  changelog: [
    'Напротив открывается сеть «Кофе Кофе» (с 12 уровня): демпинг, переманивание сотрудников, накрученные отзывы. Закроете её — получите вывеску победителя. А управляющего там вы, возможно, узнаете',
    'Лига кофеен: бронзовая, серебряная и золотая по прибыли за неделю. Лучшие поднимаются, последние опускаются, первый в золотой лиге неделю носит корону на вывеске',
    'Обжарочный цех: своё зерно дешевле и пачки кофе навынос. Ростер изнашивается и ломается, а партия может сгореть',
    '20 декабря начнётся новогодняя история: корпоратив на сто человек, Дед Мороз за стойкой и главный вопрос — работаем ли 31-го'
  ],
  tail: 'Нашли что-то кривое — пишите в поддержку, поправим.'
};
export async function rel10Live(env) { return Date.now() >= REL10_AT && !(await rel10Off(env)); }
export const CHANGELOG = [

  'Пятеро постоянных гостей живут своей жизнью: женятся, прогорают, запускают стартапы. У каждого история на пять серий',
  'Сотрудники увольняются по ещё более идиотским причинам. Перед этим жалуются в чат смены, успейте заметить',
  'Жизнь команды: романы, караоке, война за полку в холодильнике',
  'На отзывы отвечаете своими словами. Чаевые команда делит сама',

  'За два уровня до закрепления пути игра предупредит, куда вы идёте. У каждого пути свои ситуации',
  'Вестник района выходит раз в неделю, с итогами',
  'В декабре будут события, которые бывают только в декабре',
  'Легенды района приходят реже'
];

const fmt = n => Math.round(Number(n) || 0).toLocaleString('ru-RU').replace(/ |,/g, ' ');
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const CITY = { msk: 'Москва', spb: 'Петербург', kzn: 'Казань', sochi: 'Сочи', nsk: 'Новосибирск', kgd: 'Калининград' };

export function tourWeek(ts) { const d = new Date((ts || Date.now()) + 3 * 3600000); const day = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - day); return d.toISOString().slice(0, 10); }
function holiday(ts) {
  const d = new Date((ts || Date.now()) + 3 * 3600000); const m = d.getUTCMonth() + 1, day = d.getUTCDate();
  if ((m === 10 && day >= 24) || (m === 11 && day <= 2)) return { id: 'halloween', n: 'Хэллоуин', t: 'В меню тыквенный раф, в дверях дети в костюмах привидений, а в подсобке кто-то воет. Возможно, кофемолка.' };
  if ((m === 12 && day >= 20) || (m === 1 && day <= 10)) return { id: 'newyear', n: 'Новый год', t: 'Пряничный раф, гирлянды, корпоративы и Дед Мороз, который уже с утра не в форме.' };
  if (m === 2 && day >= 10 && day <= 15) return { id: 'valentine', n: 'День влюблённых', t: 'Латте «Любовь», свидания вслепую за перепутанными столиками и предложения руки у кассы.' };
  if (m === 3 && day >= 5 && day <= 9) return { id: 'march8', n: '8 марта', t: 'Лавандовый раф и тюльпаны по 120 рублей. Решай, сколько купить.' };
  if ((m === 8 && day >= 29) || (m === 9 && day <= 3)) return { id: 'sept1', n: '1 сентября', t: 'Какао для первоклашек, родители с букетами и толпа после линейки.' };
  if (m >= 6 && m <= 8) return { id: 'summer', n: 'Лето', t: 'Эспрессо-тоник, жара и очередь на веранду.' };
  return null;
}

async function posted(env, key) { return await env.DB.prepare('SELECT key, at, ok, info, msg_id FROM posts WHERE key = ?1').bind(key).first(); }
let LASTPOST = null;
async function mark(env, key, ok, info) { const lp = key === 'record' ? null : LASTPOST; await env.DB.prepare('INSERT OR REPLACE INTO posts (key, at, ok, info, msg_id, caption) VALUES (?1, ?2, ?3, ?4, ?5, ?6)').bind(key, Date.now(), ok ? 1 : 0, info ?? null, lp ? lp.id : null, lp ? lp.caption : null).run(); if (key !== 'record') LASTPOST = null; }

export async function post(env, origin, img, html, src = 'channel') {
  { const m = new Date(Date.now() + 3 * 3600000).getUTCMonth(); if (m === 11 || m <= 1) img = ({ 'events.jpg': 'events_winter.jpg', 'updates.jpg': 'updates_winter.jpg', 'promo.jpg': 'promo_winter.jpg' })[img] || img; else if (img === 'promo.jpg') img = 'events.jpg'; } // зимой — зимние баннеры
  if (html.replace(/<[^>]+>/g, '').length > 1020) html = html.slice(0, 1000).replace(/\n[^\n]*$/, '');
  const r = await tgApi(env, 'sendPhoto', { chat_id: env.CHANNEL_ID, photo: `${origin}/img/${img}`, caption: html, parse_mode: 'HTML' });
  LASTPOST = r && r.ok ? { id: r.result.message_id, caption: html } : null;
  return r && r.ok ? { id: r.result.message_id } : false;
}

// One entry per player-facing release. Keep the key stable across retries.
const RELEASE_POSTS = [
  {"key":"release_270958a2ffa5","image":"cashier-270958a2ffa5.jpg","caption":"<b>Вторая касса открыта. Обе работают ☕</b>\n\nДва кассира обслуживают гостей одновременно, а одиночные заказы берут по очереди. Мойщице тоже нашли проход — теперь она обходит стойку сбоку.\n\nВ комментариях открыта вакансия автора таблички для второй кассы. Лимит — пять слов. «Я только спросить» уже занято."},
  {"key":"release_5982401c1593","image":"queue-5982401c1593.jpg","caption":"<b>У очереди обнаружился короткий путь</b>\n\nГости огибали ленту снизу и шли прямиком за кофе. В расширенном зале теперь заходят справа и поворачивают к кассам у верхней стойки.\n\nСобираем коллекцию отмазок для прохода без очереди. Начну: «Я за тем мужчиной, который ушёл вчера»."},
  {"key":"release_42609eca19f0","image":"recipe-42609eca19f0.jpg","caption":"<b>Два сахара. Нет, один. И корицу!</b>\n\nГость теперь ждёт у кассы, пока вы собираете напиток на время. Кнопки меняются местами, сахар добавляется по порции. За точный заказ — от 700 ₽ сверху.\n\nОставьте в комментариях заказ, на котором споткнётся даже опытный бариста. Только из того, что есть в игре ☕"},
  {key:'winter_close_20270110', image:'winter-final.jpg', caption:"<b>Зимний пропуск закрываем 10 января ❄️</b>\n\nДо 23:59 по Москве ещё можно добрать ступени и забрать открытые награды. Следующий сезон пока не запускаем.\n\nБариста уже снял гирлянду с кофемолки. Теперь выясняем, что оставить на память.\n\nНазовите в комментариях одну награду, за которой вы реально заходили в игру. Если такой не было — пишите «забрал бы…» и свой вариант."},
  {
    key: 'release_a6ad0cecf87a_repost', // Original message 141 was deleted by the channel owner.
    image: 'shift-a6ad0ce.png',
    caption: `<b>Стаканов на три свадьбы. Молока на один капучино.</b>

Теперь, когда запасы на исходе, прямо в зале видно цену срочной поставки. Один тап — и упаковка уже едет.

Там же видно, сколько гостей осталось до премии. На первом уровне нужно обслужить восемь, дальше план растёт вместе с кофейней. А обучение сотрудника с первого уровня до второго теперь вдвое дешевле.

<b>В комментариях принимаем объяснительные за смену.</b>

«Потратил последние 7 500 ₽ на обучение бариста. Завтра он на курсах. За стойкой я».

На что у вас ушли последние деньги из кассы и как потом выкручивались?`
  }
];

async function releaseTick(env, origin) {
  if (origin !== 'https://brewcrew.pages.dev') return false;
  for (const entry of RELEASE_POSTS) {
    if (await posted(env, entry.key)) continue;
    if (entry.caption.includes(String.fromCharCode(92)+'n')) continue;
    const claim = await env.DB.prepare("INSERT OR IGNORE INTO posts (key, at, ok, info) VALUES (?1, ?2, 0, 'sending')").bind(entry.key, Date.now()).run();
    if (claim.meta?.changes !== 1) return false;
    const reply = await tgApi(env, 'sendPhoto', {
      chat_id: env.CHANNEL_ID, photo: origin + '/img/' + entry.image,
      caption: entry.caption, parse_mode: 'HTML'
    });
    const msg = reply?.ok ? reply.result : null;
    const info = msg ? (msg.chat.username ? 'https://t.me/' + msg.chat.username + '/' + msg.message_id : 'sent') : String(reply?.description || 'failed').slice(0,180);
    await env.DB.prepare('UPDATE posts SET ok=?1, info=?2, msg_id=?3, caption=?4 WHERE key=?5')
      .bind(msg ? 1 : 0, info, msg?.message_id || null, entry.caption, entry.key).run();
    return true;
  }
  return false;
}

export async function channelTick(env, origin) {
  if (!env.CHANNEL_ID || !env.DB || !env.BOT_TOKEN) return;
  try {
    // диагностика ссылки на мини-приложение (19.11): один раз пишем, куда ведёт кнопка
    try { const bot = await getBot(env); await env.DB.prepare("INSERT OR REPLACE INTO cache (key, val, at) VALUES ('diag_app', ?1, ?2)").bind(JSON.stringify({ bot: bot && bot.username, app: env.APP_SHORT || null, url: env.APP_URL || null }), Date.now()).run(); } catch {}
    // не чаще одного поста в 3 минуты, чтобы не спамить
    const last = await env.DB.prepare('SELECT MAX(at) at FROM posts').first();
    if (last && last.at && Date.now() - last.at < 3 * 60000) return;
    // одна проверка канала на всех за раз: запросы от разных игроков приходят одновременно,
    // без замка каждый успевал опубликовать один и тот же пост
    const now = Date.now();
    await env.DB.prepare("INSERT OR IGNORE INTO cache (key, val, at) VALUES ('chan_lock', '', 0)").run();
    const lk = await env.DB.prepare("UPDATE cache SET at = ?1 WHERE key = 'chan_lock' AND at < ?2").bind(now, now - 90000).run();
    if (!lk || !lk.meta || lk.meta.changes !== 1) return;
    if (await releaseTick(env, origin)) return;
    await statsTick(env);

    if (!(await posted(env, 'launch'))) {
      const ok = await post(env, origin, 'banner.jpg', ['<b>Brew Crew открыта</b>', '', 'Кофейня в Telegram, где всё на грани. Снимаешь пустое помещение, ставишь кофемашину, нанимаешь бариста, который завтра проспит, и разбираешься с проверками и бабушкой с купоном 2011 года.', '', '18+. Бесплатно. Работает, даже когда ты спишь.'].join('\n'));
      await mark(env, 'launch', ok); return;
    }
    // снятые посты: удаляем из канала один раз
    for (const k of UNPOST) { const p = await posted(env, k); if (p && p.msg_id) { await tgApi(env, 'deleteMessage', { chat_id: env.CHANNEL_ID, message_id: p.msg_id }); await env.DB.prepare('UPDATE posts SET msg_id = NULL, ok = 0, info = ?2 WHERE key = ?1').bind(k, 'deleted').run(); } }
    const vkey = 'ver_' + VERSION;
    if (!(await posted(env, vkey))) {
      let intro = VERSION_INTRO ? [VERSION_INTRO, ''] : []; if (VERSION === '8') try { const st = await env.DB.prepare(`SELECT COUNT(*) n, COALESCE(SUM(earned),0) e FROM players WHERE sessions > 0 AND tg_id NOT IN (${ADMINS.join(',')})`).first(); const pl = (n, a, b, c) => { const m10 = n % 10, m100 = n % 100; return m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? b : c; }; if (st && st.n) intro = [`В районе уже ${st.n} ${pl(st.n, 'кофейня', 'кофейни', 'кофеен')}, вместе они заработали ${fmt(st.e)} ₽. Вы играете больше, чем мы думали, поэтому вот большое обновление:`, '']; } catch {}
      const ok = await post(env, origin, VERSION_IMG || 'updates.jpg', [`<b>Обновление ${VERSION}${VERSION_TITLE ? ': ' + VERSION_TITLE : ''}</b>`, '', ...intro, ...CHANGELOG.map(x => '— ' + esc(x)), ...(VERSION_TAIL ? ['', VERSION_TAIL] : [])].join('\n'));
      await mark(env, vkey, ok); return;
    }
    // 01.12: обновление 10 откатили — один раз убираем его пост из канала
    if (await rel10Off(env) && !(await posted(env, 'ver_10_del'))) { const p10 = await env.DB.prepare('SELECT msg_id FROM posts WHERE key = ?1').bind('ver_10').first(); let ok = true; if (p10 && p10.msg_id) { try { const r = await tgApi(env, 'deleteMessage', { chat_id: env.CHANNEL_ID, message_id: p10.msg_id }); ok = !!(r && r.ok); } catch { ok = false; } } await mark(env, 'ver_10_del', ok); return; }
    if (await rel10Live(env) && !(await posted(env, 'ver_10'))) {
      const ok = await post(env, origin, R10.img, [`<b>Обновление ${R10.v}: ${R10.title}</b>`, '', ...R10.changelog.map(x => '— ' + esc(x)), '', R10.tail].join('\n'));
      await mark(env, 'ver_10', ok); return;
    }
    const h = holiday();
    if (h) {
      const hkey = 'hol_' + h.id + '_' + new Date().getUTCFullYear();
      if (!(await posted(env, hkey))) {
        const ok = await post(env, origin, 'events.jpg', [`<b>Событие: ${h.n}</b>`, '', esc(h.t), '', 'Сезонная позиция уже в меню, особые гости уже в пути.'].join('\n'));
        await mark(env, hkey, ok); return;
      }
    }
    // итоги сезона: в начале нового месяца
    const curS = sezId(); const prevS = seasonClosed()?"2026-12":sezId(Date.parse(curS + '-01T00:00:00+03:00') - 3600000);
    if (prevS !== curS) { const skey = 'season_' + prevS;
      if (!(await posted(env, skey))) {
        const top = (await env.DB.prepare(`SELECT * FROM season WHERE season = ?1 AND sp > 0 AND tg_id NOT IN (${ADMINS.join(',')}) AND tg_id NOT IN (SELECT CAST(j.value AS INTEGER) FROM cache c, json_each(c.val) j WHERE c.key = 'szhide_' || ?1) ORDER BY sp DESC LIMIT 5`).bind(prevS).all()).results || [];
        if (!top.length) { await mark(env, skey, true, 'empty'); return; }
        const nm = SEZ_NAMES[prevS] || prevS;
        for (let i = 0; i < Math.min(3, top.length); i++) {
          await env.DB.prepare("INSERT INTO admin_ops (tg_id, op, amount, text, created_at, by_admin) VALUES (?1, 'badge', NULL, ?2, ?3, 0)").bind(top[i].tg_id, `Кофейня сезона «${nm}»: ${i + 1} место`, Date.now()).run();
          await env.DB.prepare("INSERT INTO admin_ops (tg_id, op, amount, text, created_at, by_admin) VALUES (?1, 'staff', ?2, ?3, ?4, 0)").bind(top[i].tg_id, [25, 20, 16][i], `Приз за ${i + 1} место в сезоне «${nm}».`, Date.now()).run();
        }
        const ok = true; // итоги сезона без поста в канал: значки и легенды приходят в игру
        await mark(env, skey, ok); return; } }
    // Елизавета из «кофеРУинер»: пост и рассылка в момент запуска
    if (await feedTick(env, origin)) return;
    if (await lizaTick(env, origin)) return;
    if (await officePostTick(env, origin)) return;


    if (await winterPostTick(env, origin)) return;
    if (await leraPostTick(env, origin)) return;
    if (await giftsPostTick(env, origin)) return;
    // особый гость недели: анонс в четверг, рассылка в пятницу, итоги в субботу
    if (await bossTick(env, origin)) return;
    // голосование в канале раз в неделю: что случится у всех

    // рассылка игрокам о новой версии: коротко и со ссылкой на пост
    if (await bcastVersion(env, origin)) return;


    // цель района: посты на рубежах и итог
    await goalTick(env, origin);
  } catch (e) { /* канал не должен ломать игру */ }
}

export function postUrl(env, msgId) { const base = String(env.CHANNEL_URL || '').replace(/\/+$/, ''); return base && msgId && /t\.me\/[A-Za-z0-9_]+$/.test(base) ? base + '/' + msgId : (base || null); }
export async function versionInfo(env) {
  try { if (await rel10Live(env)) { let url = env.CHANNEL_URL || null; const p = await env.DB.prepare('SELECT msg_id FROM posts WHERE key = ?1').bind('ver_10').first(); if (p && p.msg_id) url = postUrl(env, p.msg_id); return { v: R10.v, title: R10.title[0].toUpperCase() + R10.title.slice(1), text: R10.short, url }; } } catch {}
  let url = env.CHANNEL_URL || null;
  try { const p = await env.DB.prepare('SELECT msg_id FROM posts WHERE key = ?1').bind('ver_' + VERSION).first(); if (p && p.msg_id) url = postUrl(env, p.msg_id); } catch {}
  return { v: VERSION, title: VERSION_TITLE ? VERSION_TITLE[0].toUpperCase() + VERSION_TITLE.slice(1) : 'Обновление', text: VERSION_SHORT, url };
}
// раз в тик — до 25 сообщений в бот
async function bcastVersion(env, origin) {
  if (VERSION === '9.2' || VERSION === '9.3' || VERSION.split('.').length > 2) return false; // 9.2 и 9.3 — только пост в канале
  const key = 'bc_' + VERSION; const st = await posted(env, key);
  if (st && st.info === 'done') return false;
  const vp = await posted(env, 'ver_' + VERSION); if (!vp || !vp.ok) return false;
  const after = st ? Number(st.info) || 0 : 0;
  const rows = (await env.DB.prepare('SELECT tg_id FROM players WHERE tg_id > ?1 AND COALESCE(banned,0) = 0 ORDER BY tg_id LIMIT 25').bind(after).all()).results || [];
  if (!rows.length) { await env.DB.prepare('INSERT OR REPLACE INTO posts (key, at, ok, info) VALUES (?1, ?2, 1, ?3)').bind(key, Date.now() - 3 * 60000, 'done').run(); return false; }
  const vi = await versionInfo(env); const bot = await getBot(env);
  const app = bot ? `https://t.me/${bot.username}${env.APP_SHORT ? '/' + env.APP_SHORT : ''}?${env.APP_SHORT ? 'startapp' : 'start'}=upd` : origin;
  const kb = [[{ text: 'Открыть кофейню', url: app }]]; if (vi.url) kb.unshift([{ text: 'Подробнее в канале', url: vi.url }]);
  for (const r of rows) { try { await tgApi(env, 'sendMessage', { chat_id: r.tg_id, text: `<b>Обновление ${VERSION}: ${esc(VERSION_TITLE)}</b>\n\n${esc(VERSION_SHORT)}`, parse_mode: 'HTML', reply_markup: { inline_keyboard: kb } }); } catch {} }
  // время ставим в прошлое, чтобы рассылка не задерживала другие посты
  await env.DB.prepare('INSERT OR REPLACE INTO posts (key, at, ok, info) VALUES (?1, ?2, 1, ?3)').bind(key, Date.now() - 3 * 60000, String(rows[rows.length - 1].tg_id)).run();
  return false;
}
async function goalTick(env, origin) {
  const g = await goalInfo(env, false);
  for (const m of GOAL.ms) {
    const k = 'goal_ms_' + GOAL.id + '_' + m; if (g.total < m || (await posted(env, k))) continue;
    const left = Math.max(0, Math.ceil((GOAL.until - Date.now()) / 86400000));
    const bonus = `В инвентаре +${fmt((GOAL.ms.indexOf(m)+1)*25000)} ₽.`;
    const ok = await post(env, origin, 'events.jpg', [`<b>Район продал ${fmt(m)} стаканов</b>`, '', `До 150 000 осталось ${fmt(Math.max(0,GOAL.target - g.total))}, до Нового года ${left} дн. ${bonus}`, '', 'Зовите друзей: каждый живой стакан считается.'].join('\n'));
    await mark(env, k, ok); return;
  }
  const done = g.total >= GOAL.target, over = Date.now() >= GOAL.until;
  if (!(done || over)) return;
  const fk = 'goal_final_' + GOAL.id; if (await posted(env, fk)) return;
  const top = (await env.DB.prepare(`SELECT tg_id, cafe, first_name, goal_cups FROM players WHERE goal_cups > 0 AND tg_id NOT IN (${ADMINS.join(',')}) ORDER BY goal_cups DESC LIMIT 3`).all()).results || [];
  if (done) for (let i = 0; i < top.length; i++) {
    await env.DB.prepare("INSERT INTO admin_ops (tg_id, op, amount, text, created_at, by_admin) VALUES (?1, 'staff', 25, ?2, ?3, 0)").bind(top[i].tg_id, `Приз за ${i + 1} место по вкладу в 150 000 стаканов к Новому году.`, Date.now()).run();
  }
  const lines = done
    ? ['<b>150 000 стаканов к Новому году. Район сделал это</b>', '', 'Все, кто продал от 300 стаканов, получают Золотой стакан и 300 000 ₽. Значок «Новогодний рывок» — всем участникам.', '', ...top.map((t, i) => `${i + 1}. «${esc(t.cafe || '?')}» — ${fmt(t.goal_cups)} стаканов · легенда 25 уровня`)]
    : ['<b>150 000 не взяли</b>', '', `Район продал ${fmt(g.total)} стаканов. Не хватило ${fmt(GOAL.target - g.total)}.`, '', 'Зато Новый год всё равно наступил. С праздником!'];
  const ok = await post(env, origin, 'events.jpg', lines.join('\n'));
  await mark(env, fk, ok);
}

// решение канала: раз в неделю опрос, победитель случается у всех на следующий день
export const WORLD_OPTS = {};

export async function worldInfo() { return null; }

// особый гость недели — тот же порядок, что в игре
export const BOSSES = [
  { id: 'critic', n: 'Ресторанный критик с камерой', d: 'Миллион подписчиков, кольцевая лампа и ноль жалости.', hint: 'Нужны рейтинг, хороший раф и довольная команда.' },
  { id: 'owner', n: 'Владелец крупной сети', d: 'Хочет купить вашу кофейню. Целиком. С котом.', hint: 'Решите заранее: продаться или нет. И чтобы цифры были в плюсе.' },
  { id: 'millionaire', n: 'Тайный миллионер', d: 'Выглядит как бездомный, в пакете из «Пятёрочки» — миллион.', hint: 'Будьте людьми. И держите свободные места.' },
  { id: 'sanepid', n: 'Генерал санэпида', d: 'Его последний визит закрыл три кофейни и одну шаурму.', hint: 'Хозтовары на складе, свежий холодильник, чистота.' }
];
export function bossOf(week) { const n = Math.floor(Date.parse(week + 'T00:00:00Z') / 604800000); const size=BOSSES.length+1; return BOSSES[Math.max(0,((n%size)+size)%size-1)]; }
async function bossTick(env, origin) {
  const d = new Date(Date.now() + 3 * 3600000); const dow = d.getUTCDay(), hr = d.getUTCHours();
  const wk = tourWeek(); const b = bossOf(wk);
  // анонс: четверг после 18:00
  if (dow === 4 && hr >= 18) { const k = 'bossann_' + wk; if (!(await posted(env, k))) {
    const ok = await post(env, origin, 'events.jpg', [`<b>Завтра в районе: ${esc(b.n)}</b>`, '', esc(b.d), '', `С 12:00 пятницы он зайдёт в каждую кофейню. Три испытания, и часть оценки — по тому, что у вас на самом деле. ${esc(b.hint)}`, '', 'Прошёл все три — значок и премия. Итоги в субботу.'].join('\n'));
    await mark(env, k, ok); return true; } }
  // рассылка в боте: пятница после 12:00, по 25 за тик
  if (dow === 5 && hr >= 12) { const k = 'bossbc_' + wk; const st = await posted(env, k); if (!st || st.info !== 'done') {
    const after = st ? Number(st.info) || 0 : 0;
    const rows = (await env.DB.prepare('SELECT tg_id FROM players WHERE tg_id > ?1 AND COALESCE(banned,0) = 0 AND level >= 2 ORDER BY tg_id LIMIT 25').bind(after).all()).results || [];
    if (!rows.length) { await env.DB.prepare('INSERT OR REPLACE INTO posts (key, at, ok, info) VALUES (?1, ?2, 1, ?3)').bind(k, Date.now() - 3 * 60000, 'done').run(); return false; }
    const bot = await getBot(env); const app = bot ? `https://t.me/${bot.username}${env.APP_SHORT ? '/' + env.APP_SHORT : ''}?${env.APP_SHORT ? 'startapp' : 'start'}=boss` : origin;
    for (const r of rows) { try { await tgApi(env, 'sendMessage', { chat_id: r.tg_id, text: `<b>${esc(b.n)} уже в районе</b>\n\nСегодня он зайдёт и к тебе. Три испытания, за все три — значок и премия.`, parse_mode: 'HTML', reply_markup: { inline_keyboard: [[{ text: 'Открыть кофейню', url: app }]] } }); } catch {} }
    await env.DB.prepare('INSERT OR REPLACE INTO posts (key, at, ok, info) VALUES (?1, ?2, 1, ?3)').bind(k, Date.now() - 3 * 60000, String(rows[rows.length - 1].tg_id)).run();
    return false; } }
  // итоги: суббота после 12:00
  if (dow === 6 && hr >= 12) { const k = 'bossres_' + wk; if (!(await posted(env, k))) {
    const st = await env.DB.prepare('SELECT COUNT(*) n, SUM(CASE WHEN pass >= 3 THEN 1 ELSE 0 END) p, SUM(CASE WHEN res = \'sold\' THEN 1 ELSE 0 END) s FROM boss WHERE week = ?1').bind(wk).first();
    if (!st || !st.n) { await mark(env, k, true, 'empty'); return false; }
    const top = (await env.DB.prepare('SELECT cafe, first_name FROM boss WHERE week = ?1 AND pass >= 3 ORDER BY at LIMIT 3').bind(wk).all()).results || [];
    const lines = [`<b>Итоги: ${esc(b.n)}</b>`, '', `Посетил кофеен: ${st.n}. Прошли все три испытания: ${st.p || 0}.` + (b.id === 'owner' ? ` Продали долю: ${st.s || 0}.` : '')];
    if (top.length) lines.push('', 'Первыми справились:', ...top.map((t, i) => `${i + 1}. «${esc(t.cafe || '?')}»`));
    lines.push('', 'В следующую пятницу придёт другой гость.');
    const ok = await post(env, origin, 'events.jpg', lines.join('\n')); await mark(env, k, ok); return true; } }
  return false;
}

async function officePostTick(env, origin) {
  if (await posted(env, 'office_1127')) return false;
  const ok = await post(env, origin, 'office_banner.jpg', [
    "<b>Напротив открылась «Галактика»</b>",
    "",
    "Девять этажей, сорок офисов и ни одной кофейни. Только автомат на первом этаже и одна очень старая кофемашина.",
    "",
    "Новый сюжет начнётся сам, когда кофейня дорастёт до 4 уровня. Как он пойдёт, решаете вы. Офисники могут стать вашими лучшими гостями. А могут и нет.",
    "",
    "Ещё в этом обновлении:",
    "— Собеседования стали настоящими: выбираете вопросы, даёте тестовое задание, а кандидат может удивить.",
    "— У некоторых гостей над головой появляется знак. Тапните, с ними можно поговорить, угостить или выставить за дверь.",
    "— Гости иногда просят собрать заказ своими руками. И иногда передумывают.",
    "— Пока вас нет, выручка копится в сейфе, а он вмещает только 6 часов. Заходите почаще.",
    "",
    "Открываем кофейни."
  ].join('\n'));
  await mark(env, 'office_1127', ok); return true;
}


async function winterPostTick(env, origin) {
  if (await posted(env, 'winter_1124')) return false;
  const ok = await post(env, origin, 'winter_banner.jpg', [
    "<b>В кофейне зима</b>",
    "",
    "На улице минус, а у вас в зале новые истории.",
    "",
    "<b>Новые ситуации.</b> Снегопад, и половина команды застряла в пробках. Батареи не греют, в зале +14. Дворник предлагает чистить вход за чашку кофе. Мальчик платит за раф монетками из копилки. Вместо молока привезли ящик мандаринов. Зомби из квеста напротив заказывает восемь капучино. И ещё десяток событий, в каждом свой выбор и свои последствия.",
    "",
    "<b>Гости разговаривают.</b> Теперь те, кто сидит за одним столиком, болтают между собой. Прислушайтесь, иногда это лучше сериала.",
    "",
    "<b>Рыжий кот.</b> Однажды в дверь проскользнёт кот, весь в снегу. Как его назвать, что сказать санитарной проверке и останется ли он у вас навсегда, решать вам.",
    "",
    "<b>Шоу «Тайный критик».</b> Телеканал выбрал вашу кофейню для реалити. Ведущий-провокатор, подставной гость и монтаж, который может сделать из вас звезду или «кофейню ада». Всё зависит от того, как поведёт себя команда.",
    "",
    "Перезапустите игру, чтобы всё появилось."
  ].join('\n'));
  await mark(env, 'winter_1124', ok); return true;
}
async function giftsPostTick(env, origin) {
  if (await posted(env, 'gifts_1119')) return false;
  const ok = await post(env, origin, 'updates.jpg', [
    "<b>Новое в Brew Crew: подарки каждый день и сундук возвращения</b>",
    "",
    "<b>Первая неделя.</b> Каждый день в игре тебя ждёт подарок: деньги, новые сотрудники, улучшения кофемашины и мест, бонусы к гостям и чеку. На седьмой день в команду придёт легендарный сотрудник. Календарь видно целиком, так что ты всегда знаешь, что будет завтра. Подарок открывается кнопкой рядом с залом, а на все семь даётся две недели. Подарки получают новые игроки и все, кто пока не дорос до 8 уровня.",
    "",
    "<b>Сундук возвращения.</b> Давно не заходил? Кофейня тебя ждала. Чем дольше ты отсутствовал, тем больше сундук: деньги, приток гостей, довольная команда, а после долгой паузы даже легендарный сотрудник.",
    "",
    "Заходи, твой подарок уже ждёт."
  ].join('\n'));
  await mark(env, 'gifts_1119', ok); return true;
}
// анонс Никиты с баннером: один пост (19.11.2026)
// запуск Леры: один пост в канал (17.11.2026)
async function leraPostTick(env, origin) {
  if (await posted(env, 'lera_post')) return false;
  const ok = await post(env, origin, 'lera_banner.jpg', [
    "<b>В Brew Crew пришла Лера</b>",
    "",
    "Новый особый гость: Лера, миксолог кофейни «Просвет». Ходит с фоксом, пьёт эспрессо в два глотка и говорит коротко.",
    "",
    "Лера заглянет к тебе пять раз, раз в 2–3 игровых дня:",
    "— <b>Знакомство.</b> Закажет двойной эспрессо и честно скажет, что с ним не так.",
    "— <b>Слои.</b> Зайдёт за стойку и покажет бариста, как налить эспрессо поверх тоника.",
    "— <b>Лёд и пена.</b> Принесёт томатно-огуречный лёд, поставит план на день и вечером проверит.",
    "— <b>Стажировка.</b> Заберёт бариста на день в «Просвет». Вернётся уровнем выше.",
    "— <b>Яблоко дьявола.</b> Соберёт свой фирменный напиток и оставит рецепт.",
    "",
    "«Яблоко дьявола» остаётся в меню навсегда, 690 ₽. Томатный тоник, земляничный соус, томатно-огуречный лёд, эспрессо, земляничная пена с болгарским перцем и чипс из бекона. Без алкоголя.",
    "",
    "Карточка Леры в «Особых гостях», её канал: t.me/spartgallery",
    "",
    "Лера придёт сама. Держи кофейню открытой."
  ].join('\n'));
  await mark(env, 'lera_post', ok); return true;
}
// запуск Елизаветы: один пост в канал и одно сообщение игрокам
const LIZA_AT = Date.parse('2026-11-05T18:00:00+03:00');
async function lizaTick(env, origin) {
  if (Date.now() < LIZA_AT) return false;
  if (!(await posted(env, 'liza_post'))) {
    const ok = await post(env, origin, 'liza_card.png', ['<b>В районе новая гостья: Елизавета из «кофеРУинер»</b>', '', 'Она ходит по кофейням с котом на плече и пишет обзоры. Смешные, честные и добрые. У каждой кофейни свой: она смотрит, какая вы, а не сколько вы потратили.', '', 'Пять визитов, раз в три дня. Между визитами можно что-то поменять и поднять оценку. После пятого — личный значок по типу вашей кофейни.', '', 'Её канал: <a href="https://t.me/eve_channel777">кофеРУинер</a>'].join('\n'));
    await mark(env, 'liza_post', ok); return true;
  }
  const k = 'liza_bc'; const st = await posted(env, k); if (st && st.info === 'done') return false;
  const after = st ? Number(st.info) || 0 : 0;
  const rows = (await env.DB.prepare('SELECT tg_id FROM players WHERE tg_id > ?1 AND COALESCE(banned,0) = 0 AND level >= 2 ORDER BY tg_id LIMIT 25').bind(after).all()).results || [];
  if (!rows.length) { await env.DB.prepare('INSERT OR REPLACE INTO posts (key, at, ok, info) VALUES (?1, ?2, 1, ?3)').bind(k, Date.now() - 3 * 60000, 'done').run(); return false; }
  const bot = await getBot(env); const app = bot ? `https://t.me/${bot.username}${env.APP_SHORT ? '/' + env.APP_SHORT : ''}?${env.APP_SHORT ? 'startapp' : 'start'}=liza` : origin;
  for (const r of rows) { try { await tgApi(env, 'sendMessage', { chat_id: r.tg_id, text: '<b>Елизавета из «кофеРУинер» вышла в район</b>\n\nСкоро она зайдёт и к тебе с котом на плече и напишет обзор твоей кофейни. У каждого он свой.', parse_mode: 'HTML', reply_markup: { inline_keyboard: [[{ text: 'Открыть кофейню', url: app }], [{ text: 'Канал кофеРУинер', url: 'https://t.me/eve_channel777' }]] } }); } catch {} }
  await env.DB.prepare('INSERT OR REPLACE INTO posts (key, at, ok, info) VALUES (?1, ?2, 1, ?3)').bind(k, Date.now() - 3 * 60000, String(rows[rows.length - 1].tg_id)).run();
  return false;
}




