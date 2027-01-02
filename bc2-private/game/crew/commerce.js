// Server-confirmed Telegram Stars entitlements. In the browser test, checkout is disabled.
let commerceBusy=false,commerceTimer=0
function commerceAvailable(){return !!(globalThis.BC2_TEST_UID&&globalThis.Telegram?.WebApp?.initData&&typeof Telegram.WebApp.openInvoice==='function')}
async function commerceSync(){
 if(!commerceAvailable()||!s?.city)return false
 try{
  const r=await fetch('/bc2-private/commerce/entitlements',{credentials:'same-origin',cache:'no-store'});if(!r.ok)return false
  const data=await r.json();if(!Array.isArray(data.items))return false
  const x=seasonState(),applied=x.commerce??={}
  for(const row of data.items.filter(v=>v.state==='paid')){
   if(applied[row.charge])continue
   const id=row.item
   if(id==='premium-'+seasonId){x.premium=true;applied[row.charge]={id,granted:true};continue}
   if(!shopItem(id)||shopItem(id).channel!=='star')continue
   const granted=!seasonOwned(id)&&seasonReward([id]);if(granted){const f=estate().storage.findLast(v=>v.sku===id);if(f)f.commerce=row.charge}
   applied[row.charge]={id,granted:!!granted}
  }
  for(const row of data.items.filter(v=>v.state==='refunded')){
   const old=applied[row.charge];if(!old||old.refund)continue;old.refund=true
   if(old.id==='premium-'+seasonId){if(!x.owner&&!data.items.some(v=>v.item===old.id&&v.state==='paid'))x.premium=false;continue}
   if(!old.granted)continue
   x.owned[old.id]=Math.max(0,(x.owned[old.id]||0)-1)
   if(!seasonOwned(old.id)){
    for(let k of Object.keys(x.equipped))if(x.equipped[k]===old.id)delete x.equipped[k]
    if(machineSpec().id===old.id){x.revokedMachine=old.id}else delete x.machines[old.id]
   }
   const e=estate();e.storage=e.storage.filter(v=>v.commerce!==row.charge);e.items=e.items.filter(v=>v.commerce!==row.charge);syncEstate()
  }
  // An installed refunded model stays until the current job finishes, then falls back safely.
  if(x.revokedMachine&&!machineJobs().length){if(machineSpec().id===x.revokedMachine){estate().machine=0;s.wear=Math.max(s.wear,10);syncEstate()}delete x.machines[x.revokedMachine];delete x.revokedMachine}
  save();return true
 }catch{return false}
}
async function commerceBuy(id){
 if(!commerceAvailable())return notify('Покупки доступны в закрытой игре Telegram: /bc2')
 if(commerceBusy)return notify('Ожидаем подтверждение предыдущего счёта')
 if(id==='premium-'+seasonId?seasonState().premium:seasonOwned(id))return notify('Уже получено')
 commerceBusy=true
 try{
  const r=await fetch('/bc2-private/commerce/invoice',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},body:JSON.stringify({item:id})}),d=await r.json()
  if(!r.ok||!d.url){notify(d.error||'Не удалось открыть счёт');return}
  await new Promise(resolve=>Telegram.WebApp.openInvoice(d.url,status=>resolve(status))).then(async status=>{
   if(status==='paid'||status==='pending'){notify('Проверяем подтверждение Telegram…');for(let i=0;i<8;i++){await commerceSync();if(id==='premium-'+seasonId?seasonState().premium:seasonOwned(id)){notify('Покупка получена');if(active)update();return}await new Promise(r=>setTimeout(r,1500))}notify('Платёж обрабатывается. Предмет появится после подтверждения.')}
   else notify(status==='cancelled'?'Покупка отменена':'Платёж не завершён')
  })
 }catch{notify('Не удалось открыть счёт. Попробуй позже.')}finally{commerceBusy=false}
}
function commerceBoot(){if(commerceAvailable()){commerceSync();clearInterval(commerceTimer);commerceTimer=setInterval(()=>commerceSync(),30000)}}
