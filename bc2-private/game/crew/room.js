// Selected interior drawing routines adapted from BREW CREW main 824ac381 (10 Nov 2026).
const roomArt=(()=>{
let ctx, W=300,H, DOOR, TABLES, S, left=0, st, u
const BACK_Y = 100, BAR_TOP = 182, BAR_FACE = 192, BAR_BOT = 230, BAR_X1 = 248;
const SCENE_STYLES = {
  base:{ wall:'#efe2cc', wall2:'#c98f62', trim:'#7a4e32', floor:'planks', fA:'#b98a5e', fB:'#ad7f55', face:'#8a5636', top:'#d9b48a', topEdge:'#6e4129', panel:'#7a4a2e', stool:'#c0573f', stoolLeg:'#4a3324', table:'#e9d6b6', tableLeg:'#5a3c26', chair:'#8a5636', soft:'#b4553f', rug:'#c9a06e', rugB:'#b88c58', lamp:'pendant', lampC:'#2f2a26', glowRGB:'255,214,150', plant:'#5e8f55', back:'#5a524a', pot:'#b06a3a', board:'#2c2a28', boardFrame:'#6e4129', light:false },
  loft:{ wall:'#a87a65', wall2:'#8e7266', trim:'#4a4542', floor:'concrete', fA:'#9a948d', fB:'#8f8983', face:'#3e3a38', top:'#8a6448', topEdge:'#5e4330', panel:'#34302e', stool:'#7a5a40', stoolLeg:'#2c2a29', table:'#8a6448', tableLeg:'#2c2a29', chair:'#2f2c2a', soft:'#6e4a36', rug:'#6e5e52', rugB:'#62544a', lamp:'edison', lampC:'#2a2826', glowRGB:'255,206,140', plant:'#56804e', back:'#4a4542', pot:'#5a5652', board:'#2c2a28', boardFrame:'#2c2a29', brick:true },
  scandi:{ wall:'#f4efe6', wall2:'#e4dccf', trim:'#c9b896', floor:'oak', fA:'#e4d3b3', fB:'#dccaa8', face:'#f7f3ec', top:'#d8c19a', topEdge:'#bfa57c', panel:'#ebe4d8', stool:'#9fb8a8', stoolLeg:'#c9b08a', table:'#f7f3ec', tableLeg:'#c9b08a', chair:'#c9b08a', soft:'#9fb8a8', rug:'#e8e0d2', rugB:'#ddd3c2', lamp:'dome', lampC:'#c9b896', glowRGB:'255,248,228', plant:'#5d8d64', back:'#cfc6b6', pot:'#ece6da', board:'#3f4a46', boardFrame:'#c9b896', light:true },
  soviet:{ wall:'#b9d5c8', wall2:'#e8ede6', trim:'#7e9488', floor:'checker', fA:'#d2a896', fB:'#ece4d4', face:'#d9cfb8', top:'#a9c4b8', topEdge:'#7e9488', panel:'#cfc4aa', stool:'#c86a5e', stoolLeg:'#8a8a86', table:'#eef0ea', tableLeg:'#8a8a86', chair:'#c86a5e', soft:'#c86a5e', rug:null, lamp:'fan', lampC:'#8a8a86', glowRGB:'255,246,220', plant:'#5e8f55', back:'#cfc6b6', pot:'#b06a3a', board:'#f1e4bc', boardFrame:'#c86a5e', light:true, tiles:true },
  neon:{ wall:'#433a5c', wall2:'#382f4f', trim:'#2a2340', floor:'terrazzo', fA:'#3b3452', fB:'#3b3452', face:'#2a2340', top:'#5a4e78', topEdge:'#211b33', panel:'#2a2340', stool:'#b46a93', stoolLeg:'#1e1a2c', table:'#5a4e78', tableLeg:'#1e1a2c', chair:'#4a3f66', soft:'#8e4d74', rug:'#4b4166', rugB:'#433a5c', lamp:'neon', lampC:'#1e1a2c', glowRGB:'232,154,192', plant:'#4f7d62', back:'#2c2640', pot:'#2a2340', board:'#2a2340', boardFrame:'#b46a93', neon:true }
};
SCENE_STYLES.minimal={...SCENE_STYLES.scandi,wall:'#e5e5e0',wall2:'#d6d6d0',trim:'#acada8',floor:'concrete',fA:'#cececa',fB:'#bfc0bd',face:'#deded9',top:'#f5f4ed',topEdge:'#a6a7a4',panel:'#bcbfba',table:'#e6e5de',stool:'#858e8b',chair:'#666d6a',soft:'#b2b6b0',rug:null,lampC:'#a5abaa',pot:'#c0bdb5',board:'#282e30',boardFrame:'#919592',light:true}
function scuff(x,y,w,h,wear,seed){
 let n=Math.floor(wear/8);for(let i=0;i<n;i++){let px=x+Math.floor(hashUnit(seed,i*3)*Math.max(1,w-9)),py=y+Math.floor(hashUnit(seed,i*3+1)*Math.max(1,h-5)),len=3+Math.floor(hashUnit(seed,i*3+2)*12);rect(px,py,len,1,'#43372b66');rect(px+1,py+1,Math.max(2,len-3),1,'#f8e9c26b');if(wear>55){rect(px+3,py-2,3,5,'#62554e66');rect(px+2,py+4,7,2,'#4e433d47')}}
}
function wornWall(g,p){
 if(!p)return
 let v=p.conditions.wall,fl=p.conditions.floor
 scuff(g.left+4,6,290,95,v,p.seed);scuff(12,245,g.W-24,g.H-252,fl,p.seed+88)
 if(v>45){for(let i=0;i<Math.floor(v/12);i++){let x=g.left+13+hashUnit(p.seed,22+i)*272,y=8+hashUnit(p.seed,70+i)*77;rect(x,y,11,8,'#6e655547');rect(x+3,y+1,8,7,'#a49a82');rect(x+6,y+6,3,8,'#675d50');rect(x+8,y+12,6,2,'#675d50')}}
 if(fl>45){for(let i=0;i<12;i++){let x=10+hashUnit(p.seed,125+i)*(g.W-25),y=242+hashUnit(p.seed,176+i)*(g.H-254);rect(x,y,7,3,'#63544a77');rect(x+6,y+1,5,1,'#433b3877')}}
 let dirt=Math.floor((s.city.dirt||0)/9);for(let i=0;i<dirt;i++){let x=g.left+8+hashUnit(p.seed,210+i)*280,y=245+hashUnit(p.seed,240+i)*(g.H-252);EL(x,y,4+i%4,2+i%3,'#5e493e50')}
 if(s.city.site===2){rect(g.left+104,238,21,49,'#626763');rect(g.left+107,239,8,46,'#b7b9b2');rect(g.left+102,285,26,5,'#494c48')}
 rect(g.door[0]<0?0:g.W-12,g.door[1]-33,12,43,'#504840');rect(g.door[0]<0?0:g.W-9,g.door[1]-30,9,35,'#b1c6c1')
}
function RR(x,y,w,h,r,c){ ctx.fillStyle = c; ctx.beginPath(); if(ctx.roundRect) ctx.roundRect(x,y,w,h,r); else ctx.rect(x,y,w,h); ctx.fill(); }
function EL(x,y,rx,ry,c){ ctx.fillStyle = c; ctx.beginPath(); ctx.ellipse(x,y,rx,ry,0,0,7); ctx.fill(); }
function txt(t,x,y,font,c,align){ ctx.fillStyle = c; ctx.font = font; ctx.textAlign = align||'left'; ctx.fillText(t,x,y); ctx.textAlign = 'left'; }
function glow2(x,y,r,rgb,a){ const g = ctx.createRadialGradient(x,y,0,x,y,r); g.addColorStop(0,`rgba(${rgb},${a})`); g.addColorStop(1,`rgba(${rgb},0)`); ctx.fillStyle = g; ctx.fillRect(x-r,y-r,r*2,r*2); }
function rect(x,y,w,h,c){ ctx.fillStyle = c; ctx.fillRect(x,y,w,h); }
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
  rect(wx+ww/2-1,wy,2,wh,st.light?'#fff':st.trim);
  if(st.tiles) for(let x=wx;x<wx+ww;x+=7) RR(x,wy-2,6,18,2,'#efd0c8');
  if(u.sign>=3 && !st.tiles) for(let x=wx; x<wx+ww; x+=8) rect(x, wy-1, 8, 5, (x/8|0)%2 ? '#c8322b' : '#f4ead8');
  rect(wx-6,wy+wh+2,ww+12,4,st.topEdge);
  ctx.fillStyle = 'rgba(255,255,255,.16)'; ctx.beginPath(); ctx.moveTo(wx+4,wy); ctx.lineTo(wx+16,wy); ctx.lineTo(wx+4,wy+20); ctx.fill();
  // полка слева
  const sx = 8;
  if(st.brick){ rect(sx,30,84,3,'#5e4330'); rect(sx,54,84,3,'#5e4330'); rect(sx+4,18,2,42,'#2c2a29'); rect(sx+78,18,2,42,'#2c2a29'); for(let i=0;i<5;i++){ RR(sx+10+i*14,20,9,10,1,'#d9c09c'); rect(sx+10+i*14,20,9,2,'#5e4330'); } for(let i=0;i<6;i++) RR(sx+8+i*12,46,8,8,2,i%2?'#ece6da':'#c9c2b6'); }
  else if(st.tiles){ RR(sx+4,10,40,26,2,'#ede6d6'); txt('ПЕЙ КОФЕ',sx+24,22,'800 5px Arial,sans-serif','#c86a5e','center'); txt('ТРУДИСЬ',sx+24,30,'800 5px Arial,sans-serif','#4a3a30','center'); RR(sx+52,14,30,20,2,'#7a5e48'); rect(sx+55,17,13,14,'#dccfb4'); rect(sx+71,19,8,2,'#4a4a4a'); rect(sx+71,24,8,2,'#4a4a4a'); rect(sx,54,84,3,'#9a9284'); for(let i=0;i<7;i++){ RR(sx+4+i*12,46,8,8,2,'#fff'); rect(sx+4+i*12,48,8,1,'#c86a5e'); } }
  else if(st.neon){ ctx.save(); ctx.shadowBlur = 5; ctx.shadowColor = '#8fd0dc'; ctx.strokeStyle = 'rgba(143,208,220,.75)'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(sx+42,20); ctx.bezierCurveTo(sx+36,12,sx+24,20,sx+42,34); ctx.bezierCurveTo(sx+60,20,sx+48,12,sx+42,20); ctx.stroke(); ctx.restore(); rect(sx,54,84,3,'#1e1a2c'); for(let i=0;i<6;i++) RR(sx+6+i*13,44,9,10,2,['#b46a93','#8fd0dc','#e9c46a'][i%3]); }
  else if(st.light){ rect(sx,46,84,3,'#c9b08a'); [['#ece6da',10],['#9fb8a8',12],['#ecd2bc',9],['#dcdce6',11],['#ece6da',8]].forEach(([c,h],i)=>RR(sx+6+i*16,46-h,11,h,3,c)); RR(sx+12,8,26,30,1,'#fff'); rect(sx+15,11,20,24,'#9fb8a8'); EL(sx+25,19,5,5,'#e6b878'); RR(sx+46,12,22,26,1,'#fff'); rect(sx+49,15,16,20,'#ecd2bc'); }
  else { rect(sx,30,84,3,'#6e4129'); rect(sx,52,84,3,'#6e4129'); for(let i=0;i<6;i++) RR(sx+4+i*13,21,9,9,2,['#f3e8d3','#c0573f','#e9c46a'][i%3]); for(let i=0;i<4;i++){ RR(sx+8+i*19,40,12,12,2,'#7a4e32'); rect(sx+10+i*19,42,8,3,'#d9b48a'); } }
  // вывеска с названием и меню
  sceneSign(st, u, now);
  sceneMenuBoard(st, id, u);
  sceneDecorWall(st, u, now);
}
function sceneSign(st, u, now){
  const cx = 154, name = S.name.toUpperCase();
  const fit = (size, wmax, font) => { let s = size; ctx.font = font.replace('#', s); while(ctx.measureText(name).width > wmax && s > 5){ s -= 0.5; ctx.font = font.replace('#', s); } return ctx.font; };
  if(u.sign<1){ return; }
  if(u.sign<5){ RR(cx-46, 2, 92, 14, 2, '#7a5232'); rect(cx-44, 4, 88, 10, '#a07a52'); ctx.font = fit(8, 84, '700 #px Arial,sans-serif'); ctx.fillStyle = '#2a1a10'; ctx.textAlign = 'center'; ctx.fillText(name, cx, 12); ctx.textAlign = 'left'; return; }
  if(u.sign<10){ RR(cx-50, 1, 100, 16, 2, '#f3f0e8'); rect(cx-50, 1, 100, 2, '#ccc'); ctx.font = fit(9, 94, '800 #px "Unbounded",Arial,sans-serif'); ctx.fillStyle = '#2a1a10'; ctx.textAlign = 'center'; ctx.fillText(name, cx, 13); ctx.textAlign = 'left'; return; }
  ctx.save(); ctx.textAlign = 'center'; ctx.font = fit(10, 100, '800 #px "Unbounded",Arial,sans-serif');
  ctx.shadowColor = u.sign>=15 ? '#e89ac0' : '#8fd0dc'; ctx.shadowBlur = 6; ctx.fillStyle = u.sign>=15 ? '#ffe0ee' : '#e0f8ff'; ctx.fillText(name, cx, 13);
  if(u.sign>=20){ ctx.shadowColor = '#ffd36b'; ctx.fillStyle = '#ffe9a8'; [-14,0,14].forEach(dx=>{ ctx.beginPath(); ctx.arc(cx+dx, 18, 1.4, 0, 7); ctx.fill(); }); }
  ctx.restore();
}
function sceneMenuBoard(st, id, u){
  const mx = 110, my = 20, mw = 90, mh = 42;
  const rows = dishes.map((d,i)=>[d[0],s.prices[i]]).slice(0, Math.max(2, Math.min(4, 2 + Math.floor(u.menu/3))));
  if(st.neon){ ctx.save(); ctx.shadowBlur = 5; ctx.shadowColor = '#e89ac0'; RR(mx,my,mw,mh,3,'#2a2340'); ctx.strokeStyle = 'rgba(232,154,192,.7)'; ctx.lineWidth = 1; ctx.strokeRect(mx+2.5,my+2.5,mw-5,mh-5); ctx.restore(); rows.forEach(([a,b],i)=>{ txt(a,mx+7,my+12+i*8,'700 6px Arial,sans-serif','#f3c6dc'); txt(b,mx+mw-7,my+12+i*8,'700 6px Arial,sans-serif','#a9e0e8','right'); }); return; }
  if(st.tiles){ RR(mx,my,mw,mh,2,'#f1e4bc'); rect(mx+3,my+3,mw-6,7,'#c86a5e'); txt('МЕНЮ',mx+mw/2,my+9,'800 6px Arial,sans-serif','#fff','center'); rows.forEach(([a,b],i)=>{ txt(a,mx+6,my+18+i*7,'600 5.5px Arial,sans-serif','#4a3a30'); txt(b,mx+mw-6,my+18+i*7,'600 5.5px Arial,sans-serif','#4a3a30','right'); }); return; }
  RR(mx-2,my-2,mw+4,mh+4,3,st.boardFrame); rect(mx,my,mw,mh,st.board);
  rows.forEach(([a,b],i)=>{ txt(a,mx+6,my+11+i*8.5,'700 7px Arial,sans-serif','#efe6d6'); txt(b,mx+mw-6,my+11+i*8.5,'700 7px Arial,sans-serif','#e9c46a','right'); });
  if(u.menu>=15){ rect(mx, my+mh+2, mw, 2, '#ffd36b'); }
}
function sceneDecorWall(st, u, now){
  if(u.decor>=3 && !st.tiles && !st.neon){ RR(96,30,12,16,1,st.light?'#fff':'#3a2a1e'); rect(98,32,8,12,'#d08a5a'); EL(102,38,2.5,2.5,'#5a2a1a'); }
  if(u.decor>=7){ ctx.strokeStyle = '#3a2a1e'; ctx.lineWidth = 0.8; EL(204,30,5,5,'#f3e8d3'); ctx.beginPath(); ctx.arc(204,30,5,0,7); ctx.stroke(); const a = now*0.2; ctx.beginPath(); ctx.moveTo(204,30); ctx.lineTo(204+Math.cos(a)*3.5, 30+Math.sin(a)*3.5); ctx.stroke(); }
  if(u.decor>=9 && !st.neon){ ctx.save(); ctx.shadowColor = '#e89ac0'; ctx.shadowBlur = 5; txt('COFFEE', 110, 74, '800 7px Arial,sans-serif', '#ffd0ea'); ctx.restore(); }
  if(u.decor>=14){ for(let x=6;x<W-6;x+=12){ const on = Math.sin(now*1.2+x*0.3)>-0.2; EL(x, 3+Math.sin(x*0.2)*1.5, 1.5, 1.5, on?'#ffe08a':'#7a6a40'); } }
}

/* ---------- кофемашина по уровню ---------- */
function sceneMachine(st, L, now, busy){
  const m=machineSpec(),tier=estate()?.machine??(L>=10?2:1);
  const x = 52, base = BACK_Y - 2;
  const w = m.design?Math.min(67,37+m.groups*10):[40,48,56,62,66,70][Math.min(5,tier)], h = m.design?36:[24,30,34,38,40,42][Math.min(5,tier)];
  const body=m.body;
  const acc=m.trim;
  if(m.design&&typeof shopArt!=='undefined'){shopArt.paint(ctx,m.design,x-5,base-48,w+10,54)}else{
  RR(x, base-h, w, h, 4, body); rect(x, base-h, w, 5, acc); rect(x+3, base-10, w-6, 3, 'rgba(0,0,0,.25)');
  const groups=m.groups;
  for(let i=0;i<groups;i++){ const gx = x + 6 + i*((w-12)/groups) + ((w-12)/groups - 13)/2; RR(gx, base-20, 13, 6, 2, '#3a3a3a'); rect(gx+3, base-14, 7, 4, '#4a4a4a'); rect(gx-2, base-24, 17, 2, '#888'); }
  if(tier>=2){ EL(x+w/2, base-h+12, 4.5, 4.5, '#fff'); rect(x+w/2, base-h+9, 1, 3, '#c0573f'); }
  for(let i=0;i<Math.min(6, 2 + Math.floor(L/3));i++) RR(x+4+i*9, base-h-8, 7, 8, 1, '#f3e8d3');
  if(tier===5){ ctx.fillStyle = `rgba(255,230,140,${0.18+0.1*Math.sin(now*2)})`; ctx.fillRect(x-3, base-h-3, w+6, h+3); }
  }
  if(busy){ for(let i=0;i<3;i++){ const yy = base-h-10-((now*12+i*6)%14); EL(x+14+i*5+Math.sin(now*3+i)*2, yy, 2.4, 2.4, 'rgba(255,255,255,.45)'); } }
  if(s.wear>35)scuff(x+2,base-h+3,w-4,h-5,s.wear,estate()?.seed||51);
  const gr = 1, gx0 = x + w + 4;
  if(typeof seasonEquipped==='function'&&seasonEquipped('grinder'))shopArt.paint(ctx,seasonEquipped('grinder').id,gx0-10,base-40,30,45);else for(let i=0;i<gr;i++){ const gx = gx0 + i*14; rect(gx, base-20, 10, 20, '#2f2c2a'); ctx.fillStyle = 'rgba(160,110,70,.85)'; ctx.beginPath(); ctx.moveTo(gx-2,base-20); ctx.lineTo(gx+12,base-20); ctx.lineTo(gx+8,base-32); ctx.lineTo(gx+2,base-32); ctx.fill(); rect(gx+2, base-33, 6, 2, '#2f2c2a'); }
  return gx0 + gr*14;
}
function sceneShowcase(st, L, x0){
  const x = x0 + 3, base = BACK_Y - 2, w = 50;
  if(L<1){ RR(x+16, base-10, 14, 10, 2, '#e8e2d4'); rect(x+18, base-12, 10, 2, '#c9c0b0'); return; }
  RR(x, base-28, w, 28, 3, 'rgba(210,235,245,.55)'); rect(x, base-2, w, 2, '#ccc'); rect(x+2, base-15, w-4, 1, 'rgba(255,255,255,.6)');
  const n = Math.min(12, amount(2)), cols = ['#e8b4c8','#8a5a3a','#f3e0a0','#c86a5e','#f3e8d3','#6a3a2a'];
  for(let i=0;i<n;i++){ const row = i<6 ? 1 : 0, cc = i%6; const cx = x+2+cc*8, cy = base - (row ? 4 : 17); RR(cx, cy-7, 6.5, 7, 1, cols[i%cols.length]); rect(cx, cy-7, 6.5, 2, '#fff6e8'); }
  if(L>=5){ ctx.fillStyle = '#fff'; for(let i=0;i<4;i++) ctx.fillRect(x+4 + i*12, base-1, 5, 1.5); }
  if(L>=10){ ctx.fillStyle = 'rgba(255,240,200,.16)'; ctx.fillRect(x, base-28, w, 28); }
}

/* ---------- кухня: справа за стойкой ---------- */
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
  txt('ВЫДАЧА', 112, BAR_FACE+16, '800 8px Arial,sans-serif', st.light ? 'rgba(60,40,30,.5)' : 'rgba(255,240,220,.55)', 'center');
  // касса по уровню
  const L = u.register, rx = reverseBar()?18:202;
  if(L<1){ RR(rx, BAR_TOP-12, 22, 12, 1, '#3a3a3a'); rect(rx+2, BAR_TOP-10, 18, 4, '#6a6a6a'); }
  else { RR(rx, BAR_TOP-20, 26, 16, 2, '#222'); RR(rx+2, BAR_TOP-18, 22, 12, 1, L>=10 ? '#3a8ad8' : '#4ab07a'); txt('₽', rx+13, BAR_TOP-9, '800 7px Arial,sans-serif', '#fff', 'center'); rect(rx+11, BAR_TOP-4, 4, 4, '#222');
    if(L>=10){ RR(rx+30, BAR_TOP-10, 10, 10, 1, '#2a2a2a'); rect(rx+32, BAR_TOP-8, 6, 3, '#7fc76a'); }
    if(L>=6){ rect(rx-10, BAR_TOP-9, 7, 9, '#fff'); rect(rx-9, BAR_TOP-8, 5, 5, '#2a2a2a'); rect(rx-8, BAR_TOP-7, 1, 1, '#fff'); rect(rx-6, BAR_TOP-5, 1, 1, '#fff'); }
    if(L>=18){ ctx.save(); ctx.shadowColor = '#8fd0dc'; ctx.shadowBlur = 5; txt('КАССА', rx+11, BAR_TOP-26, '800 6px Arial,sans-serif', '#d8f6ff', 'center'); ctx.restore(); } }
  // купол с выпечкой
  if(amount(2)>0){ ctx.fillStyle = 'rgba(230,245,250,.6)'; ctx.beginPath(); ctx.ellipse(164,BAR_TOP-2,15,13,0,Math.PI,0); ctx.fill(); rect(147,BAR_TOP-2,34,2,'#ddd'); EL(158,BAR_TOP-5,5,3,'#d9a066'); EL(169,BAR_TOP-5,5,3,'#c98a5a'); EL(164,BAR_TOP-9,5,3,'#e9c46a'); EL(164,BAR_TOP-15,2,1.5,'#ccc'); }
  // готовые напитки на выдаче
  const ready = Math.min(4, r.pickup.length);
  for(let i=0;i<ready;i++){ const cx = 98+i*11; RR(cx,BAR_TOP-10,8,10,1,'#f3e8d3'); rect(cx,BAR_TOP-10,8,2,'#8a5a3a'); }
  // банка чаевых
  const jar = s.tips||0, fill = clamp(jar/180, 0, 1);
  RR(186, BAR_TOP-13, 10, 13, 2, 'rgba(220,240,250,.55)'); rect(187, BAR_TOP-13 + 13*(1-fill), 8, 13*fill, '#d8b04a'); rect(185, BAR_TOP-14, 12, 2, '#8a8a8a');
  // салфетки, цветок
  rect(26, BAR_TOP-8, 10, 8, '#c9c2b6'); rect(27, BAR_TOP-11, 8, 3, '#fff');
  if(u.decor>=12){ RR(138, BAR_TOP-8, 6, 8, 1, '#ece6da'); EL(141, BAR_TOP-12, 4, 4, st.plant); EL(141, BAR_TOP-14, 2, 2, '#e8a0c0'); }
}
function sceneLamps(st, u, now){
  if(st.outdoor) return;
  const on = true;
  if(!on) return;
  const xs = [47, 103, 206, 279];
  xs.forEach((x,i)=>{
    if(st.lamp==='pendant'){ rect(x,0,1,118,st.lampC); ctx.fillStyle = st.lampC; ctx.beginPath(); ctx.moveTo(x-10,128); ctx.lineTo(x+11,128); ctx.lineTo(x+5,118); ctx.lineTo(x-4,118); ctx.fill(); EL(x+0.5,129,5,2,'#ffe2a8'); glow2(x,150,50,st.glowRGB,0.15); }
    else if(st.lamp==='edison'){ const l = 112+(i%2)*8; rect(x,0,1,l,st.lampC); rect(x-2,l,5,3,'#5e4330'); EL(x+0.5,l+7,3.5,4.5,'rgba(255,220,150,.9)'); glow2(x,l+7,44,st.glowRGB,0.15); }
    else if(st.lamp==='dome'){ rect(x,0,1,116,st.lampC); ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(x+0.5,126,11,Math.PI,0); ctx.fill(); rect(x-10.5,125,22,2,'#ece6da'); glow2(x,140,48,st.glowRGB,0.15); }
    else if(st.lamp==='neon'){ rect(x-14,0,1,120,st.lampC); rect(x+14,0,1,120,st.lampC); ctx.save(); ctx.shadowBlur = 8; ctx.shadowColor = '#e89ac0'; RR(x-18,120,36,3,1.5,'rgba(240,190,215,.95)'); ctx.restore(); glow2(x,134,46,st.glowRGB,0.12); }
  });
  if(st.lamp==='fan'){ const a = now*1.5; ctx.fillStyle = '#9a9a96'; for(let j=0;j<3;j++){ ctx.save(); ctx.translate(156,4); ctx.rotate(a+j*2.09); ctx.fillRect(0,-2,22,4); ctx.restore(); } EL(156,4,4,4,'#6a6a66'); [44,196].forEach(x=>{ rect(x,0,1,116,'#8a8a86'); EL(x+0.5,124,10,7,'rgba(255,255,255,.92)'); glow2(x,130,44,st.glowRGB,0.14); }); }
  if(u.decor>=17 && st.lamp!=='fan'){ ctx.fillStyle = '#c9a24a'; ctx.fillRect(156,0,1,10); EL(156,13,10,3,'#c9a24a'); for(let i=-2;i<=2;i++) EL(156+i*4, 16, 1.4, 1.4, `rgba(255,230,150,${0.5+0.2*Math.sin(now*2+i)})`); }
}

/* ---------- пол ---------- */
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
  { const g = ctx.createLinearGradient(0,BAR_BOT,0,BAR_BOT+18); g.addColorStop(0,'rgba(0,0,0,.16)'); g.addColorStop(1,'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.fillRect(left,BAR_BOT,BAR_X1,18); }
  // ковёр под столиками
  // правая стена со входом
  const edge=DOOR[0]<0?0:W-5;rect(edge, y0, 5, H-y0, st.trim); rect(edge, DOOR[1]-34, 5, 62, 'rgba(200,230,240,.85)'); rect(edge, DOOR[1]-36, 5, 2, st.topEdge); rect(edge, DOOR[1]+28, 5, 2, st.topEdge);
  RR(DOOR[0]<0?6:W-30, DOOR[1]-24, 24, 46, 3, 'rgba(0,0,0,.12)');
  // пятна от бардака
  const nStains = s.tables.filter(Boolean).length;
  for(let i=0;i<nStains;i++){ const sx = 20 + (i*97)%250, sy = 250 + (i*53)%Math.max(40, H-280); EL(sx, sy, 7+(i%3)*2, 3, 'rgba(60,40,20,.3)'); }

}

/* ---------- мебель зала ---------- */
function sceneStool(st, x, y){ rect(x-1,y-14,2,14,st.stoolLeg); rect(x-6,y-1,12,2,st.stoolLeg); rect(x-5,y-7,10,1.5,st.stoolLeg); EL(x,y-15,8,3.2,st.stool); EL(x,y-16,8,3,st.stool); rect(x-7,y-17,14,1,'rgba(255,255,255,.2)'); }
function sceneChair(st, x, y, soft){
  const sc = soft ? st.soft : st.chair; rect(x-8, y-12, 16, 4, sc); rect(x-8, y-12, 16, 1, 'rgba(255,255,255,.15)'); rect(x-7, y-8, 2, 8, st.tableLeg); rect(x+5, y-8, 2, 8, st.tableLeg);
  if(soft){ RR(x-10,y-32,20,18,7,st.soft); RR(x-11,y-16,22,8,4,st.soft); rect(x-8,y-30,16,2,'rgba(255,255,255,.12)'); return; }
  if(st.light && !st.tiles){ RR(x-8,y-30,16,14,6,st.chair); RR(x-6,y-28,12,10,5,'#efe6d6'); return; }
  if(st.neon){ RR(x-9,y-30,18,16,6,st.chair); return; }
  if(st.brick){ rect(x-8,y-30,16,3,st.chair); rect(x-8,y-30,2,16,st.chair); rect(x+6,y-30,2,16,st.chair); rect(x-8,y-22,16,2,st.chair); return; }
  if(st.tiles){ RR(x-8,y-30,16,12,2,st.chair); rect(x-8,y-30,2,16,'#8a8a86'); rect(x+6,y-30,2,16,'#8a8a86'); return; }
  RR(x-8,y-30,16,12,3,st.chair); rect(x-6,y-27,12,2,'rgba(255,255,255,.15)');
}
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
function scenePlant(st, x, y, s){ RR(x-7*s,y-12*s,14*s,12*s,2,st.pot); ctx.fillStyle = st.plant; for(let i=0;i<7;i++){ ctx.beginPath(); ctx.ellipse(x+(i-3)*4*s, y-20*s-(i%2)*6*s, 4*s, 9*s, (i-3)*0.32, 0, 7); ctx.fill(); } EL(x,y-30*s,3*s,8*s,st.plant); }
function shadow(x, y, w){ ctx.fillStyle = 'rgba(0,0,0,.22)'; ctx.beginPath(); ctx.ellipse(x, y, w, w*0.32, 0, 0, Math.PI*2); ctx.fill(); }

function dayTint(){return s.t>=68400?'#665980':s.weather===1?'#91acbf':'#8fcbe4'}
function use(c){ctx=c.getContext('2d');ctx.setTransform(2,0,0,2,0,0);ctx.imageSmoothingEnabled=false}
function plant(x,y,k){
 shadow(x,y,k*11);scenePlant(st,x,y,k)
 for(let i=0;i<6;i++)EL(x+(i-3)*k*4,y-(20+(i%2)*6)*k,1.9*k,(4+i%3)*k,i%2?'#91ae61':'#496a46')
 rect(x-k*8,y-k*12,k*16,k*3,'#da8856')
 rect(x-k*6,y-k*8,k*3,k*6,'#e1a56c')
}
function wing(start,end,side){
 ctx.save();ctx.beginPath();ctx.rect(start,0,end-start,242);ctx.clip()
 rect(start,0,end-start,142,st.wall);rect(start,64,end-start,75,st.wall2)
 rect(start,128,end-start,13,st.panel)
 for(let x=side?start+4:end-112;side?x<end:x>start-110;x+=side?111:-111){
 rect(x,0,106,108,st.trim);rect(x+4,3,98,101,dayTint())
 for(let j=0;j<5;j++){
 let a=x+4+20*j,y=33+Math.floor(Math.sin(x*5-j)*11)
 rect(a,y,19,77-y,['#b89f8f','#dac29d','#e2b595'][j%3])
 for(let l=y+4;l<70;l+=10)for(let k=0;k<2;k++)rect(a+3+k*8,l,5,7,s.t>68400?'#ffd77e':'#8f9da3')
 }
 rect(x+4,75,98,29,'#8e8279');rect(x+4,76,98,4,'#c7c1af')
 for(let j of [34,68])rect(x+j,2,3,103,st.trim)
 rect(x,20,105,4,st.trim);rect(x,100,106,8,st.trim)
 rect(x,5,106,6,st.topEdge)
 for(let j=0;j<10;j++)rect(x+3+j*10,8,10,7,j%2?'#eed09b':'#9d402b')
 RR(x+2,112,102,40,6,st.soft);RR(x+1,140,104,15,4,st.face)
 for(let j=0;j<5;j++)RR(x+5+j*19,115,17,22,3,'#00000012')
 rect(x,155,105,14,st.trim)
 plant(x+13,179,1.6);sceneStool(st,x+66,181);sceneStool(st,x+88,181)
 rect(x+43,131,62,7,st.top);rect(x+42,138,63,2,st.topEdge)
 }
 ctx.restore()
}
function background(g){
 left=g.left;W=g.W;H=g.H;DOOR=g.door;TABLES=[]
 st={...(SCENE_STYLES[s.style]||SCENE_STYLES.base)};let p=estate();if(p){let w=SCENE_STYLES[p.finish.wall]||st,f=SCENE_STYLES[p.finish.floor]||st,b=SCENE_STYLES[p.finish.bar]||st;Object.assign(st,{wall:w.wall,wall2:w.wall2,trim:w.trim,brick:w.brick,tiles:w.tiles,floor:f.floor,fA:f.fA,fB:f.fB,face:b.face,top:b.top,topEdge:b.topEdge,panel:b.panel,lampC:(SCENE_STYLES[p.finish.light]||st).lampC})}
 if(typeof seasonColors==='function'){const f=seasonColors('floor'),b=seasonColors('bar'),a=seasonEquipped('floor');if(f)Object.assign(st,{floor:a.shape==='tile-check'?'checker':a.shape==='tile-terra'?'terrazzo':a.shape==='tile-wood'?'wood':'concrete',fA:f[2],fB:f[3]});if(b)Object.assign(st,{face:b[1],top:b[3],topEdge:b[0],panel:b[2],brick:seasonEquipped('bar').shape==='counter-flute',tiles:seasonEquipped('bar').shape==='counter-tile',light:false,neon:false})}
 S={weather:s.weather===1?'rain':'sun',name:'BREW  CREW'}
 u={decor:s.gear.includes(3)?17:4,menu:9,sign:s.style==='neon'?12:3,machine:s.gear.includes(0)?12:3,register:10,showcase:10}
 let c=PX.paper(W*2,H*2);use(c)
 sceneFloor(st,u)
 ctx.save();ctx.translate(left,0)
 W=300;sceneWall(st,'main',u,0)
 rect(0,BACK_Y-4,300,6,st.top);rect(0,BACK_Y+2,300,1,st.topEdge);rect(0,BACK_Y+3,300,35,st.panel)
 for(let x=0;x<300;x+=36){rect(x+2,BACK_Y+7,32,27,'#ffffff14');rect(x+16,BACK_Y+19,4,2,'#24181699')}
 for(let j=0;j<6;j++){let x=233+j*9;rect(x,79+j%2*4,7,19-j%2*4,['#b4563a','#ffe8a6','#9db39a'][j%3]);rect(x+1,77+j%2*4,5,3,'#412c26');rect(x+1,88,5,5,'#fff6d8')}
 if(s.city.mural){
  RR(9,4,83,45,2,'#23514c')
  EL(53,26,17,17,'#e76936')
  for(let i=0;i<5;i++){rect(13,25+i*4,75,2,'#23514c');rect(23,27+i*4,49,1,'#f6c078')}
  txt('BC',19,21,'bold 11px monospace','#f4e3bf')
 }
 ctx.save();if(reverseBar()){ctx.translate(226,0);ctx.scale(-1,1)}
 const mx=sceneMachine(st,u.machine,0,false)
 sceneShowcase(st,12,mx)
 rect(21,78,2.5,14,'#9aa3aa');rect(21,78,9,2.5,'#9aa3aa');rect(28,78,2.5,4,'#9aa3aa')
 rect(0,96,46,6,'#c5ccd2');rect(0,96,46,1.5,'#e3e8ec');RR(3,97.5,18,3.5,1,'#6f787f');RR(24,97.5,18,3.5,1,'#6f787f')
 if(s.city.sink){rect(1,102,39,32,'#63777b');rect(3,104,35,27,'#a8b7b2');rect(6,113,29,3,'#4e585a');rect(30,107,3,3,'#2ba26c')}
 ctx.restore();
 if(s.city.kitchen){
  rect(231,66,63,38,'#4a312c');rect(232,67,61,36,'#aa8c68');rect(236,70,53,28,'#564640')
  for(let i=0;i<3;i++){rect(239+16*i,86,13,5,'#22282b');rect(240+16*i,84,12,2,'#ddd1bd');rect(251+16*i,85,5,2,'#613a2a')}
  rect(235,96,55,7,'#ded1bc');txt('КУХНЯ',262,79,'bold 8px monospace','#f7ddb3','center')
 }
 if(s.city.cold){rect(169,105,19,28,'#628b8b');rect(171,107,15,23,'#c2dad9');rect(172,116,3,5,'#426362')}
 if(typeof seasonEquipped==='function'&&seasonEquipped('sign'))shopArt.paint(ctx,seasonEquipped('sign').id,168,4,50,45);
 // Back of house, guest receipts and syrup labels.
 rect(254,138,46,44,st.panel);rect(263,140,29,42,st.topEdge);rect(265,142,25,40,st.face)
 rect(269,146,17,11,'#251d2888');rect(269,146,17,2,'#00000025');EL(285,167,1.6,1.6,'#ffb94b')
 rect(32,109,9,14,'#eedbb5');rect(23,110,8,11,'#fff0d4')
 rect(32,109,9,2,'#ca5534');rect(23,110,8,2,'#306359')
 if(s.gear.includes(2)){rect(42,109,6,22,'#adc6ce');rect(49,109,6,22,'#cee5e4')}
 W=g.W;ctx.restore()
 wing(0,left,false);wing(left+300,W,true)
 // Original woven rug, scaled to the current seating arrangement.
 let x=g.tables[0]-51,w=g.tables.at(-1)-g.tables[0]+102
 if(st.rug&&g.tables.length&&!estate()){
 RR(x,g.ty-40,w,78,6,st.rug)
 for(let i=0;i<w;i+=4){rect(x+i,g.ty-43,2,4,st.rugB);rect(x+i,g.ty+36,2,4,st.rugB)}
 ctx.strokeStyle=st.rugB;ctx.lineWidth=2;ctx.strokeRect(x+5,g.ty-35,w-10,68)
 for(let i=0;i<w-19;i+=12){rect(x+10+i,g.ty-31,6,2,'#fff1c733');rect(x+10+i,g.ty+27,6,2,'#4d190c26')}
 }
 if(s.weather!==1&&s.t<68400&&s.style!=='neon'){
 ctx.save();ctx.transform(1,0,-.7,1,0,0)
 for(let x=184;x<W+260;x+=284){
  for(let i=0;i<3;i++){rect(x+i*29,195,26,89,'#ffedaa30');rect(x+i*29,288,26,133,'#ffedaa24')}
 }
 ctx.restore()
 }
 // Leaves, street light and vignetting frame the playable area.
 if(left>46){plant(left-23,230,1.95);plant(left+316,229,1.72)}
 if(left>110){
 for(let side of [0,1]){
 let a=side?W-74:74
 if(!side){plant(a-6,343,1.68);plant(a+22,342,1.04)}
 else {
  rect(a-26,260,53,43,st.panel);rect(a-27,259,55,5,st.top)
  for(let j=0;j<2;j++){rect(a-23,265+j*18,47,16,st.topEdge)
   for(let i=0;i<10;i++)rect(a-21+i*4.4,267+j*18,3.8,14,['#b4694a','#d2a061','#638075','#b6ab8e','#5c5050'][(i+j*3)%5])}
  plant(a-13,260,1.15);RR(a+2,253,17,6,1,'#e3bf8a');RR(a+5,249,16,5,1,'#814533')
 }
 }}
 if(!p)for(let j=0;j<3;j++){sceneStool(st,left+20+j*20,253)}
 plant(12,g.ty+12,1.22)
 if(left>83)plant(W-18,232,1.14)
 wornWall(g,p)
 for(let [j,a] of g.tables.entries()){
  let yy=g.tableYs?.[j]??g.ty,item=g.seats?.[j],cat=catalogItem(item),skin=item?{...st,chair:itemTone(item),soft:itemTone(item)}:st
  if(item&&cat.design&&typeof shopArt!=='undefined'){
   const custom=item.color&&item.color!=='original'?itemTone(item):''
   if(cat.kind==='sofa')shopArt.paint(ctx,cat.design,a-53,yy-44,48,50,'sofa',custom)
   else shopArt.paint(ctx,cat.design,a-49,yy-43,40,49,'chair',custom)
   shopArt.paint(ctx,cat.design,a+9,yy-43,40,49,'chair',custom)
  }else{
  if(item&&cat.kind==='sofa'){shadow(a-29,yy+4,16);RR(a-43,yy-39,27,34,4,'#352f2d');RR(a-41,yy-37,23,23,4,itemTone(item));RR(a-44,yy-19,29,12,4,itemTone(item));rect(a-39,yy-8,20,3,'#463c36');if(item.wear>20)scuff(a-41,yy-37,23,25,item.wear,item.id+71)}
  else sceneChair(skin,a-29,yy,j>=1)
  sceneChair(skin,a+29,yy,j>=1)
  }
  if(item?.wear>32)scuff(a-37,yy-29,15,20,item.wear,item.id+92)
 }
 for(let o of g.extras||[]){let [x,y]=o.pos,c=catalogItem(o.a);if(c.design&&typeof shopArt!=='undefined'){shopArt.paint(ctx,c.design,x-23,y-45,46,50)}else if(c.id==='career-light-10'){shadow(x,y,13);rect(x-9,y-3,18,4,'#42362e');rect(x-1,y-40,3,38,'#77654a');RR(x-12,y-49,24,16,5,'#dfad62');rect(x-8,y-35,16,3,'#f9d895');glow2(x,y-35,22,'255,195,100',.4)}else if(c.id==='career-30'){shadow(x,y,13);rect(x-12,y-7,24,8,'#2d3435');rect(x-9,y-28,18,21,'#7c413f');RR(x-6,y-48,12,24,2,'#b86154');rect(x-2,y-46,4,16,'#f4cd9d');rect(x-10,y-23,20,2,'#d7a977');txt('30',x,y-12,'bold 8px monospace','#f9d7af','center')}else if(c.kind==='plant')scenePlant({...st,plant:c.tone},x,y,1.3);else{shadow(x,y,13);rect(x-9,y-7,18,8,'#66584a');RR(x-6,y-38,12,29,3,c.tone);rect(x-10,y-23,20,6,c.tone);rect(x-4,y-42,8,9,'#806757')}}
 if(p?.conditions.light>45){rect(g.left+45,0,9,30,'#332e2b99');rect(g.left+246,0,11,24,'#51493c77')}
 let vignette=ctx.createRadialGradient(W/2,H*.43,80,W/2,H*.43,Math.hypot(H,W)*.58)
 vignette.addColorStop(0,'#2c140b00');vignette.addColorStop(1,'#27121855');rect(0,0,W,H,vignette)
 return c
}
function accents(g,now,active){
 ctx.save();ctx.translate(g.left,0)
 ctx.save();ctx.beginPath();ctx.rect(214,11,78,52);ctx.clip()
 const t=(now*13)%127
 sprites.animal(ctx,[41,59,48,68,33][Math.floor(now*13/127)%5],203+t,60+Math.round(Math.sin(t*.52)),21)
 if(s.weather===1)for(let i=0;i<24;i++)rect(214+i*11%78,10+(i*37+now*94)%53,1,4,'#d7e8f3bc')
 rect(252,10,2,54,st.trim);ctx.restore()
 ctx.save();if(reverseBar()){ctx.translate(226,0);ctx.scale(-1,1)}
 if(active)for(let i=0;i<3;i++){
 let n=(now*.46+i*.37)%1;EL(65+i*7+Math.sin(now*3+i)*2,66-n*21,2.5,2.8,'rgba(255,249,230,'+(.78*(1-n))+')')
 }
 if(s.broken)rect(55,75,6,4,now%1>.5?'#ff3e1b':'#38212a')
 // The filter brewer is always in the same place. Its level is the actual yield.
 let f=s.floor.filter
 RR(191,67,26,31,2,'#394040');RR(192,69,24,7,1,'#6b7572');rect(195,77,18,16,'#202828')
 RR(197,82,13,11,3,'#aec7bd');RR(198,91-f.n*.8,11,f.n*.8,1,'#713117')
 rect(194,71,4,2,f.end?'#f28530':f.n?'#83ed96':'#ccccbc')
 if(f.end)rect(203,77,1,5,'#c07634')
 ctx.restore();
 const eq=s.city.depth?.equipped||{},lamp=rareStock[eq.lamp]
 if(lamp)for(let x of [49,248]){rect(x,0,1,29,'#4d3530');RR(x-10,27,21,8,2,lamp.tone);rect(x-8,34,17,2,'#fff1c8');glow2(x,40,28,'255,218,156',.24)}
 if(s.gear.includes(3))for(let x of [44,254]){rect(x,0,1,25,'#4c2724');RR(x-9,24,19,7,3,'#b86e39');glow2(x,33,24,'255,192,109',.45)}
 ctx.restore()
}
function bar(g,now){
 ctx.save();ctx.translate(g.left,0)
 sceneBar(st,u,now,{pickup:s.guests.filter(q=>q.stage==='pickup'&&!(q.station>=0))})
 if(estate())scuff(12,196,230,28,estate().conditions.bar,estate().seed+18)
 const signId=s.city.depth?.equipped?.sign,sign=rareStock[signId]
 if(sign){RR(185,209,46,14,2,'#3c2a25');RR(187,211,42,10,1,sign.tone);txt(signId===6?'12:08':'КОФЕ',208,219,'bold 8px monospace','#342b29','center')}
 const rare=rareStock[s.city.depth?.equipped?.counter]
 if(rare){if(s.city.depth.equipped.counter===5){for(let x of [126,137,148]){RR(x,178,9,10,2,rare.tone);rect(x+1,180,7,1,'#65595a')}}else{rect(8,199,237,3,rare.tone);rect(14,202,225,2,'#432f28')}}
 // Short ceiling cords keep the menu, machine and the staff visible.
 ctx.save();ctx.scale(1,.50);sceneLamps(st,u,now);ctx.restore()
 if(s.gear.includes(1)){
 RR(21,201,57,15,2,'#e5af62');txt('BC  /  02',49,212,'bold 9px monospace','#593020','center')
 }
 ctx.restore()
}
function mug(x,y){const c=typeof seasonColors==='function'?seasonColors('cups'):null;RR(x-4,y-8,9,8,1,c?.[3]||'#fff3d4');EL(x,y-8,4,1.5,'#73422e');rect(x+5,y-6,2,4,c?.[2]||'#f9eacc');if(c)rect(x-3,y-4,7,2,c[1])}
function tray(x,y,n){
 const c=typeof seasonColors==='function'?seasonColors('cups'):null;
 for(let i=0;i<n;i++){let a=x+i%4*7,t=y-(i/4|0)*7
 RR(a,t-9,6,9,1,c?.[3]||'#fce5b5');rect(a-1,t-10,8,2,'#3c2623');rect(a+1,t-6,4,3,c?.[2]||'#cb5737')}
 rect(x-2,y-3,Math.max(1,Math.min(n,4))*7+3,5,'#ad6339')
}
function desk(g,i,sitting,now){
 const x=g.tables[i],y=g.tableYs?.[i]??g.ty,a=g.seats?.[i],c=catalogItem(a)
 if(a&&c.design&&typeof shopArt!=='undefined'){shopArt.paint(ctx,c.design,x-31,y-43,62,50,'table',a.color&&a.color!=='original'?itemTone(a):'')}else sceneTable(a?{...st,table:c.tone}:st,x,y+5,c.rare>=2?13:9,i)
 if(a?.wear>25)scuff(x-19,y-17,38,12,a.wear,a.id+33)
 if(a?.patio||!estate()&&i===2){rect(x-16,y+3,32,8,'#385548');txt('ДВОР',x,y+10,'bold 7px monospace','#ffe9b8','center')}
 if(s.floor.fastTable===i){
  RR(x-16,y-34,18,23,3,'#33413c');RR(x-14,y-31,13,16,2,'#50937f')
  rect(x-12,y-36,10,3,'#283134');rect(x-9,y-27,3,11,'#ccddc8')
  rect(x-9,y-16-s.floor.filter.n,3,s.floor.filter.n,'#a0512d')
  rect(x+6,y-23,12,13,'#fff7dd')
  for(let k=0;k<5;k++)for(let j=0;j<5;j++)if((j+k*k)%3)rect(x+7+j*2,y-21+k*2,1.5,1.5,'#352728')
  txt('190 ₽',x,y+3,'bold 8px Arial','#382116','center')
 }else if(s.floor.table===i){
  RR(x-21,y-20,42,17,2,'#925033');RR(x-20,y-19,40,14,2,'#e2b264')
  for(let k=0;k<Math.ceil((contract()?.packed||0)/4);k++)tray(x-14,y-11-k*8,Math.min(4,contract().packed-4*k))
  if(!contract()?.packed)txt('СБОРКА',x,y-9,'bold 7px Arial','#542622','center')
 }else if(sitting||s.tables[i]){
 let side=i?-1:1
 if(sitting?.order.laptop){
  rect(x-side*9-8,y-15,16,2,'#524951');rect(x-side*9-6,y-26,15,11,'#3b3338')
  rect(x-side*9-5,y-25,13,9,'#73adc8')
  for(let j=0;j<3;j++)rect(x-side*9-4,y-24+3*j,4+(j+Math.floor(now*3))%5,1,'#c3eee8')
 }else if(s.tables[i]){EL(x-4,y-8,6,2,'#8e482b76');rect(x-9,y-14,6,4,'#efe5c3')}
 if(sitting?.order.d>=9){EL(x+side*6,y-10,10,5,'#fcf2d8');EL(x+side*6,y-11,7,4,'#df9f44');rect(x+2,y-14,4,2,'#638033')}else if(sitting?.act!=='sip')mug(x+side*5,y-10)
 if(sitting?.order.cake){EL(x+side*12,y-6,7,3,'#fff6d8');rect(x+side*12-4,y-13,8,6,'#df985b');rect(x+side*12-4,y-13,8,2,'#fff5df')}
 }
}
function front(g,now){
 let y=g.H
 plant(8,y+18,2.45);plant(g.W-16,y+17,2.1)

}
return {background,use,bar,front,accents,desk,mug,tray,shadow,glow2,txt}
})()
