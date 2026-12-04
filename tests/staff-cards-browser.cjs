const { chromium } = require('playwright');
const assert = require('assert');
const { acceptLegal } = require('./legal-fixture.cjs');

(async () => {
  const browser = await chromium.launch({ executablePath: '/usr/bin/chromium', headless: true, args: ['--no-sandbox'] });
  const p = await browser.newPage({ ignoreHTTPSErrors: true, viewport: { width: 390, height: 844 } });
  const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.addInitScript(() => {
    window.Telegram = { WebApp: {
      initData: 'fixture', initDataUnsafe: { user: { id: 12345 } }, ready() {}, expand() {}, onEvent() {},
      setHeaderColor() {}, setBackgroundColor() {}, disableVerticalSwipes() {}, enableClosingConfirmation() {},
      BackButton: { show() {}, hide() {}, onClick() {} }, HapticFeedback: { impactOccurred() {}, notificationOccurred() {}, selectionChanged() {} }
    } };
  });
  await p.route('**/telegram-web-app.js*', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
  // Every server call is mocked, including when checking a deployed build.
  await p.route('**/api/**', r => r.fulfill({ contentType: 'application/json', body: JSON.stringify({
    ok: true, exists: false, adminTest: false, ops: [], maint: { on: false }, interiors: [], skins: [], extras: [], passes: [], lux: [], top: []
  }) }));
  await p.goto(process.env.BC_TEST_URL || 'http://127.0.0.1:8770/');
  await p.locator('#own').fill('Новые сотрудники');
  await acceptLegal(p);
  await p.locator('#quick').click();
  await p.getByRole('button', { name: 'Поехали', exact: true }).click();
  await p.waitForFunction(() => window.BrewCrewStaffSkins?.ready() && !!S);

  const cards=await p.evaluate(()=>{
    const crew=[S.staff.find(s=>s.isYou)];
    const noyabrina=makeStaff('Бариста',{sex:'f',quirk:'none'});
    Object.assign(noyabrina,{name:'Шеф Ноябрина',szLeg:'2026-11',prize:true,room:'main',today:'work'});
    S.staff.push(noyabrina);
    for(const role of ['Бариста','Кассир','Официант','Мойщица','Повар'])for(const sex of ['m','f']){
      const s=makeStaff(role,{sex,quirk:'none'});
      Object.assign(s,{sex,role,name:'Тест · '+role,room:'main',today:'work'});
      S.staff.push(s);crew.push(s);
    }
    crew.push(S.staff.find(s=>s.name==='Шеф Ноябрина'));
    return crew.filter(Boolean).map(s=>{
      while(modals.length)closeModal();
      queueModal({kind:'staff',sid:s.id},true);
      const frame=document.querySelector('#modalRoot .u7p'),canvas=frame?.querySelector('canvas');
      const metrics=document.querySelectorAll('#modalRoot .u7kv > div').length;
      if(!canvas)return {role:s.role,sex:s.sex,portrait:false,metrics};
      const {width,height}=canvas,rgba=canvas.getContext('2d').getImageData(0,0,width,height).data;
      let top=height,bottom=-1,left=width,right=-1;
      for(let y=0;y<height;y++)for(let x=0;x<width;x++)if(rgba[(y*width+x)*4+3]>=32){
        top=Math.min(top,y);bottom=Math.max(bottom,y);left=Math.min(left,x);right=Math.max(right,x);
      }
      return {role:s.role,sex:s.sex,portrait:true,metrics,width,height,top,bottom,left,right};
    });
  });
  for(const card of cards){
    assert(card.portrait&&card.metrics===4,JSON.stringify(card));
    assert(card.width===66&&card.height===96&&card.bottom===95&&card.top>=8&&card.top<=16,JSON.stringify(card));
    assert(Math.abs((card.left+card.right)/2-32.5)<2,JSON.stringify(card));
  }
  assert.equal(cards.length,12,'Expected owner, 10 role/gender combinations and the seasonal legend');
  if(process.env.BC_CARD_SCREENSHOT)await p.screenshot({path:process.env.BC_CARD_SCREENSHOT});
  assert.deepEqual(errors,[]);
  await browser.close();
  console.log('PASS staff cards: all roles, both genders, owner and seasonal legend share a normalized portrait and stats grid.');
})().catch(e=>{console.error(e);process.exit(1);});
