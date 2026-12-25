const assert = require('node:assert/strict');
const { execFileSync } = require('node:child_process');
const { chromium, devices } = require('playwright');
const { acceptLegal } = require('./legal-fixture.cjs');

const origin = process.env.BC_TEST_URL || 'http://127.0.0.1:8770';

(async () => {
  const browser = await chromium.launch({executablePath:'/usr/bin/chromium', args:['--no-sandbox']});
  const errors = [];
  try {
    async function open(baseline = false) {
      const page = await browser.newPage({...devices['iPhone SE']});
      page.on('pageerror', e => errors.push(e.message));
      await page.addInitScript(() => {
        localStorage.setItem('bc_age18','1');
        window.Telegram = {WebApp:{initData:'fixture',initDataUnsafe:{user:{id:12345}},
          ready(){},expand(){},onEvent(){},setHeaderColor(){},setBackgroundColor(){},
          disableVerticalSwipes(){},enableClosingConfirmation(){},BackButton:{show(){},hide(){},onClick(){}}}};
      });
      const html = baseline ? execFileSync('git',['show','968f12f9236b9279a7089864a159cce5d57b1cb1:index.html'],{encoding:'utf8',maxBuffer:12e6}) : null;
      await page.route('**/*', route => {
        const url = new URL(route.request().url());
        if (url.hostname==='telegram.org') return route.fulfill({contentType:'text/javascript',body:''});
        if (url.origin!==origin) return route.abort();
        if (url.pathname.startsWith('/api/')) return route.fulfill({json:{
          ok:true,exists:false,adminTest:false,ops:[],maint:{on:false},interiors:[],skins:[],
          extras:[],passes:[],lux:[],top:[],
        }});
        if(html&&url.pathname==='/')return route.fulfill({contentType:'text/html; charset=utf-8',body:html});
        return route.continue();
      });
      await page.goto(origin+'/');
      return page;
    }
    const candidate=await open();
    await candidate.locator('#own').fill('Районная кофейня');
    await acceptLegal(candidate);
    await candidate.locator('#quick').click();
    await candidate.getByRole('button',{name:'Поехали',exact:true}).click();
    await candidate.waitForFunction(()=>document.querySelector('#app.game')&&S?.c?.bc2WelcomeTree);
    const tree=await candidate.evaluate(()=>{
      const decoration=decorOwned().find(x=>x.id==='tree');
      const before=decorMul('traffic');
      addDecor('tree');
      return {id:decoration.id,stock:decorOwned().filter(x=>x.id==='tree').length,bonus:decorMul('traffic')/before,key:KEY};
    });
    assert.deepEqual(tree,{id:'tree',stock:1,bonus:1.03,key:'brewcrew_max13'});
    await candidate.evaluate(()=>{while(modals.length)closeModal();});
    for(const viewport of [{width:320,height:568},{width:390,height:844}]){
      await candidate.setViewportSize(viewport);
      for(const entry of ['.dockb[data-s="up"]','.dockb[data-s="district"]','.district-gear']){
        await candidate.evaluate(()=>{while(modals.length)closeModal();});
        try{await candidate.locator(entry).click({timeout:5000});}catch(error){
          const overlay=await candidate.locator('#modalRoot').textContent();
          throw new Error(entry+' blocked: '+overlay,{cause:error});
        }
        await candidate.locator('#panel').waitFor();
        const bounds=await candidate.locator('#panel').boundingBox();
        assert(bounds&&bounds.width>0&&bounds.x+bounds.width<=viewport.width+1,entry);
        await candidate.evaluate(()=>openSheet(null));
      }
    }
    const contentSurface=await candidate.evaluate(()=>{
      openSheet('hall','owner');
      const year=document.querySelector('#yearScore');
      return {contract:!!year, blogger:['bl_start','bl_visit','bl_review','w_blogger'].every(id=>EV[id].remote),
        chapter:EV.bl_start.o.every(option=>option.fx.st.next[1]==='bl_visit'),
        visitorBosses:BOSSES.some(event=>['critic','michelin'].includes(event.id))};
    });
    assert.deepEqual(contentSurface,{contract:true,blogger:true,chapter:true,visitorBosses:false});
    await candidate.evaluate(()=>{
      openSheet(null);
      while(modals.length)closeModal();
      queueModal({kind:'gmenu',g:{gid:12345,ask:'near_0',state:'sit',wait:0,patience:55}},true);
    });
    await candidate.waitForFunction(()=>performance.now()-MODAL_AT>=450);
    await candidate.getByRole('button',{name:'Предложить быстрый заказ',exact:true}).click();
    assert.deepEqual(await candidate.evaluate(()=>[S.bcNeighbors[0].visits,S.bcNeighbors[0].last]),[1,'talk']);
    console.log('PASS mobile navigation, first-login tree, district contract card, recurring guest and remote review continuity.');

    const simulate = p => p.evaluate(() => {
      HOOK.quiet = true;
      HOOK.event = HOOK.modal = HOOK.toast = HOOK.struct = HOOK.sfx = () => {};
      window.__econ2 = true;
      return [
        {level:1, upg:0, orders:42, roles:['Бариста']},
        {level:12, upg:4, orders:150, roles:['Бариста','Кассир','Повар']},
        {level:30, upg:8, orders:360, roles:['Бариста','Бариста','Кассир','Повар','Мойщица','Официант']},
      ].map(({level,upg,orders,roles}) => {
        Math.random = () => .5;
        S = newState('Симуляция', 'msk');
        ledgerize(S);
        Object.assign(S,{level,money:3000000,restock:false,hours:{open:8,close:20}});
        S.debt.loan = 130000;
        S.flags.noSupplierEv = true;
        for (const k of ['machine','storage','showcase','tables']) room('main').upg[k] = upg;
        S.staff = roles.map(role=>{
          const person = makeStaff(role,{quirk:'none'});
          Object.assign(person,{room:'main',today:'work',sched:'every',contract:'white',quirk:'none'});
          return person;
        });
        const totals = {rev:0,wages:0,rent:0,tax:0,supply:0,interest:0,failed:0};
        const samples = [];
        for(let day=1;day<=30;day++){
          S.day=day; S.gm=480; S.isOpen=true; S.tasks=[];
          S.fin.today.open=S.money;
          for(const k of ['beans','milk','cups']){
            const packs = packsToFull(k);
            if(packs>0)orderStock(k,packs,'normal');
          }
          for(let minute=0;minute<720;minute++){
            if(minute===60)deliver();
            if(Math.floor((minute+1)*orders/720)>Math.floor(minute*orders/720)){
              if(sellOne('main',{offline:true})?.fail)totals.failed++;
            }
            if(typeof bc2PayrollMinute==='function')bc2PayrollMinute();else bcPayrollMinute();
            S.gm++;
          }
          closeDay();
          const f=S.fin.hist[0];
          for(const k of ['rev','wages','rent','tax','supply'])totals[k]+=f[k]||0;
          totals.interest+=f.L.out.interest||0;
          if([1,7,30].includes(day))samples.push({day,balance:Math.round(S.money),debt:S.debt.loan,
            ...Object.fromEntries(Object.entries(totals).map(([k,v])=>[k,Math.round(v)]))});
        }
        return {level,samples};
      });
    });
    const original=await open(true);
    const simulations = await Promise.all([simulate(original),simulate(candidate)]);
    for (const profiles of simulations) for (const profile of profiles) {
      assert.deepEqual(profile.samples.map(x=>x.day),[1,7,30]);
      assert(profile.samples.every(x=>Number.isFinite(x.balance)&&x.rev>0&&x.tax>0&&x.wages>0&&x.supply>0));
      assert(profile.samples[2].debt<profile.samples[0].debt);
    }
    assert.deepEqual(simulations[1],simulations[0]);
    console.log('PASS economy: original and update match at levels 1, 12, 30 and at 1, 7, 30 days.');

    const storyResult = await candidate.evaluate(() => {
      const arcs = window.BrewCrewDistrictStories;
      const allLines = Object.values(window.BrewCrewDistrictDialogue).flat();
      const results = [];
      for (const arc of arcs) {
        const ends = [];
        for (const high of [true, false]) {
          S = newState('Сюжет', 'msk');
          S.level = 60;
          S.day = 30;
          S.isOpen = true;
          S.money = 1000000;
          S.bc22Story = {last:0,arcs:Object.fromEntries(window.bc22StoryTest.stories
            .filter(other=>other.id!==arc.id).map(other=>[other.id,{done:1}]))};
          HOOK.quiet = false;
          HOOK.modal = HOOK.struct = HOOK.sfx = () => {};
          for (const [chapter, entry] of arc.chap.entries()) {
            window.bc22StoryTest.tick();
            window.bc22StoryTest.tick();
            const id = 'bc22_'+arc.id+'_'+chapter;
            const incidents = S.incidents.filter(x=>x.id===id);
            if (incidents.length!==1) throw Error('Неверное расписание '+id);
            const [incident] = incidents;
            expireIncident(incident);
            const scores = entry[2].map(option=>option[1]);
            const best = scores.indexOf(high?Math.max(...scores):Math.min(...scores));
            const first = resolveIncident(incident,best,false);
            const replay = resolveIncident(incident,best,false);
            if (!first.out || replay.title!=='Событие завершилось') throw Error('Повтор главы '+id);
            window.bc22StoryTest.tick();
            if(S.incidents.some(x=>x.id.startsWith('bc22_')))throw Error('Следующая глава открылась в тот же день '+id);
            S = JSON.parse(snapshot());
            S.day++;
          }
          const record = S.bc22Story.arcs[arc.id];
          if(record.step!==arc.chap.length||record.decisions.length!==arc.chap.length)throw Error('Потерян прогресс '+arc.id);
          const effect = arc.final[high?0:1];
          if(!S.mods.some(mod=>mod.label===effect[3]&&mod.mul===effect[1]))throw Error('Нет последствий '+arc.id);
          ends.push(record.end);
        }
        results.push([arc.id,...ends]);
      }
      S = newState('Реплики', 'msk');
      Math.random = () => 0.5;
      rt('main').queue = Array.from({length:5},()=>({wait:5}));
      const queue = districtGuestLine(rt('main'));
      const tired = roleLine({room:'main',role:'Бариста',fatigue:95});
      return {results, lines:allLines.length, unique:new Set(allLines).size,
        queue:window.BrewCrewDistrictDialogue.queue.includes(queue), tired:window.BrewCrewDistrictDialogue.tired.includes(tired)};
    });
    assert.equal(storyResult.results.length,15);
    assert.equal(new Set(storyResult.results.map(r=>r[0])).size,15);
    assert(storyResult.results.every(r=>r[1]==='Договорились'&&r[2]==='Не договорились'));
    assert.equal(storyResult.lines,200);
    assert.equal(storyResult.unique,200);
    assert(storyResult.queue&&storyResult.tired);
    console.log('PASS content: 15 four-chapter arcs, two alternate endings per arc, durable decisions and effects, 200 distinct contextual lines.');

    assert.deepEqual(errors,[]);
  } finally { await browser.close(); }
})().catch(err=>{console.error(err);process.exitCode=1;});
