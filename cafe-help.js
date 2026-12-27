// Server receipts are ordered by shift start. Every shift lasts five minutes,
// so completed receipts always precede active ones in the same inbox.
const CafeHelp=(()=>{
  let next=0,owner=null,offset=0,polling=false,sending=false,guest=null,refreshAt=0;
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
    if(id!=='main'||!live(v))return crew;
    if(guest?.visit!==v.key)guest=makeHelper(v);
    return crew.concat(guest);
  }
  function preview(view,vk){
    const v=S.cafeHelp?.out;
    const key=live(v)&&v.vk===vk?v.key:null;
    if((view.helpKey||null)===key)return;
    view.helpKey=key;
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
    const runs=[data?.out,data?.incoming].filter(live);
    const log=data?.log||[];
    card.hidden=!runs.length&&!log.length;
    const opened=card.querySelector('details')?.open;
    card.replaceChildren();
    for(const v of runs){
      const line=el('<div class="help-active"></div>');
      line.textContent=(v.out?v.name+' помогает в «'+v.cafe+'»':v.name+' из «'+v.cafe+'» помогает тебе')+
        ' · ещё '+Math.ceil((v.end-now())/60000)+' мин';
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
    let changed=false;
    for(const v of r.items){
      if(v.key<=cursor())continue;
      const data=S.cafeHelp??={log:[]},side=v.out?'out':'incoming';
      if(v.end>r.now){
        next=Math.min(next,Date.now()+v.end-r.now+200);
        if(data[side]?.key===v.key)continue;
        data[side]=v;
        if(!v.out)toast(v.name+' из «'+v.cafe+'» помогает за стойкой');
      }else{
        if(data[side]?.key===v.key)delete data[side];
        const amount=v.out?v.fee:v.gross-v.fee;
        income(amount,'events',v.out?'15% за помощь в «'+v.cafe+'»':'Заказы навынос с бариста из «'+v.cafe+'»');
        data.after=v.key;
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
      const title=finished.length>1?'Помощь за стойкой · '+finished.length:finished[0].out?'Бариста вернулся':'Вам помогли с запарой';
      queueModal({kind:'note',title,text:finished.slice(-3).map(receipt).join(' ')+(finished.length>3?' Подробности в «Гостях».':'')},true);
    }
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
    if(Date.now()>=refreshAt){
      refreshAt=Date.now()+3000;
      if(S.cafeHelp?.out||S.cafeHelp?.incoming){
        document.querySelectorAll('.help-log').forEach(drawHistory);
      }
    }
    if(!polling&&!sending&&Date.now()>=next)status();
  }
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)next=0;});
  function visit(overlay,vk,cafe){
    const section=el('<div class="help-visit"><button class="btn help-open">Помочь за стойкой · 15%</button></div>');
    overlay.querySelector('footer').before(section);
    const open=section.firstChild;
    function showActive(){
      const v=S.cafeHelp?.out;
      if(!live(v)||v.vk!==vk){section.replaceChildren(open);return;}
      const done=el('<div class="help-active"></div>');
      done.textContent=v.name+' помогает в «'+cafe+'» · ещё '+Math.ceil((v.end-now())/60000)+' мин';
      section.replaceChildren(done);
      setTimeout(()=>{if(section.isConnected)showActive();},Math.min(v.end-now()+100,15000));
    }
    showActive();
    open.onclick=()=>{
      const panel=el('<section class="help-pick"><div class="help-title">Кого отправить?</div><p>На 5 реальных минут бариста уйдёт из твоей смены. Тебе 15% от его заказов навынос, кофейне 85%. Работает и офлайн. В ту же кофейню можно вернуться через 24 часа.</p><select aria-label="Выбрать бариста"></select><p class="help-hint" role="status"></p><div class="help-actions"><button class="btn ghost">Назад</button><button class="btn help-send">Отправить</button></div></section>');
      const pick=panel.querySelector('select'),hint=panel.querySelector('.help-hint');
      const send=panel.querySelector('.help-send'),cancel=panel.querySelector('.ghost');
      const list=eligible();
      const busy=live(S.cafeHelp?.out);
      for(const s of list)pick.add(new Option(s.name+' · ур. '+s.lvl,s.id));
      pick.hidden=send.hidden=!!busy||!list.length;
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
          const r=await apiPost('/api/assist',{action:'send',vk,sid:worker.id,after:cursor()});
          if(game!==S)return;
          if(!r?.ok||!r.items)throw Error(r?.error||'Сервер не подтвердил выезд.');
          apply(r);
          showActive();
        }catch(e){
          hint.textContent=e instanceof TypeError?'Нет связи. Проверим статус выезда.':e.message;
          next=0;
        }finally{sending=pick.disabled=send.disabled=cancel.disabled=false;}
      };
      section.replaceChildren(panel);
    };
  }
  return {tick,visit,preview,history,away,withGuest,simulationTime:0};
})();
