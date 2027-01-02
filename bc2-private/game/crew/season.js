// January–February 2027: rewards are real persistent entitlements. Stars checkout
// remains disabled pending Telegram/backend integration. No ordinary career XP.
const seasonId='nord-2027-01-02',seasonMax=30,seasonStep=30
const seasonSlots={uniform:'uniform','paper-cups':'cups',cups:'cups','tile-check':'floor','tile-terra':'floor','tile-concrete':'floor','counter-flute':'bar','sign-neon':'sign','grinder-single':'grinder','grinder-tall':'grinder','grinder-round':'grinder','tile-wood':'floor','counter-block':'bar','counter-tile':'bar',sign:'sign'}
const seasonRewardIds=[...new Set(Object.values(shopSeasonMilestones).flat().map(x=>x[0]))]
const seasonStyles={oak:'base',walnut:'base',cream:'minimal',zinc:'loft',black:'loft',petrol:'scandi',wine:'scandi',olive:'base',rust:'loft',ice:'minimal',terra:'scandi',blue:'neon',violet:'neon'}
// Register exclusives without inserting them into ordinary rotating ruble stock.
for(const id of new Set([...seasonRewardIds,...shopItems.filter(a=>['district','star'].includes(a.channel)).map(a=>a.id)])){
 const a=shopItem(id);if(!a||a.kind!=='preview'||a.channel==='reward')continue
 let kind=a.shape.startsWith('sofa')?'sofa':a.shape.startsWith('table')||a.shape==='chair'?'seat':a.shape.startsWith('plant')?'plant':a.shape.startsWith('lamp')||a.shape.includes('statue')||a.shape==='audio'?'decor':null
 if(kind&&!furnitureCatalog.some(c=>c.id===id))furnitureCatalog.push({id,name:a.name,kind,cost:0,tone:shopPalettes[a.palette][2],rare:a.rarity,style:seasonStyles[a.palette]||'base',comfort:Math.min(8,2+a.rarity*2),desc:a.desc,design:id,rewardOnly:true})
 if(a.shape.startsWith('machine')&&!coffeeModels.some(c=>c.id===id)){
  let groups=a.shape==='machine-lever'?1:a.shape==='machine-future'||a.shape==='machine-trio'?3:2
  coffeeModels.push({id,name:a.name,groups,price:0,pace:groups===3?.65:groups===2?.79:1.04,wear:groups===3?.50:.82,body:shopPalettes[a.palette][2],trim:shopPalettes[a.palette][4],rare:rarityNames[a.rarity],rank:a.rarity,desc:a.desc,design:id,rewardOnly:true})
 }
}
function seasonState(){
 const x=s.city.season??={id:seasonId,cups:0,claimed:{},premium:false,owner:false,owned:{},equipped:{},vouchers:{service:0,material:0,supplier:0},machines:{}}
 x.claimed??={};x.owned??={};x.equipped??={};x.vouchers??={service:0,material:0,supplier:0};x.machines??={};x.cups??=0
 return x
}
function seasonLevel(x=seasonState()){return x.owner?seasonMax:Math.min(seasonMax,Math.floor(Math.max(0,x.cups)/seasonStep))}
function seasonInDate(now=Date.now()){return now>=Date.UTC(2026,11,31,21)&&now<Date.UTC(2027,1,28,21)}
function seasonEarn(n=1){if(!seasonInDate()||!Number.isFinite(n)||n<=0)return;const x=seasonState(),before=seasonLevel(x);x.cups+=Math.floor(n);if(seasonLevel(x)>before&&!offline)notify('Сезон · ступень '+seasonLevel(x)+' открыта');}
function seasonOwned(id){return !!s.city.season?.owned?.[id]}
function seasonEquipped(slot){return shopItem(s.city.season?.equipped?.[slot])}
function seasonColors(slot){const a=seasonEquipped(slot);return a?shopPalettes[a.palette]:null}
function seasonReward(ref){
 const [id,extra]=ref,x=seasonState()
 if(id==='cash-reward'){const n=Number(String(extra).replace(/[^0-9]/g,''));if(!Number.isFinite(n)||n<=0)return false;s.cash+=n;s.stats.rewardCash=(s.stats.rewardCash||0)+n;return true}
 const voucher={'material-reward':'material','service-reward':'service','supplier-reward':'supplier'}[id]
 if(voucher){x.vouchers[voucher]=(x.vouchers[voucher]||0)+1;return true}
 const a=shopItem(id)
 if(!a&&!shopCollection(id.replace('collection-','')))return false
 x.owned[id]=(x.owned[id]||0)+1
 const c=furnitureCatalog.find(c=>c.id===id)
 if(c){const item=makeItem(id,0,0,0,0);item.reward=seasonId;estate().storage.push(item);syncEstate()}
 if(coffeeModels.some(m=>m.id===id))x.machines[id]??={wear:0,broken:false,reward:true}
 return true
}
function seasonClaim(n,track){
 const x=seasonState(),k=n+':'+track,ref=shopSeasonMilestones[n]?.[track]
 if(!ref||!Number.isInteger(n)||![0,1].includes(track)||n>seasonLevel(x)||track===1&&!x.premium||x.claimed[k])return false
 if(!seasonReward(ref))return false
 x.claimed[k]=true;return true
}
function seasonClaimAll(){
 let count=0,x=seasonState()
 for(let n=1;n<=seasonLevel(x);n++)for(let k=0;k<(x.premium?2:1);k++)if(seasonClaim(n,k))count++
 if(count)record('Сезон · получено наград '+count)
 return count
}
function seasonGrantOwner(){
 const x=seasonState();x.owner=true;x.premium=true
 return seasonClaimAll()
}
function seasonMachineInstall(id){
 const x=seasonState(),p=estate(),target=coffeeModels.findIndex(m=>m.id===id),m=coffeeModels[target]
 if(typeof progressItemLevel==='function'&&!progressAllowed(progressItemLevel(id),true))return false
 if(!x.machines[id]||!m||!p||!s.city.fitted||p.lease||machineJobs().length||p.machine===target)return false
 const old=machineSpec();x.machines[old.id]={wear:s.wear,broken:!!s.broken,reward:!!(p.giftMachine||old.rewardOnly||x.machines[old.id]?.reward)}
 const saved=x.machines[id];p.machine=target;p.giftMachine=!!saved.reward;s.wear=saved.wear;s.broken=!!saved.broken
 if(!s.broken)remove('repair');else add('repair','За стойкой','Установленная машина требует ремонта.')
 syncEstate();record('Установили из коллекции · '+m.name);return true
}
function seasonMachineTrade(){return estate()?.giftMachine||machineSpec().rewardOnly?0:Math.round(machineSpec().price*.5*(1-s.wear/200))}
function seasonEquip(id){
 if(!seasonOwned(id))return false
 const a=shopItem(id),x=seasonState(),slot=seasonSlots[a?.shape]
 if(!slot)return false
 if(x.equipped[slot]!==id&&typeof progressItemLevel==='function'&&!progressAllowed(progressItemLevel(id),true))return false
 if(x.equipped[slot]===id)delete x.equipped[slot];else x.equipped[slot]=id
 syncEstate();return true
}
function seasonApplyCollection(id){
 if(!seasonOwned('collection-'+id))return false
 let c=shopCollection(id);if(!c)return false
 if(typeof progressItemLevel==='function'&&c.items.some(k=>!progressAllowed(progressItemLevel(k),true)))return false
 // Collection changes only appearance; no furniture removed, no reset to the state of repairs.
 for(let k of c.items){const a=shopItem(k),slot=seasonSlots[a?.shape];if(slot&&seasonOwned(k))seasonState().equipped[slot]=k}
 syncEstate();record('Применили оформление · '+c.name);return true
}
function seasonUseVoucher(type){
 const x=seasonState(),p=estate();if(!(x.vouchers[type]>0)||!p)return false
 if(type==='service'){if(machineJobs().length||!s.city.fitted||s.wear<=0&&!s.broken)return false;s.wear=Math.max(0,s.wear-35);s.broken=false;remove('repair');syncEstate()}
 else if(type==='material'){if(p.repairs.length)return false;const k=Object.keys(p.conditions).sort((a,b)=>p.conditions[b]-p.conditions[a])[0];if(p.conditions[k]<=0)return false;p.conditions[k]=Math.max(0,p.conditions[k]-25);syncEstate()}
 else if(type==='supplier'){if(typeof progressVendorLevel==='function'&&!progressAllowed(progressVendorLevel(0,2),true))return false;// rare contractual introduction: real trust/terms, no free product
  let d=s.city.depth;if(!d||d.vendors[0]===2&&d.vendorTrust[0][2]>=100||s.order.some(row=>row[0]===0)||s.city.slips.some(v=>!v.resolved&&v.i===0))return false
  d.vendors[0]=2;d.vendorTrust[0][2]=Math.min(100,d.vendorTrust[0][2]+20)
 }else return false
 x.vouchers[type]--;record('Использовали награду сезона · '+({service:'сервис кофемашины',material:'ремонтные материалы',supplier:'договор «Микролот / 17»'}[type]));return true
}
