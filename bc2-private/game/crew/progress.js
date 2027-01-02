// Per-venue career; all XP is tied to completed actions, not taps or purchases.
const oldCareerXP=[0,80,220,440,800,1300,2000,3000,4500,6500,9000,12000,15500,20000,25500,32000,39500,48000,58000,69500,82500,97000,113000,131000,151000,173000,197000,223000,250000,280000]
const careerXP=Array.from({length:30},(_,i)=>i===0?0:i===1?80:i===29?280000:Math.round((Math.pow(1.19,i)-1)/(Math.pow(1.19,29)-1)*280000/10)*10)
const careerCaps={service:110,manual:45,case:100,rush:65,close:65,achievement:100,story:80}
const careerSkills={team:['Команда','Скорость работы +2% за ступень'],service:['Сервис','Терпение гостей +12 сек. за ступень'],finance:['Закупки','Риск ошибок поставщика −0,3 п.п. за ступень'],brand:['Бренд','Посещаемость +2% за ступень']}
const careerUnlocks={1:'Базовый бар, обычные столы и напитки',2:'Альтернативные поставщики и чай',3:'Посудомойка и фреш',4:'Дизайнерская мебель, реклама и конкуренты',5:'Двухгруппная кофемашина, холодильная камера',6:'Особые контракты, матча',7:'Веранда и сложные отношения',8:'Редкие поставщики, воронка и блогеры',9:'Отборная коллекция',10:'Кухня, редкая мебель, наградной светильник',11:'Развитие поставщиков',12:'Продвинутое оборудование, вечернее меню',13:'Премиальная кофемашина',14:'Инвесторы и партнёры',15:'Возможность переезда',16:'Медийные истории',17:'Новые контакты',18:'Легендарные оформления, фестивали',19:'Сложные переговоры',20:'Легендарная мебель, наградной стол',21:'Трёхгруппное оборудование',22:'Профессиональные серии, бренд-партнёрства',23:'Новый этап мастерства',24:'Максимум контрактов',25:'Редчайшие сезонные машины',26:'Новая ступень мастерства',27:'Зрелая команда',28:'Авторитет в районе',29:'Последняя ступень',30:'Уникальный артефакт'}
const careerPrizes={10:{id:'career-light-10',name:'Светильник «Десять лет в запаре»',kind:'decor',tone:'#e1b45c',comfort:4,style:'loft'},20:{id:'career-table-20',name:'Стол «Двадцатая смена»',kind:'seat',tone:'#375f5b',comfort:7,style:'minimal'},30:{id:'career-30',name:'Артефакт «Всё ещё открыты»',kind:'decor',tone:'#b86154',comfort:8,style:'neon'}}
for(const a of Object.values(careerPrizes))furnitureCatalog.push({...a,cost:0,rare:3,rewardOnly:true,desc:'Исключительно за достижение уровня кофейни. Не продаётся в магазине.'})
function progressState(){
 const p=s.city.progress??={xp:0,points:0,skills:{},claimed:[],history:[],sources:{},spent:0,offlineSpent:0,test:false}
 if(!p.curve){let x=clamp(Number(p.xp)||0,0,280000),i=oldCareerXP.findLastIndex(v=>v<=x);p.xp=i>=29?280000:Math.round(careerXP[i]+(careerXP[i+1]-careerXP[i])*(x-oldCareerXP[i])/(oldCareerXP[i+1]-oldCareerXP[i]));p.curve=2}
 p.xp=clamp(Number(p.xp)||0,0,careerXP.at(-1));p.skills??={};p.claimed??=[];p.history??=[];p.sources??={};p.points??=0
 const stamp=new Date(Date.now()+10800000).toISOString().slice(0,10)
 if(p.stamp!==stamp){p.stamp=stamp;p.spent=0;p.offlineSpent=0}
 if(p.gameDay!==s.day){p.gameDay=s.day;p.sources={}}
 return p
}
function progressFromXP(x){let l=1;while(l<30&&x>=careerXP[l])l++;return l}
function progressLevel(){return progressFromXP(Math.max(0,Number(s.city.progress?.xp)||0))}
function progressOwner(){return !!(s.ownerTestCredit==='bc2.owner.test.credit.2027-01'||s.city.season?.owner)}
function progressAccess(){return progressOwner()&&s.city.progress?.test?30:progressLevel()}
function progressAllowed(n=1,warn=false){if(progressAccess()>=n)return true;if(warn&&typeof notify==='function')notify('Откроется на уровне '+n);return false}
function progressLabel(n){return progressAllowed(n)?'':' · Ур. '+n}
function progressItemLevel(id){
 const prize=Object.entries(careerPrizes).find(([,v])=>v.id===id);if(prize)return Number(prize[0])
 const m=coffeeModels.find(x=>x.id===id),i=coffeeModels.indexOf(m)
 if(m)return m.rewardOnly?Math.max(m.groups>=3?25:5,[1,5,12,20][m.rank??2]||12):i<5?[1,1,5,13,21][i]:Math.max(m.groups>=3?21:m.groups===2?5:1,[1,4,10,22][m.rank??0]||1)
 const f=furnitureCatalog.find(x=>x.id===id);if(f)return [1,4,10,20][f.rare]||1
 const a=typeof shopItem==='function'?shopItem(id):null;return a?[1,4,9,18][a.rarity]||1:1
}
function progressMenuLevel(i){return [1,1,1,1,1,3,2,6,8,10,12][i]||1}
function progressVendorLevel(j,k){return k===0?1:k===1?2+(j%3):6+j*2}
function progressUpgradeLevel(k){return ({sink:3,kitchen:10,cold:5,patio:7,mural:4})[k]||1}
function progressStoryLevel(k){return ({road:3,rival:4,regular:5,complaint:6,affair:7,star:9,chat:12,investor:14,viral:16,fans:18,festival:18,branddeal:22})[k]||1}
function progressSkill(k){return Math.max(0,Math.min(5,s.city.progress?.skills?.[k]||0))}
function progressLog(p,msg){p.history.unshift({day:s.day,text:msg});p.history.length=Math.min(40,p.history.length)}
function progressReward(l){
 const p=progressState();if(p.claimed.includes(l))return
 p.claimed.push(l);const cash=1200+l*800;s.cash+=cash
 if(l%2===0)p.points++
 const prize=careerPrizes[l];if(prize){const e=estate();(e.storage??=[]).push(makeItem(prize.id,0,0,0,0));syncEstate()}
 const contact=({2:[0,1],5:[1,1],8:[1,2],12:[3,2],18:[4,2],24:[0,2]})[l];if(contact){let [j,k]=contact;s.city.depth.vendorTrust[j][k]=Math.min(100,s.city.depth.vendorTrust[j][k]+10);progressLog(p,'Новый контакт: '+vendorGroups[j].vendors[k][0]+' · доверие +10')}
 progressLog(p,'Уровень '+l+' · '+money(cash)+(l%2===0?' + очко навыка':'')+(prize?' + '+prize.name:''))
 if(typeof record==='function')record('Кофейня достигла уровня '+l+' · '+money(cash))
 if(!offline){p.flash=l;if(typeof notify==='function')notify('Уровень '+l+'! '+careerUnlocks[l])}
}
function progressEarn(source,raw){
 if(!careerCaps[source]||!Number.isFinite(raw)||raw<=0)return 0
 const p=progressState(),before=progressLevel(),used=p.sources[source]||0
 let n=Math.max(0,Math.min(raw,careerCaps[source]-used,careerXP.at(-1)-p.xp))
 if(!n)return 0
 const factor=offline?.5:1
 n=Math.min(n,Math.max(0,400-(p.spent||0))/factor,offline?Math.max(0,200-(p.offlineSpent||0))/factor:Infinity)
 const earned=n*factor;if(!earned)return 0
 p.sources[source]=used+n;p.xp+=earned;p.spent=(p.spent||0)+earned;if(offline)p.offlineSpent=(p.offlineSpent||0)+earned
 for(let l=before+1;l<=progressLevel();l++)progressReward(l)
 return earned
}
function progressResolve(c){if(!c||c.careerResolved)return;c.careerResolved=true;progressEarn(c.kind==='social'? 'case':'case',c.kind==='openingShift'?12:8)}
function progressClose(v){let p=progressState();if(p.closedDay===s.day)return;p.closedDay=s.day;if(v.served>0)progressEarn('close',Math.min(65,8+v.served*.35+(v.delta>0?12:0)))}
function progressCarry(l){const p=progressState();p.xp=careerXP[Math.max(1,l-2)-1];p.claimed=Array.from({length:Math.max(0,progressLevel()-1)},(_,i)=>i+2);progressLog(p,'Банкротство: потеряно до двух уровней.')}
const staffXP=[0,35,100,220,450,800,1300,2100,3200,4800]
function progressStaffLevel(a){const p=staffLife(a);return staffXP.filter(n=>n<=(p.xp||0)).length}
function progressStaffEarn(a,n=1){if(!a||a===s.me)return;const p=staffLife(a);p.xp=Math.min(staffXP.at(-1),(p.xp||0)+n)}
function progressStaffMorning(a){if(a.job!=='Бариста'||a.lead||a.temp||progressAccess()<5||progressStaffLevel(a)<6||a.trust<65||a.skill<65||s.staff.some(q=>q.lead&&q.job==='Бариста'))return;if(rnd()<.06){a.lead=true;a.pay+=900;note(a,'Дорос до старшего бариста.');record(a.name+' стал старшим бариста. Ставка +900 ₽.');}}
function progressDemandFactor(){let l=progressLevel();return Math.pow(20,(l-1)/29)}
function progressPanel(){
 const p=progressState(),l=progressLevel(),xp=Math.floor(p.xp),next=careerXP[l],earned=xp-careerXP[l-1],need=next-careerXP[l-1],test=progressOwner()&&p.test
 return head('Уровень кофейни · '+l+' / 30')+'<div class="career-bar"><span style="width:'+(l===30?100:Math.max(0,100*earned/need))+'%"></span></div>'+line('Опыт',l===30?'Максимум':xp.toLocaleString('ru-RU')+' / '+next.toLocaleString('ru-RU'))+(l<30?line('До следующего',Math.ceil(next-p.xp)+' XP'):'')+hint('Опыт за реальные обслуженные заказы, выполненную работу, решение проблем, развитие сюжета и результаты смены. Офлайн ×0,5. Суточный максимум защищает от фарма.')+line('Известность уровня','+'+Math.round((progressDemandFactor()-1)*100)+'% к спросу')+line('Сегодня получено',Math.floor(p.spent||0)+' / 400 XP')+line('Из них офлайн',Math.floor(p.offlineSpent||0)+' / 200 XP')+
 (progressOwner()?btn(test?'Выключить тест доступа':'Тест: доступ ко всем 30 уровням',()=>{p.test=!p.test;update()},'Только владелец. Не выдаёт опыт, деньги или награды.'): '')+
 head('Навыки управляющего · '+p.points+' оч.')+Object.entries(careerSkills).map(([k,[name,desc]])=>btn(name+' · '+progressSkill(k)+'/5',()=>{if(!p.points||progressSkill(k)>=5)return notify('Нет свободных очков или навык максимальный');p.points--;p.skills[k]=progressSkill(k)+1;update()},desc)).join('')+
 head('Путь кофейни')+Object.entries(careerUnlocks).map(([n,t])=>line('Ур. '+n,t,Number(n)<=l?'good':'')).join('')+
 head('Полученные награды')+(p.history.map(v=>hint('День '+v.day+' · '+html(v.text))).join('')||hint('Пока нет.'))
}
function progressHud(){const el=$('levelHud');if(!el)return;const p=progressState(),l=progressLevel(),f=l===30?100:Math.floor(100*(p.xp-careerXP[l-1])/(careerXP[l]-careerXP[l-1]));if(el.dataset?.career!==l+':'+f){if(el.dataset)el.dataset.career=l+':'+f;el.innerHTML='<strong>Ур. '+l+'</strong><span class="career-tiny"><i style="width:'+f+'%"></i></span>';}if(p.flash){el.classList?.add('career-flash');delete p.flash;setTimeout(()=>el.classList?.remove('career-flash'),1600)}}
Object.assign(longStories,{
 festival:{group:'outside',title:'Фестиваль на районе',who:'Организаторы фестиваля',days:[14,30],cost:18000,signals:['Районный фестиваль предложил место. Смету пришлют после встречи.','Организаторы меняют требования. Поставки придётся пересчитать.','Последняя неделя перед фестивалем. Кто-то уже напечатал афиши без согласования.'],choices:['Запросить договор и расчёт потока','Оплатить участие и подготовить команду','Не обещать ничего до последнего'],causes:['Поток завысили для спонсоров.','Площадка оказалась удачной, но логистика подвела.','Организаторы нашли дополнительное финансирование.'],good:'Участие принесло новых постоянных гостей.',bad:'Смета и реальность не встретились. Район о нас всё равно знает.'},
 branddeal:{group:'outside',title:'Логотип на стаканах',who:'Представитель бренда',days:[20,45],cost:24000,signals:['Бренд хочет коллаборацию. Процент и эксклюзивность пока не обсуждались.','Партнёр прислал третью версию договора и хочет своё оформление на баре.','Принять финальные условия просят сегодня. У команды уже есть мнение.'],choices:['Проверить требования и цифры','Вложиться в оформление и юриста','Оставить всё как есть'],causes:['В договоре спрятали эксклюзивность.','Партнёр переоценил охваты.','Партнёр действительно искал долгий контракт.'],good:'Коллаборация укрепила спрос и принесла новые контакты.',bad:'Сотрудничество не окупилось: пришлось объясняться с постоянниками.'}
})
