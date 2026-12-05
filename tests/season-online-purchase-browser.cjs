const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const { acceptLegal } = require('./legal-fixture.cjs');

async function check(browser) {
  const page = await browser.newPage({ignoreHTTPSErrors:true,viewport:{width:390,height:844}});
  const errors = [], invoices = [];
  let passes = [];
  page.on('pageerror',error=>errors.push(error.message));
  try {
    await page.clock.setFixedTime(new Date('2026-12-10T12:00:00+03:00'));
    await page.addInitScript(()=>{
      window.Telegram={WebApp:{initData:'fixture',initDataUnsafe:{user:{id:12345}},
        openInvoice(link,callback){window.purchaseCallback=callback;},
        ready(){},expand(){},onEvent(){},setHeaderColor(){},setBackgroundColor(){},disableVerticalSwipes(){},enableClosingConfirmation(){},
        BackButton:{show(){},hide(){},onClick(){}},HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}}
      }};
    });
    await page.route('**/telegram-web-app.js*',route=>route.fulfill({contentType:'text/javascript',body:''}));
    await page.route('**/api/**',route=>{
      const isInvoice=new URL(route.request().url()).pathname==='/api/invoice';
      if(isInvoice)invoices.push(route.request().postDataJSON());
      return route.fulfill({contentType:'application/json',body:JSON.stringify(isInvoice?
        {ok:true,link:'https://t.me/fixture-pass'}:
        {ok:true,exists:false,adminTest:false,ops:[],maint:{on:false},interiors:[],skins:[],passes,frames:[],extras:[],lux:[],top:[]})});
    });
    await page.goto(process.env.BC_TEST_URL||'http://127.0.0.1:8797/');
    await page.locator('#own').fill('Зимний тест');
    await acceptLegal(page);
    await page.locator('#quick').click();
    await page.getByRole('button',{name:'Поехали',exact:true}).click();
    await page.waitForFunction(()=>S&&BrewCrewSaves.canWrite());

    {
      const probe=await page.evaluate(()=>{
        while(modals.length)closeModal();
        S.gm=600;S.hours={open:0,close:24};S.isOpen=true;
        const stockUp=()=>{for(const [id,def] of Object.entries(STOCK))S.stock[id]=def.perish?[{q:100000,exp:S.day+30}]:100000;};
        stockUp();
        const z=szState();Object.assign(z,{sp:2*SZ_TIER,acc:39,login:null,dDay:S.day,dG:0,dR:0});
        const checkpoint=()=>[z.sp,z.acc,z.login,z.dDay,z.dG,z.dR];
        const before=checkpoint();
        const advance=advanceGameMinutes;
        let offlineDrinks=0;
        advanceGameMinutes=function(...args){
          const result=advance.apply(this,args);
          if(!sellOne('main',{delivery:true}).fail)offlineDrinks++;
          return result;
        };
        try{simulateOffline(180000);}finally{advanceGameMinutes=advance;}
        if(!offlineDrinks)throw Error('Offline fixture did not sell drinks');
        const after=checkpoint();
        stockUp();
        const trySale=()=>{const r=sellOne('main',{delivery:true});if(r.fail)throw Error('Fixture sale failed');szAdd(20,'tasks');};
        Object.defineProperty(document,'hidden',{value:true,configurable:true});
        try{trySale();}finally{delete document.hidden;}
        Telegram.WebApp.isActive=false;
        try{trySale();}finally{delete Telegram.WebApp.isActive;}
        Object.defineProperty(navigator,'onLine',{value:false,configurable:true});
        try{trySale();}finally{delete navigator.onLine;}
        const background=checkpoint();
        const sold=sellOne('main',{delivery:true});
        if(sold.fail)throw Error('Online sale failed');
        const online=checkpoint();S.isOpen=false;
        return {before,after,background,online};
      });
      assert.deepEqual(probe.after,probe.before);
      assert.deepEqual(probe.background,probe.before);
      assert.equal(probe.online[0],probe.before[0]+1);
      assert.equal(probe.online[1],0);
    }

    await page.evaluate(()=>{
      while(modals.length)closeModal();
      S.isOpen=false;
      const z=szState();z.sp=2*SZ_TIER;z.claimed={f:[],p:[]};
      openSheet('hall','season');
    });
    await page.getByRole('button',{name:'Перейти в магазин',exact:true}).click();
    assert.equal(await page.locator('[data-bc-sku="pass15"],[data-bc-sku="pass_boost15"]').count(),0);
    async function buy(item,price,previousOwnership){
      const card=page.locator('[data-bc-sku="'+item+'"]');
      assert.match(await card.innerText(),new RegExp(String(price)));
      await card.getByRole('button',{name:'Купить',exact:true}).click();
      const checkout=page.getByRole('button',{name:new RegExp('Купить за.*'+price)});
      await page.waitForFunction(()=>performance.now()-MODAL_AT>=450);
      await checkout.click();
      await page.waitForFunction(()=>typeof purchaseCallback==='function');
      assert.equal(invoices.at(-1).item,item);
      assert.equal(invoices.at(-1).shopVersion,2);
      assert.equal(await page.evaluate(()=>passOwned()),previousOwnership);
    }
    await buy('pass',499,false);
    passes=[{id:'paid-pass',season:'2026-12',plus:0}];
    await page.evaluate(()=>{purchaseCallback('paid');delete window.purchaseCallback;});
    await page.waitForFunction(()=>passOwned()&&szState().claimed.p.length===2);
    await page.evaluate(()=>{while(modals.length)closeModal();openShop('pass');});
    assert.equal(await page.locator('[data-bc-sku="pass_boost15"] .gift').count(),0);
    await buy('pass_boost15',500,true);
    passes.push({id:'boost15:2026-12',season:'2026-12',plus:15,upgrade:true});
    await page.evaluate(()=>purchaseCallback('paid'));
    await page.waitForFunction(()=>szState().claimed.p.length===17);
    assert.deepEqual(await page.evaluate(()=>[sezId(),szState().sp,szState().claimed.p.length]),['2026-12',17*160,17]);
    await page.reload();
    await page.waitForFunction(()=>S&&passOwned()&&BrewCrewSaves.canWrite());
    assert.deepEqual(await page.evaluate(()=>[szState().sp,szState().claimed.p.length]),[17*160,17]);
    assert.equal(invoices.length,2);
    assert.deepEqual(errors,[]);
  } finally {await page.close();}
}

(async()=>{
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
  try {await check(browser);}
  finally {await browser.close();}
  console.log('PASS season: offline and background sales excluded; online progress, pass followed by separate paid upgrade, additional tiers and reload.');
})().catch(error=>{console.error(error);process.exit(1);});
