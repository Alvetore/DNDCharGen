import {weapons} from './cp2020-weapons.js'
import {firearm} from './cp2020-firearms.js'
import {vehicleProfile,vehicleSections} from './cp2020-transport.js'
import {gear,bodyRollResult,livingCosts} from './cp2020-gear.js'
import {customDrug,formulaItem} from './cp2020-formula.js'
import {deckProfile} from './cp2020-decks.js'
import {softwareCards} from './cp2020-software.js'
import {deckMemory,muLabel,readDemons,reconcileDeck} from './cp2020-demons.js'
import {cyberware} from './cp2020-cyber.js'
import {readChip,readSpeed,chipSets} from './cp2020-neural.js'
import {chromebook} from './cp2020-chromebook.js'
import {ukGear} from './cp2020-uk-gear.js'
import {ukTravel} from './cp2020-uk-travel.js'
import {gwGear} from './cp2020-greenwar-guide.js'
import {euGear,euZones,euMonthly,monthlyRate} from './cp2020-europe-gear.js'
import {nwGear} from './cp2020-northwest-gear.js'
import {ncGear} from './cp2020-nightcity-gear.js'

export const zones={head:'Голова',torso:'Торс',rightArm:'Пр. рука',leftArm:'Лев. рука',rightLeg:'Пр. нога',leftLeg:'Лев. нога'}
export const kinds={weapon:'Оружие',armor:'Броня',gear:'Снаряжение',cyber:'Кибернетика'}
export const editions=['Основная книга','Chromebook № 1','Грубое руководство по Великобритании','Зелёная война','Путеводитель по Европе','Северо-Западный проход','Путеводитель по Найт-Сити']
export const catalog=new Map()
for(const [i,rows] of [[...weapons,...gear,...cyberware],chromebook,[...ukGear,...ukTravel],gwGear,euGear,nwGear,ncGear].entries()){
  for(const item of rows)catalog.set(item.id,{...item,edition:editions[i]})
}
// Операция оплачивается один раз за установку (с. 75, 80).
export const surgeries={
  Н:{fee:0,hours:1,damage:'1',dc:10},М:{fee:500,hours:2,damage:'1к6+1',dc:15},
  ЗН:{fee:1500,hours:4,damage:'2к6+1',dc:20},КР:{fee:2500,hours:6,damage:'3к6+1',dc:25}
}
export const maxMoney=999999999
export const maxLoss=99999
const cents=n=>Math.round(n*100)
export const validMoney=n=>Number.isFinite(n)&&n>=0&&n<=maxMoney&&cents(n)/100===n
export const validLoss=n=>Number.isFinite(n)&&n>=0&&n<=maxLoss&&Number.isInteger(n*2)
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
function ensure(ok,message='Некорректная запись снаряжения Cyberpunk 2020.'){
  if(!ok)throw Error(message)
}

export function lossRule(item,level){
  if(item.loss==null)return null
  const factor=item.lossPerLevel?level:1
  const match=/^(-?)(\d+)d6(\/2)?([+-]\d+)?$/.exec(item.loss)
  if(!match)return {count:0,scale:1,base:Number(item.loss)*factor}
  const [,sign,count,half,bonus]=match
  return {count:Number(count)*factor,scale:(sign?-1:1)/(half?2:1),base:Number(bonus||0)*factor}
}
function validRecordedLoss(item,row){
  const rule=lossRule(item,row.level)
  if(!rule)return validLoss(row.loss)
  if(!Number.isFinite(row.loss))return false
  const sum=(row.loss-rule.base)/rule.scale
  return integer(sum,rule.count,rule.count*6)
}

// Личные препараты не добавляются в общий справочник.
export const inventoryItem=row=>row?.id===customDrug?formulaItem(row.formula):catalog.get(row?.id)

// В записи храним выборы игрока и результат сделки.
function selections(item,options,paid){
  const {level,qty,variant,ev,base,rate,mu,region,area,zone,citizen,north,urgent,double}=options
  const row={id:item.id}
  if(item.levels){
    ensure(integer(level,1,item.levels),'Выберите уровень от 1 до '+item.levels+'.')
    row.level=level
  }
  if(item.kind==='gear'){
    const max=item.limit??item.maxQty??9999
    ensure(integer(qty,1,max),'Укажите количество от 1 до '+max+'.')
    row.qty=qty
  }
  if(item.rates){
    ensure(integer(region,0,item.rates.length-1)&&integer(area,0,item.areaRates.length-1),'Выберите регион и местность.')
    Object.assign(row,{region,area})
    if(item.zoned){
      ensure(integer(zone,0,euZones.length-1),'Выберите зону.')
      row.zone=zone
    }
    if(!item.rates[region]){
      ensure(citizen===1,'Бесплатный тариф доступен только гражданину с удостоверением.')
      row.citizen=citizen
    }
  }
  if(item.scandinavian){ensure(integer(north,0,1));row.north=north}
  if(item.visa){ensure(integer(urgent,0,1));row.urgent=urgent}
  if(item.bio){ensure(integer(double,0,1));row.double=double}
  if(item.variants){
    ensure(integer(variant,0,item.variants.length-1),'Выберите вариант.')
    row.variant=variant
  }
  if(Object.hasOwn(options,'bodyRoll')){
    const result=bodyRollResult(item,row.variant,options.bodyRoll)
    ensure(result.available,result.text)
    row.bodyRoll={...options.bodyRoll}
  }
  if(item.kind==='armor'&&item.ev==null){
    ensure(integer(ev,0,99),'Уточните у Рефери ЗУ от 0 до 99.')
    row.ev=ev
  }
  if(item.percent&&paid){
    ensure(validMoney(base)&&base>0,'Укажите исходную стоимость в eb.')
    row.base=base
    if(item.maxPercent){
      ensure(validMoney(rate)&&rate>=item.percent&&rate<=item.maxPercent,'Укажите долю от '+item.percent+' до '+item.maxPercent+'%.')
      row.rate=rate
    }
  }
  if(item.mu===null&&mu!==undefined&&mu!==0){
    ensure(mu===7||mu===10,'Уточните объём у Рефери.')
    row.mu=mu
  }
  return row
}
const boosters=['c-kerenzikov','c-sandevistan']
function checkImplants(rows){
  const ids=new Set()
  const amounts=new Map()
  let frame=false
  for(const {id,qty} of rows){
    if(id===customDrug)continue
    const item=catalog.get(id)
    if(item.limit){
      const count=(amounts.get(id)||0)+qty
      ensure(count<=item.limit,item.name+' · суммарный предел '+item.limit+'.')
      amounts.set(id,count)
    }
    if(item.kind!=='cyber')continue
    if(item.frame){
      ensure(!frame,'Линейная рама уже установлена.')
      frame=true
    }
    if(boosters.includes(id))ensure(!boosters.some(k=>ids.has(k)),'Можно установить только один ускоритель рефлексов.')
    if(item.sp||['c-grafted-muscle','c-neural-processor','c-biomonitor','c-optic-mount'].includes(id))ensure(!ids.has(id),'Этот имплант уже установлен.')
    ids.add(id)
  }
}
// Покрытия сопоставляются с конечностями в порядке установки. Бросок сохраняется и при снятии конечности.
export function implantLosses(rows){
  const limbs=rows.filter(row=>row.id==='c-cyberarm'||row.id==='c-cyberleg')
  let index=0
  return rows.map(row=>row.id==='c-realskinn'?-Math.min(-row.loss,limbs[index++]?.loss||0):row.loss||0)
}
export const totalLoss=rows=>implantLosses(rows).reduce((sum,n)=>sum+n,0)
function pricing(item,row){
  const units=(row.qty||1)*(row.level||1)*(item.variants?.[row.variant][1]||1)
  let fee=cents(surgeries[item.surgery]?.fee??0)
  // Тариф выбирается для всей группы. Процент округляется до цента за один заказ.
  let unit=item.price==null?null:cents(item.price)
  if(item.rates)unit=cents(monthlyRate(item,row))
  if(row.double)unit*=2
  if(item.visa)fee=cents(150+(row.urgent?250:0))
  if(row.north){
    unit=Math.round(unit*1.2)
    fee=Math.round(fee*1.2)
  }
  if(item.bulk&&row.qty>=item.bulk.from)unit=cents(item.bulk.price)
  if(item.percent){
    const charge=Math.round(cents(row.base)*cents(row.rate??item.percent)/10000)
    unit=Math.max(cents(item.minimum||0),charge)
  }
  return {unit,units,fee}
}
function checkPrice(item,unit,recorded=false){
  ensure(integer(unit,0,cents(maxMoney)),'Укажите цену в eb, до двух знаков после запятой.')
  // В старых сохранениях согласованный с Рефери тариф связи мог быть ниже прайса.
  if(recorded&&(item.id==='g-cell-service'||item.id==='g-phone-service'))return
  if(item.minPrice!=null)ensure(unit>=cents(item.minPrice),'Минимальная цена · '+item.minPrice+' eb.')
  if(item.maxPrice!=null)ensure(unit<=cents(item.maxPrice),'Максимальная цена · '+item.maxPrice+' eb.')
}
// Износ принадлежит экземпляру вещи. Неповреждённые зоны не записываются.
function checkWear(item,wear){
  ensure(item?.sp&&wear&&typeof wear==='object'&&!Array.isArray(wear)&&Object.keys(wear).length)
  for(const [zone,n] of Object.entries(wear))ensure(item.zones.includes(zone)&&integer(n,1,item.sp))
}

// Цена и qty относятся к упаковкам, расход и зарядка — к отдельным выстрелам.
export const ammoSize=id=>catalog.get(id)?.ammoSize??0

// На с. 61 категория важнее калибра. Например, MP-2013 относится к лёгким ПП.
const ammoGroups=new Map([
  ['Лёгкие пистолеты','light'],['Лёгкие пистолеты-пулемёты','light'],
  ['Средние пистолеты','medium'],['Средние пистолеты-пулемёты','medium'],
  ['Тяжёлые пистолеты','heavy'],['Тяжёлые пистолеты-пулемёты','heavy'],
  ['Очень тяжёлые пистолеты','very-heavy'],['Штурмовые винтовки','rifle']
])
const otherGroups=new Map([
  ['uk-mp-2013','light'],['cb-mini-gat','light'],
  ['uk-beretta-1010','medium'],['uk-browning','medium'],['uk-mpk-9','medium'],['uk-plas-9','medium'],
  ['cb-laser-niner','medium'],['cb-colt-ao-10','medium'],['cb-goncs-taurus-select','medium'],
  ['cb-beretta-m24','medium'],['cb-beretta-m24-basic','medium'],['cb-militech-10','medium'],
  ['uk-sternmeyer-35','heavy'],['uk-mpk-11','heavy'],['uk-mpk-20','heavy'],['uk-mpk-2020','heavy'],
  ['uk-spitfire','very-heavy'],['uk-spitfire-sas','very-heavy'],
  ['uk-l85a1','rifle'],['cb-fa-15','rifle'],['cb-fa-15-smart','rifle']
])
const specificAmmo=new Map([
  ['w-barrett-arasaka',['w-ammo-cannon']],['w-avante-p1135',['w-needles']],
  ['w-nelspot-wombat',['w-pellets','w-pellets-drug']],['w-tomcat',['w-arrows']],
  ['w-stryker',['w-bolts']],['cb-wrist-racate',['cb-racate-pack']]
])
export function ammoOptions(item){
  const gun=firearm(item)
  if(!gun?.capacity)return []
  const {id,group}=item
  if(group==='Оружие XX века'){
    if(gun.shotgun)return ['w-ammo-cased-shotgun']
    if(item.skill==='rifle'||id==='w-bushmaster'||id==='uk-fn-mag')return ['w-ammo-cased-rifle']
    if(item.ammo.startsWith('9 мм'))return ['w-ammo-cased-medium']
    return []
  }
  const type=gun.shotgun?'shotgun':id.startsWith('w-')?ammoGroups.get(group):otherGroups.get(id)
  if(!type)return [...(specificAmmo.get(id)??[])]
  const options=['w-ammo-'+type,'w-ammo-ap-'+type]
  if(id==='uk-mpk-2020')options.push('uk-mpk-ammo')
  return options
}

function spentUnits(row,size){
  ensure(integer(row.qty,1,9999))
  if(!Object.hasOwn(row,'spent'))return 0
  ensure(integer(row.spent,1,size*row.qty))
  return row.spent
}

// С. 122–123. qty — число покупок, spent — число использованных доз или банок.
export function drugStock(row){
  const drug=inventoryItem(row)?.drug
  ensure(drug,'Выберите препарат из инвентаря.')
  const spent=spentUnits(row,drug.pack)
  return row.qty*drug.pack-spent
}
export function useDrug(inventory,index){
  ensure(Array.isArray(inventory)&&integer(index,0,inventory.length-1),'Выберите препарат из инвентаря.')
  const row=inventory[index]
  ensure(drugStock(row)>0,'Этот запас препарата израсходован.')
  const next=inventory.slice()
  next[index]={...row,spent:(row.spent??0)+1}
  return next
}

// Патроны в магазине зарезервированы до выстрела. Удаление оружия
// или смена типа патронов возвращает остаток без ссылок на позиции инвентаря.
export function ammoStock(rows,id){
  const size=ammoSize(id)
  let total=0,loaded=0,spent=0
  if(size)for(const row of rows){
    if(row.id===id){
      spent+=spentUnits(row,size)
      total+=row.qty*size
    }
    if(row.load?.id===id){
      checkLoad(catalog.get(row.id),row.load)
      loaded+=row.load.count
    }
  }
  return {free:total-loaded-spent,loaded,spent,total}
}
function checkLoad(item,load){
  ensure(load&&typeof load==='object'&&!Array.isArray(load)&&ammoOptions(item).includes(load.id),
    'Эти боеприпасы не подходят для оружия.')
  ensure(integer(load.count,0,firearm(item).capacity),'Проверьте количество патронов в магазине.')
}
export function loadAmmo(h,index,id,count){
  const rows=h.inventory
  ensure(integer(index,0,rows.length-1))
  const row=rows[index],item=catalog.get(row.id)
  ensure(firearm(item),'Выберите стрелковое оружие.')
  if(id===''&&count===0){
    delete row.load
    return
  }
  const load={id,count}
  checkLoad(item,load)
  const existing=row.load?.id===id?row.load.count:0
  ensure(count<=ammoStock(rows,id).free+existing,'Недостаточно свободных боеприпасов.')
  row.load=load
}
export function spendAmmo(h,index,count){
  const rows=h.inventory
  ensure(integer(index,0,rows.length-1)&&Number.isSafeInteger(count)&&count>0)
  const row=rows[index],item=catalog.get(row.id)
  ensure(firearm(item),'Выберите стрелковое оружие.')
  if(!Object.hasOwn(row,'load'))return
  checkLoad(item,row.load)
  const {id,count:loaded}=row.load
  ensure(count<=loaded,'В магазине недостаточно боеприпасов.')
  ensure(ammoStock(rows,id).free>=0,'Проверьте запас боеприпасов.')
  // Сначала расходуем более ранние покупки, сохраняя исходные qty и paid.
  let left=count
  for(const pack of rows){
    if(pack.id!==id)continue
    const spent=pack.spent??0
    const used=Math.min(left,pack.qty*ammoSize(id)-spent)
    pack.spent=spent+used
    left-=used
    if(!left)break
  }
  row.load={id,count:loaded-count}
}

// Повреждения принадлежат конкретной машине. Для неизвестной прочности сохраняем
// исходное значение Рефери вместе с остатком. Исправные узлы не записываем.
function readStructure(item,qty,raw){
  ensure(qty===1&&raw&&typeof raw==='object'&&!Array.isArray(raw)&&Object.keys(raw).length)
  const sections=vehicleSections(vehicleProfile(item)),structure={}
  for(const [id,value] of Object.entries(raw)){
    const section=sections.find(part=>part.id===id)
    ensure(section&&value&&typeof value==='object'&&!Array.isArray(value)&&Object.keys(value).length===2)
    const {max,left}=value
    ensure(integer(max,1,9999)&&(section.sdp===null||section.sdp===max)&&integer(left,0,max-1))
    structure[id]={max,left}
  }
  return structure
}

// Потеря SDP уже после защиты. null означает согласованный полный ремонт узла.
export function changeStructure(h,index,id,max,loss){
  ensure(h.system==='cp2020'&&integer(index,0,h.inventory.length-1))
  const row=h.inventory[index],item=catalog.get(row.id)
  const part=vehicleSections(vehicleProfile(item)).find(section=>section.id===id)
  ensure(part&&row.qty===1,'Для учёта нужна одна машина в записи.')
  const structure=Object.hasOwn(row,'structure')?readStructure(item,row.qty,row.structure):{}
  const current=structure[id]
  ensure(integer(max,1,9999)&&(part.sdp??current?.max??max)===max,'Проверьте исходную прочность.')
  const copy={...row,structure}
  if(loss===null){
    ensure(current,'Узел уже исправен.')
    delete copy.structure[id]
    if(!Object.keys(copy.structure).length)delete copy.structure
  }else{
    ensure(integer(loss,1,999999),'Проверьте урон по SDP.')
    const left=Math.max(0,(current?.left??max)-loss)
    copy.structure[id]={max,left}
  }
  return h.inventory.map((entry,i)=>i===index?copy:entry)
}

// Одна установка на модель программы. Если у копий разные объёмы,
// выбираем самую компактную копию с указанным объёмом.
export function programStock(rows,custom){
  const stock=new Map()
  for(const row of rows){
    const item=catalog.get(row.id)
    if(item?.group!=='Программы')continue
    const mu=item.mu??row.mu??null
    if(!stock.has(row.id)||mu!==null&&mu<(stock.get(row.id)??Infinity))stock.set(row.id,mu)
  }
  if(custom)for(const [id,p] of custom)stock.set(id,p.mu)
  return stock
}

// Стандартные улучшения со с. 134. Особые модели могут иметь больше 20 MU изначально.
function deckPrice(base,deck){
  return (deck.mu-base.mu)*500+(deck.speed-base.speed)*2000+(deck.wall-base.wall)*1000
}
function checkDeck(row,deck,stock,custom){
  const base=deckProfile(catalog.get(row.id))
  ensure(base&&(row.qty??1)===1,'Нужна одна кибердека в строке инвентаря.')
  ensure(deck&&typeof deck==='object'&&!Array.isArray(deck))
  const nested=Object.hasOwn(deck,'demons')
  ensure(Object.keys(deck).length===(nested?6:5))
  const {active,mu,speed,wall,programs}=deck
  ensure(typeof active==='boolean'&&(mu===base.mu||base.mu===10&&mu===20)&&
    integer(speed,base.speed,5)&&integer(wall,base.wall,10),'Проверьте параметры кибердеки.')
  ensure(Array.isArray(programs)&&programs.length<=stock.size&&new Set(programs).size===programs.length)
  for(const id of programs)ensure(stock.get(id)>0,'Для загрузки нужна программа с известным объёмом MU.')
  const result={active,mu,speed,wall,programs:[...programs]}
  if(nested){
    const demons=readDemons(deck.demons,programs,stock,custom)
    if(Object.keys(demons).length)result.demons=demons
  }
  const used=deckMemory(result,stock)
  ensure(used<=mu,'Недостаточно памяти · '+muLabel(used)+' / '+mu+' MU.')
  return result
}
export function deckChange(h,index,options){
  ensure(h.system==='cp2020'&&h.role==='netrunner'&&integer(index,0,h.inventory.length-1),'Выберите деку Нетраннера.')
  const row=h.inventory[index]
  const custom=softwareCards(h.software)
  const deck=checkDeck(row,options,programStock(h.inventory,custom),custom)
  const current=row.deck??deckProfile(catalog.get(row.id))
  ensure(deck.mu>=current.mu&&deck.speed>=current.speed&&deck.wall>=current.wall,'Установленные улучшения сохраняются.')
  const cost=deckPrice(current,deck)
  const money=(cents(h.money)-cents(cost))/100
  ensure(validMoney(money),'Не хватает наличных. Стоимость улучшений · '+cost+' eb.')
  const inventory=h.inventory.map((other,i)=>{
    if(i===index)return {...row,deck}
    if(deck.active&&other.deck?.active)return {...other,deck:{...other.deck,active:false}}
    return other
  })
  return {cost,changes:{inventory,money}}
}
export const refund=row=>row.paid+(row.deck?deckPrice(deckProfile(catalog.get(row.id)),row.deck):0)

export function readInventory(rows,custom){
  ensure(Array.isArray(rows)&&rows.length<=500)
  const list=rows.map(saved=>{
    ensure(saved&&typeof saved==='object'&&!Array.isArray(saved))
    const item=inventoryItem(saved)
    ensure(item&&validMoney(saved.paid))
    const row=selections(item,saved,saved.paid>0)
    if(item.id===customDrug){
      ensure(Object.keys(saved).every(key=>['id','qty','paid','formula','spent'].includes(key)))
      row.formula=structuredClone(saved.formula)
    }else ensure(!Object.hasOwn(saved,'formula'))
    row.paid=saved.paid
    if(row.paid){
      const {unit,units,fee}=pricing(item,row)
      const actual=(cents(row.paid)-fee)/units
      checkPrice(item,actual,true)
      ensure(unit===null||actual===unit)
    }
    if(item.kind==='cyber'){
      ensure(validRecordedLoss(item,saved))
      row.loss=saved.loss
    }
    if(item.kind==='armor'){
      ensure(typeof saved.worn==='boolean')
      row.worn=saved.worn
    }
    if(Object.hasOwn(saved,'wear')){
      checkWear(item,saved.wear)
      row.wear={...saved.wear}
    }
    if(Object.hasOwn(saved,'spent'))row.spent=spentUnits(saved,item.drug?.pack??ammoSize(row.id))
    if(Object.hasOwn(saved,'chip'))row.chip=readChip(item,row.level,saved.chip)
    if(Object.hasOwn(saved,'sandevistan'))row.sandevistan=readSpeed(item,saved.sandevistan)
    if(Object.hasOwn(saved,'structure'))row.structure=readStructure(item,row.qty,saved.structure)
    if(Object.hasOwn(saved,'load')){
      checkLoad(item,saved.load)
      row.load={id:saved.load.id,count:saved.load.count}
    }
    if(Object.hasOwn(saved,'jammed')){
      const gun=firearm(item)
      ensure(saved.jammed===true&&(gun?.auto||gun?.burst))
      row.jammed=true
    }
    return row
  })
  const stock=programStock(list,custom)
  rows.forEach((saved,i)=>{
    if(Object.hasOwn(saved,'deck'))list[i].deck=checkDeck(list[i],saved.deck,stock,custom)
  })
  ensure(list.filter(row=>row.deck?.active).length<=1,'Выберите только одну активную кибердеку.')
  const loaded=new Set(list.filter(row=>row.load).map(row=>row.load.id))
  for(const id of loaded)ensure(ammoStock(list,id).free>=0,'Патронов в магазинах больше, чем в запасе.')
  checkImplants(list)
  chipSets(list,catalog)
  armorProfile(list)
  return list
}

export function quote(h,id,options={}){
  const item=inventoryItem({id,formula:options.formula})
  ensure(item,'Предмет не найден.')
  ensure(h.inventory.length<500,'В инвентаре уже 500 записей.')
  const row=selections(item,{level:1,qty:1,variant:0,region:0,area:0,zone:0,north:0,urgent:0,double:0,...options},!options.free)
  if(id===customDrug){
    ensure(h.system==='cp2020','Нужен персонаж Cyberpunk 2020.')
    row.formula=structuredClone(options.formula)
  }
  row.paid=0
  if(!options.free){
    const {unit,units,fee}=pricing(item,row)
    const cost=unit??(validMoney(options.price)?cents(options.price):NaN)
    checkPrice(item,cost)
    // Состояние в Банке Тел может делить цену пополам. Итог округляем до цента.
    row.paid=(Math.round(cost*units)+fee)/100
    ensure(validMoney(row.paid),'Сумма превышает лимит кошелька.')
  }
  if(item.kind==='armor')row.worn=false
  let rule=null
  if(item.kind==='cyber'){
    rule=lossRule(item,row.level)
    if(!rule){
      ensure(validLoss(options.loss),'Уточните у Рефери потерю Человечности с шагом 0,5.')
      row.loss=options.loss
    }
  }
  if(item.kind==='cyber'||item.limit){
    const next=[...h.inventory,row]
    checkImplants(next)
    if(item.sp)armorProfile(next)
  }
  return {row,rule,balance:(cents(h.money)-cents(row.paid))/100}
}
export function acquire(h,id,options,roll){
  const {row,rule,balance}=quote(h,id,options)
  ensure(balance>=0,'Недостаточно наличных.')
  if(rule){
    let loss=rule.base
    for(let i=0;i<rule.count;i++){
      const face=roll?.(6)
      ensure(integer(face,1,6),'Нужен результат 1к6.')
      loss+=face*rule.scale
    }
    row.loss=loss
  }
  h.inventory.push(row)
  h.money=balance
  return row
}

// В обоих прайсах до проверки последней строки герой не меняется.
function expenseBill(h,orders){
  ensure(orders.length>0,'Выберите статьи расходов.')
  ensure(h.inventory.length+orders.length<=500,'Недостаточно места в инвентаре.')
  const rows=orders.map(({id,options})=>quote(h,id,{...options,free:false}).row)
  const total=rows.reduce((sum,row)=>sum+cents(row.paid),0)
  return {rows,paid:total/100,balance:(cents(h.money)-total)/100}
}
function payExpenses(h,bill){
  ensure(bill.balance>=0,'Недостаточно наличных.')
  h.inventory.push(...bill.rows)
  h.money=bill.balance
  return bill
}
export function monthlyBill(h,ids,options){
  const selected=euMonthly.filter(item=>ids.includes(item.id))
  ensure(selected.length===ids.length,'Проверьте статьи расходов.')
  return expenseBill(h,selected.map(({id})=>({id,options})))
}
export function payMonthlyBill(h,ids,options){
  return payExpenses(h,monthlyBill(h,ids,options))
}
export function livingBill(h,lines){
  ensure(h?.system==='cp2020'&&validMoney(h.money)&&Array.isArray(h.inventory),'Проверьте наличные и снаряжение героя Cyberpunk 2020.')
  const remaining=new Set(livingCosts.map(item=>item.id))
  ensure(Array.isArray(lines)&&lines.length<=remaining.size,'Проверьте статьи расходов.')
  return expenseBill(h,Array.from(lines,line=>{
    ensure(line&&remaining.delete(line.id),'Проверьте статьи расходов.')
    const {id,qty,variant,price}=line
    return {id,options:{qty,variant,price}}
  }))
}
export function payLivingBill(h,lines){
  return payExpenses(h,livingBill(h,lines))
}
export function removeItem(h,index,undo=false){
  ensure(integer(index,0,h.inventory.length-1))
  const row=h.inventory[index]
  if(row.id==='cb-chip-compression'||row.id==='cb-chip-neural-feedback')
    chipSets(h.inventory.filter((_,i)=>i!==index),catalog)
  const size=ammoSize(row.id)
  ensure(!undo||!row.spent,size?'Нельзя вернуть деньги за уже использованные боеприпасы.':'Нельзя вернуть деньги за использованный препарат.')
  if(size){
    ensure(ammoStock(h.inventory,row.id).free>=size*row.qty-(row.spent??0),
      'Часть патронов заряжена. Сначала разрядите оружие.')
  }
  if(undo){
    const money=(cents(h.money)+cents(refund(row)))/100
    ensure(validMoney(money),'Возврат превышает лимит кошелька.')
    h.money=money
  }else if(row.loss>0){
    // Демонтаж сам по себе не восстанавливает Человечность. Терапия учитывается вручную.
    const retained=totalLoss(h.inventory)-totalLoss(h.inventory.filter((_,i)=>i!==index))
    ensure(validLoss(h.loss+retained),'Превышен лимит ручных потерь Человечности.')
    h.loss+=retained
  }
  h.inventory.splice(index,1)
  if(catalog.get(row.id)?.group==='Программы'){
    const stock=programStock(h.inventory,softwareCards(h.software))
    for(const {deck} of h.inventory)if(deck)reconcileDeck(deck,row.id,stock)
  }
}

// Проекты принадлежат конкретному герою. При удалении снимаются только их установки.
export function discardProject(h,id){
  ensure(h.system==='cp2020'&&h.role==='netrunner'&&h.software.some(p=>p.id===id),'Выберите свой проект.')
  const software=h.software.filter(p=>p.id!==id)
  const stock=programStock(h.inventory,softwareCards(software))
  const inventory=h.inventory.map(row=>{
    if(!row.deck)return row
    const deck=structuredClone(row.deck)
    reconcileDeck(deck,id,stock)
    return {...row,deck}
  })
  return {software,inventory}
}

// С. 101–102. Импланты под одеждой, последняя надетая вещь снаружи.
export function layeredSP(a,b){
  if(!a||!b)return a||b
  const diff=Math.abs(a-b)
  return Math.max(a,b)+(diff<=4?5:diff<=8?4:diff<=14?3:diff<=20?2:diff<=26?1:0)
}
function activeArmor(row){
  const item=catalog.get(row.id)
  return item?.sp&&(row.worn||item.kind==='cyber'||item.bio)?item:null
}
export function armorLayers(rows){
  const layers=Object.fromEntries(Object.keys(zones).map(k=>[k,[]]))
  for(const row of rows){
    const item=activeArmor(row)
    if(!item)continue
    for(const k of item.zones){
      const parts=layers[k]
      ensure(parts.length<3,zones[k]+' · максимум три слоя брони.')
      ensure(!item.hard||!parts.some(p=>p.item.hard),zones[k]+' · допускается один жёсткий слой.')
      parts.push({row,item,sp:item.sp-(row.wear?.[k]??0)})
    }
  }
  const inside=['eu-bio-skin','c-subdermal-armor','c-skinweave','c-torso-plating']
  const priority=item=>item.kind==='cyber'||item.bio?inside.indexOf(item.id):inside.length
  for(const parts of Object.values(layers))parts.sort((a,b)=>priority(a.item)-priority(b.item))
  return layers
}
export function armorProfile(rows){
  const sp={}
  let ev=0,penalty=0
  for(const [k,parts] of Object.entries(armorLayers(rows))){
    sp[k]=parts.reduce((sum,part)=>layeredSP(sum,part.sp),0)
    penalty=Math.max(penalty,parts.filter(p=>!p.item.freeLayer).length-1)
  }
  // Даже пробитая броня занимает слой. ЗУ вещи считается один раз за все зоны.
  for(const row of rows){
    const item=activeArmor(row)
    if(item)ev+=item.ev??row.ev
  }
  return {sp,ev:ev+penalty,penalty}
}
export function repairArmor(h,index){
  ensure(integer(index,0,h.inventory.length-1))
  const row=h.inventory[index]
  ensure(row&&Object.hasOwn(row,'wear'),'У этой вещи нет износа.')
  checkWear(catalog.get(row.id),row.wear)
  delete row.wear
}
export function toggleArmor(h,index){
  ensure(integer(index,0,h.inventory.length-1))
  const row=h.inventory[index]
  ensure(row&&catalog.get(row.id)?.kind==='armor')
  if(row.worn){row.worn=false;return}
  const next=h.inventory.slice()
  next.splice(index,1)
  next.push({...row,worn:true})
  armorProfile(next)
  h.inventory=next
}
