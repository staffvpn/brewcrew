const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {acceptLegal} = require('./legal-fixture.cjs');

async function main(){
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  try{
    const page=await browser.newPage({viewport:{width:430,height:880},ignoreHTTPSErrors:true});
    const errors=[],badAssets=[];
    page.on('pageerror',err=>errors.push(err.message));
    page.on('response',resp=>{
      if(resp.url().includes('/img/w26/living/')&&(!resp.ok()||!resp.headers()['content-type']?.includes('image/png'))){
        badAssets.push(resp.url());
      }
    });
    await page.addInitScript(()=>{
      window.winterTime=Date.parse('2026-12-10T12:06:00+03:00');
      Date.now=()=>window.winterTime;
      window.Telegram={WebApp:{initData:'fixture-winter',initDataUnsafe:{user:{id:929887068}},
        ready(){},expand(){},onEvent(){},setHeaderColor(){},setBackgroundColor(){},disableVerticalSwipes(){},
        enableClosingConfirmation(){},BackButton:{show(){},hide(){},onClick(){}},
        HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}}}};
      window.winterDraws={};
      const draw=CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        const key=image.src?.match(/\/img\/w26\/living\/([^/.]+)\.png(?:\?|$)/)?.[1];
        if(key&&this.canvas.id==='cv'){
          const entry=winterDraws[key]||(winterDraws[key]={frames:[],rows:[],h:0});
          if(!entry.frames.includes(args[0]))entry.frames.push(args[0]);
          if(!entry.rows.includes(args[1]))entry.rows.push(args[1]);
          entry.h=args[7];entry.center=this.getTransform().e;
        }
        return draw.call(this,image,...args);
      };
    });
    await page.route('**/telegram-web-app.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
    await page.route('**/api/**',r=>{
      const headers={'access-control-allow-origin':'*','access-control-allow-methods':'GET, POST, OPTIONS',
        'access-control-allow-headers':'*'};
      if(r.request().method()==='OPTIONS')return r.fulfill({status:204,headers});
      return r.fulfill({headers,json:{ok:true,exists:false,adminTest:false,ops:[],maint:{on:false},
        interiors:[],skins:[],extras:[],passes:[],lux:[],top:[]}});
    });
    const url=new URL(process.env.BC_TEST_URL||'http://127.0.0.1:8770/');
    if(url.hostname==='127.0.0.1')url.searchParams.set('lab','1');
    await page.goto(url.href);
    await page.locator('#own').fill('Зимняя кофейня');
    await acceptLegal(page);
    await page.locator('#quick').click();
    await page.getByRole('button',{name:'Поехали',exact:true}).click();
    await page.waitForFunction(()=>S&&window.W26N);
    await page.evaluate(()=>{
      while(modals.length)closeModal();
      S.hours={open:0,close:24};S.gm=12*60;S.isOpen=true;S.closedUntil=0;
      const z=szState();
      z.w26PassRevision=2;z.claimed={f:[5,12,30,45],p:[4,10,14,35,38,42]};
      szState();
      if(z.claimed.f.join()!=='5'||z.claimed.p.join()!=='14')throw Error('Incorrect pass migration');
      z.w26PassRevision=3;z.claimed={f:[5,12],p:[4,10,14,38,42]};
      szState();
      if(z.claimed.f.join()!=='5,12'||z.claimed.p.join()!=='4,14,38')throw Error('Incorrect current-pass migration');
      S.w26=S.w26||{own:{}};
      Object.assign(S.w26.own,{fireplace:true,deer:true});
      if(['fireplace','deer'].some(key=>BrewCrewWinterLiving.has(S,key)))throw Error('Retired reward still equipped');
      const forbidden=['birds','tv','mand','snowman','sculpt','uniform','doodles','radiator','fireplace','deer'];
      for(const track of ['f','p'])for(let n=1;n<=50;n++){
        const reward=szReward(track,n);
        if(forbidden.includes(reward.w)||reward.x==='staffhat')throw Error('Retired reward on '+track+n);
      }
      z.sp=50*SZ_TIER;z.claimed={f:[],p:[]};
      S.ent.passes=[{id:'review-pass',season:sezId()}];S.passSeen=['review-pass'];
      rt('main').spawnT=100000;
      openSheet(null);syncScene('main');
      const err=szClaim('f',1,true);
      if(err)throw Error(err);
    });
    await page.waitForFunction(()=>winterDraws.tree);
    assert.match(await page.evaluate(()=>szReward('f',1).t),/Ёлка у входа/);
    assert.equal(await page.evaluate(()=>!!(winterDraws.balls||winterDraws.bulbs||winterDraws.star)),false);
    const canvas=page.locator('#cv');
    const pictureStyle='.toast,.u9tools,#bc-lab-label{visibility:hidden!important}';
    if(process.env.BC_TEST_CAPTURE_DIR)await canvas.screenshot({path:process.env.BC_TEST_CAPTURE_DIR+'/tree.png',style:pictureStyle});

    await page.evaluate(()=>{
      for(const [track,tiers] of [['f',[5,10,12,20,25,35,40,50]],['p',[2,6,10,14,20,30,42]]]){
        for(const n of tiers){const err=szClaim(track,n,true);if(err)throw Error(err);}
      }
    });
    await page.waitForFunction(()=>['tree','sled','garland','frost','ded-table','balls','bulbs','star','husky','yeti','penguin','ded-tea','cat','clock']
      .every(name=>winterDraws[name]));
    await page.waitForFunction(()=>winterDraws.penguin.frames.length>=3&&winterDraws.yeti.frames.length>=3
      &&winterDraws.penguin.rows.length>=2&&winterDraws.yeti.rows.length>=2);
    const placement=await page.evaluate(()=>{
      const live=BrewCrewWinterLiving,p=W26POS();
      return {dog:p.husky.x-QUEUE_X,dogY:p.husky.y-QUEUE_Y,yeti:winterDraws.yeti.h,
        ownTable:p.ded.y===H-58, centered:Math.abs(winterDraws.tree.center-((W26Width()/2)-OX)*scale)<2,
        sledOffset:(winterDraws.sled.center-winterDraws.tree.center)/scale,
        retiredPainted:!!(winterDraws.fireplace||winterDraws.deer),
        close:live.active(Date.parse('2027-02-01T00:00:00+03:00'),true)};
    });
    assert.equal(placement.dog,37);assert.equal(placement.dogY,-16);
    assert(placement.yeti>=89&&placement.ownTable&&placement.centered&&!placement.close,JSON.stringify(placement));
    assert(Math.abs(placement.sledOffset-52)<2&&!placement.retiredPainted,JSON.stringify(placement));

    const events=await page.evaluate(()=>{
      const live=BrewCrewWinterLiving,r=rt('main'),p=W26POS();
      const layout={width:W26Width(),height:H,doorX:DOOR[0],doorY:DOOR[1],queueX:QUEUE_X,queueY:QUEUE_Y,
        open:true,window:W26Window()};
      const samples=[];
      const fake={x:p.husky.x-7,y:p.husky.y+18,state:'toQueue'};
      const crowded={guests:[fake]};
      const output=k=>samples.push(k);
      live.tick(S,crowded,layout,1,output);
      live.tick(S,crowded,layout,.2,output);
      const greeted=p.husky.greet>0;
      live.tick(S,r,layout,24,output);
      const smoking=p.ded.smoke>0;
      const tapped=W26Tap(p.ded.x,p.ded.y-20);
      const stopped=p.ded.smoke===0;
      live.tick(S,r,layout,48,output);
      const returned=p.ded.smoke>0;
      return {samples,greeted,smoking,tapped,stopped,returned};
    });
    assert.deepEqual(events,{samples:['w26bark'],greeted:true,smoking:true,tapped:true,stopped:true,returned:true});
    await page.waitForFunction(()=>winterDraws['ded-smoke']?.frames.length>=2);
    if(process.env.BC_TEST_CAPTURE_DIR){
      await page.waitForTimeout(600);
      await canvas.screenshot({path:process.env.BC_TEST_CAPTURE_DIR+'/living.png',style:pictureStyle});
    }

    await canvas.click({position:{x:26,y:145}});
    await page.waitForFunction(()=>AU&&actx.state==='running');
    assert.equal(await page.evaluate(()=>{
      let voices=0;
      const create=actx.createOscillator;
      actx.createOscillator=function(){voices++;return create.call(this);};
      try{sfx('w26bark');sfx('w26chime',1);}
      finally{actx.createOscillator=create;}
      return voices;
    }),5);

    const cues=await page.evaluate(()=>{
      const l=BrewCrewWinterLiving;
      const date=Date.parse('2026-12-31T00:00:00+03:00'),h=3600000,hit=[];
      const play=(_,n)=>hit.push(n);
      const checks=[l.clock(S,date+2*h,false,play),l.clock(S,date+2*h,true,play),l.clock(S,date+2*h+3000,true,play),
        l.clock(S,date+3*h+61000,true,play),l.clock(S,date+23*h,true,play),l.clock(S,date+24*h,true,play),
        l.clock(S,date+25*h,true,play)];
      return {checks,hit};
    });
    assert.deepEqual(cues,{checks:[false,true,false,false,true,true,false],hit:[2,11,12]});
    await page.evaluate(()=>{
      window.winterTime=Date.parse('2027-02-01T00:00:00+03:00');winterDraws={};
    });
    await page.waitForFunction(()=>winterDraws.clock);
    const end=await page.evaluate(()=>{
      const keys=['tree','yeti','penguin','husky','cat','ded'];
      return {painted:Object.keys(winterDraws),expired:keys.every(k=>!BrewCrewWinterLiving.has(S,k)),
        owned:keys.every(k=>S.w26.own[k])};
    });
    assert.deepEqual(end,{painted:['clock'],expired:true,owned:true});
    assert.deepEqual(badAssets,[]);
    assert.deepEqual(errors,[]);
    console.log('PASS: retired rewards and claim migration, sled next to the fir, larger walking Yeti, husky greeting, recurring smoking, real-time clock and February expiration.');
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
