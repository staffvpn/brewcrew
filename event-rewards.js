// Outcomes are measured across the entire choice, including functional options,
// purchases, chance branches and inspections. Never roll a choice for a preview.
const EventRewards=(()=>{
  const names={traffic:'Поток гостей',check:'Средний чек',supply:'Цены закупки',wear:'Износ техники',rent:'Аренда'};
  const positive=(k,n)=>['supply','wear','rent'].includes(k)?n<0:n>0;
  const round=n=>Math.round(n*100)/100;
  const number=n=>String(round(n)).replace('.',',');
  const signed=n=>(n>0?'+':'−')+number(Math.abs(n));
  const duration=minutes=>{
    minutes=Math.ceil(minutes);
    const days=Math.floor(minutes/DAY_MIN),hours=Math.floor(minutes%DAY_MIN/60),rest=minutes%60;
    return [days&&days+' дн.',hours&&hours+' ч',rest&&rest+' мин'].filter(Boolean).join(' ');
  };
  function describe(m){
    const delta=round((m.mul-1)*100);
    return [names[m.k]+' '+signed(delta)+'% · '+duration(m.until-absNow()),positive(m.k,delta)];
  }
  function modifier(spec,chips){
    const [k,mul,hours,label]=spec;
    if(mul===1||!hours)return;
    const key=modKey({k,label});
    const old=S.mods.find(m=>m.until>absNow()&&modKey(m)===key);
    const prior=old?.mul,until=old?.until;
    // An event reward, like a season prize, is earned. Keep the global
    // restriction on unsolicited crowd boosts and the existing stacking caps.
    earnedMod(k,mul,hours,label);
    if(old&&prior===old.mul&&until===old.until)chips.push(['Уже действует · '+describe(old)[0],null]);
  }

  function profile(){
    return {
      'Терпение гостей':pathPatience()*(S.path==='soul'?1.15:1),
      'Средний чек':pathCheck()*(S.path==='pathos'?1.2:1),
      'Поток гостей':pathTraffic()*(S.path==='chaos'?1.2:1),
      'Риск проверки':pathInspect()
    };
  }
  function before(){
    return {
      money:S.money,rep:S.rep,closed:S.closedUntil,inspect:S.noInspectUntil||0,
      profile:profile(),fights:S.c.fights||0,rent:rentMul937(),
      mods:new Map(S.mods.filter(m=>m.until>absNow()).map(m=>[modKey(m),{...m}])),
      meters:{...S.meters},boss:S.boss?.pass||0,rival:S.rival?.hp,corp:S.corp,
      staff:S.staff.map(s=>({s,mood:s.mood,pat:s.pat??100,fatigue:s.fatigue,rate:s.rateMul||1}))
    };
  }
  function report(prev,extra){
    const chips=[];
    const cash=Math.round(S.money-prev.money);
    if(cash)chips.push([(cash>0?'+':'')+fmtR(cash),cash>0]);
    const rep=round(S.rep-prev.rep);
    if(rep)chips.push(['Рейтинг '+signed(rep),rep>0]);
    const rent=round(100*(rentMul937()/prev.rent-1));
    if(rent)chips.push(['Аренда '+signed(rent)+'%',rent<0]);
    const staff=prev.staff.filter(({s})=>S.staff.includes(s));
    for(const [key,title,inverse] of [['mood','Настроение'],['fatigue','Усталость',true],['pat','Терпение'],['rate','Ставка',true]]){
      const groups=new Map();
      for(const entry of staff){
        const value=key==='rate'?100*((entry.s.rateMul||1)/entry.rate-1):(entry.s[key]??entry[key])-entry[key];
        const delta=round(value);
        if(!delta)continue;
        if(!groups.has(delta))groups.set(delta,[]);
        groups.get(delta).push(entry.s.name);
      }
      for(const [n,people] of groups){
        const who=people.length===1?people[0]:people.length===staff.length?'Вся команда':people.length+' чел.';
        chips.push([who+' · '+title.toLowerCase()+' '+signed(n)+(key==='rate'?'%':''),inverse?n<0:n>0]);
      }
    }
    if(S.closedUntil>Math.max(prev.closed||0,absNow()))chips.push(['Закрыто на '+duration(S.closedUntil-absNow()),false]);
    if(S.noInspectUntil>Math.max(prev.inspect,S.day))chips.push(['Без проверок · '+(S.noInspectUntil-S.day)+' дн.',true]);
    if(S.c.fights>prev.fights)chips.push(['Драки '+signed(S.c.fights-prev.fights),false]);
    if(S.boss?.pass>prev.boss)chips.push(['Испытание пройдено',true]);
    if(S.corp&&S.corp!==prev.corp)chips.push(['Заказ офиса · '+S.corp.total+' шт. на '+fmtR(S.corp.price),null]);
    const power=S.rival?.hp-prev.rival;
    if(power)chips.push(['Сила сети '+signed(power),power<0]);
    // Some story choices (e.g. the roastery) call addMod directly.
    for(const m of S.mods){
      if(m.until<=absNow()||!names[m.k])continue;
      const old=prev.mods.get(modKey(m));
      if(old&&old.mul===m.mul&&old.until===m.until)continue;
      m.event=m.earned=true;
      const [text,good]=describe(m);
      chips.push([(old?.mul===m.mul?'Продлено · ':'')+text,good]);
    }
    chips.push(...extra);
    // The old meter points are relative weights. A point at the cap or on
    // a different path isn't a fixed bonus. Show changes in the actual factors.
    const factors=profile(),changes=[];
    for(const [key,value] of Object.entries(factors)){
      const n=round(100*(value/prev.profile[key]-1));
      if(n)changes.push([key+' '+signed(n)+'%',key==='Риск проверки'?n<0:n>0,'profile',Math.abs(n)]);
    }
    const primary=S.meters.soul!==prev.meters.soul?'Терпение гостей':
      S.meters.pathos!==prev.meters.pathos?'Средний чек':'Риск проверки';
    return chips.concat(changes.sort((a,b)=>Number(b[0].startsWith(primary))-Number(a[0].startsWith(primary))||b[3]-a[3]));
  }

  function chipsEl(chips=[]){
    const w=el('<div class="chips"></div>');
    const trait=chips.filter(c=>c[2]==='profile');
    const append=(to,[text,good])=>to.append(el('<span class="chip '+(good===true?'g':good===false?'b':'')+'">'+esc(text)+'</span>'));
    chips.filter(c=>c[2]!=='profile'&&c[2]!=='progress').forEach(c=>append(w,c));
    if(trait.length)append(w,trait[0]);
    if(trait.length>1){
      const details=el('<details class="event-impact"><summary>Ещё '+(trait.length-1)+'</summary><div class="chips"></div></details>');
      trait.slice(1).forEach(c=>append(details.lastChild,c));
      w.append(details);
    }
    const progress=chips.filter(c=>c[2]==='progress').map(c=>c[0]);
    if(progress.length)w.append(el('<div class="event-progress">'+esc(progress.join(' · '))+'</div>'));
    return w;
  }
  function active(panel){
    const current=S.mods.filter(m=>m.event&&m.until>absNow()).sort((a,b)=>a.until-b.until);
    if(!current.length)return;
    const card=el('<section class="card event-active"><div class="t">Эффекты событий</div></section>');
    card.dataset.minute=absNow();
    for(const m of current){
      const label=m.label?.includes(':')?m.label.split(':')[0]:'';
      const row=el('<div></div>');
      row.append(chipsEl([describe(m)]));
      if(label)row.append(el('<div class="d">'+esc(label)+'</div>'));
      card.append(row);
    }
    panel.prepend(card);
  }
  function refresh(){
    const card=document.querySelector('#panel .event-active');
    if(!card || +card.dataset.minute===absNow())return;
    const tmp=document.createDocumentFragment();
    active(tmp);
    card.replaceWith(tmp);
  }
  return {before,report,modifier,active,refresh,chipsEl,signed};
})();
