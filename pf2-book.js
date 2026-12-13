import {peoples,classes,backgrounds,armor,kit,general,skills,skillFeats,short,attributes} from './pf2-data.js'
import {rules,actions,conditions,skillNotes,spells} from './pf2-reference.js'

// PF keys live in their own namespace. They stay stable across reordering and
// distinguish matching titles such as the class and background named Воин.
const sections=['Правила','Действия','Состояния','Навыки','Народы','Родословные','Происхождения','Классы','Черты','Умения','Снаряжение','Заклинания']
const book=new Map()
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
  Ancestries:{Dwarf:59,Elf:60,Gnome:61,Goblin:62,Halfling:63,Human:64,Leshy:65,Orc:66},
  Heritages:{skilled:261,versatile:262,cavern:241,arctic:240,forge:236,rock:237,umbral:248,sensate:247,unbreakable:254,charhide:250,
    twilight:259,gutsy:255,scar:276,winter:278,leaf:267,root:269},
  Backgrounds:{Warrior:445,'Field Medic':423,'Street Urchin':442,Hunter:430,Acolyte:406,Scholar:440},
  Classes:{Bard:32,Cleric:33,Druid:34,Fighter:35,Ranger:36,Rogue:37,Witch:38,Wizard:39,composition:32,font:33,order:34,
    thief:37,surprise:37,'sneak-attack':37,hunt:36,familiar:38,bond:39},
  Feats:{skill:4479,aid:4475,nimble:4409,longevity:4405,iron:4393,stone:4392,animal:4423,obsession:4426,scuttle:4441,song:4442,
    luck:4458,distract:4455,ferocity:4514,superstition:4516,spirit:4496,seed:4497,block:5212,sudden:4774,vicious:4775,lunge:4784,
    intimidating:4782,trap:4919,tumble:4920,mobility:4926,quick:4869,medicine:5125,glare:5162,jump:5196,cat:5131,pickpocket:5187,
    forager:5152,lie:5177,smuggler:5145,survey:5221,canon:5219,assurance:5121,fleet:5150,tough:5227},
  Armor:{'gear/none':38,'gear/leather':41,'gear/studded':42,'gear/breastplate':47},
  Shields:{'gear/shield':19},Weapons:{'gear/sword':386,'gear/short':398,'gear/dagger':358},Equipment:{'gear/healers':2727,'gear/pack':2700},
  Spells:{light:1585,shield:1671,arc:1509,frost:1539,guidance:1549,stabilize:1689,detect:1485,hand:1715,heal:1554,harm:1552,barrage:1536,
    runic:1658,bless:1451,fright:1524,fleetspell:1711,dispel:1493,invisibility:1577,blur:1455,fireball:1530,haste:1553,slow:1677}
}
const originals=new Map()
for(const [path,ids] of Object.entries(pages)){
  for(const [name,id] of Object.entries(ids))originals.set(name,'https://2e.aonprd.com/'+path+'.aspx?ID='+id)
}
const key=id=>'pf/'+id
function add(type,id,name,en,detail,brief,full,links='',fields={},extras={}){
  const related=(Array.isArray(links)?links:links.split(' ')).filter(Boolean).map(key)
  const source=chapter+(['rank','boosts','health'].includes(id)?'introduction':chapters[type])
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
const peopleNames={human:'Human',elf:'Elf',dwarf:'Dwarf',gnome:'Gnome',goblin:'Goblin',halfling:'Halfling',orc:'Orc',leshy:'Leshy'}
// Additional context attached to the same choices and short descriptions as the builder.
const folkRules={
  skilled:['Skilled Human','Отметьте выбранный навык при создании. В листе он входит в число свободных обучений. До повышения на 5-м уровне используйте обычный бонус обученного.','rank'],
  versatile:['Versatile Human','Выбирайте общую черту, требованиям которой отвечаете. В Кузнице можно получить ещё 5 футов Скорости или по дополнительному ПЗ за уровень.','fleet tough'],
  skill:['Natural Skill','Требуются два разных навыка, которым герой ещё не обучен. Оба используют бонус уровня +2, даже при отрицательном модификаторе характеристики.','rank'],
  aid:['Cooperative Nature','Этот бонус прибавляется к вашему броску Помощи. Союзник получает бонус в зависимости от степени успеха вашей проверки.','aid-action'],
  cavern:['Cavern Elf','Обычная темнота больше не скрывает от вас предметы. Без освещения цвета неразличимы. Особая магическая тьма может требовать более сильного чувства.','concealed'],
  arctic:['Arctic Elf','При получении урона холодом вычтите сопротивление. На первых двух уровнях оно равно 1. Учитывайте его до ввода урона на листе.','health'],
  nimble:['Nimble Elf','При обычной эльфийской Скорости 30 футов получите 35 футов. Два обычных Перемещения покроют до 70 футов.','stride'],
  longevity:['Ancestral Longevity','Во время ежедневных приготовлений выберите навык без обучения. Новый выбор заменяет прежний. Бонус временного обучения равен уровню +2.','rank rest'],
  forge:['Forge Dwarf','На 1-м и 2-м уровнях уменьшайте каждый подходящий эффект огня на 1. Сопротивления одного типа обычно не суммируются.','health'],
  rock:['Rock Dwarf','Бонус действует, когда вы стоите обеими ногами на земле. Он также помогает пройти испытание против эффекта, который пытается сдвинуть вас или опрокинуть.','trip save'],
  iron:['Unburdened Iron','Отдельно проверьте штраф к навыкам от надетой брони. Устранение штрафа к Скорости не снимает прочие ограничения.','stride encumbered'],
  stone:["Stonemason's Eye",'Дополнительно вы получаете обучение Ремеслу, а если уже обучены, то специализацию в работе с камнем. Отметьте это в заметках. Бонус к Вниманию относится и к механическим ловушкам в каменной кладке.','seek perception'],
  umbral:['Umbral Gnome','С обычным тёмным зрением можно ориентироваться в полной темноте, но без света вы не различаете цвета.','concealed'],
  sensate:['Sensate Gnome','Неточное чувство помогает определить клетку источника запаха. Для точного определения положения потребуется дополнительное чувство.','hidden seek'],
  animal:['Animal Elocutionist','Можно расспросить животное о дороге или опасности. Его знания всё равно ограничены опытом и восприятием. Для просьбы используйте Дипломатию.','skill/Дипломатия'],
  obsession:['Gnome Obsession','Выберите узкую тему. Вместо броска на подходящее Знание можно взять 10 плюс бонус умения. Временная смена темы требует переобучения.','assurance skill/Знание'],
  unbreakable:['Unbreakable Goblin','Замените 6 ПЗ народа на 10 один раз. При обычном падении с 20 футов считайте высоту равной 10 футам до расчёта последствий.','health'],
  charhide:['Charhide Goblin','Для прекращения продолжительного урона огнём достаточно чистой проверки СЛ 10 вместо 15. При подходящей помощи СЛ обычно снижается до 5.','persistent flat'],
  scuttle:['Goblin Scuttle','Нужна свободная реакция. Союзник должен закончить действие с движением рядом с вами. К вашему Шагу применяются его обычные ограничения.','step turn'],
  song:['Goblin Song','Цель должна вас слышать. При успехе она получает −1 состояния к Вниманию и Воле на раунд, при критическом успехе на минуту.','skill/Исполнение bonus'],
  twilight:['Twilight Halfling','При тусклом свете вы видите как при ярком. Полная темнота всё ещё мешает зрению.','concealed'],
  gutsy:['Gutsy Halfling','Сначала определите результат с учётом натуральных 1 и 20. Улучшение срабатывает на успехе против эффекта с признаком эмоции.','degree fear'],
  luck:['Halfling Luck','Это эффект удачи и свободное действие при провале. Вы не можете использовать ещё один эффект удачи на тот же бросок.','hero check'],
  distract:['Distracting Shadows','При попытках Спрятаться и Красться более крупное существо может давать вам укрытие. Соблюдайте обычные требования к положению.','hide sneak'],
  scar:['Hold-Scarred Orc','Вместо 10 ПЗ орка получите 12. При состоянии «При смерти 4» вы ещё можете восстановиться, если порог не был понижен другими эффектами.','dying recovery'],
  winter:['Winter Orc','Если происхождение уже дало Выживание, выберите на этапе навыков другое обучение. Смягчение холодной погоды не означает сопротивления любому урону холодом.','skill/Выживание'],
  ferocity:['Orc Ferocity','Примените, если урон снизил бы ПЗ до 0 без немедленной гибели. Отметьте реакцию, поставьте 1 ПЗ и увеличьте ранение. Лист не расходует эту способность автоматически.','wounded turn'],
  superstition:['Orc Superstition','Потратьте реакцию до испытания против магии. Если уже есть более высокий бонус обстоятельств, используйте его.','save bonus'],
  leaf:['Leaf Leshy','Листья замедляют падение. Черта защищает именно от урона падения, но сама по себе не даёт Скорости полёта.','health'],
  root:['Root Leshy','Бонус обстоятельств +2 к подходящим СЛ Стойкости или Рефлекса против перемещения и опрокидывания также помогает при испытаниях против таких эффектов.','trip save'],
  spirit:['Leshy Superstition','Выберите реакцию до броска испытания. Бонус обстоятельств применяется к этому испытанию и не суммируется с другими бонусами того же типа.','save bonus'],
  seed:['Seedpod','Природная атака семенами считается безоружной. Учитывайте её при подсчёте штрафа за последовательные атаки. На листе для этого есть «Другая атака».','map attack']
}
for(const [id,r] of Object.entries(peoples)){
  const boosts=r.boosts?r.boosts.map(i=>'+'+short[i]).join(', ')+', −'+short[r.flaw]+' и одно свободное повышение':'Два разных свободных повышения'
  const heritages=Object.keys(r.heritages),feats=Object.keys(r.feats)
  add(4,'folk/'+id,r.name,peopleNames[id],r.hp+' ПЗ · '+r.speed+' фт.',boosts+'.',
    'Выбор героя\nВыберите одну родословную и черту народа. Родословная может изменить ПЗ или чувства. ПЗ народа добавляются один раз.'+(r.boosts?' Вместо обычных повышений и недостатка можно взять два разных свободных повышения.':'')+
    '\nРодословные в Кузнице\n'+Object.values(r.heritages).map(([name,text])=>'• '+name+' — '+text).join('\n'),
    [...heritages,...feats,'boosts','health'],{'Размер':r.small?'Маленький':'Средний','Зрение':r.vision||'Обычное','Языки':r.languages},{art:r.art})
  for(const [k,[name,brief]] of Object.entries({...r.heritages,...r.feats})){
    const heritage=heritages.includes(k),[en,full,links]=folkRules[k]
    add(heritage?5:8,k,name,en,r.name+(heritage?'':' · 1 ур.'),brief,full,['folk/'+id,...links.split(' ')],
      {'Народ':r.name,'Выбор':heritage?'Родословная':'Черта народа'},{art:r.art,folk:r.name,group:heritage?'Родословная':'Народ',level:1})
  }
}
const originRules={
  warrior:['Warrior','glare'],
  medic:['Field Medic','medicine'],
  street:['Street Urchin','pickpocket'],
  hunter:['Hunter','survey'],
  acolyte:['Acolyte','canon'],
  scholar:['Scholar','assurance']
}
for(const [id,b] of Object.entries(backgrounds)){
  const [en,feat]=originRules[id]
  const boost=b.options.map(i=>short[i]).join(' / ')
  add(6,'origin/'+id,b.name,en,boost,b.skill+' · Знание — '+b.lore+'. '+b.feat+'.',
    'Повышения\nВыберите '+b.options.map(i=>attributes[i]).join(' или ')+'. Затем повысьте любую другую характеристику.\nОбучение\nЕсли вы уже получаете этот навык от класса, выберите замену. Область Знания учитывается отдельно.\n'+b.feat+'\n'+b.text,
    ['skill/'+b.skill,'skill/Знание',feat,'boosts'],{'Навык':b.skill,'Знание':b.lore,'Черта':b.feat})
}
const classInfo={
  fighter:['Воин','Fighter','СИЛ / ЛОВ',10,'Специалист по точным атакам, контролю пространства и защите щитом.',
    'Воин начинает экспертом в атаках простым и воинским оружием, во Внимании, Стойкости и Рефлексе. Выберите Атлетику или Акробатику и ещё 3 навыка плюс Интеллект.','reactive block sudden vicious intimidating lunge','Боевой'],
  rogue:['Плут','Rogue','ЛОВ',8,'Использует уязвимое положение противника, получает много навыков и часто повышает их ранги.',
    'У плута ключевая характеристика зависит от пути. Путь вора использует Ловкость. К Скрытности и навыкам пути добавьте 7 навыков плюс Интеллект. На 2-м уровне можно стать экспертом в обученном навыке.','thief surprise sneak-attack trap tumble mobility quick','Боевой'],
  bard:['Бард','Bard','ХАР',8,'Спонтанная оккультная магия и композиции для поддержки группы.',
    'Муза определяет направление обучения. Выбирайте заклинания в репертуар, а подходящую ячейку тратьте при сотворении. Обычно за ход можно сотворить одну композицию, и одновременно действует только одна ваша композиция.','composition skill/Исполнение magic bless','Заклинатель'],
  cleric:['Жрец','Cleric','МДР',8,'Подготавливает божественные заклинания. Доктрина определяет баланс между магией и боевой подготовкой.',
    'Выберите божество, учитывая его наставления, запреты и доступный источник силы. Дополнительные ячейки источника предназначены для Исцеления или Нанесения ран.','font heal harm skill/Религия','Заклинатель'],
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
  const table=c?'\nУр.\tПЗ класса без ТЕЛ\tНовые выборы\n1\t'+hp+'\tЧерта класса'+(id==='rogue'?', путь и черта навыка':'')+'\n2\t'+hp*2+'\tЧерта класса, черта навыка'+(id==='rogue'?', повышение навыка':''):''
  add(7,'class/'+id,name,en,attr+' · '+hp+' ПЗ/ур.',brief,'На первом уровне\n'+description+table,links,
    {'Ключевая':attr,'ПЗ за уровень':hp+' + ТЕЛ','В Кузнице':c?'Создание 1–2 ур.':'Только справочник'},
    {group,classArt:({fighter:2,rogue:9,bard:1,cleric:5,druid:4,ranger:10,wizard:3})[id]})
}

const featureInfo={
 reactive:['Reactive Strike','Когда в вашей досягаемости противник двигается, покидает клетку при движении, совершает дальнюю атаку или действие с признаком воздействия руками, можно ответить ближним Ударом. При критическом попадании он прерывает спровоцировавшее его действие с воздействием руками.','attack step turn'],
 block:['Shield Block','Для стального щита вычтите 5 из подходящего урона. При 12 урона герой и щит получают по 7. На листе включите «Блок щитом» перед применением урона. На это расходуется реакция.','raise gear/shield broken'],
 thief:['Thief','При подходящем ближнем Ударе фехтовальным оружием можно заменить Силу Ловкостью для урона. Проверьте отдельно условия скрытой атаки.','sneak-attack gear/short'],
 surprise:['Surprise Attack','Проверьте, какой навык использовался для инициативы. Обычный бросок Внимания не даёт этого преимущества. При подходящем навыке сверьте порядок ходов.','initiative offguard'],
 'sneak-attack':['Sneak Attack','На 1-м и 2-м уровнях дополнительный урон составляет 1к6. Для ближнего Удара нужна подходящая быстрая или фехтовальная атака. Проверьте иммунитет к точному урону. На листе отметьте скрытую атаку для подходящей цели.','offguard feint'],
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
  const traitIds=id==='fighter'?['reactive','block']:['thief','surprise','sneak-attack']
  const rows=[...c.traits.map((t,i)=>[traitIds[i],t]),...Object.entries(c.feats)]
  for(const [k,[name,brief,level=1]] of rows){
    const [en,full,links]=featureInfo[k]
    add(traitIds.includes(k)?9:8,k,name,en,c.name+' · '+level+' ур.',brief,full,['class/'+id,...links.split(' ')],
      {'Класс':c.name,'Уровень':level},{job:c.name,group:'Класс',level,classArt:id==='fighter'?2:9})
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
  add(9,id,name,en,job+' · 1 ур.',brief,full,['class/'+owner,...link.split(' ')],{'Класс':job},{job})
}
const skillChoices=[
 ['medicine','Боевая медицина','Battle Medicine','Проверка Медицины аналогична Лечению ран, но само ранение не снимается. Это отдельный иммунитет. Для одного и того же пациента можно применять оба способа.','treat gear/healers'],
 ['glare','Устрашающий взгляд','Intimidating Glare','При Деморализации используйте зрительный контакт. Действие получает зрительный признак вместо звукового. Учитывайте, видит ли вас цель.','demoralize'],
 ['jump','Быстрый прыжок','Quick Jump','Сокращение стоимости относится к прыжкам в высоту и длину. Выполните обычную проверку Атлетики для выбранного прыжка.','stride'],
 ['cat','Кошачье падение','Cat Fall','Сначала сократите высоту. Если обученный герой падает с 15 футов, рассчитайте последствия как за 5 футов. При росте ранга защита улучшается.','rank'],
 ['pickpocket','Карманник','Pickpocket','Остальные требования к попытке кражи сохраняются. Сравните Воровство со СЛ Внимания наблюдателя, учитывая отвлекающие факторы.','perception'],
 ['forager','Добытчик','Forager','При успехе обученный персонаж обеспечивает себя и ещё четверых, эксперт — ещё восьмерых, мастер — 16, легенда — 32. При критическом успехе удвойте число спутников.','explore'],
 ['lie','Солги мне','Lie to Me','Подходит для разговора, когда собеседник лжёт вам. Сравните 10 плюс Обман с 10 плюс Внимание и используйте более высокую СЛ.','sense'],
 ['smuggler','Опытный контрабандист','Experienced Smuggler','Повышение минимального результата не применяется при активном обыске. Проверяется именно число на кости до прибавления модификаторов.','seek'],
 ['survey','Наблюдение за природой','Survey Wildlife','Дополнительные следы помогают определить обитателей местности. Ведущий может использовать проверку Выживания и затем подходящее Знание или Природу.','recall'],
 ['canon','Знаток канонов','Student of the Canon','Критический провал при расшифровке религиозного текста или воспоминании о догматах становится провалом. Для сведений о своей вере провал заменяется успехом, а успех критическим успехом.','recall'],
 ['assurance','Уверенность','Assurance','Выберите обученный навык. Для эксперта 2-го уровня фиксированный результат равен 16. Характеристика, бонусы предметов и штрафы не учитываются. Для другого навыка черту выбирают отдельно.','rank check']
]
for(const [id,name,en,full,links] of skillChoices){
  const origin=Object.keys(originRules).find(k=>originRules[k][1]===id)
  const b=backgrounds[origin]
  const [skill,brief]=skillFeats[name]||[b.skill,b.text]
  add(8,id,name,en,'Навык · 1 ур.',brief,full,[...links.split(' '),'skill/'+skill,...(origin?['origin/'+origin]:[])],
    {'Требование':id==='assurance'?'Обучение выбранному навыку':'Обучение · '+skill},{group:'Навык',level:1})
}
for(const [id,[name,brief]] of Object.entries(general)){
  const fast=id==='fleet'
  add(8,id,name,fast?'Fleet':'Toughness','Общая · 1 ур.',brief,fast?'Базовая Скорость 25 футов становится 30 футов. Бонус действует при каждом обычном Перемещении.':'Прибавьте 1 ПЗ на 1-м уровне или 2 ПЗ на 2-м. При состоянии «При смерти 1» СЛ восстановления снижается с 11 до 10.',fast?'stride versatile':'health recovery versatile',{}, {group:'Общая',level:1})
}
const price=x=>(x.price/100).toLocaleString('ru')+' зм'
const bulk=x=>x.bulk===1?'Л':String(x.bulk/10)
for(const [id,w] of Object.entries(kit)){
  add(10,'gear/'+id,w.name,({sword:'Longsword',short:'Shortsword',dagger:'Dagger'})[id],price(w),'1к'+w.die+' · '+(w.finesse?'Быстрое, фехтовальное':'Воинское · ближний бой'),
    w.finesse?'Для проверки ближнего Удара можно использовать Ловкость вместо Силы. Быстрое оружие получает штрафы −4 и −8. У плута на пути вора Ловкость также может определять урон.':'Кузница добавляет к ближней атаке Силу и бонус умения. В уроне учитывается Сила, бонус умения туда не входит. Для последовательных атак применяются штрафы −5 и −10.',
    w.finesse?'attack map thief':'attack map',{'Урон':'1к'+w.die,'Нагрузка':bulk(w),'Цена':price(w)},{group:'Оружие'})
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
const traditions={А:'Арканная',О:'Оккультная',Б:'Божественная',П:'Природная'}
for(const [id,name,en,rank,codes,cost,brief,full,links] of spells){
  const tradition=[...codes].map(k=>traditions[k])
  const level=rank?rank+' ранг':'Заговор'
  add(11,id,name,en,level+' · '+cost,brief,full,['magic','cast',...(links?links.split(' '):[])],{'Ранг':rank||'Заговор','Действия':cost,'Традиции':tradition.join(', ')},{rank,tradition})
}
// Keep links from the same section together in the reader sidebar.
for(const e of book.values())e.related.sort((a,b)=>book.get(a).type-book.get(b).type)
const groups=(type,title)=>['group',title,[...new Set([...book.values()].filter(e=>e.type===type).map(e=>e.group))]]
const filters={
  0:[groups(0,'Все темы')],1:[groups(1,'Все действия')],2:[groups(2,'Все состояния')],
  3:[['stat','Все характеристики',attributes.filter((_,i)=>i!==2)]],
  5:[['folk','Все народы',Object.values(peoples).map(r=>r.name)]],
  7:[groups(7,'Все классы')],8:[groups(8,'Все черты'),['level','Все уровни',[[1,'1 ур.'],[2,'2 ур.']]]],
  9:[['job','Все классы',Object.values(classInfo).map(c=>c[0])]],
  10:[groups(10,'Все категории')],
  11:[['tradition','Все традиции',Object.values(traditions)],['rank','Все ранги',[[0,'Заговоры'],[1,'1 ранг'],[2,'2 ранг'],[3,'3 ранг']]]]
}
const sectionOrder=sections.map((_,i)=>i)
const sectionCounts=sectionOrder.map(i=>[...book.values()].filter(e=>e.type===i).length)
export const pfGuide={sections,sectionOrder,sectionCounts,filters,book}
