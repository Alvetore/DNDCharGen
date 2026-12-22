import {market,sections} from './red-market.js'
import {implantProblem} from './red-gear.js'
import {pellets,rangeBands,rangesFor} from './red-ammo.js'
import {compatibleMounts,mountedWeapon} from './red-mounts.js'
import {streetDrugs,duration} from './red-street.js'
import {devices,qualities} from './red-agents.js'
import {pets} from './red-pets.js'

// Раздел магазина не меняет тип предмета в правилах и сохранениях.
export const titles={...sections,upgrades:'Улучшения киберимплантов',field:'Походное снаряжение',tools:'Инструменты',medical:'Медицина и химия',
  surveillance:'Слежка и маскировка',protection:'Защита и спецодежда',transport:'Транспорт и дроны',electronics:'Электроника'}
function groups(byName){
  const map=new Map()
  for(const [name,keys] of Object.entries(byName))for(const key of keys.split(' '))map.set(key,name)
  return map
}
const gearDepartments=groups({
  field:'rope hygiene bed kibble bar camping bag ration flare torch glow drinkMaster drinkCartridge smartSticks',
  tools:'grapple tape multitool picks cuffs paint techBag techScanner twoPartCompound ionCuffs masterMechanic c9 miniC9 c9Switch authPort',
  medical:'airhypo cryo pump scanner medicalBag toxinVial poisonVial chem pumpCharge airTank cyberScanner greenLight multiHypo distillation osmotic delaying',
  surveillance:'binoculars camera bugs recorder radar tracker trackerBug camoSleeve printGlove laserMic ghostsuit nymph parabolicMic makeupKit retinalLens ex1 magViewer thermalDecoy',
  protection:'cuddleCostume suit respirator rainLining heatLining coldLining rainUmbrella brandedSuit tankCommander husafell faceplate exoOmega zeroTank dragoonSpare exoFuma exoSwat exoVermilion exoElephant',
  transport:'derbySkates metrocar mercurius spider bicycle skates observer suzumebachi spiderPart'
})
export function department(row){
  const item=row.choices?.[0]||row
  if(item.vehicle)return 'transport'
  if(item.department)return item.department
  return item.upgradeFor?'upgrades':item.section==='gear'?gearDepartments.get(item.id)||'electronics':item.section
}
function kind(item){
  if(item.zone)return 'armor'
  if(item.mount)return 'mount'
  if(item.pack&&(item.caliber||item.id==='c9'))return 'ammo'
  if(item.skill||item.section==='exotic')return 'weapon'
  if(item.section==='clothes')return 'clothes'
  const group=department(item)
  if(group==='street'||group==='medical')return 'medical'
  if(group==='devices'||group==='apps'||group==='electronics')return 'devices'
  return 'gear'
}
export function fitsSlot(item,slot){
  if(item.cyber)return false
  if(item.zone)return item.zone===slot||item.zone==='both'&&(slot==='head'||slot==='body')
  return kind(item)===slot
}

// Подкатегории привязаны к идентификаторам товаров, а не к текстам справочника.
export const deckCategory='Кибердеки и подключение'
const categories=groups({
  'Медицина':'airhypo cryo pump scanner medicalBag pumpCharge airTank cyberScanner multiHypo immunoblocker',
  'Яды и биотоксины':'toxinVial poisonVial',
  'Анализаторы':'chem greenLight',
  'Реагенты':'distillation osmotic delaying',
  'Агенты':'agent doubleAgent merlyn gradeA gradePlus',
  'Связь и шифрование':'phone radio cipher agentTool',
  'Компьютеры и память':'computer memory',
  [deckCategory]:'deck deck.fighter deck.kestrel deckSwitch',
  'Аудио и музыка':'headphones drum amp music guitar miniMag',
  'Брейнданс и виртуальность':'bd vr',
  'Носимые устройства':'smartGlasses smartEars smartLens cyberDude xtraDex',
  'Опции устройств':'glovePart lensPart earsPart bcTacticalPart',
  'Аксессуары для оружия':'modBallKit powerPack batteryBrick',
  'Магазины':'drumMag extended',
  'Прицелы и оптика':'opticRail scope nightSight',
  'Подствольные модули':'subLauncher subShotgun grappleMount',
  'Штыки':'bayonet shockBayonet hypoBayonet',
  'Автоогонь':'pistolAuto slugAuto smgCycle',
  'Переоснащение':'powerRebuild smartRebuild techRebuild',
  'Боеприпасы и калибр':'ammoModule sniperCaliber',
  'Наведение и дальность':'smartLink rangeMod',
  'Глушители':'silencer',
  'Тетивы':'bowString',
  'Походное снаряжение':'rope hygiene bed camping bag',
  'Еда и напитки':'kibble bar ration drinkMaster drinkCartridge smartSticks',
  'Освещение и сигналы':'flare torch glow',
  'Инструменты и ремонт':'grapple tape multitool paint techBag techScanner twoPartCompound masterMechanic',
  'Доступ и ограничители':'picks cuffs ionCuffs authPort',
  'Взрывчатка и управление':'c9 miniC9 c9Switch',
  'Оптика и камеры':'binoculars camera ex1 magViewer',
  'Запись и прослушивание':'recorder laserMic parabolicMic',
  'Слежка и обнаружение':'bugs radar tracker trackerBug',
  'Маскировка':'camoSleeve printGlove ghostsuit nymph makeupKit retinalLens thermalDecoy',
  'Защитная одежда':'cuddleCostume suit respirator brandedSuit',
  'Защита от погоды':'rainLining heatLining coldLining rainUmbrella',
  'Спецснаряжение':'tankCommander husafell faceplate exoOmega zeroTank dragoonSpare',
  'Транспорт':'derbySkates metrocar bicycle skates',
  'Киберкресла и опции':'mercurius spider spiderPart',
  'Дроны':'observer suzumebachi',
  'Игры':'elfTracker roach revolutionGame agentGame mindgames rushUsedGame virtualBBQ',
  'Приставки и автоматы':'rushUsed rushRevolution vricade',
  'Безопасность и сканеры':'alarmBox palmScanner retinaScanner',
  'Сервисы и подписки':'sendMe moreAI inspirer husTool shiningFinger',
  'Мебель и декор':'secondHand containerChic dropOfLuxury smartVanity wallArt creativeCouture friendlyApartment desiredDecor',
  'Хранение и защита':'fireSafe hiddenCompartment kTechSound',
  'Кухня и кофе':'koffPopper koffPops instantCoffee smartOven',
  'Бытовая техника':'pressureTech an73tr'
})
const category=item=>item.street?'Наркотики':item.category||categories.get(item.id)||titles[department(item)]
const cyberTypes=groups({
  'Оружие':'dart vamp snake popupGun popupBlade popupGrenade talon jazzler gasSprayer',
  'Защита':'dazzle damper nose binders popupShield shielding cyberLiver reflexCoProcessor racerBracer optiShield cyberSpine cyberSkull brimstone empCoat reinforced reinforcedEye traumaMatrix intraIce',
  'Сенсоры':'smell touch chemical radiation stress bugAudio audioRadar audioTracker hearing sonar armScanner cyberScannerArm beaconFinger',
  'Оптика и свет':'micro night target tele image sparkleIze strobeLamp',
  'Здоровье':'monitor pain gills contraceptive air stud midnight antibodies medScanner microWaldo autoInjector',
  'Связь и агенты':'comm audioMusic audioCipher signalJammer vox',
  'Интерфейсы':'plugs socket chyron grip dynalarPro translationChip',
  'Нетраннинг':'virtuality armDeck integratedConductor fbcSuit deckUpgrade deckPort megaDisk',
  'Запись и хранение':'bdRecorder dataChip microvideo audioRecorder pocket holster shoulderCam chipCache',
  'Усиление тела':'muscle hydraulics berserkEdge',
  'Передвижение':'grappleHand web skate jump climb zeroG',
  'Кисти и стопы':'hand foot toolHand quickFingers perfectFit transformFoot',
  'Расширения':'mount shoulder face array faceplateMount',
  'Стиль':'lenses watch tattoo hair skinColor thread color plastic real chrome leadNails',
  'Маскировка':'animalChip poserChip deathTrance vicJammer camouflage gemini'
})
function cyberType(item){
  if(item.base!==undefined)return item.skill?['Основы','Оружие']:'Основы'
  if(item.speed)return 'Ускорители'
  if(item.skillChip)return 'Щепки навыков'
  if(item.skill)return 'Оружие'
  if(item.skin)return 'Защита'
  if(item.frame)return 'Усиление тела'
  if(devices[item.id]?.internal)return 'Связь и агенты'
  return cyberTypes.get(item.id)||sections[item.section]
}
// У основы есть ёмкость, она сама не расходует слот. У пары расход указан
// для каждой стороны, а потеря человечности и цена уже включают обе.
export function implantSlots(item){
  if(item.base!==undefined)return
  return item.section==='borg'&&!item.parts?0:item.slots
}
function fitting(item){
  const part=item.parts?.[0]
  if(!part)return
  if(item.parts.length===2)return item.section==='leg'&&item.pair?['pair','cyber']:'pair'
  if(part==='mono')return 'mono'
  if(part.startsWith('eye'))return 'eye'
  if(item.base===undefined&&/^(arm|leg)/.test(part))return item.flesh&&/[LR]$/.test(part)?['flesh','cyber']:'cyber'
}
const classes={lightBlade:'light',blade:'medium',heavyBlade:'heavy',greatBlade:'veryHeavy',
  pistol:'medium',heavyPistol:'heavy',veryHeavyPistol:'veryHeavy',heavySmg:'heavy',mk27:'light'}
const weights={light:'Лёгкое',medium:'Среднее',heavy:'Тяжёлое',veryHeavy:'Очень тяжёлое',unclassified:'Без указанного класса'}
// Класс базовой модели не зависит от числа кубиков урона или калибра конкретной модификации.
const skill=item=>kind(item)==='weapon'&&item.skill
const weight=item=>skill(item)&&(classes[item.id]||classes[item.model]||'unclassified')
const range=item=>skill(item)&&(item.id==='umbrella'?['melee','ranged']:item.caliber?'ranged':'melee')
export function weaponDistance(item){
  if(!skill(item)||!item.caliber||item.referee)return
  const weapon=item.factory?mountedWeapon(item,{factory:item.factory},'factory'):item
  const count=pellets(weapon)?1:rangesFor(weapon,weapon.autoOnly?'auto':'single')?.length
  if(count)return rangeBands[count-1].split('–')[1]+' м'
}
const specialCalibers={grenade:'Граната',net:'Сетка',rock:'Камни',coating:'Состав для катаны',demolition:'Взрывчатка',throwing:'Метательное оружие',needle:'Игольник',city:'Cityhunter',rave:'Рейв-граната',janus:'Janus Hex',
  modBall:'ModBall',molotov:'Коктейль Молотова',liquid:'Воздушка Кочевников',magnetic:'ElectroMag',
  paintball:'Пейнтбол',miniC9:'Мини-заряд C9',c9:'Заряд C9'}
const ammoNames=new Map(market.filter(row=>row.section==='ammo').map(row=>[row.id,row.name]))
const drugTimes=new Map(streetDrugs.map(item=>[item.id,duration(item)]))
const facets={
  department:['Раздел',department,titles],
  cyberType:['Назначение',cyberType],
  loss:['Потеря ЧЕЛ',item=>String(item.loss),item=>'ПЧ '+item.loss],
  slots:['Занимает слотов',item=>implantSlots(item)?.toString(),{0:'Без слота',1:'1 слот',2:'2 слота',3:'3 слота',4:'4 слота'}],
  fitting:['Установка',fitting,{pair:'Парные',eye:'На один глаз',mono:'MonoVision',flesh:'Живая конечность',cyber:'Киберконечность'}],
  kind:['Категория',kind,sections],
  category:['Категория',item=>item.agentApp?'Приложения':category(item)],
  app:['Назначение',category],
  range:['Тип боя',range,{melee:'Ближнее',ranged:'Дальнобойное'}],
  weight:['Тяжесть',weight,weights],
  skill:['Навык',skill],
  distance:['Макс. дальность',weaponDistance],
  zone:['Зона',item=>item.zone,{body:'Тело',head:'Голова',both:'Голова и тело',shield:'Щит'}],
  sp:['ОС брони',item=>item.sp,item=>'ОС '+item.sp],
  hp:['ПЗ щита',item=>item.hp,item=>item.hp+' ПЗ'],
  penalty:['Штраф',item=>item.sp&&(item.penalty?'yes':'no'),{yes:'Со штрафом',no:'Без штрафа'}],
  caliber:['Калибр',item=>item.caliber||item.id,item=>specialCalibers[item.caliber||item.id]||item.label],
  ammo:['Вид боеприпасов',item=>item.ammoType||item.id,item=>ammoNames.get(item.ammoType)||item.name],
  garment:['Предмет одежды',item=>item.label],
  style:['Стиль',item=>item.id,item=>item.name],
  implant:['Для импланта',item=>item.upgradeFor,{gorilla:'Рука Гориллы',mantis:'Клинок Богомола',monowire:'Моноструна'}],
  level:['Уровень',item=>pets[item.id]?.level],
  duration:['Длительность',item=>drugTimes.get(item.id)],
  quality:['Качество',item=>qualities[devices[item.id]?.quality]]
}
const weaponFilters=['range','weight','skill','distance']
const armorFilters=['zone','sp','penalty']
const layout={
  '':['department'],gear:['department'],weapon:weaponFilters,toggle:weaponFilters,exotic:weaponFilters,
  soloWeapon:['kind',...weaponFilters],dlcWeapon:['kind',...weaponFilters],
  head:armorFilters,body:armorFilters,armor:[...armorFilters,'hp'],shield:['hp'],
  apps:['app'],ammo:['caliber','ammo'],clothes:['garment','style'],upgrades:['implant'],street:['category','duration'],pet:['level']
}
function values(id,item){
  const value=facets[id][1](item)
  return !value?[]:Array.isArray(value)?value:[String(value)]
}
const compare=new Intl.Collator('ru',{numeric:true})
export function gearFacets(slot,items){
  if(items.length<2)return []
  const ids=items[0].cyber?[slot?'cyberType':'department','loss','slots','fitting']:
    slot==='devices'&&items.every(item=>item.section==='devices')?['quality']:layout[slot]||['category']
  return ids.flatMap(id=>{
    const [label,,names]=facets[id],options=new Map()
    for(const item of items)for(const value of values(id,item))
      options.set(value,typeof names==='function'?names(item):names?.[value]||value)
    if(options.size<2)return []
    const entries=[...options]
    if(id==='weight')entries.sort(([a],[b])=>Object.keys(weights).indexOf(a)-Object.keys(weights).indexOf(b))
    else entries.sort((a,b)=>compare.compare(a[1],b[1]))
    return [{id,label,options:entries,multiple:weaponFilters.includes(id)}]
  })
}
export function matchesGearFilters(item,filters={}){
  return Object.entries(filters).every(([id,selected])=>{
    if(!selected||!Object.hasOwn(facets,id))return true
    const options=values(id,item)
    if(Array.isArray(selected))return !selected.length||selected.some(value=>options.includes(value))
    return options.includes(selected)
  })
}
export const mountSection=category=>category==='mount'||category==='kit:mount'
export function filterGearRows(h,rows,category,{maxPrice,incompatible,mission,install,backpack,...filters}={}){
  const compatible=mountSection(category)&&!incompatible?compatibleMounts(h):null
  if(!compatible&&!install&&!maxPrice&&!Object.keys(filters).length)return rows
  return rows.flatMap(row=>{
    const choices=[]
    for(const item of row.choices){
      if(maxPrice&&item.price>maxPrice||!matchesGearFilters(item,filters))continue
      if(install==='installed'&&!(mission?h.missions.active?.loans[item.key]:h.kit[item.key]))continue
      if(install==='compatible'&&implantProblem(h,item,mission))continue
      if(!compatible||compatible.has(item.key))choices.push(item)
      // Возврат должен оставаться доступен, даже если оружие уже продано.
      else if(!backpack&&(mission?h.missions.active?.loans[item.key]:h.kit[item.key]))choices.push({...item,returnOnly:true})
    }
    return choices.length?[{...row,choices}]:[]
  })
}
