const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {acceptLegal}=require('./legal-fixture.cjs');

(async()=>{
  const browser=await chromium.launch({headless:true});
  try{
    const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true});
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
      Object.assign(S,{day:7,isOpen:true,closedUntil:0,hours:{open:0,close:24},gm:600,incidents:[],
        orders:[],restock:false,autoSupply:false,rush:null,staff:[makeYou()],money:500000});
      const s=makeStaff('Бариста',{sex:'f',quirk:'genius'});
      S.staff.push(Object.assign(s,{name:'Александра',room:'main',today:'work',shifts:8}));
      syncScene('main');
      Object.assign(rt('main'),{spawnT:1e6,courierT:1e6,guests:[],queue:[],jobs:[],pickup:[]});
    });
    for(const fault of [false,true]){
      await page.evaluate(fault=>{
        const s=S.staff[1];
        s.pat=98;s.mood=85;
        s.fault=fault?{k:'phone',at:absNow(),day:S.day}:null;
        s.distract=fault?{kind:'phone',until:Date.now()+60000}:null;
        queueModal({kind:'staff',sid:s.id},true);
      },fault);
      const card=page.locator('.bc-staff-content');
      assert(await card.evaluate(c=>c.scrollWidth<=c.clientWidth && c.scrollHeight<=c.clientHeight &&
        [...c.querySelectorAll('.crew-actions button')].every(b=>b.offsetHeight>=40&&b.offsetHeight<=50)));
      assert(await card.locator('.crew-quote').innerText());
      await page.waitForFunction(()=>performance.now()-MODAL_AT>=460);
      await card.locator('.crew-hit').click();
      assert(await page.evaluate(()=>{
        const s=S.staff[1];syncScene('main');
        return !s.away&&!s.distract&&s.pat<98&&s.mood<85&&workingStaff('main').includes(s)&&
          BUBBLES[0]?.follow===rt('main').staff[s.id]&&BUBBLES[0]?.text===crewLine(s,'hit');
      }));
    }
    await page.evaluate(()=>{
      for(const [k,v] of Object.entries(STOCK))S.stock[k]=v.perish?[{q:stockCap(k),exp:999}]:stockCap(k);
      S.stock.beans=1;S.stock.milk=[];S.stock.cups=0;
      S.orders.push({k:'cups',q:100,eta:absNow()+40});
      pushIncident('blogger',{at:Date.now()-121000});
    });
    const stock=page.locator('#u9stock');
    await stock.waitFor();
    assert.equal(await stock.locator('i').innerText(),'2');
    assert.equal(await page.locator('#quickCrate').count(),0);
    assert.equal(await page.locator('#u9task.needs-attention').count(),1);
    await page.emulateMedia({reducedMotion:'reduce'});
    assert.equal(await stock.evaluate(b=>b.getAnimations().length),0);
    await page.emulateMedia({reducedMotion:'no-preference'});
    assert(await stock.evaluate(b=>b.getAnimations().some(a=>a.effect.getTiming().iterations===Infinity)));
    // Sample the same frame so unrelated shift rewards cannot change the balance.
    const [before,after]=await stock.evaluate(button=>{
      const ledger=()=>[S.money,S.orders.length,stockQty('beans'),stockQty('milk')];
      const initial=ledger();
      button.click();
      return [initial,ledger()];
    });
    assert.deepEqual(after,before);
    assert(await page.evaluate(()=>hallTab==='stock'&&sheet==='hall'));
    await page.locator('[data-stock="beans"] button').first().click();
    await page.waitForFunction(()=>document.querySelector('#u9stock i').textContent==='1');
    await page.evaluate(()=>openSheet(null));
    await page.locator('#u9task').click();
    await page.locator('.event-choice').click();
    await page.waitForFunction(()=>performance.now()-MODAL_AT>=460);
    assert(await page.evaluate(()=>{
      document.querySelector('#modalRoot .opts .opt').click();
      return !S.incidents.length && !document.querySelector('.bc-task-events') &&
        !document.querySelector('#u9task.needs-attention') && document.querySelector('#u9task i').hidden;
    }));
    const movement=await page.evaluate(()=>{
      while(modals.length)closeModal();openSheet(null);
      const r=rt('main');
      const g={...pickGuestSprite(),state:'wait',x:294,y:258,h:56,t:0,pi:8,_pickupSlot:8};
      r.guests=[g];r.pickup=[g];r.jobs=[];r.queue=[];
      simRoom('main',.05);
      const first=g.x;
      for(let i=0;i<200;i++)simRoom('main',.05);
      const end=[g.x,g.y,g.state];
      r.guests=[];r.pickup=[];
      return {first,end};
    });
    assert(movement.first<294&&movement.first>285);
    assert.deepEqual(movement.end,[116,258,'wait']);
    const duration=await page.evaluate(()=>{
      S.brewLeft=0;S.rush=null;
      const start=Date.now();
      offerBrew('main',MENU.find(item=>item.id==='espresso'),{});
      const m=modals[0];
      return [m.deadline-start,document.querySelector('.btTop strong').textContent];
    });
    assert(duration[0]>=15000&&duration[0]<15100);
    assert.equal(duration[1],'15,0 с');
    await page.waitForTimeout(10500);
    assert(await page.evaluate(()=>modals[0]?.kind==='mk' &&
      Math.abs(parseFloat(document.querySelector('.btLine').style.transform.slice(7))-(modals[0].deadline-Date.now())/15000)<.01));
    await page.waitForFunction(()=>!document.querySelector('.brewTicket'),null,{timeout:6000});
    assert.deepEqual(errors,[]);
    console.log('PASS crew, consequences, stock shortcut, incident removal, pickup walk and 15-second ticket.');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
