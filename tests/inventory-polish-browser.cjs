const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {acceptLegal}=require('./legal-fixture.cjs');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:390,height:844}}),errors=[],requests=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));
 await p.addInitScript(()=>{window.Telegram={WebApp:{initData:'fixture',initDataUnsafe:{user:{id:929887068}},ready(){},expand(){},onEvent(){},setHeaderColor(){},setBackgroundColor(){},disableVerticalSwipes(){},enableClosingConfirmation(){},BackButton:{show(){},hide(){},onClick(){}},HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}}}};});
 await p.route('**/telegram-web-app.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
 await p.route('**/api/**',r=>r.fulfill({headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},contentType:'application/json',body:JSON.stringify({ok:true,exists:false,adminTest:true,ops:[],maint:{on:false},interiors:[],skins:[],extras:[],passes:[],lux:[],top:[]})}));
 const base=process.env.BC_TEST_URL||'http://127.0.0.1:8771/';const target=new URL(base);target.searchParams.set('lab','1');await p.goto(target.href);
 await p.locator('#own').fill('Поставки');await acceptLegal(p);await p.locator('#quick').click();await p.getByRole('button',{name:'Поехали',exact:true}).click();
 await p.waitForFunction(()=>S&&window.BrewCrewSupplier?.ready());
 await p.evaluate(()=>{while(modals.length)closeModal();openSheet(null);S.isOpen=false;S.hours={open:20,close:22};S.gm=600;});


 const seeded=await p.evaluate(()=>{const d=BrewCrewSupplier.state();d.freeUsed=true;d.owned.cups={at:1};const pass=invAdd({k:'xp',v:7,t:'Опыт пропуска',track:'p',src:'Сезонный пропуск'});BrewCrewSupplier.state();BrewCrewSupplier.state();for(const [id,name]of [['a','Чашка'],['b','Зерно'],['c','Холдер']])badgeAdd(id,name,'Значок сезона');bcBadgeChoose('a',0);bcBadgeChoose('b',1);bcBadgeChoose('c',2);S.c.supplierTickets={first:17,hall:0,author:0};renderHud();return{pass:pass.uid,items:S.inv.filter(i=>i.k==='supplier'&&i.item==='cups').length};});assert.equal(seeded.items,1);
 const winter=await p.evaluate(()=>{
   const z=szState();z.sp=50*SZ_TIER;z.claimed={f:[],p:[]};
   S.ent.passes=[{id:'review-inventory-pass',season:sezId()}];S.passSeen=['review-inventory-pass'];
   for(const [track,tiers] of [['f',[1,5,9,50]],['p',[2,22,25,30,44,48,50]]]){
     for(const tier of tiers){const error=szClaim(track,tier,true);if(error)throw Error(error);}
   }
   const money=S.money;
   openSheet('hall','inv');
   return {money,claimed:JSON.stringify(z.claimed)};
 });
 await p.locator('.bc-inventory').waitFor();
 assert.equal(await p.locator('[data-inventory-tab="all"]').count(),0);
 const rewards=p.locator('[data-inventory-section="rewards"]');
 assert(await rewards.isVisible());
 assert.match(await p.locator('[data-inventory-uid="'+seeded.pass+'"]').innerText(),/Сезонный пропуск/);
 assert(await rewards.locator('[data-winter-reward="cocoa"]').isVisible());
 assert(await rewards.locator('[data-winter-applied="money"]').isVisible());
 await p.locator('[data-inventory-tab="items"]').click();
 const items=p.locator('[data-inventory-section="items"]');
 assert(await items.isVisible());assert(!await rewards.isVisible());
 assert.equal(await items.locator('[data-supplier-inventory="cups"]').count(),1);
 for(const id of ['tree','husky','clock','int_winter_grand'])assert(await items.locator('[data-winter-reward="'+id+'"]').isVisible());
 await items.locator('[data-winter-reward="int_winter_grand"]').getByRole('button',{name:'Применить'}).click();
 assert.equal(await p.evaluate(()=>interiorOf('main')),'int_winter_grand');
 const style=items.locator('[data-winter-reward="int_winter_grand"]');
 await style.getByRole('button',{name:'Убрать',exact:true}).click();
 assert.equal(await p.evaluate(()=>interiorOf('main')),null);
 await style.getByRole('button',{name:'Применить',exact:true}).click();
 const winterItem=key=>items.locator('[data-winter-reward="'+key+'"]');
 const ice=winterItem('icemachine');
 assert.match(await ice.innerText(),/50-я ступень/);
 assert.match(await style.innerText(),/48-я ступень/);
 const effects=await p.evaluate(()=>{
   const live=BrewCrewWinterLiving,pose=live.pose;
   live.pose=function(ctx,key,...args){
     const painted=pose.call(this,ctx,key,...args);
     if(ctx.canvas.id==='cv'&&key==='ice-machine'&&painted)window.iceMachinePainted=true;
     return painted;
   };
   window.testBarista=makeStaff('Бариста',{sex:'f'});testBarista.room='main';
   return {check:modMul('check'),speed:staffSpeed(testBarista)};
 });
 await ice.getByRole('button',{name:'Поставить',exact:true}).click();
 await p.waitForFunction(()=>window.iceMachinePainted);
 const equippedEffects=await p.evaluate(()=>({check:modMul('check'),speed:staffSpeed(testBarista)}));
 assert(Math.abs(equippedEffects.check/effects.check-1.05)<1e-8);
 assert(Math.abs(equippedEffects.speed/effects.speed-1.10)<1e-8);
 await ice.getByRole('button',{name:'Убрать',exact:true}).evaluate(button=>{while(modals.length)closeModal();button.click();});
 assert.equal(await p.evaluate(()=>BrewCrewWinterLiving.iceMachinePlaced(S)),false);
 await p.evaluate(()=>{
   S.szStyles.push('int_lux_palace');
   setInteriorStyle('int_lux_palace','main');
   const draw=CanvasRenderingContext2D.prototype.drawImage;
   CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
     if(this.canvas.id==='cv'&&image.src?.endsWith('/img/interiors/winter_machine.png'))window.palaceMachinePainted=true;
     return draw.call(this,image,...args);
   };
 });
 await p.waitForFunction(()=>window.palaceMachinePainted&&interiorOf('main')==='int_lux_palace');
 await p.evaluate(()=>setInteriorStyle('int_winter_grand','main'));
 await winterItem('tree').getByRole('button',{name:'Убрать',exact:true}).click();
 assert.equal(await p.evaluate(()=>BrewCrewWinterLiving.has(S,'tree')),false);
 await winterItem('lights').getByRole('button',{name:'Поставить',exact:true}).click();
 assert.deepEqual(await p.evaluate(()=>['tree','lights'].map(k=>BrewCrewWinterLiving.has(S,k))),[true,true]);
 await p.evaluate(()=>{
   window.originalRegisterSignLevel=room('main').upg.sign;
   room('main').upg.sign=0;
   const live=BrewCrewWinterLiving,drawSign=live.drawSign;
   live.drawSign=function(ctx,state,now){
     const drawn=drawSign(ctx,state,now);
     if(ctx.canvas.id==='cv')window.drawnWinterSign=drawn?state.w26.sign:null;
     return drawn;
   };
 });
 await p.waitForFunction(()=>window.drawnWinterSign==='signDrift');
 await winterItem('signIce').getByRole('button',{name:'Поставить',exact:true}).click();
 await p.waitForFunction(()=>window.drawnWinterSign==='signIce');
 await winterItem('signIce').getByRole('button',{name:'Убрать',exact:true}).click();
 await p.waitForFunction(()=>window.drawnWinterSign===null&&S.w26.sign===null);
 await winterItem('signDrift').getByRole('button',{name:'Поставить',exact:true}).click();
 await p.waitForFunction(()=>window.drawnWinterSign==='signDrift');
 await p.evaluate(()=>{room('main').upg.sign=window.originalRegisterSignLevel;});
 await p.evaluate(()=>{while(modals.length)closeModal();});
 const husky=winterItem('husky');
 await husky.getByRole('button',{name:'Убрать',exact:true}).click();
 assert.deepEqual(await p.evaluate(()=>({owned:!!S.w26.own.husky,placed:BrewCrewWinterLiving.has(S,'husky')})),{owned:true,placed:false});
 if(process.env.BC_TEST_CAPTURE_DIR){
   await items.locator('[data-winter-reward="husky"]').scrollIntoViewIfNeeded();
   await p.screenshot({path:process.env.BC_TEST_CAPTURE_DIR+'/winter-items.png',style:'.toast{visibility:hidden!important}'});
 }
 assert.deepEqual(await p.evaluate(()=>({money:S.money,claimed:JSON.stringify(S.sz.claimed)})),winter);
 await p.locator('[data-inventory-tab="badges"]').click();
 assert.equal(await p.locator('.bc-inv-slot-grid, .badge15, .bc-badge-slots').count(),0);
 const badgeB=p.locator('[data-inventory-badge="b"]');
 await badgeB.getByRole('button',{name:'Переставить'}).click();
 await badgeB.getByRole('button',{name:/Место 1/}).click();
 assert.deepEqual(await p.evaluate(()=>bcBadgeSlots()),['b','a','c']);
 const badgeC=p.locator('[data-inventory-badge="c"]');
 await badgeC.getByRole('button',{name:'Переставить'}).click();
 await badgeC.getByRole('button',{name:'Снять',exact:true}).click();
 assert.deepEqual(await p.evaluate(()=>bcBadgeSlots()),['b','a',null]);
 await p.screenshot({path:(process.env.BC_TEST_CAPTURE_DIR||'/tmp')+'/bc-inv4-badges.png',style:'.toast{visibility:hidden!important}'});
 await p.evaluate(()=>{openSheet(null);BrewCrewSupplier.grantTest();window.__nativeRng=crypto.getRandomValues.bind(crypto);let n=0;const values=[0,0,.75];crypto.getRandomValues=a=>{a[0]=Math.floor(values[n++%3]*4294967296);return a;};});
 const beforeCash=await p.evaluate(()=>S.money),cash=await p.evaluate(()=>BrewCrewSupplier.opening('first'));assert(cash.ok);assert.equal(cash.result.kind,'cash');assert.equal(await p.evaluate(()=>S.money),beforeCash-25000);assert.equal(await p.evaluate(id=>S.inv.filter(i=>i.dropId===id).length,cash.result.id),1);await p.evaluate(()=>{BrewCrewSupplier.acknowledge();crypto.getRandomValues=window.__nativeRng;save();});
 await p.reload();await p.waitForFunction(()=>S&&BrewCrewSupplier?.ready());
 await p.evaluate(()=>{while(modals.length)closeModal();openSheet('hall','inv');});
 assert(await p.locator('[data-winter-applied="money"]').isVisible());
 await p.locator('[data-inventory-tab="items"]').click();
 assert(await husky.isVisible());
 await husky.getByRole('button',{name:'Поставить',exact:true}).click();
 assert.equal(await p.evaluate(()=>BrewCrewWinterLiving.has(S,'husky')),true);
 assert(await ice.getByRole('button',{name:'Поставить',exact:true}).isVisible());
 await p.locator('[data-inventory-tab="rewards"]').click();
 assert.equal(await p.evaluate(()=>S.money),beforeCash-25000);assert.equal(await p.evaluate(id=>S.inv.filter(i=>i.dropId===id).length,cash.result.id),1);
 const failed=await p.evaluate(id=>{const it=S.inv.find(i=>i.dropId===id),n=S.money,old=BrewCrewSaves.writeLocal;BrewCrewSaves.writeLocal=()=>false;const result=BrewCrewSupplier.useReward(it.uid);BrewCrewSaves.writeLocal=old;return{ok:result.ok,money:S.money===n,present:S.inv.some(i=>i.dropId===id)};},cash.result.id);assert.deepEqual(failed,{ok:false,money:true,present:true});
 await p.evaluate(()=>{while(modals.length)closeModal();openSheet('hall','inv');});await p.locator('[data-inventory-tab="rewards"]').click();const uid=await p.evaluate(id=>S.inv.find(i=>i.dropId===id).uid,cash.result.id);await p.locator('[data-inventory-uid="'+uid+'"]').getByRole('button',{name:'Применить',exact:true}).click();assert.equal(await p.evaluate(()=>S.money),beforeCash-25000+2000);assert.equal(await p.evaluate(id=>S.inv.filter(i=>i.dropId===id).length,cash.result.id),0);assert.equal(await p.evaluate(uid=>BrewCrewSupplier.useReward(uid).ok,uid),false);
 const xp=await p.evaluate(()=>{window.__nativeRng=crypto.getRandomValues.bind(crypto);let n=0;crypto.getRandomValues=a=>{a[0]=Math.floor([0,0,.95][n++%3]*4294967296);return a;};S.xp=xpNeed()-5;const level=S.level,r=BrewCrewSupplier.opening('first');BrewCrewSupplier.acknowledge();crypto.getRandomValues=window.__nativeRng;return{result:r.result,level,after:S.level};});assert.equal(xp.result.kind,'xp');assert.equal(xp.after,xp.level);
 await p.evaluate(()=>openSheet('hall','inv'));const xpUid=await p.evaluate(id=>S.inv.find(i=>i.dropId===id).uid,xp.result.id);await p.locator('[data-inventory-uid="'+xpUid+'"]').getByRole('button',{name:'Применить',exact:true}).click();assert.equal(await p.evaluate(()=>S.level),xp.level+1);await p.evaluate(()=>{while(modals.length)closeModal();openSheet(null);S.isOpen=true;S.hours={open:0,close:24};renderHud();});
 for(const size of [{width:320,height:568},{width:390,height:844}]){await p.setViewportSize(size);await p.evaluate(()=>renderHud());const header=await p.evaluate(()=>{const row=document.querySelector('#hud2 .h11'),time=row.querySelector('.h2time').getBoundingClientRect(),rating=row.querySelector('.h2c').getBoundingClientRect(),bag=row.querySelector('.sup-dock');return{fits:row.scrollWidth<=row.clientWidth+1,gap:rating.left-time.right,beforeMoney:bag.nextElementSibling.classList.contains('h2money'),count:bag.querySelector('.sup-dock-count').textContent};});assert(header.fits&&header.gap<=8&&header.beforeMoney);assert.equal(header.count,'17');}
 await p.evaluate(()=>{const st=makeStaff('Бариста',{sex:'f'});st.today='work';st.room='main';S.staff.push(st);window.__staffUid=st.id;queueModal({kind:'staff',sid:st.id},true);});await p.waitForTimeout(550);assert.equal(await p.locator('#bc-discipline').count(),0);assert.equal(await p.locator('.bc-discipline-overlay').count(),0);assert.equal(await p.locator('.bc-staff-toolbar .bc-staff-punish').count(),0);assert.equal(await p.locator('.bc-staff-content .acts button').filter({hasText:/^Дать пиздюлей/}).count(),1);
 for(const size of [{width:320,height:568},{width:390,height:844}]){await p.setViewportSize(size);const close=p.locator('.bc-staff-close'),top=await close.boundingBox(),left=await p.locator('.bc-staff-punish').boundingBox();assert(top&&top.y>=0&&top.y+top.height<size.height);assert(left.x<top.x);await p.locator('.bc-staff-content').evaluate(n=>n.scrollTop=n.scrollHeight);const after=await close.boundingBox();assert(Math.abs(after.y-top.y)<1);}
 await p.screenshot({path:'/tmp/bc-inv4-staff.png'});await p.locator('.bc-staff-close').click();assert.equal(await p.locator('.bc-staff-compact').count(),0);await p.evaluate(()=>openSheet('hall','inv'));await p.waitForTimeout(450);await p.screenshot({path:'/tmp/bc-inv4-all.png'});
 const carry=await p.evaluate(()=>{const next=newState('Продажа','spb');return{item:next.inv.filter(i=>i.k==='supplier'&&i.item==='cups').length,credits:next.c.supplierTickets.first};});assert.deepEqual(carry,{item:1,credits:17});assert.deepEqual(errors,[]);await b.close();console.log('PASS inventory: claimed winter rewards, separate categories and compact badge placement, unified supplier/pass inventory, no duplicate migration, deferred cash/XP with exact-once use and rollback, persisted certificates, badge swaps/removal next to badges, compact staff card with original action and fixed close, grouped HUD/counts at 320/390px, cafe-sale carry.');
})().catch(e=>{console.error(e);process.exit(1);});
