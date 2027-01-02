// The first live shift is an authored crisis arc, built on actual orders and staff.
// No money, guests, or completed checks are fabricated.
function firstShiftArm(force=false){
 if(s.city.failed||s.city.opening||s.start||!s.city.fitted)return false
 if(s.city.firstShift&&!force)return false
 const tomorrow=s.night||s.t>73800,day=s.day+Number(tomorrow),start=tomorrow?21600:s.t
 s.city.firstShift={day,start,next:start+1800,waves:0,waiting:0,incident:0,stage:'prepare',handled:0,missed:0,history:[],slow:false,reviewed:false,done:false}
 if(!tomorrow)firstShiftBrief()
 return true
}
function firstShiftLive(){const f=s.city.firstShift;if(f&&!f.done&&!f.waves&&s.day>f.day&&!s.night){f.day=s.day;f.start=s.t;f.next=s.t+1800;f.brief=false}return f&&!f.done&&!s.night&&!s.city.opening&&f.day===s.day?f:null}
function firstShiftCase(id,who,msg,seconds=0,actor=-1){
 const f=firstShiftLive();if(!f||has('first:'+id))return
 add('first:'+id,who,msg,actor,seconds?s.t+seconds:0)
 const c=has('first:'+id);if(c){c.kind='openingShift';c.firstType=id}
}
function firstShiftBrief(){
 const f=firstShiftLive();if(!f||f.brief)return
 f.brief=true
 firstShiftCase('plan','Принять смену',rushPresent().some(a=>a.job==='Бариста')?'Начни спокойно. Посмотри зал, распределение ролей и остатки. Тап по заказу ускоряет, по грязному столу — убирает.':'Ты пока один за баром. Тап по заказу помогает обслужить гостя. Позже найми команду.',0)
 record('Первый день · начни с распределения работы.')
}
function firstShiftWave(f){
 if(rushActive()||s.floor.doors>s.t||s.city.powerUntil>s.t||s.t>80400)return false
 if(!dishes.some((d,i)=>available(i))&&!s.floor.filter.n){
  if(!f.stockAlert){f.stockAlert=true;firstShiftCase('stock','Закончились продукты','Покупатели у входа, но продать нечего. Докупи сырьё или временно закрой вход.',0)}
  f.next=s.t+120;return false
 }
 remove('first:review');const number=f.waves+1
 if(!rushStart(number===1?1:2))return false
 const e=rushActive(),r=rushState()
 e.intro=true;e.introNo=number;e.cause=number===1?(estate()?.office?'У соседей раннее собрание. Люди пришли за кофе одновременно.':'У остановки скопились люди. Почти все пошли за кофе.'):'Следующая волна: люди увидели открытый бар и подошли почти одновременно.'
 e.end=s.t+(number===1?440:780);e.nextArrival=s.t+10;e.nextIncident=s.t+140
 f.waves=number;f.stage='rush';f.waveId=e.id;f.incident=0;f.waiting=0;f.slow=true
 for(let j=0;j<(number===1?2:4);j++)rushTicket(r,e)
 const staff=rushPresent().filter(a=>a.job==='Бариста'&&a.until<=s.t),g=waiting().find(g=>!g.bulk)
 if(staff.length){
  const lines=number===1?['Только открылись, а уже хочется Z-отчёт.','Кто им всем сказал, что мы открылись?','Пять минут назад я протирал стойку. Это был прекрасный период моей жизни.']:['Второй заход. Пожалуйста, не делайте вид, что мы охуенно справились с первым.','Главное не перепутать капучино с заявлением на увольнение.','Счётчик стаканов пошёл, а у меня в голове счётчик до конца смены.']
  rushSay(staff[0],lines[Math.floor(rushRandom(r)*lines.length)],staff[1],number===1?'Меня даже никто не успел спросить, как выходные.':'Прекрасно. Значит, перерыв снова воображаемый.')
 }else if(g&&typeof socialEmit==='function'){
  const ref=socialRef(g,'guest');socialEmit('rush',[ref],[{actor:ref,text:'Вы тут один? Я просто уточняю, успею ли я состариться в очереди.'}])
 }
 firstShiftCase('queue','У стойки',number===1?'Очередь уже внутри. Решай, как принимать заказы: оставить одного на кассе, подменить или ограничить вход.':'Вторая волна. Если не разобрать выдачу, люди начнут уходить с оплаченными чеками.',540)
 record('Кризисная смена · '+e.cause)
 return true
}
function firstShiftTick(){
 const f=firstShiftLive();if(!f||offline)return
 firstShiftBrief()
 {
  for(const c of [...s.cases])if(c.kind==='openingShift'&&c.deadline&&s.t>=c.deadline){
   f.missed++;if(c.firstType==='queue')for(let g of waiting().slice(0,4))g.patience=Math.max(60,g.patience-90)
   remove(c.id);record('Не ответил вовремя · '+c.who)
  }
 }
 let e=rushActive()
 if(e?.intro&&e.id===f.waveId){
  // Exactly one authored incident per wave, only if a real backlog reaches a real worker.
  if(f.waves>1&&!f.incident&&s.t-e.start>=85&&waiting().length+rushState().outside.length>=4){
   const a=rushPresent().filter(a=>a.job==='Бариста'&&!a.temp&&a.until<=s.t).sort((a,b)=>b.stress-a.stress)[0]
   if(a){
    f.incident=1;rushCancelWork(a);a.until=s.t+460;a.reason=f.waves===1?'Паника':'На перекуре';a.stress=clamp(a.stress+22,0,99)
    let kind=f.waves===1?'panic':'walkout'
    rushIssue(e,kind,a.name,kind==='panic'?'Я три раза спросил, чей капучино. Все трое ответили «мой». Блядь, я сейчас встану и уйду.':'«Я на секунду подышать». Ушёл за дверь. На баре заказы, а секунду никто не нашёл.',s.staff.indexOf(a),390,{uid:a.uid})
    rushSay(a,kind==='panic'?'У меня очередь из людей, а в голове очередь из ошибок.':'Выдача есть, желания выдавать нет.');f.slow=true
   }else if(!rushPresent().some(a=>a.job==='Бариста')){
    f.incident=1;firstShiftCase('solo','Ты один за стойкой','Чеки копятся. Быстрый фильтр, ограничение входа или продолжить принимать всех — выбирай.',540);f.slow=true
   }
  }
  if(!f.waiting&&s.t-e.start>=195&&waiting().length>=5){
   f.waiting=1
   const q=waiting().sort((a,b)=>a.born-b.born).find(g=>!g.bulk)
   if(q){q.priority=false;firstShiftCase('guest','Гость у стойки','«Я пятнадцать раз видел, как вы перекладываете стаканы. А кофе мой где?»',420);const c=has('first:guest');if(c){c.guest=q.id;c.look=q.look}if(typeof socialEmit==='function'){const ref=socialRef(q,'guest');socialEmit('rush',[ref],[{actor:ref,text:'Я пятнадцать раз видел, как вы перекладываете стаканы. А кофе мой где?'}])}}
  }
  if((amount(1)<1800||amount(0)<300)&&!f.stockAlert){f.stockAlert=true;firstShiftCase('stock','На складе мало сырья','Зерно: '+Math.round(amount(0))+' г, молоко: '+(amount(1)/1000).toFixed(1)+' л. Проверь стоп-лист и докупи продукты.')}
 }else if(f.stage==='rush'){
  const x=rushState().history.find(h=>h.day===s.day&&h.introNo===f.waves)
  if(x)f.history.push({level:x.level,served:x.served,lost:x.lost,peak:x.peak,peakOut:x.peakOut,sales:x.sales})
  f.stage=f.waves<1?'recovery':'review';f.next=s.t+1260
  remove('first:queue');remove('first:guest');remove('first:solo')
  if(f.waves<1)firstShiftCase('review','Между наплывами','Очередь ушла. Есть время проверить склад, вымыть посуду и разобрать работу команды. Скоро люди вернутся.')
  else firstShiftCase('review','Разбор смены','Первая очередь позади. Сверь выдачу, потери, остатки и реши, как работать дальше.')
 }
 if(!e&&f.waves<1&&s.t>=f.next)firstShiftWave(f)
 if(f.stage==='review'&&f.reviewed){f.done=true;f.stage='done';record('Кризисная смена разобрана. Дальше — обычная жизнь района.')}
}
function firstShiftClose(){
 const f=s.city.firstShift
 if(f&&!f.done&&f.day===s.day&&offline&&!f.waves){f.day++;f.start=21600;f.next=23400;f.brief=false}
 else if(f&&!f.done&&f.day===s.day){f.done=true;f.stage='done';record('Кризисная смена закрыта · решено '+f.handled+', пропущено '+f.missed)}
 s.cases=s.cases.filter(c=>c.kind!=='openingShift')
}
function firstShiftStaffRoles(){
 const staff=rushPresent().filter(a=>a.job==='Бариста'&&!a.temp)
 if(staff.length>=2){staff[0].role='brew';staff[1].role='pay';s.habits.assign=true}
 else if(staff[0])staff[0].role='brew'
 s.floor.post='bar';s.help=staff.length?Math.min((dayEnd()-1),s.t+(staff.length>=2?900:1800)):(dayEnd()-1)
 if(s.me)s.me.role='pay'
}
function firstShiftStory(c,say){
 const f=firstShiftLive()
 function choose(title,msg,action,sub){
  say(title,msg,()=>{if(!f)return false;const result=action?.();if(result===false)return false;f.handled++;return typeof result==='string'?result:undefined},sub)
 }
 const prepare=()=>{if(!s.floor.filter.n&&!s.floor.filter.end){if(!startFilter())return false}s.floor.auto=true;s.floor.brewAt=3;s.floor.rule=3}
 const stand=()=>{if(s.me?.work){notify('Управляющий занят');return false}firstShiftStaffRoles()}
 const warn=()=>{for(const g of waiting())g.patience+=Math.min(150,Math.max(45,180-(s.t-g.born)/4));record('Объяснили очереди, сколько ждать')}
 if(c.firstType==='plan'||c.firstType==='queue'||c.firstType==='solo'){
  choose('Встать на кассу и распределить роли','Ты берёшь кассу. Бариста готовят, чеки передаются дальше.',stand,'Сам участвуешь в обслуживании; в зале задач всё ещё много.')
  choose('Запустить фильтр и предлагать без очереди','Поставили партию. Через 2:15 по часам смены — 10 порций.',prepare,'120 г зерна; только согласные гости покупают.')
  choose('Ограничить вход на пять минут','Новые гости не входят. Команда заканчивает оплаченные заказы.',()=>{s.floor.doors=s.t+300;warn()},'Часть людей уйдёт, но бар разгрузится.')
  choose('Пока работаем как есть','Предупредили очередь о задержке. Проблема мощности бара осталась.',warn)
 }else if(c.firstType==='guest'){
  const g=guestBy(c.guest)
  choose('Подойти и уточнить заказ','Гость узнал, где его заказ.',()=>{if(!g||g.stage==='exit')return false;g.priority=true;g.greeted=true;g.patience+=240},'У заказа приоритет. Другие подождут дольше.')
  choose('Предложить фильтр','Гость взял готовый фильтр.',()=>{if(!g||!s.floor.filter.n||!wantsFilter(g)||g.stage!=='queue'){notify('Нет готового фильтра или гость не согласен');return false}return sellFilter(g)})
  choose('«Ещё немного, у нас запара»','Гость понял, но терпение не бесконечно.',warn)
 }else if(c.firstType==='stock'){
  choose('Докупить зерно и молоко · '+money(2*goods[1][3]*1.6+goods[0][3]*1.6),'Купили 1 кг зерна и 2 л молока в магазине рядом.',()=>{const p=goods[0][3]*1.6+goods[1][3]*3.2;if(!spend(p,'Экстренная закупка'))return false;addLot(0,1000,s.day+goods[0][4],goods[0][3]*1.6/1000);addLot(1,2000,s.day+goods[1][4],goods[1][3]*1.6/1000,true);f.stockAlert=false})
  choose('Остановить продажи того, чего нет','Недоступные позиции поставлены в стоп-лист.',()=>{for(let i=0;i<dishes.length;i++)if(!available(i))s.city.enabled[i]=false;f.stockAlert=false})
 }else if(c.firstType==='review'){
  choose('Проверить остатки и подготовиться к следующей волне','Проверили молоко, зерно и очередь. Дальше решения уже за тобой.',()=>{f.reviewed=f.stage==='review';if(f.waves<2&&amount(0)>=120&&!s.floor.filter.n&&!s.floor.filter.end)startFilter();s.staff.forEach(a=>a.stress=Math.max(0,a.stress-5))})
  choose('Ничего не менять','По итогам старые правила оставили. Следующая очередь покажет результат.',()=>{f.reviewed=f.stage==='review'})
 }
}
function firstShiftPanel(){
 const f=firstShiftLive(),e=rushActive(),q=waiting().length,street=s.city.rush?.outside?.length||0
 let h=head(f?'Кризисная смена · '+(f.waves?f.waves+' / 2':'подготовка'):'Управление сменой')+hint(e?'Люди уже в зале. Выбери действие, затем смотри, помогает ли оно.':f?.stage==='recovery'?'Следующий наплыв ожидается около '+time(f.next)+'. Пополни склад и разбери очередь.':'Не просто наблюдай: распределяй работу, разбирай заказы, решай вопросы.')
 h+=line('У стойки / на улице',q+' / '+street)+line('Выдано / потеряно',s.stats.served+' / '+s.stats.lost)+line('Молоко / зерно',(amount(1)/1000).toFixed(1)+' л / '+Math.round(amount(0))+' г')
 const cases=rushTasks()
 if(cases.length)h+=head('Решить сейчас')+cases.slice(0,5).map(c=>btn(html(c.who),link('case:'+c.id),html(c.msg),'primary')).join('')
 h+=btn('Самому на кассу',()=>rushManager('pay'))+btn('Самому готовить кофе',()=>rushManager('brew'))+btn('Варить фильтр',link('filter'))+btn('Докупить продукты',link('quick'))+btn('Управление входом',link('doors'))+btn('Команда и роли',link('team'))+btn('Зал и очередь',link('rush'))
 if(f?.history.length)h+=head('Волны за смену')+f.history.map((x,i)=>line('Наплыв '+(i+1),x.served+' выдано · '+x.lost+' потеряно')).join('')
 return h
}
function firstShiftHud(){const f=firstShiftLive();if(!f)return '';let label=f.stage==='prepare'?'Принять смену':f.stage==='rush'?'Решать аврал':f.stage==='recovery'?'Подготовиться к следующей волне':'Разобрать смену';return '<button class="first-shift-hud" data-go="firstshift"><b>'+label+'</b><small>'+ (f.stage==='rush'?'Волна '+f.waves+' из 2':f.stage==='recovery'?'Следующая · '+time(f.next):'Что делать сейчас')+'</small></button>'}
