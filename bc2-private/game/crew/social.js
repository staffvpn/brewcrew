// BREW ENGINE / SOCIAL: actual people, situations, persistent culture, distinct RNG.
// A line is an exchange, not an alarm. Only incidents require a manager's decision.
const socialVoices=['Циник','Провокатор','Сухой юмор','Пиздабол','Душнила','Свой в доску','Профессионал','Раздолбай','Молчун']
const socialPolicyNames={polite:'Нормальный сервис',dry:'Сарказм без перехода на личности',rough:'Грубо, но по делу'}
const socialLines={
 mock:[
 ['Смотри, с каким сложным выражением лица читают четыре напитка.','Может, там ещё договор на аренду мелким шрифтом.'],
 ['Щас спросит, какие ноты.','Я бы ему уже сертификат выдал, лишь бы мы закрыли заказ.'],
 ['Смотри, как он смотрит на меню.','Как будто это договор ипотеки, блядь.'],
 ['Как думаешь, сейчас спросит, можно ли побыстрее?','Спасибо, что вслух только мне сказал.'],
 ['С таким важным видом он мог бы заказывать всю кофейню.','Пока заказывает один стакан.'],
 ['У него лицо, как будто кофе ему задолжал денег.','Главное, чтоб не я.'],
 ['Сейчас минуту будет выбирать, а потом возьмёт то, за чем пришёл.','Люблю, когда решение принято до консультации.'],
 ['Я хотел сказать: «не нравится — не пей».','Это ты сдержался или просто не успел?'],
 ['Сейчас спросит, что посоветуем, и всё равно возьмёт своё.','Я уже готов к этой профессиональной дискуссии.'],
 ['Он смотрит в нашу сторону.','Мы тоже время видим.'],
 ['У человека важный вид. Наверное, очень важно, чтобы мы опоздали вместо него.','Пусть важный кофе ждёт как все.'],
 ['Сейчас бы ещё каждому объяснить, что я не нейросеть.','Пока блядь только касса работает без эмоций.']
 ],
 idle:[
 'Я вышел на работу, а работа почему-то тоже вышла.',
 'Так, я уже устал. Кто-нибудь знает, во сколько сегодня начнём работать?',
 'Мы открылись. Теперь главное не показать это людям.',
 'Сегодня не увольняюсь. До обеда точно.',
 'Один раз хочу открыть кофейню и не открывать рабочий чат.',
 'У меня в трудовой книжке скоро будет не стаж, а компромат.',
 'Я люблю кофе. Людей, которые его заказывают, не очень.',
 'Если владелец спросит, как дела, скажи: в процессе. В процессе чего — не уточняй.',
 'Хотелось бы иметь такой же график, как у поставщика. Обещать и не приезжать.',
 'Наконец-то тишина. Даже подозрительно, блядь.',
 'Работа мечты: мечтаешь о выходном, пока работаешь.',
 'Вчера хотел уволиться. Сегодня забыл. Завтра повторю.',
 'Я сюда пришёл работать с кофе. Об этом, видимо, никого не предупредили.',
 'Хорошо, что мы не ресторан. Представьте, сколько ещё людей могли бы быть недовольны.',
 'У нас сегодня план: дожить до размена.',
 'Если это семейный бизнес, я хочу подать на развод.',
 'Нет, я не на нервах. Это мой обычный рабочий интерфейс.',
 'Вчера так хорошо поработали, что сегодня снова надо. Что за хуйня?',
 'Собрание персонала в восемь утра — это когда все опаздывают, но одновременно.',
 'Хочу хотя бы одну неделю без фразы «это пока временно».',
 'Я уже мысленно закрылся. Осталось предупредить клиентов.',
 'Знаю все сорта кофе, не знаю, где мой выходной.',
 'Владелец говорит, что мы делаем больше, чем просто кофе. Это точно: ещё и его работу.',
 'У меня сегодня прекрасное настроение. Не провоцируйте.',
 'Кто придумал, что кофе бодрит? Я после пятого просто злюсь быстрее.',
 'Поднимите мне зарплату хотя бы до моей взрослой жизни.',
 'Мне кажется, мой отпуск уже вышел на работу вместо меня.'
 ],
 rush:[
 ['Можно я умру после этой смены?','Сначала выдачу закрой.'],
 ['Я сегодня обедал?','Ты фотографировал обед, когда мы принимали поставку.'],
 ['Кто ставит стаканы ЗДЕСЬ?','Тот, кто уже на кассе и не слышит, как ты орёшь.'],
 ['Я сейчас ебнусь.','Не здесь. Здесь чистый пол.'],
 ['У нас очередь или наблюдательный совет?','Сейчас каждый ещё скажет, как лучше взбить молоко.'],
 ['Я за кассой, кофе, выдача — кто я?','Вакансия.'],
 ['Кофемашина греется, я тоже.','Только ты гарантию не проходишь.'],
 ['Ещё один капучино, и я перестаю различать родственников.','Только чеки не перепутай.'],
 ['Я обещал людям быстрый кофе.','Каким людям? У тебя уже электорат.'],
 ['Сними меня с выдачи, пожалуйста.','Сниму. Только некому будет поставить обратно.'],
 ['Это всё одному человеку?','Один заказ. Четыре человека. Восемь мнений.'],
 ['Мне нужна помощь.','Мне тоже. Но я хотя бы молчу.'],
 ['Пиздец тихо не получилось.','На тишину ставку не согласовали.'],
 ['Кто тут ответственный?','Судя по зарплате, вообще никто.'],
 ['Не трогай мои стаканы.','Это стаканы кофейни.','Поздно. Мы с ними уже сблизились.']
 ],
 pair:[
 ['Ты завтра работаешь?','Я завтра обещал болеть.'],
 ['Ты откуда узнал рецепт?','Из комментария к отзыву.'],
 ['Тебя вчера хвалили?','Да, сказали, что без меня было бы хуже. Планка невысокая.'],
 ['Ты слышал, что владелец опять называет нас семьёй?','Скажи ему, что в семье наследство положено.'],
 ['У меня собеседование после смены.','У меня тоже. Надеюсь, не в эту же кофейню.'],
 ['Какой у нас корпоративный стиль?','Не подавать виду.'],
 ['У меня списки дел закончились.','Сделай новый список, в котором будет старый.'],
 ['Кто сегодня закрывает?','Тот, кто последний узнает.'],
 ['Мне сказали развивать личный бренд.','Начни с бейджа, а то тебя путают с человеком, который работает.'],
 ['Я с ним не разговариваю.','У нас одна касса. Вы скоро начнёте переписываться чеками.'],
 ['Если я увольняюсь, ты за мной?','Я за тобой в графике. Это гораздо хуже.'],
 ['Тебе нравится наша работа?','Я люблю момент, когда она заканчивается.'],
 ['Ты не видел мою кружку?','Она теперь часть общего имущества, поздравляю.'],
 ['А если мы вдвоём уйдём?','Владелец назовёт это оптимизацией.'],
 ['Ты же обещал никому не рассказывать.','Я не рассказывал. Я рассказал одному человеку, который не считается человеком.']
 ],
 maid:[
 'Я только помыла. Кто это сделал? Кто здесь ходит вообще?',
 'Я не мойка. Я отдел по исчезновению чужих проблем.',
 'Подождите, там ещё один стакан. Он, сука, как последний сезон сериала.',
 'Кто оставил кружку с овсянкой? Она уже гражданство получила.',
 'По документам я мою посуду. По ощущениям — грехи всего коллектива.',
 'Бариста варит шесть секунд. Я отмываю после него до пенсии.',
 'Не складывайте ложки в чашки. Я потом археологию веду.',
 'Мне говорили: маленькая уютная кофейня. Уют, блядь, весь в раковине.',
 'Я сейчас закончу с полом. Люди после этого могут не заходить?',
 'Если эта чашка не отмоется, будем продавать как авторскую.'
 ],
 cook:[
 'Я приготовил завтрак. Теперь ждём, когда кто-нибудь оторвётся от обсуждения завтрака.',
 'Мне нельзя нервничать на кухне. Поэтому я нервничаю в общепите.',
 'Пашот попросили без желтка. Я не знал, что у яйца можно заказать увольнение.',
 'Слово «быстро» в меню прописывать больше не надо.',
 'У меня европейская кухня. Сроки поставок, видимо, тоже европейские.',
 'Мне опять сказали: чуть-чуть без всего. Я сейчас вынесу тарелку.',
 'В зале спорят, как это должно быть. Я бы пригласил их сюда, но жалко ножи.',
 'Мне нравится кухня. Дверь закрывается. Это всё, что я могу сказать.'
 ],
 guestQueue:[
 ['Я на работу опаздываю.','А мы, к сожалению, уже на ней.'],
 ['У вас долго ждать?','Если честно, то честный ответ вам не понравится.'],
 ['Можно мне без очереди? Я буквально на минуту.','Все перед вами тоже буквально.'],
 ['Я только кофе возьму.','Как и этот удивительный коллектив перед вами.'],
 ['Я ещё не решил.','Нормально. У нас очередь сама решила остаться.'],
 ['А можно просто горячую воду?','Можно. Бесплатно ещё нервный срыв.'],
 ['Мне как обычно.','Мы с таким уровнем текучки вообще не знаем, что такое обычно.'],
 ['А если я сам сделаю?','Вакансия есть. С графиком познакомим.'],
 ['Можно не делать так долго?','Это был главный пункт моего резюме.'],
 ['А у вас есть нормальный кофе?','Есть. Просто мы не с него начинаем разговор.'],
 ['А подешевле есть?','Эспрессо. Маленький, как надежда.'],
 ['Мне надо прямо сейчас.','Запишу это пожелание в историю цивилизации.'],
 ['Я у вас первый раз.','Добро пожаловать. Не обещаю, что последний.'],
 ['Я же нормально спросил.','Да я понял, блядь. С первого раза. Извините.'],
 ['Вы меня не услышали?','Услышал. Сейчас закончу то, что услышал перед вами.'],
 ['А вы всегда такой?','Нет. С утра иногда даже хуже.'],
 ['Мне как-нибудь без лишних разговоров.','Прекрасно. Вот теперь мы точно договорились.'],
 ['Что у вас за сервис?','Живой. Иногда даже слишком.'],
 ['У вас настроение плохое?','Нет, я выражаю лицо банковского кредита.'],
 ['Вы на меня вообще смотрите?','Я на дисплей смотрю. Он, к счастью, не задаёт вопросов.'],
 ['Можно прямо молниеносно?','Можно, если вы заказали выключатель. Кофе займёт чуть дольше.'],
 ['У вас кофе всегда столько стоит?','Нет, ещё бывает аренда.'],
 ['Можно вы на стакане имя напишете?','Можно. Только не забудьте его, когда позовём.'],
 ['А можно картой?','Конечно. Это наша самая отлаженная технология.']
 ],
 guestDrink:[
 'Я зашёл на пять минут. Уже чувствую себя частью интерьера.',
 'Кофе нормальный. Главное, никто не спрашивает, как у меня дела.',
 'У них здесь атмосфера такая, будто я пришёл к знакомым на смену.',
 'Наконец-то не улыбнулись на кассе. Чувствую человеческое отношение.',
 'Я бы поставил пять звёзд, но хочу посмотреть, что будет дальше.',
 'Здесь бариста разговаривают так, как я думаю на работе.',
 'Удивительное место. Заказал кофе, получил коллективную терапию.',
 'У них сегодня бариста злой. Вчера тоже. Стабильность.',
 'Необычно уютно, учитывая, что здесь кто-то явно собирается уволиться.',
 'У меня дома такая чашка. Правда, дома я её мою.',
 'В этой кофейне я отдыхаю от коллег. Слушаю чужих.',
 'Кофе холодный, зато разговоры горячие.',
 'Я пришёл поработать. Сижу и слушаю, как работают другие.',
 'Я остаюсь ещё на пять минут. Тут явно сейчас что-то случится.'
 ],
 laptop:[
 ['Можно мне пароль от вайфая?','Конечно. А за электричество по отдельности?'],
 ['Я здесь работаю удалённо.','Мы аренду почему-то платим очно.'],
 ['У меня ещё один созвон.','С вашей компанией у нас скоро будет корпоративный договор.'],
 ['А где розетка?','Там, где вы будете ещё два часа.'],
 ['Я сейчас на встрече.','Да, я слышал, мне список задач тоже уже прислали.'],
 ['Я ещё кофе не допил.','Он уже успел стать холодным брю.'],
 ['Можно музыку чуть тише?','А вы своё совещание можете чуть дороже?'],
 ['Мне только зарядиться.','Как и нашей кассе.'],
 ['Я тут буквально на полчаса.','Ваш ноутбук смотрит на меня с недоверием.'],
 ['У меня обед через час.','У нас, судя по всему, в следующей жизни.']
 ],
 coffee:[
 ['А какие ноты в зерне?','Я в этом месяце различаю только ноты просроченной зарплаты.'],
 ['Мне капучино без пены.','Понял: кофе с молоком, но с трудной биографией.'],
 ['А можно погорячее?','Можно. Только стакан не будет третьим сотрудником.'],
 ['Мне вкус как в детстве.','У меня в детстве не было кофемашины за двести тысяч.'],
 ['А это точно арабика?','По накладной — да. Остальное сегодня выясняем.'],
 ['Мне без сахара, я на диете.','Хорошо. Сахар вообще-то не навязываем.'],
 ['Вы сами пробовали этот кофе?','Работаю здесь. В этом и проблема.'],
 ['А чем отличается латте?','Тем, что его заказывают после вопроса про капучино.'],
 ['Можно добавить чуть молока?','Конечно, только давайте определимся, как заканчивается слово «чуть».'],
 ['Мне самый необычный кофе.','С сегодняшней сменой весь кофе необычный.']
 ],
 friendly:[
 ['Спасибо, реально вкусно.','Вот. Один нормальный человек сегодня.'],
 ['Вы сегодня бодрые какие-то.','Это третий кофе. Четвёртый будет кадровым решением.'],
 ['Не торопись, я никуда не спешу.','Охренеть. Запишу дату.'],
 ['Я оставлю чаевые.','Спасибо. Теперь можно купить себе ещё один наш кофе.'],
 ['У вас хорошо.','Никому не говорите. А то народа будет больше.'],
 ['Я завтра ещё зайду.','Только не в шесть утра. У нас у всех есть границы.'],
 ['Хорошего дня!','Наконец-то что-то невыполнимое, но приятное.'],
 ['Удачной смены.','Спасибо. Это звучало почти как молитва.']
 ],
 flirt:[
 ['Кажется, я теперь сюда хожу не только за кофе.','Тогда не забывай оставлять отзывы о кофе.'],
 ['Ты всегда такой смешной на работе?','Нет. В выходные я нормальный человек.'],
 ['Можно познакомиться?','Можно, только я на смене. Давай без цирка у кассы.'],
 ['Ты в пятницу работаешь?','Да. Это, к сожалению, самый романтический ответ, который у меня есть.'],
 ['Могу оставить номер.','Оставь, если хочется. Обещаю, без обязательной подписки.'],
 ['Приятно было поговорить.','Взаимно. Уже лучше половины сегодняшних заказов.']
 ],
 romance:[
 ['Вы после смены опять вдвоём уходите?','Мы в одну сторону едем. Остальное не для рабочего чата.'],
 ['А вчера после смены куда?','Это уже не вопрос по технологической карте.'],
 ['У меня свидание после закрытия.','Тогда скажи гостям, чтобы не заказывали в 22:59.'],
 ['Что за красота сегодня?','Вчера обещание пойти на свидание. Сегодня снова смена.'],
 ['Мне кажется, у вас тут служебный роман.','Служебное тут только то, что мы опять вместе закрываем.'],
 ['Я вчера выяснял отношения до трёх утра.','Хорошо, сегодня хотя бы выяснишь остатки молока.'],
 ['Бывшая любовь будет здесь кофе пить.','Отлично, ещё один постоянник с отрицательной маржой.'],
 ['Почему сегодня такое настроение?','Не спрашивай, если хочешь нормально со мной работать.']
 ],
 manager:[
 'Управляющий, я тебя уважаю. Но не настолько, чтобы ещё и бесплатно закрывать.',
 'А ты сегодня просто смотришь или тоже в общепите работаешь?',
 'Скажи ещё «командный дух». Мне уже аренду квартиры духом предложили оплатить.',
 'Мне очень хочется с тобой согласиться. Но это будет враньё в рабочее время.',
 'У меня всё под контролем. Кроме контроля.',
 'Люблю, когда говорят «быстрее» и больше ничего не происходит.',
 'А зарплату мы тоже будем согласовывать на следующей планёрке?',
 'Поставь меня в график на вчера. Тут всё равно всё задним числом.'
 ],
 solo:[
 'Сам себе бариста. Сам себе управляющий. Сам себе кадровая проблема.',
 'Так. Кофейня моя. Претензии почему-то тоже мои.',
 'Первый сотрудник ещё не найден, первый нервный срыв уже на месте.',
 'Если сейчас кто-то захочет сложный кофе, я найду себя заново.',
 'Никто не опаздывает. Удивительно, когда некому.',
 'Самое приятное в работе на себя — некому написать претензию. Самое неприятное тоже.',
 'Поставлю себе в график второго меня. Увидимся в суде по зарплате.',
 'Я сегодня управляю одним сотрудником. Он, сука, уже недоволен.',
 'Прекрасное помещение. Очень много пространства для моих ошибок.',
 'Взял кредит. Первую чашку кофе теперь пью вместе с банком.',
 'Так. Если я опоздаю на смену, мне кто-нибудь хотя бы позвонит?',
 'На собеседовании это всё звучало намного короче.',
 'Хочется сотрудника. Не идеального. Просто ещё одного, живого.',
 'Пойду помою посуду. Управленческий опыт не должен пропадать.',
 'Скоро найму персонал и начну скучать по тишине.',
 'Главное — не поругаться с самим собой при гостях.',
 'Сегодня пересматриваю структуру управления. Всё ещё один человек.',
 'Когда я говорил «свободный график», имел в виду совсем другое.',
 'Хотел бизнес. Получил работу с повышенной ответственностью.'
 ],
 dirty:[
 'Скажи, это на столе сироп или у нас новая отделка?',
 'Я бы убрал стол, но пока хочу понять, что за жидкость там живёт.',
 'Гости тут поели. По следам — довольно большой компанией.',
 'У нас на столе уже своя экосистема.',
 'Посуду уберём или заведём ей отдельную карточку в инвентаре?',
 'Там на полу кто-то пролил кофе. Экономия на ремонте: морилка уже есть.'
 ],
 stock:[
 'Скажи, у молока сегодня выходной?',
 'В меню это есть. В холодильнике — философский вопрос.',
 'Нам опять нужен поставщик. Давайте хотя бы тот, который поставляет.',
 'У нас прекрасная карта напитков. Часть существует исключительно в карте.',
 'Это последний десерт. Прошу отнестись с уважением, родственников у него нет.'
 ]
}
function socialNow(){return (s.day-1)*86400+s.t}
function socialState(){
 let z=s.city.social
 if(!z||z.schema!==1)z=s.city.social={schema:1,rng:Math.floor(hashUnit((estate()?.seed??s.seed)>>>0,41377)*4294967296)>>>0,seq:0,next:0,nextIssue:0,log:[],memories:[],used:{},bonds:{},edge:18,strict:50,warm:50,policy:'dry',fans:0,offended:0,counts:{speech:0,issue:0,recalled:0},live:null,quiet:false}
 z.log??=[];z.memories??=[];z.used??={};z.bonds??={};z.contacts??=[];z.habits??={};z.counts??={speech:0,issue:0,recalled:0}
 return z
}
function socialRandom(){let z=socialState();z.rng=(Math.imul(z.rng,1664525)+1013904223)>>>0;return z.rng/4294967296}
function socialPick(a){return a[Math.floor(socialRandom()*a.length)]}
function socialVoice(a){staffLife(a);return a.socialVoice??=(socialVoices[((a.uid*7+(estate()?.seed??s.seed))>>>0)%socialVoices.length])}
function socialStaff(){return s.staff.filter(a=>!a.away&&a.rushAbsentDay!==s.day&&a.until<=s.t&&depthShiftAllowed(a))}
function socialGuests(){return s.guests.filter(g=>inHall(g)&&!g.bulk&&g.stage!=='angry')}
function socialRef(a,kind){
 if(kind==='manager')return {kind,id:0,look:10,name:'Ты'}
 if(kind==='guest')return {kind,id:a.id,member:a.member,contact:a.socialContact,look:a.look,gender:typeof actorGender==='function'?actorGender(a):undefined,name:knownGuests[a.member]?.name||a.socialName||(typeof genderWord==='function'?genderWord(a,'Гость','Гостья'):'Гость')}
 staffLife(a);return {kind:'staff',id:a.uid,look:a.look,gender:typeof actorGender==='function'?actorGender(a):undefined,name:a.name}
}
function socialActor(ref){
 if(!ref)return null
 if(ref.kind==='staff')return s.staff.find(a=>a.uid===ref.id&&!a.away&&depthShiftAllowed(a)&&(!['Отгул','Опаздывает','Не вышел','Помогает соседям'].includes(a.reason)||a.until<=s.t))
 if(ref.kind==='guest'){let g=guestBy(ref.id);return g&&inHall(g)?g:null}
 return s.me||null
}
function socialActorKey(ref){return ref.kind==='guest'?'g'+ref.id:'a'+ref.look}
function socialTaste(g){
 if(g.socialTaste==null){let n=hashUnit((estate()?.seed??s.seed)>>>0,g.member!=null?64000+g.member:g.id+71000);let z=socialState();g.socialTaste=clamp(n*.8+(g.manner==='Легко идёт на контакт'?.18:g.manner==='Проверяет каждую мелочь'?-.15:0)+Math.max(0,z.edge-45)*.002,0,1)}
 return g.socialTaste
}
function socialBond(a,b){
 if(!a||!b)return null
 let key=r=>r.kind==='guest'?(r.member!=null?'r'+r.member:r.contact?'c'+r.contact:'g'+r.id):'a'+r.id
 let k=[key(a),key(b)].sort().join(':'),z=socialState()
 let rel=z.bonds[k]??={value:40,count:0,day:s.day,actors:[a,b]}
 rel.actors=[a,b];if(Object.keys(z.bonds).length>120){let stale=Object.keys(z.bonds).filter(key=>key!==k&&!z.bonds[key].status).sort((a,b)=>z.bonds[a].day-z.bonds[b].day)[0];if(stale)delete z.bonds[stale]}
 return rel
}
function socialName(ref){return ref?.name||'Смена'}
function socialLine(group,index,actors){
 let line=socialLines[group][index],texts=Array.isArray(line)?line:[line]
 return texts.map((text,i)=>({actor:actors[i%actors.length],text}))
}
function socialEmit(group,actors,custom=null,issue=null){
 if(['flirt','romance'].includes(group)&&typeof genderCompatible==='function'&&!genderCompatible(actors[0],actors[1]))return null
 let z=socialState(),now=socialNow(),index=-1
 if(!custom){
  let eligible=socialLines[group].map((_,i)=>i).filter(i=>(z.used[group+':'+i]??-1)<now)
  if(!eligible.length)return null
  index=socialPick(eligible);z.used[group+':'+index]=now+(group==='solo'?1050:2100)+Math.floor(socialRandom()*(group==='solo'?900:2700))
 }
 const lines=(custom||socialLine(group,index,actors)).map(l=>({...l,text:typeof castSpeech==='function'?castSpeech(l.text,l.actor,actors.find(a=>a!==l.actor)):l.text})),e={id:++z.seq,group,day:s.day,t:s.t,at:now,until:now+Math.min(78,36+lines.length*14),lines,issue:issue||null,result:null}
 z.log.unshift(e);z.log.length=Math.min(150,z.log.length)
 z.live=e;z.counts.speech=(z.counts.speech||0)+1
 if(issue)z.counts.issue=(z.counts.issue||0)+1
 // Conversation alters relationships, but an ordinary private joke is not a review.
 if(actors.length>1&&['pair','rush','romance','flirt','friendly'].includes(group)){
  let b=socialBond(actors[0],actors[1]);b.value=clamp(b.value+(group==='flirt'?3:1),0,100);b.count++;b.day=s.day
  let a=socialActor(actors[0]),other=socialActor(actors[1]);if(actors.every(r=>r.kind==='staff')&&a&&other&&a!==other)bond(a,other).value=clamp(bond(a,other).value+.6,0,100)
 }
 return e
}
function socialRemember(e,result,force=false){
 let z=socialState()
 if(!e||!force&&socialRandom()>.30||z.memories.some(m=>m.id===e.id))return
 let line=e.lines[e.lines.length-1]
 z.memories.unshift({id:e.id,day:e.day,actor:line.actor,text:line.text,result,recall:e.day+7+Math.floor(socialRandom()*15),group:e.group})
 z.memories.length=Math.min(55,z.memories.length)
}
function socialReaction(g,a,harsh){
 if(!g||!inHall(g)||g.socialReacted)return null
 g.socialReacted=true
 let z=socialState(),p=clamp(.24+socialTaste(g)*.59+(z.policy==='rough'?.12:0)-(s.t-g.born>g.patience*.7?.20:0)-(harsh?.13:0),.08,.94),ok=socialRandom()<p
 if(ok){z.fans++;g.patience+=35;g.greeted=true;if(g.member!=null){let r=s.city.members[g.member];r.loyalty=clamp(r.loyalty+1,-4,9)}if(socialRandom()<.08){s.rate=clamp(s.rate+.012,1,5);s.city.local=clamp(s.city.local+.6,-28,25)}}
 else{z.offended++;g.patience=Math.max(60,g.patience-45);if(g.member!=null){let r=s.city.members[g.member];r.loyalty=clamp(r.loyalty-1,-4,9)}if(socialRandom()<.18){s.rate=clamp(s.rate-.025,1,5);s.city.local=clamp(s.city.local-.3,-28,25);s.reviews.unshift({day:s.day,stars:2,text:'Кофе нормальный. У бариста стендап был немного за мой счёт.'});s.reviews.length=Math.min(24,s.reviews.length)}}
 return ok
}
function socialDemandFactor(h){let z=s.city.social;if(!z)return 1
 return clamp(1+(z.edge-18)*.001*((h>=15||s.style==='neon'||s.style==='loft')?1:-.42)+Math.tanh((z.fans-z.offended)/35)*.045,.88,1.15)
}
function socialSpeech(){
 let z=socialState(),team=socialStaff(),guests=socialGuests(),bar=team.filter(a=>a.job==='Бариста'),idle=team.filter(a=>!a.work),rush=waiting().length>=2,options=[]
 const add=(g,refs,w)=>{if(refs.length&&socialLines[g].some((_,i)=>(z.used[g+':'+i]??-1)<socialNow()))options.push({g,refs,w})}
 let a=socialPick(team),b=socialPick(team.filter(x=>x!==a)),ba=socialPick(bar),guest=socialPick(guests.filter(g=>['queue','pay'].includes(g.stage))),sit=socialPick(guests.filter(g=>g.stage==='drink')),laptop=socialPick(guests.filter(g=>g.stage==='drink'&&g.laptop))
 const A=a?socialRef(a,'staff'):null,B=b?socialRef(b,'staff'):null,C=ba?socialRef(ba,'staff'):null
 if(a){add('idle',[A],(idle.length?2:.8)*(socialVoice(a)==='Молчун'?.3:1));add('manager',[A],.6+(100-a.trust)/130+(socialVoice(a)==='Провокатор'?.8:socialVoice(a)==='Профессионал'?-.3:0));if(a.job==='Мойщица')add('maid',[A],1.9);if(a.job==='Повар')add('cook',[A],1.9);if(s.tables.some(Boolean)||s.city.dirt>20)add('dirty',[A],1.6);if(amount(1)<1000||amount(2)<2||amount(3)<4)add('stock',[A],1.8)}
 if(A&&B){add(rush?'rush':'pair',[A,B],rush?4:3);if(guest)add('mock',[A,B],2+z.edge*.025+(socialVoice(a)==='Циник'||socialVoice(a)==='Провокатор'?1.5:0));if(typeof genderCompatible!=='function'||genderCompatible(A,B))add('romance',[A,B],.55+(socialBond(A,B).value>55?.3:0))}
 if(guest&&C){let ref=socialRef(guest,'guest');add('guestQueue',[ref,C],z.policy==='polite'?1:3+(z.edge/55));if(guest.d<4)add('coffee',[ref,C],z.policy==='polite'?.65:2);if(guest.manner==='Легко идёт на контакт')add('friendly',[ref,C],1.5)}
 if(sit){let ref=socialRef(sit,'guest');add('guestDrink',[ref],2.7);if(C&&sit.manner==='Легко идёт на контакт')add('friendly',[ref,C],1.8)}
 if(laptop&&C)add('laptop',[socialRef(laptop,'guest'),C],3.7)
 let friendly=guests.filter(g=>(typeof genderCompatible!=='function'||genderCompatible(g,ba))&&g.manner==='Легко идёт на контакт'&&['pay','drink','pickup'].includes(g.stage))
 if(friendly.length&&C&&waiting().length<3)add('flirt',[socialRef(socialPick(friendly),'guest'),C],.65)
 if(!team.length&&s.me)add('solo',[socialRef(s.me,'manager')],2)
 // Recall a specific incident only when its original speaker is actually present.
 let memory=z.memories.find(m=>m.recall<=s.day&&m.actor.kind!=='manager'&&(m.actor.kind==='staff'?socialActor(m.actor):(m.actor.member!=null||m.actor.contact)&&guests.some(g=>m.actor.member!=null?g.member===m.actor.member:g.socialContact===m.actor.contact)))
 if(memory&&socialRandom()<.2){
  let r=memory.actor.kind==='staff'?memory.actor:socialRef(guests.find(g=>memory.actor.member!=null?g.member===memory.actor.member:g.socialContact===memory.actor.contact),'guest')
  let e=socialEmit('recall',[r],[{actor:r,text:'Помните, '+(s.day-memory.day)+' дней назад: «'+memory.text+'»? До сих пор вспоминаю.'}]);memory.recall=s.day+30;z.counts.recalled++;return e
 }
 let roll=socialRandom()*options.reduce((n,x)=>n+x.w,0),o=options.find(x=>(roll-=x.w)<0)
 if(!o)return null
 if(o.g==='flirt'){let g=socialActor(o.refs[0]),a=socialActor(o.refs[1]);if(g&&a&&socialRandom()<.50+socialTaste(g)*.3){socialContactFor(g);o.refs[0]=socialRef(g,'guest');socialFlirtProgress(o.refs[1],o.refs[0])}}
 let e=socialEmit(o.g,o.refs);if(!e)return null
 if(o.g==='mock'&&guest&&socialRandom()<.12){let ok=socialReaction(guest,a,true);if(ok!=null){e.result=ok?'Гость услышал и рассмеялся.':'Гость услышал подкол и замолчал.';e.lines.push({actor:socialRef(guest,'guest'),text:ok?'Да, всё слышно. Нормально.':'Между прочим, я всё слышу.'})}}

 if(['guestQueue','coffee','laptop'].includes(o.g)&&socialRandom()<.30){let g=socialActor(o.refs[0]),ok=socialReaction(g,ba,z.edge>60);if(ok!=null){e.result=ok?'Гость усмехнулся.':'Гость не оценил шутку.';if(ok&&socialRandom()<.35)e.lines.push({actor:o.refs[0],text:'Ладно, это было хорошо.'});else if(!ok&&socialRandom()<.45)e.lines.push({actor:o.refs[0],text:'Очень смешно. Кофе-то будет?'})}}
 if(e.group==='flirt'||e.group==='romance'||socialRandom()<.08)socialRemember(e,e.result)
 return e
}

// Every incident has an actual source, a consequence, and several plausible responses.
const socialIncidents={
 impatient:{title:'Гость требует всё и сразу',level:2,lines:['У меня встреча. Почему я должен опаздывать из-за вашего кофе?','Я всего на минуту зашёл. Теперь, блядь, придётся менять планы на жизнь.','Я смотрю, вы здесь не торопитесь. Можно мне тоже оформить отпуск?','Меня на работе за опоздание сожрут. Здесь хотя бы кофе дадут?']},
 receipt:{title:'Гость вспомнил про чек',level:1,lines:['Чек-то где? Мне бухгалтерия за этот кофе мозг вынесет.','У меня от вас только кофе и желание пожаловаться. Чек нужен.','У меня здесь бизнес-встреча. Кофе есть, доказательств нет.','Мне чек нужен не потому, что я вредный. Хотя теперь уже и поэтому тоже.']},
 spill:{title:'На полу теперь кофе',level:2,lines:['Стакан случайно упал. По-моему, у вас тут новый сорт напольного фильтра.','Я кофе разлил. Простите. Весь. Да, блядь, я сам в шоке.','Это мой стакан. Я не знал, что он так хорошо скользит.','Я могу бумажку взять? Тут, кажется, бумажки уже мало.']},
 odd:{title:'Гость пришёл с неожиданным вопросом',level:1,lines:['У вас тут кто управляющий? Я хочу сказать кое-что. Нет, я не из налоговой.','Могу я просто посидеть минуту? У меня день такой, что даже кофе жалко.','Я вот хотел спросить: вы сами вообще любите свою работу?','А вы можете посоветовать кофе, который не вызовет у меня желание уволиться?']},

 smoke:{title:'Перекур в неподходящее время',level:2,lines:['Я на две минуты. Если что — я не здесь.','Да я только затянулся, блядь. Неужели всё сгорело?','Поставьте мне перекур в график. Я всё равно там буду.','Что случилось? Я же за дверью кофейни. Не из страны.']},
 phone:{title:'Телефон важнее работы',level:2,lines:['Подожди, у меня человек рассказывает, как ему тяжело. Я ему рассказываю, как тяжело мне.','Это личное. Да, уже двадцать минут личное.','Я вообще-то по делу. Дело не ваше, конечно.','Сейчас. Тут такое в чате, что чашки должны подождать.']},
 snack:{title:'Десерт исчез',level:2,lines:['Он был бракованный. Я проверил. Вкусный брак.','Я списал чизкейк. Сначала, правда, съел.','У меня была дегустация. Себе. Без комиссии.','Он стоял очень грустный. Я не мог оставить его на витрине.']},
 guest:{title:'Бариста перегнул с шуткой',level:3,lines:['Я спросил, где хороший кофе. Мне сказали — дома. Это нормально?','Мне предложили самому встать за кассу. Я сюда не на собеседование приехал.','Ваш бариста сказал: «Пиздец, эксперт пришёл». Я всё слышал.','Я кофе заказал, а не билет на прожарку.','Скажите, у вас так со всеми или это я такой счастливый?','Я всего лишь попросил чек. Меня спросили, подавать ли декларацию за них тоже.']},
 manager:{title:'Управляющего тоже послали',level:3,lines:['Слушай, иди ты нахуй со своим «надо собраться». Я уже собрался в шесть утра.','Ты мне ещё скажи «мы семья». Я в этой семье уже третий раз посуду мою.','Хочешь быстрее? Встань рядом. А не стой как человек из управляющей компании.','Ты сначала график нормальный сделай, потом рассказывай, как мне отдыхать.','У меня ставка одна. Почему у меня должностей семь, блядь?']},
 gossip:{title:'Персонал обсуждает персонал',level:2,lines:['Я вообще не хотел говорить. Но он вчера вышел «на пять минут» и вернулся через сорок.','Я не сплетничаю. Я просто информирую коллектив о его будущем.','Оказывается, у нас трое знают, кто с кем спит. Четвёртый еще не знает, что это он.','Я такое про вчерашнее закрытие узнал. Если расскажу, график придётся менять.','Он про меня гостям рассказывает. Я теперь походу часть меню.']},
 laptop:{title:'Коворкер занял стол надолго',level:2,lines:['Мне ещё минут сорок. Я не могу встать, у меня там директор говорит.','Я второй час сижу? Нет, я второй час работаю. Кофе-то тут при чём?','Мне сказали «без проблем». Теперь почему-то проблемы.','Можно не трогать стол? У меня здесь ноутбук, зарядка и вся боль удалённой работы.']},
 flirt:{title:'Касса превратилась в свидание',level:1,lines:['Мы просто разговорились. Номерами обменялись. Я, конечно, не собираюсь писать прямо сейчас.','Это не флирт, это расширение клиентской базы.','Мне первый раз за день человек понравился. Даже кофе не раздражает.','Мы договорились после закрытия. До закрытия — только кофе.']},
 hungover:{title:'Сотрудник не в форме',level:2,lines:['Я сегодня нормально. Просто свет у вас какой-то агрессивный.','Вчера был день рождения. Сегодня я пересматриваю жизненные решения.','Мне кофе. Не гостям. Сейчас, пожалуйста.','Не задавай мне сложных вопросов. Я уже с утра ответил, кто я и где работаю.']},
 stall:{title:'Работа встала из-за разговора',level:2,lines:['Я ему объяснял разницу между капучино и латте. Спор внезапно стал философским.','Да мы буквально договорили. Ну, начали договаривать.','Я хотел уточнить один момент. Теперь обсуждаем рынок труда.','Он сказал, что дома лучше. Я спросил, зачем мы тогда встретились.']}
}
function socialIncident(){
 let z=socialState(),team=socialStaff(),idle=team.filter(a=>!a.work&&!s.cases.some(c=>c.actor===s.staff.indexOf(a))),bar=team.filter(a=>a.job==='Бариста'&&!s.cases.some(c=>c.actor===s.staff.indexOf(a))),gs=socialGuests().filter(g=>!s.cases.some(c=>c.guest===g.id)),q=waiting(),opts=[]
 const add=(type,a,g,w,b=null)=>{if((z.used['issue:'+type]??-1)<socialNow()){
 let discipline=['phone','smoke','snack','stall','hungover'].includes(type)?clamp(1.25-z.strict/140,.55,1.3):1
 let habit=a?z.habits[a.uid+':'+type]??1:1
 opts.push({type,a,g,w:Math.max(.05,w*habit*discipline),b})
 }}
 let a=socialPick(idle),ba=socialPick(bar),guest=socialPick(gs.filter(g=>['queue','pay','paid','brew','pickup'].includes(g.stage))),seat=socialPick(gs.filter(g=>g.stage==='drink'&&g.laptop)),maid=idle.find(a=>a.job==='Мойщица')
 if(a){add('phone',maid||a,null,(maid?2.3:1.1)*(socialVoice(maid||a)==='Раздолбай'?1.8:1));if(a.job==='Бариста')add('smoke',a,null,1.1+q.length*.5);if(stockSafe(2)>0)add('snack',a,null,socialVoice(a)==='Профессионал'?.35:1.5);if(s.t<36000&&s.day>1)add('hungover',a,null,.55);let other=team.find(b=>b!==a);if(other)add('gossip',a,null,1+(socialVoice(a)==='Пиздабол'?.6:0),other)}
 if(ba&&guest){add('guest',ba,guest,(z.policy==='rough'?2.4:z.policy==='polite'?.65:z.edge>45?2.0:1.2)+(q.length*.38)+(socialVoice(ba)==='Провокатор'?.8:0));if(!ba.work)add('stall',ba,guest,1.0);if(guest.manner==='Легко идёт на контакт'&&q.length<=2&&!ba.work&&(typeof genderCompatible!=='function'||genderCompatible(guest,ba)))add('flirt',ba,guest,.65)}
 let impatient=gs.find(g=>g.stage==='queue'&&s.t-g.born>Math.min(90,g.patience*.35))
 if(impatient)add('impatient',null,impatient,1.3+q.length*.3)
 let noCheck=gs.find(g=>g.noCheck&&['paid','brew','pickup','drink'].includes(g.stage));if(noCheck)add('receipt',null,noCheck,2)
 let seated=gs.find(g=>g.stage==='drink'&&g.end-s.t>180)
 if(seated&&s.city.dirt>10)add('spill',null,seated,.8)
 if(guest&&!ba)add('odd',null,guest,2)
 if(seat&&(q.some(g=>g.sit)||s.t-seat.born>1100))add('laptop',null,seat,2.0)
 if(ba&&(ba.stress>28||ba.trust<43||q.length>=3))add('manager',ba,null,.8+(100-ba.trust)/60+q.length*.18)
 if(!opts.length)return null
 let roll=socialRandom()*opts.reduce((n,x)=>n+x.w,0),o=opts.find(x=>(roll-=x.w)<0);if(!o)return null
 const {type,a:worker,g,b}=o,cfg=socialIncidents[type],ref=!worker||type==='guest'||type==='laptop'?socialRef(g,'guest'):socialRef(worker,'staff'),other=worker&&ref.kind==='guest'?socialRef(worker,'staff'):b?socialRef(b,'staff'):g?socialRef(g,'guest'):null
 let text=socialPick(cfg.lines),lines=[{actor:ref,text}]
 if(type==='guest'&&other)lines.push({actor:other,text:socialPick(['Да это шутка. Что теперь, официальное письмо писать?','Ну блядь, я даже договорить не успел.','Не ожидалось, что все услышат.','Ладно. Вот это, наверное, лишнее было.'])})
 if(type==='gossip'&&other)lines.push({actor:other,text:'У нас тут стены тонкие. Ты в курсе?'})
 let e=socialEmit(type,[ref,...(other?[other]:[])],lines,{type,worker:worker?socialRef(worker,'staff'):null,guest:g?socialRef(g,'guest'):null,other:b?socialRef(b,'staff'):null,level:cfg.level,deadline:s.t+360})
 if(!e)return null
 z.used['issue:'+type]=socialNow()+2400
 if(['phone','smoke','hungover','stall','flirt'].includes(type)&&worker&&!worker.work){worker.until=s.t+(type==='phone'?295:type==='smoke'?250:type==='hungover'?190:140);worker.reason=type==='smoke'?'На перекуре':type==='phone'?'В телефоне':'Отвлёкся';worker.socialBreak=e.id}
 if(type==='snack'&&amount(2)>0){e.issue.loss=drawLot(2,1);s.stats.loss+=e.issue.loss}
 if(type==='laptop'&&g)g.end+=240
 if(type==='spill')s.city.dirt=clamp(s.city.dirt+14,0,100)
 if(type==='impatient'&&g)g.patience=Math.max(g.patience,s.t-g.born+120)
 let id='social:'+e.id
 add(id,ref.name,e.lines[0].text,worker?s.staff.indexOf(worker):-1,e.issue.deadline)
 let c=has(id);if(c){c.kind='social';c.socialLevel=cfg.level;c.socialId=e.id;c.look=ref.look;if(g)c.guest=g.id;if(type==='guest'&&g)g.socialIssueId=e.id}
 return e
}
function stockSafe(i){return s.stock[i]?amount(i):0}
function socialEvent(id){return socialState().log.find(e=>e.id===+id)}
function socialFinish(e,choice){
 if(!e||!e.issue||e.result)return false
 let z=socialState(),i=e.issue,type=i.type,a=socialActor(i.worker),g=socialActor(i.guest),b=socialActor(i.other),cost=0,response='',roll=socialRandom(),taste=g?socialTaste(g):.5,stress=a?.stress||0,trust=a?.trust||50
 if(choice==='ignore'){
  if(g&&type==='guest'){socialReaction(g,a,true);g.patience=Math.max(60,g.patience-45)}
  if(a){a.trust=clamp(a.trust-1,0,100);if(b)bond(a,b).value=clamp(bond(a,b).value-3,0,100)}
  z.strict=clamp(z.strict-1,0,100);response='Ты не вмешался. Смена сделала свои выводы.'
 }else if(choice==='laugh'){
  z.edge=clamp(z.edge+3,0,100);z.warm=clamp(z.warm+.8,0,100);z.strict=clamp(z.strict-1,0,100)
  if(a)a.trust=clamp(a.trust+3,0,100)
  if(g&&type==='guest'){let ok=socialReaction(g,a,true);response=ok?'Гость неожиданно рассмеялся. Теперь это его любимый бариста.':'Гость не разделил юмор. В следующий раз может пройти мимо.'}
  else if(type==='laptop'&&g){let ok=roll<.28+taste*.48;response=ok?'Посмеялись вместе. Гость пообещал освобождать стол быстрее.':'Гость считает, что к нему пристали. Сделал заметку в телефоне.';if(ok)g.end=Math.min(g.end,s.t+90);else socialReaction(g,a,true)}
  else if(g&&!a){let ok=socialReaction(g,null,false);response=ok?'Гость улыбнулся. Разговор помог снять напряжение.':'Гость не оценил шутку. Дожидается заказа с недовольным лицом.'}
  else response=socialPick(['Сотрудник запомнил, что с тобой можно шутить. Не факт, что теперь будет слушаться.','Смена заржала. Работать дальше всё равно кто-то должен.','Юмор зашёл. Завтра могут решить, что это разрешение повторять.'])
 }else if(choice==='strict'){
  z.strict=clamp(z.strict+3,0,100);z.warm=clamp(z.warm-1,0,100)
  let respects=roll<clamp(.38+trust*.004-stress*.003+(z.strict>70?.08:0),.16,.83)
  if(a){a.trust=clamp(a.trust+(respects?-2:-8),0,100);a.stress=clamp(a.stress+(respects?3:9),0,100);if(a.socialBreak===e.id){a.until=s.t;delete a.socialBreak}}
  if(g&&type==='laptop'){if(respects||taste>.65)g.end=Math.min(g.end,s.t+20);else{g.end=Math.min(g.end,s.t+80);socialReaction(g,a,true)}}
  if(g&&type==='guest'){g.patience+=50;z.edge=clamp(z.edge-1,0,100)}
  if(a&&b)bond(a,b).value=clamp(bond(a,b).value-4,0,100)
  if(g&&!a){if(type!=='laptop')socialReaction(g,null,true);response=respects?'Спор закончился. Заказ ещё нужно выполнить.':'Гость ответил резко. Может больше не прийти.'}else response=respects?'«Ладно, без цирка». Сейчас работа пойдёт быстрее.':'«Да пошёл ты нахуй со своей дисциплиной». Формально послушались, разговор запомнили.'
 }else if(choice==='talk'){
  z.warm=clamp(z.warm+2,0,100);z.strict=clamp(z.strict+.6,0,100)
  let ok=roll<clamp(.38+trust*.004+(85-stress)*.002,.25,.88)
  if(a){a.trust=clamp(a.trust+(ok?5:1),0,100);a.stress=clamp(a.stress-5,0,100);if(ok&&a.socialBreak===e.id){a.until=s.t;delete a.socialBreak}}
  if(g){g.patience+=ok?80:30;if(type==='laptop'&&ok)g.end=Math.min(g.end,s.t+120)}
  if(a&&b&&ok)bond(a,b).value=clamp(bond(a,b).value+5,0,100)
  response=ok?'Договорились без зрителей. Может, в следующий раз разговор вспомнится.':'На словах всё понятно. Посмотрим, что будет в работе.'
 }else if(choice==='receipt'&&g){
  giveReceipt(g);g.patience+=50;response='Чек выдан. На этот раз бухгалтерия и налоговая без материала.'
 }else if(choice==='priority'&&g&&['queue','paid'].includes(g.stage)){
  g.priority=true;g.patience+=90;for(let other of waiting())if(other!==g)other.patience=Math.max(100,other.patience-20);response='Поднял заказ в очереди. Остальные заметили.'
 }else if(choice==='clean'&&type==='spill'){
  if(!s.me||s.me.work){notify('Ты занят другим делом.');return false}
  assign(s.me,'sweep',null,45,0);response='Взял тряпку. Пол будет убран после завершения задачи.'
 }else if(choice==='compensate'&&g){
  // A real courtesy: actual dessert inventory, not free imaginary revenue.
  if(amount(2)<1){notify('Десертов нет. Выбери другое решение.');return false}
  cost=drawLot(2,1);s.stats.loss+=cost;g.patience+=125;g.greeted=true;z.warm=clamp(z.warm+1,0,100)
  if(g.member!=null)s.city.members[g.member].loyalty=clamp(s.city.members[g.member].loyalty+1,-4,9)
  response='Десерт от заведения. Гость успокоился, себестоимость списана.'
 }else if(choice==='rest'&&a){
  if(a.work){notify('Сотрудник уже выполняет заказ.');return false}
  a.until=Math.max(a.until,s.t+300);a.reason='Перерыв';delete a.socialBreak;a.stress=clamp(a.stress-15,0,100);a.trust=clamp(a.trust+4,0,100);z.warm=clamp(z.warm+2,0,100);response='Дал пять минут отдохнуть. В зале теперь на одного человека меньше.'
 }else return false
 if(a&&['phone','smoke','hungover','stall','flirt'].includes(type)&&a.socialBreak===e.id&&a.until<=s.t)delete a.socialBreak
 e.result=response;e.issue.resolved=choice;z.nextIssue=Math.max(z.nextIssue,socialNow()+90);if(g&&g.socialIssueId===e.id)delete g.socialIssueId
 if(a){let k=a.uid+':'+type,adj=choice==='strict'?(response.includes('послушались')?1.07:.77):choice==='talk'?.87:choice==='laugh'?1.22:choice==='ignore'?1.13:1
 z.habits[k]=clamp((z.habits[k]??1)*adj,.40,2.4)}
 if(choice!=='ignore'&&a){let p=staffLife(a);p.conflicts=(p.conflicts||0)+1;note(a,'Разговор: '+socialIncidents[type].title+' · '+response)}
 if(type==='flirt'&&i.guest&&i.worker&&choice!=='strict'&&g&&a&&socialRandom()<.7){socialContactFor(g);socialFlirtProgress(i.worker,socialRef(g,'guest'))}
 socialRemember(e,response,true);record('Жизнь зала · '+response)
 return response
}
function socialTick(){
 let z=socialState(),now=socialNow()
 for(let e of z.log.filter(e=>e.issue&&!e.result)){
  let c=has('social:'+e.id)
  if(!c||s.night||e.day!==s.day||s.t>=e.issue.deadline||e.issue.worker&&!socialActor(e.issue.worker)||e.issue.guest&&!socialActor(e.issue.guest)){socialFinish(e,'ignore');remove('social:'+e.id)}
 }
 if(s.night||s.start||s.city.opening||s.city.failed||s.floor.doors>s.t)return
 if(!z.next||z.next<now-900)z.next=now+35+Math.floor(socialRandom()*35)
 if(!z.nextIssue||z.nextIssue<now-1800)z.nextIssue=now+265+Math.floor(socialRandom()*140)
 // Off-line shifts still accumulate occasional incidents and relationships, never spam a returning player.
 if(offline){if(now>=z.next){z.next=now+540+Math.floor(socialRandom()*320);if(socialRandom()<.22)socialSpeech()}if(now>=z.nextIssue)z.nextIssue=now+900;return}
 if(!(typeof worldLearning==='function'&&worldLearning())&&now>=z.nextIssue&&!s.cases.some(c=>c.kind==='social')&&s.cases.filter(c=>c.deadline).length<3){
  let e=socialIncident();z.nextIssue=now+(e?285+Math.floor(socialRandom()*300):90)
  if(e){z.next=Math.max(z.next,now+75);return}
 }
 if(now>=z.next){z.next=now+75+Math.floor(socialRandom()*85);socialSpeech()}
}
function socialStory(c,say){
 let e=socialEvent(c.socialId);if(!e||e.result)return
 let type=e.issue.type,worker=socialActor(e.issue.worker),guest=socialActor(e.issue.guest)
 const resolve=choice=>()=>socialFinish(socialEvent(e.id),choice)
 if(type==='receipt'&&guest)say('Выдать чек','',resolve('receipt'),'Реально выдаст чек и снимет риск проверки за этот заказ.')
 if(type==='impatient'&&guest&&['queue','paid'].includes(guest.stage))say('Поставить заказ в приоритет','',resolve('priority'),'Остальные могут разозлиться.')
 if(type==='spill')say('Взять тряпку и убрать самому','',resolve('clean'),'Займёт тебя до окончания уборки.')
 if(type==='snack')say('«Следующий чизкейк уже в счёт стаффа»','',resolve('strict'),'Пропавший десерт уже списан. Дисциплина и отношение к тебе изменятся.')
 else say('Жёстко: «Так, закончили этот цирк»','',resolve('strict'),'Может сработать сразу или вызвать ответную агрессию.')
 say('Разобраться без зрителей','',resolve('talk'),'Доверие и настроение влияют на результат.')
 say(type==='guest'?'Подыграть бариста':'Подхватить шутку','',resolve('laugh'),'Атмосфера становится грубее. Не все посетители это оценят.')
 if(guest&&amount(2)>0&&type==='guest')say('Извиниться и угостить десертом','',resolve('compensate'),'Реально списывается порция.')
 if(worker&&!worker.work&&['phone','smoke','hungover'].includes(type))say('Дать пять минут перерыва','',resolve('rest'),'Снимает стресс, но пост временно пуст.')
 say('Не вмешиваться','',resolve('ignore'),'Ситуация сама закончится, последствия останутся.')
}
// UI layer: short live bubbles over the actor; tapping opens the exact exchange.
let socialBubbleKey='',socialShowing=null,socialShownUntil=0,socialLastShown=0
function socialPaint(actors,g){
 if(typeof document==='undefined')return
 let layer=$('speechLayer');if(!layer)return
 let z=s.city.social,e=z?.live?z.log.find(e=>e.id===z.live.id)||z.live:null,now=socialNow(),line=null,v=null
 if(e&&!z.quiet&&!s.night&&!s.city.opening&&!offline){
  let wall=Date.now();if(!socialShowing||wall>=socialShownUntil){if(socialLastShown!==e.id&&now<e.until+90){socialShowing=e;socialLastShown=e.id;socialShownUntil=wall+11000}else socialShowing=null}if(socialShowing&&wall<socialShownUntil){e=socialShowing;let n=Math.min(e.lines.length-1,Math.floor((11000-(socialShownUntil-wall))/Math.max(5000,11000/e.lines.length)));line=e.lines[n]}
  v=line&&actors.find(x=>x.key===socialActorKey(line.actor))
  if(v&&(v.x<8||v.x>g.W-8))v=null
 }
 if(!v||!line){if(socialBubbleKey){layer.innerHTML='';socialBubbleKey=''}return}
 let key=[e.id,line.actor.kind,line.actor.id,line.text,e.issue&&!e.result].join('/')
 if(key!==socialBubbleKey){socialBubbleKey=key;layer.innerHTML='<button class="social-bubble '+(e.issue&&!e.result?'social-problem':'')+'" data-go="social:'+e.id+'" aria-label="Открыть разговор">'+ '<span class="speech-name">'+html(line.actor.name)+(e.issue&&!e.result?' · !':'')+'</span><span class="speech-text">'+html(line.text)+'</span></button>'}
 let b=layer.firstElementChild;if(b){b.style.left=clamp(v.x/g.W*100,23,77)+'%';b.style.top=Math.max(4,(v.y-60)/g.H*100)+'%'}
}
function socialActorHistory(ref){return socialState().log.filter(e=>e.lines.some(l=>l.actor.kind===ref.kind&&(l.actor.id===ref.id||ref.kind==='guest'&&(ref.member!=null&&l.actor.member===ref.member||ref.contact&&ref.contact===l.actor.contact))))}
function socialTranscript(e){
 if(!e)return hint('Этот разговор уже не сохранился.')
 return hint('День '+e.day+' · '+time(e.t))+e.lines.map(l=>'<div class="social-line">'+face(l.actor.look)+'<div><b>'+html(l.actor.name)+'</b><p>'+html(l.text)+'</p></div></div>').join('')+(e.result?hint(html(e.result)):'')+(e.issue&&!e.result&&has('social:'+e.id)?btn('Вмешаться',link('case:social:'+e.id),'','primary'):'')
}
function socialLogPanel(ref){
 let list=ref?socialActorHistory(ref):socialState().log
 return (ref?head(html(ref.name)+' · разговоры')+socialRelations(ref):head('Что происходит в зале'))+(list.length?list.slice(0,22).map(e=>btn(html(e.lines[0].actor.name)+' · '+time(e.t),link('social:'+e.id),html(e.lines[0].text)+(e.issue&&!e.result?' · ТРЕБУЕТ РЕШЕНИЯ':''))).join(''):hint('Пока ничего не услышал. Разговоры появятся во время смены.'))+
 (ref?'':btn('Атмосфера и правила общения',link('culture')))
}
function socialCulture(){
 let z=socialState(),mood=z.edge>63?'Бунтарская':z.edge>35?'Саркастичная':'Сдержанная',style=z.strict>65?'Жёсткий':z.warm>65?'Свой человек':z.strict<35?'Слишком мягкий':'Управляющий с характером'
 return head('Характер заведения')+line('Атмосфера',mood)+line('Тебя считают',style)+line('Гости оценили юмор',z.fans)+line('Гости не оценили',z.offended)+line('Историй в памяти',z.memories.length)+hint('Резкие шутки нравятся части гостей. Вечером и в творческой кофейне они могут стать причиной вернуться. Другая часть перестанет приходить. Обычная грубость не отменяет хороший кофе.')+
 socialRelations()+head('Как общаться с гостями')+Object.entries(socialPolicyNames).map(([id,name])=>btn((z.policy===id?'Выбрано · ':'')+name,()=>{z.policy=id;update()},id==='rough'?'Грубые подколы, больше поклонников и больше риска':id==='polite'?'Меньше конфликтов в зале; персонал всё равно разговаривает между собой':'Баланс',''+(z.policy===id?'primary':''))).join('')+
 btn('Реплики над героями · '+(z.quiet?'выкл':'вкл'),()=>{z.quiet=!z.quiet;update()},'Без звука и без всплывающих окон.')+btn('Недавние разговоры',link('sociallog'))
}

// A guest met through a mutual conversation can become a recognizable returning person.
// It does not create an extra customer: it assigns an identity to a real future arrival.
function socialContactFor(g){
 if(g.member!=null||g.socialContact)return
 let z=socialState();if(z.contacts.length>=24)return
 let names=['Саша','Кира','Влад','Маша','Алексей','Ника','Илья','Лиза','Рита','Антон','Оля','Макс','Таня','Дима','Яна','Паша']
 let name=typeof castName==='function'?castName(actorGender(g),socialRandom()):socialPick(names),id='S'+(z.seq+1)+'-'+g.id
 let c={id,name,look:g.look,gender:typeof actorGender==='function'?actorGender(g):undefined,taste:socialTaste(g),next:s.day+1+Math.floor(socialRandom()*3),last:s.day,visits:1}
 z.contacts.push(c);g.socialContact=id;g.socialName=name
}
function socialFlirtProgress(staff,guest){
 if(typeof genderCompatible==='function'&&!genderCompatible(staff,guest))return null
 let b=socialBond(staff,guest),roll=socialRandom()
 b.flirts=(b.flirts||0)+1;b.value=clamp(b.value+7+roll*4,0,100);b.day=s.day;b.count++
 if(!b.status)b.status='Познакомились'
 else if(b.status==='Познакомились'&&b.flirts>1&&roll<.65)b.status='Взаимная симпатия'
 else if(b.status==='Взаимная симпатия'&&b.flirts>2&&roll<.48)b.status='Договорились встретиться после смены'
 else if(b.status==='Договорились встретиться после смены'&&b.flirts>3&&roll<.4)b.status='Встречаются'
 return b
}
function socialOnArrival(g){
 let z=s.city.social;if(!z||g.member!=null||s.start||!z.contacts?.length)return
 let ready=z.contacts.filter(c=>c.next<=s.day&&c.last!==s.day&&!s.guests.some(q=>q.look===c.look||q.socialContact===c.id)&&!human(c.look))
 if(!ready.length||socialRandom()>.17)return
 let c=socialPick(ready);c.visits++;c.last=s.day;c.next=s.day+1+Math.floor(socialRandom()*4);g.socialContact=c.id;g.socialName=c.name;g.socialTaste=c.taste;g.look=c.look;g.gender=typeof castGender==='function'?castGender(c.look):c.gender;g.manner='Легко идёт на контакт'
}
function socialRelations(ref=null){
 let rows=Object.values(socialState().bonds).filter(b=>b.status&&b.actors?.length&&(typeof genderCompatible!=='function'||genderCompatible(...b.actors))&&(!ref||b.actors.some(r=>r.kind===ref.kind&&(r.id===ref.id||r.member!=null&&r.member===ref.member||r.contact&&r.contact===ref.contact))))
 return rows.length?head('Отношения')+rows.slice(-10).reverse().map(b=>line(b.actors.map(r=>html(r.name)).join(' и '),html(b.status))).join(''):''
}
