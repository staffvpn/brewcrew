const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {acceptLegal} = require('./legal-fixture.cjs');

async function main(){
  const browser = await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    const page = await browser.newPage({viewport:{width:390,height:844},ignoreHTTPSErrors:true});
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    await page.addInitScript(()=>{
      window.Telegram={WebApp:{initData:'fixture',initDataUnsafe:{user:{id:929887068}},
        ready(){},expand(){},onEvent(){},setHeaderColor(){},setBackgroundColor(){},disableVerticalSwipes(){},
        enableClosingConfirmation(){},BackButton:{show(){},hide(){},onClick(){}},
        HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}}}};
      let interval = window.setInterval;
      Object.defineProperty(window,'setInterval',{
        configurable:true,
        get(){return interval;},
        set(next){
          interval = function(fn,...args){
            if(typeof fn==='function' && fn.toString().includes('R.rushT++')){
              window.testRushTick = fn;
              return 0;
            }
            return next.call(window,fn,...args);
          };
        }
      });
    });
    await page.route('**/telegram-web-app.js*',route=>route.fulfill({contentType:'text/javascript',body:''}));
    await page.route('**/api/**',route=>{
      const headers = {'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, OPTIONS',
        'access-control-allow-headers':'*'};
      if(route.request().method()==='OPTIONS') return route.fulfill({status:204,headers});
      return route.fulfill({headers,json:{ok:true,exists:false,adminTest:false,econ2off:false,ops:[],maint:{on:false},
        interiors:[],skins:[],extras:[],passes:[],lux:[],top:[]}});
    });
    await page.goto(process.env.BC_TEST_URL||'http://127.0.0.1:8770/');
    await page.locator('#own').fill('Ночная кофейня');
    await acceptLegal(page);
    await page.locator('#quick').click();
    await page.getByRole('button',{name:'Поехали',exact:true}).click();
    await page.waitForFunction(()=>S && window.__econ2 && window.testRushTick);
    await page.evaluate(()=>{
      while(modals.length) closeModal();
      S.day=10;
      S.hours={open:0,close:24};
      S.gm=12*60;
      S.isOpen=true;
      S.closedUntil=0;
      const worker=(id,role,shiftWindow)=>Object.assign(makeStaff(role,{quirk:'none'}),{
        id,name:id,role,shiftWindow,today:'work',room:'main',mood:45,fatigue:70,pat:50,contract:'white'});
      S.staff=[makeYou(),worker('Дневная','Бариста'),worker('Ночной','Кассир','night')];
      S.c.payroll={day:S.day,staff:{},legacyMinutes:0};
      queueModal({kind:'staff',sid:'Дневная'},true);
    });
    const card = page.locator('#modalRoot .modal');
    const shift = card.getByLabel('График работы');
    const settings = card.locator('.staff-settings');
    assert.equal(await settings.locator('.staff-card-icon').count(),3);
    assert.match(await settings.innerText(),/Темп\s+\d+%/);
    assert.doesNotMatch(await card.innerText(),/Мастерство — скорость|Оплата по минутам/);
    const rate = settings.getByRole('button',{name:/Отчисления в фонд/});
    const oldRate = await page.evaluate(()=>S.bf.pct);
    await page.waitForFunction(()=>performance.now()-MODAL_AT>=450);
    await rate.click();
    assert.equal(await page.evaluate(()=>S.bf.pct),({0:5,5:10,10:15,15:0})[oldRate]);
    const fullPay = await page.evaluate(()=>shiftPay(S.staff[1]));
    assert.equal(await shift.inputValue(),'full');
    await shift.selectOption('day');
    assert.match(await card.innerText(),/новый график с 11-го дня/);
    assert.deepEqual(await page.evaluate(()=>[staffShiftKey(S.staff[1]),staffShiftEstimate(S.staff[1],'day')]),['full',fullPay/2]);

    const rest = card.getByRole('button',{name:/^На перерыв/});
    await page.waitForFunction(()=>performance.now()-MODAL_AT>=450);
    await rest.click();
    assert.match(await rest.innerText(),/На перерыве, осталось/);
    assert.deepEqual(await page.evaluate(()=>{
      const s=S.staff[1];
      return [s.fatigue,s.mood,workingStaff('main').map(x=>x.isYou?'owner':x.id)];
    }),[50,60,['owner']]);
    const breaks = await page.evaluate(()=>{
      const s=S.staff[1], next=s.staffBreak.nextAt;
      const second=staffTakeBreak(s,next), third=staffTakeBreak(s,next+STAFF_BREAK_COOLDOWN);
      const fourth=staffTakeBreak(s,next+2*STAFF_BREAK_COOLDOWN);
      const old={...s,staffBreak:null,brk10:S.day,breakUntil:0};
      return {second,third,fourth,legacyCount:staffBreakStatus(old).count};
    });
    assert.deepEqual(breaks,{second:true,third:true,fourth:false,legacyCount:1});

    await page.waitForFunction(()=>performance.now()-MODAL_AT>=450);
    const meal = await page.evaluate(()=>{
      const s=S.staff[1];
      s.breakUntil=0;
      s.fatigue=50;
      s.mood=50;
      S.stock.food=[{q:2,exp:S.day+5}];
      const cash=S.money;
      const action=[...document.querySelectorAll('#modalRoot .acts button')].find(b=>b.textContent.startsWith('Обед за счёт заведения'));
      action.click();
      return [s.fatigue,s.mood,stockQty('food'),S.money===cash,s.lunchDay];
    });
    assert.deepEqual(meal,[38,62,1,true,10]);

    const timings = await page.evaluate(()=>{
      while(modals.length) closeModal();
      const [owner, day, night]=S.staff;
      const oldRandom=Math.random, oldStats=stats;
      Math.random=()=>.99999;
      HOOK.quiet=true;
      try{
        S.day++;
        S.gm=0;
        openDay();
        const present = minute=>{S.gm=minute;return workingStaff('main').map(x=>x.id===owner.id?'owner':x.id);};
        const coverage=[479,480,1199,1200,1439].map(present);
        for(const s of [day,night]) Object.assign(s,{mood:50,fatigue:40,staffBreak:null});
        stats=id=>({...oldStats(id),load:.2});
        S.gm=479;
        advanceGameMinutes(1);
        const recover=[day.fatigue,day.mood,night.fatigue,night.mood];
        stats=oldStats;

        const r=rt('main'), q=r.queue;
        r.queue=Array.from({length:5},()=>({state:'queue'}));
        const start=day.fatigue;
        for(let i=0;i<500;i++) window.testRushTick();
        const during=day.fatigue-start;
        r.queue=[];
        window.testRushTick();
        const after=day.fatigue-start;
        r.queue=q;

        S.c.payroll={day:S.day,staff:{},legacyMinutes:0};
        for(S.gm=0;S.gm<1440;S.gm++) bcPayrollMinute();
        S.gm=1439;
        const records=bcPayrollEnsure().staff;
        const payroll=[records[day.id].minutes,Math.round(records[day.id].accrued),
          records[night.id].minutes,Math.round(records[night.id].accrued),shiftPay(night)/2];
        S.c.shiftFixture=true;
        save();
        return {coverage,recover,during,after,payroll,active:staffShiftKey(day),pending:day.nextShiftWindow};
      }finally{Math.random=oldRandom;stats=oldStats;HOOK.quiet=false;}
    });
    assert.deepEqual(timings.coverage,[['owner','Ночной'],['Дневная'],['Дневная'],['owner','Ночной'],['owner','Ночной']]);
    assert.deepEqual(timings.recover,[40,50,37,51.5]);
    assert(Math.abs(timings.during-11)<.01);
    assert.equal(timings.during,timings.after);
    assert.deepEqual(timings.payroll,[720,fullPay/2,720,timings.payroll[4],timings.payroll[4]]);
    assert.equal(timings.active,'day');
    assert.equal(timings.pending,undefined);
    await page.reload();
    await page.waitForFunction(()=>S?.c.shiftFixture);
    assert.deepEqual(await page.evaluate(()=>S.staff.slice(1).map(staffShiftKey)),['day','night']);
    assert.deepEqual(errors,[]);
    console.log('PASS: break limits and legacy counter, meal cost and recovery, scheduled coverage, quiet-hour recovery, milder rush, minute payroll, and reload.');
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
