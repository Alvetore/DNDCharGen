import {abilities,skills} from './dnd-skills.js'
import {gear14,artisanTools14,instruments14,games14} from './dnd-14-gear.js'
import {feats14} from './dnd-14-feats.js'
import {languages14,maneuvers14} from './dnd-14-career.js'
export {feats14,featRequirement14} from './dnd-14-feats.js'

// Race, subrace and background indices are saved. Preserve the order.
function race(page,id,name,brief,traits,sub=[]){
  return {id,name,brief,speed:30,dark:0,size:'Средний',...traits,sub,url:'https://dnd.su/race/'+page+'-'+id+'/'}
}
const elfWeapons=['Длинный меч','Короткий меч','Длинный лук','Короткий лук']
const ancestors=[
  ['black','Чёрный','кислота',true],['blue','Синий','электричество',true],
  ['brass','Латунный','огонь',true],['bronze','Бронзовый','электричество',true],
  ['copper','Медный','кислота',true],['gold','Золотой','огонь'],
  ['green','Зелёный','яд'],['red','Красный','огонь'],['silver','Серебряный','холод'],['white','Белый','холод']
]
export const races14=[
  race(78,'dwarf','Дварф','Телосложение +2. Скорость 25 футов даже в тяжёлом доспехе. Тёмное зрение 60 футов. Сопротивление урону ядом и преимущество на спасброски против яда. История каменной кладки с удвоенным бонусом мастерства. Выберите ремесло.',
    {stats:[2,2],speed:25,dark:60,language:'Дварфийский',resist:['яд'],weapons:['Боевой топор','Одноручный топор','Лёгкий молот','Боевой молот']},[
      {id:'hill',name:'Холмовой дварф',brief:'Мудрость +1. Дополнительный хит за каждый уровень.',stats:[4],hpPerLevel:1},
      {id:'mountain',name:'Горный дварф',brief:'Сила +2. Владение лёгкими и средними доспехами.',stats:[0,0],training:['light_armor','medium_armor']}
    ]),
  race(79,'elf','Эльф','Ловкость +2. Тёмное зрение 60 футов и владение Восприятием. Преимущество против очарования, иммунитет к магическому сну. Вместо сна можно провести 4 часа в трансе.',
    {stats:[1,1],dark:60,language:'Эльфийский',skills:['Восприятие']},[
      {id:'high',name:'Высший эльф',brief:'Интеллект +1. Заговор волшебника, дополнительный язык и владение длинными и короткими мечами и луками.',stats:[3],weapons:elfWeapons,languages:1},
      {id:'wood',name:'Лесной эльф',brief:'Мудрость +1. Скорость 35 футов. Владение длинными и короткими мечами и луками. Можно прятаться под лёгким природным укрытием.',stats:[4],speed:35,weapons:elfWeapons},
      {id:'drow',name:'Тёмный эльф (дроу)',brief:'Харизма +1. Тёмное зрение 120 футов. Помеха на атаки и зрительное Восприятие, когда вы или цель под прямым солнечным светом. Владение рапирой, коротким мечом и ручным арбалетом. От Харизмы доступны «Пляшущие огоньки», с 3-го уровня «Огонь фей», с 5-го «Тьма». Оба заклинания выше нулевого круга доступны по разу за долгий отдых.',stats:[5],dark:120,weapons:['Рапира','Короткий меч','Ручной арбалет']}
    ]),
  race(80,'halfling','Полурослик','Ловкость +2. Маленький размер, скорость 25 футов. При натуральной единице на атаке, проверке или спасброске можно перебросить к20 один раз. Преимущество против испуга. Можно проходить через пространство более крупных существ.',
    {stats:[1,1],size:'Маленький',speed:25,language:'Язык полуросликов'},[
      {id:'lightfoot',name:'Легконогий полурослик',brief:'Харизма +1. Можно прятаться за существом крупнее себя.',stats:[5]},
      {id:'stout',name:'Коренастый полурослик',brief:'Телосложение +1. Сопротивление урону ядом и преимущество на спасброски против яда.',stats:[2],resist:['яд']}
    ]),
  race(81,'human','Человек','Скорость 30 футов. Владение Общим и ещё одним языком. Альтернативный вариант доступен с разрешения мастера при использовании черт.',
    {languages:1},[
      {id:'standard',name:'Обычный человек',brief:'Каждая из шести характеристик увеличивается на 1.',stats:[0,1,2,3,4,5]},
      {id:'variant',name:'Альтернативный человек',brief:'Две разные характеристики +1, один навык и одна черта на выбор.',choices:2,skillsCount:1,featSlots:1}
    ]),
  race(82,'dragonborn','Драконорождённый','Сила +2, Харизма +1. Сопротивление стихии предка. Оружие дыхания действием один раз за короткий или продолжительный отдых. Сл равна 8 + Телосложение (модификатор) + бонус мастерства. Урон 2к6, с 6-го уровня 3к6, с 11-го 4к6, с 16-го 5к6. При успехе половина.',
    {stats:[0,0,5],language:'Драконий'},ancestors.map(([id,color,element,line])=>{
      const save=element==='холод'||element==='яд'?'Телосложения':'Ловкости'
      const area=line?'линия 5 × 30 футов':'конус 15 футов'
      return {id,name:color+' дракон',brief:'Стихия — '+element+', '+area+', спасбросок '+save+'.',resist:[element],area,save}
    })),
  race(83,'gnome','Гном','Интеллект +2. Маленький размер, скорость 25 футов. Тёмное зрение 60 футов. Преимущество на спасброски Интеллекта, Мудрости и Харизмы против магии.',
    {stats:[3,3],size:'Маленький',speed:25,dark:60,language:'Гномий'},[
      {id:'forest',name:'Лесной гном',brief:'Ловкость +1. Заговор «Малая иллюзия» от Интеллекта. Можно передавать простые мысли мелким зверям.',stats:[1]},
      {id:'rock',name:'Скальный гном',brief:'Телосложение +1. Удвоенный бонус мастерства на Историю магических вещей, устройств и алхимии. Владение инструментами ремонтника. За час работы и 10 зм материалов создайте механическую игрушку, зажигалку или музыкальную шкатулку. Одновременно работают до трёх устройств, каждое требует час обслуживания через 24 часа.',stats:[2],tools:['Инструменты ремонтника']}
    ]),
  race(84,'half-elf','Полуэльф','Харизма +2 и две другие характеристики +1. Два навыка и дополнительный язык. Тёмное зрение 60 футов, преимущество против очарования и иммунитет к магическому сну.',
    {stats:[5,5],choices:2,skillsCount:2,dark:60,language:'Эльфийский',languages:1}),
  race(85,'half-orc','Полуорк','Сила +2, Телосложение +1. Тёмное зрение 60 футов и владение Запугиванием. Раз за долгий отдых можно остаться с 1 хитом при падении до 0 без мгновенной смерти. При критическом попадании рукопашным оружием добавьте одну его кость урона.',
    {stats:[0,0,2],dark:60,language:'Орочий',skills:['Запугивание']}),
  race(86,'tiefling','Тифлинг','Интеллект +1, Харизма +2. Тёмное зрение 60 футов и сопротивление огню. Врождённая магия от Харизмы даёт заговор, с 3-го уровня адское возмездие, с 5-го тьму.',
    {stats:[3,5,5],dark:60,language:'Инфернальный',resist:['огонь']})
]

function background(page,id,name,brief,skills,tools,languages,gold,gear,variant){
  return {id,name,brief,skills,tools,languages,gold,gear,variant,url:'https://dnd.su/backgrounds/'+page+'-'+id+'/'}
}
const artisan='Ремесленные инструменты',music='Музыкальный инструмент',game='Игровой набор'
export const backgrounds14=[
  background(757,'entertainer','Артист','Благодаря выступлениям можно получить обед и ночлег. Поклонники часто помогают знакомому артисту.',
    ['Акробатика','Выступление'],['Набор для грима',music],0,15,[music,'Подарок поклонника','Костюм','Кошель'],
    {name:'Гладиатор',brief:'Выступления на арене. Вместо инструмента в снаряжении можно взять недорогое необычное оружие.'}),
  background(758,'urchin','Беспризорник','Знание проходных дворов позволяет вести спутников через город вдвое быстрее вне боя.',
    ['Ловкость рук','Скрытность'],['Набор для грима','Воровские инструменты'],0,10,['Маленький нож','Карта родного города','Ручная мышь','Сувенир от родителей','Обычная одежда','Кошель']),
  background(759,'noble','Благородный','Знатное происхождение открывает двери высшего общества и позволяет добиться аудиенции у местного дворянина.',
    ['История','Убеждение'],[game],1,25,['Отличная одежда','Кольцо-печатка','Родословная','Кошель'],
    {name:'Рыцарь',brief:'Можно заменить привилегии тремя небоевыми спутниками, включая оруженосца.'}),
  background(760,'guild-artisan','Гильдейский ремесленник','Гильдия помогает с жильём, работой и правовой поддержкой. Членские взносы составляют 5 зм в месяц.',
    ['Проницательность','Убеждение'],[artisan],1,15,[artisan,'Письмо гильдии','Дорожная одежда','Кошель'],
    {name:'Гильдейский торговец',brief:'Вместо ремесла можно выбрать язык или навигацию. Мул с телегой может заменить рабочие инструменты в снаряжении.'}),
  background(761,'sailor','Моряк','С разрешения знакомого экипажа можно получить бесплатный проезд за помощь на борту. Расписание и маршрут определяет капитан.',
    ['Атлетика','Восприятие'],['Инструменты навигатора','Водный транспорт'],0,10,['Кофель-нагель (дубинка)','Шёлковая верёвка, 50 футов','Талисман','Обычная одежда','Кошель'],
    {name:'Пират',brief:'Дурная слава может заменить бесплатный проезд. Из страха перед вами горожане закрывают глаза на мелкие проступки.',url:'https://dnd.su/backgrounds/770-pirate/'}),
  background(762,'sage','Мудрец','Если ответа нет под рукой, обычно вы знаете, у кого спросить или в какой библиотеке продолжить поиски.',
    ['Тайная магия','История'],[],2,10,['Чёрные чернила','Писчее перо','Маленький нож','Письмо с нерешённым вопросом','Обычная одежда','Кошель']),
  background(763,'folk-hero','Народный герой','Простые люди могут спрятать вас, накормить и дать приют, пока это не ставит их жизни под угрозу.',
    ['Обращение с животными','Выживание'],[artisan,'Наземный транспорт'],0,10,[artisan,'Лопата','Железный горшок','Обычная одежда','Кошель']),
  background(764,'hermit','Отшельник','В уединении вы сделали открытие. Согласуйте с мастером, какую тайну удалось раскрыть и почему это важно для приключения.',
    ['Медицина','Религия'],['Набор травника'],1,5,['Тубус с записями','Зимнее одеяло','Обычная одежда','Набор травника']),
  background(765,'criminal','Преступник','Знакомый посредник передаёт сообщения в преступном мире даже на большом расстоянии.',
    ['Обман','Скрытность'],[game,'Воровские инструменты'],0,15,['Ломик','Тёмная обычная одежда с капюшоном','Кошель'],
    {name:'Шпион',brief:'Те же навыки и связи можно использовать на службе у разведки или тайного покровителя.'}),
  background(766,'acolyte','Прислужник','В храмах вашей веры можно рассчитывать на помощь и заботу. Материальные компоненты нужных заклинаний оплачиваются отдельно.',
    ['Проницательность','Религия'],[],2,15,['Священный символ','Молитвенник или молитвенный барабан','5 палочек благовоний','Облачение','Обычная одежда','Кошель']),
  background(767,'soldier','Солдат','Бывшие сослуживцы признают звание. Оно помогает получить доступ в лагерь или одолжить простое снаряжение.',
    ['Атлетика','Запугивание'],[game,'Наземный транспорт'],0,10,['Знак отличия','Военный трофей','Кости или игральные карты','Обычная одежда','Кошель']),
  background(768,'outlander','Чужеземец','Вы хорошо помните карты и местность. При наличии природных запасов можете найти еду и воду себе и пятерым спутникам.',
    ['Атлетика','Выживание'],[music],1,10,['Посох','Охотничий капкан','Охотничий трофей','Дорожная одежда','Кошель']),
  background(769,'charlatan','Шарлатан','У вас есть вторая личность с документами и знакомствами. По образцу можно изготовить подложный документ.',
    ['Обман','Ловкость рук'],['Набор для грима','Набор для фальсификации'],0,15,['Отличная одежда','Набор для грима','Принадлежности для мошенничества','Кошель'])
]

// PHB 2014, chapter 4. Narrative choices remain unset on imported heroes.
// The labels are short prompts, not extra proficiencies, gold or items.
const backgroundsDetails={
  entertainer:['Жанр выступлений',['Актёрская игра','Танец','Глотание огня','Шутовство','Жонглирование','Игра на инструменте','Поэзия','Пение','Рассказывание историй','Акробатика']],
  'guild-artisan':['Род занятий гильдии',[
    'Алхимики и аптекари','Оружейники и замочники','Пивовары, виноделы и винокуры','Каллиграфы и писцы',
    'Плотники, кровельщики и штукатуры','Картографы и землемеры','Сапожники','Повара и пекари',
    'Стеклодувы и стекольщики','Ювелиры и огранщики','Кожевники и дубильщики','Каменщики и камнерезы',
    'Художники и мастера вывесок','Гончары и плиточники','Корабелы и парусные мастера','Кузнецы',
    'Литейщики и лудильщики','Каретники и колёсники','Ткачи и красильщики','Резчики по дереву, бондари и мастера луков'
  ]],
  sage:['Специализация учёного',['Алхимик','Астроном','Опальный учёный','Библиотекарь','Профессор','Исследователь','Ученик волшебника','Писец']],
  'folk-hero':['Судьбоносный поступок',[
    'Сопротивление тирании','Спасение людей при бедствии','Защита от чудовища','Помощь бедным за счёт богача',
    'Оборона деревни от солдат','Проникновение в замок и добыча припасов','Обучение крестьян самообороне',
    'Протест против несправедливого закона','Благословение необычного существа','Воинский подвиг и награда'
  ]],
  hermit:['Причина уединения',[
    'Духовное просветление','Жизнь в религиозной общине','Несправедливое изгнание','Удаление от общества после важного события',
    'Потребность в тишине для работы','Единение с природой','Охрана древних руин или реликвии','Паломничество в поисках святыни'
  ]],
  criminal:['Преступная специализация',['Шантажист','Взломщик','Громила','Скупщик краденого','Разбойник','Наёмный убийца','Карманник','Контрабандист']],
  soldier:['Военная специализация',['Офицер','Разведчик','Пехотинец','Кавалерист','Лекарь','Квартирмейстер','Знаменосец','Обеспечение армии']],
  outlander:['Происхождение странника',['Лесник','Зверолов','Поселенец','Проводник','Изгнанник','Охотник за головами','Паломник','Член племени','Охотник-собиратель','Мародёр']],
  charlatan:['Излюбленная афера',['Обман в азартных играх','Подделка денег и документов','Злоупотребление доверием ради наживы','Частая смена личности','Уличное мошенничество','Торговля подделками']]
}

const toolChoices=new Map([[artisan,artisanTools14],[music,instruments14],[game,games14]])
const allTools=[...artisanTools14,...gear14.filter(i=>i.group==='toolkit').map(i=>i.name),'Наземный транспорт','Водный транспорт']
const weaponNames=gear14.filter(i=>i.weapon).map(i=>i.name)
const featById=new Map(feats14.map(f=>[f.id,f]))
const elements=['Кислота','Огонь','Холод','Электричество','Звук']
const casterNames=['Бард','Волшебник','Друид','Жрец','Колдун','Чародей']

// PHB 2014 p. 125. A duplicated tool proficiency can be exchanged for
// another tool. The actual item in the starting equipment does not change.
export function resolveToolConflicts14(h,origin,classTools){
  for(const [i,tool] of origin.tools.entries()){
    if(!classTools.includes(tool))continue
    const key='bg.swap.class.'+i
    const options=allTools.filter(t=>!classTools.includes(t)&&!origin.tools.includes(t))
    if(!options.length)continue
    const value=options.includes(h.choices[key])?h.choices[key]:options[0]
    origin.groups.push({key,label:'Замена повторного владения · '+tool,options,value})
    origin.tools[i]=value
  }
}

export function origin14(h){
  const race=races14[h.race]||races14[0],sub=race.sub[h.line]||race.sub[0]||{}
  const b=backgrounds14[h.bg]||backgrounds14[0]
  const groups=[]
  function choose(key,label,options,taken=[]){
    const available=options.filter(value=>!taken.includes(value))
    if(!available.length)return
    const selected=h.choices?.[key]
    const value=available.includes(selected)?selected:available[0]
    groups.push({key,label,options:available,value})
    return value
  }
  const variant=b.variant&&choose('bg.variant','Вариант предыстории',[b.name,b.variant.name])===b.variant.name?b.variant:null
  const out={
    groups,variant,bonuses:[0,0,0,0,0,0],size:race.size,speed:sub.speed??race.speed,dark:sub.dark??race.dark,
    featSlots:sub.featSlots||0,hpPerLevel:sub.hpPerLevel||0,initiative:0,passivePerception:0,passiveInvestigation:0,
    skills:[...b.skills,...race.skills||[]],tools:[...sub.tools||[]],languages:['Общий',...race.language?[race.language]:[]],
    weapons:[...race.weapons||[],...sub.weapons||[]],training:[...sub.training||[]],saves:[],
    resist:[...race.resist||[],...sub.resist||[]],gear:[...b.gear],gold:b.gold,elements:[],maneuvers:[]
  }
  for(const i of [...race.stats||[],...sub.stats||[]])out.bonuses[i]++
  const stats=race.id==='half-elf'?abilities.slice(0,5):abilities
  const chosen=[]
  for(let i=0;i<(race.choices||sub.choices||0);i++){
    const value=choose('race.stat.'+i,race.name+' · характеристика +1',stats,chosen)
    chosen.push(value)
    out.bonuses[abilities.indexOf(value)]++
  }
  for(let i=0;i<(race.skillsCount||sub.skillsCount||0);i++)
    out.skills.push(choose('race.skill.'+i,race.name+' · навык',skills,out.skills))
  if(race.id==='dwarf')out.tools.push(choose('race.tool','Ремесло дварфа',['Инструменты кузнеца','Инструменты пивовара','Инструменты каменщика']))
  function languages(key,label,count){
    for(let i=0;i<count;i++)out.languages.push(choose(key+'.language.'+i,label+' · язык',languages14,out.languages))
  }
  languages('race',race.name,race.languages||sub.languages||0)
  let extraLanguages=b.languages
  const tools=b.tools.slice()
  if(variant&&b.id==='guild-artisan'){
    const proficiency=choose('bg.merchant','Подготовка торговца',[artisan,'Инструменты навигатора','Дополнительный язык'])
    if(proficiency==='Дополнительный язык'){tools.shift();extraLanguages++}
    else tools[0]=proficiency
    out.gear[0]=choose('bg.merchant-gear','Снаряжение торговца',['Мул с телегой',...artisanTools14])
  }
  languages('bg',variant?.name||b.name,extraLanguages)
  for(const [i,t] of tools.entries()){
    const options=toolChoices.get(t)
    const value=options?choose('bg.tool.'+i,b.name+' · '+t,options,out.tools):t
    if(out.tools.includes(value))out.tools.push(choose('bg.swap.'+i,'Взамен повторного владения',allTools,out.tools))
    else out.tools.push(value)
    out.gear=out.gear.map(item=>item===t?value:item)
  }
  if(variant&&b.id==='entertainer')out.gear[0]=choose('bg.gladiator','Снаряжение гладиатора',[out.gear[0],'Сеть','Трезубец','Другое недорогое оружие'])
  if(b.id==='soldier')out.gear[2]=choose('bg.soldier','Игра в походе',['Кости','Игральные карты'])
  if(b.id==='acolyte'){
    const options=['Молитвенник','Молитвенный барабан']
    if(h.choices?.['bg.devotion']==='Чётки')options.push('Чётки')
    out.gear[1]=choose('bg.devotion','Для молитв',options)
  }
  if(b.id==='charlatan')out.gear[2]=choose('bg.con','Принадлежности для мошенничества',[
    'Десять закупоренных флаконов с окрашенной жидкостью','Набор шулерских костей','Колода краплёных карт','Кольцо-печатка вымышленного герцога'
  ])
  out.details=[]
  const detail=backgroundsDetails[b.id]
  if(detail){
    const [label,options]=detail
    const selected=[],empty='Не выбрано'
    const max=b.id==='entertainer'?3:1
    for(let i=0;i<max;i++){
      const value=choose('bg.detail.'+b.id+'.'+i,label+(max>1?' · '+(i+1):''),[empty,...options],selected)
      if(value!==empty)selected.push(value)
    }
    if(selected.length)out.details.push(label+' · '+selected.join(', '))
  }
  if(b.id==='noble'||b.id==='sailor'&&variant){
    const noble=b.id==='noble'
    const options=noble?['Привилегированное положение','Слуги']:['Корабельный проезд','Дурная слава']
    const feature=choose('bg.feature.'+b.id,'Особенность предыстории',options)
    out.details.push('Особенность · '+feature)
    if(feature==='Слуги')out.details.push('Трое верных помощников выполняют обычные поручения и не участвуют в опасных приключениях.')
  }
  const applied=new Set()
  for(const id of h.feats||[]){
    const feat=featById.get(id)
    if(!feat||applied.has(id)&&id!=='elemental-adept')continue
    applied.add(id)
    const key='feat.'+id
    if(feat.stats.length){
      const stat=feat.stats.length===1?feat.stats[0]:abilities.indexOf(
        choose(key+'.stat',feat.name+' · характеристика +1',feat.stats.map(i=>abilities[i])))
      out.bonuses[stat]++
      if(id==='resilient')out.saves.push(stat)
    }
    switch(id){
      case 'alert':out.initiative+=5;break
      case 'observant':out.passivePerception+=5;out.passiveInvestigation+=5;break
      case 'mobile':out.speed+=10;break
      case 'tough':out.hpPerLevel+=2;break
      case 'lightly-armored':out.training.push('light_armor');break
      case 'moderately-armored':out.training.push('medium_armor','shield');break
      case 'heavily-armored':out.training.push('heavy_armor');break
      case 'linguist':languages(key,feat.name,3);break
      case 'tavern-brawler':out.weapons.push('Импровизированное оружие');break
      case 'weapon-master':
        for(let i=0;i<4;i++)out.weapons.push(choose(key+'.'+i,feat.name+' · оружие',weaponNames,out.weapons))
        break
      case 'skilled':
        for(let i=0;i<3;i++){
          const value=choose(key+'.'+i,feat.name+' · навык или инструмент',[...skills,...allTools],[...out.skills,...out.tools])
          if(skills.includes(value))out.skills.push(value)
          else out.tools.push(value)
        }
        break
      case 'elemental-adept':
        if(out.elements.length<elements.length)out.elements.push(choose(key+'.'+out.elements.length,feat.name+' · стихия',elements,out.elements))
        break
      case 'magic-initiate':
      case 'ritual-caster':
        choose(key+'.class',feat.name+' · класс',casterNames)
        break
      case 'spell-sniper':
        choose(key+'.class',feat.name+' · список заговоров',['Волшебник','Друид','Колдун','Чародей'])
        break
      case 'martial-adept':
        for(let i=0;i<2;i++)out.maneuvers.push(choose(key+'.'+i,feat.name+' · приём',maneuvers14,out.maneuvers))
        break
    }
  }
  out.training=[...new Set(out.training)]
  return out
}
