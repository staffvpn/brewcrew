/* Inventory categories, supplier deliveries and badge placement in the Admin preview. */
(function(){
'use strict';
if(!window.BrewCrewLab)return;
let filter='rewards', choosingBadge=null;
const categories=[['items','Предметы'],['rewards','Награды'],['badges','Значки']];
const n=(tag,cls,text)=>{const e=document.createElement(tag);e.className=cls||'';if(text!==undefined)e.textContent=text;return e;};
function button(text,fn,cls=''){const b=n('button','btn '+cls,text);b.type='button';b.onclick=fn;return b;}
function img(path,alt){const im=n('img');im.src=path;im.alt=alt;im.loading='lazy';return im;}
function refresh(){save();renderHud();renderSheet();}
function showCategory(id){
  filter=id;
  choosingBadge=null;
  renderSheet();
  const panel=document.querySelector('#panel');
  panel.scrollTop=0;
  panel.querySelector('[aria-pressed="true"][data-inventory-tab]')?.focus({preventScroll:true});
}
function card(title,source,description,art){
  const root=n('article','card bc-inv-card'),copy=n('div','bc-inv-copy');
  copy.append(n('span','bc-inv-source',source),n('b','',title));
  if(description)copy.append(n('p','d',description));
  if(art)root.append(art);
  root.append(copy);
  return root;
}
const oldAttention=attention;
attention=function(){const rows=oldAttention.apply(this,arguments).filter(r=>r[0]!=='inv'),count=(S?.inv||[]).filter(it=>it.k!=='supplier').length;if(count)rows.push(['inv','В инвентаре наград: '+count,false]);return rows;};
const oldUse=invUse;
invUse=function(uid){const item=(S.inv||[]).find(i=>i.uid===uid);if(item?.source==='supplier'&&['money','xp'].includes(item.k)){const r=BrewCrewSupplier.useReward(uid);return r.ok?null:r.error;}return oldUse.apply(this,arguments);};

function renderStoredRewards(items,rewards){
  for(const it of S.inv||[]){
    const permanent=it.k==='supplier';
    const item=permanent?BrewCrewSupplier.rules.items.find(i=>i.id===it.item):null;
    const source=it.source==='supplier'?'Поставки':it.track==='p'||/сезон|пропуск/i.test(it.src||'')?'Сезонный пропуск':it.src||'Награда';
    const icon=it.k==='money'?'cash':it.k==='xp'?'xp':null;
    const title=item?.name||(it.source==='supplier'&&it.k==='money'?'Валюта · +'+fmt(it.v)+' ₽':invText(it));
    const row=card(title,source,it.d,item?img(item.image,''):icon?img('img/supplier/'+icon+'.png',''):null);
    row.dataset.inventoryUid=String(it.uid);
    if(item){
      row.dataset.supplierInventory=it.item;
      const placed=Object.values(BrewCrewSupplier.state().equipped).includes(it.item);
      if(placed)row.append(button('Убрать',()=>{
        const result=BrewCrewSupplier.unequip(it.item);
        if(!result.ok)toast(result.error);
        else renderSheet();
      },'ghost'));
      else row.append(button('Поставить',()=>BrewCrewSupplier.inspect(it.item)));
      items.append(row);
      continue;
    }
    row.dataset.inventoryKind=it.k;
    row.append(button('Применить',()=>{const err=invUse(it.uid);if(err)toast(err);else toast('Награда применена');refresh();}));
    (it.k==='item'?items:rewards).append(row);
  }
}

function renderDecoration(items){
  const seasonal=decorOwned().filter(it=>['pled','garland','tree','plaque','mug30'].includes(it.id));
  for(const it of seasonal){
    const d=decorDef(it.id),hidden=!!S.c?.hiddenSeason?.[it.id];
    const row=card(it.id==='plaque'?'Табличка «Ветеран сезона»':d.n,'Сезонный пропуск',d.d);
    row.dataset.seasonItem=it.id;
    row.append(button(hidden?'Показать':'Убрать из зала',()=>{
      S.c.hiddenSeason=S.c.hiddenSeason||{};
      S.c.hiddenSeason[it.id]=!hidden;
      structDirty=true;
      refresh();
    },'ghost'));
    items.append(row);
  }
  if(S.goldMachine){
    const row=card('Золотая кофемашина','Сезонный пропуск','',img('img/season-gold-machine.png',''));
    const placed=S.skin?.mach==='m_season_gold';
    row.append(button(placed?'Убрать':'Поставить',()=>{
      S.skinOwned['mach:m_season_gold']=1;
      S.skin=S.skin||{};
      S.skin.mach=placed?'std':'m_season_gold';
      applySkins();
      refresh();
    },placed?'ghost':''));
    items.append(row);
  }
}

function renderWinterCollection(items,rewards){
  const winter=window.W26N;
  if(!winter)return;
  const season='2026-12';
  const claims=(S.sz?.id===season?S.sz:S.szHist?.find(z=>z.id===season))?.claimed;
  const live=window.BrewCrewWinterLiving;
  const applied=new Map();
  for(const track of ['f','p']){
    const claimed=new Set(claims?.[track]);
    for(let tier=1;tier<=SZ_TIERS;tier++){
      const rw=winter.reward(track,tier);
      if(rw.k==='w26x'){
        if(!claimed.has(tier))continue;
        const key=JSON.stringify([rw.x,rw.t,rw.d,rw.v]);
        if(!applied.has(key))applied.set(key,{reward:rw,count:0});
        applied.get(key).count++;
        continue;
      }
      if(rw.finalStyle){
        const style=BrewCrewLuxuryInteriors.styles[rw.finalStyle];
        const ownsStyle=()=>!S.c?.adminBlocks?.[rw.finalStyle] &&
          (hasInterior(rw.finalStyle)||S.szStyles?.includes(rw.finalStyle));
        if(!style||!ownsStyle())continue;
        const row=card(style.name,'Зимний пропуск · '+tier+'-я ступень',style.description,img(style.image,''));
        row.dataset.winterReward=rw.finalStyle;
        if(interiorOf('main')===rw.finalStyle)row.append(button('Убрать',()=>{
          if(interiorOf('main')!==rw.finalStyle)return;
          delete S.interior.main;
          applySkins();
          structDirty=true;
          refresh();
        },'ghost'));
        else row.append(button('Применить',()=>{if(!ownsStyle())return;setInteriorStyle(rw.finalStyle,'main');refresh();}));
        items.append(row);
        continue;
      }
      if(!S.w26?.own?.[rw.w])continue;
      const art=live.thumbnail(rw.w);
      const row=card(rw.t,'Зимний пропуск · '+tier+'-я ступень',rw.d,art?img(art,''):null);
      row.dataset.winterReward=rw.w;
      const placement=live.placement(S,rw.w);
      if(placement==='placed'||placement==='stored'){
        const placed=placement==='placed';
        row.append(button(placed?'Убрать':'Поставить',()=>{
          if(!live.setPlaced(S,rw.w,!placed))return;
          if(rw.w==='icemachine')applySkins();
          structDirty=true;
          refresh();
        },placed?'ghost':''));
      }else{
        const status={unavailable:'Вне сезона',needsTree:'Нужна ёлка',unlock:'Открыто'};
        row.append(n('span','bc-inv-status',status[placement]));
      }
      (placement==='unlock'?rewards:items).append(row);
    }
  }
  if(applied.size)rewards.append(n('h3','','Уже начислено'));
  for(const {reward:rw,count} of applied.values()){
    const description=rw.x==='money'?'+'+fmt(rw.v)+' ₽':rw.d;
    const row=card(rw.t,'Зимний пропуск',description,rw.x==='money'?img('img/supplier/cash.png',''):null);
    row.dataset.winterApplied=rw.x;
    row.append(n('span','bc-inv-status',count>1?'×'+count:'Начислено'));
    rewards.append(row);
  }
}

function renderBadges(section){
  const list=S.badgeList||[], slots=bcBadgeSlots();
  section.append(n('h3','','На полке '+slots.filter(Boolean).length+' из '+slots.length));
  if(!list.length){section.append(n('p','empty','Здесь появятся значки за достижения и сезонные награды.'));return;}
  const rows=n('ul','bc-inv-badge-list');
  for(const badge of list){
    const slot=slots.indexOf(badge.id),expanded=choosingBadge===badge.id;
    const item=n('li','bc-inv-badge');
    item.dataset.inventoryBadge=badge.id;
    const detail=n('button','bc-inv-badge-detail');
    detail.type='button';
    const art=n('span','bc-inv-badge-art');art.innerHTML=BrewCrewBadgeArt.art(badge);
    const label=n('span','bc-inv-copy');label.append(n('b','',badge.n));
    if(slot>=0)label.append(n('small','bc-inv-status','На полке · место '+(slot+1)));
    detail.append(art,label);
    detail.onclick=()=>bcBadgeOpen(badge.id);
    const place=button(slot>=0?'Переставить':'Выставить',()=>{
      choosingBadge=expanded?null:badge.id;
      renderSheet();
      document.querySelectorAll('[data-inventory-badge]').forEach(row=>{
        if(row.dataset.inventoryBadge===badge.id)row.querySelector('button[aria-expanded]')?.focus({preventScroll:true});
      });
    },'ghost');
    place.setAttribute('aria-expanded',String(expanded));
    item.append(detail,place);
    if(expanded){
      const controls=n('div','bc-inv-badge-places');
      controls.append(n('span','','Место на полке'));
      for(const [index,id] of slots.entries()){
        const occupant=list.find(item=>item.id===id);
        const option=button(String(index+1),()=>{bcBadgeChoose(badge.id,index);choosingBadge=null;renderSheet();},'ghost');
        option.setAttribute('aria-label','Место '+(index+1)+(occupant?' · '+occupant.n:' · свободно'));
        option.title=option.getAttribute('aria-label');
        option.setAttribute('aria-pressed',String(index===slot));
        controls.append(option);
      }
      if(slot>=0)controls.append(button('Снять',()=>{bcBadgeRemove(slot,badge.id);choosingBadge=null;renderSheet();},'ghost'));
      item.append(controls);
    }
    rows.append(item);
  }
  section.append(rows);
}

renderInv=function(p){
  const supplier=BrewCrewSupplier.state();
  const root=n('section','bc-inventory'),tabs=n('nav','bc-inv-tabs');
  tabs.setAttribute('aria-label','Категории инвентаря');
  const sections=new Map();
  for(const [id,label] of categories){
    const tab=button(label,()=>showCategory(id),filter===id?'on':'ghost');
    tab.dataset.inventoryTab=id;
    tab.setAttribute('aria-pressed',String(filter===id));
    tab.setAttribute('aria-controls','bc-inv-'+id);
    tabs.append(tab);
    const section=n('section','bc-inv-section');
    section.id='bc-inv-'+id;
    section.dataset.inventorySection=id;
    section.hidden=filter!==id;
    sections.set(id,section);
  }
  const items=sections.get('items'),rewards=sections.get('rewards');
  renderStoredRewards(items,rewards);
  renderDecoration(items);
  renderWinterCollection(items,rewards);
  if(!items.children.length)items.append(n('p','empty','Полученные предметы появятся здесь.'));
  if(!rewards.children.length)rewards.append(n('p','empty','Полученные награды появятся здесь.'));
  const seals=n('div','card bc-inv-seals','Печати поставщика: '+supplier.seals);
  seals.append(button('Выбрать предмет за печати',()=>BrewCrewSupplier.open(),'ghost'));
  rewards.append(seals);
  renderBadges(sections.get('badges'));
  root.append(tabs,...sections.values());
  p.append(root);
};
const oldStaff=staffModal;staffModal=function(box,m,btn){oldStaff.apply(this,arguments);box.classList.add('bc-staff-compact');const hit=[...box.querySelectorAll('.acts>button')].find(b=>/^Дать пиздюлей/.test(b.textContent)),close=[...box.children].find(b=>b.tagName==='BUTTON'&&b.textContent.trim()==='Закрыть');if(hit){hit.classList.add('bc-staff-punish');hit.title=hit.textContent;const push=[...box.querySelectorAll('.acts>button')].find(b=>/^Подогнать/.test(b.textContent));if(push)push.before(hit);}if(close){close.remove();close.classList.add('bc-staff-close','bc-staff-close-floating');}const body=n('div','bc-staff-content');for(const child of [...box.childNodes])body.append(child);box.append(body);if(close)box.append(close);};window.staffModal=staffModal;
function adminBadge(){const badge=document.getElementById('bc-lab-label'),hud=document.querySelector('header.top');if(!badge)return;badge.hidden=!S||!hud||!!sheet||modals.length>0||!!document.querySelector('.sup-overlay');if(hud){badge.style.left='auto';badge.style.bottom='auto';badge.style.width='max-content';badge.style.zIndex='21';badge.style.top=(hud.getBoundingClientRect().bottom+3)+'px';badge.style.right=Math.max(8,innerWidth-hud.getBoundingClientRect().right+4)+'px';}}
setInterval(adminBadge,500);window.addEventListener('resize',adminBadge);
const previousHud=renderHud;renderHud=function(){const result=previousHud.apply(this,arguments);document.getElementById('bc-discipline')?.remove();adminBadge();const count=document.querySelector('.sup-dock-count');if(count){const total=Number((count.closest('button').getAttribute('aria-label')||'').match(/(\d+) открытий/)?.[1])||0;count.textContent=total>=1e6?Math.floor(total/1e6)+'м':total>=1000?Math.floor(total/1000)+'к':String(total);count.title='Открытий: '+total;}return result;};
})();
