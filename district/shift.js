/* Evening count and purchasing. Days and deadlines use the cafe clock. */
(function(){
'use strict';
const staples=['beans','cups','milk'];
const open=()=>!!S?.isOpen && !(S.closedUntil>absNow());
const book=()=>S.procurement ||= {cart:{},loads:[],usage:[],journal:[],due:{},waiting:[]};
const log=line=>{const b=book();b.journal.unshift('День '+S.day+' · '+line);b.journal.length=Math.min(24,b.journal.length)};
const date=d=>['Пн','Вт','Ср','Чт','Пт','Сб','Вс'][weekday(d)]+' · день '+d;
const interval=k=>staples.includes(k)?7:k==='hoz'?14:1;
const first=()=>S.day+(S.gm>=1320?2:1);
const eta=k=>Math.max(book().due[k]||0,first());
const limit=k=>Math.floor(stockCap(k)/STOCK[k].pack)*(k==='milk'?4:1);
const baseTake=takeStock;
takeStock=function(need){
 const usage=book().usage;
 let row=usage[0];
 if(!row||row.day!==S.day){row={day:S.day};usage.unshift(row);usage.splice(8)}
 for(const k in need)if(STOCK[k])row[k]=(row[k]||0)+Math.max(0,Math.min(stockQty(k),need[k]));
 return baseTake.apply(this,arguments);
};
const baseCap=stockCap;
stockCap=k=>baseCap(k)*(k==='beans'||k==='cups'?2:1);
function receive(k,q,day){
 const st=STOCK[k];
 if(st.perish){
  const life=st.perish+(k==='milk'?Math.floor(maxUpg('storage')/5):0);
  S.stock[k].push({q,exp:day+life});
 }else S.stock[k]=(S.stock[k]||0)+q;
}
const oldDeliver=deliver;
deliver=function(){
 oldDeliver.apply(this,arguments);
 const b=book();
 for(const o of b.loads)if(o.late&&!o.warned&&o.day===S.day&&S.gm>=360){
  o.warned=true;log(STOCK[o.k].n+' · рейс задержан до 12:00');HOOK.struct();
 }
 const ready=o=>o.day<S.day||o.day===S.day&&S.gm>=(o.late?720:360);
 const arrived=b.loads.filter(ready);
 if(!arrived.length)return;
 b.loads=b.loads.filter(o=>!ready(o));
 for(const {k,q,paid,day} of arrived){
  const st=STOCK[k],got=Math.min(q,Math.max(0,stockCap(k)-stockQty(k)));
  const back=Math.floor(paid*(q-got)/q);
  if(got)receive(k,got,day);
  if(back){income(back,'refunds','Возврат поставки');S.fin.today.supply-=back}
  log(st.n+' · принято '+st.show(got)+(back?' · нет места, возврат '+fmtR(back):''));
 }
 HOOK.struct();
};
const expireFood=spoilCheck;
spoilCheck=function(){
 const old={};
 for(const k in STOCK)if(STOCK[k].perish)old[k]=stockQty(k);
 expireFood.apply(this,arguments);
 for(const k in old){
  const lost=old[k]-stockQty(k);
  if(lost>0)log('Списано · '+STOCK[k].n+' · '+STOCK[k].show(lost));
 }
};
const entitled=()=>!!(S.autoOrder||perk('autoorder'));
const automatic=autoOrder;
autoOrder=function(){if(entitled()&&S.restock!==false)return automatic.apply(this,arguments)};
function quote(){
 const cart=book().cart;
 return Object.keys(cart).filter(k=>cart[k]>0&&Object.hasOwn(STOCK,k)).map(k=>{
  const n=cart[k],day=eta(k),paid=Math.round(STOCK[k].pack*unitCost(k)*n);
  return {k,n,day,paid,vendor:S.supplier};
 });
}
function batches({k,n,day,paid}){
 const count=k==='milk'?Math.min(n,4):1;
 const loads=[];
 let left=paid;
 for(let i=0;i<count;i++){
  const size=Math.floor(n/count)+(i<n%count?1:0),cost=i===count-1?left:Math.floor(paid*size/n);
  loads.push({k,q:size*STOCK[k].pack,day:day+Math.floor(7*i/count),paid:cost});left-=cost;
 }
 return loads;
}
function submit(snapshot){
 const rows=quote(),total=rows.reduce((s,r)=>s+r.paid,0);
 if(!rows.length||JSON.stringify(rows)!==snapshot)return 'Заявка изменилась. Проверь сумму и даты.';
 if(!Number.isSafeInteger(total)||total<=0||rows.some(r=>!stockVisible(r.k)||!Number.isInteger(r.n)||r.n>limit(r.k)||r.day>first()))return 'Проверь количество и ближайший рейс.';
 if(!canSpend(total))return 'На счёте не хватает денег';
 const b=book();
 spend(total,'supply','Заявка на поставку');
 S.flags.ordered=true;
 const delays=new Map();
 for(const r of rows){
  for(const o of batches(r)){
   if(!delays.has(o.day))delays.set(o.day,chance(supplier().wrong)&&!S.flags.noSupplierEv);
   b.loads.push({...o,late:delays.get(o.day)});
  }b.due[r.k]=r.day+interval(r.k);
 }
 b.cart={};log('Заказ принят · '+fmtR(total));return '';
}
function emergency(k,price){
 const st=STOCK[k];
 if(!st||!stockVisible(k)||price!==retail(k)||price<=0)return 'Цена изменилась';
 if(stockFree(k)<st.pack)return 'Не хватает места';
 if(!canSpend(price))return 'Не хватает денег';
 spend(price,'supply','Розница · '+st.n);receive(k,st.pack,S.day);log('Докупить · '+st.n+' · '+fmtR(price));return '';
}
const retail=k=>Math.round(STOCK[k].pack*unitCost(k)*1.45);
let selected='',confirm='',section='';
function update(error){
 if(error)toast(error);
 confirm='';save();structDirty=true;if(sheet)renderSheet();
}
function button(p,t,cb,cls='ghost',disabled=false){
 const e=el('<button type="button" class="btn '+cls+'"></button>');e.textContent=t;e.disabled=disabled;e.onclick=cb;p.append(e);return e;
}
const line=(p,t)=>{const a=el('<p></p>');a.textContent=t;p.append(a)};
function item(p,k){
 const b=book(),st=STOCK[k],q=stockQty(k),n=b.cart[k]||0,when=eta(k);
 const history=b.usage.filter(r=>r.day<S.day&&r.day>=S.day-7);
 const rate=history.reduce((s,r)=>s+(r[k]||0),0)/Math.max(1,Math.min(7,S.day-1));
 const days=rate?Math.floor(q/rate):null;
 const row=el('<div class="count-row"></div>');p.append(row);
 const btn=button(row,'',()=>{selected=selected===k?'':k;update()});
 btn.className='count-pick';btn.dataset.sku=k;btn.setAttribute('aria-expanded',String(k===selected));
 btn.innerHTML='<b>'+st.n+'</b><span>'+st.show(q)+'</span><small>'+(n?'Заказ × '+n:!q?'Нет в наличии':days===null?'В наличии':!days?'Меньше дня':'На '+days+' дн.')+'</small>';
 if(!q||days===0)btn.classList.add('low');
 if(selected!==k)return;
 const detail=el('<div class="count-detail"></div>');row.append(detail);
 line(detail,'Вместимость '+st.show(stockCap(k))+(rate?' · расход '+st.show(rate)+' в день':' · пока мало данных'));
 if(st.perish&&q){const exp=Math.min(...S.stock[k].map(o=>o.exp));line(detail,'До конца дня '+(exp-1)+' использовать '+st.show(S.stock[k].filter(o=>o.exp===exp).reduce((s,o)=>s+o.q,0)))}
 for(const o of b.loads.filter(o=>o.k===k))line(detail,'Оплачено · '+date(o.day)+' · '+st.show(o.q));
 line(detail,(k==='hoz'?'10 наборов':st.packN)+' · '+fmtR(st.pack*unitCost(k))+' · '+date(when));
 if(when===first()){
  const controls=el('<div class="count-controls"></div>');detail.append(controls);
  button(controls,'−',()=>{b.cart[k]=Math.max(0,n-1);update()},'ghost',!n);
  line(controls,n?st.show(st.pack*n):'В заявку');
  button(controls,'+',()=>{b.cart[k]=Math.min(limit(k),n+1);update()},'ghost',n>=limit(k));
 }else line(detail,'Следующая заявка откроется накануне поставки.');
 const price=retail(k);
 button(detail,'Сейчас · 1 уп. за '+fmtR(price),()=>update(emergency(k,price)),'ghost',stockFree(k)<st.pack||S.money<price);
}
const previousStock=renderStock;
renderStock=function(p,id){
 const b=book(),rows=quote(),total=rows.reduce((s,r)=>s+r.paid,0);
 const box=el('<div class="count-book"></div>');p.append(box);
 const broken=Object.values(room(id||S.active).broken).some(Boolean);
 const temp=document.createElement('div');
 if(broken||section==='Поставщик и службы'){
  previousStock(temp,id||S.active);
  for(const c of temp.querySelectorAll('.card'))if(c.querySelector('.t')?.textContent.includes(': сломано'))box.append(c);
 }
 const head=el('<div class="count-head"><b>Заявка до 22:00</b></div>');box.append(head);
 line(head,(S.gm>=1320?'На завтра приём закрыт. ':'')+'Ближайшая поставка · '+date(first())+', 06:00');
 const delayed=b.loads.filter(o=>o.warned);
 if(delayed.length)line(head,'До 12:00 задерживаются · '+delayed.map(o=>STOCK[o.k].n).join(', '));
 if(entitled()&&S.restock!==false)line(head,'Автодозаказ включён');
 if(rows.length){
  const snap=JSON.stringify(rows);
  if(confirm===snap){
   for(const r of rows)for(const o of batches(r))line(head,date(o.day)+' · '+STOCK[o.k].n+' · '+STOCK[o.k].show(o.q));
   line(head,supplier().n+' · риск опоздания до полудня '+(S.flags.noSupplierEv?0:Math.round(supplier().wrong*100))+'%');
   line(head,'Если места не хватит, поставщик вернёт деньги за излишек.');
   button(head,'Оплатить '+fmtR(total),()=>update(submit(snap)),'');
   button(head,'Изменить',()=>update());
  }else button(head,'Проверить заявку · '+fmtR(total),()=>{confirm=snap;renderSheet()},'');
  button(head,'Очистить',()=>{b.cart={};update()});
 }
 for(const [title,keys] of [['На неделю · молоко частями',staples],['Ежедневно',['pastry','desserts','sandwiches','food','syrup','tea','matcha']],['На две недели',['hoz']]]){
  const visible=keys.filter(stockVisible);if(!visible.length)continue;
  const group=el('<section><h3>'+title+'</h3></section>');box.append(group);visible.forEach(k=>item(group,k));
 }
 for(const title of ['Поставки и списания','Поставщик и службы']){
  button(box,title,()=>{section=section===title?'':title;update()});
  if(section!==title)continue;
  if(title==='Поставки и списания'){
   for(const o of S.orders)line(box,'В пути · '+STOCK[o.k].n+' · '+STOCK[o.k].show(o.q));
   for(const o of b.loads.slice().sort((a,c)=>a.day-c.day))line(box,date(o.day)+' · '+STOCK[o.k].n+' · '+STOCK[o.k].show(o.q));
   if(!b.journal.length&&!b.loads.length&&!S.orders.length)line(box,'Поставок и списаний пока нет.');
   b.journal.forEach(t=>line(box,t));
  }else{
   const service=el('<div class="count-services"></div>');box.append(service);
   for(const selector of ['.sup','.svc','.eq']){const e=temp.querySelector(selector);if(e)box.append(e.closest('.card')||e)}
   if(entitled())button(box,'Автодозаказ · '+(S.restock===false?'выкл':'вкл'),()=>{S.restock=S.restock===false;update()});
   button(box,'Провести инвентаризацию',()=>queueModal({kind:'inventory'},true));
  }
 }
};

// Preserve previously earned coefficients in old saves. No experience is accrued.
function growth(){
 const up=room('main')?.upg||{};
 const investment=Object.values(up).reduce((a,v)=>a+Math.max(0,(+v||0)-1),0);
 const b=book();
 b.startAssets??=investment;
 b.startScale??=S.level||1;
 b.startKitchen??=S.kitchen?.tier||0;
 S.level=Math.max(S.level||1,Math.min(60,b.startScale+Math.floor((investment-b.startAssets)/3)+3*((S.kitchen?.tier||0)-b.startKitchen)));
}
upgCap=()=>MAXL;
for(const a of [...ADS,...Object.values(SUPPLIERS),BF34,NB34])a.lvl=0;
const upgrade=buyUpg;
buyUpg=function(){const r=upgrade.apply(this,arguments);growth();return r};
const begin=openDay;
openDay=function(){growth();return begin.apply(this,arguments)};
const voucher=it=>it?.k==='xp'?{...it,k:'money',t:'Возврат поставщика · 900 ₽',v:900,d:'Зачислить 900 ₽ на счёт'}:it;
const reward=szReward,inventory=invAdd;
szReward=function(){return voucher(reward.apply(this,arguments))};
invAdd=it=>inventory(voucher(it));
const remove=id=>id==='absurd'||id?.startsWith('boss_')||EV[id]?.cat==='boss';
bossActive=()=>false;
bossTick=weekNews=()=>{};
const migrateOld=migrate;
migrate=function(){
 const oldTasks=S.tasks;
 const result=migrateOld.apply(this,arguments);
 const b=book();
 if(oldTasks?.length&&!b.oldTasks)b.oldTasks=oldTasks;
 S.tasks=[];S.task=null;
 S.inv=(S.inv||[]).map(voucher);
 S.incidents=S.incidents.filter(i=>!remove(i.id));
 S.pending=S.pending.filter(i=>!remove(i.ev));
 S.promo={day:null,rec:[]};
 growth();return result;
};
for(let i=HALL_TABS.length-1;i>=0;i--)if(['owner','district'].includes(HALL_TABS[i][0]))HALL_TABS.splice(i,1);
const panel=openSheet;
openSheet=function(k,t){
 if(k==='hall'&&['owner','district'].includes(t||hallTab))t='tasks';
 if(t!=='stock'){selected=confirm=section=''}
 return panel.call(this,k,t);
};
lowStock=()=>Object.keys(STOCK).filter(k=>stockVisible(k)&&stockQty(k)<stockCap(k)*.2&&!S.orders.some(o=>o.k===k)&&!S.procurement?.loads?.some(o=>o.k===k&&o.day<=S.day+1));
const previousHud=renderHud;
renderHud=function(){
 const r=previousHud.apply(this,arguments);
 const stock=document.querySelector('.dock [data-s="district"]'),manage=document.querySelector('.dock [data-s="up"]');
 if(stock)stock.classList.toggle('on',sheet==='hall'&&hallTab==='stock');
 if(manage){
  manage.classList.toggle('on',sheet==='up'||sheet==='hall'&&!['team','stock','shop'].includes(hallTab));
  const badge=document.querySelector('#b_up'),old=document.querySelector('#b_hall');
  if(badge&&old&&!old.hidden){badge.hidden=false;badge.textContent=old.textContent||'!'}
 }
 return r;
};
// Keep decisions in the incident list. Off-shift timers may settle bills, never open a guest dialog.
const oldPush=pushIncident,oldSchedule=scheduleEvents,oldPending=processPending;
const isStory=id=>EV[id]?.cat==='story'||EV[id]?.chain;
window.shiftHasDueStory=()=>book().waiting.length>0||S.pending.some(p=>p.at<=absNow()&&(p.story||isStory(p.ev)));
function defer(id,data){
 const b=book();
 if(!b.waiting.some(i=>i.id===id&&i.data?.sid===data?.sid))b.waiting.push({id,data});
}
pushIncident=function(id,data){
 if(!S||remove(id))return;
 if(!open()||HOOK.quiet){
  if(isStory(id)||['break','money','inspect'].includes(EV[id]?.cat))defer(id,data);
  return;
 }
 if(S.incidents.length>=4){if(isStory(id))defer(id,data);return}
 return oldPush.apply(this,arguments);
};
HOOK.event=pushIncident;
processPending=function(){
 if(!open()||HOOK.quiet){
  const carry=S.pending.filter(p=>p.story||p.ev);
  S.pending=S.pending.filter(p=>!p.story&&!p.ev);
  try{return oldPending.apply(this,arguments)}finally{S.pending.push(...carry)}
 }
 const b=book(),now=absNow();
 const one=now>=(b.next||0)&&S.incidents.length<3&&!S.incidents.some(i=>isStory(i.id));
 const later=[];
 let used=false;
 if(one&&b.waiting.length){const next=b.waiting.shift();pushIncident(next.id,next.data);used=true}
 S.pending=S.pending.filter(p=>{
  if(!(p.ev||p.story)||p.at>now)return true;
  if(one&&!used){used=true;return true}later.push(p);return false;
 });
 if(used)b.next=now+45;
 try{return oldPending.apply(this,arguments)}finally{S.pending.push(...later)}
};
scheduleEvents=function(){if(open()&&!HOOK.quiet)return oldSchedule.apply(this,arguments)};
const mute=m=>m&&(['news','missed','level','path'].includes(m.kind)||
 (!open()&&(m.auto||['gmenu','mk','inc','result','note','focus','away','rush','vip','shift'].includes(m.kind))));
const queue=queueModal,show=showModal,hookModal=HOOK.modal;
queueModal=function(m){if(!mute(m))return queue.apply(this,arguments)};
HOOK.modal=function(m){if(!mute(m))return hookModal.apply(this,arguments)};
function prune(){
 if(!S)return;
 if(mute(modals[0]))document.getElementById('modalRoot')?.replaceChildren();
 modals=modals.filter(m=>!mute(m));
}
showModal=function(){prune();return show.apply(this,arguments)};
const close=closeDay;
closeDay=function(){const r=close.apply(this,arguments);prune();return r};
const bubbles=bubblesTick;
bubblesTick=function(){if(open())return bubbles.apply(this,arguments);if(modals.length)prune()};
const oldRequests=staffRequestsTick;
staffRequestsTick=function(){if(open())return oldRequests.apply(this,arguments)};
const oldExpire=expireIncident;
expireIncident=function(inc){if(open())return oldExpire.apply(this,arguments)};
const oldResolve=resolveIncident;
resolveIncident=function(inc,i){
 if(!inc||!S.incidents.includes(inc)||!open())return {title:'Смена',out:'Сейчас решение недоступно.',chips:[]};
 return oldResolve.apply(this,arguments);
};
const oldEvents=renderEvents;
renderEvents=function(p){
 if(open())return oldEvents.apply(this,arguments);
 p.append(el('<div class="card">Кофейня закрыта. Можно проверить остатки и оформить поставку.</div>'));
};
const baseRole=roleLine;
roleLine=function(s){
 if(S.rush?.until>absNow())return pickLine(['Три чека на один стол. Кто их разбил, тот и несёт.','Чей капучино стоит с начала запары?','Если ещё раз скажешь «там всего один кофе», встанешь сюда сам.','Ребят, стопайте доставку. Я один.'],'shiftPeak');
 if(s.fatigue>75)return pickLine(['Я с открытия. Дай хоть сесть поесть.','Мне завтра открывать. Кто сегодня закроет?','Выйду на пять минут. Без меня чеки не печатайте.'],'shiftTired');
 return baseRole.apply(this,arguments);
};
function replace(lines,values){lines.splice(0,lines.length,...values)}
replace(DUMB_LINES,['Я тут утром карту оставил. Нет, в другой куртке. Извините.','В чеке два капучино. Я один вообще-то.','А вы можете пробить сегодняшним числом за вчера?','У вас на двери написано до девяти. Сейчас без двух.','Можно убрать музыку? Я на созвоне.','У меня «обычный» — это большой. Я же сказал обычный.']);
replace(WASH_LINES,['Кто опять поставил ножи в раковину?','Питчеры с какао сразу замачивайте, блин.','Вчера кто закрывал? Я ему эту мойку сфоткаю.','Ложки кончились. Проверьте мусорку.','В зале все чашки. Сходите уже кто-нибудь.']);


// These cases use real service conditions and the existing resolution engine.
const cases=[
 ['grind','Перемол','«Я настраивал помол». В мусорке полпачки зерна. Кофе всё равно течёт за восемь секунд.',
  ['Вызвать мастера', {m:-1900,moodAll:3},'Под нижним жерновом нашли винт. Бариста весь день носит его в кармане как оправдательный документ.'],
  ['Снять эспрессо с витрины на время настройки',{mod:['traffic',.78,2,'Настройка помола']},'Два часа работаем с меньшим потоком.']],
 ['terminal','Два списания','Гость показывает два списания. За стойкой говорят, что одно из них чаевые. Оба по 490 ₽.',
  ['Вернуть вторую оплату',{m:-490,rep:1},'Чек возврата гость сфотографировал. Чаевых не оставил.'],
  ['Поднять сверку вручную',{mod:['traffic',.85,1,'Сверка терминала']},'Одна операция в резерве. Терминал занят, очередь идёт медленнее.']],
 ['close','Чужая смена','«Я подменю на полчаса», — сказал человек, который шестой час стоит на кассе в куртке.',
  ['Оплатить подмену',{m:-2700,moodAll:8},'Снял куртку. Попросил внести его в график по-человечески.'],
  ['Отпустить сейчас',{mod:['traffic',.8,2,'Работа без подмены']},'Два часа принимаем меньше заказов.']],
 ['milk','Срок на крышке','Утром нашли открытый пакет без маркировки. Вечерняя смена клянётся, что он утренний. Утренняя ещё не пришла.',
  ['Списать и купить замену',{m:-185},'На пакете наконец появилась дата. На новом.'],
  ['Списать и пересчитать холодильник',{mod:['traffic',.9,1,'Пересчёт холодильника']},'Кофе отдавали медленнее. Заодно нашли два чужих обеда.']]
];
for(const [id,t,x,...opts] of cases)def('service_'+id,{cat:'normal',t,x,o:opts.map(([t,fx,out])=>({t,fx,out}))});
const allowed=new Set(['e_wrongorder','e_bigorder','e_wifi','e_loud','e_quietcall','e_handsink','e_coins','e_lost_ring','fakebill','laptop','corp','courier','e_parking','e_cert']);
eventPool=function(){
 if(!open()||S.incidents.length>=2)return [];
 const now=absNow();
 return Object.keys(EV).filter(id=>{
  if(!allowed.has(id)&&!id.startsWith('service_')&&!id.startsWith('bc2x_'))return false;
  const e=EV[id];
  if(e.cat!=='normal'||e.auto||e.chain||EV_EXCL.has(id)||e.cond&&!e.cond(S))return false;
  if(id==='service_close'&&!S.staff.some(s=>!s.isYou&&staffOnDuty(s)))return false;
  if(id==='service_milk'&&stockQty('milk')<1000)return false;
  return !S.incidents.some(i=>i.id===id)&&(!S.evLast?.[id]||now-S.evLast[id]>5*DAY_MIN);
 });
};
const serviceMilk=EV.service_milk;
serviceMilk.pre=()=>stockQty('milk')>=1000;
for(const [i,opt] of serviceMilk.o.entries()){
 const fx=opt.fx;
 opt.fx=()=>{
  const q=Math.min(1000,stockQty('milk'));
  takeStock({milk:q});if(!i&&q)receive('milk',q,S.day);
  log('Без маркировки · списано '+STOCK.milk.show(q));
  return {fx};
 };
}
})();
