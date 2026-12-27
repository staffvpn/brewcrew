import {json, verifyInitData, tgApi} from '../_lib.js';
import {getMaint} from '../_maint.js';
import {dispatchHelp} from '../_help-notices.js';

const PRESENCE=120000, DAY=86400000;
const prefix=id=>'crewAid:'+id+':';
const validCursor=x=>typeof x==='string'&&/^\d{13}[io]$/.test(x);
const clean=(s,max)=>String(s||'').slice(0,max);

// The two receipts and the reservation are one D1 transaction. No timers
// or player heartbeats are required for a shift to finish.
export async function assign(db,id,vk,sid,now){
  const row=await db.prepare(`SELECT p.tg_id,p.level,p.cafe,src.cafe AS origin,
    json_extract(c.val,'$.data.staff') AS staff,json_extract(c.val,'$.data.day') AS day,
    json_extract(c.val,'$.data.gm') AS gm,json_extract(c.val,'$.data.isOpen') AS opened
    FROM cafe_view v JOIN players p ON p.tg_id=v.tg_id
    JOIN players src ON src.tg_id=?1 AND src.banned=0
    LEFT JOIN cache c ON c.key='full_save_'||src.tg_id||'_current'
    WHERE v.vk=?2 AND p.banned=0 AND p.tg_id<>src.tg_id`).bind(id,vk).first();
  if(!row)return 'Эта кофейня недоступна';
  const b=JSON.parse(row.staff||'[]').find(x=>x?.id===sid);
  if(!b||b.role!=='Бариста'||b.isYou||b.today!=='work'||b.away||b.breakUntil>now||
    b.lateUntil>row.day*1440+row.gm||!row.opened||
    (b.shiftWindow==='day'&&(row.gm<480||row.gm>=1200))||
    (b.shiftWindow==='night'&&row.gm>=480&&row.gm<1200))
    return 'Бариста пока недоступен. Проверь смену и синхронизацию.';
  // Only register taps earn money. The price and total come from the server.
  const level=Math.min(100,Math.max(1,Math.floor(+b.lvl)||1));
  const check=260+10*Math.min(24,Math.max(1,Math.floor(+row.level)||1));
  const common={start:now,end:now+PRESENCE,walkin:true,name:clean(b.name,30),level,sex:b.sex==='f'?'f':'m',
    spr:Number.isInteger(b.spr)?b.spr:null,check,orders:1,gross:check,fee:Math.round(check*.15)};
  const host=row.tg_id, sent=prefix(id)+now+'o', received=prefix(host)+now+'i';
  const ping='crewPing:'+now+':'+host;
  const out=JSON.stringify({...common,ping,out:true,sid,vk,cafe:clean(row.cafe,40),paired:received});
  const incoming=JSON.stringify({...common,out:false,cafe:clean(row.origin,40)});
  const [send]=await db.batch([
    db.prepare(`INSERT INTO cache(key,val,at) SELECT ?1,?2,?3
      WHERE NOT EXISTS (SELECT 1 FROM cache WHERE key>=?4 AND key<?5
        AND json_extract(val,'$.out')=1 AND (json_extract(val,'$.end')>?6 OR (at>?7 AND json_extract(val,'$.vk')=?8)))
      AND NOT EXISTS (SELECT 1 FROM cache WHERE key>=?9 AND key<?10
        AND json_extract(val,'$.out')=0 AND json_extract(val,'$.end')>?6)`)
      .bind(sent,out,now,prefix(id),prefix(id)+'~',now,now-DAY,vk,
        prefix(host),prefix(host)+'~'),
    db.prepare('INSERT INTO cache(key,val,at) SELECT ?1,?2,?3 WHERE changes()=1')
      .bind(received,incoming,now),
    db.prepare('INSERT INTO cache(key,val,at) SELECT ?1,?2,?3 WHERE changes()=1')
      .bind(ping,received,common.end)
  ]);
  if(send.meta.changes===1)return null;
  const prior=await db.prepare(`SELECT val FROM cache WHERE key>=?1 AND key<?2 AND json_extract(val,'$.out')=1
    AND (json_extract(val,'$.end')>?3 OR (at>?5 AND json_extract(val,'$.vk')=?4)) ORDER BY key DESC LIMIT 1`)
    .bind(prefix(id),prefix(id)+'~',now,vk,now-DAY).first();
  if(!prior)return 'Здесь уже помогает другой бариста. Загляни чуть позже.';
  return JSON.parse(prior.val).vk===vk?'В эту кофейню можно отправлять бариста раз в 24 часа':'Твой бариста уже на выезде';
}

// Absolute sequence, not an increment. Retrying a lost response or receiving
// two taps in reverse network order can only advance the pair once.
export async function recordOrders(db,id,key,count,now,finish=false){
  if(!validCursor(key)||!key.endsWith('o')||!Number.isSafeInteger(count)||count<1)return false;
  const k=prefix(id)+key;
  const row=await db.prepare('SELECT val FROM cache WHERE key=?1').bind(k).first();
  if(!row)return false;
  const v=JSON.parse(row.val);
  if(!v.paired||!v.check||!v.out||now<v.start||now>=v.end||count>1+Math.floor((now-v.start)/4000))return false;
  // A live visitor renews the lease. Only an explicit return home or a
  // disconnected client ends a visit. Old fixed-duration receipts still settle.
  const gross=count*v.check,fee=Math.round(gross*.15);
  const end=finish?now:v.walkin?now+PRESENCE:v.end;
  const updates=[k,v.paired].map((target,i)=>db.prepare(`UPDATE cache SET val=json_set(val,
    '$.orders',max(json_extract(val,'$.orders'),?2),
    '$.gross',max(json_extract(val,'$.gross'),?3),
    '$.fee',max(json_extract(val,'$.fee'),?4),
    '$.end',CASE WHEN ?6 THEN ?5 ELSE max(json_extract(val,'$.end'),?5) END,
    '$.closed',?6)
    WHERE key=?1 AND NOT coalesce(json_extract(val,'$.closed'),0)
    AND json_extract(val,'$.end')>?7 ${i?'AND changes()=1':''}`)
    .bind(target,count,gross,fee,end,finish?1:0,now));
  if(v.ping)updates.push(db.prepare(`UPDATE cache SET at=CASE WHEN ?3 THEN ?2 ELSE max(at,?2) END
    WHERE key=?1 AND changes()=1`).bind(v.ping,end,finish?1:0));
  const [saved]=await db.batch(updates);
  return saved.meta.changes===1;
}

export async function shifts(db,id,after,now){
  const start=prefix(id);
  const rows=await db.prepare('SELECT key,val FROM cache WHERE key>?1 AND key<?2 ORDER BY key LIMIT 32')
    .bind(start+(validCursor(after)?after:''),start+'~').all();
  return {now,items:rows.results.map(r=>{
    const {paired,ping,...item}=JSON.parse(r.val);
    return {...item,key:r.key.slice(start.length)};
  })};
}
export async function onRequestPost({request,env,waitUntil}){
  if(!env.DB||!env.BOT_TOKEN)return json({ok:false},503);
  const body=await request.json().catch(()=>null);
  if(!body?.initData)return json({ok:false},400);
  const user=await verifyInitData(body.initData,env.BOT_TOKEN);
  if(!user?.id)return json({ok:false},401);
  if((await getMaint(env)).on)return json({ok:false,error:'Технические работы'},503);
  const now=Date.now();
  if(body.action==='send'){
    if(typeof body.vk!=='string'||!/^[a-f0-9]{12}$/.test(body.vk)||typeof body.sid!=='string'||!body.sid||body.sid.length>100)
      return json({ok:false,error:'Проверь кофейню и сотрудника'},400);
    if(!body.walkin)return json({ok:false,error:'Обнови игру, чтобы помогать без таймера.'});
    const error=await assign(env.DB,user.id,body.vk,body.sid,now);
    if(error)return json({ok:false,error});
  }else if(body.action==='orders'||body.action==='finish'){
    const finish=body.action==='finish';
    const ok=await recordOrders(env.DB,user.id,body.key,body.count,now,finish);
    if(!finish)return json({ok,now,end:now+PRESENCE});
  }else if(body.action!=='status')return json({ok:false},400);
  const result=await shifts(env.DB,user.id,body.after,now);
  if(result.items.some(v=>v.check&&v.end<=now)&&waitUntil)waitUntil(dispatchHelp(env,now,tgApi));
  return json({ok:true,...result});
}
