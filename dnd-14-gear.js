import {equipment} from './catalog.js'
import {allMagicItems14} from './dnd-14-setting-items.js'

// Keep the edition-independent item names stable for proficiencies and exports.
// Only the explicitly listed items below enter the 2014 catalogue.
const catalogue=new Map(equipment.map(item=>[item.id.replace(/^\d+-/,''),item]))
const source=page=>'https://dnd.su/articles/inventory/'+page+'/'
const armsURL=source('96-arms'),armorURL=source('95-armor-and-shields')
const equipmentURL=source('98-equipment'),toolsURL=source('100-tools')
const weapons=[],armors=[],goods=[]
function weapon(id,damage,type,weight,properties='',range='',versatile=''){
  const {price,group}=catalogue.get(id)
  const name=id==='hand-crossbow'?'Ручной арбалет':catalogue.get(id).name
  const props=properties?properties.split(', '):[]
  const ranged=group.startsWith('ranged_')||id==='net'
  const detail=[damage?damage+' '+type:'Опутывает цель размером до Большого включительно',...props]
  if(range)detail.push(range+' фт.')
  if(versatile)detail.push('двумя руками '+versatile)
  if(id==='lance')detail.push('пешком нужны две руки, в пределах 5 фт. помеха')
  if(id==='net')detail.push('одна атака за действие, бонусное действие или реакцию')
  weapons.push({id,name,price,group:id==='net'?'ranged_martial_weapon':group,
    weapon:true,ranged,damage,type,weight,range,versatile,light:props.includes('лёгкое'),
    finesse:props.includes('фехтовальное'),twoHanded:props.includes('двуручное'),
    heavy:props.includes('тяжёлое'),reach:props.includes('досягаемость')?10:5,
    thrown:props.includes('метательное'),loading:props.includes('перезарядка'),
    brief:detail.join(' · '),url:armsURL})
}
const blunt='дробящий',piercing='колющий',slashing='рубящий'
weapon('quarterstaff','1d6',blunt,4,'','','1d8')
weapon('mace','1d6',blunt,4)
weapon('club','1d4',blunt,2,'лёгкое')
weapon('dagger','1d4',piercing,1,'лёгкое, метательное, фехтовальное','20/60')
weapon('spear','1d6',piercing,3,'метательное','20/60','1d8')
weapon('light-hammer','1d4',blunt,2,'лёгкое, метательное','20/60')
weapon('javelin','1d6',piercing,2,'метательное','30/120')
weapon('greatclub','1d8',blunt,10,'двуручное')
weapon('handaxe','1d6',slashing,2,'лёгкое, метательное','20/60')
weapon('sickle','1d4',slashing,2,'лёгкое')
weapon('light-crossbow','1d8',piercing,5,'боеприпас, двуручное, перезарядка','80/320')
weapon('dart','1d4',piercing,.25,'метательное, фехтовальное','20/60')
weapon('shortbow','1d6',piercing,2,'боеприпас, двуручное','80/320')
weapon('sling','1d4',blunt,0,'боеприпас','30/120')
weapon('halberd','1d10',slashing,6,'двуручное, досягаемость, тяжёлое')
weapon('war-pick','1d8',piercing,2)
weapon('warhammer','1d8',blunt,2,'','','1d10')
weapon('battleaxe','1d8',slashing,4,'','','1d10')
weapon('glaive','1d10',slashing,6,'двуручное, досягаемость, тяжёлое')
weapon('greatsword','2d6',slashing,6,'двуручное, тяжёлое')
weapon('lance','1d12',piercing,6,'досягаемость')
weapon('longsword','1d8',slashing,3,'','','1d10')
weapon('whip','1d4',slashing,3,'досягаемость, фехтовальное')
weapon('shortsword','1d6',piercing,2,'лёгкое, фехтовальное')
weapon('maul','2d6',blunt,10,'двуручное, тяжёлое')
weapon('morningstar','1d8',piercing,4)
weapon('pike','1d10',piercing,18,'двуручное, досягаемость, тяжёлое')
weapon('rapier','1d8',piercing,2,'фехтовальное')
weapon('greataxe','1d12',slashing,7,'двуручное, тяжёлое')
weapon('scimitar','1d6',slashing,3,'лёгкое, фехтовальное')
weapon('trident','1d6',piercing,4,'метательное','20/60','1d8')
weapon('flail','1d8',blunt,2)
weapon('hand-crossbow','1d6',piercing,3,'боеприпас, лёгкое, перезарядка','30/120')
weapon('heavy-crossbow','1d10',piercing,18,'боеприпас, двуручное, перезарядка, тяжёлое','100/400')
weapon('longbow','1d8',piercing,2,'боеприпас, двуручное, тяжёлое','150/600')
weapon('blowgun','1',piercing,1,'боеприпас, перезарядка','25/100')
weapon('net','','',3,'метательное','5/15')

function armor(id,weight,stealth=false){
  const {name,group,price,base,strength}=catalogue.get(id)
  const dex=group==='light_armor'?' + Лов':group==='medium_armor'?' + Лов (до +2)':''
  const brief=[group==='shield'?'+2 к КД':'КД '+base+dex,strength&&'Сила '+strength,stealth&&'помеха на Скрытность'].filter(Boolean).join(' · ')
  armors.push({id,name,group,price,base,strength,stealth,weight,brief,url:armorURL})
}
armor('padded-armor',8,true)
armor('leather-armor',10)
armor('studded-leather-armor',13)
armor('hide-armor',12)
armor('chain-shirt',20)
armor('scale-mail',45,true)
armor('breastplate',20)
armor('half-plate-armor',40,true)
armor('ring-mail',40,true)
armor('chain-mail',55,true)
armor('splint-armor',60,true)
armor('plate-armor',65,true)
armor('shield',6)

const packContents={
  'burglars-pack':'Рюкзак, 1 000 шариков, 10 футов лески, колокольчик, 5 свечей, ломик, молоток, 10 шлямбуров, закрытый фонарь, 2 фляги масла, рационы на 5 дней, трутница, бурдюк и 50 футов пеньковой верёвки.',
  'diplomats-pack':'Сундук, 2 тубуса, отличная одежда, чернила и перо, лампа, 2 фляги масла, 5 листов бумаги, духи, воск и мыло.',
  'dungeoneers-pack':'Рюкзак, ломик, молоток, 10 шлямбуров, 10 факелов, трутница, рационы на 10 дней, бурдюк и 50 футов пеньковой верёвки.',
  'entertainers-pack':'Рюкзак, спальник, 2 костюма, 5 свечей, рационы на 5 дней, бурдюк и набор для грима.',
  'explorers-pack':'Рюкзак, спальник, столовый набор, трутница, 10 факелов, рационы на 10 дней, бурдюк и 50 футов пеньковой верёвки.',
  'priests-pack':'Рюкзак, одеяло, 10 свечей, трутница, коробка для пожертвований, 2 бруска благовоний, кадило, облачение, рационы на 2 дня и бурдюк.',
  'scholars-pack':'Рюкзак, научная книга, чернила и перо, 10 листов пергамента, мешочек песка и маленький нож.'
}
function good(id,weight,brief='',price,name,group){
  const shared=catalogue.get(id)
  group??=shared?.group||'equipment'
  const tool=group==='toolkit'||group==='artisan_tool'
  goods.push({id,name:name||shared.name,group,price:price??shared.price,weight,
    brief:brief||(tool?'Инструмент':'Снаряжение')+' · '+weight+' фнт.',url:tool?toolsURL:equipmentURL})
}
for(const [id,weight] of Object.entries({'burglars-pack':47.5,'diplomats-pack':36,'dungeoneers-pack':61.5,'entertainers-pack':38,'explorers-pack':59,'priests-pack':24,'scholars-pack':10}))
  good(id,weight,packContents[id],id==='priests-pack'?19:undefined)
good('crossbow-bolts',1.5,'Для арбалета, 20 шт.',1,'Арбалетные болты (20)')
good('needles',1,'Для духовой трубки, 50 шт.',1,'Иглы для трубки (50)')
good('sling-bullets',1.5,'Для пращи, 20 шт.',.04,'Снаряды для пращи (20)')
good('arrows',1,'Для лука, 20 шт.',1,'Стрелы (20)')
for(const [id,weight] of Object.entries({amulet:1,reliquary:2,emblem:0}))good(id,weight,'Священный символ')
for(const [id,weight] of Object.entries({'sprig-of-mistletoe':0,'wooden-staff':4,'yew-wand':1}))good(id,weight,'Фокусировка друида')
good('totem',0,'Фокусировка друида',1,'Тотем','spellcasting_focus')
for(const [id,weight] of Object.entries({wand:1,rod:2,crystal:1,staff:4,orb:3}))good(id,weight,'Магическая фокусировка')
good('abacus',2,'Счёты',2,'Абак')
good('alchemists-fire',1,'Фляга. При попадании цель получает 1d4 огнём в начале каждого своего хода, пока не потушит огонь.',50)
good('block-and-tackle',5,'Поднимает груз до четырёх обычных пределов подъёма.')
good('barrel',70,'Вмещает 40 галлонов жидкости или 4 кубических фута сухого груза.')
good('paper',0,'Один лист.')
good('waterskin',5,'Четыре пинты воды. Вес указан для полного бурдюка.')
good('glass-bottle',2,'Вмещает полторы пинты.')
good('bucket',2,'Вмещает три галлона жидкости или полкубического фута сухого груза.')
good('rope',10,'Пеньковая, 50 футов.')
good('silk-rope',5,'50 футов.',10,'Шёлковая верёвка')
good('merchants-scale',3,'Для взвешивания драгоценных материалов.',5,'Торговые весы')
good('sealing-wax',0,'Для запечатывания писем.',.5,'Воск')
good('iron-pot',10,'Вмещает галлон.')
good('perfume',0,'Флакон духов.')
good('lock',1,'Включает ключ. Для взлома воровскими инструментами Сл 15.')
good('potion-of-healing',.5,'Действием восстанавливает 2d4 + 2 хита.',50,'Зелье лечения')
good('mirror',.5,'Стальное зеркало.')
good('caltrops',2,'Действием рассыпьте 20 шипов на участке 5 × 5 футов. Вошедшее существо при провале спасброска ЛОВ Сл 15 останавливается и получает 1 колющего урона. Скорость снижается на 10 футов до восстановления хотя бы 1 хита. При движении с половиной скорости бросок не нужен.',1)
good('manacles',6,'Для Маленькой или Средней цели. Высвобождение требует проверки Ловкости Сл 20, разрыв — Силы Сл 20. Без ключа замок можно вскрыть воровскими инструментами при владении ими и успешной проверке Ловкости Сл 15. У кандалов 15 хитов.')
good('miners-pick',10,'Для добычи руды.',2,'Кирка горняка')
good('acid',1,'Флакон. При попадании наносит 2d6 урона кислотой.')
good('book',5,'Книга по одной теме.')
good('spellbook',3,'Сто чистых страниц для записи заклинаний волшебника.',50,'Книга заклинаний')
good('bell',0)
good('quiver',1,'Вмещает 20 стрел.')
good('signet-ring',0,'Для личной печати.',5,'Кольцо-печатка')
good('climbers-kit',12,'Страховка при подъёме или спуске.')
good('fishing-tackle',4,'Удилище, леска, крючки, поплавки, грузила и приманки.',1,'Комплект для рыбалки')
good('healers-kit',3,'Десять применений. Действием можно стабилизировать существо без проверки Медицины.')
good('crossbow-bolt-case',1,'Вмещает 20 болтов.')
good('map-or-scroll-case',1,'До 10 листов бумаги или 5 листов пергамента.')
good('basket',2,'Вмещает 2 кубических фута или до 40 фунтов.',.4)
good('pouch',1,'Вмещает 0,2 кубического фута или до 6 фунтов.')
good('grappling-hook',4)
good('jug',4,'Кувшин или графин вмещает один галлон жидкости.')
good('lamp',1,'На фляге масла горит 6 часов, яркий свет на 15 футов.')
good('ladder',25,'Длина 10 футов.')
good('crowbar',5,'Даёт преимущество на проверки Силы, когда помогает рычаг.')
good('shovel',5)
good('oil',1,'Фляга, одна пинта.')
good('chalk',0,'Один кусочек.',.01,'Мел')
good('ball-bearings',2,'Действием рассыпьте тысячу шариков на ровном участке 10 × 10 футов. Проходящее по нему существо при провале спасброска ЛОВ Сл 10 падает ничком. При движении с половиной скорости бросок не нужен.')
good('sack',.5,'Вмещает 1 кубический фут или до 30 фунтов.')
good('component-pouch',2,'Заменяет обычные материальные компоненты без цены, если они не расходуются.',25)
good('sledgehammer',10,'Тяжёлый рабочий молот.',2,'Кузнечный молот')
good('hammer',3,'Для гвоздей и шлямбуров.',1,'Молоток')
good('soap',0,'Кусок мыла.',.02,'Мыло')
good('travelers-clothes',4)
good('costume',4)
good('common-clothes',3,'Повседневная одежда.',.5,'Обычная одежда')
good('fine-clothes',6)
good('blanket',3,'Шерстяное одеяло.',.5)
good('hunting-trap',25,'При срабатывании требует спасброска Ловкости Сл 13.')
good('tent',20,'Вмещает двоих.')
good('parchment',0,'Один лист.',.1)
good('hourglass',1,'Отмеряет час.',25,'Песочные часы')
good('ink-pen',0,'Для письма чернилами.')
good('spyglass',1,'Увеличение вдвое.')
good('antitoxin',0,'Преимущество на спасброски против яда на 1 час, кроме конструктов и нежити.')
good('rations',2,'Запас на один день.')
good('backpack',5,'Вмещает 1 кубический фут или до 30 фунтов. Спальник и верёвку можно приторочить снаружи.')
good('robe',4,'Ряса или свободная длинная мантия.')
good('candle',0,'Один час горения, яркий свет на 5 футов.')
good('holy-water',1,'Фляга. При попадании по нежити или исчадию наносит 2d6 урона излучением.')
good('signal-whistle',0)
good('bedroll',7,'Для ночлега в дороге.',1)
good('mess-kit',1,'Посуда и приборы для похода.',.2,'Столовый набор')
good('chest',25,'Вмещает 12 кубических футов или до 300 фунтов.',5)
good('portable-ram',35,'Даёт +4 к проверке Силы при взломе двери.')
good('whetstone',1,'Для заточки лезвий.',.01,'Точильный камень')
good('tinderbox',1,'Кремень, огниво и трут.')
good('magnifying-glass',0,'Позволяет рассмотреть мелкие детали.')
good('torch',1,'Один час горения, яркий свет на 20 футов.')
good('vial',0,'Вмещает четыре унции жидкости.')
good('flask',1,'Вмещает пинту.')
good('hooded-lantern',2,'Яркий свет на 30 футов. Заслонкой можно оставить только тусклый свет на 5 футов.')
good('bullseye-lantern',2,'Конус яркого света длиной 60 футов.')
good('chain',10,'Длина 10 футов. У цепи 10 хитов. Разорвать её можно проверкой Силы Сл 20.')
good('ink',0,'Одна унция чернил.')
good('pole',7,'Длина 10 футов.')
good('iron-spikes',5,'Комплект из 10 шипов.')
good('piton',.25,'Один стальной крюк для скалы.',.05,'Шлямбур')
good('basic-poison',0,'Флакона хватает на клинок или три боеприпаса. Действует 1 минуту.')
const instruments=['drum','viol','bagpipes','dulcimer','lyre','lute','horn','flute','pan-flute','shawm']
const games=['dragonchess','playing-cards','dice','three-dragon-ante']
const toolWeights={
  'thieves-tools':1,'navigators-tools':2,'poisoners-kit':2,'disguise-kit':3,'forgery-kit':5,'herbalism-kit':3,
  dragonchess:.5,'playing-cards':0,dice:0,'three-dragon-ante':0,
  drum:3,viol:1,bagpipes:6,dulcimer:10,lyre:2,lute:2,horn:2,flute:1,'pan-flute':2,shawm:1,
  'alchemists-supplies':8,'potters-tools':3,'calligraphers-supplies':5,'masons-tools':8,
  'cartographers-tools':6,'leatherworkers-tools':5,'smiths-tools':8,'brewers-supplies':9,
  'carpenters-tools':6,'cooks-utensils':8,'woodcarvers-tools':5,'tinkers-tools':10,
  'cobblers-tools':5,'glassblowers-tools':5,'weavers-tools':5,'painters-supplies':5,'jewelers-tools':2
}
const toolPrices14={'woodcarvers-tools':1,'poisoners-kit':50}
for(const [id,weight] of Object.entries(toolWeights)){
  const kind=instruments.includes(id)?'Музыкальный инструмент':games.includes(id)?'Игровой набор':'Инструменты'
  good(id,weight,kind+' · '+weight+' фнт.',toolPrices14[id])
}
const spikedArmor={
  id:'spiked-armor',name:'Шипованный доспех',en:'Spiked Armor',group:'medium_armor',source:'SCAG',
  price:75,weight:45,base:14,strength:0,stealth:true,url:'https://dnd.su/class/87-barbarian/#primal.battlerager',
  brief:'Средний доспех дварфов. КД 14 + модификатор Ловкости (до +2). Помеха на Скрытность. Варвар на Пути бушующего в бою может использовать шипы как оружие.'
}
export const gear14=[...weapons,...armors,...goods,spikedArmor]
// Only mundane gear can supply starting equipment, proficiencies and base attacks.
export const inventoryItems14=[...gear14,...allMagicItems14]
const byId=new Map(inventoryItems14.map(item=>[item.id,item]))
export const gearItem14=id=>byId.get(id)

// PHB 2014 pp. 150, 167. The 2014 class kits never include a healer's kit.
// The bag counts physical kits, including at most one opened kit. Only the
// number of uses already spent from that one needs to be saved.
const kitId='healers-kit'
const kits=h=>Math.max(0,h.bag[kitId]||0)
export const supportName14=s=>typeof s==='string'?s.normalize('NFC').trim().replace(/\s+/gu,' '):''
export const supportKey14=s=>supportName14(s).toLowerCase()

export function readSupport14(h,raw){
  const support={}
  if(kits(h)&&Number.isSafeInteger(raw?.used)&&raw.used>0&&raw.used<10)support.used=raw.used
  for(const key of ['treated','inspired']){
    const names=new Map()
    // The empty string is reserved for the owner, whose name may change.
    if(Array.isArray(raw?.[key]))for(const s of raw[key]){
      const name=supportName14(s)
      if(s!==''&&(!name||name.length>60))continue
      names.set(supportKey14(name),name)
    }
    if(names.size)support[key]=[...names.values()]
  }
  if(Object.keys(support).length)h.support=support
  else delete h.support
}

export function applySupport14(h,d){
  const count=kits(h)
  const healer=d.feats.some(f=>f.id==='healer')
  const leader=d.feats.some(f=>f.id==='inspiring-leader')
  if(!count&&h.support?.used)readSupport14(h,h.support)
  if(!count&&!healer&&!leader&&!h.support)return
  const used=h.support?.used||0
  d.support={healer,leader,kits:count,used,left:count*10-used,
    treated:h.support?.treated||[],inspired:h.support?.inspired||[]}
}

export function restSupport14(h){
  const state=h.support
  if(!state)return
  // Adventurers may rest separately. Only the local hero has rested here.
  readSupport14(h,{used:state.used,treated:state.treated?.filter(Boolean),inspired:state.inspired?.filter(Boolean)})
}

export function tradeKit14(h,d,action){
  const count=kits(h),used=h.support?.used||0,price=gearItem14(kitId).price
  if(!['take','drop','buy','sell'].includes(action))return
  if(count!==(d.support?.kits||0)||used!==(d.support?.used||0))return 'Количество комплектов изменилось. Обновите список.'
  const add=action==='buy'||action==='take'
  if(!add&&!count)return
  if(add&&count>=9999)return 'Уже достигнут предел количества комплектов.'
  if(action==='buy'&&d.gold<price)return 'Не хватает золота'
  const next=count+(add?1:-1)
  if(next)h.bag[kitId]=next
  else{
    delete h.bag[kitId]
    readSupport14(h,h.support)
  }
  // Trade unopened kits first. Price the last opened one at half the value
  // of its remaining supplies, never as ten unused charges.
  const delta=action==='buy'?-price:action==='sell'?price/2*(next?1:(10-used)/10):0
  h.goldDelta=Math.round((h.goldDelta+delta)*100)/100
}

export function useKit14(h){
  const count=kits(h)
  if(!count)return false
  const used=(h.support?.used||0)+1
  if(used===10){
    if(count===1)delete h.bag[kitId]
    else h.bag[kitId]=count-1
  }
  readSupport14(h,{...h.support,used:used%10})
  return true
}

export const instruments14=instruments.map(id=>byId.get(id).name)
export const games14=games.map(id=>byId.get(id).name)
export const artisanTools14=goods.filter(item=>item.group==='artisan_tool').map(item=>item.name)
export function gearNames14(ids){
  const counts=new Map()
  for(const id of ids)if(byId.has(id))counts.set(id,(counts.get(id)||0)+1)
  return Array.from(counts,([id,n])=>byId.get(id).name+(n>1?' × '+n:''))
}

const simple=weapons.filter(w=>w.group.includes('_simple_')).map(w=>w.id)
const simpleMelee=weapons.filter(w=>w.group==='melee_simple_weapon').map(w=>w.id)
const martial=weapons.filter(w=>w.group.includes('_martial_')).map(w=>w.id)
const martialMelee=weapons.filter(w=>w.group==='melee_martial_weapon').map(w=>w.id)
const crossbow=['light-crossbow','crossbow-bolts']
const bow=['shortbow','quiver','arrows']
const travel='explorers-pack',dungeon='dungeoneers-pack'
// A bundled choice grants every item in that row. Independent weapon choices
// permit two different weapons of the same category, or two identical ones.
export function startGear14(classId,h={}){
  const items=[],groups=[]
  function choose(field,label,...rows){
    const key='gear.'+classId+'.'+field
    const bundles=rows.map(row=>Array.isArray(row)?row:[row])
    const options=bundles.map(ids=>gearNames14(ids).join(' + '))
    const index=Math.max(0,options.indexOf(h.choices?.[key]))
    groups.push({key,label,options,value:options[index]})
    items.push(...bundles[index])
  }
  const pack=(...ids)=>choose('pack','Набор',...ids)
  const focus=()=>choose('focus','Компоненты или фокусировка','component-pouch','crystal','orb','rod','staff','wand')
  const symbol=()=>choose('symbol','Священный символ','amulet','emblem','reliquary')
  const arcaneWeapon=()=>choose('weapon','Арбалет с болтами или простое оружие',crossbow,...simple)
  const armed=()=>{
    choose('first','Воинское оружие','longsword',...martial.filter(id=>id!=='longsword'))
    choose('second','Щит или второе воинское оружие','shield',...martial)
  }
  switch(classId){
    case 'artificer':
      choose('weapon','Первое простое оружие',...simple)
      choose('second','Второе простое оружие','dagger',...simple.filter(id=>id!=='dagger'))
      choose('armor','Доспех','studded-leather-armor','scale-mail')
      items.push(...crossbow,'thieves-tools',dungeon)
      break
    case 'barbarian':
      choose('weapon','Воинское рукопашное оружие','greataxe',...martialMelee.filter(id=>id!=='greataxe'))
      choose('side','Два топора или простое оружие',['handaxe','handaxe'],...simple)
      items.push(travel,...Array(4).fill('javelin'))
      break
    case 'bard':
      choose('weapon','Оружие','rapier','longsword',...simple)
      pack('diplomats-pack','entertainers-pack')
      choose('instrument','Музыкальный инструмент','lute',...instruments.filter(id=>id!=='lute'))
      items.push('leather-armor','dagger')
      break
    case 'fighter':
      choose('armor','Доспех и стрелковое оружие','chain-mail',['leather-armor','longbow','arrows'])
      armed()
      choose('side','Дополнительное оружие',crossbow,['handaxe','handaxe'])
      pack(dungeon,travel)
      break
    case 'wizard':
      choose('weapon','Оружие','quarterstaff','dagger')
      focus()
      pack('scholars-pack',travel)
      items.push('spellbook')
      break
    case 'druid':
      choose('shield','Деревянный щит или простое оружие','shield',...simple)
      choose('weapon','Рукопашное оружие','scimitar',...simpleMelee)
      items.push('leather-armor',travel)
      choose('focus','Фокусировка друида','sprig-of-mistletoe','totem','wooden-staff','yew-wand')
      break
    case 'cleric':
      choose('weapon','Булава или боевой молот при владении','mace','warhammer')
      choose('armor','Доспех (кольчуга при владении)','scale-mail','leather-armor','chain-mail')
      choose('side','Арбалет с болтами или простое оружие',crossbow,...simple)
      pack('priests-pack',travel)
      items.push('shield')
      symbol()
      break
    case 'warlock':
      arcaneWeapon()
      focus()
      pack('scholars-pack',dungeon)
      items.push('leather-armor','dagger','dagger')
      choose('side','Простое оружие',...simple)
      break
    case 'monk':
      choose('weapon','Оружие','shortsword',...simple)
      pack(dungeon,travel)
      items.push(...Array(10).fill('dart'))
      break
    case 'paladin':
      armed()
      choose('side','Пять метательных копий или простое рукопашное оружие',Array(5).fill('javelin'),...simpleMelee)
      pack('priests-pack',travel)
      items.push('chain-mail')
      symbol()
      break
    case 'rogue':
      choose('weapon','Оружие','rapier','shortsword')
      choose('side','Дополнительное оружие',bow,'shortsword')
      pack('burglars-pack',dungeon,travel)
      items.push('leather-armor','dagger','dagger','thieves-tools')
      break
    case 'ranger':{
      choose('armor','Доспех','scale-mail','leather-armor')
      const style='gear.ranger.pair',options=['Два коротких меча','Два простых рукопашных оружия']
      const value=options.includes(h.choices?.[style])?h.choices[style]:options[0]
      groups.push({key:style,label:'Парное оружие',options,value})
      if(value===options[0])items.push('shortsword','shortsword')
      else{
        choose('first','Первое оружие',...simpleMelee)
        choose('second','Второе оружие',...simpleMelee)
      }
      pack(dungeon,travel)
      items.push('longbow','quiver','arrows')
      break
    }
    case 'sorcerer':
      arcaneWeapon()
      focus()
      pack(dungeon,travel)
      items.push('dagger','dagger')
      break
  }
  return {items,names:gearNames14(items),groups}
}
