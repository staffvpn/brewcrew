const galleryKey=('bc2.closed.'+String(globalThis.BC2_TEST_UID||'guest')+'.'+'bc2.print.shelves')
function slots(){try{return JSON.parse(localStorage.getItem(galleryKey))||[]}catch{return []}}
function switchVenue(i,restore=false,liquidate=false){
 const lost=s.city.failed&&typeof progressLevel==='function'?progressLevel():0;if(!restore&&!s.city.failed&&!s.city.opening&&!s.start&&typeof progressLevel==='function'&&!progressAllowed(15,true))return;
 let list=slots(),prior=restore?list.splice(i,1)[0]:null
 if(restore&&!prior)return notify('Сохранение недоступно')
 if(!liquidate){
  if(list.length>=12)return notify('Сначала освободи место в архиве')
  list.unshift({id:Date.now(),label:place().name,save:JSON.parse(JSON.stringify({...s,pause}))})
 }
 try{localStorage.setItem(galleryKey,JSON.stringify(list))}catch{return notify('Не хватает места для копии')}
 let capital=liquidate&&!s.city.failed?Math.min(130000,Math.max(0,s.cash+35000+s.gear.length*12000-due())):0
 if(prior){s=prior.save;initFloor();pause=!!s.pause}
 else{prepareCafe(i);if(lost)progressCarry(lost);s.cash+=capital;pause=false;s.fx=true;if(capital)record('Из прошлой точки · '+M(capital))}
 clock=0;speed=1;focus='';dirty='';poses={};still='';cart=baseCart();lastQuick='';stripKey='';prev=performance.now()
 music();closePanel()
 if(s.city.opening)route('opening')
}
function careerPanel(){
 let u=s.city,old=slots()
 return head(place().name+' · '+place().city)+line('День '+s.day,M(s.cash))+
 (u.failed?hint('Просрочка затянулась. Собственник забрал ключи. Выбери новую точку или вернись к сохранённой смене.'):hint('При смене заведения текущая игра сохранится в архиве на паузе. Прогресс хранится на этом устройстве.'))+
 (u.opening?btn('Продолжить обустройство',link('opening')):'')+
 head('Другое помещение')+(!u.failed&&!u.opening&&!s.start&&typeof progressAllowed==='function'&&!progressAllowed(15)?hint('Добровольный переезд открывается на уровне 15. До этого развивай свою кофейню.'):'')+locationsBC.map((p,i)=>item(p.name+' · '+p.city,p.desc,link('venue:'+i))).join('')+
 (old.length?head('Архив смен')+old.map((a,i)=>item(html(a.label)+' · день '+a.save.day,M(a.save.cash)+' · '+time(a.save.t),link('restore:'+i))).join(''):'')
}
function confirmVenue(i){
 let p=locationsBC[i],u=s.city,capital=Math.min(130000,Math.max(0,s.cash+35000+s.gear.length*12000-due()))
 return head(p.name+' · '+p.city)+hint(p.desc)+hint(propertyDescription(i))+line('Стартовая аренда в сутки',M(Math.round(p.rent*.27)))+hint('По мере развития растут расходы на аренду и коммерческое обслуживание.')+
 btn('Начать в этом помещении',()=>switchVenue(i,false,u.failed),u.failed?'Закрытая точка останется в прошлом.':'Активная смена уйдёт в архив.','primary')+
 (!u.failed&&place().kind!=='manager'&&!u.opening?btn('Продать текущую точку и перейти',link('sale:'+i),'На новое место перейдёт '+M(capital)+' после расчётов. Потребуется подтверждение.'):'')+btn('Назад',back)
}
function openingPanel(){
 let u=s.city
 return head(place().name+' · '+M(s.cash))+(typeof worldNamePanel==='function'?btn('Название кофейни',link('namecafe')):'')+hint('День 1 · 06:00. Двери закрыты, гостей нет. До открытия часы стоят.')+btn('Осмотреть помещение',link('inspect'),estate().area+' м² · '+profile().plan)+line('Помещение',u.fitted?'Оборудовано':'Пустое')+line('Аренда в сутки',M(place().rent))+line('Команда',s.staff.length?s.staff.length+' чел.':'Пока только ты')+(s.owed?hint('Владелец: «Долг по зарплате '+M(s.owed)+'. Разберись, пожалуйста».'):'')+(u.prelaunch?.pipe?btn('Починить трубу · 4 200 ₽',()=>{if(preopenPipe())update()},'Можно сэкономить, но после открытия потечёт.'):'')+
 (!u.fitted?[['Б/у бар · Ferro Uno',59000,'Одна группа, старая стойка и мебель. Износ машины 67%.'],['Новый бар · Croma One',94000,'Одна группа, новая отделка и мебель.'],['Бар · La Marzella Duo',128000,'Две независимые группы, могут готовить два бариста.']].map(([n,p,t],i)=>btn(n+' · '+M(p),()=>{fitOut(i);update()},t+(typeof progressLabel==='function'?progressLabel(i===2?5:1):''))).join(''):
 line('Стойка и оборудование',machineSpec().name,'good')+btn('Оборудование',link('equipment'))+btn('Рабочие посты',link('workplan'))+furnitureMenu()+
 (!amount(0)?btn('Первая закупка · 8 100 ₽',()=>{if(!spend(8100,'Первая закупка'))return;for(let [i,n] of [2000,10000,12,20].entries())addLot(i,n,s.day+goods[i][4]);update()},'2 кг зерна, 10 л молока, 12 чизкейков и ящик апельсинов.'):'')+
 btn('Докупить поштучно',link('quick'))+btn('Формат работы',link('doors'))+btn('Команда',link('team'),'Посмотри, кто выйдет на первую смену.')+btn('Поиск персонала',link('jobs'),'Можно пригласить на пробную смену до открытия.')+
 btn('Открыть двери',()=>{if(launchCafe())done('Открылись. Первая смена началась.');else notify('Докупи продукты для первого заказа')},'Без бариста ты сам ведёшь бар до ухода со стойки.','primary'))+
 (!u.fitted?btn('Поиск персонала',link('jobs'),'Подбери сотрудника заранее.'):'')+btn('Другие помещения',link('career'))
}
function shopUpgrade(k,n,p,t){
 return s.city[k]?line(n,'Есть','good'):btn(n+' · '+M(p),()=>{if(typeof progressUpgradeLevel==='function'&&!progressAllowed(progressUpgradeLevel(k),true))return;if(!s.city[k]&&spend(p,n)){s.city[k]=true;if(k==='patio'){estateInit();if(!estate().items.some(a=>a.patio)){estate().items.push(makeItem('basic',207,.95,0,8500,true));s.tables.push(0)}syncEstate()};still='';update()}},t+(typeof progressUpgradeLevel==='function'?progressLabel(progressUpgradeLevel(k)):''))
}
function premises(){
 let u=s.city,leak=has('leak')
 return head(place().name+' · '+place().city)+(typeof worldNamePanel==='function'?btn('Название кофейни',link('namecafe')):'')+(u.opening?btn('Подготовка к открытию',link('opening'),'','primary'):'')+
 (leak?btn('Течёт труба',link('case:leak'),'Вызвать сантехника или перекрыть воду','primary'):'')+
 btn('Осмотреть помещение',link('inspect'))+btn('Рабочие посты',link('workplan'))+btn('Мебель и расстановка',link('roomplan'),'Реставрация, продажа, покупка и размещение.')+line('Загрязнение',Math.round(u.dirt)+'%')+line('Износ отделки',Math.round(u.decay)+'%')+
 (u.dirt&&!s.night?btn('Протереть пол самому',()=>manualChore('sweep')):'')+
 (u.works>s.t?hint('Ремонт до '+time(u.works)):btn('Ремонт и материалы',link('renovate'),'Отдельно стены, пол, стойка и освещение.'))+
 shopUpgrade('sink','Посудомойка',17800,'Моет шесть комплектов вместо двух. Без мойщицы за посуду берутся бариста.')+
 shopUpgrade('kitchen','Кухня за баром',55000,'После установки найми повара и закупи продукты. Завтраки до 15 часов, затем паста.')+
 (u.kitchen?btn('Работа кухни',link('kitchen')):'')+
 shopUpgrade('cold','Холодильная камера',19000,'Дополнительный день для новых партий от поставщиков, кроме зерна.')+
 shopUpgrade('patio','Летняя веранда',36000,'Третий стол. С мая по сентябрь в сухую погоду с 10 до 20 часов повышает поток на 32%.')+
 shopUpgrade('mural','Роспись стены',9900,'Рисунок местного художника. Влияет на узнаваемость.')+
 btn('Другие помещения и архив',link('career'))
}
function refit(quiet){
 let u=s.city
 if(u.works>s.t)return
 if(!spend(15000,'Ремонт зала'))return
 if(s.night||u.opening){u.decay=0;u.dirt=0}
 else{u.works=Math.min((dayEnd()-5),s.t+3600);if(quiet)s.floor.doors=u.works;else u.dirt=Math.min(100,u.dirt+40)}
 done(s.night||u.opening?'Зал обновлён':quiet?'Вход закрыт на ремонт':'Ремонт идёт при гостях')
}
function manualChore(type){
 if(s.me&&doHousework(s.me,type)){s.help=0;closePanel()}
 else notify('Уже занято или всё чисто')
}
function sinkPanel(){
 let u=s.city
 return (has('leak')?btn('Вода на полу',link('case:leak'),'','primary'):'')+
 line('Посуды в мойке',u.dishes)+line('Перемыто за смену',u.washed)+line('Грязь в зале',Math.floor(u.dirt)+'%')+
 hint('С шести грязных комплектов новых гостей обслуживают навынос. '+(u.sink?'Машина моет до шести за цикл.':'Без машины за раз отмывают два комплекта.'))+
 (u.dishes?btn('Вымыть самому',()=>manualChore('wash')):'')+
 btn('Взять швабру',()=>manualChore('sweep'))+btn('Поручить уборку',()=>{let a=s.staff.find(a=>a.job==='Мойщица'&&free(a))||s.staff.find(a=>free(a)&&a.job==='Бариста');if(a&&doHousework(a,u.dishes?'wash':'sweep'))done(a.name+' занимается уборкой');else notify('Уже заняты или чисто')})+
 btn('Оборудование и ремонт',link('premises'))
}
function kitchenPanel(){
 let a=s.staff.find(a=>a.job==='Повар'),q=waiting().filter(q=>q.d>=9)
 return (a?item(a.name+' · '+(a.lead?'Шеф-повар':'Повар'),actName(a),link('staff:'+s.staff.indexOf(a)),a.look):hint('Для завтраков и ужинов нужен повар.'))+
 line('Заказы кухни',q.length)+q.map(g=>item(takeaway(g),waitMin(g)+' мин',link('visitor:'+g.id),g.look)).join('')+
 (jobsFor('cook')?btn('Помочь на отдаче',()=>{let w=jobsFor('cook')?.work;if(w)w.end=Math.max(s.t+5,w.end-48);closePanel()}):'')+
 hint('До 15 часов — тост с пашотом. После 15 — паста с овощами. Кухня работает параллельно с баром.')+
 btn('Вакансии',link('jobs'))+btn('Ингредиенты',link('inventory'))+btn('Калькуляции',link('costs'))
}
function hiring(){
 let u=s.city
 if(has('offer'))return btn('Решить по стажировке',link('case:offer'),'Пробная смена закончена.','primary')
 if(s.candidate)return intro(s.candidate.look,s.candidate.name,s.candidate.job+' · '+M(depthShiftPay(s.candidate))+' за смену')+(has('hire')?btn('Начать собеседование',link('case:hire'),'Рабочие вопросы и пробная смена','primary'):hirePanel(s.candidate))
 if(s.trial)return head('Пробная смена')+hint('Стажировка · осталось '+minutesTo(s.trial.end)+' мин')+btn('Посмотреть команду',link('team'))
 if(s.search)return head('Вакансия опубликована')+hint('Ищем кандидата. Когда появится отклик, он будет здесь и в телефоне.')+btn('К команде',link('team'))
 if(s.staff.length>=(typeof worldStaffCap==='function'?worldStaffCap():6))return hint('Все места заняты.')
 if(s.day<s.nextSearch)return hint('Поиск снова доступен с дня '+s.nextSearch+'.')+(typeof reliefPanel==='function'?btn('Нужны руки прямо сейчас? Срочная подмена',link('relief'),'Отдельно от вакансий.','primary'):'')
 return head('Кого ищем')+['Бариста','Мойщица','Повар'].map(job=>btn((job===u.prospect?'• ':'')+job,()=>{if(job==='Повар'&&!u.kitchen)return route('premises');u.prospect=job;update()},job==='Повар'&&!u.kitchen?'Сначала обустрой кухню.':'')).join('')+
 head('Где искать')+['Чат района · 900 ₽','Через гостей и знакомых','Кадровое агентство · 1 800 ₽'].map((m,i)=>btn(m,()=>{if(startSearch(u.prospect,i))done('Ищем · '+u.prospect)},['Поиск раз в неделю. Отклик не гарантирован.','Бесплатно. Зависит от отношения постоянников.','Отклик быстрее. Навык узнаешь на пробной смене.'][i])).join('')
}
function hirePanel(p){
 let job=p.job
 return intro(p.look,p.name,job+' · '+M(depthShiftPay(p))+' за смену')+hint(p.bio)+(typeof worldWagePanel==='function'?worldWagePanel(p):'')+
 btn('«Почему ушли?»',()=>{p.ask=true;update()})+(p.ask?'<blockquote>— У нас с шефом было разное видение. Мне хотелось стать старшим по смене. Шеф меня не замечал вообще.</blockquote>':'')+
 btn('Взять на пробную смену',()=>{if(startTrial(p))done('Через пять рабочих часов решишь, оставлять ли сотрудника.');else notify('Дождись открытия')},'Пять игровых часов без оплаты. Можно продолжить на следующий день.','primary')+
 btn('Задать рабочий вопрос',()=>{p.skillAsk=true;update()},job==='Бариста'?'Помол уплыл в запару. Что делать?':job==='Повар'?'Как отдать шесть пашотов?':'С чего начать после завтраков?')+
 (p.skillAsk?hint(p.skill>72?({'Бариста':'Сверю вес, время и выход. Отдам коллеге кассу и настрою помол.','Повар':'Таймер на каждую закладку, тосты и подогретые тарелки заранее.','Мойщица':'Сначала чистая посуда на выдачу, потом лотки и пол.'})[job]:'«Да как на прошлой работе. Там, правда, из-за этого и пришлось уйти».'):'')+
 btn('Отказать',()=>{s.candidate=null;remove('hire');done('Собеседование окончено.')})
}
function coaching(a,i){
 let u=s.city
 return head('Как поговорить')+['Наедине','Жёстко при смене','Снять премию за смену'].map((x,j)=>btn(x,()=>{
 if(j===2&&s.night)return notify('Ставки уже рассчитаны')
 if(a.talkDay===s.day||a.temp)return notify('Сегодня разговор уже был или идёт стажировка')
 a.talkDay=s.day
 if(!j){a.trust+=4;a.stress=Math.max(0,a.stress-12);note(a,'Договорились без зрителей.')}
 else{a.trust-=j===1?10:17;a.fast=s.t+1800;a.stress+=13;if(j===2&&!s.night)a.fine=s.day;note(a,j===1?'Разнос при коллегах.':'Премия снята. Коллеги уже в курсе.')}
 done('Разговор записан в личное дело.')
 },['Снять напряжение, сохранить темп.','Работа ускорится на полчаса. Риск конфликта.','−400 ₽ из игровой ставки. Высокий риск потери доверия.'][j])).join('')+
 (a.job==='Повар'&&!a.lead?btn('Назначить шеф-поваром',()=>{a.lead=true;a.pay+=1000;update()},'Быстрее отдаёт блюда. +1 000 ₽ за смену.'):'')+
 (a.job==='Бариста'&&!a.temp?btn('Чемпионат бариста · 6 000 ₽',()=>{
 if(u.contest>s.day)return notify('Следующий отбор в день '+u.contest)
 if(!spend(6000,'Участие в чемпионате'))return
 u.contest=s.day+7
 let won=rnd()<clamp((a.skill-50)/65-a.stress*.004,.05,.79)
 a.skill=Math.min(99,a.skill+3)
 if(won){award('cup','Кубок бариста');s.bean=true;u.local+=6;done('Победа! Обжарщик предложил зерно по 1 770 ₽.')}
 else done('Не прошли в финал. Навык вырос на 3.')
 },'Мастерство и усталость определят шансы. Раз в неделю.'):'')
}

function strategyPanel(){
 let c=careerState(),p=cashPlan(),goal=s.city.goodDays||0
 let progress=(n,total)=>'<div class="strategy-progress"><i style="width:'+Math.min(100,n/total*100)+'%"></i></div>'
 return head('Следующая неделя')+line('День '+s.day,M(s.cash))+line('Ближайшие платежи',M(p.next7))+line('Аренда на 7 дней',M(place().rent*7))+line('Зарплаты за 7 смен',M(p.payroll*7))+line('Резерв до закупок',M(p.reserve))+line('Свободно после резерва',M(p.available),p.available>=0?'good':'bad')+
 (p.avg==null?hint('Прогноз прибыли появится после закрытия первой смены.'):line('Средний результат 7 смен',M(p.avg),p.avg>0?'good':'bad'))+
 (p.available<0?btn('Договориться с банком',link('loan'),'Прежде чем покупать мебель, найди деньги на обязательства.'):'')+
 head('Путь к своей кофейне')+line('Удачные дни',goal+' / 45')+progress(goal,45)+line('Рейтинг',s.rate.toFixed(2)+' / 4.50')+progress(s.rate,4.5)+line('Прибыль за карьеру',M(c.profit))+line('Выручка за карьеру',M(c.turnover))+
 head('Отношения с районом')+(s.cases.filter(q=>q.id.startsWith('district:')).map(q=>btn(q.who,link('case:'+q.id),q.msg)).join(''))+(c.pending.map(x=>line('Ждём ответ','день '+x.day)).join(''))+
 (c.memory.map(x=>hint('День '+x.day+' · '+html(x.text))).join('')||hint('Пока нет договорённостей.'))+
 btn('Z-отчёты и чеки',link('checks'))+btn('Цели и награды',link('goals'))
}
// Portable backup: local-only; explicit copy/import, archive current career before switching.
function backupObject(){return {format:'BREWCREW2',version:1,created:new Date().toISOString(),career:JSON.parse(JSON.stringify({...s,pause:true,last:Date.now()}))}}
function importShape(b){
 let x=b?.career;if(b?.format!=='BREWCREW2'||b.version!==1||x?.v!==2||!Number.isInteger(x.day)||x.day<1||x.day>100000||!Number.isFinite(x.t)||x.t<21600||x.t>108000||!Number.isFinite(x.cash)||!Number.isFinite(x.rate)||x.rate<1||x.rate>5||!Number.isInteger(x.seed)||!Number.isInteger(x.city?.site)||x.city.site<0||x.city.site>=locationsBC.length||!x.stats||!x.floor)return false
 if(!['staff','stock','guests','tables','cases','log','reports','debts','prices','gear','order','reviews'].every(k=>Array.isArray(x[k]))||x.staff.length>10||x.stock.length>goods.length||x.guests.length>100||x.cases.length>150||x.tables.length>20)return false
 return x.stock.every(a=>Array.isArray(a)&&a.every(l=>Number.isFinite(l.n)&&l.n>=0&&Number.isFinite(l.exp)))&&x.staff.every(a=>typeof a.name==='string'&&Number.isFinite(a.skill)&&Number.isFinite(a.pay))&&x.debts.every(d=>Number.isFinite(d.day)&&Number.isFinite(d.n)&&d.n>=0)
}
function cleanBackup(x,depth=0){
 if(depth>32)throw Error('Too deep');if(typeof x==='string')return x.slice(0,2000).replaceAll('<','‹').replaceAll('>','›').replaceAll('&','＆');if(Array.isArray(x))return x.map(v=>cleanBackup(v,depth+1));if(x&&typeof x==='object'){let o={};for(let [k,v] of Object.entries(x))if(!['__proto__','prototype','constructor'].includes(k))o[k]=cleanBackup(v,depth+1);return o}return x
}
function restoreBackup(b){
 if(!importShape(b))return false
 let old=s,next;try{next=cleanBackup(b.career)}catch{return false}
 try{s=next;initFloor();if(!estate()||!s.city.depth)throw Error('invalid');next=s}catch{s=old;return false}
 s=old;save();if(!archiveEntrySave())return false
 try{localStorage.setItem(key,JSON.stringify({...next,last:Date.now(),pause:true}));s=next}catch{return false}
 pause=true;speed=1;clock=0;focus='';dirty='';poses={};still='';cart=baseCart();lastQuick='';stripKey='';prev=performance.now();music();closePanel();notify('Карьера восстановлена. Время на паузе.');return true
}
function downloadBackup(){
 const b=new Blob([JSON.stringify(backupObject())],{type:'application/json'}),url=URL.createObjectURL(b),a=document.createElement('a')
 a.href=url;a.download='BREW-CREW-2-day-'+s.day+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function backupPanel(){
 return head('Сохранение на устройстве')+hint('Файл содержит карьеру, её помещение, инвентарь, команду и решения. Он не содержит паролей или реальных платежей. Не передавай файл, если не хочешь делиться прогрессом.')+
 btn('Скачать сохранение (.json)',downloadBackup,'Копия текущей кофейни.','primary')+
 head('Восстановить из файла')+'<input id="backupFile" type="file" accept=".json,application/json" aria-label="Файл сохранения">'+
 btn('Проверить и восстановить',async()=>{let file=$('backupFile').files?.[0];if(!file||file.size>3000000)return notify('Выбери JSON-файл игры до 3 МБ');try{let b=JSON.parse(await file.text());if(!importShape(b))return notify('Несовместимый файл карьеры');route('backupconfirm',b)}catch{notify('Не удалось прочитать файл')}},'Активная карьера будет сохранена в архиве.')
}
