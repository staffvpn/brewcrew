// BREW ENGINE: physical premises, item inventory and persistent daily opportunity rolls.
const propertyProfiles=[
 {area:54,traffic:1.04,office:.88,door:'right',plan:'Широкий зал · центральная стойка',audience:'Офисы, редакции, соседи',price:'Средняя аренда',seats:[[66,.73],[169,.33]],finish:[17,15,12,10]},
 {area:39,traffic:1.18,office:.52,door:'left',plan:'Узкий проходной зал · вход слева',audience:'Пешеходы, жители района',price:'Плотный трафик / тесный зал',seats:[[55,.23],[153,.86]],finish:[76,69,72,61]},
 {area:68,traffic:.88,office:.74,door:'right',plan:'Высокий цех · широкий зал и колонна',audience:'Офисы, творческие студии',price:'Больше места / выше расходы',seats:[[60,.27],[164,.82]],finish:[45,45,0,45]},
 {area:31,traffic:.72,office:.13,door:'left',plan:'Камерный зал · вход из двора',audience:'Соседи, постоянные гости',price:'Тихий двор / небольшая аренда',seats:[[55,.83],[159,.83]],finish:[38,35,0,30]},
 {area:26,traffic:1.25,office:.42,door:'left',plan:'Узкий фасад · высокая проходная зона',audience:'Метро, пересадки и поток навынос',seats:[[54,.80],[195,.78]],finish:[32,44,0,35]},
 {area:61,traffic:1.18,office:.98,door:'right',plan:'Офисный зал · длинный стол у окна',audience:'Офисные переговоры и ланчи',seats:[[45,.56],[190,.83]],finish:[33,42,37,24]},
 {area:91,traffic:.80,office:.35,door:'left',plan:'Просторный зал · два отдельных угла',audience:'Мастерские и творческие команды',seats:[[45,.23],[190,.84]],finish:[65,70,0,60]},
 {area:72,traffic:1.02,office:.22,door:'right',plan:'Просторная посадка · панорамные окна',audience:'Жители премиального ЖК',seats:[[65,.85],[185,.30]],finish:[12,18,24,15]},
 {area:43,traffic:1.05,office:.08,door:'right',plan:'Светлый угловой зал · вход с прогулочной зоны',audience:'Семьи, прогулки, летние гости',seats:[[42,.82],[165,.59]],finish:[42,38,0,34]},
 {area:46,traffic:1.13,office:.19,door:'left',plan:'Столы вдоль стен · свободный центр',audience:'Студенты, ноутбуки, экономные гости',seats:[[43,.39],[184,.87]],finish:[49,59,46,45]}
]
const coffeeModels=[
 {id:'ferro',name:'Ferro Uno',groups:1,price:42000,pace:1.08,wear:1.35,body:'#9faaa3',trim:'#785441',rare:'Базовая',desc:'Подержанная, одна группа · высокий износ'},
 {id:'croma',name:'Croma One',groups:1,price:79000,pace:.91,wear:.8,body:'#c9cecd',trim:'#375a59',rare:'Обычная',desc:'Новая компактная машина · одна группа'},
 {id:'marzella',name:'La Marzella Duo',groups:2,price:124000,pace:.79,wear:.64,body:'#ece8df',trim:'#9a4438',rare:'Редкая',desc:'Две независимые группы · два бариста работают одновременно'},
 {id:'bianca',name:'Marzella Bianca',groups:2,price:244000,pace:.68,wear:.50,body:'#f3f1e9',trim:'#c5ba9f',rare:'Эпическая',desc:'Белая дизайнерская машина · стабильная температура'},
 {id:'notte',name:'Linea Notte III',groups:3,price:395000,pace:.66,wear:.48,body:'#323b41',trim:'#bf9667',rare:'Легендарная',desc:'Три группы · редкая профессиональная серия'}
]
const furnitureCatalog=[
 {id:'basic',name:'Комплект: обычный стол и стулья',cost:8500,kind:'seat',tone:'#a6815e',rare:0,style:'base',comfort:0,desc:'Просто дополнительное место для гостей.'},
 {id:'steel',name:'Стол «Цех №7»',cost:27500,kind:'seat',tone:'#727977',rare:1,style:'loft',comfort:2,desc:'Сталь и дуб. Нравится творческой аудитории.'},
 {id:'sofa',name:'Диван «Пыльные розы» + стол',cost:48500,kind:'sofa',tone:'#b27773',rare:2,style:'scandi',comfort:6,desc:'Мягкая посадка. Гости остаются дольше.'},
 {id:'chrome',name:'Стол «Кром»',cost:69000,kind:'seat',tone:'#b8c5c6',rare:2,style:'minimal',comfort:4,desc:'Полированный металл и дизайнерская геометрия.'},
 {id:'green',name:'Кресло-диван «Мох» + стол',cost:94000,kind:'sofa',tone:'#52674c',rare:3,style:'loft',comfort:8,desc:'Редкая находка. Гости замечают обстановку.'},
 {id:'plant',name:'Напольный фикус',cost:4200,kind:'plant',tone:'#49704d',rare:0,style:'base',comfort:1,desc:'Живое растение. Небольшой уют.'},
 {id:'sculpt',name:'Скульптура «Сбой»',cost:43000,kind:'decor',tone:'#aa6344',rare:2,style:'neon',comfort:3,desc:'Работа неизвестного художника. Не всем понравится.'},
 {id:'terra',name:'Терраццо / дизайнерский стол',cost:118000,kind:'seat',tone:'#d6c6bd',rare:3,style:'minimal',comfort:7,desc:'Лимитированная коллекция, эффект зависит от аудитории.'}
]
// Keep original indices and inventory IDs stable across saves.
if(typeof shopItems!=='undefined'){
 const styles={oak:'base',walnut:'base',cream:'minimal',zinc:'loft',black:'loft',petrol:'scandi',wine:'scandi',olive:'base',rust:'loft',ice:'minimal',terra:'scandi'}
 for(let a of shopItems.filter(x=>x.channel==='rub'&&['seat','sofa','plant','decor'].includes(x.kind)))furnitureCatalog.push({id:a.id,name:a.name,cost:a.price,kind:a.kind,tone:shopPalettes[a.palette][2],rare:a.rarity,style:styles[a.palette]||'base',comfort:Math.min(8,(a.kind==='sofa'?3:1)+a.rarity*2),desc:a.desc,design:a.id})
 const specs=[[1,1.02,1],[2,.89,.86],[2,.78,.70],[2,.71,.58],[3,.69,.52],[3,.65,.48]]
 for(let [i,a] of shopItems.filter(x=>x.channel==='rub'&&x.kind==='machine').entries()){const [groups,pace,wear]=specs[i],p=shopPalettes[a.palette];coffeeModels.push({id:a.id,name:a.name,groups,price:a.price,pace,wear,body:p[2],trim:p[4],rare:['Обычная','Необычная','Редкая','Легендарная'][a.rarity],rank:a.rarity,desc:a.desc,design:a.id})}
}
const rarityNames=['Обычное','Необычное','Редкое','Легендарное']
const surfaces={wall:'Стены',floor:'Пол',bar:'Стойка',light:'Свет'}
const styleNames={base:'Домашняя',loft:'Индустриальный лофт',scandi:'Скандинавская',soviet:'Буфет',neon:'Бунтарская',minimal:'Белый бетон / минимализм'}
const styleAudience={base:'Соседи и гости с детьми',loft:'Креативная аудитория и кофейные энтузиасты',scandi:'Коворкеры и посиделки',soviet:'Соседи и экономные гости',neon:'Творческая вечерняя аудитория',minimal:'Дизайнеры и гости, ценящие эстетику'}
function hashUnit(seed,n){let v=(seed^Math.imul(n+1,0x9e3779b1))>>>0;v=Math.imul(v^(v>>>16),0x21f0aaad);v=Math.imul(v^(v>>>15),0x735a2d97);return ((v^(v>>>15))>>>0)/4294967296}
function propertyOffer(i,seed){
 let prof=propertyProfiles[i],area=Math.max(22,Math.round(prof.area*(.86+hashUnit(seed,1)*.28))),footfall=.78+hashUnit(seed,3)*.44
 return {area,footfall,hidden:locationsBC[i].kind==='buy'&&hashUnit(seed,4)<.62?['Старый сифон','Проводка под стойкой','Износ водопровода'][Math.floor(hashUnit(seed,6)*3)]:hashUnit(seed,5)<.09?'Старый сифон':null,office:hashUnit(seed,2)<prof.office,rent:Math.round(locationsBC[i].rent*(area/prof.area)*(.94+footfall*.06)/50)*50}
}
function furnitureCapacity(){return ([14,12,16,10,9,16,20,18,12,14][s.city.site]||12)+(s.city.patio?1:0)}
function profile(){return propertyProfiles[s.city.site]||propertyProfiles[0]}
function estate(){return s.city.property}
for(let i=2;i<coffeeModels.length;i++)coffeeModels[i].price=Math.round(coffeeModels[i].price*(1.6+i*.34)/1000)*1000
for(let f of furnitureCatalog)if(f.rare>0)f.cost=Math.round(f.cost*[1,1.35,2.1,3.8][f.rare]/1000)*1000
function machineSpec(){return coffeeModels[estate()?.machine??(s.gear?.includes(0)?2:1)]||coffeeModels[1]}
function groupCount(){return machineSpec().groups}
function machineJobs(){return crew().filter(a=>a.work&&(a.work.type==='batch'||a.work.type==='brew'&&guestBy(a.work.id)?.d<=3))}
function machineSlot(){let busy=machineJobs(),used=new Set(busy.map(a=>a.work.group));if(busy.length>=groupCount())return -1;for(let i=0;i<groupCount();i++)if(!used.has(i))return i;return -1}
function machineTune(){return Math.min(3,Math.max(0,Number(estate()?.machineTune?.[machineSpec().id])||0))}
function machineDuration(){return machineSpec().pace*(1+s.wear/250)*(1-machineTune()*.065)}
function machineTuneCost(){return Math.round(Math.max(42000,machineSpec().price||165000)*(.15+.15*machineTune())/100)*100}
function machineTuneUp(){let e=estate(),n=machineTune();if(n>=3||machineJobs().length||s.broken||!progressAllowed(3+n*5,true))return false;if(!spend(machineTuneCost(),'Модернизация '+machineSpec().name))return false;(e.machineTune??={})[machineSpec().id]=n+1;return true}
function catalogItem(a){return furnitureCatalog.find(x=>x.id===a?.sku)||furnitureCatalog[0]}
function seatItems(){return estate()?.items.filter(x=>['seat','sofa'].includes(catalogItem(x).kind))||[]}
function itemById(id){return estate()?.items.find(x=>x.id===id)||estate()?.storage?.find(x=>x.id===id)}
function storedItem(id){return !!estate()?.storage?.some(x=>x.id===id)}
function seatInfo(i){return seatItems()[i]}
function makeItem(sku,x,y,wear=0,paid=null,patio=false){let p=estate(),c=furnitureCatalog.find(v=>v.id===sku);return {id:++p.seq,sku,x,y,wear,paid:paid??c.cost,patio,serial:c.rare>=2?('BC-'+(p.seed%99999).toString(36)+'-'+p.seq).toUpperCase():null}}
function estateInit(reset=false,seed=s.seed){
 let u=s.city,p=u.property,prof=profile()
 if(!reset&&p?.schema===1){
  p.workplan??=0;p.deliveries??=[];p.storage??=[];p.purchases??={};p.rent??=locationsBC[u.site].rent
  if(u.patio&&!p.items.some(x=>x.patio)){p.items.push(makeItem('basic',207,.95,0,8500,true));p.rev++}
  while(s.tables.length<seatItems().length)s.tables.push(0)
  return p
 }
 let oldSeats=s.tables?.length||2,site=u.site,wasEmpty=!!u.opening&&!u.fitted
 p=u.property={schema:1,workplan:0,seed:seed>>>0,site,...propertyOffer(site,seed),conditions:{},finish:{wall:s.style||'base',floor:s.style||'base',bar:s.style||'base',light:s.style||'base'},machine:s.gear?.includes(0)?2:locationsBC[site].kind==='buy'?(site===7?2:0):1,items:[],storage:[],seq:0,rev:1,repairs:[],deliveries:[],purchases:{},lease:null,hidden:propertyOffer(site,seed).hidden,inspected:false}
 if(!reset)p.rent=locationsBC[site].rent
 let base=reset?prof.finish:[Math.max(3,u.decay||0),Math.max(3,u.decay||0),Math.max(3,u.decay||0),Math.max(3,u.decay||0)]
 for(let [i,k] of Object.keys(surfaces).entries())p.conditions[k]=base[i]
 for(let i=0;i<Math.max(2,oldSeats);i++){let [x,y]=prof.seats[i%2];if(i>1){x=207;y=.95}p.items.push(makeItem('basic',x,y,locationsBC[site].kind==='buy'?Math.min(96,prof.finish[0]+i*5):site===0?17:0,site===1?6000:8500,i===2&&!!u.patio))}
 if(wasEmpty)p.items=[]; // empty at handover; fit-out creates furniture
 return p
}
function syncEstate(){let p=estate();if(!p)return;s.city.decay=Object.values(p.conditions).reduce((a,b)=>a+b,0)/4;p.rev++}
function outfitEstate(level){let p=estate();if(!p)return;p.machine=level;p.conditions={wall:[62,12,3][level],floor:[56,10,3][level],bar:[65,6,1][level],light:[43,6,1][level]};if(!seatItems().length)for(let [x,y] of profile().seats){let a=makeItem('basic',x,y,level===0?65:0,8500);if(fitsItem(catalogItem(a),x,y))p.items.push(a);else(p.storage??=[]).push(a)}s.tables=seatItems().map(()=>0);syncEstate()}
function repairPrice(k,restore){let v=estate().conditions[k],base={wall:18000,floor:27000,bar:34000,light:14500}[k];return Math.round(base*(restore?.28+v*.003:1)*estate().area/50/100)*100}
function propertyBusy(k){return estate()?.repairs.some(r=>r.key===k)}
function repairSurface(k,restore,closed=false,finish=null,self=false){
 let p=estate();if(!p||!(k in surfaces)||propertyBusy(k)||(!s.city.fitted&&k==='bar'))return false
 if(self&&s.me?.work)return false;let price=Math.round(repairPrice(k,restore)*(self?.44:1)/100)*100;if(!spend(price,(restore?'Восстановление ':'Замена ')+surfaces[k]))return false
 let job={key:k,to:restore?Math.max(self?18:8,Math.round(p.conditions[k]*(self?.35:.22))):0,finish,day:s.day,end:s.t+(self?2700:restore?1800:3600)}
 if(s.city.opening||s.night){p.conditions[k]=job.to;if(finish)p.finish[k]=finish;syncEstate();record(surfaces[k]+' · работы закончены до открытия')}
 else{job.end=Math.min(dayEnd(),job.end);p.repairs.push(job);if(self&&s.me){s.help=0;s.me.work={type:'repair',start:s.t,end:job.end,target:0,id:0}}if(closed)s.floor.doors=Math.max(s.floor.doors,job.end);syncEstate();record(surfaces[k]+' · ремонт до '+time(job.end))}
 return true
}
function estateTick(force=false){
 let p=estate();if(!p)return
 let completed=p.repairs.filter(j=>force||s.day>j.day||s.t>=j.end)
 if(completed.length){for(let j of completed){p.conditions[j.key]=j.to;if(j.finish)p.finish[j.key]=j.finish;record(surfaces[j.key]+' · ремонт завершён')}p.repairs=p.repairs.filter(j=>!completed.includes(j));syncEstate()}
}
function estateMorning(){let p=estate();if(!p)return;let due=(p.deliveries||[]).filter(d=>d.day<=s.day);for(let d of due){if(d.storage||placementProblem(catalogItem(d.item),d.item.x,d.item.y,d.item.id)){p.storage??=[];p.storage.push(d.item);record('Доставили на склад · '+catalogItem(d.item).name)}else{p.items.push(d.item);if(['seat','sofa'].includes(catalogItem(d.item).kind))s.tables.push(0);record('Доставили · '+catalogItem(d.item).name)}}p.deliveries=(p.deliveries||[]).filter(d=>d.day>s.day);if(due.length)syncEstate()}
function estateDaily(){
 let p=estate();if(!p)return;estateTick(true)
 for(let k in p.conditions)p.conditions[k]=clamp(p.conditions[k]+.04+s.city.dirt*.0015,0,100)
 for(let x of p.items)x.wear=clamp(x.wear+.11+s.city.dirt*.002,0,100)
 if(p.lease){let n=p.lease.daily;s.stats.lease=n;s.cash-=n;s.stats.spent+=n;p.lease.left--;if(p.lease.left<=0)p.lease=null;record('Платёж за кофемашину · −'+money(n))}
 syncEstate()
}
function estateLayoutKey(){return (estate()?.workplan||0)+'|'+(estate()?.items.map(a=>[a.id,a.x,a.y,a.sku,a.color||''].join(':')).join('|')||'')}
function itemPosition(x,y,g){return [g.left+x,Math.round(270+(Math.max(70,g.H-310))*y)]}
function itemRadius(c){return ['plant','decor'].includes(c.kind)?13:c.kind==='sofa'?36:32}
function placementProblem(c,x,y,ignore=0){
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<34||x>207||y<0||y>1)return 'За границей зала'
 if(y<.46&&Math.abs(x-frontPost(229))<(c.kind==='sofa'?54:42))return 'Проход к кассе должен остаться свободным'
 if(profile().door==='left'&&x<80&&y>.52&&s.city.site===1)return 'Здесь вход в зал'
 if(s.city.site===2&&Math.abs(x-114)<29&&y<.31)return 'Здесь несущая колонна'
 let hit=[...estate().items,...(estate().deliveries||[]).filter(d=>!d.storage).map(d=>d.item)].find(a=>a.id!==ignore&&Math.abs(a.x-x)<itemRadius(catalogItem(a))+itemRadius(c)+2&&Math.abs(a.y-y)<(['plant','decor'].includes(c.kind)&&['plant','decor'].includes(catalogItem(a).kind)?.23:.37))
 if(hit)return 'Мешает: '+catalogItem(hit).name+' №'+hit.id
 return ''
}
function fitsItem(c,x,y,ignore=0){return !placementProblem(c,x,y,ignore)}
function freeFurnitureSpots(c,ignore=0){
 let out=[];for(let y of [0,.12,.24,.36,.48,.60,.72,.84,1])for(let x of [34,44,54,64,74,84,94,104,114,124,134,144,154,164,174,184,194,207])if(fitsItem(c,x,y,ignore))out.push({x,y})
 return out
}
function activeSeat(i){return !freeTable(i)||s.floor.table===i||s.floor.fastTable===i||crew().some(a=>['clean','pack'].includes(a.work?.type)&&a.work.target===i)||s.guests.some(q=>q.station===i&&q.stage==='pickup')}
function buyFurniture(sku,x,y,storage=false){
 let c=furnitureCatalog.find(a=>a.id===sku),p=estate()
 if(typeof progressItemLevel==='function'&&!progressAllowed(progressItemLevel(sku),true))return false
 if(!c||!marketOffers().includes(c)||!storage&&!fitsItem(c,x,y)||!spend(c.cost,c.name))return false
 let a=makeItem(sku,storage?0:x,storage?0:y,0);p.storage??=[]
 if(c.rare>=2){p.purchases[c.id]=Math.floor((s.day-1)/7);if(!s.city.opening&&!s.night){p.deliveries.push({item:a,storage,day:s.day+1+(hashUnit(p.seed,800+s.day+c.rare)<.18?1:0)});record('Мебель в доставке · '+c.name);syncEstate();return true}}
 if(storage)p.storage.push(a);else{p.items.push(a);if(['seat','sofa'].includes(c.kind))s.tables.push(0)}syncEstate();return true
}
function moveFurniture(id,x,y){
 let a=itemById(id),p=estate()
 if(!a||a.patio||!fitsItem(catalogItem(a),x,y,id))return false
 if(storedItem(id)&&typeof progressItemLevel==='function'&&!progressAllowed(progressItemLevel(a.sku),true))return false
 if(storedItem(id)){p.storage=p.storage.filter(z=>z.id!==id);p.items.push(a);if(['seat','sofa'].includes(catalogItem(a).kind))s.tables.push(0)}
 a.x=x;a.y=y;syncEstate();return true
}
function restoreFurniture(id){
 let a=itemById(id)
 if(!a||a.wear<8||!spend(Math.max(1000,Math.round(a.paid*(.13+a.wear*.003)/100)*100),'Реставрация · '+catalogItem(a).name))return false
 a.wear=Math.max(8,Math.round(a.wear*.20));syncEstate();return true
}
function removalProblem(id){
 let a=itemById(id),i=seatItems().indexOf(a)
 if(!a)return 'Предмет не найден'
 if(a.patio)return 'Этот комплект закреплён за верандой'
 if(i<0)return ''
 if(s.guests.some(g=>g.stage==='drink'&&g.table===i))return 'За этим столом сидит гость. Переставить можно, убрать — после ухода.'
 if(s.floor.table===i||s.floor.fastTable===i||s.guests.some(q=>q.station===i&&q.stage==='pickup'))return 'Стол используется для выдачи или фильтра. Верни его гостям в меню стола.'
 return ''
}
function detachFurniture(a){
 let p=estate(),i=seatItems().indexOf(a)
 if(storedItem(a.id)){p.storage=p.storage.filter(x=>x.id!==a.id);return}
 p.items=p.items.filter(x=>x.id!==a.id)
 if(i<0)return
 s.tables.splice(i,1)
 for(let g of s.guests)for(let k of ['table','station'])if(Number.isInteger(g[k])){if(g[k]===i)g[k]=-1;else if(g[k]>i)g[k]--}
 for(let k of ['table','fastTable'])if(s.floor[k]>i)s.floor[k]--
 for(let w of crew())if(['clean','pack'].includes(w.work?.type)){if(w.work.target===i)w.work=null;else if(w.work.target>i)w.work.target--}
}
function storeFurniture(id){let a=itemById(id),p=estate();if(removalProblem(id)||storedItem(id))return false;detachFurniture(a);(p.storage??=[]).push(a);syncEstate();return true}
function sellFurniture(id){
 let a=itemById(id);if(removalProblem(id))return false
 detachFurniture(a)
 let price=Math.round(a.paid*.5);s.cash+=price;s.stats.assetSales=(s.stats.assetSales||0)+price;record('Продажа · '+catalogItem(a).name+' · +'+money(price));syncEstate();return true
}
function marketOffers(){let week=Math.floor((s.day-1)/7),p=estate();return furnitureCatalog.filter((a,i)=>!a.rewardOnly&&(a.rare===0||(a.rare<2||p.purchases?.[a.id]!==week)&&hashUnit(p.seed,100+week*13+i)<[1,.76,.35,.12][a.rare]))}
function equipmentAvailable(i){let m=coffeeModels[i];return !!m&&!m.rewardOnly&&(i<3||m.rank===0||hashUnit(estate().seed,700+Math.floor((s.day-1)/7)*11+i)<(m.rank!=null?[1,.76,.35,.12][m.rank]:i===3?.48:.12))}
function changeMachine(i,lease=false){
 let p=estate(),m=coffeeModels[i];if(m&&typeof progressItemLevel==='function'&&!progressAllowed(progressItemLevel(m.id),true))return false;if(!m||i===p.machine||!equipmentAvailable(i)||machineJobs().length||p.lease||!s.city.fitted)return false
 let deposit=Math.round(m.price*(lease?.26:1)),credit=typeof seasonMachineTrade==='function'?seasonMachineTrade():Math.round(coffeeModels[p.machine].price*.5*(1-s.wear/200))
 if(s.cash+credit<deposit)return false
 if(!spend(Math.max(0,deposit-credit),'Кофемашина · '+m.name))return false
 if(credit>deposit){s.cash+=credit-deposit;record('Зачёт старой машины · '+money(credit-deposit))}
 if(typeof seasonState==='function'&&seasonState().machines[machineSpec().id]){const old=seasonState().machines[machineSpec().id];if(old.reward){old.wear=s.wear;old.broken=!!s.broken}else delete seasonState().machines[machineSpec().id]}p.machine=i;p.giftMachine=false;s.wear=i===0?61:0;s.broken=false;remove('repair');p.lease=lease?{daily:Math.round(m.price*.90/45),left:45}:null;syncEstate();return true
}
function furnitureAppeal(){
 let p=estate();if(!p)return 0
 return clamp(p.items.reduce((v,a)=>v+catalogItem(a).comfort*.004*(catalogItem(a).style===s.style?1.6:.6)*(1-a.wear/100)-(a.wear>60?.026:0),0),-.20,.15)
}
function furnitureWear(i){let a=seatInfo(i);if(a){a.wear=clamp(a.wear+.045,0,100);estate().rev++}}
function officeOpportunity(){
 let p=estate();if(!p?.office)return null
 let r=s.floor;if(r.officePlan?.day===s.day)return r.officePlan
 let weekday=!([0,6].includes(new Date(Date.UTC(2026,6,2+s.day)).getUTCDay()))
 let chance=weekday?clamp((s.day===1?.003:.025)*(s.rate/4.2)*(1+Math.max(0,s.city.local)*.018)*(r.regular>0?1.8:1)*(s.weather===1?.7:1),.001,.075):.001
 let roll=hashUnit(p.seed,10000+s.day*17),hour=9+Math.floor(hashUnit(p.seed,10001+s.day*17)*7)
 return r.officePlan={day:s.day,eligible:roll<chance&&(!r.visits||r.book<=s.day),at:hour*3600+Math.floor(hashUnit(p.seed,10002+s.day*17)*12)*300,qty:[3,4,5,6,8,10,12,16,20,24][Math.floor(hashUnit(p.seed,10003+s.day*17)*10)],chance,roll,used:false}
}

// Actual connected bar plans: the back worktop and service edge have different widths.
function reverseBar(){return estate()?.workplan===1}
function backPost(x){return reverseBar()?226-x:x}
function frontPost(x){return reverseBar()?250-x:x}
function stationDirection(dir){return reverseBar()?({E:'W',W:'E',NE:'NW',NW:'NE',SE:'SW',SW:'SE'}[dir]||dir):dir}
function barPlanPrice(){return Math.round((8500+estate().area*145+(s.city.sink?3200:0))/100)*100}
function barPlanFit(plan){
 if(![0,1].includes(plan))return false
 // Distance from the waiting line (front edge is 250 wide); soft furniture is wider.
 const x=plan?21:229
 return ![...estate().items,...estate().deliveries.filter(d=>!d.storage).map(d=>d.item)].some(a=>Math.abs(a.x-x)<(catalogItem(a).kind==='sofa'?54:42)&&a.y<.46)
}
function changeBarPlan(plan){
 let p=estate()
 if(plan===p.workplan||!s.city.fitted||!barPlanFit(plan)||(!s.night&&!s.city.opening)||p.repairs.length)return false
 if(!spend(barPlanPrice(),'Перенос воды, электрики и кассы'))return false
 p.workplan=plan;syncEstate();record('Перенесли рабочие посты · '+(plan?'касса слева':'касса справа'));return true
}
function workflowFactor(type){
 if(!['pay','brew','batch','wash'].includes(type))return 1
 let aligned=(profile().door==='left')===reverseBar()
 return type==='pay'?(aligned?1.12:.94):type==='wash'&&s.city.sink?1.08:1
}
const furnitureColors=[['original','Заводская отделка',null],['graphite','Графит','#41494b'],['cream','Слоновая кость','#d9d3bb'],['terracotta','Терракота','#b16b50'],['moss','Мох','#657952'],['blue','Чернильный','#536681']]
function itemTone(a){return furnitureColors.find(x=>x[0]===a?.color)?.[2]||catalogItem(a).tone}
function furniturePaintPrice(a){return Math.max(1600,Math.round(a.paid*.085/100)*100)}
function colorFurniture(id,color){
 let a=itemById(id),i=seatItems().indexOf(a)
 if(!a||!furnitureColors.some(c=>c[0]===color)||color===(a.color||'original')||!['seat','sofa'].includes(catalogItem(a).kind)||!spend(furniturePaintPrice(a),'Новая отделка мебели'))return false
 a.color=color;a.wear=Math.max(0,a.wear-7);syncEstate();return true
}

// Persistent neighborhood/business story, with distinct premises and no mandatory single outcome.
function careerState(){return s.city.career??={schema:1,seen:{},pending:[],memory:[],profit:0,turnover:0,lastClose:0,leaseFactor:1,renegotiated:0}}
function careerMemo(text){let c=careerState();c.memory.unshift({day:s.day,text});c.memory.length=Math.min(36,c.memory.length);record(text)}
const districtStories=[
 {who:'Владелец · Вера',msg:'У нас в отчёте прибыль, а на счёте пусто. До конца недели мне нужен нормальный разговор о расходах.'},
 {who:'Арендодатель · Борис',msg:'Знаю, проводка старая. Вы же помещение видели. Завтра электрик будет в здании, могу дать его номер.'},
 {who:'Представитель нового ЖК',msg:'Мы хотим проводить встречи у вас. Только без ноутбуков на четырёх столах. Если договоримся, будем приходить.'},
 {who:'Совет дома',msg:'Ваши гости курят у подъезда. Говорят, вы всегда открыты к диалогу. Проверяем.'},
 {who:'Управляющий павильонами',msg:'У метро собираются перекрыть один выход. Я пока не знаю на сколько. Может, договоримся о вывеске на втором?'},
 {who:'Служба бизнес-центра',msg:'По старому договору сотрудникам здания обещали скидку. В вашей кассе она не заведена. Люди уже спрашивают.'},
 {who:'Собственник здания',msg:'Раньше здесь работал склад. В документах остался вопрос по мощности электросети. Надо посмотреть договор.'},
 {who:'Совет премиального ЖК',msg:'У нас тихие часы и особые правила разгрузки. Прошлая кофейня обещала соблюдать, но переписки у меня не сохранилось.'},
 {who:'Администрация парка',msg:'Летнюю схему прохода хотят изменить. Хороший поток возможен, но вход и лавочки ещё не согласовали.'},
 {who:'Представитель студсовета',msg:'Прошлые хозяева обещали студенческий абонемент. Есть люди, которые уже за него заплатили. Что будем делать?'}
]
function careerIssue(stage){
 const c=careerState();if(c.seen[stage]||has('district:'+stage))return false
 let p=districtStories[s.city.site],message=stage==='opening'?p.msg:stage==='follow'?'Прошлая договорённость дошла до соседей. Давайте сверим, что из неё вышло.':'Договор заканчивается через неделю. На следующий период есть несколько вариантов.'
 c.seen[stage]=s.day;add('district:'+stage,p.who,message,-1,0);let q=has('district:'+stage);if(q)q.kind='district';return !!q
}
function careerLaunch(){careerState();careerIssue('opening')}
function careerEffect(choice,stage){
 const c=careerState()
 const fee=stage==='renew'?Math.round(place().rent*2):choice===0?2400:0
 if(choice===0&&!spend(fee,stage==='renew'?'Доплата по аренде':'Работа с районом'))return false
 const conditions=Object.values(estate().conditions).reduce((a,b)=>a+b,0)/4
 const chance=clamp(.42+(s.rate-4)*.17+(40-conditions)*.004+(s.city.depth.owner-60)*.002+(choice===0?.19:choice===1?.06:-.17),.10,.88)
 const day=s.day+2+Math.floor(hashUnit(estate().seed,s.day*13+choice+stage.length)*3)
 c.pending.push({day,choice,stage,success:rnd()<chance})
 careerMemo('Район · '+(choice===0?'Вложились в договорённость':choice===1?'Договорились на словах':'Оставили условия без изменений')+'. Ответ через несколько дней.')
 return true
}
function careerMorning(){
 let c=careerState()
 for(let p of c.pending.filter(p=>p.day<=s.day)){
  if(p.success){s.city.local=clamp(s.city.local+(p.choice===0?9:5),-30,30);s.city.depth.owner=clamp(s.city.depth.owner+5,0,100);if(p.stage==='renew'){c.leaseFactor=.96;estate().rent=Math.round(estate().rent*.96/50)*50};careerMemo('Договорённость с районом сработала. '+(p.stage==='renew'?'Аренда снизилась.':'Соседи чаще советуют кофейню.'))}
  else{s.city.local=clamp(s.city.local-(p.choice===2?9:4),-30,30);s.city.depth.owner=clamp(s.city.depth.owner-5,0,100);if(p.stage==='renew'){c.leaseFactor=1.05;estate().rent=Math.round(estate().rent*1.05/50)*50};careerMemo('Договорённость сорвалась. '+(p.stage==='renew'?'Новая ставка аренды выше.':'Отзывы соседей стали прохладнее.'))}
 }
 c.pending=c.pending.filter(p=>p.day>s.day)
 if(!c.seen.opening&&s.day>=2)careerIssue('opening')
 if(s.day>=8&&c.seen.opening&&!has('district:opening')&&!c.pending.length)careerIssue('follow')
 if(s.day>=24)careerIssue('renew')
}
function careerClose(){
 let c=careerState();if(c.lastClose===s.day)return
 c.lastClose=s.day;c.profit+=s.stats.delta;c.turnover+=s.stats.sales
 if((s.city.goodDays||0)>=15)award('fifteen_good','Уже не случайность')
 if(s.cash-(s.owed||0)-s.debts.reduce((n,d)=>n+d.n,0)>=200000)award('cushion','Финансовая подушка')
 if(s.city.depth.owner>=90&&s.day>=14&&place().kind==='manager')award('owner','Право подписи')
}
function bankCandidates(){return s.debts.filter(d=>d.bank||d.label==='Кредит').filter(d=>!d.restructured&&d.n>0&&d.day>=s.day-3)}
function restructureDebt(d){
 if(!bankCandidates().includes(d)||careerState().renegotiated===s.day)return false
 let c=careerState();c.renegotiated=s.day
 let fee=Math.ceil(d.n*.07),success=rnd()<clamp(.44+(.16*(s.rate-3))+(s.cash>place().rent*7?.16:0)-(s.city.crisis||0)*.10,.10,.9)
 if(!success){careerMemo('Банк отклонил отсрочку. Повторно можно обратиться завтра.');return false}
 if(s.cash<fee){careerMemo('Банк согласен, но требуется '+money(fee)+' за изменение договора.');return false}
 spend(fee,'Комиссия за реструктуризацию');d.n=Math.round(d.n*1.075);d.day=Math.max(d.day,s.day)+14;d.restructured=true
 careerMemo('Банк перенёс платёж на день '+d.day+'. Долг увеличен на 7,5%.');return true
}
function cashPlan(){
 let days=s.reports.slice(0,7),avg=days.length?days.reduce((a,v)=>a+v.delta,0)/days.length:null
 let next7=s.debts.filter(d=>d.day<=s.day+7).reduce((a,d)=>a+d.n,0)
 let payroll=s.staff.filter(a=>!a.temp).reduce((a,b)=>a+depthShiftPay(b),0)
 let reserve=7*place().rent+next7+payroll*7
 return {avg,next7,payroll,reserve,available:s.cash-reserve}
}
