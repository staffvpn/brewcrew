import {managePrices} from '../_prices.js';
import {ADMINS,verifyInitData,json} from '../_lib.js';
import {adminInput,adminCallback} from '../_admin.js';
import {goalInfo} from '../_goal.js';
import {getMaint} from '../_maint.js';

const navigation={home:'p:home',players:'p:pl:last:0',online:'p:pl:on:0',reports:'p:reports',goal:'p:goal',purchases:'p:buy',stats:'p:stats:7',search:'p:find'};
const noAccess=()=>json({error:'Откройте панель через /admin в личном чате с ботом.'},403);
const stale=()=>json({error:'Экран устарел. Вернитесь на главную и проверьте результат.'},409);
export async function onRequestPost({request,env}){
 try{
  if(!env.DB||!env.BOT_TOKEN)return json({error:'Сервис недоступен'},503);
  if(!request.headers.get('content-type')?.startsWith('application/json'))return noAccess();
  const body=await request.json().catch(()=>null);
  if(typeof body?.initData!=='string'||!body.initData||body.initData.length>16000)return noAccess();
  const user=await verifyInitData(body.initData,env.BOT_TOKEN,3600);
  if(!user||!ADMINS.includes(user.id))return noAccess();
  if(body.page==='prices')return managePrices(env,body);
  const id=user.id,key='control_v2_'+id,db=env.DB;
  const ctx={key,lock:crypto.randomUUID(),state:null};
  const local={...env,DB:db,control:ctx};
  let data,typing=false;
  const value=typeof body.value==='string'?body.value.trim():'';
  if(body.page==='lookup'&&value&&value.length<=2000){
    ctx.state={mode:'find',chat:id,msg_id:1};typing=true;
  }else if(typeof body.page==='string'&&Object.hasOwn(navigation,body.page)){
    data=navigation[body.page];
  }else{
    const row=await db.prepare('SELECT val,at FROM cache WHERE key=?1').bind(key).first();
    if(!row||row.at<Date.now()-900000||!row.val.startsWith('{'))return stale();
    const prev=JSON.parse(row.val);
    if(!body.token||body.token!==prev.token)return stale();
    typing=body.input===true;
    if(typing){
      if(!prev.input||!value||value.length>2000)return json({error:'Введите от 1 до 2000 символов.'},400);
    }else{
      if(!Number.isInteger(body.action)||!prev.actions[body.action])return stale();
      data=prev.actions[body.action];
    }
    const used=await db.prepare('UPDATE cache SET val=?1 WHERE key=?2 AND val=?3').bind(ctx.lock,key,row.val).run();
    if(!used.meta.changes)return stale();
    ctx.state=prev.state;
  }
  if(typing)await adminInput(local,id,id,1,value);
  else await adminCallback(local,{from:{id},message:{chat:{id},message_id:1},data});
  const v=ctx.view||{text:ctx.notice||'Готово',kb:[]};
  const actions=[],rows=[];
  for(const row of v.kb||[]){
    const buttons=[];
    for(const b of row){
      const d=b.callback_data;
      if(!d?.startsWith('p:')||['p:home','p:icons','p:gd','p:tour'].includes(d))continue;
      const op=d.split(':')[1];
      buttons.push({name:b.text,action:actions.push(d)-1,
        confirm:['mt1','mt0','mtd','unpin','prt','udel2','uban2','ucan','pd2','msggo','pngo','ago','pind','prp','prx2','prok'].includes(op),
        danger:/удалить|забанить|изъять|обнулить/i.test(b.text)});
    }
    if(buttons.length)rows.push(buttons);
  }
  const input=ctx.state?.mode&&!['pin_dur','msg_ready','pnewok'].includes(ctx.state.mode)?ctx.state.mode:null;
  const token=crypto.randomUUID();
  await db.prepare('INSERT OR REPLACE INTO cache (key,val,at) VALUES (?1,?2,?3)').bind(key,JSON.stringify({token,actions,state:ctx.state,input}),Date.now()).run();
  const out={token,rows,input,text:v.text,screen:data?.split(':')[1]||'result',notice:ctx.view?ctx.notice:''};
  if(v.metrics){
    const [goal,maint]=await Promise.all([goalInfo(env,false),getMaint(env)]);
    Object.assign(out,{live:v.live,metrics:v.metrics,goal,paused:maint.on});
  }
  return json(out);
 }catch(e){console.error('control',e.name);return json({error:'Не удалось проверить результат. Обновите данные перед повтором.'},500);}
}
