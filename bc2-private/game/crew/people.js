// Canonical fictional cast. Sex/visual/name are assigned when a character is created,
// never inferred from a real person. Existing saves preserve the character identity.
const castFemale=new Set([0,2,3,4,5,11,13,15,19,20])
const femaleNames=['Лера','Галя','Лида','Ника','Рая','Зоя','Люба','Тамара','Маша','Кира','Лиза','Рита','Оля','Таня','Яна','Ася','Алёна','Ирина','Вера','Настя','Катя','Соня','Юля','Валя']
const maleNames=['Денис','Руслан','Семён','Игорь','Рома','Слава','Тони','Влад','Алексей','Илья','Антон','Макс','Дима','Паша','Юра','Никита','Борис','Роман','Артём','Миша','Павел','Сергей','Олег']
function castGender(look){return castFemale.has(Number(look))?'f':'m'}
function actorGender(a){if(!a)return null;if(a.gender==='m'||a.gender==='f')return a.gender;if(a.member!=null&&typeof knownGuests!=='undefined'&&knownGuests[a.member])return knownGuests[a.member].gender||castGender(knownGuests[a.member].look);if(a.job==='Мойщица'||femaleNames.includes(a.name))return 'f';if(maleNames.includes(a.name))return 'm';return a.look!=null?castGender(a.look):null}
function castName(g,roll){let names=g==='f'?femaleNames.slice(7):maleNames.slice(3);return names[Math.floor(roll*names.length)%names.length]}
function castFreeLook(g,preferred=[],exclude=null){let taken=new Set([...s.staff,...s.guests].filter(x=>x!==exclude).map(x=>x.look));if(s.candidate&&s.candidate!==exclude)taken.add(s.candidate.look);let ids=[...new Set([...preferred,3,4,5,6,8,9,11,12,13,14,15,16,17,18,19,20,7])];return ids.find(i=>castGender(i)===g&&!taken.has(i))}
function genderWord(a,m,f){return actorGender(a)==='f'?f:m}
function genderCompatible(a,b){let x=actorGender(a),y=actorGender(b);return !!x&&!!y&&x!==y}
function castEnsure(){
 for(let a of [...s.staff,...(s.candidate?[s.candidate]:[])]){
  a.gender=actorGender(a)||castGender(a.look)
  if(a.job==='Мойщица')a.gender='f'
  // Preserve old numerical look IDs during a live incident (these are also case keys).
  // At a safe opening/night, migrate only mismatched newly generated roles to a free portrait.
  if((s.night||s.city.opening||s.candidate===a)&&castGender(a.look)!==a.gender&&a.look>2){let i=castFreeLook(a.gender,[a.job==='Мойщица'?2:5,8,11,19,16],a);if(i!=null)a.look=i}
 }
 for(let c of s.city.social?.contacts||[]){c.gender=castGender(c.look);if(actorGender({name:c.name})&&actorGender({name:c.name})!==c.gender)c.name=castName(c.gender,hashUnit(estate().seed,c.look*331+c.visits))}
 for(let g of s.guests)if(g.member!=null&&knownGuests[g.member]){g.gender=knownGuests[g.member].gender;g.look=knownGuests[g.member].look}else g.gender=actorGender(g)||castGender(g.look)
}
// Localize speaker-addressed Russian forms in generated exchanges. Target-specific jokes
// are written neutrally below. Do not blanket-conjugate names or quotes.
// JS \b is ASCII; use Unicode letter boundaries for Cyrillic tokens.
const feminineWord={вышел:'вышла',пришёл:'пришла',зашёл:'зашла',ушёл:'ушла',приехал:'приехала',устал:'устала',сказал:'сказала',спросил:'спросила',попросил:'попросила',заказал:'заказала',подумал:'подумала',хотел:'хотела',проверил:'проверила',списал:'списала',съел:'съела',уронил:'уронила',разлил:'разлила',слышал:'слышала',понял:'поняла',узнал:'узнала',знал:'знала',забыл:'забыла',видел:'видела',получил:'получила',готов:'готова',должен:'должна',мог:'могла',собрался:'собралась',оставил:'оставила',выяснял:'выясняла',опоздал:'опоздала',согласился:'согласилась',обещал:'обещала',закончил:'закончила',решил:'решила',сдержался:'сдержалась',успел:'успела',затянулся:'затянулась',работал:'работала',отдал:'отдала',принял:'приняла',написал:'написала',позвал:'позвала',пошёл:'пошла',занят:'занята',виноват:'виновата',потерял:'потеряла',выбрал:'выбрала',пил:'пила',был:'была',думал:'думала',взял:'взяла',отказался:'отказалась',пробил:'пробила',обменялся:'обменялась',перепутал:'перепутала',поспал:'поспала',согласен:'согласна',заметил:'заметила',слышал:'слышала',заебался:'заебалась',обосрался:'обосралась',вспомнил:'вспомнила',нашёл:'нашла',нашел:'нашла',пошел:'пошла',пришел:'пришла',зашел:'зашла',ушел:'ушла',попросил:'попросила'}
const selfForms=new RegExp('(^|[^\\p{L}])(я(?:\\s+(?:всего|лишь|уже|ещё|еще|только|не|вчера|сегодня|тут|просто|вообще|случайно|как раз|бы|сам|всё|все|сначала|реально|буквально|в общем|вот|даже|так|вечно|по-моему|кстати)){0,4}\\s+)('+Object.keys(feminineWord).join('|')+')(?=$|[^\\p{L}])','giu')
function castSpeech(text,speaker,target=null){
 if(typeof text!=='string')return text
 if(actorGender(speaker)==='f')text=text.replace(selfForms,(_,p,pre,w)=>p+pre.replace(/сам(?=\s)/g,'сама')+feminineWord[w.toLowerCase()]).replace(/я сам(?=\s|[,.!?])/gi,m=>m+'а').replace(/Мне (стыдно, я|кажется, я) /g,'Мне $1 ').replace(/(^|[.!?—]\s*)Согласен(?=[.!?, ]|$)/g,'$1Согласна')
 if(actorGender(target)==='f')text=text.replace(/Ты (всегда )?такой (смешной|красивый|довольный)/gi,(_,p,w)=>'Ты '+(p||'')+'такая '+({смешной:'смешная',красивый:'красивая',довольный:'довольная'})[w.toLowerCase()]).replace(/ты вчера не домой поехал/gi,'ты вчера не домой поехала').replace(/ты сдержался или просто не успел/gi,'ты сдержалась или просто не успела')
 return text
}
