import {folkFeats} from './pf2-folk.js'
import {peoples,versatileHeritages,senses,classes,backgrounds,armor,kit,talents,skills,terrain,short,attributes} from './pf2-data.js'
import {rules,actions,conditions,skillNotes} from './pf2-reference.js'
import {spells} from './pf2-spells.js'
import {castingTime} from './pf2-magic.js'

// PF keys live in their own namespace. They stay stable across reordering and
// distinguish matching titles such as the class and background named Воин.
const sections=['Правила','Действия','Состояния','Навыки','Народы','Родословные','Происхождения','Классы','Черты','Умения','Снаряжение','Заклинания',
  'Архетипы','Ритуалы','Фамильяры','Божества и дары','Транспорт','Верные звери','Ведение игры','Бестиарий','Персонажи ведущего','Опасности','Умения существ','Kingmaker','Мир и путешествия']
const book=new Map()
// Use the same punctuation rules for Russian titles copied into any PF2 picker.
export const foldPF=s=>s.toLowerCase().replaceAll('ё','е').replace(/['’ʼ]/g,'').replace(/[-‐‑–—_./\s()[\]«»"·]+/g,' ').trim()
export const pfSearchNames=e=>[e?.name,e?.en,e?.otherName,e?.lookupName,e?.alias].filter(Boolean).join(' ')
const chapter='https://pf2.ru/rules/player-core/'
const chapters=['playing-the-game','playing-the-game','playing-the-game','skills','ancestries-and-backgrounds','ancestries-and-backgrounds','ancestries-and-backgrounds','classes','feats','classes','equipment','spells']
// Archives of Nethys IDs. Link individual rules, or the owning class for a class feature.
const pages={
  Rules:{check:2278,degree:2286,rank:1995,bonus:2281,flat:2278,initiative:2423,turn:2427,map:2289,ac:2295,save:2296,perception:2298,boosts:1995,
    health:2319,recovery:2326,hero:2333,bulk:2143,magic:2221,explore:2440,rest:2443},
  Actions:{attack:2306,stride:2305,step:2304,stand:2303,drop:2295,raise:2316,cover:2307,seek:2301,sense:2302,recall:2367,
    hide:2404,sneak:2405,demoralize:2395,feint:2390,trip:2382,grapple:2376,escape:2296,interact:2297,release:2300,ready:2299,
    delay:2294,'aid-action':2292,treat:2399,firstaid:2396,cast:2734,sustain:2317,refocus:2621,reactive:2256},
  Conditions:{offguard:58,blinded:59,broken:60,clumsy:61,concealed:62,confused:63,controlled:64,dazzled:65,deafened:66,doomed:67,
    drained:68,dying:69,encumbered:70,enfeebled:71,fascinated:72,fatigue:73,fleeing:74,friendly:75,fear:76,grabbed:77,helpful:78,
    hidden:79,hostile:80,immobilized:81,indifferent:82,invisible:83,observed:84,paralyzed:85,persistent:86,petrified:87,prone:88,
    quickened:89,restrained:90,sickened:91,slowed:92,stunned:93,stupefied:94,unconscious:95,undetected:96,unfriendly:97,unnoticed:98,wounded:99},
  Skills:{Acrobatics:34,Arcana:35,Athletics:36,Crafting:37,Deception:38,Diplomacy:39,Intimidation:40,Lore:41,Medicine:42,Nature:43,
    Occultism:44,Performance:45,Religion:46,Society:47,Stealth:48,Survival:49,Thievery:50},
  Classes:{Alchemist:56,Barbarian:57,Champion:58,Investigator:59,Monk:60,Oracle:61,Sorcerer:62,Swashbuckler:63,Bard:32,Cleric:33,Druid:34,Fighter:35,Ranger:36,Rogue:37,Witch:38,Wizard:39,composition:32,font:33,order:34,
    Animist:64,Commander:66,Exemplar:65,Guardian:67,Gunslinger:20,Inventor:71,Kineticist:23,Magus:74,Necromancer:75,Psychic:68,Runesmith:76,Summoner:77,Thaumaturge:69,
    thief:37,surprise:37,'sneak-attack':37,hunt:36,familiar:38,bond:39},
  Feats:{block:5212,sudden:4774,vicious:4775,lunge:4784,
    intimidating:4782,trap:4919,tumble:4920,mobility:4926,quick:4869},
  Armor:{'gear/none':38,'gear/leather':41,'gear/studded':42,'gear/breastplate':47},
  Shields:{'gear/shield':19},Weapons:{'gear/sword':386,'gear/short':398,'gear/dagger':358},Equipment:{'gear/healers':2727,'gear/pack':2700},

}
const originals=new Map()
for(const [path,ids] of Object.entries(pages)){
  for(const [name,id] of Object.entries(ids))originals.set(name,'https://2e.aonprd.com/'+path+'.aspx?ID='+id)
}
const key=id=>'pf/'+id
function add(type,id,name,en,detail,brief,full,links='',fields={},extras={}){
  if(type===8&&!extras.audience)extras.audience=['Без привязки к народу']
  const related=(Array.isArray(links)?links:links.split(' ')).filter(Boolean).map(key)
  const source=chapter+(['rank','boosts','health'].includes(id)?'introduction':chapters[type]||({12:'feats',13:'spells',14:'classes',15:'classes',16:'equipment',17:'classes'})[type]||'playing-the-game')
  book.set(key(id),{key:key(id),pf:true,type,name,en,detail,brief,full,related,fields,source,original:originals.get(id)||originals.get(en),...extras})
}
for(const [type,rows] of [[0,rules],[1,actions],[2,conditions]]){
  for(const [id,name,en,group,brief,full,links] of rows){
    const detail=type===1&&group.startsWith('◆')?group+' · '+group.length+(group.length===1?' действие':' действия'):group
    add(type,id,name,en,detail,brief,full,links,{}, {group,alias:sections[type]})
  }
}
for(const [name,[en,brief,example,links]] of Object.entries(skillNotes)){
  const attr=skills[name]??3,stat=attributes[attr]
  add(3,'skill/'+name,name,en,stat,brief,'Как применять\n'+example+'\nРасчёт\nК модификатору характеристики прибавьте бонус умения для своего ранга, затем примените остальные бонусы и штрафы.',
    [...links.split(' '),'rank'],{'Характеристика':short[attr],'СЛ навыка':'10 + модификатор навыка'},{stat})
}
const universal='Универсальная'
const ancestryURL=r=>'https://pf2.ru/ancestries/'+encodeURIComponent(r.en.toLowerCase())
function addHeritage(id,x,r,owner){
  const folk=r?.name||universal
  const source=r?ancestryURL(r)+'?tab=heritages':'https://pf2.ru/heritages/'+id
  const related=owner?[owner]:['boosts','rank',...(x.kin?['folk/'+x.kin]:[])]
  if(x.links)related.push(...x.links.split(' '))
  if(x.trained)related.push(...x.trained.map(k=>'skill/'+k))
  if(x.lore)related.push('skill/Знание')
  add(5,id,x.name,x.en,folk,x.brief,x.full,related,{'Народ':folk,'Выбор':'Родословная'},
    {art:r?.art,folk,group:folk,source,original:'https://2e.aonprd.com/Heritages.aspx?ID='+x.id})
}
for(const [id,r] of Object.entries(peoples)){
  const boosts=r.boosts?r.boosts.map(i=>'+'+short[i]).join(', ')+(r.flaw==null?'':', −'+short[r.flaw])+' и одно свободное повышение':'Два разных свободных повышения'
  const heritages=Object.keys(r.heritages)
  const detail=id==='awakened-animal'?'6–10 ПЗ · по родословной':r.hp+' ПЗ · '+r.speed+' фт.'+(r.swim?' · плавание '+r.swim+' фт.':'')
  add(4,'folk/'+id,r.name,r.en,detail,boosts+'.',
    (r.trait?r.trait+'\n':'')+'Выбор героя\nВыберите одну родословную народа или универсальную и одну черту народа. ПЗ народа добавляются один раз.'+(r.boosts?' Вместо стандартного набора можно взять два разных свободных повышения.':'')+
    '\nРодословные народа\n'+Object.values(r.heritages).map(x=>'• '+x.name+' — '+x.brief).join('\n'),
    [...heritages,'boosts','health'],{'Редкость':r.rarity,'Размер':r.sizes.join(', '),'Зрение':senses[r.sight],'Языки':r.languages},
    {art:r.art,group:r.rarity,source:ancestryURL(r)+'?tab=details',original:'https://2e.aonprd.com/Ancestries.aspx?ID='+r.id})
  for(const [k,x] of Object.entries(r.heritages))addHeritage(k,x,r,'folk/'+id)
}
for(const [id,x] of Object.entries(versatileHeritages)){
  addHeritage(id,x)
}

const costs={passive:'Пассивная',reaction:'Реакция',free:'Свободное действие',1:'◆ Одно действие',2:'◆◆ Два действия',3:'◆◆◆ Три действия'}
const rarities={common:'Обычная',uncommon:'Необычная',rare:'Редкая',unique:'Уникальная'}
for(const [id,x] of Object.entries(folkFeats)){
  const {level,owners,brief,en,name,req}=x
  const audience=owners.map(k=>(peoples[k]||versatileHeritages[k])?.name||'Любой народ')
  const related=owners.map(k=>k==='all'?'boosts':peoples[k]?'folk/'+k:k)
  related.push(...(x.heritages||[]),...(x.requires||[]),...(x.links?.split(' ')||[]))
  for(const skill of [...(x.trained||[]),...(x.training||[]),x.skill])if(skill)related.push('skill/'+skill)
  if(x.lore)related.push('skill/Знание')
  const r=peoples[owners[0]]
  const source=r?ancestryURL(r)+'?tab=feats':owners[0]==='all'?chapter+'feats':'https://pf2.ru/heritages/'+owners[0]
  const fields={'Уровень':x.firstOnly?'Только 1-й':level,'Редкость':rarities[x.rarity],'Применение':costs[x.action]}
  if(x.frequency)fields['Частота']=x.frequency
  if(req)fields['Требования']=req
  if(x.access)fields['Доступ']=x.access
  const full=[x.full,x.training&&'Навык на выбор — '+x.training.join(', ')+'.',
    x.lore&&'Знание — '+x.lore.join(' или ')+'.',x.trained&&!x.full&&'При совпадении обучения с происхождением или классом выберите другой навык.',
    'Источник',x.book+' · '+en].filter(Boolean).join('\n')
  add(8,id,name,en,audience.join(' / ')+' · '+level+' ур.',brief,full,[...new Set(related)],fields,
    {art:r?.art,audience,group:'Народ',level,source,original:'https://2e.aonprd.com/Feats.aspx?ID='+x.id})
}
// Link back from the granting ancestry, heritage and prerequisite feats.
for(const [id,x] of Object.entries(folkFeats)){
  const parents=x.owners.filter(k=>k!=='all').map(k=>peoples[k]?'folk/'+k:k)
  for(const k of [...parents,...(x.heritages||[]),...(x.requires||[])]){
    const links=book.get(key(k)).related
    if(!links.includes(key(id)))links.push(key(id))
  }
}
const skillKey=s=>s==='Внимание'?'perception':'skill/'+s.split(' · ')[0]
const originIds=Object.keys(backgrounds)
for(const [id,b] of Object.entries(backgrounds)){
  const stats=b.options.map(i=>short[i])
  const group=b.rare?'Редкое':'Обычное'
  const training=[...b.trained,...(b.choice||[])]
  const lore=b.custom||b.lore?.join(' или ')
  const ability=b.feats.map(i=>talents[i].name).join(b.id===432?' или ':', ')
  const boost=b.boosts===3?'Три свободных':stats.join(' / ')+(b.boosts===1?'':' + свободное')
  const fields={'Повышения':boost,'Редкость':group}
  if(training.length)fields['Обучение']=[...b.trained,b.id===438?'Навык божества':b.id===468?'Навык духа':b.choice?.join(' или ')].filter(Boolean).join(', ')
  if(lore)fields['Знание']=lore
  if(ability)fields['Черты']=ability
  const links=['boosts',...training.map(skillKey),...b.feats.map(i=>talents[i].key)]
  if(lore)links.push('skill/Знание')
  if(b.id===464)links.push('guidance')
  const full=[b.rare&&'Согласуйте редкое происхождение с ведущим.',
    !b.boosts&&'Повысьте две разные характеристики. Первую выберите из списка, вторую — свободно.',
    training.length&&'Если класс даёт обучение тому же навыку, выберите замену.',
    ...b.feats.map((n,i)=>(b.id===432?b.choice[i]+' → ':'')+talents[n].name+'\n'+talents[n].text),
    'Источник',(b.id>=447?'Player Core 2':'Player Core')+' · '+b.en].filter(Boolean).join('\n')
  add(6,'origin/'+id,b.name,b.en,boost,b.text,full,links,fields,
    {stats,group,training:training.length?training:['Без навыка'],original:'https://2e.aonprd.com/Backgrounds.aspx?ID='+b.id})
}
const classInfo={
  alchemist:['Алхимик','Alchemist','ИНТ',8,'Создаёт эликсиры, мутагены и другие алхимические предметы.',
    'Выберите область исследований и запишите формулы. Во время приготовлений создавайте запас расходуемых предметов. Универсальные флаконы позволяют импровизировать с помощью быстрой алхимии.','skill/Ремесло rest interact','Специалист'],
  barbarian:['Варвар','Barbarian','СИЛ',12,'В ярости получает временные ПЗ и наносит дополнительный урон.',
    'Выберите инстинкт. Он задаёт особенности ярости и дополнительные возможности. Во время ярости проверяйте ограничения действий с концентрацией.','health attack turn','Боевой'],
  champion:['Чемпион','Champion','СИЛ / ЛОВ',10,'Защищает союзников, следуя кодексу своего божества.',
    'Выберите божество и дело. От дела зависит реакция чемпиона. Проверяйте, кто из участников находится в ауре героя в момент срабатывания реакции.','turn ac save','Боевой'],
  investigator:['Сыщик','Investigator','ИНТ',8,'Ведёт расследования и заранее оценивает шанс попасть по противнику.',
    'Выберите методологию. Разрабатывая стратегию, бросьте к20 заранее. Для подходящей атаки по выбранной цели в этом ходу результат заменяет обычный бросок.','recall attack skill/Общество','Специалист'],
  monk:['Монах','Monk','СИЛ / ЛОВ',10,'Сочетает подвижность, стойки и быстрые безоружные атаки.',
    'Шквал ударов позволяет нанести два безоружных Удара за одно действие раз в ход. Штраф за последовательные атаки нарастает как обычно.','attack map stride','Боевой'],
  oracle:['Оракул','Oracle','ХАР',8,'Спонтанная божественная магия, связанная с тайной и проклятием.',
    'Выберите тайну и заклинания репертуара. Использование способностей с признаком проклятия усиливает его. Для снижения значения примените Перефокусировку.','magic cast refocus','Заклинатель'],
  sorcerer:['Чародей','Sorcerer','ХАР',6,'Спонтанный заклинатель. Источник силы — магия крови.',
    'Линия крови определяет магическую традицию, навыки и дарованные заклинания. Для применения заклинания из репертуара расходуется ячейка подходящего ранга.','magic cast rank','Заклинатель'],
  swashbuckler:['Сорвиголова','Swashbuckler','ЛОВ',10,'Получает удаль благодаря ловким манёврам и расходует её на эффектные приёмы.',
    'Выберите стиль. Он даёт дополнительный способ получить удаль. После завершающего приёма до конца хода нельзя совершать действия с признаком атаки.','skill/Акробатика attack turn','Боевой'],
  fighter:['Воин','Fighter','СИЛ / ЛОВ',10,'Специалист по точным атакам, контролю пространства и защите щитом.',
    'Воин начинает экспертом в атаках простым и воинским оружием, во Внимании, Стойкости и Рефлексе. Выберите Атлетику или Акробатику и ещё 3 навыка плюс Интеллект.','reactive block sudden vicious intimidating lunge','Боевой'],
  rogue:['Плут','Rogue','ЛОВ',8,'Использует уязвимое положение противника, получает много навыков и часто повышает их ранги.',
    'У плута ключевая характеристика зависит от пути. Путь вора использует Ловкость. К Скрытности и навыкам пути добавьте 7 навыков плюс Интеллект. На 2-м уровне можно стать экспертом в обученном навыке.','thief surprise sneak-attack trap tumble mobility quick','Боевой'],
  bard:['Бард','Bard','ХАР',8,'Спонтанная оккультная магия и композиции для поддержки группы.',
    'Муза определяет направление обучения. Выбирайте заклинания в репертуар, а подходящую ячейку тратьте при сотворении. Обычно за ход можно сотворить одну композицию, и одновременно действует только одна ваша композиция.','composition skill/Исполнение magic bless','Заклинатель'],
  cleric:['Жрец','Cleric','МДР',8,'Подготавливает божественные заклинания. Доктрина определяет баланс между магией и боевой подготовкой.',
    'Выберите божество, учитывая его наставления, запреты и доступный источник силы. Дополнительные ячейки источника предназначены для Исцеления или Нанесения ран. Например, Саренрэй даёт источник исцеления и обучение Медицине.','font heal harm skill/Религия db/BNycwu3I21dTh4D9','Заклинатель'],
  druid:['Друид','Druid','МДР',8,'Подготавливает природные заклинания. Орден связывает персонажа с выбранной стороной природы.',
    'Орден задаёт навыки, черту и заклинание фокусировки. Выбирайте подготовленные заклинания на день, а очки фокусировки возвращайте между столкновениями.','order skill/Природа refocus heal','Заклинатель'],
  ranger:['Следопыт','Ranger','СИЛ / ЛОВ',10,'Выделяет добычу и получает против неё преимущества, зависящие от специализации.',
    'Сосредоточьтесь на одной цели. Специализация может давать преимущество при серии атак, дополнительный точный урон или помощь в анализе добычи. Следите за конкретными условиями каждого эффекта.','hunt skill/Выживание seek map','Боевой'],
  witch:['Ведьма','Witch','ИНТ',6,'Получает подготовленные заклинания от покровителя через фамильяра. Традиция зависит от покровителя.',
    'Тема покровителя определяет традицию, навык, сглаз и особенность фамильяра. В ежедневных приготовлениях выберите заклинания из тех, что известны фамильяру.','familiar magic sustain refocus','Заклинатель'],
  wizard:['Волшебник','Wizard','ИНТ',6,'Готовит арканные заклинания из своей книги. На выбор влияют школа и магическая диссертация.',
    'Подготовьте заклинания по ячейкам. Если нужно использовать одно заклинание несколько раз, подготовьте несколько экземпляров. Учебная программа школы может давать дополнительные варианты.','bond skill/Мистицизм magic fireball','Заклинатель']
}
for(const [id,[name,en,attr,hp,brief,description,links,group]] of Object.entries(classInfo)){
  const c=classes[id]
  const picks=id==='cleric'?'Божество, доктрина и магия':c?.magic?c.path+', магия и черта':id==='rogue'?'Черта класса, путь и черта навыка':'Черта класса'
  const table=c?'\nУр.\tПЗ класса без ТЕЛ\tНовые выборы\n1\t'+hp+'\t'+picks+'\n2\t'+hp*2+'\tЧерта класса, черта навыка'+(id==='rogue'?', повышение навыка':''):''
  const related=links.split(' ')
  if(c?.magic)related.push(...c.traits.map(t=>t[2]),...Object.keys(c.feats))
  add(7,'class/'+id,name,en,attr+' · '+hp+' ПЗ/ур.',brief,'На первом уровне\n'+description+table,[...new Set(related)],
    {'Ключевая':attr,'ПЗ за уровень':hp+' + ТЕЛ','В Кузнице':'Создание 1–20 ур.'},
    {group,classArt:({fighter:2,rogue:9,bard:1,cleric:5,druid:4,ranger:10,wizard:3})[id]})
}

const featureInfo={
 reactive:['Reactive Strike','Когда в вашей досягаемости противник двигается, покидает клетку при движении, совершает дальнюю атаку или действие с признаком воздействия руками, можно ответить ближним Ударом. При критическом попадании он прерывает спровоцировавшее его действие с воздействием руками.','attack step turn'],
 block:['Shield Block','Для стального щита вычтите 5 из подходящего урона. При 12 урона герой и щит получают по 7. На листе включите «Блок щитом» перед применением урона. На это расходуется реакция.','raise gear/shield broken'],
 thief:['Thief','При подходящем ближнем Ударе фехтовальным оружием можно заменить Силу Ловкостью для урона. Проверьте отдельно условия скрытой атаки.','sneak-attack gear/short'],
 surprise:['Surprise Attack','Проверьте инициативу и порядок ходов. Обычный бросок Внимания не даёт этого преимущества. Если цель застигнута врасплох, проверьте условия «Скрытой атаки» для дополнительного урона.','initiative offguard sneak-attack'],
 'sneak-attack':['Sneak Attack','Подходящие Удары\nВ ближнем бою нужна быстрая или фехтовальная атака. Подходят и дистанционные Удары. При метании оружия ближнего боя оно тоже должно быть быстрым или фехтовальным. Проверьте иммунитет цели к точному урону.\nУровень плута\tДополнительный урон\n1–4\t1к6\n5–10\t2к6\n11–16\t3к6\n17–20\t4к6\nЦель может оказаться застигнута врасплох в любом раунде, в том числе благодаря «Внезапной атаке» в первом. Отметьте «Скрытую атаку» на листе для подходящей цели.','offguard feint surprise'],
 sudden:['Sudden Charge','Два Перемещения и Удар входят в одну активность. Штраф последующих атак изменится только за Удар. При Скорости 25 футов до атаки можно пройти до 50 футов по обычной местности.','stride map'],
 vicious:['Vicious Swing','Если начальный урон равен 1к8 + 4, попадание этим действием на 1-м уровне нанесёт 2к8 + 4. Следующий обычный Удар получит штраф −10.','attack map'],
 lunge:['Lunge','При обычной досягаемости 5 футов этот Удар достигает 10 футов. Бонус действует только для входящего в активность Удара.','attack'],
 intimidating:['Intimidating Strike','При успешном Ударе эффект испуга наступает без отдельной проверки Запугивания. Учтите невосприимчивость противника к страху.','fear attack'],
 trap:['Trap Finder','При входе в область с ловушкой ведущий может выполнить тайную проверку Внимания. Бонус обстоятельств относится также к КБ и испытаниям против ловушек.','perception seek'],
 tumble:['Tumble Behind','Сначала пройдите через клетку противника с помощью Акробатики. Оставьте действие на последующую атаку по этой цели.','skill/Акробатика offguard'],
 mobility:['Mobility','Учитывайте ограничение на пройденное расстояние для каждого Перемещения. При Скорости 25 футов половина на обычной сетке позволяет пройти две клетки.','stride step'],
 quick:['Quick Draw','За одно действие выполните Взаимодействие, чтобы достать предмет для атаки, и сразу совершите им Удар. Штраф за атаки учитывается как обычно.','interact attack']
}
for(const [id,c] of Object.entries(classes)){
  if(c.magic)continue
  const traitIds=id==='fighter'?['reactive','block']:['thief','surprise','sneak-attack']
  const rows=[...c.traits.map((t,i)=>[traitIds[i],t]),...Object.entries(c.feats)]
  for(const [k,[name,brief,level=1]] of rows){
    const [en,full,links]=featureInfo[k]
    add(traitIds.includes(k)?9:8,k,name,en,c.name+' · '+level+' ур.',brief,full,['class/'+id,...links.split(' ')],
      {'Класс':c.name,'Уровень':level,...(k==='reactive'||k==='block'?{Применение:'Реакция'}:{})},{job:c.name,group:'Класс',level,classArt:id==='fighter'?2:9})
  }
}
for(const [id,owner,name,en,brief,full,link] of [
 ['composition','bard','Композиции','Composition','Магические выступления барда используют голос, музыку или движения.','Многие композиции занимают одно действие. Планируйте оставшиеся два действия для сотворения другого заклинания. Сверяйте длительность каждой композиции.','cast'],
 ['font','cleric','Божественный источник','Divine Font','Дополнительные ячейки жреца расходуются на определённую божеством магию.','На 1-м уровне доступны четыре дополнительные ячейки высшего доступного ранга. При выборе заклинания учитывайте тип источника божества.','heal harm'],
 ['order','druid','Орден друида','Druidic Order','Орден определяет связь друида с природой и доступное заклинание фокусировки.','После выбора ордена посмотрите его навыки и ограничения. Отдельно запишите заклинание ордена и условия восстановления фокусировки.','refocus'],
 ['hunt','ranger','Выследить добычу','Hunt Prey','Одно действие. Выберите существо, которое видите, слышите или выслеживаете.','Против этой добычи получите +2 обстоятельств к Поиску и выслеживанию. Новый выбор заменяет прежнюю добычу. Дополнительные эффекты зависят от специализации.','seek'],
 ['familiar','witch','Фамильяр ведьмы','Familiar','Фамильяр связывает ведьму с покровителем и хранит известные ей заклинания.','Проверьте особенность фамильяра, полученную от покровителя. Её срабатывание может зависеть от расстояния до цели и сотворения или поддержания сглаза.','sustain'],
 ['bond','wizard','Магическая связь','Arcane Bond','Волшебник устанавливает связь с выбранным предметом во время ежедневной подготовки.','Обычно раз в день, пока связанный предмет при вас, можно воспользоваться связью, чтобы снова сотворить подготовленное и уже использованное сегодня заклинание. Само сотворение всё ещё требует действий.','cast']
]){
  const job=classInfo[owner][0]
  const cost={hunt:'◆',composition:'По композиции',bond:'Свободное'}[id]||'Пассивное'
  add(9,id,name,en,job+' · 1 ур.',brief,full,['class/'+owner,...link.split(' ')],{'Класс':job,Применение:cost},{job})
}
const castingFeats={
  domain:[4644,'Domain Initiate','Выберите основной домен божества и получите его начальное заклинание фокусировки. При повторном выборе укажите другой домен.','spell1836 font'],
  hands:[4646,'Healing Hands','Требуется источник исцеления. Увеличенная кость применяется и к урону от Исцеления по нежити.','heal font'],
  communal:[4648,'Communal Healing','На первом ранге второе существо восстанавливает 1 ПЗ. Дополнительное лечение примените вручную.','heal'],
  stormBorn:[4712,'Storm Born','Требуется орден бури. Обычный туман подходит, а магическое сокрытие без связи с погодой не подходит.','concealed order'],
  resistPoison:[4719,'Poison Resistance','На втором уровне сопротивление равно 1. Прибавьте бонус к спасброску вручную, если эффект имеет признак яда.','save'],
  reach:[4577,'Reach Spell','Для этой формы требуется заклинание с дальностью. Действие формы нужно совершить непосредственно перед сотворением.','cast'],
  widen:[4715,'Widen Spell','Радиус взрыва от 10 футов увеличьте на 5. Конус или линию длиной до 15 футов увеличьте на 5 футов, более длинные — на 10. У заклинания не должно быть длительности.','cast'],
  prodigy:[5025,'Spellbook Prodigy','Требуется обучение Мистицизму. Требования самой «Магической скорописи» можно пропустить.','talent5179 skill/Мистицизм'],
  expanded:[4580,'Cantrip Expansion','На этапе «Магия» выберите семь заговоров вместо пяти. Композиции музы считаются отдельно.','magic'],
  concealSpell:[4997,'Conceal Spell','Скрываются проявления процесса сотворения. Заметные последствия магии по-прежнему видны.','cast'],
  ablation:[5026,'Energy Ablation','Выберите вид энергии. Защита действует до конца вашего следующего хода, даже если цели избежали урона.','cast'],
  nonlethal:[5027,'Nonlethal Spell','Применяйте форму непосредственно перед сотворением. Снижение ПЗ до нуля несмертельным уроном обычно приводит к потере сознания.','cast unconscious'],
  linger:[4575,'Lingering Composition','Требуется муза маэстро. Черта даёт заклинание фокусировки «Затяжная композиция».','maestro spell1769'],
  wellVersed:[4579,'Well-Versed','Учитывайте признаки самого эффекта. При нескольких подходящих признаках бонус применяется один раз.','save bonus'],
  hymn:[4574,'Hymn of Healing','Гимн расходует одно очко фокусировки. Для продолжения действия поддерживайте композицию.','spell1768 refocus'],
  overture:[4587,'Uplifting Overture','Требуется муза маэстро. Композиция занимает одно действие, для самой Помощи оставьте реакцию.','spell1779 aid-action'],
  audience:[4581,'Directed Audience','У «Гимна отваги» радиус равен 60 футам. Вместо эманации можно охватить конус длиной 70 футов.','spell1763']
}
for(const [id,[sourceID,en,full,links]] of Object.entries(castingFeats)){
  const owners=Object.keys(classes).filter(k=>Object.hasOwn(classes[k].feats,id))
  const job=owners.map(k=>classes[k].name).join(' / ')
  const [name,brief,level=1]=classes[owners[0]].feats[id]
  const fields={'Класс':job,'Уровень':level}
  const requirement={hands:'Исцеляющий божественный источник',stormBorn:'Орден бури',prodigy:'Обучение Мистицизму',linger:'Муза маэстро',overture:'Муза маэстро'}[id]
  if(requirement)fields.Требования=requirement
  const spell={linger:'spell1769',hymn:'spell1768',overture:'spell1779'}[id]
  if(spell)fields.Применение='Заклинание · '+castingTime(spells[spell])
  add(8,id,name,en,job+' · '+level+' ур.',brief,full,[...owners.map(k=>'class/'+k),...links.split(' ')],
    fields,{job,group:'Класс',level,original:'https://2e.aonprd.com/Feats.aspx?ID='+sourceID})
}
for(const [owner,index,en,page,full,links] of [
  ['cleric',0,'Cloistered Cleric','Doctrines.aspx?ID=4','Жрец начинает с обучения защите без брони. Домен Солнца относится к основным доменам Саренрэй.','font domain spell1836'],
  ['druid',0,'Storm Order','DruidicOrders.aspx?ID=10','Используйте Натиск бури за два действия. Для восстановления очка фокусировки потребуется перерыв.','order stormBorn spell1860'],
  ['wizard',0,'School of Unified Magical Theory','ArcaneSchools.aspx?ID=21','Вместо учебной программы на 1-м уровне выберите черту волшебника и шестое заклинание 1-го ранга. Магическую связь можно использовать раз в день для каждого ранга.','bond spell1906'],
  ['wizard',1,'Spell Substitution','ArcaneThesis.aspx?ID=9','Выберите в книге другое заклинание того же ранга. Если замена прервана, прежнее заклинание остаётся подготовленным и для новой попытки снова нужно 10 минут.','magic rest'],
  ['bard',0,'Maestro','Muses.aspx?ID=6','Маэстро учится продлевать композиции проверкой Исполнения. На 1-м уровне в репертуаре два выбранных заклинания и дополнительное «Утешение».','linger spell1678 composition']
]){
  const c=classes[owner],[name,brief,id]=c.traits[index]
  add(9,id,name,en,c.name+' · 1 ур.',brief,full,['class/'+owner,...links.split(' ')],{'Класс':c.name,Применение:id==='substitution'?'10 мин.':'Пассивное'},
    {job:c.name,original:'https://2e.aonprd.com/'+page})
}
const examples={
  talent5119:['Врождённое заклинание усиливается до 3-го ранга у мастера Мистицизма и до 4-го у легенды.','detect magic'],
  talent5122:['К примеру, возница с «Уверенностью» в Пилотировании на втором уровне повышает это Знание до эксперта. При попытке вспомнить сведения об управлении машиной он может получить результат 16 свободным действием. Ограничение в один раз за раунд общее для всех навыков.','recall'],
  talent5127:['Для связи нужно дружелюбное или готовое помочь обычное животное. Сравните проверку со СЛ Воли животного. Связь с новым животным заменяет прежнюю. Эта черта несовместима со зверем-компаньоном.','friendly helpful'],
  talent5130:['Выберите одну из четырёх проверок. Воин уже эксперт в Стойкости, Рефлексе и Внимании, поэтому Кузница повышает ему Волю. У плута таким же образом повышается Стойкость.','perception save'],
  talent5146:['При ранге мастера штраф за полную Скорость исчезает. Легенда пропускает ежечасную проверку, пока условия выслеживания существенно не меняются.','explore'],
  talent5148:['После ночи отдыха уменьшите истощение от потери жизненной силы на 2. При продолжающемся отравлении или болезни успех снижает стадию на 2, критический успех на 3. Для особо опасного недуга с признаком virulent значения равны 1 и 2.','rest drained save'],
  talent5154:['Сравните один результат Запугивания со СЛ Воли каждого собеседника. Предел целей по рангам — 5, 10, 25 и 50. Результат у каждой цели свой.','save'],
  talent5155:['Сравните один результат Дипломатии со СЛ Воли собеседников без штрафа за группу. Обученный герой может повлиять на 10 собеседников, эксперт на 20, мастер на 50 и легенда на 100.','save'],
  talent5156:['При Силе +2 обычные пределы 7 и 12 ед. нагрузки увеличатся до 9 и 14. При превышении первого порога проверьте состояние перегрузки.','bulk encumbered'],
  talent5157:['Обычно на сбор сведений уходит около часа. У мастера Дипломатии критический провал становится обычным провалом. Слухи по-прежнему могут быть ложными.','explore'],
  talent5159:['Выбирайте слушателей, которые присутствовали с самого начала. За 10 минут выступления можно повлиять на 10 человек без штрафа за группу, за час на 20, за два часа на 50.','skill/Дипломатия'],
  talent5182:['Ранг Природы позволяет выбрать повышенную СЛ Лечения ран. В дикой местности за доступ к свежим ингредиентам ведущий может дать +2 обстоятельств. Для остальных действий и требований черт по-прежнему нужна Медицина.','treat skill/Медицина'],
  talent5185:['При изучении таких эффектов Оккультизмом вы получаете +2 обстоятельств к опознанию магии и попытке вспомнить информацию. Штраф за использование Оккультизма для них отсутствует.','magic recall'],
  talent5216:['Для алхимических изделий дополнительно нужно «Алхимическое ремесло». Если изделие требует нескольких специальностей, применимость бонуса определяет ведущий.','talent5117'],
  talent5224:['Выберите обломки, снег или подлесок. Пока противники вас не обнаружили, за действие можно прокрасться на 5 футов без проверки, сохраняя дистанцию более 10 футов от каждого врага. Для иной местности черту берут снова.','sneak undetected'],
  talent5228:['Согласуйте задачу, СЛ и длительность с ведущим. Обычно дрессировка занимает как минимум неделю. Можно закрепить привычное действие или обучить животное новому простому действию.','explore'],
  talent6481:['Оценка округляется до одной значащей цифры. Например, глядя на полку с 47 похожими флаконами, вы узнаете, что их около 50.','perception'],
  talent6482:['Выберите один из освоенных навыков. Для выслеживания нужны местные жители, видевшие цель. Если свидетелей нет, ведущий может прервать поиск этим способом.','explore'],
  talent6501:['Во время ежедневной подготовки передайте оберег одному союзнику. Использовать его на себе нельзя. Бонус обстоятельств равен +1 при обучении Оккультизму, +2 у эксперта или мастера, +3 у легенды.','save rest'],
  medicine:['Проверка Медицины аналогична Лечению ран, но само ранение не снимается. Это отдельный иммунитет. Для одного и того же пациента можно применять оба способа.','treat gear/healers'],
  glare:['При Деморализации используйте зрительный контакт. Действие получает зрительный признак вместо звукового. Учитывайте, видит ли вас цель.','demoralize'],
  jump:['Сокращение стоимости относится к прыжкам в высоту и длину. Выполните обычную проверку Атлетики для выбранного прыжка.','stride'],
  cat:['Сначала сократите высоту. Если обученный герой падает с 15 футов, рассчитайте последствия как за 5 футов. При росте ранга защита улучшается.','rank'],
  pickpocket:['Остальные требования к попытке кражи сохраняются. Сравните Воровство со СЛ Внимания наблюдателя, учитывая отвлекающие факторы.','perception'],
  forager:['При успехе обученный персонаж обеспечивает себя и ещё четверых, эксперт — ещё восьмерых, мастер — 16, легенда — 32. При критическом успехе удвойте число спутников.','explore'],
  lie:['Подходит для разговора, когда собеседник лжёт вам. Сравните 10 плюс Обман с 10 плюс Внимание и используйте более высокую СЛ.','sense'],
  smuggler:['Повышение минимального результата не применяется при активном обыске. Проверяется именно число на кости до прибавления модификаторов.','seek'],
  survey:['Дополнительные следы помогают определить обитателей местности. Ведущий может использовать проверку Выживания и затем подходящее Знание или Природу.','recall'],
  canon:['Критический провал при расшифровке религиозного текста или воспоминании о догматах становится провалом. Для сведений о своей вере провал заменяется успехом, а успех критическим успехом.','recall'],
  assurance:['Выберите обученный навык. Для эксперта 2-го уровня фиксированный результат равен 16. Характеристика, бонусы предметов и штрафы не учитываются. Для другого навыка черту выбирают отдельно.','rank check'],
  fleet:['Базовая Скорость 25 футов становится 30 футов. Бонус действует при каждом обычном Перемещении.','stride versatile'],
  tough:['Прибавьте 1 ПЗ на 1-м уровне или 2 ПЗ на 2-м. При состоянии «При смерти 1» СЛ восстановления снижается с 11 до 10.','health recovery versatile'],
  talent5212:['Для блока понадобится поднятый щит и свободная реакция.','block raise gear/shield']
}
function talentRequirements(t){
  const parts=[]
  if(t.stat)parts.push(short[t.stat[0]]+' +'+t.stat[1])
  if(t.rank){
    const target=t.id===5121?'любой навык':[5122,5142].includes(t.id)?'навык для действия «Вспомнить информацию»':
      t.skills.join(t.id===6513?' и ':' или ')
    parts.push(['','Обучен','Эксперт','Мастер','Легенда'][t.rank]+' · '+target)
  }
  if(t.requires)parts.push(t.requires.map(i=>'«'+talents[i].name+'»').join(' или ')+(t.id===5122?' в том же навыке':''))
  return [...parts,t.condition].filter(Boolean).join('. ')
}
for(const t of Object.values(talents)){
  const {key:id,name,en,level}=t
  const [detail,links]=examples[id]||['','']
  const origins=originIds.filter(k=>backgrounds[k].feats.includes(t.id))
  const group=t.general?'Общая':'Навык'
  const req=talentRequirements(t)
  const fields={'Уровень':level,'Редкость':t.uncommon?'Необычная':'Обычная','Применение':t.action||'Без отдельного действия'}
  if(req)fields['Требования']=req
  const full=[detail,origins.length&&'Доступна от происхождения\n'+origins.map(k=>backgrounds[k].name).join(', '),
    t.id===5223&&'Виды местности\n'+terrain.join(', '),t.uncommon&&'Согласуйте доступ к необычной черте с ведущим.',
    'Источник',(t.id>=6457?'Player Core 2':'Player Core')+' · '+en].filter(Boolean).join('\n')
  const related=new Set([...links.split(' '),...(t.skills||[]).map(skillKey),...(t.requires||[]).map(n=>talents[n].key),
    ...origins.map(k=>'origin/'+k),'rank'])
  add(8,id,name,en,group+' · '+level+' ур.',t.text,full,[...related],fields,
    {group,level,original:'https://2e.aonprd.com/Feats.aspx?ID='+t.id})
}
const price=x=>(x.price/100).toLocaleString('ru')+' зм'
const bulk=x=>x.bulk===1?'Л':String(x.bulk/10)
for(const [id,w] of Object.entries(kit)){
  const dagger=id==='dagger'
  const traits=w.finesse?'Быстрое, Точное, '+(dagger?'Метательное 10 фт, ':'')+'Универсальное Рубящий':'Универсальное Колющий'
  add(10,'gear/'+id,w.name,({sword:'Longsword',short:'Shortsword',dagger:'Dagger'})[id],price(w),w.finesse?
    'Для броска ближней атаки можно выбрать Ловкость. Штрафы за последовательные атаки −4 и −8.':
    'Вместо рубящего урона можно выбрать колющий. Размер кости не меняется.',
    w.finesse?'Для проверки ближнего Удара можно использовать Ловкость вместо Силы. Быстрое оружие получает штрафы −4 и −8. У плута на пути вора Ловкость также может определять урон.':'Кузница добавляет к ближней атаке Силу и бонус умения. В уроне учитывается Сила, бонус умения туда не входит. Для последовательных атак применяются штрафы −5 и −10.',
    w.finesse?'attack map thief':'attack map',{'Урон':'1к'+w.die+(w.finesse?' колющий':' рубящий'),
      'Категория':dagger?'Простое':'Воинское','Группа':dagger?'Ножи':'Мечи','Признаки':traits,
      'Нагрузка':bulk(w),'Цена':price(w)},{group:'Оружие'})
}
for(const [id,a] of Object.entries(armor)){
  const group=id==='none'?'Без доспеха':a.medium?'Средний':'Лёгкий'
  add(10,'gear/'+id,a.name,({none:'Unarmored',leather:'Leather Armor',studded:'Studded Leather Armor',breastplate:'Breastplate'})[id],price(a),
    group+' · КБ +'+a.bonus+' · '+(a.cap===99?'Без предела ЛОВ':'Предел ЛОВ +'+a.cap),
    'При расчёте КБ добавьте бонус умения для этой категории.'+(a.cap!==99?' Учтите Ловкость не выше +'+a.cap+'. Если Сила соответствует требованию, снимите штраф доспеха к проверкам и уменьшите штраф к Скорости на 5 футов.':' Для обычного расчёта без доспеха используется полный модификатор Ловкости.'),
    'ac rank bulk',{'Категория':group,'Сила':id==='none'?'—':'+'+a.str,'Нагрузка':bulk(a),'Цена':price(a)},{group:'Защита'})
}
add(10,'gear/shield','Стальной щит','Steel Shield','2 зм','КБ +2 · Твёрдость 5 · ПЗ 20 · Порог поломки 10.',
 'Чтобы получить бонус обстоятельств, поднимите щит за действие. Для Блока щитом нужна соответствующая реакция. Урон сверх твёрдости получают оба — щит и герой. При 10 ПЗ щит сломан, при 0 уничтожен.','raise block broken',{'Нагрузка':'1','Цена':'2 зм'},{group:'Защита'})
add(10,'gear/healers','Инструменты лекаря',"Healer's Toolkit",'5 зм','Подходят для Первой помощи, Лечения ран и Боевой медицины.',
 'Набор включает перевязочные материалы и инструменты. Держите его доступным для действий, которым он требуется. Если набора нет в списке конструктора, внесите его стоимость и нагрузку вручную.','treat firstaid medicine',{'Нагрузка':'1','Цена':'5 зм'},{group:'Принадлежности'})
add(10,'gear/pack','Набор путешественника',"Adventurer’s Pack",'1,5 зм','Рюкзак с базовыми принадлежностями для похода.',
 'Что в наборе\n• Рюкзак, спальный мешок, мыло и бурдюк.\n• 10 кусков мела, огниво, 50 футов верёвки и 5 факелов.\n• Провизия на две недели.\nСуммарная нагрузка собранного набора равна 1. Если распределите предметы между героями, считайте их нагрузку по отдельности.','bulk explore',{'Нагрузка':'1','Цена':'1,5 зм'},{group:'Принадлежности'})
for(const [id,s] of Object.entries(spells)){
  const {name,en,rank,tradition,brief,full}=s
  const level=rank?rank+' ранг':'Заговор'
  const group=s.owner?(rank?'Фокусировка':'Композиция'):rank?'Заклинание':'Заговор'
  const time=castingTime(s)
  const fields={'Ранг':rank||'Заговор','Сотворение':time,'Традиции':tradition.join(', ')}
  if(s.owner)fields['Источник']=classes[s.owner].name+' · '+group
  if(s.range)fields['Дальность']=s.range
  if(s.area)fields['Область']=s.area
  if(s.duration)fields['Длительность']=s.duration
  if(s.attack)fields['Атака']='Против КБ'
  if(s.save)fields['Спасбросок']=s.save+(s.basic?' · базовый':'')
  const links=new Set(['magic','cast',...s.links?.split(' ')||[]])
  if(s.save)links.add('save')
  if(s.attack)links.add('map')
  if(s.duration?.startsWith('Поддержание'))links.add('sustain')
  if(s.owner&&rank)links.add('refocus')
  add(11,id,name,en,(s.owner?group:level)+' · '+time,brief,full,[...links],fields,
    {rank,tradition,group,original:'https://2e.aonprd.com/Spells.aspx?ID='+s.id})
}
// Follow a skill to the backgrounds and feats that use it, or a feat to its upgrades.
for(const e of book.values()){
  if(e.type!==6&&!(e.type===8&&['Навык','Общая'].includes(e.group)))continue
  for(const k of e.related){
    const other=book.get(k)
    if([3,8,9].includes(other.type)&&!other.related.includes(e.key))other.related.push(e.key)
  }
}
// The larger catalog is attached on the first PF2e session, keeping D&D startup independent.
export const pfGuide={book,sections,baseSize:book.size,variantFilter:'Магия из профиля'}
export {add,key}
