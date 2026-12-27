import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {dispatchHelp} from '../functions/_help-notices.js';
import {assign,recordOrders,shifts,onRequestPost} from '../functions/api/assist.js';
const sql=new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE players(tg_id INTEGER PRIMARY KEY,cafe TEXT,level INTEGER,banned INTEGER DEFAULT 0,write_ok INTEGER DEFAULT 1);
  CREATE TABLE cafe_view(tg_id INTEGER PRIMARY KEY,vk TEXT UNIQUE);
  CREATE TABLE cache(key TEXT PRIMARY KEY,val TEXT,at INTEGER)`);
const db={
  prepare(q){
    const stmt=sql.prepare(q);
    let args=[];
    return {bind(...a){args=a;return this;},first(){return stmt.get(...args);},
      all(){return{results:stmt.all(...args)};},run(){return{meta:stmt.run(...args)};}};
  },
  batch(stmts){
    sql.exec('BEGIN');
    try{const out=stmts.map(s=>s.run());sql.exec('COMMIT');return out;}
    catch(err){sql.exec('ROLLBACK');throw err;}
  }
};
const now=Date.UTC(2026,11,8,11),vk=id=>String(id).padStart(12,'0');
for(const id of [1,2,3,4]){
  sql.prepare('INSERT INTO players(tg_id,cafe,level,banned) VALUES(?,?,8,?)').run(id,'Кофейня '+id,id===4?1:0);
  sql.prepare('INSERT INTO cafe_view VALUES(?,?)').run(id,vk(id));
  const staff=[{id:'s',role:'Бариста',name:'Катя',lvl:8,today:'work',sex:'f',spr:2},
    {id:'t',role:'Кассир',today:'work'},{id:'u',role:'Бариста',isYou:true,today:'work'},
    {id:'v',role:'Бариста',today:'off'}];
  sql.prepare('INSERT INTO cache VALUES(?,?,?)').run('full_save_'+id+'_current',JSON.stringify({user:id,data:{day:5,gm:620,isOpen:true,staff}}),now);
}
const send=(from,to,sid='s',elapsed=0)=>assign(db,from,vk(to),sid,now+elapsed);
for(const params of [[1,1],[1,4],[4,2],[1,2,'missing'],[1,2,'t'],[1,2,'u'],[1,2,'v']])assert(await send(...params));
assert.equal(await send(1,2),null);
assert(await send(1,2));
assert(await send(1,3));
assert(await send(3,2));
const inbox=(id,elapsed,after)=>shifts(db,id,after,now+elapsed).then(r=>r.items);
const [out]=await inbox(1,0),[received]=await inbox(2,400000);
assert.equal(out.start,now);
assert.equal(out.end,now+120000);
assert.equal(received.end,out.end);
assert.equal(received.name,'Катя');
assert.equal(received.cafe,'Кофейня 1');
assert(!('paired' in out));
assert.equal(out.gross,340);
assert.equal(received.fee,51);
const order=(id,key,count,ms)=>recordOrders(db,id,key,count,now+ms);
assert(!await order(2,out.key,1,0));
assert(!await order(2,received.key,1,0));
assert(!await order(1,out.key,2,3000));
assert(!await order(1,out.key,1.5,6000));
assert(await order(1,out.key,1,0));
assert(await order(1,out.key,1,1));
assert(await order(1,out.key,5,16000));
assert(await order(1,out.key,3,18000));
// Heartbeats keep the visit open indefinitely, even beyond the previous 5 minute cap.
for(const ms of [90000,180000,270000,360000,450000])assert(await order(1,out.key,5,ms));
assert.equal((await inbox(2,450001))[0].end,now+570000);
assert(await recordOrders(db,1,out.key,5,now+461000,true));
assert(!await order(1,out.key,6,462000));
assert.equal((await inbox(2,462001))[0].end,now+461000);
for(const id of [1,2]){
  const [v]=await inbox(id,300001);
  assert.equal(v.orders,5);assert.equal(v.gross,1700);assert.equal(v.fee,255);
}
const sent=[];
const notify=ms=>dispatchHelp({DB:db,BOT_TOKEN:'mock'},now+ms,async(env,method,body)=>{
  assert.equal(method,'sendMessage');sent.push(body);return {ok:true};
});
await notify(460999);
assert.equal(sent.length,0);
await notify(10*3600000);
assert.equal(sent.length,0);
await Promise.all([notify(461001),notify(461001)]);
await notify(461002);
assert.equal(sent.length,1);assert.equal(sent[0].chat_id,2);
assert.match(sent[0].text,/Катя.*Кофейня 1.*1700.*255.*1445/s);
assert.equal(received.gross,out.gross);
assert.deepEqual(await inbox(2,400001,received.key),[]);
assert.equal((await inbox(2,400002)).length,1);
assert.equal((await inbox(3,1)).length,0);
assert(await send(1,2,'s',86399999));
assert.equal(await send(3,2,'s',500000),null);
assert.equal(await send(2,1,'s',500000),null);
assert.equal((await inbox(3,500001))[0].end,now+620000);
assert.equal((await inbox(2,500001))[2].end,now+620000);
assert(await order(2,(now+500000)+'o',1,500001));
sql.exec('UPDATE players SET write_ok=0 WHERE tg_id=1');
// A disconnect settles the receipt without any more requests from the guest.
assert(!await order(3,(now+500000)+'o',2,620001));
await notify(620002);
assert.equal(sent.length,2);
assert.equal(sent[1].chat_id,2);
assert.equal(sql.prepare("SELECT count(*) AS n FROM cache WHERE key LIKE 'crewPing:%'").get().n,0);
assert.equal(await send(1,2,'s',86400000),null);
sql.exec("CREATE TRIGGER fail BEFORE INSERT ON cache WHEN NEW.key LIKE 'crewAid:3:%i' BEGIN SELECT RAISE(ABORT,'disk'); END");
assert.throws(()=>db.batch([db.prepare("INSERT INTO cache VALUES('crewAid:3:0i','',0)")]));
await assert.rejects(send(1,3,'s',90000000));
assert.equal((await inbox(1,90000001)).length,3);
const res=await onRequestPost({request:new Request('https://test/api/assist',{method:'POST',body:'{}'}),env:{DB:db,BOT_TOKEN:'test'}});
assert.equal(res.status,400);
console.log('PASS server shifts, fee, receipt replay, staff eligibility, cooldown, concurrent reservations and atomic rollback');
