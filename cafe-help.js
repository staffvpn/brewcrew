// Receipts arrive in start order. Opposite directions can finish out of order.
const CafeHelp=(()=>{
  let next=0,owner=null,offset=0,polling=false,sending=false,guest=null,refreshAt=0;
  let writing=false,retry=0;
  const now=()=>CafeHelp.simulationTime||Date.now()+offset;
  const live=item=>item&&item.start<=now()&&now()<item.end;
  function away(s){
    const visit=S?.cafeHelp?.out;
    return !!(visit&&visit.sid===s.id&&live(visit));
  }
  function makeHelper(v){
    // Temporary staff can work tickets but never join payroll, training or saves.
    return {id:'helper_'+v.key,visit:v.key,isHelper:true,name:v.name,sex:v.sex,spr:v.spr,
        role:'Бариста',room:'main',today:'sub',lvl:v.level,rank:0,mood:90,fatigue:0,pat:100,
        quirk:'none',shifts:0,off:[],faults:[],subPay:0};
  }
  function withGuest(crew,id){
    const v=S.cafeHelp?.incoming;
    if(id!=='main'||!live(v)||!v.orders)return crew;
    if(guest?.visit!==v.key)guest=makeHelper(v);
    return crew.concat(guest);
  }
  function preview(view,vk){
    const v=S.cafeHelp?.out;
    const key=live(v)&&v.vk===vk?v.key:null;
    if((view.helpKey||null)===key)return;
    view.helpKey=key;
    view.originalOpen??=view.state.isOpen;
    view.interactive=!!(key&&v.check);
    view.state.isOpen=view.interactive||view.originalOpen;
    view.spawn=view.serial=0;
    view.state.staff=view.state.staff.filter(s=>!s.isHelper);
    if(key)view.state.staff.push(makeHelper(v));
    view.rt=null;
  }
  function eligible(){
    if(!isWorking())return [];
    return S.staff.filter(s=>s.role==='Бариста'&&!s.isYou&&s.today==='work'&&
      !s.distract&&!s.away&&staffPresent(s,s.room,Date.now(),absNow()));
  }
  function receipt(v){
    if(!v.orders)return 'Смена в «'+v.cafe+'» закончилась без заказов. Бариста снова у тебя.';
    const money=n=>fmtR(n).replaceAll(' ','\u00a0');
    const who=v.out?'Бариста '+v.name+' на выезде в «'+v.cafe+'»':'Бариста '+v.name+' из «'+v.cafe+'» помог'+(v.sex==='f'?'ла':'')+' с запарой';
    return who+'. Заказов навынос — '+v.orders+' на '+money(v.gross)+'. '+
      (v.out?'Твои 15% — '+money(v.fee):'За помощь — '+money(v.fee)+'. В кассу +'+money(v.gross-v.fee))+'.';
  }
  function history(panel){
    const card=el('<section class="help-log" hidden></section>');
    panel.append(card);
    drawHistory(card);
  }
  function drawHistory(card){
    const data=S.cafeHelp;
    const runs=[data?.out,data?.incoming].filter(v=>live(v)&&(v.out||v.orders));
    const log=data?.log||[];
    card.hidden=!runs.length&&!log.length;
    const opened=card.querySelector('details')?.open;
    card.replaceChildren();
    for(const v of runs){
      const line=el('<div class="help-active"></div>');
      line.textContent=(v.out?v.name+' помогает в «'+v.cafe+'»':v.name+' из «'+v.cafe+'» помогает тебе')+
        ' · ещё '+Math.ceil((v.end-now())/60000)+' мин';
      if(v.out&&v.check){
        const resume=el('<button class="btn ghost help-resume">Продолжить</button>');
        resume.onclick=()=>openView34(v.vk,v.cafe);
        line.append(resume);
      }
      card.append(line);
    }
    if(log.length){
      const details=el('<details><summary>Помощь за стойкой</summary></details>');
      details.open=!!opened;
      for(const r of log){
        const p=el('<p></p>');
        p.textContent=new Date(r.end).toLocaleString('ru-RU',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'})+' · '+receipt(r);
        details.append(p);
      }
      card.append(details);
    }
  }
  function cursor(){
    return S.cafeHelp?.after||String(Math.max(0,S.created-1))+'o';
  }
  function apply(r){
    if(!r?.ok||!Array.isArray(r.items)||!Number.isFinite(r.now))return;
    offset=r.now-Date.now();
    next=Date.now()+(r.items.length===32?1000:45000);
    const finished=[];
    let changed=false,held=false;
    for(const v of r.items){
      if(v.key<=cursor())continue;
      const data=S.cafeHelp??={log:[]},side=v.out?'out':'incoming';
      if(v.end>r.now){
        next=Math.min(next,Date.now()+v.end-r.now+200);
        held=true;
        const prior=data[side];
        if(prior?.key===v.key){
          if(prior.orders>=v.orders)continue;
          Object.assign(prior,v);
        }else data[side]=v;
        if(!v.out&&v.orders&&!(prior?.key===v.key&&prior.notified)){
          data[side].notified=true;
          toast(v.name+' из «'+v.cafe+'» помогает за стойкой');
        }
      }else{
        const paid=data.settled?.[v.key];
        if(!held){
          data.after=v.key;
          if(paid)delete data.settled[v.key];
          changed=true;
        }else if(!paid)(data.settled??={})[v.key]=true;
        if(paid)continue;
        changed=true;
        if(data[side]?.key===v.key)delete data[side];
        if(!v.out&&!v.orders)continue;
        const amount=v.out?v.fee:v.gross-v.fee;
        if(amount)income(amount,'events',v.out?'15% за помощь в «'+v.cafe+'»':'Заказы навынос с бариста из «'+v.cafe+'»');
        data.log=[v,...data.log].slice(0,8);
        finished.push(v);
      }
      changed=true;
    }
    if(!changed)return;
    // Both money and the cursor go into the same snapshot. On failed writes
    // keep the in-memory cursor and retry the save, never the credit alone.
    if(save())saveCloud();
    else toast('Не удалось сохранить помощь. Повторим сохранение.');
    syncScene('main');structDirty=true;
    document.querySelectorAll('.help-log').forEach(drawHistory);
    if(finished.length){
      const title=finished.length>1?'Помощь за стойкой · '+finished.length:finished[0].out?'Смена завершена':'Вам помогли с запарой';
      queueModal({kind:'note',title,text:finished.slice(-3).map(receipt).join(' ')+(finished.length>3?' Подробности в «Гостях».':'')},true);
    }
  }
  const total=v=>Math.max(v.pending||0,v.orders);
  async function flush(){
    const v=S.cafeHelp?.out;
    if(writing||Date.now()<retry||!live(v)||!(v.pending>v.orders))return;
    const count=v.pending;
    writing=true;
    try{
      const r=await apiPost('/api/assist',{action:'orders',key:v.key,count});
      if(S.cafeHelp?.out!==v)return;
      if(!r?.ok){if(r?.now>=v.end)next=0;return;}
      v.orders=Math.max(v.orders,count);
      v.gross=v.check*v.orders;
      v.fee=Math.round(v.gross*.15);
      save();
    }catch{}finally{writing=false;retry=Date.now()+900;}
  }
  async function status(){
    const game=S;
    polling=true;
    next=Date.now()+45000;
    try{
      const result=await apiPost('/api/assist',{action:'status',after:cursor()});
      if(game===S&&!sending)apply(result);
    }catch{next=Date.now()+15000;}
    finally{polling=false;}
  }
  function tick(){
    if(!S||!tg?.initData||window.BrewCrewLab||document.hidden||HOOK.quiet||window.BrewCrewFreeze?.blocked())return;
    if(owner!==S){owner=S;next=0;offset=0;}
    const out=S.cafeHelp?.out;
    if(out&&out.pending>out.orders&&!writing)flush();
    if(Date.now()>=refreshAt){
      refreshAt=Date.now()+3000;
      if(S.cafeHelp?.out||S.cafeHelp?.incoming){
        document.querySelectorAll('.help-log').forEach(drawHistory);
      }
    }
    if(!polling&&!sending&&Date.now()>=next)status();
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)next=0;});
  const nextOrder=v=>Math.ceil((v.start+total(v)*4000-now())/1000);
  function serve(view,g,button){
    const v=S.cafeHelp?.out,r=view.rt;
    if(!live(v)||view.helpKey!==v.key||!r.guests.includes(g))return;
    if(g.phase===2){
      g.brew=Math.min(1,g.brew+.22);
      sfx('tap');
    }else if(g.phase===1&&g===r.queue[0]&&r.pickup.length<3&&nextOrder(v)<=0){
      g.phase=2;g.state='toPick';g.brew=0;g.wait=0;g.prog=0;
      r.queue.shift();r.pickup.push(g);
      v.pending=total(v)+1;
      save();flush();
      coinFeel(true,v.check);sfx('tap');
      const earned=el('<span class="help-float"></span>');
      earned.textContent='+'+v.check+' ₽';
      earned.style.left=button.style.left;earned.style.top=button.style.top;
      button.parentNode.append(earned);
      setTimeout(()=>earned.remove(),900);
    }else return;
    button.animate?.([{scale:'.9'},{scale:'1'}],{duration:150});
  }
  function paint(view,overlay,canvas){
    const section=overlay.querySelector('.help-visit');
    if(!section)return;
    const v=S.cafeHelp?.out;
    const active=live(v)&&view.helpKey===v.key;
    if(!active||!view.interactive){
      if(section.shift&&!active){
        overlay.classList.remove('help-playing');
        overlay.querySelectorAll('.help-target').forEach(b=>b.remove());
        const result=S.cafeHelp?.log.find(x=>x.key===section.shift);
        section.textContent=result?receipt(result):'Смена завершена. Сверяем заказы…';
        if(result)section.shift=null;
      }else if(active&&!view.interactive){
        section.shift=v.key;
        section.textContent=v.name+' помогает · ещё '+Math.ceil((v.end-now())/60000)+' мин';
      }
      return;
    }
    if(section.shift!==v.key){
      section.shift=v.key;
      overlay.classList.add('help-playing');
      section.innerHTML='<div class="help-active"><div class="help-stats"><b></b><span></span><strong></strong></div><div class="help-guide"></div></div>';
    }
    const stats=section.querySelector('.help-stats'),r=view.rt;
    const sec=Math.max(0,Math.ceil((v.end-now())/1000));
    stats.firstChild.textContent=Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
    stats.children[1].textContent='Заказов · '+v.orders;
    stats.lastChild.textContent='Твои 15% · '+v.fee+' ₽';
    const head=r.queue[0],wait=nextOrder(v),full=r.pickup.length>=3;
    section.querySelector('.help-guide').textContent=total(v)>v.orders?
      (writing?'Сохраняем заказ…':'Ждём связи. Не выходи до подтверждения.'):
      full?'Выдача занята. Тапай по гостям с чашкой.':
      head?.phase===1&&wait<=0?'Тапни по гостю у кассы · '+v.check+' ₽':
      r.pickup.length?'Тапай по гостю, чтобы ускорить напиток.':'Ждём следующего гостя…';
    const picture=canvas.parentElement,box=picture.getBoundingClientRect(),rect=canvas.getBoundingClientRect();
    const scale=Math.min(rect.width/view.w,rect.height/view.h);
    const x=rect.left-box.left+(rect.width-view.w*scale)/2,y=rect.top-box.top+(rect.height-view.h*scale)/2;
    for(const b of picture.querySelectorAll('.help-target')){
      if(!r.guests.includes(b.person)||b.person.phase>2)b.remove();
    }
    for(const g of r.guests){
      const counter=g===head&&g.phase===1;
      if(!counter&&g.phase!==2)continue;
      let b=g.hitButton;
      if(!b){
        b=el('<button type="button" class="help-target"><span></span></button>');
        g.hitButton=b;b.person=g;
        b.onclick=()=>serve(view,g,b);
        picture.append(b);
      }
      b.classList.toggle('help-counter',counter);
      b.disabled=counter&&(full||wait>0);
      if(b.counter!==counter){
        b.counter=counter;
        b.setAttribute('aria-label',counter?'Принять заказ':'Ускорить напиток');
      }
      const label=counter?(full?'…':wait>0?wait+' с':'Заказ'):'';
      if(b.firstChild.textContent!==label)b.firstChild.textContent=label;
      b.style.left=(x+g.x*scale)+'px';
      b.style.top=(y+(g.y-g.h/2)*scale)+'px';
      b.style.width=Math.max(40,34*scale)+'px';
      b.style.height=Math.max(44,g.h*scale)+'px';
      b.style.setProperty('--brew',Math.round(100*(g.brew||0))+'%');
    }
  }
  function visit(overlay,vk,view,canvas){
    const section=el('<div class="help-visit"><button class="btn help-open">Помочь за стойкой · 15%</button></div>');
    overlay.querySelector('footer').before(section);
    const open=section.firstChild;
    canvas.onclick=e=>{
      if(view.helpKey||!open.isConnected||!view.rt)return;
      const box=canvas.getBoundingClientRect();
      const scale=Math.min(box.width/view.w,box.height/view.h);
      const x=(e.clientX-box.left-box.width/2)/scale+view.w/2;
      const y=(e.clientY-box.top-box.height/2)/scale+view.h/2;
      if(view.rt.guests.some(g=>Math.abs(g.x-x)<=20&&y>=g.y-g.h&&y<=g.y+5))open.click();
    };
    open.onclick=()=>{
      const panel=el('<section class="help-pick"><div class="help-title">Помочь за стойкой</div><p>Тапай по гостям у кассы и на выдаче. Тебе 15% за принятые заказы, хозяину 85%, даже если он офлайн.</p><select aria-label="Выбрать бариста"></select><div class="help-length" role="group" aria-label="Длительность смены"></div><p>Бариста уйдёт из твоей смены. Время идёт и после выхода. Повторный выезд сюда через 24 часа.</p><p class="help-hint" role="status"></p><div class="help-actions"><button class="btn ghost">Назад</button><button class="btn help-send">Начать смену</button></div></section>');
      const pick=panel.querySelector('select'),hint=panel.querySelector('.help-hint');
      const send=panel.querySelector('.help-send'),cancel=panel.querySelector('.ghost');
      const list=eligible();
      const busy=live(S.cafeHelp?.out);
      for(const s of list)pick.add(new Option(s.name+' · ур. '+s.lvl,s.id));
      let minutes=5;
      const length=panel.querySelector('.help-length');
      for(const n of [1,3,5]){
        const btn=el('<button type="button">'+n+' мин</button>');
        length.append(btn);
        btn.setAttribute('aria-pressed',n===minutes);
        btn.onclick=()=>{
          if(sending)return;
          minutes=n;
          for(const b of length.children)b.setAttribute('aria-pressed',b===btn);
        };
      }
      length.hidden=pick.hidden=send.hidden=!!busy||!list.length;
      cancel.onclick=()=>section.replaceChildren(open);
      pick.onchange=()=>{
        const selected=list[pick.selectedIndex];
        const others=workingStaff(selected?.room||'main').filter(s=>s!==selected&&s.role==='Бариста'&&!s.isYou&&!s.distract);
        hint.textContent=busy?'Твой бариста уже на выезде.':!selected?'Нужен свободный наёмный бариста на смене.':
          others.length?'За стойкой '+(others.length===1?'остаётся ':'остаются ')+others.map(s=>s.name).join(', '):
          'Это последний бариста. Без него обслуживание замедлится.';
      };
      pick.onchange();
      send.onclick=async()=>{
        if(sending)return;
        const game=S,worker=list[pick.selectedIndex];
        if(!eligible().includes(worker)||live(S.cafeHelp?.out)){hint.textContent='Сотрудник уже недоступен. Выбери другого.';return;}
        sending=pick.disabled=send.disabled=cancel.disabled=true;
        hint.textContent='Сверяем смену…';
        try{
          if(!save())throw Error('Сначала нужно сохранить игру.');
          await window.BrewCrewSaves?.writeServer(snapshot(),true);
          if(game!==S||!overlay.isConnected||!eligible().includes(worker))return;
          const r=await apiPost('/api/assist',{action:'send',vk,minutes,sid:worker.id,after:cursor()});
          if(game!==S)return;
          if(!r?.ok||!r.items)throw Error(r?.error||'Сервер не подтвердил выезд.');
          apply(r);
        }catch(e){
          hint.textContent=e instanceof TypeError?'Нет связи. Проверим статус выезда.':e.message;
          next=0;
        }finally{sending=pick.disabled=send.disabled=cancel.disabled=false;}
      };
      section.replaceChildren(panel);
    };
  }
  return {tick,visit,preview,paint,history,away,withGuest,simulationTime:0};
})();
