(()=>{
let n=0;
function check(ok,label){if(!ok)throw Error(label);n++}
const clear=()=>{modals=[];$('#modalRoot').replaceChildren();S.incidents=[];S.pending=[];S.procurement.waiting=[]};
S=newState('Тест','msk');
applyBuild(Object.fromEntries(BUILD.map(v=>[v.id,1])));
initState();migrate();S.isOpen=true;S.gm=540;renderGame();clear();
S.flags.noSupplierEv=true;const initial=JSON.stringify(S);
const reset=()=>{S=JSON.parse(initial);migrate();clear()};
const panel=()=>$('#panel');
function find(t){const a=[...panel().querySelectorAll('button')].find(x=>x.textContent.trim().startsWith(t));check(a&&!a.disabled,'Missing active button '+t+' '+panel().textContent.slice(0,200));return a.onclick}
const click=t=>find(t)();
for(const tab of ['tasks','stock','menu','season','inv','team','money','guests']){
 openSheet('hall',tab);check(panel().children.length>0,tab);
 const bad=panel().textContent.match(/.{0,30}(?:Генерал санэпида|Сплетни смены|Дуэли|опыт владельца|уровень кофейни|Позиция дня|XP\b|\bNaN\b|undefined).{0,30}/i);
 check(!bad,tab+': '+bad?.[0]);
}
check(!document.querySelector('.top').textContent.includes('ур.'),'hud');
openSheet('hall','stock');
click('Поставщик и службы');check(panel().querySelector('.sup')&&panel().querySelector('.svc'),'services');
click('Молоко');click('+');click('+');click('+');click('+');
const before=S.money;
click('Проверить заявку');const pay=find('Оплатить');pay();
const after=S.money;
check(after<before&&S.procurement.loads.length===4,'paid');
pay();check(S.money===after&&S.procurement.loads.length===4,'double payment');
check(S.procurement.loads.map(o=>o.day).join(',')==='2,3,5,7','schedule');
S=JSON.parse(JSON.stringify(S));migrate();check(S.money===after&&S.procurement.loads.length===4,'restore');
const q=stockQty('milk');S.day=2;S.gm=359;deliver();check(stockQty('milk')===q,'too early');
S.gm++;deliver();deliver();check(stockQty('milk')===q+12000&&S.money===after,'delivery');
takeStock({milk:14000});check(stockQty('milk')===q-2000&&S.procurement.usage[0].milk===14000,'fifo');
S.day=4;spoilCheck();check(stockQty('milk')===12000,'expired lot only');
reset();S.gm=1319;openSheet('hall','stock');click('Зерно');click('+');click('Проверить заявку');
const late=find('Оплатить');S.gm=1320;late();check(!S.procurement.loads.length,'cutoff');
click('Проверить заявку');S.money=0;click('Оплатить');check(!S.procurement.loads.length&&S.money===0,'no funds');
S.money=50000;click('Проверить заявку');click('Оплатить');check(S.procurement.loads[0].day===3,'late delivery');
S.stock.beans=stockCap('beans');S.day=3;S.gm=360;deliver();deliver();check(S.money===50000,'exact refund once');
reset();S.orders.push({k:'cups',q:100,eta:absNow(),price:1200});S.flags.noSupplierEv=true;const c=stockQty('cups'),cash=S.money;
S=JSON.parse(JSON.stringify(S));migrate();deliver();deliver();check(stockQty('cups')===c+100&&S.money===cash,'legacy paid order');
S.stock.pastry=[{q:12,exp:1}];S.stock.sandwiches=[{q:9,exp:1}];spoilCheck();check(!stockQty('pastry')&&!stockQty('sandwiches'),'perishables');
const xp=S.xp,lv=S.level;addXp(100000);check(S.xp===xp&&S.level===lv,'xp');
S.inv.push({k:'xp',uid:S.uid++,v:15});migrate();migrate();check(S.inv.at(-1).k==='money'&&S.inv.at(-1).v===900,'legacy voucher');
for(let i=1;i<=100;i++)for(const k of ['f','p'])check(szReward(k,i)?.k!=='xp','pass '+i);
reset();S.hours={open:8,close:21};S.gm=1259;advanceGameMinutes(1);check(!S.isOpen,'closing');clear();
const arc='bc22_count_sheet_0';
S.pending.push({at:absNow(),ev:arc},{at:absNow(),ev:'service_grind'});
for(let i=0;i<5;i++){pushIncident('service_grind');HOOK.event('boss_sanepid_0');queueModal({kind:'mk'});HOOK.modal({kind:'inc',uid:1});processPending();scheduleEvents(Date.now()+1e8)}
check(!S.incidents.length&&!modals.length&&S.pending.length===2,'closed');
advanceGameMinutes(600);check(!S.isOpen&&!modals.length&&!S.incidents.length,'night '+modals.map(m=>m.kind));
advanceGameMinutes(60);check(S.isOpen&&S.incidents.some(i=>i.id===arc),'morning '+S.incidents.map(i=>i.id));
reset();S.closedUntil=absNow()+60;HOOK.event(arc);HOOK.event(arc);processPending();check(!modals.length&&S.procurement.waiting.length===1,'cleaning');
S.gm+=61;processPending();check(S.incidents.length===1,'reopen');
for(const a of BrewCrewDistrictStories.slice(0,3))for(const route of [0,1]){
 reset();
 for(let i=0;i<4;i++){
  const id='bc22_'+a.id+'_'+i;S.day=a.day+i;pushIncident(id);
  const event=S.incidents.find(e=>e.id===id);check(event,'chapter '+id);
  resolveIncident(event,route);const bal=S.money;resolveIncident(event,route);
  check(S.money===bal&&!S.incidents.includes(event),'double resolve');clear();
 }
 check(S.bc22Story.arcs[a.id].done,'completed '+a.id);
}
reset();check(eventPool().includes('service_milk')&&!eventPool().includes('e_alien'),'pool');
pushIncident('service_milk');const milk=stockQty('milk');resolveIncident(S.incidents[0],1);check(stockQty('milk')===milk-1000,'writeoff');
reset();for(let i=0;i<20;i++)sellOne('main',{delivery:false});
check(Number.isFinite(S.money)&&S.procurement.usage.length,'sales');
reset();S.procurement.loads=[{k:'cups',day:1,q:100,paid:1200,late:true}];
const cups=stockQty('cups');deliver();check(stockQty('cups')===cups,'delay');S.gm=720;deliver();check(stockQty('cups')===cups+100,'late receipt');
reset();room('main').broken.machine=true;openSheet('hall','stock');check(panel().textContent.includes(': сломано'),'repair available');
reset();S.money=712345;S.level=18;S.perks.autoorder=1;S.inv.push({uid:S.uid++,k:'item',item:'tree',t:'Ёлка'});const oldUid=S.inv.at(-1).uid;
delete S.procurement;
for(let i=0;i<3;i++){S=JSON.parse(JSON.stringify(S));migrate();check(S.money===712345&&S.level===18&&S.perks.autoorder===1&&S.inv.some(x=>x.uid===oldUid),'old profile')}
reset();S.hours={open:8,close:21};S.gm=540;S.money=2000000;openSheet(null);
for(let d=0;d<14;d++){
 advanceGameMinutes(720);
 check(!S.isOpen,'closed day '+d);
 check(!modals.some(m=>['inc','gmenu','news','mk'].includes(m.kind)),'closed popups '+d);
 advanceGameMinutes(720);
 check(S.isOpen&&Number.isFinite(S.money),'balance '+d);
 for(const k of Object.keys(STOCK))check(stockQty(k)>=0&&Number.isFinite(stockQty(k)),'stock '+k);
 for(const e of [...S.incidents])if(EV[e.id]?.o?.length)resolveIncident(e,0);
 clear();
}
reset();const worker=makeStaff("Бариста");worker.today="work";worker.room="main";S.staff.push(worker);const modal=el("<div></div>");staffModal(modal,{sid:worker.id},(label,fn)=>{const e=el("<button></button>");e.textContent=label;e.onclick=fn;return e});check(modal.querySelector(".more-actions .staff-settings")&&modal.querySelector(".more-actions .acts"),"staff controls");
console.log('PASS',n,'checks');
})();
