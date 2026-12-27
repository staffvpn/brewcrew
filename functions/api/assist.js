import {json, verifyInitData} from '../_lib.js';
import {getMaint} from '../_maint.js';

const SHIFT=300000, DAY=86400000;
const prefix=id=>'crewAid:'+id+':';
const recent=(id,now)=>prefix(id)+(now-DAY);
const validCursor=x=>typeof x==='string'&&/^\d{13}[io]$/.test(x);
const clean=(s,max)=>String(s||'').slice(0,max);

// The two receipts and the reservation are one D1 transaction. No timers
// or player heartbeats are required for a shift to finish.
export async function assign(db,id,vk,sid,now){
  const row=await db.prepare(`SELECT p.tg_id,p.level,p.cafe,src.cafe AS origin,src.tg_id AS sender,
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
  // Extra takeaway tickets use a bounded check and the same 15 s per drink
  // online and offline. They never duplicate sales from the local till.
  const level=Math.min(100,Math.max(1,Math.floor(+b.lvl)||1));
  const orders=Math.min(SHIFT/15000,15+Math.ceil(level/2));
  const check=260+10*Math.min(24,Math.max(1,Math.floor(+row.level)||1));
  const gross=orders*check,fee=Math.round(gross*.15);
  const common={start:now,end:now+SHIFT,name:clean(b.name,30),level,sex:b.sex==='f'?'f':'m',
    spr:Number.isInteger(b.spr)?b.spr:null,orders,gross,fee};
  const out=JSON.stringify({...common,out:true,sid,vk,cafe:clean(row.cafe,40)});
  const incoming=JSON.stringify({...common,out:false,cafe:clean(row.origin,40)});
  const host=row.tg_id, sent=prefix(id)+now+'o', received=prefix(host)+now+'i';
  const [send]=await db.batch([
    db.prepare(`INSERT INTO cache(key,val,at) SELECT ?1,?2,?3
      WHERE NOT EXISTS (SELECT 1 FROM cache WHERE key>=?4 AND key<?5
        AND json_extract(val,'$.out')=1 AND (at>?6 OR (at>?7 AND json_extract(val,'$.vk')=?8)))
      AND NOT EXISTS (SELECT 1 FROM cache WHERE key>=?9 AND key<?10
        AND json_extract(val,'$.out')=0 AND at>?6)`)
      .bind(sent,out,now,recent(id,now),prefix(id)+'~',now-SHIFT,now-DAY,vk,
        prefix(host)+(now-SHIFT),prefix(host)+'~'),
    db.prepare('INSERT INTO cache(key,val,at) SELECT ?1,?2,?3 WHERE changes()=1')
      .bind(received,incoming,now)
  ]);
  if(send.meta.changes===1)return null;
  const prior=await db.prepare(`SELECT val FROM cache WHERE key>=?1 AND key<?2 AND json_extract(val,'$.out')=1
    AND (at>?3 OR json_extract(val,'$.vk')=?4) ORDER BY key DESC LIMIT 1`)
    .bind(recent(id,now),prefix(id)+'~',now-SHIFT,vk).first();
  if(!prior)return 'Здесь уже помогает другой бариста. Загляни через пять минут.';
  return JSON.parse(prior.val).vk===vk?'В эту кофейню можно отправлять бариста раз в 24 часа':'Твой бариста уже на выезде';
}

export async function shifts(db,id,after,now){
  const start=prefix(id);
  const rows=await db.prepare('SELECT key,val FROM cache WHERE key>?1 AND key<?2 ORDER BY key LIMIT 32')
    .bind(start+(validCursor(after)?after:''),start+'~').all();
  return {now,items:rows.results.map(r=>({...JSON.parse(r.val),key:r.key.slice(start.length)}))};
}
export async function onRequestPost({request,env}){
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
    const error=await assign(env.DB,user.id,body.vk,body.sid,now);
    if(error)return json({ok:false,error});
  }else if(body.action!=='status')return json({ok:false},400);
  return json({ok:true,...await shifts(env.DB,user.id,body.after,now)});
}
