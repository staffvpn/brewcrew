import {dispatchHelp} from './_help-notices.js';
import { STORE_ITEMS } from './_store.js';
// Общие функции для серверной части Brew Crew (Cloudflare Pages Functions)

export const ADMINS = [929887068, 432943377, 5822259013];
// сезон = календарный месяц по Москве; хвост октября 2026 — часть первого сезона «Осенняя хандра»
const WINTER_START = Date.parse('2026-12-05T08:28:43.325Z');
const WINTER_END = Date.parse('2027-01-11T00:00:00+03:00');
const MSK_OFFSET = 3 * 3600000;
export function seasonClosed(ts=Date.now()){return ts>=WINTER_END}
export function passClosed(sku){return seasonClosed()&&["pass","pass15","pass_boost15"].includes(sku)}
export function sezId(ts = Date.now()) {
  const id = new Date(ts + MSK_OFFSET).toISOString().slice(0, 7);
  if (ts >= WINTER_START && ts < WINTER_END) return '2026-12';
  if (id === '2026-10' || id === '2026-12') return '2026-11';
  return id;
}
export function sezBounds(id = sezId()) {
  if (id === '2026-11') return [Date.parse('2026-10-01T00:00:00+03:00'), WINTER_START];
  if (id === '2026-12') return [WINTER_START, WINTER_END];
  const [year, month] = id.split('-').map(Number);
  const start = id === '2027-01' ? WINTER_END : Date.UTC(year, month - 1, 1) - MSK_OFFSET;
  return [start, Date.UTC(year, month, 1) - MSK_OFFSET];
}
export const SEZ_NAMES = { '2026-11': 'Осенняя хандра', '2026-12': 'Новогодняя запара' };

export function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }
  });
}

// День по Москве (UTC+3) в формате YYYY-MM-DD
export function mskDay(ts = Date.now()) {
  return new Date(ts + 3 * 3600 * 1000).toISOString().slice(0, 10);
}

async function hmac(key, data) {
  const k = await crypto.subtle.importKey('raw', typeof key === 'string' ? new TextEncoder().encode(key) : key,
    { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(data)));
}
const hex = b => [...b].map(x => x.toString(16).padStart(2, '0')).join('');

// Проверка подписи initData от Telegram Mini App. Возвращает объект user или null.
export async function verifyInitData(initData, botToken, maxAgeSec = 86400 * 7) {
  if (!initData || !botToken) return null;
  const params = new URLSearchParams(initData);
  const hash = params.get('hash');
  if (!hash) return null;
  params.delete('hash');
  const check = [...params.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${k}=${v}`).join('\n');
  const secret = await hmac('WebAppData', botToken);
  const calc = hex(await hmac(secret, check));
  if (calc !== hash) return null;
  const authDate = Number(params.get('auth_date') || 0);
  if (!authDate || Date.now() / 1000 - authDate > maxAgeSec) return null;
  try { return JSON.parse(params.get('user') || 'null'); } catch { return null; }
}

export async function tgApi(env, method, body) {
  const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body)
  });
  return r.json();
}

// Каталог покупок за Telegram Stars (цены в звёздах)
export const SHOP = {
  ...STORE_ITEMS,
  lux_x_cat: { title: 'Золотой кот удачи', desc: 'Предмет оформления кофейни. Остаётся в коллекции.', stars: 120 },
  lux_x_gram: { title: 'Граммофон', desc: 'Предмет оформления кофейни. Остаётся в коллекции.', stars: 150 },
  lux_x_chand: { title: 'Хрустальная люстра', desc: 'Предмет оформления кофейни. Остаётся в коллекции.', stars: 250 },
  lux_clock: { title: 'Коллекционные часы', desc: 'Предмет оформления кофейни. Остаётся в коллекции.', stars: 90 },
  lux_d_aquarium: { title: 'Панорамный аквариум', desc: 'Предмет оформления кофейни. Остаётся в коллекции.', stars: 180 },
  frame_coffee_copper: { title: 'Медная кофейня', desc: 'Предмет оформления кофейни. Остаётся в коллекции.', stars: 150 },
  frame_coffee_moon: { title: 'Лунный кофе', desc: 'Предмет оформления кофейни. Остаётся в коллекции.', stars: 250 },
  frame_coffee_cream: { title: 'Ванильные искры', desc: 'Предмет оформления кофейни. Остаётся в коллекции.', stars: 200 },
  sub_owner: { title: 'Подписка «Владелец»', desc: 'Сейф копит выручку 12 часов вместо 6, команда без тебя держит темп 4 часа вместо 2, доход без тебя 80% вместо 60%. На 30 дней.', stars: 150, sub: true },
  int_loft: { title: 'Интерьер «Заводской лофт»', desc: 'Мягкий кирпич, бетонный пол, чёрный металл и лампы Эдисона. Средний чек +6%.', stars: 75 },
  int_scandi: { title: 'Интерьер «Фика»', desc: 'Белые стены, светлый дуб и шалфейные кресла. Гости ждут на 15% дольше.', stars: 100 },
  int_soviet: { title: 'Интерьер «Столовая №1»', desc: 'Пастельный кафель, клетчатый пол и плакат «Пей кофе». Гостей +8%.', stars: 50 },
  int_neon: { title: 'Интерьер «Не спим»', desc: 'Вечерний сиреневый зал и мягкий неон. После 20:00 гостей +30%.', stars: 150 },
  rename: { title: 'Новое название кофейни', desc: 'Одна смена названия. Новое название должно быть свободным.', stars: 50 },
  pass: { title: 'Пропуск сезона', desc: 'Платная ветка наград сезона: стиль зала, кот-бариста, легенда сезона, напиток сезона, золотая кофемашина, значок и дивиденды каждый день. Всё пройденное забирается сразу.', stars: 200 },
  pass15: { title: 'Пропуск сезона +15 ступеней', desc: 'Пропуск сезона и сразу 15 ступеней вперёд.', stars: 999, archived: true },
  pass_boost15: { title: '+15 ступеней пропуска', desc: 'Добавляет до 15 ступеней к активному пропуску, максимум до 50-й. Один раз за сезон.', stars: 500, noGift: true },
  frame_fire: { title: 'Рамка «Огонь»', desc: 'Анимированная рамка: пиксельное пламя над вывеской, огненная строка в рейтингах и дуэлях. Навсегда.', stars: 1000 },
  frame_bulbs: { title: 'Рамка «Огни кинотеатра»', desc: 'Анимированная рамка: лампочки бегут по кругу вывески. Видна в рейтингах и дуэлях. Навсегда.', stars: 1000 },
  frame_spark: { title: 'Рамка «Золотые искры»', desc: 'Анимированная рамка: блик по золоту и падающие монетки. Видна в рейтингах и дуэлях. Навсегда.', stars: 1000 },
  frame_aurora: { title: 'Рамка «Северное сияние»', desc: 'Анимированная рамка: цвета медленно переливаются. Видна в рейтингах и дуэлях. Навсегда.', stars: 1000 },
  frame_cat: { title: 'Рамка «Кот на вывеске»', desc: 'Анимированная рамка: кот гуляет по вывеске и садится сверху. Виден в рейтингах и дуэлях. Навсегда.', stars: 1000 },
  flagship: { title: 'Флагман района', desc: 'Навсегда: золотая анимированная вывеска, золотое имя в рейтингах и дуэлях, легендарный сотрудник с твоим именем, а гости других кофеен рассказывают о тебе.', stars: 1500 },
  supply_auto:{title:'Автозакупка',desc:'Постоянный автозаказ продуктов за деньги кофейни при остатке ниже 20%. Без хозтоваров. Включается на складе.',stars:249,once:1,noGift:true},
  uniform: { archived:true,title: 'Форма персонала', desc: 'Три стиля формы для всей команды: классика, джинса и бордо. Переключается в Настройках. Навсегда.', stars: 100 },
  music: { title: 'Музыка в зале', desc: 'Три плейлиста: джаз, лоу-фай и русский рок. Гости подпевают и обсуждают музыку. Навсегда.', stars: 75 },
  starter: { title: 'Набор «Первый месяц»', desc: '300 000 рублей в кассу, интерьер «Столовая №1» и двое суток гостей на 30% больше. Один раз.', stars: 49, cash: 1, once: 1 },
  cash_s: { title: 'Конверт от инвестора', desc: 'Игровые деньги: примерно дневная выручка кофейни, не меньше 300 000 ₽.', stars: 25, cash: 1 },
  cash_m: { title: 'Мама дала в долг без процентов', desc: 'Игровые деньги: примерно три дня выручки, не меньше 1 000 000 ₽.', stars: 60, cash: 3 },
  cash_l: { title: 'Чемодан из девяностых', desc: 'Игровые деньги: примерно восемь дней выручки, не меньше 3 000 000 ₽.', stars: 150, cash: 8 },
  cash_xl: { title: 'Спонсор из Дубая', desc: 'Игровые деньги: примерно двадцать дней выручки, не меньше 8 000 000 ₽.', stars: 350, cash: 20 }
};

// Подарки: что можно подарить и есть ли это уже у получателя
// Preserve descriptive premium entries and the permanent catalogue metadata.
for (const [sku,p] of Object.entries(STORE_ITEMS)) Object.assign(SHOP[sku],{once:1,category:p.category,skin:p.skin,oldCoins:p.oldCoins,currency:p.currency,gamePrice:p.gamePrice,...(p.currency==='XTR'?{stars:p.stars}:{}),...(p.category==='style'?{title:p.title}:{} )});
for (const [sku,p] of Object.entries(SHOP)) if (sku.startsWith('frame_') || ['flagship','uniform','music'].includes(sku)) p.once=1;
// Optional services and collections remain in Stars; everyday uniforms and music use cafe cash.
for (const p of Object.values(SHOP)) if(!p.currency){p.currency='XTR';p.gamePrice=0;}
for (const [sku,stars] of Object.entries({frame_coffee_copper:149,frame_coffee_moon:249,frame_coffee_cream:199,flagship:1499,sub_owner:299,pass:499,pass15:999,rename:99}))SHOP[sku].stars=stars;
Object.assign(SHOP.uniform,{currency:'GAME',gamePrice:1500000});
Object.assign(SHOP.music,{currency:'GAME',gamePrice:2500000});
// Fixed payouts are pinned to each invoice. Legacy quotes retain their revenue-based grant.
for (const [sku,stars,cashAmount] of [['cash_s',149,3000000],['cash_m',449,10000000],['cash_l',999,25000000],['cash_xl',2299,65000000],['starter',199,3000000]]) {
  Object.assign(SHOP[sku],{stars,cashAmount,cashVersion:2});
  SHOP[sku].desc=sku==='starter'?'3 000 000 ₽ в кассу, интерьер «Столовая №1» и двое суток гостей +30%. Один раз.':cashAmount.toLocaleString('ru-RU')+' ₽ в кассу. Фиксированная сумма, не зависит от выручки. Без налога; гостей +20% на сутки.';
}
// Набор выходных: с пятницы 18:00 до воскресенья 23:59 по Москве, один раз за выходные, вдвое выгоднее обычных пакетов.
SHOP.weekend = { title: 'Набор выходных', desc: '12 000 000 ₽ в кассу, вдвое выгоднее обычных пакетов. Без налога; гостей +20% на сутки. Только в выходные, один раз.', stars: 249, cash: 5, cashAmount: 12000000, cashVersion: 2, currency: 'XTR', gamePrice: 0, weekend: 1 };
export function weekendStart(ts = Date.now()) {
  const m = new Date(ts + 3 * 3600000); const dow = m.getUTCDay(); const h = m.getUTCHours();
  const inW = (dow === 5 && h >= 18) || dow === 6 || dow === 0; if (!inW) return 0;
  const back = dow === 5 ? 0 : dow === 6 ? 1 : 2;
  return Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), m.getUTCDate() - back, 18) - 3 * 3600000;
}
export const GIFTABLE = id => id !== 'weekend' && !!SHOP[id] && !SHOP[id].archived && !SHOP[id].noGift && SHOP[id].currency!=='GAME' && !SHOP[id].sub && id !== 'rename' && id !== 'flagship' && id !== 'starter';
export async function giftCheck(env, from, to, item) {
  if (!GIFTABLE(item)) return { ok: false, error: 'Это нельзя подарить' };
  if (!to || to === from) return { ok: false, error: 'Выбери другую кофейню' };
  const p = await env.DB.prepare('SELECT tg_id, cafe, banned FROM players WHERE tg_id = ?1').bind(to).first();
  if (!p || p.banned || !p.cafe) return { ok: false, error: 'Такой кофейни нет' };
  const has = await giftOwned(env, to, item);
  if (has) return { ok: false, error: 'У «' + p.cafe + '» это уже есть' };
  return { ok: true, id: p.tg_id, cafe: p.cafe };
}
export async function giftOwned(env, to, item) {
  if (SHOP[item] && SHOP[item].cash) return false;
  const rows = (await env.DB.prepare('SELECT item, created_at FROM purchases WHERE tg_id = ?1 AND refunded = 0 AND (item = ?2 OR item IN (\'pass\',\'pass15\'))').bind(to, item).all()).results || [];
  if (item === 'pass' || item === 'pass15') { const cur = sezId(); return rows.some(r => (r.item === 'pass' || r.item === 'pass15') && sezId(r.created_at) === cur); }
  return rows.some(r => r.item === item);
}

// Отправка накопившихся напоминаний (вызывается из трекинга и вебхука — «ленивый крон»)
export async function dispatchReminders(env, limit = 15) {
  if (!env.DB || !env.BOT_TOKEN) return 0;
  const now = Date.now();
  const h = (new Date(now + 3 * 3600000)).getUTCHours();
  if (h < 10 || h >= 22) return 0; // ночью не пишем
  await dispatchHelp(env,now,tgApi).catch(()=>{});
  const due = (await env.DB.prepare('SELECT r.id, r.tg_id, r.text FROM reminders r JOIN players p ON p.tg_id = r.tg_id WHERE r.sent = 0 AND r.at <= ?1 AND p.write_ok = 1 ORDER BY r.at LIMIT ?2').bind(now, limit).all()).results || [];
  for (const r of due) {
    // не больше одного уведомления в сутки на игрока
    const last = await env.DB.prepare('SELECT MAX(sent_at) t FROM reminders WHERE tg_id = ?1 AND sent = 1').bind(r.tg_id).first();
    if (last && last.t && now - last.t < 20 * 3600000) { await env.DB.prepare('UPDATE reminders SET sent = 2 WHERE id = ?1').bind(r.id).run(); continue; }
    await env.DB.prepare('UPDATE reminders SET sent = 1, sent_at = ?2 WHERE id = ?1').bind(r.id, now).run();
    try { await tgApi(env, 'sendMessage', { chat_id: r.tg_id, text: r.text, reply_markup: { inline_keyboard: [[{ text: 'Открыть кофейню', web_app: { url: env.APP_URL || 'https://brewcrew.pages.dev' } }]] } }); } catch {}
  }
  return due.length;
}
let botInfo = null;
export async function getBot(env) {
  if (botInfo) return botInfo;
  const r = await tgApi(env, 'getMe', {});
  if (r.ok) botInfo = r.result;
  return botInfo;
}

// Рефералы. Привязка друга к пригласившему: только для новых (до 3 суток) и только один раз.
export const REF_START = 100000, REF_NOW = 50000, REF_REWARD = 150000, REF_WINDOW = 3 * 86400000;
const escH = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
export function parseRef(v) { const m = typeof v === 'string' ? v.match(/^ref_(\d{3,15})$/) : null; return m ? Number(m[1]) : null; }
async function refLog(env, uid, ref, src, res) { try { await env.DB.prepare('INSERT INTO ref_log (tg_id, ref, src, res, at) VALUES (?1, ?2, ?3, ?4, ?5)').bind(uid, ref, src || null, res, Date.now()).run(); } catch {} }
// Привязка: друг без пригласившего, новый (до 3 суток) или ещё невысокого уровня (до 5). force — ручная привязка из админки.
export async function bindReferrer(env, user, refId, src, force) {
  if (!refId || !user || !user.id) return false;
  if (refId === user.id) { await refLog(env, user.id, refId, src, 'self'); return false; }
  const inv = await env.DB.prepare('SELECT tg_id, first_name, referrer FROM players WHERE tg_id = ?1').bind(refId).first();
  if (!inv) { await refLog(env, user.id, refId, src, 'no_inviter'); return false; }
  if (inv.referrer === user.id) { await refLog(env, user.id, refId, src, 'circular'); return false; }
  const now = Date.now();
  await env.DB.prepare('INSERT OR IGNORE INTO players (tg_id, username, first_name, lang, created_at, last_seen, sessions) VALUES (?1, ?2, ?3, ?4, ?5, 0, 0)')
    .bind(user.id, user.username || null, user.first_name || null, user.language_code || null, now).run();
  const r = force
    ? await env.DB.prepare('UPDATE players SET referrer = ?2 WHERE tg_id = ?1 AND (referrer IS NULL OR referrer != ?2)').bind(user.id, refId).run()
    : await env.DB.prepare('UPDATE players SET referrer = ?2 WHERE tg_id = ?1 AND referrer IS NULL AND (created_at > ?3 OR COALESCE(level, 1) <= 5)').bind(user.id, refId, now - REF_WINDOW).run();
  if (!(r.meta && r.meta.changes)) {
    const me = await env.DB.prepare('SELECT referrer, level FROM players WHERE tg_id = ?1').bind(user.id).first();
    if (!(me && me.referrer === refId)) await refLog(env, user.id, refId, src, me && me.referrer ? 'has_other' : 'too_old');
    return false;
  }
  await refLog(env, user.id, refId, src, 'ok');
  await env.DB.prepare("INSERT INTO admin_ops (tg_id, op, amount, text, created_at) VALUES (?1, 'refgift', ?2, ?3, ?4)")
    .bind(user.id, REF_START, 'Бонус за вход по приглашению: +100 000 ₽', now).run();
  await env.DB.prepare("INSERT INTO admin_ops (tg_id, op, amount, text, created_at) VALUES (?1, 'refgift', ?2, ?3, ?4)")
    .bind(refId, REF_NOW, `${user.first_name || 'Друг'} пришёл по твоей ссылке: +50 000 ₽`, now).run();
  try { await tgApi(env, 'sendMessage', { chat_id: refId, parse_mode: 'HTML', text: `По твоей ссылке пришёл <b>${escH(user.first_name || 'друг')}</b>. Тебе 50 000 ₽ уже ждут в игре, а когда он дойдёт до 3 уровня, придёт ещё 150 000 ₽.` }); } catch {}
  try { await payReferrer(env, user.id); } catch {}
  return true;
}
// Награда пригласившему, когда друг дошёл до 3 уровня. Выдаётся один раз за каждого друга.
export async function payReferrer(env, uid) {
  const r = await env.DB.prepare('UPDATE players SET ref_paid = 1, ref_claimed = ref_claimed WHERE tg_id = ?1 AND referrer IS NOT NULL AND level >= 3 AND COALESCE(ref_paid, 0) = 0').bind(uid).run();
  if (!(r.meta && r.meta.changes)) return false;
  const f = await env.DB.prepare('SELECT referrer, first_name, cafe FROM players WHERE tg_id = ?1').bind(uid).first();
  if (!f || !f.referrer) return false;
  await env.DB.prepare("INSERT INTO admin_ops (tg_id, op, amount, text, created_at) VALUES (?1, 'refgift', ?2, ?3, ?4)")
    .bind(f.referrer, REF_REWARD, `${f.first_name || 'Друг'} дошёл до 3 уровня: +150 000 ₽`, Date.now()).run();
  try { await tgApi(env, 'sendMessage', { chat_id: f.referrer, parse_mode: 'HTML', text: `Твой друг <b>${escH(f.first_name || '')}</b> («${escH(f.cafe || '?')}») дошёл до 3 уровня. Тебе 150 000 ₽, заберутся при входе в игру.` }); } catch {}
  return true;
}
