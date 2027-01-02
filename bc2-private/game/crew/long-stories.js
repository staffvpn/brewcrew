// BREW ENGINE / ongoing stories. Persistent, separate RNG, calendar, non-modal correspondence.
// Text and consequences are authored by type; hidden causes and choices are independently sampled.
const longStories={
 lease:{group:'outside',title:'Нюансы с помещением',who:'Арендодатель',days:[25,65],cost:6500,signals:['Надо встретиться. Пока ничего серьёзного, но есть нюансы.','По зданию запросили документы. Про аренду пока не обещаю ничего.','У меня есть предложение на следующий срок. Сначала давай посмотрим, что получилось.'],choices:['Запросить договор и условия письменно','Внести обеспечительный платёж / оплатить юриста','Ничего не обещать до конкретики'],causes:['Здание действительно меняет собственника.','Арендодатель торговался с другим кандидатом.','Запрос был связан с обычной сверкой документов.'],good:'Условия удалось зафиксировать. Двери остаются твоими.',bad:'Собственник поднял ставку на следующий период. Придётся ужиматься или договариваться заново.'},
 rival:{group:'outside',title:'Через дорогу',who:'Соседи по району',days:[20,55],cost:4800,signals:['За углом ремонт. Рабочие заносят кофемашину. На двери пока ничего.','Новая точка открылась. У них акция на молочный кофе; знакомые обсуждают их ставки.','Скидочная кампания заканчивается. Они предлагают познакомиться.'],choices:['Сравнить цены, поговорить с гостями','Запустить адресное продвижение и удержание команды','Сохранить цены и ждать'],causes:['Конкурент строил обычный устойчивый бизнес.','Конкурент целился в твоих постоянников и команду.','У новой точки кончились деньги на акции.'],good:'Поток вернулся. Теперь район знает обе кофейни.',bad:'Часть потока осталась у новой точки; команда сравнивает зарплаты.'},
 olddebt:{group:'outside',title:'Счёт из прошлой жизни',who:'Незнакомый поставщик',days:[18,48],cost:3500,signals:['Здравствуйте. Кто у вас занимается старой задолженностью?','Прислали копию накладной с прежними реквизитами. Оригинала пока нет.','Бухгалтер поставщика прислал итог сверки. Говорит, что всё очень просто.'],choices:['Проверить даты, подписи и документы','Оплатить независимую сверку','Не признавать счёт до доказательств'],causes:['Часть поставки действительно не оплатили.','Счёт принадлежал другой точке прежнего владельца.','Поставщик попытался повторно выставить старую накладную.'],good:'Сверка закрыта без лишних платежей.',bad:'Подтверждена часть обязательств. В календарь добавлен счёт с отсрочкой.'},
 road:{group:'outside',title:'Здесь будут копать',who:'Районная рассылка',days:[25,70],cost:4200,signals:['Жителей предупредили о работах. Схемы прохода пока нет.','Возле привычного пути поставили ограждения. Часть прохожих теперь идёт другой дорогой.','Рабочие заканчивают этап. На схеме новый маршрут пешеходов.'],choices:['Посчитать поток по часам и уточнить проход','Оплатить указатели и местную рекламу','Переждать, не сливая бюджет'],causes:['Работы затянулись из-за коммуникаций.','Ограждения перенесли на другой участок.','Район получил удобный новый пешеходный маршрут.'],good:'После работ проход стал удобнее. Постоянники снова идут привычным маршрутом.',bad:'Ограждения ещё остаются. Поток восстанавливается медленно.'},
 complaint:{group:'outside',title:'Обращение принято',who:'Письмо по заведению',days:[15,45],cost:5600,signals:['Сообщили об обращении по работе кофейни. Подробностей пока нет.','Попросили уточнить документы и порядок уборки. Никто не назвал день проверки.','По обращению пришёл ответ. Теперь важно, что реально происходит в зале.'],choices:['Проверить журналы, чеки и маркировку','Оплатить аудит и генеральную уборку','Разобраться только при официальном запросе'],causes:['Обращение касалось реального нарушения.','Жалоба была преувеличена.','Обращение закрыли после уточнения.'],good:'Существенных нарушений по обращению не подтвердили.',bad:'Обнаружены проблемы в работе. Начислены игровые расходы на исправление.'},
 investor:{group:'outside',title:'Человек с деньгами',who:'Потенциальный партнёр',days:[20,60],cost:4500,signals:['Интересует ваше заведение. Можем обсудить вложения?','Предлагает оплатить развитие, но вопросы уже про меню и состав команды.','Партнёр прислал окончательные условия. Вроде всё неплохо, пока не дочитаешь до конца.'],choices:['Запросить условия и проверить партнёра','Оплатить юридическую проверку предложения','Отказаться от обещаний и сохранить контроль'],causes:['Партнёр хотел влиять на операционку.','Инвестор действительно искал спокойный проект.','У партнёра не оказалось заявленной суммы.'],good:'Условия прояснились. Можно развиваться без кабальных обязательств.',bad:'Переговоры сорвались. Потраченное время не вернуть, но управление осталось у тебя.'},
 viral:{group:'outside',title:'Вас обсуждают',who:'Районный чат',days:[15,40],cost:3900,signals:['В районном чате всплыло видео из кофейни. Пока просмотров немного.','Публика спорит, кто прав. Часть людей советует не заходить, другие идут посмотреть.','Обсуждение постепенно стихает. Осталось то, что гости запомнили на самом деле.'],choices:['Разобраться с фактами и ответить спокойно','Оплатить работу с отзывами и сервисом','Не разгонять скандал ответами'],causes:['Видео сняли после настоящего конфликта.','В публикации вырезали важный контекст.','Локальный скандал разошёлся ради просмотров.'],good:'Разговор переключился на саму кофейню. Некоторые гости стали постоянными.',bad:'Негатив закрепился в отзывах и сарафане.'},
 rat:{group:'inside',title:'Куда делось молоко',who:'Инвентаризация',days:[8,24],need:'stock',cost:1900,signals:['Остатки не сходятся с пересчётом. Небольшая разница, но уже не первая.','Появилась ещё одна недостача. Кто-то очень убедительно объясняет, что так и было.','Сверка готова: закупки, списания и фактический остаток.'],choices:['Сверить партии и журнал','Оплатить контроль остатков','Не обвинять никого без доказательств'],causes:['Продукт уходил без списания на стафф.','Часть товара неправильно приняли.','Ошибку сделали при инвентаризации, а не при выдаче.'],good:'Причину нашли. Остатки теперь под контролем.',bad:'Недостача повторилась. Придётся списать реальный остаток.'},
 affair:{group:'inside',title:'Служебный пиздец',who:'Команда',days:[8,26],need:'pair',cost:2300,signals:['Двое сотрудников ведут себя так, будто рабочий чат вообще не рабочий.','Они спорят. Коллеги уже делятся на стороны, хотя никто не просил.','Пора разобраться с графиком и рабочими границами.'],choices:['Поговорить с каждым отдельно','Оплатить подмену и развести их смены','Не лезть в личную жизнь'],causes:['Отношения закончились и конфликт перешёл на работу.','Они просто скрывали личные планы.','Коллеги сами раздули слух.'],good:'Они договорились отделять работу от личного.',bad:'Доверие упало, обоим сложнее работать вместе.'},
 neighbors:{group:'inside',title:'Соседи заебали',who:'Соседи сверху',days:[10,35],cost:3200,signals:['Сосед говорит, что с утра слышно кофемолку. Просит «по-нормальному».','В общий чат дома попало обращение. Теперь мешает уже всё: дверь, музыка, курильщики.','Предложили встретиться и зафиксировать, что именно беспокоит дом.'],choices:['Выяснить источник шума и договориться','Оплатить регулировку двери и шумоизоляцию','Не реагировать на эмоциональные сообщения'],causes:['Один из источников шума действительно был в кофейне.','Жильцы ошиблись с другим помещением.','Соседам не нравилось само заведение.'],good:'Договорились о правилах, соседи стали заходить за кофе.',bad:'Конфликт не закрыт: часть соседей перестала ходить.'},
 star:{group:'inside',title:'Незаменимый мудак',who:'Старший на баре',days:[8,30],need:'skilled',cost:3300,signals:['Самый сильный сотрудник начинает решать, кто и как будет работать, не спрашивая тебя.','Коллеги устали от замечаний. При этом у него лучшие показатели.','Он предлагает свои условия. Команда ждёт, когда ты определишь правила.'],choices:['Обсудить полномочия и конкретные показатели','Оплатить обучение и выстроить старшинство','Оставить всё как есть: смена справляется'],causes:['Сотрудник устал тащить других.','Ему нравится власть без ответственности.','Команда недооценивала его работу.'],good:'Полномочия разделили. Работать стало спокойнее.',bad:'Сотрудник обиделся, команда потеряла доверие.'},
 regular:{group:'inside',title:'Гость, который здесь живёт',who:'Постоянные гости',days:[10,26],need:'regular',cost:1600,signals:['Постоянник стал оставаться на несколько часов. Команда уже узнаёт его по шагам.','Другие гости спрашивают про свободный стол. Постоянник начинает считать место своим.','Пора решить, что для заведения значит постоянный гость.'],choices:['Поговорить о столах и привычках','Ввести удобные условия для постоянников','Ничего не менять, если человек заказывает'],causes:['Гость временно потерял привычное рабочее место.','Он считал кофейню своей переговорной.','Ему просто нравились люди в зале.'],good:'Договорились о понятных правилах. Лояльность выросла.',bad:'Постоянник обиделся и перестал приходить на некоторое время.'},
 chat:{group:'inside',title:'Коллектив против тебя',who:'Команда',days:[12,32],need:'pair',cost:2700,signals:['Во время разговора два сотрудника одновременно убрали телефоны.','В общении появились одинаковые фразы. Кто-то обсуждает график отдельно от тебя.','Команда хочет поговорить без владельца и без гостей.'],choices:['Собрать обратную связь без обвинений','Оплатить подмену, пересмотреть график','Считать это нормальным рабочим разговором'],causes:['Команда обсуждала несправедливую нагрузку.','Один сотрудник собирал поддержку для ультиматума.','Они готовили сюрприз и сами породили слухи.'],good:'Разговор вернул часть доверия. Договорённости записаны.',bad:'Часть команды продолжает действовать за твоей спиной.'},
 fans:{group:'inside',title:'Кофейня для ебанутых',who:'Районные постоянники',days:[10,35],need:'fans',cost:2800,signals:['Гости пересказывают грубые шутки бариста. Некоторым очень нравится.','Появляются люди, которые приходят именно за перепалкой. Другие просят потише.','Заведение начинает ассоциироваться с характером, который сложился почти без тебя.'],choices:['Определить границы юмора','Оплатить тренинг и собрать обратную связь','Оставить грубую атмосферу частью бренда'],causes:['Публика воспринимала юмор как фишку.','Некоторые приходили только провоцировать персонал.','Шутки были смешными, но сервис проваливался.'],good:'Новый характер заведения стал осознанным, а не случайным.',bad:'Часть гостей отвернулась; команда получила неприятные отзывы.'}
}
const longNow=()=>s.day*86400+s.t
function longState(){
 let z=s.city.longStories
 if(!z)z=s.city.longStories={schema:1,rng:Math.floor(hashUnit((estate()?.seed??s.seed)>>>0,86291)*4294967296)>>>0,seq:0,active:[],archive:[],seen:{},next:{outside:longNow()+180+Math.floor(hashUnit((estate()?.seed??s.seed)>>>0,86292)*420),inside:(s.day+2)*86400+25200},effects:[]}
 return z
}
function longRoll(){let z=longState();z.rng=(Math.imul(z.rng,1664525)+1013904223)>>>0;return z.rng/4294967296}
function longEligible(k){if(typeof progressStoryLevel==='function'&&!progressAllowed(progressStoryLevel(k)))return false;let d=longStories[k],team=s.staff.filter(a=>!a.temp&&!a.away);if(k==='viral')return !!(s.city.social?.log.some(e=>e.issue?.type==='guest'&&e.issue.guest)||s.reviews.some(r=>r.stars<=2));switch(d.need){
 case 'stock':return amount(1)>=500||amount(0)>=100
 case 'pair':return k==='affair'&&typeof genderCompatible==='function'?team.some(a=>team.some(b=>a!==b&&genderCompatible(a,b))):team.length>=2
 case 'skilled':return team.some(a=>a.skill>=78)
 case 'regular':return s.city.members.some(m=>m.visits>=2)
 case 'fans':return (s.city.social?.fans||0)>=2||(s.city.social?.edge||0)>35
 default:return true
}}
function longWeight(k){let u=s.city;return ({lease:1.2,rival:profile().traffic>1?1.5:.65,olddebt:s.day<16?1.25:.6,road:profile().traffic>1?1.15:.8,complaint:1+u.dirt/50+(u.marks?.miss||0)*.05,investor:s.rate>4.4?1.25:.6,viral:.6+(u.social?.offended||0)*.12,rat:1.2,affair:.8,neighbors:1,star:1.3,regular:1,fans:1.2,chat:1.1})[k]||1}
function longChoose(group){let z=longState(),opts=Object.keys(longStories).filter(k=>longStories[k].group===group&&longEligible(k)&&(!z.seen[k]||s.day-z.seen[k]>130));if(!opts.length)return null
 let total=opts.reduce((v,k)=>v+longWeight(k),0),r=longRoll()*total;return opts.find(k=>(r-=longWeight(k))<=0)||opts.at(-1)}
function longNote(a,msg,unread=true){a.messages.unshift({day:s.day,t:s.t,text:msg});a.unread=unread;record('Переписка · '+longStories[a.type].who+' · '+msg)}
function longEffect(a,kind,value,days){let z=longState();z.effects=z.effects.filter(e=>!(e.id===a.id&&e.kind===kind));if(value)z.effects.push({id:a.id,kind,value,until:s.day+days})}
function longValue(kind){return (s.city.longStories?.effects||[]).filter(e=>e.kind===kind&&s.day<e.until).reduce((n,e)=>n+e.value,0)}
function longDemand(){return clamp(1+longValue('traffic')+longValue('support'),.45,1.35)}
function longRent(){return Math.round(longValue('rent'))}
function longSpeed(){return clamp(1+longValue('speed'),.72,1.12)}
function longStaff(a){return (a.actors||[]).map(uid=>s.staff.find(p=>p.uid===uid)).filter(Boolean)}
function longTrust(a,delta){let workers=a.actors?.length?longStaff(a):s.staff;for(let p of workers)p.trust=clamp(p.trust+delta,0,100)}
function longStock(){let i=amount(1)>=500?1:0,n=Math.min(amount(i),i===1?750:100);if(n){s.stats.loss+=drawLot(i,n);return goods[i][0]+' · '+n+' '+goods[i][1]+' списано'}return 'Фактического остатка для списания уже нет'}
function longStart(type){
 if(!longEligible(type))return null
 let z=longState(),d=longStories[type],length=Math.round((d.days[0]+Math.floor(longRoll()*(d.days[1]-d.days[0]+1)))*(typeof progressLevel==='function'?1+(progressLevel()-1)*.025:1)),cause=Math.floor(longRoll()*3),team=s.staff.filter(p=>!p.temp&&!p.away);team.forEach(staffLife)
 if(d.need==='skilled')team=team.filter(p=>p.skill>=78).sort((a,b)=>b.skill-a.skill)
 if(d.need==='pair'&&longRoll()<.5)team.reverse();if(type==='affair'&&typeof genderCompatible==='function'){let a=team.find(a=>team.some(b=>a!==b&&genderCompatible(a,b)));team=[a,team.find(b=>b!==a&&genderCompatible(a,b))].filter(Boolean)}
 let a={id:++z.seq,type,start:s.day,phase:0,at:longNow(),next:(s.day+Math.max(3,Math.floor(length*.30)))*86400+28800+Math.floor(longRoll()*22000),end:s.day+length,cause,roll:longRoll(),messages:[],decisions:[],unread:true,actors:['pair','skilled'].includes(d.need)?team.slice(0,d.need==='pair'?2:1).map(p=>p.uid):[],member:d.need==='regular'?s.city.members.map((m,i)=>[m.visits,i]).sort((a,b)=>b[0]-a[0])[0][1]:null}
 if(typeof worldStoryTiming==='function')worldStoryTiming(a);a.pulseAt=(s.day+(d.group==='outside'?4:2)+Math.floor(longRoll()*4))*86400+39000;z.active.push(a);z.seen[type]=s.day
 longNote(a,d.signals[0]+(a.actors.length?' В разговоре фигурируют: '+longStaff(a).map(p=>p.name).join(', ')+'.':a.member!=null?' Речь о постояннике: '+knownGuests[a.member].name+'.':''))
 if(type==='rat'&&cause!==2)longNote(a,'При пересчёте: '+longStock()+'.')
 return a
}
function longAdvance(a){
 let d=longStories[a.type],z=longState()
 if(a.actors.length&&longStaff(a).length<a.actors.length){longFinish(a,true,'После изменений в команде прежний конфликт потерял смысл.');return}
 if(a.phase===2){longFinish(a);return}
 a.phase++;a.at=longNow();a.next=a.phase===1?(a.end-2)*86400+32400:a.end*86400+36000
 longNote(a,d.signals[a.phase])
 if(a.phase===1){
  const lasts=Math.max(2,a.end-s.day+1)
  if(a.type==='road')longEffect(a,'traffic',-.3-longRoll()*.12,lasts)
  if(a.type==='rival'){longEffect(a,'traffic',-.16-longRoll()*.16,lasts);longTrust(a,-4)}
  if(a.type==='viral')longEffect(a,'traffic',a.cause===2?.18:-.14,lasts)
  if(['chat','affair','star'].includes(a.type)){longEffect(a,'speed',-.09,lasts);longTrust(a,-5);let p=longStaff(a);if(p.length===2)bond(p[0],p[1]).value=clamp(bond(p[0],p[1]).value-8,0,100)}
  if(a.type==='neighbors')longEffect(a,'traffic',-.10,lasts)
  if(a.type==='rat'&&a.cause!==2)longNote(a,'Повторный пересчёт: '+longStock()+'.')
  if(a.type==='regular'){let m=s.city.members[a.member];m.reserve=true}
 }
}
function longDecide(id,choice){
 let a=longState().active.find(x=>x.id===id);if(!a||![0,1,2].includes(choice)||a.decisions.some(d=>d.phase===a.phase))return false
 let d=longStories[a.type];if(choice===1&&!spend(d.cost,'Переписка · '+d.title))return false
 a.decisions.push({phase:a.phase,choice,day:s.day});if(typeof progressEarn==='function')progressEarn('story',choice===2?3:12)
 if(choice===1){if(['road','rival','viral','neighbors'].includes(a.type))longEffect(a,'support',.10,Math.max(3,a.end-s.day+1))
  if(a.type==='complaint'){s.city.dirt=Math.max(0,s.city.dirt-24);s.city.checked=true}
  if(d.need==='pair'||d.need==='skilled')longTrust(a,4)
  if(a.type==='fans'){let q=socialState();q.edge=clamp(q.edge-5,0,100)}
 }
 longNote(a,choice===0?'Ты запросил подробности. Ответ может прийти не сразу.':choice===1?'Оплата проведена. Вопрос взят в работу.':'Ты решил не торопиться. Пока ситуация развивается сама.',false)
 return true
}
function longFinish(a,force,explanation){
 let z=longState(),d=longStories[a.type],choices=a.decisions,probe=choices.filter(x=>x.choice===0).length,commit=choices.filter(x=>x.choice===1).length,wait=choices.filter(x=>x.choice===2).length
 let chance=.31+probe*.11+commit*.12+wait*(a.cause===2?.12:-.035)+(a.cause===2?.17:a.cause===1?.05:-.07)
 if(a.type==='complaint')chance+=(s.city.dirt<25?.17:-.13)+(s.city.autoReceipt?.09:0)
 if(a.type==='viral'||a.type==='rival')chance+=(s.rate-4.2)*.14
 if(['star','chat','affair'].includes(a.type)){let workers=longStaff(a);chance+=workers.length?(workers.reduce((n,p)=>n+p.trust,0)/workers.length-50)*.004:0}
 let good=force??(a.roll<clamp(chance,.08,.92)),type=a.type
 z.effects=z.effects.filter(e=>e.id!==a.id)
 if(!explanation){
  longNote(a,d.causes[a.cause],false)
  if(typeof worldStoryResolve==='function')worldStoryResolve(a,good);if(['festival','branddeal'].includes(type)){longEffect(a,'traffic',good?.16:-.12,24);if(!good)s.debts.push({day:s.day+10,n:d.cost/2,label:'Расчёт по партнёрству'});else s.city.local=clamp(s.city.local+5,-28,25)}
  if(type==='lease'&&!good)longEffect(a,'rent',Math.max(200,Math.round(place().rent*.18)),30)
  if(type==='road'||type==='rival'||type==='viral'||type==='neighbors')longEffect(a,'traffic',good?.08:(type==='road'?-.23:-.15),good?20:22)
  if(type==='olddebt'&&!good){let n=7000+Math.round(longRoll()*10000);s.debts.push({day:s.day+10,n,label:'Сверка старого счёта'});longNote(a,'К оплате через 10 дней · '+money(n),false)}
  if(type==='complaint'&&!good){s.debts.push({day:s.day+7,n:4800,label:'Исправление замечаний'});s.city.dirt=Math.max(0,s.city.dirt-15)}
  if(type==='investor'&&good&&a.cause===1){a.offerUntil=s.day+10;longNote(a,'Предложение: займ 35 000 ₽, возврат 38 500 ₽ через 45 дней. Решение за тобой.',false)}
  if(type==='rat'&&!good)longNote(a,longStock(),false)
  if(['star','chat','affair'].includes(type)){longTrust(a,good?9:-13);let p=longStaff(a);if(p.length===2)bond(p[0],p[1]).value=clamp(bond(p[0],p[1]).value+(good?12:-12),0,100);if(!good)longEffect(a,'speed',-.08,12)}
  if(type==='regular'){let m=s.city.members[a.member];m.reserve=false;m.loyalty=clamp(m.loyalty+(good?2:-3),-4,9);if(!good)m.next=s.day+12}
  if(type==='fans'){let q=socialState();q.edge=clamp(q.edge+(good?8:-6),0,100);s.city.local=clamp(s.city.local+(good?4:-5),-28,25)}
  if(type==='viral'||type==='fans'){s.rate=clamp(s.rate+(good?.05:-.12),1,5);s.reviews.unshift({day:s.day,stars:good?5:2,text:good?'Разобрались нормально. Теперь понимаю, зачем сюда ходят.':'После всей истории отношение к гостям не изменилось.'});s.reviews.length=Math.min(24,s.reviews.length)}
 }
 a.finished=s.day;a.good=good;if(typeof progressEarn==='function'&&choices.length)progressEarn('story',good?28:10);longNote(a,explanation||(good?d.good:d.bad));z.active=z.active.filter(v=>v!==a);z.archive.unshift(a);z.archive.length=Math.min(40,z.archive.length);z.next[d.group]=(s.day+5+Math.floor(longRoll()*10))*86400+26400
}
// Small off-cycle signals are grounded in the current cafe state. No repeated modal alert.
function longPulse(a){
 let d=longStories[a.type],p=longStaff(a),m=s.city.members[a.member],q=s.city.social,prior=s.reports[0],flow=prior?.flow?Object.values(prior.flow).reduce((n,r)=>n+(r.visits||0),0):0
 let options={
 lease:[a.phase?'Документы всё ещё на согласовании. У арендодателя пока нет точной даты.':'Ответа на последнее сообщение пока нет.',s.cash<place().rent*7?'Бухгалтер напоминает: резерв меньше недельной аренды.':'Бухгалтер проверил резерв на аренду. Пока ничего не меняется.'],
 rival:[a.phase?'У новой точки объявление об акции.':'За углом продолжается ремонт.',flow?'Вчера у нас было '+flow+' фактических визитов. Сравнить с соседями пока нечем.':'Соседи пока не делятся своими цифрами.'],
 olddebt:['Поставщик попросил ещё немного времени на архив накладных.',s.city.slips.some(x=>!x.resolved)?'Есть и текущие несверенные поставки. Не перепутай разные счета.':'По текущей приёмке открытых расхождений нет.'],
 road:[a.phase?'Ограждения ещё стоят. Дату открытия прохода уточняют.':'Рабочие расклеили объявления.',flow?'Вчера зашли '+flow+' гостей. Район постепенно привыкает к маршруту.':'Пока рано судить о новом потоке.'],
 complaint:[s.city.dirt>45?'В зале сейчас не лучшая чистота. Если придут — будет что показать.':'Состояние зала сейчас лучше. Это хотя бы в твоих руках.',s.city.autoReceipt?'Авточек включён. С этим вопросом спокойнее.':'Касса: чеки по-прежнему зависят от работы смены.'],
 investor:['Партнёр просит свежий отчёт. Обязательств пока нет.',prior?'За последнюю закрытую смену выручка '+money(prior.sales)+'. Он обсуждает именно её.':'Он ждёт первых цифр.'],
 viral:[s.rate<4?'Рейтинг просел. Обсуждение не помогает.':'Рейтинг пока держится, но тема в чате не умерла.',q?.offended?'В памяти зала уже есть недовольные грубыми шутками.':'Новых поводов для скандала пока не видно.'],
 rat:[amount(1)<500?'Молока осталось мало. Проверять нужно фактические партии.':'Молоко на складе есть. Сверка пока не закрыта.','Команда предлагает вести списания отдельно от стаффа.'],
 affair:[p.length===2&&bond(p[0],p[1]).value<40?'Рабочие отношения между ними явно ухудшились.':'При гостях пока обходятся без открытого скандала.','График следующей недели снова заставляет задуматься.'],
 neighbors:[s.city.dirt>40?'Соседи снова упомянули входную группу. В заведении сейчас тоже грязно.':'Внутри порядок. О договорённости по шуму ещё не сообщили.','Сосед предложил обсудить вопрос после своей работы.'],
 star:[p[0]&&p[0].trust<45?'Доверие сильного сотрудника заметно упало.':'Сотрудник пока остаётся в команде.',p[0]?'У '+p[0].name+' ставка '+money(p[0].pay)+' за смену. Подмена стоит денег.':'Смену сейчас тянут другие.'],
 regular:[m?'Постоянник приходил уже '+m.visits+' раз. Не каждый раз занимал стол.':'Новый визит пока не отмечен.',m&&m.loyalty<0?'У гостя накопились претензии.':'Пока сохраняются нормальные отношения.'],
 chat:[p.length&&p.some(a=>a.trust<40)?'В команде есть явное недоверие.':'В смене пока работают, хотя разговор отложили.','Переписку никто не показал. Догадки остаются догадками.'],
 fans:[q?'В зале запомнили '+q.fans+' положительных и '+q.offended+' отрицательных реакций на юмор.':'Реакций пока мало.',s.rate>4.5?'Оценка пока держится. Это не значит, что всем нравится грубость.':'Оценка уже не идеальная, и юмор — не единственная причина.']
 }[a.type]
 // One signal per pulse, alternate to avoid repeating within the chapter.
 let lines=options||['Ответ пока не поступил. Условия ещё обсуждаются.','Поступит новое сообщение, когда появятся конкретные обстоятельства.'];let msg=lines[(a.pulses||0)%lines.length];a.pulses=(a.pulses||0)+1
 if(!a.messages.slice(0,3).some(m=>m.text===msg))longNote(a,msg)
 a.pulseAt=(s.day+(d.group==='outside'?5:3)+Math.floor(longRoll()*5))*86400+39600
}
function longTick(){
 if(s.start||s.night||s.city.opening||s.city.failed)return
 let z=longState(),now=longNow()
 z.effects=z.effects.filter(e=>e.until>s.day)
 for(let a of [...z.active])if(now>=a.next)longAdvance(a);else if(now>=(a.pulseAt??(s.day+1)*86400)&&a.phase<2)longPulse(a)
 if(typeof worldStorySchedule==='function')worldStorySchedule(z,now);for(let group of (typeof world24==='function'?['outside','inside','wild']:['outside','inside']))if(now>=z.next[group]&&!z.active.some(a=>longStories[a.type].group===group)){
  let k=longChoose(group);if(k)longStart(k);else z.next[group]=now+86400
 }
}
function longGuestStay(g){return (s.city.longStories?.active||[]).some(a=>a.type==='regular'&&a.member===g.member&&g.member!=null)?1500:0}
function longAcceptOffer(a){
 if(!a.offerUntil||s.day>a.offerUntil||a.accepted)return false
 a.accepted=true;s.cash+=35000;s.debts.push({day:s.day+45,n:38500,label:'Партнёрский займ'});longNote(a,'Деньги поступили. Возврат через 45 дней.',false);return true
}
function longUnread(){let z=s.city.longStories;return z?[...z.active,...z.archive].filter(a=>a.unread).length:0}
function longPanel(){
 let z=s.city.longStories;if(!z)return hint('Переписка появится после открытия. Здесь будут сообщения, которые не требуют немедленного ответа.')
 return hint('Долгие истории развиваются между сменами. Можно отвечать, ждать или ничего не делать.')+head('В процессе')+(z.active.map(a=>btn((a.unread?'• ':'')+longStories[a.type].title,()=>route('long:'+a.id),html(a.messages[0].text))).join('')||hint('Пока нет новой переписки.'))+(z.archive.length?head('Архив')+z.archive.map(a=>btn((a.unread?'• ':'')+longStories[a.type].title,()=>route('long:'+a.id),'День '+a.finished+' · '+html(a.messages[0].text))).join(''):'')
}
function longThread(id){
 let z=longState(),a=[...z.active,...z.archive].find(x=>x.id===id);if(!a)return hint('Переписка недоступна.')
 a.unread=false;let d=longStories[a.type],selected=a.decisions.find(x=>x.phase===a.phase)
 return head(d.who)+a.messages.map(m=>'<div class="long-message"><small>День '+m.day+' · '+time(m.t)+'</small><p>'+html(m.text)+'</p></div>').join('')+(!a.finished&&!selected?head('Что делать')+d.choices.map((t,i)=>btn(t+(i===1?' · '+money(d.cost):''),()=>{if(longDecide(a.id,i))update()},i===0?'Запросить информацию':i===1?'Реальный расход со счёта':'Без расхода и обещаний')).join(''):!a.finished?hint('Ответ отправлен. Подождём продолжения.'):hint('Переписка завершена.'))+(a.offerUntil>=s.day&&!a.accepted?btn('Принять займ · 35 000 ₽',()=>{if(longAcceptOffer(a))update()},'Вернуть 38 500 ₽ через 45 дней'):'' )
}
