import {price,readPrices} from '../_prices.js';
import {passClosed} from '../_lib.js';
import {json,SHOP} from '../_lib.js';
export async function onRequestGet({env}){const data=await readPrices(env);const res=json({ok:true,currency:'MIXED',currencies:['GAME','XTR'],rublePayments:false,items:Object.entries(SHOP).filter(([sku,p])=>!passClosed(sku)&&!p.archived).map(([sku,p])=>({sku,title:p.title,description:p.desc,cashAmount:p.cashAmount||0,currency:p.currency,gamePrice:p.gamePrice||0,...(p.currency==='GAME'?{price:p.gamePrice,stars:0}:{...price(sku,data),price:price(sku,data).stars}),category:p.category||null,id:p.skin||null}))});res.headers.set('Cache-Control','no-store');return res;}
