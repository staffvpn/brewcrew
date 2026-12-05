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


 await p.waitForSelector('#hud2 .sup-dock');assert.equal(await p.locator('#scene .sup-dock').count(),0);for(const size of [{width:320,height:568},{width:390,height:844}]){await p.setViewportSize(size);await p.evaluate(()=>renderHud());const hud=await p.locator('#hud2').evaluate(e=>({fits:e.scrollWidth<=e.clientWidth+1,bag:!!e.querySelector('.sup-dock'),before:e.querySelector('.sup-dock')?.nextElementSibling?.classList.contains('h2money')}));assert.deepEqual(hud,{fits:true,bag:true,before:true});}
 await p.evaluate(()=>openSheet('hall','team'));assert(await p.locator('.sup-dock').isHidden());await p.evaluate(()=>openSheet(null));assert(await p.locator('.sup-dock').isVisible());
 await p.evaluate(()=>{S.c.supplierTickets={author:17};BrewCrewSupplier.open();});
 await p.locator('[data-tier="author"]').click();
 assert((await p.locator('.sup-show>.sup-art').getAttribute('src')).endsWith('bag-author.png'));
 assert.equal(await p.evaluate(()=>BrewCrewSupplierBagVariants.author.frames.length),8);
 assert(await p.locator('[data-supplier-buy="author"]').isDisabled());
 assert.equal(await p.evaluate(()=>BrewCrewSupplier.opening('author','admin').ok),false);
 await p.evaluate(()=>{BrewCrewSupplier.state().owned.lamp={at:1};BrewCrewSupplier.open();});
 await p.getByRole('button',{name:'Коллекция',exact:true}).click();assert.equal(await p.locator('[data-supplier-item]').count(),13);assert.equal(await p.locator('[data-supplier-item="royalgrinder"]').count(),1);
 await p.evaluate(()=>{const s=BrewCrewSupplier.state();s.owned.lamp={at:1};s.owned.royalgrinder={at:1};BrewCrewSupplier.equip('lamp','shelf0');BrewCrewSupplier.equip('royalgrinder','grind');});await p.locator('[data-supplier-item="lamp"]').click();assert.equal(await p.locator('.sup-location option').count(),5);await p.locator('.sup-location').selectOption('shelf1');await p.getByRole('button',{name:'Поставить сюда',exact:true}).click();assert.equal(await p.evaluate(()=>BrewCrewSupplier.state().equipped.shelf1),'lamp');
 assert.equal(await p.locator('#bc-discipline').count(),0);
 await p.evaluate(()=>{window.__shopCat='lux';openSheet('hall','shop');});assert.equal(await p.locator('[data-luxury]').count(),3);assert.equal(await p.locator('[data-shop-group="lux"] img[src="img/ui/star.svg"]').count(),1);
 for(const id of ['x_orbit','x_crystal','x_midnight']){
   const control=p.locator('[data-luxury="'+id+'"]').getByRole('button',{name:'Поставить для теста',exact:true});
   await control.evaluate(button=>{while(modals.length)closeModal();button.click();});
   assert.equal(await p.evaluate(sku=>S.skin.lux[sku],id),1);
 }await p.evaluate(()=>{openSheet(null);renderHud();});await p.waitForTimeout(800);await p.screenshot({path:'/tmp/bc-sup3-room.png'});
 await p.evaluate(()=>{window.__shopCat='bstool';openSheet('hall','shop');});assert.equal(await p.locator('[data-shop-group="furniture"]').count(),1);assert.equal(await p.locator('[data-shop-cat="bstool"]').count(),1);assert.equal(await p.locator('[data-shop-cat]').count(),9);await p.screenshot({path:'/tmp/bc-sup3-furniture.png'});
 await p.reload();await p.waitForFunction(()=>S&&BrewCrewSupplier?.ready());assert.equal(await p.evaluate(()=>S.c.supplierTickets.author),17);assert.equal(await p.evaluate(()=>BrewCrewSupplier.state().equipped.grind),'royalgrinder');assert.deepEqual(errors,[]);await b.close();console.log('PASS supplier v3: HUD location and section visibility, 320px layout, legacy credits cannot bypass cup sales, active and previously held items, ordinary shelf placement, grinder skin, permanent discipline access, 3 priced luxury items and custom star, 9 furniture categories, reload.');
})().catch(e=>{console.error(e);process.exit(1);});
