import {items,kitItem,locations,sections,equippedBody} from './red-market.js'
import {bodies} from './red-fbc-data.js'
import {netLimit} from './red-role-tables.js'
import {chromeProblem} from './red-edgerunner-cyber.js'
import {activeAcpa,acpaProblem,hitAcpa} from './red-acpa.js'
import {netProblem} from './red-net-data.js'
import {returnAmmo} from './red-ammo.js'
import {returnMount} from './red-mounts.js'
import {returnDose,validateInjector} from './red-street.js'
import {syncTherapy} from './red-therapy.js'
import {syncPetPurchase} from './red-pets.js'
import {syncVehicle} from './red-fleet.js'
import {syncBlackItem,usedBlackItem} from './red-black-gear.js'
import {agentInfo,assignApp} from './red-agents.js'
import {chairs,validateAccessories} from './red-accessories.js'
import {armCount,freePlugs,gloveSlots,hasGlove,isGlove} from './red-exotics.js'
import {techSkills} from './red-abilities.js'
import {traumaEffects,mortalHit,syncTrauma} from './red-trauma.js'

export const zones={body:'Тело',head:'Голова',shield:'Щит'}
export const maxMoney=999999999
export const emptyWear=()=>({body:0,head:0,skinBody:0,skinHead:0,shield:0,plateHead:0,plateBody:0})
const skinKey=zone=>zone==='head'?'skinHead':'skinBody'
const plateKey=zone=>zone==='head'?'plateHead':'plateBody'
export const implantCapacity=(h,item,part=item.parts?.[0]||item.section)=>
  item.base*(h.fbc?2:1)+(item.base&&h.techSlots?.[part]===item.key?1:0)

// «Модификация», стр. 148. Оплаченный проект может выполнить и другой Техник.
// Каждая основа занимает одну зону. У парных ног независимые наборы опций.
export function toggleTechSlot(h,part){
  const {slotBases,used,capacity}=equipment(h)
  if(!Object.hasOwn(slotBases,part))return 'Нужен основной киберимплант со слотами для опций.'
  const techSlots={...h.techSlots}
  if(techSlots[part]){
    if(used[part]>=capacity[part])return 'Сначала освободите дополнительный слот.'
    delete techSlots[part]
  }else techSlots[part]=slotBases[part]
  h.techSlots=techSlots
  return ''
}

// Личные экземпляры включают покупки и вещи, взятые из рюкзака.
function personalCount(h,key){
  if(key==='neuroport'&&h.edge?.freePort)return 0
  const builtIn=h.fbc?bodies[h.fbc.model].kit[key]||0:0
  return (h.kit[key]||0)-builtIn-(h.fbc?.refitted?.[key]||0)-(h.creation?.issued[key]||0)-
    (h.missions?.active?.loans[key]?.count||0)
}
export const grantedOnly=(h,key)=>!!h.granted?.[key]&&personalCount(h,key)===h.granted[key]

// Пересчитываем всю комплектацию и при покупке, и при отмене, и при импорте.
// Слоты считаются независимо от порядка, в котором были куплены компоненты.
export function equipment(h){
  const count={},worn={},capacity={fashion:7,internal:7,external:7},used={},coating={},chips={}
  const slotBases={},techSlots=h.techSlots||{}
  const model=h.fbc&&bodies[h.fbc.model]
  const lines=Object.entries(h.kit).map(([key,n])=>({item:kitItem(key),n,included:model?.kit[key]||0,refitted:h.fbc?.refitted?.[key]||0}))
  let problem='',total=0,style=0,loss=0,limitLoss=0,speed=0,skin=0,hydraulics=0,plates=0,platePenalty=0
  for(const item of h.custom||[]){
    if(item.kind!=='armor'||!item.ready)continue
    const {zone}=item
    if(worn[zone])problem='Эта зона уже защищена. Сначала снимите другую броню.'
    worn[zone]={...item,key:'custom.'+item.id,custom:true,price:item.cost||Infinity,tip:item.note,
      ...(zone==='shield'?{hp:item.sp,sp:0}:{})}
  }
  if(model){
    if(Object.entries(model.kit).some(([key,n])=>!(h.kit[key]>=n)))problem='Нельзя снять штатную комплектацию корпуса.'
    capacity.internal=capacity.external=14
    loss=h.fbc.loss
    limitLoss=4+model.limitLoss
  }
  for(const {item,n,included,refitted} of lines){
    const {id,section,price,zone,parts}=item
    const added=n-included
    // У выданного снаряжения нет цены возврата. ПЧ при этом учитывается полностью.
    const starter=id==='neuroport'&&h.edge?.freePort
    const paid=Math.max(0,personalCount(h,item.key)-(h.granted?.[item.key]||0))
    total+=price*paid
    if(item.style)style+=price*paid
    count[id]=(count[id]||0)+n
    if(isGlove(id)){
      const key='glove.'+parts[0]
      if(n>1||capacity[key])problem='На каждую руку подходит одна перчатка.'
      capacity[key]=gloveSlots[id]
    }
    // У каждой модульной кисти и у внешней перчатки свои сменные пальцы.
    // Пока слот не занят купленной опцией, в нём остаётся штатный палец.
    if(item.fingers||id==='xtraDex'){
      const key=item.hand?'gloveFinger.'+item.hand:(id==='xtraDex'?'gloveFinger.':'finger.')+parts[0]
      if(n>1||capacity[key])problem='На этой руке уже есть модульная кисть.'
      capacity[key]=item.fingers||5
    }
    if(zone){
      for(const part of zone==='both'?['body','head']:[zone]){
        if(worn[part]?.custom)problem='Эта зона уже защищена. Снимите свою броню в разделе «Снаряжение».'
        else if(worn[part]||n>1)problem='Сначала отмените покупку другой защиты в этой зоне.'
        worn[part]=item
      }
    }
    if(!item.cyber)continue
    if(item.fbcOnly&&!model)problem='Необходима полная конверсия тела.'
    // У парных ног две независимые ёмкости. Дугомёт занимает руку даже с нулём слотов.
    if(item.base!==undefined&&!(id==='link'&&model&&h.kit.neuroport&&n===included)){
      for(const part of parts||[section]){
        if(n>1||Object.hasOwn(capacity,part))problem='Этот основной имплант уже установлен.'
        capacity[part]=implantCapacity(h,item,part)
        if(item.base>0)slotBases[part]=item.key
      }
    }
    if(item.speed)speed+=n
    if(item.skillChip)chips[item.skillChip]=3
    if(item.minimum)hydraulics=Math.max(hydraulics,item.minimum)
    if(item.plates){
      plates=item.skin
      if(!h.platesOff)platePenalty=item.plates
    }else if(item.skin)skin=Math.max(skin,item.skin)
    if(starter||model&&['link','arm','leg','eye','audio','cyberSkull','sigma','beta','omega'].includes(id))continue
    loss+=item.loss*(added-refitted)
    if(item.loss)limitLoss+=(id==='omega'?8:section==='borg'||item.borg?4:2)*(item.pair?2:1)*added
  }
  for(const [part,key] of Object.entries(techSlots)){
    if(!Object.hasOwn(slotBases,part)||slotBases[part]!==key)problem||='Сначала отмените модификацию Техника на заменяемом импланте.'
  }
  problem||=chromeProblem(h)
  if(speed>1)problem='Доступен только один имплант-ускоритель.'
  const internal=(count.endoFuma||0)+(count.endoSwat||0)+(count.endoVermilion||0)
  const wired=(count.exoFuma||0)+(count.exoSwat||0)+(count.exoVermilion||0)
  if(internal+(count.sigma||0)+(count.beta||0)+(count.omega||0)>1)problem='Доступен только один эндоскелет.'
  if(wired+(count.exoElephant||0)+(count.exoOmega||0)>1)problem='Доступен только один экзоскелет.'
  if(count.cyberSkull>1||count.exoOmega>1||count.gemini>1||count.brimstone>1)problem='Эта модификация уже установлена.'
  if(h.fbc?.spent>(count.empCoat||0))problem='Потраченное покрытие уже защищало от ЭМИ.'
  if((count.dragoonArmor||0)+(count.dragoonMetal||0)>1)problem='Доступен только один комплект брони Драгуна.'
  if(count.gemini&&equippedBody(h,true,false)>=16)problem='Бодискульптинг «Близнецы» несовместим с ТЕЛО 16.'
  if(!model&&(count.dragoonArmor||count.dragoonMetal)&&!count.omega)problem='Для брони Драгуна нужны ТЕЛО 16 или ПКТ.'
  if(!model&&count.heavySkin&&equippedBody(h,true,false)<10)problem='Для тяжёлой подкожной брони нужны ТЕЛО 10 или ПКТ.'
  if(['shoulder','face','array'].some(id=>count[id]>1))problem='Это расширение уже установлено.'
  if(count.budgetAudio)count.audio=1
  if(count.sponsoredEye)count.chyron=(count.chyron||0)+count.sponsoredEye
  if(count.neoArm)count.arm=(count.arm||0)+count.neoArm
  if(count.budgetSocket)count.socket=(count.socket||0)+count.budgetSocket
  if(count.array&&!count.audio)problem='Сенсорный массив требует набор кибераудио.'
  if(count.array)capacity.audio+=5
  if(count.neuroport){
    count.link=1
    count.chyron=(count.chyron||0)+1
    count.monitor=(count.monitor||0)+1
    count.socket=(count.socket||0)+2
  }
  if(count.socket)capacity.chip=count.socket
  if(count.healthTracker&&!count.monitor)problem='Для отслеживания здоровья нужен Биомонитор.'
  if(count.internalShield>1)problem='Все внутренние импланты уже защищены.'
  if(count.monoVision&&(capacity.eyeL||capacity.eyeR))problem='MonoVision заменяет оба основных глаза.'
  if((count.deckSwitch||0)+(count.integratedConductor||0)>1)problem='Доступен только один Киберпроводник.'
  if(['battleJaw','cyberSpine','faceplateMount'].some(id=>count[id]>1))problem='Этот имплант уже установлен.'
  if(count.romanova&&count.talon)problem='У Romanova уже есть несъёмные когтистые стопы.'
  if(count.skydivers&&count.jump)problem='У Скайдайверов уже есть прыжковые усилители.'
  const body=equippedBody(h,false,false)
  if(!model&&internal&&(body<8||(count.muscle||0)<2))problem='Для этого эндоскелета нужны ТЕЛО 8 и два комплекта мышц с усиленными костями.'
  if(!model&&count.sigma&&(body<6||!count.muscle))problem='Для Сигмы нужны ТЕЛО 6 и искусственные мышцы с усиленными костями.'
  if(!model&&count.beta&&(body<8||(count.muscle||0)<2))problem='Для Беты нужны ТЕЛО 8 и два комплекта мышц с усиленными костями.'
  if(!model&&count.omega&&(body<10||(count.muscle||0)<3))problem='Для Омеги нужны ТЕЛО 10 и три комплекта мышц с усиленными костями.'
  function occupy(part,amount,flesh=false){
    used[part]=(used[part]||0)+amount
    if(used[part]>(capacity[part]||(flesh?1:0))){
      problem||='Не хватает слотов · '+(locations[part]||sections[part])
    }
  }
  for(const {item,n} of lines){
    const {id,section,parts,base,slots,flesh}=item
    if(item.protects&&n>(h.kit[item.protects]||0))problem='Сначала установите выбранный компонент боргирования без экранирования.'
    if(section==='finger'||id==='gloveFinger'){
      const key=item.hand?'gloveFinger.'+item.hand:'finger.'+parts[0]
      if(!capacity[key])problem||=item.hand?'Нужна перчатка Xtra-Dex или перчатка с модульной кистью.':'Сначала установите модульную кисть · '+locations[parts[0]]
      used[key]=(used[key]||0)+slots*n
      if(used[key]>capacity[key])problem||='На модульной кисти не хватает мест для киберпальцев.'
      continue
    }
    if((item.option||item.partId||id)==='extraJoint'&&n>1)problem='На конечности уже есть дополнительное крепление.'
    if(id==='modularHand'&&h.kit['hand.'+parts[0]]&&!capacity[parts[0]])problem='Модульная кисть должна быть единственным имплантом в живой руке.'
    if(id==='deckUpgrade'&&n>(h.kit['armDeck.'+parts[0]]||0))problem='Сначала установите кибердеку в эту руку.'
    if((item.option||item.partId)==='deckUpgrade'&&n>(h.kit[item.key.replace('deckUpgrade','armDeck')]||0))
      problem='Для обновления нужна кибердека в этом устройстве.'
    if(isGlove(id)){
      if(/^arm\d/.test(parts[0])&&!count.shoulder)problem='Нужно искусственное плечевое крепление.'
      if(capacity[parts[0]]===0)problem='На Дугомёте нет кисти для перчатки.'
      if(h.gloves.includes(parts[0])&&id==='cyberDude'){
        if(!count.link)problem='Для подкожного захвата нужен нейролинк.'
        occupy('neural',1)
      }
    }
    if(['grip','microWaldo'].includes(item.option||item.partId)){
      if(!count.link)problem='Нужен нейролинк.'
      if(item.device==='spider'?h.chair==='spider':h.gloves.includes(item.hand))occupy('neural',n)
    }
    if(id==='glovePart'){
      const key='glove.'+item.hand
      if(!capacity[key])problem='Нужна перчатка · '+locations[item.hand]
      if(!slots){
        coating[key]=(coating[key]||0)+n
        if(coating[key]>1)problem='На перчатке уже есть покрытие.'
      }
      occupy(key,slots*n)
    }
    if(!item.cyber||section==='borg'&&!parts)continue
    const neural=id==='grip'||id==='microWaldo'
    if(!count.link&&((section==='neural'&&!base)||neural))problem='Нужен нейролинк.'
    if(section==='audio'&&!base&&!count.audio)problem='Нужен набор кибераудио.'
    if(section==='chip'&&!count.socket)problem='Нужен разъём для щепок.'
    if(neural)occupy('neural',n)
    if(n>1&&(id==='quickFingers'||id==='perfectFit'))problem='На этой конечности уже есть такой имплант.'
    for(const part of parts||[section]){
      if(/^eye\d/.test(part)&&!count.face)problem='Нужно фасеточное крепление.'
      if(/^arm\d/.test(part)&&!count.shoulder)problem='Нужно искусственное плечевое крепление.'
      if(base!==undefined)continue
      if(capacity[part]===0)problem='У Дугомёта нет слотов для опций.'
      if(parts&&!capacity[part]&&!(flesh&&/[LR]$/.test(part)))problem||='Нужен основной имплант · '+locations[part]
      if(!slots&&section==='limb'){
        coating[part]=(coating[part]||0)+n
        if(coating[part]>1)problem='На конечности уже есть покрытие.'
      }
      occupy(part,slots*n,flesh)
    }
  }

  problem||=validateAccessories(h,lines)
  if(count.traumaMatrix&&!count.weaving&&!count.subdermal&&!count.heavySkin)problem='Для Наноматрицы нужна Плетёная кожа (Бронеткань) или Подкожная броня.'
  problem||=validateInjector(h.street,h.kit)
  if(freePlugs(h.kit,h.gloves)<0)problem=count.exoOmega?'Для экзоскелета Омега нужны три свободных интерфейсных разъёма.':
    wired?'Для экзоскелета нужны два свободных интерфейсных разъёма.':'Для каждой надетой Xtra-Dex нужен интерфейсный разъём.'
  if(activeAcpa(h))problem||=acpaProblem(h)
  if(h.edge?.enabled&&!count.neuroport&&lines.some(({item})=>item.cyber&&!item.medical))
    problem='В 2070-х сначала нужен Нейропорт. При создании его можно получить бесплатно в разделе «Роль».'
  if(h.edge?.berserk&&!count.berserkEdge)problem='Сначала дождитесь восстановления Берсерка.'
  const sp={},durability={body:worn.body?.sp||0,head:worn.head?.sp||0,skinBody:skin,skinHead:skin,shield:worn.shield?.hp||0,
    plateHead:plates,plateBody:plates}
  for(const zone of ['head','body']){
    sp[zone]=Math.max(0,durability[zone]-h.wear[zone],skin-h.wear[skinKey(zone)],h.platesOff?0:plates-h.wear[plateKey(zone)])
  }
  sp.shield=durability.shield-h.wear.shield
  const builtIn=Math.max(platePenalty,
    count.heavySkin&&!model&&equippedBody(h,true,false)<14?2:0)
  const armorPenalty=Math.max(builtIn,worn.head?.penalty||0,worn.body?.penalty||0)
  const refPenalty=Math.max(builtIn,worn.head?.refPenalty??worn.head?.penalty??0,worn.body?.refPenalty??worn.body?.penalty??0)
  const bonuses={}
  for(const id of ['grip','medScanner','armScanner','chrome','armDeck','microWaldo','watchMan','quickFingers','extraJoint','fingerLaser']){
    const active=armCount(h.kit,h.gloves,id,h.chair)
    if(active)count[id]=active
    else delete count[id]
  }
  function add(value,...names){
    for(const name of names)bonuses[name]=(bonuses[name]||0)+value
  }
  for(const {item,n} of lines)if(item.partId&&item.device!=='spider'){
    count[item.partId]=(count[item.partId]||0)+n
  }
  if(count.bcHelmet){count.chyron=(count.chyron||0)+1;count.night=(count.night||0)+1}
  if(count.translationChip&&!count.chyron)problem||='Для Чипа перевода нужен Хирон.'
  if(count.hair&&count.skinColor)add(2,'Уход за собой')
  if((count.tattoo||0)+(count.leadNails||0)+Number(!!count.bcJacket)+Number(!!h.kit['bcGuitar.open'])>=3)add(2,'Гардероб и стиль')
  if(count.chrome)add(2,'Гардероб и стиль')
  if(count.stress)add(2,'Проницательность','Допрос')
  if(count.binders)add(2,'Сопротивление пыткам/наркотикам')
  if(count.vox)add(2,'Актёрское мастерство')
  if(count.image)add(2,'Чтение по губам','Скрытие/обнаружение объекта')
  if(count.medScanner||count.scanner)add(2,'Первая помощь','Парамедицина')
  if(count.armScanner||count.techScanner)add(2,...techSkills)
  const agent=agentInfo(h,count)
  if(agent.search)add(agent.search,'Поиск информации')
  if(agent.style)add(agent.style,'Гардероб и стиль')
  if(count.cyberSpine)add(1,'Акробатика')
  if(count.extraJoint)add(2*Math.min(count.extraJoint,4),'Акробатика')
  if(count.endoFuma||!h.frameOff&&count.exoFuma)add(2,'Скрытность')
  if(count.endoVermilion||!h.frameOff&&count.exoVermilion){
    count.jump||=1
    count.skate||=1
  }
  if(count.endoSwat||!h.frameOff&&count.exoSwat){
    count.climb||=1
    count.web||=1
  }
  if(!h.frameOff&&count.exoElephant)count.multitool=(count.multitool||0)+2
  if(count.quickFingers>=2)add(1,'Скрытие/обнаружение объекта','Первая помощь','Фальсификация','Парамедицина','Взлом замков','Карманная кража')
  const budget=h.creation?0:800,allowance=Math.min(budget,style)
  return {problem,lines,capacity,used,slotBases,techSlots,count,body:equippedBody(h,true,false),loss,limitLoss,bonuses,chips,agent,
    sp,worn,durability,armorPenalty,refPenalty,model,hydraulics,styleLeft:budget-allowance,cashCost:total-allowance}
}

export function readGear(h,file){
  // Старые листы содержат только текстовые поля и остаток денег.
  const invalid=()=>{throw Error('Некорректное снаряжение Cyberpunk RED.')}
  if(file.techSlots!==undefined){
    if(!file.techSlots||Object.getPrototypeOf(file.techSlots)!==Object.prototype)invalid()
    h.techSlots={...file.techSlots}
  }
  if(file.kit===undefined&&file.wear===undefined){
    if(h.custom?.length||Object.keys(h.techSlots||{}).length)invalid()
    if(chromeProblem(h)||h.edge?.berserk)invalid()
    if(file.frameOff!==undefined&&file.frameOff!==false)invalid()
    if(h.fbc)invalid()
    if(file.gloves!==undefined&&(!Array.isArray(file.gloves)||file.gloves.length))invalid()
    return
  }
  for(const field of [file.kit,file.wear]){
    if(!field||typeof field!=='object'||Array.isArray(field))invalid()
  }
  for(const [key,n] of Object.entries(file.kit)){
    if(!kitItem(key)||!Number.isInteger(n)||n<1||n>999)invalid()
    h.kit[key]=n
  }
  normalizeSuit(h.kit)
  if(file.frameOff!==undefined){
    if(typeof file.frameOff!=='boolean'||file.frameOff&&!Object.keys(h.kit).some(key=>kitItem(key).externalFrame))invalid()
    h.frameOff=file.frameOff
  }
  if(file.platesOff!==undefined){
    if(typeof file.platesOff!=='boolean'||file.platesOff&&!h.kit.dragoonArmor&&!h.kit.dragoonMetal)invalid()
    h.platesOff=file.platesOff
  }
  if(file.gloves!==undefined){
    if(!Array.isArray(file.gloves)||new Set(file.gloves).size!==file.gloves.length||
      file.gloves.some(hand=>typeof hand!=='string'||!hasGlove(h.kit,hand)))invalid()
    h.gloves=[...file.gloves]
  }
  const {problem,durability}=equipment(h)
  if(problem)invalid()
  for(const key of Object.keys(h.wear)){
    const value=file.wear[key]
    if(key.startsWith('plate')&&value===undefined&&!durability[key])continue
    if(!Number.isInteger(value)||value<0||value>durability[key])invalid()
    h.wear[key]=value
  }
}
function normalizeSuit(kit){
  if(!kit['bodyweight.body']&&!kit['bodyweight.head'])return
  const armor=Object.keys(kit).filter(k=>['body','head','both'].includes(kitItem(k).zone))
  if(armor.length===1&&kit[armor[0]]===1){
    delete kit[armor[0]]
    kit.bodyweight=1
  }
}

export const issuedOnly=(h,key)=>!!h.creation?.issued[key]&&h.creation.issued[key]===h.kit[key]-(h.fbc?bodies[h.fbc.model].kit[key]||0:0)
export const writeOff=(h,item)=>!!(item.id==='neuroport'&&h.edge?.freePort||issuedOnly(h,item.key)||item.unrepairable&&h.wear[item.zone]||
  item.sources?.black&&usedBlackItem(h,item.key)||
  (item.prefilled||item.includedRound)&&h.ammo.mags[item.key+':'+h.kit[item.key]]||
  item.id==='inspirer'&&h.agent.paidMonth&&(h.agent.paidMonth<h.housing.month||h.agent.therapyRoll||h.agent.usedInspirer))
export function returnsToStorage(h,key){
  const n=h.fbc?.refitted?.[key]
  return !!n&&h.kit[key]===n+(bodies[h.fbc.model].kit[key]||0)
}

// Сверяем происхождение после чтения стартового комплекта, корпуса и выдачи на миссию.
export function readBackpack(h,file){
  const invalid=()=>{throw Error('Некорректный рюкзак Cyberpunk RED.')}
  for(const field of ['backpack','granted']){
    const raw=file[field]
    if(raw===undefined)continue
    if(!raw||typeof raw!=='object'||Array.isArray(raw))invalid()
    for(const [key,n] of Object.entries(raw)){
      if(!items.has(key)||!Number.isInteger(n)||n<1||n>999||field==='granted'&&n>personalCount(h,key))invalid()
      h[field][key]=n
    }
  }
}

function setCount(counts,key,n){
  if(n)counts[key]=n
  else delete counts[key]
}
export function changeBackpack(h,key,delta){
  if(!items.has(key))return 'Неизвестный предмет.'
  if(!Number.isInteger(delta)||!delta)return 'Недопустимое количество.'
  const n=(h.backpack[key]||0)+delta
  if(n<0)return 'В рюкзаке не хватает таких предметов.'
  if(n>999)return 'В рюкзаке помещается до 999 одинаковых предметов.'
  setCount(h.backpack,key,n)
  return ''
}
export const equipBackpack=(h,key)=>changeKit(h,key,1,{backpack:true})
export const unequipBackpack=(h,key)=>changeKit(h,key,-1,{backpack:true})

// Окончательный расход вне рынка (дозы, списание питомца, разрушение брони).
export function consumeGear(h,key,count=1){
  const item=items.get(key)
  if(!item||!(item.consumable||item.unrepairable||item.section==='pet'||key==='immunoblocker'))return 'Предмет нельзя списать напрямую.'
  if(!Number.isInteger(count)||count<1||!(h.kit[key]>=count))return 'Недопустимое количество.'
  setCount(h.kit,key,h.kit[key]-count)
  if(key==='bcScent'&&!h.kit[key])delete h.black.bcScent
  // Так же, как при отмене покупки, сначала уходит платный экземпляр.
  if(h.granted?.[key])setCount(h.granted,key,Math.min(h.granted[key],h.kit[key]||0))
  return ''
}
// Раньше в киберконечности могли числиться несколько купленных кистей
// или стоп. Даем загрузить и исправить старый лист, но не добавлять дубликаты.
export const duplicateEnd=(h,item)=>item.flesh&&!item.slots&&h.kit[item.key]?
  'На этой конечности уже есть '+item.name.toLowerCase()+'.':''
function purchaseProblem(h,kit,after){
  if(after.problem)return after.problem
  if(h.gloves.some(hand=>!hasGlove(kit,hand)))return 'Сначала снимите перчатку на листе.'
  const deckError=netProblem(h.net,kit,h.gloves,h.chair)
  if(deckError)return deckError
  if(h.netSpent>netLimit({...h,kit},10))return 'Сначала начните новый сетевой ход.'
  return ''
}
// Фильтр совместимости и кнопка установки проверяют один и тот же вариант.
// Бюджет и наценка учитываются при оплате.
export function implantProblem(h,item,mission=false){
  const key=item.key,n=h.kit[key]||0
  if(!mission&&h.missions.active?.loans[key])return 'Сначала верните выданные экземпляры через раздел миссии.'
  if(!mission&&item.id==='integratedConductor'&&!h.fbc)return 'Нужно подтверждение полной конверсии тела.'
  if(n>=999)return 'Недопустимое количество.'
  const kit={...h.kit,[key]:n+1}
  return duplicateEnd(h,item)||purchaseProblem(h,kit,equipment({...h,kit}))
}
// Покупка в конструкторе обратима. Льготные 800 eb всегда покрывают стиль
// первыми, так что отмена покупки одежды не превращает их в наличные.
export function changePurchase(h,key,delta,temporary=false,direct=false){
  return changeKit(h,key,delta,{temporary,direct})
}
function changeKit(h,key,delta,{temporary,direct,backpack}){
  const purchase=kitItem(key)
  if(!purchase||![-1,1].includes(delta)||delta===1&&!items.has(key))return 'Неизвестная покупка.'
  const duplicate=delta>0&&duplicateEnd(h,purchase)
  if(duplicate)return duplicate
  if(direct&&(!h.edge.enabled||temporary||delta<0||purchase.id==='davidSandy'))return 'Прямая покупка недоступна.'
  const mission=h.missions?.active
  if(temporary&&(!mission||delta<0&&!mission.loans[key]))return 'Нет такой выдачи.'
  if(!temporary&&mission?.loans[key])return 'Сначала верните выданные экземпляры через раздел миссии.'
  const discard=delta<0&&writeOff(h,purchase)
  const grant=backpack||!temporary&&delta<0&&grantedOnly(h,key)
  let stored=h.backpack,granted=h.granted
  if(grant){
    if(delta<0&&!granted[key])return 'Предмет не был получен из рюкзака.'
    if(backpack&&discard)return 'Использованный предмет можно только списать.'
    if(delta>0&&purchase.id==='integratedConductor'&&!h.fbc)return 'Необходима полная конверсия тела.'
    if(!discard){
      stored={...stored}
      const error=changeBackpack({backpack:stored},key,-delta)
      if(error)return error
    }
    granted={...granted}
    setCount(granted,key,(granted[key]||0)+delta)
  }
  const n=(h.kit[key]||0)+delta
  if(n<0||n>999)return 'Недопустимое количество.'
  const kit={...h.kit}
  setCount(kit,key,n)
  normalizeSuit(kit)
  const repack=delta<0&&returnsToStorage(h,key)
  let fbc=h.fbc
  if(repack){
    const refitted={...fbc.refitted}
    if(!--refitted[key])delete refitted[key]
    fbc={...fbc,refitted,packed:{...fbc.packed,[key]:(fbc.packed[key]||0)+1}}
    if(fbc.packed[key]>999)return 'Нет места для снятого импланта.'
  }
  const techSlots=!n&&purchase.base?Object.fromEntries(Object.entries(h.techSlots||{}).filter(([,base])=>base!==key)):h.techSlots
  const before=equipment(h),after=equipment({...h,kit,fbc,granted,techSlots})
  const problem=purchaseProblem(h,kit,after)
  if(problem)return problem
  if(grant&&delta<0&&!discard&&Object.keys(h.wear).some(part=>h.wear[part]>after.durability[part]))
    return 'Перед возвратом в рюкзак восстановите повреждённую защиту.'
  const money=temporary||grant||discard?h.money:h.money+before.cashCost-after.cashCost-(direct?purchase.price:0)
  if(money<0)return 'Не хватает '+(-money)+' eb.'
  if(money>maxMoney)return 'Сумма превышает предел кошелька.'
  if(delta<0){
    const error=returnDose(h,purchase,n)||returnMount(h,purchase,n)||returnAmmo(h,purchase,n)
    if(error)return error
  }
  if(purchase.section==='pet'){
    const error=syncPetPurchase(h,key,delta)
    if(error)return error
  }
  if(delta>0&&purchase.factory)h.mounts[key+':'+n]=[...purchase.factory]
  if(key==='bcDoberman'&&delta>0&&!before.agent.key)return 'Подключите Агент для привязки дрона.'
  if(purchase.agentApp){
    const error=assignApp(h,before.agent,key,delta>0?'buy':'remove')
    if(error)return error
  }
  if(purchase.vehicle||key==='metrocar'||key==='bicycle'){
    const error=syncVehicle(h,key,delta)
    if(error)return error
  }
  if(purchase.sources?.black)syncBlackItem(h,key,n,delta,before.agent.key)
  if(purchase.externalFrame&&!n)h.frameOff=false
  if(!kit.merlyn)h.agent.watch=false
  if(!h.agent.selected&&after.agent.key)h.agent.selected=after.agent.key
  if(!after.agent.key)h.agent.outfit=false
  if(!kit[h.agent.apps.alarmBox])h.agent.armed=false
  if(delta<0&&issuedOnly(h,key)&&!--h.creation.issued[key])delete h.creation.issued[key]
  if(delta<0&&h.guns)delete h.guns.names[key+':'+(n+1)]
  h.kit=kit
  h.techSlots=techSlots
  if(grant){
    h.granted=granted
    h.backpack=stored
  }
  if(key==='neuroport'&&!n)h.edge.freePort=false
  h.fbc=fbc
  if(!after.durability.plateBody)h.platesOff=false
  syncTherapy(h,after)
  h.money=money
  const hp=maxHealth(h,after)
  h.damage=Math.min(h.damage,hp)
  syncTrauma(h,hp)
  for(const part of Object.keys(h.wear))h.wear[part]=Math.min(h.wear[part],after.durability[part])
  return ''
}

// Повтор ключа добавляет ещё один экземпляр. Зачисляем только весь комплект.
export function buyOutfit(h,keys,direct=false){
  if(!Array.isArray(keys)||!keys.length)return 'Выберите хотя бы одну вещь.'
  const style=items.get(keys[0])?.id
  const next=structuredClone(h)
  for(const key of keys){
    const item=items.get(key)
    if(item?.section!=='clothes'||item.id!==style)return 'Выберите одежду одного стиля.'
    const error=changePurchase(next,key,1,false,direct)
    if(error)return error
  }
  Object.assign(h,next)
  return ''
}

function changeWorn(h,gloves,chair){
  const error=equipment({...h,gloves,chair}).problem||netProblem(h.net,h.kit,gloves,chair)
  if(error)return error
  h.gloves=gloves
  h.chair=chair
  return ''
}
export function toggleChair(h,id){
  if(!Object.hasOwn(chairs,id)||!h.kit[id])return 'Киберкресло недоступно.'
  return changeWorn(h,h.gloves,h.chair===id?'':id)
}
export function toggleGlove(h,hand){
  if(!hasGlove(h.kit,hand))return 'Нет такой перчатки.'
  const next=h.gloves.includes(hand)?h.gloves.filter(key=>key!==hand):[...h.gloves,hand]
  return changeWorn(h,next,h.chair)
}
// Питание и физическое подключение различаются. Занятые разъёмы освобождаются при снятии рамы.
export function toggleFrame(h){
  if(!Object.keys(h.kit).some(key=>kitItem(key).externalFrame))return 'Нет подключённого экзоскелета.'
  h.frameOff=!h.frameOff
  return ''
}

// Стр. 170, 175, 183–186. Защита в одной зоне, до личных эффектов.
export function armorHit(sp,amount,kind,weak=false,multiplier=2){
  const protection=kind==='direct'?0:kind==='melee'?Math.ceil(sp/2):sp
  const absorbed=Math.min(protection,amount)
  const damage=(amount-absorbed)*(weak&&kind!=='direct'?multiplier:1)
  const wear=damage&&protection?Math.min(sp,kind==='piercing'?2:1):0
  return {absorbed,damage,wear}
}
export function takeHit(h,zone,amount,kind,deflection=0){
  if(!Object.hasOwn(zones,zone)||!Number.isInteger(amount)||amount<1||amount>999||
    !['normal','melee','piercing','direct'].includes(kind))return
  if(activeAcpa(h)&&kind!=='direct'&&zone!=='shield')return hitAcpa(h,amount,kind,false,deflection)
  const gear=equipment(h),{sp,durability}=gear
  if(zone==='shield'){
    if(!sp.shield)return
    h.wear.shield=Math.min(durability.shield,h.wear.shield+amount)
    return {absorbed:amount,damage:0,wear:0}
  }
  const {absorbed,damage:through,wear}=armorHit(sp[zone],amount,kind,zone==='head',traumaEffects(h).headMultiplier)
  const damage=Math.max(0,through-deflection)
  for(const part of [zone,skinKey(zone)])h.wear[part]=Math.min(durability[part],h.wear[part]+wear)
  const plate=plateKey(zone)
  if(!h.platesOff)h.wear[plate]=Math.min(durability[plate],h.wear[plate]+wear)
  const armor=gear.worn[zone]
  if(armor?.unrepairable&&h.wear[zone]===armor.sp){
    consumeGear(h,armor.key)
    if(h.creation)delete h.creation.issued[armor.key]
    h.wear[zone]=0
  }
  const hp=maxHealth(h,gear)
  if(damage&&h.damage>=hp&&kind!=='direct')mortalHit(h,zone)
  h.damage=Math.min(hp,h.damage+damage)
  syncTrauma(h,hp)
  return {absorbed,damage,wear,...(through>damage?{deflected:through-damage}:{})}
}
export function repairArmor(h,part){
  if(part==='fleshweave'){
    if(h.kit.fleshweave&&!h.kit.subdermal&&!h.kit.heavySkin)h.wear.skinHead=h.wear.skinBody=0
    return
  }
  if(!Object.hasOwn(h.wear,part)||!h.wear[part])return
  const armor=equipment(h).worn[part]
  if(armor?.unrepairable)return
  const parts=armor?.zone==='both'?['body','head']:[part]
  for(const key of parts)if(h.wear[key])h.wear[key]--
}
export const healthFor=(body,will)=>10+5*Math.ceil((body+will)/2)
export const maxHealth=(h,gear)=>healthFor(gear.body,h.stats.ВОЛЯ)
