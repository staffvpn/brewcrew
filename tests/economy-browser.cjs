const {acceptLegal}=require('./legal-fixture.cjs');
// Real game runtime: cash ledger, multi-shift payroll/tax, progression and offline.
const {chromium}=require('playwright'),fs=require('fs'),assert=require('assert');
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']}),p=await browser.newPage({viewport:{width:390,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.text().startsWith('CALIBRATION')||m.type()==='error')console.log(m.text().slice(0,1200));});
await p.addInitScript(()=>{localStorage.setItem('bc_age18','1');window.Telegram={WebApp:{initData:'fixture',initDataUnsafe:{user:{id:12345}},ready(){},expand(){},onEvent(){},setHeaderColor(){},setBackgroundColor(){},disableVerticalSwipes(){},enableClosingConfirmation(){},BackButton:{show(){},hide(){},onClick(){}},HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}}}};});
await p.route('**/telegram-web-app.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));await p.route('**/api/**',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({ok:true,exists:false,adminTest:false,ops:[],maint:{on:false},interiors:[],skins:[],extras:[],passes:[],lux:[],top:[]})}));
const url=process.env.BC_TEST_URL||'http://127.0.0.1:8770/';
const source=fs.readFileSync(require('path').join(__dirname,'../index.html'),'utf8'),inject=source.lastIndexOf('\n})();',source.indexOf('// Repair old staff/candidate names'));await p.route(url,r=>r.fulfill({contentType:'text/html',body:source.slice(0,inject)+'\nwindow.__placesNav={findPath,blockedAt,ownTable,RW,fitRoom,bcMigratePlaces,bcLegacyPlaces};'+source.slice(inject)}));
await p.goto(url);await p.locator('#own').fill('Экономика');await acceptLegal(p);await p.locator('#quick').click();await p.getByRole('button',{name:'Поехали',exact:true}).click();await p.waitForTimeout(700);
const result=await p.evaluate(async()=>{
 const check=(ok,m)=>{if(!ok)throw Error(m);},near=(a,b,m)=>check(Math.abs(a-b)<.01,m+': '+a+' != '+b);
 while(modals.length)closeModal();HOOK.quiet=true;HOOK.event=()=>{};HOOK.modal=()=>{};HOOK.toast=()=>{};Math.random=()=>.5;
 const fresh=()=>{S=null;S=newState('Проверка','spb');ledgerize(S);S.hours={open:8,close:20};S.gm=480;S.level=1;S.isOpen=true;S.money=100000000;S.fin.today=blankFin();S.fin.today.open=S.money;S.fin.hist=[];S.tasks=[];S.autoOrder=false;S.restock=false;S.staff=[];S.flags.noSupplierEv=true;S.pending=[];S.mods=[];skinS();return S;};
 const floorTables=()=>new Set(TABLE_SLOTS.slice(0,tableCount(room('main').upg.tables)).filter(s=>s[2]==='table').map(s=>s[3])).size;
 const reconcile=f=>near(f.open+finIn(f)-finOut(f),f.close==null?S.money:f.close,'cash reconciliation');
 // Twenty basic levels fill the original hall; every post-20 stage needs a built expansion.
 fresh();S.level=20;const u=UPG.find(u=>u.id==='tables');check(tableCount(0)===4,'base four seats');syncScene('main');check(floorTables()===2,'start exactly two floor tables');const terminalBefore=kioskPos().join(',');let paidPlaces=0;
 for(let L=1;L<=20;L++){const before=S.money,cost=upCost(u,L-1,'main'),comfort=focusMul('patience');await buyUpg(u,'main',1);paidPlaces+=cost;near(before-S.money,cost,'place cost '+L);check(room('main').upg.tables===L,'basic progression '+L);check(floorTables()<=6,'base hall overflow');check(focusMul('patience')>comfort,'comfort-only level is empty '+L);check(kioskPos().join(',')===terminalBefore,'level moved terminal');}
 check(floorTables()===6&&seatTotal('main')===20&&wallSeats('main')===3,'level 20 must give six tables and both bars');check(paidPlaces<10000000,'basic 20 levels priced as billions');const baseTables=JSON.stringify(TABLES.slice(0,6));let wallet=S.money;await buyUpg(u,'main',28);near(S.money,wallet,'unbuilt expansion charged');check(room('main').upg.tables===20,'base cap bypass');
 equip('room','wide');__placesNav.fitRoom();syncScene('main');check(room('main').upg.tables===20&&floorTables()===6,'room purchase gave unpaid place levels');await buyUpg(u,'main',28);syncScene('main');check(room('main').upg.tables===24&&floorTables()===8&&seatTotal('main')===26&&wallSeats('main')===5,'wide stages must add two tables and extend the bar');check(JSON.stringify(TABLES.slice(0,6))===baseTables,'expansion moved the six original tables');check(TABLES.slice(6,8).every(t=>t.x>240&&t.y>290&&t.y<414),'extra tables must be to the right in the middle');
 equip('room','deep');__placesNav.fitRoom();await buyUpg(u,'main',28);syncScene('main');check(room('main').upg.tables===28&&floorTables()===10&&seatTotal('main')===32&&wallSeats('main')===7,'deep stages');equip('room','std');check(expanded(),'expansion reversible');
 const nav=__placesNav,tables=bcPlacesTables();for(let i=0;i<seatTotal('main');i++){const sl=slotOf('main',i);check(sl[2]!=='out','imaginary seat');const path=nav.findPath(nav.RW()-12,H-12,sl[0],sl[1],tables,0);check(path.length>0,'unreachable place '+i+' '+JSON.stringify(sl));}
 // A new table shifts wall-seat indices; diners and dirty dishes must stay at the same physical place.
 room('main').upg.tables=8;syncScene('main');const rt0=rt('main'),oldIndex=tableCount(8),oldSlot=slotOf('main',oldIndex).slice(),diner={state:'sit',seat:oldIndex};rt0.seats[oldIndex]=diner;rt0.dirty['s'+oldIndex]=1;room('main').upg.tables=9;syncScene('main');check(diner.seat===tableCount(9),'wall diner index not remapped');check(slotOf('main',diner.seat).join(',')===oldSlot.join(','),'wall diner moved');check(rt0.dirty['s'+diner.seat]===1,'dirty dish stayed at removed index');rt0.seats[diner.seat]=null;
 // Old paid capacity migrates once, without touching cash or cosmetics.
 fresh();S.skinOwned['room:wide']=1;room('main').upg.tables=7;delete S.c.placesVersion;const moneyBeforeMigration=S.money;__placesNav.bcMigratePlaces();check(room('main').upg.tables===10&&S.c.placesVersion===2,'old wide capacity lost');near(S.money,moneyBeforeMigration,'migration charged money');__placesNav.bcMigratePlaces();check(room('main').upg.tables===10,'migration repeated');check(__placesNav.bcLegacyPlaces(18,true,true)===24,'old wall seats lost');
 // Every functional upgrade spends exactly once and preserves normal level caps.
 fresh();S.level=20;let count=0;for(const item of UPG){if(item.id==='tables')continue;room('main').upg[item.id]=0;const money=S.money,cost=upCost(item,0,'main');await buyUpg(item,'main',1);check(room('main').upg[item.id]===1,'upgrade did not apply '+item.id);near(money-S.money,cost,'upgrade price '+item.id);count++;}
 reconcile(S.fin.today);

 // Purchased levels affect the production metrics, not only the level counter.
 fresh();S.staff=[makeYou()];S.gm=720;const probes={machine:()=>stats('main').prepCap,register:()=>stats('main').orderCap,menu:()=>estCheck('main'),tables:()=>tableCount(room('main').upg.tables),showcase:()=>dessertP(room('main').upg.showcase),decor:()=>stats('main').lambda,sign:()=>stats('main').lambda,pets:()=>stats('main').lambda,storage:()=>stockCap('beans'),sink:()=>washMul('main'),ware:()=>wareCap('main')};
 for(const [key,probe] of Object.entries(probes)){room('main').upg[key]=0;const a=probe();room('main').upg[key]=1;const b=probe();check(Number.isFinite(a)&&Number.isFinite(b)&&b>a,'no actual upgrade benefit '+key);room('main').upg[key]=0;}
 const cleaner=makeStaff('Мойщица',{quirk:'none'});cleaner.room='main';cleaner.today='work';S.staff.push(cleaner);const jobTime=L=>{room('main').upg.clean=L;const pos={k:1,job:{kind:'table',key:'t0',t:100}};washerWalk('main',{mess:[],dirty:{}},cleaner,pos,.1);return 100-pos.job.t;};near(jobTime(1)/jobTime(0),1.5,'cleaning upgrade speed');
 room('main').upg.clean=8;room('main').upg.sink=5;S.dishes={main:2};const cleaning={mess:[{kind:'crumbs',x:60,y:300}],dirty:{}};cleanTick('main',cleaning,30);check(!cleaning.mess.length&&S.dishes.main<2,'robot/dishwasher threshold');
 fresh();S.level=20;await buyUpg(UPG.find(u=>u.id==='safety'),'main',20);check(room('main').upg.safety===10,'charged for useless safety levels above guard');
 fresh();S.level=20;S.money=1e12;S.rooms.push(newRoom('hall2'));layoutH2();await buyUpg(UPG.find(u=>u.id==='tables'),'hall2',20);check(room('hall2').upg.tables===0,'retired second hall cannot be upgraded');retireSecondHall();check(!room('hall2'),'retired hall remains');
 // Gross sales and separate fees sum exactly to the bank deposit.
 fresh();S.gm=600;const money=S.money,res=sellOne('main',{offline:true});check(res&&!res.fail,'sale unavailable');const f=S.fin.today;near(f.L.in.sales,res.amount,'gross sales ledger');near(f.acq,res.amount*.02,'card fee');near(S.money-money,res.amount*.98,'card net cash');reconcile(f);
 const beforeDelivery=S.money,d=sellOne('main',{delivery:true,offline:true});check(d&&!d.fail,'delivery unavailable');near(S.money-beforeDelivery,d.amount-Math.round(d.amount*.3)-15,'delivery net');near(f.L.out.comm,Math.round(d.amount*.3),'delivery commission');near(f.L.out.supply,15,'delivery packaging');reconcile(f);
 // Orders are prepaid and delivery cannot charge again.
 S.stock.beans=0;const beforeOrder=S.money;check(!orderStock('beans',1,'normal'),'stock order refused');const order=S.orders[0];near(beforeOrder-S.money,order.price,'prepayment');S.gm+=61;deliver();near(S.money,beforeOrder-order.price,'delivery double debit');
 check(!stockQty('beans')&&order.crates?.length===1,'manual order bypassed unloading');
 near(stockFree('beans'),stockCap('beans')-order.q,'unloaded stock reservation');reconcile(f);
 // Tips are a separate jar; the owner may withdraw once or give them to staff.
 Math.random=()=>.1;S.tips={jar:0,since:S.day};tipDrop(1000);near(S.tips.jar,120*(weekend938()?2:1),'tip accrual');S.tips.jar=tipJarCap()-10;tipDrop(1000);near(S.tips.jar,tipJarCap(),'tip cap');Math.random=()=>.5;S.tips={jar:1234,since:S.day};let cash=S.money;tipsTake();near(S.money-cash,1234,'tips withdrawal');check(f.L.in.tips===1234,'tips category');tipsTake();near(S.money-cash,1234,'tips replay');S.tips.jar=800;cash=S.money;tipsGive();near(S.money,cash,'staff tips entered owner wallet');check(!S.tips.jar,'tips not cleared');
 // Full 24h payroll, late hire and removal settle the same accrued minutes once.
 fresh();S.hours={open:0,close:24};S.gm=0;const person=makeStaff('Бариста',{quirk:'none',sex:'f'});person.sched='every';person.quirk='none';hire(person,'main','white');const rate=shiftPay(person)/24;check(rate>=350,'rate');advanceGameMinutes(60);near(bcPayrollEnsure().staff[person.id].accrued,rate,'first hour accrued');const second=makeStaff('Кассир',{quirk:'none',sex:'m'});second.quirk='none';second.id='second';hire(second,'main','white');const rate2=shiftPay(second)/24;advanceGameMinutes(60);removeStaff(second.id);near(S.fin.today.wages,rate2,'one hour removed employee settlement');closeDay();const h=S.fin.hist[0];near(h.wages,rate*2+rate2,'partial shift payroll');check(h.tax===0,'tax on non-sales');const settled=S.money,len=S.fin.hist.length;closeDay();near(S.money,settled,'double close');check(S.fin.hist.length===len,'double archive');reconcile({...h,close:settled});
 // End-of-day report contains its own tax, bank interest, roast and all payroll.
 fresh();S.hours={open:0,close:24};S.gm=0;const st=makeStaff('Бариста',{quirk:'none',sex:'f'});st.quirk='none';st.sched='every';hire(st,'main','white');const shift=shiftPay(st);S.fin.today.rev=3000000;income(3000000,'sales');S.fin.taxAcc=150000;S.bank29={n:'Тест',sum:100000,back:150000,due:S.day};S.roast={cond:100};window.__rel10=true;
 advanceGameMinutes(1440);const day1=S.fin.hist[0];check(day1.day===1&&S.day===2,'midnight');near(day1.wages,shift+6000,'24h payroll plus roaster');check(day1.rev===3050000,'roast sales');near(day1.tax,403350,'base tax and turnover surcharge include roaster sales');near(day1.L.out.tax,day1.tax,'tax matches ledger');near(day1.L.out.loan,100000,'principal');near(day1.L.out.interest,50000,'interest');check((S.fin.today.tax||0)===0,'tax moved to next day');reconcile({...day1,close:S.fin.today.open});near(opProfit(day1),day1.L.in.sales-finOut(day1)+day1.L.out.loan,'operating profit excludes principal only');
 // Save/reload mid-shift preserves accrual, then every day closes once offline.
 const payBefore=bcPayrollEnsure().staff[st.id];advanceGameMinutes(60);const earned=bcPayrollEnsure().staff[st.id].accrued;S=JSON.parse(snapshot());ledgerize(S);near(bcPayrollEnsure().staff[st.id].accrued,earned,'reload lost payroll');
 const beforeHist=S.fin.hist.length;const off=simulateOffline(6*3600000);check(S.fin.hist.length>beforeHist,'offline did not close shifts');check(HOOK.quiet===true,'offline lost prior quiet flag');check(new Set(S.fin.hist.map(f=>f.day)).size===S.fin.hist.length,'duplicate offline shifts');for(let i=0;i<S.fin.hist.length-1;i++)reconcile({...S.fin.hist[i+1],close:S.fin.hist[i].open});reconcile(S.fin.today);


 const offlineDays=S.fin.hist.length;
 // Two closings in a day share tax brackets and account for paid surcharges in an existing save.
 fresh();S.hours={open:0,close:24};S.gm=0;window.__rel10=false;
 const bookSale=amount=>{S.fin.today.rev+=amount;income(amount,'sales');S.fin.taxAcc+=amount*.05;};
 bookSale(2000000);closeDay();
 const first=S.fin.hist[0], firstTurnoverRent=first.why['rent|Аренда: индексация от оборота'];
 const oldLedger=S.c.shiftTax;
 S.c.shiftTax={day:oldLedger.day,revenue:oldLedger.revenue,paid:oldLedger.paid};
 S=JSON.parse(snapshot());ledgerize(S);S.isOpen=true;bookSale(2000000);
 const quoted=dailyCharges();
 near(quoted.tax+quoted.extraTax,543000-first.tax,'tax forecast uses the daily total and already paid tax');
 closeDay();
 const secondShift=S.fin.hist[0];
 near(secondShift.rent,432000-firstTurnoverRent,'only the additional indexed rent is due');
 near(secondShift.util,0,'daily utility repeated');
 near(first.tax+secondShift.tax,543000,'daily base tax and turnover surcharge');
 reconcile({...secondShift,close:S.money});
 const settledTax=S.money;closeDay();near(S.money,settledTax,'tax charged again on duplicate close');

 // Feature switch keeps the base tax and ordinary rent even on large sales.
 fresh();window.__econ2=false;bookSale(3000000);closeDay();
 near(S.fin.hist[0].tax,180000,'base tax with turnover surcharge disabled');
 check(!S.fin.hist[0].why['rent|Аренда: индексация от оборота'],'indexed rent applied with switch disabled');
 window.__econ2=true;
 // Lost ACKs cannot replay server money credits or debits, including twice in one packet.
 fresh();const startCash=S.money,credit={id:97001,op:'give',amount:10000,text:'Тест'},debit={id:97002,op:'take',amount:2000,text:'Тест'};onTrack({ok:true,ops:[credit,credit,debit]});onTrack({ok:true,ops:[credit,debit]});near(S.money,startCash+8000,'money operation replay');S=JSON.parse(snapshot());ledgerize(S);onTrack({ok:true,ops:[credit,debit]});near(S.money,startCash+8000,'money replay after reload');
 // Controlled 3m gross example at level 12; COGS is replacement stock cost, not a second cash debit.
 fresh();window.__rel10=false;S.level=12;S.hours={open:0,close:24};S.gm=0;UPG.forEach(u=>room('main').upg[u.id]=8);S.staff=[];
 for(const [i,role] of ['Бариста','Кассир','Мойщица'].entries()){const emp=makeStaff(role,{quirk:'none'});emp.id='bench'+i;emp.quirk='none';emp.sched='every';hire(emp,'main','white');}
 for(const [k,st] of Object.entries(STOCK)){if(st.perish)S.stock[k]=[{q:1e12,exp:1000}];else S.stock[k]=1e12;}
 const oldXp=addXp;addXp=()=>{};let orders=0;while(S.fin.today.rev<3000000&&orders<20000){const sale=sellOne('main',{offline:true});if(!sale||sale.fail)throw Error('benchmark unavailable');orders++;}advanceGameMinutes(1440);addXp=oldXp;
 const bench=S.fin.hist[0];console.log('CALIBRATION',JSON.stringify({level:12,upgrades:8,staff:3,orders,rev:bench.rev,replacementStock:Math.round(bench.cogs),wages:bench.wages,rent:bench.rent,utilities:bench.util,tax:bench.tax,fees:bench.acq,cashProfit:opProfit(bench),afterStock:Math.round(opProfit(bench)-bench.cogs)}));
 return{upgrades:count+1,initialTables:2,maxBaseTables:6,expandedTables:[8,10],placeLevels:28,sales:true,fees:true,supply:true,tips:true,payroll:true,tax:true,credit:true,reload:true,offlineDays};
});
// Actual page reload of an old save must run after all economy/skin hooks are installed.
const legacy=await p.evaluate(()=>{while(modals.length)closeModal();S.c.economyReloadFixture=1;S.hours={open:8,close:20};S.gm=600;delete S.c.payroll;save();const saved=JSON.parse(localStorage.getItem(KEY));saved.savedAt=Date.now()-3600000;return JSON.stringify(saved);});
await p.addInitScript(raw=>localStorage.setItem('brewcrew_max13',raw),legacy);
await p.reload();await p.waitForFunction(()=>typeof S!=='undefined'&&S&&S.c.economyReloadFixture&&S.c.payroll,{},{timeout:15000});
assert(await p.evaluate(()=>!!S&&S.day>=2&&Number.isFinite(S.money)&&S.hours.open===8&&S.hours.close===20&&S.gm>=850),'legacy local save failed to boot/catch up or preserve opening hours');
const cloud=await p.evaluate(()=>{const data=JSON.parse(snapshot());data.c.economyCloudFixture=1;data.gm=900;data.savedAt=Date.now()-1800000;return JSON.stringify(data);});
await p.addInitScript(raw=>{window.Telegram.WebApp.isVersionAtLeast=()=>true;window.Telegram.WebApp.CloudStorage={getItem(k,cb){cb(null,k==='bc3_n'?'1':null);},getItems(keys,cb){cb(null,{'bc3_0':raw});},setItem(){}};},cloud);
await p.reload();await p.waitForFunction(()=>S&&S.c.economyCloudFixture);
assert(await p.evaluate(()=>S.gm>=1025&&S.hours.open===8&&S.hours.close===20),'newer cloud source or its offline period was lost');
assert.deepEqual(errors,[]);console.log('PASS economy',result,'actual legacy-save reload and newer cloud restore');await browser.close();})().catch(e=>{console.error(e);process.exit(1)});
