import {sezBounds, sezId} from './_lib.js';

const POINTS_PER_LEVEL = 160;
const MAX_LEVEL = 50;
const FULL_LEVEL_PRICE = 14;
const MAX_POINTS = POINTS_PER_LEVEL * MAX_LEVEL;
const QUOTE_MS = 10 * 60000;

export function nextSeasonLevel(points) {
  if (!Number.isSafeInteger(points) || points < 0 || points >= MAX_POINTS) return null;
  const level = Math.floor(points / POINTS_PER_LEVEL) + 1;
  const missing = level * POINTS_PER_LEVEL - points;
  return {level, points: missing, stars: Math.ceil(missing * FULL_LEVEL_PRICE / POINTS_PER_LEVEL)};
}

const paidPoints = `SELECT COALESCE(SUM(CAST(c.val AS INTEGER)),0) FROM purchases p
  JOIN cache c ON c.key='pass_level_receipt_' || p.charge_id
  WHERE p.tg_id=?1 AND p.item='pass_level' AND p.refunded=0 AND p.created_at>=?2 AND p.created_at<?3`;

export async function makeSeasonLevelQuote(env, userId, request, now) {
  const season = sezId(now);
  if (request.season !== season) return {error:'Сезон обновился. Открой вкладку заново.'};
  const base = request.earned;
  if (!Number.isSafeInteger(base) || base < 0) return {error:'Не удалось определить прогресс пропуска.'};
  const [start, end] = sezBounds(season);
  const paid = Number((await env.DB.prepare(`SELECT (${paidPoints}) AS points`).bind(userId,start,end).first())?.points || 0);
  // Client progress only reduces the number of credits offered. Every credit delivered
  // is priced on the server, and paid progress is read from the receipts.
  const next = nextSeasonLevel(base + paid);
  if (!next) return {error:'Все ступени сезона уже открыты.'};
  if (request.level !== next.level || request.stars !== next.stars || request.points !== next.points)
    return {error:'Прогресс изменился. Открой сезон заново, чтобы увидеть новую цену.'};
  return {seasonAt: now, paid, base, ...next};
}

export function validSeasonLevelQuote(quote) {
  if (!Number.isSafeInteger(quote.seasonAt) || quote.seasonAt <= 0 ||
      !Number.isSafeInteger(quote.base) || quote.base < 0 ||
      !Number.isSafeInteger(quote.paid) || quote.paid < 0) return false;
  const next = nextSeasonLevel(quote.base + quote.paid);
  return !!next && quote.level === next.level && quote.points === next.points && quote.amount === next.stars;
}

export async function reserveSeasonLevel(env, payment, checkoutId, now) {
  const season = sezId(payment.seasonAt);
  if (season !== sezId(now) || now - payment.seasonAt >= QUOTE_MS)
    return 'Счёт устарел. Открой новый счёт в пропуске.';
  const [start, end] = sezBounds(season);
  const lockKey = seasonLevelLockKey(season,payment.u);
  const lock = await env.DB.prepare(`INSERT INTO cache(key,val,at)
    SELECT ?4,?5,?6 WHERE (${paidPoints})=?7
      AND NOT EXISTS (SELECT 1 FROM cache WHERE key=?8)
    ON CONFLICT(key) DO UPDATE SET val=excluded.val,at=excluded.at
    WHERE cache.at<?9 OR cache.val=excluded.val`)
    .bind(payment.u,start,end,lockKey,payment.n+':'+checkoutId,now,payment.levelPaid,seasonLevelUsedKey(payment.n),now-QUOTE_MS).run();
  return lock.meta?.changes ? null : 'Прогресс изменился или другой счёт уже открыт. Проверь пропуск.';
}

export const seasonLevelUsedKey = nonce => 'pass_level_paid_' + nonce;
export const seasonLevelLockKey = (season, userId) => 'pass_level_checkout_' + season + '_' + userId;
