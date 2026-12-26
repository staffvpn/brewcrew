const assert = require('node:assert/strict');
const { chromium } = require('playwright');
const { acceptLegal } = require('./legal-fixture.cjs');

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 430, height: 880 }, ignoreHTTPSErrors: true });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => {
      window.Telegram = { WebApp: { initData: 'checkout-fixture', initDataUnsafe: { user: { id: 12345 } },
        ready() {}, expand() {}, onEvent() {}, setHeaderColor() {}, setBackgroundColor() {}, disableVerticalSwipes() {}, enableClosingConfirmation() {},
        BackButton: { show() {}, hide() {}, onClick() {} }, HapticFeedback: { impactOccurred() {}, notificationOccurred() {}, selectionChanged() {} }
      } };
    });
    await page.route('**/telegram-web-app.js*', r => r.fulfill({ body: '', contentType: 'text/javascript' }));
    await page.route('**/api/**', r => {
      const headers = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, OPTIONS' };
      return r.request().method() === 'OPTIONS' ? r.fulfill({ status: 204, headers }) : r.fulfill({ headers, json: {
        ok: true, exists: false, adminTest: false, ops: [], maint: { on: false }, interiors: [], skins: [], extras: [], passes: [], lux: [], top: []
      } });
    });
    await page.goto(process.env.BC_TEST_URL || 'http://127.0.0.1:9202/');
    await page.locator('#own').fill('Две кассы');
    await acceptLegal(page);
    await page.locator('#quick').click();
    await page.getByRole('button', { name: 'Поехали', exact: true }).click();
    const run = await page.evaluate(() => {
      const check = (value, message) => { if (!value) throw Error(message); };
      while (modals.length) closeModal();
      S.isOpen = true; S.hours = { open: 0, close: 24 }; S.gm = 600; S.closedUntil = 0;
      S.skinOwned['room:wide'] = 1; S.skinOwned['kassa:second'] = 1; S.skin.kassa = 'second';
      // Test automatic handoff here. A manual recipe ticket holds its guest at the till.
      S.regs = []; S.incidents = []; S.brewLeft = 7;
      S.staff = ['m','f'].map((sex,i) => {
        const person = makeStaff('Кассир', { sex, quirk: 'none' });
        return Object.assign(person, { sex, room: 'main', today: 'work', lvl: i ? 1 : 12, distract: null,
          lateUntil: 0, breakUntil: 0, away: false, shiftWindow: 'full', mood: 80, fatigue: 0 });
      });
      applySkins(); syncScene('main');
      check(hasReg2(), 'The second register must be equipped');
      const r = rt('main');
      r.guests=[]; r.queue=[]; r.pickup=[]; r.jobs=[]; r.checkouts=null; r.spawnT=100000;
      const add = (x,y) => {
        spawnGuest('main',null,true);
        const g=r.queue.at(-1);
        Object.assign(g,{x,y,state:'toQueue',prog:0,kind:'norm',dumb:false,wait:0,patience:10000,pet:null});
        return g;
      };
      const guests = [add(226,268),add(265,266),add(305,310),add(326,340)];
      const served=[];
      const order=completeOrder;
      completeOrder=function(id,guest,tapped){
        const station=checkoutIndex(r,guest);
        const number=guest.orders||0;
        const result=order.apply(this,arguments);
        if(guests.includes(guest)&&(guest.orders||0)>number)served.push([guests.indexOf(guest),station]);
        return result;
      };
      try{
        let both=false;
        for(let i=0;i<2200&&served.length<4;i++){
          simRoom('main',.025);
          if(r.checkouts?.[0]?.guest===guests[0]&&r.checkouts[1]?.guest===guests[1]&&guests[0].prog>.02&&guests[1].prog>.02&&guests[0].prog!==guests[1].prog)both=true;
        }
        check(both,'Both cashiers must progress different guests at their own rates');
        check(served.length===4&&new Set(served.map(([g])=>g)).size===4,'Every guest must be billed exactly once: '+JSON.stringify(served));
        check(served.some(([,slot])=>slot===0)&&served.some(([,slot])=>slot===1),'Both cashiers must finish orders');
        const newGuests=[add(226,258),add(270,258),add(306,300)];
        simRoom('main',.025);
        check(r.checkouts[0].guest===newGuests[0]&&r.checkouts[1].guest===newGuests[1],'Both desks must take the front two customers');
        const [a,b]=newGuests;
        check(bcTapServiceGuest('main',r,b.x,b.y-24),'Second guest can be tapped');
        check(r.queue.includes(a)&&!r.queue.includes(b)&&b.orders===1,'Second desk charged the wrong customer');
        S.staff[1].distract={kind:'phone',until:Date.now()+30000};
        simRoom('main',.025);
        check(!r.checkouts?.[1]&&r.queue.includes(newGuests[2]),'Guests must wait when the second cashier is unavailable');
        S.skin.kassa='none';
        simRoom('main',.025);
        check(!r.checkouts,'Switching to one register must return to a single queue');
        return served;
      }finally{completeOrder=order;}
    });
    assert.equal(run.length,4);
    assert.deepEqual(errors,[]);
    console.log('PASS parallel checkout: four distinct orders, independent progress, manual second register, an unavailable cashier and return to one register.');
  } finally { await browser.close(); }
})().catch(e => { console.error(e); process.exitCode = 1; });
