window.BrewCrewDiagnostics=(()=>{
  const variant=location.pathname.startsWith('/bc2')?'bc2':'main';
  let queue=[];
  let lastError=0;

  function record(type,detail){
    if(window.BrewCrewLab || typeof S==='undefined' || !S || !crypto.randomUUID)return;
    queue.push({id:crypto.randomUUID(),type,at:Date.now(),day:S.day,detail:String(detail||'').slice(0,180)});
    if(queue.length>100)queue.shift();
  }

  function onError(error,line,column){
    if(Date.now()-lastError<15000)return;
    lastError=Date.now();
    const name=typeof error?.name==='string'&&/^[A-Za-z]+Error$/.test(error.name)?error.name:'Ошибка JavaScript';
    record('error',name+(line?' · строка '+line+':'+column:' · необработанное исключение'));
    setTimeout(()=>{if(typeof track==='function')track(false);},0);
  }
  window.addEventListener('error',e=>{if(e.error)onError(e.error,e.lineno,e.colno);});
  window.addEventListener('unhandledrejection',e=>onError(e.reason));

  function legend(s){ return !!(s.legendId||s.customLegend||s.prize||s.szLeg); }
  function snapshot(){
    if(window.BrewCrewLab)return {};
    return {adminProtocol:4,variant,diagnostics:queue.slice(0,12),team:S.staff.filter(s=>!s.isYou)
      .map(s=>({id:String(s.id),name:s.name,role:s.role,sex:s.sex,level:s.lvl,legendary:legend(s)}))};
  }
  function ack(ids){
    if(Array.isArray(ids)&&ids.length)queue=queue.filter(e=>!ids.includes(e.id));
  }
  function change(op){
    const req=JSON.parse(op.text);
    if(req.variant!==variant)return;
    const run=S.c.customStaffApplied??={};
    if(run[op.id])return;
    const old=S.staff.find(s=>!s.isYou&&String(s.id)===req.target);
    if(req.kind==='staff_remove'){
      if(old){removeStaff(old.id,'Убран администратором');syncScene(old.room||'main');}
      if(!old)record('staff_admin','Изъятие: сотрудник уже отсутствует');
    }else if(req.kind==='staff_give'||old){
      const sampled=makeStaff(req.role,{sex:req.sex,quirk:'none'});
      const s=old||sampled;
      if(!old)s.id='custom-'+op.id;
      if(!old&&S.staff.some(member=>member.id===s.id))return;
      const changedIdentity=req.role!==s.role||req.sex!==s.sex;
      if(changedIdentity)s.spr=sampled.spr;
      if(!req.legendary||changedIdentity){
        s.legendId=0; s.szLeg=null; s.flag34=false; s.som34=false;
      }
      Object.assign(s,{role:req.role,sex:req.sex,nameGenderFixed:true,lvl:req.level,
        customLegend:req.legendary&&!s.legendId,prize:req.legendary&&!s.legendId,
        rank:Math.max(0,RANK_CAP.findIndex(limit=>req.level<=limit))});
      if(req.name)s.name=req.name;
      if(!old)hire(s,'main','white');
      syncScene(s.room||'main');
      record('staff_admin',(old?'Изменён: ':'Выдан: ')+s.name+' · '+s.role+' · ур. '+s.lvl);
    }else record('staff_admin','Изменение: сотрудник уже отсутствует');
    run[op.id]=1;
  }
  return {record,snapshot,ack,change,legend};
})();
