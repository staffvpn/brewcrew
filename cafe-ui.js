/* Original: employee card and earned-badge controls. No supplier or shop changes. */
(function(){'use strict';
const n=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text!==undefined)e.textContent=text;return e;};
function button(text,fn,cls=''){const b=n('button','btn '+cls,text);b.type='button';b.onclick=fn;return b;}
function refresh(){save();renderHud();renderSheet();}
const oldInventory=renderInv;renderInv=function(p){oldInventory.apply(this,arguments);
 const old=p.querySelector('.bc-badge-slots');if(old)old.remove();
 const heading=[...p.querySelectorAll('.h')].find(h=>/^Значки ·/.test(h.textContent.trim()));
 const empty=heading?.nextElementSibling;if(empty?.classList.contains('empty'))empty.remove();
 const badges=n('section','bc-inv-section bc-inv-badges');badges.dataset.inventorySection='badges';badges.append(n('h3','','Значки · '+(S.badgeList||[]).length));const manager=n('section','card bc-inv-slots');manager.append(n('b','','Значки над полкой · '+bcBadgeSlots().filter(Boolean).length+'/3'),n('p','d','Выбери значок для каждого места. Если он уже надет, значки поменяются местами.'));const slots=n('div','bc-inv-slot-grid');for(let slot=0;slot<3;slot++){const cell=n('div','bc-inv-slot');cell.dataset.badgeSlot=String(slot);const id=bcBadgeSlots()[slot],badge=(S.badgeList||[]).find(b=>b.id===id);cell.append(n('span','','Место '+(slot+1)));if(badge){const art=n('div','bc-inv-slot-art');art.innerHTML=BrewCrewBadgeArt.art(badge);cell.append(art);}else cell.append(n('div','bc-inv-slot-empty','—'));const select=n('select');select.setAttribute('aria-label','Значок на месте '+(slot+1));const empty=n('option','','Не показывать');empty.value='';select.append(empty);for(const b of S.badgeList||[]){const o=n('option','',b.n);o.value=b.id;select.append(o);}select.value=id||'';select.onchange=()=>{if(select.value)bcBadgeChoose(select.value,slot);else bcBadgeRemove(slot);refresh();};cell.append(select);if(badge)cell.append(button('О значке',()=>bcBadgeOpen(badge.id),'ghost'));slots.append(cell);}manager.append(slots);badges.append(manager);const list=p.querySelector('.badges');if(list)badges.append(list);if(!S.badgeList?.length)badges.append(n('p','empty','Значки появляются из пропуска, достижений и наград.'));
 if(heading)heading.replaceWith(badges);else p.append(badges);
};
const oldStaff=staffModal;staffModal=function(box,m,btn){const employee=S.staff.find(s=>s.id===m.sid);if(employee?.wish?.k==='respect')employee.wish=null;oldStaff.apply(this,arguments);box.classList.add('bc-staff-compact');if(box.firstElementChild?.querySelector('h2'))box.firstElementChild.classList.add('bc-staff-head');const hit=[...box.querySelectorAll('.acts>button')].find(b=>/^Дать пиздюлей/.test(b.textContent)),close=[...box.children].find(b=>b.tagName==='BUTTON'&&b.textContent.trim()==='Закрыть');if(hit){hit.classList.add('bc-staff-punish');hit.title=hit.textContent;box.querySelector('.acts')?.prepend(hit);}if(close){close.remove();close.classList.add('bc-staff-close','bc-staff-close-floating');}const body=n('div','bc-staff-content');for(const child of [...box.childNodes])body.append(child);box.append(body);if(close)box.append(close);};window.staffModal=staffModal;
})();

/* Short shifts: reuse the existing daily rewards, supplier and training ledger. */
(function(){
'use strict';
const generate = newTasks;
newTasks = function(){
  generate.apply(this, arguments);
  const level = Math.max(1, S.level || 1);
  const target = Math.min(100, 8 + (level-1)*4);
  const base = S.tasks.find(t=>t.kind==='serve') || S.tasks[0];
  if(!base) return;
  // Keep the rest of today's objectives and never reroll a restored day.
  const primary = {...base,kind:'serve',item:null,goal:target,label:'Обслужить '+target+' гостей',hint:TASK_HINT.serve};
  S.tasks = [primary,...S.tasks.filter(t=>t!==base)];
  S.task = primary;
};

// Reduce random interruptions early on. Maintenance and story clocks still run.
const schedule = scheduleEvents;
scheduleEvents = function(now){
  const ev=S.nextEv, absurd=S.nextAbsurd;
  const result=schedule.apply(this,arguments);
  if(S.isOpen && S.closedUntil<=absNow()){
    const ease=Math.max(0, 6-S.level);
    if(ease && ev!==S.nextEv && S.nextEv>now) S.nextEv+=ease*60000;
    if(ease && absurd!==S.nextAbsurd && S.nextAbsurd>now) S.nextAbsurd+=ease*120000;
  }
  return result;
};

const priceOfTraining=trainCost;
trainCost=function(employee){
  const cost=priceOfTraining(employee);
  return employee.lvl===1 ? Math.round(cost/200)*100 : cost;
};

const originalStaff=staffModal;
staffModal=function(box){
  const result=originalStaff.apply(this,arguments);
  const train=[...box.querySelectorAll('.acts button[data-cost]')].find(b=>b.textContent.startsWith('Обучить'));
  if(train) box.querySelector('.bc-staff-content')?.prepend(train);
  return result;
};

const originalShow=showModal;
showModal=function(){
  const away=modals[0]?.kind==='away' ? modals[0] : null;
  if(away) away.subHint=0;
  const result=originalShow.apply(this,arguments);
  if(!away || modals[0]!==away) return result;
  const box=document.querySelector('#modalRoot .modal');
  if(!box || box.querySelector('.bc-report')) return result;
  const rows=[...box.querySelectorAll('.newsitem')];
  if(rows.length>1){
    const details=document.createElement('details');
    details.className='bc-report';
    const summary=document.createElement('summary');
    summary.textContent='Подробности смены · '+(rows.length-1);
    summary.style.cssText='padding:12px 0;cursor:pointer;font-weight:700';
    rows[1].before(details);
    details.append(summary,...rows.slice(1));
  }
  return result;
};

function shortage(){
  let key, lowest=0.35;
  for(const k of Object.keys(STOCK)){
    if(!stockVisible(k) || S.orders.some(o=>o.k===k) || packsToFull(k)<1) continue;
    const fraction=stockQty(k)/stockCap(k);
    if(fraction<lowest){ lowest=fraction; key=k; }
  }
  if(!key) return null;
  const price=Math.round(unitCost(key)*STOCK[key].pack*1.35);
  return {key,price};
}
function candidate(){
  return S.staff.filter(s=>!s.isYou && s.today!=='sub' && s.today!=='training' && trainInfo(s).can)
    .sort((a,b)=>trainCost(a)-trainCost(b))[0];
}
const skin=document.createElement('style');
skin.textContent=`
#bc-fast{display:grid;grid-template-columns:1fr 1.2fr 1fr;gap:5px;margin-top:5px}
#bc-fast button{min-width:0;height:42px;border:0;border-radius:12px;background:var(--card,#fff6e7);color:var(--ink,#39251a);font:700 12px/1.2 "Golos Text",sans-serif;padding:3px;box-shadow:inset 0 0 0 1px #97643338;touch-action:manipulation}
#bc-fast button[data-buy="yes"]{background:#23604a;color:white}
#bc-fast button:active{transform:translateY(1px)}
#bc-fast b,#bc-fast small{display:block;white-space:nowrap;text-overflow:ellipsis;overflow:hidden}
#bc-fast small{font-size:10px;opacity:.85;margin-top:2px}
`;
document.head.append(skin);
let lastPurchase=-Infinity;
function paint(){
  const top=document.querySelector('header.top');
  if(!S || !top || !S.stock || !S.staff || !S.orders) return;
  let bar=top.querySelector('#bc-fast');
  if(!bar){
    bar=document.createElement('div');
    bar.id='bc-fast';
    for(let i=0;i<3;i++){
      const button=document.createElement('button');
      button.type='button';
      button.append(document.createElement('b'),document.createElement('small'));
      bar.append(button);
    }
    top.append(bar);
  }
  const [plan,stock,team]=bar.children;
  function label(button,a,b){
    if(button.firstChild.textContent!==a) button.firstChild.textContent=a;
    if(button.lastChild.textContent!==b) button.lastChild.textContent=b;
    button.title=a+' · '+b;
  }
  const task=S.tasks?.find(t=>t.kind==='serve');
  label(plan,task&&!task.done?'Гости '+task.prog+'/'+task.goal:'Задания',
    task&&!task.done?'+'+fmtR(task.reward):'Выполнено '+(S.tasks||[]).filter(t=>t.done).length+'/'+(S.tasks||[]).length);
  if(task?.done && S.hours){
    const opening=S.hours.open*60;
    const minutes=(task.day<S.day && S.gm<opening?0:DAY_MIN)+opening-S.gm;
    const real=Math.ceil(minutes*REAL_PER_GMIN/60000);
    const eta=real>=60?Math.floor(real/60)+' ч '+real%60+' мин':real+' мин';
    label(plan,'План ✓','Новый ≈ '+eta);
  }
  plan.onclick=()=>openSheet('hall','tasks');
  const quote=shortage();
  const buy=quote && S.money>=quote.price;
  stock.dataset.buy=buy?'yes':'no';
  if(quote) label(stock,STOCK[quote.key].n+(buy?' +1 уп.':''),buy?'Срочно '+fmtR(quote.price):'Склад · мало ₽');
  else if(S.orders.length){
    const next=S.orders.reduce((a,b)=>a.eta<=b.eta?a:b);
    label(stock,'В пути · '+S.orders.length,'Через '+Math.max(0,Math.ceil(next.eta-absNow()))+' игр. мин');
  }else label(stock,'Склад','Запас есть');
  stock.onclick=()=>{
    if(performance.now()-lastPurchase<650 || window.BrewCrewFreeze?.blocked()) return;
    if(!buy) return openSheet('hall','stock');
    const current=shortage();
    if(!current || current.key!==quote.key || current.price!==quote.price || S.money<current.price || bcOwnerAutoOrdering){
      paint(); return toast('Заказ изменился, проверь склад');
    }
    const error=orderStock(quote.key,1,'express');
    if(error) return toast(error);
    lastPurchase=performance.now();
    S.flags.ordered=true;
    structDirty=true;
    save();
    renderHud();
    toast(STOCK[quote.key].n+' · 1 уп. через 5 игровых минут');
    sfx('buy');
  };
  const employee=candidate();
  label(team,employee?'Обучение':'Команда',employee?fmtR(trainCost(employee)):'Сотрудники '+S.staff.filter(s=>!s.isYou).length);
  team.onclick=()=>{
    if(!employee || candidate()!==employee) return openSheet('team');
    queueModal({kind:'staff',sid:employee.id},true);
  };
}
const originalHud=renderHud;
renderHud=function(){
  const result=originalHud.apply(this,arguments);
  try{paint();}catch(error){console.warn('Brew Crew quick actions',error);}
  return result;
};
})();
