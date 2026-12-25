import assert from 'node:assert/strict';import {DatabaseSync} from 'node:sqlite';import {createHmac} from 'node:crypto';
import {storeCopy,savedCopies} from '../functions/_save.js';import {onRequestPost as recover} from '../functions/api/recovery.js';import {onRequestPost as save} from '../functions/api/save.js';import {onRequestPost as friends} from '../functions/api/friends.js';
const db=new DatabaseSync(':memory:');db.exec('CREATE TABLE cache(key TEXT PRIMARY KEY,val TEXT,at INTEGER);CREATE TABLE players(tg_id INTEGER PRIMARY KEY,cafe TEXT,level INTEGER,money REAL,earned REAL,franchises INTEGER,bankrupt INTEGER,play_seconds INTEGER,last_seen INTEGER,referrer INTEGER,ref_paid INTEGER,first_name TEXT,city TEXT,created_at INTEGER,sessions INTEGER,rooms INTEGER,snap TEXT);CREATE TABLE cafe_view(tg_id INTEGER PRIMARY KEY,data TEXT,vk TEXT)');
const env={BOT_TOKEN:'full-save-fixture',DB:{prepare(q){let a=[];return{bind(...v){a=v;return this;},async first(){return db.prepare(q).get(...a)||null;},async all(){return{results:db.prepare(q).all(...a)};},async run(){return{meta:{changes:Number(db.prepare(q).run(...a).changes)}};}};},async batch(queries){db.exec('BEGIN');try{const r=[];for(const q of queries)r.push(await q.run());db.exec('COMMIT');return r;}catch(e){db.exec('ROLLBACK');throw e;}}}};
function signed(id){const p=new URLSearchParams({auth_date:String(Math.floor(Date.now()/1000)),user:JSON.stringify({id})}),key=createHmac('sha256','WebAppData').update(env.BOT_TOKEN).digest();p.set('hash',createHmac('sha256',key).update([...p].sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>k+'='+v).join('\n')).digest('hex'));return p.toString();}
const request=(data)=>new Request('https://test/api/save',{method:'POST',body:JSON.stringify(data)});const call=async(fn,data)=>{const r=await fn({env,request:request(data)});return{status:r.status,...await r.json()};};
const original={v:3,name:'Прежняя кофейня',created:123,savedAt:10000,money:987654,level:12,rooms:[{id:'main',upg:{tables:20,machine:8,pets:0}}],staff:[{id:'barista',name:'Маша',lvl:15}],stock:{beans:2000},fin:{today:{rev:5000}},c:{earnedRun:5000000,economyOps:{42:1},petUpgradeRefund:{amount:475000}},sz:{id:'2026-11',sp:4000,claimed:{f:[1,2],p:[1,5,20]}},inv:[{uid:'reward1',k:'money',v:50000}],passSeen:['paid-pass'],skinOwned:{'room:wide':1},ref:'r_7',story:{season:3,f:{questDone:1}},ach:{first:1},shares:17};
assert.equal((await call(save,{initData:'forged',data:original})).status,401);assert.equal((await call(save,{initData:signed(7),userId:8,data:original})).ok,true);let r=await call(recover,{initData:signed(7)});assert.deepEqual(r.saves,[original]);assert.equal((await call(recover,{initData:signed(8),userId:7})).saves.length,0);
const next={...original,savedAt:20000,money:777,inv:[]};assert((await storeCopy(env,7,next,false)).stored);assert.deepEqual(await savedCopies(env,7),[next,original]);assert.equal((await storeCopy(env,7,original,false)).stored,false);assert.deepEqual(await savedCopies(env,7),[next,original]);assert.equal((await storeCopy(env,7,{...next,created:555,savedAt:30000},false)).status,409);assert((await storeCopy(env,7,{...next,created:555,savedAt:30000},true)).stored);
assert.equal((await storeCopy(env,8,{...original,inv:['x'.repeat(910000)]},false)).status,400);
// Old open sessions cannot undo the refund or advance the backup generations.
const retired={...original,savedAt:30_000,money:original.money+1_500_000,
 c:{...original.c,hall2Retired:{amount:1_500_000},hall2Archive:{room:{id:'hall2'}}}};
await storeCopy(env,42,original,false);
assert.equal((await storeCopy(env,42,retired,false)).stored,true);
assert.equal((await storeCopy(env,42,{...original,savedAt:31_000},false)).status,409);
assert.deepEqual(await savedCopies(env,42),[retired,original]);
const secondDevice={...retired,savedAt:32_000,money:retired.money+900};
assert.equal((await storeCopy(env,42,secondDevice,false)).stored,true);
assert.equal((await savedCopies(env,42))[0].money,original.money+1_500_000+900);
// Interleave two devices after the stale request's initial read and before
// its batch. Only the SQL predicate can preserve the new receipt here.
await storeCopy(env,43,original,false);
const racingStore={...env,DB:{...env.DB,async batch(queries){
 assert.equal((await storeCopy(env,43,retired,false)).stored,true);
 return env.DB.batch(queries);
}}};
assert.equal((await storeCopy(racingStore,43,{...original,savedAt:31_000},false)).status,409);
assert.deepEqual(await savedCopies(env,43),[retired,original]);
// Referrals are server-owned and survive backup/recovery. More than 50 must be counted and paged.
for(let i=1;i<=61;i++)db.prepare('INSERT INTO players(tg_id,cafe,level,referrer,ref_paid,created_at)VALUES(?,?,?,?,?,?)').run(100+i,'Друг '+i,4,7,i<=55?1:0,i);
const before=JSON.stringify(db.prepare('SELECT tg_id,referrer,ref_paid FROM players').all());r=await call(friends,{initData:signed(7)});assert.equal(r.total,61);assert.equal(r.paid,55);assert.equal(r.friends.length,50);assert(r.more);const second=await call(friends,{initData:signed(7),offset:50});assert.equal(second.friends.length,11);assert(!second.more);assert.equal(new Set([...r.friends,...second.friends].map(f=>f.tg_id)).size,61);await call(recover,{initData:signed(7)});assert.equal(JSON.stringify(db.prepare('SELECT tg_id,referrer,ref_paid FROM players').all()),before);
console.log('PASS full backup: exact upgrades/season/claims/inventory/staff/quests/referral context, owner authentication, two atomic generations, stale writes/reset/size guards; all referral counts and pages without duplicate rewards.');
