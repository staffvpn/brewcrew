const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { resolve } = require('node:path');
const { chromium, devices } = require('playwright');

const origin = process.env.BC_TEST_URL || 'http://127.0.0.1:8770';

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || '/usr/bin/chromium', args: ['--no-sandbox'] });
  const errors = [];
  async function open(path, fixture = {}, recovery = null) {
    const p = await browser.newPage({ ...devices[fixture.device || 'iPhone 13'] });
    p.on('pageerror', e => errors.push(e.message));
    await p.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (recovery && url.origin === 'https://brewcrew.pages.dev') {
        if (url.pathname === '/api/recovery') {
          recovery.calls.push({method:route.request().method(), body:route.request().postDataJSON()});
          return route.fulfill(recovery.offline
            ? { status: 503, json:{ok:false} }
            : { json: {ok:true,exists:true,saves:[recovery.save]} });
        }
        if (url.pathname === '/bc2/') return route.fulfill({
          contentType: 'text/html; charset=utf-8', body:await readFile(resolve(__dirname,'../bc2/index.html')),
        });
        if (!url.pathname.startsWith('/api/')) return route.abort();
        recovery.other.push(url.pathname);
      }
      if (url.pathname.startsWith('/api/')) return route.fulfill({ json: {
        ok: true, exists: false, adminTest: false, ops: [], maint: { on: false },
        interiors: [], skins: [], extras: [], passes: [], lux: [], top: [],
      } });
      if (url.hostname === 'telegram.org') return route.fulfill({ body: '', contentType: 'text/javascript' });
      return url.origin === origin ? route.continue() : route.abort();
    });
    await p.addInitScript(({ uid, save, mode }) => {
      window.Telegram = { WebApp: {
        initData: 'fixture-only', initDataUnsafe: { user: { id: uid || 12345 } },
        ready() {}, expand() {}, onEvent() {}, setHeaderColor() {}, setBackgroundColor() {},
        disableVerticalSwipes() {}, isVersionAtLeast() { return false; },
        BackButton: { show() {}, hide() {}, onClick() {} },
        CloudStorage: { getItem(_, cb) { cb(null, ''); }, getItems(_, cb) { cb(null, {}); }, setItem() {} },
      } };
      if (save && !localStorage.getItem('brewcrew_max13')) {
        localStorage.setItem('brewcrew_max13', JSON.stringify(save));
        localStorage.setItem('bc_save_choice', JSON.stringify({user: 12345}));
      }
      if (mode && !sessionStorage.getItem('mode-initialized')) {
        localStorage.setItem('bc2old:trial20.12345.mode', mode);
        localStorage.setItem('bc2old:trial20.12345.economySeen', '1');
        localStorage.setItem('bc2old:bc_age18', '1');
        sessionStorage.setItem('mode-initialized', '1');
      }
    }, fixture);
    await p.goto((recovery ? 'https://brewcrew.pages.dev' : origin) + path);
    return p;
  }
  try {
    const main = await open('/');
    const base = await open('/bc2/', { mode: 'base' });
    async function accounting(p) {
      await p.waitForFunction(() => typeof closeDay === 'function' && typeof newState === 'function');
      return p.evaluate(() => {
        HOOK.quiet = true;
        HOOK.event = HOOK.modal = HOOK.toast = () => {};
        Math.random = () => 0.5;
        window.__rel10 = true;
        window.__econ2 = true;
        function fresh() {
          S = newState('Тест', 'msk');
          ledgerize(S);
          S.hours = {open: 0, close: 24};
          S.staff = []; S.tasks = []; S.pending = []; S.mods = []; S.isOpen = true;
          S.money = 10000000;
          S.fin.today = blankFin();
          S.fin.today.open = S.money;
        }
        fresh();
        S.fin.today.rev = 1000000;
        income(1000000, 'sales');
        S.fin.taxAcc = 50000;
        S.roast = { cond: 100 };
        S.debt.loan = 130000;
        closeDay();
        const f = S.fin.hist[0];
        const result = {
          revenue: f.rev, wages: f.wages, tax: f.tax, taxable: S.c.shiftTax.revenue,
          packedSales: f.L.in.sales, principal: f.L.out.loan, interest: f.L.out.interest,
          debt: S.debt.loan, earned: S.c.earnedRun, rawTaxNewDay: S.fin.taxAcc,
        };
        const before = S.money; const len = S.fin.hist.length;
        closeDay();
        result.replay = before === S.money && len === S.fin.hist.length;
        // The roastery is a daily cost, not per reopen on the same day.
        S.isOpen = true;
        closeDay();
        result.reopenWages = S.fin.hist[0].wages;
        result.reopenPrincipal = S.fin.hist[0].L?.out?.loan || 0;
        result.inspection = {};
        for (const [kind, violations] of [['san', s => { s.flags.medbad = 1; }], ['fire', s => { s.rooms[0].upg.safety = 0; }]]) {
          for (const random of [0, 0.5, 0.99999]) {
            fresh();
            violations(S);
            Math.random = () => random;
            inspectionResult(kind, 'honest');
            result.inspection[kind+random] = S.fin.today.fines;
          }
        }
        fresh();
        S.staff = [{name:'Тест', contract:'grey', sched:'every'}];
        inspectionResult('labor', 'honest');
        result.inspection.labor = S.fin.today.fines;
        return result;
      });
    }
    const original = await accounting(main);
    const candidate = await accounting(base);
    const { reopenWages, reopenPrincipal, ...settled } = candidate;
    const { reopenWages: _a, reopenPrincipal: _b, ...reference } = original;
    assert.deepEqual(settled, reference);
    assert.equal(candidate.revenue, 1030000);
    assert.equal(candidate.wages, 6000);
    assert.equal(candidate.taxable, 1030000);
    assert.equal(candidate.principal, 2080);
    assert.equal(candidate.interest, 3120);
    assert.equal(candidate.debt, 127920);
    assert.equal(candidate.replay, true);
    assert.equal(reopenWages, 0);
    assert.equal(reopenPrincipal, 0);
    assert.equal(candidate.inspection.san0, 30000);
    assert.equal(candidate.inspection['fire0.99999'], 60000);
    assert.equal(candidate.inspection.labor, 10000);
    console.log('PASS economics: roastery, taxable turnover, story debt, inspection fines, no double settlement.');

    const fixture = await main.evaluate(() => {
      S = null;
      const d = newState('Копия кофейни', 'msk');
      S = d;
      d.money = 732401; d.debt.loan = 130000;
      d.staff.push(makeStaff('Бариста', {quirk:'none'}));
      d.staff.at(-1).lvl = 4;
      d.rooms[0].upg.machine = 2;
      d.skinOwned = {'frame:gold':1};
      d.savedAt = Date.now();
      d.streak = { last: new Date(Date.now()+10800000).toISOString().slice(0,10), n:4, best:4, got:{} };
      return JSON.parse(JSON.stringify(d));
    });
    const copied = await open('/bc2/', {save: fixture});
    assert.equal(await copied.locator('#boot').count(), 0);
    await copied.locator('#age18').click();
    await copied.getByRole('button', {name:'Копия моей кофейни', exact:true}).click();
    await copied.waitForFunction(() => globalThis.document.querySelector('#app.game') && S?.name === 'Копия кофейни');
    const check = () => copied.evaluate(() => ({
      money:S.money, debt:S.debt.loan, staff:S.staff.some(x => !x.isYou && x.lvl===4),
      machine:S.rooms.find(x=>x.id==='main').upg.machine,
      importedFrame:S.skinOwned['frame:gold'], base:JSON.stringify(window.bc20Source()),
    }));
    assert.deepEqual(await check(), {
      money:732401, debt:130000, staff:true, machine:2, importedFrame:1, base:JSON.stringify(fixture),
    });
    await copied.reload();
    await copied.waitForFunction(() => globalThis.document.querySelector('#app.game') && S?.name === 'Копия кофейни');
    assert.equal((await check()).money, 732401);
    assert.equal((await check()).base, JSON.stringify(fixture));

    const hallFixture = await main.evaluate(baseSave => {
      const hall = newRoom('hall2');
      hall.upg.tables = 2;
      hall.upg.decor = 1;
      baseSave.rooms.push(hall);
      baseSave.staff.at(-1).room = 'hall2';
      baseSave.cine = { proj:true, sofa:true, on:false };
      delete baseSave.c.hall2Retired;
      return baseSave;
    }, fixture);
    const hallCopy = await open('/bc2/', {save:hallFixture});
    await hallCopy.locator('#age18').click();
    await hallCopy.getByRole('button', {name:'Копия моей кофейни', exact:true}).click();
    const checkHall = async () => {
      await hallCopy.waitForFunction(() => S?.c?.hall2Retired && document.querySelector('#app.game'));
      const migrated = await hallCopy.evaluate(() => ({
        amount:S.c.hall2Retired.amount, hall:S.rooms.some(r=>r.id==='hall2'),
        assigned:S.staff.at(-1).room, money:S.money, refund:S.fin.today.L.in.refunds,
      }));
      assert.deepEqual(migrated, {amount:12675500,hall:false,assigned:'main',money:13407901,refund:12675500});
    };
    await checkHall();
    await hallCopy.evaluate(() => save());
    await hallCopy.reload();
    await checkHall();
    console.log('PASS retired hall: original value, staff reassignment and one ledger refund after reload.');

    const wrong = await open('/bc2/', {uid:54321, save:fixture, device:'iPhone SE'});
    await wrong.locator('#age18').click();
    assert.equal(await wrong.getByRole('button', { name:'Копия моей кофейни',exact:true }).count(), 0);
    await wrong.getByRole('button', { name:'Демо · 1 млн ₽',exact:true }).waitFor();
    const clean = await open('/bc2/');
    await clean.locator('#age18').click();
    await clean.getByRole('button', { name:'Демо · 1 млн ₽',exact:true }).waitFor();
    const sandbox = await copied.evaluate(async () => Promise.all([
      '/api/invoice', '../api/purchases',
      new URL('/api/save', location.href),
      new Request(new URL('/api/bc2badges', location.href), { method:'POST' }),
    ].map(async input => (await fetch(input)).json())));
    assert.equal(await copied.evaluate(() => navigator.sendBeacon('../api/save', '{}')), false);
    assert.equal(await copied.evaluate(() => hasDecor('tree')), true);

    await copied.evaluate(() => {
      S = null;
      localStorage.removeItem(KEY);
      localStorage.removeItem(KEY+'_backup');
      localStorage.removeItem(KEY+'_preMvp1');
      localStorage.removeItem(KEY+'_preMvp2');
    });
    await copied.reload();
    await copied.getByText('Не удалось открыть сохранение.', {exact:false}).waitFor();
    assert.equal(await copied.locator('#own').count(), 0);
    assert(sandbox.every(r => r.sandbox === true && !r.ok));
    assert.equal(await clean.getByRole('button',{name:'Найти сохранение на сервере'}).count(),0);
    const recovery = {save:fixture,calls:[],other:[],offline:true};
    const remote = await open('/bc2/', {}, recovery);
    await remote.locator('#age18').click();
    const lookup = remote.getByRole('button',{name:'Найти сохранение на сервере'});
    assert.equal(recovery.calls.length,0);
    await lookup.click();
    await remote.getByText('Не удалось проверить сервер.', {exact:false}).waitFor();
    assert.equal(await remote.getByRole('button',{name:'Открыть копию #1'}).count(),0);
    recovery.offline = false;
    await lookup.click();
    await remote.getByRole('heading',{name:fixture.name}).waitFor();
    assert.equal(await remote.evaluate(() => localStorage.getItem('trial20.12345.mode')),null);
    await remote.getByRole('button',{name:'Открыть копию #1'}).click();
    await remote.waitForFunction(() => document.querySelector('#app.game') && S?.name === 'Копия кофейни');
    assert.deepEqual(await remote.evaluate(() => ({
      money:S.money, debt:S.debt.loan, mode:localStorage.getItem('trial20.12345.mode'), live:window.bc20Source(),
    })),{money:732401,debt:130000,mode:'cloudcopy',live:null});
    await remote.reload();
    await remote.waitForFunction(() => document.querySelector('#app.game') && S?.name === 'Копия кофейни');
    assert.deepEqual(recovery.calls,[
      {method:'POST',body:{initData:'fixture-only'}},{method:'POST',body:{initData:'fixture-only'}},
    ]);
    assert(!recovery.other.some(url => ['/api/invoice','/api/purchases','/api/save'].includes(url)));
    console.log('PASS cross-device preview: explicit signed recovery, safe retry, opt-in copy, reload, no original writes or purchase calls (mock server).');
    assert.deepEqual(errors, []);
    console.log('PASS migration: age gate, copied old profile/reload, unchanged original, account isolation, fresh-device fallback, sandbox purchases.');
  } finally { await browser.close(); }
})().catch(err => { console.error(err); process.exitCode = 1; });
