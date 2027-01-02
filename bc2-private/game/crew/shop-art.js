// Hand-drawn pixel silhouettes, material highlights and in-room sprites.
// No external art, no scaling of a single generic icon into all furniture.
const shopArt=(()=>{
 const cache=new Map()
 const tint=(hex,f)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*f))).toString(16).padStart(2,'0')).join('')
 function image(id,part='full',custom=''){
  let a=shopItem(id);if(!a)return null
  let key=id+'|'+part+'|'+custom;if(cache.has(key))return cache.get(key)
  const c=PX.paper(96,84),{p,b,r,o,l,poly,d}=PX.brush(c)
  let [ink,shade,mid,hi,acc]=shopPalettes[a.palette]
  if(/^#[0-9a-f]{6}$/i.test(custom)){mid=custom;shade=tint(mid,.67);hi=tint(mid,1.26);ink=tint(mid,.39)}
  const dark='#202528',paper='#f2e7cb',steel='#a5b4b6',light='#fff3d4'
  const f=(x,y,w,h,t,n=2)=>{r(x,y,w,h,ink,n);r(x+1,y+1,w-2,h-2,t,Math.max(0,n-1))}
  function foot(x=48,y=75,w=34){o(x,y,w,4,'#35282029')}
  function grain(x,y,w,h,t=hi,seed=1){for(let j=0;j<Math.floor(w*h/86);j++){let px=x+((j*31+seed*17)%Math.max(1,w-3)),py=y+((j*13+seed*7)%Math.max(1,h-1));b(px,py,2+(j%3===0?2:0),1,t)}}
  function wood(x,y,w,h){b(x,y,w,h,mid);for(let j=1;j<h;j+=3)b(x+1+(j*7)%9,y+j,w-4-(j*5)%9,1,shade);grain(x+1,y+1,w-2,h-2,hi)}
  function leg(x,y,x2,y2,t=shade){l(x,y,x2,y2,ink,4);l(x+1,y,x2+1,y2,t,2)}
  function cup(x,y,t=paper,mark=acc,w=7,h=8){r(x,y,w,h,ink,2);r(x+1,y+1,w-2,h-2,t,1);b(x+2,y+2,w-4,2,mark);b(x+w,y+2,2,h-4,mark);b(x+w,y+3,1,h-6,ink)}
  function chair(type=a.shape,mini=false){
   const soft=type.startsWith('sofa')||type==='chair',metal=/steel|zinc|disc|bistro|block|machine|trestle/.test(type)
   foot(48,75,18)
   leg(37,60,34,73,metal?steel:shade);leg(59,60,62,73,metal?steel:shade)
   if(type==='table-bistro'){l(36,39,39,60,ink,3);l(59,39,56,60,ink,3);o(48,37,12,16,ink);o(48,37,9,13,mid);o(48,37,6,9,hi)}
   else if(type==='table-steel'||type==='table-trestle'){f(33,25,30,30,shade,2);b(36,28,24,24,mid);for(let j=0;j<4;j++)b(37,31+j*6,22,2,hi)}
   else if(type==='table-disc'||type==='table-block'){r(34,22,28,37,ink,7);r(36,24,24,32,mid,6);b(40,26,17,3,hi)}
   else if(soft){f(31,23,34,36,mid,7);r(35,28,26,24,hi,4);b(38,33,20,13,mid);if(type==='chair'){l(34,28,34,58,steel,3);l(62,28,62,58,steel,3)}}
   else{leg(35,27,36,61,shade);leg(60,27,60,61,shade);f(34,25,29,10,mid,2);b(37,28,23,2,hi);b(36,43,25,4,mid);b(39,44,19,1,hi)}
   poly([[31,57],[61,57],[67,61],[63,66],[34,66],[29,62]],ink);poly([[32,57],[60,57],[64,61],[61,63],[34,63],[31,61]],mid);b(36,57,23,2,hi)
  }
  function table(){
   foot(48,75,30)
   let sh=a.shape
   const fx=sh==='table-rect'||sh==='table-steel'||sh==='table-trestle'||sh==='table-cross',round=!fx&&sh!=='table-block'
   if(sh==='table-block'){f(32,43,33,30,shade,1);b(34,45,11,26,mid);b(45,45,1,26,hi)}
   else if(sh==='table-disc'){o(48,72,17,4,ink);o(48,70,15,3,shade);f(43,43,10,26,mid,2);b(44,45,2,23,hi)}
   else if(sh==='table-bistro'){o(48,73,14,3,ink);leg(48,45,48,70,shade);l(47,64,33,71,shade,3);l(49,64,62,71,shade,3);o(48,70,5,3,acc)}
   else if(sh==='table-cross'){poly([[41,45],[55,45],[54,59],[68,70],[61,74],[48,64],[34,74],[28,69],[43,58]],ink);poly([[43,47],[53,47],[51,59],[64,70],[61,71],[48,62],[35,71],[32,69],[45,58]],shade);l(46,48,46,57,hi,2)}
   else if(sh==='table-trestle'){for(let x of [25,64]){leg(x,46,x-5,73,shade);leg(x+5,46,x+11,73,shade);b(x-3,63,14,3,mid)}}
   else if(fx){leg(20,46,18,73);leg(76,46,77,73);leg(29,43,29,65);leg(65,43,65,65);if(sh==='table-steel'){l(18,67,77,67,shade,3);l(20,67,20,73,steel,1);l(75,67,75,73,steel,1)}}
   else{f(45,43,7,28,shade,1);o(48,72,13,3,ink);o(48,70,11,2,mid);b(46,45,2,20,hi)}
   if(round){
    o(48,45,37,13,ink);o(48,41,37,13,shade);o(48,38,35,12,mid);o(48,37,34,11,hi)
    if(sh==='table-round'){o(48,37,32,10,mid);b(25,31,16,2,hi)}
    if(sh==='table-bistro'){o(48,37,31,9,paper);o(48,37,29,8,'#d0bc9d');for(let j=0;j<5;j++)l(25+j*9,33+j%2*4,32+j*9,37+j%2*2,shade,1)}
    if(sh==='table-terra'){o(48,37,33,10,'#d7c3af');for(let j=0;j<35;j++){let x=22+(j*19)%53,y=30+(j*7)%15;if(((x-48)/33)**2+((y-37)/10)**2<.87)b(x,y,2+j%3,1+j%2,[mid,shade,acc,ink][j%4])}}
    if(sh==='table-disc'){o(48,37,32,10,mid);b(20,35,55,2,hi);b(28,39,36,1,shade)}
    b(18,42,60,1,hi)
   }else{
    poly([[14,29],[75,29],[89,43],[85,50],[13,50],[8,43]],ink)
    poly([[16,31],[74,31],[85,42],[12,42]],mid);poly([[12,42],[85,42],[83,47],[14,47]],shade);l(15,42,82,42,hi,1)
    if(sh==='table-steel'){for(let j=0;j<9;j++)l(17+j*7,33,15+j*8,40,hi,1);b(18,45,60,1,steel)}
    else if(sh==='table-block'){b(19,35,51,2,hi);grain(19,34,56,7,shade)}
    else{for(let j=0;j<4;j++)b(18,33+j*2,51+j*2,1,j===1?hi:shade)}
   }
   if(part!=='table')cup(47,31,paper,acc,7,7)
  }
  function sofa(){
   let sh=a.shape,club=/club|tuft/.test(sh),cloud=sh==='sofa-cloud',bench=sh==='sofa-bench',rails=sh==='sofa-rail'
   let w=club?67:82,x=48-w/2|0,back=sh==='sofa-booth'?13:sh==='sofa-module'?26:21,seatY=54
   foot(48,75,w/2)
   for(let xx of [x+9,x+w-12]){b(xx,66,5,7,ink);b(xx+1,66,2,5,shade)}
   if(rails){f(x-1,back-1,w+2,47,steel,3);b(x+4,back+2,w-8,43,ink)}
   if(cloud){for(let j=0;j<3;j++){o(x+17+j*24,43,17,23,ink);o(x+17+j*24,42,15,21,mid);o(x+17+j*24,37,12,16,hi);o(x+17+j*24,54,12,6,shade)}}
   else if(bench){f(x,back+6,w,35,shade,2);wood(x+3,back+8,w-6,22);b(x+2,seatY-5,w-4,5,hi)}
   else{
    f(x,back,w,43,shade,7);r(x+3,back+3,w-6,32,mid,6);b(x+11,back+4,w-22,2,hi)
    if(sh==='sofa-cord'||sh==='sofa-booth'){for(let j=x+7;j<x+w-5;j+=5){b(j,back+5,2,27,shade);b(j+2,back+5,1,24,hi)}}
    if(sh==='sofa-tuft'){for(let yy=back+9;yy<back+29;yy+=8)for(let xx=x+9;xx<x+w-7;xx+=9){d(xx+(yy%2)*3,yy,ink);l(xx,yy,xx+4,yy+4,shade);l(xx,yy,xx-4,yy+4,shade);d(xx+1,yy-1,hi)}}
    if(sh==='sofa-module'){b(47,back+5,3,28,shade);b(50,back+4,1,27,hi)}
   }
   for(let j=0;j<(club?1:2);j++){let xx=x+7+j*(w-14)/2,ww=club?w-14:(w-16)/2;f(xx,seatY-9,ww,16,mid,4);r(xx+3,seatY-8,ww-6,9,hi,3);b(xx+4,seatY+3,ww-8,2,shade)}
   if(!bench&&!rails){for(let xx of [x-2,x+w-12]){f(xx,seatY-12,14,24,mid,5);b(xx+3,seatY-9,8,2,hi)}}
   if(rails){b(x-1,seatY-7,w+2,2,steel);b(x+2,seatY+11,3,10,steel);b(x+w-4,seatY+11,3,10,steel)}
   f(x+2,seatY+8,w-4,7,shade,2);b(x+5,seatY+9,w-10,1,mid)
   if(!bench&&!cloud)grain(x+9,back+7,w-18,24,shade,4)
  }
  function lamp(){
   let sh=a.shape;foot(48,75,15);o(48,72,16,4,ink);o(48,70,14,3,shade);b(38,69,20,1,hi)
   if(sh==='lamp-tripod'){leg(47,32,29,72,shade);leg(50,32,67,72,shade);leg(48,32,48,73,shade);b(45,38,7,3,steel)}
   else{b(46,19,5,52,ink);b(47,20,2,50,mid);b(49,23,1,46,hi)}
   if(sh==='lamp-arc'){for(let j=0;j<15;j++){const x=48+Math.round(22*Math.sin(j/14*Math.PI/2)),y=19-Math.round(13*Math.sin(j/14*Math.PI));b(x-1,y,4,3,ink);b(x,y,2,2,hi)}poly([[58,16],[78,16],[86,30],[54,30]],ink);poly([[60,17],[77,17],[83,28],[56,28]],mid);o(70,29,13,3,'#f1cc85')}
   else if(sh==='lamp-orb'){o(48,23,19,21,ink);o(48,23,17,19,'#e6e5d1');o(45,19,13,16,light);o(43,15,8,9,'#fff9e7');b(43,43,10,5,shade)}
   else if(sh==='lamp-paper'){f(27,8,42,41,paper,4);r(29,10,38,37,'#e8dab7',4);for(let y=14;y<46;y+=4)b(30,y,36,1,'#bdb197');b(32,13,3,30,'#fff2d6');b(27,48,42,3,shade)}
   else{poly([[39,10],[57,10],[70,32],[26,32]],ink);poly([[41,12],[55,12],[67,30],[29,30]],mid);l(42,14,33,29,hi,2);o(48,31,16,3,'#ffe8ae');b(44,8,8,3,shade)}
  }
  function plant(){
   foot(48,75,20);let sh=a.shape,leaf=a.palette==='cream'?'#557358':mid,leafHi=a.palette==='cream'?'#90b06c':hi
   if(sh==='plant-cactus'){f(42,12,16,45,leaf,5);b(46,16,2,38,leafHi);f(29,28,13,24,leaf,4);f(57,21,12,27,leaf,4);b(39,40,6,5,leaf);b(54,35,8,5,leaf);for(let j=0;j<12;j++){d(43+j%4*3,18+j*3,leafHi)}}
   else if(sh==='plant-bamboo'){for(let [x,h] of [[35,48],[47,58],[59,42]]){l(x,58,x-2,58-h,shade,3);for(let j=0;j<4;j++){b(x-2,50-j*11,4,1,acc);poly([[x,47-j*11],[x-11,42-j*11],[x-7,37-j*11]],leaf);poly([[x,44-j*11],[x+13,38-j*11],[x+7,35-j*11]],leafHi)}}}
   else if(sh==='plant-pine'){b(46,21,5,43,shade);for(let j=0;j<5;j++){let y=8+j*10,w=8+j*6;poly([[48,y],[48-w,y+23],[48+w,y+23]],ink);poly([[48,y+3],[50-w,y+20],[46+w,y+20]],leaf);l(48,y+6,53-w,y+18,leafHi,2);for(let k=0;k<j+2;k++)b(44-w/2+k*6,y+17,3,2,paper)}}
   else{
    for(let j=0;j<8;j++){
     let x=20+(j*23)%56,y=10+(j*17)%39
     l(48,58,x,y+6,shade,2)
     if(sh==='plant-monstera'){o(x,y,10,8,ink);o(x+1,y,8,7,leaf);l(x-4,y-3,x+5,y+4,leafHi);for(let k=0;k<3;k++)b(x+2+k*2,y-5+k*3,2,2,'#283d35')}
     else{o(x,y,8+j%3,10-j%3,ink);o(x,y-1,7+j%3,8-j%3,leaf);l(x,y-7,x,y+5,leafHi,1)}
    }
   }
   let pot=sh==='plant-bamboo'||sh==='plant-pine'?shade:acc
   o(48,57,18,5,ink);o(48,57,15,3,'#44352e');poly([[31,58],[65,58],[62,73],[34,73]],ink);poly([[33,59],[63,59],[60,71],[36,71]],pot);b(36,60,4,10,hi);b(32,57,32,3,mid)
  }
  function machine(){
   let sh=a.shape,wide=sh==='machine-trio'||sh==='machine-future'?84:sh==='machine-lever'?58:76,x=48-wide/2|0,top=sh==='machine-lever'?25:20,bt=68,groups=sh==='machine-lever'?1:sh==='machine-trio'||sh==='machine-future'?3:2
   foot(48,75,wide/2)
   b(x+6,67,8,6,ink);b(x+wide-14,67,8,6,ink)
   if(sh==='machine-arch'){
    r(x,top,wide,49,ink,12);r(x+2,top+2,wide-4,45,mid,11);r(x+7,top+6,wide-14,39,hi,9);r(x+13,top+14,wide-26,32,shade,8)
   }else if(sh==='machine-capsule'){r(x,top,wide,46,ink,9);r(x+2,top+2,wide-4,42,mid,8);r(x+5,top+5,wide-10,12,hi,5);b(x+6,top+20,wide-12,16,shade)}
   else if(sh==='machine-future'){poly([[x,top+4],[x+7,top],[x+wide-7,top],[x+wide,top+4],[x+wide,bt],[x,bt]],ink);poly([[x+2,top+5],[x+9,top+2],[x+wide-9,top+2],[x+wide-2,top+5],[x+wide-2,bt-2],[x+2,bt-2]],mid);b(x+3,top+10,wide-6,5,hi);b(x+3,top+17,wide-6,2,acc)}
   else{f(x,top,wide,bt-top,mid,sh==='machine-lever'?6:3);b(x+3,top+3,wide-6,5,hi);b(x+4,top+12,wide-8,8,shade);if(sh==='machine-rail'){for(let j=0;j<5;j++){b(x+3,top+21+j*5,4,2,hi);b(x+wide-7,top+21+j*5,4,2,hi)}}}
   b(x+7,bt-28,wide-14,25,dark);b(x+9,bt-27,wide-18,6,'#465052')
   for(let j=0;j<groups;j++){
    const gx=x+12+((wide-24)*(j+.5)/groups)|0
    f(gx-8,bt-29,16,9,steel,2);b(gx-5,bt-28,10,2,light)
    b(gx-4,bt-20,8,4,shade);l(gx+4,bt-18,gx+12,bt-16,ink,3);b(gx+10,bt-17,6,2,acc);b(gx-2,bt-16,4,3,steel)
    cup(gx-5,bt-11,paper,acc,9,8)
    if(sh==='machine-lever'){l(gx,bt-31,gx-7,top-6,steel,3);f(gx-12,top-9,10,5,shade,1)}
   }
   f(x+5,bt-5,wide-10,6,steel,1);for(let j=0;j<wide-14;j+=4)b(x+7+j,bt-4,2,3,dark)
   b(x+13,top+8,wide-26,2,acc);b(x+4,top+3,3,14,shade);b(x+wide-8,top+3,3,14,hi)
   o(48,top+10,5,5,ink);o(48,top+10,3,3,paper);l(48,top+10,50,top+8,shade)
   for(let j=0;j<Math.min(groups+1,4);j++){let xx=x+6+j*13;cup(xx,top-8,paper,acc,10,7)}
   if(a.channel==='premium'||a.channel==='star'){b(x+wide-20,bt-7,13,3,acc);b(x+wide-18,bt-6,8,1,paper)}
  }
  function grinder(){
   let sh=a.shape;foot(48,75,22)
   if(sh==='grinder-single'){f(30,27,36,43,mid,5);f(34,17,27,10,shade,2);b(39,12,17,5,hi);f(38,39,20,24,dark,2);cup(42,56,paper,acc,10,8);l(40,27,57,27,hi,2)}
   else{
    poly([[32,9],[64,9],[61,29],[55,36],[41,36],[35,29]],ink)
    poly([[34,11],[62,11],[59,28],[54,34],[42,34],[37,28]],'#b9ab81');for(let j=0;j<34;j++){let x=39+j*11%18,y=15+j*7%16;o(x,y,2,1,['#5c3c2b','#875436','#b37e48'][j%3])}
    b(35,11,3,16,'#e4d7b4');b(31,8,34,4,shade)
    f(sh==='grinder-round'?29:33,34,sh==='grinder-round'?38:30,37,mid,sh==='grinder-round'?10:3);b(36,39,24,3,hi);f(41,49,14,12,dark,2);b(44,50,8,3,acc);cup(42,62,paper,acc,10,7)
   }
   f(24,70,48,4,shade,2);b(28,70,39,1,hi)
  }
  function counter(){
   let sh=a.shape;foot(48,75,41);poly([[9,23],[74,23],[91,35],[90,69],[8,69]],ink)
   poly([[11,26],[73,26],[88,35],[9,35]],hi);poly([[11,37],[88,37],[88,67],[11,67]],mid);b(10,35,79,4,shade);b(12,35,75,1,hi)
   if(sh==='counter-flute')for(let j=13;j<87;j+=5){b(j,40,2,25,shade);b(j+2,40,1,25,hi)}
   else if(sh==='counter-tile')for(let yy=40;yy<65;yy+=7)for(let xx=14;xx<87;xx+=9){b(xx,yy,8,6,shade);b(xx+1,yy+1,6,4,mid);b(xx+1,yy+1,6,1,hi)}
   else{b(12,40,76,2,hi);grain(14,42,70,22,shade);b(13,64,74,1,hi)}
   b(12,67,74,4,ink)
  }
  function tile(){
   foot(48,74,39);poly([[12,23],[73,17],[91,38],[27,67],[7,48]],ink)
   poly([[12,25],[72,19],[88,38],[28,64],[9,47]],shade)
   // Tile sample slabs shown angled with thickness across the front.
   poly([[12,24],[71,18],[88,37],[27,61],[9,45]],mid)
   const mask=(x,y)=>x>=10&&x<=88&&y>=20&&y<=61&&y>=24-(x-12)*.10&&y<=61-(x-27)*.39&&y>=x*.95-49&&y<=x*.92+37
   for(let y=20;y<62;y++)for(let x=10;x<89;x++)if(mask(x,y)){
    let t=mid
    if(a.shape==='tile-check')t=(Math.floor((x+y/2)/12)+Math.floor(y/9))%2?hi:shade
    if(a.shape==='tile-wood')t=(Math.floor(y/6)%3===0?shade:mid)
    if(a.shape==='tile-concrete')t=(x*13+y*11)%67===0?hi:mid
    if(a.shape==='tile-terra')t=(x*11+y*17)%31<3?[hi,shade,acc,ink][(x+y)%4]:mid
    d(x,y,t)
   }
   l(28,63,89,39,hi,1)
  }
  function sign(){
   foot(48,75,16);b(46,8,4,60,ink);b(46,11,2,51,steel);b(33,68,31,5,shade)
   f(13,22,70,30,a.shape==='sign-neon'?shade:hi,5);b(17,26,62,22,a.shape==='sign-neon'?ink:mid);b(17,26,62,1,acc)
   // Pixel letterforms (no font dependency).
   let word=a.id==='winter-sign'?'WARM':a.id==='stars-sign'?'OPEN':'COFFEE'
   const glyph={C:[7,4,4,4,7],O:[7,5,5,5,7],F:[7,4,6,4,4],E:[7,4,6,4,7],W:[5,5,5,7,5],A:[2,5,7,5,5],R:[6,5,6,5,5],M:[5,7,7,5,5],P:[6,5,6,4,4],N:[5,7,7,7,5]}
   let scale=2,xx=48-word.length*8/2
   for(let ch of word){(glyph[ch]||glyph.E).forEach((bits,y)=>{for(let i=0;i<3;i++)if(bits&(4>>i))b(xx+i*scale,32+y*scale,scale,scale,a.shape==='sign-neon'?light:ink)});xx+=8}
   if(a.shape==='sign-neon'){b(17,27,61,1,acc);b(17,47,61,1,acc);b(19,29,1,16,hi);b(75,29,1,16,hi)}
  }
  function uniform(){
   foot(48,75,22)
   f(32,11,32,16,shade,6);r(34,12,28,11,mid,4);b(36,14,24,2,hi);b(33,22,33,5,ink);b(38,23,15,2,mid)
   poly([[32,29],[20,33],[12,54],[24,60],[31,46],[31,72],[65,72],[65,46],[72,60],[84,54],[76,33],[63,29]],ink)
   poly([[33,31],[21,35],[14,53],[23,57],[32,41],[33,70],[63,70],[64,41],[73,57],[82,53],[75,35],[62,31]],mid)
   b(36,31,24,5,hi);poly([[38,34],[45,40],[48,36],[52,40],[58,34]],shade)
   b(37,39,3,27,acc);b(56,39,3,27,acc);f(37,48,22,23,shade,2);b(39,49,18,21,a.palette==='petrol'?'#d7cfb6':acc);b(41,58,14,8,mid);b(42,59,12,2,hi);b(46,51,4,3,ink)
   l(22,39,17,51,hi,2);l(73,39,79,51,shade,2);b(45,66,1,4,shade)
  }
  function cups(){
   foot(48,75,34)
   if(a.shape==='paper-cups'){for(let [i,x,y,h] of [[0,14,29,37],[1,38,16,49],[2,62,34,32]]){
    const w=23;poly([[x,y],[x+w,y],[x+w-3,y+h],[x+3,y+h]],ink);poly([[x+2,y+2],[x+w-2,y+2],[x+w-5,y+h-2],[x+5,y+h-2]],paper);b(x+4,y+9,w-8,h-16,mid);b(x+6,y+12,4,h-23,hi);r(x-1,y-4,w+2,7,shade,2);b(x+1,y-4,w-2,2,ink);b(x+8,y+18,8,3,acc);b(x+10,y+23,4,4,hi)
   }}else{
    for(let [x,y,w] of [[13,47,25],[54,46,28],[34,23,26]]){
     o(x+w/2,y+18,w/2+7,5,shade);o(x+w/2,y+16,w/2+6,4,hi);r(x,y,w,17,ink,5);r(x+2,y+2,w-4,13,mid,4);b(x+3,y+4,w-6,3,hi);o(x+w/2,y+1,w/2,4,ink);o(x+w/2,y+1,w/2-2,3,'#724c33');o(x+w+2,y+8,4,5,ink);o(x+w+2,y+8,2,3,paper);b(x+4,y+9,w-8,2,acc)
    }
   }
  }
  function equipment(){
   let sh=a.shape;foot(48,75,36)
   if(sh==='display'){f(10,25,76,46,shade,4);f(13,13,70,45,'#9bafb0',4);b(17,16,62,39,'#cad7cf');b(18,17,3,35,light);b(77,17,2,36,hi);for(let y of [35,53]){b(17,y,62,2,shade);for(let j=0;j<5;j++){f(19+j*11,y-10,9,9,['#dca465','#b77b64','#eccb9c','#a55b4b'][j%4],2);b(21+j*11,y-9,5,2,paper)}}b(13,60,70,8,mid);b(16,60,62,1,hi)}
   else if(sh==='oven'){f(16,9,64,65,shade,3);b(19,12,58,12,mid);b(23,15,28,6,dark);b(27,17,16,2,acc);for(let j=0;j<3;j++)o(61+j*6,17,2,2,hi);f(22,27,52,41,dark,3);for(let j=0;j<4;j++){b(27,34+j*8,42,2,steel);b(29,36+j*8,38,1,shade)}b(25,28,44,3,hi);b(22,70,7,4,ink);b(68,70,7,4,ink)}
   else if(sh==='sink'){for(let x of [19,69])leg(x,42,x+2,73,steel);f(12,28,72,17,mid,2);f(16,30,29,11,dark,3);f(50,30,29,11,dark,3);b(18,31,25,1,hi);b(52,31,25,1,hi);l(47,28,47,13,steel,4);l(48,13,58,13,hi,4);l(58,14,58,20,steel,3);b(14,46,68,3,shade);b(22,61,52,3,steel)}
   else if(sh==='filter'){f(12,61,72,10,shade,2);f(13,29,25,31,mid,5);b(24,22,5,8,ink);o(27,28,13,5,hi);l(35,34,47,24,ink,3);l(44,24,51,23,hi,2);f(54,47,22,13,'#a78d72',4);poly([[52,25],[78,25],[67,45],[62,45]],ink);poly([[54,27],[76,27],[67,43],[63,43]],paper);b(57,28,16,2,acc);b(62,44,6,3,steel)}
  }
  function decor(){
   let sh=a.shape;foot(48,75,30)
   if(sh==='shelf'){f(19,9,58,64,shade,1);for(let y=14;y<67;y+=18){b(23,y,50,14,ink);b(22,y+14,52,2,hi);for(let j=0;j<7;j++){let h=6+(j*7+y)%8;b(25+j*6,y+14-h,5,h,[mid,acc,hi,'#827b65','#b56852'][j%5]);b(26+j*6,y+14-h,1,h,shade)}}b(20,10,3,61,hi)}
   else if(sh==='audio'){f(11,38,74,31,shade,3);b(14,41,68,24,mid);for(let x of [17,68]){f(x,43,12,18,ink,1);o(x+6,51,5,5,shade);o(x+6,51,3,3,steel);o(x+6,59,2,2,shade)}f(31,42,34,20,ink,1);for(let j=0;j<7;j++)b(33+j*4,45,3,15,[hi,acc,mid,shade][j%4]);f(25,27,49,11,shade,2);o(45,31,15,5,ink);o(45,31,8,3,mid);b(48,30,3,2,acc);l(64,28,57,34,steel,2);o(63,28,3,2,hi);for(let x of [16,76])b(x,69,4,5,ink)}
   else{
    f(25,63,46,10,shade,2);b(29,65,38,2,hi);b(38,68,20,3,acc)
    if(sh==='statue-glass'){poly([[47,62],[27,48],[40,14],[57,9],[71,29],[59,43],[68,57]],ink);poly([[47,59],[30,47],[41,16],[56,11],[68,29],[56,43],[65,56]],mid);poly([[43,17],[56,12],[48,38],[33,44]],hi);poly([[48,38],[66,29],[56,43],[63,55],[47,58]],shade);l(45,18,36,43,hi,2);l(54,42,60,55,hi,1)}
    else if(sh==='district-statue'){for(let [x,y,w,h] of [[25,40,30,22],[44,23,29,25],[29,8,28,22]]){poly([[x,y],[x+w,y],[x+w-4,y+h],[x+5,y+h]],ink);poly([[x+2,y+2],[x+w-2,y+2],[x+w-6,y+h-2],[x+6,y+h-2]],mid);b(x+6,y+7,w-12,5,hi);b(x+9,y+8,w-17,2,acc);r(x-1,y-3,w+2,5,shade,1)}b(37,66,22,4,paper);for(let j=0;j<5;j++)b(39+j*4,67,2,1,shade)}
    else{poly([[27,57],[35,33],[56,34],[68,57]],ink);poly([[30,56],[37,35],[55,36],[65,56]],mid);poly([[43,38],[33,25],[53,12],[66,26]],ink);poly([[43,35],[36,25],[53,14],[63,26]],hi);o(49,13,11,9,ink);o(49,12,9,7,acc);b(43,10,9,2,hi)}
   }
  }
  function reward(){
   foot(48,75,29)
   if(a.shape==='money'){for(let i=0;i<4;i++){let x=16+i*7,y=48-i*9;poly([[x,y],[x+49,y-3],[x+60,y+9],[x+11,y+12]],ink);poly([[x+2,y+1],[x+48,y-1],[x+57,y+8],[x+11,y+10]],mid);b(x+14,y+3,29,3,hi);b(x+27,y-1,6,12,paper);for(let j=0;j<3;j++)d(x+32+j,y+5,shade)}}
   else if(a.shape==='ticket'){f(21,17,54,54,shade,2);b(25,20,46,44,paper);b(29,24,38,5,mid);for(let y=34;y<57;y+=5)b(29,y,31-y%7,2,shade);o(59,57,7,5,acc);o(59,57,5,3,shade)}
   else if(a.shape==='tools'){f(15,31,66,39,mid,4);b(17,36,62,4,hi);f(36,24,25,9,shade,2);b(40,27,17,3,hi);b(25,46,46,20,shade);l(29,61,43,46,steel,5);o(44,45,6,5,steel);o(44,43,3,4,shade);l(50,61,64,47,acc,4)}
   else{for(let [x,y,w] of [[14,33,45],[48,22,30]]){poly([[x,y],[x+w,y],[x+w+5,y+7],[x+w+5,67],[x,67]],ink);b(x+2,y+8,w-2,25,mid);poly([[x+2,y+1],[x+w-2,y+1],[x+w+2,y+7],[x+2,y+7]],hi);b(x+11,y+1,6,31,shade);b(x+2,y+24,w-2,2,hi)}}
  }
  if(part==='chair')chair(a.shape)
  else if(part==='table')table()
  else if(part==='sofa')sofa()
  else if(a.shape.startsWith('table')){
   // Catalogue depicts the actual table and two chair pieces, at a consistent scale.
   const old=part
   if(old==='full'){
    const left=image(id,'chair',custom),tb=image(id,'table',custom)
    p.drawImage(left,-6,9,59,64);p.drawImage(left,42,9,59,64);p.drawImage(tb,10,9,76,70)
   }else table()
  } else if(a.shape.startsWith('sofa'))sofa()
  else if(a.shape==='chair')chair()
  else if(a.shape.startsWith('lamp'))lamp()
  else if(a.shape.startsWith('plant'))plant()
  else if(a.shape.startsWith('machine'))machine()
  else if(a.shape.startsWith('grinder'))grinder()
  else if(a.shape.startsWith('counter'))counter()
  else if(a.shape.startsWith('tile'))tile()
  else if(a.shape.startsWith('sign'))sign()
  else if(a.shape==='uniform')uniform()
  else if(a.shape.includes('cups'))cups()
  else if(['display','oven','sink','filter'].includes(a.shape))equipment()
  else if(['money','ticket','tools','package'].includes(a.shape))reward()
  else decor()
  cache.set(key,c);return c
 }
 function paint(ctx,id,x,y,w,h,part='full',custom=''){
  const c=image(id,part,custom);if(!c)return false
  ctx.imageSmoothingEnabled=false;ctx.drawImage(c,Math.round(x),Math.round(y),Math.round(w),Math.round(h));return true
 }
 function scene(id){
  const co=shopCollection(id);if(!co)return null
  let key='scene:'+id;if(cache.has(key))return cache.get(key)
  let c=PX.paper(320,216),{p,b,r,o,l,poly}=PX.brush(c)
  let D=tint(co.floor,.72),P=tint(co.wall,.83),K=tint(co.bar,.60),cream='#f2e6c6'
  b(0,0,320,216,co.floor);b(0,0,320,78,co.wall);b(0,53,320,25,co.lower);b(0,76,320,4,P)
  if(co.floorPattern==='checker'){for(let y=80;y<216;y+=17)for(let x=0;x<320;x+=17)b(x,y,17,17,(Math.floor(x/17)+Math.floor(y/17))%2?'#e7d4be':'#84564d')}
  else if(co.floorPattern==='wood'){for(let y=80;y<216;y+=12){b(0,y,320,1,D);for(let x=-70;x<320;x+=70)b(x+(y*3)%70,y,1,11,D)}}
  else {for(let y=80;y<216;y+=35)b(0,y,320,1,D);for(let x=0;x<320;x+=53)b(x,80,1,136,D);for(let j=0;j<85;j++)b(j*41%320,84+j*29%126,3+j%3,1,tint(co.floor,j%2?.87:1.10))}
  // Windows & winter street / evening city. The room compositions deliberately vary.
  const sides=id==='kissa'||id==='werk'?[18,227]:[205]
  for(let x of sides){
   b(x-3,9,94,46,K);b(x,12,88,40,id==='nord'?'#7495aa':'#728785')
   for(let j=0;j<8;j++){let xx=x+j*12,h=10+(j*11)%23;b(xx,51-h,10,h,['#a89b8b','#899398','#777e85'][j%3]);b(xx+3,52-h+3,3,4,cream);b(xx+6,52-h+10,2,3,'#b9d1c9')}
   if(id==='nord'){b(x,48,88,4,'#d6e0d9');for(let j=0;j<12;j++)b(x+(j*13)%86,13+(j*19)%32,1,1,'#f0f3e5')}
   b(x+42,11,3,41,K);b(x,35,88,2,K);b(x-5,52,98,4,P)
  }
  if(!sides.includes(18)){
   b(14,26,78,3,K);b(14,48,78,3,K)
   for(let j=0;j<6;j++){let xx=18+j*12;b(xx,17+j%2*3,8,9-j%2*3,['#ece1be','#ada18c','#b27152'][j%3]);b(xx+1,19+j%2*3,6,1,co.bar);b(xx,41,8,6,cream)}
  }
  b(118,10,78,18,K);b(120,12,74,14,co.bar)
  // mini sign with raster letters "BREW" using simple pixel shapes.
  const g={B:[6,5,6,5,6],R:[6,5,6,5,5],E:[7,4,6,4,7],W:[5,5,5,7,5]}
  Object.keys(g).forEach((ch,j)=>g[ch].forEach((v,y)=>{for(let k=0;k<3;k++)if(v&(4>>k))b(139+j*10+k*2,14+y*2,2,2,cream)}))
  b(6,84,252,4,K);b(6,87,252,34,co.bar);b(6,88,252,2,co.top);b(8,117,248,4,K)
  if(co.pattern==='flute'||co.pattern==='slat'){for(let x=10;x<254;x+=co.pattern==='slat'?9:5){b(x,90,2,25,K);b(x+2,91,1,23,tint(co.bar,1.22))}}
  if(co.pattern==='tile'){for(let y=91;y<116;y+=8)for(let x=10;x<254;x+=10){b(x,y,9,7,tint(co.bar,(x+y)%3===0?.85:1.16));b(x,y,8,1,co.top)}} 
  if(co.pattern==='block'){b(12,93,240,1,tint(co.bar,1.17));b(12,115,240,1,K)}
  // Back counter and espresso hardware: exact same product assets as cards.
  b(11,76,239,8,co.top);b(10,82,243,2,K)
  paint(p,co.machine,32,26,95,62)
  paint(p,'grinder-01',128,44,38,41)
  paint(p,'display-01',171,47,74,39)
  // Register and cup stack
  b(221,76,22,11,K);b(223,77,18,8,'#243b42');b(226,79,11,2,'#92baaa')
  b(103,77,12,7,cream);b(106,78,6,1,co.bar)
  // Room furniture intentionally uses differing layouts rather than palette swaps.
  if(id==='mono'||id==='nord'){
   paint(p,co.seat,12,126,102,79);paint(p,co.table,96,137,71,64,'table');paint(p,co.table,151,143,45,59,'chair')
  }else if(id==='bistro'){
   paint(p,co.seat,9,127,81,73);paint(p,co.table,82,143,66,54,'table');paint(p,co.table,127,144,42,54,'chair')
  }else{
   paint(p,co.seat,7,129,91,75);paint(p,co.table,91,136,68,67,'table');paint(p,co.table,135,137,42,63,'chair')
  }
  paint(p,co.table,190,140,68,65,'full')
  paint(p,co.lamp,254,100,61,90)
  paint(p,co.plant,270,131,45,64)
  paint(p,co.decor,7,88,45,48)
  // Reflected sunlight / floor mat / door, subtle at pixel resolution.
  b(312,80,8,136,K);b(311,145,5,35,'#c7dfd9');b(291,175,21,15,K);for(let j=0;j<4;j++)b(293,177+j*3,17,1,co.top)
  b(0,211,320,5,K);b(0,0,320,3,K)
  cache.set(key,c);return c
 }
 return {image,paint,scene}
})()
