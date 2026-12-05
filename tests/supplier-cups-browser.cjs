const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {acceptLegal}=require('./legal-fixture.cjs');
(async()=>{
 const original=process.env.BC_TEST_ORIGINAL==='1';
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:390,height:844}}),errors=[],requests=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));
 await p.addInitScript(()=>{window.Telegram={WebApp:{initData:'fixture',initDataUnsafe:{user:{id:929887068}},ready(){},expand(){},onEvent(){},setHeaderColor(){},setBackgroundColor(){},disableVerticalSwipes(){},enableClosingConfirmation(){},BackButton:{show(){},hide(){},onClick(){}},HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}}}};});
 await p.route('**/telegram-web-app.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
 await p.route('**/api/**',r=>r.fulfill({headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},contentType:'application/json',body:JSON.stringify({ok:true,exists:false,adminTest:!original,ops:[],maint:{on:false},interiors:[],skins:[],extras:[],passes:[],lux:[],top:[]})}));
 const base=process.env.BC_TEST_URL||'http://127.0.0.1:8771/';const target=new URL(base);if(!original)target.searchParams.set('lab','1');await p.goto(target.href);
 await p.locator('#own').fill('Поставки');await acceptLegal(p);await p.locator('#quick').click();await p.getByRole('button',{name:'Поехали',exact:true}).click();
 await p.waitForFunction(()=>S&&window.BrewCrewSupplier?.ready());
 await p.evaluate(()=>{while(modals.length)closeModal();openSheet(null);S.isOpen=false;S.hours={open:20,close:22};S.gm=600;});
 if(original){
   const live=await p.evaluate(()=>({
     lab:!!window.BrewCrewLab,grant:typeof BrewCrewSupplier.grantTest,
     season:sezId(Date.parse('2026-12-05T12:00:00+03:00')),
     final:W26N.reward('p',50).w,story:EV.ok1?.t,guests:bcAlternativeGuestSprites.size
   }));
   assert.deepEqual(live,{lab:false,grant:'undefined',season:'2026-12',final:'icemachine',story:'Окно напротив',guests:3});
   await p.evaluate(()=>{BrewCrewSupplier.open();});
   await p.getByRole('button',{name:'История',exact:true}).click();
   await p.getByRole('button',{name:'О поставках',exact:true}).click();
   assert.equal(await p.locator('.sup-demo').count(),0);
   await p.getByRole('button',{name:'Назад к мешкам',exact:true}).click();
   await p.getByRole('button',{name:'Закрыть поставки',exact:true}).click();
   await p.evaluate(()=>openSheet('hall','inv'));
   assert.equal(await p.locator('[data-inventory-tab]').count(),3);
   await p.evaluate(()=>openSheet(null));
 }



 await p.evaluate(()=>{const d=BrewCrewSupplier.state();S.isOpen=false;S.level=30;S.money=50000000;S.staff=S.staff.filter(s=>s.isYou);S.staff[0].mood=100;S.staff[0].fatigue=0;S.staff[0].pat=100;Object.assign(d,BrewCrewSupplier.rules.fresh());d.seconds=21*3600;d.testExpansion=true;d.freeUsed=true;const sale=()=>{for(const[k,v]of Object.entries(STOCK))S.stock[k]=v.perish?[{q:1000000,exp:S.day+100}]:1000000;const r=sellOne('main');if(r.fail||!r.item.need.cups)throw Error('Cup was not sold');};
 for(let i=0;i<59;i++)sale();
 taskProg('sell',200,'espresso');
 if(d.cupBalance!==59||BrewCrewSupplier.opening('first').ok)throw Error('A task or insufficient balance allowed a bag');
 sale();BrewCrewSupplier.open();
 window.sellSupplierTestCup=sale;
 });
 const checkMeters=async(balance)=>{
   for(const [id,goal]of [['first',60],['hall',140],['author',300]]){
     await p.locator('[data-tier="'+id+'"]').click();
     const progress=p.locator('.sup-progress [role="progressbar"]');
     assert.equal(await progress.getAttribute('aria-valuemax'),String(goal));
     assert.equal(await progress.getAttribute('aria-valuenow'),String(Math.min(goal,balance)));
     assert.equal(await p.locator('.sup-balance').innerText(),'Всего стаканов: '+balance);
     assert.equal(await p.locator('[data-supplier-buy="'+id+'"]').isEnabled(),balance>=goal);
   }
 };
 await checkMeters(60);
 await p.locator('[data-tier="first"]').click();
 const before=await p.evaluate(()=>S.money);
 await p.getByRole('button',{name:'Открыть за 60 стаканов',exact:true}).click();
 await p.getByRole('button',{name:'Пропустить',exact:true}).click();
 await p.getByRole('button',{name:'Забрать',exact:true}).click();
 assert.equal(await p.evaluate(()=>S.money),before);
 await checkMeters(0);
 const balance=await p.evaluate(()=>{
   const d=BrewCrewSupplier.state(),sale=window.sellSupplierTestCup;
   for(let i=0;i<80;i++)sale();
   if(d.cupBalance!==80||BrewCrewSupplier.opening('hall').ok)throw Error('The 60 cups still count toward the 140 bag');
   for(let i=0;i<60;i++)sale();
   if(!BrewCrewSupplier.opening('hall').ok||d.cupBalance!==0)throw Error('140 cup price was not deducted');
   BrewCrewSupplier.acknowledge();
   for(let i=0;i<325;i++)sale();
   if(!BrewCrewSupplier.opening('author').ok||d.cupBalance!==25)throw Error('300 cup price did not preserve excess');
   BrewCrewSupplier.acknowledge();
   HOOK.quiet=true;try{sale();}finally{HOOK.quiet=false;}
   Object.defineProperty(document,'hidden',{configurable:true,value:true});try{sale();}finally{delete document.hidden;}
   Telegram.WebApp.isActive=false;try{sale();}finally{delete Telegram.WebApp.isActive;}
   S.isOpen=true;simulateOffline(180000);S.isOpen=false;
   if(d.cupBalance!==25)throw Error('Inactive or offline sale credited cups');
   if(newState('Новая кофейня').supplierDrops.cupBalance!==25)throw Error('Cafe sale lost progress');
   S.c.cupsProbe=1;save();return d.cupBalance;
 });
 await p.reload();await p.waitForFunction(()=>S?.c.cupsProbe&&window.BrewCrewSupplier?.ready());
 assert.equal(await p.evaluate(()=>BrewCrewSupplier.state().cupBalance),balance);
 await p.evaluate(()=>{while(modals.length)closeModal();openSheet(null);BrewCrewSupplier.open();});
 await checkMeters(25);
 await p.screenshot({path:'/tmp/bc-supplier-cup-goals.png'});
 assert.deepEqual(errors,[]);await b.close();
 console.log('PASS supplier cup goals: actual sales, shared balance across 60/140/300 bags, excess preserved, inactive sales excluded, cafe sale and reload retained.');
})().catch(e=>{console.error(e);process.exit(1);});
