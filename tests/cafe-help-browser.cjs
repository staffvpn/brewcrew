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
    page.setDefaultTimeout(7500);
    const cafe={vk:'abcd1234abcd',cafe:'Цех №8',likes:1,level:8};
    const preview={pv:2,n:cafe.cafe,lv:8,rp:4,up:{tables:3,machine:2,register:2,showcase:2,decor:3,pets:0,sign:3},st:[{n:'Лиза',r:'Бариста',x:'f',p:1,lv:2}],open:false};
    const items=[];
    let clock=0,requests=0,attempts=0;
    page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text().slice(0,120));});
    await page.route('**/api/cafes',r=>r.fulfill({json:{ok:true,list:[cafe]}}));
    await page.route('**/api/cafeview',r=>r.fulfill({json:{ok:true,...cafe,data:preview}}));
    await page.route('**/api/assist',r=>{
      const req=r.request().postDataJSON(),start=Date.now();
      if(req.action==='send'){
        assert.equal(req.sid,'worker1');
        requests++;assert.equal(req.walkin,true);assert(!('minutes' in req));
        items.push({start,end:start+120000,key:start+'o',sid:req.sid,vk:req.vk,out:true,cafe:cafe.cafe,
          walkin:true,check:340,orders:1,gross:340,fee:51,level:6,spr:1,name:'Лена',sex:'f'});
      }
      if(req.action==='orders'){
        attempts++;
        assert.equal(req.key,items[0].key);
        const v=items[0];
        v.orders=Math.max(v.orders,req.count);v.gross=v.orders*v.check;v.fee=Math.round(v.gross*.15);
        v.end=Date.now()+clock+120000;
        if(attempts===1)return r.fulfill({json:{ok:false}});
        return r.fulfill({json:{ok:true,now:Date.now()+clock,end:v.end}});
      }
      if(req.action==='finish'){items[0].end=Date.now()+clock;items[0].closed=1;}
      // Include previously delivered records to test the client's replay guard.
      return r.fulfill({json:{ok:true,items,now:Date.now()+clock}});
    });
    const shot=async name=>{if(process.env.BC_PREVIEW)await page.screenshot({path:'../brewcrew-qa/'+name+'.png'})};
    await page.evaluate(()=>{
      while(modals.length)closeModal();
      const bar=Object.assign(makeStaff('Бариста'),{id:'worker1',name:'Лена',sex:'f',room:'main',lvl:6,today:'work'});
      Object.assign(S,{day:7,gm:600,isOpen:true,closedUntil:0,hours:{open:0,close:24},incidents:[],rush:null,
        staff:[makeYou(),bar],money:1000000,autoSupply:false});
      syncScene('main');
      openSheet('hall','guests');
    });
    await page.locator('.bc-respect').first().tap();
    await page.locator('.bc-cafe-row .btn').first().tap();
    const counter=page.getByRole('button',{name:'Принять заказ'});
    await counter.waitFor();
    assert.equal(await page.locator('#bcVisit .help-pick,#bcVisit .help-open').count(),0);
    assert.equal(await page.locator('#bcVisit footer button').count(),1);
    assert.equal((await page.locator('#bcVisit canvas').boundingBox()).width,320);
    assert.equal(requests,0);
    await shot('walk-in');
    await counter.tap();
    const brew=page.getByRole('button',{name:'Ускорить напиток'});
    await brew.waitFor();
    assert.equal(requests,1);
    await page.waitForFunction(()=>S.cafeHelp.out.orders===1);
    assert(await page.evaluate(()=>!workingStaff('main').some(s=>s.id==='worker1')&&staffStatus(S.staff[1])[1]==='На выезде'));
    await page.waitForTimeout(3000);
    const pos=await brew.boundingBox();
    for(let i=0;i<5;i++)await page.touchscreen.tap(pos.x+pos.width/2,pos.y+pos.height/2);
    await brew.waitFor({state:'detached'});
    await counter.tap();
    await page.waitForFunction(()=>S.cafeHelp.out.orders===2);
    assert.equal(attempts,2);
    await shot('walk-serve');
    const poll=async()=>{await page.evaluate(()=>document.dispatchEvent(new Event('visibilitychange')));};
    await page.evaluate(()=>{S.isOpen=false;S.closedUntil=absNow()+700;save()});
    const before=await page.evaluate(()=>S.money);
    const start=Date.now();
    items.push({...items[0],out:false,orders:10,gross:3400,fee:510,name:'Игорь',sex:'m',cafe:'Клевер',start,end:start+60000,key:start+'i'});
    clock=65000;
    await poll();
    await page.waitForFunction(()=>S?.cafeHelp?.log?.length===1);
    assert.equal(await page.evaluate(()=>S.money),before+2890);
    assert(await page.evaluate(()=>CafeHelp.away(S.staff.find(s=>s.id==='worker1'))));
    await poll();
    await page.waitForTimeout(300);
    assert.equal(await page.evaluate(()=>S.money),before+2890);
    await page.reload();
    await page.waitForFunction(()=>S?.cafeHelp?.out);
    await page.evaluate(()=>{while(modals.length)closeModal();openSheet('hall','guests');});
    await page.locator('.help-resume:visible').first().tap();
    await counter.waitFor();
    await page.waitForFunction(()=>S.cafeHelp.out.end>S.cafeHelp.out.start+160000);
    await page.locator('.bc-visit-back').tap();
    await page.waitForFunction(()=>S.cafeHelp.log.length===2);
    assert.equal(await page.locator('#bcVisit').count(),0);
    assert(await page.evaluate(()=>!sheet));
    assert.equal(await page.evaluate(()=>S.money),before+2890+102);
    assert(await page.evaluate(()=>!CafeHelp.away(S.staff.find(s=>s.id==='worker1'))));
    const next=Date.now()+clock;
    items.push({...items[1],start:next,end:next+300000,key:next+'i'});
    await poll();
    await page.waitForFunction(()=>S?.cafeHelp?.incoming);
    await page.evaluate(()=>{
      while(modals.length)closeModal();
      S.isOpen=true;S.closedUntil=0;
      const extra=workingStaff('main').find(s=>s.isHelper);
      if(!extra||S.staff.some(s=>s.isHelper))throw Error('Temporary crew incorrectly assigned');
      syncScene('main');
      const job={by:extra.id,coffee:true,p:0};
      rt('main').jobs.push(job);
      simRoom('main',0.05);
      if(!(job.p>0))throw Error('Helper did not prepare a drink');
      rt('main').jobs=[];
      S.isOpen=false;S.closedUntil=absNow()+700;
      save();
    });
    const money=await page.evaluate(()=>S.money);
    clock+=310000;
    await page.reload();
    await page.waitForFunction(()=>S?.cafeHelp?.log?.length===3);
    assert.equal(await page.evaluate(()=>S.money),money+2890);
    await page.waitForTimeout(250);
    await shot('assist-paid');
    assert.match(await page.locator('#modalRoot').innerText(),/Игорь.*Клевер/);
    assert(await page.evaluate(()=>!workingStaff('main').some(s=>s.isHelper)));
    await page.reload();
    await page.waitForFunction(()=>S?.cafeHelp?.log?.length===3);
    await page.waitForTimeout(350);
    assert.equal(await page.evaluate(()=>S.money),money+2890);
    assert.deepEqual(errors,[]);
    console.log('PASS barista dispatch, return, working incoming barista, offline settlement and no duplicate income');
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
