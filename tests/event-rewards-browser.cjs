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
      const employee=Object.assign(makeStaff('Бариста'),{room:'main',today:'work',name:'Вера',mood:99,pat:85,fatigue:15});
      const cashier=Object.assign(makeStaff('Кассир'),{room:'main',today:'work',name:'Иван',mood:60});
      Object.assign(S,{day:7,isOpen:true,closedUntil:0,hours:{open:0,close:24},gm:600,incidents:[],pending:[],
        orders:[],restock:false,autoSupply:false,rush:null,staff:[employee,cashier],money:500000,mods:[],
        meters:{soul:10,pathos:10,chaos:5},path:null,rep:4.9});
      S.stock.milk=[];
      const check=(v,msg)=>{if(!v)throw new Error(msg)};
      const labels=r=>r.chips.map(c=>c[0]).join(' / ');
      const baseline=structuredClone(S);
      HOOK.quiet=true;
      const inc={sid:employee.id,sid2:cashier.id,id:'blogger',room:'main',rid:'shawarma'};
      let result=applyFx({moodAll:6,mood2:-10,rep:3,pat:25,fatigue:-50,raise:1.15,m:-300},inc);
      for(const text of ['Вера · настроение +1','Иван · настроение −4','Рейтинг +0,1','терпение +15','усталость −15','ставка +15%','−300 ₽']){
        check(labels(result).includes(text),text+' missing in '+labels(result));
      }
      check(applyFx({rep:2,mood:10},inc).chips.length===0,'no fake capped rewards');
      S.rep=1.4;
      check(labels(applyFx({rep:-2})).includes('Рейтинг −0,06'),'low reputation mitigation');
      S=structuredClone(baseline);
      result=applyFx({m:200,gamble:[{m:-800},{m:-800}]},inc);
      check(labels(result)==='−600 ₽',labels(result));
      S.orders=[{k:'milk',q:stockCap('milk')-2000}];
      result=applyFx({stock:{milk:6000}});
      check(stockFree('milk')===0&&stockQty('milk')===2000&&labels(result).includes('2,0 л'),labels(result));
      S=structuredClone(baseline);
      resolveIncident({...inc,id:'supplier_sour'},0);
      check(S.staff[0].mood===98&&stockQty('milk')===0,'replacement scheduled');
      S.day++;processPending();
      check(stockQty('milk')===6000,'milk replaced next day');
      S=structuredClone(baseline);
      const flow=modMul('traffic');
      pushIncident('blog_good',{});
      check(Math.abs(modMul('traffic')/flow-1.5)<1e-6,'blog traffic applied');
      check(S.mods[0].earned&&S.mods[0].event&&S.mods[0].until===absNow()+300,'persist bonus');
      result=applyFx({...EV.blog_good.auto,mod2:['supply',.9,1.5,'Скидка']});
      check(S.mods.length===2&&labels(result).includes('Уже действует')&&labels(result).includes('−10% · 1 ч 30 мин'),labels(result));
      S.gm+=300;
      check(modMul('traffic')===flow,'bonus expired');
      S=structuredClone(baseline);
      S.sz={...szState(),dDay:S.day,dR:30};
      check(!labels(resolveIncident(inc,2)).includes('Сезон'),'season points at daily cap');
      check(!labels(resolveIncident(inc,1,true)).includes('Опыт'),'no auto XP');
      S=baseline;
      HOOK.quiet=false;
      pushIncident('blogger',{});
      syncScene('main');renderHud();
    });
    await page.locator('#u9task').click();
    await page.locator('.event-choice').first().click();
    await page.waitForFunction(()=>performance.now()-MODAL_AT>500);
    await page.locator('#modalRoot .opt').nth(2).click();
    await page.locator('#modalRoot .event-progress').waitFor();
    assert.match(await page.locator('#modalRoot').innerText(),/−300 ₽/);
    await page.locator('#modalRoot summary').click();
    const got=await page.locator('#modalRoot').innerText();
    assert.doesNotMatch(got,/Душа|Пафос|Бардак/);
    assert.match(got,/Терпение гостей/);
    assert.match(got,/Опыт \+8/);
    assert(await page.locator('#modalRoot .modal').evaluate(el=>el.scrollWidth<=el.clientWidth));
    if(process.env.BC_PREVIEW)await page.screenshot({path:process.env.BC_PREVIEW+'-result.png'});
    await page.evaluate(()=>{
      closeModal();
      pushIncident('blog_good',{});
      renderSheet();
    });
    await page.locator('#panel .event-active').waitFor();
    assert.match(await page.locator('#panel .event-active').innerText(),/Поток гостей \+50%/);
    if(process.env.BC_PREVIEW)await page.screenshot({path:process.env.BC_PREVIEW+'-active.png'});
    await page.evaluate(()=>{
      S.gm+=301;
      EventRewards.refresh();
    });
    assert.equal(await page.locator('.event-active').count(),0);
    assert.deepEqual(errors,[]);
    console.log('Event outcomes and mobile UI OK');
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
