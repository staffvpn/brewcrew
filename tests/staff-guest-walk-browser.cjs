const {chromium}=require('playwright');
const assert=require('node:assert/strict');
const {acceptLegal}=require('./legal-fixture.cjs');
(async()=>{
 const b=await chromium.launch({executablePath:'/usr/bin/chromium',headless:true,args:['--no-sandbox']});
 const p=await b.newPage({ignoreHTTPSErrors:true,viewport:{width:390,height:844}}),errors=[],requests=[];
 p.on('pageerror',e=>errors.push(e.message));p.on('request',r=>requests.push(r.url()));
 await p.addInitScript(()=>{window.Telegram={WebApp:{initData:'fixture',initDataUnsafe:{user:{id:12345}},ready(){},expand(){},onEvent(){},setHeaderColor(){},setBackgroundColor(){},disableVerticalSwipes(){},enableClosingConfirmation(){},BackButton:{show(){},hide(){},onClick(){}},HapticFeedback:{impactOccurred(){},notificationOccurred(){},selectionChanged(){}}}};});
 await p.route('**/telegram-web-app.js*',r=>r.fulfill({contentType:'text/javascript',body:''}));
 await p.route('**/api/**',r=>r.fulfill({headers:{'access-control-allow-origin':'*','access-control-allow-headers':'*'},contentType:'application/json',body:JSON.stringify({ok:true,exists:false,adminTest:true,ops:[],maint:{on:false},interiors:[],skins:[],extras:[],passes:[],lux:[],top:[]})}));
 const base=process.env.BC_TEST_URL||'http://127.0.0.1:8771/';const target=new URL(base);target.searchParams.set("lab","1");await p.goto(target.href);
 await p.locator('#own').fill('Поставки');await acceptLegal(p);await p.locator('#quick').click();await p.getByRole('button',{name:'Поехали',exact:true}).click();
 await p.waitForFunction(()=>S&&window.BrewCrewQueues);
 await p.evaluate(()=>{while(modals.length)closeModal();openSheet(null);S.isOpen=false;S.hours={open:20,close:22};S.gm=600;});




 await p.waitForFunction(()=>BrewCrewStaffSkins.ready());await p.evaluate(async()=>{window.__currentStaff=new Image();__currentStaff.src=BrewCrewStaffArt.src;await __currentStaff.decode();});
 const art=await p.evaluate(async()=>{while(modals.length)closeModal();openSheet(null);S.isOpen=false;const check=(v,m)=>{if(!v)throw Error(m);},d=BrewCrewStaffArt,im=__currentStaff,canvas=document.createElement('canvas');
 // Pixel checksum of the unchanged idle/work/phone region of the previous atlas.
 canvas.width=1024;canvas.height=1552;
 const g=canvas.getContext('2d');g.drawImage(im,0,0);
 const digest=await crypto.subtle.digest('SHA-256',g.getImageData(0,0,1024,1552).data);
 check(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')==='6572548a4fdeffd1ff0851ba285198c89795d0e521e7aa8036237c597838cb2c','Prior artwork changed');
 const types=[['waiter','Официант','m'],['waiter_f','Официант','f'],['washer_f','Мойщица','f']],dirs={south:['south',false],'south-east':['south-east',false],east:['east',false],'north-east':['north-east',false],north:['north',false],'north-west':['north-east',true],west:['east',true],'south-west':['south-east',true]};let rendered=0,stable=0;
 const original=CanvasRenderingContext2D.prototype.drawImage;try{for(const[kind,role,sex]of types){const s=makeStaff(role,{sex,quirk:'none'});s.legendId=null;s.prize=null;for(const[direction,[clip,mirror]]of Object.entries(dirs)){const c=d.clips[kind+'_walk:'+clip];check(c?.f.length===6&&c.guestWalkStable&&c.stride===4.6,'Not standard guest gait: '+kind+clip);const cut=c.headLock[3],probe=document.createElement('canvas');probe.width=80;probe.height=cut;const cg=probe.getContext('2d');let head=null;
 for(let frame=0;frame<6;frame++){const [sx,sy]=c.f[frame];cg.clearRect(0,0,80,cut);cg.drawImage(im,sx,sy,80,cut,0,0,80,cut);const rgba=cg.getImageData(0,0,80,cut).data;if(head)check(head.every((v,i)=>v===rgba[i]),'Head/eyes changed between frames');else head=rgba;stable++;
 let actual=-1,flipped=false;CanvasRenderingContext2D.prototype.drawImage=function(image,...args){if(image.src?.includes(d.src)&&args.length===8){actual=c.f.findIndex(([x,y])=>x===args[0]&&y===args[1]);flipped=this.getTransform().a<0;}return original.call(this,image,...args);};const p={x:140,y:350,_px:140,_py:350,_ph:0,_d:direction,_mvT:performance.now()/1000,_dist:(frame+.1)*4.6,walk:true,walker:true,k:1,t:0,prog:0};ctx.save();ctx.setTransform(1,0,0,1,0,0);drawStaff(s,p,'main');ctx.restore();check(actual===frame&&flipped===mirror,'Wrong gait frame or mirror: '+kind+direction+frame+' '+actual);rendered++;}
 }}}finally{CanvasRenderingContext2D.prototype.drawImage=original;}return{rendered,stable};});assert.equal(art.rendered,144);assert.equal(art.stable,144);
 const cleaning=await p.evaluate(()=>{const s=makeStaff('Мойщица',{sex:'f',quirk:'none'});Object.assign(s,{id:'clean-walk',rank:0,room:'main',today:'work',mood:30,fatigue:95,pat:30});S.staff=S.staff.filter(s=>s.isYou);S.staff.push(s);for(const[k,v]of Object.entries(STOCK))S.stock[k]=v.perish?[{q:1000000,exp:S.day+100}]:1000000;syncScene('main');const r=rt('main'),p=r.staff[s.id];WALK_MUL=1;r.mess=[];r.dirty={};Object.assign(p,{x:26,y:330,k:1,home:[26,440],walker:true,job:null,goal:null,out:true});const y=p.y;for(let i=0;i<10;i++)washerWalk('main',r,s,p,.1);if(p.y-y<35)throw Error('Cleaner still crawling');const mess={x:26,y:390};r.mess=[mess];p.goal=null;p.job=null;let cleaned=false;for(let i=0;i<1000;i++){washerWalk('main',r,s,p,.1);if(!r.mess.length){cleaned=true;break;}}if(!cleaned)throw Error('Cleaning job lost');return{distance:p.y-y,cleaned};});assert(cleaning.cleaned);assert.deepEqual(errors,[]);await b.close();console.log('PASS staff guest walks: 144 rendered directional frames, guest stride/mirroring, fixed heads/eyes and unchanged idle/work/phone pixels; tired cleaner walks normally and still completes real cleaning.');
})().catch(e=>{console.error(e);process.exit(1);});
