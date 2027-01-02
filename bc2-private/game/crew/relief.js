const reliefAwayReasons=['Отгул','Не вышел','Опаздывает','Помогает соседям']
function reliefState(){
 const r=s.city.relief??={contacts:[],day:0,attempts:0,calls:{},pending:null,log:[],noticeDay:0,seq:0}
 if(r.day!==s.day){r.day=s.day;r.attempts=0;r.calls={};r.pending=null;r.noticeDay=0}
 return r
}
function reliefPresent(){return s.staff.filter(a=>a.job==='Бариста'&&!a.away&&depthShiftAllowed(a)&&a.rushAbsentDay!==s.day&&!(a.until>s.t&&reliefAwayReasons.includes(a.reason)))}
function reliefMissing(){return s.staff.filter(a=>a.job==='Бариста'&&!a.temp&&!a.relief&&!a.away&&!reliefPresent().includes(a))}
function reliefAvailable(){return !s.start&&!s.city.opening&&!s.city.failed&&!s.night&&s.t<dayEnd()-1800}
function reliefLog(msg){const r=reliefState();r.log.unshift({day:s.day,t:s.t,msg});r.log.length=Math.min(25,r.log.length);record('Подмена · '+msg)}
function reliefRemember(a,good=true){
 if(!a||a.job!=='Бариста'||a.relief||a.temp)return
 if(typeof worldFormer==='function')worldFormer(a);const r=reliefState();let existing=r.contacts.find(c=>c.uid===a.uid)
 const row={uid:a.uid,name:a.name,look:a.look,gender:actorGender(a),skill:a.skill,pay:a.pay,trust:clamp(a.trust+(good?8:-18),5,95),source:'Бывший сотрудник',day:s.day}
 if(existing)Object.assign(existing,row);else r.contacts.unshift(row);r.contacts.length=Math.min(24,r.contacts.length)
}
function reliefCallEmployee(uid){
 const r=reliefState(),a=reliefMissing().find(x=>x.uid===uid)
 if(!reliefAvailable()||!a||r.calls['staff:'+uid]||r.attempts>=4)return false
 let fee=Math.max(1500,Math.round(a.pay*.75/50)*50)
 if(s.cash<fee)return false;r.calls['staff:'+uid]=1;r.attempts++
 const ok=rnd()<clamp(.24+a.trust*.006-a.stress*.0018,.15,.86)
 if(!ok){reliefLog(a.name+': «Сегодня никак. Я телефон сейчас выключу».');return false}
 if(!spend(fee,'Доплата за срочный выход · '+a.name))return false
 s.stats.reliefCost=(s.stats.reliefCost||0)+fee;a.rushAbsentDay=0;a.rushRecallDay=s.day;a.rushRecallUntil=dayEnd();a.until=Math.min(dayEnd()-900,s.t+450+Math.round(rnd()*450));a.reason='Опаздывает';note(a,'Договорились о срочном выходе с доплатой.');reliefLog(a.name+' будет к '+time(a.until));return true
}
function reliefOptions(){
 const r=reliefState(),options=[{id:'agency',title:'Агентство подмен',cost:5700,chance:.78,delay:650,source:'Агентство',info:'Подмена до закрытия. Сотрудник может оказаться новичком, опытным или с похмелья.'},{id:'district',title:'Позвонить в соседнюю кофейню',cost:3300,chance:clamp(.40+s.city.local*.013,.20,.75),delay:750,source:'Соседняя кофейня',info:'Если помогут, останется долг в отношениях. В другой день могут попросить об ответной услуге.'}]
 for(let a of s.staff.filter(a=>!a.temp&&!a.relief&&a.trust>=40))options.push({id:'friend:'+a.uid,title:'Спросить знакомых · '+a.name,cost:2800,chance:clamp(.24+a.trust*.006,.30,.80),delay:530,source:'Знакомый '+a.name,info:'Знакомый может действительно уметь работать, а может просто согласиться за деньги.',actor:a})
 for(let c of r.contacts)if(!s.staff.some(a=>a.uid===c.uid))options.push({id:'former:'+c.uid,title:'Позвонить · '+c.name,cost:Math.max(3000,Math.round(c.pay*1.35/100)*100),chance:clamp(.12+c.trust*.007,.16,.82),delay:600,source:c.source,info:'Вероятность зависит от того, как вы расстались.',contact:c})
 // A helpful regular is never a random stranger conjured out of the street.
 for(let g of s.guests.filter(g=>g.member!=null&&g.stage==='drink'&&s.city.members[g.member].visits>=3&&hashUnit(estate().seed,s.day*67+g.member)<.045))options.push({id:'guest:'+g.id,title:'Попросить помочь · '+knownGuests[g.member].name,cost:1600,chance:.56,delay:180,source:'Постоянный гость',info:'Знакомый человек иногда может помочь за стойкой. Не каждый умеет готовить кофе.',guest:g})
 return options
}
function reliefRequest(id){
 const r=reliefState(),o=reliefOptions().find(x=>x.id===id)
 if(!reliefAvailable()||!o||r.pending||s.staff.some(a=>a.relief)||r.calls[id]||r.attempts>=4||s.cash<o.cost)return false
 r.attempts++;r.calls[id]=1
 if(rnd()>=o.chance){reliefLog(o.title+': не получилось.');if(o.contact)o.contact.trust=Math.max(0,o.contact.trust-2);return false}
 const roll=rnd(),state=roll<.10?'bad':roll<.18?'star':roll<.40?'new':'normal'
 let gender=o.contact?.gender||actorGender(o.guest)|| (rnd()<.5?'f':'m'),look=castFreeLook(gender,o.contact?[o.contact.look]:o.guest?[o.guest.look]:[8,9,11,5,19])
 // A real returning guest leaves the seat when accepting the shift.
 if(o.guest){look=o.guest.look;exit(o.guest);if(o.guest.table>=0)s.tables[o.guest.table]=s.t}
 if(look==null){gender=gender==='f'?'m':'f';look=castFreeLook(gender)}
 if(look==null){reliefLog('В смене нет свободного рабочего места для подмены.');return false}
 const name=o.contact?.name||knownGuests[o.guest?.member]?.name||castName(gender,rnd())
 const skill=o.contact?.skill??(state==='star'?95:state==='new'?42+Math.floor(rnd()*17):state==='bad'?44+Math.floor(rnd()*20):65+Math.floor(rnd()*19))
 if(!spend(o.cost,'Подмена до закрытия · '+name))return false
 const at=Math.min(dayEnd()-900,s.t+o.delay+Math.floor(rnd()*240))
 r.pending={name,gender,look,skill,state,source:o.source,at,fee:o.cost,contact:o.contact?.uid}
 if(id==='district'){r.favor=(r.favor||0)+1;r.favorDay=s.day+2}
 reliefLog('Договорились: '+name+' к '+time(at)+'. Квалификация выяснится на смене.')
 return true
}
function reliefTick(){
 if(!reliefAvailable()&&s.night)return
 const r=reliefState()
 if(r.pending&&r.pending.at<=s.t){
  const q=r.pending;r.pending=null
  let look=(!human(q.look)&&!s.guests.some(g=>g.look===q.look&&inHall(g)))?q.look:castFreeLook(q.gender,[q.look])
  if(look==null){s.cash+=q.fee;s.stats.spent=Math.max(0,s.stats.spent-q.fee);reliefLog('Подмена не поместилась в штат. Деньги вернули.');return}
  let a=person(q.name,'Бариста',q.skill,0,'Подмена до закрытия · '+q.source,look);a.gender=q.gender;a.relief=true;a.reliefFee=q.fee;a.trust=q.contact?65:52;a.trait=q.state==='bad'?'На нервах':q.state==='star'?'Железные нервы':q.state==='new'?'Доверчивый':'Сова';a.stress=q.state==='bad'?40:12
  if(q.state==='bad'){a.until=s.t+180;a.reason='Приводит себя в порядок';note(a,'Я вообще норм. Просто вчера был корпоратив.')}
  staffLife(a);s.stats.reliefCost=(s.stats.reliefCost||0)+q.fee;s.staff.push(a);reliefLog(a.name+' на смене'+(q.state==='star'?' · очень опытный специалист':q.state==='bad'?' · кажется, после вчерашнего':q.state==='new'?' · предстоит подсказать':''))
  remove('staff-shortage')
 }
 const available=reliefPresent().length
 if(available>0){if(has('staff-shortage'))remove('staff-shortage')}
 else if(!s.city.opening&&!s.night&&!s.start&&!s.city.failed&&r.noticeDay!==s.day&&s.t>21630){r.noticeDay=s.day;add('staff-shortage','Никого за баром','Сотрудники не вышли. Можно срочно искать подмену, ограничить вход или встать за стойку.');Object.assign(has('staff-shortage'),{kind:'relief'})}
 if(r.favor&&r.favorDay<=s.day&&available>=2&&!has('relief-favor')&&s.t%60===0){add('relief-favor','Соседняя кофейня','Помнишь подмену? У нас сегодня один бариста не вышел. Можешь помочь?',-1);Object.assign(has('relief-favor'),{kind:'relief'})}
}
function reliefClose(){
 const r=reliefState();if(r.menu){s.city.enabled=r.menu;delete r.menu}if(r.pending){s.cash+=r.pending.fee;s.stats.spent=Math.max(0,s.stats.spent-r.pending.fee);r.pending=null;reliefLog('Подмена не успела до закрытия. Деньги возвращены.')}
 for(let i=s.staff.length-1;i>=0;i--)if(s.staff[i].relief){let a=s.staff[i];reliefLog(a.name+' · подмена окончена. Выполнено задач: '+(a.completed||0));s.staff.splice(i,1);s.cases=s.cases.filter(c=>c.actor!==i);s.cases.forEach(c=>{if(c.actor>i)c.actor--})}
 remove('staff-shortage')
}
function reliefFavor(choice){
 const r=reliefState();if(!r.favor)return false
 const a=reliefPresent().find(x=>!x.work&&!x.relief&&x.until<=s.t)
 if(choice==='help'&&!a)return false
 if(choice==='help'){a.until=Math.min(dayEnd(),s.t+5400);a.reason='Помогает соседям';s.city.local=clamp(s.city.local+2,-28,25)}
 else if(choice==='money'){if(!spend(2000,'Ответная услуга соседям'))return false}
 else s.city.local=clamp(s.city.local-4,-28,25)
 r.favor--;r.favorDay=s.day+3;remove('relief-favor');return true
}
function reliefPanel(){
 const r=reliefState(),missing=reliefMissing(),available=reliefPresent().length
 let h=head('Срочная подмена')+line('Бариста сейчас на смене',available)+line('Попыток сегодня',r.attempts+' / 4')+hint('Не зависит от недельного поиска сотрудников. Доплата за реальную подмену, отказ возможен. Помощник только до закрытия.')
 if(!reliefAvailable())h+=hint('Экстренные вызовы доступны в открытой кофейне до 22:30.')
 if(r.pending)h+=hint(r.pending.name+' должен быть к '+time(r.pending.at)+'. Оплачено '+M(r.pending.fee)+'.')
 if(s.staff.some(a=>a.relief))h+=hint('Подменный бариста уже в зале.')
 if(reliefAvailable()){
  h+=head('Спасаем смену')+btn(s.help>=(dayEnd()-5)?'Сойти с подмены':'Самому за бар до закрытия',()=>{s.help=s.help>=(dayEnd()-5)?0:dayEnd();s.floor.post=s.help?'bar':'hall';closePanel()},'Касса и кофе автоматически; личные задачи по тапу.','primary')+
  btn(s.floor.format==='take'?'Вернуть посадку':'Только навынос',()=>{s.floor.format=s.floor.format==='take'?'cafe':'take';update()},'Уменьшает нагрузку на обслуживание столов.')+
  btn(r.menu?'Вернуть полное меню':'Сократить меню до классики',()=>{const r=reliefState();if(!r.menu){r.menu={...s.city.enabled};for(let i=4;i<dishes.length;i++)s.city.enabled[i]=false;update()}else{s.city.enabled=r.menu;delete r.menu;update()}},r.menu?'Нажми ещё раз: восстановить меню.':'Оставить эспрессо и молочные напитки.')+
  btn(s.floor.doors>s.t?'Открыть вход':'Закрыть вход на 2 игровых часа',()=>{s.floor.doors=s.floor.doors>s.t?0:Math.min(dayEnd(),s.t+7200);update()},'Принятые заказы остаются; новые гости пройдут дальше.')
  if(missing.length)h+=head('Позвонить сотрудникам')+missing.map(a=>btn(a.name+' · '+(a.reason||'Не на смене'),()=>{let ok=reliefCallEmployee(a.uid);update();notify(ok?'Согласились приехать.':'Не удалось вызвать или уже звонили.')},'Доплата '+M(Math.max(1500,Math.round(a.pay*.75/50)*50))+(r.calls['staff:'+a.uid]?' · уже звонили':''))).join('')
  h+=head('Кого можно позвать')+reliefOptions().map(o=>btn(o.title+' · '+M(o.cost),()=>{let ok=reliefRequest(o.id);update();notify(ok?'Подмена в пути.':'Не удалось договориться. Проверь журнал.')},o.info+(r.calls[o.id]?' · уже обращались':''))).join('')
 }
 if(r.contacts.length)h+=head('Записная книжка')+r.contacts.map(o=>line(html(o.name),'Доверие '+Math.round(o.trust)+'%')).join('')
 if(r.log.length)h+=head('История')+r.log.slice(0,8).map(x=>hint('День '+x.day+' · '+time(x.t)+' · '+html(x.msg))).join('')
 return h+btn('Обычный найм',link('jobs'))
}
