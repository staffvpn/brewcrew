// The same physical stock, people and deadlines are used online, during fast-forward and offline.
const menuFilter = 190
const crew=()=>[...s.staff,...(s.me?[s.me]:[])]
const inHall=g=>!g.bulk&&g.stage!=='exit'
const waiting=()=>s.guests.filter(g=>inHall(g)&&g.stage!=='drink')
const coffeeLine=()=>waiting().filter(g=>['queue','pay','paid','brew'].includes(g.stage))
const jobsFor=type=>crew().find(a=>a.work?.type===type)
const freeTable=i=>!s.tables[i]&&!s.guests.some(g=>g.stage==='drink'&&g.table===i)
const seatOpen=i=>(!seatInfo(i)?.patio||onPatio())&&!propertyBusy('floor')&&freeTable(i)&&s.floor.table!==i&&s.floor.fastTable!==i
const firstTable=()=>s.tables.findIndex((_,i)=>seatOpen(i))
const has=(id)=>s.cases.find(c=>c.id===id)
const office=()=>s.visit?.type==='office'?s.visit:null
const contract=()=>office()?.stage==='work'?s.visit:null
const guestBy=id=>s.guests.find(g=>g.id===id)
const takeaway=g=>g.filter||g.onlyFilter?'Фильтр':dishes[g.d][0]
const waitMin=g=>Math.max(0,Math.floor((s.t-g.born)/60))
const minutesTo=t=>Math.max(0,Math.ceil((t-s.t)/60))
const displayLook=c=>(c?.kind==='social'?c.look:null)??s.staff[c?.actor]?.look??c?.look??(c?.id==='call'?10:7)
function initFloor(){
 if(!s.floor){
  s.floor={table:-1,fastTable:-1,filter:{n:0,until:0,end:0},rule:0,auto:false,pace:'mix',regular:0,visits:0,book:0,officeAt:s.t+45}
  // v2 legacy paid bulk tickets keep their payments and continue in the brew queue.
  for(let id of ['party','fruit','promo'])remove(id)
  let c=has('guest'),g=s.guests.find(g=>g.stage==='drink'&&g.laptop)
  if(c){if(g)Object.assign(c,{guest:g.id,look:g.look});else remove('guest')}
  c=has('late');g=s.guests.find(g=>g.stage==='angry')
  if(c){if(g)Object.assign(c,{guest:g.id,look:g.look});else remove('late')}
  if(has('raise'))has('raise').actor=index(1)
 }
 s.floor.fastTable??=-1
 openFloor();cityInit()
 // Drop stale pointers on pre-update saves without touching paid tickets.
 s.cases=s.cases.filter(c=>!c.guest||guestBy(c.guest)&&inHall(guestBy(c.guest)))
}
function enter(type,request=20){
 if(s.visit||s.night||s.t>80300||s.floor.doors>s.t)return
 let id=++s.seq
 s.visit={id,type,start:s.t,stage:'walk',door:0,request,looks:type==='office'?[15,16,17].slice(0,Math.min(3,Math.max(1,Math.ceil(request/6)))):type==='fruit'?[18]:[19,20]}
 if(type==='office'){s.floor.visits++;s.floor.officeDay=s.day;s.floor.book=s.day+2;s.floor.hour??=s.t}
}
function connectVisit(v){
 if(v!==s.visit||v.stage!=='walk')return
 v.stage='ask';v.due=s.t+360
 let comeback=s.floor.regular>0
 let [id,who,text]=v.type==='office'?['party','Ася · офис напротив',comeback?'Снова мы. Нужно '+v.request+' стаканов. Успеете?':'У нас встреча. Нужно '+v.request+' кофе. Сколько ждать?']:v.type==='fruit'?['fruit','Илья · поставка','Ящик апельсинов. Накладная в другой машине. Распишетесь?']:['promo','Съёмка · местный канал','Снимем короткий обзор? Нужен бар на пять минут.']
 add(id,who,text,-1,v.due)
 Object.assign(has(id),{visit:v.id,look:v.looks[0]})
}
function releaseVisit(v=s.visit){
 if(!v)return
 v.stage='exit';v.gone=s.t+50
 for(let c of [...s.cases])if(c.visit===v.id)remove(c.id)
}
function bindGuest(id,who,msg,g,deadline){
 add(id,who,msg,-1,deadline)
 Object.assign(has(id),{guest:g.id,look:g.look})
}
function unbindGuest(g){
 for(let c of [...s.cases])if(c.guest===g.id)remove(c.id)
}
function takeBeans(n){
 for(let lot of s.stock[0]){let q=Math.min(n,lot.n);lot.n-=q;n-=q}
 s.stock[0]=s.stock[0].filter(l=>l.n)
}
function startFilter(auto=false){
 const f=s.floor.filter
 if(f.n||f.end||s.night)return false
 if(amount(0)<120){if(!auto)notify('На партию нужно 120 г зерна');return false}
 f.unit=drawLot(0,120)/10;f.end=s.t+135
 record((auto?'По правилу':'Вручную')+' · поставили 10 порций фильтра')
 return true
}
function discardFilter(){
 let f=s.floor.filter,n=f.n+(f.end?10:0)
 if(n){s.stats.loss+=n*f.unit;record('Списали фильтр · '+n+' порц.')}
 f.n=0;f.end=f.until=0
}
function sellFilter(g,station=-1){
 const f=s.floor.filter
 if(!f.n||g?.stage!=='queue'||!s.guests.includes(g))return false
 f.n--;s.stats.cost+=f.unit;g.filter=true;g.price=menuFilter;sell(g);g.station=station;g.stage='pickup';g.end=s.t+(station>=0?45:20);g.sit=false
 return true
}
function wantsFilter(g){return !g.sit&&(g.d<2||g.d<=3&&g.flexible)}
function filterStep(){
 let r=s.floor,f=r.filter,v=contract()
 if(f.end&&s.t>=f.end){f.end=0;f.n=10;f.until=s.t+1800
  if(!offline)notify('Фильтр готов · 10 стаканов до '+time(f.until))}
 if(f.n&&s.t>=f.until)discardFilter()
 let need=v&&v.black>v.filter
 if(need&&f.n){
  let q=Math.min(f.n,v.black-v.filter)
  v.filterCost=(v.filterCost||0)+q*f.unit
  v.filter+=q;v.ready+=q;f.n-=q;s.stats.cost+=q*f.unit
 }
 const q=coffeeLine()
 if(r.auto&&!f.n&&!f.end&&(q.length>=(r.brewAt||3)&&q.some(g=>g.stage==='queue'&&wantsFilter(g))))startFilter(true)
 // A self-service table diverts willing guests at the door, even if the cash desk is busy.
 if(f.n&&r.fastTable>=0&&!s.guests.some(g=>g.station===r.fastTable&&g.stage==='pickup')){
  let walkIn=q.find(g=>g.stage==='queue'&&s.t-g.born>=10&&wantsFilter(g))
  if(walkIn&&sellFilter(walkIn,r.fastTable)){
   s.stats.self=(s.stats.self||0)+1
   record('Самообслуживание · стол '+(r.fastTable+1)+' · '+money(menuFilter))
  }
 }
 if(f.n&&r.rule&&q.length>=r.rule&&!jobsFor('pay')&&(!r.nextCup||s.t>=r.nextCup)){
  let g=q.find(g=>g.stage==='queue'&&s.t-g.born>=20&&wantsFilter(g))
  if(g&&sellFilter(g)){r.nextCup=s.t+22;record('Фильтр без очереди · '+money(menuFilter))}
 }
}
function offerOffice(mode){
 let v=office()
 if(!v||v.stage!=='ask')return false
 let request=v.request||20,total=mode==='half'?Math.max(1,Math.ceil(request/2)):request,black=mode==='mix'?Math.min(10,Math.floor(total/2)):0
 let milk=total-black
 if(mode==='no'){releaseVisit();s.floor.regular=0;return true}
 const needFresh=black>s.floor.filter.n&&!s.floor.filter.end
 if(amount(0)<18*milk+(needFresh?120:0)||amount(1)<180*milk){
  notify('Не хватает сырья · можно докупить на складе или взять меньше');return false}
 v.reserved=0;for(let i=0;i<milk;i++)v.reserved+=consume({d:2})
 Object.assign(v,{stage:'work',prevLost:s.stats.lost,total,black,cap:milk,done:0,filter:0,ready:0,packed:0,paid:0,rate:s.prices[2],due:s.t+(mode==='half'?Math.max(540,total*60+240):Math.max(660,total*45+360)),next:s.t+15})
 if(black&&s.floor.filter.n){
  const f=s.floor.filter
  v.filter=v.ready=Math.min(black,f.n);f.n-=v.filter;v.filterCost=v.filter*f.unit;s.stats.cost+=v.filterCost
 }
 if(needFresh)startFilter()
 if(s.floor.autoPack&&s.floor.table===-1&&firstTable()>=0){s.floor.table=firstTable();v.opened=true}
 s.floor.pace='mix'
 remove('party')
 record('Офис · принято '+total+' стаканов. Выдать до '+time(v.due)+'.')
 return true
}
function packing(v,auto=false){
 if(!v||v!==contract()||v.ready<=v.packed)return 0
 let n=Math.min(4,v.ready-v.packed)
 v.packedBlack=(v.packedBlack||0)+Math.min(n,v.filter-(v.packedBlack||0))
 v.packed+=n;v.next=s.t+25
 if(!auto){v.manual=(v.manual||0)+n;sound('ping')}
 if(v.ready===v.packed)cancelPacking()
 if(v.packed===v.total){v.pick=s.t+45;record('Ася ждёт на выдаче. Все стаканы в сборе.')}
 return n
}
function closeOrder(v,manual=false){
 if(!v||v!==contract())return
 let n=v.packed,black=v.packedBlack||0,ok=n===v.total
 let sum=black*menuFilter+(n-black)*v.rate
 cancelPacking()
 for(let a of crew())if(a.work?.type==='batch'&&a.work.id===v.id)a.work=null
 if(!n){s.stats.lost+=v.looks.length;s.stats.queue+=v.looks.length}
 if(n){
  if(typeof progressEarn==='function')progressEarn('service',n);s.cash+=sum;s.stats.sales+=sum;s.stats.served+=v.looks.length;if(typeof seasonEarn==='function')seasonEarn(n)
  let h=Math.floor(s.t/3600)%24,b=s.city.hours[h]??={visits:0,sales:0,peak:0};b.sales+=sum;b.visits+=v.looks.length
  s.stats.checks.unshift([s.t,2,sum,'Карта','Офис · '+n+' шт.'])
  s.stats.checks.length=Math.min(40,s.stats.checks.length)
  if(!offline)sound('cash')
 }
 let waste=v.total-n
 s.stats.office=(s.stats.office||0)+sum;s.stats.boxes=(s.stats.boxes||0)+n
 if(waste){
  // The missing doses were reserved up front. Reclassify them, never expense twice.
  let loss=(v.cap-(n-black))*(v.reserved/v.cap||cost(2))+(v.filter-black)*(v.filterCost/Math.max(1,v.filter)||25.2)
  s.stats.cost-=loss;s.stats.loss+=loss
 }
 let r=s.floor
 r.regular=ok?r.regular+1:0
 r.book=ok?s.day+7:s.day+14
 let result=ok?'Все '+n+' на месте. Будем иметь вас в виду.':n?'Забрали '+n+' из '+v.total+'. Остальное списали.':'Ушли без заказа. Молоко и зерно списаны.'
 if(v.opened)r.table=-1
 v.paid=sum;v.carriers=Math.ceil(n/4)
 if(ok&&manual){s.tips=(s.tips||0)+150;result+=' В банке 150 ₽ чаевых.'}
 feedback(ok,ok?'Весь офис согласился, где брать кофе. Редкий случай.':'Пришлось делить стаканы по стажу.')
 record('Офис · '+result+' Выручка '+money(sum));r.lastOffice={day:s.day,n,total:v.total,sum,result,t:s.t,pace:r.pace,manual:v.manual||0,lost:s.stats.lost-(v.prevLost||0)-(n?0:v.looks.length)}
 if(!offline)notify('Офис · '+n+'/'+v.total+' · +'+money(sum))
 releaseVisit(v)
}
function batchJob(a,drink,line){
 const v=contract()
 let slot=machineSlot(),reserved=crew().filter(a=>a.work?.type==='batch'&&a.work.id===v?.id).reduce((n,a)=>n+a.work.qty,0)
 if(!v||s.broken||propertyBusy('bar')||slot<0||v.done+reserved>=v.cap)return false
 const p=s.floor.pace
 if(drink&&(p==='hall'||p==='mix'&&v.last==='batch'))return false
 if(!drink&&line&&p==='hall'&&!jobsFor('pay'))return false
 let qty=Math.min(v.cap-v.done-reserved,2),base=(qty===2?92:69)*(s.slow?2:1)*machineDuration()
 assign(a,'batch',null,base,0);a.work.qty=qty;a.work.group=slot;a.work.id=v.id;v.last='batch';a.last=s.t
 return true
}
function finishBatch(w){
 let v=contract()
 if(!v||w.id!==v.id)return
 v.done+=w.qty;v.ready+=w.qty;s.wear+=w.qty*(s.gear.includes(2)?.0435:.087)*machineSpec().wear
}
function cancelPacking(){
 for(let a of crew())if(a.work?.type==='pack')a.work=null
}
function staffPack(v){
 if(s.floor.table<0||s.t<v.next||v.ready<=v.packed||jobsFor('pack'))return
 let a=crew().find(p=>free(p)&&!p.away&&p.job==='Мойщица')||crew().find(p=>free(p)&&p.job!=='Повар'&&(p!==s.me||s.help>s.t))
 if(!a)return
 assign(a,'pack',null,67,s.floor.table);a.work.id=v.id
}
function serviceTick(){
 let r=s.floor,v=s.visit
 // Calls are initiated by the player. Walk-ins need a successful takeaway or a past appointment.
 if(!v&&r.doors<=s.t&&s.t<80300){
  const phoned=r.outreach&&s.t>=r.outreach
  const opportunity=officeOpportunity()
  const canDropIn=!(typeof worldLearning==='function'&&worldLearning())&&opportunity?.eligible&&!opportunity.used&&s.t>=opportunity.at&&s.t<opportunity.at+2700&&r.bigOrders&&r.officeDay!==s.day&&s.rate>=3.8&&!s.broken&&available(2)
  if(phoned||canDropIn){
   if(opportunity)opportunity.used=true
   if(!r.visits)r.hour=Math.min(72000,Math.max(30600,s.t))
   let request=phoned?(r.outreachQty||20):opportunity.qty
   r.outreach=0;r.outreachQty=0;enter('office',request);v=s.visit
  }
 }
 if(!v)return
 if(v.stage==='walk'){
  v.door=clamp((s.t-v.start)/45);if(v.door>=1)connectVisit(v)
 }else if(v.stage==='ask'&&s.t>=v.due){
  if(v.type==='office'){r.regular=0;r.book=s.day+2}
  record(({office:'Ася с коллегами ушла за кофе к соседям.',fruit:'Курьер увёз ящик обратно.',promo:'Съёмочная группа уехала.'})[v.type]);releaseVisit()
 }else if(v.stage==='shoot'&&s.t>=v.due){
  s.viral=s.t+1800;record('Пост вышел. Полчаса повышенного спроса.');releaseVisit()
 }else if(v.stage==='work'){
  staffPack(v)
  if(v.pick<=s.t||s.t>=v.due)closeOrder(v)
 }else if(v.stage==='exit'&&s.t>=v.gone)s.visit=null
}
function resetFloor(){
 let r=s.floor
 r.heard=0;r.officeAt=21645;r.nextCup=0;r.sentOut=0;r.doors=0;r.calls=0;r.outreach=0;openFloor()
 if(r.visits&&!r.book)r.book=s.day+1
}
function closeFloor(){
 if(contract())closeOrder(contract())
 if(s.visit)releaseVisit()
 s.visit=null;discardFilter()
 for(let id of ['guest','party','fruit','promo'])remove(id)
}
