import {passClosed} from '../_lib.js';
import {json,SHOP} from '../_lib.js';
export async function onRequestGet(){return json({ok:true,currency:'MIXED',currencies:['GAME','XTR'],rublePayments:false,items:Object.entries(SHOP).filter(([sku,p])=>!passClosed(sku)&&!p.archived).map(([sku,p])=>({sku,title:p.title,description:p.desc,cashAmount:p.cashAmount||0,currency:p.currency,price:p.currency==='GAME'?p.gamePrice:p.stars,gamePrice:p.gamePrice||0,stars:p.currency==='XTR'?p.stars:0,category:p.category||null,id:p.skin||null}))});}
