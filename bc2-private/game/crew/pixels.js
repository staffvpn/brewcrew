// Pixel primitives for the stage and the cast. Rasterized at game resolution.
const PX=(()=>{
 const paper=(w,h)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c}
 function brush(c){
 const p=c.getContext('2d');p.imageSmoothingEnabled=false
 const b=(x,y,w,h,t)=>{p.fillStyle=t;p.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h))}
 const d=(x,y,t)=>b(x,y,1,1,t)
 function r(x,y,w,h,t,n=1){
 b(x,y+n,w,h-2*n,t)
 for(let i=0;i<n;i++){let k=n-i;b(x+k,y+i,w-2*k,1,t);b(x+k,y+h-i-1,w-2*k,1,t)}
 }
 function o(x,y,w,h,t){for(let j=-h;j<=h;j++){let i=Math.round(w*Math.sqrt(1-(j/(h+.26))**2));b(x-i,y+j,i*2+1,1,t)}}
 function l(x,y,a,z,t,n=1){
 let m=Math.ceil(Math.max(Math.abs(a-x),Math.abs(z-y),1))
 for(let i=0;i<=m;i++)b(x+(a-x)*i/m,y+(z-y)*i/m,n,n,t)
 }
 function poly(coords,t){
 let pts=coords.map(([x,y])=>[Math.round(x),Math.round(y)]),ys=pts.map(q=>q[1])
 for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
 let row=[];for(let i=0;i<pts.length;i++){
 let [x1,y1]=pts[i],[x2,y2]=pts[(i+1)%pts.length]
 if((y1<=y&&y2>y)||(y2<=y&&y1>y))row.push(Math.round(x1+(x2-x1)*(y-y1)/(y2-y1)))
 }
 row.sort((a,b)=>a-b);for(let i=0;i<row.length;i+=2)b(row[i],y,row[i+1]-row[i],1,t)
 }}
 function glow(x,y,r,t){let g=p.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,t);g.addColorStop(1,t.slice(0,7)+'00');b(x-r,y-r,2*r,2*r,g)}
 return {p,b,d,r,o,l,poly,glow}
 }
 return {paper,brush}
})()
function drawTool(c,k){
 const {p,b,r,d,l,o}=PX.brush(c)
 const ink='#100f18',wood='#954733',edge='#df8e4e',gold='#ffd77b',ash='#a77561',light='#fff1cc',jade='#43857c',hi='#92d6ae',red='#cb4426'
 p.clearRect(0,0,24,24)
 if(k==='team'){
 for(let [x,y,a] of [[11,2,1],[1,6,0]]){
 r(x,y+9,13,9,ink,3);r(x+1,y+10,11,7,a?'#618097':jade,2);b(x+2,y+11,2,4,a?'#aac1cc':hi)
 r(x+1,y,11,12,ink,3);r(x+2,y+1,9,10,ash,2);r(x+3,y+2,7,8,a?'#e7874a':'#ffc27d',1)
 b(x+3,y+1,7,3,a?'#493338':'#b54423');b(x+3,y+1,5,1,a?'#93634c':'#f28937')
 b(x+2,y+3,2,4,a?'#503840':wood)
 b(x+5,y+5,1,2,ink);b(x+8,y+5,1,2,ink);d(x+6,y+8,wood)
 if(!a){b(x+3,y+13,7,4,edge);b(x+4,y+13,5,3,wood)}
 }
 }else if(k==='phone'){
 r(4,0,16,24,ink,3);r(5,1,14,22,ash,2);r(6,2,12,20,'#37323e',2)
 b(7,4,10,14,jade);b(7,4,10,3,hi);b(10,2,4,1,ink);b(11,19,3,2,light)
 b(8,8,7,5,light);b(9,12,2,2,light);b(9,10,5,1,edge);b(11,15,5,1,hi)
 }else if(k==='stock'){
 r(1,6,22,16,ink,2);b(2,7,20,14,wood)
 for(let y of [8,14]){b(3,y,18,5,edge);b(3,y,18,1,gold);b(4,y+2,1,1,ink);b(19,y+2,1,1,ink)}
 b(10,2,5,19,wood);b(11,3,3,17,ash)
 for(let j=0;j<5;j++){b(2+j,6-j,20-j*2,1,ink);b(3+j,6-j,18-j*2,1,j===4?gold:edge)}
 b(8,4,7,1,wood);b(9,3,5,1,wood);b(8,10,9,6,ink);b(9,11,7,4,light);b(11,12,4,2,ash)
 }else if(k==='menu'){
 r(14,8,10,9,ink,2);r(15,9,8,7,light,2);r(16,10,5,4,ink)
 r(2,7,16,13,ink,3);r(3,8,14,11,ash,3);r(3,8,12,10,light,2);b(4,9,12,2,wood)
 b(5,8,10,1,edge);b(5,12,2,4,'#ffe19f')
 r(0,18,21,5,ink);r(1,19,19,3,ash);b(2,19,17,1,light)
 for(let j of [7,11]){b(j,0,1,2,gold);b(j+1,2,1,2,gold);b(j,4,1,2,gold)}
 }else if(k==='finance'){
 r(3,1,16,22,ink);b(4,2,14,19,'#b07554');b(4,2,12,19,light)
 for(let j=4;j<19;j+=3){b(6,j,j===4?9:6,1,j===4?red:ash);b(13,j,2,1,ash)}
 for(let j=5;j<18;j+=4)b(j,20,2,2,light)
 o(17,17,6,6,ink);o(17,16,5,5,edge);o(17,16,4,4,gold);b(16,14,2,5,wood);d(15,15,light)
 }else if(k==='shop'){
 b(2,7,20,16,ink);b(3,9,18,12,edge);b(5,11,8,8,wood);b(6,12,6,6,jade);l(6,15,9,12,hi);b(14,11,6,11,ink);b(15,12,4,9,wood);d(15,16,gold)
 r(2,2,20,6,ink);b(3,3,18,4,wood)
 for(let i=0;i<5;i++){r(1+i*4,5,6,6,ink);r(2+i*4,5,4,5,i%2?light:red);b(2+i*4,5,4,1,i%2?gold:edge)}
 }
}
