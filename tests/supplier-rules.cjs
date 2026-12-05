const assert=require('node:assert/strict');
const R=require('../supplier-rules.js');

assert.equal(new Set(R.rewards.map(i=>i.id)).size,R.rewards.length);
assert.deepEqual(R.tiers.map(t=>t.cups),[60,140,300]);
for(const tier of R.tiers){
  assert.equal(tier.weights.reduce((a,b)=>a+b,0),100);
  assert(!('cost' in tier));
  const counts=[0,0,0,0,0];
  for(let n=0;n<10000;n++){
    const reward=R.pick(tier,(n+.5)/10000,.5,.1);
    assert(tier.pool.includes(reward.id)&&!reward.archived);
    assert.equal(reward.kind,'item');
    counts[reward.rarity]++;
  }
  assert.deepEqual(counts,tier.weights.map(w=>w*100));
  assert.equal(R.pick(tier,.2,.5,.75).kind,'cash');
  assert.equal(R.pick(tier,.2,.5,.95).kind,'xp');
  assert.equal(R.pick(tier,.2,.5,.1,()=>true).kind,'cash','Owned stock must fall back to small rewards');
}
const legendary=R.items.filter(i=>R.tiers[2].pool.includes(i.id)&&i.rarity===4).map(i=>i.id).sort();
assert.deepEqual(legendary,['machine','royalgrinder']);
assert(R.tiers[0].pool.includes('shop-owl')&&R.tiers[2].pool.includes('shop-riviera'));
assert.throws(()=>R.pick(R.tiers[0],1,.5,.5));

const s=R.fresh();
R.sale(s,59);assert.equal(s.cupBalance,59);
R.sale(s,1);assert.equal(s.cupBalance,60);
R.sale(s,80);assert.equal(s.cupBalance,140);
R.sale(s,160);assert.equal(s.cupBalance,300);
for(const n of [NaN,-1,1.5,Infinity])R.sale(s,n);
assert.equal(s.cupBalance,300);
const old={...R.fresh(),version:2,giftProgress:59,giftTickets:4,owned:{cups:{at:10}},seals:17};
delete old.cupBalance;
R.migrate(old);
assert.equal(old.version,5);
assert.equal(old.cupBalance,299);
assert(old.owned.cups);
R.migrate(old);assert.equal(old.cupBalance,299);
const sameSales={
 ...old,cupBalance:undefined,version:4,
 gifts:{first:{progress:0,tickets:4},hall:{progress:20,tickets:2},author:{progress:0,tickets:1}}
};
R.migrate(sameSales);
assert.equal(sameSales.cupBalance,300);
assert(!('gifts' in sameSales));
console.log('PASS supplier: shared cup balance, current drop table, legendary equipment, duplicate fallback and legacy migration.');
