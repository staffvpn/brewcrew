// Fast actions are available directly in the room. More detail is one tap away.
const ruleNames={mix:'По очереди',office:'Сначала офис',hall:'Сначала зал'}
function filterLabel(){
 let f=s.floor.filter
 return f.end?'Фильтр · '+minutesTo(f.end)+' мин':f.n?'Фильтр · '+f.n+'/10':'Сварить фильтр'
}
let stripKey=''
function updateStrip(){
 const v=contract(),r=s.floor,f=r.filter,bar=$('service'),line=coffeeLine().length
 let n=v&&v.ready-v.packed
 let key=[s.night,v?.packed,v?.total,v?.ready,v?.due,s.broken,!!v].join(',')
 if(stripKey!==key){
  stripKey=key
  bar.className=v?'contract':''
  if(!v||s.night)bar.innerHTML=''
  else{
   let text=v.packed===v.total?'Выдать':n>0?'Собрать '+Math.min(4,n):s.broken?'Ремонт':'Помочь'
   bar.innerHTML='<button data-go="office" class="summary" aria-label="План заказа"><b>Офис '+v.packed+'/'+v.total+'</b> · '+time(v.due)+' ›</button><button class="fast" data-go="pack">'+text+'</button>'
  }
 }
 if(active==='office'&&v){
 let el=$('officeLive');if(el)el.textContent=progressTitle(v)
 for(let [key,text] of [['cap',v.done+' из '+v.cap],['black',v.filter+' из '+v.black],['act',v.packed===v.total?'Отдать заказ':v.ready>v.packed?'Собрать стаканы':'Помочь за баром']]){
  let node=$('live-'+key);if(node)node.textContent=text
 }
 }
 if(active==='case:party'&&office()?.stage==='ask'){$('deadline').textContent='Ответить до '+time(office().due)+' · осталось '+minutesTo(office().due)+' мин'}
 const [kind,...parts]=active.split(':'),what=parts.join(':')
 if(kind==='case'&&!has(what)||kind==='office'&&!v||kind==='visitor'&&(!guestBy(+what)||guestBy(+what).stage==='exit')){
  if(!$('shade').hidden){active='gone';render()}
 }
}
function offerPanel(){
 const v=office()
 if(!v||v.stage!=='ask')return hint('Гости уже ушли.')
 const p=s.prices[2]
 function choose(mode){
  if(v!==office()||!offerOffice(mode))return
  if(mode==='no')return done('Ася · «Ладно. Проведём встречу в сознании».')
  closePanel();notify('Тапай по чеку, чтобы ускорить бар. Готовые стаканы нужно собрать.')
 }
 const qty=v.request||20,half=Math.ceil(qty/2),black=Math.min(10,Math.floor(qty/2)),milk=qty-black
 return intro(15,'Ася · офис рядом','<span id="deadline">Ответить до '+time(v.due)+'</span>')+
 '<blockquote>— Нужно '+qty+' кофе на встречу. Успеете?</blockquote>'+
 line('Ждут в зале',coffeeLine().length)+line('Молоко / зерно',(amount(1)/1000).toFixed(1)+' л / '+amount(0)+' г')+
 btn(qty+' капучино · '+M(p*qty),()=>choose('all'),(qty*.18).toFixed(1)+' л молока.','primary')+
 (black?btn(milk+' капучино и '+black+' фильтров · '+M(p*milk+190*black),()=>choose('mix'),(milk*.18).toFixed(1)+' л молока.'):'')+
 (qty>1?btn('Взять только '+half+' капучино · '+M(p*half),()=>choose('half'),'Остальное возьмут у соседей.'):'')+
 btn('Отказаться',()=>choose('no'))+hint('Оплата на выдаче. Что не успеешь упаковать, придётся списать.')+btn('Докупить сырьё',link('quick'))
}
function progressTitle(v){return 'Готово '+v.ready+' · собрано '+v.packed+' из '+v.total+' · осталось '+minutesTo(v.due)+' мин'}
function managementHelp(){
 if(s.night)return notify('Смена закрыта')
 s.help=s.help>s.t?0:(!s.staff.some(a=>a.job==='Бариста'&&!a.away&&depthShiftAllowed(a))?(dayEnd()-1):s.t+900)
 done(s.help?(s.help>=(dayEnd()-1)?'Ты ведёшь бар':'Ты за стойкой на 15 минут'):'Ты вернулся в зал')
}
function assist(){
 let a=jobsFor('batch')||jobsFor('brew')||jobsFor('pay')||jobsFor('cook'),w=a?.work
 if(!w)return notify(s.broken?'Нужен ремонт машины':'Бариста берётся за следующий заказ')
 if(w.end<=s.t+5)return notify('Уже готово')
 let cut=w.type==='batch'?24:17
 w.end=Math.max(s.t+5,w.end-cut);w.help=(w.help||0)+1
  if(!pause)sound('ping')
 notify(a.name+' · '+(w.end<=s.t+5?'на выдачу':'помогли, −'+cut+' сек'))
}
function quickPack(){
 let v=contract()
 if(!v)return
 if(v.packed===v.total)closeOrder(v,true)
 else if(s.broken&&v.ready===v.packed)route('case:repair')
 else if(!packing(v))assist()
}
function orderPanel(){
 let v=contract()
 if(!v)return hint('Выдача закрыта.')
 let f=s.floor
 return intro(15,'Ася ждёт до '+time(v.due),'<span id="officeLive">'+progressTitle(v)+'</span>')+
 line('Капучино','<span id="live-cap">'+v.done+' из '+v.cap+'</span>')+(v.black?line('Фильтр','<span id="live-black">'+v.filter+' из '+v.black+'</span>'):'')+
 line('Если всё успеешь',M(v.cap*v.rate+v.black*menuFilter))+
 hint('Два капучино за один пролив. Тап по чеку ускоряет работу. Собирай до четырёх стаканов за раз. Команда сама отдаст готовый заказ через 45 игровых секунд.')+
 btn('<span id="live-act">'+(v.packed===v.total?'Отдать заказ':v.ready>v.packed?'Собрать стаканы':'Помочь за баром')+'</span>',()=>{if(contract()===v)quickPack();if(active==='office')closePanel()},'','primary')+
 head('Кому отдать машину')+Object.entries(ruleNames).map(([k,name],i)=>btn((f.pace===k?'• ':'')+name,()=>{f.pace=k;update()},['Два стакана в офис, один для зала.','Касса принимает оплату, кофе для остальных подождёт.','Офис ждёт, пока у стойки есть оплаченный кофе.'][i])).join('')+
 head('Сборка')+tableButton()+btn(s.help>s.t?'Уйти с подмены':'Самому выйти за стойку',managementHelp)+btn('Настроить правила',link('shift'))
}
function tableButton(){
 let t=s.floor.table,k=firstTable()
 if(t>=0)return btn('Вернуть стол №'+(t+1)+' гостям',()=>{cancelPacking();s.floor.table=-1;if(contract())contract().opened=false;update()},'Дальше собирать вручную.')
 return k<0?hint('Нет чистых свободных столов. Убери посуду или договорись с гостем.'):btn('Сделать стол №'+(k+1)+' сборочным',()=>{if(firstTable()!==k)return update();s.floor.table=k;update()},'Свободный сотрудник будет собирать стаканы. За этим столом больше не сесть.')
}
function filterPanel(){
 let f=s.floor.filter
 return head('Десять стаканов • '+M(menuFilter)+' за один')+hint('Кофеварка работает отдельно от эспрессо-машины. Партия варится 2 мин 15 сек. Через полчаса остаток спишется.')+
 line('Зерно на складе',amount(0)+' г')+
 (f.end?line('Будет готово',time(f.end)):f.n?line('Готово до '+time(f.until),f.n+' из 10'):btn('Сварить 10 порций',()=>{if(startFilter())done('Фильтр будет готов в '+time(f.end));else update()},'Понадобится 120 г зерна · '+M(120*(s.bean?1.77:2.1)),'primary'))+
 (f.n?head('Можно предложить')+(s.guests.filter(g=>g.stage==='queue'&&wantsFilter(g)).map(g=>item(takeaway(g)+' с собой','Ждёт '+waitMin(g)+' мин',link('visitor:'+g.id),g.look)).join('')||hint('Пока нет подходящих заказов.')):'')+
 btn('Правила и термос в зале',link('shift'),'Варка при очереди и самообслуживание за столом.')+
 (f.n?btn('Списать остаток',()=>{discardFilter();update()}):'')+btn('Докупить зерно',link('quick'))
}
function shiftPanel(){
 let r=s.floor,v=contract(),g=coffeeLine()
 function toggle(prop){return ()=>{r[prop]=!r[prop];update()}}
 return (typeof rushPanel==='function'?btn('Запара и очередь',link('rush'),'Управление наплывом, подмена и итог'):'')+(v?btn(progressTitle(v),link('office'),'Заказ Аси до '+time(v.due),'primary'):'')+
 (r.book>s.day&&r.regular?hint('Офис вернётся в день '+r.book+' около '+time(r.hour)+'. Можно подготовить фильтр заранее.'):'')+
 (r.lastOffice?hint('Последний заказ · '+r.lastOffice.result+'  '+M(r.lastOffice.sum)+'<br>Собрано вручную · '+r.lastOffice.manual+'. Ушли за время заказа · '+r.lastOffice.lost+'.'):'')+
 btn('Вход и формат',link('doors'),'Управлять потоком и заказами соседей.')+line('У бара',g.length)+line('Места в зале',s.tables.filter((_,i)=>seatOpen(i)).length+' своб.')+
 btn(s.help>s.t?'Уйти с подмены':'Встать за стойку на 15 минут',managementHelp,'Прикроешь кассу, пока бариста готовит.')+
 btn('Свои правила · '+s.city.rules.length,link('rules'),'Выбери условие и действие. Команда запомнит на следующие смены.')+head('Правила для команды')+hint('Действуют и без тебя. Нажми на правило, чтобы изменить его.')+
 btn('Варить фильтр · '+(r.auto?'от '+(r.brewAt||3)+' гостей':'Выкл'),()=>{let n=({0:3,3:5,5:1,1:0})[r.auto?r.brewAt||3:0];r.auto=!!n;r.brewAt=n;update()},'Запустить партию при спросе. Слишком ранняя варка грозит списанием.')+
 btn('Предлагать фильтр · '+(r.rule?'от '+r.rule+' гостей':'Выкл'),()=>{r.rule=({0:3,3:5,5:2,2:0})[r.rule];update()},'Гости, которые согласны на чёрный кофе с собой, получат его без очереди за 190 ₽.')+
 btn('Сборочный стол · '+(r.autoPack?'Авто':'Вручную'),toggle('autoPack'),'При большом заказе занимать свободный чистый стол. Освобождать после выдачи.')+
 head('Расстановка')+s.tables.map((_,i)=>btn('Стол №'+(i+1)+' · '+tableName(i),link('table:'+i))).join('')+btn(filterLabel(),link('filter'))+
 (g.length?head('Очередь')+g.map(q=>item(takeaway(q),'Ждёт '+waitMin(q)+' мин',link('visitor:'+q.id),q.look)).join(''):'')
}
function guestPanel(id){
 const g=guestBy(id)
 if(!g||!inHall(g))return hint('Гость ушёл.')
 let st=g.stage,q=st==='queue',seated=st==='drink'
 let updateGuest=(test,fn)=>()=>{if(guestBy(id)!==g||!test(g))return done('Ситуация изменилась');fn()}
 let c=s.cases.find(c=>c.guest===id)
 if(c)return (petForGuest(g)?hint('С собакой · '+petForGuest(g)):'')+btn(c.msg,link('case:'+c.id))+(typeof socialRef==='function'?btn('Подслушать разговоры',()=>route('listen',socialRef(g,'guest'))):'')
 let h=intro(g.look,knownGuests[g.member]?.name||g.socialName||takeaway(g),({queue:'В очереди',pay:'У кассы',paid:'Заказ оплачен',brew:'Заказ в работе',pickup:'У выдачи',drink:'Стол №'+(g.table+1)})[st]+' · '+(g.sit?'в зале':'с собой'))+
 (seated?hint(g.laptop?'Созвон в самом разгаре. Кофе уже холодный.':'Гость ещё за столиком.'):line('Ждёт',waitMin(g)+' мин')+hint(s.t-g.born>g.patience*.7?'Поглядывает на выход.':'Пока никуда не торопится.'))
 if(petForGuest(g))h+=line('С собакой',petForGuest(g))
 if(g.member!=null)h+=btn('Заговорить',link('chat:'+id),'Постоянный гость может запомнить договорённость.')+hint(takeaway(g)+' · '+knownGuests[g.member].bio+' Визитов · '+s.city.members[g.member].visits)
 if(g.noCheck)h+=btn('Отдать чек',()=>{giveReceipt(g);closePanel()})
 if(g.manner)h+=hint((g.segment?g.segment+' · ':'')+g.manner+(g.paper?' · посуда закончилась, только навынос':''))
 if(seated){
 h+=btn('Предложить чизкейк',updateGuest(q=>q.stage==='drink',()=>offerCake(g)),'Удастся продать — стол будет занят дольше.')+
 btn('Предложить стакан с собой',updateGuest(q=>q.stage==='drink',()=>{
 if(g.asked)return notify('Уже поговорили')
 g.asked=true;let yes=!g.laptop||rnd()<.38
 if(yes){s.tables[g.table]=s.t;exit(g);done('Гость забрал кофе. Осталось убрать стол.')}
 else{feedback(false,'Спросили, скоро ли я уйду. Через три минуты после оплаты.');done('«Я только подключился». Гость остался.')}}),'Можно освободить стол. Есть риск получить жалобу.')
 }else{
 if(!g.greeted)h+=btn('Предупредить о задержке',updateGuest(q=>inHall(q)&&q.stage!=='drink',()=>{g.greeted=true;g.patience+=125;done('«Спасибо, что сказали». Подождёт ещё две минуты.')}))
 if(q)h+=btn('Предложить фильтр · 190 ₽',updateGuest(q=>q.stage==='queue',()=>{
 if(!s.floor.filter.n)return route('filter')
 if(!wantsFilter(g))return done('«Я всё-таки дождусь своего заказа».')
 if(sellFilter(g))done('Фильтр выдан · +190 ₽')
 }),s.floor.filter.n?'Из готовой партии. Можно выдать сразу.':'Сначала нужно поставить кофеварку.')
 if(st==='paid'&&!g.priority)h+=btn('Сделать следующим',updateGuest(q=>q.stage==='paid',()=>{g.priority=true;for(let v of s.guests)if(v!==g&&v.stage==='paid')v.patience-=25;done('Заказ поднят в очереди. Остальные видели.')}))
 if(st==='brew'||st==='pay')h+=btn('Помочь с заказом',updateGuest(q=>q.stage===st,()=>{let a=crew().find(a=>a.work?.id===id);if(a)a.work.end=s.t+5;done('Ты помог с заказом')}))
 }
 return h+(typeof socialRef==='function'?btn('Подслушать разговоры',()=>route('listen',socialRef(g,'guest'))):'')+btn('План смены',link('shift'))
}
function tableName(i){if(seatInfo(i)?.patio&&!onPatio()&&freeTable(i)&&s.floor.table!==i&&s.floor.fastTable!==i)return 'веранда закрыта';return s.floor.table===i?'сборка':s.floor.fastTable===i?'самообслуживание':s.tables[i]?'посуда':freeTable(i)?'свободен':'занят'}
function useTable(i,mode){
 const r=s.floor
 if(!freeTable(i))return update()
 if(s.guests.some(g=>g.stage==='pickup'&&g.station!=null&&g.station>=0&&(g.station===i||mode==='fastTable')))return notify('Сначала дождись, пока гость заберёт кофе')
 if(r.table===i||mode==='table'){cancelPacking();r.table=-1;if(contract())contract().opened=false}
 if(r.fastTable===i||mode==='fastTable')r.fastTable=-1
 if(mode)r[mode]=i
 done('Стол №'+(i+1)+' · '+tableName(i))
}
function stationPanel(i){
 const r=s.floor
 return head('Сейчас · '+tableName(i))+(seatInfo(i)?.patio?hint('Веранда принимает гостей с мая по сентябрь с 10 до 20 часов в сухую погоду. Под сборку её можно использовать в любое время.'):'')+
 (r.table===i?'':btn('Собирать заказы',()=>useTable(i,'table'),'Когда есть готовые стаканы, свободный сотрудник упакует их по четыре.'))+
 (r.fastTable===i?btn(filterLabel(),link('filter')):btn('Поставить термос и оплату по QR',()=>useTable(i,'fastTable'),'Гости, готовые взять фильтр с собой, идут сразу сюда. Порция стоит 190 ₽. Одна кофеварка на весь зал.'))+
 (!seatOpen(i)?btn('Вернуть стол гостям',()=>useTable(i,null)):'')+
 hint('Каждая станция занимает одно место в зале. Термос и сборку можно переставить на другой чистый стол.')
}
function furnitureMenu(){
 return head('Зал · '+(styleNames[s.style]||'Интерьер'))+btn('Мебель и планировка',link('roomplan'),'Купить, восстановить, переставить, продать.')+btn('Ремонт и отделка',link('renovate'))+btn('Концепция и стиль',link('design'),styleAudience[s.style]||'')
}
