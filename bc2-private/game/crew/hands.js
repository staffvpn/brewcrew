// Player action layer. The manager and the AI use the same registers, tables and equipment.
let focus='',quickActions=[],lastQuick=''
function openFloor(){
 const f=s.floor
 s.me??=person('Ты','Управляющий',78,0,'',10)
 f.manager??={x:.48,y:.83}
 f.doors??=0
 f.post??='walk'
 f.outreach??=0
 f.bigOrders??=true
 f.format??='cafe'
 f.guestRepeat??=0
 f.calls??=0
 if(!s.me.work&&s.help<=s.t&&f.post==='bar')f.post='walk'
}
function playerGoal(n){
 const {W,H,left,ty,base,bar,tables}=layout,f=s.floor
 let v=staffGoal(s.me,n)
 if(s.me.work||s.help>s.t)return v
 let pos=f.manager,x=clamp(pos.x*W,14,W-14),y=clamp(pos.y*H,150,H-7)
 if(pos.at==='bar'){x=left+143;y=193}
 if(pos.at==='machine'){x=left+85;y=155}
 if(pos.at==='table'){x=tables[pos.i]+(pos.i?-1:1)*32;y=layout.tableYs?.[pos.i]??ty}
 if(pos.at==='door'){x=layout.door[0]<0?25:W-28;y=layout.door[1]}
 for(let [l,t,r,b] of furniture(layout)){
  if(x>l&&x<r&&y>t&&y<b)y=y-t<b-y?t-1:b+1
 }
 return {...v,x:Math.round(x),y:Math.round(y),act:pos.at==='machine'?'rinse':'idle',dir:pos.at==='machine'?'N':pos.at==='table'?pos.i?'W':'E':x<W*.5?'SE':'SW'}
}
function busyMe(){
 if(!s.me?.work)return false
 notify('Ты уже занят · '+actName(s.me).toLowerCase());return true
}
function walkTo(pos){
 if(s.night||busyMe())return false
 s.help=0;s.floor.post='walk';s.floor.manager={x:.5,y:.83,...pos}
 return true
}
function manualJob(type,g,base,target){
 if(s.night||busyMe())return
 if(s.city.powerUntil>s.t&&['pay','brew'].includes(type))return notify('Нет электричества')
 if(type==='pay'&&(!g||g.stage!=='queue'||jobsFor('pay')))return notify('Касса уже занята')
 if(type==='brew'&&(!g||g.d>=9||g.stage!=='paid'||(g.d<=3?(machineSlot()<0||s.broken||propertyBusy('bar')):crew().some(a=>a.work?.type==='brew'&&guestBy(a.work.id)?.d>=4))))return notify('Пока занято')
 if(type==='clean'&&(!s.tables[target]||crew().some(a=>a.work?.type==='clean'&&a.work.target===target)))return notify('Стол уже убирают')
 walkTo(type==='clean'?{at:'table',i:target}:{at:'bar'})
 if(type==='pay')g.price=priceNow(g.d)
 if(type==='brew'&&contract())contract().last='hall'
 let group=type==='brew'&&g.d<=3?machineSlot():-1;assign(s.me,type,g,base*(group>=0?machineDuration():1),target);if(type==='brew')s.me.work.group=group
 s.me.last=s.t
 record((type==='pay'?'Ты на кассе · ':type==='brew'?'Готовишь · ':'Убираешь стол №')+(g?takeaway(g):target+1))
 sound('ping')
}
function onSpot(id){
 if(s.night)return route('end')
 if(id.startsWith('dog:'))return route('visitor:'+id.split(':')[1])
 if(id==='ticket'||id==='pack'){if(id==='pack')quickPack();else assist();return}
 if(id.startsWith('group:')){
  let c=s.cases.find(c=>c.visit&&c.visit===s.visit?.id)
  return route(c?'case:'+c.id:contract()?'office':'phone')
 }
 if(id.startsWith('staff:')||id.startsWith('visitor:'))return route(id)
 if(id.startsWith('table:')){const i=+id.split(':')[1];if(s.tables[i])return tapCleanTable(i);return}
 if(id.startsWith('order:'))return tapOrder(+id.split(':')[1])
 if(id.startsWith('visitor:')||id.startsWith('staff:')||['me','bar','door','filter','machine'].includes(id)){
  focus=focus===id?'':id;return
 }
 route(id)
}
function focusActions(){
 const [kind,p]=focus.split(':'),i=+p,g=guestBy(i),a=s.staff[i],me=s.me
 let actions=[]
 function push(title,fn){actions.push({title,fn})}
 function page(title,path){push(title,()=>route(path))}
 if(kind==='visitor'&&g&&inHall(g)){
  let problem=s.cases.find(c=>c.guest===i)
  if(g.noCheck)push('Отдать чек',()=>{giveReceipt(g);notify('Чек у гостя')})
  if(g.stage==='queue'&&s.city.loyalty&&s.city.members[g.member]?.points&&!g.redeem)push('Баллы',()=>redeem(g))
  if(problem)page('Ответить','case:'+problem.id)
  if(g.stage==='queue'&&!jobsFor('pay'))push('Взять заказ',()=>manualJob('pay',g,20,1))
  if(g.stage==='paid'&&g.d<9&&(g.d<=3?machineSlot()>=0&&!s.broken&&!propertyBusy('bar'):!crew().some(a=>a.work?.type==='brew'&&guestBy(a.work.id)?.d>=4)))push('Приготовить',()=>manualJob('brew',g,dishes[g.d][3]*.77,0))
  if(g.stage==='queue'&&s.floor.filter.n&&wantsFilter(g))push('Дать фильтр',()=>{if(sellFilter(g))record('Ты выдал фильтр · '+money(menuFilter))})
  if(g.stage==='brew'||g.stage==='pay')push('Помочь',()=>{
   let actor=crew().find(b=>b.work?.id===g.id)
   if(actor){actor.work.end=s.t+5;sound('ping')}
  })
  if(g.stage==='pickup')push('Выдать',()=>{if(g.stage==='pickup')finish(g)})
  if(g.stage==='paid'&&!g.priority)push('Вне очереди',()=>{g.priority=true;for(let v of s.guests)if(v!==g&&v.stage==='paid')v.patience-=25;record('Ты изменил порядок выдачи')})
  if(g.stage==='drink'&&!g.offered&&available(4))push('Чизкейк',()=>offerCake(g))
  if(g.stage!=='drink'&&!g.greeted&&actions.length<2)push('Предупредить',()=>{g.greeted=true;g.patience+=125;notify('Подождёт ещё две минуты')})
  actions=actions.slice(0,2);page(knownGuests[g.member]?.name||g.socialName||'Гость','visitor:'+i);if(typeof socialActorHistory==='function'&&socialActorHistory(socialRef(g,'guest')).length)push('Подслушать',()=>route('listen',socialRef(g,'guest')))
 }else if(kind==='staff'&&a){
  let talk=s.cases.find(c=>c.actor===i)
  if(talk)page('Поговорить','case:'+talk.id)
  if(a.job==='Бариста'&&!a.away){
   push('За кассу',()=>setRole(a,'pay'));push('На кофе',()=>setRole(a,'brew'))
  }else if(a.job==='Повар'){page('На кухню','kitchen')
  }else if(a.job==='Мойщица'&&s.tables.some(Boolean)){
   push('Убрать стол',()=>{let t=s.tables.findIndex((v,i)=>v&&!crew().some(p=>p.work?.type==='clean'&&p.work.target===i));if(t>=0&&free(a))assign(a,'clean',null,53,t);else notify('Уже занята')})
  }
  if(a.job==='Мойщица')page('Мойка','sink')
  if(a.work&&['pay','brew','cook','clean','wash','sweep','batch'].includes(a.work.type)&&!talk)actions.unshift({title:'Помочь',fn:()=>{if(a.work)a.work.end=Math.max(s.t+5,a.work.end-28)}})
  if(actions.length>2)actions.length=2
  page(a.name,'staff:'+i);if(typeof socialActorHistory==='function'&&socialActorHistory(socialRef(a,'staff')).length)push('Подслушать',()=>route('listen',socialRef(a,'staff')))
 }else if(kind==='bar'||kind==='me'){
  if(!me.work)push(s.help>s.t?'Сойти с кассы':'Встать за бар',managementHelp)
  if(me.work)push('Ускорить',()=>{me.work.end=s.t+5;sound('ping')})
  page('План смены','shift');page('Вход','doors')
 }else if(kind==='door'){
  push(s.floor.doors>s.t?'Открыть':'Стоп на вход',toggleDoor)
  page('Формат','doors');page('Позвать офис','outreach')
 }else if(kind==='machine'){
  if(s.broken)page('Починить','case:repair')
  else if(jobsFor('brew')||jobsFor('batch'))push('Помочь',assist)
  else push('Встать за бар',managementHelp)
  page('Машина','machine');page('План смены','shift')
 }else if(kind==='filter'){
  let f=s.floor.filter
  if(!f.n&&!f.end)push('Сварить 10',()=>{if(startFilter())notify('Фильтр к '+time(f.end))})
  page('Кофеварка','filter');page('Правила','shift')
 }
 return actions
}
function paintQuick(){
 let pane=$('direct'),list=focus&&!active&&!s.night?focusActions():[]
 if(!list.length)focus=''
 let sig=focus+list.map(a=>a.title).join('/')+!!contract()
 quickActions=list
 if(lastQuick===sig)return
 for(let [id,b] of Object.entries(buttons))b.classList?.toggle('selected',focus===id)
 lastQuick=sig
 pane.innerHTML=list.map((a,i)=>'<button data-quick="'+i+'">'+a.title+'</button>').join('')
 if(!list.length)return
 let q=buttons[focus]
 if(q){
  let x=Number(q.style.left?.replace('%','')||50),y=Number(q.style.top?.replace('%','')||50)
  pane.style.left='clamp(min(50%, 164px), '+x+'%, max(50%, 100% - 164px))'
  pane.style.top=y>62?'calc('+y+'% - 84px)':'calc('+y+'% + 50px)'
 }
}
function offerCake(g){
 if(g.offered||g.stage!=='drink')return notify('Уже предложили')
 if(!available(4))return notify('Витрина пуста')
 g.offered=true
 if(rnd()<clamp(.65-(priceNow(4)-340)/470,.1,.85)){
  consume({d:4});sell({d:4,price:priceNow(4)});g.cake=true;g.end+=240;done('Чизкейк · +'+M(priceNow(4)))
 }else done('«Я по работе здесь. То есть за свой счёт».')
}
function setRole(a,role){
 const other=s.staff.filter(b=>b!==a&&b.job==='Бариста')
 if(a.role===role)role=''
 for(let b of other)if(b.role===role)b.role=''
 a.role=role
 if(role&&other.length===1)other[0].role=role==='pay'?'brew':'pay'
 if(!role)for(let b of other)b.role=''
 s.habits.assign=false
 note(a,role==='pay'?'В первую очередь касса':role==='brew'?'Сначала напитки':'Свободная смена ролей')
 done(a.name+' · '+roleName(a))
}
function roleName(a){return a.role==='pay'?'Касса':a.role==='brew'?'Кофе':'Подмена'}
function toggleDoor(){
 let f=s.floor
 f.doors=f.doors>s.t?0:Math.min(dayEnd(),s.t+600)
 done(f.doors?'Вход закрыт до '+time(f.doors):'Дверь открыта')
}
function doorsPanel(){
 let f=s.floor
 return head('Поток гостей')+line('Сейчас',f.doors>s.t?'Закрыто до '+time(f.doors):'Открыто')+
 btn(f.doors>s.t?'Открыть':'Закрыть вход на 10 минут',toggleDoor,'Очередь и принятые заказы останутся. Прохожие пойдут дальше.')+
 head('Как работаем')+
 [['cafe','Обычная кофейня','Решение остаться зависит от гостя и времени суток.'],['take','Окно навынос','Посадки нет. Утром и вечером больше прохожих, днём меньше гостей.'],['local','Кофейня по соседству','Дольше сидят, чаще возвращаются. Утром меньше трафик.']].map(([id,t,sub])=>btn((f.format===id?'• ':'')+t,()=>{f.format=id;done('Формат · '+t)},sub)).join('')+
 head('Заказы по соседству')+btn(f.bigOrders?'Отключить большие заказы':'Принимать большие заказы',()=>{f.bigOrders=!f.bigOrders;update()},'Уже обещанное нужно выполнить.')+
 btn('Предложить кофе офису',link('outreach'))+btn('Вернуться к плану',link('shift'))
}
function outreachPanel(){
 if(!estate()?.office)return hint('Рядом нет офисного центра. Можно работать с местными гостями и рекламой.')
 let f=s.floor
 if(contract())return btn('К текущему заказу',link('office'))
 if(has('party'))return btn('Ася уже здесь',link('case:party'))
 if(s.visit||f.outreach>s.t)return hint('Дождись посетителей у стойки.')
 if(s.night||s.t>79500)return hint('Сегодня в офисе уже никого.')
 if(f.calls>=2)return hint('Сегодня в офис уже звонили дважды. Следующая попытка завтра.')
 if(f.doors>s.t)return btn('Открыть вход',toggleDoor)
 let chance=clamp(.45+(s.rate-4)*.23+f.regular*.09+(s.t<39600?.1:0)-(s.weather===1?.2:0)-coffeeLine().length*.04,.12,.92)
 return head('Ася · офис напротив')+hint('Вероятность зависит от времени, погоды, загрузки, рейтинга и опыта прошлых заказов. Можно позвонить дважды за смену.')+
 btn('Позвать за кофе',()=>{if(s.visit||s.night||s.t>79500||f.outreach>s.t||f.calls>=2||f.doors>s.t)return update()
 f.calls++
 if(rnd()<chance){f.outreach=s.t+25;f.outreachQty=pick([3,5,6,8,12,16,20]);done('Ася · «Уже идём»')}
 else {f.officeAt=Math.max(f.officeAt,s.t+1200);done('«Планёрку отменили. Редкий случай, когда все довольны».')}
 },'Если согласятся, три человека придут к стойке.','primary')
}

function tapCleanTable(i){
 if(!s.tables[i]||s.guests.some(g=>g.stage==='drink'&&g.table===i))return false
 for(let a of crew())if(a.work?.type==='clean'&&a.work.target===i)a.work=null
 s.tables[i]=0;s.city.dishes++;s.city.dirt=Math.max(0,s.city.dirt-1)
 progressEarn('manual',1);sound('ping');notify('Стол убран');return true
}
function tapOrder(id){
 const g=guestBy(id);if(!g||!inHall(g))return false
 const a=crew().find(a=>a.work?.id===id),w=a?.work
 if(w){if(w.end<=s.t+5)return false;w.end=Math.max(s.t+5,w.end-20);sound('ping');return true}
 if(g.stage==='pickup'){finish(g);return true}
 if(g.stage==='paid'||g.stage==='queue'){g.priority=true;g.born=Math.min(g.born,s.t-30);if(free(s.me)){manualJob(g.stage==='queue'?'pay':'brew',g,g.stage==='queue'?20:dishes[g.d][3],0)}return true}
 return false
}
