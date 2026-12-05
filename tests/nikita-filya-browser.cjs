const { chromium } = require('playwright');
const assert = require('assert');
const { acceptLegal } = require('./legal-fixture.cjs');

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });
  const p = await b.newPage({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 } });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => {
    window.Telegram = { WebApp: { initData: 'fixture', initDataUnsafe: { user: { id: 12345 } },
      ready() {}, expand() {}, onEvent() {}, setHeaderColor() {}, setBackgroundColor() {}, disableVerticalSwipes() {}, enableClosingConfirmation() {},
      BackButton: { show() {}, hide() {}, onClick() {} }, HapticFeedback: { impactOccurred() {}, notificationOccurred() {}, selectionChanged() {} }
    } };
  });
  await p.route('**/telegram-web-app.js*', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await p.route('**/api/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({
    ok: true, exists: false, adminTest: false, ops: [], maint: { on: false }, interiors: [], skins: [], extras: [], passes: [], lux: [], top: []
  }) }));
  await p.goto(process.env.BC_TEST_URL || 'http://127.0.0.1:8770/');
  await p.locator('#own').fill('Никита и Филя');
  await acceptLegal(p);
  await p.locator('#quick').click();
  await p.getByRole('button', { name: 'Поехали', exact: true }).click();
  await p.waitForFunction(() => !!S);
  const state = await p.evaluate(() => {
    while (modals.length) closeModal();
    S.nik = {n: 3, next: 0, nextDay: 0, drink: true};
    S.level = 8;
    S.hours = {open: 0, close: 24};
    S.isOpen = true;
    openSheet('hall','guests');
    return [typeof window.BrewCrewNikita, typeof window.BrewCrewNikitaArt,
      typeof window.nikitaForce, typeof window.filaForce, typeof window.leraForce, isUnlocked('filya_filter')];
  });
  assert.deepEqual(state, ['undefined','undefined','undefined','undefined','undefined',true]);
  const tile = p.locator('[data-blogger="nikita"]');
  if (!(await tile.count())) await p.locator('[data-guest-pane="cafe"]').click();
  await tile.evaluate(button=>{ while(modals.length) closeModal(); button.click(); });
  const dialog = p.locator('#modalRoot [role=dialog]');
  assert.match(await dialog.innerText(), /Никита и Филя/);
  assert.match(await dialog.innerText(), /Штампы: 3 из 5/);
  assert.equal(await dialog.getByRole('textbox').count(), 0);
  assert.equal(await dialog.getByRole('button', {name:'Посмотреть прогулку'}).count(), 0);
  await p.locator('[data-blogger="masha_terrier"]').evaluate(button=>{ while(modals.length) closeModal(); button.click(); });
  assert.match(await dialog.innerText(),/Лера/);
  assert.match(await dialog.innerText(),/Визиты завершились/);
  assert.deepEqual(errors, []);
  await b.close();
  console.log('PASS Nikita and Filya: guest card only, no scene actors, earned rewards preserved.');
})().catch(err => { console.error(err); process.exit(1); });
