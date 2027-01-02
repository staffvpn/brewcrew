
function receiving(){
 let u=s.city
 return hint('Счета с расхождениями не спишутся до твоего решения. Просрочка перекроет следующие поставки.')+
 (u.slips.length?u.slips.slice().sort((a,b)=>+!!a.resolved-+!!b.resolved).map(x=>{
 let q=goods[x.i]
 return head(q[0]+' · день '+x.day)+line(q[5],M(x.unit*(x.fixed?x.got:x.n)))+
 line('По счёту / на месте',x.n+' / '+x.got)+(x.resolved?hint(x.fixed?'Исправлено по факту':x.missing||x.short?'Принято без сверки':'Всё сошлось'):
 hint((x.missing?'Нет накладной. ':'')+(x.short?'Недовоз на '+M(x.unit*(x.n-x.got))+'.':''))+
 btn('Запросить исправление',()=>{resolveSlip(x.id,false);update()},'Платишь за то, что пришло.')+
 btn('Принять как есть',()=>{resolveSlip(x.id,true);update()},'Счёт останется полным. Поставщик запомнит.'))
 }).join(''):hint('Поставок ещё не было.'))+btn('Все долги',link('bills'))
}
function ledger(mode='all'){
 let u=s.city
 return (mode!=='stock'?btn('Сверить накладные',link('receive'))+head('К оплате')+hint('Списание утром после срока оплаты. Можно рассчитаться раньше. Платёж по несогласованному счёту заблокирован.')+
 (s.debts.map(d=>btn(d.label+' · '+M(d.n),()=>{
 if(!s.debts.includes(d))return update()
 if(d.hold)return route('receive')
 if(s.order.some(row=>row[2]&&row[2]===d.invoice))return notify('Сначала дождись поставки')
 if(spend(d.n,d.label)){s.debts.splice(s.debts.indexOf(d),1);if(!s.debts.some(q=>q.day<s.day)){remove('arrears');u.crisis=0}update()}
 },(d.hold?'Сверить':'Оплатить')+' · до дня '+d.day+(d.day<s.day?' · просрочено':''))).join('')||hint('Неоплаченных счетов нет.')):'')+
 (mode!=='bills'?head('Партии по сроку')+goods.map(([n,unit],i)=>s.stock[i].length?head(n)+s.stock[i].map(l=>btn(l.n+' '+unit+' · до дня '+l.exp,()=>{if(!s.stock[i].includes(l))return update();route('lot',{l,i})},(l.alt?'Замена · ':'')+'Себестоимость остатка '+M(l.n*(l.unit??shopCost(i)/goods[i][2])))).join(''):'').join('')+(!s.stock.some(a=>a.length)?hint('Склад пуст.'): ''):'')
}
function lotPage({l,i}){
 if(!s.stock[i].includes(l))return hint('Партия закончилась.')
 let v=l.n*(l.unit??shopCost(i)/goods[i][2])
 function clear(sell){
  if(!s.stock[i].includes(l)||l.exp<=s.day)return back()
  let cost=l.n*(l.unit??shopCost(i)/goods[i][2]);s.stock[i].splice(s.stock[i].indexOf(l),1)
  if(sell){let sum=Math.floor(cost*.45);s.cash+=sum;s.stats.sales+=sum;s.stats.cost+=cost;done('Соседи забрали остаток · +'+M(sum))}
  else{s.stats.loss+=cost;done('Списание · '+M(cost))}
 }
 return head(goods[i][0]+' · '+l.n+' '+goods[i][1])+hint('В начале дня '+l.exp+' остаток спишется автоматически.')+btn('Списать всю партию',()=>clear(false),'В потери пойдёт '+M(v))+btn('Продать соседям со скидкой',()=>clear(true),'Только до срока списания. Получишь '+M(v*.45))+btn('Оставить',back)
}
function procurement(){
 let u=s.city,pending=u.slips.filter(x=>!x.resolved).length
 return (s.order.length?hint('Заказ приедет к 06:00. Справа число упаковок.'):btn('Заполнить на смену',()=>{cart=fillCart();update()},'Зерно на неделю, остальное с учётом остатков.'))+
 hint((u.beanDay>s.day?'Зерно доступно с дня '+u.beanDay+'. ':'Зерно раз в 7 дней. ')+'Овощи и фрукты от 5 000 ₽. Отсрочка от 5 до 14 дней.')+
 goods.map(([n,m,v,p,exp,w],i)=>'<div class="row"><div class="space"><b>'+n+' · '+amount(i).toLocaleString('ru-RU')+' '+m+'</b><small>'+vendorName(i)+' · '+v+' '+m+' за '+M(shopCost(i))+'</small><small>'+(amount(i)?'До списания '+(s.stock[i][0].exp-s.day)+' дн.':'Нет в наличии')+'</small></div>'+(s.order.length?'<b>+'+(s.order.find(q=>q[0]===i)?.[1]||0)+'</b>':!i&&u.beanDay>s.day?'<b>В день '+u.beanDay+'</b>':num(cart[i]||0,d=>{cart[i]=clamp((cart[i]||0)+d,0,45);update()}))+'</div>').join('')+
 (s.order.length?'':btn('Заказать · '+M(orderCost()),buy,'К открытию следующей смены','primary sticky'))+
 btn('Остатки и сроки годности',link('inventory'))+btn('Поставщики',link('vendors'))

}
function autoOrderPanel(){let u=s.city;return (u.autoBought?btn('Автозаказ · '+(u.auto?'вкл':'выкл'),()=>{u.auto=!u.auto;update()},'В 21:30. Сверяй поставки и остатки.'):btn('Подключить автозаказ · 9 000 ₽',()=>{if(spend(9000,'Автозаказ')){u.autoBought=u.auto=true;update()}},'В 21:30 заказывает по шаблону. Может ошибиться в объёме.'))+btn('Плановый заказ',link('stockorder'))
}
function pricePanel(){
 let u=s.city
 return (u.special>s.t?hint('Чизкейк по акции · '+M(priceNow(4))+' до '+time(u.special)):'')+head('Цены на смену')+'<div class="flex">'+[['Доступно',.9],['Обычно',1],['Дороже',1.18]].map(([t,k])=>btn(t,()=>{s.prices=dishes.map(a=>Math.round(a[1]*k/10)*10);update()})).join('')+'</div>'+
 hint('Изменения действуют с момента оплаты новых заказов. Нажми на название, чтобы убрать позицию с продажи или вернуть её.')+
 dishes.map(([name,p,recipe],i)=>'<div class="row"><button class="space food"'+call(()=>{u.enabled[i]=u.enabled[i]===false;update()})+'><b>'+name+' · '+(typeof progressMenuLevel==='function'&&!progressAllowed(progressMenuLevel(i))?'Ур. '+progressMenuLevel(i):u.enabled[i]===false?'СНЯТО':available(i)?'в меню':i>=9&&!inMenu(i)?'кухня':'СТОП')+'</b><small>Сырьё '+M(cost(i))+' · '+Math.round(cost(i)*100/s.prices[i])+'%</small><small>'+recipe.map((v,j)=>v?goods[j][0]+' '+v+' '+goods[j][1]:'').filter(Boolean).join(', ')+'</small></button>'+num(M(s.prices[i]),d=>{s.prices[i]=clamp(s.prices[i]+d*10,Math.ceil(cost(i)/10)*10,1490);update()})+'</div>').join('')+
 btn('Продукты',link('inventory'))+btn('Завтраки и ужины',link(u.kitchen?'kitchen':'premises'))
}
function stopListPanel(){
 return hint('Нажми на позицию, чтобы снять её с продажи или вернуть. Если сырьё закончилось, она недоступна автоматически.')+
 dishes.map(([name],i)=>{let off=s.city.enabled[i]===false,ready=available(i),reason=typeof progressMenuLevel==='function'&&!progressAllowed(progressMenuLevel(i))?'Требуется уровень '+progressMenuLevel(i):off?'Снято вручную':ready?'В продаже':i>=9&&!s.city.kitchen?'Кухня не оборудована':!inMenu(i)?'Вне режима продажи':'Стоп по наличию';return '<div class="row"><span class="space"><b>'+name+'</b><small>'+reason+'</small></span><button class="btn stop-toggle'+(off?'':' primary')+'"'+call(()=>{s.city.enabled[i]=off;update()})+'>'+(off?'Вернуть':'Снять')+'</button></div>'}).join('')+btn('Проверить продукты',link('inventory'))
}
function costPanel(){
 return dishes.map(([name,_,recipe],i)=>{let c=cost(i),p=s.prices[i];return line(name,M(c)+' / '+M(p))+'<div class="cost-detail"><small>'+Math.round(c*100/Math.max(1,p))+'% от цены · '+recipe.map((v,j)=>v?goods[j][0]+' '+v+' '+goods[j][1]:'').filter(Boolean).join(', ')+'</small></div>'}).join('')+btn('Изменить цены',link('pricelist'))
}
function guestBook(){
 let u=s.city
 return btn('Бонусы · '+(u.loyalty?'вкл':'выкл'),()=>{u.loyalty=!u.loyalty;update()},'Постоянникам начисляется 10% за удачный заказ. Списать до 40% можно у гостя до оплаты.')+
 knownGuests.map((p,i)=>{let r=u.members[i],g=s.guests.find(q=>q.member===i&&inHall(q))
 return r.visits?intro(p.look,p.name,p.bio)+line('Визиты · '+r.visits,r.points+' баллов')+hint((r.last||'Первый визит')+' · любит '+dishes[p.usual][0].toLowerCase())+(g?btn('В зале',link('visitor:'+g.id)):''):''}).join('')+
 (u.members.every(r=>!r.visits)?hint('Имена появятся после знакомства. В формате «Кофейня по соседству» чаще заходят местные.'):'')+btn('Отзывы',link('reviews'))
}
function analytics(){
 let u=s.city,h=cityDemand(Math.floor(s.t/3600)%24),pct=x=>(x>=1?'+':'')+Math.round((x-1)*100)+'%'
 const v=s.night?s.reports[0]:s.stats,flow=v.flow||u.hours,top=Math.max(1,...Object.values(flow).map(x=>x.visits))
 return head('Сейчас в зале')+line('Поток в час',s.night||u.opening||s.floor.doors>s.t?0:Math.round(demand()))+line('Не выдали чек',v.errors??u.marks.miss??0)+line('Ушли недовольными',v.bad??u.marks.bad??0)+
 head('Что меняет спрос')+(typeof progressDemandFactor==='function'?line('Известность уровня',pct(progressDemandFactor())):'')+(typeof socialDemandFactor==='function'?line('Характер заведения',pct(socialDemandFactor(Math.floor(s.t/3600)))):'')+line('Календарь и коллекция',pct(depthDemand(Math.floor(s.t/3600))))+line('Репутация',pct(reputationFactor()))+line('Цены на кофе',pct(priceFactor()))+Object.entries({district:'Район',season:'Сезон',room:'Интерьер и чистота',word:'Рекомендации',patio:'Веранда',kitchen:'Кухня',works:'Ремонт'}).map(([k,t])=>line(t,pct(h[k]))).join('')+line('Погода',pct([1,.76,1.08][s.weather]))+
 hint('Множители применяются к базовому спросу по часу и дню недели. Учитываются также рейтинг, формат и реклама.')+
 head('По часам')+hint('Вошли · пик очереди · продажи. Полосы показывают фактические визиты.')+
 (Object.keys(flow).map(k=>{let b=flow[k];return '<div class="row"><b>'+k+' ч</b><div class="space"><div class="meter" style="width:'+100*b.visits/top+'%"></div></div><b>'+b.visits+' / '+b.peak+'</b> '+M(b.sales)+'</div>'}).join('')||hint('Первый визит ещё впереди.'))+
 btn('Чеки и Z-отчёты',link('checks'))
}
function goalsPanel(){
 let u=s.city
 return btn('Карьера и стратегия',link('strategy'))+head('Своя кофейня')+line('Удачные смены подряд',u.daysOk+' / 7')+line('Удачные смены всего',(u.goodDays||0)+' / 45')+hint('Для «Своей кофейни» — 45 прибыльных хороших смен, 7 подряд, рейтинг от 4,5, износ машины не более 30%, отделки до 20%. Нужно обслужить хотя бы 20 гостей, потерять меньше четверти и закрыть просрочки. После награды игра продолжается.')+
 [['place','Хорошее место','3 удачные смены подряд'],['hundred','Сотня за смену','Обслужить 100 гостей'],['office','Весь этаж','Выдать 20 стаканов'],['zero','Все дождались','50+ гостей без потерь'],['club','Как обычно','Постоянник с 4 визитами и хорошими отношениями'],['cup','Кубок бариста','Выиграть чемпионат'],['ideal','Своя кофейня','45 хороших смен, 7 подряд, ухоженное заведение']].map(([k,name,how])=>{
 let b=u.badges.find(b=>b.id===k)
 return '<div class="row">'+(b?'<i class="seal">BC</i>':'')+'<span class="space"><b>'+name+'</b><small>'+how+'</small></span>'+(b?'<b class="good">'+(b.test?'Тест':'День '+b.day)+'</b>':'')+'</div>'}).join('')+btn('Постоянные гости',link('book'))
}
function newScreen(k,i){
 let u=s.city
 switch(k){
 case 'vendors':return ['Поставщики',vendorPanel()]
 case 'people':return ['График и отношения',peoplePanel()]
 case 'rarities':return ['Редкие находки',rarePanel()]
 case 'backup':return ['Резервная копия',backupPanel()]
 case 'backupconfirm':return ['Восстановление',hint('Файл: день '+payload.career.day+' · '+locationsBC[payload.career.city.site].name+'. Текущая игра сохранится в архиве.')+btn('Восстановить',()=>{if(!restoreBackup(payload))notify('Не удалось восстановить или архив заполнен')},'После восстановления игра на паузе.','primary')+btn('Отмена',back)]
 case 'strategy':return ['Карьера и стратегия',strategyPanel()]
 case 'workplan':return ['Рабочие посты',workplanPanel()]
 case 'furncolor':return ['Отделка мебели',furnitureColorPanel(payload)]
 case 'layout':return ['Интерьер',menuOverview('layout')]
 case 'furnstorage':return ['Склад мебели',furnitureStorage()]
 case 'inspect':return ['Осмотр',roomInspection()]
 case 'renovate':return ['Ремонт',renovationPanel()]
 case 'surface':return ['Работы',surfacePanel(i)]
 case 'materials':return ['Материалы',materialsPanel(payload)]
 case 'design':return ['Концепция',designPanel()]
 case 'furnmarket':return ['Магазин мебели',furnitureMarket(payload)]
 case 'furn':return ['Предмет',furnitureDetail(i)]
 case 'furnsale':return ['Продажа',hint('Продать за половину первоначальной цены?')+btn('Продать',()=>{if(sellFurniture(payload)){historyStack=[];route('roomplan',null,true);notify('Предмет продан')}else notify(removalProblem(payload))})+btn('Назад',back)]
 case 'placement':return ['План помещения',placementPanel(payload)]
 case 'equipment':return ['Оборудование',equipmentPanel()]
 case 'equipbuy':return ['Кофемашина',equipmentBuy(i)]
 case 'friends':return ['В гости',friendsPanel()]
 case 'postcard':return ['Чужая кофейня',seePostcard(payload)]
 case 'rules':return ['Свои правила',rulesPanel()]
 case 'chat':return ['У стойки',chatPanel(i)]
 case 'career':return ['Твои кофейни',careerPanel()]
 case 'restore':return ['Вернуться в смену',btn('Продолжить сохранённую игру',()=>switchVenue(i,true),'Текущая игра сохранится в архиве.','primary')+btn('Удалить из архива',link('erase:'+i))+btn('Назад',back)]
 case 'erase':{let v=slots()[i];return ['Удалить из архива?',hint('Копия «'+html(v?.label||'')+'», день '+v?.save.day+', будет потеряна.')+btn('Удалить эту копию',()=>{let all=slots();if(v&&v.id===all[i]?.id){all.splice(i,1);localStorage.setItem(galleryKey,JSON.stringify(all))}closePanel()})+btn('Отмена',back)]}
 case 'venue':return ['Новое помещение',confirmVenue(i)]
 case 'sale':return ['Продажа',hint('Эта точка будет продана без возможности вернуться. Деньги после вычета долгов, до 130 000 ₽, перейдут в новый бизнес.')+btn('Подтвердить продажу',()=>switchVenue(i,false,true))+btn('Отмена',back)]
 case 'opening':return s.city.opening?['До открытия',openingPanel()]:['Открытие',hint('Кофейня уже открыта. Управляй текущей сменой.')+btn('Режим работы',link('doors'))]
 case 'jobs':return ['Поиск команды',hiring()]
 case 'coach':return ['Управление',s.staff[i]?coaching(s.staff[i],i):hint('Сотрудник ушёл.')]
 case 'premises':return ['Помещение',premises()]
 case 'refit':return ['Ремонт',renovationPanel()]
 case 'sink':return ['Мойка и пол',sinkPanel()]
 case 'kitchen':return ['Кухня',kitchenPanel()]
 case 'receive':return ['Приёмка',receiving()]
 case 'book':return ['Постоянники',guestBook()]
 case 'analytics':return ['Ритм смены',analytics()]
 case 'goals':return ['Достижения',goalsPanel()]
 case 'lot':return ['Остатки партии',lotPage(payload)]
 case 'return':return ['Без тебя',hint(u.summary||'Здесь появится отчёт после возвращения в игру.')+btn('События смены',link('phone'))+btn('Посмотреть улучшения',link('premises'))+btn('Заказать продукты',link('stockorder'))]
 }
}

let draftRule=[0,0,15]
function rulesPanel(){
 const u=s.city
 function cycle(n,t,arr){
  return btn(t+' · '+arr[draftRule[n]]+' ›',()=>{draftRule[n]=(draftRule[n]+1)%arr.length;update()})
 }
 return hint('Нажимай на строки, чтобы менять условие и действие. Команда выполняет до четырёх правил в указанном порядке, в том числе без тебя.')+
 cycle(0,'Когда',houseWhen)+cycle(1,'Действие',houseDo)+hint(['Тратит 120 г зерна. Фильтр хранится полчаса.','Займёт руки свободного сотрудника.','Только при загрязнении от 20%.','Самый уставший свободный сотрудник отдыхает десять минут. За баром останется второй.','Чизкейк на 20% дешевле в течение 15 минут.','На пять минут. Только при наличии очереди.','Первый свободный стол переходит под сборку до конца заказа.','Гостю на исходе терпения отдадут чизкейк. Подождёт ещё три минуты.','Свободный бариста отдаст пропущенный чек.','Следующий подходящий заказ станет приоритетным.','Свободный сотрудник уберёт грязный стол.','Старший бариста принимает оплату.'][draftRule[1]])+
 btn('Повторять не чаще чем раз в '+draftRule[2]+' мин',()=>{draftRule[2]=({5:15,15:30,30:60,60:5})[draftRule[2]];update()})+
 btn('Добавить правило',()=>{if(u.rules.length>=4)return notify('Уже четыре правила')
 let [when,what,cool]=draftRule
 if(u.rules.some(a=>a.when===when&&a.what===what))return notify('Уже есть такое правило')
 u.rules.push({when,what,cool,count:0,next:0});update()},'','primary')+
 head('Действуют сейчас')+(u.rules.map((r,j)=>btn(houseWhen[r.when]+' → '+houseDo[r.what],()=>{u.rules.splice(j,1);update()},r.cool+' мин · сработало '+r.count+' раз · убрать')).join('')||hint('Пока нет своих правил.'))+btn('Вернуться в зал',closePanel)
}
function chatPanel(id){
 let g=guestBy(id),r=s.city.members[g?.member],p=knownGuests[g?.member]
 if(!g||!p||!inHall(g))return hint('Гость уже ушёл.')
 let agree=(kind,reply)=>{
  if(g.relationship||!inHall(g))return back()
  g.relationship=kind
  if(g.remembered){
   if(kind==='listen'){r.promoter=true;s.city.local=Math.min(25,s.city.local+2)}
   else r[kind]=true
   r.last=reply
  }
  g.patience+=60;done(p.name+' · '+reply)
 }
 return intro(g.look,p.name,p.bio)+(g.relationship?hint('Уже поговорили.'):hint('Может, впредь как-нибудь по-другому?')+
 btn('«Могу предложить быстрый фильтр»',()=>agree('thermos','«Тогда завтра забегу на две минуты».'),'В следующий раз попросит чёрный кофе с собой.')+
 btn('«У розетки место для тебя найдём»',()=>agree('reserve','«Хорошо, возьму ноутбук».'),'При повторном визите нужен свободный стол.')+
 btn('Спросить, что расскажет друзьям',()=>{
  if(s.t-g.born>g.patience&&g.stage!=='drink'){g.relationship='silence';s.city.local-=1;done('«Пока расскажу, что я всё ещё здесь».')}
  else agree('listen','«Завтра кину адрес в рабочий чат».')
 },'Гость, который заждался, вряд ли захочет рекомендовать тебя.'))
}

const postcardStyles=['base','loft','neon','soviet','scandi','minimal']
const postcardLabels=['Классика','Лофт','Неон','Буфет','Светлый','Минимализм']
function friendsPanel(){
 let u=s.city,data=[u.site,s.day,Math.round(s.rate*100),Math.max(0,postcardStyles.indexOf(s.style)),s.staff.filter(p=>!p.temp).length,
  ...[u.mural,u.sink,u.kitchen,u.patio,u.cold].map(Boolean).map(Number),u.badges.length,s.gear.includes(3)?1:0]
 let code='BC2-'+data.map(x=>Math.max(0,x).toString(36)).join('-').toUpperCase()
 return head('Код кофейни')+hint('Скопируй код и передай другу. Он увидит снимок зала, рейтинг, размер команды и достижения. Деньги и переписка останутся у тебя.')+
 '<input value="'+code+'" readonly id="myCafe" aria-label="Код кофейни">'+btn('Скопировать код',async()=>{
 try{await navigator.clipboard.writeText(code);notify('Код скопирован')}catch{let el=$('myCafe');if(el){el.focus();el.select();notify('Скопируй выделенный код')}}})+
 head('Кофейня друга')+'<input autocomplete="off" placeholder="BC2-…" id="friendCafe" aria-label="Код друга" maxlength="60">'+btn('Посмотреть',()=>{
 let input=$('friendCafe').value.trim().toUpperCase()
 if(!/^BC2(-[A-Z0-9]{1,6}){12}$/.test(input))return notify('Не получилось прочитать код')
 let d=input.split('-').slice(1).map(x=>parseInt(x,36))
 if(d.some((v,i)=>v>[3,1000000,500,5,6,1,1,1,1,1,100,1][i])||!d[1]||d[2]<100)return notify('Проверь код кофейни')
 route('postcard',d)
 },'Это снимок на момент отправки. Управлять чужой сменой нельзя.')
}
function seePostcard(d){
 let p=locationsBC[d[0]],v=['Роспись','Посудомойка','Кухня','Веранда','Холодильник'].filter((_,i)=>d[5+i])
 if(d[11])v.push('Авторские лампы')
 return head(p.name+' · '+p.city)+'<canvas id="postcard" width="600" height="828" style="width:100%;height:auto;max-height:40dvh;object-fit:contain;image-rendering:pixelated"></canvas>'+
 line('День '+d[1],(d[2]/100).toFixed(2)+' ★')+line('Интерьер',postcardLabels[d[3]])+line('Команда',d[4])+line('Награды',d[10])+hint(v.join(' · ')||'Базовая комплектация')+btn('Вернуться к себе',closePanel)
}
function paintCard(d){
 let container=$('postcard')
 if(!container?.getContext||!sprites.ready)return
 const g={W:300,H:414,left:0,mid:150,door:[321,345],ty:324,tw:44}
 let current=s
 try{
  s={...current,guests:[],stock:goods.map(()=>[]),prices:dishes.map(d=>d[1]),broken:false,style:postcardStyles[d[3]],t:42000,weather:0,night:false,tables:d[8]?[0,0,0]:[0,0],gear:d[11]?[3]:[],city:{site:d[0],mural:d[5],sink:d[6],kitchen:d[7],patio:d[8],cold:d[9]},floor:{table:-1,fastTable:-1,filter:{n:0}}}
  arrangement(g)
  let bg=roomArt.background(g)
  roomArt.use(container)
  container.getContext('2d').drawImage(bg,0,0,300,414)
  roomArt.accents(g,0,false);roomArt.bar(g,0);for(let i=0;i<g.tables.length;i++)roomArt.desk(g,i,null,0)
  roomArt.front(g,0)
 }finally{s=current;still='';roomArt.use(cv)}
}
