const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {acceptLegal}=require('./legal-fixture.cjs');

(async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.addInitScript(()=>{
      window.Telegram={WebApp:{initData:'fixture',initDataUnsafe:{user:{id:12345}},
        ready(){},expand(){},onEvent(){},setHeaderColor(){},setBackgroundColor(){},
        disableVerticalSwipes(){},enableClosingConfirmation(){},BackButton:{show(){},hide(){},onClick(){}},
        HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}}}};
    });
    const base=process.env.BC_TEST_URL||'http://127.0.0.1:8770/';
    await page.route('**/*',r=>new URL(r.request().url()).origin===new URL(base).origin?
      r.continue():r.fulfill({body:''}));
    await page.route('**/api/**',r=>r.fulfill({json:{ok:true,exists:false,adminTest:false,ops:[],
      maint:{on:false},interiors:[],skins:[],extras:[],passes:[],lux:[],top:[]}}));
    await page.goto(base);
    await page.locator('#own').fill('Кофе и нервы');
    await acceptLegal(page);
    await page.locator('#quick').click();
    await page.getByRole('button',{name:'Поехали',exact:true}).click();
    await page.waitForFunction(()=>S&&window.BrewCrewStaffSkins?.ready());
    await page.evaluate(()=>{
      while(modals.length)closeModal();
      openSheet(null);
      Object.assign(S,{money:900000,day:4,gm:900,orders:[],isOpen:false,closedUntil:absNow()+500,autoSupply:false});
      S.stock.cups=0;S.stock.milk=[];S.stock.beans=0;S.flags.noSupplierEv=1;
      for(const [k,n] of [['milk',3],['beans',6],['cups',9]]){
        const err=orderStock(k,n,'normal');if(err)throw Error(err);
      }
      S.gm+=61;deliver();deliver();
    });
    page.setDefaultTimeout(5200);
    const yard=page.locator('.dock-yard');
    const crates=page.locator('.dock-box');
    const top=page.locator('button.dock-box');
    const door=page.locator('.dock-door');
    const idle=async()=>{
      await yard.waitFor();
      await page.waitForFunction(()=>performance.now()-MODAL_AT>480);
    };
    await idle();
    if(process.env.BC_PREVIEW)await page.screenshot({path:'../brewcrew-qa/dock.png'});
    assert(await yard.evaluate(y=>y.offsetWidth>300&&y.offsetHeight>450));
    assert.equal(await crates.count(),12);
    assert.equal(await top.count(),4);
    const snapshot=()=>page.evaluate(()=>{
      const s=JSON.parse(localStorage.getItem(KEY));
      return [s.stock.milk.reduce((n,v)=>n+v.q,0),s.stock.beans,s.stock.cups,
        s.orders.reduce((n,o)=>n+(o.crates?.length||0),0),s.dockSize,s.money];
    });
    const before=await snapshot();
    assert.deepEqual(before.slice(0,5),[0,0,0,18,18]);
    const drag=async(release=true)=>{
      const b=await top.first().boundingBox(),z=await door.boundingBox();
      await page.mouse.move(b.x+b.width/2,b.y+b.height/2);
      await page.mouse.down();
      await page.mouse.move(z.x+z.width/2,z.y+z.height*.8,{steps:4});
      if(release)await page.mouse.up();
    };
    const touch=await page.context().newCDPSession(page);
    const a=await top.first().boundingBox(),z=await door.boundingBox();
    await touch.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x:a.x+a.width/2,y:a.y+a.height/2}]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:z.x+z.width/2,y:z.y+z.height*.8}]});
    await touch.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
    assert.equal((await snapshot())[3],17);
    await top.first().tap();await door.tap();
    assert.equal((await snapshot())[3],16);
    const saved=await snapshot();
    await drag(false);
    // Discard all subsequent writes, including pagehide, as in a killed WebView.
    await page.evaluate(()=>{Storage.prototype.setItem=()=>{};});
    await page.reload();
    await page.mouse.up();
    await idle();
    assert.deepEqual(await snapshot(),saved);
    await page.locator('.dock-later').tap();
    await page.waitForTimeout(700);
    assert.equal(await yard.count(),0);
    await page.locator('#u9delivery').tap();
    await idle();
    await page.setViewportSize({width:320,height:568});
    await page.waitForTimeout(250);
    assert(await page.locator('.bc-receiving').evaluate(b=>b.scrollHeight<=b.clientHeight&&b.scrollWidth<=b.clientWidth));
    if(process.env.BC_PREVIEW)await page.screenshot({path:'../brewcrew-qa/dock-small.png'});
    await page.evaluate(()=>{
      const play=sfx;
      window.knocks=0;
      sfx=(k,...args)=>{if(k==='crate')window.knocks++;return play(k,...args)};
    });
    await page.evaluate(()=>{window.writeOK=Storage.prototype.setItem;Storage.prototype.setItem=function(k,v){if(k===KEY)throw new Error('quota');window.writeOK.call(this,k,v)}});
    await drag();
    assert(await page.locator('.dock-tip').innerText().then(t=>t.includes('Не удалось')));
    assert.equal(await page.evaluate(()=>window.knocks),0);
    assert.deepEqual(await snapshot(),saved);
    await page.evaluate(()=>{Storage.prototype.setItem=window.writeOK;save()});
    assert.deepEqual(await snapshot(),saved);
    for(let n=0;n<10;n++)await drag();
    assert.equal(await crates.count(),6);
    await page.locator('.dock-later').tap();
    await page.evaluate(()=>openSheet('hall','stock'));
    await page.locator('.dock-continue').tap();
    await idle();
    for(let n=0;n<6;n++)await drag();
    assert.equal(await page.evaluate(()=>window.knocks),16);
    assert.equal(await crates.count(),0);
    assert.equal(await page.locator('.dock-guide').isVisible(),false);
    assert.equal(await page.locator('.dock-voice').innerText(),'Ну наконец-то, блять!');
    assert.equal(await page.locator('.dock-row b').innerText(),'Принято 18 из 18');
    assert.deepEqual(await snapshot(),[36000,6000,900,0,undefined,before[5]]);
    if(process.env.BC_PREVIEW){
      await page.waitForTimeout(400);
      await page.screenshot({path:'../brewcrew-qa/dock-done.png'});
    }
    await page.getByRole('button',{name:'Готово',exact:true}).tap();
    assert.equal(await yard.count(),0);
    assert.equal(await page.locator('#u9delivery').count(),0);
    assert.deepEqual(await snapshot(),[36000,6000,900,0,undefined,before[5]]);
    await page.evaluate(()=>{
      openSheet(null);
      S.stock.beans=0;S.brewLeft=0;S.rush=null;
      offerBrew('main',MENU.find(item=>item.id==='espresso'),{});
      if(modals[0]?.kind!=='mk')throw Error('Expected manual drink');
      const err=orderStock('beans',10,'express');if(err)throw Error(err);
      S.gm+=5;deliver();
      if(stockFree('beans')!==stockCap('beans')-10000)throw Error('Lost reservation');
    });
    await page.waitForTimeout(650);
    assert.equal(await yard.count(),0);
    await page.evaluate(()=>{clearInterval(modals[0].timer);closeModal();});
    await idle();
    assert.equal(await crates.count(),10);
    await page.evaluate(()=>{
      S.stock.tea=0;const err=orderStock('tea',1,'express');if(err)throw Error(err);
      S.gm+=5;deliver();deliver();
    });
    await page.waitForFunction(()=>document.querySelectorAll('.dock-box').length===11);
    await page.waitForFunction(()=>document.querySelector('.dock-yard')?.dataset.mood==='2',null,{timeout:14500});
    if(process.env.BC_PREVIEW)await page.screenshot({path:'../brewcrew-qa/dock-angry.png'});
    assert.equal(await crates.count(),11,'driver must never remove crates');
    for(let n=0;n<11;n++)await drag();
    assert(await page.locator('.dock-voice').isVisible());
    await yard.waitFor({state:'detached',timeout:4000});
    assert.equal(await yard.count(),0);
    assert(await page.evaluate(()=>{
      S.c.gameOwned={...S.c.gameOwned,supply_auto:1};S.autoSupply=true;
      for(const [k,v] of Object.entries(STOCK))S.stock[k]=v.perish?[{q:stockCap(k),exp:1000}]:stockCap(k);
      S.stock.beans=0;autoOrder();
      if(S.orders.length!==1||!S.orders[0].automatic)return false;
      const q=S.orders[0].q;S.gm+=61;deliver();return !S.orders.length&&stockQty('beans')===q;
    }),'auto supply should keep working unattended');
    // All stock types must have their own artwork, including boxes under the top row.
    await page.evaluate(()=>{
      while(modals.length)closeModal();
      openSheet(null);
      S.autoSupply=false;
      S.orders=Object.keys(STOCK).map(k=>({k,q:STOCK[k].pack,eta:absNow()}));
      S.orders.forEach(BrewCrewDock.arrive);
      renderHud();
    });
    await idle();
    const labels=await page.evaluate(async()=>{
      const sprites=[...document.querySelectorAll('.dock-box .dock-carton svg')];
      const img=new Image();
      img.src=sprites[0].querySelector('image').getAttribute('href');
      await img.decode();
      return [sprites.length,new Set(sprites.map(s=>s.getAttribute('viewBox'))).size,
        Object.keys(STOCK).length,img.naturalWidth*3===img.naturalHeight*4];
    });
    assert.deepEqual(labels,[11,11,11,true]);
    assert.deepEqual(errors,[]);
    console.log('PASS unloading, partial reload, write rollback, both resume buttons, inventory and prepayment');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
