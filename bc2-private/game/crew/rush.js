// BREW ENGINE — pressure waves. All sales still pass through the normal order pipeline.
// The scheduler uses active real-time equivalents; the wave itself runs on the shift clock.
const rushNames=['','Наплыв','Жёсткая запара','ПОЛНЫЙ ПИЗДЕЦ']
const rushLines={
 panic:['Я не понимаю, какой стакан чей. Они все орут. Блядь, я сейчас просто уйду.','Тут три Александра и четыре капучино. Я уже готов выдавать по паспорту.','Я с утра бариста, к обеду логист. Сейчас, кажется, свидетель.','Я только что спросил у кофемолки, с собой ей или здесь.','Попросили латте без молока, я кивнул. Что я им, блядь, пообещал?','Я дважды прочитал один чек. На третий раз он прочитал меня.'],
 walkout:['Вышел на улицу. «Мне похуй. Я сейчас или покурю, или уволюсь».','«Я на секунду». Секунда закончилась, человек нет.','«Пусть эти двадцать человек сами распределят между собой мои обязанности».','«Я не на перерыв. Я просто ненадолго перестал быть сотрудником».'],
 fight:['«Вы здесь не стояли». — «Я тут стою с прошлого государственного строя». Уже ругаются между собой.','«Я на минуту отлучился». — «Вы ушли на полноценную жизнь, вернитесь в конец».','«Мне только спросить». — «А нам только стоять, блядь?»','«Я пораньше пришёл». — «На работу надо было пораньше выйти, не сюда».','Два гостя решили, что их кофе приготовили первыми. Кофе пока один.'],
 help:['«Я работал в общепите. Могу попросить людей не стоять у выдачи?»','«Я могу объяснить, что очередь одна. Мне всё равно ждать».','«У вас люди не за кофе стоят, они в друг друга упёрлись. Позвать их в сторону?»'],
 endBad:['Это не смена была, это коллективное заявление на увольнение.','Кто считает очередь, тот уже не сможет считать свои зубы от стресса.','За двадцать минут я успел разочароваться в кофе, людях и гражданском обществе.'],
 endGood:['Можем теперь минуточку никто никого не обслуживать?','Чудо. Мы выжили. Теперь помойте вот это, пока я не передумал.','Мне кажется, я сегодня получил второе образование. Диплом в мусорке.']
}
function rushLine(r,kind){let list=rushLines[kind];return list[Math.floor(rushRandom(r)*list.length)]}
function rushState(){
 const r=s.city.rush??={clock:0,next:0,rng:(s.seed^0x8e73a461)>>>0,episode:null,outside:[],history:[],seq:0}
 r.outside??=[];r.history??=[];r.clock??=0;r.seq??=0
 if(!r.next)r.next=r.clock+rushInterval(r)
 return r
}
function rushRandom(r){r.rng=(Math.imul(r.rng||1,1664525)+1013904223)>>>0;return r.rng/4294967296}
function rushInterval(r){return Math.round(460+rushRandom(r)*560)}
function rushCapacity(){return Math.round(clamp(8+(estate()?.area||profile().area||38)/8+s.tables.length*.8,11,22))}
function rushPresent(){return s.staff.filter(a=>!a.away&&depthShiftAllowed(a)&&a.rushAbsentDay!==s.day&&!(a.until>s.t&&['Отгул','Не вышел','Опаздывает'].includes(a.reason)))}
function rushActive(){return s.city.rush?.episode||null}
function rushStart(level){
 const r=rushState()
 if(r.episode||s.night||s.start||s.city.opening||s.city.failed||s.floor.doors>s.t||s.t>81500)return false
 const h=s.t/3600,roll=rushRandom(r),quality=clamp(.85+(s.rate-4)*.16,.65,1.15)
 level=level|| (roll<.26?1:roll<.86?2:3)
 let causes=['С соседней остановки разом пришли люди','В районе закончилась встреча','В соседней кофейне очередь оказалась ещё хуже']
 if(s.weather===1)causes.push('Ливень загнал прохожих под крышу')
 if(h>=17)causes.push('Закончился сеанс неподалёку','Люди вышли с мероприятия')
 if(h<11&&estate()?.office)causes.push('В соседнем офисе сдвинули начало рабочего дня')
 if(s.weather!==1&&h>=11)causes.push('Группа гуляющих решила взять кофе')
 const cause=causes[Math.floor(rushRandom(r)*causes.length)]
 const dur=720+Math.round(rushRandom(r)*360/5)*5
 r.episode={clockStart:r.clock,id:++r.seq,day:s.day,start:s.t,end:s.t+dur,level,cause,quality,nextArrival:s.t+5,nextIncident:s.t+80,base:{sales:s.stats.sales,served:s.stats.served,lost:s.stats.lost,rate:s.rate},peak:0,peakOut:0,arrivals:0,admitted:0,turned:0,incidents:0,recall:0,tips:0,people:rushPresent().map(a=>a.uid)}
 record(rushNames[level]+' · '+cause+'.');if(!offline)sound('ping')
 return true
}
function rushLoss(r,e,why){
 s.stats.lost++;s.stats.queue++;if(e)e.turned++
 if(why&&rushRandom(r)<.045)feedback(false,why)
}
function rushAdmission(r,e,ticket){
 if(s.floor.doors>s.t||s.city.powerUntil>s.t)return false
 if(waiting().length>=rushCapacity()||s.guests.filter(inHall).length>=rushCapacity()+s.tables.length)return false
 const g=arrive(true,ticket)
 if(g){g.rushId=ticket?.wave||e?.id; if(e)e.admitted++;return true}
 return true // refusal for stock/price is already counted by arrive()
}
function rushTicket(r,e){
 const q={id:++r.seq,look:[3,4,5,6,8,9,11,12,13,14][Math.floor(rushRandom(r)*10)],born:s.t,patience:Math.round((e.intro?330:135)+rushRandom(r)*330),wave:e.id,intro:!!e.intro}
 e.arrivals++
 if(s.floor.doors>s.t){rushLoss(r,e);return}
 // Existing outside customers have priority; don't let new visitors cut the line.
 if(!r.outside.length&&rushAdmission(r,e,q))return
 if(r.outside.length>=28){rushLoss(r,e,'В очереди на улице стояли дольше, чем ехали сюда.');return}
 r.outside.push(q)
}
function rushCancelWork(a){
 let w=a.work;if(!w)return
 const g=guestBy(w.id)
 if(g&&g.stage!=='exit'&&['pay','brew','cook'].includes(w.type)){if(w.type==='pay')g.stage='queue';if(['brew','cook'].includes(w.type))g.stage='paid'}
 a.work=null
}
function rushIssue(e,kind,who,msg,actor,seconds,extra={}){
 let id='rush:'+e.id+':'+kind
 if(has(id))return
 add(id,who,msg,actor,seconds?s.t+seconds:0)
 Object.assign(has(id),{kind:'rush',rushKind:kind,wave:e.id,...extra})
 e.incidents++
}
function rushSay(a,text,b,reply){
 if(typeof socialEmit!=='function'||!a)return
 const x=socialRef(a,'staff'),y=b?socialRef(b,'staff'):null
 socialEmit('rush',y?[x,y]:[x],[{actor:x,text},...(y&&reply?[{actor:y,text:reply}]:[])])
}
function rushPanicChance(a,e,pressure){
 let xp=a.rushXp||0
 return clamp((.025+(100-a.skill)*.0042+a.stress*.0034+(a.trait==='На нервах'?.15:0)+(a.trait==='Вспыльчивый'?.09:0))*pressure*(e.level===3?1.18:e.level===1?.4:.9)/(1+xp*.13),.015,.82)
}
function rushIncident(r,e){
 const pressure=clamp((waiting().length+r.outside.length*.62)/Math.max(4,rushPresent().length*3),0,2)
 if(pressure<.8)return
 const a=rushPresent().filter(a=>a.job==='Бариста'&&a.until<=s.t&&!a.temp).sort((a,b)=>b.stress-a.stress)[0]
 const roll=rushRandom(r)
 if(a&&!has('rush:'+e.id+':panic')&&roll<rushPanicChance(a,e,pressure)){
  rushCancelWork(a);a.until=s.t+180;a.reason='Паника';a.stress=clamp(a.stress+12,0,99)
  rushIssue(e,'panic',a.name,rushLine(r,'panic'),s.staff.indexOf(a),125,{uid:a.uid})
  rushSay(a,'У меня сейчас не кофе, а ебаный экзамен на выживание.');return
 }
 if(a&&e.level>=2&&a.stress>61&&roll>.91&&a.rushWalkout!==s.day&&rushRandom(r)<.44){
  rushCancelWork(a);a.rushWalkout=s.day;a.until=s.t+360;a.reason='На перекуре';a.stress=clamp(a.stress-6,0,99)
  rushIssue(e,'walkout',a.name,rushLine(r,'walkout'),s.staff.indexOf(a),240,{uid:a.uid})
  return
 }
 const guests=waiting().filter(g=>['queue','paid','brew'].includes(g.stage))
 if(guests.length>=4&&roll>.61&&roll<.82&&!has('rush:'+e.id+':fight')){
  let [g,h]=guests.sort((a,b)=>(s.t-b.born)/b.patience-(s.t-a.born)/a.patience)
  if(g&&h){g.patience-=45;h.patience-=22
   rushIssue(e,'fight','У стойки',rushLine(r,'fight'),-1,140,{guest:g.id,other:h.id})
   return}
 }
 if(e.level===3&&roll>.94&&rushRandom(r)<.13){
  if(!s.broken&&s.wear>35&&rushRandom(r)<.55){s.broken=true;add('repair','Кофемашина','На пике нагрузки машина перестала подавать воду. Гости видят, что бар встал.',-1);e.incidents++;return}
  if(!s.city.leak&&rushRandom(r)<.55){startLeak();e.incidents++;return}
  if(!s.city.powerUntil){s.city.powerUntil=s.t+180;for(let a of crew())if(['brew','batch','pay','cook'].includes(a.work?.type))rushCancelWork(a);rushIssue(e,'power','Щиток','Свет моргнул. Касса и машина отключились. «Ну охуенно».',-1,180);return}
 }
 if(guests.length>=5&&roll>.84&&roll<.90&&!e.helpGuest&&rushRandom(r)<.28){
  const g=guests.find(q=>q.regular)||guests[0];e.helpGuest=g.id
  rushIssue(e,'help','Гость у стойки',rushLine(r,'help'),-1,110,{guest:g.id})
 }
}
function rushResolve(c,choice){
 if(!has(c.id))return false
 let e=rushActive(),a=s.staff.find(a=>a.uid===c.uid),g=guestBy(c.guest),h=guestBy(c.other),lead=s.staff.find(b=>b.lead&&b!==a&&free(b)),r=rushState()
 if(choice==='delegate'){
  if(!lead)return false
  lead.stress=clamp(lead.stress+7,0,99);if(a&&rushRandom(r)<clamp(lead.skill/110,.25,.82)){a.until=s.t+20;a.stress=clamp(a.stress-9,0,99);a.trust=clamp(a.trust+2,0,100)}
  else if(g&&h){g.patience+=35;h.patience+=35}
  else if(a){a.trust=clamp(a.trust-4,0,100)}
  note(lead,'Взял проблему запары на себя');if(typeof progressResolve==='function')progressResolve(c);remove(c.id);return true
 }
 if(c.rushKind==='panic'||c.rushKind==='walkout'){
  if(!a){remove(c.id);return false}
  if(choice==='calm'){
   const ok=rushRandom(r)<clamp(.42+a.trust*.005-a.stress*.002+(a.rushXp||0)*.014,.18,.94)
   a.until=s.t+(ok?35:100);a.trust=clamp(a.trust+(ok?6:1),0,100);a.stress=clamp(a.stress-(ok?17:5),0,99)
   note(a,ok?'Управляющий помог разобраться в запаре.':'Разговор услышал, но попросил ещё минуту без людей.')
  }
  else if(choice==='hard'){
   const p=clamp(.35+a.trust*.004-(a.stress-50)*.006,.12,.87)
   a.trust=clamp(a.trust-8,0,100);a.stress=clamp(a.stress+8,0,99)
   if(rushRandom(r)<p){a.until=s.t+10;a.fast=s.t+150;note(a,'Вернулся под давлением управляющего.')}
   else{a.until=s.t+120;a.reason='На перекуре';if(c.rushKind==='walkout'&&rushRandom(r)<.33){a.rushAbsentDay=s.day;note(a,'Ушёл со смены после разговора.')}else note(a,'На повышенный тон ответил: «Сам вставай».')}
  }else if(choice==='break'){a.until=s.t+165;a.stress=clamp(a.stress-27,0,99);a.trust=clamp(a.trust+4,0,100)}
 }else if(c.rushKind==='fight'&&g&&h){
  if(choice==='order'){for(let q of [g,h]){const ok=rushRandom(r)<clamp(.82-(s.t-q.born)/q.patience*.32,.23,.90);q.patience+=ok?75:-10;q.greeted=ok}}
  else if(choice==='filter'){if(s.floor.filter.n&&g.stage==='queue'&&wantsFilter(g))sellFilter(g);else{g.patience+=35;h.patience-=30}}
  else if(choice==='hard'){if(g.stage==='queue')exit(g,true);else g.patience-=90;h.patience+=30;feedback(false,'С очередью разговаривали так, будто мы им задолжали.')}
 }else if(c.rushKind==='help'&&g){
  if(choice==='accept'){for(let q of waiting())q.patience+=45;record('Гость помог организовать выдачу. Кассу не трогал.')}
  else g.patience+=25
 }else if(c.rushKind==='power'){
  if(choice==='close'){s.floor.doors=Math.max(s.floor.doors,s.city.powerUntil||0)}
  else if(choice==='manual'){for(let q of waiting())q.patience+=90;record('Объяснили гостям отключение, зафиксировали очередь.')}
 }
 record(c.who+' · '+({calm:'Поговорили спокойно',hard:'Разобрали жёстко',break:'Отправили на перерыв',order:'Восстановили порядок',filter:'Предложили альтернативу',accept:'Приняли помощь',close:'Закрыли вход',manual:'Предупредили очередь'}[choice]||'Вопрос закрыт'))
 if(typeof progressResolve==='function')progressResolve(c);remove(c.id);return true
}
function rushTaskTick(){
 for(let c of [...s.cases]){
  if(c.kind==='rush'){
   let a=s.staff.find(a=>a.uid===c.uid),g=guestBy(c.guest),h=guestBy(c.other)
   if(c.uid&&(!a||a.until<=s.t)||c.guest&&(!g||g.stage==='exit')||c.other&&(!h||h.stage==='exit')||c.rushKind==='power'&&!s.city.powerUntil){remove(c.id);continue}
   if(c.deadline&&c.deadline<=s.t){
    if(c.rushKind==='walkout'&&a){if(rushRandom(rushState())<clamp((a.stress+100-a.trust)/250,.1,.65)){a.rushAbsentDay=s.day;note(a,'После перекура не вернулся до конца смены.')}else a.until=s.t+80;a.trust=clamp(a.trust-5,0,100)}
    else if(c.rushKind==='panic'&&a){a.trust=clamp(a.trust-4,0,100);a.stress=clamp(a.stress+2,0,99)}
    else if(c.rushKind==='fight'&&g&&h){g.patience-=95;h.patience-=65;feedback(false,'Гости сами разбирались, кто за кем стоял.')}
    remove(c.id);continue
   }
  }
  // Ask in person only when the actual employee is free to move. Never interrupt a paid order.
  if(c.actor>=0&&s.staff[c.actor]&&!c.kind?.startsWith('long')&&c.day===s.day){
   const a=s.staff[c.actor],age=s.t-c.t
   if(age>55&&age<125&&!a.work&&a.until<=s.t&&!a.away&&depthShiftAllowed(a)&&a.rushAbsentDay!==s.day)c.approach=s.t+30
   if(age>=240&&!c.reminded&&!a.away&&a.until<=s.t&&depthShiftAllowed(a)&&a.rushAbsentDay!==s.day){c.reminded=true;c.approach=s.t+65;rushSay(a,'Я вообще-то всё ещё жду ответа. Не для красоты сюда подошёл.');if(c.deadline)c.escalated=true}
  }
 }
}
function rushFinish(r,e,closing=false){
 const served=s.stats.served-e.base.served,lost=s.stats.lost-e.base.lost,sales=s.stats.sales-e.base.sales
 if(typeof progressEarn==='function'&&served>0){progressEarn('rush',Math.min(65,served*2));if(e.level===3&&e.peak>=12&&served>=10&&served>lost)award('rush-survivor','Смена, о которой не говорят')}
 if(closing){for(const q of r.outside)rushLoss(r,e);r.outside=[]}
 // Tips are exceptional, depend on completed orders and satisfaction, and are not sales.
 if(!closing&&served>=12&&served>lost*.8&&s.rate>=e.base.rate-.10&&rushRandom(r)<.045){
  e.tips=250+Math.floor(rushRandom(r)*1200/50)*50;s.cash+=e.tips;s.stats.tips=(s.stats.tips||0)+e.tips;record('После наплыва · необычно щедрые чаевые '+money(e.tips))
 }
 const history={introNo:e.introNo||0,level:e.level,day:e.day,t:e.start,cause:e.cause,served,lost,sales,peak:e.peak,peakOut:e.peakOut,arrivals:e.arrivals,tips:e.tips,rate:s.rate-e.base.rate,incidents:e.incidents}
 r.history.unshift(history);r.history.length=Math.min(25,r.history.length);r.episode=null;r.next=Math.max(r.clock+180,(e.clockStart||r.clock)+rushInterval(r))
 for(let a of rushPresent().filter(a=>e.people.includes(a.uid))){a.rushXp=Math.min(18,(a.rushXp||0)+Math.max(.15,Math.min(1,served/14)));staffLife(a).energy=clamp(staffLife(a).energy-e.level*2,0,100);note(a,'Пережил наплыв: '+served+' обслужено, '+lost+' потеряно.')}
 let [a,b]=rushPresent().filter(a=>a.job==='Бариста')
 if(a&&!closing)rushSay(a,rushLine(r,lost>served?'endBad':'endGood'),b,lost>served?'Зато теперь мы знаем, как не надо.':'Да. Пока они не нашли нас по запаху кофе.')
 record('Запара закончилась · '+served+' выдано, '+lost+' потеряно · '+money(sales))
}
function rushDailyWindow(r){
 if(!r.daily||r.daily.day!==s.day){
  const morning=25200+Math.floor(rushRandom(r)*10800/5)*5,evening=61200+Math.floor(rushRandom(r)*7200/5)*5
  r.daily={day:s.day,slots:[{at:morning,chance:.88,used:false},{at:evening,chance:.66,used:false}]}
 }
 for(const slot of r.daily.slots){
  if(slot.used||s.t<slot.at)continue
  if(s.t>slot.at+900){slot.used=true;continue}
  slot.used=true
  if(r.history.some(h=>h.day===s.day&&s.t-h.t<3600))continue
  if(rushRandom(r)<slot.chance){const roll=rushRandom(r);return roll<.40?1:roll<.94?2:3}
 }
 return 0
}
function rushTick(){
 const r=rushState()
 if(!offline)r.clock+=5/(6*Math.max(1,typeof speed==='number'?speed:1))
 if(s.city.powerUntil&&s.city.powerUntil<=s.t){s.city.powerUntil=0;record('Электричество восстановилось.')}
 let e=r.episode
 // Time off-line can finish an already started rush, but won't create unseen extreme waves.
 if(!e&&!offline&&(s.day>1||(typeof progressLevel==='function'&&progressLevel()>3))&&!(typeof firstShiftLive==='function'&&firstShiftLive())&&s.floor.doors<=s.t&&s.t<81500){
  const lvl=typeof progressLevel==='function'?progressLevel():1,count=r.history.filter(x=>x.day===s.day).length,low=lvl<=7,seasonWave=typeof firstShiftTick==='function'&&rushDailyWindow(r);if(count<(low?1:lvl<15?4:lvl<24?7:10)&&(seasonWave||(!low&&r.clock>=r.next))){rushStart(low?1:seasonWave||undefined);e=r.episode}
 }
 r.outside=r.outside.filter(q=>{if(s.t-q.born<q.patience)return true;rushLoss(r,e,'На улице очередь, никто не объясняет сколько ждать.');return false})
 if(r.outside.length&&s.t%10===0&&rushAdmission(r,e,r.outside[0]))r.outside.shift()
 if(e){
  const p=clamp((s.t-e.start)/(e.end-e.start)),shape=Math.min(1,.25+p*4,.25+(1-p)*4)
  if(s.t>=e.end){rushFinish(r,e)}
  else{
   if(s.t>=e.nextArrival){
    rushTicket(r,e)
    const gap=(e.intro?[0,45,31,17]:[0,45,24,8])[e.level]/Math.max(.26,shape*e.quality)
    e.nextArrival=s.t+Math.max(5,Math.round(gap*(.65+rushRandom(r)*.75)/5)*5)
   }
   e.peak=Math.max(e.peak,s.guests.filter(inHall).length);e.peakOut=Math.max(e.peakOut,r.outside.length)
   if(s.t%30===0&&waiting().length>=6)for(let a of rushPresent())if(a.work)a.stress=clamp(a.stress+e.level*.55,0,99)
   if(s.t>=e.nextIncident){e.nextIncident=s.t+100+Math.round(rushRandom(r)*100/5)*5;rushIncident(r,e)}
  }
 }
 rushTaskTick()
}
function rushClose(){const r=s.city.rush;if(!r)return;if(r.episode)rushFinish(r,r.episode,true);r.outside=[];s.city.powerUntil=0;s.cases=s.cases.filter(c=>c.kind!=='rush')}
function rushRecallEligible(a){return !a.temp&&!a.away&&a.job==='Бариста'&&(!depthShiftAllowed(a)||a.until>s.t&&['Отгул','Не вышел'].includes(a.reason))&&a.rushAbsentDay!==s.day}
function rushRecall(){
 const e=rushActive();if(!e||e.recall)return false
 const a=s.staff.find(rushRecallEligible)
 if(!a)return false
 const pay=Math.round(a.pay*.22/50)*50
 if(!spend(pay,'Срочный вызов · '+a.name))return false;e.recall=1
 if(rushRandom(rushState())<clamp(.22+a.trust*.007,.15,.87)){s.stats.reliefCost=(s.stats.reliefCost||0)+pay;a.rushRecallDay=s.day;a.rushRecallUntil=s.t+1800;a.until=s.t+100;a.reason='Опаздывает';note(a,'Согласился приехать с выходного/вне смены за доплату.');return true}
 // Refund when the called employee refuses. Neither wages nor cash are magically lost.
 s.cash+=pay;s.stats.spent-=pay;note(a,'Не смог выйти вне графика.');return false
}

// Visible shift controls and compact top-of-room task rail.
function rushPriority(c){
 if(c.deadline&&c.day===s.day&&c.deadline>s.t)return 10000-Math.min(9000,c.deadline-s.t)+(c.escalated?500:0)
 if(['repair','leak','arrears','staff-shortage'].includes(c.id)||c.rushKind==='power')return 7500
 if(c.actor>=0&&c.day===s.day)return 4000+Math.max(0,1000-(s.t-c.t))
 return 1000+(c.day===s.day?Math.max(0,1000-(s.t-c.t)):0)
}
function rushTasks(){return [...s.cases].sort((a,b)=>rushPriority(b)-rushPriority(a)||b.day-a.day||b.t-a.t)}
function rushUrgent(c){return !!(c.deadline&&c.day===s.day&&c.deadline>s.t||['repair','leak','staff-shortage'].includes(c.id)||c.rushKind==='power')}
let rushHudKey='',rushAlarmKey='',rushSoundAt=0
function rushHud(){
 const el=$('taskHud');if(!el)return
 if(s.start||s.night||s.city.opening||s.city.failed){el.innerHTML='';rushHudKey='';rushAlarmKey='';return}
 const tasks=rushTasks(),c=tasks[0],urgent=tasks.filter(rushUrgent),e=rushActive(),outside=s.city.rush?.outside?.length||0
 let story=typeof worldStoryHud==='function'?worldStoryHud():'',deadline=c?.deadline&&c.day===s.day&&c.deadline>s.t?Math.ceil((c.deadline-s.t)/(6*Math.max(1,speed)))+' сек':''
 const first=typeof firstShiftHud==='function'?firstShiftHud():'',key=[story,first,s.day,tasks.length,c?.id,c?.msg,deadline,urgent.length,e?.id,outside,e?s.guests.filter(inHall).length:0].join('|')
 if(active==='rush'&&e){let x=$('rushOccupancy'),y=$('rushServed');if(x)x.textContent=s.guests.filter(inHall).length+' / '+outside;if(y)y.textContent=(s.stats.served-e.base.served)+' / '+(s.stats.lost-e.base.lost)}
 if(rushHudKey!==key){
  rushHudKey=key
  el.innerHTML=(e||outside?'<button class="rush-mini" data-go="rush">⚡ '+s.guests.filter(inHall).length+' / '+outside+'</button>':'')+(c?'<button class="task-mini '+(rushUrgent(c)?'urgent':'')+'" data-go="case:'+html(c.id)+'">'+(rushUrgent(c)?'! ':'')+html(c.who)+(deadline?' · '+deadline:'')+' ›</button>':'')+(tasks.length?'<button class="task-mini-count" data-go="tasks">Задачи '+tasks.length+'</button>':'')+(story?'<button class="story-mini" data-go="longlog">Письма</button>':'')+(first&&!c?'<button class="story-mini" data-go="shift">Первый день</button>':'')

 }
 if(c&&rushUrgent(c)){
  let a=s.day+':'+c.id
  if(rushAlarmKey!==a){rushAlarmKey=a
   if(!offline&&!pause&&!active){if(s.city.depth?.settings?.rage!==false){let stage=$('stage');stage?.classList?.add('critical-pulse');setTimeout(()=>stage?.classList?.remove('critical-pulse'),500)}sound('urgent')}
  }
 }else rushAlarmKey=''
 // Subtle diegetic crowd noise: no music, no replay of protected recordings.
 if(e&&s.fx&&!pause&&!document.hidden&&typeof ac!=='undefined'&&ac?.state==='running'&&Date.now()>rushSoundAt){
  rushSoundAt=Date.now()+1300+Math.random()*1600
  try{
   const dur=.22+Math.random()*.22,buf=ac.createBuffer(1,Math.floor(ac.sampleRate*dur),ac.sampleRate),d=buf.getChannelData(0);let last=0
   for(let i=0;i<d.length;i++){last=.94*last+.06*(Math.random()*2-1);d[i]=last*Math.sin(Math.PI*i/d.length)}
   const src=ac.createBufferSource(),gain=ac.createGain(),filter=ac.createBiquadFilter();filter.type='bandpass';filter.frequency.value=350+Math.random()*560;filter.Q.value=.7
   src.buffer=buf;gain.gain.value=.12+e.level*.035;src.connect(filter);filter.connect(gain);gain.connect(ac.destination);src.start()
  }catch{}
 }
}
function rushCasePanel(c){
 const a=s.staff.find(a=>a.uid===c.uid),g=guestBy(c.guest),lead=s.staff.find(b=>b.lead&&b!==a&&free(b))
 const act=(title,choice,sub)=>btn(title,()=>{if(rushResolve(c,choice)){closePanel();notify('Решение принято. Следи за последствиями.')}else notify('Ситуация изменилась')},sub)
 let h=intro(a?.look??g?.look??displayLook(c),html(c.who),c.deadline?'До '+time(c.deadline)+' по часам смены · время идёт':'Смена продолжается')+'<blockquote>'+html(c.msg)+'</blockquote>'
 if(a)h+=line('Стресс',Math.round(a.stress)+'%')+line('Доверие',Math.round(a.trust)+'%')
 if(['panic','walkout'].includes(c.rushKind))h+=act('Спокойно вернуть к работе','calm','Снизить стресс, потерять немного времени.')+act('«Соберись, блядь. На бар!»','hard','Может ускорить. Может послать и уйти.')+act('Отправить на короткий перерыв','break','Меньше людей сейчас, больше шансов вытянуть смену потом.')
 if(c.rushKind==='fight')h+=act('Восстановить порядок выдачи','order','Объяснить обоим, кто следующий.')+act('Предложить быстрый фильтр','filter','Только если готов и гость согласен.')+act('«Хотите выяснять отношения — на улицу»','hard','Риск потерять гостя и рейтинг.')
 if(c.rushKind==='help')h+=act('Попросить помочь с очередью','accept','Не допускай гостя к кассе или еде.')+act('Спасибо, справимся','decline')
 if(c.rushKind==='power')h+=act('Временно закрыть вход','close','Оплаченные заказы останутся.')+act('Объяснить задержку гостям','manual','Часть гостей подождёт дольше.')
 if(lead&&['panic','walkout','fight'].includes(c.rushKind))h+=act('Передать старшему · '+html(lead.name),'delegate','Результат зависит от навыка и загрузки.')
 return h+btn('Вернуться в зал',closePanel)
}
function rushManager(mode){
 if(s.city.powerUntil>s.t&&mode!=='wash')return notify('Касса и кофе пока без электричества')
 if(busyMe())return
 if(mode==='wash'){
  if(!s.city.dishes)return notify('Грязной посуды нет')
  if(!doHousework(s.me,'wash'))return notify('Мойка уже занята')
  s.help=0;s.floor.post='walk';record('Управляющий встал на мойку');closePanel();return
 }
 s.help=Math.min((dayEnd()-1),s.t+900);s.me.role=mode;s.floor.post='bar';record('Управляющий · '+(mode==='pay'?'касса':'кофе'));closePanel()
}
function rushPanel(){
 const r=rushState(),e=r.episode,q=r.outside.length
 let h=e?head(rushNames[e.level])+hint(html(e.cause))+line('В зале / на улице','<span id="rushOccupancy">'+s.guests.filter(inHall).length+' / '+q+'</span>')+line('Выдано / потеряно','<span id="rushServed">'+(s.stats.served-e.base.served)+' / '+(s.stats.lost-e.base.lost)+'</span>')+line('Сейчас на баре',rushPresent().filter(a=>a.job==='Бариста'&&a.until<=s.t).length)+line('Остаток молока',(amount(1)/1000).toFixed(1)+' л'):head(q?'Хвост очереди':'Сейчас обычная смена')+line('На улице',q)
 if(s.city.powerUntil>s.t)h+=hint('Отключение электричества · до '+time(s.city.powerUntil))
 if(e||q){
  h+=btn(s.floor.doors>s.t?'Снова открыть вход':'Приостановить вход на 5 минут',()=>{s.floor.doors=s.floor.doors>s.t?0:Math.min(dayEnd(),s.t+300);closePanel()},'Новые гости могут уйти. Оплаченные заказы останутся.','primary')
  h+=btn('Самому на кассу',()=>rushManager('pay'))+btn('Самому готовить кофе',()=>rushManager('brew'))+btn('Самому на мойку',()=>rushManager('wash'))+btn('Сварить фильтр',link('filter'))+btn('Быстро докупить продукты',link('quick'))
  if(e&&!e.recall&&s.staff.some(rushRecallEligible))h+=btn('Позвонить бариста вне смены',()=>{let ok=rushRecall();update();notify(ok?'Согласился приехать.':'Не смог выйти или не хватает денег.')},'Доплата за срочный выход. Может отказаться.')
  const issues=rushTasks();if(issues.length)h+=head('Решить сейчас')+issues.slice(0,5).map(c=>btn(html(c.who),link('case:'+c.id),html(c.msg))).join('')
 }
 if(r.history.length)h+=head('Последние запары')+r.history.slice(0,6).map(x=>hint('День '+x.day+' · '+time(x.t)+' · '+rushNames[x.level]+'<br>'+html(x.cause)+'<br>Выдано '+x.served+' · потеряно '+x.lost+' · '+money(x.sales)+'<br>Пик: '+x.peak+' в зале / '+x.peakOut+' на улице'+(x.tips?' · чаевые '+money(x.tips):'')+' · рейтинг '+(x.rate>=0?'+':'')+x.rate.toFixed(2))).join('')
 return h+(typeof reliefPanel==='function'?btn('Срочная подмена',link('relief')):'')+btn('План смены',link('shift'))
}
