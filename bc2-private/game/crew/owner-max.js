// One-time owner QA entitlement, not an ordinary economy rule. The Telegram
// build removes the private-site flag and receives an authenticated owner flag.
const ownerMaxRevision='2027-01-full-inventory-v1',ownerMaxCash=1000000000
function ownerMaxAuthorized(){return globalThis.BC2_OWNER_MAX===true}
function ownerMaxApply(){
 if(!ownerMaxAuthorized()||!s.city?.property||s.city.ownerMax===ownerMaxRevision)return false
 const p=progressState(),e=estate(),before=s.cash
 p.xp=careerXP.at(-1)
 for(let l=2;l<=30;l++)progressReward(l)
 p.test=false;delete p.flash
 seasonGrantOwner()
 // All physical furniture, including district/Stars and ordinary catalogue.
 const x=seasonState()
 for(const a of shopItems)if(a.channel!=='reward'&&!x.owned[a.id])seasonReward([a.id])
 for(const c of shopCollections)x.owned['collection-'+c.id]??=1
 for(const a of furnitureCatalog)if(![...e.items,...e.storage,...e.deliveries.map(d=>d.item)].some(v=>v.sku===a.id)){
  const item=makeItem(a.id,0,0,0,0);item.reward='owner-test';e.storage.push(item)
 }
 for(const m of coffeeModels)x.machines[m.id]??={wear:0,broken:false,reward:true}
 for(const [id,label] of Object.entries({cup:'Кубок бариста',collector:'Кофейня с характером',fifteen:'Полторы тысячи чашек',fortnight:'Две недели без красного Z',cushion:'Финансовая подушка',fifteen_good:'Уже не случайность',owner:'Право подписи',club:'Как обычно',hundred:'Сотня за смену',ideal:'Своя кофейня',office:'Весь этаж',place:'Хорошее место',zero:'Все дождались','rush-survivor':'Смена, о которой не говорят'}))if(!s.city.badges.some(b=>b.id===id))s.city.badges.push({id,label,day:s.day,test:true})
 s.cash=Math.max(ownerMaxCash,s.cash);s.city.ownerMax=ownerMaxRevision;syncEstate()
 record('Тест владельца · уровень 30, все награды и каталог · пополнение '+money(s.cash-before))
 return true
}
function ownerMaxRedeem(){
 if(!ownerMaxAuthorized()||!s.city?.property||s.city.ownerMax===ownerMaxRevision)return
 const before=JSON.stringify(s)
 try{if(ownerMaxApply()){localStorage.setItem(key,JSON.stringify({...s,last:Date.now(),pause}));notify('Тест владельца: уровень 30 · 1 млрд ₽ · весь каталог');if(active)render();topBar()}}
 catch{ s=JSON.parse(before);initFloor();notify('Не удалось записать тестовые награды. Открой игру повторно.') }
}
