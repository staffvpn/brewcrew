// 02.12: откуда приходят игроки и как растёт канал. Источник — параметр ссылки startapp (channel, upd, ad1, ref_…).
import { tgApi, mskDay, ADMINS } from './_lib.js';

const SRC_N = { channel: 'кнопка в канале', upd: 'пост об обновлении', boss: 'пост про босса', liza: 'пост про Лизу', duel: 'дуэли', ref: 'приглашение друга', ad1: 'Telegram Ads 1', ad2: 'Telegram Ads 2', blog: 'блогер', feed: 'посты для ленты' };
const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/\s|,/g, ' ');

export function srcOf(sp) {
  if (!sp || !/^[a-z0-9_-]{2,40}$/i.test(sp)) return null;
  if (sp.startsWith('ref_')) return 'ref';
  if (sp.startsWith('duel')) return 'duel';
  return sp.slice(0, 24).toLowerCase();
}

export async function srcTrack(env, uid, initData, now) {
  try {
    const sp = new URLSearchParams(initData || '').get('start_param'); const src = srcOf(sp); if (!src) return;
    const pl = await env.DB.prepare('SELECT created_at FROM players WHERE tg_id = ?1').bind(uid).first();
    const isNew = pl && now - pl.created_at < 15 * 60000 ? 1 : 0;
    await env.DB.prepare('INSERT OR IGNORE INTO src_log (day, src, tg_id, is_new, at) VALUES (?1, ?2, ?3, ?4, ?5)').bind(mskDay(now), src, uid, isNew, now).run();
    if (isNew) await env.DB.prepare('UPDATE players SET src = ?2 WHERE tg_id = ?1 AND src IS NULL').bind(uid, src).run();
  } catch {}
}

async function subsAt(env, day) { const r = await env.DB.prepare('SELECT val FROM cache WHERE key = ?1').bind('subs_' + day).first(); return r ? Number(r.val) : null; }

export async function statsText(env, days = 7) {
  const now = Date.now(), since = now - days * 86400000, d0 = mskDay(since);
  const subsNow = await subsAt(env, mskDay(now)), subsWas = await subsAt(env, d0);
  const nw = await env.DB.prepare('SELECT COUNT(*) n FROM players WHERE created_at > ?1').bind(since).first();
  const bySrc = (await env.DB.prepare("SELECT COALESCE(src, '') s, COUNT(*) n FROM players WHERE created_at > ?1 GROUP BY s ORDER BY n DESC").bind(since).all()).results || [];
  const back = (await env.DB.prepare('SELECT src, COUNT(DISTINCT tg_id) n FROM src_log WHERE day >= ?1 AND is_new = 0 GROUP BY src ORDER BY n DESC').bind(d0).all()).results || [];
  const dau = await env.DB.prepare('SELECT COUNT(*) * 1.0 / COUNT(DISTINCT day) a FROM days WHERE day >= ?1').bind(d0).first();
  const lines = [`<b>Brew Crew за ${days} дн.</b>`, ''];
  if (subsNow != null) lines.push(`Канал: ${fmt(subsNow)} подписчиков` + (subsWas != null ? ` (${subsNow - subsWas >= 0 ? '+' : ''}${subsNow - subsWas})` : ''));
  lines.push(`Новых игроков: ${nw ? nw.n : 0}`);
  bySrc.forEach(r => lines.push(`— ${r.s ? (SRC_N[r.s] || r.s) : 'без ссылки (поиск, каталог, переслали бота)'}: ${r.n}`));
  if (back.length) { lines.push('', 'Вернулись в игру по ссылкам:'); back.forEach(r => lines.push(`— ${SRC_N[r.src] || r.src}: ${r.n}`)); }
  if (dau && dau.a) lines.push('', `Игроков в день в среднем: ${Math.round(dau.a)}`);
  return lines.join('\n');
}

// раз в день — число подписчиков канала, по понедельникам в 10:00 — отчёт админам
export async function statsTick(env) {
  try {
    const now = Date.now(), day = mskDay(now);
    if (env.CHANNEL_ID && (await subsAt(env, day)) == null) {
      const r = await tgApi(env, 'getChatMemberCount', { chat_id: env.CHANNEL_ID });
      if (r && r.ok) await env.DB.prepare('INSERT OR REPLACE INTO cache (key, val, at) VALUES (?1, ?2, ?3)').bind('subs_' + day, String(r.result), now).run();
    }
    const msk = new Date(now + 3 * 3600000);
    if (msk.getUTCDay() === 1 && msk.getUTCHours() >= 10) {
      const k = 'wrep_' + day; const was = await env.DB.prepare('SELECT key FROM cache WHERE key = ?1').bind(k).first(); if (was) return;
      await env.DB.prepare('INSERT OR IGNORE INTO cache (key, val, at) VALUES (?1, ?2, ?3)').bind(k, '1', now).run();
      const t = await statsText(env, 7);
      for (const a of ADMINS) await tgApi(env, 'sendMessage', { chat_id: a, text: t, parse_mode: 'HTML' });
    }
  } catch {}
}
