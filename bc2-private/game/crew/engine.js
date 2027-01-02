const dishes=[
 ['Эспрессо',170,[18,0,0,0],32],['Американо',210,[18,0,0,0],39],['Капучино',290,[18,180,0,0],71],['Латте',330,[18,260,0,0],76],['Чизкейк',340,[0,0,1,0],18],['Фреш',380,[0,0,0,3],85]
]
const goods=[['Зерно','г',1000,2100,30,'Северная обжарка'],['Молоко','мл',1000,105,5,'Белая линия'],['Чизкейк','шт.',6,960,2,'Цех 17'],['Апельсины','шт.',20,1000,8,'Рынок № 4']]
goods.push(['Чай','г',200,880,120,'Лист'],['Матча','г',100,1250,60,'Лист'],['Овощи','г',2000,850,5,'Рынок № 4'],['Яйца','шт.',20,380,14,'Ферма'],['Паста','г',2000,920,60,'Мельница'])
dishes.push(['Чай',230,[0,0,0,0,4],55],['Матча',380,[0,190,0,0,0,3],76],['Воронка',390,[22],155],['Тост с пашотом',590,[0,0,0,0,0,0,115,2],235],['Паста с овощами',740,[0,0,0,0,0,0,170,0,130],330])
const money=x=>Math.round(x).toLocaleString('ru-RU')+' ₽', time=t=>[Math.floor(t/3600)%24,Math.floor(t/60)%60].map(n=>('0'+n).slice(-2)).join(':')
const clamp=(v,l=0,h=1)=>Math.max(l,Math.min(v,h))
const human=k=>s.staff.find(a=>a.look===k),index=k=>s.staff.findIndex(a=>a.look===k)
let s,notify=()=>{},sound=()=>{},offline=false
const dayEnd=()=>typeof world24==='function'&&world24()?108000:82800
function rnd(){s.seed=(Math.imul(s.seed,1664525)+1013904223)>>>0;return s.seed/4294967296}
const pick=a=>a[Math.floor(rnd()*a.length)]
function totals(){return {sales:0,cost:0,loss:0,spent:0,wages:0,served:0,lost:0,short:0,queue:0,price:0,checks:[],ratings:0}}
function person(name,job,skill,pay,bio,look){return {name,job,skill,pay,bio,look,gender:typeof actorGender==='function'?actorGender({name,job,look}):undefined,trust:58,stress:12,until:0,work:null,history:[],lead:false}}
function fresh(seed=Date.now()>>>0){
s={v:2,seed,day:1,t:8*3600+37*60,start:true,weather:0,cash:147850,rate:4.6,prices:dishes.map(d=>d[1]),stock:[2400,9500,10,26].map((n,i)=>[{n,exp:[21,3,2,6][i]}]),staff:[person('Лера','Бариста',88,4300,'Быстро тянет запару. При гостях лучше не отчитывать.',0),person('Денис','Бариста',73,3900,'Кофемашины знает лучше мастера. Не любит открывать смену.',1),person('Галя','Мойщица',80,2700,'Знает, куда делся каждый рубль. И кто с кем спит.',2)],guests:[],tables:[0,0],seq:0,log:[],reviews:[],cases:[],next:120,debts:[],order:[],stats:totals(),reports:[],gear:[],help:0,boost:0,heat:0,ad:0,last:0,owed:18400,clues:[],promise:0,plot:0,prompt:0,trial:null,habits:{},candidate:null,search:0,wear:18,regular:0,night:false}
initFloor();s.cool=s.t+720
s.truth=pick(['owner','former','bank']);s.rare=rnd()<.23
for(let i=0;i<4;i++){arrive();let g=s.guests[i];g.born-=90-i*25;g.look=[3,5,4,6][i];if(typeof castGender==='function')g.gender=castGender(g.look);if(i===0){g.stage='drink';g.table=0;g.end=s.t+185;g.d=2;g.laptop=true;g.sit=true}if(i===1){g.stage='paid';g.d=2;g.price=290;consume(g);sell(g)}}
record('Первая смена. Владелец передал тебе ключи и рабочий телефон.')
add('pay','Лера','А нам за прошлый месяц сегодня отдадут?',0)
return s}
function record(text){s.log.unshift({text,day:s.day,t:s.t});s.log.length=Math.min(120,s.log.length)}
function note(a,text){if(typeof castSpeech==='function')text=castSpeech(text,a);a.history.unshift('День '+s.day+' · '+text);a.history.length=Math.min(a.history.length,12);record(a.name+' · '+text)}
function add(id,who,msg,actor=-1,deadline=0){
 if(s.cases.some(c=>c.id===id))return
 if(actor>=0&&typeof castSpeech==='function'&&s.staff[actor]?.name===who)msg=castSpeech(msg,s.staff[actor]);
 s.cases[deadline?"unshift":"push"]({id,who,msg,actor,deadline,day:s.day,t:s.t});record(who+' · '+msg);if(!offline&&!s.start)sound('ping')
}
function remove(id){s.cases=s.cases.filter(c=>c.id!==id)}
function amount(i){return s.stock[i].reduce((n,x)=>n+x.n,0)}
function available(i){return inMenu(i)&&dishes[i][2].every((n,j)=>amount(j)>=n)}
function cost(i){return dishes[i][2].reduce((v,n,j)=>v+n*(s.stock[j][0]?.unit??shopCost(j)/goods[j][2]),0)}
function consume(g){let total=dishes[g.d][2].reduce((v,n,i)=>v+(n?drawLot(i,n,g):0),0);s.stats.cost+=total;return total}
function sell(g){beforeSale(g);const u=s.city;let h=Math.floor(s.t/3600)%24,b=u.hours[h]??={visits:0,sales:0,peak:0};b.sales+=g.price;s.cash+=g.price;s.stats.sales+=g.price
s.stats.checks.unshift([s.t,g.d,g.price,rnd()<.23?'Наличные':'Карта',g.filter?'Фильтр':null]);s.stats.checks.length=Math.min(40,s.stats.checks.length);if(!offline)sound('cash')}
function spend(n,why){if(!Number.isFinite(n)||n<0)return false;if(n>s.cash){notify('Не хватает '+money(n-s.cash));return false}s.cash-=n;s.stats.spent+=n;record(why+' · −'+money(n));return true}
function feedback(positive,reason,stars=null){
 // Graded outcomes: a good drink with a short delay is a three- or four-star
 // experience, not the same as an unresolved complaint. Walkaways are less
 // likely to post, but still cost footfall, sales, and reputation.
 const walkaway=reason.startsWith('Забежать за кофе')||reason.startsWith('На улице очередь')||reason.startsWith('В очереди на улице')
 const score=clamp(stars??(positive?5:walkaway?2:1.5),1,5),r=s.city.reputation??={quality:clamp((s.rate-1)/4,0,1)}
 const strength=positive?.028:walkaway?.004:score>=3?.014:.025
 r.quality+=((score-1)/4-r.quality)*strength
 s.rate=clamp(s.rate+clamp((1+4*r.quality-s.rate)*.06,-.065,.035),1,5)
 r.positive=(r.positive||0)+Number(positive);r.negative=(r.negative||0)+Number(!positive);r.walkaways=(r.walkaways||0)+Number(walkaway)
 if(rnd()<(positive?.10:walkaway?.035:score>=3?.10:.22)){s.reviews.unshift({day:s.day,stars:Math.round(score),text:reason});s.reviews.length=Math.min(24,s.reviews.length);if(!offline&&!s.city.rush?.episode)notify('Новый отзыв · '+s.reviews[0].stars+' ★')}
}
function arrive(rushing=false,ticket=null){
 if(s.floor.doors>s.t||s.city.opening||s.city.failed)return
 let h=(s.t/3600)%24;let options=[0,1,1,2,2,2,2,3,3,4,5,6,7,8,9,9,10,10].filter(i=>available(i)&&rnd()<clamp(1.05-(priceNow(i)/dishes[i][1]-1)*.86,.05,1))
 if(!rushing&&waiting().length>=(typeof worldQueueCap==='function'?worldQueueCap():7)){s.stats.lost++;s.stats.queue++;return}
 const filterOnly=!options.length&&s.floor.filter.n>0
 if(filterOnly)options.push(1)
 if(!options.length){s.stats.lost++;s.stats[dishes.some((d,i)=>available(i))?'price':'short']++;return}
 if(!available(2)&&s.city.enabled[2]!==false&&!filterOnly&&options.some(i=>i<4)&&rnd()<.44){s.stats.lost++;s.stats.short++;return}
 let regular=!s.start&&!filterOnly&&s.city.marks.known!==2&&rnd()<(s.floor.format==='local'?.09:.035)
 if(regular){s.regular=s.day;s.city.marks.known=(s.city.marks.known||0)+1}
 let g={id:++s.seq,d:regular&&options.includes(1)?1:pick(options),look:regular?7:pick([3,4,5,6,8,9]),born:s.t,stage:'queue',table:-1,patience:Math.floor((h<10?275:395)+rnd()*290),sit:regular||rnd()<(h<10?.22:.6),laptop:h>10&&h<17,regular}
 if(!s.start){guestIntro(g);if(typeof socialOnArrival==='function')socialOnArrival(g)}
 g.flexible=rnd()<.33||g.flexible
 if(s.floor.format==='take')g.sit=false
 if(s.floor.format==='local'&&g.id%4===0)g.sit=true
 if(filterOnly){g.sit=false;g.onlyFilter=true}
 if(!s.start&&!g.regular&&!g.socialContact&&(s.guests.some(q=>q.look===g.look)||human(g.look)))g.look=pick([3,4,5,6,8,9,11,12,13,14].filter(j=>!human(j)&&!s.guests.some(q=>q.look===j)))??g.look
 if(g.wantsSeat&&(firstTable()===-1||s.floor.format==='take')){
  record(g.memberName+' · «Мне обещали стол у розетки».');visitMemory(g,false);s.stats.lost++;s.stats.queue++;return
 }
 if(g.sit&&firstTable()===-1){
  if(g.laptop&&!g.regular&&(s.floor.table>=0||s.floor.fastTable>=0)){s.stats.lost++;s.stats.queue++;record('Гость с ноутбуком: все столы заняты. Визит отменён.');return}
  g.sit=false
 }
 if(s.city.dishes>=6&&g.sit){g.sit=false;g.paper=true}
 if(!s.start){
  let h=Math.floor(s.t/3600)%24,u=s.city,b=u.hours[h]??={visits:0,sales:0,peak:0}
  b.visits++;u.dirt=Math.min(100,u.dirt+(s.weather===1?.59:.31))
 }
 if(ticket){if(!g.regular&&g.member==null&&!g.socialContact)g.look=ticket.look;g.born=ticket.born;g.patience+=Math.min(180,Math.max(0,s.t-ticket.born)*.45)+(ticket.intro?350:0)}
 if(typeof actorGender==='function')g.gender=g.member!=null?knownGuests[g.member].gender:g.socialContact?actorGender(g):castGender(g.look);s.guests.push(g);if(g.careerComment&&typeof socialEmit==='function'&&!offline){const ref=socialRef(g,'guest');socialEmit('solo',[ref],[{actor:ref,text:pick(['Слушайте, у вас тут стало совсем по-другому. А я ещё помню первый день.','Вот это вы выросли. Теперь только цены, пожалуйста, не поднимайте.','Я ещё помню, как у вас всё через жопу было. Сейчас куда лучше.'])}])}return g
}
function reputationFactor(){
 return clamp(.085+.915*Math.pow((s.rate-1)/3.6,1.8),.085,1.16)
}
function priceFactor(){
 let sum=0,n=0
 for(let i=0;i<4;i++)if(s.city.enabled[i]!==false){let w=[1,2,4,3][i];sum+=w*s.prices[i]/dishes[i][1];n+=w}
 return n?clamp(Math.exp((1-sum/n)*1.32),.15,1.35):.86
}
function demand(){let h=Math.floor(s.t/3600)%24,weekend=[0,6].includes(new Date(Date.UTC(2026,6,2+s.day)).getUTCDay())
 let base=(weekend?[2,5,9,13,22,25,30,30,25,22,18,23,26,23,19,12,8]:[4,14,32,37,23,14,22,27,19,13,16,24,31,23,15,10,5])[clamp(h-6,0,16)]
 if(typeof worldDemandBase==='function')base=worldDemandBase(h,base)
 const format=s.floor.format==='take'?(h<11||h>=17?1.32:.76):s.floor.format==='local'?(h<10?.76:1.10):1
 return (typeof progressDemandFactor==='function'?progressDemandFactor():1)*(typeof progressSkill==='function'?1+progressSkill('brand')*.02:1)*(typeof longDemand==='function'?longDemand():1)*(typeof socialDemandFactor==='function'?socialDemandFactor(h):1)*depthDemand(h)*Object.values(cityDemand(h)).reduce((v,x)=>v*x,1)*base*format*reputationFactor()*priceFactor()*[1,.76,1.08][s.weather]*(s.ad>s.t?1.8:1)*(s.gear.includes(1)?1.12:1)*(s.gear.includes(3)?1.07:1)*(s.viral>s.t?2:1)}
function exit(g,bad=false){if(g.stage==='exit')return
 missedReceipt(g);if(bad||g.stage==='angry')visitMemory(g,false);unbindGuest(g);if(bad){s.stats.lost++;s.stats.queue++;feedback(false,'Забежать за кофе по пути на работу — казалось бы. Чуть не пришлось тут и работать.')}g.stage='exit';g.end=s.t+17}
function finish(g){
 if(g.socialIssueId&&has('social:'+g.socialIssueId)){g.end=s.t+15;return}
 if(cityComplaint(g))return
 if(!g.servedCounted){s.stats.served++;g.servedCounted=true}if(typeof progressEarn==='function'&&!g.careerCounted){g.careerCounted=true;progressEarn('service',1)}if(typeof seasonEarn==='function'&&!g.seasonCounted&&(g.d<4||[5,6,7,8].includes(g.d)||g.filter)){seasonEarn(1);g.seasonCounted=true}if(g.bulk){g.stage='exit';g.end=s.t+2;return}
 const late=s.t-g.born>g.patience
 if(late&&rnd()<(s.t-g.born>g.patience+180?.56:.13)&&!s.cases.some(c=>c.id==='late')){g.stage='angry';g.end=s.t+235;bindGuest('late','Гость у выдачи','Я уже опаздываю. Можно хотя бы деньги вернуть?',g,g.end);return}
 visitMemory(g,!late)
 feedback(!late,late?'Кофе отличный, но ждать пришлось дольше, чем хотелось.':pick(['Уже помнят, что мне без сахара.','У окна есть розетка. Кофе тоже есть.','С утра тут спасают людей.']),late?clamp(s.t-g.born>g.patience+240?2:4-Math.floor(Math.max(0,s.t-g.born-g.patience)/120),2,4):5)
 seat(g)
}
function seat(g){let k=firstTable();if(g.sit&&k>=0){g.table=k;furnitureWear(k);g.stage='drink';g.end=s.t+(g.laptop?2900:480)+rnd()*670+(s.floor.format==='local'?420:0)+(catalogItem(seatInfo(k)).kind==='sofa'?600:0)+(typeof longGuestStay==='function'?longGuestStay(g):0)}else {
 s.floor.sentOut=(s.floor.sentOut||0)+1
 exit(g)
 }}
function free(a){return a&&!s.city.failed&&a.rushAbsentDay!==s.day&&a.until<=s.t&&!a.work&&!a.away&&depthShiftAllowed(a)}
function assign(a,type,g,base,target){
 const speed=(typeof worldWorkerIndex==='function'?worldWorkerIndex():1)*workflowFactor(type)*depthWorkerSpeed(a)*(typeof progressSkill==='function'?1+progressSkill('team')*.02:1)*(typeof longSpeed==='function'?longSpeed():1)*(.48+a.skill/140)*(1-a.stress*.004)*(a.fast>s.t?1.25:1)*(a.trait==='Сова'&&s.t<32400?.88:1)*(a.trait==='Перфекционист'? .96:1)*(offline?.88:1)*(a===s.me&&typeof reliefPresent==='function'&&!reliefPresent().length?.85:1)
 a.work={type,id:g?.id||0,start:s.t,end:s.t+Math.ceil(base/speed),target}
 if(g)g.stage=type
}
function jobs(){
 if(s.city.powerUntil>s.t)return
 let workers=s.staff.filter(a=>a.job==='Бариста')
 if((!offline&&s.help>s.t)||s.me?.work){workers.push(s.me??=person('Ты','Управляющий',78,0,'',10))}
 for(let a of [...s.staff,...(s.me?[s.me]:[])]){
 let w=a.work;if(!w||w.end>s.t)continue
 a.work=null;let g=s.guests.find(q=>q.id===w.id)
 if(cityWork(a,w)){if(typeof progressStaffEarn==='function'){progressStaffEarn(a);if(a===s.me)progressEarn('manual',3)}continue}
 if(w.type==='pack'){
  let v=contract()
  if(v?.id===w.id&&s.floor.table===w.target&&packing(v,true)){
   a.completed=(a.completed||0)+1;if(typeof progressStaffEarn==='function')progressStaffEarn(a)
   a.stress+=.46
  }
  continue
 }
 if(w.type==='batch'&&s.broken){a.work={...w,end:s.t+10};continue}
 if(w.type==='batch'){finishBatch(w);a.stress=clamp(a.stress+.86,0,99);a.completed=(a.completed||0)+w.qty;if(typeof progressStaffEarn==='function')progressStaffEarn(a,w.qty);continue}
 if(!g)continue
 if(w.type==='brew'&&s.broken&&g.d<4){g.stage='paid';continue}
 if(w.type==='pay'){
 if(!available(g.d)||g.onlyFilter){
  if(s.floor.filter.n&&wantsFilter(g)){g.stage='queue';sellFilter(g);continue}
  exit(g,true);continue}
 consume(g);sell(g);onPayment(g,a);a.checks=(a.checks||0)+1;g.stage='paid'
 }else if(w.type==='brew'||w.type==='cook'){
 if(!g.issue&&!g.bulk)g.mistake=rnd()<clamp(.004+Math.max(0,70-a.skill)/850+Math.max(0,a.stress-45)*.00075+(offline?.012:0)+(a.trait==='На нервах'?.02:0),0,.14)
 g.stage='pickup';g.end=s.t+16;s.wear+=g.d<=3?(s.gear.includes(2)?.0435:.087)*machineSpec().wear:0}
 a.stress=clamp(a.stress+(s.habits.rotate?.33:.48),0,99);a.completed=(a.completed||0)+1;if(typeof progressStaffEarn==='function'){progressStaffEarn(a);if(a===s.me)progressEarn('manual',2)}
 }
 cityKitchen();housekeeping()
 const want=s.guests.some(g=>g.stage==='paid')||contract()?'brew':'pay'
 let bar=workers.filter(a=>free(a)&&(a!==s.me||s.help>s.t))
 .sort((a,b)=>Number(b.role===want)-Number(a.role===want)||(a.last||0)-(b.last||0))
 for(let a of bar){
 const eligible=g=>g.stage==='paid'&&g.d<9&&(g.d<=3?(!s.broken&&!propertyBusy('bar')&&machineSlot()>=0):!crew().some(b=>b.work?.type==='brew'&&guestBy(b.work.id)?.d>=4))
 const drink=s.guests.find(g=>g.priority&&eligible(g))||s.guests.find(eligible),q=s.guests.find(g=>g.priority&&g.stage==='queue'&&s.t-g.born>=30)||s.guests.find(g=>g.stage==='queue'&&s.t-g.born>=30)
 const reserveCash=(a.role==='pay'||s.habits.assign&&a.look===1)&&q&&(bar.length>1||a===s.me)&&!jobsFor('pay')
 if(a.role==='brew'&&!drink&&!contract()&&q&&bar.some(other=>other!==a&&free(other)&&other.role!=='brew'))continue
 if(!reserveCash&&batchJob(a,drink,q))continue
 if(drink&&!reserveCash){
 if(contract())contract().last='hall'
 let group=drink.d<=3?machineSlot():-1;assign(a,'brew',drink,dishes[drink.d][3]*(s.slow&&drink.d<4?2:1)*(drink.d<=3?machineDuration():1),0);a.work.group=group;a.last=s.t
 }else if(q&&!(s.city.noTill===a.look&&s.city.until>s.t&&workers.length>1)&&!workers.some(x=>x.work?.type==='pay')){
 q.price=priceNow(q.d);assign(a,'pay',q,23,1);a.last=s.t
 }}
 let k=s.tables.findIndex((v,i)=>v&&s.t-v>55&&!crew().some(a=>a.work?.type==='clean'&&a.work.target===i))
 let a=s.staff.find(a=>a.job==='Мойщица'&&free(a))||s.staff.find(a=>free(a)&&a.job==='Бариста'&&s.t-s.tables[k]>200)
 if(k>=0&&a)assign(a,'clean',null,75,k)
}
function trigger(){
 let m=s.t/60
 if(typeof worldLearning==='function'&&worldLearning())return
 if(!s.low&&(amount(1)<2100||amount(0)<300)){s.low=true;record('Хватит меньше чем на 12 больших молочных напитков.');if(!offline)notify('Заканчивается '+(amount(0)<300?'зерно':'молоко')+' · склад → докупить сейчас')}
 if(!s.habits.clash&&human(1)?.checks>=2&&human(0)?.completed&&human(1).until<=s.t&&human(0).until<=s.t&&coffeeLine().length>=2){
 s.habits.clash=true
 add('clash','Денис','Лера попросила, чтобы я больше не принимал заказы. Скажешь ей сам?',index(1))}
 if(s.fixNext&&s.day>=s.fixNext&&m>=480){
 s.fixNext=0
 if(human(1)&&human(0))add('rule','Лера',s.habits.assign?'Вчера за кассу отвечал Денис. Касса сошлась. Чаевые нет.':'Мы поменялись посреди смены. У нас теперь две кассы. Одна в кармане фартука.',index(0))}
 if(s.day>=3&&human(0)&&human(0).trust<38&&!s.habits.quit){s.habits.quit=1;add('quit','Лера','Мне предлагают открывать точку на соседней улице. Дай пять минут поговорить.',index(0))}
 if(s.day>=3&&human(0)&&human(0).trust>74&&!s.habits.friend){s.habits.friend=1;add('friend','Лера','Мой знакомый обжарщик ищет одну кофейню в районе. Познакомить?',index(0))}
 if(s.day>=3&&s.roman&&!s.habits.after){s.habits.after=1;add('after','Роман','Завтра я заберу из кофейни кофемолку. Она, вообще-то, моя.')}
 if(s.grinderDay&&s.day>=s.grinderDay){s.grinderDay=0;s.slow=true;add('mill','За стойкой','Роман забрал кофемолку. Приходится молоть вручную.')}
 if((s.clues.length||s.promise||s.paidByUs||s.stats.served>=4)&&!s.habits.call&&m>=420){s.habits.call=1;add('call','Роман · бывший управляющий','Если он сказал, что я сам ушёл, перезвони.')}
 if(s.promise&&s.day>=s.promise&&s.owed){s.promise=0;let a=s.staff.find(a=>a.look===0);if(a){a.trust-=23;note(a,'Деньги вчера так и не пришли.')}add('pay',a?'Лера':'Сообщение Леры','Вчера ты сказал «точно». Сегодня какое слово?',index(0))}
 if(s.plot&&s.plot<=s.day&&m>415){s.plot=0;add('audit','Вера · бухгалтер','Подняла ведомость. Есть новости про те 18 400.')}
 if(s.search&&s.t>=s.search){s.search=0;candidateArrives()}
 if(s.trial?.end<=s.t){let a=s.staff.find(a=>a.temp);if(a&&!a.work&&!(a.job==='Повар'&&s.guests.some(q=>q.d>=9&&['paid','pay'].includes(q.stage)))){a.away=true;s.trial=null;add('offer','Пробная смена',a.name+' на смене уже пять часов. Оставляем?')}}
 if(s.wear>86&&(contract()?.cap>contract()?.done||coffeeLine().some(g=>['paid','brew'].includes(g.stage)&&g.d<4))&&!s.broken&&rnd()<.025){s.broken=true;add('repair','За стойкой','Машина встала. Кофе ждут. Фильтр ещё можно заварить.')}
 if(!s.city.opening&&s.day===2&&m>=510&&human(2)&&!s.habits.key){s.habits.key=1;add('key','Галя','Когда открывала, кофемашина уже горячая была.',index(2))}
 if(s.keyDay&&s.day>=s.keyDay){s.keyDay=0;add('tape','Ночная запись',s.rare&&human(1)?'Денис в три ночи тренирует латте-арт.':'Ночью никого. На дисплее машины мигает AUTO.')}
 if(s.cool>s.t||s.cases.filter(c=>c.deadline||c.actor>=0).length>=4)return
 s.cool=s.t+1050
 let busy=waiting().length
 let a=pick(s.staff.filter(a=>!a.away&&!a.until&&!a.temp&&!a.lead&&!a.pending&&depthShiftAllowed(a)))
 if(a&&rnd()<clamp(.14+(a.stress+50-a.trust)/175+busy*.035+(s.owed?.09:0)+(a.trait==='Любит перекур'?.13:a.trait==='Железные нервы'?-.08:a.look===1?.06:0),.04,.69))distract(a.look)
 else if(rnd()<.42){
 const g=s.guests.find(g=>g.stage==='drink'&&g.laptop&&s.t-g.born>=650&&g.end-s.t>250&&!g.asked)
 const options=[]
 if(g&&firstTable()===-1&&waiting().some(q=>q.sit))options.push('guest')
 if(amount(2)<6&&s.t<75600)options.push('cake')
 if(human(1)?.completed>=24&&human(1).until<=s.t)options.push('raise')
 if(!s.visit&&s.t<79200&&s.floor.doors<=s.t){
 if(amount(3)<12)options.push('fruit')
 if(s.rate>=4.4&&s.stats.served>=10&&s.t>=36000)options.push('promo')
 }
 let type=pick(options.filter(k=>!s.habits[k]))
 if(type){
 s.habits[type]=1
 if(type==='guest'){g.asked=true;bindGuest('guest','Гость · стол '+(g.table+1),'Смотрю, у вас все столы заняты. У меня созвон ещё на десять минут. Можно?',g,g.end)}
 if(type==='cake')add('cake','Цех 17 · сообщение','Есть партия с коротким сроком. Шесть штук за 540 ₽, заберёте?')
 if(type==='raise')add('raise','Денис','Посмотри, сколько у меня заказов. Давай про ставку.',index(1))
 if(type==='fruit'||type==='promo')enter(type)
 }
 }}
function distract(look){
 let i=index(look),a=s.staff[i];if(!a||a.until>s.t||a.untilNext>s.t)return
 if(a.away||a.temp)return
 if(a.work){a.pending=true;return}
 a.untilNext=s.t+5700;let phone=a.job==='Мойщица'||rnd()<.35,id='off'+look
 if(s.staff.some(b=>free(b)&&b.lead&&b!==a)&&rnd()<.28){record('Старший сам вернул '+a.name+' на место.');return}
 a.until=s.t+610;a.reason=phone?'В телефоне':'На перекуре';a.private=rnd()<.27
 add(id,a.name,phone?'Говорит по телефону прямо за работой.':'Вышел курить. Смену не предупредил.',i,a.until)
}
function settle(){
 if(s.night||s.city.opening||s.city.failed)return
 if(typeof rushClose==='function')rushClose();if(typeof firstShiftClose==='function')firstShiftClose();closeFloor();s.night=true
 // At closing, conversations linked to departing actors must not survive as orphaned tasks.
 if(typeof socialFinish==='function'&&s.city.social)for(let c of [...s.cases])if(c.kind==='social'&&c.guest){let event=socialEvent(c.socialId);if(event?.issue&&!event.result)socialFinish(event,'ignore')}
 s.cases=s.cases.filter(c=>!c.guest&&!c.visit)
 for(let g of s.guests){if(['paid','brew','pickup','angry'].includes(g.stage)){s.cash-=g.price;s.stats.sales-=g.price;s.stats.lost++;s.stats.queue++}}
 s.guests=[];remove('late');s.help=0;s.me=null;s.tips=0
 for(let a of s.staff){a.work=null;a.until=0;a.pending=false;remove('off'+a.look)}
 if(typeof reliefClose==='function')reliefClose();if(typeof castEnsure==='function')castEnsure();let wages=s.staff.reduce((v,a)=>v+(a.temp?0:depthShiftPay(a)-(a.fine===s.day?400:0)),s.city.departed||0);s.city.departed=0;s.stats.wages=wages
 if(wages)s.debts.push({day:Math.ceil(s.day/15)*15,n:wages,label:'Команда'})
 cityClose();s.cash-=place().rent;s.stats.spent+=place().rent
 s.reports.unshift({...s.stats,day:s.day});s.reports.length=Math.min(30,s.reports.length)
 s.t=dayEnd();record('Суточный отчёт закрыт. Аренда и коммунальные · −'+money(place().rent))
}
function morning(){
 if(!s.night)return
 s.day++;s.t=21600;resetFloor();s.start=false;s.night=false;s.weather=Math.floor(rnd()*3);s.stats=totals();s.heat=0;s.low=false;s.cool=s.t+900;s.viral=0;s.ad=0;s.boost=0;s.tables=s.tables.map(()=>0)
 for(let i=0;i<goods.length;i++){let spoiled=s.stock[i].filter(l=>l.exp<=s.day).reduce((n,l)=>n+l.n,0)
 if(spoiled){s.stats.loss+=s.stock[i].filter(l=>l.exp<=s.day).reduce((n,l)=>n+l.n*(l.unit??goods[i][3]/goods[i][2]),0);record('Списание · '+goods[i][0]+' '+spoiled+' '+goods[i][1])}
 s.stock[i]=s.stock[i].filter(l=>l.exp>s.day)}
 for(let a of s.staff){a.stress=Math.max(0,a.stress-45);a.fast=0;a.last=0;a.untilNext=0}
 if(s.search)s.search=s.t+900
 if(s.trial)s.trial.end=s.t+Math.max(300,s.trial.end-dayEnd())
 for(let c of s.cases)c.deadline=0
 receiveOrder()
 for(let d of s.debts)if(!d.hold&&d.day<=s.day&&d.n<=s.cash){s.cash-=d.n;s.stats.spent+=d.n;record('Оплачено · '+d.label+' '+money(d.n));d.n=0}
 s.debts=s.debts.filter(d=>d.n)
 if(!s.debts.some(d=>d.day<s.day))remove('arrears');else add('arrears','Бухгалтер','На счёте не хватает на просроченные платежи.')
 cityMorning()
 if(typeof reliefPresent==='function'?!reliefPresent().length:!s.staff.some(a=>a.job==='Бариста'&&!a.away)){s.help=(dayEnd()-1);s.floor.post='bar'}
 if(s.day%3===0)for(let k of ['guest','party','promo','cake','fruit'])delete s.habits[k]
 if(s.staff.length<5&&s.day%7===0&&!s.candidate&&!s.trial&&!s.search&&!(s.day<s.nextSearch))s.search=s.t+1500
 if(!s.gear.includes(3)&&(s.day%4===0||s.rare&&!s.habits.rare&&s.day===2)){s.habits.rare=1;add('rare','Мастерская','Закрывается соседний бар. Отдают пару авторских светильников.')}
}
function step(){
 if(s.start||s.night||s.city.opening||s.city.failed)return
 s.t+=5
 if(s.t>=dayEnd()){settle();if(typeof world24==='function'&&world24())morning();return}
 if(s.city.rules.length&&s.t%15===0)runHouseRules()
 if(s.floor.doors<=s.t&&(!offline||s.staff.some(a=>a.job==='Бариста'&&!a.away&&depthShiftAllowed(a)))&&rnd()<demand()*5/3600)arrive()
 for(let g of s.guests){
 if(g.stage==='queue'&&s.t-g.born>g.patience)exit(g,true)
 else if(g.stage==='drink'&&s.t>=g.end){s.tables[g.table]=s.t;exit(g)}
 else if(g.stage==='pickup'&&s.t>=g.end)finish(g)
 else if(g.stage==='angry'&&s.t>=g.end){unbindGuest(g);feedback(false,'Даже не подошли.');exit(g)}
 }
 s.guests=s.guests.filter(g=>g.stage!=='exit'||g.end>s.t)
 for(let a of s.staff){if(a.pending&&!a.work){a.pending=false;distract(a.look)}
 if(a.until&&a.until<=s.t){let missed=has('off'+a.look);remove('off'+a.look);a.until=0;delete a.socialBreak;if(missed){note(a,'Снова на работе без разговора.');a.trust-=2}else note(a,'Снова на работе.')}
 if(!a.work)a.stress=Math.max(0,a.stress-.012)}
 if(typeof worldTick==='function')worldTick();if(typeof firstShiftTick==='function')firstShiftTick();if(typeof rushTick==='function')rushTick();cityTick();if(typeof reliefTick==='function')reliefTick();filterStep();jobs();serviceTick();lifeTick();guestLifeTick();if(typeof socialTick==='function')socialTick()
 if(s.t%30===0){trigger();if(typeof longTick==='function')longTick()}
}
function run(seconds,away=false){
 offline=away;let ticks=Math.floor(seconds/5)
 while(ticks-->0&&!s.start&&!s.city.opening&&!s.city.failed){
 if(s.night){if(typeof world24==='function'&&world24()){morning();continue}if(!away)break;let need=Math.ceil((86400-s.t)/5);let n=Math.min(need,ticks+1);s.t+=5*n;ticks-=n-1;if(s.t>=86400)morning();continue}
 step();if(!away&&typeof world24==='function'&&s.city.world?.slow&&typeof speed!=='undefined'&&speed>1)break}
 offline=false
}
