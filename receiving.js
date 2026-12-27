// Orders stay in S.orders while in the yard. Only the remaining quantity reserves
// space. A crate's number fixes its pallet and position across reloads.
window.BrewCrewDock=(()=>{
  'use strict';
  const SIZE=12;
  const pending=()=>S.orders.reduce((n,o)=>n+(o.crates?.length||0),0);
  let postponed=null;

  function arrive(o){
    if(o.crates)return;
    if(!pending()){S.dockSize=0;postponed=null;}
    o.crates=[];
    const pack=STOCK[o.k].pack;
    for(let q=o.q;q>0;q-=pack)o.crates.push({id:S.dockSize++,q:Math.min(pack,q)});
  }

  function receive(o,crate){
    if(!S.orders.includes(o)||!o.crates.includes(crate))return 'Ящик уже принят';
    const k=o.k;
    if(stockQty(k)+crate.q>stockCap(k)+.000001)return 'На складе нет места. Ящик подождёт в фургоне';
    // Commit both halves of the transfer in the same save. No rewards, payments
    // or inventory mutations are tied to a pointer move or an animation callback.
    const orders=S.orders,size=S.dockSize,qty=o.q,boxes=o.crates;
    const stock=Array.isArray(S.stock[k])?S.stock[k].slice():S.stock[k];
    try{
      o.crates=boxes.filter(c=>c!==crate);
      o.q-=crate.q;
      if(!o.crates.length)S.orders=orders.filter(x=>x!==o);
      if(!pending())delete S.dockSize;
      putStock(k,crate.q);
      if(save())return null;
    }catch(e){console.warn('Cannot save unloading progress',e);}
    S.orders=orders;S.dockSize=size;o.q=qty;o.crates=boxes;S.stock[k]=stock;
    return 'Не удалось сохранить. Ящик остался на палете';
  }

  function open(){
    if(!S||!pending()||modals.length||document.hidden||HOOK.quiet)return;
    postponed=S;
    queueModal({kind:'unload',owner:S});
    sfx('door');
  }
  function stockButton(panel){
    const n=pending();
    if(!n)return;
    const b=el('<button class="btn dock-continue"></button>');
    b.textContent='Разгрузить поставку · '+(S.dockSize-n)+' из '+S.dockSize;
    b.onclick=open;panel.append(b);
  }
  function refresh(tools){
    const count=pending();
    let btn=tools.querySelector('#u9delivery');
    if(!count){btn?.remove();return;}
    if(!btn){
      btn=el('<button id="u9delivery" class="u9t needs-attention"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 17V5h12v12H8m-4 0H2m12-9h4l4 5v4h-2m-4 0h-2"/><circle cx="6" cy="17" r="2"/><circle cx="18" cy="17" r="2"/></svg><i></i></button>');
      btn.onclick=open;tools.prepend(btn);
    }
    const label='Разгрузить поставку · осталось '+count;
    btn.title=label;btn.setAttribute('aria-label',label);
    const badge=btn.querySelector('i');
    if(badge.textContent!==String(count))badge.textContent=count;
    if(postponed!==S&&!modals.length&&(!sheet||(sheet==='hall'&&hallTab==='stock'))&&
      !window.BrewCrewFreeze?.blocked()&&(!window.BrewCrewSaves?.active||BrewCrewSaves.canWrite()))open();
  }
  const icons={
    beans:'<g fill="#60301a" stroke="#48200e" stroke-width=".7" transform="rotate(32 13 17)"><ellipse cx="10.8" cy="17.4" rx="2" ry="3"/><ellipse cx="15.1" cy="16.1" rx="2" ry="3"/><path stroke="#cd8953" d="M10.8 15q-1.1 1.1 0 2.4t0 2.3M15 13.6q-1 1.6 0 2.4t0 2.4"/></g>',
    milk:'<path d="M10 14l1-2h4l1 2v7h-6z" fill="#5b9dc6" stroke="#264b69" stroke-width=".75"/><path d="M10.4 14h5.2v1h-5.2z M13 15.8q-3.6 4 0 4 3.6 0 0-4" fill="#fff"/>',
    cups:'<path d="M9 13h8v1h-8z M10 14h6l-1 7h-4z" fill="#fff" stroke="#512a19" stroke-width=".9"/><path d="M10 15.5h6l-.5 3h-5z" fill="#82462c"/>',
    tea:'<path fill="#397139" d="M9 20Q7 13 17 12Q19 21 9 20"/><path stroke="#d8e39b" d="M9 20l6-6"/>',
    syrup:'<path fill="#b73648" d="M12 12h2v3l2 2v4h-6v-4l2-2z"/><path stroke="#632615" d="M11 12h4m-4 6h4"/>',
    desserts:'<path fill="#a45839" d="M9 16l6-3 2 3v4H9z"/><path stroke="#ffe2c5" d="M9 18h8"/><circle cx="14" cy="13" r="1.3" fill="#c22b3b"/>',
    matcha:'<path fill="#3f683c" d="M8 15h10q-5 12-10 0"/><ellipse cx="13" cy="15" rx="5" ry="1.4" fill="#94bb37"/>',
    sandwiches:'<path fill="#e59932" stroke="#965421" d="M8 17l7-5 3 5v3H8z"/><path stroke="#558b31" stroke-width="1.4" d="M8 18h10"/>',
    pastry:'<path fill="#d58a29" stroke="#9a5126" d="M8 19q4-12 10 0l-4-2-1 1-2-1z"/>',
    food:'<path fill="#e87428" d="M8 21l5-9 4 4z"/><path stroke="#478338" stroke-width="1.6" d="M15 15l2-3m-2 3 3-1"/>',
    hoz:'<path fill="#579998" d="M12 14h3l2 7H9z"/><path stroke="#306d79" stroke-width="1.5" d="M10 12h5v2"/>'
  };
  function art(k,id){
    const paper=['#d88b46','#c27b40','#df9651','#d88c4c'][id%4];
    return '<svg class="dock-carton" viewBox="0 0 60 60" aria-hidden="true">'+
      '<g stroke="#582a11" stroke-width="1.25" stroke-linejoin="round">'+
      '<path d="M50 14l9-10v44l-9 10" fill="#955327"/>'+
      '<path d="M1 14L10 4h49l-9 10z" fill="#f4b869"/>'+
      '<path d="M1 14h49v44H1z" fill="'+paper+'"/></g>'+
      '<path fill="#8a481f" opacity=".5" d="M2 53h47v4H2zM47 15h2v39h-2z"/>'+
      '<path fill="#f6b96f" d="M2 15h46v2H2zM2 17h2v35H2z"/>'+
      '<path fill="#ffe0a1" d="M29 5h8l-9 9v8h-8v-8z"/><path fill="#c48245" d="M20 15h8v2h-8z"/>'+
      '<path fill="#7b411c" d="M5 49h7v1H5zM5 51h5v1H5zM39 18h7v1h-7z"/>'+
      '<g transform="translate(0 3) scale(2)"><rect x="6.5" y="11" width="13" height="12" rx="1" fill="#fff0cd" stroke="#925229" stroke-width=".6"/>'+icons[k]+'</g></svg>';
  }
  const words={
    start:['Только не по одному зерну, ладно?','Куда ставить? А, вон туда…','Давай, я уже на аварийке.'],
    waiting:['Долго ещё ждать, ну?!','Ты коробку несёшь или знакомишься с ней?','Мне тут до пенсии стоять?'],
    angry:['Да ёб твою мать, ты не один тут нахуй!','Давай уже быстрее, блядь! У меня ещё семь точек!','Ты там уснул, что ли?! Я уже к фургону примёрз!'],
    speed:['О, зашевелились!','Вот так бы сразу, блин.','Осторожно, бля! Оно денег стоит!'],
    more:['Ещё палета. Не смотри так, сам заказал.','Ну и кто тут столько всего нахерачил?'],
    last:['Последний! Не вздумай сейчас на перекур.','Ещё один, и я сваливаю.'],
    done:['Ну наконец-то, блять!']
  };
  const face=`<svg class="dock-face" viewBox="0 0 1024 1536" shape-rendering="crispEdges" aria-hidden="true">
<g fill="#ffc699">
<path d="M176 1135h15v3h-15zM201 1134h9v4h-9z" fill="#ec9463"/>
<path d="M187 1165h19v6h-19z"/>
</g>
<g fill="#542715" class="f0">
<path d="M174 1134h10v1h7v3h-10v-1h-7z M200 1135h10v3h-10z"/>
<path d="M187 1169h3v-2h13v3h-16z" fill="#9e4229"/>
</g>
<g class="f1" fill="#452013">
<path d="M172 1132h6v2h7v2h7v4h-8v-2h-7v-2h-5z M200 1137h4v-2h5v-2h3v4h-3v2h-5v1h-4z"/>
<path d="M174 1141h17v4h-17z M204 1141h10v4h-10z"/>
<path d="M185 1172v-4h4v-2h3v-2h8v2h4v2h2v4h-4v-2h-4v-2h-7v2h-3v2z" fill="#8a3924"/>
</g>
<g class="f2">
<path fill="#ef9465" d="M172 1134h18v7h-18zM202 1134h9v6h-9z"/>
<path fill="#ffbc8d" d="M172 1138h20v8h-20z M202 1137h13v8h-13z"/><path fill="#30180f" d="M170 1133h6v2h5v2h5v2h4v2h4v6h-7v-2h-5v-2h-6v-2h-6z M200 1141h4v-3h4v-3h4v-2h2v7h-3v3h-4v3h-7z"/>
<path fill="#f18662" opacity=".73" d="M169 1157h14v5h-14zM205 1157h10v5h-10z"/>
<path fill="#782919" d="M185 1167h3v-3h14v2h4v8h-21z"/>
<path fill="#fff2ce" d="M189 1167h13v2h-13z"/>
<path fill="#d6674c" d="M190 1171h10v2h-10z"/>
<g class="spark" stroke="#812616" stroke-width="15" fill="none">
<path id="dock-anger" d="M216 1031v15h-15m31-15v15h15m-46 16h15v15m31-15h-15v15"/>
<use href="#dock-anger" stroke-width="8" stroke="#ff6643"/>
</g>
</g>
</svg>`;


  function render(box,m){
    box.classList.add('bc-receiving');
    box.setAttribute('aria-label','Приёмка поставки');
    box.innerHTML=`<div class="dock-head"><strong>Приёмка поставки</strong><button type="button" class="dock-later">Позже</button></div>
      <div class="dock-line"><span></span></div>
      <div class="dock-row"><span></span><b></b></div>
      <div class="dock-yard" data-mood="0">
        ${face}
        <button type="button" class="dock-door" aria-label="Перенести на склад"></button>
        <svg class="dock-guide" viewBox="0 0 200 300" fill="none" stroke="#ffefab" stroke-width="2.7" stroke-linecap="round" stroke-linejoin="round"><path d="M106 161 Q145 150 146 122" stroke-dasharray="3 5"/><path d="M139 128 L146 120 152 128"/></svg>
        <div class="dock-voice" aria-live="polite" hidden></div>
      </div><div class="dock-tip" role="status"></div>`;
    const find=cls=>box.querySelector('.dock-'+cls);
    const yard=find('yard'),door=find('door'),voice=find('voice'),tip=find('tip');
    let drag=null,selected=null,lastCount=-1,spoken=0,idle=0,lastDrop=0,alarm=0,hide,autoClose;
    const current=()=>S===m.owner&&modals[0]===m;
    const big=()=>S.dockSize>=10;
    function say(topic){
      clearTimeout(hide);
      voice.textContent=pickLine(words[topic],'driver:'+topic);
      yard.dataset.mood=topic==='angry'?'2':topic==='waiting'||topic==='more'?'1':'0';
      voice.hidden=false;spoken=performance.now();
      hide=setTimeout(()=>{
        voice.hidden=true;
        if(yard.dataset.mood==='2')yard.dataset.mood='1';
      },3400);
    }
    function select(b){
      selected?.classList.remove('selected');selected=b;
      b?.classList.add('selected');
      tip.textContent=b?STOCK[b.order.k].n+' · нажми на дверь склада':'Перетащи верхний ящик на склад';
    }
    function draw(){
      select(null);
      const list=[];
      for(const order of S.orders){
        for(const crate of order.crates||[])list.push({order,crate});
      }
      if(!list.length)return;
      const first=Math.min(...list.map(item=>item.crate.id));
      const pallet=Math.floor(first/SIZE),total=S.dockSize,done=total-list.length;
      lastCount=list.length;
      find('row span').textContent='Палета '+(pallet+1)+' из '+Math.ceil(total/SIZE);
      find('row b').textContent='Принято '+done+' из '+total;
      find('line span').style.width=(done/total*100)+'%';
      find('guide').style.display=done?'none':'';
      for(const b of yard.querySelectorAll('.dock-box'))b.remove();
      // Only the exposed top of each column is movable. Neighbouring cartons
      // share an edge and each upper front sits flush on the one below.
      const cols=[[],[],[],[]];
      for(const item of list){
        const i=item.crate.id-pallet*SIZE;
        if(i>=0&&i<SIZE)cols[[1,2,0,3][i%4]].push(item);
      }
      cols.forEach((col,x)=>{
        col.sort((a,b)=>a.crate.id-b.crate.id);
        col.forEach(({order,crate},y)=>{
          const top=y===col.length-1;
          const b=document.createElement(top?'button':'div');
          b.className='dock-box';
          b.style.left=(31.15+x*15.2)+'%';
          b.style.bottom=(11.65+y*8.8)+'%';
          b.style.zIndex=String(16-x*3+y);
          b.innerHTML=art(order.k,crate.id);
          if(top){
            b.type='button';b.order=order;b.crate=crate;
            b.setAttribute('aria-label',STOCK[order.k].n+' · '+STOCK[order.k].show(crate.q));
            b.onpointerdown=grab;
            b.onclick=e=>{if(!e.detail)select(b)};
          }else{
            b.setAttribute('aria-hidden','true');
            b.onpointerdown=()=>{if(!drag)tip.textContent='Сначала сними верхний ящик';};
          }
          yard.append(b);
        });
      });
    }
    function finish(){
      if(!current())return;
      clearInterval(reminders);clearTimeout(hide);clearTimeout(autoClose);
      closeModal();
      if(sheet==='hall'&&hallTab==='stock')renderSheet();
      const tools=document.getElementById('u9tools');
      if(tools)refresh(tools);
      saveCloud();
    }
    function accept(b){
      if(!current()||!b||!b.isConnected||drag)return;
      const total=S.dockSize;
      const error=receive(b.order,b.crate);
      if(error){draw();tip.textContent=error;return;}
      structDirty=true;
      sfx('crate');
      const left=pending();
      if(!left){
        // The stock is already saved. Only the driver's goodbye is pending.
        clearInterval(reminders);
        postponed=null;
        select(null);
        b.remove();
        door.hidden=true;
        find('guide').remove();
        find('row b').textContent='Принято '+total+' из '+total;
        find('line span').style.width='100%';
        find('later').textContent='Готово';
        tip.textContent='Поставка принята';
        say('done');
        autoClose=setTimeout(finish,2400);
        return;
      }
      draw();
      const n=el('<span class="dock-plus"></span>');
      n.textContent='+ '+STOCK[b.order.k].n;yard.append(n);setTimeout(()=>n.remove(),850);
      const now=performance.now();
      if(left===1&&big())say('last');
      else if((S.dockSize-left)%SIZE===0)say('more');
      else if(big()&&now-spoken>5500)say(now-lastDrop<1500?'speed':'waiting');
      lastDrop=idle=now;alarm=0;
    }
    function inside(e){
      const r=door.getBoundingClientRect();
      return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom+10;
    }
    function grab(e){
      if(!current()||drag||e.button!==0)return;
      e.preventDefault();select(null);
      drag={id:e.pointerId,b:e.currentTarget,x:e.clientX,y:e.clientY};
      yard.setPointerCapture(e.pointerId);
    }
    yard.onpointermove=e=>{
      if(!drag||e.pointerId!==drag.id)return;
      if(!drag.moved&&Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<5)return;
      drag.moved=true;
      const r=yard.getBoundingClientRect(),b=drag.b;
      b.classList.add('held');b.style.bottom='auto';
      b.style.top=e.clientY-r.top+'px';b.style.left=e.clientX-r.left+'px';
      door.classList.toggle('over',inside(e));
    };
    function cancel(){
      if(!drag)return;
      drag=null;door.classList.remove('over');
      if(current())draw();
    }
    yard.onlostpointercapture=yard.onpointercancel=e=>{if(drag?.id===e.pointerId)cancel()};
    yard.onpointerup=e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const {moved,b}=drag;drag=null;door.classList.remove('over');
      if(!moved){select(b);return;}
      if(inside(e))accept(b);else draw();
    };
    door.onclick=()=>accept(selected);
    find('later').onclick=finish;
    draw();idle=performance.now();
    if(big())say('start');
    const reminders=setInterval(()=>{
      if(!box.isConnected||!current()){clearInterval(reminders);clearTimeout(hide);return;}
      const now=performance.now();
      if(document.hidden||HOOK.quiet){cancel();idle=now;return;}
      if(!drag&&pending()!==lastCount)draw();
      if(!big()||now-spoken<4500)return;
      if(now-idle>12000&&alarm<2){say('angry');alarm=2;}
      else if(now-idle>5300&&!alarm){say('waiting');alarm=1;}
    },350);
  }
  return {arrive,refresh,stockButton,render};
})();
