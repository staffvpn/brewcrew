import {bc2PaymentUpdate} from '../_bc2payments.js';
import {passClosed} from '../_lib.js';
import {seasonBoostError} from '../_purchases.js';
import {paymentPayload} from '../_payment.js';
// POST /tg/webhook — сюда Telegram присылает сообщения боту. Команды: /start, /admin (только для админов).
import { ADMINS, json, mskDay, tgApi, SHOP, dispatchReminders, parseRef, bindReferrer, GIFTABLE, sezId } from '../_lib.js';
import { adminCommand, adminCallback, adminInput } from '../_admin.js';
import { channelTick } from '../_channel.js';
import { inlineAnswer } from '../_inline.js';
import { statsText } from '../_stats.js';

const fmt = n => Math.round(n).toLocaleString('ru-RU').replace(/ |,/g, ' ');
const esc = s => String(s ?? '').replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));

export async function onRequestPost({ request, env, waitUntil }) {
  if (waitUntil) { waitUntil(dispatchReminders(env)); waitUntil(channelTick(env, new URL(request.url).origin)); }
  if (env.WEBHOOK_SECRET && request.headers.get('X-Telegram-Bot-Api-Secret-Token') !== env.WEBHOOK_SECRET) {
    return json({ ok: false }, 403);
  }
  let upd;
  try { upd = await request.json(); } catch { return json({ ok: true }); }
  const bc2=await bc2PaymentUpdate(env,upd);if(bc2)return bc2;
  // оплата звёздами: подтверждаем счёт и записываем покупку
  if (upd.pre_checkout_query) {
    const q = upd.pre_checkout_query;
    let error = 'Товар не найден, попробуй ещё раз из игры';
    if(env.WEBHOOK_SECRET){
      try{
        const p=await paymentPayload(env,q,q.from.id);
        // Pre-issued legacy pass bundles remain payable, including existing gift invoices.
        if(p&&!passClosed(p.i)&&(!p.g||((GIFTABLE(p.i)||p.n&&(SHOP[p.i].currency==='GAME'||p.i==='pass15'))&&p.g!==p.u))){
          error=null;
          if(p.i==='pass_boost15'){
            const now=Date.now(),season=sezId(now);
            error=sezId(p.seasonAt)===season?await seasonBoostError(env,p.u,now):'Счёт относится к завершённому сезону.';
            if(!error){
              const key='pass_boost_checkout_'+season+'_'+p.u;
              const lock=await env.DB.prepare(`INSERT INTO cache(key,val,at) VALUES(?1,?2,?3)
                ON CONFLICT(key) DO UPDATE SET val=excluded.val,at=excluded.at
                WHERE cache.at<?4 OR cache.val=excluded.val`).bind(key,String(q.id),now,now-10*60000).run();
              if(!lock.meta?.changes)error='Оплата дополнительных ступеней уже открыта.';
            }
          }
        }
      }catch{error='Не удалось проверить покупку. Попробуй ещё раз из игры.';}
    }
    await tgApi(env,'answerPreCheckoutQuery',error?
      {pre_checkout_query_id:q.id,ok:false,error_message:error}:{pre_checkout_query_id:q.id,ok:true});
    return json({ ok: true });
  }
  if (upd.inline_query) { try { await inlineAnswer(env, upd.inline_query, new URL(request.url).origin); } catch {} return json({ ok: true }); }
  if (upd.callback_query) {
    if (/^[pa]:/.test(String(upd.callback_query.data || '')) && env.DB) await adminCallback(env, upd.callback_query);
    else await tgApi(env, 'answerCallbackQuery', { callback_query_id: upd.callback_query.id });
    return json({ ok: true });
  }
  const msg = upd.message;
  if (msg && msg.successful_payment && env.DB) {
    if(!env.WEBHOOK_SECRET)return json({ok:false,error:'payment verification unavailable'},503);
    const p=msg.successful_payment,pl=await paymentPayload(env,p,msg.from.id);
    if(!pl)return json({ok:false,error:'invalid payment'},400);
    const item=pl.i,gift=Number(pl.g)||0,owner=gift||msg.from.id,now=Date.now();
    if(gift&&!GIFTABLE(item)&&!(pl.n&&(SHOP[item].currency==='GAME'||item==='pass15')))return json({ok:false},400);
    const exp=item==='sub_owner'?(p.subscription_expiration_date?p.subscription_expiration_date*1000:now+30*86400000):null;
    const writes=[env.DB.prepare('INSERT OR IGNORE INTO purchases (charge_id,tg_id,item,stars,created_at,expires_at,gift_from) VALUES (?1,?2,?3,?4,?5,?6,?7)').bind(p.telegram_payment_charge_id,owner,item,p.total_amount,pl.seasonAt??now,exp,gift?msg.from.id:null)];
    if(SHOP[item].cash)writes.push(env.DB.prepare("INSERT INTO admin_ops (tg_id,op,amount,text,created_at,by_admin) SELECT ?1,?2,?3,?4,?5,0 WHERE changes()=1").bind(owner,pl.fixedCash?'give':'cash',pl.fixedCash||SHOP[item].cash,(pl.fixedCash?'Stars · ':'')+SHOP[item].title,now));
    const result=await env.DB.batch(writes);if(result[0]?.meta?.changes===0)return json({ok:true});
    if(gift){
      if(!SHOP[item].cash)await env.DB.prepare("INSERT INTO admin_ops (tg_id,op,amount,text,created_at,by_admin) VALUES (?1,'ent',0,'',?2,0)").bind(owner,now).run();
      const from=await env.DB.prepare('SELECT cafe FROM players WHERE tg_id=?1').bind(msg.from.id).first();
      await env.DB.prepare('INSERT INTO admin_ops (tg_id,op,amount,text,created_at,by_admin) VALUES (?1,?2,0,?3,?4,0)').bind(owner,'giftin',JSON.stringify({from:from?.cafe||'Друг',item,title:SHOP[item].title}),now).run();
      try{await tgApi(env,'sendMessage',{chat_id:gift,text:'Тебе подарок! Кофейня «'+(from?.cafe||'Друг')+'» дарит: '+SHOP[item].title+'. Зайди в игру, он уже там.'});}catch{}
    }
    await tgApi(env,'sendMessage',{chat_id:msg.chat.id,text:gift?'Подарок отправлен.':'Готово! Покупка уже в игре.'});
    return json({ok:true});
  }
  if (msg && msg.refunded_payment && env.DB) {
    await env.DB.prepare('UPDATE purchases SET refunded = 1 WHERE charge_id = ?1').bind(msg.refunded_payment.telegram_payment_charge_id).run();
    return json({ ok: true });
  }
  if (!msg || !msg.text) return json({ ok: true });
  const chat = msg.chat.id, from = msg.from && msg.from.id;
  const text = msg.text.trim();
  const origin = new URL(request.url).origin;

  if (env.DB && ADMINS.includes(from) && !text.startsWith('/') && await adminInput(env, chat, from, msg.message_id, text)) return json({ ok: true });
  if (text.startsWith('/admin')) {
    if (!env.DB) { await tgApi(env, 'sendMessage', { chat_id: chat, text: 'База не подключена.' }); return json({ ok: true }); }
    if (ADMINS.includes(from) && waitUntil && env.WEBHOOK_SECRET) waitUntil(Promise.all([
      tgApi(env, 'setWebhook', { url: origin + '/tg/webhook', secret_token: env.WEBHOOK_SECRET, allowed_updates: ['message', 'pre_checkout_query', 'callback_query', 'inline_query'] }),
      tgApi(env, 'setMyCommands', { scope: { type: 'chat', chat_id: chat }, commands: [{ command: 'admin', description: 'Админка' }, { command: 'start', description: 'Открыть кофейню' }] })
    ]));
    await adminCommand(env, chat, from, text, origin);
  } else if ((text.startsWith('/rel10off') || text.startsWith('/rel10on')) && ADMINS.includes(from) && env.DB) {
    const off = text.startsWith('/rel10off');
    await env.DB.prepare("INSERT INTO cache (key, val, at) VALUES ('rel10_off', ?1, ?2) ON CONFLICT(key) DO UPDATE SET val = ?1, at = ?2").bind(off ? '1' : '0', Date.now()).run();
    await tgApi(env, 'sendMessage', { chat_id: chat, text: off ? 'Обновление 10 выключено. Игроки вернутся к прежней игре в течение 10 минут (или сразу после перезапуска игры). Пост об обновлении не выйдет. Включить обратно: /rel10on' : 'Обновление 10 включено (после 1 декабря 12:00 МСК — у всех, до этого — только у админов). Выключить: /rel10off' });
  } else if (text.startsWith('/answers') && ADMINS.includes(from) && env.DB) {
    const n = Math.min(10, Math.max(0, parseInt(text.split(/\s+/)[1]) || 0));
    const all = (await env.DB.prepare("SELECT * FROM survey WHERE sid = 'dec26b' ORDER BY id DESC").all()).results || [];
    if (!all.length) { await tgApi(env, 'sendMessage', { chat_id: chat, text: 'Ответов пока нет.' }); }
    else {
      const esc = t => String(t ?? '').replace(/[<&>]/g, c => ({ '<': '&lt;', '&': '&amp;', '>': '&gt;' }[c]));
      const A = all.map(r => { try { return JSON.parse(r.answers); } catch { return {}; } });
      const dec = (a, v) => { const m = /А=(\S+), Б=(\S+)/.exec(a.gfx || ''); if (!m) return v; return v === 'А' ? m[1].replace(',', '') : v === 'Б' ? m[2] : v; };
      A.forEach(a => { if (a.cafe) a.cafeD = dec(a, a.cafe); if (a.send) a.sendD = dec(a, a.send); const m = /А=(\S+), Б=(\S+)/.exec(a.gfx || ''); if (m) { a['words_' + m[1].replace(',', '')] = a.wordsA; a['words_' + m[2]] = a.wordsB; } });
      const avg = k => { const v = A.map(a => Number(a[k])).filter(x => Number.isFinite(x)); return v.length ? (v.reduce((x, y) => x + y, 0) / v.length).toFixed(1) : '—'; };
      const cnt = k => { const c = {}; A.forEach(a => { const v = a[k]; (Array.isArray(v) ? v : v ? [v] : []).forEach(x => c[x] = (c[x] || 0) + 1); }); return Object.entries(c).sort((x, y) => y[1] - x[1]).map(([k2, v]) => `  ${esc(k2)} — ${v}`).join('\n') || '  —'; };
      const grid = {}; A.forEach(a => { for (const [k2, v] of Object.entries(a.agree || {})) { grid[k2] = grid[k2] || {}; grid[k2][v] = (grid[k2][v] || 0) + 1; } });
      const gtxt = Object.entries(grid).map(([k2, o]) => `  ${esc(k2)}…: ${Object.entries(o).map(([x, y]) => x.toLowerCase() + ' ' + y).join(', ')}`).join('\n') || '  —';
      const msgs = [
        `<b>Анкета: ${all.length} ответов</b>\n\nСоветуют другу (0–10): ${avg('nps')}\nГрубость персонажей (1–5): ${avg('rude')}\n\n<b>Графика: где выпили бы кофе</b>\n${cnt('cafeD')}\n\n<b>Графика: что отправили бы другу</b>\n${cnt('sendD')}\n\n<b>Слова про ноябрьскую</b>\n${cnt('words_ноябрь')}\n\n<b>Слова про новую</b>\n${cnt('words_новая')}`,
        `<b>Стиль игры: реакция на завал</b>\n${cnt('react')}\n\n<b>Идеальный заход</b>\n${cnt('ideal')}\n\n<b>Приятная похвала</b>\n${cnt('praise')}\n\n<b>Согласны ли</b>\n${gtxt}`,
        `<b>Что смешнее</b>\n${cnt('funny')}\n\n<b>Ощущение от денег</b>\n${cnt('feel')}\n\n<b>За что заплатили бы</b>\n${cnt('pay')}\n\n<b>Начать с нуля</b>\n${cnt('restart')}\n\n<b>Когда играют</b>\n${cnt('when')}\n\n<b>Длина захода</b>\n${cnt('session')}\n\nОтдельные анкеты: /answers 5`
      ];
      if (!n) for (const m of msgs) await tgApi(env, 'sendMessage', { chat_id: chat, text: m.slice(0, 4000), parse_mode: 'HTML' });
      const L = { since: 'Играет', when: 'Когда', session: 'Заход', react: 'Завал', ideal: 'Идеальный заход', praise: 'Похвала', cafeD: 'Кофе выпил бы в', sendD: 'Отправил бы другу', funny: 'Смешнее', rude: 'Грубость', feel: 'Деньги', angry: 'Раздражение', pay: 'Заплатил бы', tell: 'Рассказал бы другу', restart: 'С нуля', nps: 'Посоветует', contact: 'Можно написать' };
      for (const r of all.slice(0, n)) {
        const a = A[all.indexOf(r)], who = r.username ? '@' + r.username : (r.nick || (r.tg_id ? 'id ' + r.tg_id : 'аноним'));
        const when = new Date(r.at + 3 * 3600000).toISOString().slice(5, 16).replace('T', ' ');
        const lines = Object.entries(L).filter(([k2]) => a[k2] !== undefined && a[k2] !== '').map(([k2, t]) => `<b>${t}:</b> ${esc(Array.isArray(a[k2]) ? a[k2].join(', ') : a[k2])}`);
        if (a.words_ноябрь) lines.push('<b>Ноябрьская:</b> ' + esc(a.words_ноябрь.join(', ')));
        if (a.words_новая) lines.push('<b>Новая:</b> ' + esc(a.words_новая.join(', ')));
        await tgApi(env, 'sendMessage', { chat_id: chat, text: (`<b>${esc(who)}</b> · ${when}\n\n` + lines.join('\n')).slice(0, 4000), parse_mode: 'HTML' });
      }
    }
  } else if (/^\/(badge|badges|unbadge)\b/.test(text) && ADMINS.includes(from) && env.DB) {
    const findUser = async (who) => { who = (who || '').trim(); if (!who) return null; if (/^\d+$/.test(who)) return Number(who);
      const r = await env.DB.prepare('SELECT tg_id FROM players WHERE lower(username) = lower(?1)').bind(who.replace(/^@/, '')).first(); return r ? r.tg_id : null; };
    const say = t => tgApi(env, 'sendMessage', { chat_id: chat, text: t });
    if (text.startsWith('/unbadge')) {
      const id = parseInt(text.split(/\s+/)[1]); if (!id) { await say('Формат: /unbadge номер (номер видно в /badges @ник)'); }
      else { const r = await env.DB.prepare('DELETE FROM bc2_badges WHERE id = ?1').bind(id).run(); await say(r.meta && r.meta.changes ? 'Значок убран.' : 'Не нашёл такой значок.'); }
    } else if (text.startsWith('/badges')) {
      const uid = await findUser(text.split(/\s+/)[1]);
      if (!uid) { const all = (await env.DB.prepare('SELECT b.id, b.tg_id, p.username, b.name FROM bc2_badges b LEFT JOIN players p ON p.tg_id = b.tg_id ORDER BY b.id DESC LIMIT 30').all()).results || [];
        await say(all.length ? 'Последние особые значки:\n' + all.map(x => `${x.id}. ${x.username ? '@' + x.username : x.tg_id} — ${x.name}`).join('\n') : 'Особых значков пока нет.\n\nВыдать: /badge @ник Название — за что'); }
      else { const l = (await env.DB.prepare('SELECT id, name, descr FROM bc2_badges WHERE tg_id = ?1 ORDER BY id').bind(uid).all()).results || [];
        await say(l.length ? l.map(x => `${x.id}. ${x.name}${x.descr ? ' — ' + x.descr : ''}`).join('\n') : 'У этого игрока особых значков нет.'); }
    } else {
      const m = /^\/badge\s+(\S+)\s+(.+)$/s.exec(text);
      if (!m) { await say('Формат: /badge @ник Название — за что\nПример: /badge @karnaxh Голос кофейни — помог решить судьбу игры\n\nСписок: /badges или /badges @ник\nУбрать: /unbadge номер'); }
      else {
        const uid = await findUser(m[1]);
        if (!uid) { await say('Не нашёл игрока ' + m[1] + '. Можно указать числовой id.'); }
        else {
          const [name, ...rest] = m[2].split(/\s+[—-]\s+/); const descr = rest.join(' — ').trim();
          await env.DB.prepare('INSERT INTO bc2_badges (tg_id, name, descr, by_id, at) VALUES (?1, ?2, ?3, ?4, ?5)').bind(uid, name.trim().slice(0, 60), descr.slice(0, 200), from, Date.now()).run();
          await say(`Выдал значок «${name.trim()}» игроку ${m[1]}. Он увидит его в Brew Crew 2 при следующем заходе.`);
        }
      }
    }
  } else if (text.startsWith('/survey')) {
    await tgApi(env, 'sendMessage', { chat_id: chat, text: 'Анкета про Brew Crew: 5–7 минут. Нам правда важен ваш ответ.', reply_markup: { inline_keyboard: [[{ text: 'Пройти анкету', web_app: { url: 'https://brewcrew.pages.dev/survey/' } }]] } });
  } else if (text.startsWith('/custom') && ADMINS.includes(from)) {
    await tgApi(env, 'sendMessage', { chat_id: chat, text: 'Настраиваемая версия: редактор каталога магазина. Изменения идут в черновик, в игру попадают после публикации.', reply_markup: { inline_keyboard: [[{ text: 'Открыть редактор', web_app: { url: 'https://brewcrew.pages.dev/custom/' } }]] } });
  } else if (/^\/bc3(?:@\w+)?(?:\s|$)/i.test(text) && msg.chat.type === 'private') {
    await tgApi(env, 'sendMessage', {
      chat_id: chat, text: 'Brew Crew 3 · Запара',
      reply_markup: { inline_keyboard: [[{ text: 'За стойку', web_app: { url: 'https://brewcrew.pages.dev/bc3/' } }]] }
    });
  } else if (/^\/bc2(?:@\w+)?(?:\s|$)/i.test(text)) {
    if (!ADMINS.includes(from)) { await tgApi(env, 'sendMessage', {chat_id:chat,text:'BREW CREW 2: закрытый тест, доступ пока только у тестировщиков.'}); }
    else if (msg.chat.type !== 'private') { await tgApi(env, 'sendMessage', {chat_id:chat,text:'Открой /bc2 в личном чате с ботом.'}); }
    else { await tgApi(env, 'sendMessage', { chat_id: chat, text: 'BREW CREW 2 · закрытый тест', reply_markup: { inline_keyboard: [[{ text: 'Открыть BREW CREW 2', web_app: { url: 'https://brewcrew.pages.dev/bc2-private/' } }]] } }); }
  } else if (text.startsWith('/stats') && ADMINS.includes(from) && env.DB) {
    const d = Math.max(1, Math.min(60, parseInt(text.split(' ')[1], 10) || 7));
    await tgApi(env, 'sendMessage', { chat_id: chat, text: await statsText(env, d), parse_mode: 'HTML' });
  } else if ((text.startsWith('/econ2off') || text.startsWith('/econ2on')) && ADMINS.includes(from) && env.DB) {
    const off = text.startsWith('/econ2off');
    await env.DB.prepare("INSERT INTO cache (key, val, at) VALUES ('econ2_off', ?1, ?2) ON CONFLICT(key) DO UPDATE SET val = ?1, at = ?2").bind(off ? '1' : '0', Date.now()).run();
    await tgApi(env, 'sendMessage', { chat_id: chat, text: off ? 'Новая экономика выключена: прежние расходы, чаевые и офлайн. У игроков в течение 10 минут. Включить: /econ2on' : 'Новая экономика включена. Выключить: /econ2off' });
  } else if (text.startsWith('/paysupport')) {
    await tgApi(env, 'sendMessage', { chat_id: chat, text: 'Вопрос по покупке или возврату? Напиши в @brew_support: товар, дату, сумму и идентификатор операции из истории Stars. Проверим выдачу и основания для возврата. Условия: https://brewcrew.pages.dev/payments.html' });
  } else if (text.startsWith('/start') || text.startsWith('/play')) {
    try { const rid = parseRef(text.split(' ')[1]); if (rid && env.DB && msg.from) await bindReferrer(env, msg.from, rid, 'bot'); } catch {}
    await tgApi(env, 'sendMessage', { chat_id: chat,
      text: 'Brew Crew — кофейня, где все на грани. Нанимай команду, прокачивай зал, разбирайся с проверками, прогулами и гусями. 18+',
      reply_markup: { inline_keyboard: [[{ text: 'Открыть кофейню', web_app: { url: origin + (text.split(' ')[1] ? '?tgWebAppStartParam=' + encodeURIComponent(text.split(' ')[1]) : '') } }]] } });
  }
  return json({ ok: true });
}

