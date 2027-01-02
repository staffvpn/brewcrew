// BREW ENGINE • premises, guests and career
const locationsBC=[
 {name:'Действующая кофейня в центре',city:'Москва',rent:4900,traffic:1,theme:'base',kind:'manager',desc:'Действующий штат, предстоит приём смены. Долг по зарплате 18 400 ₽. На счёте 147 850 ₽. Тебе идёт 3% выручки.'},
 {name:'Кофейня после банкротства',city:'Петербург',rent:3450,traffic:.94,theme:'soviet',kind:'buy',desc:'Потрёпанная точка. Один бариста, течёт труба. На руках 86 000 ₽, через 21 день платёж банку 99 000 ₽.'},
 {name:'Пустое помещение в новом ЖК',city:'Москва',rent:4250,traffic:1.04,theme:'loft',kind:'empty',desc:'Пустой зал и кредит 230 000 ₽. Через 30 дней вернуть 264 500 ₽. Выбирай оборудование и работай сам.'},
 {name:'Тихий жилой двор',city:'Петербург',rent:3100,traffic:.86,theme:'scandi',kind:'empty',desc:'Своих 155 000 ₽. Кредитов нет, персонала тоже. Тихое место с низкой арендой. Летом выручит веранда.'},
 {name:'У метро',city:'Москва',rent:6750,traffic:1.55,theme:'base',kind:'empty',desc:'Сильный утренний поток. Маленький зал, дорогая аренда, кредит.'},
 {name:'Бизнес-центр',city:'Москва',rent:6200,traffic:1.24,theme:'minimal',kind:'buy',desc:'Готовая кофейня с оборудованием, остатками и чужими обещаниями. Офисы; выходные непредсказуемы.'},
 {name:'Старый промышленный квартал',city:'Петербург',rent:4200,traffic:.88,theme:'loft',kind:'empty',desc:'Большой зал и дешёвые метры. Вложиться в коммуникации придётся самому.'},
 {name:'Премиальный ЖК',city:'Москва',rent:7900,traffic:1.08,theme:'minimal',kind:'buy',desc:'Хорошая отделка, требовательные соседи и персонал. Не всё оборудование принадлежит арендатору.'},
 {name:'У городского парка',city:'Петербург',rent:4350,traffic:1.14,theme:'scandi',kind:'empty',desc:'Летом оживлённо, зимой тихо. Веранда и погода меняют выручку.'},
 {name:'Студенческий квартал',city:'Москва',rent:3900,traffic:1.2,theme:'neon',kind:'buy',desc:'Готовая недорогая точка. Студенты, ноутбуки, чувствительность к ценам.'}
]
const place=()=>{let p=locationsBC[s.city.site]||locationsBC[0];return {...p,rent:Math.round((s.city.property?.rent??p.rent)*(typeof worldRentIndex==='function'?worldRentIndex():1))+(typeof longRent==='function'?longRent():0)}}
const knownGuests=[
 {name:'Лида',gender:'f',look:19,usual:1,bio:'Редактор из дома напротив. Всегда спешит, но помнит, кто спас дедлайн.'},
 {name:'Руслан',gender:'m',look:12,usual:2,bio:'Фотограф. Сравнивает пену с предыдущей чашкой.'},
 {name:'Ника',gender:'f',look:13,usual:3,bio:'Пишет сценарии. В прошлой кофейне ей однажды выставили счёт за аренду стула.'},
 {name:'Семён',gender:'m',look:14,usual:0,pet:'Бублик',bio:'Сосед с собакой Бубликом. У него две минуты до следующей прогулки.'}
]
const petForGuest=g=>g&&!g.bulk?knownGuests[g.member]?.pet:null
const traits=['Перфекционист','Сова','Болтушка','На нервах','Железные нервы','Опаздывает','Доверчивый','Любит перекур','Вспыльчивый']
function setTrait(a){a.trait??=traits[a.look%traits.length];return a}
function cityInit(){
 const u=s.city??={site:0,sink:true,kitchen:false,cold:false,dirt:4,decay:0,dishes:0,washed:0,members:[],slips:[],badges:[],daysOk:0,local:0,prospect:'Бариста',channel:0,works:0,unpaid:0,salary:0,scores:[],repair:0,opening:false}
 for(let i=0;i<knownGuests.length;i++)u.members[i]??={visits:0,loyalty:0,points:0,next:0}
 u.rules??=[];u.special??=0;if(u.patio&&s.tables.length===2)s.tables.push(0);u.hours??={};u.enabled??={};u.marks??={}
 for(let i=0;i<goods.length;i++)s.stock[i]??=[]
 for(let i=0;i<dishes.length;i++)s.prices[i]??=dishes[i][1]
 for(let a of s.staff)setTrait(a)
 if(!s.style)s.style=place().theme
 for(let a of s.stock)a.sort((l,r)=>l.exp-r.exp)
 u.fitted??=!u.opening;depthInit();estateInit();if(typeof castEnsure==='function')castEnsure()
}
function createCafe(which,seed=Date.now()>>>0){
 fresh(seed);if(!which)return
 let u=s.city,p=locationsBC[which]
 u.site=which;u.sink=false;u.opening=p.kind==='empty';u.fitted=!u.opening
 s.style=p.theme;s.weather=which===1?1:0;s.start=false
 s.owed=s.promise=s.plot=0;s.habits={call:true,key:true,after:true};s.cases=[];s.guests=[];s.log=[]
 s.stats=totals();s.rate=which===1?3.9:4.2;s.t=which===1?28800:21600;s.cool=s.t+810
 s.cash=[0,86000,230000,155000,240000,117000,245000,155000,190000,98000][which];s.staff=p.kind==='buy'?[s.staff[1],...(which!==1&&hashUnit(seed,33)>.25?[s.staff[0]]:[])]:[]
 s.stock=goods.map((v,i)=>p.kind==='buy'&&i<4?[{n:Math.round([1800,6800,12,25][i]*(.6+hashUnit(seed,40+i))),exp:[17,3,2,6][i]}]:[])
 s.wear=p.kind==='buy'?Math.round(propertyProfiles[which].finish[2]+hashUnit(seed,19)*12):0;s.help=0;s.floor.manager={x:.48,y:.86};s.floor.officeAt=s.t+60
 if(which!==3)s.debts.push({day:p.kind==='buy'?21:30,n:p.kind==='buy'?(which===1?99000:Math.round(s.cash*1.12)):Math.round(s.cash*1.15),label:'Банк · помещение',bank:true})
 if(which===1){
  u.dirt=44;u.decay=57;startLeak()
  record('За ключи не взяли ни рубля. Вода уже включена. Отключить пока не получается.')
  for(let i=0;i<3;i++)arrive()
 }else record('Ключи на руках. Пора выбрать стойку, первую закупку и формат работы.')
 estateInit(true,seed)
}
// A new career begins with keys, not a fictional live shift.
function prepareCafe(which,seed=Date.now()>>>0){
 createCafe(which,seed);
 const u=s.city;
 s.t=21600;s.start=false;s.night=false;s.guests=[];s.visit=null;s.cases=[];s.log=[];s.stats=totals();s.reviews=[];s.tables=[0,0];s.seq=0;
 s.cool=s.t+810;s.next=120;s.help=0;s.floor.officeAt=s.t+900;s.floor.doors=0;s.floor.visits=0;s.floor.regular=0;s.floor.book=0;
 u.hours={};u.marks={};u.members=knownGuests.map(()=>({visits:0,loyalty:0,points:0,next:0}));u.leak=0;u.opening=true;u.fitted=locationsBC[which].kind!=='empty';
 u.prelaunch={pipe:which===1||locationsBC[which].kind==='buy'&&hashUnit(seed,12)<.22};estateInit(true,seed);syncEstate();
 if(typeof worldPrepare==='function')worldPrepare(which,seed);if(which===0){s.cash=147850;s.stock=goods.map((g,i)=>i<4?[{n:[1600,4500,4,8][i],exp:[21,3,2,6][i]}]:[])}
 for(const a of [...s.staff,s.me].filter(Boolean)){a.work=null;a.until=0}
 record(which===0?'Владелец передал ключи. Команда ждёт распоряжений, двери закрыты.':which===1?'Принял старую кофейню. Под раковиной мокро. Двери закрыты.':'Получил ключи от пустого помещения. До открытия ни одного гостя.');
 return s
}
function preopenPipe(){
 if(!s.city.opening||!s.city.prelaunch?.pipe||!spend(4200,'Сантехник до открытия'))return false
 s.city.prelaunch.pipe=false;return true
}
function fitOut(level){
 if(typeof progressAllowed==='function'&&level===2&&!progressAllowed(5,true))return false
 let u=s.city,price=[59000,94000,128000][level]
 if(!u.opening||u.fitted||!price||!spend(price,'Подготовка зала и бар'))return
 u.fitted=true;s.wear=[67,8,2][level];u.decay=[45,6,0][level]
 outfitEstate(level);
 record(['Б/у группа. Гарантия до выхода курьера за дверь.','Поставили новую кофемашину.','Двойная группа. Время приготовления сократилось.'][level])
}
function launchCafe(){
 const u=s.city
 if(!u.opening||!u.fitted||!dishes.some((d,i)=>available(i)))return false
 u.opening=false;s.start=false;const solo=!s.staff.some(a=>a.job==='Бариста'&&!a.away);s.help=solo?(dayEnd()-1):0;s.floor.post=solo?'bar':'hall';record(solo?'Открылись. Ты ведёшь бар до выхода сотрудника или ухода в зал.':'Открылись. Команда за стойкой.');if(s.owed&&!has('pay'))add('pay','Лера','А нам за прошлый месяц сегодня отдадут?',index(0));if(u.prelaunch?.pipe)startLeak();careerLaunch();if(typeof worldLaunch==='function')worldLaunch();arrive();if(typeof firstShiftArm==='function')firstShiftArm();return true
}
function onPatio(h=Math.floor(s.t/3600)){
 const m=new Date(Date.UTC(2026,6,2+s.day)).getUTCMonth()
 return s.city.patio&&m>=4&&m<=8&&h>=10&&h<20&&s.weather!==1
}
function cityDemand(h){
 let u=s.city,month=new Date(Date.UTC(2026,6,2+s.day)).getUTCMonth()
 let summer=month>=4&&month<=8
 let terrace=u.patio&&summer&&h>=10&&h<20&&s.weather!==1
 return {district:profile().traffic*(estate()?.footfall??1),season:summer?(h<10?.96:1.03):1.06,patio:terrace?1.32:1,
  room:clamp(1+appeal()+furnitureAppeal()-.003*u.dirt-.0016*u.decay,.47,1.3),
  kitchen:u.kitchen&&s.staff.some(a=>a.job==='Повар'&&!a.away)&&(h<=11||h>=17)?1.15:1,
  word:clamp(1+u.local*.012,.6,1.33),works:(u.works>s.t||estate()?.repairs.length)? .68:1}
}
function appeal(){
 let h=s.t/3600,t=s.style,local=s.floor.format==='local'
 return (t==='minimal'?(h>=10&&h<17?.13:.018):t==='loft'?(local?.075:.03):t==='neon'?(h<11?-.086:.12):t==='scandi'?(h<13?.105:.02):t==='soviet'?(s.prices[2]>310?-.13:.035):0)+(s.city.mural?.045:0)
}
function guestIntro(g){
 let u=s.city
 if(g.regular){
  let candidates=knownGuests.map((p,i)=>i).filter(i=>u.members[i].next<=s.day&&!s.guests.some(q=>q.look===knownGuests[i].look)&&!human(knownGuests[i].look))
  if(candidates.length){
   let i=pick(candidates),p=knownGuests[i],r=u.members[i]
   g.look=p.look;g.member=i;r.visits++;r.next=s.day+1
   if(available(p.usual))g.d=p.usual
   if(i===2)g.laptop=true
   if(r.thermos){g.d=available(1)?1:g.d;g.sit=false;g.flexible=true;g.extra=true}
   if(r.reserve){g.wantsSeat=true;g.sit=true;g.laptop=true}
   if(r.promoter)u.local=Math.min(25,u.local+1)
   if(i===0||i===3)g.patience-=55
   if(r.loyalty>1)g.patience+=60
  }else g.regular=false
 }
 if(g.member!=null){g.memberName=knownGuests[g.member].name;if(typeof progressLevel==='function'){const p=u.members[g.member],l=progressLevel();if(p.visits>=3&&p.careerSeen!=null&&l>p.careerSeen){p.last='Заметил, как изменилась кофейня: уровень '+l;g.careerComment=true}p.careerSeen=l}}
 g.segment=pick(({minimal:['Дизайнер','Кофейный энтузиаст','Офисный сотрудник'],loft:['Фрилансер','Кофейный энтузиаст','Дизайнер'],scandi:['Коворкер','Сосед','Встреча с другом'],neon:['Музыкант','Студент','Дизайнер'],soviet:['Сосед','Прохожий','Работник района'],base:['Сосед','Офисный сотрудник','Прохожий']})[s.style]||['Прохожий'])
 if(g.segment==='Коворкер'||g.segment==='Фрилансер'){g.sit=true;g.laptop=true}
 if(g.segment==='Кофейный энтузиаст'&&rnd()<.3&&available(8))g.d=8
 g.manner=pick(['Спешит','Смотрит по сторонам','Заходит по пути','Легко идёт на контакт','Проверяет каждую мелочь'])
 if(g.manner==='Спешит')g.patience=Math.max(175,g.patience-76)
 if(g.manner==='Легко идёт на контакт')g.patience+=110
 if(g.d>=9)g.patience+=380;if(typeof progressSkill==='function')g.patience+=12*progressSkill('service')
}
function visitMemory(g,ok){
 if(g.remembered)return
 g.remembered=true
 let u=s.city,p=u.members[g.member]
 if(p){
  p.loyalty=clamp(p.loyalty+(ok?1:-2),-4,9);p.last=ok?'Ушёл довольным':'Осталась претензия'
  if(ok&&u.loyalty)p.points+=Math.floor((g.price||0)/10)
  p.next=s.day+(ok?1:p.loyalty<=-3?60:5)
  if(ok&&g.relationship==='thermos'){p.thermos=true;p.last='Договорились о фильтре с собой'}
  if(ok&&g.relationship==='reserve'){p.reserve=true;p.last='Пообещали место у розетки'}
  if(ok&&g.relationship==='listen'){p.promoter=true;p.last='Посоветовал заведение друзьям';u.local+=2}
  if(!ok){p.reserve=false;p.thermos=false;p.promoter=false}
  if(ok&&p.loyalty>=2)u.local=Math.min(22,u.local+1)
 }
 if(!ok){u.local=Math.max(-28,u.local-1);u.marks.bad=(u.marks.bad||0)+1}
 if(ok&&g.greeted&&rnd()<.15)u.local=Math.min(22,u.local+1)
}
function redeem(g){
 let r=s.city.members[g.member]
 if(g.stage!=='queue'||!r?.points||!s.city.loyalty||g.redeem)return
 g.redeem=Math.min(r.points,Math.floor(s.prices[g.d]*.4));g.patience+=70
}
function beforeSale(g){
 let r=s.city.members[g.member]
 if(g.redeem&&r?.points){let n=Math.min(g.price-1,r.points,g.redeem);g.price-=n;r.points-=n;record('Бонусы · '+knownGuests[g.member].name+' · −'+n)}
}
function onPayment(g,a){
 let u=s.city
 if(!g.id||g.bulk||g.filter)return
 let chance=.006+(a.stress>45?.045:0)+(waiting().length>4?.06:0)+(a.trait==='Доверчивый'?.05:0)+(offline?.03:0)
 if(u.autoReceipt||a===s.me||a.lead||rnd()>chance)return
 g.noCheck=true;g.inspection=rnd()<.16
 u.marks.miss=(u.marks.miss||0)+1
 record(a.name+' · чек остался на ленте.')
}
function giveReceipt(g){
 if(!g?.noCheck||!inHall(g))return
 g.noCheck=false;g.greeted=true;g.patience+=60;record('Чек отдали до ухода гостя.')
}
function missedReceipt(g){
 if(!g.noCheck)return
 g.noCheck=false
 if(g.inspection){
  s.debts.push({n:4500,label:'Проверка · чек',day:s.day+3})
  record('Контрольная покупка. За невыданный чек начислили 4 500 ₽.')
 }else if(rnd()<.32)feedback(false,'За кофе списали. За чек, видимо, доплата.')
}
