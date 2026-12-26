import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
const s=readFileSync(new URL('../index.html',import.meta.url),'utf8');

for(const width of [308,380]){
  const r={pickup:[],jobs:[]};
  const env={
    S:{active:'main',skinOwned:{'room:wide':width>308}},rt:()=>r,RW:()=>width,
    W:308,H:620,BAR_BOT:230,QUEUE_Y:258,QUEUE_X:226,PASS_X:[116,134],DOOR:[width,500],
    tableCount:()=>12,room:()=>({upg:{tables:12,register:3}}),
    TABLES:[{x:80,y:310},{x:184,y:310},{x:80,y:390},{x:184,y:390}],
    TABLE_SLOTS:[[55,310,'table',0],[105,310,'table',0],[159,310,'table',1],[209,310,'table',1],
      [55,390,'table',2],[105,390,'table',2],[159,390,'table',3],[209,390,'table',3]],visTables:()=>[]
  };
  env.window=env;
  vm.createContext(env);
  vm.runInContext(s.slice(s.indexOf('function wideRope()'),s.indexOf('function ownTable(')),env);
  vm.runInContext(s.slice(s.indexOf('function bcKioskPickupPoint()'),s.indexOf('function finishJob(')),env);
  vm.runInContext(s.slice(s.indexOf('/* Pending orders advance'),s.indexOf('function drawCandle(')),env);
  for(let i=0;i<25;i++)r.pickup.push({pi:i,state:'wait',_pickupSlot:24-i});
  const goals=()=>r.pickup.map(g=>Array.from(env.bcPickupGoal(g,'main')));
  const before=goals();
  assert.equal(new Set(before.map(g=>g.join(','))).size,25);
  assert(before.every(g=>!env.blockedAt(...g,env.visTables(),null,null)));
  assert(before.every(([x])=>x<env.QUEUE_X-24),'keep the checkout aisle clear');
  assert.equal(env.visTables().length,4,'furniture obstacles survive outside a render frame');
  r.pickup.shift();
  assert.deepEqual(goals(),before.slice(0,-1),'close the gap when the first order leaves');
  r.pickup.splice(4,1);
  assert.deepEqual(goals(),before.slice(0,-2),'close a gap in the middle');
  r.pickup.push({state:'toPick'});
  assert.deepEqual(goals(),before.slice(0,-1),'new arrivals join at the back');
  const kiosk=r.pickup[6];kiosk._kioskOrder=true;r.jobs.push({g:kiosk,atCounter:true});
  assert.deepEqual(goals()[6],[134,258]);
  assert(goals().every(([x,y],i)=>i===6||Math.hypot(x-134,y-258)>=28));
  r.jobs=[];r.pickup=[r.pickup.at(-1)];
  assert.deepEqual(goals(),[[116,258]],'the last guest moves to the pass');
}
assert(s.includes('cols=Math.ceil(RW()/NAVC)'));assert(s.includes('if(came[goal]==null) return [];'));assert(s.includes('if(!p||!p.length){e._nav=null;e.walk=false;return false;}'));assert(!s.includes('PICK[Math.min(g.pi, PICK.length-1)]'));
console.log('PASS pickup: ordered advance, 25 distinct spots, both room widths, tables, kiosk and clear registers.');
