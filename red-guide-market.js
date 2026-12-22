import {market,marketBooks as books,sections as departments} from './red-market.js'
import {itemDescription,implantEffect,implantRequirement} from './red-descriptions.js'
import {info} from './red-gear-views.js'
import {rangeBands,rangesFor,shotCost,autoLimit,permitsSuppression,pellets,aimZones} from './red-ammo.js'
import {mountedWeapon} from './red-mounts.js'
import {skills} from './red-skills.js'
import {bicycleSpeed} from './red-accessories.js'
import {decks} from './red-net-market.js'
import {devices} from './red-agents.js'
import {interfacePages} from './red-lore-interface.js'

const weapons=new Set(['weapon','soloWeapon','dlcWeapon','toggle','mount','ammo','exotic'])
const money=n=>n.toLocaleString('ru-RU')+' eb'
const unique=values=>[...new Set(values.filter(Boolean))]
const locationsTitle='Расположение киберглаз'
const stats=Object.fromEntries(skills)
const corePages={
  weapon:'346–348',mount:'349–350',ammo:'351–353',exotic:'353–356',armor:'356–357',
  gear:'358–361',clothes:'362',street:'363–364',fashion:'364',neural:'365',chip:'365',
  eye:'366',audio:'366–367',internal:'367–368',external:'368',arm:'369–370',leg:'370',limb:'371',borg:'371'
}
const specificPages={paintball:'355',deck:'371–372',pumpCharge:'359',trackerBug:'360, 367',airTank:'368',glovePart:'353, 369–371'}
function sourcesFor(item){
  if(!item.sources)return {core:specificPages[item.id]||corePages[item.section]}
  // These core cards include options from Interface v2.0 in addition to the base item.
  if(item.sources.interface&&!item.sources.black){
    if(item.id==='skillChip')return {interface:'66–73'}
    if(item.id==='glovePart')return {interface:interfacePages['red/11/'+item.option]}
    if(item.section==='eye'&&item.parts?.includes('mono'))return {interface:interfacePages['red/11/monoVision']}
  }
  return item.sources
}

// Разные варианты одного товара иногда имеют принципиально разные эффекты.
// Общая часть видна уже в списке, а особенности конкретного варианта — в статье.
const introduction={
  rangeMod:'Меняет таблицу сложности одиночных выстрелов для выбранного типа оружия. Слота не требует. Сверьте новое значение СЛ с расстоянием до цели.',
  basic:'Выберите калибр оружия. Обычные пули и жаканы наносят его штатный урон. У дроби и стрел свои правила.',
  cityAmmo:'Патроны для Nova Model 757 Cityhunter. Умный вариант требует прицельного модуля.',
  magnetic:'Боеприпасы для SlamDance ElectroMag. Перед каждой атакой выбирайте жакан или дробь.',
  sprayLoad:'Один заряд расходуется за одно распыление из Воздушки Кочевников. Состав определяет действие на броню и цель.',
  modRound:'Заряд для ModBall. Эффект при попадании, цена изготовления и сложность зависят от наполнителя.',
  paintball:'Краска отмечает цель, кислота повреждает броню в зоне попадания. Оба варианта не наносят урона по ПЗ.',
  deck:'Для нетраннинга нужны нейролинк и интерфейсный разъём. Качество кибердеки определяет число общих слотов для программ и оборудования.',
  glovePart:'Опции занимают место в перчатке. Эффекты доступны, пока она надета. Установка в перчатку не снижает Человечность.',
  lensPart:'В каждую умную линзу можно установить одну непарную опцию кибероптики. Установка не снижает Человечность.',
  earsPart:'Умные уши вмещают два слота опций кибераудио без потери Человечности.',
  spiderPart:'Четыре слота кресла Spider общие для опций рук и ног. Они действуют, пока вы в кресле, и не снижают Человечность.'
}
const links={
  bcAirRider:['red/11/racerBracer','red/5/head.8'],racerBracer:['red/10/bcAirRider','red/5/head.8'],
  bcTactical:['red/10/bcTacticalPart','red/10/smartGlasses'],bcTacticalPart:['red/10/bcTactical'],
  bcLotos:['red/10/deck','red/13/access'],bcDoberman:['red/10/bcScent','red/10/agent'],bcScent:['red/10/bcDoberman'],
  bcSonic:['red/10/bcTyphoid'],bcTyphoid:['red/10/bcSonic'],bcCase:['red/10/bcChipVault'],
  deck:['red/13/access','red/13/combat','red/11/plugs','red/11/deckPort'],
  'deck.fighter':['red/13/combat','red/13/program-armor'],
  'deck.kestrel':['red/13/combat','red/13/program-speed'],
  deckPort:['red/11/neuroport','red/10/deck','red/12/connect'],
  neuroport:['red/12/port','red/12/connect','red/11/deckPort','red/11/intraIce'],
  megaDisk:['red/11/neuroport','red/11/deckPort'],intraIce:['red/11/neuroport','red/12/gates'],
  bicycle:['red/4/Атлетика','red/4/Основы техники'],metrocar:['red/14/fleet','red/14/combat'],
  glovePart:['red/9/glove','red/10/cyberDude','red/10/xtraDex'],
  lensPart:['red/10/smartLens'],earsPart:['red/10/smartEars'],spiderPart:['red/10/spider'],
  agent:['red/3/Агент и САИИ','red/3/Проверки Агента'],
  internalAgent:['red/3/Агент и САИИ','red/11/chyron'],
  armDeck:['red/10/deck','red/13/access'],integratedConductor:['red/11/fbc','red/13/access'],
  scanner:['red/4/Первая помощь','red/4/Парамедицина'],medScanner:['red/4/Первая помощь','red/4/Парамедицина'],
  medicalBag:['red/5/Стабилизация','red/0/medtech'],techBag:['red/0/tech','red/7/Обслуживание и поломки'],
  cryo:['red/0/medtech','red/5/Стабилизация'],pump:['red/0/medtech','red/5/Смертельное ранение'],
  smartLens:['red/10/lensPart'],smartEars:['red/10/earsPart'],spider:['red/10/spiderPart'],
  cyberDude:['red/10/glovePart'],xtraDex:['red/10/glovePart'],glove:['red/10/glovePart'],
  multiHypo:['red/6/Мультигипо и боевая химия','red/5/Зависимости'],agentTool:['red/3/Проверки Агента'],
  masterMechanic:['red/0/tech'],ex1:['red/0/media'],elfTracker:['red/7/Elflines Online'],
  plugs:['red/13/access','red/6/Силовая броня ACPA'],airhypo:['red/0/medtech','red/5/Зависимости'],
  picks:['red/4/Взлом замков'],guitar:['red/4/Игра на инструменте'],camera:['red/4/Фотография/видео'],
  binoculars:['red/4/Восприятие'],grapple:['red/4/Атлетика'],cuffs:['red/4/Драка'],
  plastic:['red/11/arm','red/11/leg'],real:['red/11/arm','red/11/leg'],chrome:['red/11/arm','red/11/leg'],
  grip:['red/11/link','red/9/smartLink'],smartLink:['red/11/plugs','red/11/grip'],
  smart:['red/11/target'],skillChip:['red/5/Проверка навыка'],pumpCharge:['red/10/pump'],
  trackerBug:['red/10/tracker'],airTank:['red/11/air']
}
function relatedItems(item){
  const {id,section}=item
  const related=[...(links[id]||[])]
  if(section==='ammo'||section==='soloWeapon'&&!item.skill&&!item.mount)related.push('red/5/Дистанция и Уклонение','red/5/Броня')
  if(section==='clothes'||section==='fashion')related.push('red/1/Идеал · экипировка','red/4/Гардероб и стиль')
  if(section==='furniture'||section==='pet')related.push('red/1/Образ жизни и жильё')
  if(section==='apps'||devices[id]?.price)related.push('red/3/'+item.name)
  if(item.mount)related.push('red/5/Приспособления')
  if(section==='armor'||item.skin)related.push('red/5/Броня')
  if(section==='street')related.push('red/4/Сопротивление пыткам/наркотикам','red/5/Зависимости')
  if(item.upgradeFor)related.push('red/11/'+item.upgradeFor)
  if(item.chromeTarget)for(const row of market)if(row.choices[0].upgradeFor===id)related.push('red/10/'+row.id)
  if(item.fbcOnly)related.push('red/11/fbc')
  if(item.cyber&&item.base===undefined){
    if(section==='eye')related.push('red/11/eye','red/11/monoVision')
    if(section==='chip')related.push('red/11/socket')
    if(section==='audio')related.push('red/11/audio')
    if(section==='neural'&&!['deckPort','megaDisk','intraIce'].includes(id))related.push('red/11/link')
    if(section==='finger')related.push('red/11/modularHand','red/11/enthusiastHand')
    if(section==='arm'||section==='leg')related.push('red/11/'+section)
  }
  if(item.loss)related.push('red/5/Терапия человечности')
  return related
}

function attack(item,fields,related){
  // Применяем штатные модули так же, как при выборе оружия на листе.
  const weapon=item.factory?mountedWeapon(item,{factory:item.factory},'factory'):item
  const {skill,caliber,id}=weapon
  const check=name=>stats[name]+' + '+name+' + 1к10'
  fields['Проверка']=weapon.referee?skill+' · выстрел без проверки':check(skill)
  related.push('red/4/'+skill)
  if(weapon.referee)return ''
  if(!caliber){
    related.push('red/4/Уклонение')
    return 'Чтобы попасть, превысьте результат проверки Уклонения цели. При равенстве защищающийся выигрывает.'
  }
  const columns=[]
  const auto=rangesFor(weapon,'auto')
  const shot=pellets(weapon)
  if(!weapon.autoOnly){
    const label=weapon.thrown?'Бросок':id==='projectileSystem'?'Граната':caliber==='slug'?'Жакан':shot?'По площади':'Выстрел'
    columns.push([label,shot?[13]:rangesFor(weapon)])
    if(id==='projectileSystem'||weapon.rocketMode)columns.push(['Ракета',rangesFor(weapon,'single',{caliber:'rocket'})])
    if(caliber==='slug'&&!weapon.slugOnly&&(weapon.model||id)==='shotgun')fields['Дробь']='0–6 м · СЛ 13 · атака по площади'
  }
  if(auto){
    columns.push(['Автоогонь',auto])
    const cost=weapon.disposable?'весь магазин':shotCost(weapon,'auto')+' патр.'
    fields['Автоогонь']=[!weapon.autoOnly&&check('Автоогонь'),cost,'2к6 × превышение СЛ (до ×'+autoLimit(weapon)+')',
      permitsSuppression(weapon)&&'доступно подавление'].filter(Boolean).join(' · ')
    related.push('red/4/Автоогонь','red/5/Автоогонь')
  }
  related.push('red/5/Дистанция и Уклонение')
  if(aimZones(weapon).length)related.push('red/5/Прицельный выстрел')
  const rows=[['Дистанция',...columns.map(([label])=>label+' · СЛ')]]
  for(let i=0;i<rangeBands.length;i++){
    const values=columns.map(([,dcs])=>dcs[i]??'—')
    if(values.some(value=>value!=='—'))rows.push([rangeBands[i]+' м',...values])
  }
  return 'Для попадания превысьте СЛ на дистанции до цели.\n'+rows.map(row=>row.join('\t')).join('\n')
}

function variants(choices,prices,facts,descriptions,optic){
  // Названия остаются в тексте и индексе поиска, общие данные не повторяются
  // для каждой из 21 пары глаз или четырёх вариантов одной перчатки.
  const groups=new Map()
  for(const item of choices){
    const details=[prices.length>1&&money(item.price),facts.length>1&&info(item)]
    if(item.id==='deck')details.push('Слотов '+decks[item.key].slots)
    else if(optic)details.push(implantRequirement(item))
    else if(descriptions.length>1)details.push(itemDescription(item))
    if(item.skill&&(item.option||item.partId))details.push(item.skill)
    const key=details.filter(Boolean).join(' · ')
    if(!groups.has(key))groups.set(key,[])
    groups.get(key).push(item.label)
  }
  if(optic){
    const lines=['Установка\tУсловия и параметры']
    for(const [details,labels] of groups)lines.push((labels.length>1?'Киберглаза':labels[0])+'\t'+details)
    lines.push(locationsTitle,...choices.filter(item=>!item.parts.includes('mono')).map(item=>'• '+item.label))
    return lines.join('\n')
  }
  if(choices[0].option||choices[0].partId||choices[0].id==='rangeMod'){
    const lines=[choices[0].id==='rangeMod'?'Оружие и модификация\tСложность по дистанции':'Опция\tСтоимость и свойства']
    for(const [details,labels] of groups)lines.push(labels.join(', ')+'\t'+details)
    return lines.join('\n')
  }
  const lines=['Варианты']
  for(const [details,labels] of groups){
    if(labels.length===1)lines.push('• '+[labels[0],details].filter(Boolean).join(' · '))
    else if(!details)lines.push(...labels.map(label=>'• '+label))
    else lines.push(details,labels.join(', '))
  }
  return lines.join('\n')
}

export function equipment(row){
  const {choices,id,section,name}=row,first=choices[0]
  const type=first.cyber?11:weapons.has(section)?9:10
  const group=first.upgradeFor?'Улучшения киберимплантов':departments[section]
  const prices=[...new Set(choices.map(item=>item.price))]
  const fields={'Цена':prices.length===1?money(prices[0]):money(Math.min(...prices))+' – '+money(Math.max(...prices))}
  if(first.stand)fields['Стенд']=first.stand
  const refs=choices.flatMap(item=>Object.entries(sourcesFor(item)))
  const volumes=unique(refs.map(([k])=>k))
  const source=volumes.map(k=>books[k])
  const sources=volumes.map(k=>books[k]+' · стр. '+unique(refs.filter(([book])=>book===k).map(([,page])=>page)).join(', '))
  const facts=unique(choices.map(item=>info(item)))
  const descriptions=unique(choices.map(itemDescription))
  const optic=section==='eye'&&first.base===undefined
  const brief=optic?implantEffect(first):introduction[id]||descriptions[0]
  const related=relatedItems(first)
  const lines=[]
  if(first.skill)lines.push(attack(first,fields,related))
  if(first.modes){
    lines.push('Другие режимы\nРежим\tНавык\tУрон\tСКОР\tМагазин')
    for(const mode of Object.values(first.modes)){
      lines.push([mode.name,mode.skill,mode.dice?mode.dice+'к6':'—',mode.rof||'—',mode.shared?'Общий':mode.mag||'—'].join('\t'))
      related.push('red/4/'+mode.skill)
    }
  }
  if(facts.length===1)fields['Параметры']=facts[0]
  if(id==='neuroport')lines.push('При создании героя 2070-х стартовый Нейропорт бесплатен, без ПЧ и снижения предела терапии. При поздней установке действуют обычная цена и ПЧ.')
  if(id==='bicycle'){
    lines.push('ТЕЛО\tСкорость на велосипеде')
    for(const [range,body] of [['1–3',3],['4–6',4],['7',7],['8–10',8],['11+',11]])lines.push(range+'\t'+bicycleSpeed(body))
  }
  if(choices.length>1)lines.push(variants(choices,prices,facts,descriptions,optic))
  else if(first.label)fields['Вариант']=first.label
  return {type,name,alias:first.alias,detail:group,brief,fields,group,full:lines.filter(Boolean).join('\n'),related:unique(related),
    foldHeading:optic&&choices.length>2?locationsTitle:undefined,source,publication:sources.join(' / ')}
}
