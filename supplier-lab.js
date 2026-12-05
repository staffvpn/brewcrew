/* Supplier bags and their shared cup balance. */
(function(){'use strict';
const lab=!!window.BrewCrewLab;
const R=window.BrewCrewSupplierRules,images={},shelfAnchors={},root='img/supplier/';let overlay=null,busy=false,currentTier='first',tab='delivery',offlineDepth=0;
const money=n=>Math.round(n).toLocaleString('ru-RU')+' ₽';
function state(){if(!S)return null;if(!S.supplierDrops)S.supplierDrops=R.fresh();const d=R.migrate(S.supplierDrops);S.inv=S.inv||[];for(const id of Object.keys(d.owned)){const item=R.items.find(i=>i.id===id);if(item&&!S.inv.some(it=>it.k==='supplier'&&it.item===id))invAdd({k:'supplier',item:id,t:item.name,src:'Поставки · Кофейный мастер',source:'supplier',permanent:true});}return d;}
const canWrite=()=>!!(S&&!window.BrewCrewFreeze?.blocked()&&window.BrewCrewSaves?.canWrite());
function persist(){if(!canWrite())throw Error('Дождись загрузки сохранения.');if(!BrewCrewSaves.writeLocal(S,snapshot()))throw Error('Не удалось сохранить поставку. Освободи место на устройстве и повтори.');}
function atomic(action){
 if(busy||!canWrite())return{ok:false,error:'Сохранение пока недоступно.'};
 busy=true;
 const fields=['money','fin','cashJournal','supplierDrops','xp','level','path','c','inv','uid','skin','skinOwned','szStyles','interior','ent'];
 const before=Object.fromEntries(fields.map(key=>[key,structuredClone(S[key])]));
 const feedback=[],modal=HOOK.modal,sound=HOOK.sfx;
 HOOK.modal=(...a)=>feedback.push(()=>modal(...a));HOOK.sfx=(...a)=>feedback.push(()=>sound(...a));
 let result;
 try{result=action();persist();}
 catch(e){Object.assign(S,before);applySkins();return{ok:false,error:e.message};}
 finally{HOOK.modal=modal;HOOK.sfx=sound;busy=false;}
 for(const f of feedback)try{f();}catch(e){console.error(e);}
 try{renderHud();updateDock();}catch(e){console.error(e);}
 return{ok:true,result};
}
const previousNew=newState;newState=function(){const prior=typeof S==='undefined'?null:S?.supplierDrops,inventory=(S?.inv||[]).filter(it=>it.source==='supplier'),next=previousNew.apply(this,arguments);if(prior)next.supplierDrops=structuredClone(prior);next.inv=next.inv||[];for(const it of inventory){if(next.inv.some(x=>x.source==='supplier'&&(it.dropId?x.dropId===it.dropId:x.k==='supplier'&&x.item===it.item)))continue;next.inv.push({...structuredClone(it),uid:next.uid++});}return next;};
function random(){const a=new Uint32Array(1);crypto.getRandomValues(a);return a[0]/4294967296;}
function opening(tierId,source='gift'){
 const d=state(),t=R.tiers.find(t=>t.id===tierId);
 if(!d||!t)return{ok:false,error:'Неизвестная поставка.'};
 if(source!=='gift')return{ok:false,error:'Мешки открываются за проданные стаканы.'};
 if(d.pending)return{ok:false,error:'Сначала забери предыдущий подарок.'};
 if(d.cupBalance<t.cups)return{ok:false,error:'До мешка осталось '+(t.cups-d.cupBalance)+' стаканов.'};
 return atomic(()=>{
   const item=R.pick(t,random(),random(),random(),i=>d.owned[i.id]||i.sku&&BrewCrewSupplierShop.unavailable(i.sku));
   const dropId=crypto.randomUUID(),value=R.value(item,t);
   d.cupBalance-=t.cups;
   if(item.kind==='item'){
     if(item.sku)BrewCrewSupplierShop.grant(item.sku);
     invAdd({k:'supplier',item:item.id,t:item.name,src:t.name,source:'supplier',permanent:true});
   }else{
     invAdd({k:item.kind==='cash'?'money':'xp',v:value,t:item.kind==='cash'?'Валюта поставщика':'Опыт',src:t.name,source:'supplier',dropId});
   }
   return R.award(d,item,{id:dropId,at:Date.now(),tier:t.id,free:'gift',cost:0,value,stored:true});
 });
}
function placed(id){
 const item=itemOf(id);
 return item?.sku?BrewCrewSupplierShop.placed(item.sku):Object.values(state().equipped).includes(id);
}
function equip(id,where){
 const s=state(),item=itemOf(id);
 if(item?.kind!=='item'||!s?.owned[id])return{ok:false,error:'Сначала получи этот предмет.'};
 if(item.sku)return atomic(()=>BrewCrewSupplierShop.apply(item.sku,true));
 const slot=where||item.slot;
 if(!destinations(item).includes(slot))return{ok:false,error:'Для предмета нужна подходящая поверхность.'};
 if(slot==='table'&&!TABLES[0])return{ok:false,error:'В зале пока нет стола.'};
 return atomic(()=>{
   for(const k of Object.keys(s.equipped))if(s.equipped[k]===id)s.equipped[k]=null;
   s.equipped[slot]=id;
   if(slot==='wall'&&S.skin?.lux)S.skin.lux.x_midnight=0;
   structDirty=true;
 });
}
function unequip(id){
 const item=itemOf(id);
 return atomic(()=>{
   if(item?.sku){BrewCrewSupplierShop.apply(item.sku,false);return;}
   for(const k of Object.keys(state().equipped))if(state().equipped[k]===id)state().equipped[k]=null;
   structDirty=true;
 });
}
const previousOffline=simulateOffline;simulateOffline=function(){offlineDepth++;try{return previousOffline.apply(this,arguments);}finally{offlineDepth--;}};
const previousSale=sellOne;sellOne=function(){const result=previousSale.apply(this,arguments);const cups=Number(result?.item?.need?.cups)||0;if(!result?.fail&&cups>0&&S&&!offlineDepth&&!HOOK.quiet&&!document.hidden&&window.Telegram?.WebApp?.isActive!==false&&canWrite()){R.sale(state(),Math.floor(cups));updateDock();}return result;};

IN_N.supplier='Подарки поставщика';
function sellPending(expected){
 const d=state(),row=d?.pending,item=itemOf(row?.item),tier=R.tiers.find(t=>t.id===row?.tier);
 const price=R.resale(item,tier);
 if(!row||row.id!==expected||!price||row.duplicate)return{ok:false,error:'Этот подарок нельзя продать.'};
 return atomic(()=>{
   delete d.owned[item.id];
   S.inv=S.inv.filter(it=>!(it.k==='supplier'&&it.item===item.id));
   for(const k of Object.keys(d.equipped))if(d.equipped[k]===item.id)d.equipped[k]=null;
   income(price,'supplier','Продажа подарка: '+item.name+' · '+tier.name);
   const history=d.history.find(entry=>entry.id===row.id);
   if(history)Object.assign(history,{disposition:'sold',resale:price});
   d.pending=null;structDirty=true;return{price};
 });
}
function acknowledge(){if(!state()?.pending)return{ok:true};const r=atomic(()=>{state().pending=null;});if(!r.ok)toast(r.error);return r;}
function button(label,fn,cls=''){const b=document.createElement('button');b.type='button';b.className='sup-btn '+cls;b.textContent=label;b.onclick=fn;return b;}
function node(tag,cls,text){const n=document.createElement(tag);n.className=cls||'';if(text!==undefined)n.textContent=text;return n;}
function itemOf(id){return R.rewards.find(i=>i.id===id);}
function art(id,cls=''){const im=document.createElement('img');im.className='sup-art '+cls;im.src=id==='delivery'?(currentTier==='first'?'img/supplier/bag.png':'img/supplier/bag-'+currentTier+'.png'):itemOf(id)?.image||'img/supplier/'+id+'.png';im.alt=id==='delivery'?'Мешок поставщика':itemOf(id)?.name||'';im.draggable=false;return im;}
function say(result){if(!result)return false;if(!result.ok)toast(result.error);return result.ok;}
let stopFX=null,activeRow=null,lastFocus=null;
function close(){stopFX?.();stopFX=null;activeRow=null;if(overlay){overlay.remove();overlay=null;}document.removeEventListener('keydown',escapeOverlay);lastFocus?.isConnected&&lastFocus.focus();lastFocus=null;}
function escapeOverlay(e){if(e.key==='Escape'){e.preventDefault();close();return;}if(e.key==='Tab'&&overlay){const a=[...overlay.querySelectorAll('button:not(:disabled),select')].filter(n=>n.getClientRects().length),first=a[0],last=a[a.length-1];if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}}}
function open(){if(!S)return;const focus=document.activeElement;close();lastFocus=focus;overlay=node('div','sup-overlay');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Поставки с сюрпризом');const box=node('section','sup-window'),header=node('header','sup-header'),title=node('div');title.append(node('small','','ПОСТАВЩИК'),node('h2','','Кофейный мастер'));const exit=button('×',close,'sup-close');exit.setAttribute('aria-label','Закрыть поставки');header.append(title,exit);box.append(header,node('nav','sup-tabs'),node('main','sup-body'),node('footer','sup-footer'));overlay.append(box);document.body.append(overlay);overlay.addEventListener('click',e=>{if(e.target===overlay)close();});document.addEventListener('keydown',escapeOverlay);draw();exit.focus();}
function draw(){if(!overlay)return;stopFX?.();stopFX=null;activeRow=null;const body=overlay.querySelector('.sup-body'),footer=overlay.querySelector('.sup-footer'),nav=overlay.querySelector('.sup-tabs');body.replaceChildren();footer.replaceChildren();nav.replaceChildren();body.className='sup-body';if(state().pending){nav.hidden=true;resultView(body,state().pending);return;}nav.hidden=false;
for(const [id,label]of [['delivery','Мешки'],['collection','Коллекция'],['history','История']]){const b=button(label,()=>{tab=id;draw();},tab===id?'on':'');b.setAttribute('aria-pressed',String(tab===id));nav.append(b);}if(tab==='delivery')deliveryView(body,footer);else if(tab==='collection')collectionView(body,footer);else historyView(body,footer);}
function progress(parent){
 const {cupBalance}=state(),t=R.tiers.find(t=>t.id===currentTier);
 const ready=cupBalance>=t.cups, filled=Math.min(cupBalance,t.cups);
 const box=node('section','sup-progress'),line=node('div','sup-progress-label');
 line.append(node('b','sup-balance','Всего стаканов: '+cupBalance),node('span','','Цена: '+t.cups));
 const meter=node('div','sup-meter'),fill=node('i');
 meter.setAttribute('role','progressbar');meter.setAttribute('aria-label','Стаканы на выбранный мешок');
 meter.setAttribute('aria-valuemin','0');meter.setAttribute('aria-valuemax',String(t.cups));meter.setAttribute('aria-valuenow',String(filled));
 fill.style.width=filled/t.cups*100+'%';meter.append(fill);
 const detail=ready?'После открытия останется '+(cupBalance-t.cups)+'.':'До мешка ещё '+(t.cups-cupBalance)+'.';
 box.append(line,meter,node('small','','Баланс общий для всех мешков. '+detail));
 parent.append(box);
}
function refreshOpening(b,cupBalance,t){
 b.textContent=(cupBalance>=t.cups?'Открыть за ':'Мешок за ')+t.cups+' стаканов';
 b.disabled=!canWrite()||cupBalance<t.cups;
}
function deliveryView(body,footer){
 body.classList.add('sup-home');
 const s=state(),tabs=node('div','sup-tier-list');
 for(const tier of R.tiers){
   const b=button(tier.name,()=>{currentTier=tier.id;draw();},currentTier===tier.id?'on':'');
   b.dataset.tier=tier.id;b.setAttribute('aria-pressed',String(currentTier===tier.id));tabs.append(b);
 }
 body.append(tabs);
 const t=R.tiers.find(t=>t.id===currentTier),show=node('section','sup-show');
 show.dataset.offer=t.id;
 show.append(node('div','sup-show-orbit'),art('delivery'),node('div','sup-tier-tag',t.cups+' проданных стаканов'));
 body.append(show);
 const line=node('div','sup-mini-rewards');
 const pictured={first:['cassette-cat','shop-owl','shop-hand'],hall:['terrarium','neon-moon','shop-riviera'],author:['machine','royalgrinder','shop-gallery']};
 for(const id of pictured[t.id])line.append(art(id));
 line.append(node('span','','Декор, игровые рубли и опыт'));body.append(line);progress(body);
 const open=button('',()=>{const result=opening(t.id);if(say(result))animate(result.result);});
 open.dataset.supplierBuy=t.id;refreshOpening(open,s.cupBalance,t);footer.append(open,button('Что внутри',()=>oddsView(t),'sup-link'));
}
function oddsView(t){const body=overlay.querySelector('.sup-body'),footer=overlay.querySelector('.sup-footer');body.className='sup-body sup-scroll';body.replaceChildren();footer.replaceChildren();body.append(node('h3','',t.name),node('p','sup-muted','Внутри — предметы для кофейни, валюта и опыт. Полученное сохраняется в инвентаре.'));const list=node('div','sup-probabilities');for(const id of t.pool){const i=itemOf(id);if(i.sku&&!BrewCrewSupplierShop.offered(i.sku))continue;const r=R.rarities[i.rarity],row=node('div');row.append(art(id),node('span','',i.kind==='item'?i.name:i.name+' · '+rewardAmount(i,R.value(i,t))),node('small','',r.name));row.style.setProperty('--rarity',r.color);list.append(row);}body.append(list);footer.append(button('Назад к мешку',draw));}
function rewardAmount(i,value){return i.kind==='cash'?money(value):value+' XP';}
function animate(row){activeRow=row;overlay.querySelector('.sup-tabs').hidden=true;const body=overlay.querySelector('.sup-body'),footer=overlay.querySelector('.sup-footer');body.className='sup-body sup-opening';body.replaceChildren();footer.replaceChildren();body.append(node('p','sup-eyebrow','Мешок прибыл'),node('h3','','Распаковываем подарок…'));const canvas=node('canvas','sup-fx');canvas.setAttribute('aria-label','Анимация открытия мешка');body.append(canvas);const i=itemOf(row.item),r=R.rarities[i.rarity];stopFX=BrewCrewSupplierFX.play(canvas,{bag:images['bagFrames_'+row.tier]||images.bagFrames,frames:window.BrewCrewSupplierBagVariants?.[row.tier]||window.BrewCrewSupplierBagFrames,reward:images[row.item],color:r.color,onReveal:()=>{stopFX=null;resultView(body,row,true);}});footer.append(button('Пропустить',()=>{stopFX?.();stopFX=null;resultView(body,row,true);},'sup-link'));}
function resultView(body,row,celebrate=false){
 activeRow=row;body.className='sup-body sup-result-body';body.replaceChildren();
 const footer=overlay.querySelector('.sup-footer');footer.replaceChildren();
 const i=itemOf(row.item),r=R.rarities[i.rarity],box=node('section','sup-result'+(celebrate?' celebrate':''));
 box.style.setProperty('--rarity',r.color);
 const caption=row.duplicate?'Старый повтор предмета':i.kind==='item'?'Новая вещь в инвентаре':row.stored?'Сохранено в инвентаре':'Подарок уже начислен';
 const detail=row.duplicate?'Этот предмет уже есть в коллекции.':i.kind==='item'?i.description:
   row.stored?'Награду можно применить из инвентаря.':'Награда уже начислена.';
 box.append(node('p','sup-eyebrow',caption),node('div','sup-reward-rays'),art(i.id),node('span','sup-rarity',r.name),
   node('h3','',i.kind==='item'?i.name:'+'+rewardAmount(i,row.value)),node('p','sup-muted',detail));
 body.append(box);
 footer.append(button('Забрать',()=>{if(say(acknowledge())){tab='delivery';draw();}}));
 const price=R.resale(i,R.tiers.find(t=>t.id===row.tier));
 if(price&&!row.duplicate)footer.append(button('Продать за '+money(price),()=>{
   if(say(sellPending(row.id))){toast('Подарок продан за '+money(price));tab='delivery';draw();}
 },'secondary'));
}
function collectionView(body,footer){
 body.classList.add('sup-scroll');const s=state();
 const items=R.items.filter(i=>!i.archived||s.owned[i.id]),grid=node('div','sup-grid');
 body.append(node('div','sup-collection-title',items.filter(i=>s.owned[i.id]).length+' / '+items.length+' предметов'));
 for(const i of items){
   const r=R.rarities[i.rarity],card=button('',()=>itemView(i.id),'sup-item'+(s.owned[i.id]?' owned':''));
   card.dataset.supplierItem=i.id;card.style.setProperty('--rarity',r.color);
   card.append(art(i.id),node('b','',i.name),node('small','',placed(i.id)?'Стоит в кафе':s.owned[i.id]?'В коллекции':r.name));grid.append(card);
 }
 body.append(grid);footer.append(button('Как получить',helpView,'sup-link'));
}
function destinations(i){if(i.kind!=='item')return[];if(i.slot==='wall')return['wall'];if(i.slot==='machine')return['machine'];if(i.slot==='grind')return['grind'];return ['shelf','shelf0','shelf1','shelf2','shelf3',...(['cups','sugar','napkins','plant','beans','dripper','cassette-cat','terrarium'].includes(i.id)?['table']:[])];}
const locationNames={shelf0:'Наша полка · сверху слева',shelf1:'Наша полка · сверху справа',shelf2:'Наша полка · снизу слева',shelf3:'Наша полка · снизу справа',grind:'Место кофемолки',shelf:'Полка над кофемашиной',wall:'Стена справа от полки',table:'Центр первого стола',machine:'Место кофемашины'};
function itemView(id){const i=itemOf(id),s=state(),r=R.rarities[i.rarity],body=overlay.querySelector('.sup-body'),footer=overlay.querySelector('.sup-footer');overlay.querySelector('.sup-tabs').hidden=true;body.className='sup-body sup-item-view';body.replaceChildren();footer.replaceChildren();const top=node('div','sup-item-heading');top.style.setProperty('--rarity',r.color);top.append(art(id),node('span','sup-rarity',r.name),node('h3','',i.name),node('p','sup-muted',i.description));body.append(top);
if(s.owned[id]&&!i.sku){
 const slots=destinations(i),select=node('select','sup-location');select.setAttribute('aria-label','Место предмета');
 for(const slot of slots){const option=node('option','',locationNames[slot]);option.value=slot;select.append(option);}
 select.value=Object.keys(s.equipped).find(k=>s.equipped[k]===id)||slots[0];body.append(select);
 const preview=node('canvas','sup-placement');preview.setAttribute('aria-label','Предпросмотр положения на поверхности');body.append(preview);
 const paint=()=>drawPlacement(preview,i,select.value);
 select.onchange=paint;requestAnimationFrame(paint);
 footer.append(button('Поставить сюда',()=>{if(say(equip(id,select.value))){close();openSheet(null);toast(i.name+' · '+locationNames[select.value]);}}));
}else if(s.owned[id]){
 footer.append(button('Применить',()=>{if(say(equip(id))){close();openSheet(null);}}));
}else{
 const tier=R.tiers.find(t=>t.pool.includes(id));
 if(tier)body.append(node('p','sup-muted','Встречается в мешке «'+tier.name+'» за '+tier.cups+' стаканов.'));
}
if(s.owned[id]&&placed(id))footer.append(button('Убрать из кафе',()=>{if(say(unequip(id))){tab='collection';draw();}},'secondary'));
footer.append(button('Назад в коллекцию',()=>{tab='collection';draw();},'sup-link'));}
function historyView(body,footer){
 body.classList.add('sup-scroll');const rows=state().history;
 if(!rows.length)body.append(node('p','sup-empty','Здесь появятся твои подарки.'));
 for(const row of rows){
   const i=itemOf(row.item);if(!i)continue;const card=node('article','sup-history');
   const tier=R.tiers.find(t=>t.id===row.tier);
   card.append(art(i.id),node('b','',i.kind==='item'?i.name:'+'+rewardAmount(i,row.value)),
     node('small','',new Date(row.at).toLocaleString('ru-RU')),node('span','',tier?.name||'Прежняя поставка'),
     node('small','',row.disposition==='sold'?'Продано':row.duplicate?'Повтор':i.kind==='item'?'В коллекции':row.stored&&S.inv?.some(it=>it.dropId===row.id)?'В инвентаре':'Применено'));
   body.append(card);
 }
 footer.append(button('О поставках',helpView,'sup-link'));
}
function helpView(){
 const body=overlay.querySelector('.sup-body'),footer=overlay.querySelector('.sup-footer');
 body.className='sup-body sup-scroll';body.replaceChildren();footer.replaceChildren();body.append(node('h3','','Как получать мешки'));
 for(const text of [
   'Утренний завоз стоит 60 стаканов, Барная поставка — 140, Поставка шефа — 300. Каждая продажа пополняет общий баланс, а при открытии списывается цена выбранного мешка.',
   'Засчитываются продажи, пока игра открыта и видна на экране. Продажи десертов и офлайн-продажи не учитываются.',
   'Если в выпавшей редкости уже собраны все предметы, мешок даст игровые рубли или опыт. Их можно применить в инвентаре. Баланс стаканов и коллекция сохраняются при продаже кофейни.'
 ])body.append(node('p','sup-help-card',text));
 if(lab){
   const demo=node('section','sup-demo');
   demo.append(node('h3','','Проверка в Админской'),button('Добавить 300 тестовых стаканов',()=>{if(say(grantTest())){tab='delivery';draw();}}));
   body.append(demo);
 }
 footer.append(button('Назад к мешкам',()=>{tab='delivery';draw();},'sup-link'));
}
function grantTest(){if(!lab)return{ok:false,error:'Только в Админской.'};return atomic(()=>R.sale(state(),300));}
function entry(p){
 const box=node('section','card sup-entry');box.append(art('delivery'),node('div','t','Подарки поставщика'),
   node('p','d','Мешки с декором, игровыми рублями и опытом за проданные стаканы.'),
   button('Открыть поставки',()=>{tab='delivery';open();}));p.prepend(box);
}
const oldStock=renderStock;renderStock=function(p){const result=oldStock.apply(this,arguments);entry(p);return result;};
function updateDock(){
 document.querySelectorAll('#scene>.sup-dock').forEach(n=>n.remove());
 const money=document.querySelector('#hud2 .h2money');
 if(!S||!money)return;
 let dock=document.querySelector('#hud2 .sup-dock');
 if(!dock){
   dock=button('',()=>{tab='delivery';open();},'sup-dock');
   dock.append(art('delivery'),node('span','sup-dock-count'),node('span','sup-dock-meter'));
   money.before(dock);
 }
 dock.hidden=!!sheet;
 const {cupBalance,pending}=state(),price=R.tiers[0].cups,ready=cupBalance>=price;
 dock.classList.toggle('ready',!!pending||ready);
 dock.querySelector('.sup-dock-count').textContent=cupBalance>9999?'10к+':String(cupBalance);
 dock.setAttribute('aria-label','Подарки поставщика · стаканов на балансе: '+cupBalance);
 dock.querySelector('.sup-dock-meter').style.setProperty('--progress',(pending?100:Math.min(cupBalance/price,1)*100)+'%');
 dock.title=pending?'Подарок открыт':ready?'Можно открыть мешок':'До первого мешка ещё '+(price-cupBalance)+' стаканов';
}

const supplierSheet=openSheet;openSheet=function(){const r=supplierSheet.apply(this,arguments);updateDock();return r;};
const supplierHud=renderHud;renderHud=function(){const result=supplierHud.apply(this,arguments);updateDock();return result;};
function anchor(slot){if(/^shelf[0-3]$/.test(slot)){if(shelfAnchors[slot])return shelfAnchors[slot];const i=Number(slot.slice(-1));return{x:i%2?49:22,bottom:i<2?57:76,width:10,y:1};}if(slot==='table'){const t=TABLES[0];return t?{x:t.x,bottom:t.y-6,width:9,y:t.y+10.7}:null;}const winterClock=window.BrewCrewWinterLiving?.has(S,'clock');return{ shelf:{x:100,bottom:57,width:15,y:1},wall:{x:winterClock?125:139,bottom:winterClock?66:56,width:22,y:1},machine:{x:80,bottom:105.5,width:52,y:1},grind:{x:124,bottom:105.5,width:18,y:1}}[slot];}
const imageBoxes=new WeakMap();
function imageBox(im){if(imageBoxes.has(im))return imageBoxes.get(im);const c=document.createElement('canvas');c.width=im.naturalWidth;c.height=im.naturalHeight;const g=c.getContext('2d');g.drawImage(im,0,0);const rgba=g.getImageData(0,0,c.width,c.height).data;let l=c.width,t=c.height,r=0,b=0;for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(rgba[(y*c.width+x)*4+3]>24){l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x+1);b=Math.max(b,y+1);}const box=r>l?[l,t,r-l,b-t]:[0,0,c.width,c.height];imageBoxes.set(im,box);return box;}
function spriteSize(id,width){const im=images[id],box=imageBox(im);let h=box[3]*width/box[2];const cap=id==='machine'?40:id==='royalgrinder'?32:width<=10?8.5:['tower','royalpress','cabinet'].includes(id)?18:14;if(h>cap){width*=cap/h;h=cap;}return{box,w:width,h};}
function drawSprite(id,x,bottom,width){const im=images[id];if(!im?.naturalWidth)return false;const q=spriteSize(id,width);ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(im,...q.box,x-q.w/2,bottom-q.h,q.w,q.h);ctx.restore();return true;}
function drawPlacement(canvas,item,slot){if(!canvas?.isConnected)return;const a=anchor(slot);if(!a)return;canvas.width=320;canvas.height=144;const g=canvas.getContext('2d'),wide=slot==='machine'?96:76,high=wide*.45,sx=(a.x-wide/2-OX)*scale,sy=(a.bottom-high*.8)*scale;g.fillStyle='#e8d6b7';g.fillRect(0,0,320,144);g.imageSmoothingEnabled=false;g.drawImage(cv,sx,sy,wide*scale,high*scale,0,0,320,144);const im=images[item.id],factor=320/wide,q=spriteSize(item.id,a.width),w=q.w*factor,h=q.h*factor,x=160,y=115.2;g.fillStyle='#ffe6a35c';g.fillRect(x-w/2-5,y-h-5,w+10,h+10);g.setLineDash([4,3]);g.strokeStyle='#62804d';g.lineWidth=1.5;g.strokeRect(x-w/2-5,y-h-5,w+10,h+10);g.setLineDash([]);g.drawImage(im,...q.box,x-w/2,y-h,w,h);}
function drawMachine(x,bottom){if(state()?.equipped.machine!=='machine'||!images.machine?.naturalWidth)return false;drawSprite('machine',x,bottom,52);const now=performance.now()/1000;ctx.save();for(let i=0;i<3;i++){const p=(now*.45+i*.29)%1;ctx.fillStyle='rgba(255,244,217,'+(.35*(1-p))+')';ctx.fillRect(x-11+i*10+Math.sin(now+i),bottom-46-p*10,1.5,3);}ctx.restore();return true;}
function drawGrinder(x,bottom){if(state()?.equipped.grind!=='royalgrinder'||!images.royalgrinder?.naturalWidth)return false;drawSprite('royalgrinder',x,bottom,18);return true;}
function drawShelf(x,y,w,h){
 const equipped=S?.supplierDrops?.equipped,scale=w/96;
 const slots=['shelf0','shelf1','shelf2','shelf3'];
 for(const [i,slot] of slots.entries())shelfAnchors[slot]={x:x+(i%2?68:28)*scale,bottom:y+(i<2?42:80)*scale,width:10,y:1};
 if(!images.emptyShelf?.naturalWidth||!slots.some(slot=>equipped?.[slot]))return false;
 ctx.save();ctx.imageSmoothingEnabled=false;ctx.drawImage(images.emptyShelf,x,y,w,w);ctx.restore();
 for(const slot of slots){
   const id=equipped[slot],a=shelfAnchors[slot];
   if(id)drawSprite(id,a.x,a.bottom,a.width);
 }
 return true;
}
const oldProps=sceneUpgradeProps;sceneUpgradeProps=function(st,u,items,now,r){const result=oldProps.apply(this,arguments);if(!S||S.active!=='main'||st.outdoor)return result;const e=state().equipped;for(const slot of ['shelf','wall','table']){const id=e[slot],a=anchor(slot);if(!id||!a)continue;items.push({y:a.y,f:()=>{if(slot==='shelf'){ctx.save();ctx.fillStyle='#563c29';ctx.fillRect(82,58,35,3);ctx.fillStyle='#c28d50';ctx.fillRect(81,57,37,2);ctx.fillStyle='#563c29';ctx.fillRect(86,60,2,4);ctx.fillRect(111,60,2,4);ctx.restore();}drawSprite(id,a.x,a.bottom,a.width);}});}return result;};window.sceneUpgradeProps=sceneUpgradeProps;
for(const item of R.rewards){const im=new Image();im.onload=()=>{structDirty=true;};im.src=item.image;images[item.id]=im;}
for(const [id,path]of [['delivery','bag.png'],['bagFrames','bag-frames.png'],['bagFrames_hall','bag-frames-hall.png'],['bagFrames_author','bag-frames-author.png'],['emptyShelf','empty-shelf-v5.png']]){const im=new Image();im.onload=()=>{structDirty=true;};im.src=root+path;images[id]=im;}
setInterval(()=>{
 updateDock();
 if(!overlay||state()?.pending||!overlay.querySelector('.sup-home'))return;
 const t=R.tiers.find(t=>t.id===currentTier),{cupBalance}=state();
 const b=overlay.querySelector('[data-supplier-buy]');
 if(b)refreshOpening(b,cupBalance,t);
 const old=overlay.querySelector('.sup-progress');
 if(old){const host=document.createElement('div');progress(host);old.replaceWith(host.firstChild);}
},1000);
function useReward(uid){const it=(S.inv||[]).find(it=>it.uid===uid&&it.source==='supplier'&&['money','xp'].includes(it.k));if(!it)return{ok:false,error:'Награда уже применена.'};return atomic(()=>{if(it.k==='money')income(it.v,'supplier','Инвентарь: рубли поставщика');else addXp(it.v);S.inv=S.inv.filter(x=>x.uid!==uid);});}
window.BrewCrewSupplier={sellPending,useReward,inspect(id){open();itemView(id);},drawMachine,drawGrinder,drawShelf,shop(p,cat){if(cat==='p:more')entry(p);},open,opening,placed,equip,unequip,acknowledge,...(lab?{grantTest}:{}),state,anchor,ready:()=>Object.values(images).every(i=>i.naturalWidth>0),rules:R};
})();
