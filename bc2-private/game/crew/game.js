const icons={
sun:'M8 7H16V9H18V16H16V18H8V16H6V9H8Z M12 1V5M12 20V24M1 12H4M20 12H24M3 3L6 6M18 18L21 21M3 21L6 18M18 6L21 3',
moon:'M20 17A10 10 0 0 1 7 4Q5 18 20 17Z',
wallet:'M21 7H4A2 2 0 0 1 4 3H18V7M2 5V19Q2 21 4 21H21V7M22 11H15V16H22Z',
star:'M12 2L15 9H22L17 14L18 21L12 17L6 21L7 14L2 9H9Z',
settings:'M3 6H8M13 6H21M3 17H14M19 17H21M8 3H13V9H8ZM14 14H19V20H14Z',
phone:'M6 2H18V22H6ZM9 5H15M10 19H14',
team:'M7 3H13V10H7ZM2 21V16L5 13H15L18 16V21ZM17 4H20V10H17M19 13L22 16V20',
stock:'M2 7L12 2L22 7V17L12 22L2 17ZM2 7L12 12L22 7M12 12V22M7 5L17 10V14',
menu:'M3 6H17V14Q17 18 13 18H7Q3 18 3 14ZM17 8H21V13H17M1 21H20M7 1V4M12 1V4',
finance:'M5 2L8 4L12 2L16 4L19 2V22L16 20L12 22L8 20L5 22ZM8 9H16M8 13H16M8 17H13',
shop:'M4 10V21H20V10M2 10L5 3H19L22 10L19 12L15 10L12 12L9 10L5 12ZM9 21V15H15V21',
search:'M10 3A7 7 0 1 1 10 17A7 7 0 1 1 10 3Z M15 15L22 22',right:'M9 5L16 12L9 19',back:'M15 5L8 12L15 19',close:'M5 5L19 19M5 19L19 5'}
const icon=k=>'<svg width="24" height="24" viewBox="0 0 24 24" fill="'+(k==='star'?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.85" stroke-linejoin="round"><path d="'+icons[k]+'"/></svg>'
document.querySelectorAll('[data-i]').forEach(x=>x.innerHTML=icon(x.dataset.i))
const key=('bc2.closed.'+String(globalThis.BC2_TEST_UID||'guest')+'.'+'bc2.print.1'), face=i=>'<canvas width="100" height="100" class="face" data-face="'+i+'"></canvas>',html=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;'),M=money
let speed=1,pause=false,active='',historyStack=[],handlers=[],payload,cart=baseCart(),dirty='',clock=0,prev=0,awayText='',timer,ac
function save(){try{const last=Date.now();localStorage.setItem(key,JSON.stringify({...s,last,pause}));s.last=last}catch{notify('Браузер не разрешил сохранить игру')}}
// Owner's one-time test credit. The bearer key is never part of the published source.
const ownerCreditHash='8b743a92fe3e7ee4b6367a51a28d387ff80c199ceb468d5869506e82e985e3b7', ownerCreditKey='bc2.owner.test.credit.2027-01', ownerCreditAmount=5000000
let ownerCreditBusy=false,ownerCreditEligible=false
async function ownerCreditValid(token){
 if(typeof token!=='string'||!/^[-_A-Za-z0-9]{43}$/.test(token)||!globalThis.crypto?.subtle)return false
 const bytes=new TextEncoder().encode(token),digest=await crypto.subtle.digest('SHA-256',bytes)
 return Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')===ownerCreditHash
}
function ownerCreditToken(){try{return new URLSearchParams(location.hash.slice(1)).get('owner-credit')}catch{return null}}
function clearOwnerCreditLink(){try{const u=new URL(location.href),p=new URLSearchParams(u.hash.slice(1));p.delete('owner-credit');u.hash=p.toString();history.replaceState(null,'',u.href)}catch{}}
function writeOwnerCredit(state,storage,paused,now=Date.now()){
 // Grant and ledger marker in the SAME save write, so an interrupted transaction cannot credit twice.
 // Also keep a separate browser marker to prevent redeeming a second career after archiving.
 const existing=JSON.parse(storage.getItem(key)||'null')
 if(!existing||existing.v!==2||!state||state.v!==2||!Number.isFinite(state.cash))return 'no-save'
 if(storage.getItem('bc2.closed.'+String(globalThis.BC2_TEST_UID||'guest')+'.'+ownerCreditKey)==='used'||existing.ownerTestCredit===ownerCreditKey||state.ownerTestCredit===ownerCreditKey)return 'used'
 const next={...state,cash:state.cash+ownerCreditAmount,ownerTestCredit:ownerCreditKey,last:now,pause:paused,
 log:[{text:'Тестовый капитал владельца · +5 000 000 ₽ (без кредита)',day:state.day,t:state.t},...(state.log||[])].slice(0,120)}
 storage.setItem(key,JSON.stringify(next))
 Object.assign(state,next)
 try{storage.setItem('bc2.closed.'+String(globalThis.BC2_TEST_UID||'guest')+'.'+ownerCreditKey,'used')}catch{}
 return 'credited'
}
async function redeemOwnerCredit(){
 const token=ownerCreditToken()
 if(!token||ownerCreditBusy||!gameInitialized)return
 ownerCreditBusy=true
 try{
  if(!await ownerCreditValid(token)){clearOwnerCreditLink();notify('Недействительный ключ владельца');return}
  if(!ownerCreditEligible){notify('Открой существующее сохранение для начисления');return}
  const apply=()=>writeOwnerCredit(s,localStorage,pause)
  const result=globalThis.navigator?.locks?.request?await navigator.locks.request(ownerCreditKey,apply):apply()
  if(result==='credited'){clearOwnerCreditLink();if(active)render();topBar();notify('Тестовый капитал +5 000 000 ₽');if(typeof redeemOwnerSeason==='function')redeemOwnerSeason()}
  else if(result==='used'){clearOwnerCreditLink();notify('Тестовый капитал уже начислялся')}
  else notify('Существующее сохранение не найдено')
 }catch{notify('Начисление не удалось сохранить. Открой ссылку снова.')}
 finally{ownerCreditBusy=false}
}
window.addEventListener('hashchange',()=>redeemOwnerCredit())
function catchUp(last){
 if(!last)return
 if(pause||s.start||s.city.opening||s.city.failed){if(Date.now()-last>12000){s.city.summary=pause?'Офлайн-смена не шла: игра оставлена на паузе.':'Офлайн-смена не шла: кофейня ещё не открылась или закрыта.';s.city.unread=true}return}
 let elapsed=Math.min(172800,(Date.now()-last)/1000)
 if(elapsed<12)return
 let start=s.cash,t=s.day,b=s.stats.sales,miss=s.stats.lost,xp=typeof progressState==='function'?progressState().xp:0,hadStaff=s.staff.some(a=>a.job==='Бариста')
 run(elapsed*1.5,true)
 let days=s.reports.filter(d=>d.day>=t),today=s.night?[]:[s.stats],all=days.concat(today)
 s.city.summary='За время отсутствия выручка '+M(all.reduce((v,r)=>v+r.sales,0)-b)+'. На счёте '+(s.cash-start>=0?'+':'')+M(s.cash-start)+'. Потеряно гостей · '+(all.reduce((v,r)=>v+r.lost,0)-miss)+'. '+(s.broken?'Машина встала. ':'')+(s.city.slips.some(x=>!x.resolved)?'Нужна сверка поставок. ':'')+(s.cases.length?'Осталось вопросов · '+s.cases.length:'')
 s.city.summary+=' · Прошло в игре: '+Math.floor(elapsed*1.5/3600)+' ч.'+(typeof progressState==='function'?' Опыт: +'+Math.floor(progressState().xp-xp)+' XP (×0,5).':'')+(!hadStaff?' В начале отсутствия не было бариста.':'');s.city.unread=true;record(s.city.summary);save()
 awayText='Пока тебя не было · '+(s.cash-start>=0?'+':'')+M(s.cash-start)+' на счёте. В телефоне — журнал смены.'
}
function load(){
 try{let old=JSON.parse(localStorage.getItem(key));if(old?.v===2){s=old;initFloor();pause=!!s.pause;catchUp(s.last);if(typeof firstShiftArm==='function')firstShiftArm();return true}}catch{}fresh();return false
}
notify=msg=>{
 if(offline||!msg)return
 const brief=String(msg).split('\n')[0]
 if(brief.startsWith('Новый отзыв'))return
 let pn=$('panelNotice');clearTimeout(timer)
 if(active&&pn){pn.hidden=false;pn.textContent=brief;timer=setTimeout(()=>{pn.hidden=true;pn.textContent=''},4000)}
 else{$('toast').textContent=brief;timer=setTimeout(()=>$('toast').textContent='',2200)}
}
sound=kind=>{if(!s.fx||!ac)return
 try{let b=ac.createOscillator(),gain=ac.createGain(),t=ac.currentTime;b.type='sine';b.frequency.value=kind==='urgent'?370:kind==='cash'?910:640;b.frequency.exponentialRampToValueAtTime(kind==='urgent'?860:kind==='cash'?1450:470,t+.09);gain.gain.setValueAtTime(kind==='urgent'?.075:.043,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.22);b.connect(gain);gain.connect(ac.destination);b.start();b.stop(t+.23)}catch{}}
function music(){let v=$('song');v.volume=.29;if(s.music&&!document.hidden)v.play().catch(()=>{});else v.pause()}
const due=()=>s.owed+s.debts.reduce((v,d)=>v+d.n,0)
const actName=a=>!depthShiftAllowed(a)&&!a.work?'Вне смены':a.away?'Пробная окончена':a.until>s.t?a.reason:a.work?({pay:'На кассе',brew:'Готовит заказ',clean:'Убирает стол',batch:'Готовит для офиса',pack:'Собирает стаканы',wash:'Моет посуду',cook:'Готовит блюдо',sweep:'Моет пол'})[a.work.type]:s.night?'Дома':'Готовится к смене'
const date=()=>new Date(Date.UTC(2026,6,2+s.day)).toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'short',timeZone:'UTC'}).replaceAll('.','').toUpperCase()
const tabsBC=[['phone','Телефон','phone'],['team','Команда','team'],['stock','Склад','stock'],['menu','Меню','menu'],['finance','Финансы','finance'],['layout','Интерьер','shop']]
const routeGroups={long:'phone',longlog:'phone',social:'phone',sociallog:'phone',listen:'phone',culture:'business',phone:'phone',case:'phone',result:'phone',visitor:'phone',office:'phone',officeBill:'phone',shift:'phone',doors:'phone',outreach:'phone',filter:'phone',table:'phone',clock:'phone',end:'phone',analytics:'phone',return:'phone',team:'team',staff:'team',jobs:'team',people:'team',fire:'team',coach:'team',stock:'stock',vendors:'stock',lots:'stock',lot:'stock',receive:'stock',quick:'stock',layout:'layout',furn:'layout',furnmarket:'layout',furnstorage:'layout',furnsale:'layout',furncolor:'layout',placement:'layout',renovate:'layout',surface:'layout',materials:'layout',design:'layout',workplan:'layout',equipment:'layout',equipbuy:'layout',inspect:'layout',premises:'layout',kitchen:'layout',sink:'layout',refit:'layout',opening:'layout',rarities:'layout',machine:'layout',gear:'layout'}
Object.assign(routeGroups,{culture:'finance',business:'finance',shop:'finance',menu:'menu',kitchen:'menu',chat:'phone',book:'phone',settings:'finance',backup:'finance',reviews:'finance',reply:'finance',rules:'phone',goals:'finance',friends:'finance',postcard:'finance',career:'finance',strategy:'finance',loan:'finance',checks:'finance'})
Object.assign(routeGroups,{rush:'phone',tasks:'phone',journal:'phone',stafflist:'team',payroll:'team',stockorder:'stock',inventory:'stock',autobuy:'stock',bills:'finance',pricelist:'menu',stoplist:'menu',costs:'menu',moneyreport:'finance',ads:'phone',upgrades:'layout',roomplan:'layout',directory:'',culture:'phone',reviews:'phone',shop:'layout',backupconfirm:'finance',restore:'finance',erase:'finance',venue:'finance',sale:'finance',skip:'phone',legal:'finance',reset:'finance'})
Object.assign(routeGroups,{relief:'team',progress:'finance',firstshift:'phone',catalog:'layout',merchitem:'layout',collection:'layout',season:'phone',seasoninventory:'phone',district:'phone'})
function groupBC(k){return routeGroups[k]??'finance'}
function activeGroupBC(){let current=active.split(':')[0];if(current==='directory')return '';if(tabsBC.some(([k])=>k===current))return current;for(let i=historyStack.length-1;i>=0;i--){let from=historyStack[i][0].split(':')[0];if(from==='directory')break;if(tabsBC.some(([k])=>k===from))return from}return groupBC(current)}
function tabMarkup(panel=false){
 const n=s.cases.length+Number(!!s.city.unread)+longUnread(),pending=s.city.slips.filter(x=>!x.resolved).length
 return tabsBC.map(([k,t,i])=>{let badge=k==='phone'?n:k==='stock'?pending:k==='team'?Number(!!s.candidate||has('offer')):0;return '<button data-tab="'+k+'" '+(panel&&activeGroupBC()===k?'aria-current="page"':'')+'><i><canvas width="24" height="24" aria-hidden="true" data-tool="'+i+'"></canvas>'+(badge?'<em>'+badge+'</em>':'')+'</i><span>'+t+'</span></button>'}).join('')
}

// Navigation catalog: one definition powers six hubs and the universal action finder.
const navGroups={
 phone:[
  ['Смена',[
   ['tasks','Проблемы и задачи','Открытые вопросы, срочные ситуации','события косяки инциденты уведомления'],
   ['longlog','Переписка','Долгие сюжеты, сообщения','инвестор аренда сюжет чат письма'],
   ['sociallog','Разговоры в зале','Реплики гостей и команды','юмор подслушать диалоги'],
   ['journal','Журнал смены','Что случилось и когда','история записи события'],
   ['return','Пока тебя не было','Отчёт за отсутствие','офлайн заработок косяки']]],
  ['Управление залом',[
   ['shift','План смены','Очередь, выдача, рабочие правила','запара заказы бар сборка касса'],
   ['doors','Вход и режим работы','Открыть, ограничить поток, формат','закрыть двери гости поток'],
   ['clock','Время и пауза','Скорость, пропуск часа, закрытие','ускорение перемотка ночь закрыть смену закончить день'],
   ['filter','Приготовить фильтр','Партия, остаток, выдача','термос кофе чёрный brew'],
   ['outreach','Связаться с офисом','Заказы соседей, переговоры','офисники двадцать стаканов опт'],
   ['office','Текущий офисный заказ','Приготовление, упаковка, выдача','стаканы большой заказ'],
   ['officeBill','Последний офисный заказ','Итог обслуживания и выручка','отчет офис заказ'],
   ['opening','Подготовка к открытию','Чек-лист, стойка, запуск','начать открыться ремонт старт']]],
  ['Гости',[
   ['book','Постоянные гости и бонусы','Лояльность и знакомые лица','баллы скидки постоянники'],
   ['reviews','Отзывы и рейтинг','Оценки, жалобы, ответы','яндекс репутация негатив'],
   ['culture','Атмосфера кофейни','Стиль общения и сервис','юмор грубость характер политика'],
   ['ads','Реклама','Листовки, блогеры, продвижение','маркетинг привлечь гости реклама']]]
 ],
 team:[
  ['Сотрудники',[
   ['jobs','Собеседования и найм','Вакансии, кандидаты, пробная смена','нанять поиск персонал стажировка кандидат бариста мойщица повар'],
   ['relief','Срочная подмена','Подменный бариста сегодня, контакты, вызов команды','не вышел не вышла отсутствие замена срочно подмена'],
   ['stafflist','Сотрудники','Управление, дисциплина, увольнение','штат похвалить наказать штраф обучение тренинг чемпионат назначить старший'],
   ['people','График и смены','Рабочие дни, нагрузка, отношения','расписание выгорание выходной нагрузка'],
   ['payroll','Зарплата','Ставки и задолженность','зп выплаты долг персоналу']]],
  ['Организация работы',[
   ['rules','Свои правила','Автоматизация решений команды','делегировать автодействия старший рутина'],
   ['shift','Рабочие задачи','Касса, бар, сборка, помощь','помочь подменить очередь план смены'],
   ['culture','Дисциплина и стиль общения','Правила грубости и сервиса','манеры управлять коллективом'],
   ['sink','Уборка и мойка','Посуда, пол, чистота','мойщица грязь уборка']]]
 ],
 stock:[
  ['Закупки',[
   ['stockorder','Заказать продукты','Плановый заказ к открытию','закупка заказать кофе зерно молоко овощи фрукты десерт поставка'],
   ['quick','Докупить продукты','Срочно, в течение смены','купить молоко апельсин кофе зерно закончился магазин'],
   ['vendors','Поставщики','Контракты, цены, отсрочки','найти поставщика сменить договор'],
   ['autobuy','Автозаказ','Настройка автоматической закупки','автоматизация автопоставка']]],
  ['Приёмка и хранение',[
   ['inventory','Остатки и сроки годности','Партии, списания, продажа соседям','склад продукты холодильник остатки просрочка списать'],
   ['receive','Приёмка и накладные','Недовоз, документы, расхождения','сверить накладная привезли поставка'],
   ['bills','Оплата поставок','Неоплаченные счета и долги','заплатить поставщик счета накладные']]]
 ],
 menu:[
  ['Продажи',[
   ['pricelist','Меню и цены','Изменить цену напитка или блюда','прайс кофе капучино латте эспрессо чай матча наценка'],
   ['stoplist','Стоп-лист','Снять или вернуть позицию','нет продукта убрать отключить блюдо продажа'],
   ['costs','Себестоимость','Сырьё, рецепт, доля затрат','фудкост калькуляция ттк маржа процент']]],
  ['Производство',[
   ['filter','Фильтр и альтернативы','Приготовить партию кофе','воронка черный термос'],
   ['kitchen','Кухня и еда','Завтраки, ужины, запуск кухни','повар пашот тост блюда меню'],
   ['inventory','Наличие продуктов','Проверить сырьё и сроки','остатки молоко кофе десерты']]]
 ],
 finance:[
  ['Деньги',[
   ['progress','Уровень кофейни','Опыт, навыки, награды и открытия','xp уровни прогресс прокачка'],
   ['moneyreport','Выручка и расходы','Результат смены, прибыль, себес','баланс касса выручка отчет прибыль доход'],
   ['bills','Счета и долги','Оплатить поставщика или обязательства','кредит долг аренда отсрочка оплатить платеж'],
   ['payroll','Зарплата','Выплаты персоналу','зп долг зарплата ставка'],
   ['loan','Банк и кредит','Заявка, перенос платежа','заем займ кредит банк'],
   ['checks','Чеки и Z-отчёты','История смен и фискальные чеки','касса налоговая чек отчет z з отчеты']]],
  ['Планирование',[
   ['analytics','Посещаемость и аналитика','Спрос, очередь, продажи по часам','график гости поток статистика запара'],
   ['strategy','Финансовый план','Прогноз денег и цель','неделя бюджет стратегия'],
   ['ads','Реклама и продвижение','Листовки и блогеры','реклама маркетинг продвижение'],
   ['goals','Достижения','Награды, рейтинг, цель кофейни','кубок хорошее место идеал']]],
  ['Управление',[
   ['career','Помещения и карьера','Архив, смена точки, продажа','переехать аренда купить кофейню продать помещение'],
   ['friends','В гости','Показать своё заведение','друг поделиться открытка'],
   ['settings','Настройки','Звук, эффекты, время','музыка уведомления скорость'],
   ['backup','Сохранение и перенос игры','Резервная копия, импорт','сейв экспорт импорт восстановить прогресс'],
   ['legal','Правила и конфиденциальность 18+','Возраст и хранение данных','согласие legal приватность'],
   ['reset','Начать новую карьеру','С подтверждением и архивом текущей','новая игра сначала перезапуск сброс']]]
 ],
 layout:[
  ['Мебель',[
   ['furnmarket','Купить мебель','Столы и стулья, диваны, декор','купить стул стулья стол столик диван кресло мебель фикус растение декор'],
   ['roomplan','Расстановка и моя мебель','Передвинуть, починить, продать','переставить поставить двигать мебель стол стул восстановить продать'],
   ['furnstorage','Склад мебели','Поставить хранящиеся предметы','склад мебель убрать поставить хранения'],
   ['rarities','Редкие предметы','Коллекция и частные объявления','редкость уникальный предмет коллекция']]],
  ['Ремонт и стиль',[
   ['renovate','Ремонт','Пол, стены, отделка и износ','починить ремонт восстановить плитка стены пол'],
   ['design','Дизайн и материалы','Стиль, цвета, интерьер','лофт минимализм покраска материалы'],
   ['inspect','Осмотр помещения','Состояние и дефекты','износ грязь помещение осмотреть'],
   ['premises','Расширение и зоны','Мойка, кухня, склад, веранда','пристройка веранда установить кухня склад']]],
  ['Оборудование',[
   ['equipment','Кофемашины','Модели, покупка, лизинг','купить кофе машину кофемашина эспрессо группа'],
   ['machine','Обслуживание кофемашины','Износ, ремонт, профилактика','мастер поломка сервис промывка'],
   ['workplan','Бар и рабочие посты','Расположение кассы, выдачи, мойки','стойка касса перенести бар коммуникации'],
   ['upgrades','Оборудование и улучшения','Авточек, вода, кофемолка, вывеска','купить кофемолка фильтр вода автоматизация улучшения'],
   ['sink','Мойка и пол','Посудомойка, уборка, чистота','грязь мойка посуда пол'],
   ['kitchen','Кухня','Обустроить и запустить','повар кухня ремонт готовить']]]
 ]
}
function unavailableIngredients(){return goods.filter((_,i)=>amount(i)<=0&&dishes.some((d,j)=>inMenu(j)&&d[2][i]>0)).length}
const navStatus={
 tasks:()=>s.cases.length?s.cases.length+' открыто':'Нет проблем',
 longlog:()=>longUnread()?longUnread()+' новых':'',
 jobs:()=>has('offer')?'Решение по стажировке':s.candidate?'Отклик · '+s.candidate.name:s.trial?'Пробная смена':s.search?'Идёт поиск':'',
 stafflist:()=>s.staff.length+' в команде',
 people:()=>s.staff.filter(a=>depthShiftAllowed(a)&&!a.away).length+' на смене',
 payroll:()=>s.owed?'Долг '+M(s.owed):'',
 stockorder:()=>s.order.length?'Заказ в пути':'',
 receive:()=>{let n=s.city.slips.filter(x=>!x.resolved).length;return n?n+' на сверку':''},
 inventory:()=>{let n=unavailableIngredients();return n?n+' закончились':''},
 autobuy:()=>s.city.autoBought?(s.city.auto?'Включён':'Выключен'):'',
 bills:()=>s.debts.length?M(s.debts.reduce((v,d)=>v+d.n,0)):'',
 stoplist:()=>{let n=dishes.filter((_,i)=>s.city.enabled[i]===false||inMenu(i)&&!available(i)).length;return n?n+' недоступно':''},
 reviews:()=>s.rate.toFixed(1)+' / 5',
 clock:()=>pause?'Пауза':s.night?'Закрыто':speed+'×',
 equipment:()=>machineSpec().name,
 machine:()=>s.broken?'Нужен ремонт':Math.floor(s.wear)+'% износ',
 furnstorage:()=>estate().storage.length?estate().storage.length+' на складе':'',
 ads:()=>s.ad>s.t?'До '+time(s.ad):'',
 opening:()=>s.city.opening?'До открытия':'',
 return:()=>s.city.unread?'Новый отчёт':'',
 office:()=>contract()?progressTitle(contract()):'Нет заказа'
}
const navUrgent={
 tasks:()=>s.cases.length>0,longlog:()=>longUnread()>0,jobs:()=>!!s.candidate||has('offer'),
 receive:()=>s.city.slips.some(x=>!x.resolved),payroll:()=>s.owed>0,machine:()=>s.broken,
 inventory:()=>unavailableIngredients()>0,return:()=>s.city.unread,opening:()=>s.city.opening
}
function navEntry(row,search=false){
 const [to,label,desc]=row,status=navStatus[to]?.()||'',urgent=navUrgent[to]?.()
 return '<button class="nav-entry'+(urgent?' urgent':'')+'" data-go="'+to+'"><span class="nav-entry-text"><b>'+html(label)+'</b><small>'+html(desc)+'</small></span>'+'<span class="nav-state"'+(!status?' hidden':'')+'>'+html(status)+'</span>'+'</button>'
}
function refreshNavStatuses(){
 if(!active)return
 for(let el of document.querySelectorAll('#body .nav-entry')){
  let to=el.dataset.go,status=navStatus[to]?.()||'',node=el.querySelector('.nav-state')
  if(node&&node.textContent!==status)node.textContent=status
  if(node)node.hidden=!status
  el.classList.toggle('urgent',!!navUrgent[to]?.())
 }
}
function navGroup(title,rows){rows=rows.filter(r=>r[0]!=='opening'||s.city.opening);return rows.length?'<section class="nav-group">'+head(title)+'<div class="nav-entries">'+rows.map(r=>navEntry(r)).join('')+'</div></section>':''}
function menuOverview(k){
 let top=''
 if(k==='phone'){if(s.city.opening)top=btn('Продолжить подготовку к открытию',link('opening'),'Чек-лист перед первой сменой','primary')
  else if(s.night)top=btn('Закрытие и новый день',link('end'),'Итоги работы и следующая смена','primary')
  else if(s.cases.length){const c=s.cases[0];top='<div class="nav-priority">'+item(c.who,c.msg,link('case:'+c.id),displayLook(c))+'</div>'}
 }
 if(k==='finance')top='<div class="nav-summary"><div><small>На счёте</small><strong>'+M(s.cash)+'</strong></div><div><small>Свободно после выплат</small><b class="'+(s.cash<due()?'bad':'good')+'">'+M(s.cash-due())+'</b></div></div>'
 if(k==='stock'&&s.order.length)top=hint('Заказ оформлен. Доставка к открытию следующей смены.')
 if(k==='layout')top='<div class="nav-location">'+html(place().name)+' · '+estate().area+' м²</div>'
 return top+navGroups[k].map(([title,rows])=>navGroup(title,rows)).join('')
}
function normalizeNav(t){return String(t).toLowerCase().replaceAll('ё','е').replace(/[^а-яa-z0-9]+/g,' ').trim()}
if(typeof merchCatalog==='function'){
 navGroups.layout[0][1].unshift(['catalog','Магазин и коллекции','Мебель, оборудование, Stars, сезонные серии','купить предметы деньги звезды магазин каталог коллекции'])
 navGroups.phone[0][1].push(['firstshift','Управление сменой','Что делать сейчас · аврал и действия','первая смена кризис наплыв'],['season','Сезонный пропуск','Январь — февраль, награды','сезон пропуск звезды'],['seasoninventory','Мои награды','Предметы и сертификаты пропуска','награды полученное коллекция сертификаты'],['district','500 000 стаканов','Общая цель района','район стаканы событие награды'])
}
navGroups.phone[1][1].push(['rush','Запара и очередь','Наплыв гостей, подмена, итоги','аврал толпа паника улица'])
function navMatch(row,query){
 const hay=normalizeNav(row.slice(1).join(' ')),tokens=normalizeNav(query).split(' ').filter(t=>t&&!['где','как','мне','можно','что','для','в','на','и','я','у'].includes(t))
 return tokens.every(t=>hay.includes(t)||(t.length>=5&&hay.includes(t.slice(0,-2))))
}
function directoryResults(q=''){
 let used=new Set(),h=''
 for(const [key,title] of tabsBC){
  const rows=navGroups[key].flatMap(g=>g[1]).filter(r=>!used.has(r[0])&&navMatch(r,q))
  for(const r of rows)used.add(r[0])
  h+=navGroup(title,rows)
 }
 const staff=s.staff.map((a,i)=>['staff:'+i,a.name+' · '+a.job,'Личное дело, похвала, дисциплина, обучение','сотрудник персонал '+a.trait])
 const matches=staff.filter(r=>navMatch(r,q))
 if(q&&matches.length)h+=navGroup('Сотрудники',matches)
 return h||hint('Ничего не найдено. Попробуй короткое слово: «кофе», «стул», «зарплата».')
}
function directoryPanel(){
 if(!payload||typeof payload!=='object')payload={query:''}
 let q=String(payload.query||'')
 return '<div class="nav-search"><label for="actionSearch">Найти действие</label><input id="actionSearch" type="search" autocomplete="off" placeholder="Например, зарплата или мебель" value="'+html(q).replaceAll('"','&quot;')+'"></div><div id="directoryResults" aria-live="polite">'+directoryResults(q)+'</div>'
}
function tasksPanel(){
 return head('Открытые вопросы · '+s.cases.length)+((typeof rushTasks==='function'?rushTasks():s.cases).map(c=>item(c.who,c.msg,link('case:'+c.id),displayLook(c))).join('')||hint('Сейчас открытых задач нет.'))+btn('Переписка',link('longlog'))+btn('Журнал смены',link('journal'))
}
function journalPanel(){
 return head('Ведомость')+hint(s.clues.join('<br>')||'Документов пока нет.')+head('Журнал смены')+(s.log.slice(0,60).map(l=>'<div class="row journal-row"><span class="tag">'+l.day+' / '+time(l.t)+'</span><span class="space">'+html(l.text)+'</span></div>').join('')||hint('Смена только началась.'))+(s.floor.lastOffice?btn('Последний заказ офиса',link('officeBill')):'')
}
function payrollPanel(){
 return line('Задолженность команде',M(s.owed))+hint('Начисления за работу считаются ежедневно. Выплата каждые 15 игровых дней.')+
 (s.staff.map(a=>line(a.name+' · '+a.job,M(depthShiftPay(a))+'/смена')).join('')||hint('Сотрудников ещё нет.'))+
 (s.owed?btn('Закрыть долг команде · '+M(s.owed),()=>{if(spend(s.owed,'Старая зарплата')){s.owed=0;s.paidByUs=true;remove('pay');s.staff.forEach(a=>a.trust+=9);update()}},'Погасить существующую задолженность','primary'):'')+btn('График и смены',link('people'))
}

function topBar(){
 if(typeof progressHud==='function')progressHud()
 $('hour').textContent=s.night?time(dayEnd()):time(s.t);$('day').textContent=date();$('cash').textContent=M(s.cash);$('rating').textContent=s.rate.toFixed(1).replace('.',',');$('speed').textContent=pause?'Ⅱ':speed+'×'
 const n=s.cases.length+Number(!!s.city.unread)+longUnread(),pending=s.city.slips.filter(x=>!x.resolved).length
 updateStrip();paintQuick();refreshNavStatuses();if(typeof rushHud==='function')rushHud()
 let mark=[s.day,s.start,s.night,n,s.t>72000,s.city.opening,s.city.failed,s.city.fitted,pending,!!s.candidate,has('offer')].join(',')
 if(mark!==dirty){
 dirty=mark
 $('nav').innerHTML=tabMarkup()
 if(active&&$('panelNav')?.innerHTML)$('panelNav').innerHTML=tabMarkup(true)
 for(let el of document.querySelectorAll('canvas[data-tool]'))drawTool(el,el.dataset.tool)
 $('date').firstChild.innerHTML=icon(s.night||s.t>72000?'moon':'sun')
 $('action').innerHTML=s.city.failed?'<button class="closed" data-go="career">Точка закрыта · что дальше?</button>':s.city.opening?'<button class="closed" data-go="opening">'+(s.city.fitted?'Открытие кофейни':'Обустроить зал')+' ›</button>':s.start?'<button class="closed" data-go="career">Другой старт ›</button>':s.night?'<button class="closed" data-go="end">Итог смены · '+M(s.stats.sales)+' ›</button>':''
 avatars()
 }
 $('ticker').textContent=pause?'Пауза':''
}
const head=t=>'<h3>'+t+'</h3>',hint=t=>'<div class="hint">'+t+'</div>',line=(t,v,cls='')=>'<div class="row"><span class="space">'+t+'</span><b class="'+cls+'">'+v+'</b></div>',intro=(i,n,j)=>'<div class="line">'+face(i)+'<div><strong>'+n+'</strong><small>'+j+'</small></div></div>'
function call(fn){handlers.push(fn);return ' data-f="'+(handlers.length-1)+'"'}
function btn(t,fn,sub='',cls=''){return '<button class="btn '+cls+'"'+call(fn)+'>'+t+(sub?'<small>'+sub+'</small>':'')+'</button>'}
function item(t,sub,fn,look){return '<button class="item"'+call(fn)+'>'+(look==null?'':face(look))+'<span class="space"><b>'+t+'</b><small>'+sub+'</small></span><i>'+icon('right')+'</i></button>'}
function num(v,fn){return '<div class="num"><button aria-label="Уменьшить"'+call(()=>fn(-1))+'>−</button>'+v+'<button aria-label="Увеличить"'+call(()=>fn(1))+'>+</button></div>'}
function closePanel(){focus='';active='';if($('panelNotice'))$('panelNotice').hidden=true;historyStack=[];$('shade').hidden=true;$('body').innerHTML='';handlers=[];save();topBar()}
function route(to,o,replace=false){focus='';if(!to)return closePanel();if($('panelNotice'))$('panelNotice').hidden=true
 if(active&&!replace&&to!=='result')historyStack.push([active,payload,$('body').scrollTop||0])
 if(to==='result')historyStack=[]
 active=to;payload=o;if(to==='return')s.city.unread=false;render();$('body').scrollTop=0;if(to==='directory'&&!o)$('actionSearch')?.focus?.({preventScroll:true})}
function back(){let p=historyStack.pop();if(p){route(p[0],p[1],true);$('body').scrollTop=p[2]||0}else closePanel()}
function update(){let pos=$('body').scrollTop;save();render();$('body').scrollTop=pos;topBar()}
function done(t){record(t);closePanel();notify(t)}
function link(to){return ()=>route(to)}
function clockPanel(){
 if(s.city.opening||s.city.failed)return btn('К помещению',link(s.city.failed?'career':'opening'))
 return head('День '+s.day+' · '+place().city+' · '+['Солнечно','Дождь','Ясно'][s.weather])+line('Часы работы',typeof world24==='function'?'Круглосуточно · отчёт в 06:00':'06:00 – 23:00')+hint('Смена идёт даже во вкладках. На 1× минута в игре длится 10 секунд. При выходе время идёт на четверти обычной скорости до двух суток. Пауза останавливает и офлайн-расчёт.')+
 '<div class="flex">'+[1,6,30,120].map(v=>btn(v+'×',()=>{pause=false;speed=v;closePanel()},'',v===speed&&!pause?'primary':'')).join('')+'</div>'+
 btn(pause?'Продолжить':'Поставить на паузу',()=>{pause=!pause;closePanel()})+
 btn('Пропустить 1 час',()=>{run(3600);closePanel()},'Сотрудники будут действовать самостоятельно.')+
 btn('До утреннего отчёта',link('skip'),'Смену доиграет команда. Сперва проверь склад.')
}
function orderCost(){return cart.reduce((v,n,i)=>v+n*packCost(i),0)}
const packCost=shopCost
function buy(){
 if(!orderCost())return notify('Выбери количество упаковок')
 let total=orderCost(),err=sendOrder(cart)
 if(err)return notify(err)
 cart=baseCart();done('Заказ на '+M(total)+' принят. Привезут к открытию.')
}
function teamPanel(){

 return head('Сотрудники · '+s.staff.length)+(s.staff.length?'':hint('Пока никого нет. Найди первого сотрудника.')+btn('Собеседования и найм',link('jobs'),'','primary'))+((typeof reliefPresent==='function'?!reliefPresent().length:!s.staff.some(a=>a.job==='Бариста'&&!a.away&&depthShiftAllowed(a)))&&!s.night?btn(s.help>=(dayEnd()-5)?'Сойти с подмены':'Самому за бар до закрытия',()=>{s.help=s.help>=(dayEnd()-5)?0:dayEnd();closePanel()},'Чтобы выйти из-за стойки, нажми на пол в зале.','primary'):'')+(typeof reliefPanel==='function'?btn('Срочная подмена',link('relief'),'Вызвать коллег и знакомых.'): '')+s.staff.map((a,i)=>item(a.name+' · '+(a.lead?(a.job==='Повар'?'Шеф-повар':'Старший бариста'):a.job),actName(a)+' · '+(a.relief?'Подмена до закрытия · оплачено':M(a.pay)+' за смену'),link('staff:'+i),a.look)).join('')+btn(s.help>s.t?'Вернуться к управлению':'Подменить на кассе',()=>{s.help=s.help>s.t?0:s.t+900;closePanel()},'На 15 игровых минут. Если касса свободна, поможешь на выдаче.')+btn('Уборка и мойка',link('sink'))
}
function staffPanel(a,i){
 let issue=s.cases.find(c=>c.actor===i)
 return intro(a.look,a.name,a.job+' · '+actName(a))+(typeof socialVoice==='function'?line('Характер',socialVoice(a))+btn('Недавние разговоры',()=>route('listen',socialRef(a,'staff'))):'')+
 (a.job==='Бариста'?line('Приоритет',roleName(a))+'<div class="flex">'+[['pay','Касса'],['brew','Кофе'],['','Оба']].map(([job,t])=>btn(t,()=>setRole(a,job))).join('')+'</div>':'')+
 (issue?btn(issue.msg,link('case:'+issue.id),'Открыть разговор','primary'):'')+hint(a.bio+' · '+(a.trait||'Присматривается'))+line('Ставка за текущую смену',a.relief?'Подмена оплачена заранее':M(depthShiftPay(a)))+line('Отношение',a.trust>75?'На твоей стороне':a.trust>38?'Рабочее':'Недоверие')+line('Уровень сотрудника',typeof progressStaffLevel==='function'?progressStaffLevel(a)+'/10':'—')+line('Задач выполнено',a.completed||0)+line('Усталость',a.stress>65?'На пределе':a.stress>35?'Усталость':'В норме')+
 btn('Поговорить и договориться',link('coach:'+i),a.job==='Бариста'?'Дисциплина и чемпионат бариста':'Разговор и ответственность')+
 btn('Похвалить',()=>{if(a.praise===s.day)return notify('Сегодня уже хвалили');a.praise=s.day;a.trust+=5;a.stress=Math.max(0,a.stress-7);note(a,'Спасибо. Хоть кто-то заметил.');closePanel();notify('«Спасибо. Хоть кто-то заметил»')})+
 btn('Попросить поднажать',()=>{if(a.fast>s.t)return notify('Уже работает быстрее');a.fast=s.t+1200;a.stress+=18;a.trust-=4;note(a,'Работа в ускоренном темпе');done('Темп выше на 20 минут. Усталость тоже.')})+
 btn('Оплатить тренинг · 4 000 ₽',()=>{if(a.training===s.day||a.skill>=99)return notify('Сегодня больше занятий нет');if(spend(4000,'Тренинг')){a.skill=clamp(a.skill+7,0,99);a.training=s.day;if(typeof progressStaffEarn==='function')progressStaffEarn(a,20);note(a,'Обучение пройдено');update()}},'Навык работы растёт. Один тренинг в день.')+
 (!a.lead&&!a.temp&&!a.relief&&a.job==='Бариста'&&!s.staff.some(q=>q.lead&&q.job==='Бариста')?btn('Назначить старшим',()=>{if(typeof progressStaffLevel==='function'&&(progressStaffLevel(a)<5||!progressAllowed(5,true)))return notify('Старший: уровень сотрудника 5, кофейни 5');a.lead=true;a.pay+=900;note(a,'Теперь отвечает за дисциплину.');update()},'+900 ₽ за смену. Сам уладит часть проблем.'): '')+
 head('Личное дело')+hint(a.history.join('<br>')||'Пока без записей.')+
 (a.temp?'':btn('Обсудить увольнение',link('fire:'+i)))
}
function financePanel(){
 let v=s.stats
 return (s.city.crisis?hint('Просрочка · '+s.city.crisis+' дн. На пятый день с непогашенным долгом можно потерять точку.'):'')+hint('На счёте')+'<div class="big">'+M(s.cash)+'</div>'+line('Все обязательства',M(due()))+line('Свободно после выплат',M(s.cash-due()),s.cash<due()?'bad':'good')+
 (place().kind==='manager'?line('Твой заработок за закрытые смены',M(s.city.salary)):'')+head('Сегодня')+line('Выручка',M(v.sales))+(v.tips?line('Чаевые за запару',M(v.tips)):'')+line('Сборы и упаковка к закрытию',M(v.overhead??(Math.round(v.sales*.085)+14*v.served+11*(v.boxes||0))))+(v.office?line('В том числе офис · '+v.boxes+' шт.',M(v.office)):'')+(v.self?line('Через термос',v.self+' порц.'):'')+line('Расходы по счёту',M(v.spent))+line('Себестоимость заказов',M(v.cost))+line('Списания',M(v.loss))+line('Обслужили / ушли',v.served+' / '+v.lost)+lossDetails(v)+
 (s.owed?btn('Закрыть долг команде · '+M(s.owed),()=>{if(spend(s.owed,'Старая зарплата')){s.owed=0;s.paidByUs=true;remove('pay');s.staff.forEach(a=>a.trust+=9);update()}}):'')+
 (s.floor.lastOffice?btn('Последний заказ офиса',link('officeBill')):'')+btn('Чеки и Z-отчёты',link('checks'))+btn('Счета и долги',link('bills'))+btn('Посещаемость и аналитика',link('analytics'))
}
function lossDetails(v){return v.lost?hint('Не дождались · '+v.queue+' &nbsp; Стоп-лист · '+v.short+' &nbsp; Цены · '+v.price):''}
function report(v){
 return head('День '+v.day)+line('Выручка',M(v.sales))+(v.tips?line('Чаевые за запару',M(v.tips)):'')+(v.office?line('Офис · '+v.boxes+' шт.',M(v.office)):'')+line('Обслужено / ушло',v.served+' / '+v.lost)+lossDetails(v)+line('Сырьё и потери',M(v.cost+v.loss))+line('Начислено персоналу',M(v.wages))+(v.reliefCost?line('Доплата и подмены',M(v.reliefCost)):'')+line('Аренда и коммунальные',M(v.rent??4900))+(v.overhead?line('Упаковка и сборы',M(v.overhead)):'')+(v.lease?line('Лизинг оборудования',M(v.lease)):'')+(v.fee?line('Управляющему',M(v.fee)):'')+line('После прямых затрат',M(v.delta??v.sales-v.cost-v.loss-v.wages-4900))
}
function upgradesPanel(){
 return (s.slow||s.grinderDay?btn('Купить кофемолку · 9 000 ₽',()=>{if(spend(9000,'Кофемолка')){remove('mill');s.grinderDay=0;s.slow=false;update()}}):'')+head('Оборудование')+shopUpgrade('autoReceipt','Автовыдача чеков',5700,'Печать на каждый новый заказ. Убирает риск штрафа за забытый чек.')+
 [['Профессиональная группа',79000,'Переход к выбору кофемашины.'],['Латунная табличка BC / 02',27500,'+12% к потоку. Появится на стойке.'],['Мягкая вода',18900,'Вдвое медленнее изнашивается машина.']].map(([name,n,e],i)=>i===0?btn('Кофемашины',link('equipment'),machineSpec().name+' · '+groupCount()+' групп'):s.gear.includes(i)?line(name,'Куплено','good'):btn(name+' · '+M(n),link('gear:'+i),e)).join('')+
 btn('Обслуживание машины',link('machine'),'Износ '+Math.min(100,Math.floor(s.wear))+'%')+btn('Купить мебель',link('furnmarket'))+btn('Редкие находки',link('rarities'))
}
function advertisingPanel(){
 return (s.ad>s.t?line('Активная реклама до',time(Math.min(dayEnd(),s.ad))):hint('Реклама сейчас не запущена.'))+[['Листовки у метро',1600,5400],['Обзор у блогера',5200,14400]].map(([n,p,t],i)=>btn(n+' · '+M(p),()=>{if(typeof progressAllowed==='function'&&!progressAllowed(i?8:4,true))return;if(s.night)return notify('Дождись открытия');if(s.ad>s.t)return notify('Реклама уже идёт');if(spend(p,n)){s.ad=s.t+t;done('Реклама запущена до '+time(Math.min(dayEnd(),s.ad))) }},'Спрос +80% на '+t/60+' минут, до закрытия.'+(typeof progressLabel==='function'?progressLabel(i?8:4):''))).join('')+btn('Отзывы гостей',link('reviews'))
}
function render(){
 let [k,...rest]=active.split(':'),v=rest.join(':'),i=Number(v),a=s.staff[i],title='',h=''
 handlers=[]
 switch(k){
 case 'doors':title='Вход и формат';h=doorsPanel();break
 case 'outreach':title='Соседи';h=outreachPanel();break
 case 'gone':title='Зал';h=hint('Ситуация уже изменилась. Подробности в журнале смены.')+btn('Вернуться в зал',closePanel);break
 case 'office':title='Заказ на вынос';h=orderPanel();break
 case 'officeBill':{
 const bill=s.floor.lastOffice
 if(!bill){title='Итог офисного заказа';h=hint('Завершённых офисных заказов пока нет.')+btn('Связаться с офисом',link('outreach'));break}
 bill.seen=true
 title='Итог заказа';h=intro(15,'Офис напротив','День '+bill.day+' · '+time(bill.t))+
 line('Приоритет',ruleNames[bill.pace])+line('Забрали',bill.n+' из '+bill.total)+line('Ты упаковал',bill.manual)+line('Собрала команда',bill.n-bill.manual)+line('Выручка',M(bill.sum))+line('Потеряли за это время',bill.lost+' гостей')+
 hint(bill.result)+btn('Изменить план смены',link('shift'),'','primary')+btn('Вернуться в зал',closePanel);break}
 case 'filter':title='Фильтр';h=filterPanel();break
 case 'visitor':title='Гость';{let c=s.cases.find(c=>c.guest===i||c.worldGuest===i);h=(c?btn('! Решить вопрос',link('case:'+c.id),'','primary'):'')+guestPanel(i)}break
 case 'shift':title='План смены';h=shiftPanel();break
 case 'firstshift':title='Управление сменой';h=firstShiftPanel();break
 case 'relief':title='Срочная подмена';h=reliefPanel();break
 case 'rush':title='Запара и очередь';h=typeof rushPanel==='function'?rushPanel():hint('Нет активной запары.');break
 case 'case':{
 let c=s.cases.find(x=>x.id===v)
 if(!c){title='Уже решено';h=hint('Ситуация изменилась за время разговора.')+btn('В зал',closePanel);break}
 if(c.kind==='relief'&&typeof reliefPanel==='function'){title=c.who;h=v==='relief-favor'?hint(c.msg)+btn('Отправить свободного бариста на 90 мин',()=>{if(reliefFavor('help'))done('Договорились.');else notify('Нет свободного бариста.')})+btn('Помочь деньгами · 2 000 ₽',()=>{if(reliefFavor('money'))done('Договорились.')})+btn('Отказать',()=>{reliefFavor('no');done('Соседи запомнили отказ.') }):reliefPanel();break}
 if(c.kind==='world'&&typeof worldCasePanel==='function'){title='Проблема на смене';h=worldCasePanel(c);break}
 if(c.kind==='rush'&&typeof rushCasePanel==='function'){title='Проблема на смене';h=rushCasePanel(c);break}
 if(v==='party'){title='Офисный заказ';h=offerPanel();break}
 if(v==='hire'){title='Собеседование';h=s.candidate?hirePanel(s.candidate):hint('Вакансия закрыта.');break}
 if(v==='offer'){let p=s.staff.find(a=>a.temp);title='Стажировка';h=intro(p.look,p.name,'Смена '+M(depthShiftPay(p)))+hint(p.job+' · выполнено задач '+(p.completed||0)+' · '+p.trait+'. '+(!p.completed?'За время стажировки не было работы для оценки.':p.skill>80?'Справляется даже в запару.':p.skill>60?'Чуть медленнее остальных.':'Приходилось часто подсказывать.'))+btn('Оставить в команде',()=>{p.temp=false;p.away=false;remove(v);done('В команде · '+p.name)})+btn('Попрощаться',()=>{if(typeof reliefRemember==='function'){p.temp=false;reliefRemember(p,true)}s.staff.splice(s.staff.indexOf(p),1);remove(v);done('Стажировка окончена.')});break}
 if(v==='arrears'){title='Долги';h=btn('К платежам',link('lots'));break}
 let d=story(c);title='Разговор';h=intro(displayLook(c),d.title,'День '+c.day+' · '+time(c.t))+(v==='pay'&&!s.promise&&s.day===1?hint('Твоя первая смена. Владелец передал ключи и вышел «на пять минут». Лера дождалась, пока за ним закроется дверь.'):'')+
 '<blockquote>'+d.body.replaceAll('\n','<br>')+'</blockquote>'+d.list.map(x=>btn(x.name,x.go,x.sub)).join('')
 break}
 case 'result':title='После разговора';h=intro(payload.look,payload.who,'Записано в журнал смены')+'<blockquote>'+payload.msg.replaceAll('\n','<br>')+'</blockquote>'+btn('В зал',closePanel,'','primary')+(s.cases.length?btn('Другие вопросы · '+s.cases.length,()=>{historyStack=[];route('phone',null,true)}):'');break
 case 'namecafe':title='Название кофейни';h=worldNamePanel();break
 case 'longlog':title='Переписка';h=longPanel();break
 case 'long':title='Переписка';h=longThread(i);break
 case 'social':title='Разговор';h=socialTranscript(socialEvent(i));break
 case 'sociallog':title='Жизнь зала';h=socialLogPanel();break
 case 'listen':title='Разговоры';h=socialLogPanel(payload);break
 case 'culture':title='Атмосфера';h=socialCulture();break
 case 'phone':title='Телефон';h=menuOverview('phone');break
 case 'directory':title='Все действия';h=directoryPanel();break
 case 'tasks':title='Проблемы и задачи';h=tasksPanel();break
 case 'journal':title='Журнал смены';h=journalPanel();break
 case 'payroll':title='Зарплата';h=payrollPanel();break
 case 'stafflist':title='Сотрудники';h=teamPanel();break
 case 'stockorder':title='Плановый заказ';h=procurement();break
 case 'inventory':title='Остатки и сроки годности';h=ledger('stock');break
 case 'bills':title='Счета и долги';h=ledger('bills');break
 case 'autobuy':title='Автозаказ';h=autoOrderPanel();break
 case 'pricelist':title='Меню и цены';h=pricePanel();break
 case 'stoplist':title='Стоп-лист';h=stopListPanel();break
 case 'costs':title='Себестоимость';h=costPanel();break
 case 'moneyreport':title='Выручка и расходы';h=financePanel();break
 case 'ads':title='Реклама';h=advertisingPanel();break
 case 'upgrades':title='Оборудование и улучшения';h=upgradesPanel();break
 case 'roomplan':title='Расстановка и мебель';h=inventoryPanel();break

 case 'business':title='Бизнес';h=menuOverview('finance');break
 case 'clock':title='Время смены';h=s.night?btn('Итоги дня',link('end')):clockPanel();break
 case 'skip':title='Оставить смену команде?';h=hint('До следующего отчёта пройдёт '+Math.ceil((dayEnd()-s.t)/60)+' игровых минут. Невыполненные заказы придётся вернуть. Аренда за день · '+M(place().rent)+'.')+btn('До следующего отчёта',()=>{run(dayEnd()-s.t+10,true);historyStack=[];route('checks',null,true)},'','primary')+btn('Остаться в зале',closePanel);break
 case 'end':title='Закрытие смены';h=report(s.reports[0])+hint('Зарплата начисляется ежедневно, выплата каждые 15 дней. Проверь склад до открытия.')+btn('Заказать на завтра',link('stock'))+btn('Открыть в 06:00',()=>{morning();speed=1;pause=false;closePanel();notify('День '+s.day+' · доброе утро')},'','primary');break
 case 'team':title='Команда';h=menuOverview('team');break
 case 'staff':if(!a)return closePanel();title='Сотрудник';{let c=s.cases.find(c=>c.actor===i||c.uid&&c.uid===a.uid);h=(c?btn('! '+c.who+' · решить вопрос',link('case:'+c.id),'','primary'):'')+staffPanel(a,i)}break
 case 'fire':title='Расстаться с сотрудником';h=hint(a.name+' больше не выйдет на работу. Замены может не быть несколько дней.')+
 ['Расстаться по-хорошему','Уволить при всех'].map((t,j)=>btn(t,()=>{if(a.work||a.temp||s.cases.some(c=>c.actor===i||a.look===1&&['raise','clash','rule'].includes(c.id)))return notify('Сначала закончи смену или разговор');if(a.job==='Повар'&&s.guests.some(q=>inHall(q)&&q.d>=9&&q.stage!=='drink'))return notify('Сначала отдай кухонные заказы')
 if(typeof reliefRemember==='function')reliefRemember(a,!j);if(!s.night&&!a.relief)s.city.departed=(s.city.departed||0)+a.pay;s.staff.splice(i,1);delete poses['a'+a.look];s.cases.forEach(c=>{if(c.actor>i)c.actor--});s.staff.forEach(p=>p.trust-=j?16:2);done(a.name+' больше не в команде. '+t)})).join('');break
 case 'stock':title='Склад и закупки';h=menuOverview('stock');break
 case 'lots':title='Партии и счета';h=ledger();break
 case 'quick':title='Магазин рядом';h=goods.map(([name,u,n,p,e],i)=>btn(name+' · '+M(p*1.6),()=>{if(spend(p*1.6,name)){addLot(i,n,s.day+e,p*1.6/n,i===1);update();notify('На складе '+amount(i)+' '+u)}},(i===1?'Другая марка · ':'')+'+'+n+' '+u+' · сейчас '+amount(i)+' '+u)).join('');break
 case 'menu':title='Меню';h=menuOverview('menu');break
 case 'progress':title='Развитие кофейни';h=progressPanel();break
 case 'finance':title='Финансы';h=menuOverview('finance');break
 case 'checks':title='Чеки и Z-отчёты';h=s.reports.slice(0,7).map(report).join('')+head('Последние чеки сегодня')+(s.stats.checks.map(([t,d,p,m,label])=>line(time(t)+' · '+(label||dishes[d][0])+' · '+m,M(p))).join('')||hint('Пока нет чеков'));break
 case 'loan':title='Кредитная линия';h=bankCandidates().map(d=>btn('Перенести платёж '+M(d.n),()=>{let ok=restructureDebt(d);update();notify(ok?'Банк подтвердил отсрочку':'Отсрочка не получена')},'Комиссия 7% · долг +7,5% · срок +14 дней. Банк может отказать.')).join('')+(s.debts.some(d=>d.label==='Кредит')?btn('Текущий заём',link('lots')):s.city.applied===s.day?hint('Сегодня была заявка. Следующая попытка завтра.'):hint('Банк учитывает рейтинг и просрочки. При одобрении на счёте появится 50 000 ₽. Через 14 дней нужно вернуть 57 000 ₽.')+btn('Подать заявку',()=>done(borrow()?'Банк одобрил · +50 000 ₽':'Банк отказал в кредите.')));break
 case 'catalog':title='Магазин и коллекции';h=merchCatalog(payload);break
 case 'merchitem':title='Предмет';h=merchDetail(v);break
 case 'collection':title='Оформление';h=merchCollection(v);break
 case 'seasoninventory':title='Мои награды';h=seasonInventoryPanel();break
 case 'season':title='Сезонный пропуск';h=merchNav('season')+merchSeason();break
 case 'district':title='Цель района';h=merchNav('district')+merchDistrict();break
 case 'shop':if(typeof merchCatalog==='function'){title='Покупки и улучшения';h=merchCatalog(payload);break}title='Покупки и улучшения';h=navGroup('Покупки',navGroups.layout.flatMap(g=>g[1]).filter(r=>['furnmarket','rarities','equipment','upgrades','roomplan','renovate','design','premises','machine'].includes(r[0])))+navGroup('Развитие',[...navGroups.phone.flatMap(g=>g[1]),...navGroups.finance.flatMap(g=>g[1])].filter(r=>['ads','goals','friends'].includes(r[0])).filter((r,i,a)=>a.findIndex(x=>x[0]===r[0])===i));break
 case 'gear':if(i===0){return route('equipment')}title='Подтвердить покупку';h=hint('После покупки в кассе останется '+M(s.cash-[79000,27500,18900][i])+'. По обязательствам нужно '+M(due())+'.')+btn('Купить за '+M([79000,27500,18900][i]),()=>{if(spend([79000,27500,18900][i],'Улучшение')){s.gear.push(i);done('Установлено в кофейне.')}});break
 case 'reviews':title='Отзывы · '+s.rate.toFixed(2);h=hint('После первых визитов здесь появятся редкие отзывы. На рейтинг влияют ожидание и обслуживание.')+s.reviews.map((r,j)=>'<blockquote>'+r.stars+' ★ · день '+r.day+'<p>'+r.text+'</p>'+(r.reply?'<small>'+html(r.reply)+'</small>':btn('Ответить',()=>route('reply',r)))+'</blockquote>').join('');break
 case 'reply':title='Ответ гостю';h='<blockquote>'+payload.text+'</blockquote><input id="reply" maxlength="180" placeholder="Твой ответ">'+btn('Отправить',()=>{let x=$('reply').value.trim();if(x){payload.reply=x;back()}})+btn('Ответить по шаблону',()=>{payload.reply=payload.stars<4?'Простите, что подвели. Разберём на смене.':'Спасибо! Ждём вас снова.';back()});break
 case 'ticket':assist();return closePanel()
 case 'machine':{
 title='Кофемашина';let w=(jobsFor('brew')||jobsFor('batch'))?.work
 h=line('Модель',machineSpec().name)+line('Модернизация',machineTune()+' / 3')+(machineTune()<3?btn('Модернизировать · '+M(machineTuneCost()),()=>{if(machineTuneUp())done('Машина модернизирована');else notify('Освободи группы, проверь уровень и баланс')},'−6,5% времени на напиток за ступень · ур. '+(3+machineTune()*5)):'')+line('Группы',groupCount())+line('Занятые группы',machineJobs().length)+btn('Магазин и обслуживание',link('equipment'))+line('Износ',Math.floor(s.wear)+'%')+hint(s.broken?'Нужен мастер.':w?.type==='batch'?'Двойная закладка для офиса.':w?'Готовится '+(dishes[s.guests.find(g=>g.id===w.id)?.d]?.[0]||'заказ'):'Сейчас нет активного приготовления.')+
 (s.broken?btn('Заняться ремонтом',link('case:repair')):w?btn('Помочь с выдачей',()=>{if(w.end<=s.t||w.help)return notify('Уже готово или ты уже помог');w.end=s.t+5;w.help=true;done('Заказ выходит на выдачу')},'','primary'):'')+
 btn('Кофеварка и фильтр',link('filter'))+btn('План смены',link('shift'))+btn('Профилактика · 3 200 ₽',()=>{if(s.broken)return notify('Сначала нужен ремонт');if(spend(3200,'Обслуживание')){s.wear=0;update()}});break}
 case 'table':title='Стол '+(i+1);h=s.tables[i]?btn('Убрать самому',()=>{if(tapCleanTable(i))done('Стол чистый')})+btn('«Кто ответственный за зал?»',()=>{if(!s.tables[i])return update();if(crew().some(a=>a.work?.type==='clean'&&a.work.target===i))return notify('Стол уже убирают');let p=s.staff.find(a=>free(a));if(!p)return notify('Все заняты');p.trust-=4;assign(p,'clean',null,36,i);done(p.name+' идёт убирать стол.')}):freeTable(i)?stationPanel(i):guestPanel(s.guests.find(g=>g.stage==='drink'&&g.table===i)?.id);if(seatInfo(i)&&!seatInfo(i).patio)h+=btn('Переставить этот стол',()=>route('placement',{id:seatInfo(i).id}))+btn('Управлять мебелью',link('furn:'+seatInfo(i).id));break
 case 'settings':title='BREW CREW 2';h=btn('Все действия',link('directory'),'Поиск по всем разделам','primary')+btn('Сменить помещение или открыть архив',link('career'))+head(place().city+' · '+place().name)+hint('Ты управляешь сменой. Тап по полу перемещает тебя. Выбери гостя, сотрудника или бар для действий. Грязный стол можно убрать одним нажатием. У входа меняется формат. Разговоры — в телефоне, скорость — на часах.')+btn('Скорость и пауза',link('clock'))+
 btn('Эмоциональные вспышки · '+(s.city.depth.settings.rage?'вкл':'выкл'),()=>{s.city.depth.settings.rage=!s.city.depth.settings.rage;rageDismiss();update()},'Редкий двухсекундный акцент на настоящей проблеме.')+btn('Музыка · '+(s.music?'вкл':'выкл'),()=>{s.music=!s.music;music();update()})+btn('Сигналы · '+(s.fx?'вкл':'выкл'),()=>{s.fx=!s.fx;sound('ping');update()})+hint('Игра сохраняется в этом браузере автоматически.')+btn('Резервная копия',link('backup'),'Перенести карьеру на другое устройство.')+btn('Начать заново',link('reset'))+btn('18+ · Правила и конфиденциальность',link('legal'));break
 case 'reset':title='Начать сначала?';h=hint('Текущий прогресс сохранится в архиве. Ты заново выберешь помещение и подготовишь его к открытию.')+btn('Сохранить в архив и начать',()=>{location.href='?new=1'})+btn('Отмена',back);break
 case 'legal':title='18+ · Правила';h=hint('Игра для взрослых. Игровые деньги вымышлены. Сохранения и отметка о возрасте хранятся в этом браузере.')+'<a class="btn" href="legal.html" target="_blank" rel="noopener">Правила, содержание и хранение данных</a>'+btn('Выйти и сбросить подтверждение 18+',()=>{try{localStorage.removeItem(entryKey);location.reload()}catch{notify('Не удалось очистить подтверждение')}})+btn('Назад',back);break
 default:{let page=newScreen(k,i);if(!page)return closePanel();[title,h]=page}
 }
 $('shade').dataset.page=k
 $('ph').innerHTML=(historyStack.length?'<button aria-label="Назад"'+call(back)+'>'+icon('back')+'</button>':'')+'<h2 id="heading">'+title+'</h2>'+(!['directory','placement','result','case','furnsale','sale','erase','backupconfirm'].includes(k)?'<button class="panel-search" data-go="directory" aria-label="Найти действие">'+icon('search')+'</button>':'')+'<button aria-label="Закрыть"'+call(closePanel)+'>'+icon('close')+'</button>'
 $('body').innerHTML=h;let pn=$('panelNav');if(pn)pn.innerHTML=['result','case','placement'].includes(k)?'':tabMarkup(true);$('shade').hidden=false;for(let el of document.querySelectorAll('#panelNav canvas[data-tool]'))drawTool(el,el.dataset.tool);avatars();if(k==='postcard')paintCard(payload)
}
function engage(){
 if(!ac)try{ac=new AudioContext()}catch{}
 if(s.start){s.start=false;s.fx=true;topBar();save()}
 if(s.music&&$('song').paused)music()
}
document.addEventListener('click',e=>{
 if(!s||document.documentElement?.dataset?.entry==='locked'||e.target.closest?.('#entryGate'))return
 const map=e.target.closest?.('[data-furn-map]')
 if(map&&active==='placement'){
  const r=map.getBoundingClientRect()
  payload.selection={x:Math.round(clamp((e.clientX-r.left)/r.width*250,34,207)),y:Math.round(clamp(((e.clientY-r.top)/r.height-.18)/.64,0,1)*100)/100}
  update();return
 }
 let b=e.target.closest('button')
 if(b===$('rage')){rageDismiss();if(has(rageCase))route('case:'+rageCase);return}
 if(b===$('rageSource')){$('rageSource').hidden=true}
 if(e.target===$('shade'))return closePanel()
 if(!b){
  if(e.target!==cv||s.night)return
  if(s.city.opening||s.city.failed)return route(s.city.opening?'opening':'career')
  engage()
  const box=cv.getBoundingClientRect()
  focus='';walkTo({x:(e.clientX-box.left)/box.width,y:(e.clientY-box.top)/box.height})
 }else{
 if(!(s.start&&(active||b.dataset.go==='career')))engage()
 if(b.dataset.tab){historyStack=[];route(b.dataset.tab,null,true);return}
 if(s.city.failed&&!active&&b.classList.contains('spot'))return route('career')
 if(s.city.opening&&!active&&b.classList.contains('spot'))return route('opening')
 if(b.dataset.quick!=null){
  let action=quickActions[+b.dataset.quick];focus='';action?.fn()
 }else if(b.dataset.f!=null)handlers[b.dataset.f]?.()
 else if(b.dataset.go){
  let to=b.dataset.go
  if(b.classList.contains('spot'))onSpot(to)
  else if(to==='pack')quickPack()
  else route(to)
 }
 }
 topBar();save()
})
document.addEventListener('input',e=>{if(active==='directory'&&e.target.id==='actionSearch'){payload.query=e.target.value;$('directoryResults').innerHTML=directoryResults(payload.query)}})
document.addEventListener('keydown',e=>{if(!s||document.documentElement?.dataset?.entry==='locked')return;if(e.key==='Escape')back();if(e.code==='Space'&&!active){e.preventDefault();engage();pause=!pause;topBar();save()}})
function loop(){
 let now=performance.now();if(!document.hidden&&!pause&&!s.start&&(!s.night||typeof world24==='function'&&world24())&&!s.city.opening&&!s.city.failed&&active!=='placement'){clock+=Math.min(2,(now-prev)/1000)*6*speed;let stepCount=Math.floor(clock/5);if(stepCount){let old=s.night;run(stepCount*5);clock-=stepCount*5
 if(s.city.world?.slow){s.city.world.slow=false;if(speed>1){speed=1;clock=0;notify('Новая задача · скорость 1×')}}
 if(s.city.firstShift?.slow){s.city.firstShift.slow=false;if(speed>1){speed=1;clock=0;notify('Критическая ситуация · скорость 1×')}}
 if(speed>=30&&has('party')&&s.visit&&!s.visit.slowed){speed=1;s.visit.slowed=true}
 if(!old&&s.night){speed=1;closePanel();save()}
 topBar();rageCheck()}}
 prev=now
}
document.addEventListener('visibilitychange',()=>{if(!s||document.documentElement?.dataset?.entry==='locked')return;if(document.hidden){rageDismiss();save();s.last=Date.now()}else{catchUp(s.last);s.last=Date.now();prev=performance.now();closePanel();if(awayText)notify(awayText);awayText=''}music()})
window.addEventListener('pagehide',()=>{if(s&&document.documentElement?.dataset?.entry!=='locked'&&!document.hidden)save()})
// The private-test entry is locked before the simulation starts, including offline catch-up.
const entryKey=('bc2.closed.'+String(globalThis.BC2_TEST_UID||'guest')+'.'+'bc2.print.adult.v1'), entryRevision='2027-01-02.1'
let gameInitialized=false
function entryAccepted(raw){
 try{let v=JSON.parse(raw);return v?.version===entryRevision&&v.age18===true&&v.rules===true}catch{return false}
}
function oldEntrySave(){try{let raw=localStorage.getItem(key);return raw?JSON.parse(raw):null}catch{return null}}
function archiveEntrySave(){
 // Read raw state before any simulation or catch-up; never overwrite existing progress without a successful archive.
 try{
  let raw=localStorage.getItem(key);if(!raw)return true
  let old=JSON.parse(raw);if(old?.v!==2)throw Error('Сохранение не распознано')
  let shelf=JSON.parse(localStorage.getItem(galleryKey)||'[]')
  if(!Array.isArray(shelf))throw Error('Архив повреждён')
  if(shelf.length>=12)throw Error('Архив заполнен. Продолжи сохранение и освободи место в архиве.')
  shelf.unshift({id:Date.now(),label:locationsBC[old.city?.site]?.name||'Кофейня',save:old})
  localStorage.setItem(galleryKey,JSON.stringify(shelf))
  return true
 }catch(e){for(let el of [$('entryError'),$('venueError')])if(el)el.textContent=e.message||'Не удалось сохранить прежнюю игру. Продолжи сохранение.';return false}
}
function clearNewLink(){try{let u=new URL(location.href);u.searchParams.delete('new');history.replaceState(null,'',u.href)}catch{}}
function showVenueChoice(quiet=false){
 $('entryGate').hidden=true;$('venueGate').hidden=false
 for(let el of document.querySelectorAll('header,main,nav'))el.inert=true
 let selected=-1,options=$('venueOptions'),confirm=$('venueConfirm'),resume=$('venueResume'),details=$('venueDetails'),seeds=locationsBC.map((p,i)=>worldMarketSeed(i)),offers=seeds.map((n,i)=>propertyOffer(i,n))
 options.innerHTML=locationsBC.map((p,i)=>'<button type="button" class="venue-option" data-venue="'+i+'" aria-pressed="false">'+venueSketch(i)+'<strong>'+p.name+' · '+p.city+'</strong><small>'+({manager:'Управление',buy:'Готовая точка',empty:'Пустое помещение'})[p.kind]+' · '+M(Math.round(offers[i].rent*.27))+'/день</small><span>'+offers[i].area+' м² · '+propertyProfiles[i].plan+'</span><span>'+p.desc+'</span></button>').join('')
 confirm.disabled=true;resume.hidden=oldEntrySave()?.v!==2
 function describe(){let offer=offers[selected],p=propertyProfiles[selected],d=locationsBC[selected],x=worldOfferChoice;details.hidden=false;details.innerHTML='<b>Осмотр объявления</b><p>'+p.plan+' · '+offer.area+' м². '+(offer.office?'Рядом офисы.':'Офисов по соседству нет.')+' '+p.audience+'.</p><p>'+ (d.kind==='buy'?'Износ помещения: '+p.finish[0]+'%. Состав оборудования, остатки и договор требуют проверки.':d.kind==='empty'?'Пустое помещение. Оборудование и ремонт за твой счёт.':'Готовая точка со штатом. Не все обязательства известны.')+'</p><p>Аренда: '+M(Math.round((x.rent??offer.rent)*.27))+' / день (стартовый тариф)</p><button class="entry-secondary" id="offerInspect">'+(x.inspected?'Осмотр завершён':'Осмотреть коммуникации и документы')+'</button><button class="entry-secondary" id="offerBargain">'+(x.bargained?'Переговоры завершены':'Обсудить арендную ставку')+'</button><p>'+html(x.info||'')+'</p><label>Название кофейни <input class="world-name" id="venueName" maxlength="24" placeholder="BREW CREW" value="'+html(x.name||'').replaceAll('"','&quot;')+'"></label>'; $('venueName').oninput=e=>x.name=e.target.value;$('offerInspect').onclick=()=>{x.inspected=true;x.info=offer.hidden?'Осмотр выявил: '+offer.hidden+'.':'Серьёзных дефектов при осмотре не заметили.';describe()};$('offerBargain').onclick=()=>{if(x.bargained)return;x.bargained=true;let success=hashUnit(seeds[selected],77)<.46;x.rent=success?Math.round(offer.rent*.92/50)*50:offer.rent;x.info=success?'Удалось договориться о скидке 8%.':'Собственник отказывается от скидки.';describe()}}
 options.onclick=e=>{let b=e.target.closest('[data-venue]');if(!b)return;selected=Number(b.dataset.venue);worldOfferChoice={site:selected,seed:seeds[selected]};for(let n of options.querySelectorAll('[data-venue]'))n.setAttribute('aria-pressed',String(n===b));confirm.disabled=false;describe()}
 confirm.onclick=()=>{if(selected<0||gameInitialized)return;if(!archiveEntrySave())return;bootGame('new',quiet,selected,seeds[selected])}
 resume.onclick=()=>{if(oldEntrySave()?.v===2){clearNewLink();bootGame('resume',quiet)}}
}
function bootGame(mode='resume',quiet=false,venue=null,seed=Date.now()>>>0){
 if(gameInitialized)return
 if(document.documentElement?.dataset?.entry==='locked'&&((mode==='new'&&venue===null)||(mode==='resume'&&oldEntrySave()?.v!==2)))return showVenueChoice(quiet)
 gameInitialized=true
 if(mode==='new'){
  prepareCafe(venue??0,seed);if(typeof worldApplyOffer==='function')worldApplyOffer(venue??0,seed);pause=false;speed=1;clock=0;poses={};cart=baseCart()
 }else ownerCreditEligible=load()
 if(mode==='new'){ownerCreditEligible=false;clearOwnerCreditLink()}
 if(quiet)s.city.depth.settings.rage=false
 if(document.documentElement?.dataset?.entry==='locked'){
  document.documentElement.dataset.entry='ready'
  $('entryGate').hidden=true;$('venueGate').hidden=true;clearNewLink()
  for(let el of document.querySelectorAll('header,main,nav'))el.inert=false
 }
 topBar();startArt();if(awayText)notify(awayText);awayText='';prev=performance.now();setInterval(loop,100);setInterval(()=>{if(!document.hidden)save()},5000)
 // A fresh start must be written now, not on the next timer.
 if(mode==='new'||quiet)save()
 if(typeof ownerMaxRedeem==='function')ownerMaxRedeem();if(typeof commerceBoot==='function')commerceBoot();if(s.city.opening)route('opening')
 if(mode==='resume'){redeemOwnerCredit();if(typeof redeemOwnerSeason==='function')redeemOwnerSeason()}
}
function mountEntry(){
 let gate=$('entryGate'),age=$('ageCheck'),rules=$('rulesCheck'),freshButton=$('entryNew'),resume=$('entryResume'),error=$('entryError')
 const old=oldEntrySave(),forceNew=new URLSearchParams(location.search).get('new')==='1'
 let accepted=false
 try{accepted=entryAccepted(localStorage.getItem(entryKey))}catch{}
 if(accepted&&!forceNew){bootGame();return}
 for(let el of document.querySelectorAll('header,main,nav'))el.inert=true
 resume.hidden=old?.v!==2;$('entryArchive').hidden=resume.hidden
 if(ownerCreditToken()&&!old)error.textContent='Для начисления открой ссылку в браузере с существующей карьерой.'
 const ready=()=>{freshButton.disabled=resume.disabled=!(age.checked&&rules.checked)}
 age.addEventListener('change',ready);rules.addEventListener('change',ready);ready()
 function enter(mode){
  if(!age.checked||!rules.checked||gameInitialized)return
  error.textContent=''
  try{localStorage.setItem(entryKey,JSON.stringify({version:entryRevision,age18:true,rules:true,confirmedAt:new Date().toISOString()}))}catch{error.textContent='Не удалось запомнить подтверждение. Оно потребуется снова.'}
  bootGame(mode,$('motionCheck').checked)
 }
 freshButton.addEventListener('click',()=>enter('new'))
 resume.addEventListener('click',()=>enter('resume'))
 $('entryDecline').addEventListener('click',()=>{try{localStorage.removeItem(entryKey)}catch{}age.checked=rules.checked=false;ready();$('entryChoices').hidden=true;$('entryDenied').hidden=false;error.textContent='';$('entryReturn').focus()})
 $('entryReturn').addEventListener('click',()=>{$('entryDenied').hidden=true;$('entryChoices').hidden=false;age.focus()})
 gate.addEventListener('click',e=>e.stopPropagation())
 age.focus()
}
if(document.documentElement?.dataset?.entry==='locked')mountEntry()
else{ownerCreditEligible=load();topBar();startArt();if(awayText)notify(awayText);awayText='';prev=performance.now();setInterval(loop,100);setInterval(()=>{if(!document.hidden)save()},5000);gameInitialized=true;if(typeof ownerMaxRedeem==='function')ownerMaxRedeem();redeemOwnerCredit();if(typeof redeemOwnerSeason==='function')redeemOwnerSeason()}
