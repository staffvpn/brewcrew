// Isolated BC2 digital goods. Never trusts client amounts, local balances or invoice callbacks.
import {tgApi} from './_lib.js';
export const BC2_PRODUCTS=Object.freeze({
 'stars-ice':[499,'Зимняя серия «Полярная»'],'stars-red':[399,'Серия «Красный цех»'],
 'stars-boucle':[199,'Диван «Облако»'],'stars-chrome':[149,'Стол «Зеркало»'],
 'stars-moon':[99,'Торшер «Лунный камень»'],'stars-art':[149,'Объект «Не трогать»'],
 'stars-uniform':[79,'Форма «Ночная смена»'],'stars-paper':[49,'Стаканы «Сигнал»'],
 'stars-sign':[49,'Вывеска «Свет в окне»'],'stars-audio':[199,'Акустика «После закрытия»'],
 'stars-tile':[99,'Панели «Лесная ночь»'],'premium-nord-2027-01-02':[249,'Сезонный пропуск NORD']
});
const reply=(body,status=200)=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store'}});
const idOf=(p)=>typeof p==='string'&&/^bc2:[a-f0-9-]{36}$/.test(p)?p.slice(4):null;
async function setup(env){
 if(!env.DB||!env.BOT_TOKEN||!env.WEBHOOK_SECRET)throw Error('payment backend unavailable');
 await env.DB.prepare("CREATE TABLE IF NOT EXISTS bc2_orders (id TEXT PRIMARY KEY, uid INTEGER NOT NULL, item TEXT NOT NULL, amount INTEGER NOT NULL, created INTEGER NOT NULL, state TEXT NOT NULL DEFAULT 'pending', checkout_id TEXT, charge TEXT UNIQUE)").run();
 await env.DB.prepare("CREATE UNIQUE INDEX IF NOT EXISTS bc2_order_active ON bc2_orders(uid,item) WHERE state IN ('checkout','paid')").run();
}
export async function bc2Commerce({request,env,session,path}){
 try{
  if(!session)return reply({error:'closed'},401);
  const u=new URL(request.url);if(request.headers.get('Origin')&&request.headers.get('Origin')!==u.origin)return reply({error:'origin'},403);
  await setup(env);
  if(path.endsWith('/entitlements')&&request.method==='GET'){
   const res=await env.DB.prepare("SELECT item,charge,state FROM bc2_orders WHERE uid=?1 AND state IN ('paid','refunded')").bind(session.uid).all();
   return reply({ok:true,items:res.results||[]});
  }
  if(!path.endsWith('/invoice')||request.method!=='POST')return reply({error:'not found'},404);
  const raw=await request.text();if(raw.length>1024)return reply({error:'size'},413);
  let body;try{body=JSON.parse(raw)}catch{return reply({error:'invalid'},400)}
  const item=body?.item,p=Object.hasOwn(BC2_PRODUCTS,item)?BC2_PRODUCTS[item]:null;
  if(!p)return reply({error:'unknown product'},400);
  if(item.startsWith('premium-')&&Date.now()>=Date.UTC(2027,1,28,21))return reply({error:'Сезон завершён'},409);
  if(await env.DB.prepare("SELECT id FROM bc2_orders WHERE uid=?1 AND item=?2 AND state IN ('paid','checkout')").bind(session.uid,item).first())return reply({error:'Уже куплено или оплата обрабатывается'},409);
  const id=crypto.randomUUID();await env.DB.prepare("INSERT INTO bc2_orders(id,uid,item,amount,created) VALUES(?1,?2,?3,?4,?5)").bind(id,session.uid,item,p[0],Date.now()).run();
  const link=await tgApi(env,'createInvoiceLink',{title:'BC2 · '+p[1],description:'Цифровой предмет для BREW CREW 2. Поддержка: /paysupport. Не переводится в реальные деньги.',payload:'bc2:'+id,currency:'XTR',prices:[{label:p[1],amount:p[0]}]});
  const result=typeof link==='string'?link:link?.result;
  if(typeof result!=='string'||!result.startsWith('https://t.me/'))return reply({error:'Не удалось открыть счёт'},502);
  return reply({ok:true,url:result});
 }catch{return reply({error:'Платёжный сервис временно недоступен'},503)}
}
export async function bc2PaymentUpdate(env,upd){
 const q=upd.pre_checkout_query,m=upd.message,p=q||m?.successful_payment||m?.refunded_payment,id=idOf(p?.invoice_payload);
 if(!id)return null;
 if(!env.WEBHOOK_SECRET)return reply({ok:false},503);
 if(q){
  let ok=false;
  try{
   await setup(env);
   const row=await env.DB.prepare("SELECT * FROM bc2_orders WHERE id=?1").bind(id).first();
   if(row&&row.uid===Number(q.from?.id)&&q.currency==='XTR'&&q.total_amount===row.amount&&Date.now()-row.created<30*60000&&(!row.item.startsWith('premium-')||Date.now()<Date.UTC(2027,1,28,21))){
    if(row.state==='checkout'&&row.checkout_id===String(q.id))ok=true;
    else if(row.state==='pending')try{const r=await env.DB.prepare("UPDATE bc2_orders SET state='checkout',checkout_id=?1 WHERE id=?2 AND state='pending'").bind(String(q.id),id).run();ok=!!r.meta?.changes}catch{}
   }
  }catch{}
  await tgApi(env,'answerPreCheckoutQuery',ok?{pre_checkout_query_id:q.id,ok:true}:{pre_checkout_query_id:q.id,ok:false,error_message:'Счёт устарел, уже оплачен или относится к другому аккаунту. Открой магазин заново.'});
  return reply({ok:true});
 }
 try{
  await setup(env);const row=await env.DB.prepare("SELECT * FROM bc2_orders WHERE id=?1").bind(id).first();
  if(!row||p.currency!=='XTR'||p.total_amount!==row.amount||!p.telegram_payment_charge_id)return reply({ok:false},400);
  if(m.refunded_payment){await env.DB.prepare("UPDATE bc2_orders SET state='refunded' WHERE id=?1 AND charge=?2").bind(id,p.telegram_payment_charge_id).run();return reply({ok:true})}
  if(row.uid!==Number(m.from?.id))return reply({ok:false},400);
  if(['paid','refunded'].includes(row.state)&&row.charge===p.telegram_payment_charge_id)return reply({ok:true});
  if(row.state!=='checkout')return reply({ok:false},409);
  const r=await env.DB.prepare("UPDATE bc2_orders SET state='paid',charge=?1 WHERE id=?2 AND state='checkout'").bind(p.telegram_payment_charge_id,id).run();
  if(!r.meta?.changes)return reply({ok:false},409);
  return reply({ok:true});
 }catch{return reply({ok:false},503)}
}
