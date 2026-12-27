import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {assign,shifts,onRequestPost} from '../functions/api/assist.js';
const sql=new DatabaseSync(':memory:');
sql.exec(`CREATE TABLE players(tg_id INTEGER PRIMARY KEY,cafe TEXT,level INTEGER,banned INTEGER DEFAULT 0);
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
const now=Date.now(),vk=id=>String(id).padStart(12,'0');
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
assert.equal(out.end,now+300000);
assert.equal(received.end,out.end);
assert.equal(received.name,'Катя');
assert.equal(received.cafe,'Кофейня 1');
assert.equal(received.fee,Math.round(out.gross*.15));
assert.equal(received.gross,out.gross);
assert.deepEqual(await inbox(2,400001,received.key),[]);
assert.equal((await inbox(2,400002)).length,1);
assert.equal((await inbox(3,1)).length,0);
assert(await send(1,2,'s',86399999));
assert.equal(await send(3,2,'s',300000),null);
assert.equal(await send(1,2,'s',86400000),null);
sql.exec("CREATE TRIGGER fail BEFORE INSERT ON cache WHEN NEW.key LIKE 'crewAid:3:%i' BEGIN SELECT RAISE(ABORT,'disk'); END");
assert.throws(()=>db.batch([db.prepare("INSERT INTO cache VALUES('crewAid:3:0i','',0)")]));
await assert.rejects(send(1,3,'s',90000000));
assert.equal((await inbox(1,90000001)).length,2);
const res=await onRequestPost({request:new Request('https://test/api/assist',{method:'POST',body:'{}'}),env:{DB:db,BOT_TOKEN:'test'}});
assert.equal(res.status,400);
console.log('PASS server shifts, fee, receipt replay, staff eligibility, cooldown, concurrent reservations and atomic rollback');
