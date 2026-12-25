// Full owner-bound snapshots, independent of public rankings and cafe previews.
export const SAVE_LIMIT=900000;
export function validSave(s){return !!(s&&s.v===3&&typeof s.name==='string'&&s.name.length&&Number.isFinite(s.money)&&Number.isFinite(s.level)&&Number.isFinite(s.created)&&Number.isFinite(s.savedAt)&&Array.isArray(s.rooms)&&s.rooms.some(r=>r?.id==='main'&&r.upg)&&Array.isArray(s.staff)&&s.stock&&s.fin?.today&&s.c);}
export async function savedCopies(env,id){const out=[];for(const suffix of ['current','previous']){const row=await env.DB.prepare('SELECT val FROM cache WHERE key=?1').bind('full_save_'+id+'_'+suffix).first();try{const envelope=JSON.parse(row?.val||'null');if(envelope?.user===id&&validSave(envelope.data))out.push(envelope.data);}catch{}}return out;}
// A stale tab may still send an old snapshot after the hall was retired on
// another device. Compare inside the D1 write, so concurrent requests cannot
// rotate the protected copy out of current between the read and the update.
function keepsHallRetirement(oldValue, newValue) {
 const read=(value,path)=>`json_extract(CASE WHEN json_valid(${value}) THEN ${value} ELSE '{}' END, '$.data.${path}')`;
 const number=(value,path)=>`COALESCE(${read(value,path)},0)`;
 return `(
  ${number(oldValue,'created')} != ${number(newValue,'created')}
  OR ${number(oldValue,'franchises')} != ${number(newValue,'franchises')}
  OR ${number(oldValue,'bankrupts')} != ${number(newValue,'bankrupts')}
  OR (
   ${number(newValue,'c.hall2Retired.amount')} >= ${number(oldValue,'c.hall2Retired.amount')}
   AND (${read(oldValue,'c.hall2Archive')} IS NULL OR ${read(newValue,'c.hall2Archive')} IS NOT NULL)
  )
 )`;
}
export async function storeCopy(env,id,data,reset){
 if(!validSave(data)||new TextEncoder().encode(JSON.stringify(data)).length>SAVE_LIMIT)return{ok:false,error:'Некорректная или слишком большая копия',status:400};
 const [prior]=await savedCopies(env,id);
 if(prior){
  if(data.savedAt<=prior.savedAt)return{ok:true,stored:false};
  if(data.created!==prior.created&&!reset&&(data.franchises||0)<=(prior.franchises||0)&&(data.bankrupts||0)<=(prior.bankrupts||0))return{ok:false,error:'Сначала восстанови существующую кофейню',status:409};
 }
 const current='full_save_'+id+'_current',previous='full_save_'+id+'_previous',at=data.savedAt;
 const envelope=JSON.stringify({user:id,data});
 const rotateGuard=keepsHallRetirement('val','?4');
 const writeGuard=keepsHallRetirement('cache.val','excluded.val');
 const result=await env.DB.batch([
  env.DB.prepare(`INSERT INTO cache(key,val,at) SELECT ?1,val,at FROM cache WHERE key=?2 AND at<?3 AND ${rotateGuard} ON CONFLICT(key) DO UPDATE SET val=excluded.val,at=excluded.at`).bind(previous,current,at,envelope),
  env.DB.prepare(`INSERT INTO cache(key,val,at) VALUES(?1,?2,?3) ON CONFLICT(key) DO UPDATE SET val=excluded.val,at=excluded.at WHERE cache.at<excluded.at AND ${writeGuard}`).bind(current,envelope,at)
 ]);
 if(result[1]?.meta?.changes===0){
  const [stored]=await savedCopies(env,id);
  if(stored&&stored.savedAt<at)return{ok:false,status:409,error:'Сначала загрузи обновлённое сохранение кофейни'};
  return{ok:true,stored:false};
 }
 return{ok:true,stored:true};
}
