import {LEGACY_STARS} from './_legacy-stars.js';
import {SHOP} from './_lib.js';
import {validSeasonLevelQuote} from './_season-levels.js';
export async function paymentPayload(env,payment,userId){
  let fixedCash=0,seasonAt=null,levelPoints=0,levelPaid=0;let p;try{p=JSON.parse(payment.invoice_payload);}catch{return null;}
  if(!p||!Object.hasOwn(SHOP,p.i)||p.u!==userId||payment.currency!=='XTR'||!Number.isInteger(payment.total_amount)||payment.total_amount<1)return null;
  const quote=p.n&&env.DB?await env.DB.prepare('SELECT val FROM cache WHERE key=?1').bind('invoice_'+p.n).first():null;
  if(quote){let q;try{q=JSON.parse(quote.val);}catch{return null;}if(q.u!==p.u||q.i!==p.i||(q.g||0)!==(p.g||0)||q.amount!==payment.total_amount)return null;if(p.i==='pass_boost15'){if(p.g||!Number.isSafeInteger(q.seasonAt)||q.seasonAt<=0)return null;seasonAt=q.seasonAt;}if(p.i==='pass_level'){
    if(p.g||!validSeasonLevelQuote(q))return null;
    seasonAt=q.seasonAt;
    levelPoints=q.points;
    levelPaid=q.paid;
  }if(q.cashVersion===2){if(!SHOP[p.i].cash||!Number.isInteger(q.cashAmount)||q.cashAmount<1||q.cashAmount>1e9)return null;fixedCash=q.cashAmount;}}
  else if(p.i==='pass_level'||p.i==='pass_boost15'||p.n||String(p.i).startsWith('skin_')||SHOP[p.i].stars!==payment.total_amount&&!LEGACY_STARS[p.i]?.includes(payment.total_amount))return null;
  return {...p,fixedCash,seasonAt,levelPoints,levelPaid};
}
