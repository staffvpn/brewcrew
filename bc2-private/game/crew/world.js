// BREW ENGINE 1.4 — market, 24-hour schedule and causal shift incidents.
function world24(){return true}
let worldOfferChoice=null
function worldMarketSeed(i){return (Math.floor(Date.now()/604800000)*104729+i*73121+19027)>>>0}
function worldState(){return s.city.world??={schema:1,seq:0,next:0,nextMedium:0,cool:{},solved:0,missed:0,history:[],slow:false,nightDay:0}}
function cafeName(){return s.city.name||'BREW CREW'}
function worldNamePanel(){return hint('Название на вывеске, без изменения стиля и планировки.')+'<input class="world-name" id="cafeRename" maxlength="24" value="'+html(cafeName()).replaceAll('"','&quot;')+'">'+btn('Сохранить название',()=>{s.city.name=$('cafeRename').value.trim().slice(0,24)||'BREW CREW';estate().rev++;save();done('Вывеска обновлена')},'','primary')}
function worldPrepare(i,seed){
 let z=worldState(),loc=locationsBC[i],offer=propertyOffer(i,seed);
 s.city.name='BREW CREW';z.inherited=loc.kind==='empty'?0:.30;z.inheritedRating=loc.kind==='manager'?4.6:2.6+hashUnit(seed,33)*2.1
 if(loc.kind==='buy'){s.rate=4.2*(1-z.inherited)+z.inheritedRating*z.inherited;let n=hashUnit(seed,89); if(n<.12){let debt=12000+Math.round(hashUnit(seed,90)*44000);z.handover={kind:'debt',n:debt,at:0}}else if(n<.27){z.handover={kind:'equipment',n:35000+Math.round(hashUnit(seed,91)*25000),at:0}}else if(n<.53){z.handover={kind:'staff',at:0}}}
 if(loc.kind==='manager')z.handover={kind:'wages',at:0}
 if(loc.kind==='empty'){s.city.dirt=Math.round(propertyProfiles[i].finish[0]*.45);s.city.sink=false}
 else if(loc.kind==='buy'){s.city.dirt=Math.round(propertyProfiles[i].finish[0]*.55);s.city.sink=hashUnit(seed,20)<.45}
}
function worldApplyOffer(i,seed){const x=worldOfferChoice;if(!x||x.site!==i||x.seed!==seed)return;let p=estate();p.inspected=!!x.inspected;if(x.rent)p.rent=x.rent;if(x.name)s.city.name=x.name.trim().slice(0,24)||'BREW CREW';worldOfferChoice=null}
function worldLaunch(){let z=worldState();if(z.handover){z.handover.at=longNow()+1200;record('При передаче ключей остались невыясненные документы. Ответ обещали после открытия.')}z.openedAt=longNow();z.next=longNow()+900;z.nextMedium=z.next+1800;let l=longState();l.next.outside=longNow()+1440;l.next.inside=longNow()+3600;l.next.wild=longNow()+5400}
function worldStaffCap(){return progressLevel()>=20?10:progressLevel()>=10?8:6}
function worldNightWorker(){
 let day=s.day,workers=s.staff.filter(a=>a.job==='Бариста'&&!a.away&&!a.temp&&!a.relief&&a.rushAbsentDay!==day);if(workers.some(a=>staffLife(a).shift==='night'))return null
 let eligible=workers.filter(a=>!staffLife(a).manualShift&&staffLife(a).shift==='full')
 // Rotation never removes the only day worker. One barista works an extended day if solo; manager can cover at night.
 return workers.length>=2&&eligible.length?eligible[(day-1)%eligible.length]:null
}
function worldShift(a,p){let h=s.t/3600,night=h>=23;let kind=p.shift;if(a===worldNightWorker())kind='night';return kind==='night'?night:kind==='full'?!night:kind==='early'?h>=6&&h<15:kind==='late'?h>=14&&h<23:false}
function worldShiftPay(a){let p=staffLife(a),k=a===worldNightWorker()?'night':p.shift;return (k==='night'?.72:k==='full'?1:.63)*worldLaborIndex()}
function worldDemandBase(h,base){
 let loc=s.city.site,night=h<6||h>=23;
 if(night)base=([5,3,2,2,3,6][h]||4)*([1.5,.75,.9,.45,1.9,.25,.5,.75,.25,.65][loc]||1);
 else base*=.115;
 if(night)base*=.23;
 let d=new Date(Date.UTC(2026,6,2+s.day)),weekend=[0,6].includes(d.getUTCDay()),summer=d.getUTCMonth()>=4&&d.getUTCMonth()<=8;
 if(loc===5&&weekend)base*=.32;if(loc===8)base*=summer&&s.weather!==1?1.55:.56;if(loc===9&&summer)base*=.65;
 if(typeof estate==='function'&&estate()?.area>65)base*=1.1;
 return base
}
function worldQueueCap(){return Math.min(34,7+Math.floor(progressLevel()*.72)+Math.floor((estate()?.area||45)/24))}
function worldCandidate(a){let skill=a.skill,level=progressLevel();a.pay=Math.max(2300,Math.round((a.pay*(.85+rnd()*.32)+Math.max(0,skill-70)*12+level*13+place().rent*.018)/100)*100);a.askPay=a.pay;a.negotiations=0}
function worldWagePanel(a){a.askPay??=a.pay;return '<blockquote>— За смену я хочу '+money(Math.round(a.askPay*worldLaborIndex()))+'. '+(a.pay!==a.askPay?'Договорились на '+money(Math.round(a.pay*worldLaborIndex()))+'.':'На меньшую ставку ещё надо договариваться.')+'</blockquote>'+(!a.negotiations?btn('Предложить '+money(Math.round(a.askPay*.90/100)*100*worldLaborIndex()),()=>{a.negotiations=1;let p=clamp(.65-(a.skill-50)*.008+(progressLevel()-1)*.008,.12,.8);if(rnd()<p){a.pay=Math.round(a.askPay*.9/100)*100;notify('Кандидат согласился.')}else{notify('Кандидат не согласен. Исходная ставка остаётся.')}update()},'Может отказаться от снижения.'):hint('Ставку уже обсудили.'))}
function worldActor(c){return s.staff.find(a=>a.uid===c.uid)}
function worldGuest(c){return s.guests.find(g=>g.id===c.worldGuest&&g.stage!=='exit')}
const worldCases={
 guest:{who:'Гость',lines:['Я заказал кофе, а не место в пенсионной очереди.','Можно уже узнать, кто из вас отвечает за кофе? Вас вроде много.','Я просил горячий, а не тёплое воспоминание о кофе.','Я не опаздывал, пока не пришёл к вам.'],opts:['Извиниться и ускорить заказ','Вернуть деньги за заказ','Сказать, что все ждут'],why:['Приоритет и стресс команды','Потеря оплаченного чека','Риски отзыва']},
 laptop:{who:'Гость с ноутбуком',lines:['Мы тут созваниваемся. Можно вашу кофемолку потише?','А вы можете попросить всех не разговаривать? У меня важный колл.','Я тут с утра. Розетка уже почти моя.'],opts:['Договориться о времени за столом','Предложить купить ещё напиток','Попросить уступить стол'],why:['Освободит стол позже','Возможна новая продажа','Может обидеться']},
 staff:{who:'Сотрудник',lines:['Я не торможу. Я работаю с уважением к собственному выгоранию.','А чего я один за кофе и за совесть всей смены?','Сейчас мне скажут «мы команда», и я снова помою всё один.','Если ещё один человек скажет «мне как вчера», я стану вчерашним сотрудником.'],opts:['Спокойно распределить задачи','Жёстко потребовать работать','Дать короткий перерыв'],why:['Доверие и темп','Быстрее, но конфликт возможен','Пост временно без человека']},
 wash:{who:'Мойка',lines:['Кто оставил кружку под стойкой? Она там уже прописалась.','Посуды столько, будто вы тут крестины провели.','Гениальная идея: поставить грязную чашку рядом с чистой. Кто это придумал?'],opts:['Самому помочь с посудой','Попросить сотрудника заняться уборкой','Оставить до затишья'],why:['Время управляющего','Отвлечение сотрудника','Грязь и посуда копятся']},
 stock:{who:'Склад',lines:['Остатки у нас оптимистичные. Если наливать мысленно, молока хватит.','Прекрасная новость: стакан есть. Содержимого почти нет.','Кофе осталось ровно на «попробовать, как у вас».'],opts:['Срочно докупить партию','Временно убрать напиток из меню','Продолжать до последнего'],why:['Розничная цена выше','Потеря части спроса','Вероятны отказы']},
 receipt:{who:'Касса',lines:['Чек? Я думал, терминал эту бумажку для красоты выплюнул.','Гость попросил чек. Наш сотрудник попросил его посмотреть в телефон.'],opts:['Выдать чек и проверить кассу','Поговорить с бариста','Не трогать'],why:['Снять конкретный риск','Изменится отношение','Проверка может застать нарушение']},
 mess:{who:'Зал',lines:['Похоже, этот стол с утра пережил два развода и один круассан.','Гость ушёл. Половина его завтрака осталась на полу.','Стол ещё не убран. Зато у него теперь собственная экосистема.'],opts:['Убрать самому','Поручить уборку','Отложить'],why:['Время управляющего','Рабочая задача','Рейтинг может пострадать']},
 complaint:{who:'Гость',lines:['Мне не надо извинений. Мне надо понять, за что тут триста рублей.','Это мой второй заказ. Первый, видимо, был благотворительностью.','Странное место. Заказ принимают быстрее, чем признают ошибку.'],opts:['Переделать напиток за счёт кофейни','Вернуть деньги','Объяснить позицию заведения'],why:['Сырьё и время','Потеря выручки','Не всегда помогает']},
 equipment:{who:'Бар',lines:['Кофемашина звучит, как мой отец перед разводом.','На выдаче что-то капает. Очень надеюсь, что это не деньги.'],opts:['Профилактика · 1 800 ₽','Ограничить нагрузку на 10 минут','Продолжить работу'],why:['Снизить износ','Временно меньше заказов','Риск поломки']}
}
function worldEligible(){
 let crew=s.staff.filter(a=>!a.away&&depthShiftAllowed(a)&&a.until<=s.t),gs=s.guests.filter(g=>g.stage!=='exit'&&!g.bulk),q=gs.filter(g=>['queue','pay','paid','brew','pickup'].includes(g.stage)),out=[];
 for(let g of q)if(s.t-g.born>75)out.push(['guest',null,g,0,2]);
 for(let g of gs.filter(g=>g.stage==='drink'&&g.laptop))out.push(['laptop',null,g,0,1.8]);
 for(let a of crew)if(a.job==='Бариста'||a.job==='Повар')out.push(['staff',a,null,0,1.3+a.stress/55]);
 if(s.city.dishes>=2)out.push(['wash',crew.find(a=>a.job==='Мойщица')||null,null,0,2]);
 let i=[0,1,2,3].filter(i=>amount(i)>0&&amount(i)<[650,2700,4,8][i]).sort((a,b)=>amount(a)/[650,2700,4,8][a]-amount(b)/[650,2700,4,8][b])[0];if(i!=null)out.push(['stock',null,null,i,3])
 for(let g of gs.filter(g=>g.noCheck))out.push(['receipt',null,g,0,3]);
 if(s.city.dirt>=20||s.tables.some(t=>t>0))out.push(['mess',null,null,0,2]);
 for(let g of gs.filter(g=>g.stage==='pickup'||g.stage==='drink'&&s.t-g.born>220))out.push(['complaint',null,g,0,1]);
 if(s.wear>=35&&machineJobs().length)out.push(['equipment',crew.find(a=>a.job==='Бариста')||null,null,0,2]);
 return out
}
function worldMakeCase(z,medium){
 let now=longNow(),eligible=worldEligible().filter(([type,a,g])=>!s.cases.some(c=>c.kind==='world'&&(c.worldType===type||a&&c.uid===a.uid||g&&c.worldGuest===g.id))&&!(z.cool[type]>now))
 if(medium){let m=eligible.filter(x=>['stock','equipment','complaint','receipt','staff'].includes(x[0]));if(m.length)eligible=m}
 if(!eligible.length)return false;
 let total=eligible.reduce((n,x)=>n+x[4],0),r=rnd()*total,x=eligible.find(a=>(r-=a[4])<=0)||eligible.at(-1),[type,a,g,i]=x,d=worldCases[type],id='world:'+ ++z.seq;if(a)staffLife(a)
 let name=a?.name||((g&&typeof socialRef==='function')?socialRef(g,'guest').name:d.who),msg=pick(d.lines),deadline=Math.min(dayEnd()-5,s.t+(medium?1050:660)+Math.floor(rnd()*180))
 if(type==='stock')msg+=' Остаток: '+goods[i][0]+' '+Math.round(amount(i))+' '+goods[i][1]+'.'
 add(id,name,msg,a?s.staff.indexOf(a):-1,deadline);let c=has(id);Object.assign(c,{kind:'world',worldType:type,uid:a?.uid,worldGuest:g?.id,look:g?.look??a?.look,stock:i,medium})
 if(g&&type==='guest')g.patience=Math.max(g.patience,s.t-g.born+200)
 if((a||g)&&typeof socialEmit==='function'){let ref=socialRef(a||g,a?'staff':'guest');socialEmit('solo',[ref],[{actor:ref,text:msg}])}
 z.cool[type]=now+480+Math.floor(rnd()*550);if(!offline)z.slow=true;return true
}
function worldResolve(c,choice){
 if(!has(c.id))return false;
 let z=worldState(),a=worldActor(c),g=worldGuest(c),t=c.worldType,success=true,comment='',roll=rnd(),u=s.city;
 const trust=n=>{if(a)a.trust=clamp(a.trust+n,0,100)}
 const hurry=()=>{if(g){g.priority=true;g.patience+=280;for(let p of s.staff)if(p.work?.id===g.id)p.work.end=Math.max(s.t+5,p.work.end-35)}}
 const refund=()=>{if(!g)return false;if(['paid','brew','pickup','drink','angry'].includes(g.stage)&&!g.worldRefund){let price=g.price||0;s.cash-=price;s.stats.sales-=price;g.worldRefund=true}exit(g);return true}
 if(t==='guest'||t==='complaint'){
  if(!g){comment='Гость уже ушёл.';success=false}
  else if(choice===0){if(t==='complaint'&&available(g.d)&&!g.worldRefund){let n=cost(g.d);consume(g);g.mistake=false;g.end=Math.max(g.end||s.t,s.t+40);comment='Переделка: расход сырья '+money(n)}hurry();feedback(roll>.18,'Управляющий подошёл и разобрался.',roll>.18?5:3)}
  else if(choice===1){refund();feedback(roll>.33,'Деньги вернули по просьбе.',roll>.33?4:2);comment='Возврат проведён.'}
  else{if(g)g.patience=Math.max(30,g.patience-100);feedback(false,'Мне объяснили, что я сам виноват, что пришёл.',roll>.4?2:3);success=false}
 }else if(t==='laptop'){
  if(g&&choice!==3){if(choice===0)g.end=Math.min(g.end,s.t+400);else if(choice===1){if(roll<.4&&available(1)){let extra={...g,d:1,price:priceNow(1)};consume(extra);sell(extra);comment='Гость купил ещё кофе.'}else comment='Гость отказался.'}else{g.end=s.t+5;feedback(roll>.6,'Попросили освободить стол.',roll>.6?4:2)}}
 }else if(t==='staff'){
  if(!a){success=false;comment='Сотрудник не на смене.'}else if(choice===0){trust(3);a.fast=s.t+360;a.stress=clamp(a.stress-5,0,100)}else if(choice===1){trust(-5);a.fast=s.t+480;a.stress=clamp(a.stress+8,0,100);if(roll<.3){a.pending=true;comment='Сотрудник обиделся.'}}else if(choice===2){trust(2);a.until=Math.max(a.until,s.t+300);a.reason='Перерыв';a.stress=clamp(a.stress-15,0,100)}else{trust(-3);a.stress=clamp(a.stress+6,0,100);success=false}
 }else if(t==='wash'||t==='mess'){
  if(choice===0){if(s.me?.work){notify('Ты уже занят другой задачей');return false}if(t==='wash'){u.dishes=Math.max(0,u.dishes-3);u.washed+=3}else{u.dirt=Math.max(0,u.dirt-14);let i=s.tables.findIndex((v,i)=>v>0&&!s.guests.some(g=>g.table===i&&g.stage==='drink'));if(i>=0)s.tables[i]=0}s.help=Math.min(s.help,s.t);comment='Потратил время на уборку.'}
  else if(choice===1){let p=s.staff.find(a=>a.job==='Мойщица'&&free(a))||s.staff.find(a=>a.job==='Бариста'&&free(a));if(p){if(t==='wash')assign(p,'wash',null,100,0),p.work.qty=3;else assign(p,'sweep',null,120,0);comment='Задача назначена '+p.name}else{notify('Свободного сотрудника нет. Можно убрать самому.');return false}}
  else{u.dirt=Math.min(100,u.dirt+4);success=false}
 }else if(t==='stock'){
  let i=c.stock;
  if(choice===0){let price=Math.round(shopCost(i)*1.3);if(!spend(price,'Срочная розничная закупка'))return false;addLot(i,goods[i][2],s.day+goods[i][4]);comment='Продукты приняты.'}
  else if(choice===1){for(let j of dishes.keys())if(dishes[j][2][i])u.enabled[j]=false;comment='Позиции сняты с продажи. Верни их в меню после поставки.'}
  else success=false
 }else if(t==='receipt'){
  if(choice===0&&g){g.noCheck=false;g.receipt=true;comment='Чек выдан.'}else if(choice===1){let p=s.staff.find(a=>a.job==='Бариста'&&depthShiftAllowed(a));if(p){p.trust=clamp(p.trust-1,0,100);u.autoReceipt=true}}else{success=false;if(roll<.12){s.debts.push({day:s.day+5,n:3500,label:'Нарушение выдачи чека'});comment='Нарушение обнаружено при проверке.'}}
 }else if(t==='equipment'){
  if(choice===0){if(!spend(1800,'Профилактика машины'))return false;s.wear=Math.max(0,s.wear-22)}
  else if(choice===1)s.floor.doors=Math.max(s.floor.doors,s.t+600);else{success=false;s.wear+=4;if(!s.broken&&roll<.13){s.broken=true;add('repair','За стойкой','Машина остановилась. Нужен ремонт.')}}
 }
 if(choice===3)success=false;remove(c.id);z[success?'solved':'missed']++;z.history.unshift({day:s.day,t:s.t,id:c.id,type:t,choice,success,comment});z.history.length=Math.min(100,z.history.length)
 if(success&&typeof progressEarn==='function')progressEarn('story',c.medium?8:3)
 record(c.who+' · '+(success?'решение принято':'вопрос остался')+(comment?' · '+comment:''));return true
}
function worldCasePanel(c){let d=worldCases[c.worldType];if(!d)return hint('Задача недоступна');return head(html(c.who))+hint(c.medium?'Потребует решения и ресурсов.':'Ситуация в текущей смене.')+'<blockquote>'+html(c.msg)+'</blockquote>'+d.opts.map((v,i)=>btn(v,()=>{if(worldResolve(c,i))done('Решение принято. Последствия останутся в смене.')},d.why[i])).join('')+btn('Не вмешиваться',()=>{if(worldResolve(c,3))done('Решил не вмешиваться.')})}
function worldTick(){
 let z=worldState(),now=longNow();worldHandover(z,now);if(!z.next){z.next=now+900;z.nextMedium=now+1800}
 for(let c of [...s.cases])if(c.kind==='world'&&(c.day!==s.day||c.deadline<=s.t||c.worldGuest&&!worldGuest(c)))worldResolve(c,3)
 if(now<z.next||s.floor.doors>s.t||worldLearning())return;
 let pending=s.cases.filter(c=>c.kind==='world').length;if(pending>=(s.day===1?1:3)||s.cases.filter(c=>c.deadline&&c.day===s.day).length>=(s.day===1?2:4)){z.next=now+90;return}
 let medium=now>=z.nextMedium,ok=worldMakeCase(z,medium);z.next=now+(ok?(s.day===1?950:360-Math.min(120,progressLevel()*4))+Math.floor(rnd()*200):110);if(ok&&medium)z.nextMedium=now+1050+Math.floor(rnd()*450)
}
Object.assign(longStories,{
 building:{group:'wild',title:'Дом с характером',who:'Управляющая компания',days:[6,19],cost:8000,signals:['В общем чате дома обсуждают нежилые помещения. Кто-то отдельно упомянул вашу кофейню.','В управляющей компании просят схему коммуникаций. Соседи хотят ответ на вопросы о шуме и доставках.','Назначена встреча с представителями дома. Не все пришли договариваться.'],choices:['Запросить конкретные претензии','Оплатить обследование и согласование','Пока не вступать в спор'],causes:['Жильцы действительно жаловались на ночные разгрузки.','Сосед хотел отдать входную группу под свои нужды.','Сверяли договоры всех помещений.'],good:'Удалось договориться о правилах и не потерять поток.',bad:'Часть потока потеряна, придётся менять организацию доставок.'},
 personal:{group:'wild',title:'Не только работа',who:'Сообщение от сотрудника',days:[7,24],need:'skilled',cost:5500,signals:['«Мне надо поговорить. Дело не в кофейне, но скоро будет касаться графика».','Дома что-то произошло. Сотрудник просит изменить график, не особенно объясняя почему.','Решение близко. Команде придётся жить по новым договорённостям.'],choices:['Выслушать и уточнить график','Оплатить временную подмену','Оставить текущий график'],causes:['Близкому человеку понадобилась помощь.','Сотруднику предложили работу с другой нагрузкой.','Ситуация дома разрешилась быстрее, чем ожидалось.'],good:'Сотрудник смог сохранить работу и доверие.',bad:'Личные обстоятельства ударили по надёжности смен.'},
 audit:{group:'wild',title:'Старые обещания',who:'Бывший партнёр',days:[9,28],cost:7500,signals:['На рабочий номер звонят и спрашивают прежнего управляющего. «Он знает, о чём речь».','Прислали фотографию старой накладной. Сумма не совпадает с тем, что у тебя в учёте.','Вторая сторона предлагает закрыть вопрос, но по своим условиям.'],choices:['Запросить оригиналы документов','Подключить бухгалтера и юриста','Ничего не признавать, ждать'],causes:['Поставка была реальной и неоплаченной.','Документы относились к другой точке.','Поставщик пытался переложить собственную ошибку.'],good:'Сверка закончилась без нового долга.',bad:'Пришлось принять часть старых обязательств.'}
})
function worldStorySchedule(z,now){if(!z.worldSchedule){z.worldSchedule=true;z.next.outside=Math.max(z.next.outside??now+1440,now+1440);z.next.inside=Math.max(z.next.inside??now+3600,now+3600);z.next.wild=now+5400}z.next.wild??=now+540
 // Early staff narrative when a team exists, otherwise business/landlord story remains available.
 if(!s.staff.length&&now>=z.next.inside&&!z.active.some(a=>longStories[a.type].group==='inside'))z.next.inside=now+600
}
function worldStoryTiming(a){let d=longStories[a.type];if(s.day===1||!longState().worldFirstChapter){longState().worldFirstChapter=true;a.next=longNow()+1500+Math.floor(longRoll()*1600)}}
function worldStoryResolve(a,good){if(a.handover&&!good&&['debt','equipment'].includes(a.handover.kind)){let n=a.handover.n;s.debts.push({day:s.day+12,n,label:'Обязательства прежней кофейни'});longNote(a,'Подтвердили обязательство на '+money(n)+'. Срок — 12 дней.',false)}if(a.type==='building'){longEffect(a,'traffic',good?.08:-.14,20);if(!good)s.debts.push({day:s.day+7,n:3600,label:'Согласование разгрузок'})}if(a.type==='personal'){longTrust(a,good?14:-16);if(!good)for(let p of longStaff(a)){p.rushAbsentDay=s.day+1;note(p,'Предупредил об отсутствии на следующей смене.')}}if(a.type==='audit'&&!good){let n=5000+Math.round(longRoll()*15000);s.debts.push({day:s.day+10,n,label:'Сверка старых документов'});longNote(a,'К оплате через десять дней: '+money(n),false)}}
function worldStoryHud(){let z=s.city.longStories;if(!z)return '';let a=z.active.find(a=>a.unread&&!a.decisions.some(d=>d.phase===a.phase))||z.active.find(a=>!a.decisions.some(d=>d.phase===a.phase));return a?'<button class="world-story" data-go="long:'+a.id+'"><span>Переписка · '+html(longStories[a.type].who)+'</span><b>'+html(longStories[a.type].title)+' ›</b><small>'+z.active.length+' в процессе</small></button>':''}

function worldHandover(z,now){
 let x=z.handover;if(x&&!x.done&&x.at&&now>=x.at){x.done=true;let type=x.kind==='equipment'?'lease':x.kind==='staff'?'personal':'audit';let a=longState().active.find(a=>longStories[a.type].group===longStories[type].group);
 if(!a)a=longStart(type);
 if(a){if(x.kind==='debt')longNote(a,'Нашли расхождение в старых документах на '+money(x.n)+'. Сумму ещё предстоит сверить.');else if(x.kind==='equipment'){longNote(a,'В старых документах кофемашина числится предметом аренды. Выкуп оценивают в '+money(x.n)+'.');}else if(x.kind==='staff')longNote(a,'Из прежней команды поступили вопросы об обещанной ставке и графике.');else longNote(a,'Владелец просит отдельно сверить старый долг по зарплате.');a.handover=x}
 }
 if(z.former&&now>=z.former.at&&!z.former.done&&!longState().active.some(a=>longStories[a.type].group==='outside')&&longEligible('rival')){let a=longStart('rival');if(a){z.former.done=true;longNote(a,'В соседнем заведении заметили знакомое лицо: '+z.former.name+'. Похоже, бывший сотрудник решил открыть свою точку.');}}
}
function worldFormer(a){let z=worldState();if(!z.former&&progressLevel()>=5&&rnd()<.018)z.former={name:a.name,at:longNow()+(20+Math.floor(rnd()*45))*86400,done:false}}

function worldLearning(){return s.day===1&&longNow()-(worldState().openedAt??(s.day*86400+21600))<900}
function worldLaborIndex(){return .25+2.7*Math.pow((progressLevel()-1)/29,1.6)}
function worldRentIndex(){return .27+4.5*Math.pow((progressLevel()-1)/29,1.8)}
function worldWorkerIndex(){return 1+1.35*Math.pow((progressLevel()-1)/29,1.25)}
