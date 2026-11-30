/* PixelLab sprites and layered seasonal scene artwork. */
window.BrewCrewWinterArt = (() => {
  const root = 'img/winter-2026/';
  const images = new Map();
  const effects = ['#ffd588','#f4a1a6','#ace6fa','#c0edb1'];
  const ribbonTiers = [[.26,.45],[.37,.61],[.48,.75],[.60,.90]];
  const balls = [[-.28,.45],[.23,.43],[-.13,.32],[.12,.57],[-.36,.63],[.32,.65],[.05,.24]];
  const doodles = ['doodle-cup','doodle-cat','doodle-tree'];
  const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function src(name){ return root+name+'.png'; }
  function image(name){
    if(!images.has(name)){
      const img=new Image();
      img.src=src(name);
      images.set(name,img);
    }
    const img=images.get(name);
    return img.naturalWidth ? img : null;
  }
  function draw(ctx,name,x,y,w,h,alpha=1){
    const img=image(name);
    if(!img || w<=0 || h<=0) return false;
    ctx.save();
    ctx.imageSmoothingEnabled=false;
    ctx.globalAlpha*=alpha;
    ctx.drawImage(img,Math.round(x),Math.round(y),Math.round(w),Math.round(h));
    ctx.restore();
    return true;
  }
  function sprite(ctx,name,x,bottom,maxHeight,maxWidth=Infinity,flip=false,alpha=1){
    const img=image(name);
    if(!img) return false;
    const m=Math.min(maxHeight/img.naturalHeight,maxWidth/img.naturalWidth);
    const w=img.naturalWidth*m,h=img.naturalHeight*m;
    ctx.save();
    ctx.translate(Math.round(x),Math.round(bottom));
    if(flip) ctx.scale(-1,1);
    draw(ctx,name,-w/2,-h,w,h,alpha);
    ctx.restore();
    return true;
  }
  function shadow(ctx,x,y,w,opacity=.19){
    ctx.save();
    ctx.globalAlpha=opacity;
    ctx.fillStyle='#221d20';
    ctx.beginPath();
    ctx.ellipse(x,y,w,Math.max(2,w*.16),0,0,Math.PI*2);
    ctx.fill();
    ctx.restore();
  }
  function glow(ctx,x,y,color,size,alpha){
    ctx.save();
    ctx.globalAlpha=alpha;
    const fade=ctx.createRadialGradient(x,y,0,x,y,size);
    fade.addColorStop(0,color);
    fade.addColorStop(1,'transparent');
    ctx.fillStyle=fade;
    ctx.fillRect(x-size,y-size,size*2,size*2);
    ctx.restore();
  }
  function tree(ctx,x,bottom,owned,now,staffCount,opened){
    const img=image('tree');
    if(!img) return;
    const scale=Math.min(114/img.naturalHeight,78/img.naturalWidth);
    const h=img.naturalHeight*scale,w=img.naturalWidth*scale,top=bottom-h;
    const t=reducedMotion()?0:now;
    shadow(ctx,x,bottom+1,w*.36);
    draw(ctx,'tree',x-w/2,top,w,h);
    if(owned.garland || owned.lights || owned.music){
      ribbonTiers.forEach(([row,span],i)=>{
        const width=w*span,y=top+h*row;
        draw(ctx,'garland',x-width/2,y,width,6+i*.5,.84);
        if(!owned.lights && !owned.music) return;
        const beat=(Math.sin(t*7.5)+1)/2;
        for(let j=0;j<7;j++){
          const fraction=j/6, bx=x+width*(fraction-.5)*.91;
          const by=y+3+Math.sin(Math.PI*fraction)*3;
          const light=(j+i+Math.floor(t*6))%effects.length;
          const alpha=owned.music ? .38+.62*beat : .63+.35*Math.sin(t*4+j*.8)**2;
          glow(ctx,bx,by,effects[light],4,alpha*.38);
          sprite(ctx,'bulb',bx,by+2,4.7,4.7,false,alpha);
        }
      });
    }
    if(owned.tinsel){
      [[.33,.52],[.54,.77],[.65,.93]].forEach(([row,span])=>{
        const width=w*span;
        draw(ctx,'tinsel',x-width/2,top+h*row,width,5.6,.90);
      });
    }
    if(owned.balls) balls.forEach(([dx,row],i)=>sprite(ctx,'ball',x+dx*w,top+row*h,7+(i%3),9));
    if(owned.cuptoys){
      [[.11,.33],[-.21,.53],[.20,.64]].forEach(([dx,row])=>sprite(ctx,'cup-toy',x+dx*w,top+row*h,10,9));
    }
    if(owned.cattoy) sprite(ctx,'cat-toy',x-.18*w,top+.43*h,12,11);
    if(owned.figs){
      [[-.31,.6],[.25,.52],[-.09,.63],[.06,.72],[.16,.42]].slice(0,Math.max(1,staffCount))
        .forEach(([dx,row])=>sprite(ctx,'team-toy',x+dx*w,top+row*h,11,9));
    }
    if(owned.bean || owned.star){
      const topper=owned.bean?'bean':'star';
      glow(ctx,x,top+2,'#ffe09b',10,.16+.08*Math.sin(t*2)**2);
      sprite(ctx,topper,x,top+8,17,15);
    }
    if(owned.gifts){
      if(opened) sprite(ctx,'present-open',x-w*.38,bottom+4,22,28);
      else sprite(ctx,'presents',x-w*.30,bottom+3,25,48);
    }
  }
  function winterWindow(ctx,g,owned,showSnow,day,now){
    const {ox,oy,ow,oh}=g;
    if(ow<=0||oh<=0) return;
    const t=reducedMotion()?0:now;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ox,oy,ow,oh);
    ctx.clip();
    if(showSnow){
      for(let i=0;i<19;i++){
        const x=ox+((i*31+Math.sin(t*.9+i)*4+ow)%ow);
        const y=oy+((i*13+t*(6+i%6))%oh);
        sprite(ctx,'snowflake',x,y,i%3===0?3:1.8,3,false,.64+i%3*.10);
      }
    }
    if(owned.frost) draw(ctx,'frost',ox,oy,ow,oh,.87);
    if(owned.doodles) sprite(ctx,doodles[day%doodles.length],ox+ow*.5,oy+oh*.63,Math.min(29,oh*.50),ow*.72,false,.52);
    ctx.restore();
  }
  const rewards = {
    tree:'tree',garland:'garland',lights:'bulb',music:'bulb',tinsel:'tinsel',balls:'ball',
    cuptoys:'cup-toy',cattoy:'cat-toy',figs:'team-toy',bean:'bean',star:'star',gifts:'presents',
    icicles:'icicles',signIce:'ice-sign',signDrift:'snow-sign',signLamp:'sign-garland',signGarland:'sign-garland',
    frost:'frost',doodles:'doodle-cup',ded:'ded',snowman:'snowman',husky:'husky-sit',penguin:'penguin',
    yeti:'yeti',uniform:'uniform-f',valenki:'valenki',radiator:'radiator',cuppile:'cup-pile',mand:'mandarins',
    sculpt:'sculpture',globe:'globe',snowball:'snowflake',
  };
  function reward(rw){
    if(rw.w50) return 'badge-winter';
    if(rw.k==='w26') return rewards[rw.w]||null;
    if(rw.k!=='w26x') return null;
    if(rw.n===1 && rw.track==='p' && rw.x==='traffic') return 'sign-garland';
    if(rw.n===49 && rw.x==='mood') return 'clock';
    if(rw.x==='badge') return rw.track==='p'&&rw.n===38?'badge-deer':'badge-holiday';
    return {coal:'coal',staffhat:rw.n===10?'uniform-m':'beanie'}[rw.x]||null;
  }
  function badge(id){
    if(id==='w26x_p38') return 'badge-deer';
    if(id==='w26_winter') return 'badge-winter';
    if(id==='gemАлмаз_2026-12'||id==='goldown_2026-12') return 'badge-diamond';
    if(/^w26x_|^sz(?:15|30|50)_2026-12$/.test(id)) return 'badge-holiday';
    return null;
  }
  return {src,image,draw,sprite,shadow,glow,tree,winterWindow,reward,badge,reducedMotion};
})();
