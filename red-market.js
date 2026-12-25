import {blackFleetOffers} from './red-black-fleet.js'
import {blackWeapons} from './red-black-weapons.js'
import {blackCyber} from './red-black-cyber.js'
import {blackGear,blackReprints} from './red-black-gear.js'
import {skills,legacyMartial,martialSkills,dlcStyles} from './red-skills.js'
import {dlcMoves} from './red-martial-dlc.js'
import {dlcGear} from './red-dlc-gear.js'
import {fbcOffers} from './red-fbc-market.js'
import {hornetOffers} from './red-hornet.js'
import {netOffers} from './red-net-market.js'
import {dlcCyber} from './red-dlc-cyber.js'
import {dlcWeapons} from './red-dlc-weapons.js'
import {toggleOffers} from './red-toggle.js'
import {petOffers} from './red-pets.js'
import {agentOffers} from './red-agents.js'
import {accessoryOffers} from './red-accessories.js'
import {streetDrugs} from './red-street.js'
import {mountOffers} from './red-mounts.js'
import {edgeWeapons} from './red-edgerunner-weapons.js'
import {edgeCyber} from './red-edgerunner-cyber.js'
import {exoticOffers,gloveOffers} from './red-exotics.js'

// Ночной рынок. В сохранение попадает только код конкретного варианта и количество.
export const sections={
  soloWeapon:'Соло удачи · оружие',
  toggle:'Храм Тоггла',pet:'Киберпитомцы',devices:'Агенты',apps:'Приложения',
  weapon:'Оружие',exotic:'Экзотическое оружие',dlcWeapon:'Оружие из дополнений',mount:'Приспособления для оружия',ammo:'Боеприпасы',
  armor:'Броня',gear:'Снаряжение',street:'Уличные наркотики',clothes:'Одежда',
  games:'Игры и приставки',furniture:'Обстановка и техника',
  fashion:'Стилевые',neural:'Нейроимпланты',chip:'Щепки',eye:'Кибероптика',audio:'Кибераудио',
  internal:'Внутренние',external:'Внешние',arm:'Киберруки',finger:'Киберпальцы',leg:'Киберноги',limb:'Покрытия и защита',borg:'Боргирование'
}
export const marketBooks={core:'Основная книга',interface:'Interface Kr45n1y',danger:'Досье Danger Gal',edge:'Бегущие по Грани',chrome:'Улучшения киберимплантов',black:'Чёрный хром'}
export const market=[],items=new Map()
function offer(section,id,name,price,details={},variants=[{}]){
  const choices=variants.map(({code,label='',...variant})=>{
    const key=code?id+'.'+code:id
    const item={key,id,name,label,section,price,style:section==='clothes'||section==='fashion',
      cyber:details.loss!==undefined,...details,...variant}
    const edition=blackReprints[id]
    if(edition){
      item.sources={...item.sources,interface:edition.interface,black:edition.black}
      item.alias=edition.alias
      item.stand=edition.stand
    }
    items.set(key,item)
    return item
  })
  market.push({id,name,section,choices})
}

// Стр. 346–348. СКОР и урон одного попадания.
const ammo={medium:'Средний пистолет',heavy:'Тяжёлый пистолет',veryHeavy:'Очень тяжёлый пистолет',
  rifle:'Винтовка',slug:'Жакан',shot:'Дробь',arrow:'Стрела',grenade:'Граната',rocket:'Ракета'}
const pistol='Короткоствольное оружие',long='Длинноствольное оружие',heavy='Тяжёлое оружие',melee='Холодное оружие'
for(const [id,name,price,skill,dice,rof,mag,round] of [
  ['lightBlade','Лёгкое холодное оружие',50,melee,1,2],
  ['blade','Среднее холодное оружие',50,melee,2,2],
  ['heavyBlade','Тяжёлое холодное оружие',100,melee,3,2],
  ['greatBlade','Очень тяжёлое холодное оружие',500,melee,4,1],
  ['pistol','Средний пистолет',50,pistol,2,2,12,'medium'],
  ['heavyPistol','Тяжёлый пистолет',100,pistol,3,2,8,'heavy'],
  ['veryHeavyPistol','Очень тяжёлый пистолет',100,pistol,4,1,8,'veryHeavy'],
  ['smg','ПП',100,pistol,2,1,30,'medium'],
  ['heavySmg','Тяжёлый ПП',100,pistol,3,1,40,'heavy'],
  ['shotgun','Дробовик',500,long,5,1,4,'slug'],
  ['assault','Штурмовая винтовка',500,long,5,1,25,'rifle'],
  ['sniper','Снайперская винтовка',500,long,5,1,4,'rifle'],
  ['bow','Луки и арбалеты',100,'Луки и арбалеты',4,1,0,'arrow'],
  ['launcher','Гранатомёт',500,heavy,6,1,2,'grenade'],
  ['rocket','Ракетница',500,heavy,8,1,1,'rocket']
]){
  offer('weapon',id,name,price,{skill,dice,rof,mag,round:ammo[round],caliber:round},[
    {code:'normal',label:'Стандартное качество'},
    {code:'low',label:'Низкое качество',price:({50:20,100:50,500:100})[price]},
    {code:'high',label:'Отличное качество',price:({50:100,100:500,500:1000})[price],bonus:1}
  ])
}

dlcWeapons(offer,items)
toggleOffers(offer,items)
edgeWeapons(offer,items)
for(const {id,name,price,tip,sources,variants} of mountOffers(items))offer('mount',id,name,price,{mount:true,tip,sources},variants)
exoticOffers(offer,items)

// Стр. 351–353. Гранаты и ракеты продаются по одной.
const bullets=['medium','heavy','veryHeavy','rifle']
for(const [id,name,price,types] of [
  ['basic','Базовые боеприпасы',10,[...bullets,'slug','shot','arrow']],
  ['toxin','Боеприпасы с биотоксином',500,['arrow','grenade']],
  ['poison','Боеприпасы с ядом',100,['arrow','grenade']],
  ['piercing','Бронебойные боеприпасы',100,[...bullets,'slug','arrow','grenade','rocket']],
  ['smoke','Дымовые боеприпасы',50,['grenade']],
  ['fire','Зажигательные боеприпасы',100,[...bullets,'slug','shot','arrow','grenade']],
  ['rubber','Резиновые боеприпасы',10,[...bullets,'slug','arrow']],
  ['flash','Светошумовые боеприпасы',100,['grenade']],
  ['tear','Слезоточивые боеприпасы',50,['grenade']],
  ['smart','Умные боеприпасы',500,[...bullets,'slug','arrow','rocket']],
  ['sleep','Усыпляющие боеприпасы',500,['arrow','grenade']],
  ['expanding','Экспансивные боеприпасы',100,[...bullets,'slug','arrow']],
  ['emp','ЭМИ-боеприпасы',500,['grenade']]
]){
  offer('ammo',id,name,price,{},types.map(code=>({code,label:ammo[code],caliber:code,pack:['grenade','rocket'].includes(code)?1:10})))
}

// Стр. 183–185, 357.
for(const [id,name,price,sp,penalty=0] of [
  ['leather','Кожа',20,4],['kevlar','Кевлар',50,7],['lightJack','Лёгкий арморджек',100,11],
  ['mediumJack','Средний арморджек',100,12,2],
  ['heavyJack','Тяжёлый арморджек',500,13,2],['flak','Осколочный бронежилет',500,15,4],['metalgear','Metalgear',5000,18,4]
])offer('armor',id,name,price,{sp,penalty},[{code:'body',label:'Тело',zone:'body'},{code:'head',label:'Голова',zone:'head'}])
offer('armor','shield','Пуленепробиваемый щит',100,{zone:'shield',hp:10})
offer('armor','bodyweight','Костюм Bodyweight',1000,{zone:'both',sp:11,label:'Голова и тело'})
// В ранних листах половины костюма продавались по отдельности. Оставляем
// возможность отменить прежнюю покупку без изменения денег при импорте.
const legacyItems=new Map(['head','body'].map(zone=>{
  const key='bodyweight.'+zone
  const label=(zone==='head'?'Голова':'Тело')+' · старая покупка'
  return [key,{...items.get('bodyweight'),key,label,zone}]
}))
export const kitItem=key=>items.get(key)||legacyItems.get(key)
for(const [id,name,price] of [
  ['agent','Агент',100],['headphones','Активные наушники',1000],['airhypo','Аэрогипо',50],
  ['binoculars','Бинокль',50],['bd','Брейнданс-проигрыватель',1000],['rope','Верёвка (60 м)',20],
  ['camera','Видеокамера',100],['grapple','Грейферный пистолет',100],['bugs','Детектор жучков',500],
  ['recorder','Диктофон',100],['drum','Драм-машина',500],['tape','Изолента',20],
  ['amp','Карманный усилитель',50],['computer','Компьютер',50],['suit','Костюм химзащиты',1000],
  ['cryo','Криокамера',5000],['pump','Крионасос',5000],['scanner','Медсканер',1000],
  ['multitool','Мультитул',100],['hygiene','Набор личной гигиены',20],['picks','Набор отмычек',20],
  ['bed','Надувная кровать и спальный мешок',20],['cuffs','Наручники',50],['phone','Одноразовый мобильник',50],
  ['vr','Очки виртуальности',100],['kibble','Пакет киббла',10],['bar','Пищевой батончик',10],
  ['camping','Походное снаряжение',50],['radar','Радар-детектор',500],['music','Радиосканер / музыкальный плеер',50],
  ['radio','Рация',100],['respirator','Респиратор',20],['paint','Светящаяся краска',20],
  ['smartGlasses','Смарт-очки',500],['bag','Сумка',20],['medicalBag','Сумка медтеха',100],
  ['techBag','Сумка техника',500],['ration','Сухпаёк',10],['techScanner','Техсканер',1000],
  ['tracker','Трекер',500],['flare','Фальшфейер',10],['toxinVial','Флакон биотоксина',500],
  ['poisonVial','Флакон яда',100],['torch','Фонарь',20],['chem','Химический анализатор',1000],
  ['glow','Химический источник света',10],['memory','Щепка памяти',10],['cipher','Шифратор/дешифратор',500],
  ['guitar','Электрогитара / другой инструмент',500]
])offer('gear',id,name,price)
offer('gear','pumpCharge','Заряд для крионасоса',50,{tip:'Перезарядка крионасоса. На каждую цель нужен один заряд. Основная книга, стр. 359.'})
offer('gear','trackerBug','Запасной жучок для трекера (маячок)',50,{tip:'Один жучок уже входит в комплект трекера. У кибераудио он называется маячком. Дальность до 1,6 км. Основная книга, стр. 360, 367.'})
offer('gear','airTank','Полный баллон для независимого запаса воздуха',50,{tip:'Для импланта «Независимый запас воздуха». Хватает на 30 минут. Замена занимает одно действие, заправка из окружающей среды — час. Основная книга, стр. 368.'})
offer('gear','deck','Кибердека',500,{},[
  {code:'normal',label:'Стандартное качество'},{code:'low',label:'Низкое качество',price:100},
  {code:'high',label:'Отличное качество',price:1000}
])

for(const {id,name,price,tip,sources} of streetDrugs)offer('street',id,name,price,{street:true,tip,sources})

// Стр. 362. Порядок цен соответствует столбцам таблицы.
const garments=['Низ','Верх','Куртка','Обувь','Украшения','Зеркальные очки','Очки','Контактные линзы','Головные уборы']
for(const [id,name,...prices] of [
  ['bagLady','Bag Lady Chic',20,10,20,20,20,20,10,10,10],
  ['gang','Gang Colours',50,20,50,20,50,20,20,10,10],
  ['generic','Generic Chic',50,20,50,20,50,20,20,10,10],
  ['bohemian','Bohemian',50,20,50,50,100,50,50,10,10],
  ['leisure','Leisurewear',100,20,100,50,100,50,50,20,50],
  ['nomad','Nomad Leathers',100,20,100,100,100,50,50,20,100],
  ['asia','Asia Pop',100,20,100,100,100,100,100,100,100],
  ['urban','Urban Flash',100,20,100,100,100,100,100,100,100],
  ['business','Businesswear',500,50,500,500,5000,500,500,100,500],
  ['highFashion','High Fashion',1000,500,1000,5000,5000,1000,1000,1000,5000]
])offer('clothes',id,name,0,{},garments.map((label,i)=>({code:'g'+i,label,price:prices[i]})))

// Киберимпланты. Фиксированная ПЧ при создании по стр. 111–116.
const eye=['eyeL','eyeR','eye1','eye2','eye3','eye4','eye5']
const arm=['armL','armR','arm3','arm4'],leg=['legL','legR']
export const locations={
  mono:'Kiroshi MonoVision',
  eyeL:'Левый глаз',eyeR:'Правый глаз',armL:'Левая рука',armR:'Правая рука',
  'glove.armL':'Перчатка · левая','glove.armR':'Перчатка · правая',
  'glove.arm3':'Перчатка · третья','glove.arm4':'Перчатка · четвёртая',
  legL:'Левая нога',legR:'Правая нога',arm3:'Третья рука',arm4:'Четвёртая рука',
  ...Object.fromEntries(eye.slice(2).map((id,i)=>[id,'Доп. глаз '+(i+1)]))
}
const sides=parts=>parts.map(code=>({code,label:locations[code],parts:[code]}))
const paired=parts=>parts.flatMap((a,i)=>parts.slice(i+1).map(b=>({
  code:a+'-'+b,label:locations[a]+' + '+locations[b].toLowerCase(),parts:[a,b]
})))
const bases={eye,arm,leg,limb:[...arm,...leg]}
const blades={knuckles:2,claws:2,rippers:3,slice:2,scratch:1}
function implants(section,rows){
  for(const [id,name,price,loss,extra] of rows){
    const data={loss,slots:1,...extra}
    if(blades[id])Object.assign(data,{skill:melee,dice:blades[id],rof:2})
    const parts=bases[section]
    const variants=parts?(data.pair?paired(parts):sides(parts)):undefined
    if(section==='eye'&&data.base===undefined)
      variants.push({code:'mono',label:locations.mono,parts:['mono'],pair:false,price,loss,sources:data.sources||{interface:91}})
    if(data.pair)data.loss*=2
    offer(section,id,name,data.pair?price*2:price,data,variants)
  }
}
implants('fashion',[
  ['monitor','Биомонитор',100,0],['lenses','Изменчивые линзы',100,0],['watch','Подкожные часы',100,0],
  ['tattoo','Светотату',100,0],['hair','Техноволосы',100,0],['skinColor','Химкожа',100,0],['thread','ЭМИ нить',10,0]
])
implants('neural',[
  ['link','Нейролинк',500,7,{base:5}],['plugs','Интерфейсные разъёмы',500,7],
  ['kerenzikov','Керензиков',500,14,{speed:true}],['socket','Разъём для щепок',500,7],
  ['bdRecorder','Рекордер брейнданса',500,7],['sandevistan','Сандевистан',500,7,{speed:true}]
])
implants('chip',[
  ['smell','Обонятельный усилитель',100,7],['pain','Подавитель боли',1000,14],
  ['touch','Тактильный усилитель',100,7],['chemical','Химический анализатор',500,3],['dataChip','Щепка памяти',10,0]
])
offer('chip','skillChip','Щепка навыка',500,{loss:7,slots:1},skills.filter(([name])=>name!==legacyMartial).map(([label,,,cost])=>{
  const form=dlcStyles.get(label)
  const sources=form?{interface:dlcMoves[form][0].page}:undefined
  return {code:label,label,skillChip:label,price:cost===2?1000:500,sources}
}))
const oldChip='skillChip.'+legacyMartial
legacyItems.set(oldChip,{...items.get('skillChip.'+martialSkills[0]),key:oldChip,label:legacyMartial,skillChip:legacyMartial})
implants('eye',[
  ['eye','Киберглаз',100,7,{base:3}],['dazzle','Антиослепление',100,2,{pair:true}],
  ['virtuality','Виртуальность',100,2,{pair:true}],['radiation','Детектор радиации',1000,3],
  ['dart','Дротикомёт',500,2,{slots:3}],['microvideo','Микровидео',500,2,{slots:2}],
  ['micro','Микрооптика',100,2],['night','ПНВ/ИК/УФ',500,3,{pair:true,slots:2}],
  ['target','Прицельный модуль',500,3],['color','Сдвиг цвета',100,2],['tele','Телеоптика',500,3],
  ['image','Улучшение изображения',500,3,{pair:true}],['chyron','Хирон',100,2]
])
implants('audio',[
  ['audio','Набор кибераудио',500,7,{base:3}],['stress','Анализатор голосового напряжения',100,3],
  ['internalAgent','Внутренний агент',100,3],['damper','Демпфер',100,2],['bugAudio','Детектор жучков',100,2],
  ['audioRecorder','Диктофон',100,2],['audioRadar','Радар-детектор',500,2],['comm','Радиокоммуникатор',100,2],
  ['audioMusic','Радиосканер / музыкальный плеер',50,2],['audioTracker','Трекер',100,2],
  ['hearing','Усиленный слух',100,3],['audioCipher','Шифратор/дешифратор',100,2]
])
implants('internal',[
  ['vox','АудиоВокс',500,3],['vamp','Вампиры',500,14],['gills','Жабры',1000,7],
  ['muscle','Искусственные мышцы и усиленные кости',1000,14],['snake','Киберзмей',1000,14],
  ['contraceptive','Контрацептивный имплант',10,0],['nose','Назальные фильтры',100,2],
  ['air','Независимый запас воздуха',1000,2],['sonar','Радар/сонар-имплант',1000,7],
  ['binders','Связыватели токсинов',100,2],['stud','Сексуальный имплант Мистер Перчик',100,7],
  ['midnight','Сексуальный имплант Полуночница',100,7],['antibodies','Усиленные антитела',500,2]
])
implants('external',[
  ['weaving','Плетёная кожа',500,7,{skin:7}],['subdermal','Подкожная броня',1000,14,{skin:11}],
  ['pocket','Подкожный карман',100,3],['holster','Скрытая кобура',500,7]
])
implants('arm',[
  // Стр. 369–370. Штатные кисть и стопа не тратят слот конечности.
  // Внешние устройства по-прежнему выделяют под такую опцию один слот.
  ['arm','Киберрука',500,7,{base:4}],['hand','Стандартная кисть',100,2,{flesh:true,slots:0,externalSlots:1}],
  ['knuckles','Большие костяшки',100,3,{flesh:true}],['mount','Быстросъёмное крепление',100,7],
  ['popupGun','Выкидное дальнобойное оружие',500,7,{slots:2}],['popupBlade','Выкидное холодное оружие',500,7,{slots:2}],
  ['popupGrenade','Выкидной гранатомёт',500,7,{slots:2}],['popupShield','Выкидной щит',500,7,{slots:3}],
  ['grappleHand','Грейферная рука',100,3],['armDeck','Кибердека',500,3,{slots:3}],
  ['claws','Когти',500,7,{flesh:true}],['medScanner','Медсканер',500,7,{slots:2}],
  ['shoulderCam','Наплечная камера',500,7,{slots:2}],['grip','Подкожный захват',100,3,{flesh:true}],
  ['rippers','Потрошители',500,3,{flesh:true}],['slice','Резать и рубить',500,3,{flesh:true}],
  ['toolHand','Рука-мультитул',100,3,{flesh:true}],['armScanner','Техсканер',500,7,{slots:2}],
  ['scratch','Царапки',100,2,{flesh:true}]
])
implants('leg',[
  ['leg','Кибернога',100,3,{base:3}],['foot','Стандартная стопа',100,2,{flesh:true,slots:0,externalSlots:1}],
  ['talon','Когтистая стопа',500,3,{flesh:true}],['web','Перепончатая стопа',500,3,{pair:true}],
  ['skate','Роликовая стопа',500,3,{pair:true}],['jump','Усилитель прыжка',500,3,{pair:true,slots:2}],
  ['climb','Цепкая стопа',500,3,{pair:true}]
])
implants('limb',[
  ['shielding','Закалённое экранирование',1000,3],['plastic','Пластиковое покрытие',100,0,{slots:0}],
  ['real','Покрытие Realskinn',500,0,{slots:0}],['chrome','Покрытие Superchrome',1000,0,{slots:0}]
])
implants('borg',[
  ['shoulder','Искусственное плечевое крепление',1000,14],['face','Фасеточное крепление',1000,14],
  ['array','Сенсорный массив',1000,14],['sigma','Эндоскелет Σ (Сигма)',1000,14,{frame:12}],
  ['beta','Эндоскелет β (Бета)',5000,14,{frame:14}]
])
dlcGear(offer,implants,items)
dlcCyber(offer,implants,items,sides,eye,arm)
netOffers(offer)
hornetOffers(offer,implants)
fbcOffers(offer,implants)
blackCyber(offer,implants,items,sides,eye,arm)
petOffers(offer,implants)
agentOffers(offer,implants)
blackGear(offer)
blackFleetOffers(offer)
blackWeapons(offer,items,sides(arm))
gloveOffers(offer,items,sides(arm))
accessoryOffers(offer,items)
edgeCyber(offer,items)
offer('street','immunoblocker','Иммуноблокаторы',100,{sources:{edge:30},
  tip:'Доза временно восстанавливает 2к6 Человечности до предела терапии. Через месяц или по решению ГМ действие заканчивается. Проверьте Сопротивление пыткам и наркотикам против СЛ 21. При провале получите −2 ко всем проверкам на 60 секунд (20 раундов). Если за это время не ввести две дозы одним действием, потеряйте 4к6 Человечности. Предел терапии не меняется.'})
export function equippedBody(h,includeFrame=true,lining=true){
  if(includeFrame&&(h.kit.omega||lining&&h.kit.exoOmega))return 16
  if(includeFrame&&h.kit.beta)return items.get('beta').frame
  if(includeFrame&&(h.kit.endoFuma||h.kit.endoSwat||h.kit.endoVermilion||
    lining&&!h.frameOff&&(h.kit.exoFuma||h.kit.exoSwat||h.kit.exoVermilion||h.kit.exoElephant)))return 12
  if(includeFrame&&h.kit.sigma)return items.get('sigma').frame
  // Предел усиления мышц не понижает вручную заданное ТЕЛО.
  if(h.stats.ТЕЛО>=10)return h.stats.ТЕЛО
  return Math.min(10,h.stats.ТЕЛО+(h.kit.muscle||(lining&&h.kit.husafell?1:0))*2)
}
