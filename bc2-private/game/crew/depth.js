// BREW ENGINE 0.6 — persistent shift dynamics, contracts, human relationships.
const vendorGroups=[{name:'Обжарщики',items:[0],vendors:[['Северная обжарка',1,.07,14],['Зерно и точка',.88,.18,7],['Микролот / 17',1.22,.025,14]]},{name:'Молочная группа',items:[1],vendors:[['Белая линия',1,.06,7],['Молоко оптом',.89,.18,5],['Ферма 28',1.16,.025,10]]},{name:'Десерты',items:[2],vendors:[['Цех 17',1,.07,5],['Вчера было свежее',.78,.2,5],['Малый цех',1.17,.03,10]]},{name:'Овощи и фрукты',items:[3,6,7,8],vendors:[['Рынок № 4',1,.08,5],['База на окружной',.84,.22,5],['Сборный заказ фермеров',1.12,.035,10]]},{name:'Чай',items:[4,5],vendors:[['Лист',1,.06,7],['Сухой склад',.88,.15,5],['Чайная лаборатория',1.12,.03,14]]}]
const rareStock=[
 {name:'Тираж 12 · молочная лампа',price:18600,tone:'#cbe9d2',kind:'lamp',appeal:.04,rarity:3},
 {name:'Эмалированная вывеска «Кофе»',price:11900,tone:'#c9553c',kind:'sign',appeal:.055,rarity:2},
 {name:'Латунная лампа из читального зала',price:27600,tone:'#eec481',kind:'lamp',appeal:.075,rarity:4},
 {name:'Столешница из старой типографии',price:15800,tone:'#9fc4b0',kind:'counter',appeal:.04,rarity:2},
 {name:'Обжарщик · закрытая партия',price:8400,kind:'bean',appeal:0,rarity:4},
 {name:'Керамика студии «Точка»',price:13800,tone:'#eae3bf',kind:'counter',appeal:.05,rarity:3},
 {name:'Часы мастерской № 8',price:9400,tone:'#b5cfdf',kind:'sign',appeal:.028,rarity:1},
 {name:'Настольный свет «Рубеж»',price:16400,tone:'#e48157',kind:'lamp',appeal:.05,rarity:3}
]
const absTime=()=>s.day*86400+s.t
function depthInit(){
 const d=s.city.depth??={};
 d.vendors??=vendorGroups.map(()=>0);d.vendorTrust??=vendorGroups.map(()=>[60,60,60]);d.people??={};d.bonds??={};d.cool??={};d.follow??=[];d.memory??=[];d.collection??=[];d.market??=[];d.week??=0;d.streak??=0;d.best??=0;d.sales??=0;d.waste??=0;d.sold??=0;d.owner??=60;d.buyers??={};d.roster??={};d.nextId??=0;d.angryAt??=-1;d.impact??={};d.focus??='';d.settings??={rage:true};d.maxCase??=0;d.marketSeed??=(s.seed^0x9e3779b9)>>>0;d.serials??={}
 for(let a of s.staff)staffLife(a)
 depthMarket()
 return d
}
function staffLife(a){
 const d=s.city.depth;
 if(a.uid==null)a.uid=++d.nextId;else d.nextId=Math.max(d.nextId,a.uid)
 let p=d.people[a.uid]??={energy:85,ambition:Math.max(15,Math.min(90,a.skill-6)),burnout:0,tenure:0,lastPraise:0,shift:'full',late:0,conflicts:0}
 return p
}
function bond(a,b){if(!a||!b||a===b)return null;return s.city.depth.bonds[[a.uid,b.uid].sort((a,b)=>a-b).join(':')]??={value:50,days:0,last:0}}
function vendorFor(i){let j=vendorGroups.findIndex(g=>g.items.includes(i)),d=s.city.depth,k=d.vendors[j]??0;return {j,k,row:vendorGroups[j].vendors[k],trust:d.vendorTrust[j][k]}}
function vendorPrice(i){return vendorFor(i).row[1]}
function vendorRisk(i){let v=vendorFor(i);return Math.max(.005,v.row[2]+(60-v.trust)*.0018-(typeof progressSkill==='function'?progressSkill('finance')*.003:0))}
function vendorName(i){return vendorFor(i).row[0]}
function vendorCredit(i){return vendorFor(i).row[3]}
function adjustVendor(i,n){let {j,k}=vendorFor(i),d=s.city.depth;d.vendorTrust[j][k]=clamp(d.vendorTrust[j][k]+n,0,100)}
function depthMarket(){
 let d=s.city.depth,w=Math.floor((s.day-1)/7)+1;if(d.week===w)return
 d.week=w
 let state=(d.marketSeed^Math.imul(w,2654435761))>>>0;const roll=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296}
 let options=rareStock.map((_,i)=>i).filter(i=>!d.collection.includes(i))
 let stock=[]
 while(stock.length<3&&options.length){
  let weighted=options.flatMap(i=>Array.from({length:5-rareStock[i].rarity},()=>i)),i=weighted[Math.floor(roll()*weighted.length)]
  stock.push({i,until:(w-1)*7+3+Math.floor(roll()*4),price:Math.round(rareStock[i].price*(.9+roll()*.22)/100)*100})
  options=options.filter(j=>i!==j)
 }
 d.market=stock
}
function depthAppeal(){let d=s.city.depth;return d.collection.filter(i=>rareStock[i].kind!=='bean').reduce((n,i)=>n+(d.equipped?.[rareStock[i].kind]===i?rareStock[i].appeal:0),0)}
function depthEquip(i){
 let d=s.city.depth,r=rareStock[i];if(!r||!d.collection.includes(i)||r.kind==='bean')return false
 d.equipped??={};if(d.equipped[r.kind]!==i&&typeof progressAllowed==='function'&&!progressAllowed([1,3,6,12,20][r.rarity],true))return false;d.equipped[r.kind]=d.equipped[r.kind]===i?null:i;return true
}
function depthBuy(i){
 if(typeof progressAllowed==='function'&&!progressAllowed([1,3,6,12,20][rareStock[i]?.rarity],true))return false
 const d=s.city.depth,o=d.market.find(o=>o.i===i&&o.until>=s.day);if(!o||d.collection.includes(i)||!spend(o.price,rareStock[i].name))return false
 d.collection.push(i);d.serials[i]=String(1+((d.marketSeed^Math.imul(i+1,17431))>>>0)%998).padStart(3,'0');if(rareStock[i].kind==='bean'){s.bean=true;record('Обжарщик открыл специальный контракт.')}else depthEquip(i)
 award('collect'+i,rareStock[i].name);return true
}
function depthForecast(i){
 let u=s.city,history=s.reports.slice(0,7),units=goods[i][2],rows=history.filter(r=>r.used)
 if(rows.length<3||rows.filter(r=>r.served>=10).length<3)return null
 let avg=rows.reduce((n,r)=>n+(r.used[i]||0),0)/rows.length
 let week=i===0?7:1,exp=goods[i][4],live=s.stock[i].filter(l=>l.exp>s.day+Math.min(exp-1,week)).reduce((n,l)=>n+l.n,0)
 let weather=s.weather===1?.83:1.04
 return Math.max(0,Math.ceil((avg*week*weather*1.14-live)/units))
}
function depthUsed(i,n){let v=s.stats.used??=(goods.map(()=>0));v[i]=(v[i]||0)+n}
function depthShiftAllowed(a){if(a===s.me||a.temp||a.relief)return true;if(a.rushAbsentDay===s.day)return false;if(a.rushRecallDay===s.day&&a.rushRecallUntil>s.t)return true;let p=staffLife(a),h=s.t/3600;if(typeof worldShift==='function')return worldShift(a,p);return p.shift==='full'||p.shift==='early'&&h<15||p.shift==='late'&&h>=14}
function depthWorkerSpeed(a){if(a===s.me)return 1;let p=staffLife(a);return clamp(.88+p.energy*.002-p.burnout*.0018,.67,1.12)}
function depthShiftChange(a,k){if(a.temp)return false;let p=staffLife(a);p.manualShift=true;if(s.t===21600&&!s.night&&!a.work){p.shift=k;delete p.nextShift}else p.nextShift=k;return true}
function depthShiftPay(a){if(a.relief)return 0;return Math.round(a.pay*(typeof worldShiftPay==='function'?worldShiftPay(a):staffLife(a).shift==='full'?1:.63))}
function depthMorning(){
 let d=depthInit();depthMarket()
 for(let a of s.staff){let p=staffLife(a);if(p.nextShift){p.shift=p.nextShift;delete p.nextShift}p.energy=clamp(p.energy+(p.shift==='full'?22:38),35,100);p.tenure++;a.trust=clamp(a.trust,0,100);if(typeof progressStaffMorning==='function')progressStaffMorning(a)
 if(a.trust<25&&p.burnout>60&&!a.temp&&rnd()<.17&&!has('life:notice:'+a.uid)){let i=s.staff.indexOf(a);lifeCase('notice',a,null,'Я завтра не обещаю, что выйду. Я уже сегодня не обещал.',i,0)}
 }
 for(let x of d.follow.filter(x=>x.day<=s.day)){let a=s.staff.find(a=>a.uid===x.a),b=s.staff.find(a=>a.uid===x.b)
  if(a&&(!x.b||b)){let p=staffLife(a);a.trust=clamp(a.trust+x.trust,0,100);p.burnout=clamp(p.burnout+x.burn,0,100)
   if(b)bond(a,b).value=clamp(bond(a,b).value+x.bond,0,100)
   note(a,x.text)
   if(x.burn>0&&a.trust<30&&rnd()<.45)lifeCase('notice',a,null,'Я посмотрел график на следующую неделю. Меня пока не ставь.',s.staff.indexOf(a),0)
  }
 }
 d.follow=d.follow.filter(x=>x.day>s.day)
}
function depthClose(){
 const d=s.city.depth,v=s.stats;
 d.sales+=v.sales;d.sold+=v.served;d.waste+=v.loss;
 for(let a of s.staff){
  let p=staffLife(a),worked=p.shift==='full'?1:.58
  p.burnout=clamp(p.burnout+(a.stress>55?8:a.stress<25?-5:1)*worked+(a.trust<35?3:0),0,100)
  p.energy=clamp(p.energy-18*worked,0,100)
 }
 let team=s.staff.filter(a=>!a.temp)
 for(let i=0;i<team.length;i++)for(let j=i+1;j<team.length;j++){let v=bond(team[i],team[j]);v.days++;if(team[i].stress<45&&team[j].stress<45)v.value=clamp(v.value+1.6,0,100)}
 if(v.delta>0&&s.rate>=4.5){d.streak++;d.best=Math.max(d.best,d.streak);d.owner=clamp(d.owner+3,0,100)}else{d.streak=0;d.owner=clamp(d.owner-4,0,100)}
 if(d.best>=14)award('fortnight','Две недели без красного Z')
 if(d.sold>=1500)award('fifteen','Полторы тысячи чашек')
 if(d.collection.length>=4)award('collector','Кофейня с характером')
}
function lifeCase(type,a,b,msg,i,minutes=12){
 let d=s.city.depth,id='life:'+type+':'+a.uid
 if(has(id)||d.cool[id]>absTime())return false
 let now=absTime();d.cool[id]=now+86400*(type==='notice'?5:2)
 add(id,a.name,msg,i,minutes?s.t+minutes*60:0)
 let c=has(id);if(!c)return false
 c.kind=type;c.uid=a.uid;c.other=b?.uid;c.look=a.look;c.level=['clash','outburst','notice'].includes(type)?3:2
 c.until=minutes?now+minutes*60:now+86400*2;return true
}
function lifeTick(){
 let d=s.city.depth,now=absTime()
 // A single unresolved situation retains its origin, consequences and expiration.
 for(let c of [...s.cases])if(c.kind&&c.id.startsWith('life:')){
  let a=s.staff.find(a=>a.uid===c.uid),b=s.staff.find(a=>a.uid===c.other)
  if(!a||c.other&&!b){remove(c.id);continue}
  c.actor=s.staff.indexOf(a)
  if(c.until<=now){
   let p=staffLife(a);a.trust=clamp(a.trust-5,0,100);p.burnout=clamp(p.burnout+6,0,100)
   if(b)bond(a,b).value=clamp(bond(a,b).value-10,0,100)
   if(c.kind==='outburst')feedback(false,'Сотрудник сорвался, управляющий так и не подошёл.')
   if(c.kind==='notice'){a.until=Math.max(a.until,Math.min(dayEnd(),s.t+7200));a.reason='Не вышел';p.late++}
   remove(c.id);note(a,'Разговор остался без ответа.');depthRemember(c,'пропущено')
  }
 }
 if((typeof worldLearning==='function'&&worldLearning())||s.t%300!==0||s.night||s.start||s.city.opening||s.cases.filter(c=>c.kind).length>=2)return
 let q=coffeeLine().length,team=s.staff.filter(a=>!a.temp&&!a.away&&a.until<=s.t&&depthShiftAllowed(a)),dirt=s.city.dirt
 for(let a of team){
  let p=staffLife(a);p.energy=clamp(p.energy-(a.work?.type ? .24:.04),0,100)
  a.trust=clamp(a.trust,0,100)
 }
 if(rnd()>.25)return
 let candidates=[]
 for(let a of team){
  let p=staffLife(a),i=s.staff.indexOf(a),b=team.find(b=>b!==a&&b.job==='Бариста'&&a.job==='Бариста')
  if(b){let v=bond(a,b);if(q>=2&&a.stress>29&&b.stress>20){
   if(v.last!==s.day&&rnd()<.22){v.last=s.day;v.value=clamp(v.value-(a.stress+b.stress)/30,0,100)}
   candidates.push({w:(a.stress+b.stress)/110+(65-v.value)/50,type:'clash',a,b,i,msg:pick(['Мы оба готовим один и тот же заказ. А другой уже двадцать минут ждёт.','Я за кассой, за выдачей и за его совестью. Определи уже, где я работаю.','Он отменил мой заказ. При госте объяснил, что я умею только нажимать кнопку.'])})
  }}
  if(a.stress>52&&q>=2)candidates.push({w:1.2+(a.trait==='Вспыльчивый'?.8:0),type:'outburst',a,i,msg:pick(['Гость кричит, что латте холодный. Я уже три раза его переделывал.','У меня очередь, стаканы закончились на выдаче. Кто-нибудь вообще видит зал?','Мне надо две минуты без людей. Сейчас скажу кому-нибудь лишнее.'])})
  if(a.job==='Мойщица'&&s.city.dishes>=3)candidates.push({w:.8+dirt/90,type:'wash',a,i,msg:'На мойке чашки, гастроёмкости и кто-то положил кофемолку. Я что, мастерская?'})
  if(p.energy<40&&a.work&&p.burnout>20)candidates.push({w:1,type:'fatigue',a,i,msg:'Я машинально пробил дважды один заказ. Наверное, мне нужен перерыв.'})
  if(p.tenure>3&&a.trust>=65&&a.skill>=78&&p.ambition>60&&!a.lead)candidates.push({w:.55,type:'growth',a,i,msg:'Могу взять открытие и закрытие на себя. Только должность и оплата должны совпадать.'})
  if(p.burnout>55||a.trust<28)candidates.push({w:.6+p.burnout/80,type:'notice',a,i,msg:'Давай поговорим. Я тут вроде работаю, а домой прихожу как в другой общепит.'})
 }
 candidates=candidates.filter(c=>!has('life:'+c.type+':'+c.a.uid)&&!(d.cool['life:'+c.type+':'+c.a.uid]>now))
 let weight=candidates.reduce((n,c)=>n+Math.max(0,c.w),0);if(!weight)return
 let roll=rnd()*(weight+3);for(let c of candidates){roll-=Math.max(0,c.w);if(roll<0){lifeCase(c.type,c.a,c.b,c.msg,c.i,c.type==='growth'||c.type==='notice'?0:12);break}}
}
function depthRemember(c,result){
 const d=s.city.depth;d.memory.unshift({day:s.day,t:s.t,who:c.who,kind:c.kind,result});d.memory.length=Math.min(60,d.memory.length)
}
function lifeStory(c,say){
 let a=s.staff.find(a=>a.uid===c.uid),b=s.staff.find(a=>a.uid===c.other);if(!a)return
 let d=s.city.depth,p=staffLife(a),v=b&&bond(a,b)
 function resolve(choice){
  let stress=a.stress,roll=rnd(),chance=clamp(.42+a.trust*.003-p.burnout*.002+(v?(v.value-50)*.002:0),.13,.91)
  const success=roll<chance
  let t=0,burn=0,bnd=0,msg=''
  if(choice==='talk'){t=success?8:1;burn=success?-8:-2;bnd=success?9:2;a.stress=clamp(stress-12,0,100);msg=success?'«Ладно. Договорились. Только не забудь».':'Выслушал, но попросил вернуться к разговору завтра.'}
  if(choice==='press'){t=success?-6:-16;burn=success?4:12;bnd=-8;a.fast=s.t+900;a.stress=clamp(stress+12,0,100);msg=success?'Смена пошла быстрее. В рабочем чате уже обсуждают твой тон.':'Вслух согласился. Через минуту переставил твои инструкции в папку «прочее».'}
  if(choice==='break'){t=6;burn=success?-14:-7;bnd=3;a.until=s.t+600;a.reason='Перерыв';s.help=s.t+600;a.stress=clamp(stress-24,0,100);msg='Десять минут отработаешь сам. '+(success?'Вернётся спокойнее.':'Будет ещё один разговор.')}
  if(choice==='lead'){if(a.lead)return false;let extra= a.job==='Мойщица'?400:800;a.lead=true;a.pay+=extra;t=12;burn=success?-8:7;bnd=success?4:-6;msg='Получил полномочия старшего и '+money(extra)+' к ставке. '+(success?'Команда согласилась.':'Коллеги не совсем поняли критерии.')}
  if(choice==='split'){if(!b)return false;a.role='pay';b.role='brew';t=4;burn=-2;bnd=success?12:-3;msg=success?'Касса и кофе разделены.':'На бумаге разделили. О привычках ещё придётся поговорить.'}
  if(choice==='pay'){a.pay+=600;t=success?15:6;burn=success?-12:0;msg='Ставку подняли на 600 ₽. '+(success?'Продолжит выходить.':'Попросил неделю подумать.')}
  a.trust=clamp(a.trust+t,0,100);p.burnout=clamp(p.burnout+burn,0,100);if(v)v.value=clamp(v.value+bnd,0,100)
  d.follow.push({day:s.day+1+Math.floor(rnd()*3),a:a.uid,b:b?.uid,trust:success?2:-3,burn:success?-2:3,bond:b?bnd/3:0,text:success?'Вернулся к договорённости.':'Вспомнил вчерашний разговор. Осадок остался.'})
  depthRemember(c,choice+' · '+msg);note(a,msg);return msg
 }
 if(c.kind==='notice'||c.kind==='growth')say(c.kind==='growth'?'Назначить старшим':'Пересмотреть ставку на 600 ₽','',()=>resolve(c.kind==='growth'?'lead':'pay'),'Вырастут постоянные расходы.')
 if(c.kind==='clash')say('Развести по постам','',()=>resolve('split'),'Касса и напитки — отдельная ответственность.')
 say('Разговор без свидетелей','',()=>resolve('talk'),'Нужно время и доверие.')
 say('«Десять минут отдохни, я встану»','',()=>resolve('break'),'Ты подменяешь сотрудника.')
 say('Жёстко потребовать результата','',()=>resolve('press'),'Темп вырастет, доверие может просесть.')
}
function depthDemand(h){
 let d=s.city.depth,date=new Date(Date.UTC(2026,6,2+s.day)),wd=date.getUTCDay(),month=date.getUTCMonth()
 // Office and neighbourhood traffic uses calendar, not just a generic weekday flag.
 let holiday=date.getUTCDate()===1||date.getUTCDate()===15,
 commute=s.city.site===1||s.city.site===3?.92:1.08
 return (wd===0||wd===6?h>=11&&h<=16?1.12:.9:h>=7&&h<=10?commute:1)*(holiday&&h>=17?1.13:1)*(month===11&&h>=17?1.08:1)*(1+depthAppeal())
}
function vendorPanel(){
 let d=s.city.depth
 return hint('Контракт влияет на цену, точность накладных и отсрочку. Менять поставщика можно только между заказами. Дешёвый контракт не всегда экономит деньги.')+
 vendorGroups.map((g,j)=>head(g.name)+g.vendors.map((v,k)=>btn((d.vendors[j]===k?'• ':'')+v[0],()=>{
  if(s.order.some(row=>g.items.includes(row[0]))||s.city.slips.some(x=>g.items.includes(x.i)&&!x.resolved))return notify('Сначала прими и сверь текущую поставку')
  if(typeof progressVendorLevel==='function'&&!progressAllowed(progressVendorLevel(j,k),true))return;d.vendors[j]=k;record('Контракт · '+v[0]);update()
 },(typeof progressVendorLevel==='function'?progressLabel(progressVendorLevel(j,k))+' ':'')+Math.round(v[1]*100)+'% базовой цены · отсрочка '+v[3]+' дн. · отношения '+Math.round(d.vendorTrust[j][k])+' / 100')).join('')).join('')+
 btn('В склад',link('stock'))
}
function peoplePanel(){
 let d=s.city.depth
 return hint('График влияет на зарплату, усталость и доступность. Утро 06–15, вечер 14–23, ночь 23–06. Без заданного графика ночной бариста назначается автоматически. Решения по команде продолжают действовать после выхода из игры.')+
 s.staff.filter(a=>!a.temp).map(a=>{let p=staffLife(a);return head(a.name+' · '+a.job)+line('Ресурс',Math.round(p.energy)+'%')+line('Выгорание',Math.round(p.burnout)+'%')+line('Рабочих дней',p.tenure)+
 '<div class="flex">'+[['full','Весь день'],['early','Утро'],['late','Вечер'],['night','Ночь']].map(([k,n])=>btn(n,()=>{if(!depthShiftChange(a,k))return notify('Стажёр пока без графика');update()},'',(p.nextShift||p.shift)===k?'primary':'')).join('')+'</div>'+(p.nextShift?hint('Со следующего открытия: '+({full:'весь день',early:'утро',late:'вечер',night:'ночь'})[p.nextShift]):'')+(typeof worldNightWorker==='function'&&worldNightWorker()===a?hint('Сегодня автоматически назначен на ночь. Изменить можно графиком.'): '')+line('Начисление за смену',money(depthShiftPay(a))) }).join('')+
 head('Отношения между коллегами')+
 s.staff.flatMap((a,i)=>s.staff.slice(i+1).map(b=>{let v=bond(a,b);return line(a.name+' / '+b.name,v.value>=73?'Сработались':v.value<32?'Конфликт':v.value<47?'Напряжение':'Нейтрально')})).join('')+
 head('Что осталось в памяти')+(d.memory.slice(0,12).map(m=>hint('День '+m.day+' · '+html(m.who)+'<br>'+html(m.result))).join('')||hint('Пока нет записей.'))+btn('Команда',link('team'))
}
function rarePanel(){
 let d=s.city.depth;depthMarket();return head('Частные объявления')+hint('Объявления обновляются раз в игровую неделю. Предложения ограничены в рамках этой карьеры; предметы меняют вид кофейни и её привлекательность. Это не общий серверный тираж. Тиражи не пополняются, если вещь уже у тебя.')+
 (d.market.filter(o=>o.until>=s.day&&!d.collection.includes(o.i)).map(o=>{let r=rareStock[o.i];return btn(r.name+' · '+money(o.price),()=>{if(depthBuy(o.i)){still='';update()}else notify('Объявление недоступно')},'До дня '+o.until+' · '+['','Необычный','Редкий','Очень редкий','Коллекционный'][r.rarity]+(r.kind==='bean'?' · особый контракт':' · облик зала'))}).join('')||hint('Ничего не осталось. Следующие объявления с дня '+(d.week*7+1)))+
 head('Твоя коллекция · '+d.collection.length+' / '+rareStock.length)+
 (d.collection.map(i=>{let r=rareStock[i];return r.kind==='bean'?line(r.name,'Контракт'):btn(r.name+(d.serials[i]?' № '+d.serials[i]:''),()=>{depthEquip(i);still='';update()},d.equipped?.[r.kind]===i?'В зале · снять':'На складе · установить')}).join('')||hint('Пока ни одного предмета.'))+
 head('История заведения')+line('Обслужено за всё время',d.sold)+line('Выручка за закрытые смены',money(d.sales))+line('Рекорд прибыльных смен',d.best)+line('Доверие владельца',Math.round(d.owner)+'%')+btn('Достижения',link('goals'))
}
// Presentation is derived from a live, bound case, never randomly detached from the room.
let rageLast=0,rageTimeout=0,rageCase='',rageToken=0
function rageCheck(){
 if(typeof document==='undefined'||typeof active==='undefined'||typeof pause==='undefined'||!s||offline||s.night||s.start||s.city.opening||s.city.failed||pause||active||document.hidden||speed>=30||s.city.depth.settings.rage===false)return
 let now=Date.now(),d=s.city.depth,at=absTime()
 if(now-rageLast<150000||at-d.angryAt<3600&&d.angryAt>=0)return
 let c=s.cases.find(c=>{
  if(c.day!==s.day||s.t-c.t>180||s.t<c.t||c.rage)return false
  let g=guestBy(c.guest),a=s.staff[c.actor]
  return ((c.kind==='social'&&c.socialLevel>=3&&(a||g&&inHall(g)))||(c.id==='redo'||c.id==='late')&&g?.stage==='angry'||c.id==='waiters'&&a&&waiting().length>=2||c.kind==='outburst'&&a&&waiting().length>=2||c.kind==='clash'&&a&&s.staff.some(b=>b.uid===c.other)&&waiting().length>=3||c.kind==='guestlife'&&c.issue==='spill'&&g?.stage==='drink'&&s.city.dirt>45)
 })
 if(!c)return
 c.rage=true;d.angryAt=at;rageLast=now
 rageCase=c.id;let el=$('rage');if(!el)return
 // Deterministic variety, without changing simulation RNG.
 const text=['БЛЯЯЯЯЯЯ!','ДА ПИЗДЕЕЕЦ!','ДА СКОЛЬКО МОЖНО?!'][Math.abs((s.day+c.t+c.who.length)%3)]
 el.innerHTML='<strong>'+text+'</strong>';el.hidden=false;el.dataset.phase='shout';el.setAttribute('aria-label',text)
 let token=++rageToken;clearTimeout(rageTimeout)
 rageTimeout=setTimeout(()=>{
  if(token!==rageToken)return
  el.hidden=true;el.innerHTML=''
  let live=has(rageCase);if(!live||active||s.night||document.hidden)return
  let box=$('rageSource');box.textContent=live.who+' · '+live.msg;box.hidden=false;box.dataset.go='case:'+live.id
  let target=live.guest?'case:'+live.id:'staff:'+live.actor
  let spot=buttons[target];if(spot)spot.classList?.add('rage-focus')
  setTimeout(()=>{if(token===rageToken){box.hidden=true;box.textContent='';spot?.classList?.remove('rage-focus')}},4600)
 },2000)
}
function rageDismiss(){rageToken++;clearTimeout(rageTimeout);$('rage').hidden=true;$('rageSource').hidden=true}
function guestLifeTick(){
 const d=s.city.depth,now=absTime()
 for(let c of [...s.cases])if(c.kind==='guestlife'){
  let g=guestBy(c.guest)
  if(!g||!inHall(g)){remove(c.id);continue}
  if(c.deadline&&c.deadline<=s.t){
   remove(c.id);feedback(false,'Просьба гостя так и осталась без ответа.');depthRemember(c,'пропущено')
   if(c.issue==='receipt')missedReceipt(g)
   else if(c.issue==='spill')s.city.dirt=clamp(s.city.dirt+4,0,100)
   else if(g.stage==='queue')g.patience=Math.max(150,s.t-g.born+5)
   else if(g.stage==='drink')g.end=Math.min(g.end,s.t+20)
  }
 }
 if(s.t%180!==0||s.cases.some(c=>c.kind==='guestlife')||d.cool.guest>now||s.cases.length>4)return
 const q=waiting(),guests=s.guests.filter(g=>inHall(g)&&!g.issue&&!g.bulk&&!g.guestLife&&!s.cases.some(c=>c.guest===g.id))
 let choices=[]
 for(let g of guests){
  let who=knownGuests[g.member]?.name||'Гость '+(g.stage==='drink'?'за столом':'у кассы')
  if(g.noCheck&&['paid','brew','pickup','drink'].includes(g.stage))choices.push({g,who,issue:'receipt',w:1.9,msg:'Чек можно? Мне за этот кофе ещё отчитываться на работе.'})
  if(g.stage==='queue'&&s.t-g.born>g.patience*.5&&q.length>=3)choices.push({g,who,issue:'rush',w:1.1,msg:pick(['А если без пенки, без сахара и без ожидания, получится быстрее?','Я на такси. Оно припарковалось дешевле, чем я тут стою.','Следующий за мной уже пьёт. У вас очередь по знаку зодиака?'])})
  if(g.stage==='drink'&&g.end-s.t>200){
   if(g.laptop&&q.length>=2&&firstTable()<0)choices.push({g,who,issue:'seat',w:.55,msg:'Я на звонке. Розетку можно не выключать? У меня там вся корпоративная культура.'})
   if(s.city.dirt>26||s.city.decay>38)choices.push({g,who,issue:'table',w:.8,msg:'Стол липнет. Скажите, это сироп или концепция?'})
   if(s.city.dirt>15&&rnd()<.17)choices.push({g,who,issue:'spill',w:.9,msg:'Я уронил стакан. Там на полу уже небольшой латте-макиато.'})
  }
 }
 if(!choices.length)return
 let weight=choices.reduce((n,x)=>n+x.w,0),roll=rnd()*(weight+8)
 for(let c of choices){roll-=c.w;if(roll>=0)continue
  let g=c.g,id='guestlife-'+g.id,deadline=s.t+(c.issue==='rush'?Math.min(150,Math.max(30,g.patience-(s.t-g.born))):180)
  if(g.stage==='drink')deadline=Math.min(deadline,g.end-5)
  bindGuest(id,c.who,c.msg,g,deadline);Object.assign(has(id),{kind:'guestlife',issue:c.issue});g.guestLife=true;d.cool.guest=now+1200
  if(c.issue==='spill'){s.city.dirt=clamp(s.city.dirt+18,0,100)}
  break
 }
}
function guestLifeStory(c,say){
 let g=guestBy(c.guest);if(!g||!inHall(g))return
 function good(msg){g.greeted=true;g.patience+=100;depthRemember(c,msg);return msg}
 function bad(msg){feedback(false,'На просьбу ответили отказом.');if(g.stage==='drink')g.end=s.t+25;else if(g.stage==='queue')g.patience=Math.min(g.patience,s.t-g.born+25);depthRemember(c,msg);return msg}
 if(c.issue==='receipt')say('Выдать чек','Чек получил.',()=>{giveReceipt(g);return good('«Вот, теперь можно объяснить бухгалтерии, почему я опоздал».')})
 if(c.issue==='rush'){
  if(s.floor.filter.n)say('Предложить быстрый фильтр','',()=>{if(g.stage!=='queue')return good('Заказ уже в работе.');if(!wantsFilter(g)){g.patience+=45;return good('Гость предпочёл свой напиток.')}if(!sellFilter(g))return false;return good('Забрал готовый фильтр.')})
  say('Поставить заказ в приоритет','',()=>{g.priority=true;g.patience+=140;for(let other of waiting())if(other!==g)other.patience=Math.max(140,other.patience-28);return good('Договорились. Остальные тоже заметили.')})
 }
 if(c.issue==='spill'||c.issue==='table')say('Убрать сейчас','',()=>{
  let a=s.staff.find(a=>a.job==='Мойщица'&&free(a))||s.staff.find(a=>a.job==='Бариста'&&free(a))||s.me
  if(!a||!free(a))return notify('Все заняты'),false
  if(!doHousework(a,'sweep'))return false
  return good(a.name+' взял(а) швабру. Гость подождёт.')
 },'Работник будет занят уборкой.')
 if(c.issue==='seat'){
  say('Разрешить ещё 10 минут','',()=>{g.end+=600;return good('«Огромное спасибо». За столом больше пока никого не будет.')})
  say('Предложить напиток навынос','',()=>{g.end=s.t+45;return good('Созвон перенёс в телефон. Стол скоро освободится.')})
 }
 say('Объяснить ситуацию','',()=>{let chance=clamp(.24+(s.rate-3)*.17+(g.manner==='Легко идёт на контакт'?.22:0)+(g.greeted?.12:0),.1,.85);return rnd()<chance?good('«Ладно. Спасибо, что подошёл хотя бы».'):bad('«Понял. В следующий раз зайду в другое место».')})
 say('Отказать','',()=>bad('Гость не стал спорить. В телефон что-то записал.'))
}
