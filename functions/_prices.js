import {SHOP,passClosed,json} from './_lib.js';
const key='bc_prices_1';
export async function readPrices(env){
 const row=await env.DB.prepare('SELECT val FROM cache WHERE key=?1').bind(key).first();
 return row?JSON.parse(row.val):{revision:'',rules:{}};
}
export function price(sku,data,now=Date.now()){
 const p=SHOP[sku],r=data.rules[sku];
 const base=r?.base||p.stars,discount=r?.until>now?r.percent:0;
 return {base,discount,until:discount?r.until:0,stars:Math.max(1,Math.round(base*(100-discount)/100))};
}
export async function managePrices(env,body){
 const data=await readPrices(env);
 const list=Object.keys(SHOP).filter(k=>SHOP[k].currency==='XTR'&&!SHOP[k].archived&&!SHOP[k].sub&&!passClosed(k));
 if(body.change){
  const {sku,base,percent,hours}=body.change;
  if(!list.includes(sku)||!Number.isInteger(base)||base<1||base>10000||!Number.isInteger(percent)||percent<0||percent>90||![1,6,12,24,48,72,168].includes(hours))return json({error:'Проверь цену, процент и срок.'},400);
  const old=JSON.stringify(data),now=Date.now();
  if(body.revision!==data.revision)return json({error:'Цены уже изменились. Обнови страницу.'},409);
  data.rules[sku]={base,percent,until:percent?now+hours*3600000:0};
  data.revision=crypto.randomUUID();
  const result=await env.DB.prepare('INSERT INTO cache(key,val,at) VALUES(?1,?2,?3) ON CONFLICT(key) DO UPDATE SET val=excluded.val,at=excluded.at WHERE cache.val=?4').bind(key,JSON.stringify(data),now,old).run();
  if(!result.meta.changes)return json({error:'Обнови цены.'},409);
 }
 return json({screen:'prices',revision:data.revision,rows:[],prices:list.map(sku=>({sku,name:SHOP[sku].title,original:SHOP[sku].stars,...price(sku,data)}))});
}
