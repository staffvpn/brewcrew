// Run with Playwright and its Chromium installation, or pass CHROMIUM.
const {chromium}=require('playwright'),fs=require('fs'),path=require('path'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||undefined});
 try{
  const p=await browser.newPage({viewport:{width:375,height:720}}),errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  const root=path.resolve(__dirname,'..');
  await p.route('**/*',r=>{
   const u=new URL(r.request().url()),f=path.resolve(root,'.'+u.pathname);
   if(u.origin!=='https://test.invalid'||!f.startsWith(root+path.sep)||!fs.existsSync(f)||!fs.statSync(f).isFile())return r.abort();
   if(u.pathname==='/index.html')return r.fulfill({contentType:'text/html',body:fs.readFileSync(f,'utf8').replace(/BrewCrewLegal\.install\(\);[\s\S]*?(?=<\/script>)/,'')});
   return r.fulfill({path:f});
  });
  await p.goto('https://test.invalid/index.html');
  await p.addScriptTag({path:path.join(__dirname,'shift-checks.js')});
  for(const width of [320,375,390,430]){
   await p.setViewportSize({width,height:760});
   for(const tab of ['stock','tasks','team','menu']){
    const result=await p.evaluate(t=>{
     openSheet('hall',t);const panel=document.getElementById('panel');
     return {overflow:panel.scrollWidth-panel.clientWidth,buttons:[...document.querySelectorAll('.dockb')].filter(e=>e.offsetWidth).map(e=>e.getBoundingClientRect().height)};
    },tab);
    assert.ok(result.overflow<=1,tab+' '+width);
    assert.equal(result.buttons.length,4);
    assert.ok(result.buttons.every(h=>h>=44&&h<=70));
   }
  }
  assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
