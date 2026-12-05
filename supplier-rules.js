/* Cup rewards for the Admin preview. */
(function(root,factory){const rules=factory();if(typeof module==='object'&&module.exports)module.exports=rules;else root.BrewCrewSupplierRules=rules;})(typeof window==='object'?window:globalThis,function(){'use strict';
const rarities=[{id:'common',name:'Обычный',color:'#82725b'},{id:'uncommon',name:'Необычный',color:'#49845a'},{id:'rare',name:'Редкий',color:'#417cba'},{id:'epic',name:'Эпический',color:'#9161b5'},{id:'legendary',name:'Легендарный',color:'#b77b21'}];
const definitions=[
 ['cups','Чашки «Утро»',0,'shelf','Две керамические чашки с блюдцами.'],
 ['sugar','Сахарница «Сливки»',0,'shelf','Керамика и маленькая ложечка.'],
 ['dripper','Воронка «Лес»',0,'shelf','Зелёная воронка и стеклянный сервер.'],
 ['beans','Банка свежей обжарки',0,'shelf','Зёрна под деревянной крышкой.'],
 ['napkins','Салфетница «Орех»',0,'shelf','Аккуратная деталь кофейного уголка.'],
 ['plant','Суккулент «Крошка»',0,'shelf','Маленькое растение в терракоте.'],
 ['clock','Часы «Первый эспрессо»',1,'wall','Круглые часы в ореховой раме.'],
 ['poster','Постер «Кофейная ветвь»',1,'wall','Ботанический рисунок в тёплой раме.'],
 ['lamp','Лампа «Изумруд»',1,'shelf','Зелёное стекло и латунное основание.'],
 ['radio','Радио «Тёплая волна»',1,'shelf','Миниатюрное радио в деревянном корпусе.'],
 ['grinder','Ручная кофемолка «Медь»',2,'shelf','Коллекционная ручная кофемолка.'],
 ['cupstand','Коллекция эспрессо-чашек',2,'shelf','Чашки на ореховой подставке.'],
 ['tea','Чайный ларец',2,'shelf','Три сорта чая в стеклянных банках.'],
 ['siphon','Сифон «Алхимик»',3,'shelf','Стеклянная колба и медный держатель.'],
 ['cabinet','Витрина мастера',3,'shelf','Небольшая витрина с авторской керамикой.'],
 ['royalgrinder','Кофемолка «Изумрудный монарх»',4,'grind','Легендарный скин кофемолки: эмаль, латунь и золотой бункер.'],
 ['tower','Башня «Лунная капля»',4,'shelf','Коллекционная колд-брю башня из стекла и латуни.'],
 ['royalpress','Пресс «Золотая гильдия»',4,'shelf','Редкий рычажный эспрессо-пресс с изумрудной сердцевиной.'],
 ['machine','Кофемашина «Медный мастер»',4,'machine','Уникальная медная кофемашина. Вид спереди, мягкий пар. Скин без изменения скорости.']
];
const legendary=new Set(['machine','royalgrinder']);
const legacyItems=definitions.map(([id,name,rarity,slot,description])=>({
 id,name,rarity,slot,description,kind:'item',archived:!legendary.has(id),
 image:'img/supplier/front/'+id+(['cups','sugar','cupstand','tower'].includes(id)?'-v5':'')+'.png'
}));
const shopItems=[
 ['shop-owl','lux_jump_rope_owl','Сова на скакалке',1,'img/interiors/decor/jump-rope-owl.png','Фигурка на стойке.'],
 ['shop-oracle','skin_decor_receipt_oracle','Автомат «Чек судьбы»',1,'img/interiors/decor/receipt-oracle.png','Автомат с предсказаниями на стойке.'],
 ['shop-hand','skin_chair_high_five','Кресло «Дай пять»',2,'img/interiors/decor/hand-seat.png','Мягкое кресло-ладонь для гостей.'],
 ['shop-ufo','lux_coffee_ufo','Кофейное НЛО',2,'img/interiors/decor/coffee-ufo.png','Подвесной декор со стаканчиком в луче.'],
 ['shop-riviera','int_lux_terrace','Интерьер «Ривьера»',3,'img/interiors/lux_terrace.png','Лазурная плитка, тёплый камень и морские оттенки.'],
 ['shop-gallery','int_lux_gallery','Интерьер «Белая галерея»',3,'img/interiors/lux_gallery.png','Светлый камень, терраццо и кобальтовые кресла.'],
 ['shop-orbit','lux_x_orbit','Орбита обжарщика',3,'img/supplier/front/x_orbit.png','Деталь на передней стойке.']
].map(([id,sku,name,rarity,image,description])=>({id,sku,name,rarity,image,description,kind:'item'}));
const newItems=[
 ['cassette-cat','Кот на кассете',0,'shelf','Рыжий кот присвоил себе старую кассету.'],
 ['terrarium','Оранжерея в миниатюре',1,'shelf','Латунный террариум с папоротником и красным грибом.'],
 ['neon-moon','Неон «Кофе после полуночи»',2,'wall','Полумесяц и чашка для стены кофейни.']
].map(([id,name,rarity,slot,description])=>({id,name,rarity,slot,description,kind:'item',image:'img/supplier/front/'+id+'.png'}));
const items=legacyItems.concat(shopItems,newItems);
const tiers=[
 {id:'first',name:'Утренний завоз',bag:'first',cups:60,cashBase:25000,weights:[75,22,3,0,0]},
 {id:'hall',name:'Барная поставка',bag:'hall',cups:140,cashBase:250000,weights:[55,30,12,3,0]},
 {id:'author',name:'Поставка шефа',bag:'author',cups:300,cashBase:1500000,weights:[55,28,12,4,1]}
];
const currencies=['cash','xp'].flatMap(kind=>rarities.map((_,rarity)=>({
 id:kind+'_'+rarity,name:kind==='cash'?'Валюта':'Опыт',rarity,kind,
 image:'img/supplier/'+kind+'.png',description:'Применяется из инвентаря.'
})));
const rewards=items.concat(currencies);
for(const tier of tiers)tier.pool=rewards.filter(i=>!i.archived&&tier.weights[i.rarity]>0).map(i=>i.id);
function migrate(s){
 s.equipped=s.equipped||{};s.equipped.table=s.equipped.table||null;
 s.gifts=s.gifts||{};for(const t of tiers)if(!s.gifts[t.id])s.gifts[t.id]={progress:t.id==='first'?Math.max(0,Math.floor(Number(s.giftProgress)||0)):0,tickets:t.id==='first'?Math.max(0,Math.floor(Number(s.giftTickets)||0)):0};
 for(const t of tiers){const g=s.gifts[t.id];g.tickets=Math.max(0,Math.floor(Number(g.tickets)||0));g.progress=Math.max(0,Math.floor(Number(g.progress)||0));g.tickets+=Math.floor(g.progress/t.cups);g.progress%=t.cups;}
 delete s.giftProgress;delete s.giftTickets;s.version=4;return s;
}
function fresh(){
 return {version:4,gifts:Object.fromEntries(tiers.map(t=>[t.id,{progress:0,tickets:0}])),
   owned:{},equipped:{},opened:0,history:[],pending:null};
}
function pick(t,r1,r2,r3,owned=()=>false){
 if(![r1,r2,r3].every(n=>Number.isFinite(n)&&n>=0&&n<1))throw Error('Некорректная случайная выборка');
 let roll=r1*100;
 const rarity=t.weights.findIndex(weight=>(roll-=weight)<0);
 const pool=rewards.filter(i=>i.rarity===rarity&&t.pool.includes(i.id)&&i.kind==='item'&&!owned(i));
 if(r3<.7&&pool.length)return pool[Math.floor(r2*pool.length)];
 const kind=(r3<.7?r2<2/3:r3<.9)?'cash':'xp';
 return currencies.find(i=>i.kind===kind&&i.rarity===rarity);
}
function value(item,t){
 if(item.kind==='cash')return Math.round(t.cashBase*[.08,.2,.5,1,2][item.rarity]/100)*100;
 if(item.kind==='xp')return [15,35,75,150,300][item.rarity]*[1,2,4][tiers.indexOf(t)];
 return 0;
}
function award(s,item,record){
 if(item.kind==='item')s.owned[item.id]={at:record.at,source:record.tier};
 const row={...record,item:item.id,kind:item.kind};
 s.history.unshift(row);s.history=s.history.slice(0,60);s.pending=row;s.opened++;
 return row;
}
function sale(s,n=1){if(!Number.isSafeInteger(n)||n<1)return;migrate(s);for(const t of tiers){const g=s.gifts[t.id],total=g.progress+n;g.tickets+=Math.floor(total/t.cups);g.progress=total%t.cups;}}
function resale(item,t){return item?.kind==='item'&&!item.sku&&t?Math.floor(t.cashBase*[.12,.2,.32,.45,.6][item.rarity]/100)*100:0;}
return{version:4,rarities,items,rewards,tiers,fresh,migrate,pick,value,award,sale,resale};
});
