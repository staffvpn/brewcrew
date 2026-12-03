window.BrewCrewWinterLiving = (() => {
  const starts = Date.parse('2026-12-05T00:00:00+03:00');
  const ends = Date.parse('2027-02-01T00:00:00+03:00');
  const chimeDay = Date.parse('2026-12-31T00:00:00+03:00');
  const hourMs = 3600000;
  const temporary = new Set(['penguin','yeti','cat','deer','tree','husky','ded']);
  const retired = new Set(['birds','tv','mand','snowman','sculpt','uniform','doodles','radiator','icicles']);
  const thumbnails = {penguin:'penguin-thumb',yeti:'yeti-thumb',cat:'cat-thumb',deer:'deer-thumb',
    tree:'tree',frost:'frost',frostDeep:'frost',wgarland:'garland',sglobe:'globe',fireplace:'fireplace',icemachine:'ice-machine',samovar:'samovar',sled:'sled',music:'gramophone',aurora:'aurora',candles:'candles',husky:'husky-thumb',ded:'ded-thumb',clock:'clock-thumb'};
  const root = 'img/w26/living/';
  const atlases = Object.create(null);
  const motionPreference = window.matchMedia('(prefers-reduced-motion: reduce)');
  let cafe, actors;

  function active(now=Date.now(),preview=!!window.BrewCrewLab){
    return now<ends && (preview||now>=starts);
  }
  function has(state,key){
    return !retired.has(key) && !!state?.w26?.own?.[key] && (!temporary.has(key)||active());
  }
  function world(state){
    if(cafe!==state){
      cafe=state;
      actors={husky:{greet:0,cooldown:0,seen:new WeakSet()}, penguin:{wait:2,leg:0,dist:0},
        yeti:{wait:2,leg:0,dist:0}, ded:{time:0,smoke:0,next:24}, tree:{fall:0,seen:new WeakSet()}};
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
  function traverse(actor,path,dt,speed,rest){
    if(actor.x==null){[actor.x,actor.y]=path[0];actor.leg=1;}
    if(actor.wait>0){actor.wait-=dt;actor.moving=false;return;}
    const [x,y]=path[actor.leg%path.length],dx=x-actor.x,dy=y-actor.y;
    const d=Math.hypot(dx,dy),step=Math.min(d,speed*dt);
    if(d>.5)actor.direction=(Math.round(Math.atan2(dx,dy)*4/Math.PI)+8)%8;
    actor.moving=step>.01;
    if(step>0){actor.x+=dx*step/d;actor.y+=dy*step/d;actor.dist+=step;}
    if(step===d){
      actor.leg=(actor.leg+1)%path.length;
      actor.wait=rest(actor.leg);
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
    if(has(state,'penguin')){
      const x=layout.width-20,door=Math.min(layout.height-21,layout.doorY-6);
      const aisle=Math.min(door-22,344);
      traverse(w.penguin,[[x,door],[x-2,aisle],[x-12,layout.queueY+16],[layout.queueX-45,layout.queueY+16],
        [x-12,layout.queueY+16],[x-2,aisle]],dt,37,leg=>leg===0?2:leg===1?25:leg===4?2:0);
    }
    if(has(state,'yeti')){
      const y=Math.min(layout.height-55,398);
      traverse(w.yeti,[[132,layout.queueY+23],[132,y],[157,y],[157,layout.queueY+24]],dt,30,()=>1.1);
    }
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
  function indoors(ctx,state,r,layout,items,now){
    const w=world(state);
    const props=[
      ['samovar','samovar',147,102,24,34],
      ['music','gramophone',48,53,28,30],
      ['sglobe','globe',85,53,22,25],
      ['sled','sled',layout.width-43,layout.height-52,49,32],
      ['fireplace','fireplace',layout.width-28,263,51,55],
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
      const {x,y}=treeSpot(layout);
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
      items.push({y:y.y,f:()=>drawWalker(ctx,'yeti',y,83,82,7,4.2)});
    }
    if(layout.open&&has(state,'ded')){
      const d=w.ded;
      d.x=Math.round(layout.width*.23);d.y=layout.height-58;
      items.push({y:d.y-9,f:()=>{
        shadow(ctx,d.x-18,d.y,19);
        pose(ctx,'ded-chair',d.x+3,d.y+3,35,41);
        const smoking=d.smoke>0;
        const frame=smoking?Math.floor((12-d.smoke)*5):Math.min(8,Math.floor((d.time%10)*5));
        pose(ctx,smoking?'ded-smoke':'ded-tea',d.x,d.y,57,58,
          {count:9,frame:smoking?frame:frame===8?0:frame,flip:true,animated:true});
        pose(ctx,'ded-table',d.x-24,d.y+5,48,29);
      }});
    }
  }
  function drawWalker(ctx,name,p,width,height,count,stride){
    shadow(ctx,p.x,p.y,name==='yeti'?17:8);
    pose(ctx,name,p.x,p.y,width,height,{count,rows:8,row:p.direction||0,frame:p.moving?Math.floor(p.dist/stride):0,animated:true});
  }
  function drawTree(ctx,state,x,y,fall,now){
    const o=state.w26.own;
    shadow(ctx,x,y,18);
    pose(ctx,'tree',x,y,90,111);
    if(o.garland||o.lights||o.music){
      const step=motionPreference.matches?0:Math.floor(now*6);
      for(const [row,span] of [[-.73,16],[-.61,28],[-.49,36],[-.37,47]]){
        for(let i=0;i<6;i++){
          const a=i/5;
          pose(ctx,'bulbs',x+(a-.5)*span,y+row*108+Math.sin(a*Math.PI)*3,4,6,
            {count:5,frame:o.lights||o.music?(i+step)%5:1,alpha:(i+step)%3===0?1:.64});
        }
      }
    }
    if(o.balls)[[-10,-49],[4,-72],[14,-56],[-17,-36],[18,-38]].forEach(([dx,dy],i)=>{
      pose(ctx,'balls',x+dx,y+dy,7,10,{count:3,frame:i%3});
    });
    if(o.cuptoys)[[1,-65],[-9,-46],[9,-34]].forEach(([dx,dy],i)=>{
      pose(ctx,'ornaments',x+dx,y+dy,10,13,{count:3,frame:i});
    });
    if(o.bean||o.star)pose(ctx,o.bean?'bean':'star',x,y-106,16,19);
    if(o.gifts){
      const opened=o.gifts&&state.w26.giftDay===new Date(Date.now()+3*hourMs).toISOString().slice(0,10);
      pose(ctx,opened?'gifts-open':'gifts',x-24,y-1,33,24);
    }
    if(fall>0&&!motionPreference.matches)pose(ctx,'needles',x-16,y-20*fall,16,15,{alpha:Math.min(1,fall*2)});
  }
  function windowObjects(ctx,state,geo,now){
    if(!active()||!state||state.active!=='main')return;
    const {ox,oy,ow,oh}=geo;
    if(has(state,'aurora')&&state.gm>=18*60){
      const sky=image('aurora');
      if(sky)ctx.drawImage(sky,ox,oy,ow,oh);
    }
    if(has(state,'frost')||has(state,'frostDeep'))frost(ctx,ox,oy,ow,oh,has(state,'frostDeep')?.84:.68);
    if(has(state,'deer')){
      ctx.save();ctx.beginPath();ctx.rect(ox,oy,ow,oh);ctx.clip();
      pose(ctx,'deer',ox+ow*.63,oy+oh*.92,ow*.91,oh*.72,{count:7,frame:Math.floor(now*3),animated:true});
      ctx.restore();
    }
  }
  function frost(ctx,x,y,w,h,alpha=.72){
    const art=image('frost');
    if(!art)return;
    ctx.save();ctx.globalAlpha*=alpha;ctx.drawImage(art,x,y,w,h);ctx.restore();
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
  function cat(ctx,state,geo){
    if(!active()||!state||state.active!=='main'||!has(state,'cat'))return;
    pose(ctx,'cat',geo.ox+geo.ow*.51,geo.oy+geo.oh+1,23,14,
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
    if(g&&has(state,'cat')&&Math.abs(x-(g.ox+g.ow*.51))<20&&y>g.oy+g.oh-15&&y<g.oy+g.oh+4){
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
  return {active,has,garland,frost,pose,tick,indoors,windowObjects,cat,tap,chimeCue,clock,positions,
    thumbnail:key=>thumbnails[key]?root+thumbnails[key]+'.png?v=3':null,
    isTemporary:key=>temporary.has(key)};
})();
