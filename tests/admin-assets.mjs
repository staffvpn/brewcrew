import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createHmac} from 'node:crypto';
import {onRequestPost as invoice} from '../functions/api/invoice.js';
import {onRequestPost as webhook} from '../functions/tg/webhook.js';

import {applyAssetAction,restrictions,safeAdminSnapshot,assetEntries,validateAssetAction} from '../functions/_admin-assets.js';
import {purchaseState} from '../functions/_purchases.js';
import {adminCallback,adminInput,adminCommand,opsFor} from '../functions/_admin.js';
import {adminMarkup,plainAdmin} from '../functions/_admin-ui.js';
import {ADMINS,sezBounds,sezId} from '../functions/_lib.js';
import {nextSeasonLevel} from '../functions/_season-levels.js';
import {statsText} from '../functions/_stats.js';
const sql=new DatabaseSync(':memory:');sql.exec(`CREATE TABLE players(tg_id INTEGER PRIMARY KEY,cafe TEXT,first_name TEXT,username TEXT,money INTEGER DEFAULT 1000,level INTEGER DEFAULT 5,last_seen INTEGER DEFAULT 0,banned INTEGER DEFAULT 0,created_at INTEGER DEFAULT 0,referrer INTEGER,ref_paid INTEGER DEFAULT 0);CREATE TABLE cache(key TEXT PRIMARY KEY,val TEXT,at INTEGER);CREATE TABLE admin_ops(id INTEGER PRIMARY KEY AUTOINCREMENT,tg_id INTEGER,op TEXT,amount INTEGER,text TEXT,created_at INTEGER,by_admin INTEGER,applied_at INTEGER);CREATE TABLE purchases(charge_id TEXT PRIMARY KEY,tg_id INTEGER,item TEXT,stars INTEGER,created_at INTEGER,expires_at INTEGER,refunded INTEGER DEFAULT 0);CREATE TABLE admin_state(tg_id INTEGER PRIMARY KEY,mode TEXT,data TEXT,chat INTEGER,msg_id INTEGER,at INTEGER);INSERT INTO players(tg_id,cafe,first_name,username)VALUES(100,'ЁЖИК КОФЕ','Анна','anna'),(101,'Другая','Олег','oleg');`);
const DB={prepare(q){let a=[];return{bind(...b){a=b;return this;},async all(){return{results:sql.prepare(q).all(...a)};},async first(){return sql.prepare(q).get(...a)||null;},async run(){const r=sql.prepare(q).run(...a);return{meta:{changes:Number(r.changes)}};}};},async batch(xs){sql.exec('BEGIN');try{const r=[];for(const x of xs)r.push(await x.run());sql.exec('COMMIT');return r;}catch(e){sql.exec('ROLLBACK');throw e;}}};
const env={DB,BOT_TOKEN:'fixture'},calls=[];globalThis.fetch=async(url,opts)=>{const body=JSON.parse(opts.body);calls.push({method:String(url).split('/').at(-1),body:{...body,text:body.text||body.caption||body.media?.caption}});return new Response(JSON.stringify({ok:true,result:String(url).endsWith('getStickerSet')?{stickers:[{emoji:'🏠',custom_emoji_id:'123456789',needs_repainting:true},{emoji:'🎁',custom_emoji_id:'987654321',needs_repainting:true}]}:{message_id:55}}));};
let serial=0;async function change(data){return applyAssetAction(env,100,data,ADMINS[0],(++serial).toString(16).padStart(20,'0'));}
for(const d of [{kind:'product',id:'forged',action:'give'},{kind:'resource',id:'money',action:'take',amount:-1},{kind:'resource',id:'money',action:'set',amount:Infinity},{kind:'resource',id:'level',action:'give',amount:5},{kind:'consumable',id:'giftcash',action:'take'}])assert.equal(validateAssetAction(d),null);
await assert.rejects(()=>applyAssetAction(env,100,{kind:'product',id:'skin_floor_herr',action:'give'},123,'0'.repeat(20)));
assert(await change({kind:'product',id:'skin_floor_herr',action:'give'}));let ent=await purchaseState(env,100);assert(ent.skins.some(x=>x.id==='herr'&&x.at>0));assert.equal(sql.prepare('SELECT sum(stars) n FROM purchases').get().n,0);
const tok=(++serial).toString(16).padStart(20,'0'),take={kind:'product',id:'skin_floor_herr',action:'take'};assert(await applyAssetAction(env,100,take,ADMINS[0],tok));assert.equal(await applyAssetAction(env,100,take,ADMINS[0],tok),false);ent=await purchaseState(env,100);assert(!ent.skins.some(x=>x.id==='herr'));assert(ent.blocked.includes('skin_floor_herr'));assert.equal(sql.prepare('SELECT refunded FROM purchases').get().refunded,0,'revocation is not a Stars refund');
await change({kind:'product',id:'skin_floor_herr',action:'give'});assert((await purchaseState(env,100)).skins.some(x=>x.id==='herr'));assert.equal((await restrictions(env,100)).skin_floor_herr,0);
await change({kind:'resource',id:'money',action:'set',amount:0});assert.equal(sql.prepare("SELECT amount FROM admin_ops WHERE op='manage' ORDER BY id DESC").get().amount,0);
const snap=safeAdminSnapshot({staff:[{id:'employee_1',title:'Ира',role:'Бариста'},{id:'you',title:'Ты',you:true}],inventory:[{id:42,title:'Бонус опыта'}],badges:[{id:'badge_1',title:'Значок'}],stock:{milk:12000},token:'secret'});assert.equal(snap.staff.length,1);assert(!('token'in snap));sql.prepare('INSERT INTO cache(key,val,at)VALUES(?,?,?)').run('admin_inventory_100',JSON.stringify(snap),Date.now());assert((await assetEntries(env,100,'staff')).some(x=>x.id==='employee_1'));assert((await assetEntries(env,100,'badges')).some(x=>x.id==='badge_1'));
const text=adminMarkup({text:'<b>Управление</b>',kb:[[{text:'Главное',callback_data:'p:home'}]]},{home:'123'});assert(text.text.includes('tg-emoji'));assert.equal(text.kb[0][0].icon_custom_emoji_id,'123');assert(!plainAdmin({text:text.text,reply_markup:{inline_keyboard:text.kb}}).text.includes('tg-emoji'));
async function cb(data,from=ADMINS[0]){await adminCallback(env,{id:'query',from:{id:from},data,message:{chat:{id:from},message_id:55}});}
await adminCommand(env,ADMINS[0],ADMINS[0],'/admin','https://brewcrew.pages.dev');assert(calls.some(c=>c.method==='sendMessage'&&c.body.text.includes('управление')));assert(!calls.some(c=>['sendPhoto','editMessageMedia'].includes(c.method)));
const before=sql.prepare('SELECT count(*) n FROM admin_ops').get().n;await cb('p:inv:100',123);assert.equal(sql.prepare('SELECT count(*) n FROM admin_ops').get().n,before);assert(calls.at(-1).body.text.includes('администратор'));
await cb('p:inv:100');let panel=calls.filter(c=>c.method==='editMessageText').at(-1).body;assert(panel.text.includes('Имущество'));assert(panel.reply_markup.inline_keyboard.flat().some(b=>b.callback_data==='p:afind:100'));
await cb('p:agroup:100:resources:0');panel=calls.filter(c=>c.method==='editMessageText').at(-1).body;assert(panel.text.includes('Ресурсы'));for(const b of panel.reply_markup.inline_keyboard.flat())assert(Buffer.byteLength(b.callback_data)<=64);
// Numeric editing is a draft until the admin confirms the exact player and amount.
await cb('p:ap:100:resources:0:take');assert.equal(sql.prepare('SELECT mode FROM admin_state WHERE tg_id=?').get(ADMINS[0]).mode,'asset_amount');await adminInput(env,ADMINS[0],ADMINS[0],90,'250к');assert.equal(sql.prepare('SELECT count(*) n FROM admin_ops').get().n,before);panel=calls.filter(c=>c.method==='editMessageText').at(-1).body;assert(panel.text.includes('250000')&&panel.text.includes('ЁЖИК КОФЕ'));const yes=panel.reply_markup.inline_keyboard.flat().find(b=>b.callback_data.startsWith('p:ago:')).callback_data;
await cb(yes,ADMINS[1]);assert.equal(sql.prepare('SELECT count(*) n FROM admin_ops').get().n,before);await cb(yes);assert.equal(sql.prepare('SELECT count(*) n FROM admin_ops').get().n,before+1);await cb(yes);assert.equal(sql.prepare('SELECT count(*) n FROM admin_ops').get().n,before+1);
await change({kind:'reward',id:'reward_gold',action:'take'});assert((await purchaseState(env,100)).blocked.includes('reward_gold'));await change({kind:'badgegift',id:'newbadge',action:'give',title:'Друг команды'});assert.equal(JSON.parse(sql.prepare('SELECT text FROM admin_ops ORDER BY id DESC').get().text).title,'Друг команды');
// Search is not limited to the last 5,000 players and handles Russian case.
await cb('p:find');await adminInput(env,ADMINS[0],ADMINS[0],91,'ЕЖИК');
assert(calls.filter(c=>c.method==='editMessageText').at(-1).body.text.includes('ЁЖИК КОФЕ'));

assert.equal((await opsFor(env,100)).filter(o=>o.op==='manage').length,0,'old clients must never acknowledge unsupported commands');assert((await opsFor(env,100,true)).some(o=>o.op==='manage'));
const cups={kind:'supplier',id:'cups',action:'give',amount:123};
assert(validateAssetAction(cups));
assert.equal(validateAssetAction({...cups,amount:1.5}),null);
assert.equal(validateAssetAction({...cups,id:'first'}),null);
await change(cups);
const winter={kind:'reward',id:'winter_icemachine',action:'give'};
assert((await assetEntries(env,100,'winter')).some(item=>item.id===winter.id));
assert.equal(validateAssetAction({...winter,id:'winter_fireplace'}),null);
assert.equal(validateAssetAction({kind:'product',id:'pass_boost15',action:'give'}),null);
await change(winter);
assert((await purchaseState(env,100)).rewards.includes(winter.id));
await change({...winter,action:'take'});
assert(!(await purchaseState(env,100)).rewards.includes(winter.id));
assert((await purchaseState(env,100)).blocked.includes(winter.id));
function newManagement(ops){return ops.filter(o=>o.op==='manage'&&(/"id":"(?:winter_|cups)/).test(o.text));}
assert.equal(newManagement(await opsFor(env,100,2)).length,0);
assert.equal(newManagement(await opsFor(env,100,3)).length,3);
console.log('PASS: admin-only asset changes, typed validation, exact confirmation, replay protection, queue/audit, no fake refunds, revocation and regrant survive receipts, private inventory filtering, catalogue pagination and Telegram icons.');

const messagePanel=()=>calls.filter(c=>c.method==='editMessageText').at(-1).body;
const actions=()=>messagePanel().reply_markup.inline_keyboard.flat().map(b=>b.callback_data).filter(Boolean);
const messages=()=>sql.prepare("SELECT tg_id,text FROM admin_ops WHERE op='msg' ORDER BY id").all().map(row=>({...row}));
await cb('p:home');
assert(actions().includes('p:messages')&&actions().includes('p:reports')&&!actions().includes('p:log'));
await cb('p:messages');
assert(actions().includes('p:all')&&actions().includes('p:find'));
await cb('p:u:100');
assert(actions().includes('p:umsg:100'));
await cb('p:umsg:100');
await adminInput(env,ADMINS[0],ADMINS[0],90,'Личное <сообщение>');
assert.match(messagePanel().text,/Личное &lt;сообщение&gt;/);
assert.deepEqual(messages(),[]);
const personal=actions().find(a=>a.startsWith('p:msggo:'));
await cb(personal,ADMINS[1]);
assert.deepEqual(messages(),[]);
await cb(personal);
await cb(personal);
assert.deepEqual(messages(),[{tg_id:100,text:'Личное <сообщение>'}]);
assert.equal(calls.filter(c=>c.method==='sendMessage'&&c.body.chat_id===100&&c.body.text.includes('Личное')).length,1);
sql.prepare('UPDATE players SET last_seen=? WHERE tg_id=101').run(Date.now());
sql.exec("INSERT INTO players(tg_id,cafe,banned) VALUES(102,'Filtered',1)");
await cb('p:all');
await adminInput(env,ADMINS[0],ADMINS[0],91,'Новости для всех');
assert.match(messagePanel().text,/Все игроки · 2/);
assert.equal(messages().length,1);
const mass=actions().find(a=>a.startsWith('p:msggo:'));
await cb(mass);
assert.deepEqual(messages().slice(1),[100,101].map(tg_id=>({tg_id,text:'Новости для всех'})));
assert.equal(calls.filter(c=>c.method==='sendMessage'&&c.body.chat_id===101&&c.body.text.includes('Новости')).length,0);
sql.exec('DELETE FROM players WHERE tg_id=102; UPDATE players SET last_seen=0 WHERE tg_id=101');
console.log('PASS: personal and broadcast previews, verified recipient, one-time confirmation, game queue and Telegram fallback.');

const [winterStart,winterEnd]=sezBounds('2026-12');
assert.equal(sezId(winterStart-1),'2026-11');
assert.equal(sezId(winterStart),'2026-12');
assert.equal(sezId(winterEnd-1),'2026-12');
assert.equal(sezId(winterEnd),'2027-01');
assert.equal(sezBounds('2027-01')[0],winterEnd);
sql.exec(`ALTER TABLE players ADD COLUMN badge_name TEXT;
  ALTER TABLE players ADD COLUMN src TEXT;
  CREATE TABLE season(season TEXT,tg_id INTEGER,sp INTEGER,cafe TEXT,first_name TEXT);
  CREATE TABLE src_log(day TEXT,src TEXT,tg_id INTEGER,is_new INTEGER,at INTEGER);
  CREATE TABLE days(day TEXT,tg_id INTEGER);
  INSERT INTO season VALUES
  ('2026-12',100,159,'ЁЖИК КОФЕ','Анна'),('2026-12',101,400,'Другая','Олег');`);
const receipt=sql.prepare('INSERT INTO purchases(charge_id,tg_id,item,stars,created_at,refunded) VALUES(?,?,?,?,?,?)');
receipt.run('old-pass',100,'pass',700,winterStart-1,0);
receipt.run('winter-purchase',101,'pass15',999,winterStart,0);
receipt.run('winter-gift',100,'pass',0,winterStart+1,0);
receipt.run('winter-refund',100,'pass',499,winterStart+2,1);
receipt.run('next-pass',100,'pass15',999,winterEnd,0);
const writeCache=sql.prepare('INSERT OR REPLACE INTO cache(key,val,at) VALUES(?,?,?)');
writeCache.run('admin_entitlements_100',JSON.stringify({pass:1}),winterStart);
writeCache.run('full_save_100_current',JSON.stringify({user:100,data:{supplierDrops:{cupBalance:215,opened:3}}}),winterStart+10);
writeCache.run('full_save_100_previous',JSON.stringify({user:100,data:{supplierDrops:{cupBalance:999,opened:9}}}),winterStart+5);
const realNow=Date.now;
try {
  const reportNow=Date.parse('2026-12-10T12:00:00+03:00');
  Date.now=()=>reportNow;
  const panelText=()=>calls.filter(c=>c.method==='editMessageText').at(-1).body.text;
  await cb('p:sz');
  assert.match(panelText(), /Оплачено: 1 · Stars: 999/);
  assert.match(panelText(), /Выдано без оплаты: 1 · действующих владельцев: 1/);
  assert.match(panelText(), /в топ-20 с пропуском: 1/);
  await cb('p:szp');
  assert.match(panelText(), /Олег.*\+15/);
  assert(!panelText().includes('Анна'));
  await cb('p:supstats');
  assert.match(panelText(), /Мешков открыто за всё время: 3/);
  assert.match(panelText(), /Стаканов на балансах: 215/);
  await cb('p:inv:100');
  assert.match(panelText(), /Поставки: 215 стаканов · открыто 3/);

  const first=Date.parse('2026-12-09T00:00:00+03:00');
  sql.prepare("UPDATE players SET src='channel',created_at=? WHERE tg_id=100").run(first);
  sql.prepare("UPDATE players SET src='old',created_at=? WHERE tg_id=101").run(first-1);
  sql.prepare("INSERT INTO src_log VALUES('2026-12-09','upd',101,0,?)").run(first);
  sql.exec("INSERT INTO days VALUES('2026-12-09',100),('2026-12-09',101),('2026-12-08',100)");
  writeCache.run('subs_2026-12-09','27',first);
  const stats=await statsText(env,2);
  assert.match(stats,/2026-12-09 — 2026-12-10/);
  assert.match(stats,/Новых игроков: 1/);
  assert.match(stats,/снимок 2026-12-09/);
  assert.match(stats,/пост об обновлении: 1/);
  assert.match(stats,/Игроков в день в среднем: 1/);
  await cb('p:stats:7');
  assert.match(panelText(), /Brew Crew за 7 дн/);
} finally { Date.now=realNow; }
console.log('PASS: exact season windows, paid versus granted passes, revoked and refunded access, current supplier saves, and synchronized statistics period.');

sql.exec('ALTER TABLE purchases ADD COLUMN gift_from INTEGER');
env.WEBHOOK_SECRET='fixture-webhook';
const validDate=Date.parse('2026-12-10T12:00:00+03:00');
Date.now=()=>validDate;
try {
  function signed(uid) {
    const params=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id:uid})});
    const key=createHmac('sha256','WebAppData').update(env.BOT_TOKEN).digest();
    const data=[...params].map(([key,value])=>key+'='+value).join('\n');
    params.set('hash',createHmac('sha256',key).update(data).digest('hex'));
    return params.toString();
  }
  async function getInvoice(item,uid=100,gift=0,progress={}){
    const req=new Request('https://test/api/invoice',{method:'POST',body:JSON.stringify({initData:signed(uid),shopVersion:2,item,gift,...progress})});
    return invoice({env,request:req});
  }
  const callback=async update=>webhook({env,request:new Request('https://test/tg/webhook',{
    method:'POST',headers:{'X-Telegram-Bot-Api-Secret-Token':env.WEBHOOK_SECRET},body:JSON.stringify(update)
  })});
  const precheck=async (id,payment)=>{
    await callback({pre_checkout_query:{id,from:{id:100},...payment}});
    return calls.filter(c=>c.method==='answerPreCheckoutQuery').at(-1).body.ok;
  };
  const lastInvoice=()=>calls.filter(c=>c.method==='createInvoiceLink').at(-1).body;
  const progress=(earned,paid=0)=>({season:'2026-12',earned,...nextSeasonLevel(earned+paid)});
  const success=payment=>callback({message:{from:{id:100},chat:{id:100},successful_payment:payment}});
  const paymentFor=(quote,id)=>({invoice_payload:quote.payload,currency:'XTR',total_amount:quote.prices[0].amount,telegram_payment_charge_id:id});

  assert.equal(Array.from({length:50},(_,i)=>nextSeasonLevel(160*i).stars).reduce((a,b)=>a+b),700);
  assert.deepEqual(nextSeasonLevel(319),{level:2,points:1,stars:1});
  assert.equal(nextSeasonLevel(8000),null);
  assert.equal((await getInvoice('pass')).status,200);
  assert.equal(lastInvoice().prices[0].amount,500);
  assert.equal((await getInvoice('pass15')).status,400);
  assert.equal((await getInvoice('pass_boost15')).status,400);

  // A legacy upgrade quoted before the shop change remains payable and restorable.
  writeCache.run('admin_entitlements_100',JSON.stringify({pass:0}),winterStart);
  const nonce='oldboost';
  writeCache.run('invoice_'+nonce,JSON.stringify({u:100,i:'pass_boost15',g:0,amount:500,seasonAt:validDate}),validDate);
  const oldPayment={invoice_payload:JSON.stringify({u:100,i:'pass_boost15',n:nonce}),currency:'XTR',total_amount:500,telegram_payment_charge_id:'boost-charge'};
  assert.equal(await precheck('boost-legacy',oldPayment),true);
  assert.equal((await success(oldPayment)).status,200);
  assert.deepEqual((await purchaseState(env,100)).passes.filter(p=>p.upgrade),[{id:'boost15:2026-12',season:'2026-12',plus:15,upgrade:true}]);

  assert.equal((await getInvoice('pass_level',100,101,progress(120))).status,400);
  assert.equal((await getInvoice('pass_level',100,0,{...progress(120),stars:1})).status,409);
  assert.equal((await getInvoice('pass_level',100,0,progress(8000))).status,409);
  assert.equal((await getInvoice('pass_level',100,0,{...progress(120),season:'2026-11'})).status,409);
  assert.equal((await getInvoice('pass_level',100,0,progress(120))).status,200);
  const first=paymentFor(lastInvoice(),'level-first');
  assert.equal(first.total_amount,4);
  assert.equal((await getInvoice('pass_level',100,0,progress(120))).status,200);
  const competing=paymentFor(lastInvoice(),'level-competing');
  assert.equal(await precheck('level-wrong-amount',{...first,total_amount:1}),false);
  assert.equal(await precheck('level-testing',first),true);
  assert.equal(await precheck('level-testing',first),true);
  assert.equal(await precheck('level-competing',competing),false);
  assert.equal((await success(first)).status,200);
  assert.equal((await success(first)).status,200);
  assert.equal(await precheck('level-competing',competing),false);
  assert.equal(await precheck('level-reused',first),false);
  let state=await purchaseState(env,100);
  assert.deepEqual(state.seasonCredits,{season:'2026-12',points:40});
  assert.equal(sql.prepare("SELECT sp FROM season WHERE tg_id=100 AND season='2026-12'").get().sp,159);

  assert.equal((await getInvoice('pass_level',100,0,progress(120,40))).status,200);
  const second=paymentFor(lastInvoice(),'level-second');
  assert.equal(second.total_amount,14);
  assert.equal(await precheck('level-next',second),true);
  assert.equal((await success(second)).status,200);
  assert.equal((await purchaseState(env,100)).seasonCredits.points,200);
  await cb('p:sz');
  const report=calls.filter(c=>c.method==='editMessageText').at(-1).body.text;
  assert.match(report,/Ступеней докуплено: 2 · Stars: 18/);
  assert.match(report,/Апгрейдов \+15 куплено: 1 · Stars: 500/);
  await callback({message:{refunded_payment:second}});
  assert.equal((await purchaseState(env,100)).seasonCredits.points,40);
  Date.now=()=>winterEnd;
  assert.deepEqual((await purchaseState(env,100)).seasonCredits,{season:'2027-01',points:0});
  assert.equal(await precheck('level-expired',competing),false);
} finally { Date.now=realNow; }
console.log('PASS: independent premium branch, prorated season credits, no gifts, exact quotes, concurrent checkout guard, one receipt, refunds and season rollover.');
