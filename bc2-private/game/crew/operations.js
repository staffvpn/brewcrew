
function cityComplaint(g){
 if(g.bulk||g.filter||g.issue||g.onlyFilter||s.cases.some(c=>c.id==='redo'))return false
 let u=s.city,reason=''
 if(g.alt){
  if(rnd()<.48){record('«Что за молоко? Вот это оставьте».');u.local=Math.min(22,u.local+1)}
  else reason='Молоко другое. Я за этим вкусом полгода хожу, а сегодня у меня дома такой же.'
 }
 if(!reason&&(u.dirt>58||u.works>s.t||estate()?.repairs.length)&&rnd()<.22)reason='Пыль на столе. Я уже написал дату, чтобы вы знали, когда я был.'
 if(!reason&&g.mistake)reason=g.d===9?'Пашот опять вкрутую. У вас на кухне таймер или календарь?':g.d===10?'Паста холодная. Шеф вообще пробовал?':'Похоже, я получил чужой заказ. Хотя имя на стакане красивое.'
 if(!reason&&g.sit&&rnd()<Math.max(0,-appeal()+u.decay*.0006))reason='Цены как в центре, а со стула торчит шуруп. Он входит в стоимость?'
 if(!reason)return false
 g.issue=true;g.stage='angry';g.end=s.t+290
 bindGuest('redo',knownGuests[g.member]?.name||'Гость у стойки',reason,g,g.end);return true
}
function tellCity(c,say){
 let g=guestBy(c.guest),u=s.city
 if(c.id==='redo'&&g){
  say('Переделать за счёт кофейни','Гость остался. Второй заказ встал первым, за дверью уже смотрят на часы.',()=>{
   if(!available(g.d)){notify('Продуктов на замену нет');return false}
   consume(g);g.stage='paid';g.priority=true;g.greeted=true;g.patience+=Math.max(360,s.t-g.born);g.mistake=false
   for(let q of waiting())if(q!==g)q.patience-=28
  },'Ещё одна порция сырья, без повторного списания денег.')
  say('Вернуть '+money(g.price),'Кофе остался здесь. Деньги ушли.',()=>{s.cash-=g.price;s.stats.sales-=g.price;visitMemory(g,true);exit(g)})
  say('«Других жалоб не было»','«Пришлите мне список остальных, я с ними свяжусь».',()=>{feedback(false,'Отказались даже посмотреть заказ.');exit(g)})
 }else if(c.id==='leak'){
  say('Вызвать сантехника · 4 200 ₽','Воду перекрыли локально. Подача на бар работает.',()=>{if(!spend(4200,'Ремонт трубы'))return false;u.leak=0;u.repair=0;u.dirt=Math.min(65,u.dirt)})
  say('Закрыть вход и затянуть муфту','На четверть часа закрылись. Течь остановили, но соединение временное.',()=>{s.floor.doors=s.t+900;u.leak=0;u.repair=1})
  say('Подставить гастроёмкость','Бар работает. До края осталось примерно двадцать минут.',()=>{u.leak=s.t+1200;u.repair=2})
 }else if(c.id==='supplier'){
  say('Попросить сверку и закрыть расхождения','Прислали документы. Платить теперь по факту.',()=>{for(let x of u.slips.filter(x=>!x.resolved))resolveSlip(x.id,false)})
  say('Согласиться со счётом','Бухгалтер провела все суммы из писем. Склад больше от этого не стал.',()=>{for(let x of u.slips.filter(x=>!x.resolved))resolveSlip(x.id,true)})
 }else if(c.id==='waiters'){
  let a=s.staff[c.actor]
  if(!a)return
  say('«Сядь на десять минут. Я встану»','На десять минут у тебя новая должность. Ставка пока старая.',()=>{a.until=s.t+600;a.reason='Перерыв';a.stress-=25;a.trust+=7;s.help=s.t+600})
  say('Снять с выдачи до конца часа','Объяснять гостям будет коллега. У кофе появилась возможность остыть.',()=>{a.role='brew';a.trust-=3;a.stress-=9;u.noTill=a.look;u.until=s.t+3600})
  say('Разобрать при всех','Формулировки подействовали. В рабочем чате почему-то стало тихо.',()=>{a.trust-=15;a.stress+=10;a.fast=s.t+600})
 }
}
function startLeak(){
 let u=s.city;if(u.leak||has('leak')||s.night||u.opening)return
 u.leak=s.t+540
 add('leak','Под раковиной','Потекло соединение. Вода уже на полу, до удлинителя меньше метра.',-1,u.leak)
}
function cityTick(){
 let u=s.city;estateTick()
 if(u.leak&&s.t>=u.leak){
  if(u.repair===2){u.repair=1;u.leak=0;startLeak()}
  else{remove('leak');u.leak=0;u.dirt=85;s.floor.doors=s.t+1800
   s.debts.push({day:s.day+3,n:9400,label:'Аварийная служба'});record('Подтопление. Вход перекрыт на полчаса, вызов на 9 400 ₽.')}
 }
 if(s.t%60!==0)return
 let h=Math.floor(s.t/3600)%24,b=u.hours[h]??={visits:0,sales:0,peak:0}
 b.peak=Math.max(b.peak,waiting().length)
 if(u.works&&u.works<=s.t){u.works=0;u.decay=0;u.dirt=Math.min(100,u.dirt+24);record('Мастера уехали. Пыль осталась.')}
 if(u.repair===1&&u.washed>=6&&rnd()<.0009)startLeak()
 if(u.dishes>=3&&u.washed>35&&!u.repair&&s.wear>65&&rnd()<.0025)startLeak()
 if(s.t%3600===0&&estate()?.hidden&&waiting().length>0&&rnd()<.06){let p=estate();if(p.hidden.toLowerCase().includes('сифон')){startLeak();p.hidden=null;p.rev++}else if(!s.broken&&machineJobs().length){s.broken=true;add('repair','За стойкой','Машина погасла под нагрузкой. Электрик нашёл старую проводку.');p.hidden=null;p.rev++}}
 if(s.t%600===0){
  let a=s.staff.find(a=>!a.lead&&!a.temp&&!a.away&&a.job==='Бариста'&&a.stress>47&&a.until<=s.t&&!a.work)
  if(a&&waiting().length>=2&&!has('waiters')&&a.conflict!==s.day&&rnd()<(a.trait==='Вспыльчивый'?.55:.24)){
   a.conflict=s.day;add('waiters',a.name,'При гостях: «Убери эту херню с выдачи». Гости решили, что это про них.',s.staff.indexOf(a),s.t+540)
  }
  if(u.dirt>72)u.decay+=.055
 }
 if(has('waiters')?.deadline<=s.t){remove('waiters');feedback(false,'При нас выясняли, кто здесь на хер не нужен. Выяснили.')}
 if(s.t>=77400&&u.auto&&!s.order.length&&u.autoDay!==s.day){
  u.autoDay=s.day;let err=sendOrder(fillCart(),true)
  if(err)record('Автозаказ · '+err)
 }
}
function cityWork(a,w){
 let u=s.city
 if(w.type==='wash'){let n=Math.min(u.dishes,w.qty);u.dishes-=n;u.washed+=n;a.completed=(a.completed||0)+1;return true}
 if(w.type==='sweep'){u.dirt=Math.max(0,u.dirt-52);a.completed=(a.completed||0)+1;return true}
 if(w.type==='clean'){u.dishes++;s.tables[w.target]=0;a.completed=(a.completed||0)+1;return true}
 return false
}
function doHousework(a,type){
 let u=s.city
 if(!free(a)||s.night||jobsFor(type))return false
 if(type==='wash'&&u.dishes){assign(a,'wash',null,u.sink?69:113,0);a.work.qty=Math.min(u.dishes,u.sink?6:2)}
 else if(type==='sweep'&&u.dirt>0)assign(a,'sweep',null,110,0)
 else return false
 if(a.job==='Бариста'){a.stress+=u.sink?1:4;if(!u.sink&&a.grumble!==s.day){a.grumble=s.day;note(a,'Два года обучения на бариста. Сегодня тру кружку с третьего раза.')}}return true
}
function housekeeping(){
 let u=s.city,maid=s.staff.find(a=>a.job==='Мойщица'&&free(a))
 if(u.dishes>=(u.sink?3:2)){
  let a=maid||s.staff.find(b=>b.job==='Бариста'&&free(b)&&(u.dishes>=5||!waiting().length))||(!offline&&s.help>s.t&&free(s.me)&&!waiting().length&&!s.guests.some(g=>g.stage==='paid')?s.me:null)
  if(a)doHousework(a,'wash')
 }
 if(maid&&free(maid)&&u.dirt>42)doHousework(maid,'sweep');else if(!maid&&!offline&&s.help>s.t&&free(s.me)&&!waiting().length&&!s.guests.some(g=>g.stage==='paid')&&u.dirt>55)doHousework(s.me,'sweep')
}
function cityKitchen(){
 let cook=s.staff.find(a=>a.job==='Повар'&&free(a))
 if(!cook||jobsFor('cook'))return
 let g=s.guests.find(q=>q.stage==='paid'&&q.d>=9)
 if(g){assign(cook,'cook',g,dishes[g.d][3]*(cook.lead?.78:1),0);g.stage='brew'}
}
function startSearch(job,source){
 let u=s.city
 if(s.search||s.candidate||s.trial||s.staff.length>=(typeof worldStaffCap==='function'?worldStaffCap():6)||s.day<s.nextSearch)return false
 if(job==='Повар'&&!u.kitchen)return false
 let cost=[900,0,1800][source]
 if(cost&&!spend(cost,'Поиск сотрудника'))return false
 s.nextSearch=s.day+7;u.prospect=job;u.channel=source;s.search=s.t+[720,2700,360][source];if(u.opening){s.search=0;candidateArrives()}return true
}
function candidateArrives(){
 const u=s.city
 if(s.candidate||s.trial||s.staff.length>=(typeof worldStaffCap==='function'?worldStaffCap():6))return
 let job=u.prospect||'Бариста',ch=u.channel||0
 let roll=clamp([.64,.42,.8][ch]+(ch===1?u.local*.025:0),.18,.92)
 if(s.day>1&&rnd()>roll){record('Вакансия без откликов. Следующая попытка через неделю.');return}
 let strong=rnd()<(ch===1?.1:.075),skill=strong?95:Math.round(43+38*rnd())
 if(strong&&typeof progressLevel==='function'&&progressLevel()<5&&rnd()<.035){record('Кандидат отказался: пока слишком маленькая кофейня.');return}
 let look=pick([8,9,11,6,5,4,3].filter(k=>!human(k)&&!s.guests.some(q=>q.look===k)))??[8,9,11,6,5,4,3].find(k=>!human(k))
 let name=({8:'Игорь',9:'Рома',11:'Саша',6:'Слава',5:'Женя',4:'Тони',3:'Валя'})[look]
 if(typeof castFreeLook==='function'){const gender=job==='Мойщица'?'f':rnd()<.5?'f':'m';look=castFreeLook(gender,job==='Мойщица'?[3,4,5,19,20]:[8,9,11,6,5,4,3]);if(look==null)return;name=job==='Мойщица'?pick(['Рая','Зоя','Люба','Тамара']):castName(gender,rnd())}else if(job==='Мойщица')name=pick(['Рая','Зоя','Люба','Тамара'])
 let pay=(job==='Повар'?4900:job==='Мойщица'?2700:3600)+(strong?1600:0)
 if(machineSpec().id==='ferro'&&s.city.fitted&&strong&&rnd()<.18){record('После осмотра кофемашины: «Спасибо, я ещё подумаю».');return}
 s.candidate=setTrait(person(name,job,skill,pay,pick(['После конфликта на кухне ищет новую работу.','В резюме год работы. Весь год по выходным.','Последняя точка закрылась. Контакт владельца даёт.']),look))
 s.candidate.trait=pick(traits);s.candidate.from=ch;if(typeof worldCandidate==='function')worldCandidate(s.candidate)
 add('hire','Кандидат · '+name,'Я у вас в районе. На пробную ещё актуально?')
}
function startTrial(p){
 if(!p||p!==s.candidate||s.staff.length>=(typeof worldStaffCap==='function'?worldStaffCap():6)||s.night||s.trial)return false
 p.temp=true;s.staff.push(p);s.candidate=null;s.trial={end:s.t+18000};remove('hire');return true
}
function award(id,label){
 let u=s.city;if(u.badges.some(b=>b.id===id))return
 u.badges.push({id,label,day:s.day});if(typeof progressEarn==='function')progressEarn('achievement',18);record('Награда · '+label)
}
function cityClose(){
 let u=s.city,v=s.stats
 if(u.auto&&!s.order.length&&u.autoDay!==s.day){u.autoDay=s.day;sendOrder(fillCart(),true)}
 if(u.leak){
  remove('leak');u.leak=0;u.repair=1;u.dirt=75
  s.debts.push({day:s.day+2,n:4200,label:'Аварийная служба'})
 }
 remove('redo');remove('waiters')
 estateDaily();v.rent=place().rent
 v.fee=place().kind==='manager'?Math.round(v.sales*.03):0
 v.overhead=Math.round(Math.max(0,v.sales)*.085)+14*v.served+Math.round(11*(v.boxes||0))
 s.cash-=v.overhead;v.spent+=v.overhead
 v.delta=v.sales+(v.tips||0)-v.cost-v.loss-v.wages-v.rent-v.fee-v.overhead-(v.lease||0)-(v.reliefCost||0)
 if(v.fee){s.cash-=v.fee;s.stats.spent+=v.fee;u.salary+=v.fee}
 v.flow=u.hours;v.errors=u.marks.miss||0;v.bad=u.marks.bad||0
 v.score=s.rate;v.cash=s.cash-v.rent;if(typeof progressClose==='function')progressClose(v)
 u.daysOk=(s.rate>=4.5&&v.delta>0&&v.served>=20&&v.lost/(v.lost+v.served)<.25&&!s.debts.some(d=>d.day<s.day))?u.daysOk+1:0
 if(u.daysOk>=3)award('place','Хорошее место')
 if(v.served>=100)award('hundred','Сотня за смену')
 if(v.boxes>=20)award('office','Весь этаж')
 if(v.served>=50&&!v.lost)award('zero','Все дождались')
 if(u.members.some(p=>p.visits>=4&&p.loyalty>=3))award('club','Как обычно')
 if(u.daysOk>0)u.goodDays=(u.goodDays||0)+1
 if((u.goodDays||0)>=45&&u.daysOk>=7&&s.rate>=4.5&&s.wear<=30&&Object.values(estate().conditions).every(v=>v<=20))award('ideal','Своя кофейня')
 if(s.day%30===0&&v.sales){u.party=s.day+1;record('Завтра отмечаем ещё месяц работы. Соседи придут к открытию.')}
 u.dishes=0;u.decay=clamp(u.decay+.23+u.dirt*.003,0,100);u.dirt=Math.round(u.dirt*.35)
 u.works=0;u.until=0
 depthClose();careerClose()
}
function cityMorning(){
 estateMorning();let u=s.city
 u.special=0;u.hours={};u.marks={};u.local=Math.trunc(u.local*.91);u.washed=0
 if(u.party===s.day)s.viral=25200
 for(let a of s.staff){
  if(a.trait==='Опаздывает'&&rnd()<.26){a.until=23200;a.reason='Опаздывает';note(a,'Едет уже вторую станцию. Метро обещал открыть сам.')}
  if(!a.temp&&a.trust<15&&rnd()<.36){a.until=36000;a.reason='Не вышел';note(a,'До десяти утра трубку не берёт.')}
 }
 let missing=u.slips.filter(x=>!x.resolved&&s.day>x.day+1)
 if(missing.length)add('supplier','Поставщик','У вас зависли счета. Я присылал всё водителю. Вы у него спросите, он уволился.')
 else remove('supplier')
 if(s.cash<0){
   s.debts.push({day:s.day+1,n:-s.cash,label:'Минус по счёту'});s.cash=0
   add('arrears','Бухгалтер','Аренда ушла в минус. Закрой овердрафт или договорись с банком.')
 }
 const late=s.debts.filter(d=>d.day<s.day&&!d.hold)
 u.crisis=late.length?Math.max(...late.map(d=>s.day-d.day)):0
 if(s.day%7===1){
  u.market=goods.map((v,i)=>Math.round((.92+rnd()*(i===3||i===6?.37:.2))*100)/100)
  record('Поставщики прислали прайс на неделю. Цены для гостей остались прежними.')
 }
 depthMorning();careerMorning()
 if(u.crisis>=5&&s.cash<late.reduce((n,d)=>n+d.n,0)){
  u.failed=true;record('Пять дней просрочки. Помещение возвращено владельцу.')
 }
}

// Rules run only on a live shift. Cooldowns are kept with the owner's local save.
const houseWhen=['Очередь от трёх','В зале тихо','Гора посуды','Последний час','Кто-то на пределе','Идёт дождь','Запаса молока мало','Асин заказ принят','Чек забыт','Гость на исходе терпения','Пол грязный','Машина изношена']
const houseDo=['Сварить фильтр','Вымыть посуду','Протереть пол','Дать перерыв','Сделать скидку на десерт','Временно остановить вход','Собрать офис за столом','Угостить ожидающего','Выдать забытый чек','Взять следующий заказ первым','Освободить стол от посуды','Переключить кассу на старшего']
function runHouseRules(){
 let u=s.city,r=s.floor,q=coffeeLine(),v=contract(),abs=(s.day-1)*86400+s.t
 let people=s.staff.filter(a=>free(a)&&!a.temp)
 let ready=[q.length>=3,waiting().length===0&&!v,u.dishes>=3,s.t>=79200,people.some(a=>a.stress>65),s.weather===1,amount(1)<1500,!!v,s.guests.some(g=>g.noCheck&&inHall(g)),q.some(g=>s.t-g.born>g.patience*.7),u.dirt>48,s.wear>75]
 for(let rule of u.rules){
  if(rule.next>abs||!ready[rule.when])continue
  let ok=false,a=people.find(a=>a.job==='Мойщица'&&free(a))||people.find(a=>a.job==='Бариста'&&free(a))
  switch(rule.what){
   case 0:if(!r.filter.n&&!r.filter.end&&amount(0)>=120)ok=startFilter(true);break
   case 1:case 2:if(a&&(rule.what===1?u.dishes>0:u.dirt>=20))ok=doHousework(a,rule.what===1?'wash':'sweep');break
   case 3:{
    let p=people.filter(a=>free(a)&&a.stress>32).sort((a,b)=>b.stress-a.stress)[0]
    if(p&&people.some(x=>x!==p&&free(x)&&x.job==='Бариста')){
     p.until=s.t+600;p.reason='Перерыв';p.trust=Math.min(100,p.trust+2);p.stress-=25;ok=true
    }break
   }
   case 4:if(available(4)&&u.special<=s.t){u.special=s.t+900;ok=true}break
   case 5:if(r.doors<=s.t&&waiting().length){r.doors=s.t+300;ok=true}break
   case 6:if(v&&r.table===-1&&firstTable()>=0){r.table=firstTable();v.opened=true;ok=true}break
   case 7:{
    let g=q.find(g=>!g.cake&&!g.greeted&&s.t-g.born>g.patience*.6)
    if(g&&available(4)){consume({d:4});g.cake=true;g.greeted=true;g.patience+=180;ok=true}break
   }
  }
  if(rule.what===8){let g=s.guests.find(g=>g.noCheck&&inHall(g));if(g&&people.some(a=>a.job==='Бариста'&&free(a))){giveReceipt(g);ok=true}}
  if(rule.what===9){let g=q.find(g=>['queue','paid'].includes(g.stage)&&!g.priority&&s.t-g.born>g.patience*.65);if(g){g.priority=true;g.patience+=60;ok=true}}
  if(rule.what===10){let k=s.tables.findIndex(t=>t&&s.t-t>5);if(k>=0&&a&&!jobsFor('clean')){assign(a,'clean',null,65,k);ok=true}}
  if(rule.what===11){let lead=people.find(a=>a.lead&&a.job==='Бариста');if(lead&&lead.role!=='pay'){lead.role='pay';ok=true}}
  if(ok){rule.next=abs+rule.cool*60;rule.count++;record(houseWhen[rule.when]+' → '+houseDo[rule.what])}
 }
}
function priceNow(i){return i===4&&s.city.special>s.t?Math.round(s.prices[i]*.8):s.prices[i]}
