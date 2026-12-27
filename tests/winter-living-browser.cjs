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
        if(window.drawingDedTable&&typeof image.src==='string'&&this.canvas.id==='cv'){
          window.dedTableArt=new URL(image.src).pathname.split('/').pop();
        }
        const key=image.src?.match(/\/img\/w26\/living\/([^/.]+)\.png(?:\?|$)/)?.[1];
        if(key&&this.canvas.id==='cv'){
          window.winterDepthProbe?.push(key);
          const entry=winterDraws[key]||(winterDraws[key]={frames:[],rows:[],h:0});
          if(!entry.frames.includes(args[0]))entry.frames.push(args[0]);
          if(!entry.rows.includes(args[1]))entry.rows.push(args[1]);
          entry.h=args[7];
          const transform=this.getTransform();
          entry.center=transform.e;entry.base=transform.f;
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
      z.w26PassRevision=3;z.claimed={f:[5,12],p:[4,10,14,28,38,42,48]};
      szState();
      if(z.claimed.f.join()!=='5,12'||z.claimed.p.join()!=='4,14,38')throw Error('Incorrect current-pass migration');
      z.w26PassRevision=4;z.claimed={f:[5,12],p:[4,10,14,28,38,42,48]};
      szState();
      if(z.claimed.f.join()!=='5,12'||z.claimed.p.join()!=='4,10,14,38,42')throw Error('Incorrect latest pass migration');
      z.w26PassRevision=5;z.claimed.p=[14,48,50];
      S.szStyles=['int_winter_grand'];
      szState();
      if(z.claimed.p.join()!=='14,48')throw Error('Existing Grand owner must be able to claim the ice machine');
      if(szReward('p',48).finalStyle!=='int_winter_grand'||szReward('p',50).w!=='icemachine')throw Error('Wrong tier rewards');
      S.w26=S.w26||{own:{}};
      Object.assign(S.w26.own,{fireplace:true,deer:true,music:true,sglobe:true,uniform:true});
      z.w26PassRevision=6;z.claimed.p=[14,18,48];
      szState();
      if(z.claimed.p.join()!=='14,18,48'||szReward('p',18).x!=='mood')throw Error('The removed uniform must keep its claimed status and use a mood reward for unclaimed tiers');
      const forbidden=['birds','tv','mand','snowman','sculpt','doodles','radiator','fireplace','deer','music','sglobe','uniform'];
      if(forbidden.some(key=>BrewCrewWinterLiving.has(S,key)))throw Error('Retired reward still equipped');
      for(const track of ['f','p'])for(let n=1;n<=50;n++){
        const reward=szReward(track,n);
        if(forbidden.includes(reward.w)||reward.x==='staffhat')throw Error('Retired reward on '+track+n);
      }
      z.sp=50*SZ_TIER;z.claimed={f:[],p:[]};
      S.ent.passes=[{id:'review-pass',season:sezId()}];S.passSeen=['review-pass'];
      rt('main').spawnT=100000;
      openSheet(null);syncScene('main');
      const tick=BrewCrewWinterLiving.tick;
      BrewCrewWinterLiving.tick=function(state,r,layout,...args){
        if(layout.hall)window.winterHallFixture=layout.hall;
        return tick.call(this,state,r,layout,...args);
      };
      const table=sceneTable;
      sceneTable=function(st,x,y,L,i){
        if(i!==-1)return table.apply(this,arguments);
        window.drawingDedTable=true;
        window.dedTableDrawn=true;
        try{return table.apply(this,arguments);}finally{window.drawingDedTable=false;}
      };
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
      for(const [track,tiers] of [['f',[5,10,12,15,20,25,35,40,50]],['p',[2,6,10,14,16,18,20,28,30,42,44,48]]]){
        for(const n of tiers){const err=szClaim(track,n,true);if(err)throw Error(err);}
      }
      for(const role of ['Бариста','Кассир','Официант']){
        for(const sex of ['f','m']){
          const person=makeStaff(role,{sex});
          person.today='work';person.room='main';S.staff.push(person);
        }
      }
      syncScene('main');
    });
    await page.waitForFunction(()=>{
      return window.dedTableDrawn&&['tree','sled','garland','frost','balls','bulbs','star','husky','yeti','penguin','ded-tea','cat','clock','ice-sign','samovar']
        .every(name=>winterDraws[name]);
    },null,{timeout:12000}).catch(async error=>{
      console.error(await page.evaluate(()=>({draws:Object.keys(winterDraws),ded:window.dedTableDrawn,
        hall:window.winterHallFixture,positions:W26POS()})),errors);
      throw error;
    });
    await page.waitForFunction(()=>winterDraws.penguin.frames.length>=3&&winterDraws.yeti.frames.length>=3
      &&winterDraws.penguin.rows.length>=2&&winterDraws.yeti.rows.length>=2);
    await page.waitForFunction(()=>winterDraws.star.h>=34);
    const placementAudit=await page.evaluate(()=>{
      const samovar=winterDraws.samovar,clock=winterDraws.clock,cat=winterDraws.cat;
      const x=entry=>Math.round(entry.center/scale+OX),y=entry=>Math.round(entry.base/scale);
      const wall=window.BrewCrewWinterLiving;
      const layout={width:300,height:482,open:true,tables:[{x:86,y:414}]};
      const [tree,gifts,sled,ded]=wall.floorClearance(S,layout);
      const separate=(a,b)=>a[2]<=b[0]||a[0]>=b[2]||a[3]<=b[1]||a[1]>=b[3];
      return {
        samovar:[x(samovar),y(samovar)],clock:[x(clock),y(clock)],catSeparated:x(samovar)-x(cat)>28,
        floorSeparated:separate(tree,sled)&&separate(gifts,sled)&&separate(tree,ded)&&separate(sled,ded),
        dedBelowTable:ded[3]>layout.height-30
      };
    });
    assert.deepEqual(placementAudit,{samovar:[245,105],clock:[150,77],catSeparated:true,floorSeparated:true,dedBelowTable:true});

    const contrast=await page.evaluate(()=>{
      const z=szState(),sp=z.sp,passes=S.ent.passes,theme=document.documentElement.getAttribute('data-th');
      z.sp=49*SZ_TIER;
      const colors=text=>[...text.matchAll(/rgba?\(([^)]+)\)/g)].map(m=>m[1].split(',').map(Number));
      const light=rgb=>rgb.slice(0,3).map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;})
        .reduce((v,n,i)=>v+n*[.2126,.7152,.0722][i],0);
      let checked=0,stylesLink=false,locked=false;
      const low=[];
      for(const [selectedTheme,hasPass] of [['A',true],['B',false]]){
        document.documentElement.setAttribute('data-th',selectedTheme);
        S.ent.passes=hasPass?passes:[];
        openSheet('hall','season');
        const boxes=[...document.querySelectorAll('.winter-pass .btn, .winter-reward-note, .winter-reward-state, .winter-tracks span, .winter-pass .sz-cell > span, .winter-pass.sz-head :is(.t,.d,.eyebrow)')];
        checked+=boxes.length;
        stylesLink ||= boxes.some(e=>e.textContent==='К стилям зала');
        locked ||= boxes.some(e=>e.textContent==='Нужен пропуск');
        for(const e of boxes){
          const f=colors(getComputedStyle(e).color)[0];
          let backdrop=[];
          for(let el=e;el&&!backdrop.length;el=el.parentElement){
            const style=getComputedStyle(el);
            backdrop=colors(style.backgroundImage).concat(colors(style.backgroundColor)).filter(c=>c.length===3||c[3]===1);
          }
          if(!f||!backdrop.length)continue;
          const ratio=Math.min(...backdrop.map(b=>(Math.max(light(f),light(b))+.05)/(Math.min(light(f),light(b))+.05)));
          if(ratio<4.5)low.push([e.textContent.trim(),ratio.toFixed(2)]);
        }
      }
      if(theme===null)document.documentElement.removeAttribute('data-th');else document.documentElement.setAttribute('data-th',theme);
      S.ent.passes=passes;z.sp=sp;openSheet(null);
      return {checked,stylesLink,locked,low};
    });
    assert(contrast.checked>200&&contrast.stylesLink&&contrast.locked,JSON.stringify(contrast));
    assert.deepEqual(contrast.low,[]);
    const depth=await page.evaluate(()=>{
      const live=BrewCrewWinterLiving;
      const targets=W26POS();
      const layout={width:W26Width(),height:H,open:true,queueX:QUEUE_X,queueY:QUEUE_Y,window:W26Window(),drawDedChair(){},drawDedTable(){}};
      const probes=[targets.yeti,targets.pen],saved=probes.map(({x,y})=>({x,y}));
      for(const actor of probes){actor.x=layout.width/2;actor.y=layout.height-30;}
      const items=[];
      live.indoors(ctx,S,rt('main'),layout,items,performance.now()/1000);
      window.winterDepthProbe=[];
      try{
        for(const item of items.sort((a,b)=>a.y-b.y))item.f();
        return window.winterDepthProbe.filter(key=>['tree','penguin','yeti'].includes(key));
      }finally{
        window.winterDepthProbe=null;
        probes.forEach((actor,i)=>Object.assign(actor,saved[i]));
      }
    });
    assert.equal(depth.at(-1),'tree');
    assert(depth.includes('yeti')&&depth.includes('penguin'));
    const signSnow=await page.evaluate(()=>{
      const surface=document.createElement('canvas');
      surface.width=300;surface.height=45;
      const g=surface.getContext('2d',{willReadFrequently:true});
      const alphaAt=(time,y)=>{
        g.clearRect(0,0,300,45);
        if(!BrewCrewWinterLiving.drawSign(g,S,time))throw Error('Icy sign is not equipped');
        const data=g.getImageData(0,y,300,1).data;
        let n=0;
        for(let i=3;i<data.length;i+=4)if(data[i]>127)n++;
        return n;
      };
      return {start:alphaAt(0,0),built:alphaAt(15,0),falling:alphaAt(22.7,34)};
    });
    assert(signSnow.built>signSnow.start+30&&signSnow.falling>0,JSON.stringify(signSnow));
    const placement=await page.evaluate(()=>{
      const live=BrewCrewWinterLiving,p=W26POS(),glass=W26Window();
      return {dog:p.husky.x-QUEUE_X,dogY:p.husky.y-QUEUE_Y,yeti:winterDraws.yeti.h,
        ownTable:p.ded.y===H-58, centered:Math.abs(winterDraws.tree.center-((W26Width()/2)-OX)*scale)<2,
        sledOffset:(winterDraws.sled.center-winterDraws.tree.center)/scale,
        retiredPainted:['fireplace','deer','gramophone','globe'].some(key=>winterDraws[key]),
        treeHeight:winterDraws.tree.h,catBase:winterDraws.cat.base/scale-glass.oy-glass.oh,
        close:live.active(Date.parse('2027-02-01T00:00:00+03:00'),true)};
    });
    assert.equal(placement.dog,37);assert.equal(placement.dogY,-16);
    assert(placement.yeti>=89&&placement.ownTable&&placement.centered&&!placement.close,JSON.stringify(placement));
    assert(Math.abs(placement.sledOffset-66)<2&&!placement.retiredPainted,JSON.stringify(placement));
    assert(placement.treeHeight>=140&&Math.abs(placement.catBase-5)<1,JSON.stringify(placement));

    await page.evaluate(()=>{
      (S.szStyles||=[]).push('int_lux_emerald','int_lux_onyx');
      setInteriorStyle('int_lux_emerald','main');
    });
    await page.waitForFunction(()=>window.dedTableArt==='lux_emerald-table.png');
    await page.evaluate(()=>setInteriorStyle('int_lux_onyx','main'));
    await page.waitForFunction(()=>window.dedTableArt==='lux_onyx-table.png');
    await page.evaluate(()=>setInteriorStyle(null,'main'));

    const coverage=await page.evaluate(()=>{
      const live=BrewCrewWinterLiving,r=rt('main'),hall=window.winterHallFixture;
      const ded=W26POS().ded,dedBefore={...ded};
      const width=W26Width(),height=H,layout={width,height,hall,queueX:QUEUE_X,queueY:QUEUE_Y,open:true};
      const areas={yeti:[Infinity,-Infinity,Infinity,-Infinity],pen:[Infinity,-Infinity,Infinity,-Infinity]};
      for(let i=0;i<800;i++){
        live.tick(S,r,layout,.1,()=>{});
        for(const [key,area] of Object.entries(areas)){
          const {x,y}=W26POS()[key];
          if(hall.nav.blocked(x,y,hall.tables))throw Error(key+' crossed furniture');
          area[0]=Math.min(area[0],x);area[1]=Math.max(area[1],x);
          area[2]=Math.min(area[2],y);area[3]=Math.max(area[3],y);
        }
      }
      Object.assign(ded,dedBefore);
      return {areas,width,height};
    });
    for(const bounds of Object.values(coverage.areas)){
      assert(bounds[0]<coverage.width*.2&&bounds[1]>coverage.width*.8&&
        bounds[3]-bounds[2]>100,JSON.stringify(coverage));
    }

    const events=await page.evaluate(()=>{
      const live=BrewCrewWinterLiving,r=rt('main'),p=W26POS();
      const layout={width:W26Width(),height:H,doorX:DOOR[0],doorY:DOOR[1],queueX:QUEUE_X,queueY:QUEUE_Y,
        open:true,window:W26Window()};
      const samples=[];
      p.husky.cooldown=0; // Isolate this greeting from earlier simulated arrivals.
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
    await page.waitForFunction(()=>winterDraws.clock&&winterDraws['ice-sign']);
    const end=await page.evaluate(()=>{
      const keys=['tree','yeti','penguin','husky','cat','ded','uniform'];
      return {painted:Object.keys(winterDraws).sort(),expired:keys.every(k=>!BrewCrewWinterLiving.has(S,k)),
        owned:keys.every(k=>S.w26.own[k])};
    });
    assert.deepEqual(end,{painted:['clock','ice-sign'],expired:true,owned:true});
    assert.deepEqual(badAssets,[]);
    assert.deepEqual(errors,[]);
    console.log('PASS: retired rewards, enlarged tree, lower cat, themed Ded table, hall-wide routes without furniture collisions, chimes and seasonal expiry.');
  }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
