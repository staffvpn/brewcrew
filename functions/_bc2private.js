import {bc2Commerce} from './_bc2payments.js';
import {ADMINS, verifyInitData} from './_lib.js';
const ROOT='/bc2-private', COOKIE='bc2_closed_session', TTL=12*3600;
const encoder=new TextEncoder();
const json=(body,status=200,headers={})=>new Response(JSON.stringify(body),{status,headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff',...headers}});
const signature=async (secret,body)=>{
 const key=await crypto.subtle.importKey('raw',encoder.encode(secret),{name:'HMAC',hash:'SHA-256'},false,['sign']);
 const bytes=new Uint8Array(await crypto.subtle.sign('HMAC',key,encoder.encode('bc2-private-v1:'+body)));
 return Array.from(bytes,b=>b.toString(16).padStart(2,'0')).join('');
};
function equal(a,b){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
async function authCookie(request,env){
 if(!env.BOT_TOKEN)return null;
 const raw=(request.headers.get('Cookie')||'').split(';').map(x=>x.trim()).find(x=>x.startsWith(COOKIE+'='))?.slice(COOKIE.length+1)||'';
 const m=/^(\d+)\.(\d+)\.([01])\.([a-f0-9]{64})$/.exec(raw);
 if(!m)return null;
 const uid=Number(m[1]),expiry=Number(m[2]),now=Math.floor(Date.now()/1000);
 if(!ADMINS.includes(uid)||expiry<=now||expiry>now+TTL+10)return null;
 const sig=await signature(env.BOT_TOKEN,m[1]+'.'+m[2]+'.'+m[3]);
 return equal(sig,m[4])?{uid,owner:m[3]==='1'}:null;
}
const bootstrap=`<!doctype html><html lang="ru"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>BREW CREW 2</title><style>body{background:#211b18;color:#f5e3bf;font:16px system-ui;margin:0;padding:24px;min-height:80vh;display:grid;place-items:center}main{max-width:330px}button{background:#ac472e;color:#fff;border:0;border-radius:6px;padding:12px 20px;font:inherit}</style><main><h1>BREW CREW 2</h1><p id="status">Проверяем доступ к закрытому тесту…</p><button id="retry" hidden>Повторить</button></main><script src="https://telegram.org/js/telegram-web-app.js"></script><script>
 const status=document.getElementById('status'),retry=document.getElementById('retry');
 async function start(){retry.hidden=true;let w=window.Telegram?.WebApp;if(!w?.initData){status.textContent='Открой игру кнопкой из команды /bc2 в боте Brew Crew.';return}w.ready();w.expand();try{const r=await fetch('/bc2-private/auth',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({initData:w.initData}),credentials:'same-origin'});if(!r.ok){status.textContent=r.status===403?'Закрытый тест. У этого аккаунта нет доступа.':'Сессия истекла. Открой /bc2 заново.';return}location.replace('/bc2-private/game/')}catch{status.textContent='Не удалось подключиться. Попробуй снова.';retry.hidden=false}}retry.onclick=start;start();
 </script></html>`;
function bootstrapResponse(){return new Response(bootstrap,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}})}
export async function serveBC2({request,env}){
 const url=new URL(request.url),path=url.pathname.replace(/\/+$/,'');
 if((path===ROOT||path===ROOT+'/index.html')&&request.method==='GET')return bootstrapResponse();
 if(path===ROOT+'/auth'){
  if(request.method!=='POST')return json({error:'method'},405);
  if(!env.BOT_TOKEN)return json({error:'unavailable'},503);
  const origin=request.headers.get('Origin');if(origin&&origin!==url.origin)return json({error:'origin'},403);
  let body;try{const raw=await request.text();if(raw.length>16000)return json({error:'size'},413);body=JSON.parse(raw)}catch{return json({error:'bad request'},400)}
  const data=body?.initData;if(typeof data!=='string')return json({error:'auth'},401);
  let user;try{let when=Number(new URLSearchParams(data).get('auth_date'));if(!Number.isFinite(when)||when>Date.now()/1000+60)return json({error:'auth'},401);user=await verifyInitData(data,env.BOT_TOKEN,900)}catch{return json({error:'auth'},401)}
  if(!user)return json({error:'auth'},401);
  const uid=Number(user.id);if(!ADMINS.includes(uid))return json({error:'closed'},403);
  const owner=String(user.username||'').toLowerCase()==='tesoneer';
  const bodyToken=uid+'.'+(Math.floor(Date.now()/1000)+TTL)+'.'+Number(owner),token=bodyToken+'.'+await signature(env.BOT_TOKEN,bodyToken);
  return json({ok:true},200,{'Set-Cookie':COOKIE+'='+token+'; Path='+ROOT+'; HttpOnly; Secure; SameSite=Lax; Max-Age='+TTL});
 }
 if(path.startsWith(ROOT+'/commerce/'))return bc2Commerce({request,env,session:await authCookie(request,env),path});
 if(request.method!=='GET'&&request.method!=='HEAD')return json({error:'method'},405);
 if(path!==ROOT+'/game'&&!path.startsWith(ROOT+'/game/'))return json({error:'not found'},404);
 const session=await authCookie(request,env);
 if(!session)return path===ROOT+'/game'?bootstrapResponse():json({error:'closed'},401);
 const asset=await env.ASSETS.fetch(request);
 if(!asset.ok)return asset;
 const h=new Headers(asset.headers);h.set('Cache-Control','private, no-store');h.set('X-Content-Type-Options','nosniff');
 if(request.method==='GET'&&h.get('Content-Type')?.includes('text/html')&&(path===ROOT+'/game'||path===ROOT+'/game/index.html')){
  const html=await asset.text(),inject='<script>globalThis.BC2_TEST_UID='+JSON.stringify(String(session.uid))+';globalThis.BC2_OWNER_MAX='+JSON.stringify(session.owner)+';</script>';
  h.delete('Content-Length');h.delete('ETag');return new Response(html.replace('<head>','<head>'+inject),{status:asset.status,headers:h});
 }
 return new Response(asset.body,{status:asset.status,headers:h});
}
