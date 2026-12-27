const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const {acceptLegal}=require('./legal-fixture.cjs');

(async()=>{
  const browser=await chromium.launch({headless:true,args:['--autoplay-policy=user-gesture-required']});
  try{
    const page=await browser.newPage({viewport:{width:320,height:568},hasTouch:true});
    const errors=[];
    page.on('pageerror',err=>errors.push(err.message));
    await page.addInitScript(()=>{
      window.Telegram={WebApp:{initData:'fixture',initDataUnsafe:{user:{id:12345}},
        ready(){},expand(){},onEvent(k,fn){(window.events??={})[k]=fn},setHeaderColor(){},setBackgroundColor(){},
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
      openSheet('set');
      S.isOpen=false;
      rt(S.active).guests=[];
      // Read the rendered audio after the master gain, including the music bus.
      window.peak=async(effect,ms=250)=>{
        const meter=actx.createAnalyser();
        meter.fftSize=4096;
        const buf=new Float32Array(meter.fftSize);
        AU.master.connect(meter);
        if(effect)sfx(effect);
        let peak=0;
        const until=performance.now()+ms;
        do{
          await new Promise(r=>setTimeout(r,16));
          meter.getFloatTimeDomainData(buf);
          for(const v of buf)peak=Math.max(peak,Math.abs(v));
        }while(performance.now()<until);
        AU.master.disconnect(meter);
        return peak;
      };
    });
    const ready=()=>page.waitForFunction(()=>audioReady(),null,{timeout:3000});
    const tap=()=>page.locator('.cafe-sound .t').tap();
    const sound=page.locator('#sndT');
    await ready();
    assert(await page.evaluate(()=>[...document.querySelectorAll('.cafe-sound .vol')].length===3 &&
      document.querySelector('.cafe-sound').scrollWidth<=document.querySelector('.cafe-sound').clientWidth));
    await page.evaluate(async()=>{
      await actx.suspend();
      actx.resume=()=>Promise.reject(new DOMException('Blocked','NotAllowedError'));
    });
    await tap();
    assert.equal(await page.evaluate(()=>actx.state),'suspended');
    await page.evaluate(()=>{delete actx.resume});
    await tap();
    await ready();
    await page.evaluate(async()=>{events.deactivated();await actx.suspend();});
    assert.equal(await page.evaluate(()=>AU.master.gain.value),0);
    await page.evaluate(()=>events.activated());
    await ready();
    await page.evaluate(()=>{prefs.fx=prefs.amb=0;applyVolumes();});
    assert(await page.evaluate(async()=>await peak(null,1250)>.002),'music before closing context');
    await page.evaluate(()=>actx.close());
    await tap();
    await ready();
    assert(await page.evaluate(async()=>await peak(null,1500)>.002),'music after rebuilding context');
    await sound.tap();
    assert.equal(await page.evaluate(()=>JSON.parse(snapshot()).sound),false);
    assert.equal(await page.evaluate(()=>peak('coin')),0);
    await page.evaluate(()=>{events.deactivated();events.activated();});
    assert.equal(await page.evaluate(()=>AU.master.gain.value),0);
    await sound.tap();
    await page.evaluate(()=>{
      S.fx14.music=0;
      const fx=document.querySelector('#vol_fx');
      fx.value=76;fx.dispatchEvent(new Event('input'));
    });
    assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem(PREFS_KEY)).fx),.76);
    await page.waitForTimeout(2500);
    const levels=await page.evaluate(async()=>{
      const levels={};
      for(const k of ['tap','coin','cup','wipe','door','crate'])levels[k]=await peak(k,400);
      return levels;
    });
    for(const [key,v] of Object.entries(levels))assert(v>.004&&v<.9,key+' peak '+v);
    await page.evaluate(()=>{
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));
    });
    assert.equal(await page.evaluate(()=>peak('tap')),0);
    await page.evaluate(()=>{
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await ready();
    assert(await page.evaluate(async()=>await peak('cup')>.004));
    assert.deepEqual(errors,[]);
    console.log('PASS audio recovery, music route, mute, visibility, Telegram lifecycle and effects',levels);
  }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
