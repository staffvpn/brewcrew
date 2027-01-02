// Cost and expiry are tracked per delivery. Creditors are independent of stock consumption.
function shopCost(i){return i===0&&s.bean?1770:Math.round(goods[i][3]*(s.city.market?.[i]||1)*vendorPrice(i))}
function inMenu(i){
 let u=s.city
 if(typeof progressMenuLevel==='function'&&!progressAllowed(progressMenuLevel(i)))return false
 if(u.enabled[i]===false||u.opening&&!u.fitted)return false
 if(i===9||i===10)return u.kitchen&&!!s.staff.find(a=>a.job==='Повар'&&!a.away&&depthShiftAllowed(a))&& (i===9?s.t<54000:s.t>=54000)
 return true
}
function addLot(i,n,exp,unit=shopCost(i)/goods[i][2],alt=false){
 if(n>0){s.stock[i].push({n,exp,unit,alt});s.stock[i].sort((a,b)=>a.exp-b.exp)}
}
function drawLot(i,n,g){
 let total=0;depthUsed(i,n)
 for(let l of s.stock[i]){
  let use=Math.min(n,l.n)
  if(use&&l.alt&&g)g.alt=true
  total+=use*(l.unit??goods[i][3]/goods[i][2]);n-=use;l.n-=use
  if(!n)break
 }
 s.stock[i]=s.stock[i].filter(l=>l.n);return total
}
const baseCart=()=>goods.map(()=>0)
function fillCart(){
 let u=s.city,meal=u.kitchen&&s.staff.some(a=>a.job==='Повар'&&!a.away&&depthShiftAllowed(a))
 let mods=(place().traffic*(s.gear.includes(1)?1.12:1)*(s.floor.format==='take'?1.1:1))
 let goals=[28,30,4,5,0,0,0,0,0]
 if(amount(4)||u.enabled[6])goals[4]=1
 if(amount(5)||u.enabled[7])goals[5]=1
 if(meal){goals[6]=3;goals[7]=3;goals[8]=3}
 let list=goals.map((q,i)=>depthForecast(i)??Math.max(0,Math.ceil(q*mods-amount(i)/goods[i][2])))
 if(s.day<u.beanDay)list[0]=0
 if(list[3]||list[6])list[3]+=Math.max(0,Math.ceil((5000-list[3]*shopCost(3)-list[6]*shopCost(6))/shopCost(3)))
 return list
}
function sendOrder(list,auto=false){
 let u=s.city
 if(s.order.length)return 'Заказ уже в пути'
 if(s.debts.some(d=>d.day<s.day))return 'Есть просроченные платежи'
 if(!list.some(n=>n>0))return 'Запасов хватает'
 if(list[0]&&u.beanDay>s.day)return 'Следующий заказ зерна в день '+u.beanDay
 let market=(list[3]||0)*shopCost(3)+(list[6]||0)*shopCost(6)
 if(market&&market<5000)return 'Фрукты и овощи от 5 000 ₽'
 if(list[0])u.beanDay=s.day+7
 for(let [i,n] of list.entries())if(n>0){
  let id=++s.seq
  s.order.push([i,n,id])
  s.debts.push({day:s.day+vendorCredit(i),n:n*shopCost(i),label:goods[i][0],invoice:id,vendor:vendorName(i)})
 }
 u.autoSent=auto
 record((auto?'Автозаказ':'Заказ поставщикам')+' · '+money(list.reduce((v,n,i)=>v+n*shopCost(i),0)))
 return ''
}
function receiveOrder(){
 let u=s.city
 for(let [i,n,id] of s.order){
  let d=id&&s.debts.find(d=>d.invoice===id),v=goods[i]
  let risk=clamp(vendorRisk(i)+(u.autoSent?.065:0)+(u.unpaid||0)*.05-(u.checked?.025:0),.02,.52)
  let missing=!!d&&rnd()<risk,short=!!d&&n>1&&rnd()<risk,got=n-Number(short)
  let unit=d?d.n/n:v[3]
  addLot(i,got*v[2],s.day+v[4]+(u.cold&&i!==0?1:0),unit/v[2],i===1&&vendorFor(i).k===1&&rnd()<risk)
  if(d){
   d.hold=missing||short
   u.slips.unshift({id,i,n,got,day:s.day,unit,missing,short,resolved:!d.hold})
   if(d.hold)record(v[5]+' · '+(missing?'нет накладной':'в счёте '+n+', пришло '+got))
  }
 }
 if(s.order.length)record('Поставка на месте. Склад → Приёмка.')
 s.order=[];u.slips=u.slips.filter((x,i)=>!x.resolved||i<24)
}
function resolveSlip(id,accept){
 let u=s.city,x=u.slips.find(a=>a.id===id),d=s.debts.find(a=>a.invoice===id)
 if(!x||!d||x.resolved)return false
 if(accept){adjustVendor(x.i,-9);u.unpaid++;record(goods[x.i][5]+' · приняли без сверки. Поставщик запомнил.')}
 else{
  adjustVendor(x.i,5);d.n=x.unit*x.got;u.unpaid=Math.max(0,u.unpaid-1);u.checked=true
  x.fixed=true;record('Исправленный счёт · '+d.label+' · '+money(d.n))
 }
 x.resolved=true;d.hold=false
 if(u.slips.every(t=>t.resolved))remove('supplier')
 return true
}
function borrow(){
 let u=s.city
 if(u.applied===s.day||s.debts.some(d=>d.label==='Кредит'))return false
 u.applied=s.day
 if(rnd()>clamp(.64+(s.rate-4)*.26-(s.debts.some(d=>d.day<s.day)?.30:0),.13,.97)){record('Банк отказал в кредите.');return false}
 s.cash+=50000;s.debts.push({day:s.day+14,n:57000,label:'Кредит',bank:true});record('Кредит · +50 000 ₽');return true
}
