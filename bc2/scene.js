/* Сцена Brew Crew в графике 12 ноября: функции перенесены из версии игры c087ccd без изменений. */
let ctx = null, scale = 1, OX = 0;
let W = 300, H = 560;
const BACK_Y = 100, BAR_TOP = 182, BAR_FACE = 192, BAR_BOT = 230, BAR_X1 = 248;
const FEET = 198;
const DOOR = [322, 514];
let TABLES = [];
const META = [["chef",0,0,67,110],["chef",69,0,66,110],["chef",137,0,75,106],["chef",214,0,71,107],["chef",287,0,50,106],["chef",339,0,58,107],["chef",399,0,47,106],["chef",448,0,62,103],["waiter",512,0,71,106],["waiter",585,0,69,106],["waiter",656,0,75,103],["waiter",733,0,67,103],["waiter",802,0,61,103],["waiter",865,0,73,103],["host",940,0,61,110],["host",1003,0,58,109],["host",1063,0,61,109],["host",1126,0,52,113],["host",1180,0,57,113],["host",1239,0,51,106],["host",1292,0,51,109],["barista",0,115,65,105],["barista",67,115,67,106],["barista",136,115,61,105],["barista",199,115,67,105],["kitchen",268,115,60,103],["kitchen",330,115,69,107],["kitchen",401,115,65,106],["kitchen",468,115,52,101],["clean",522,115,72,106],["clean",596,115,82,106],["clean",680,115,62,106],["clean",744,115,61,103],["guest",807,115,59,108],["guest",868,115,59,111],["guest",929,115,55,106],["guest",986,115,54,102],["guest",1042,115,61,105],["guest",1105,115,49,101],["guest",1156,115,49,102],["guest",1207,115,60,108],["guest",1269,115,57,106],["guest",1328,115,57,103],["guest",0,228,56,102],["guest",58,228,59,104],["guest",119,228,59,106],["guest",180,228,72,103],["guest",254,228,60,103],["guest",316,228,53,101],["guest",371,228,59,102],["guest",432,228,58,102],["guest",492,228,60,99],["guest",554,228,54,105],["kid",610,228,59,81],["kid",671,228,59,93],["kid",732,228,43,75],["kid",777,228,46,78],["kid",825,228,48,75],["kid",875,228,51,83],["old",928,228,52,95],["old",982,228,54,95],["old",1038,228,57,95],["old",1097,228,54,89],["old",1153,228,52,92],["guest",1207,228,56,98],["guest",1265,228,53,99],["guest",1320,228,50,95],["guest",0,336,60,95],["guest",62,336,54,90],["guest",118,336,55,92],["guest",175,336,52,93],["guest",229,336,48,95],["dog",279,336,65,67],["dog",346,336,59,73],["dog",407,336,70,74],["dog",479,336,63,70],["dog",544,336,60,66],["dog",606,336,60,74],["dog",668,336,78,68],["dog",748,336,64,71],["dog",814,336,73,70],["cat",889,336,53,68],["cat",944,336,51,70],["cat",997,336,64,75],["cat",1063,336,56,69],["cat",1121,336,64,67],["cat",1187,336,62,75],["cat",1251,336,61,76],["pet",1314,336,41,60],["pet",0,433,47,39],["pet",49,433,55,47],["pet",106,433,43,57],["pet",151,433,32,64],["dog",185,433,64,74],["dog",251,433,61,68],["dog",314,433,70,71],["dog",386,433,60,68],["dog",448,433,65,68],["dog",515,433,70,68],["dog",587,433,73,76],["dog",662,433,66,68],["dog",730,433,68,71],["cat",800,433,56,69],["cat",858,433,52,71],["cat",912,433,57,73],["cat",971,433,53,71],["cat",1026,433,61,70],["cat",1089,433,58,77],["pet",1149,433,54,35],["pet",1205,433,42,58],["pet",1249,433,69,67],["pet",1320,433,42,75],["cat",0,512,47,44],["pet",49,512,40,33],["item",91,512,55,38],["item",148,512,61,35],["item",211,512,25,24],["item",238,512,28,27],["item",268,512,48,63],["item",318,512,33,33],["item",353,512,43,26],["item",398,512,49,48],["item",449,512,44,61],["item",495,512,48,59],["item",545,512,46,52],["item",593,512,74,67],["item",669,512,76,67],["item",747,512,90,55],["item",839,512,68,88],["item",909,512,102,66],["item",1013,512,65,73],["item",1080,512,42,86],["item",1124,512,75,90],["item",1201,512,60,39],["item",1263,512,57,37],["item",0,604,83,55],["item",85,604,27,26],["item",114,604,55,31],["item",171,604,40,31],["item",213,604,42,23]];
const POOL = {}; META.forEach((m,i)=>(POOL[m[0]] = POOL[m[0]] || []).push(i));
const GUESTS = POOL.guest.concat(POOL.old||[]).filter(i=>i!==38);
const ITEM = {bowl:114, bed:127, tree:128, carrier:126, aquarium:110, parrot:92, duck:119, ball:117};
const atlas = new Image(); let atlasReady = false; atlas.onload = () => { atlasReady = true; }; atlas.src = 'sprites.png';
const R = (a,b)=>a+Math.random()*(b-a), RI=(a,b)=>Math.floor(R(a,b+1)), pick=a=>a[Math.floor(Math.random()*a.length)], chance=p=>Math.random()<p;
const HOOK = {};
let S = { base:'center', weather:'sun', dishes:0, kitchen:null, meters:{chaos:0}, tips:0, gm:9*60, day:1, city:'msk', ent:{interiors:[]}, interior:{}, focus:null, mods:[], name:'Кофейня', path:null, promo:null, rep:3, rooms:[{id:'main'}], staff:[], stock:{}, story:{flags:{}}, level:3, c:{fights:0} };
const UPG = {machine:2, showcase:1, tables:4, decor:1, sign:1, register:1, pets:0, lamps:1, menu:1};
function room(id){ return {upg:UPG, id:'main'}; }
function rt(id){ return {jobs:[], guests:[], queue:[], staff:{}}; }
function absNow(){ return S.day*1440 + S.gm; }
const SCENE_STYLES = {
  base:{ wall:'#efe2cc', wall2:'#c98f62', trim:'#7a4e32', floor:'planks', fA:'#b98a5e', fB:'#ad7f55', face:'#8a5636', top:'#d9b48a', topEdge:'#6e4129', panel:'#7a4a2e', stool:'#c0573f', stoolLeg:'#4a3324', table:'#e9d6b6', tableLeg:'#5a3c26', chair:'#8a5636', soft:'#b4553f', rug:'#c9a06e', rugB:'#b88c58', lamp:'pendant', lampC:'#2f2a26', glowRGB:'255,214,150', plant:'#5e8f55', back:'#5a524a', pot:'#b06a3a', board:'#2c2a28', boardFrame:'#6e4129', light:false },
  loft:{ wall:'#a87a65', wall2:'#8e7266', trim:'#4a4542', floor:'concrete', fA:'#9a948d', fB:'#8f8983', face:'#3e3a38', top:'#8a6448', topEdge:'#5e4330', panel:'#34302e', stool:'#7a5a40', stoolLeg:'#2c2a29', table:'#8a6448', tableLeg:'#2c2a29', chair:'#2f2c2a', soft:'#6e4a36', rug:'#6e5e52', rugB:'#62544a', lamp:'edison', lampC:'#2a2826', glowRGB:'255,206,140', plant:'#56804e', back:'#4a4542', pot:'#5a5652', board:'#2c2a28', boardFrame:'#2c2a29', brick:true },
  scandi:{ wall:'#f4efe6', wall2:'#e4dccf', trim:'#c9b896', floor:'oak', fA:'#e4d3b3', fB:'#dccaa8', face:'#f7f3ec', top:'#d8c19a', topEdge:'#bfa57c', panel:'#ebe4d8', stool:'#9fb8a8', stoolLeg:'#c9b08a', table:'#f7f3ec', tableLeg:'#c9b08a', chair:'#c9b08a', soft:'#9fb8a8', rug:'#e8e0d2', rugB:'#ddd3c2', lamp:'dome', lampC:'#c9b896', glowRGB:'255,248,228', plant:'#5d8d64', back:'#cfc6b6', pot:'#ece6da', board:'#3f4a46', boardFrame:'#c9b896', light:true },
  soviet:{ wall:'#b9d5c8', wall2:'#e8ede6', trim:'#7e9488', floor:'checker', fA:'#d2a896', fB:'#ece4d4', face:'#d9cfb8', top:'#a9c4b8', topEdge:'#7e9488', panel:'#cfc4aa', stool:'#c86a5e', stoolLeg:'#8a8a86', table:'#eef0ea', tableLeg:'#8a8a86', chair:'#c86a5e', soft:'#c86a5e', rug:null, lamp:'fan', lampC:'#8a8a86', glowRGB:'255,246,220', plant:'#5e8f55', back:'#cfc6b6', pot:'#b06a3a', board:'#f1e4bc', boardFrame:'#c86a5e', light:true, tiles:true },
  neon:{ wall:'#433a5c', wall2:'#382f4f', trim:'#2a2340', floor:'terrazzo', fA:'#3b3452', fB:'#3b3452', face:'#2a2340', top:'#5a4e78', topEdge:'#211b33', panel:'#2a2340', stool:'#b46a93', stoolLeg:'#1e1a2c', table:'#5a4e78', tableLeg:'#1e1a2c', chair:'#4a3f66', soft:'#8e4d74', rug:'#4b4166', rugB:'#433a5c', lamp:'neon', lampC:'#1e1a2c', glowRGB:'232,154,192', plant:'#4f7d62', back:'#2c2640', pot:'#2a2340', board:'#2a2340', boardFrame:'#b46a93', neon:true }
};
function chair(x, y){ rect(x-6, y-14, 12, 3, '#5a3a22'); rect(x-6, y-14, 2, 16, '#5a3a22'); rect(x+4, y-14, 2, 16, '#5a3a22'); rect(x-6, y-4, 12, 3, '#7a5232'); }
function rect(x,y,w,h,c){ ctx.fillStyle = c; ctx.fillRect(x,y,w,h); }
function plant(x, y, s){ rect(x-5*s, y-9*s, 10*s, 9*s, '#9a5a32'); rect(x-6*s, y-10*s, 12*s, 2*s, '#b06a3a'); ctx.fillStyle = '#4e9a48'; for(let i=0;i<5;i++){ ctx.beginPath(); ctx.ellipse(x + (i-2)*3.5*s, y - 14*s - (i%2)*4*s, 3.2*s, 6*s, (i-2)*0.35, 0, 7); ctx.fill(); } ctx.fillStyle = '#6cbf5e'; ctx.beginPath(); ctx.ellipse(x, y-20*s, 2.6*s, 6*s, 0, 0, 7); ctx.fill(); }
const INT_STYLE = {int_loft:'loft', int_scandi:'scandi', int_soviet:'soviet', int_neon:'neon'};
let TIPJAR = null;
let DISHPILE = null, BARPILE = null;
function bubble(x, y, kind){
  ctx.fillStyle = '#fffaf0'; ctx.strokeStyle = '#3a2a1e'; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x-9, y-14, 18, 13, 3) : ctx.rect(x-9,y-14,18,13); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x-2,y-1); ctx.lineTo(x,y+3); ctx.lineTo(x+2,y-1); ctx.fill();
  ctx.fillStyle = '#3a2a1e'; ctx.font = '800 8px "Golos Text",sans-serif'; ctx.textAlign = 'center';
  if(kind==='phone'){ rect(x-3,y-12,6,9,'#2a2a2a'); rect(x-2,y-11,4,6,'#6ab0ff'); }
  else if(kind==='sleep'){ ctx.fillText('Zz', x, y-4); }
  else if(kind==='chat'){ ctx.fillText('...', x, y-5); }
  else if(kind==='cup'){ rect(x-3,y-11,6,7,'#f3e8d3'); rect(x-3,y-11,6,2,'#8a5a3a'); rect(x-4,y-5,8,1,'#3a2a1e'); }
  else if(kind==='smoke'){ ctx.fillText('~', x, y-4); }
  ctx.textAlign = 'left';
}
function progress(x, y, v, col){ rect(x-12, y-3, 24, 5, 'rgba(0,0,0,.6)'); rect(x-11, y-2, 22*clamp(v,0,1), 3, col); }
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
function txt(t,x,y,font,c,align){ ctx.fillStyle = c; ctx.font = font; ctx.textAlign = align||'left'; ctx.fillText(t,x,y); ctx.textAlign = 'left'; }
function glow2(x,y,r,rgb,a){ const g = ctx.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,`rgba(${rgb},${a})`); g.addColorStop(1,`rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x-r,y-r,r*2,r*2); }
function glow(x, y, r, col, a){ const g = ctx.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); ctx.fillStyle = g; ctx.fillRect(x-r, y-r, r*2, r*2); }
function EL(x,y,rx,ry,c){ ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,7); ctx.fill(); }
function RR(x,y,w,h,r,c){ ctx.fillStyle = c; ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(x,y,w,h,r); else ctx.rect(x,y,w,h); ctx.fill(); }
function shadow(x, y, w){ ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y, w, w*0.32, 0, 0, Math.PI*2); ctx.fill(); }
function walkPose(e){ const b = e.walk ? Math.abs(Math.sin(e.t*11))*2.2 : Math.sin(e.t*2)*0.4; const r = e.walk ? Math.sin(e.t*11)*0.06 : 0; return [b, r]; }
function drawSprite(i, cx, fy, h, flip, rot, alpha){
  if(!atlasReady) return;
  const m = META[i]; const s = h/m[4]; const w = m[3]*s;
  ctx.save(); ctx.translate(cx, fy); if(rot) ctx.rotate(rot); if(flip) ctx.scale(-1,1); if(alpha!=null) ctx.globalAlpha = alpha;
  ctx.drawImage(atlas, m[1], m[2], m[3], m[4], -w/2, -h, w, h); ctx.restore();
}
function sceneStool(st, x, y){ rect(x-1,y-14,2,14,st.stoolLeg); rect(x-6,y-1,12,2,st.stoolLeg); rect(x-5,y-7,10,1.5,st.stoolLeg); EL(x,y-15,8,3.2,st.stool); EL(x,y-16,8,3,st.stool); rect(x-7,y-17,14,1,'rgba(255,255,255,.2)'); }
function sceneTable(st, x, y, L, i){
  shadow(x, y+2, 20);
  rect(x-1.5,y-14,3,14,st.tableLeg); EL(x,y,9,2.5,st.tableLeg);
  const rx = L>=10 ? 25 : 22;
  EL(x,y-15,rx,8,st.topEdge); EL(x,y-16,rx,8,st.table);
  if(st.tiles){ ctx.save(); ctx.beginPath(); ctx.ellipse(x,y-16,rx,8,0,0,7); ctx.clip(); for(let k=-rx;k<rx;k+=6) rect(x+k,y-24,3,16,'rgba(200,106,94,.22)'); ctx.restore(); }
  if(st.neon){ ctx.strokeStyle = 'rgba(232,154,192,.5)'; ctx.lineWidth = 1; ctx.beginPath(); ctx.ellipse(x,y-16,rx,8,0,0,7); ctx.stroke(); }
  if(L>=5 && !st.tiles){ ctx.fillStyle = 'rgba(200,80,60,.25)'; ctx.fillRect(x-5, y-21, 10, 10); }
  if(L>=8){ rect(x+8, y-24, 2, 7, '#f3e8d3'); rect(x+8.5, y-26, 1, 2, '#ffd36b'); }
  if(L>=20){ ctx.fillStyle = `rgba(255,220,140,${0.12+0.06*Math.sin(performance.now()/500+i)})`; ctx.beginPath(); ctx.ellipse(x, y-16, rx+6, 11, 0, 0, 7); ctx.fill(); }
}
function sceneChair(st, x, y, soft){
  const sc = soft ? st.soft : st.chair; rect(x-8, y-12, 16, 4, sc); rect(x-8, y-12, 16, 1, 'rgba(255,255,255,.15)'); rect(x-7, y-8, 2, 8, st.tableLeg); rect(x+5, y-8, 2, 8, st.tableLeg);
  if(soft){ RR(x-10,y-32,20,18,7,st.soft); RR(x-11,y-16,22,8,4,st.soft); rect(x-8,y-30,16,2,'rgba(255,255,255,.12)'); return; }
  if(st.light && !st.tiles){ RR(x-8,y-30,16,14,6,st.chair); RR(x-6,y-28,12,10,5,'#efe6d6'); return; }
  if(st.neon){ RR(x-9,y-30,18,16,6,st.chair); return; }
  if(st.brick){ rect(x-8,y-30,16,3,st.chair); rect(x-8,y-30,2,16,st.chair); rect(x+6,y-30,2,16,st.chair); rect(x-8,y-22,16,2,st.chair); return; }
  if(st.tiles){ RR(x-8,y-30,16,12,2,st.chair); rect(x-8,y-30,2,16,'#8a8a86'); rect(x+6,y-30,2,16,'#8a8a86'); return; }
  RR(x-8,y-30,16,12,3,st.chair); rect(x-6,y-27,12,2,'rgba(255,255,255,.15)');
}
function sceneLamps(st, u, now){
  if(st.outdoor) return;
  const on = st !== SCENE_STYLES.base || u.decor >= 2;
  if(!on) return;
  const xs = [92, 150, 208];
  xs.forEach((x,i)=>{
    if(st.lamp==='pendant'){ rect(x,0,1,118,st.lampC); ctx.fillStyle = st.lampC; ctx.beginPath(); ctx.moveTo(x-10,128); ctx.lineTo(x+11,128); ctx.lineTo(x+5,118); ctx.lineTo(x-4,118); ctx.fill(); EL(x+0.5,129,5,2,'#ffe2a8'); glow2(x,150,50,st.glowRGB,0.15); }
    else if(st.lamp==='edison'){ const l = 112+(i%2)*8; rect(x,0,1,l,st.lampC); rect(x-2,l,5,3,'#5e4330'); EL(x+0.5,l+7,3.5,4.5,'rgba(255,220,150,.9)'); glow2(x,l+7,44,st.glowRGB,0.15); }
    else if(st.lamp==='dome'){ rect(x,0,1,116,st.lampC); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x+0.5,126,11,Math.PI,0); ctx.fill(); rect(x-10.5,125,22,2,'#ece6da'); glow2(x,140,48,st.glowRGB,0.15); }
    else if(st.lamp==='neon'){ rect(x-14,0,1,120,st.lampC); rect(x+14,0,1,120,st.lampC); ctx.save(); ctx.shadowBlur = 8; ctx.shadowColor = '#e89ac0'; RR(x-18,120,36,3,1.5,'rgba(240,190,215,.95)'); ctx.restore(); glow2(x,134,46,st.glowRGB,0.12); }
  });
  if(st.lamp==='fan'){ const a = now*1.5; ctx.fillStyle = '#9a9a96'; for(let j=0;j<3;j++){ ctx.save(); ctx.translate(156,4); ctx.rotate(a+j*2.09); ctx.fillRect(0,-2,22,4); ctx.restore(); } EL(156,4,4,4,'#6a6a66'); [44,196].forEach(x=>{ rect(x,0,1,116,'#8a8a86'); EL(x+0.5,124,10,7,'rgba(255,255,255,.92)'); glow2(x,130,44,st.glowRGB,0.14); }); }
  if(u.decor>=17 && st.lamp!=='fan'){ ctx.fillStyle = '#c9a24a'; ctx.fillRect(156,0,1,10); EL(156,13,10,3,'#c9a24a'); for(let i=-2;i<=2;i++) EL(156+i*4, 16, 1.4, 1.4, `rgba(255,230,150,${0.5+0.2*Math.sin(now*2+i)})`); }
}
function sceneBar(st, u, now, r){
  const x0 = 6, x1 = BAR_X1;
  ctx.fillStyle = st.top; ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(x0-4,BAR_TOP,x1-x0+8,BAR_FACE-BAR_TOP+2,[4,4,0,0]); else ctx.rect(x0-4,BAR_TOP,x1-x0+8,BAR_FACE-BAR_TOP+2); ctx.fill();
  rect(x0-4,BAR_TOP,x1-x0+8,2,'rgba(255,255,255,.22)'); rect(x0-4,BAR_FACE,x1-x0+8,2,st.topEdge);
  const fy = BAR_FACE+2, fh = BAR_BOT-fy;
  rect(x0,fy,x1-x0,fh,st.face);
  if(st.brick){ for(let x=x0;x<x1;x+=12) rect(x,fy,1,fh,'rgba(255,255,255,.06)'); }
  else if(st.light && !st.tiles){ for(let x=x0;x<x1;x+=6) rect(x,fy,1,fh,'rgba(0,0,0,.05)'); }
  else if(st.tiles){ for(let y=fy;y<fy+fh;y+=9) for(let x=x0;x<x1;x+=9) rect(x,y,8,8,(((x+y)/9)|0)%2?'#d9cfb8':'#cfc4aa'); }
  else if(st.neon){ for(let x=x0;x<x1;x+=8) RR(x+1,fy+3,6,fh-6,3,'#332a4a'); }
  else { for(let x=x0;x<x1;x+=30){ rect(x+3,fy+4,24,fh-8,'rgba(255,255,255,.07)'); rect(x+3,fy+4,24,1,'rgba(255,255,255,.12)'); } }
  rect(x0,BAR_BOT-6,x1-x0,2,st.neon?'#8fd0dc':st.light?'#c9b08a':'#b8a070');
  rect(x0,BAR_BOT,x1-x0,3,'rgba(0,0,0,.22)');
  if(st.neon){ ctx.save(); ctx.shadowBlur = 6; ctx.shadowColor = '#e89ac0'; rect(x0,BAR_FACE+1,x1-x0,1.5,'rgba(232,154,192,.8)'); ctx.shadowColor = '#8fd0dc'; rect(x0,BAR_BOT-1,x1-x0,1.5,'rgba(143,208,220,.6)'); ctx.restore(); }
  txt('ВЫДАЧА', 112, BAR_FACE+13, '800 6px "Golos Text",sans-serif', st.light ? 'rgba(60,40,30,.5)' : 'rgba(255,240,220,.55)', 'center');
  // касса по уровню
  const L = u.register, rx = 202;
  if(L<1){ RR(rx, BAR_TOP-12, 22, 12, 1, '#3a3a3a'); rect(rx+2, BAR_TOP-10, 18, 4, '#6a6a6a'); }
  else { RR(rx, BAR_TOP-20, 26, 16, 2, '#222'); RR(rx+2, BAR_TOP-18, 22, 12, 1, L>=10 ? '#3a8ad8' : '#4ab07a'); txt('₽', rx+13, BAR_TOP-9, '800 7px "Golos Text",sans-serif', '#fff', 'center'); rect(rx+11, BAR_TOP-4, 4, 4, '#222');
    if(L>=10){ RR(rx+30, BAR_TOP-10, 10, 10, 1, '#2a2a2a'); rect(rx+32, BAR_TOP-8, 6, 3, '#7fc76a'); }
    if(L>=6){ rect(rx-10, BAR_TOP-9, 7, 9, '#fff'); rect(rx-9, BAR_TOP-8, 5, 5, '#2a2a2a'); rect(rx-8, BAR_TOP-7, 1, 1, '#fff'); rect(rx-6, BAR_TOP-5, 1, 1, '#fff'); }
    if(L>=18){ ctx.save(); ctx.shadowColor = '#8fd0dc'; ctx.shadowBlur = 5; txt('КАССА', 213, BAR_TOP-26, '800 6px "Golos Text",sans-serif', '#d8f6ff', 'center'); ctx.restore(); } }
  // купол с выпечкой
  if(u.showcase>=1){ ctx.fillStyle = 'rgba(230,245,250,.6)'; ctx.beginPath(); ctx.ellipse(164,BAR_TOP-2,15,13,0,Math.PI,0); ctx.fill(); rect(147,BAR_TOP-2,34,2,'#ddd'); EL(158,BAR_TOP-5,5,3,'#d9a066'); EL(169,BAR_TOP-5,5,3,'#c98a5a'); EL(164,BAR_TOP-9,5,3,'#e9c46a'); EL(164,BAR_TOP-15,2,1.5,'#ccc'); }
  // готовые напитки на выдаче
  const ready = Math.min(4, r.pickup.length);
  for(let i=0;i<ready;i++){ const cx = 98+i*11; RR(cx,BAR_TOP-10,8,10,1,'#f3e8d3'); rect(cx,BAR_TOP-10,8,2,'#8a5a3a'); }
  // банка чаевых
  const jar = (S.tips||{}).jar||0, fill = clamp(jar/tipJarCap(), 0, 1);
  RR(186, BAR_TOP-13, 10, 13, 2, 'rgba(220,240,250,.55)'); rect(187, BAR_TOP-13 + 13*(1-fill), 8, 13*fill, '#d8b04a'); rect(185, BAR_TOP-14, 12, 2, '#8a8a8a');
  TIPJAR = {x:191, y:BAR_TOP-6};
  // салфетки, цветок
  rect(26, BAR_TOP-8, 10, 8, '#c9c2b6'); rect(27, BAR_TOP-11, 8, 3, '#fff');
  if(u.decor>=12){ RR(138, BAR_TOP-8, 6, 8, 1, '#ece6da'); EL(141, BAR_TOP-12, 4, 4, st.plant); EL(141, BAR_TOP-14, 2, 2, '#e8a0c0'); }
  if(u.pets>=18) drawSprite(ITEM.parrot, 238, BAR_TOP+1, 26, false, Math.sin(now*3)*0.05);
  holDeco(12, BAR_TOP+1, 0);
}
function tipJarCap(){ return S.level >= 10 ? 60000 : 25000; }
function holDeco(x, y, k){ const h = holiday(); if(!h) return; const now = performance.now()/1000;
  if(h.id==='halloween') pumpkin(x, y);
  else if(h.id==='newyear'){ if(k===0){ ctx.fillStyle = '#2e6a3a'; ctx.beginPath(); ctx.moveTo(x, y-22); ctx.lineTo(x-9, y-2); ctx.lineTo(x+9, y-2); ctx.fill(); rect(x-1.5, y-2, 3, 3, '#5a3a22'); [[-4,-8,'#e0574a'],[3,-12,'#ffd36b'],[0,-5,'#6ab0ff']].forEach(([dx,dy,c])=>{ ctx.fillStyle = c; ctx.fillRect(x+dx, y+dy, 2, 2); }); } else { for(let i=0;i<5;i++){ ctx.fillStyle = ['#e0574a','#ffd36b','#6ab0ff','#7fc76a','#ff8ad8'][(i + Math.floor(now*2))%5]; ctx.beginPath(); ctx.arc(x-12+i*6, y-4+Math.sin(i)*1.5, 1.6, 0, 7); ctx.fill(); } } }
  else if(h.id==='valentine' || h.id==='march8') heart(x, y-6, 3, h.id==='march8' ? '#ff8ad8' : '#e0574a');
  else if(h.id==='sept1'){ ctx.fillStyle = '#ffd36b'; ctx.beginPath(); ctx.arc(x, y-6, 3, 0, 7); ctx.fill(); rect(x-0.5, y-3, 1, 4, '#4a6a2a'); }
}
function holiday(){ const d = new Date(); const m = d.getMonth()+1, day = d.getDate();
  if((m===10 && day>=24) || (m===11 && day<=2)) return {id:'halloween', n:'Хэллоуин'};
  if((m===12 && day>=20) || (m===1 && day<=10)) return {id:'newyear', n:'Новый год'};
  if(m===2 && day>=10 && day<=15) return {id:'valentine', n:'День влюблённых'};
  if(m===3 && day>=5 && day<=9) return {id:'march8', n:'8 марта'};
  if((m===8 && day>=29) || (m===9 && day<=3)) return {id:'sept1', n:'1 сентября'};
  if(m>=6 && m<=8) return {id:'summer', n:'Лето'};
  return null; }
function heart(x, y, s, c){ ctx.fillStyle = c||'#e0574a'; ctx.beginPath(); ctx.arc(x-s/2, y, s/2, 0, 7); ctx.arc(x+s/2, y, s/2, 0, 7); ctx.fill(); ctx.beginPath(); ctx.moveTo(x-s, y+1); ctx.lineTo(x, y+s*1.4); ctx.lineTo(x+s, y+1); ctx.fill(); }
function pumpkin(x, y){ ctx.fillStyle = '#e07a20'; ctx.beginPath(); ctx.ellipse(x, y-4, 6, 4.5, 0, 0, 7); ctx.fill(); rect(x-0.5, y-10, 1.5, 3, '#4a6a2a'); ctx.fillStyle = '#2a1a0a'; ctx.fillRect(x-3, y-5, 1.5, 1.5); ctx.fillRect(x+1.5, y-5, 1.5, 1.5); ctx.fillRect(x-2, y-2.5, 4, 1); }
function sceneFloor(st, u){
  // за стойкой
  rect(0, BACK_Y+38, W, BAR_TOP-BACK_Y-38+12, st.back); for(let x=0;x<W;x+=8) rect(x,BACK_Y+38,1,BAR_TOP-BACK_Y-38,'rgba(0,0,0,.07)'); for(let y=BACK_Y+42;y<BAR_TOP;y+=8) rect(0,y,W,1,'rgba(0,0,0,.07)');
  const y0 = BAR_TOP;
  if(st.floor==='planks'){ rect(0,y0,W,H-y0,st.fA); for(let y=y0;y<H;y+=14){ const off = (((y-y0)/14)%3)*37; rect(0,y,W,1,'rgba(0,0,0,.07)'); for(let x=-110;x<W;x+=110){ rect(x+off,y,1,14,'rgba(0,0,0,.07)'); if(((x+y)/7|0)%4===0) rect(x+off+1,y+1,109,13,st.fB); } } }
  else if(st.floor==='concrete'){ rect(0,y0,W,H-y0,st.fA); for(let y=y0;y<H;y+=60) rect(0,y,W,1,'rgba(0,0,0,.06)'); for(let x=0;x<W;x+=75) rect(x,y0,1,H-y0,'rgba(0,0,0,.05)'); for(let i=0;i<30;i++) rect((i*97)%W,y0+((i*61)%(H-y0)),12,1,'rgba(255,255,255,.05)'); }
  else if(st.floor==='oak'){ rect(0,y0,W,H-y0,st.fA); for(let y=y0;y<H;y+=16){ const off = (((y-y0)/16)%3)*41; rect(0,y,W,1,'rgba(0,0,0,.045)'); for(let x=-124;x<W;x+=124){ rect(x+off,y,1,16,'rgba(0,0,0,.045)'); if(((x+y)/8|0)%3===0) rect(x+off+1,y+1,123,15,st.fB); } } }
  else if(st.floor==='checker'){ for(let y=y0;y<H;y+=26) for(let x=0;x<W;x+=26) rect(x,y,26,26,(((x+y)/26)|0)%2?st.fA:st.fB); }
  else if(st.floor==='terrazzo'){ rect(0,y0,W,H-y0,st.fA); const cs = ['rgba(232,154,192,.18)','rgba(143,208,220,.16)','rgba(255,255,255,.08)']; for(let i=0;i<160;i++) rect((i*53)%W,y0+((i*89)%(H-y0)),2,2,cs[i%3]); }
  else if(st.floor==='deck'){ rect(0,y0,W,H-y0,st.fA); for(let y=y0;y<H;y+=10) rect(0,y,W,1,'rgba(0,0,0,.12)'); }
  { const g = ctx.createLinearGradient(0,BAR_BOT,0,BAR_BOT+18); g.addColorStop(0,'rgba(0,0,0,.16)'); g.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(0,BAR_BOT,BAR_X1,18); }
  // ковёр под столиками
  if(st.rug && u.decor>=5 && TABLES.length){ const t0 = TABLES[0], tl = TABLES[Math.min(TABLES.length-1, 3)]; const y1 = t0.y - 30, y2 = Math.min(H-20, tl.y + 26); RR(10, y1, 214, y2-y1, 8, st.rug); ctx.strokeStyle = st.rugB; ctx.lineWidth = 2; ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(15, y1+5, 204, y2-y1-10, 5); else ctx.rect(15, y1+5, 204, y2-y1-10); ctx.stroke(); }
  // правая стена со входом
  rect(W-5, y0, 5, H-y0, st.trim); rect(W-5, DOOR[1]-34, 5, 62, 'rgba(200,230,240,.85)'); rect(W-5, DOOR[1]-36, 5, 2, st.topEdge); rect(W-5, DOOR[1]+28, 5, 2, st.topEdge);
  RR(W-30, DOOR[1]-24, 24, 46, 3, 'rgba(0,0,0,.12)');
  // пятна от бардака
  const nStains = Math.floor(S.meters.chaos/12);
  for(let i=0;i<nStains;i++){ const sx = 20 + (i*97)%250, sy = 250 + (i*53)%Math.max(40, H-280); EL(sx, sy, 7+(i%3)*2, 3, 'rgba(60,40,20,.3)'); }

}
function sceneKitchenFront(st, now){
  const k = S.kitchen || {tier:0}; const x = BAR_X1 + 4, y = 156;
  if(!k.tier && !k.build){ // дверь в подсобку
    rect(x, BACK_Y+38, W-x, BAR_TOP-BACK_Y-38, st.panel); rect(x+12, BACK_Y+44, 26, BAR_TOP-BACK_Y-44, st.topEdge); rect(x+14, BACK_Y+46, 22, BAR_TOP-BACK_Y-46, st.face); EL(x+32, 166, 1.5, 1.5, '#e0b040');
    txt('ПОДСОБКА', x+25, BACK_Y+54, '700 4.5px "Golos Text",sans-serif', st.light ? 'rgba(60,40,30,.6)' : 'rgba(255,240,220,.6)', 'center'); return; }
  // раздача кухни
  rect(x-2, y, W-x+2, 4, st.top); rect(x, y+4, W-x, BAR_TOP-y-4, st.face); rect(x, y+4, W-x, 1, 'rgba(0,0,0,.2)');
  if(k.tier>=3){ ctx.strokeStyle = '#777'; ctx.lineWidth = 0.8; ctx.beginPath(); ctx.moveTo(x, 132); ctx.lineTo(W, 132); ctx.stroke(); for(let i=0;i<3;i++) rect(x+6+i*12, 132, 7, 9, '#fffaf0'); }
  if(k.tier>=1){ RR(x+6, y-6, 12, 6, 2, '#f3e8d3'); EL(x+12, y-6, 4, 1.5, '#d9a066'); }
  if(k.tier>=2){ RR(x+24, y-6, 12, 6, 2, '#f3e8d3'); EL(x+30, y-6, 4, 1.5, '#e9c46a'); }
}
function sceneKitchenBack(st, now, r){
  const k = S.kitchen || {tier:0}; const base = BACK_Y - 2;
  if(k.build){ for(let x=226;x<298;x+=12){ rect(x, base-24, 6, 3, '#e8c020'); rect(x+6, base-24, 6, 3, '#2a2a2a'); } txt('РЕМОНТ КУХНИ', 262, base-8, '800 6px "Golos Text",sans-serif', st.light ? '#4a3a30' : '#fff', 'center'); return; }
  if(!k.tier){ for(let i=0;i<4;i++){ RR(232+i*8, base-18, 5, 18, 1, ['#c0573f','#e9c46a','#8a5a3a','#9fb8a8'][i]); rect(232+i*8, base-20, 5, 3, '#333'); } return; }
  RR(224, base-22, 20, 22, 2, '#3a3a3e'); rect(227, base-18, 14, 12, '#1e1e20'); ctx.fillStyle = `rgba(255,150,60,${0.35+0.15*Math.sin(now*4)})`; ctx.fillRect(228, base-17, 12, 10);
  RR(246, base-30, 15, 30, 2, '#d8dde2'); rect(248, base-28, 11, 12, '#a8c8d8'); rect(248, base-14, 11, 12, '#a8c8d8');
  if(k.tier>=2){ rect(263, base-8, 35, 8, '#2a2a2e'); EL(271, base-9, 4.5, 1.6, '#555'); EL(288, base-9, 4.5, 1.6, '#555'); rect(267, base-16, 8, 6, '#6a6a6a'); rect(282, base-15, 9, 5, '#8a5a3a');
    rect(258, 70, 40, 8, '#9aa0a6'); rect(268, 64, 20, 6, '#9aa0a6'); rect(274, 60, 8, 4, '#9aa0a6');
    if(r.jobs.length){ for(let i=0;i<3;i++){ const yy = base-20-((now*12+i*5)%14); EL(270+i*8, yy, 2, 2, 'rgba(255,255,255,.45)'); } } }
  else for(let i=0;i<3;i++){ RR(264+i*11, base-14, 8, 14, 2, ['#e8e2d4','#c9c2b6','#f3e8d3'][i]); }
}
function sceneSink(st, id, r, now){
  const L = sinkL(id), top = BACK_Y - 4;
  const w = r.staff && Object.values(r.staff).find(p=>p.washing);
  // посудомойка в нижнем шкафу
  if(L >= 5){ rect(0, BACK_Y+5, 34, 30, '#b9c0c6'); rect(1, BACK_Y+6, 32, 3, '#d7dde2'); rect(3, BACK_Y+12, 28, 18, '#9aa3aa'); rect(26, BACK_Y+8, 4, 2, ((S.dishes||{})[id]||0) > 0 && Math.sin(now*4) > 0 ? '#7fd36a' : '#3a5a3a'); if(L >= 12) txt('PRO', 6, BACK_Y+9, '800 4px "Golos Text",sans-serif', '#4a5258'); }
  // сушилка на стене
  if(L >= 8){ rect(4, top-34, 1.5, 22, '#8a9298'); rect(40, top-34, 1.5, 22, '#8a9298'); for(let i=0;i<3;i++) rect(4, top-30+i*7, 37.5, 1, '#8a9298'); for(let i=0;i<8;i++) RR(6+i*4.3, top-29, 3.2, 5, 0.6, i%2 ? '#f3e8d3' : '#e8e2d4'); }
  // кран и мойка на задней стойке
  rect(21, top-18, 2.5, 14, '#9aa3aa'); rect(21, top-18, 9, 2.5, '#9aa3aa'); rect(28, top-18, 2.5, 4, '#9aa3aa');
  rect(0, top, 46, 6, '#c5ccd2'); rect(0, top, 46, 1.5, '#e3e8ec');
  RR(3, top+1.5, 18, 3.5, 1, '#6f787f'); if(L >= 2) RR(24, top+1.5, 18, 3.5, 1, '#6f787f');
  if(w){ ctx.fillStyle = 'rgba(160,210,240,.8)'; ctx.fillRect(28.5, top-14, 1.6, 15); for(let i=0;i<4;i++) EL(8 + i*7 + Math.sin(now*6+i)*1.5, top - ((now*10+i*3)%5), 1.7, 1.7, 'rgba(255,255,255,.9)'); }
  // химия: видно, что хозы кончаются
  const hq = stockQty('hoz'); if(hq > 0.1){ RR(42, top-11, 4, 10, 1, '#e8c83a'); rect(42.5, top-13, 3, 2, '#4a7ad8'); }
  // грязная посуда: на мойке, лишняя — на баре
  const d = dishCount(id); const n = Math.min(10, d);
  for(let i=0;i<n;i++){ const col = i%5, row = Math.floor(i/5); RR(2 + col*7 + row*3, top - 7 - row*6, 6, 7, 1, '#e3d9c4'); rect(2 + col*7 + row*3, top - 7 - row*6, 6, 1.5, '#7a4a2a'); }
  BARPILE = null;
  if(d > 10){ const m = Math.min(10, d-10); for(let i=0;i<m;i++){ RR(8 + (i%5)*7, BAR_TOP - 7 - Math.floor(i/5)*6, 6, 7, 1, '#e3d9c4'); rect(8 + (i%5)*7, BAR_TOP - 7 - Math.floor(i/5)*6, 6, 1.5, '#7a4a2a'); } if(d > 20) txt('+'+(d-20), 46, BAR_TOP-10, '800 7px "Golos Text",sans-serif', '#e0574a'); BARPILE = {x:24, y:BAR_TOP - 8}; }
  DISHPILE = d ? {x:22, y:top - 6} : null;
}
function dishCount(id){ return Math.round(((S.dishes||{})[id])||0); }
function sinkL(id){ const r = room(id||'main'); return r && r.upg ? (r.upg.sink||0) : 0; }
function stockQty(k){ if(S.stock[k]===undefined && STOCK[k] && STOCK[k].perish) S.stock[k] = []; const v = S.stock[k]; return Array.isArray(v) ? v.reduce((a,b)=>a+b.q,0) : (v||0); }
const STOCK = {
  beans:{n:'Зерно', unit:'кг', pack:1000, packN:'1 кг', price:2200, cap:10000, show:q=>(q/1000).toFixed(1).replace('.',',')+' кг'},
  milk:{n:'Молоко', unit:'л', pack:12000, packN:'12 л', price:110*12, cap:48000, perish:3, show:q=>(q/1000).toFixed(1).replace('.',',')+' л'},
  cups:{n:'Стаканы', unit:'шт', pack:100, packN:'100 шт', price:1200, cap:1500, show:q=>Math.round(q)+' шт'},
  syrup:{n:'Сиропы', unit:'л', pack:1000, packN:'1 л', price:450, cap:4000, show:q=>(q/1000).toFixed(1).replace('.',',')+' л'},
  tea:{n:'Чай', unit:'порц', pack:100, packN:'100 порций', price:800, cap:400, show:q=>Math.round(q)+' порц.'},
  desserts:{n:'Десерты', unit:'шт', pack:10, packN:'10 шт', price:1250, cap:30, perish:1, show:q=>Math.round(q)+' шт'},
  matcha:{n:'Матча', unit:'г', pack:100, packN:'100 г', price:600, cap:400, show:q=>Math.round(q)+' г'},
  sandwiches:{n:'Сэндвичи', unit:'шт', pack:10, packN:'10 шт', price:1500, cap:30, perish:2, show:q=>Math.round(q)+' шт'},
  pastry:{n:'Круассаны', unit:'шт', pack:12, packN:'12 шт', price:1100, cap:36, perish:1, show:q=>Math.round(q)+' шт'},
  hoz:{n:'Хозтовары', unit:'наб', pack:10, packN:'10 наборов: тряпки, губки, перчатки, химия, таблетки для посудомойки', price:1800, cap:40, show:q=>(Math.round(q*10)/10).toString().replace('.',',')+' наб.'},
  food:{n:'Продукты для кухни', unit:'порц', pack:10, packN:'10 порций', price:1600, cap:30, perish:2, show:q=>Math.round(q)+' порц.'}
};
function sceneShowcase(st, L, x0){
  const x = x0 + 3, base = BACK_Y - 2, w = 50;
  if(L<1){ RR(x+16, base-10, 14, 10, 2, '#e8e2d4'); rect(x+18, base-12, 10, 2, '#c9c0b0'); return; }
  RR(x, base-28, w, 28, 3, 'rgba(210,235,245,.55)'); rect(x, base-2, w, 2, '#ccc'); rect(x+2, base-15, w-4, 1, 'rgba(255,255,255,.6)');
  const n = Math.min(12, Math.ceil(L*0.6)), cols = ['#e8b4c8','#8a5a3a','#f3e0a0','#c86a5e','#f3e8d3','#6a3a2a'];
  for(let i=0;i<n;i++){ const row = i<6 ? 1 : 0, cc = i%6; const cx = x+2+cc*8, cy = base - (row ? 4 : 17); RR(cx, cy-7, 6.5, 7, 1, cols[i%cols.length]); rect(cx, cy-7, 6.5, 2, '#fff6e8'); }
  if(L>=5){ ctx.fillStyle = '#fff'; for(let i=0;i<4;i++) ctx.fillRect(x+4 + i*12, base-1, 5, 1.5); }
  if(L>=10){ ctx.fillStyle = 'rgba(255,240,200,.16)'; ctx.fillRect(x, base-28, w, 28); }
}
function sceneMachine(st, L, now, busy){
  const tier = L<1?0:L<5?1:L<10?2:L<15?3:L<20?4:5;
  const x = 52, base = BACK_Y - 2;
  const w = [40,48,56,62,66,70][tier], h = [24,30,34,38,40,42][tier];
  const body = tier>=5 ? '#e6c45a' : tier===4 ? '#2a2a2e' : st.neon ? '#2a2a32' : st.light ? '#f2efe8' : '#c9ced4';
  const acc = tier>=5 ? '#fff2c0' : tier===4 ? '#d4a84a' : st.neon ? '#b46a93' : st.brick ? '#3a3634' : st.light ? '#9fb8a8' : '#c0573f';
  RR(x, base-h, w, h, 4, body); rect(x, base-h, w, 5, acc); rect(x+3, base-10, w-6, 3, 'rgba(0,0,0,.25)');
  const groups = Math.max(1, Math.min(3, tier));
  for(let i=0;i<groups;i++){ const gx = x + 6 + i*((w-12)/groups) + ((w-12)/groups - 13)/2; RR(gx, base-20, 13, 6, 2, '#3a3a3a'); rect(gx+3, base-14, 7, 4, '#4a4a4a'); rect(gx-2, base-24, 17, 2, '#888'); }
  if(tier>=2){ EL(x+w/2, base-h+12, 4.5, 4.5, '#fff'); rect(x+w/2, base-h+9, 1, 3, '#c0573f'); }
  for(let i=0;i<Math.min(6, 2 + Math.floor(L/3));i++) RR(x+4+i*9, base-h-8, 7, 8, 1, '#f3e8d3');
  if(tier===5){ ctx.fillStyle = `rgba(255,230,140,${0.18+0.1*Math.sin(now*2)})`; ctx.fillRect(x-3, base-h-3, w+6, h+3); }
  if(busy){ for(let i=0;i<3;i++){ const yy = base-h-10-((now*12+i*6)%14); EL(x+14+i*5+Math.sin(now*3+i)*2, yy, 2.4, 2.4, 'rgba(255,255,255,.45)'); } }
  const gr = Math.min(2, 1 + Math.floor(L/7)), gx0 = x + w + 4;
  for(let i=0;i<gr;i++){ const gx = gx0 + i*14; rect(gx, base-20, 10, 20, '#2f2c2a'); ctx.fillStyle = 'rgba(160,110,70,.85)'; ctx.beginPath(); ctx.moveTo(gx-2,base-20); ctx.lineTo(gx+12,base-20); ctx.lineTo(gx+8,base-32); ctx.lineTo(gx+2,base-32); ctx.fill(); rect(gx+2, base-33, 6, 2, '#2f2c2a'); }
  return gx0 + gr*14;
}
function sceneWall(st, id, u, now){
  if(st.outdoor){
    const g = ctx.createLinearGradient(0,0,0,BACK_Y); g.addColorStop(0, S.weather==='rain'?'#8fa3b3':'#8fcbef'); g.addColorStop(1, S.weather==='rain'?'#b8c6cf':'#d7eef8'); ctx.fillStyle = g; ctx.fillRect(0,0,W,BACK_Y);
    rect(0,56,W,44,'#6e9e5a'); for(let x=0;x<W;x+=16) RR(x+2,52,14,20,6,'#5b8a48');
    ctx.strokeStyle = '#4a3020'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(0,22); for(let x=0;x<=W;x+=50) ctx.quadraticCurveTo(x+25,32,x+50,22); ctx.stroke();
    for(let x=12;x<W;x+=22){ const on = Math.sin(now*1.5+x)>-0.4; EL(x, 26+Math.sin(x)*2, 2, 2, on?'#ffe08a':'#8a7a50'); }
    return;
  }
  rect(0,0,W,BACK_Y,st.wall);
  if(st.brick){ for(let y=0;y<72;y+=8){ const off = (y/8)%2 ? 9 : 0; for(let x=-18;x<W;x+=18) rect(x+off,y,17,7,((x*7+y*3)%5)?'#a87a65':'#a07260'); } rect(0,72,W,28,st.wall2); rect(0,4,W,3,'#6e6a66'); }
  else if(st.tiles){ rect(0,0,W,40,'#e8ede6'); for(let y=40;y<BACK_Y;y+=9) rect(0,y,W,1,'rgba(255,255,255,.45)'); for(let x=0;x<W;x+=9) rect(x,40,1,60,'rgba(255,255,255,.45)'); rect(0,38,W,3,st.trim); }
  else if(st.neon){ rect(0,58,W,42,st.wall2); for(let x=0;x<W;x+=20) rect(x,58,1,42,'rgba(255,255,255,.04)'); }
  else { rect(0,58,W,42,st.wall2); for(let x=0;x<W;x+=16) rect(x,58,1,42,st.light?'rgba(0,0,0,.05)':'rgba(0,0,0,.08)'); rect(0,56,W,3,st.trim); }
  // окно на улицу
  const wx = 214, wy = 10, ww = 78, wh = 54;
  rect(wx-3,wy-3,ww+6,wh+6, st.light ? '#fff' : st.trim);
  rect(wx,wy,ww,wh,dayTint()); rect(wx,wy+36,ww,18,'#8d8a84'); rect(wx,wy+34,ww,2,'#a8a59e');
  rect(wx+8,wy+10,26,24,'#c9b8a0'); rect(wx+11,wy+13,6,6,'#9fc4d8'); rect(wx+21,wy+13,6,6,'#9fc4d8'); rect(wx+46,wy+4,24,30,'#b8a48c'); rect(wx+50,wy+8,5,6,'#9fc4d8'); rect(wx+59,wy+8,5,6,'#9fc4d8');
  { const px = ((now*14) % 120) + wx - 20; if(px > wx+2 && px < wx+ww-8) drawSprite(GUESTS[(Math.floor(now/8.6))%GUESTS.length], px, wy+52, 20, true, 0); }
  if(S.weather==='rain'){ ctx.strokeStyle = 'rgba(220,235,255,.7)'; ctx.lineWidth = 0.7; ctx.beginPath(); for(let i=0;i<14;i++){ const x = wx + ((i*37 + now*60) % ww), y = wy + ((i*53 + now*140) % wh); ctx.moveTo(x,y); ctx.lineTo(x-1.5,y+4); } ctx.stroke(); }
  if(S.weather==='snow'){ ctx.fillStyle = '#fff'; for(let i=0;i<12;i++){ const x = wx + ((i*29 + now*8) % ww), y = wy + ((i*41 + now*20) % wh); ctx.fillRect(x,y,1.4,1.4); } }
  rect(wx+ww/2-1,wy,2,wh,st.light?'#fff':st.trim);
  if(st.tiles) for(let x=wx;x<wx+ww;x+=7) RR(x,wy-2,6,18,2,'#efd0c8');
  if(u.sign>=3 && !st.tiles) for(let x=wx; x<wx+ww; x+=8) rect(x, wy-1, 8, 5, (x/8|0)%2 ? '#c8322b' : '#f4ead8');
  rect(wx-6,wy+wh+2,ww+12,4,st.topEdge);
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.moveTo(wx+4,wy); ctx.lineTo(wx+16,wy); ctx.lineTo(wx+4,wy+20); ctx.fill();
  holDeco(wx+10, wy+wh+2, 1); holDeco(wx+ww-10, wy+wh+2, 0);
  // полка слева
  const sx = 8;
  if(st.brick){ rect(sx,30,84,3,'#5e4330'); rect(sx,54,84,3,'#5e4330'); rect(sx+4,18,2,42,'#2c2a29'); rect(sx+78,18,2,42,'#2c2a29'); for(let i=0;i<5;i++){ RR(sx+10+i*14,20,9,10,1,'#d9c09c'); rect(sx+10+i*14,20,9,2,'#5e4330'); } for(let i=0;i<6;i++) RR(sx+8+i*12,46,8,8,2,i%2?'#ece6da':'#c9c2b6'); }
  else if(st.tiles){ RR(sx+4,10,40,26,2,'#ede6d6'); txt('ПЕЙ КОФЕ',sx+24,22,'800 5px "Golos Text",sans-serif','#c86a5e','center'); txt('ТРУДИСЬ',sx+24,30,'800 5px "Golos Text",sans-serif','#4a3a30','center'); RR(sx+52,14,30,20,2,'#7a5e48'); rect(sx+55,17,13,14,'#dccfb4'); rect(sx+71,19,8,2,'#4a4a4a'); rect(sx+71,24,8,2,'#4a4a4a'); rect(sx,54,84,3,'#9a9284'); for(let i=0;i<7;i++){ RR(sx+4+i*12,46,8,8,2,'#fff'); rect(sx+4+i*12,48,8,1,'#c86a5e'); } }
  else if(st.neon){ ctx.save(); ctx.shadowBlur = 5; ctx.shadowColor = '#8fd0dc'; ctx.strokeStyle = 'rgba(143,208,220,.75)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sx+42,20); ctx.bezierCurveTo(sx+36,12,sx+24,20,sx+42,34); ctx.bezierCurveTo(sx+60,20,sx+48,12,sx+42,20); ctx.stroke(); ctx.restore(); rect(sx,54,84,3,'#1e1a2c'); for(let i=0;i<6;i++) RR(sx+6+i*13,44,9,10,2,['#b46a93','#8fd0dc','#e9c46a'][i%3]); }
  else if(st.light){ rect(sx,46,84,3,'#c9b08a'); [['#ece6da',10],['#9fb8a8',12],['#ecd2bc',9],['#dcdce6',11],['#ece6da',8]].forEach(([c,h],i)=>RR(sx+6+i*16,46-h,11,h,3,c)); RR(sx+12,8,26,30,1,'#fff'); rect(sx+15,11,20,24,'#9fb8a8'); EL(sx+25,19,5,5,'#e6b878'); RR(sx+46,12,22,26,1,'#fff'); rect(sx+49,15,16,20,'#ecd2bc'); }
  else { rect(sx,30,84,3,'#6e4129'); rect(sx,52,84,3,'#6e4129'); for(let i=0;i<6;i++) RR(sx+4+i*13,21,9,9,2,['#f3e8d3','#c0573f','#e9c46a'][i%3]); for(let i=0;i<4;i++){ RR(sx+8+i*19,40,12,12,2,'#7a4e32'); rect(sx+10+i*19,42,8,3,'#d9b48a'); } }
  // вывеска с названием и меню
  sceneSign(st, u, now);
  sceneMenuBoard(st, id, u);
  sceneDecorWall(st, u, now);
}
function sceneMenuBoard(st, id, u){
  const mx = 110, my = 20, mw = 90, mh = 42;
  if(performance.now() - MENU_CACHE.t > 2000){ MENU_CACHE.t = performance.now(); try{ MENU_CACHE.rows = MENU.filter(m=>!m.side && !m.kitchen && (!m.unlock || m.unlock.f(S))).slice(0, 4).map(m=>[m.n, fmt(itemPrice(m, id))]); }catch(e){ MENU_CACHE.rows = [['Эспрессо','140'],['Капучино','240']]; } }
  const rows = MENU_CACHE.rows.slice(0, Math.max(2, Math.min(4, 2 + Math.floor(u.menu/3))));
  if(st.neon){ ctx.save(); ctx.shadowBlur = 5; ctx.shadowColor = '#e89ac0'; RR(mx,my,mw,mh,3,'#2a2340'); ctx.strokeStyle = 'rgba(232,154,192,.7)'; ctx.lineWidth = 1; ctx.strokeRect(mx+2.5,my+2.5,mw-5,mh-5); ctx.restore(); rows.forEach(([a,b],i)=>{ txt(a,mx+7,my+12+i*8,'700 6px "Golos Text",sans-serif','#f3c6dc'); txt(b,mx+mw-7,my+12+i*8,'700 6px "Golos Text",sans-serif','#a9e0e8','right'); }); return; }
  if(st.tiles){ RR(mx,my,mw,mh,2,'#f1e4bc'); rect(mx+3,my+3,mw-6,7,'#c86a5e'); txt('МЕНЮ',mx+mw/2,my+9,'800 6px "Golos Text",sans-serif','#fff','center'); rows.forEach(([a,b],i)=>{ txt(a,mx+6,my+18+i*7,'600 5.5px "Golos Text",sans-serif','#4a3a30'); txt(b,mx+mw-6,my+18+i*7,'600 5.5px "Golos Text",sans-serif','#4a3a30','right'); }); return; }
  RR(mx-2,my-2,mw+4,mh+4,3,st.boardFrame); rect(mx,my,mw,mh,st.board);
  rows.forEach(([a,b],i)=>{ txt(a,mx+6,my+11+i*8.5,'700 7px "Golos Text",sans-serif','#efe6d6'); txt(b,mx+mw-6,my+11+i*8.5,'700 7px "Golos Text",sans-serif','#e9c46a','right'); });
  if(u.menu>=15){ rect(mx, my+mh+2, mw, 2, '#ffd36b'); }
}
let MENU_CACHE = {t:0, rows:[]};
const MENU = [
  {id:'espresso', n:'Эспрессо', price:140, w:1, need:{beans:18, cups:1}, coffee:1},
  {id:'americano', n:'Американо', price:170, w:2, need:{beans:18, cups:1}, coffee:1},
  {id:'cappuccino', n:'Капучино', price:240, w:3.2, need:{beans:18, milk:150, cups:1}, coffee:1},
  {id:'tea', n:'Чай', price:150, w:0.7, need:{tea:1, cups:1}},
  {id:'latte', n:'Латте', price:260, w:2, need:{beans:18, milk:200, cups:1}, coffee:1, unlock:{t:'Уровень 2', f:S=>S.level>=2}},
  {id:'dessert', n:'Десерты', price:260, w:0, need:{desserts:1}, side:1, unlock:{t:'Витрина 1 уровня', f:S=>maxUpg('showcase')>=1}},
  {id:'raf', n:'Раф', price:320, w:1.6, need:{beans:18, milk:150, syrup:20, cups:1}, coffee:1, unlock:{t:'Уровень 4', f:S=>S.level>=4}},
  {id:'filter', n:'Фильтр-кофе', price:210, w:1, need:{beans:15, cups:1}, coffee:1, unlock:{t:'Уровень 7 и кофемашина 5', f:S=>S.level>=7 && maxUpg('machine')>=5}},
  {id:'sandwich', n:'Сэндвич', price:290, w:1.0, need:{sandwiches:1}, kitchen:1},
  {id:'croissant', n:'Круассан', price:210, w:0.9, need:{pastry:1}, kitchen:1},
  {id:'breakfast', n:'Завтрак', price:450, w:1.1, need:{food:1}, food:1, kitchen:2, hours:[7,13]},
  {id:'syrniki', n:'Сырники', price:390, w:0.9, need:{food:1}, food:1, kitchen:2},
  {id:'lunch', n:'Бизнес-ланч', price:590, w:1.6, need:{food:2}, food:1, kitchen:3, hours:[12,16]},
  {id:'soup', n:'Суп дня', price:350, w:0.8, need:{food:1}, food:1, kitchen:3},
  {id:'matcha', n:'Матча', price:340, w:0.9, need:{matcha:4, milk:200, cups:1}, unlock:{t:'Уровень 11 и рейтинг 4,3', f:S=>S.level>=11 && S.rep>=4.3}},
  {id:'shawarma', n:'Шаверма', price:290, w:1.3, need:{food:1}, food:1, unlock:{t:'Горячий цех, Бардак 50 и 5 драк в зале', f:S=>S.kitchen && S.kitchen.tier>=2 && S.meters.chaos>=50 && S.c.fights>=5}},
  {id:'pumpkin', n:'Тыквенный раф', price:340, w:1.6, need:{beans:18, milk:150, syrup:25, cups:1}, coffee:1, season:'halloween'},
  {id:'ginger', n:'Пряничный раф', price:360, w:1.8, need:{beans:18, milk:150, syrup:25, cups:1}, coffee:1, season:'newyear'},
  {id:'lovelatte', n:'Латте «Любовь»', price:330, w:1.6, need:{beans:18, milk:200, syrup:20, cups:1}, coffee:1, season:'valentine'},
  {id:'lavender', n:'Лавандовый раф', price:350, w:1.7, need:{beans:18, milk:150, syrup:25, cups:1}, coffee:1, season:'march8'},
  {id:'cocoa', n:'Какао для первоклашек', price:190, w:1.4, need:{milk:200, syrup:15, cups:1}, season:'sept1'},
  {id:'tonic', n:'Эспрессо-тоник', price:290, w:1.5, need:{beans:18, syrup:15, cups:1}, coffee:1, season:'summer'}
];
function maxUpg(id){ return S.rooms.reduce((a,r)=>Math.max(a, r.upg[id]||0), 0); }
function itemPrice(m, roomId){
  const rm = room(roomId);
  let p = m.price * (1+0.04*rm.upg.menu) * city().check * roomMult(roomId) * modMul('check');
  if(S.path==='pathos') p *= 1.2;
  p *= pathCheck() * focusMul('check') * interiorMul(roomId, 'check');
  if(S.promo && S.promo.day===m.id) p *= 0.85;
  if(m.id==='dessert' || m.id==='breakfast'){ const leg = S.staff.find(s=>s.room===roomId && s.legendId===2 && s.today==='work'); if(leg) p *= 2; }
  return Math.round(p/10)*10;
}
function modMul(k){ const now = absNow(); return S.mods.reduce((a,m)=>m.k===k && m.until>now ? a*m.mul : a, 1); }
function pathCheck(){ const p = pathShares(); return 1 + 0.18*p.pathos - 0.06*p.chaos; }
function pathShares(){ const m = S.meters, t = Math.max(1, m.soul + m.pathos + m.chaos); return {soul:m.soul/t, pathos:m.pathos/t, chaos:m.chaos/t}; }
function interiorMul(roomId, what){
  const k = interiorOf(roomId); if(!k) return 1; const f = INTERIOR_FX[k];
  if(what==='traffic'){ let m = f.traffic||1; if(f.night){ const h = S.gm/60; if(h>=20 || h<6) m *= f.night; } return m; }
  return f[what] || 1;
}
function interiorOf(roomId){ const k = (S.interior||{})[roomId]; return k && S.ent && S.ent.interiors && S.ent.interiors.includes(k) ? k : null; }
const INTERIOR_FX = {
  int_loft:{check:1.06, path:'pathos', d:'Средний чек +6%, кофейня становится пафоснее'},
  int_scandi:{patience:1.15, path:'soul', d:'Гости ждут на 15% дольше, кофейня становится душевнее'},
  int_soviet:{traffic:1.08, check:0.97, path:'chaos', d:'Гостей +8%, но чек −3%: «как в столовой»'},
  int_neon:{night:1.3, check:1.04, path:'pathos', d:'После 20:00 гостей +30%, чек +4%'}
};
function focusMul(k){ const f = S.focus && S.focus.day===S.day ? S.focus.k : null; if(k==='speed') return f==='speed' ? 1.2 : f==='quality' ? 0.9 : f==='atmosphere' ? 0.95 : 1; if(k==='check') return f==='sales' ? 1.08 : 1; if(k==='patience') return f==='sales' ? 0.85 : f==='atmosphere' ? 1.25 : 1; if(k==='rep') return f==='quality' ? 1 : 0; if(k==='fatigue') return f==='speed' ? 1.5 : 1; return 1; }
function roomMult(id){ const d = roomDef(id); return d ? d.mult : 1; }
function roomDef(id){ if(id && id.startsWith('rv_')){ const r = RIVALS.find(x=>'rv_'+x.id===id); return {id, n:'Бывш. «'+r.n+'»', cost:0, rent:6000, mult:1.4, d:'Выкупленное помещение конкурента.', theme:RIVAL_ROOM_THEME[r.type]}; } return ROOMS.find(r=>r.id===id); }
const RIVALS = [
  {id:'chain', n:'Кофе Хаус Плюс', owner:'менеджер сети Арсений', type:'chain', stub:0.35, d:'Сетевая кофейня через дорогу: акции и скидки.'},
  {id:'hipster', n:'Бородатый бариста', owner:'бариста-основатель Лев', type:'hipster', stub:0.65, d:'Спешелти, где на тебя смотрят свысока.'},
  {id:'shawarma', n:'Шаурма и кофе 24', owner:'Ашот', type:'shawarma', stub:0.5, d:'Круглосуточная шаурмичная с кофемашиной.'}
];
const ROOMS = [
  {id:'main', n:'Кофейня', cost:0, rent:8000, mult:1, d:'Первая точка на 25 квадратов: стойка, витрина и пара столиков.', theme:{wall:'#c99f74', wall2:'#a97f58', trim:'#5b3b25', fa:'#8c6446', fb:'#7f5a3d', counter:'#6e4a30', ctop:'#9b7350'}},
  {id:'hall2', n:'Второй зал', cost:1500000, rent:10000, mult:1.3, need:{t:'Уровень 8 и рейтинг 3,8', f:S=>S.level>=8 && S.rep>=3.8}, d:'Помещение по соседству со своей стойкой. Своя команда и улучшения.', theme:{wall:'#8fab8a', wall2:'#6f8b6b', trim:'#33452f', fa:'#a08566', fb:'#937858', counter:'#3d5a48', ctop:'#58806a'}},
  {id:'veranda', n:'Веранда', cost:9000000, rent:12000, mult:1.6, outdoor:true, need:{t:'Уровень 16 и 3 месяца работы', f:S=>(S.level>=16 && S.day>=45) || (S.story && S.story.flags.permit && S.level>=12)}, d:'Летняя веранда. В солнце очередь до угла, в дождь пусто.', theme:{wall:'#9ec9e4', wall2:'#cfe6f2', trim:'#6b4b2e', fa:'#b48a5f', fb:'#a47c53', counter:'#7a5233', ctop:'#a87a50'}},
  {id:'lounge', n:'Лаунж', cost:60000000, rent:35000, mult:2.6, need:{t:'Уровень 26, путь закреплён, рейтинг 4,5', f:S=>S.level>=26 && S.path && S.rep>=4.5}, d:'Второй этаж с неоном и дорогим меню.', theme:{wall:'#3b3550', wall2:'#2c2740', trim:'#151223', fa:'#4a4458', fb:'#423c50', counter:'#1f1b2c', ctop:'#3c3552'}}
];
const RIVAL_ROOM_THEME = {
  chain:{wall:'#d9d4cc', wall2:'#bcb6ac', trim:'#5a1e1e', fa:'#9a8f82', fb:'#8d8276', counter:'#7a2424', ctop:'#a03434'},
  hipster:{wall:'#5c5a56', wall2:'#4a4844', trim:'#1d1c1a', fa:'#7a6650', fb:'#6e5b47', counter:'#2a2826', ctop:'#46423c'},
  shawarma:{wall:'#d8b04a', wall2:'#b48d30', trim:'#5a3a10', fa:'#8a7a5a', fb:'#7d6e50', counter:'#8a2f1f', ctop:'#b24a2a'}
};
function city(){ return CITIES[S.city] || CITIES.msk; }
const CITIES = {
  msk:{n:'Москва', rent:1.25, check:1.15, traffic:1.1, rain:0.25},
  spb:{n:'Петербург', rent:1.0, check:1.0, traffic:1.0, rain:0.45},
  kzn:{n:'Казань', rent:0.75, check:0.85, traffic:0.95, rain:0.25},
  sochi:{n:'Сочи', rent:1.1, check:1.1, traffic:1.25, rain:0.2, season:true},
  nsk:{n:'Новосибирск', rent:0.7, check:0.8, traffic:0.9, rain:0.2, snow:true},
  kgd:{n:'Калининград', rent:0.8, check:0.9, traffic:0.95, rain:0.5}
};
const fmt = n => { n = Math.round(n); const a = Math.abs(n); let s; if(a >= 1e9) s = (a/1e9).toFixed(a>=1e10?0:1)+' млрд'; else if(a >= 1e6) s = (a/1e6).toFixed(a>=1e7?0:1)+' млн'; else s = a.toLocaleString('ru-RU').replace(/ |,/g,' '); return (n<0?'−':'')+s.replace('.',','); };
function dayTint(){ const h = S.gm/60; return h<10?'#bfe0f2':h<17?'#d8eef8':h<19?'#f2b872':h<20.5?'#c07a6a':'#2d3456'; }
function sceneDecorWall(st, u, now){
  if(u.decor>=3 && !st.tiles && !st.neon){ RR(96,30,12,16,1,st.light?'#fff':'#3a2a1e'); rect(98,32,8,12,'#d08a5a'); EL(102,38,2.5,2.5,'#5a2a1a'); }
  if(u.decor>=7){ ctx.strokeStyle = '#3a2a1e'; ctx.lineWidth = 0.8; EL(204,30,5,5,'#f3e8d3'); ctx.beginPath(); ctx.arc(204,30,5,0,7); ctx.stroke(); const a = now*0.2; ctx.beginPath(); ctx.moveTo(204,30); ctx.lineTo(204+Math.cos(a)*3.5, 30+Math.sin(a)*3.5); ctx.stroke(); }
  if(u.decor>=9 && !st.neon){ ctx.save(); ctx.shadowColor = '#e89ac0'; ctx.shadowBlur = 5; txt('COFFEE', 110, 74, '800 7px "Golos Text",sans-serif', '#ffd0ea'); ctx.restore(); }
  if(u.decor>=14){ for(let x=6;x<W-6;x+=12){ const on = Math.sin(now*1.2+x*0.3)>-0.2; EL(x, 3+Math.sin(x*0.2)*1.5, 1.5, 1.5, on?'#ffe08a':'#7a6a40'); } }
}
function sceneSign(st, u, now){
  const cx = 154, name = S.name.toUpperCase();
  const fit = (size, wmax, font) => { let s = size; ctx.font = font.replace('#', s); while(ctx.measureText(name).width > wmax && s > 5){ s -= 0.5; ctx.font = font.replace('#', s); } return ctx.font; };
  if(u.sign<1){ return; }
  if(u.sign<5){ RR(cx-46, 2, 92, 14, 2, '#7a5232'); rect(cx-44, 4, 88, 10, '#a07a52'); ctx.font = fit(8, 84, '700 #px "Golos Text",sans-serif'); ctx.fillStyle = '#2a1a10'; ctx.textAlign = 'center'; ctx.fillText(name, cx, 12); ctx.textAlign = 'left'; return; }
  if(u.sign<10){ RR(cx-50, 1, 100, 16, 2, '#f3f0e8'); rect(cx-50, 1, 100, 2, '#ccc'); ctx.font = fit(9, 94, '800 #px "Unbounded","Golos Text",sans-serif'); ctx.fillStyle = '#2a1a10'; ctx.textAlign = 'center'; ctx.fillText(name, cx, 13); ctx.textAlign = 'left'; return; }
  ctx.save(); ctx.textAlign = 'center'; ctx.font = fit(10, 100, '800 #px "Unbounded","Golos Text",sans-serif');
  ctx.shadowColor = u.sign>=15 ? '#e89ac0' : '#8fd0dc'; ctx.shadowBlur = 6; ctx.fillStyle = u.sign>=15 ? '#ffe0ee' : '#e0f8ff'; ctx.fillText(name, cx, 13);
  if(u.sign>=20){ ctx.shadowColor = '#ffd36b'; ctx.fillStyle = '#ffe9a8'; [-14,0,14].forEach(dx=>{ ctx.beginPath(); ctx.arc(cx+dx, 18, 1.4, 0, 7); ctx.fill(); }); }
  ctx.restore();
}
function sceneStyle(id){
  const def = roomDef(id);
  if(def.outdoor) return Object.assign({}, SCENE_STYLES.base, {outdoor:true, floor:'deck', fA:'#b48a5f', fB:'#a47c53', lamp:'string', wall:'#9ec9e4', wall2:'#6e9e5a'});
  const k = interiorOf(id); if(k && INT_STYLE[k]) return SCENE_STYLES[INT_STYLE[k]];
  if(id==='main') return SCENE_STYLES.base;
  const th = roomDef(id).theme || roomTheme(id);
  return Object.assign({}, SCENE_STYLES.base, {wall:th.wall, wall2:th.wall2, trim:th.trim, fA:th.fa, fB:th.fb, face:th.counter, top:th.ctop, topEdge:th.trim, panel:th.counter, floor:'planks'});
}
function roomTheme(id){ const k = (S.interior||{})[id]; if(k && INTERIORS[k] && hasInterior(k)) return INTERIORS[k].theme; return roomDef(id).theme; }
const INTERIORS = {
  int_loft:{n:'Заводской лофт', theme:{wall:'#a77a66', wall2:'#8e7266', trim:'#5a4a40', fa:'#8f8a84', fb:'#8a857f', counter:'#5a4a40', ctop:'#7a6a5e'}, brick:true},
  int_scandi:{n:'Фика', theme:{wall:'#eae4da', wall2:'#d8d0c2', trim:'#9a8a72', fa:'#d9c4a0', fb:'#ccb690', counter:'#f2ede4', ctop:'#c9b48e'}},
  int_soviet:{n:'Столовая №1', theme:{wall:'#b7d3c6', wall2:'#e6ebe4', trim:'#7e9488', fa:'#c9a08e', fb:'#e6ddcc', counter:'#c4bcaa', ctop:'#9a9284'}, tiles:true},
  int_neon:{n:'Не спим', theme:{wall:'#433a5c', wall2:'#3a3350', trim:'#c98aa8', fa:'#3a3350', fb:'#37304c', counter:'#2e2840', ctop:'#b88aa6'}, neon:true}
};
function hasInterior(k){ return !!(S.ent && S.ent.interiors && S.ent.interiors.includes(k)); }
function def(id, o){ EV[id] = Object.assign({id}, o); }
const EV = {};
