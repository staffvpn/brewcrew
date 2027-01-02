const $=id=>document.getElementById(id),cv=$('scene'),ctx=cv.getContext('2d')
let layout,poses={},buttons={},T=0,lastPaint=0,sceneDay=0,still='',interior
function avatars(){
 for(let el of document.querySelectorAll('canvas.face')){
 const i=Number(el.dataset.face)||0,im=sprites.get(i,'SE'),a=el.getContext('2d')
 a.imageSmoothingEnabled=false;a.clearRect(0,0,100,100)
 a.drawImage(im,29,9,65,68,0,0,100,100)
 }
}
function arrangement(g){
 let u=s.city;if(u.patio&&estate()&&!estate().items.some(a=>a.patio))estateInit();let p=estate(),off=Math.min(80,Math.floor(g.left*.54)),variation=u.layout??u.site
 let places=u.patio?[45-off,135,223+off]:[ [69-off,177+off],[50-off,198+off],[57-off,155+off],[86-off,190+off]][variation]
 if(p){
  let seats=seatItems(),pos=seats.map(a=>itemPosition(a.x,a.y,g))
  g.tables=pos.map(a=>a[0]);g.tableYs=pos.map(a=>a[1]);g.seats=seats
  g.extras=p.items.filter(a=>!seats.includes(a)).map(a=>({a,pos:itemPosition(a.x,a.y,g)}))
  if(profile().door==='left')g.door=[-21,Math.round(Math.min(g.H-38,g.ty+24))]
  else g.door=[g.W+21,Math.round(Math.min(g.H-38,g.ty+24))]
 }else{g.tables=places.map(x=>g.left+x);g.tableYs=g.tables.map(()=>g.ty);g.seats=[];g.extras=[]}
 g.mapKey=[u.site,variation,u.patio,estateLayoutKey()].join('/');g.propertyRef=p
}
function resize(){
 let width=cv.clientWidth,height=cv.clientHeight
 if(!width||!height||!s?.city)return
 let ratio=width/height,W=Math.max(300,Math.round(ratio*414)),H=Math.round(W/ratio)
 if(layout?.W===W&&layout?.H===H)return
 const left=Math.round((W-300)/2),mid=left+150,wall=100,bar=182,base=230
 let mob=W<401,tw=44,ty=Math.round(clamp(H*.734,321,419)),off=Math.min(80,Math.floor(left*.54))
 let door=[W+21,Math.round(Math.min(H-38,ty+24))]
 layout={W,H,left,mid,wall,bar,base,L:left+5,R:left+248,machine:left+76,cash:left+219,ty,tw,mob,tables:[left+69-off,left+177+off],door}
 arrangement(layout)
 cv.width=W*2;cv.height=H*2;ctx.setTransform(2,0,0,2,0,0);ctx.imageSmoothingEnabled=false
 still='';poses={};lastPaint=0
}
new ResizeObserver(resize).observe(cv)
function spot(key,label,x,y,w,h,pin=''){
 let b=buttons[key]
 if(!b){b=document.createElement('button');b.className='spot';b.dataset.go=key;$('spots').appendChild(b);buttons[key]=b}
 b.seen=true
 if(b.label!==label){b.setAttribute('aria-label',label);b.label=label}
 const {W,H}=layout,place=[x,y,w,h,W,H,pin].join()
 if(b.place!==place){b.place=place;b.style.cssText='left:'+100*x/W+'%;top:'+100*y/H+'%;width:'+100*w/W+'%;height:'+100*h/H+'%;z-index:'+(pin?4:key.startsWith('order:')?5:key.startsWith('staff:')||key.startsWith('visitor:')||key.startsWith('dog:')||key==='office'?3:1)}
 if(b.dataset.pin!==pin){b.dataset.pin=pin;b.innerHTML=pin?'<span class="pin '+(pin==='?'?'minor':pin.length>1?'short':'')+'">'+pin+'</span>':''}
}
const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),w,h)}
const dirs=['E','SE','S','SW','W','NW','N','NE']
function direction(dx,dy){return dirs[Math.round(Math.atan2(dy,dx)*4/Math.PI+8)%8]}
// Route feet along the shortest unobstructed path via the corners of solid furniture.
function furniture(g){
 let {bar,base,L,R,ty,tw,tables}=g,d=Math.floor(tw/2)+4
 return [[L-9,bar+18,R+9,base+5],...tables.map((x,i)=>[x-d,(g.tableYs?.[i]??ty)-30,x+d,(g.tableYs?.[i]??ty)+4]),...(g.extras||[]).map(o=>[o.pos[0]-14,o.pos[1]-26,o.pos[0]+14,o.pos[1]+4]),...(s.city.site===2&&estate()?[[g.left+103,254,g.left+126,288]]:[])]
}
function blocked(a,b,boxes){
 return boxes.some(([l,t,r,d])=>{
 let lo=0,hi=1
 for(let [axis,min,max] of [[0,l,r],[1,t,d]]){
 let p=a[axis],v=b[axis]-p
 if(Math.abs(v)<.00001){if(p<=min||p>=max)return false;continue}
 let u=(min-p)/v,w=(max-p)/v
 lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w))
 }
 return lo<hi-1e-5
 })
}
function routeAround(v,x,y,g){
 let boxes=furniture(g),a=[v.x,v.y],b=[x,y]
 if(!blocked(a,b,boxes))return [b]
 let pts=[a,b,...boxes.flatMap(([l,t,r,d])=>[[l,t],[l,d],[r,t],[r,d]])]
 let dist=pts.map(()=>Infinity),prev=[],open=new Set(pts.keys())
 dist[0]=0
 while(open.size){
 let k=-1
 for(let j of open)if(k<0||dist[j]<dist[k])k=j
 if(k===1||!Number.isFinite(dist[k]))break
 open.delete(k)
 for(let j of open){
 let next=dist[k]+Math.hypot(pts[j][0]-pts[k][0],pts[j][1]-pts[k][1])
 if(next<dist[j]&&!blocked(pts[k],pts[j],boxes)){dist[j]=next;prev[j]=k}
 }
 }
 let out=[b]
 for(let j=prev[1];j>0;j=prev[j])out.unshift(pts[j])
 return out
}
function move(goal,dt){
 let {key,x,y,id,order}=goal,g=layout,v=poses[key]
 if(!v){
 let incoming=order&&!s.start&&!pause&&s.t-order.born<12&&order.stage!=='drink'||goal.arrive
 v=poses[key]={id,x:incoming?g.door[0]+(goal.lag||0):x,y:incoming?g.door[1]:y,route:[],dist:0,turn:0}
 }
 if(v.tx!==x||v.ty!==y){
 v.tx=x;v.ty=y;v.route=routeAround(v,x,y,g)
 v.pathLen=v.route.reduce((d,p,i,arr)=>{let from=i?arr[i-1]:[v.x,v.y];return d+Math.hypot(p[0]-from[0],p[1]-from[1])},0)
 v.travel=0
 }
 const spd=goal.role==='staff'?79:goal.visit?Math.max(58,g.W*.14):Math.max(59,g.W*.115)
 let distance=dt*spd*(s.start?1:Math.min(3,Math.sqrt(speed)))*(goal.rush?1.26:1)
 if(goal.visit&&(goal.visit.stage==='walk'||goal.visit.stage==='ask')){
  // The door-to-counter trip is part of the simulated visit, also on accelerated clocks.
  const part=goal.visit.stage==='ask'?1:clamp((s.t+clock-goal.visit.start-goal.k*4)/(45-goal.k*4))
  distance=Math.max(0,v.pathLen*part-v.travel)
 }
 if(goal.visit?.stage==='exit')distance=Math.max(distance,v.pathLen*dt*6*speed/48)
 let walking=!dt&&v.walking
 while(v.route.length){
 let [tx,ty]=v.route[0],dx=tx-v.x,dy=ty-v.y,dist=Math.hypot(dx,dy)
 if(dist<.01){v.route.shift();continue}
 if(distance<=0)break
 const amount=Math.min(distance,dist)
 v.x+=amount*dx/dist;v.y+=amount*dy/dist
 v.facing=direction(dx,dy);v.dist+=amount;v.travel+=amount;distance-=amount;walking=true
 if(amount>=dist)v.route.shift()
 }
 v.seen=true;v.last=goal;v.walking=walking
 let carrying=goal.act==='serve'||goal.act==='carry'||order&&(order.stage==='drink'||order.stage==='exit'&&order.table===-1&&s.t-order.born<order.patience+45)&&(order.price||order.stage==='drink')&&order.d!==4
 let act=walking?(carrying?'carry':'walk'):goal.act,wanted=walking?v.facing:goal.dir
 if(!v.dir)v.dir=wanted
 if(v.dir!==wanted&&T>=v.turn&&dt){
 let a=dirs.indexOf(v.dir),delta=(dirs.indexOf(wanted)-a+8)%8
 v.dir=dirs[(a+(delta>4?7:1))%8];v.turn=T+.075
 }
 if(!walking&&v.dir!==wanted)act='idle'
 if(act==='idle'&&((T+id*1.35)%3.9<.13))act='blink'
 let frame=walking?Math.floor(v.dist/3)%8:Math.floor((T+id*.43)*(act==='idle'?1.7:act==='type'?10:act==='sip'?3.3:6))%8
 return {...goal,x:Math.round(v.x),y:Math.round(v.y),act,frame,dir:v.dir}
}
function staffGoal(a,n){
 const {left:l,ty,tables}=layout
 let w=a.work,i=a.look,maid=a.job==='Мойщица'
 let q=guestBy(w?.id),progress=w?clamp((s.t-w.start)/Math.max(1,w.end-w.start)):0
 let x=l+[93,184,30,162][n%4],y=195,dir=i===0?'SE':'SW',act='idle',life=(T+i*3)%17
 if(a.until>s.t){
 let smoke=a.reason==='На перекуре'
 if(smoke){x=layout.door[0]+(layout.door[0]<0?-22:22)*(1+n%2);y=layout.door[1];dir=layout.door[0]<0?'W':'E';act='smoke'}
 else{x=l+277+(n%2)*12;y=184+(n%3)*9;dir='SE';act=a.reason==='В телефоне'?'phone':'pocket'}
 }else if(!w&&s.cases.some(c=>c.actor===n&&c.approach>s.t)&&a!==s.me){
 let pos=poses.a10||{x:(s.floor.manager?.x??.48)*layout.W,y:(s.floor.manager?.y??.83)*layout.H};x=clamp(pos.x+(n%2?34:-34),14,layout.W-14);y=clamp(pos.y-4,252,layout.H-14);for(let [ll,tt,rr,bb] of furniture(layout))if(x>ll&&x<rr&&y>tt&&y<bb)y=bb+3;dir=x<pos.x?'E':'W';act='talk'
 }else if(w?.type==='wash'){
 x=l+25;y=153;dir='NW';act='rinse'
 }else if(w?.type==='sweep'){
 x=l+Math.round(progress*4)*41+24;y=ty-43;dir=progress<.5?'E':'W';act='sweep'
 }else if(a.job==='Повар'){
 x=l+257;y=155;dir='NE';act=life<6?'wipe':'idle'
 if(w?.type==='cook'){
 if(progress>.82){x=l+160;y=193;dir='SW';act='plate'}
 else{act=progress<.42?'wipe':progress<.64?'pour':'plate';dir='N'}
 }
 }else if(w?.type==='pack'){
 if(progress<.23){x=l+108;y=194;dir='S';act='serve'}
 else{let z=w.target;x=tables[z]+(z?-1:1)*32;y=layout.tableYs?.[z]??ty;dir=z?'W':'E';act=progress<.7?'serve':'pack'}
 }else if(w?.type==='clean'){
 let z=w.target;x=tables[z]+(z?-1:1)*34;y=(layout.tableYs?.[z]??ty)-5;dir=z?'W':'E';act='wipe'
 }else if(maid){
 let k=Math.floor(T/6)%5
 x=l+[23,39,73,30,18][k];y=[154,181,171,167,158][k];dir=k===0?'NW':k===2?'W':'SE';act=k===0?'rinse':life%6<4.4?'sweep':'idle'
 }else if(w?.type==='brew'||w?.type==='batch'){
 let pastry=q?.d===4,juice=q?.d===5
 if(progress>.74){x=l+113;dir='SE';act=pastry?'plate':'serve'}
 else if(pastry){x=l+155;y=154;dir='N';act='plate'}
 else if(q?.d===6||q?.d===7||q?.d===8){x=l+202;y=157;dir='N';act=progress<.25?'grind':'pour'}
 else if(juice){x=l+226;y=155;dir='NE';act='juice'}
 else{x=l+(progress<.18?102:progress<.5?66+(w.group||0)*18:77+(w.group||0)*18);y=progress<.55?155:178;dir=progress<.2?'NE':progress<.5?'N':'W';act=progress<.21?'grind':progress<.55?'pull':q?.d<2?'serve':'pour'}
 }else if(w?.type==='pay'||s.start&&i===1){
 x=l+195;dir='E';act=life%4<3.2?'pay':'talk';if(act==='talk')dir='SE'
 }else if(s.cases.some(c=>c.actor===n)){act=life%4<1.6?'talk':'idle';dir=life%6<3?'S':dir}
 else if(i===10){x=l+151;act=life<5?'wipe':'idle';dir='SW'}
 else if(life<5){x=l+(i===0?73:180);y=157;dir=i===0?'NW':'NE';act='rinse'}
 else if(life<8){dir=i===0?'E':'W';act='wipe'}
 else if(life<12){dir=i===0?'SE':'SW';act='idle'}
 else {dir=i===0?'E':'W';act=life<14?'scroll':'pocket'}
 if(reverseBar()&&!(a.until>s.t)&&!(s.cases.some(c=>c.actor===n&&c.approach>s.t)&&!w)&&a.job!=='Повар'&&!['clean','sweep'].includes(w?.type)){
 if(w?.type==='pack'&&progress>=.23){}else if(w?.type==='pay'||(w?.type==='pack'&&progress<.23)||y>=185){x=l+frontPost(x-l);dir=stationDirection(dir)}else{x=l+backPost(x-l);dir=stationDirection(dir)}
 }
 return {key:'a'+i,id:i,n,x,y,act,dir,role:'staff',a,rush:!!w}
}
function visitorGoal(order,k,j){
 const {left:l,ty,tables,door,W}=layout
 const {id,d,stage,table:z}=order
 let x,y,dir,act='idle',idle=(T+id*1.75)%10
 if(stage==='drink'){
 x=tables[z]+(z?1:-1)*29;y=layout.tableYs?.[z]??ty;dir=z?'W':'E';act=idle>7?'sip':order.laptop?'type':(d===4||d>=9)?'eat':idle>3?'browse':'sit'
 }else if(stage==='pickup'&&order.station>=0){
 x=tables[order.station]+(order.station?1:-1)*30;y=layout.tableYs?.[order.station]??ty;dir=order.station?'W':'E';act='hold'
 }else if(stage==='pay'||stage==='queue'){
 x=l+(k===0?229:k%2?267:245);y=k===0?258:259+k*Math.min(26,Math.floor((ty-238)/5))
 if(tables.some((t,i)=>Math.abs(t-x)<32&&Math.abs((layout.tableYs[i]||ty)-y)<37))x=l+249+k%2*15
 if(x>W-16)x=W-16
 dir=k===0?'NW':k%2?'W':'NW'
 if(stage==='pay'){
 act=idle>5?'talk':'pay';dir='W'
 }else if(k>0&&idle>4){act='scroll';dir='W'}
 else if(idle<1.8)dir=k>0?'W':'N'
 }else if(stage==='exit'){[x,y]=door;dir='E';act=order.price?'carry':'walk'}
 else{
 x=l+[88,121,55,104,27,135,72][j%7];y=272+([0,5,11,30,22,23,32][j%7])
 for(let i=0;i<tables.length;i++)if(Math.abs(tables[i]-x)<27&&y>=layout.tableYs[i]-30&&y<layout.tableYs[i]+5)y=layout.tableYs[i]-32
 dir=j%2?'NW':'NE'
 if(stage==='angry'){act='talk';dir='NE'}
 else if(stage==='pickup'){dir='E';act=d===4?'plate':'hold'}
 else if(idle>5){dir='W';act='scroll'}
 else if(idle<3.5){dir='SE';act='pocket'}
 }
 if(reverseBar()&&['pay','queue'].includes(stage)){x=clamp(l+frontPost(k===0?229:k%2?267:245),12,W-12);dir=stationDirection(dir);if(tables.some((t,i)=>Math.abs(t-x)<35&&Math.abs((layout.tableYs[i]||ty)-y)<37))x=Math.max(12,l-9-k%2*13)}
 if(['pay','queue'].includes(stage)&&k>0&&waiting().length>7){
  const boxes=furniture(layout),slots=[],side=door[0]<0?-1:1,center=clamp(l+frontPost(234),19,W-19)
  let cols=Array.from({length:Math.max(1,Math.floor((W-20)/32))},(_,i)=>18+i*32).sort((a,b)=>Math.abs(a-center)-Math.abs(b-center))
  for(let yy=260;yy<=layout.H-17;yy+=33)for(let xx of cols){
   if(Math.hypot(xx-center,yy-258)<30||boxes.some(([a,b,c,d])=>xx>a-12&&xx<c+12&&yy>b-12&&yy<d+9))continue
   slots.push([xx,yy])
  }
  if(slots.length){[x,y]=slots[(k-1)%slots.length];x+=((order.id*19)%11)-5;y+=((order.id*13)%9)-4;dir=['N','NW','NE','W','E','SW'][Math.floor(idle/2+order.id)%6]}
 }
 return {key:order.bulk?'gbulk':'g'+id,id:order.look,order,x,y,dir,act,role:'visitor'}
}
function groupGoal(v,k){
 let {left:l,door,ty}=layout,exit=v.stage==='exit',work=v.stage==='work'
 let x=l+([179,212,154][k]),y=Math.min(ty-33,[270,289,292][k])
 if(work){x=l+[175,207,144][k];y=Math.min(ty-34,[273,287,292][k])}
 if(exit){x=door[0]+(door[0]<0?-1:1)*k*20;y=door[1]}
 let act=exit&&v.paid?'carry':k===0?(T%5>2?'talk':'idle'):k===1?'scroll':'pocket'
 let dir=k===0?T%7<3?'NW':'SW':k===1?'W':'E'
 if(v.type==='fruit')dir='W'
 return {key:'v'+v.id+'-'+k,visit:v,lag:k*39,arrive:v.stage==='walk',id:v.looks[k],k,x,y,dir,act,role:'visitor'}
}
function actor(v,bar=false){
 const {act,x,y,id,frame,n,dir,a,order,visit,k}=v
 if(a&&a.reason==='На перекуре'&&a.until>s.t&&(x<0||x>layout.W))return
 const sprite=sprites.get(id,dir,act==='smoke'?'idle':act,frame,!!a)
 if(petForGuest(order)){
  const side=x>layout.W-38?-1:x<38?1:dir.includes('W')?1:-1
  const px=x+side*22,py=y+5
  roomArt.shadow(px,py,13);PX.brush(cv).l(x+side*8,y-25,px-side*5,py-12,'#564234')
  sprites.animal(ctx,72,px,py-(v.act==='walk'||v.act==='carry'?frame%4===2?1:0:0),28,dir.includes('W'))
  if(order.stage!=='exit')spot('dog:'+order.id,'Бублик · собака Семёна',px,py-10,23,22)
 }
 ctx.drawImage(sprite,x-30,y-60,60,64)
 if(act==='rinse'&&frame>2)for(let i=0;i<3;i++)rect(x+(dir.includes('W')?-1:1)*(8+i*2),y-23-(frame+i)%4,1,1,'#c7e4dc')
 if(act==='smoke'&&(x<0||x>layout.W)){
 for(let j=0;j<3;j++){let t=(T*.55+j/3)%1;rect(x-14+Math.sin(j+t*4)*2,y-36-t*22,2,2,'rgba(250,248,244,'+(.78*(1-t))+')')}
 }
 if(act==='sweep'){
 let dx=dir.includes('W')?-1:1,shift=[-3,-2,0,2,4,2,0,-2][frame]
 const {l,r,b}=PX.brush(cv)
 l(x+dx*8,y-29,x+dx*(10+shift),y+3,'#59352d',2)
 l(x+dx*8,y-29,x+dx*(10+shift),y+2,'#d7a262')
 r(x+dx*(10+shift)-7,y+1,17,5,'#433139');b(x+dx*(10+shift)-6,y+2,15,2,'#9b9a86')
 }
 if(a===s.me&&a){
 const tag=focus==='me'||s.start?'Вы':''
 spot('me','Управляющий',x,y-26,32,49,tag)
 ctx.fillStyle='#ffeab0';ctx.beginPath();ctx.moveTo(x-3,y-59);ctx.lineTo(x+3,y-59);ctx.lineTo(x,y-55);ctx.fill()
 }else if(a){
 let problem=s.cases.find(c=>c.actor===n)
 if(problem&&problem.id==='pay'&&!s.start&&s.t-problem.t>60)problem=s.cases.find(c=>c.actor===n&&c.deadline)||problem
 spot('staff:'+n,a.name,x,y-(bar?33:26),31,bar?43:53,problem?.id==='pay'&&s.start?'А зарплата?':problem?'!':'')
 }
 if(order&&order.stage!=='exit'&&!order.bulk){
 let c=s.cases.find(c=>c.guest===order.id||c.worldGuest===order.id)
 spot('visitor:'+order.id,'Гость · '+takeaway(order),x,y-26,29,53,c?'!':order.noCheck?'Чек':order.member!=null&&order.stage==='queue'?knownGuests[order.member].name:'')
 if(['pay','brew','paid','pickup','cook'].includes(order.stage))spot('order:'+order.id,'Ускорить заказ',x+23,y-5,17,18,'')
 if(['queue','pay','paid','brew'].includes(order.stage)){
 let t=clamp(1-(s.t-order.born)/order.patience)
 if(t<.62||order.priority){rect(x-10,y-59,20,3,'#4a2d29');rect(x-9,y-58,Math.max(1,18*t),1,order.priority?'#85eeae':t<.27?'#ff7851':'#ffd36a')}
 }
 }
 if(visit){
 if(visit.type==='fruit'){rect(x-12,y-23,24,14,'#97512b');rect(x-11,y-22,22,10,'#da9a55');for(let i=0;i<5;i++)rect(x-10+i*4,y-24,3,4,'#ffb326')}
 if(visit.stage==='exit'&&visit.paid){
  for(let n=k;n<visit.carriers;n+=3)roomArt.tray(x+2,y-14-(n>=3?12:0),Math.min(4,visit.packed-4*n))
 }
 if(['ask','work'].includes(visit.stage)){
 let action=visit.stage==='work'?'office':'case:'+({office:'party',fruit:'fruit',promo:'promo'})[visit.type]
 spot(k?'group:'+k:action,k?'Коллега · открыть заказ':visit.type==='office'?'Ася · офисный заказ':'Гость с вопросом',x,y-26,30,53,!k&&visit.stage==='ask'?(visit.type==='office'?(visit.request||20)+' кофе?':visit.type==='fruit'?'Поставка':'Съёмка'):'')
 }
 }
}
function nearArm({id,dir,act,frame,x,y,a}){
 const im=sprites.get(id,dir,act,frame,!!a,true)
 // A foreground hand is clipped to the working edge, never duplicates a torso.
 ctx.save();ctx.beginPath();ctx.rect(x-17,y-25,35,22);ctx.clip();ctx.drawImage(im,x-30,y-60,60,64);ctx.restore()
}
function barWork(g,now,staff){
 const l=g.left,v=contract(),work=(jobsFor('brew')||jobsFor('batch'))?.work,customer=guestBy(work?.id)
 if(!s.night){
 spot('bar','Встать за стойку',l+41,208,66,34)
 spot('door','Управление входом',g.door[0]<0?18:g.W-19,g.door[1],36,51,s.floor.doors>s.t?'Стоп':'')
 spot('sink','Мойка и пол',l+backPost(23),87,41,34,has('leak')?'!':s.city.dishes>=5?'Посуда':'')
 spot(s.city.kitchen?'kitchen':'premises','Дверь на кухню',l+271,91,47,38)
 if(s.city.leak)spot('case:leak','Течёт труба',l+backPost(22),161,39,35)
 spot('machine','Кофемашина',l+backPost(78),80,54,34,s.broken?'!':'')
 spot('finance','Касса',l+frontPost(221),181,31,29)
 spot('stock','Витрина и склад',l+backPost(148),84,48,31)
 spot('menu','Доска меню',l+154,35,89,47)
 spot('filter','Фильтр и правила смены',l+backPost(203),84,34,32)
 const f=s.floor.filter
 if(f.n||f.end){rect(l+backPost(204)-14,101,28,12,'#233635');roomArt.txt(f.n?f.n+' шт.':minutesTo(f.end)+' м',l+backPost(204),110,'bold 8px Arial','#ffd581','center')}
 if(work){
 const text=work.type==='batch'?'Офис ×'+work.qty:customer?takeaway(customer):''
 rect(l+74,197,75,25,'#4d312a');rect(l+75,196,73,24,'#ffedc8')
 roomArt.txt(text,l+111,208,'bold 10px Arial','#382222','center')
 rect(l+80,212,63,4,'#d0ac83');rect(l+80,212,63*clamp((s.t-work.start)/(work.end-work.start)),4,'#bb4b2d')
 spot('ticket','Ускорить выдачу',l+111,208,74,25)
 }
 if(v){
 const out=v.ready-(s.floor.table>=0?v.packed:0)
 for(let i=0;i<Math.min(5,Math.ceil(out/4));i++)roomArt.tray(l+41+(i%2)*28,182-10*Math.floor(i/2),Math.min(4,out-i*4))
 rect(l+150,196,52,22,'#1d3a37')
 roomArt.txt(v.packed+' / '+v.total,l+176,210,'bold 10px Arial','#ffe59c','center')
 spot('office','Управлять заказом',l+175,209,46,22)
 spot('pack','Упаковать стаканы',l+60,179,46,23)
 }
 }
}
function paint(ms){
 requestAnimationFrame(paint)
 if(document.hidden||!layout||lastPaint&&ms-lastPaint<14)return
 let dt=pause?0:Math.min(.075,Math.max(0,(ms-lastPaint)/1000));lastPaint=ms;T+=dt
 const g=layout
 if(g.propertyRef!==estate()||g.mapKey!==[s.city.site,s.city.layout??s.city.site,s.city.patio,estateLayoutKey()].join('/')){
  arrangement(g);poses={};still=''
 }
 const {W,H,L,R,bar,ty,tw,tables,mid:m}=g
 let sig=[g.mapKey,estate()?.rev||0,s.city.site,s.city.sink,s.city.mural,s.city.cold,s.city.kitchen,s.city.patio,s.city.fitted,s.style,s.weather,s.t>68400,s.night,s.gear.join(),Math.min(12,amount(2)),s.prices.join(),Math.floor(s.city.dirt/12),Math.floor(s.wear/10),s.tables.map(Boolean)].join('-')
 if(still!==sig){interior=roomArt.background(g);still=sig}
 if(sceneDay!==s.day||s.night){poses={};sceneDay=s.day}
 for(let b of Object.values(buttons))b.seen=false
 for(let v of Object.values(poses))v.seen=false
 roomArt.use(cv);ctx.drawImage(interior,0,0,W,H)
 if(s.city.opening&&!s.city.fitted){if(typeof socialPaint==='function')socialPaint([],g);bareFloor(g);return}
 roomArt.accents(g,T,!!(jobsFor('batch')||jobsFor('brew')))
 floorMarks(g)
 let staff=[],guests=[]
 if(!s.night&&!s.city.opening){
 let all=s.staff.slice()
 if(s.me)all.push(s.me)
 let targets=all.map((a,n)=>a===s.me?playerGoal(n):staffGoal(a,n)).filter(v=>!v.a.away&&(v.a.work||depthShiftAllowed(v.a))&&(!['Отгул','Опаздывает','Не вышел'].includes(v.a.reason)||v.a.until<=s.t)).sort((a,b)=>Number(!!b.a.work)-Number(!!a.a.work))
 let occupied=[]
 for(let q of targets){
 if(q.y<=bar+18&&q.x>L&&q.x<R){
 let space=[q.x,m-14,m+22,m-32,R-19,L+16].find(x=>occupied.every(pt=>Math.abs(pt.x-x)>29||Math.abs(pt.y-q.y)>28))
 if(space!=null)q.x=space
 occupied.push(q)
 }
 staff.push(move(q,dt))
 }
 let k=0,j=0,bulk=false,visitorTargets=[]
 for(let order of s.guests){
 if(order.bulk){if(bulk)continue;bulk=true}
 let q=visitorGoal(order,k,j)
 if(['queue','pay'].includes(order.stage))k++
 else if(!['exit','drink'].includes(order.stage))j++
 visitorTargets.push(q)
 }
 for(let q of spreadVisitorGoals(visitorTargets,g,staff))guests.push(move(q,dt))
 if(s.visit)for(let k=0;k<s.visit.looks.length;k++)guests.push(move(groupGoal(s.visit,k),dt))
 for(let [key,v] of Object.entries(poses))if(!v.seen){
 if(key.startsWith('g')&&v.x<W+18&&speed<=6){
 let q={...v.last,order:{...v.last.order,stage:'exit'},x:g.door[0],y:g.door[1],dir:'E',act:'hold'}
 guests.push(move(q,dt))
 }else delete poses[key]
 }}
 const behind=v=>v.y<bar+20&&v.x>L-5&&v.x<R+5
 let actors=[...guests,...staff].sort((a,b)=>a.y-b.y)
 for(let v of actors)roomArt.shadow(v.x,v.y,12)
 for(let v of actors)if(behind(v))actor(v,true)
 roomArt.bar(g,T)
 for(let v of actors)if(behind(v)&&['pay','serve','plate','wipe'].includes(v.act)&&v.y>188)nearArm(v)
 barWork(g,T,staff)
 for(let v of actors)if(!behind(v)&&v.y<=ty+3)actor(v)
 for(let z=0;z<tables.length;z++){
 let sitting=guests.find(v=>v.order?.table===z&&v.order.stage==='drink'&&!['walk','carry'].includes(v.act))
 roomArt.desk(g,z,sitting,T)
 if(sitting&&['type','sip','eat'].includes(sitting.act))nearArm(sitting)
 for(let v of staff)if(['wipe','pack'].includes(v.act)&&v.a.work?.target===z)nearArm(v)
 if(!s.night)spot('table:'+z,'Стол '+(z+1)+' · '+tableName(z),tables[z],(g.tableYs[z]??ty)-11,tw,32,s.tables[z]?'?':'')
 }
 for(let v of actors)if(!behind(v)&&v.y>ty+3)actor(v)
 roomArt.front(g,T)
 if(s.weather===1||s.t>64800||s.night){
 let f=clamp((s.t-64800)/14400);rect(0,0,W,H,'rgba(14,22,54,'+(s.night?.56:.13+.2*f)+')')
 if(s.night||s.t>68200)for(let x of [m-102,m+55,m+128]){roomArt.glow2(x,65,52,'255,168,85',.62);roomArt.glow2(x,bar,83,'255,177,73',.23)}
 }
 else for(let j=0;j<20;j++){let v=T*.027+j*.123;rect((j*37+T*2)%W,g.wall+(v%1)*(H-g.wall),1,1,'#ffe4a247')}
 if(typeof rushStreetPaint==='function')rushStreetPaint(g,staff)
 for(let [k,b] of Object.entries(buttons))if(!b.seen){b.remove();delete buttons[k]}
 if(typeof socialPaint==='function')socialPaint(actors.filter(v=>v.x>=0&&v.x<=W),g)
 if(focus&&!buttons[focus]){focus="";paintQuick()}else if(focus)paintQuick()
}
function startArt(){resize();avatars();requestAnimationFrame(paint)}

function bareFloor(g){
 const {left:l,H,W,mid:m}=g
 rect(0,0,W,H,s.city.site===2?'#8f918d':'#a78064')
 for(let y=150;y<H;y+=16)for(let x=-(y%32?30:0);x<W;x+=60){
  rect(x,y,59,15,(s.city.site===2?['#a6a6a0','#94958f','#b2b0aa']:['#be926e','#b18969','#bc8c65'])[(y+Math.abs(x))%7%3])
  rect(x+10,y+3,18,1,'#674b3620')
 }
 rect(0,0,W,145,'#b7a99a');rect(0,142,W,8,'#6a5044');rect(0,149,W,8,'#41242c52')
 for(let i=0;i<5;i++){
 let x=l+6+59*i;rect(x,16,53,102,'#776362');rect(x+3,20,47,93,'#adc6cc')
 for(let j=0;j<4;j++){rect(x+3+j*11,62+(j*13+i*3)%29,11,45,'#a6958e');rect(x+8+j*11,93,3,7,'#f1deb2')}
 rect(x+3,107,48,8,'#80747a');rect(x+25,20,3,91,'#795b51');rect(x+2,58,50,3,'#795b51')
 rect(x-1,114,55,6,'#ebd3a9')
 }
 for(let i=0;i<4;i++){let x=l+24+42*i,y=198+i%2*30
 rect(x+2,y,41,6,'#69473c68');rect(x,y-28,39,31,'#774634');rect(x+1,y-26,37,28,'#c38b57');rect(x+15,y-26,7,28,'#f4cb92')
 rect(x+5,y-15,9,7,'#f7e7c4');rect(x+7,y-14,4,1,'#643420')
 }
 for(let i=0;i<22;i++){rect(m-107+i*10,261,6,2,'#fff2c399');rect(m-107+i*10,308,6,2,'#fff2c399')}
 if(s.city.site===2){rect(m-44,202,18,74,'#6d716c');rect(m-40,202,9,73,'#b1b2aa');rect(m-48,274,26,6,'#535952')}
 rect(g.door[0]<0?0:W-15,g.door[1]-25,15,51,'#493f37');roomArt.txt('БАР',m,288,'bold 11px monospace','#fef0cb','center')
 ctx.drawImage(sprites.get(10,'NW','idle',Math.floor(T)%8,true),m-30,g.ty-57,60,64)
 for(let [key,b] of Object.entries(buttons))if(key!=='opening'){b.remove();delete buttons[key]}
 spot('opening','Установить бар',m,283,217,56)
}
function floorMarks(g){
 const {left:l,W,H,door,ty}=g,u=s.city
 let x=door[0]<0?0:W-38,y=door[1]-13,edge=door[0]<0?0:W-5
 rect(x,y,38,28,'#583834');rect(x+1,y+1,36,26,'#886649');rect(x+2,y+2,34,24,'#544238')
 for(let i=0;i<6;i++)rect(x+3,y+3+4*i,33,1,'#7c5c44')
 roomArt.txt('ВХОД',x+19,y+17,'bold 8px monospace','#fce0a7','center')
 rect(edge,y-34,5,96,'#3b2a25');rect(edge+1,y-30,4,88,'#9cc0bc');rect(edge,y-2,3,16,'#ebcf91')
 if(u.patio){for(let i=0;i<6;i++)rect(x+7*i,y-48,7,12,i%2?'#ffcd97':'#af4736')
 roomArt.txt('ВЕРАНДА',x+19,y-27,'bold 7px monospace','#fff2c5','center')}
 for(let n=0;n<Math.floor(u.dirt/6);n++){
 let xx=l+13+n*97%262,yy=254+n*193%Math.max(32,H-266)
 rect(xx,yy,7,2,'#55292144');rect(xx+3,yy-3,3,2,'#50251c55');rect(xx+6,yy+4,3,1,'#65332766')
 }
 for(let j=0;j<Math.min(7,u.dishes);j++)roomArt.mug(l+10+j%2*9,88-4*j)
 if(u.leak){
 for(let i=0;i<5;i++)rect(l+3+i*2,157+i*4,40+i%2*14,4,'#67cdda86')
 rect(l+28,85+T*52%71,2,5,'#c7efff');rect(l+23,165,14,1,'#c9eeff')
 }
 if(u.works>s.t||estate()?.repairs.length)for(let i=0;i<16;i++)rect((i*37+T*3)%W,165+(i*19+T*5)%126,3,2,'#efd1939c')
 if(u.kitchen){
 let w=jobsFor('cook')?.work
 if(w){
  for(let i=0;i<3;i++)rect(l+249+i*7,73-(T*12+i*4)%19,2,3,'#ffffffaa')
  rect(l+233,107,58,11,'#3b2a26');roomArt.txt(guestBy(w.id)?.d===9?'ПАШОТ':'ПАСТА',l+261,115,'bold 8px monospace','#ffdc99','center')
  rect(l+233,118,58*clamp((s.t-w.start)/(w.end-w.start)),2,'#83ba85')
  spot('kitchen','Заказ кухни',l+260,97,51,43)
 }
 }
}

// A small connected exterior inset at the real door. Only staff whose feet have crossed
// the hall threshold are drawn here; their path and return still use normal routing.
// The outside is visible exclusively through the existing window. No separate street panel.
function rushStreetPaint(g,staff){
 if(s.night||s.start||s.city.opening||s.city.failed)return
 const smokers=staff.filter(v=>v.a.reason==='На перекуре'&&v.a.until>s.t&&(v.x<0||v.x>g.W))
 for(let i=0;i<Math.min(smokers.length,2);i++){
  let v=smokers[i],x=g.left+215+i*39,px=x+18,py=61
  ctx.save();ctx.beginPath();ctx.rect(x,12,36,49);ctx.clip()
  ctx.drawImage(sprites.get(v.id,i?'W':'E','smoke',v.frame,true),px-17,py-39,34,40)
  for(let j=0;j<3;j++){let t=(T*.55+j/3)%1;rect(px-3+j*3,py-25-t*15,2,2,'rgba(250,248,244,'+(.65*(1-t))+')')}
  ctx.restore()
  spot('staff:'+v.n,v.a.name+' · на улице, у окна. Вернуть с перекура',px,37,35,47,'!')
 }
}
// Reserve real table places and the cashier, then distribute waiting bodies across free floor.
function spreadVisitorGoals(targets,g,staff=[]){
 const boxes=furniture(g),used=[],candidate=[],fixed=q=>q.order.stage==='drink'||q.order.stage==='exit'||q.order.stage==='pickup'&&q.order.station>=0
 const clear=(x,y,gap=28)=>x>=13&&x<=g.W-13&&y>=250&&y<=g.H-15&&!boxes.some(([a,b,c,d])=>x>a-11&&x<c+11&&y>b-12&&y<d+9)&&used.every(p=>Math.abs(p.x-x)>=gap||Math.abs(p.y-y)>=gap+5)
 for(let q of targets.filter(fixed))if(q.order.stage!=='exit')used.push(q)
 for(let q of staff)if(q.y>240&&q.x>0&&q.x<g.W)used.push(q)
 for(let y=255;y<=g.H-16;y+=34)for(let x=17;x<=g.W-16;x+=30)candidate.push([x,y])
 const pool=targets.filter(q=>!fixed(q)),first=pool.find(q=>q.order.stage==='pay')||pool.find(q=>q.order.stage==='queue')
 if(first){first.x=clamp(g.left+frontPost(229),15,g.W-15);first.y=258;if(!clear(first.x,first.y)){let c=candidate.filter(([x,y])=>clear(x,y)).sort((a,b)=>Math.hypot(a[0]-first.x,a[1]-258)-Math.hypot(b[0]-first.x,b[1]-258))[0];if(c)[first.x,first.y]=c}used.push(first)}
 for(let q of pool.filter(x=>x!==first)){
  let v=poses[q.key],prev=v?.last?.crowdStage===q.order.stage?[v.tx,v.ty]:null
  const side=q.order.stage==='queue'?g.cash:g.left+85
  let idealX=pool.length>7?17+((q.order.id*97)%Math.max(1,g.W-34)):clamp(q.x,17,g.W-17)
  let idealY=pool.length>7?258+((q.order.id*53)%Math.max(1,g.H-285)):clamp(q.y,255,g.H-16)
  const score=([x,y])=>Math.hypot(x-idealX,y-idealY)+(pool.length<=7?Math.abs(x-side)*.2:0)
  let pos=prev&&clear(...prev)?prev:candidate.filter(([x,y])=>clear(x,y)).sort((a,b)=>score(a)-score(b))[0]
  if(!pos)pos=candidate.filter(([x,y])=>clear(x,y,19)).sort((a,b)=>score(a)-score(b))[0]
  if(!pos){let tight=[];for(let y=251;y<=g.H-14;y+=21)for(let x=14;x<=g.W-14;x+=21)if(clear(x,y,15))tight.push([x,y]);pos=tight.sort((a,b)=>score(a)-score(b))[0]}
  if(pos)[q.x,q.y]=pos
  q.crowdStage=q.order.stage;used.push(q)
 }
 return targets
}
