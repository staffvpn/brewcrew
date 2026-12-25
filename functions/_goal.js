import { ADMINS } from './_lib.js';

export const GOAL = { id: 'm2', target: 150000, until: Date.parse('2027-01-01T00:00:00+03:00'), ms: [125000, 135000, 145000] };

// игрок присылает накопленный счётчик gc; прибавляем только прирост с прошлого раза
export async function goalTrack(env, uid, gc, dt) {
  if (ADMINS.includes(uid) || Date.now() >= GOAL.until) return;
  const n = Math.round(Number(gc)); if (!Number.isFinite(n) || n < 0) return;
  const row = await env.DB.prepare('SELECT goal_last FROM players WHERE tg_id = ?1').bind(uid).first();
  const last = row && row.goal_last != null ? Number(row.goal_last) : null;
  if (last == null || n < last) { await env.DB.prepare('UPDATE players SET goal_last = ?2 WHERE tg_id = ?1').bind(uid, n).run(); return; }
  // защита от накрутки: не больше 6 стаканов в секунду с прошлого отчёта
  const add = Math.min(n - last, Math.max(60, (Number(dt) || 60) * 6));
  if (add <= 0) return;
  await env.DB.batch([
    env.DB.prepare('UPDATE players SET goal_last = ?2, goal_cups = COALESCE(goal_cups,0) + ?3 WHERE tg_id = ?1').bind(uid, n, add),
    env.DB.prepare('INSERT INTO goal (id, total, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(id) DO UPDATE SET total = total + ?2, updated_at = ?3').bind(GOAL.id, add, Date.now())
  ]);
}

export async function goalInfo(env, withTop) {
  const g = await env.DB.prepare('SELECT total FROM goal WHERE id = ?1').bind(GOAL.id).first();
  const out = { total: g ? Number(g.total) || 0 : 0, target: GOAL.target, until: GOAL.until };
  if (withTop) {
    const top = (await env.DB.prepare(`SELECT cafe, goal_cups cups FROM players WHERE goal_cups > 0 AND tg_id NOT IN (${ADMINS.join(',')}) ORDER BY goal_cups DESC LIMIT 3`).all()).results || [];
    const pl = await env.DB.prepare('SELECT COUNT(*) n FROM players WHERE goal_cups > 0').first();
    out.top = top; out.players = pl ? pl.n : 0;
  }
  return out;
}

// Saturday and Sunday in Moscow. Keep the last finished weekend visible through Friday.
export async function weekendCups(env,uid,stats,now=Date.now()){
 const day=86400000,start=Math.floor((now+10800000-2*day)/(7*day))*7*day+2*day-10800000;
 const until=start+2*day,key='cups:'+start+':',id=key+uid;
 if(now<until&&!ADMINS.includes(uid)&&stats.cupStart===start&&Number.isSafeInteger(stats.cupCount)&&stats.cupCount>0){
   const count=Math.min(stats.cupCount,Math.floor((now-start)/1000)*6+6);
   await env.DB.prepare(`INSERT INTO goal(id,total,updated_at) VALUES(?1,MIN(720,?2),?3)
     ON CONFLICT(id) DO UPDATE SET total=MIN(?2,total+CAST((?3-updated_at)*0.006 AS INTEGER)),updated_at=?3
     WHERE ?2>total AND ?3>updated_at+166`).bind(id,count,now).run();
 }
 const r=await env.DB.prepare('SELECT COALESCE(SUM(total),0) total,COALESCE(MAX(CASE WHEN id=?1 THEN total END),0) mine FROM goal WHERE id LIKE ?2').bind(id,key+'%').first();
 const prizes=[];
 const end=now<until?start-604800000:start;
 const last=Math.max(Number(stats.cupPaid)||0,end-12*604800000);
 if(last<end&&stats.checkCups===true){
  const rows=await env.DB.prepare(`SELECT substr(id,6,13) AS stamp,SUM(total) AS amount,
     MAX(CASE WHEN substr(id,20)=?1 THEN total ELSE 0 END) AS mine FROM goal
     WHERE id>=?2 AND id<?3 GROUP BY stamp HAVING amount>=10000 AND mine>0 ORDER BY stamp`)
    .bind(String(uid),'cups:'+(last+1)+':','cups:'+(end+1)+':').all();
  for(const w of rows.results||[])prizes.push({start:Number(w.stamp),mine:w.mine,amount:Math.min(100000,5000+w.mine*50)});
 }
 return {...r,start,until,target:10000,prizes,checked:stats.checkCups===true?end:0};
}
