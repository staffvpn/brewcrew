const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const {acceptLegal} = require('./legal-fixture.cjs');

async function main() {
  const browser=await chromium.launch({executablePath:'/usr/bin/chromium',args:['--no-sandbox']});
  try {
    const page=await browser.newPage({viewport:{width:430,height:880},ignoreHTTPSErrors:true});
    const errors=[], missing=[];
    page.on('pageerror',error=>errors.push(error.message));
    page.on('response',response=>{
      if(response.url().includes('/img/winter-2026/')&&!response.ok()) missing.push(response.url());
    });
    await page.addInitScript(()=>{
      const NativeDate=Date;
      const when=NativeDate.parse('2026-12-09T12:00:00+03:00');
      window.Date=class extends NativeDate{
        constructor(...args){super(...(args.length?args:[when]));}
        static now(){return when;}
      };
      window.Telegram={WebApp:{
        initData:'fixture-winter',initDataUnsafe:{user:{id:929887068}},ready(){},expand(){},onEvent(){},
        setHeaderColor(){},setBackgroundColor(){},disableVerticalSwipes(){},enableClosingConfirmation(){},
        BackButton:{show(){},hide(){},onClick(){}},
        HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}}
      }};
      const native=CanvasRenderingContext2D.prototype.drawImage;
      window.winterDraws={};
      CanvasRenderingContext2D.prototype.drawImage=function(image,...args){
        const match=image.src?.match(/\/img\/winter-2026\/([^/.]+)\.png$/);
        if(match && this.canvas.id==='cv') window.winterDraws[match[1]]=args;
        return native.call(this,image,...args);
      };
    });
    await page.route('**/telegram-web-app.js*',route=>route.fulfill({contentType:'text/javascript',body:''}));
    await page.route('**/api/**',route=>{
      const headers={'access-control-allow-origin':'*','access-control-allow-methods':'POST, GET, OPTIONS','access-control-allow-headers':'*'};
      if(route.request().method()==='OPTIONS') return route.fulfill({status:204,headers});
      return route.fulfill({headers,json:{ok:true,lab:true,adminTest:false,exists:false,maint:{on:false},
        ops:[],interiors:[],skins:[],extras:[],passes:[],lux:[],top:[],sps:[],season:'2026-12'}});
    });
    const url=new URL(process.env.BC_TEST_URL||'http://127.0.0.1:8770/');
    if(url.hostname==='127.0.0.1') url.searchParams.set('lab','1');
    await page.goto(url.href);
    await page.locator('#own').fill('Зимняя кофейня');
    await acceptLegal(page);
    await page.locator('#quick').click();
    await page.getByRole('button',{name:'Поехали',exact:true}).click();
    await page.waitForFunction(()=>S && W26 && BrewCrewStaffSkins.ready());

    const rewards=await page.evaluate(()=>({
      free:[1,3,5,7,9,15,50].map(n=>szReward('f',n)),
      paid:[1,2,4,5,7,9,11,12,18,20,25,35,36,38,44,45,48,49].map(n=>szReward('p',n)),
      badge:BrewCrewWinterArt.badge('w26x_p38'),
    }));
    assert.deepEqual(rewards.free.map(r=>r.w),['tree','garland','tinsel','balls','cuptoys','star','frost']);
    const paidAssets=rewards.paid.map(r=>r.w||r.x);
    assert.deepEqual(paidAssets,['traffic','lights','cattoy','penguin','figs','music','bean','icicles','uniform','yeti','snowman','doodles','gifts','badge','signIce','husky','sculpt','mood']);
    assert.equal(rewards.badge,'badge-deer');
    assert.equal(rewards.paid.at(-1).v,25);

    await page.evaluate(()=>{
      while(modals.length) closeModal();
      S.gm=12*60;S.hours={open:6,close:22};S.isOpen=true;
      S.sz.sp=50*SZ_TIER;
      S.ent.passes=[{season:'2026-12',id:'test-pass'}];
      S.passSeen=['test-pass'];
      room('main').upg.tables=15;
      room('main').upg.sign=1;
      const employee=makeStaff('Официант',{sex:'f',quirk:'none'});
      Object.assign(employee,{id:'winter-test-worker',room:'main',today:'work',mood:30});
      S.staff.push(employee);
      syncScene('main');
      openSheet(null);
      window.winterDraws={};
    });
    assert.equal(await page.evaluate(()=>szClaim('f',1,true)),null);
    await page.waitForFunction(()=>winterDraws.tree);
    const size=await page.evaluate(()=>{
      const [x,y,w,h]=winterDraws.tree;
      return {center:x+w/2,expected:VW/2+OX,w,h,gift:!!winterDraws.presents,
        hasStrands:!!winterDraws.garland,hasTopper:!!winterDraws.bean||!!winterDraws.star};
    });
    assert(Math.abs(size.center-size.expected)<=1);
    assert(size.h>=100 && size.w>=55);
    assert(!size.hasStrands&&!size.hasTopper&&!size.gift);

    await page.evaluate(()=>{
      for(const n of [3,5,7,9,15,50]){const err=szClaim('f',n,true);if(err) throw Error(err);}
      for(const n of [1,2,4,5,7,9,11,12,18,20,25,35,36,38,44,45,48]){
        const err=szClaim('p',n,true);if(err) throw Error(err);
      }
      S.w26.sign='signIce';
      S.w26.coal=1;
      S.w26.giftDay='2026-12-09';
      window.__w26melt=0;
    });
    await page.waitForFunction(()=>[
      'tree','garland','tinsel','ball','bulb','cat-toy','team-toy','bean',
      'present-open','coal','frost','ice-sign','icicles','sign-garland','sculpture',
      'yeti','penguin','husky-sit','crew-custom','crew-classic'
    ].every(name=>winterDraws[name]));
    await page.waitForFunction(()=>Object.keys(winterDraws).some(name=>name.startsWith('doodle-')));
    await page.waitForFunction(()=>winterDraws.snowman||winterDraws['snowman-alt']);
    const before=await page.evaluate(()=>{
      const s=S.staff.find(s=>s.id==='winter-test-worker');
      s.mood=30;
      S.isOpen=false;
      save();
      return {badge:S.badgeList.some(b=>b.id==='w26x_p38'),seasonBadge:S.badgeList.some(b=>b.id==='w26_winter')};
    });
    assert.deepEqual(before,{badge:true,seasonBadge:true});

    await page.evaluate(()=>{while(modals.length)closeModal();openSheet('hall','season');});
    const paid49=page.locator('.sz-row').nth(48).locator('.sz-cell.p');
    assert.match(await paid49.innerText(),/Бой курантов всей сменой/);
    const picture=paid49.locator('img[src$="/clock.png"]');
    await picture.evaluate(image=>{image.loading='eager';return image.decode();});
    await paid49.getByRole('button',{name:'Забрать',exact:true}).evaluate(button=>button.click());
    const chimes=page.locator('#modalRoot .w26-chime-modal');
    await chimes.getByRole('heading',{name:'Бой курантов всей сменой',exact:true}).waitFor();
    assert.match(await chimes.innerText(),/Настроение команды \+25/);
    assert.equal(await page.evaluate(()=>S.staff.find(s=>s.id==='winter-test-worker').mood),55);
    assert.equal(await page.evaluate(()=>szClaim('p',49,true)),'Уже забрано');
    await page.waitForFunction(()=>performance.now()-MODAL_AT>=450);
    await chimes.getByRole('button',{name:'С Новым годом!'}).click();
    await chimes.waitFor({state:'hidden'});
    await paid49.getByRole('button',{name:'Послушать куранты'}).evaluate(button=>button.click());
    await chimes.waitFor();
    assert.equal(await page.evaluate(()=>S.staff.find(s=>s.id==='winter-test-worker').mood),55);
    await page.evaluate(()=>closeModal());
    assert.equal(await page.evaluate(()=>szClaim('f',49,true)),null);
    assert.equal(await page.evaluate(()=>S.staff.find(s=>s.id==='winter-test-worker').mood),75);
    assert.equal(await chimes.count(),0);

    await page.evaluate(()=>{openSheet(null);save();});
    await page.reload();
    await page.waitForFunction(()=>S?.w26?.own?.tree && S.w26.own.lights && S.w26.own.signGarland);
    const saved=await page.evaluate(()=>({claimed:S.sz.claimed.p.includes(49),
      mood:S.staff.find(s=>s.id==='winter-test-worker').mood}));
    assert.deepEqual(saved,{claimed:true,mood:75});
    assert.deepEqual(errors,[]);
    assert.deepEqual(missing,[]);
    console.log('PASS: bare centered tree, layered rewards and costumes, visual props, winter badges, both 49th-tier mood rewards and reload.');
  } finally {
    await browser.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
