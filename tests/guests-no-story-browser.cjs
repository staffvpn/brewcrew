const {chromium}=require('playwright'),assert=require('assert');const {acceptLegal}=require('./legal-fixture.cjs');
(async()=>{const browser=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']}),p=await browser.newPage({viewport:{width:390,height:844}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
await p.addInitScript(()=>{localStorage.setItem('bc_age18','1');window.Telegram={WebApp:{initData:'fixture',initDataUnsafe:{user:{id:12345}},ready(){},expand(){},onEvent(){},setHeaderColor(){},setBackgroundColor(){},disableVerticalSwipes(){},enableClosingConfirmation(){},BackButton:{show(){},hide(){},onClick(){}},HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}}}};});
await p.route('**/telegram-web-app.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));await p.route('**/api/**',r=>r.fulfill({contentType:'application/json',body:JSON.stringify({ok:true,exists:false,adminTest:false,ops:[],maint:{on:false},interiors:[],skins:[],extras:[],passes:[],lux:[],top:[]})}));
await p.goto('http://127.0.0.1:8770/');await p.locator('#own').fill('Имена и возврат');await acceptLegal(p);await p.locator('#quick').click();await p.getByRole('button',{name:'Поехали',exact:true}).click();await p.waitForFunction(()=>!!S);
await p.evaluate(()=>{
  while(modals.length)closeModal();
  S.tasks=[{kind:'reviews',goal:2,prog:1,reward:6000,day:S.day,label:'Ответить на отзывы'}];
  S.task=S.tasks[0];
  migrateReviewTasks();
  const t=S.tasks[0];
  if(t.kind!=='serve'||t.reward!==6000||t.prog!==1||t.goal!==2)throw Error('Lost task progress');
  for(let i=0;i<60;i++){
    newTasks();
    if(S.tasks.some(t=>t.kind==='reviews'))throw Error('Review task generated');
  }
  S.tasks=[{kind:'serve',goal:1,prog:1,done:true,day:S.day}];
  S.task=S.tasks[0];
  S.story.dl={label:'Сюжетный срок',by:S.day+3};
  S.reviews=[{id:1,stars:2,reply:null,author:'Гость',text:'Тест',day:S.day},
    {id:2,stars:5,reply:'done',replyText:'Старый ответ',author:'Второй',text:'Прекрасно',day:S.day}];
  S.bookNew=7;
  S.rivals=[{id:'old',status:'sale'}];
  S.lera={...S.lera,drink:true};
  S.c.guestStoryTest=1;
  save();
  openSheet('hall','guests');
});
await p.waitForSelector('[data-guest-pane="cafe"]');
assert.equal(await p.locator('#story935').count(),0);
await p.locator('[data-guest-pane="cafe"]').click();
assert.equal(await p.locator('#story935').count(),0);
assert(!/Истории кофейни|Старый ответ|Ответить/.test(await p.locator('#panel').innerText()));
assert.equal(await p.locator('.card.review').count(),0);
assert.match(await p.locator('#panel').innerText(),/Рейтинг кофейни/);
assert(await p.evaluate(()=>!tabBadges(attention()).guests));
const tiles=p.locator('.vip-tile');
assert.equal(await tiles.count(),4);
for(let i=0;i<await tiles.count();i++){
  const tile=tiles.nth(i);
  const lera=(await tile.innerText()).includes('Лера');
  await tile.click();
  const modal=p.locator('#modalRoot');
  await modal.getByText('Зайти в канал',{exact:true}).waitFor();
  assert.equal(await modal.locator('.vip-ev,.eyebrow,.lr-sl').count(),0);
  const portrait=modal.locator('.guest-portrait');
  assert.deepEqual(await portrait.evaluate(img=>[img.clientWidth,img.clientHeight]),[76,112]);
  if(lera)assert.equal(await modal.locator('img').count(),1);
  await p.waitForFunction(()=>performance.now()-MODAL_AT>500);
  await modal.getByText('Закрыть',{exact:true}).click();
}
await p.reload();
await p.waitForFunction(()=>S&&S.c.guestStoryTest);
assert(await p.evaluate(()=>!!S.story.dl&&!tabBadges(attention()).guests&&!S.reviews));
assert.deepEqual(errors,[]);
await browser.close();
console.log('PASS map reviews removed, special guests, saved progress and no phantom badges');
})().catch(e=>{console.error(e);process.exit(1)});
