// BREW CREW main · 10 November 2026 · atlas pixels 2134c945d2
const sprites=(()=>{
const META = [["chef",0,0,67,110],["chef",69,0,66,110],["chef",137,0,75,106],["chef",214,0,71,107],["chef",287,0,50,106],["chef",339,0,58,107],["chef",399,0,47,106],["chef",448,0,62,103],["waiter",512,0,71,106],["waiter",585,0,69,106],["waiter",656,0,75,103],["waiter",733,0,67,103],["waiter",802,0,61,103],["waiter",865,0,73,103],["host",940,0,61,110],["host",1003,0,58,109],["host",1063,0,61,109],["host",1126,0,52,113],["host",1180,0,57,113],["host",1239,0,51,106],["host",1292,0,51,109],["barista",0,115,65,105],["barista",67,115,67,106],["barista",136,115,61,105],["barista",199,115,67,105],["kitchen",268,115,60,103],["kitchen",330,115,69,107],["kitchen",401,115,65,106],["kitchen",468,115,52,101],["clean",522,115,72,106],["clean",596,115,82,106],["clean",680,115,62,106],["clean",744,115,61,103],["guest",807,115,59,108],["guest",868,115,59,111],["guest",929,115,55,106],["guest",986,115,54,102],["guest",1042,115,61,105],["guest",1105,115,49,101],["guest",1156,115,49,102],["guest",1207,115,60,108],["guest",1269,115,57,106],["guest",1328,115,57,103],["guest",0,228,56,102],["guest",58,228,59,104],["guest",119,228,59,106],["guest",180,228,72,103],["guest",254,228,60,103],["guest",316,228,53,101],["guest",371,228,59,102],["guest",432,228,58,102],["guest",492,228,60,99],["guest",554,228,54,105],["kid",610,228,59,81],["kid",671,228,59,93],["kid",732,228,43,75],["kid",777,228,46,78],["kid",825,228,48,75],["kid",875,228,51,83],["old",928,228,52,95],["old",982,228,54,95],["old",1038,228,57,95],["old",1097,228,54,89],["old",1153,228,52,92],["guest",1207,228,56,98],["guest",1265,228,53,99],["guest",1320,228,50,95],["guest",0,336,60,95],["guest",62,336,54,90],["guest",118,336,55,92],["guest",175,336,52,93],["guest",229,336,48,95],["dog",279,336,65,67],["dog",346,336,59,73],["dog",407,336,70,74],["dog",479,336,63,70],["dog",544,336,60,66],["dog",606,336,60,74],["dog",668,336,78,68],["dog",748,336,64,71],["dog",814,336,73,70],["cat",889,336,53,68],["cat",944,336,51,70],["cat",997,336,64,75],["cat",1063,336,56,69],["cat",1121,336,64,67],["cat",1187,336,62,75],["cat",1251,336,61,76],["pet",1314,336,41,60],["pet",0,433,47,39],["pet",49,433,55,47],["pet",106,433,43,57],["pet",151,433,32,64],["dog",185,433,64,74],["dog",251,433,61,68],["dog",314,433,70,71],["dog",386,433,60,68],["dog",448,433,65,68],["dog",515,433,70,68],["dog",587,433,73,76],["dog",662,433,66,68],["dog",730,433,68,71],["cat",800,433,56,69],["cat",858,433,52,71],["cat",912,433,57,73],["cat",971,433,53,71],["cat",1026,433,61,70],["cat",1089,433,58,77],["pet",1149,433,54,35],["pet",1205,433,42,58],["pet",1249,433,69,67],["pet",1320,433,42,75],["cat",0,512,47,44],["pet",49,512,40,33],["item",91,512,55,38],["item",148,512,61,35],["item",211,512,25,24],["item",238,512,28,27],["item",268,512,48,63],["item",318,512,33,33],["item",353,512,43,26],["item",398,512,49,48],["item",449,512,44,61],["item",495,512,48,59],["item",545,512,46,52],["item",593,512,74,67],["item",669,512,76,67],["item",747,512,90,55],["item",839,512,68,88],["item",909,512,102,66],["item",1013,512,65,73],["item",1080,512,42,86],["item",1124,512,75,90],["item",1201,512,60,39],["item",1263,512,57,37],["item",0,604,83,55],["item",85,604,27,26],["item",114,604,55,31],["item",171,604,40,31],["item",213,604,42,23]];
// Source, body axis, cut below chin, eyes, hair and jacket. Original front art stays in atlas pixels.
const looks=[
 [15,26,54,33,'432932','272430'], [23,27,52,32,'382d3a','2e2f3e'],
 [29,27,49,31,'303242','43669e'], [34,29,53,31,'472b29','573665'],
 [41,31,53,30,'87462e','483433'], [47,32,49,31,'854330','25304a'],
 [51,30,51,32,'683834','2c4d7e'], [59,22,44,28,'cac8d3','56423a'],
 [43,27,50,31,'292738','302c38'], [45,25,53,32,'333142','262738'],
 [48,26,51,30,'34313d','363447'], [66,24,49,30,'9091c6','8785b6'],
 [35,24,53,32,'324637','20623f'], [64,27,49,31,'392737','e2dce4'],
 [68,25,43,27,'dc1836','293052'], [16,30,54,32,'673633','302432'],
 [33,26,54,32,'372e31','475371'], [70,23,46,26,'1d1b25','39303a'],
 [30,26,55,32,'345193','41619e'], [49,28,51,33,'b41a34','583954'],
 [44,28,53,32,'4c2b2c','303248']
]
const atlas=new Image(),cache=new Map()
let ready=false
atlas.onload=()=>{ready=true;cache.clear();avatars()}
atlas.src='crew/people.png'
function animal(ctx,i,x,y,size,flip=false){
 if(!ready)return
 let [,sx,sy,w,h]=META[i]
 ctx.save();ctx.translate(x,y);if(flip)ctx.scale(-1,1)
 ctx.drawImage(atlas,sx,sy,w,h,-.5*w*size/h,-size,w*size/h,size);ctx.restore()
}
const shade=(hex,k)=>'#'+hex.match(/../g).map(a=>Math.min(255,Math.max(0,parseInt(a,16)+k)).toString(16).padStart(2,'0')).join('')
function get(id,dir='S',act='idle',f=0,staff=false,arms=false){
 const uniform=staff&&typeof seasonEquipped==='function'&&typeof s!=='undefined'&&s?seasonEquipped('uniform'):null,cups=typeof seasonEquipped==='function'&&typeof s!=='undefined'&&s?seasonEquipped('cups'):null
 const key=[id,dir,act,f,!!staff,arms,uniform?.id,cups?.id].join()
 if(cache.has(key))return cache.get(key)
 let c=PX.paper(120,128)
 if(!ready)return c
 const {p,b,r,o,poly,l}=PX.brush(c)
 const [idx,ax,cut,eyes,hair,baseShirt]=looks[id]||looks[0],[,sx,sy,w,h]=META[idx]
 const shirt=uniform?shopPalettes[uniform.palette][2].slice(1):baseShirt
 const left=dir.includes('W'),back=dir.includes('N'),diag=dir.length===2,profile=dir==='W'||dir==='E',center=dir==='N'||dir==='S'
 const walk=act==='walk'||act==='carry',sit=['type','sip','eat','sit','browse'].includes(act)
 const step=walk?[0,3,6,4,0,-3,-6,-4][f]:0
 const bend=walk?[0,2,3,1,0,2,3,1][f]:[0,0,1,1,1,0,0,0][f]
 const lift=[0,2,4,6,7,5,3,1][f],gesture=['pay','serve','grind','pour','pull','type','talk','rinse','wipe','juice','plate','pack'].includes(act)
 let dy=(sit?10:0)-bend,lean=(gesture?Math.floor(lift/3):0)+Math.round(step/4)
 const x=60,cy=120-h+dy,y=cy+cut,split=h-17
 if(left){p.translate(120,0);p.scale(-1,1)}
 const dark='#271d29',skin='#ffceb3',cuff=shade(shirt,37)
 const copy=(a,t,width,height,X,Y,W=width,H=height)=>p.drawImage(atlas,sx+a,sy+t,width,height,Math.round(X),Math.round(Y),Math.round(W),Math.round(H))
 function leg(side){
  const shift=side*step,up=Math.max(0,shift)*.82,foot=120-up
  let a=side<0?-10:0,dx=profile?shift*.95:diag?shift*.8:shift*.22
  if(sit){
   let k=profile?6:3; r(50+a+k,100,11,13,dark,2);r(51+a+k,101,9,10,shade(shirt,-18),1);r(53+a+k,111,12,7,dark,1);b(54+a+k,112,9,2,shade(shirt,10));return
  }
  let sourceX=ax+(side<0?-13:0)
  copy(sourceX,split-5,13,22,60+(side<0?-12:-1)+dx/3,cy+split-6,13,14)
  copy(sourceX,split+6,13,11,60+(side<0?-12:-1)+dx,foot-11)
  if(Math.abs(dx)>3){r(60+a+dx-1,foot-5,13,5,dark,1);b(61+a+dx,foot-4,9,2,shade(shirt,16))}
 }
 function sleeve(side){
  const near=side<0,work=gesture&&near
  let tx=60+side*(profile?8:13)-step*side*.68,ty=y+26-Math.abs(step)/2
  if(work){tx=74+(act==='wipe'?lift*.9:lift*.35);ty=y+19-lift}
  if(near&&['hold','carry','serve','plate','pour','pull','pay','scroll','browse','smoke','phone','sip','eat','sweep','type'].includes(act)){
   tx=73+(act==='sweep'?lift:0);ty=y+18
   if(act==='phone'){tx=52;ty=y-7+(lift>>2)}
   if(act==='sip'||act==='eat'||act==='smoke'){tx=78-lift/2;ty=y+13-2*lift}
   if(act==='scroll'||act==='browse'){ty=y+12+(lift>>2)}
   if(act==='type'){tx=79+lift/2;ty=y+20+(f%2)*3}
   if(act==='pour')ty=y+10-lift
   if(act==='pay')ty=y+16-lift
  }
  if(!near&&profile&&gesture){tx=69;ty=y+18}
  let x0=60+side*(profile?7:12)+lean,elbowX=(x0+tx)/2+side*(work?1:2),elbowY=Math.min(y+21,Math.max(y+13,(ty+y)/2+5))
  // Pixel polygons use one connected silhouette with a narrow joint; no rounded duplicate arms.
  function limb(x1,y1,x2,y2,n,t){
   let dx=x2-x1,dy=y2-y1,len=Math.hypot(dx,dy)||1,px=-dy/len*n/2,py=dx/len*n/2
   poly([[x1+px,y1+py],[x2+px,y2+py],[x2-px,y2-py],[x1-px,y1-py]],t)
  }
  let coat=!uniform&&id===1?'ede8ec':shirt
  if(!arms){
   limb(x0,y+7,elbowX,elbowY,11,dark);limb(x0,y+7,elbowX,elbowY,8,shade(coat,7))
   r(elbowX-4,elbowY-4,8,8,shade(coat,-8),1)
  }
  limb(elbowX,elbowY,tx,ty,9,dark);limb(elbowX,elbowY,tx,ty,6,shade(coat,-4))
  b(elbowX-2,elbowY-2,4,2,shade(coat,23));r(tx-4,ty-3,9,8,dark,1);r(tx-3,ty-2,7,6,'#ce8577',1);b(tx-3,ty-2,6,4,skin)
  if(!near)return
  if(['carry','hold','serve','sip','pour','pull','eat'].includes(act)){
   let cx=tx+3,t=ty-12
   if(act==='eat'){r(cx,t,11,9,'#b06736',2);b(cx+1,t,9,3,'#fff0c8')}
   else{r(cx,t,13,17,dark,2);b(cx+2,t+1,9,14,act==='pour'?'#9bafbf':cups?shopPalettes[cups.palette][3]:'#f8e5c4');b(cx-1,t,15,4,'#402935');b(cx+4,t+7,6,5,cups?shopPalettes[cups.palette][2]:'#b45535');b(cx-2,t+11,6,4,skin)
    if(act==='pour'){l(cx+9,t+2,cx+17,t+6+lift,'#fff2d6',3);l(cx+17,t+6+lift,cx+17,t+23,'#fff2d6',2)}}
  }else if(['phone','scroll','browse'].includes(act)){
    r(tx-2,ty-15,10,17,dark,2);b(tx,ty-13,6,11,'#8dc1da');b(tx+1,ty-10,4,2,'#d1ebed')
  }else if(act==='plate'){r(tx-7,ty-5,27,5,'#fff8e0',2);r(tx+1,ty-13,15,9,'#da9b52',2);b(tx+2,ty-12,13,3,'#fff1c8')}
  else if(act==='smoke'){b(tx+2,ty-3,13,3,'#fff4d7');b(tx+14,ty-3,3,3,'#f16932');o(tx+18,ty-8-lift,2,3,'#fff6eb99')}
  else if(act==='wipe'||act==='rinse')r(tx-5,ty+3,23,6,'#89bcae',2)
  else if(act==='pay'){b(tx+2,ty-5,13,8,'#2d7c7a');b(tx+2,ty-4,13,2,'#b1e6cd')}
 }
 if(!arms){
 leg(1);leg(-1);if(!profile)sleeve(1)
 if(back){
  r(x-17,y-5,34,split-cut+8,dark,5);r(x-15,y-4,30,split-cut+5,'#'+shirt,4)
  r(x-14,y+3,27,9,cuff,2);b(x-13,y+15,21,3,shade(shirt,16));b(x-13,cy+split-1,27,3,shade(shirt,-18))
  if(staff){l(x-10,y,x+12,y+23,'#412c26',4);l(x+10,y,x-13,y+23,'#654034',4);b(45,cy+split-10,31,3,'#30232a')}
 }else{
   const bw=profile?29:30
   r(x-bw/2,y-2,bw,split-cut+7,dark,3)
   r(x-bw/2+1,y,bw-2,split-cut+3,shade(shirt,-3),2)
   // Original apron/jacket texture only, avoiding the original hand and held item.
   if(!uniform)copy(Math.max(0,ax-8),cut+2,16,Math.max(4,split-cut-1),x-8+lean,y+2,16,Math.max(4,split-cut-1));else{const pal=shopPalettes[uniform.palette];r(x-9,y+8,18,Math.max(8,split-cut-8),pal[3],2);b(x-7,y+11,14,2,pal[1])}
   b(x-bw/2+2,y+3,3,Math.max(5,split-cut-4),shade(shirt,21))
   if(staff&&id<=1){b(x-7,y+6,14,3,'#554031');b(x-7,y+13,14,2,'#674a36')}
 }
 // Retain original silhouette and facial pixels. Turn by changing hair, visible cheek and hat brim.
 let headW=id===2?64:id===18?55:w,hx=x-ax+lean+(profile?3:center?-3:0)
 if(back){
  let cap=[1,2,8,9,12,14,16,17,18].includes(id),long=[0,3,4,6,11,15,19,20].includes(id)
  let X=x+lean-(diag?3:0),tail=long?11:0,hw=Math.max(24,Math.round(headW/2)-3)
  r(X-hw,cy+9,hw*2+1,cut-6+tail,dark,8);r(X-hw+1,cy+10,hw*2-1,cut-9+tail,'#'+hair,7)
  if(diag)r(X+16,cy+22,10,cut-26,'#e7a48a',3)
  r(X-hw-2,cy+1,hw*2+4,cap?29:cut-6,dark,9);r(X-hw,cy+2,hw*2,cap?26:cut-9,'#'+hair,8)
  for(let k=0;k<6;k++){let a=X-hw+4+Math.floor((hw*2-9)/6)*k;r(a,cy+12-Math.min(k,5-k)*3,6,8+k%3,shade(hair,10+k%3*6),2);if(!cap)b(a,cy+cut-14+k%3,5,11+tail/2,shade(hair,-13))}
  if(cap){b(X-hw,cy+22,hw*2,4,shade(hair,-22));r(X-9,cy+21,18,8,dark,3);b(X-6,cy+24,12,3,shade(hair,62));if(diag)r(X+17,cy+19,13,7,'#'+hair,2)}
  if(diag){r(X+14,cy+32,7,9,'#efaa8a',3);b(X+17,cy+34,4,4,'#ffd3ac')}
  if(id===2)r(X-17,cy+25,19,25,'#4d2d30',6)
 }else{
  // One native pixel scale in all directions. A profile hides part of the far cheek
  // with the hair/ear silhouette rather than stretching the entire atlas frame.
  if(profile){
   const off=x-ax+lean+3
   copy(0,0,headW,cut+1,off,cy)
   const earX=off+Math.max(7,ax-12),earY=cy+eyes+3
   // A narrow lock/ear makes the profile asymmetrical, keeping cap and jacket intact.
   r(earX-2,earY-5,6,12,shade(hair,-9),2);r(earX+2,earY,5,7,'#c68672',2);b(earX+3,earY+1,3,4,skin)
  }else copy(0,0,headW,cut+1,hx,cy)

 }
 }
 if((!back||diag||act==='sweep')&&(!arms||gesture||sit))sleeve(-1)
 if(!arms&&id>=15&&id<=17&&!back){
  l(56+lean,y+2,62+lean,y+17,'#4cbbc1',2);l(68+lean,y+2,62+lean,y+17,'#4cbbc1',2)
  r(57+lean,y+15,12,9,'#fff4df',1);b(57+lean,y+15,12,3,'#199599')
 }
 if(cache.size>=540)cache.delete(cache.keys().next().value)
 cache.set(key,c)
 return c
}
return {get,animal,get ready(){return ready}}
})()
