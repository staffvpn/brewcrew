/* Earned badge controls. */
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

// One primary skill action: training until rank cap, then promotion.
staffModal=function(box,m,btn){
  const s=S.staff.find(x=>x.id===m.sid);
  if(!s || s.isYou || s.today==='sub'){closeModal();return;}
  box.classList.add('bc-staff-compact');
  box.setAttribute('aria-labelledby','crew-title');
  const content=el('<div class="bc-staff-content"></div>');
  const title=crewIdentity(s,true);
  title.classList.add('crew-head');
  title.querySelector('b').id='crew-title';
  const close=btn('×',closeModal,'ghost bc-staff-close');
  close.setAttribute('aria-label','Закрыть');
  title.append(close);
  const quote=el('<div class="crew-quote"></div>');
  if(CafeHelp.away(s)){
    quote.textContent='Помогает в «'+S.cafeHelp.out.cafe+'». Вернётся после выезда.';
    content.append(title,quote);
    box.append(content);
    return;
  }
  quote.textContent=crewLine(s);
  const stats=el('<dl class="crew-stats"></dl>');
  for(const [label,value,low] of [
    ['Настроение',s.mood,s.mood<=30],['Усталость',s.fatigue,s.fatigue>=70],['Терпение',s.pat??100,(s.pat??100)<=25]
  ]){
    stats.append(el(`<div><dt>${label}</dt><dd class="${low?'warn':''}">${Math.round(value)}%</dd></div>`));
  }
  const acts=el('<div class="acts crew-actions"></div>');
  const footer=el('<div class="crew-footer"><span>За смену <b>'+fmtR(staffShiftEstimate(s))+'</b></span></div>');
  const onDuty=staffOnDuty(s)&&isWorking();
  const icons={
    resume:'M4 12l5 5L20 6',
    hit:'M14 2 4 14h7l-1 8 10-12h-7z',
    rest:'M3 9h14v5a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5zM17 10h2a3 3 0 0 1 0 6h-2M7 6V3m5 3V2M3 22h15',
    train:'M2 9l10-5 10 5-10 5zM6 11v6q6 5 12 0v-6M22 9v8',
    promote:'M5 12l7-7 7 7M5 19l7-7 7 7',
    bonus:'M3 9h18v4H3zM5 13v8h14v-8M12 9v12M12 9C2 9 5 0 9 4Q12 6 12 9C22 9 19 0 15 4Q12 6 12 9',
    fire:'M10 3H4v18h6M9 12h12m-5-5 5 5-5 5'
  };
  function action(icon,label,fn,disabled=false,cls='ghost',price){
    const b=btn(label,()=>{
      if(!S.staff.includes(s)||b.disabled)return;
      fn(b);
    },cls);
    b.classList.add('crew-'+icon);
    if(price!=null){
      const text=el('<span>'+esc(label)+'<small>'+fmtR(price)+'</small></span>');
      b.replaceChildren(text);
    }
    b.prepend(el('<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="'+icons[icon]+'"/></svg>'));
    b.disabled=disabled;
    (icon==='fire'?footer:acts).append(b);
    return b;
  }
  function finish(reaction){
    if(reaction)sfx(reaction==='bonus'?'coin':'tap');
    save();structDirty=true;closeModal();
    if(reaction && !modals.length && s.legendId!==5){
      if(sheet) toast(s.name+': '+crewLine(s,reaction));
      else crewBubble(s,reaction);
    }
  }
  action('hit','Дать пиздюлей',()=>{
    if(!staffOnDuty(s)||!isWorking())return;
    punish(s,'hit');s.distract=null;checkPatience(s);finish('hit');
  },!onDuty,'red bc-staff-punish');
  const rest=staffBreakStatus(s);
  action('rest','Перерыв',()=>{if(staffTakeBreak(s))finish();},rest.disabled).title=rest.hint;
  if(onDuty&&s.distract){
    const reason=s.distract;
    action('resume','Вернуть к работе',()=>{
      if(s.distract===reason&&staffOnDuty(s)&&isWorking())s.distract=null;
      finish();
    },false,'');
  }
  if(s.lvl>=RANK_CAP[s.rank]){
    action('promote',s.rank===3?'Макс. уровень':'Повысить',()=>{
      const r=tryPromote(s);finish();if(!r.ok)toast(r.t);
    },!promoInfo(s).can,'');
  }else{
    const t=trainInfo(s);
    action('train',s.trainNext?'На курсах':'Обучить',()=>{
      const current=trainInfo(s);
      if(!current.can||current.cost!==t.cost||S.money<current.cost){toast('Не хватает денег');return;}
      spend(current.cost,'other','Обучение: '+s.name);
      s.trainNext=true;sfx('buy');finish();
    },!t.can||s.today==='training'||S.money<t.cost,'',t.cost);
  }
  const bonus=Math.max(100,Math.round(shiftPay(s)/100)*100);
  action('bonus','Премия',b=>{
    if(S.money<bonus)return;
    b.disabled=true;
    spend(bonus,'wages','Премия: '+s.name);
    giveBonus(s);finish('bonus');
  },S.money<bonus,'ghost',bonus);
  action('fire','Уволить',b=>{
    if(!b.dataset.sure){b.dataset.sure='1';b.lastChild.textContent='Точно уволить?';return;}
    applyFx({fire:1},{sid:s.id});
    for(const x of S.staff)if(x.room===s.room)x.mood=clamp(x.mood-4,0,100);
    achCheck();finish();
  });
  content.append(title,quote,stats,acts,footer);
  box.append(content);
};
})();

/* Dish holds in the main cafe. */
(function(){
  'use strict';
  let active=null;
  function target(id,x,y){
    const r=rt(id);
    const spot=(r.mess||[]).find(m=>Math.abs(m.x-x)<18&&Math.abs(m.y-y)<15);
    if(spot)return {spot,ms:1300,valid:()=>rt(id)===r&&r.mess?.includes(spot)};
    for(const [p,w,h] of [[BARPILE,24,14],[DISHPILE,26,16]]){
      if(p&&dishCount(id)>0&&Math.abs(x-p.x)<w&&Math.abs(y-p.y)<h)
        return {x:p.x,y:p.y,ms:900,valid:()=>dishCount(id)>0};
    }
    for(const key in r.dirty){
      const amount=r.dirty[key];
      if(!amount)continue;
      const valid=()=>rt(id)===r&&r.dirty?.[key]===amount;
      if(key[0]==='s'){
        const s=slotOf(id,+key.slice(1));
        if(!s||s[2]==='out')continue;
        const wall=s[2]==='wall',cx=wall?8:s[0],cy=wall?s[1]-24:BAR_TOP-4;
        if(Math.abs(x-cx)<16&&Math.abs(y-cy)<14)return {key,x:cx,y:cy,ms:900,valid};
      }else if(key[0]==='t'){
        const t=TABLES[+key.slice(1)];
        if(t&&Math.abs(x-t.x)<22&&y>t.y-26&&y<t.y+12)
          return {key,x:t.x,y:t.y-8,ms:1000,table:true,valid};
      }
    }
  }
  function stop(){
    if(!active)return;
    const a=active;active=null;
    cancelAnimationFrame(a.frame);a.box.remove();
    if(cv.hasPointerCapture(a.pid))cv.releasePointerCapture(a.pid);
  }
  function tick(){
    const a=active;if(!a)return;
    const {id,t}=a;
    if(document.hidden||sheet||(typeof modals!=='undefined'&&modals.length)||S!==a.state||S.active!==id||!t.valid())return stop();
    const left=Math.max(0,t.ms-(performance.now()-a.start));
    a.fill.style.strokeDashoffset=String(100*left/t.ms);
    if(left){a.frame=requestAnimationFrame(tick);return;}
    stop();
    if(t.spot){
      {
        const mess=rt(id).mess;
        const index=mess.indexOf(t.spot);
        if(index<0)return;
        mess.splice(index,1);
      }
      meter('chaos',-1);addXp(2);tapFx(t.spot.x,t.spot.y-8);sfx('wipe');taskProg('clean',1);
      return;
    }
    if(t.key){if(!cleanDirty(id,t.key))return;}
    else S.dishes[id]=Math.max(0,S.dishes[id]-4);
    tapFx(t.x,t.y-8);sfx('cup');addXp(t.table?2:1);
    if(t.table)taskProg('clean',1);
  }
  window.addEventListener('pointerdown',e=>{
    if(e.target!==cv||!S||sheet||(typeof modals!=='undefined'&&modals.length)||S.active!=='main'||e.button!==0)return;
    const b=cv.getBoundingClientRect();
    const t=target(S.active,OX+(e.clientX-b.left)/b.width*VW,(e.clientY-b.top)/b.height*H);
    if(!t)return;
    e.stopImmediatePropagation();e.preventDefault();
    if(active||!e.isPrimary)return;
    unlockAudio();
    const box=document.createElement('div');
    const left=Math.max(6,Math.min(innerWidth-46,e.clientX-20));
    box.style.cssText='position:fixed;pointer-events:none;z-index:5000;width:40px;height:40px;filter:drop-shadow(0 2px 3px #24130480);left:'+left+'px;top:'+Math.max(4,e.clientY-90)+'px';
    box.innerHTML='<svg viewBox="0 0 40 40" fill="none" aria-hidden="true"><circle cx="20" cy="20" r="16" stroke="#432717" stroke-width="7"/><circle cx="20" cy="20" r="16" stroke="#ffda82" stroke-width="4" pathLength="100" stroke-dasharray="100 100" transform="rotate(-90 20 20)"/></svg>';
    document.body.append(box);
    active={pid:e.pointerId,x:e.clientX,y:e.clientY,state:S,id:S.active,t,box,fill:box.firstChild.lastChild,start:performance.now()};
    try{cv.setPointerCapture(e.pointerId);}catch{}
    tick();
  },true);
  window.addEventListener('pointermove',e=>{
    if(active?.pid===e.pointerId&&Math.hypot(e.clientX-active.x,e.clientY-active.y)>32)stop();
  },true);
  for(const name of ['pointerup','pointercancel','lostpointercapture'])
    window.addEventListener(name,e=>{if(active?.pid===e.pointerId)stop();},true);
  for(const name of ['blur','pagehide','resize'])window.addEventListener(name,stop);
  document.addEventListener('visibilitychange',stop);
})();

(function(){
  const fly=flyMoney;
  flyMoney=function(x,y,amount){
    const prev=document.body.lastElementChild;
    const result=fly.apply(this,arguments);
    const node=document.body.lastElementChild;
    if(node!==prev&&node?.classList.contains('bcCashFloat')){
      node.textContent='+'+fmt(amount);
      Object.assign(node.style,{background:'none',boxShadow:'none',padding:'0',border:'none',color:amount>=700?'#ffda74':'#fff7dd',textShadow:'0 1px 3px #351906,0 0 2px #351906'});
    }
    return result;
  };
})();
