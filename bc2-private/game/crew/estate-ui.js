function propertyDescription(i){let p=propertyProfiles[i];return p.area+' м² · '+p.plan+' · '+p.audience}
function venueSketch(i){
 let p=propertyProfiles[i];return '<div class="venue-sketch venue-sketch-'+i+'"><i class="plan-bar"></i>'+p.seats.map(([x,y])=>'<i class="plan-table" style="left:'+x/3+'%;top:'+(48+y*39)+'%"></i>').join('')+'<i class="plan-door '+p.door+'"></i>'+(i===2?'<i class="plan-column"></i>':'')+'</div>'
}
function roomInspection(){
 let p=estate()
 return head(place().name+' · '+p.area+' м²')+hint(profile().plan+' · '+profile().audience)+line('Офисы по соседству',p.office?'Есть':'Нет')+line('Уличный поток',Math.round(profile().traffic*p.footfall*100)+'%')+
 Object.keys(surfaces).map(k=>line(surfaces[k],Math.round(p.conditions[k])+'% износа')).join('')+
 (p.inspected?hint(p.hidden?'При осмотре нашли: '+p.hidden+'. Можно устранить до появления проблемы.':'Осмотр: серьёзных скрытых дефектов не обнаружено.')+(p.hidden?btn('Устранить дефект · 6 500 ₽',()=>{if(spend(6500,'Мастер · '+p.hidden)){p.hidden=null;p.rev++;update()}}):''):btn('Осмотреть коммуникации и отделку',()=>{p.inspected=true;p.rev++;record('Провели технический осмотр');update()},'Проверишь состояние до первого ЧП.','primary'))+btn('Ремонт и материалы',link('renovate'))+btn('Назад',back)
}
function renovationPanel(){
 let p=estate()
 return hint('Износ каждой части отдельный. Восстановление дешевле, замена обнуляет износ. Во время ремонта пола места для гостей недоступны; ремонт стойки останавливает эспрессо-посты.')+
 Object.keys(surfaces).map((k,i)=>btn(surfaces[k]+' · '+Math.round(p.conditions[k])+'% износа',link('surface:'+i),propertyBusy(k)?'Мастера уже работают':styleNames[p.finish[k]]||'Базовая отделка')).join('')+
 btn('Дизайн заведения',link('design'))+btn('Расстановка и мебель',link('roomplan'))+btn('Осмотреть помещение',link('inspect'))
}
function surfacePanel(i){
 let k=Object.keys(surfaces)[i],p=estate();if(!k)return hint('Не найдено')
 let running=p.repairs.find(j=>j.key===k)
 if(running)return head(surfaces[k])+hint('Работы до '+time(running.end))
 function choose(restore,close){if(repairSurface(k,restore,close))done(surfaces[k]+' · '+(s.city.opening||s.night?'готово':'мастера приступили'))}
 return head(surfaces[k])+line('Износ',Math.round(p.conditions[k])+'%')+line('Восстановить',M(repairPrice(k,true)))+line('Заменить',M(repairPrice(k,false)))+
 btn('Восстановить',()=>choose(true,false),'Оставить материал; частичный износ сохранится','primary')+
 (['wall','light'].includes(k)?btn('Восстановить своими руками · '+M(Math.round(repairPrice(k,true)*.44/100)*100),()=>{if(repairSurface(k,true,false,null,true))done('Работы своими силами');else notify('Ты занят или не хватает денег')},'Только материалы, результат скромнее.'):'')+btn('Заменить материал',()=>route('materials',k),'Новая отделка по выбранному стилю.')+
 (!s.city.opening&&!s.night?btn('Восстановить с закрытием дверей',()=>choose(true,true),'Перерыв на 30 игровых минут.'):'')
}
function materialsPanel(k){
 return head(surfaces[k]||'Отделка')+hint('Цена новой отделки: '+M(repairPrice(k,false))+'. Работы занимают час в открытой кофейне.')+
 Object.entries(styleNames).map(([id,title])=>btn(title,()=>{if(repairSurface(k,false,false,id))done('Материал выбран · '+title)},styleAudience[id])).join('')
}
function designPanel(){
 let p=estate(),price=Math.round((19000+p.area*320)/100)*100
 return head('Концепция заведения')+hint('Смена стиля — это ремонт всех четырёх зон и выбор новой целевой аудитории. Мебель сохраняется; её можно менять отдельно.')+
 Object.entries(styleNames).map(([id,title])=>btn((s.style===id?'• ':'')+title+' · '+M(price),()=>{
 if(s.style===id&&Object.values(p.conditions).every(v=>v<8))return notify('Уже есть')
 if(p.repairs.length)return notify('Дождись завершения работ')
 if(!spend(price,'Концепция · '+title))return
 s.style=id;for(let k in surfaces){if(s.city.opening||s.night){p.finish[k]=id;p.conditions[k]=0}else p.repairs.push({key:k,to:0,finish:id,day:s.day,end:Math.min(dayEnd(),s.t+5400)})}
 if(!s.city.opening&&!s.night)s.floor.doors=Math.max(s.floor.doors,Math.min(dayEnd(),s.t+5400))
 syncEstate();done('Концепция · '+title)
 },styleAudience[id])).join('')
}
function furnitureGlyph(c){return c.kind==='sofa'?'Диван':c.kind==='seat'?'Стол':c.kind==='plant'?'Фикус':'Декор'}
function planObject(a,mode,extra=''){
 let c=catalogItem(a),kind=c.kind,small=['plant','decor'].includes(kind),label=furnitureGlyph(c)+(a.id?' '+a.id:'')
 let style='left:'+a.x/250*100+'%;top:'+(18+a.y*64)+'%;width:'+itemRadius(c)*2/250*100+'%;height:'+(small?13:24)+'%;--itemtone:'+itemTone(a)
 return '<'+(mode==='select'?'span':'button')+' class="floor-object '+kind+' '+extra+'" style="'+style+'"'+(mode==='select'?'':call(()=>route('furn:'+a.id)))+'><b>'+label+'</b></'+(mode==='select'?'span':'button')+'>'
}
function floorPlan(mode='browse',a=null,selection=null,c=null){
 let p=estate(),ghost=selection&&c?{sku:c.id,x:selection.x,y:selection.y,id:0}:null,problem=ghost&&placementProblem(c,ghost.x,ghost.y,a?.id||0)
 return '<div class="placement-plan"><div class="plan-fixed">'+(reverseBar()?'КАССА · КОФЕ · ВЫДАЧА':'ВЫДАЧА · КОФЕ · КАССА')+'</div><div class="placement-grid floor-map" '+(mode==='select'?'data-furn-map aria-label="Выбери место на плане"':'aria-label="План зала"')+'><div class="floor-queue '+(reverseBar()?'left':'right')+'">ПРОХОД</div>'+(s.city.site===1?'<div class="floor-entrance">ВХОД</div>':'')+(s.city.site===2?'<div class="floor-column">Колонна</div>':'')+
 p.items.filter(z=>!z.patio).map(z=>planObject(z,mode,z.id===a?.id?'origin':'')).join('')+
 p.deliveries.filter(d=>!d.storage).map(d=>planObject(d.item,'select','incoming')).join('')+
 (ghost?planObject(ghost,'select','ghost '+(problem?'blocked':'available')):'')+'</div><div class="plan-walk">Вход '+(profile().door==='left'?'слева':'справа')+' · '+(mode==='select'?'коснись плана, чтобы выбрать место':'тап по предмету — управление')+'</div></div>'
}
function furnitureCard(a,stored=false){
 let c=catalogItem(a),i=seatItems().indexOf(a)
 return '<div class="furn-card"><div class="furn-card-heading">'+(c.design&&typeof shopThumbnail==='function'?shopThumbnail(c.design,'furn-art'):'<i class="furn-swatch '+c.kind+'" style="--itemtone:'+itemTone(a)+'"></i>')+'<div><b>'+furnitureGlyph(c)+' №'+a.id+' · '+c.name+'</b><small>'+rarityNames[c.rare]+' · износ '+Math.round(a.wear)+'%'+(i>=0?' · '+tableName(i):'')+'</small></div></div><div class="furn-actions">'+(!a.patio?btn(stored?'Поставить':'Переставить',()=>route('placement',{id:a.id}),'','primary'):'')+btn('Управлять',link('furn:'+a.id))+'</div></div>'
}
function inventoryPanel(){
 let p=estate()
 return '<div class="furn-toolbar">'+btn('Купить мебель',link('furnmarket'),'','primary')+btn('Мебель на складе · '+p.storage.length,link('furnstorage'))+'</div>'+
 head('План зала · '+p.area+' м²')+floorPlan()+hint('Нажми на предмет на плане или выбери «Переставить» под ним.')+
 (p.deliveries||[]).map(d=>line('В доставке · '+catalogItem(d.item).name,'день '+d.day)).join('')+
 head('В зале · '+p.items.length)+(p.items.map(a=>furnitureCard(a)).join('')||hint('Пока пусто. Купи мебель или поставь предмет со склада.'))+
 btn('Весь интерьер',link('layout'))
}
function furnitureStorage(){
 let p=estate();return btn('Купить мебель',link('furnmarket'),'','primary')+hint('Предметы здесь не занимают места в зале. Поставь их в любой момент.')+
 (p.storage.map(a=>furnitureCard(a,true)).join('')||hint('Склад мебели пуст.'))+p.deliveries.filter(z=>z.storage).map(z=>line('В доставке · '+catalogItem(z.item).name,'день '+z.day)).join('')+btn('План зала',link('roomplan'))
}
function furnitureDetail(id){
 let a=itemById(id);if(!a)return hint('Предмет уже продан')
 let c=catalogItem(a),price=Math.max(1000,Math.round(a.paid*(.13+a.wear*.003)/100)*100),stored=storedItem(id),block=removalProblem(id)
 return (c.design&&typeof shopThumbnail==='function'?shopThumbnail(c.design,'merch-detail-art'):'')+head(c.name+' №'+id)+line('Расположение',stored?'На складе':'В зале')+line('Износ',Math.round(a.wear)+'%')+line('Редкость',rarityNames[c.rare])+line('Куплен за',M(a.paid))+(a.serial?line('Номер',a.serial):'')+hint(c.desc)+
 (!a.patio?btn(stored?'Поставить в зал':'Переставить',()=>route('placement',{id}), 'Выбери место на плане.','primary'):'')+
 (['seat','sofa'].includes(c.kind)?btn('Перекрасить / перетянуть',()=>route('furncolor',id),'Выбери материал · '+M(furniturePaintPrice(a))):'')+
 (a.wear>=8?btn('Восстановить · '+M(price),()=>{if(restoreFurniture(id))update();else notify('Не хватает денег или предмет уже восстановлен')},'Останутся следы предыдущей эксплуатации.'):'')+
 (!stored&&!a.patio&&!block?btn('Убрать на склад',()=>{if(storeFurniture(id)){route('furnstorage',null,true);notify('Предмет на складе')}} ,'Без продажи и дополнительных расходов'):'')+
 (!a.patio&&!block?btn('Продать за '+M(a.paid*.5),()=>route('furnsale',id),'Половина первоначальной цены.'):'')+
 (block&&!a.patio?'<div class="placement-status blocked">'+block+'</div>':'')+btn('Назад',back)
}
function furnitureMarket(filter='all'){
 let categories=[['all','Всё'],['seat','Столы и стулья'],['sofa','Диваны'],['decor','Декор']],offers=marketOffers().filter(c=>filter==='all'||!filter||(filter==='decor'?['plant','decor'].includes(c.kind):c.kind===filter))
 return line('На счёте',M(s.cash))+'<div class="market-filters">'+categories.map(([id,label])=>btn(label,()=>route('furnmarket',id,true),'',(filter||'all')===id?'primary':'')).join('')+'</div>'+hint('Можно выбрать место или купить на склад. Редкости обновляются раз в неделю.')+
 (offers.map(c=>'<div class="furn-card"><div class="furn-card-heading">'+(c.design&&typeof shopThumbnail==='function'?shopThumbnail(c.design,'furn-art'):'<i class="furn-swatch '+c.kind+'" style="--itemtone:'+c.tone+'"></i>')+'<div><b>'+c.name+'</b><small>'+rarityNames[c.rare]+' · '+M(c.cost)+(typeof progressItemLevel==='function'?progressLabel(progressItemLevel(c.id)):'')+'</small></div></div><small>'+c.desc+(c.rare>=2?' · доставка 1–2 дня вне подготовки':'')+'</small><div class="furn-actions">'+btn('Купить и поставить',()=>route('placement',{sku:c.id}),'','primary')+btn('На склад',()=>{if(buyFurniture(c.id,0,0,true)){update();notify('Покупка оформлена')}else notify('Не хватает денег или предмет уже куплен')})+'</div></div>').join('')||hint('В этой категории пока нет предложений.'))+btn('Моя мебель',link('roomplan'))
}
function placementPanel(data){
 let p=estate(),a=data.id?itemById(data.id):null,c=a?catalogItem(a):furnitureCatalog.find(v=>v.id===data.sku);if(!c)return hint('Предмет недоступен')
 if((!a||storedItem(a.id))&&typeof progressItemLevel==='function'&&!progressAllowed(progressItemLevel(c.id)))return head(c.name)+hint('Требуется уровень '+progressItemLevel(c.id))+btn('Развитие кофейни',link('progress'))+btn('Назад',back)
 let spots=freeFurnitureSpots(c,a?.id||0),fresh=spots.filter(q=>!a||storedItem(a.id)||Math.abs(q.x-a.x)>8||Math.abs(q.y-a.y)>.07)
 if(!data.selection){data.selection=fresh[0]||spots[0]||{x:114,y:.5}}
 let q=data.selection,problem=placementProblem(c,q.x,q.y,a?.id||0),afford=!!a||s.cash>=c.cost,offered=!!a||marketOffers().includes(c),valid=!problem&&afford&&offered
 let note=problem||(!afford?'Не хватает '+M(c.cost-s.cash):!offered?'Этот предмет уже недоступен':'Свободно — можно поставить')
 return head(c.name)+line(a?'Стоимость переноса':'Стоимость покупки',a?'Бесплатно':M(c.cost))+floorPlan('select',a,q,c)+
 '<div class="placement-status '+(valid?'available':'blocked')+'" role="status">'+note+'</div>'+
 '<div class="furn-actions">'+btn('Найти свободное место',()=>{if(!spots.length)return notify('Нет места. Убери предмет на склад');let ix=fresh.findIndex(v=>v.x===q.x&&v.y===q.y);data.selection=fresh[(ix+1)%fresh.length]||spots[0];update()})+btn('Отмена',back)+'</div>'+
 (valid?btn(a?'Поставить здесь':'Купить и поставить · '+M(c.cost),()=>{let ok=a?moveFurniture(a.id,q.x,q.y):buyFurniture(c.id,q.x,q.y);if(ok){historyStack=[];route('roomplan',null,true);notify(a?'Мебель переставлена':'Покупка оформлена')}else update()},'','primary'):hint('Выбери другое место'+(!a?' или купи на склад.':'.')))+
 (!a?btn('Купить на склад · '+M(c.cost),()=>{if(buyFurniture(c.id,0,0,true)){historyStack=[];route('furnstorage',null,true);notify('Покупка оформлена')}else update()}):'')+
 hint('В режиме размещения смена временно остановлена. Красный контур показывает конфликт, зелёный — допустимую позицию.')
}
function equipmentPanel(){
 let m=machineSpec(),p=estate()
 return (m.design&&typeof shopThumbnail==='function'?shopThumbnail(m.design,'merch-detail-art'):'')+head(m.name)+line('Модернизация',machineTune()+' / 3')+(machineTune()<3?btn('Модернизировать · '+M(machineTuneCost()),()=>{if(machineTuneUp())done('Машина модернизирована');else notify('Освободи группы, проверь уровень и баланс')},'−6,5% времени за ступень · ур. '+(3+machineTune()*5)):'')+line('Группы',m.groups)+line('Износ',Math.round(s.wear)+'%')+line('Рабочих постов занято',machineJobs().length+'/'+m.groups)+(p.lease?hint('Лизинг: '+M(p.lease.daily)+'/смена, осталось '+p.lease.left+' платежей'):'')+
 (s.broken?btn('Проблема с кофемашиной',link('case:repair')):'')+
 btn('Профилактика · 3 200 ₽',()=>{if(s.broken)return notify('Нужен мастер');if(machineJobs().length)return notify('Дождись свободной машины');if(spend(3200,'Сервис кофемашины')){s.wear=Math.max(0,s.wear-22);update()}},'Снижает износ на 22 пункта.')+
 head('Магазин кофемашин')+
 coffeeModels.map((a,i)=>i===p.machine?line(a.name,'Установлена','good'):equipmentAvailable(i)?btn(a.name+' · '+M(a.price),link('equipbuy:'+i),a.rare+' · '+a.desc+(typeof progressItemLevel==='function'?progressLabel(progressItemLevel(a.id)):'')):'').join('')+btn('Назад',back)
}
function equipmentBuy(i){
 let m=coffeeModels[i],p=estate();if(!m)return hint('Не найдено')
 if(typeof progressItemLevel==='function'&&!progressAllowed(progressItemLevel(m.id)))return head(m.name)+hint(m.desc)+hint('Требуется уровень '+progressItemLevel(m.id))+btn('Развитие кофейни',link('progress'))+btn('Назад',back)
 let trade=typeof seasonMachineTrade==='function'?seasonMachineTrade():Math.round(machineSpec().price*.5*(1-s.wear/200))
 return (m.design&&typeof shopThumbnail==='function'?shopThumbnail(m.design,'merch-detail-art'):'')+head(m.name)+hint(m.desc)+line('Группы',m.groups)+line('Зачёт старой',M(trade))+line('К доплате',M(Math.max(0,m.price-trade)))+
 btn('Купить с зачётом',()=>{if(changeMachine(i))done('Установили '+m.name);else notify('Проверь бюджет, лизинг и свободные посты')},'Меняет внешний вид и реальные рабочие посты.','primary')+
 btn('Лизинг · '+M(Math.max(0,Math.round(m.price*.26)-trade)),()=>{if(changeMachine(i,true))done('Установили в лизинг '+m.name);else notify('Проверь бюджет, лизинг и свободные посты')},M(Math.round(m.price*.90/45))+' за смену · 45 смен')
}

function workplanPanel(){
 let p=estate(),current=p.workplan||0,price=barPlanPrice()
 return head('Коммуникации и рабочие посты')+hint('Кассу, эспрессо-посты, фильтр и мойку можно перенести одновременно. Кухня и несущие стены остаются на месте.')+
 [0,1].map(i=>'<div class="workplan-map"><div class="station-back">'+(i?'ФИЛЬТР　 ВИТРИНА　 КОФЕ　 МОЙКА':'МОЙКА　 КОФЕ　 ВИТРИНА　 ФИЛЬТР')+'</div><div class="station-front">'+(i?'КАССА　　 ВЫДАЧА':'ВЫДАЧА　　 КАССА')+'</div><small>Вход в зал '+(profile().door==='left'?'слева':'справа')+'</small></div>'+ (current===i?line('Установлена', 'Текущая схема','good'):btn('Перенести · '+M(price),()=>{if(changeBarPlan(i))done('Рабочие посты перенесены');else notify(!barPlanFit(i)?'Убери мебель с будущей линии ожидания':'Дождись закрытия, проверь бюджет и ремонт')},((profile().door==='left')===!!i?'Короткий путь к кассе · быстрее приём заказов':'Гости проходят через зал')+(!barPlanFit(i)?' · проход перекрыт':'')))).join('')+
 hint('Работы доступны до открытия или ночью. В стоимость входят электрика, вода и пусконаладка.')+btn('Мебель и проходы',link('roomplan'))
}
function furnitureColorPanel(id){
 let a=itemById(id);if(!a)return hint('Предмет уже продан')
 return head(catalogItem(a).name)+hint('Отделка меняет цвет предмета непосредственно в зале. Обновляется обивка или верхний слой — износ немного снижается.')+
 furnitureColors.map(([v,n,c])=>btn((v===(a.color||'original')?'Установлено · ':'')+n,()=>{if(colorFurniture(id,v))done('Мебель обновлена');else notify('Не хватает денег или отделка уже выбрана')},M(furniturePaintPrice(a)))).join('')+btn('Назад',back)
}
