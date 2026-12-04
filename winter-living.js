window.BrewCrewWinterLiving = (() => {
  const starts = Date.parse('2026-12-05T00:00:00+03:00');
  const ends = Date.parse('2027-02-01T00:00:00+03:00');
  const chimeDay = Date.parse('2026-12-31T00:00:00+03:00');
  const hourMs = 3600000;
  const temporary = new Set(['penguin','yeti','cat','tree','husky','ded']);
  const retired = new Set(['birds','tv','mand','snowman','sculpt','doodles','radiator','icicles','fireplace','deer','music','sglobe']);
  const iceMachineSkin = 'm_w26_ice';
  const treeDecor = new Set(['balls','cuptoys','star','lights','bean','gifts']);
  const signs = new Set(['signDrift','signIce','signLamp']);
  const seasonalDecor = new Set([...temporary,...treeDecor,'wgarland','frost','frostDeep','samovar','sled','aurora','uniform']);
  const thumbnails = {penguin:'penguin-thumb',yeti:'yeti-thumb',cat:'cat-thumb',
    tree:'tree',frost:'frost',frostDeep:'frost',wgarland:'garland',samovar:'samovar',sled:'sled',aurora:'aurora',
    candles:'candles',husky:'husky-thumb',ded:'ded-thumb',clock:'clock-thumb',gifts:'gifts',bean:'bean',
    star:'star',lights:'bulbs',balls:'balls',cuptoys:'ornaments',icemachine:'ice-machine',
    uniform:'uniform-thumb',signIce:'ice-sign'};
  const root = 'img/w26/living/';
  const atlases = Object.create(null);
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let cafe, actors;

  function active(now=Date.now(),preview=!!window.BrewCrewLab){
    return now<ends && (preview||now>=starts);
  }
  function has(state,key){
    return !retired.has(key) && !!state?.w26?.own?.[key] && !state.w26.hidden?.[key] &&
      (!seasonalDecor.has(key)||active());
  }
  function placement(state,key){
    if(key==='icemachine'&&state?.w26?.own?.icemachine)return iceMachinePlaced(state)?'placed':'stored';
    if(!state?.w26?.own?.[key]||(!seasonalDecor.has(key)&&!signs.has(key)&&key!=='clock'))return 'unlock';
    if(seasonalDecor.has(key)&&!active())return 'unavailable';
    if(treeDecor.has(key)&&!state.w26.own.tree)return 'needsTree';
    if(signs.has(key))return state.w26.sign===key?'placed':'stored';
    if(treeDecor.has(key)&&!has(state,'tree'))return 'stored';
    if((key==='star'&&has(state,'bean'))||(key==='frost'&&has(state,'frostDeep')))return 'stored';
    return has(state,key)?'placed':'stored';
  }
  function setPlaced(state,key,enabled){
    const status=placement(state,key);
    if(status!=='placed'&&status!=='stored')return false;
    if(key==='icemachine'){
      const skin=state.skin??={};
      if(enabled){
        if(state.supplierDrops?.equipped)state.supplierDrops.equipped.machine=null;
        skin.mach=iceMachineSkin;
      }else if(skin.mach===iceMachineSkin){
        skin.mach='std';
      }
      return true;
    }
    const winter=state.w26;
    if(signs.has(key)){
      if(enabled||winter.sign===key)winter.sign=enabled?key:null;
      return true;
    }
    const hidden=winter.hidden??={};
    if(enabled){
      delete hidden[key];
      if(treeDecor.has(key))delete hidden.tree;
      const supersedes={star:'bean',bean:'star',frost:'frostDeep',frostDeep:'frost'}[key];
      if(supersedes&&winter.own[supersedes])hidden[supersedes]=true;
    }else{
      hidden[key]=true;
    }
    return true;
  }
  function iceMachinePlaced(state){
    return !!state?.w26?.own?.icemachine&&state.skin?.mach===iceMachineSkin&&!state.supplierDrops?.equipped?.machine;
  }
  function world(state){
    if(cafe!==state){
      cafe=state;
      actors={husky:{greet:0,cooldown:0,seen:new WeakSet()}, penguin:{dist:0},
        yeti:{dist:0}, ded:{time:0,smoke:0,next:24}, tree:{fall:0,seen:new WeakSet()}};
    }
    return actors;
  }
  function image(name){
    let img=atlases[name];
    if(!img){img=new Image();img.src=root+name+'.png?v=3';atlases[name]=img;}
    return img.naturalWidth?img:null;
  }
  function pose(ctx,name,x,y,width,height,{frame=0,count=1,flip=false,alpha=1,animated=false,row=0,rows=1}={}){
    const img=image(name);
    if(!img) return false;
    const fw=img.naturalWidth/count,fh=img.naturalHeight/rows;
    const scale=Math.min(width/fw,height/fh),dw=Math.round(fw*scale),dh=Math.round(fh*scale);
    ctx.save();
    ctx.translate(Math.round(x),Math.round(y));
    if(flip)ctx.scale(-1,1);
    ctx.globalAlpha*=alpha;
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(img,(animated&&motionPreference.matches?0:frame%count)*fw,row*fh,fw,fh,-Math.round(dw/2),-dh,dw,dh);
    ctx.restore();
    return true;
  }
  function shadow(ctx,x,y,r){
    ctx.save();ctx.globalAlpha*=.2;ctx.fillStyle='#241b19';ctx.beginPath();
    ctx.ellipse(x,y+1,r,Math.max(1.5,r*.16),0,0,Math.PI*2);ctx.fill();ctx.restore();
  }
  function near(p,g,r){return Math.hypot(p.x-g.x,p.y-g.y)<r;}
  function approaching(g){return !g.hidden&&(g.state==='queue'||g.state==='toQueue');}
  function greet(p,play){
    if(p.cooldown>0)return;
    p.cooldown=8;
    p.greet=1.6;
    play('w26bark');
  }
  function placeHusky(dog,layout){
    dog.x=Math.min(layout.width-24,layout.queueX+37);
    dog.y=layout.queueY-16;
  }
  function hallWalk(actor,hall,dt,speed,returnTrip){
    if(!hall||hall.stops.length<2)return;
    const {stops,tables,key,nav}=hall;
    const stride=returnTrip?-1:1;
    if(actor.hallKey!==key){
      actor.hallKey=key;
      actor.leg=returnTrip?stops.length-2:1;
      actor.route=[];
      actor.wait=.4;
      const start=stops[returnTrip?stops.length-1:0];
      if(actor.x==null||nav.blocked(actor.x,actor.y,tables))[actor.x,actor.y]=start;
    }
    actor.moving=false;
    if(actor.wait>0){actor.wait-=dt;return;}
    if(!actor.route.length){
      const [x,y]=stops[actor.leg];
      actor.leg=(actor.leg+stride+stops.length)%stops.length;
      actor.route=nav.route(actor.x,actor.y,x,y,tables)||[];
      if(!actor.route.length){actor.wait=.35;return;}
    }
    const [x,y]=actor.route[0],dx=x-actor.x,dy=y-actor.y;
    const distance=Math.hypot(dx,dy),step=Math.min(distance,speed*dt);
    if(distance>.01){
      actor.direction=(Math.round(Math.atan2(dx,dy)*4/Math.PI)+8)%8;
      actor.x+=dx*step/distance;
      actor.y+=dy*step/distance;
      actor.dist+=step;
      actor.moving=step>.01;
    }
    if(step===distance){
      actor.route.shift();
      if(!actor.route.length)actor.wait=1.1;
    }
  }
  function tick(state,r,layout,dt,play){
    if(!active()||!layout.open)return;
    const w=world(state);
    if(has(state,'husky')){
      const dog=w.husky;
      placeHusky(dog,layout);
      dog.greet=Math.max(0,dog.greet-dt);
      dog.cooldown=Math.max(0,dog.cooldown-dt);
      const incoming=r.guests.find(g=>approaching(g)&&!dog.seen.has(g)&&near(dog,g,62));
      const closest=incoming||r.guests.find(g=>approaching(g)&&near(dog,g,62));
      if(closest&&Math.abs(closest.x-dog.x)>3)dog.flip=closest.x>dog.x;
      if(incoming&&dog.cooldown===0){dog.seen.add(incoming);greet(dog,play);}
    }
    if(has(state,'penguin'))hallWalk(w.penguin,layout.hall,dt,43,true);
    if(has(state,'yeti'))hallWalk(w.yeti,layout.hall,dt,46,false);
    if(has(state,'ded')){
      const d=w.ded;
      d.time+=dt;
      if(d.smoke>0)d.smoke=Math.max(0,d.smoke-dt);
      else if(d.time>=d.next){d.smoke=12;d.next=d.time+66;}
    }
    if(has(state,'tree')){
      const tree=w.tree,place=treeSpot(layout);
      tree.fall=Math.max(0,tree.fall-dt);
      const guest=r.guests.find(g=>approaching(g)&&!tree.seen.has(g)&&near(place,g,70));
      if(guest){tree.seen.add(guest);tree.fall=1.2;}
    }
  }
  function treeSpot(layout){return {x:layout.width/2,y:layout.height-21};}
  function dedSpot(layout){return {x:Math.round(layout.width*.23),y:layout.height-58};}
  function sledSpot(tree){return {x:tree.x+66,y:tree.y-1};}
  function hallObstacles(state,layout){
    const obstacles=[];
    const tree=treeSpot(layout);
    if(has(state,'tree'))obstacles.push({x:tree.x,y:tree.y-13});
    if(has(state,'sled'))obstacles.push(sledSpot(tree));
    if(has(state,'ded')){
      const ded=dedSpot(layout);
      obstacles.push({x:ded.x-14,y:ded.y});
    }
    return obstacles;
  }
  function indoors(ctx,state,r,layout,items,now){
    const w=world(state);
    const tree=treeSpot(layout);
    const sled=sledSpot(tree);
    const props=[
      ['samovar','samovar',147,102,24,34],
      ['sled','sled',sled.x,sled.y,49,32],
    ];
    if(active()){
      for(const [key,file,x,y,width,height] of props){
        if(!has(state,key))continue;
        items.push({y,f:()=>pose(ctx,file,x,y,width,height)});
      }
      if(state.w26?.candleUntil>layout.gameMinute){
        for(const t of layout.tables)items.push({y:t.y+.2,f:()=>pose(ctx,'candles',t.x,t.y-7,13,16)});
      }
    }
    if(has(state,'clock')){
      items.push({y:1,f:()=>pose(ctx,'clock',137,86,24,49,{count:7,frame:Math.floor(now*4),animated:true})});
    }
    if(!active())return;
    if(has(state,'tree')){
      const {x,y}=tree;
      items.push({y:y-32,f:()=>drawTree(ctx,state,x,y,w.tree.fall,now)});
    }
    if(has(state,'husky')){
      const dog=w.husky;
      placeHusky(dog,layout);
      items.push({y:dog.y,f:()=>{
        shadow(ctx,dog.x,dog.y,12);
        pose(ctx,'husky',dog.x,dog.y,47,37,{count:11,flip:dog.flip,frame:dog.greet>0?Math.floor((1.6-dog.greet)*6.5):0,animated:true});
      }});
    }
    if(layout.open&&has(state,'penguin')&&w.penguin.x!=null){
      const p=w.penguin;
      items.push({y:p.y,f:()=>drawWalker(ctx,'penguin',p,39,41,7,3.8)});
    }
    if(layout.open&&has(state,'yeti')&&w.yeti.x!=null){
      const y=w.yeti;
      items.push({y:y.y,f:()=>drawWalker(ctx,'yeti',y,105,104,7,5.3)});
    }
    if(layout.open&&has(state,'ded')){
      const d=w.ded;
      Object.assign(d,dedSpot(layout));
      items.push({y:d.y-9,f:()=>{
        layout.drawDedChair(d.x+3,d.y-5);
        const smoking=d.smoke>0;
        const frame=smoking?Math.floor((12-d.smoke)*5):Math.min(8,Math.floor((d.time%10)*5));
        pose(ctx,smoking?'ded-smoke':'ded-tea',d.x,d.y,57,58,
          {count:9,frame:smoking?frame:frame===8?0:frame,flip:true,animated:true});
        layout.drawDedTable(d.x-24,d.y-2);
      }});
    }
  }
  function drawWalker(ctx,name,p,width,height,count,stride){
    shadow(ctx,p.x,p.y,name==='yeti'?21:8);
    pose(ctx,name,p.x,p.y,width,height,{count,rows:8,row:p.direction||0,frame:p.moving?Math.floor(p.dist/stride):0,animated:true});
  }
  function drawTree(ctx,state,x,y,fall,now){
    const lights=has(state,'lights');
    const bean=has(state,'bean');
    const size=1.28;
    const ornament=(name,dx,dy,w,h,opts)=>pose(ctx,name,x+dx*size,y+dy*size,w*size,h*size,opts);
    shadow(ctx,x,y,23);
    ornament('tree',0,0,90,111);
    if(has(state,'garland')||lights){
      const step=motionPreference.matches?0:Math.floor(now*6);
      for(const [row,span] of [[-.73,16],[-.61,28],[-.49,36],[-.37,47]]){
        for(let i=0;i<6;i++){
          const a=i/5;
          ornament('bulbs',(a-.5)*span,row*108+Math.sin(a*Math.PI)*3,4,6,
            {count:5,frame:lights?(i+step)%5:1,alpha:(i+step)%3===0?1:.64});
        }
      }
    }
    if(has(state,'balls'))[[-10,-49],[4,-72],[14,-56],[-17,-36],[18,-38]].forEach(([dx,dy],i)=>{
      ornament('balls',dx,dy,7,10,{count:3,frame:i%3});
    });
    if(has(state,'cuptoys'))[[1,-65],[-9,-46],[9,-34]].forEach(([dx,dy],i)=>{
      ornament('ornaments',dx,dy,10,13,{count:3,frame:i});
    });
    if(bean)ornament('bean',0,-106,16,19);
    else if(has(state,'star'))ornament('star',0,-105,26,29);
    if(has(state,'gifts')){
      const opened=state.w26.giftDay===new Date(Date.now()+3*hourMs).toISOString().slice(0,10);
      pose(ctx,opened?'gifts-open':'gifts',x-24,y-1,33,24);
    }
    if(fall>0&&!motionPreference.matches)pose(ctx,'needles',x-16,y-20*fall,16,15,{alpha:Math.min(1,fall*2)});
  }
  function windowObjects(ctx,state,geo){
    if(!active()||!state||state.active!=='main')return;
    const {ox,oy,ow,oh}=geo;
    if(has(state,'aurora')&&state.gm>=18*60){
      const sky=image('aurora');
      if(sky)ctx.drawImage(sky,ox,oy,ow,oh);
    }
    if(has(state,'frost')||has(state,'frostDeep'))frost(ctx,ox,oy,ow,oh,has(state,'frostDeep')?.84:.68);
  }
  function frost(ctx,x,y,w,h,alpha=.72){
    const art=image('frost');
    if(!art)return;
    ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(art,x,y,w,h);ctx.restore();
  }
  function drawSign(ctx,state,now){
    const key=state?.w26?.sign;
    if(state?.active!=='main'||(key!=='signDrift'&&key!=='signIce')||!has(state,key))return false;
    const name=String(state.name||'').toUpperCase();
    const center=150,icy=key==='signIce',y=3,height=icy?26:15;
    ctx.save();
    let size=9;
    do{ctx.font='800 '+size+'px "Golos Text",sans-serif';size-=.5;}
    while(size>=5&&ctx.measureText(name).width>132);
    const width=Math.max(icy?92:64,Math.ceil(ctx.measureText(name).width)+(icy?24:18)),x=Math.round(center-width/2);
    ctx.fillStyle='#58402e';
    ctx.fillRect(x+8,0,1.3,4);
    ctx.fillRect(x+width-9,0,1.3,4);
    const plaque=icy&&image('ice-sign');
    if(plaque){
      ctx.imageSmoothingEnabled=false;
      ctx.drawImage(plaque,x,y,width,height);
    }else{
      ctx.fillRect(x,y,width,height);
      ctx.fillStyle=icy?'#184b61':'#9e794e';
      ctx.fillRect(x+1.5,y+1.5,width-3,height-3);
    }
    ctx.fillStyle=icy?'#f4fbff':'#261c17';
    ctx.textAlign='center';
    ctx.textBaseline='middle';
    if(icy){ctx.strokeStyle='#173649';ctx.lineWidth=1.3;ctx.strokeText(name,center,y+height*.49,width-18);}
    ctx.fillText(name,center,y+height*.49,icy?width-18:width-8);
    const reduced=motionPreference.matches;
    const cycle=reduced?10:now%23;
    const slide=cycle>19?(cycle-19)/4:0;
    const depth=Math.round(1+Math.min(icy?5:6,cycle*.40)*(1-slide));
    const margin=icy?5:0;
    for(let offset=margin;offset<width-margin;offset+=3){
      const h=depth+(offset%7)*.4,strip=Math.min(3,width-offset);
      ctx.fillStyle='#c8e3ee';
      ctx.fillRect(x+offset,y-h+1,strip,h+1);
      ctx.fillStyle='#f7fcff';
      ctx.fillRect(x+offset,y-h,strip,Math.max(1,h-1));
    }
    if(slide){
      ctx.fillStyle='#edf9fe';
      for(let i=0;i<5;i++)ctx.fillRect(x+width-18+i*3+slide*8,y+slide*31+i,2,2);
    }
    ctx.restore();
    return true;
  }
  const staffBounds=new Map();
  function staffUniform(ctx,sheet,name,frame,role,alpha){
    if(!frame||!sheet)return;
    const {c,idx,s,ax,ay,cx,fy,m}=frame,point=c.f[idx];
    const key=name+':'+idx;
    let bounds=staffBounds.get(key);
    if(!bounds){
      const sample=document.createElement('canvas');
      sample.width=c.w;sample.height=c.h;
      const g=sample.getContext('2d',{willReadFrequently:true});
      g.drawImage(sheet,point[0],point[1],c.w,c.h,0,0,c.w,c.h);
      const data=g.getImageData(0,0,c.w,c.h).data;
      const left=Math.max(0,Math.round(ax-c.w*.28)),right=Math.min(c.w,Math.round(ax+c.w*.28));
      let top=0;
      outer:for(;top<c.h-1;top++){
        for(let x=left;x<right;x++)if(data[(top*c.w+x)*4+3]>180)break outer;
      }
      let min=right,max=left;
      for(let y=top+2;y<Math.min(c.h,top+11);y++){
        for(let x=left;x<right;x++)if(data[(y*c.w+x)*4+3]>180){min=Math.min(min,x);max=Math.max(max,x);}
      }
      bounds={top,head:min<=max?(min+max)/2:ax};
      staffBounds.set(key,bounds);
    }
    const scarf=image('staff-scarf'),hat=role!=='Повар'&&image('staff-beanie');
    const height=(ay-bounds.top)*s;
    const x=cx+(bounds.head-ax)*s*m,top=fy+(bounds.top-ay)*s;
    const back=/:north/.test(name),side=/:east|:west/.test(name);
    ctx.save();
    if(alpha!=null)ctx.globalAlpha*=alpha;
    ctx.imageSmoothingEnabled=false;
    if(scarf){
      const width=(side?13:16)*height/60,neck=top+height*(role==='Повар'?.47:back?.37:.40);
      ctx.drawImage(scarf,Math.round(x-width/2),Math.round(neck),width,width*.52);
    }
    if(hat){
      const width=(side?24:28)*height/60;
      ctx.drawImage(hat,Math.round(x-width/2),Math.round(top-height*.10),width,width*.58);
    }
    ctx.restore();
  }
  function garland(ctx,state,width,now){
    if(!has(state,'wgarland')||!active())return;
    const art=image('garland');if(!art)return;
    const panels=Math.ceil(width/98),piece=width/panels;
    ctx.save();
    for(let i=0;i<panels;i++){
      const left=i*piece;
      ctx.save();
      if(i%2){ctx.translate(left+piece,0);ctx.scale(-1,1);}
      else ctx.translate(left,0);
      ctx.drawImage(art,-1,22,piece+2,20);
      ctx.restore();
      for(let j=0;j<5;j++){
        const x=left+(j+.5)*piece/5,y=28+Math.sin(j*.83)*4;
        const power=motionPreference.matches?.26:.18+.15*Math.sin(now*2+j+i)**2;
        const light=ctx.createRadialGradient(x,y,0,x,y,6);
        light.addColorStop(0,'rgba(255,221,147,'+power+')');
        light.addColorStop(1,'rgba(255,221,147,0)');
        ctx.fillStyle=light;ctx.fillRect(x-6,y-6,12,12);
      }
    }
    ctx.restore();
  }
  function catSpot(g){return {x:g.ox+g.ow*.51,y:g.oy+g.oh+5};}
  function cat(ctx,state,geo){
    if(!active()||!state||state.active!=='main'||!has(state,'cat'))return;
    const {x,y}=catSpot(geo);
    pose(ctx,'cat',x,y,23,14,
      {frame:0,animated:true});
  }
  function tap(state,x,y,layout,message,play){
    if(!state||state.active!=='main')return false;
    if(window.BrewCrewLab&&has(state,'clock')&&Math.abs(x-137)<14&&y>37&&y<88){
      play('w26chime',3);message('Куранты бьют каждый час 31 декабря');return true;
    }
    if(!active())return false;
    const {husky,ded}=world(state),g=layout.window;
    if(has(state,'husky')&&Math.abs(x-husky.x)<19&&y>husky.y-38&&y<husky.y+4){greet(husky,play);return true;}
    if(layout.open&&has(state,'ded')&&Math.abs(x-ded.x)<21&&y>ded.y-56&&y<ded.y+5){
      if(ded.smoke>0){ded.smoke=0;ded.next=ded.time+47;message('Дед: «Всё, затушил. Чай допью и помолчу».');}
      else message('Дед: «Чай хороший. Дай допить».');
      return true;
    }
    if(g&&has(state,'cat')){
      const cat=catSpot(g);
      if(Math.abs(x-cat.x)>=20||y<=cat.y-16||y>=cat.y+3)return false;
      message('Кот на подоконнике довольно мурчит');
      play('w26purr');
      const day=new Date(Date.now()+3*hourMs).toISOString().slice(0,10);
      if(state.w26.catDay!==day){
        state.w26.catDay=day;
        for(const s of state.staff)if(!s.isYou)s.mood=Math.min(100,(s.mood??60)+2);
      }
      return true;
    }
    return false;
  }
  function chimeCue(time){
    const elapsed=time-chimeDay;
    if(elapsed<0||elapsed>=24*hourMs+60000||elapsed%hourMs>=60000)return null;
    const hour=Math.floor(elapsed/hourMs);
    return {slot:hour,strikes:hour%12||12};
  }
  function clock(state,time,canPlay,play){
    if(!canPlay||!has(state,'clock'))return false;
    const cue=chimeCue(time);
    if(!cue||state.w26.chimeSlot===cue.slot)return false;
    state.w26.chimeSlot=cue.slot;
    play('w26chime',cue.strikes);
    return true;
  }
  function positions(state){
    if(!active())return {};
    const w=world(state);
    return {husky:has(state,'husky')?w.husky:null,yeti:has(state,'yeti')?w.yeti:null,
      pen:has(state,'penguin')?w.penguin:null,ded:has(state,'ded')?w.ded:null};
  }
  return {active,has,placement,setPlaced,iceMachinePlaced,garland,frost,drawSign,staffUniform,pose,tick,indoors,windowObjects,cat,tap,chimeCue,clock,positions,hallObstacles,
    thumbnail:key=>thumbnails[key]?root+thumbnails[key]+'.png?v=3':null,
    isTemporary:key=>temporary.has(key)};
})();
