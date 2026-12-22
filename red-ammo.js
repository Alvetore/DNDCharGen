import {items,equippedBody} from './red-market.js'
import {capacity,hasMount,mountedWeapon} from './red-mounts.js'
import {armCount,coveredArm,freePlugs} from './red-exotics.js'
import {deckInfo} from './red-net-data.js'
import {autoRanges} from './red-solo-weapons.js'
import {activeAcpa,acpaImplant} from './red-acpa.js'
import {roleRank} from './red-role-tables.js'
import {doseCount,spendDoses,streetDrugs} from './red-street.js'
import {chromeWeapon} from './red-edgerunner-cyber.js'

// Стр. 171–174, 351–353. В kit остаются оплаченные упаковки, в spent —
// израсходованные единицы. Снаряжённые магазины вычитаются из общего запаса.
export const rangeBands=['0–6','7–12','13–25','26–50','51–100','101–200','201–400','401–800']
const single={
  pistol:[13,15,20,25,30,30],smg:[15,13,15,20,25,25,30],shotgun:[13,15,20,25,30,35],
  assault:[17,16,15,13,15,20,25,30],sniper:[30,25,25,20,15,16,17,20],
  bow:[15,13,15,17,20,22],launcher:[16,15,15,17,20,22,25],rocket:[17,16,15,15,20,20,25,30]
}
const auto={smg:[20,17,20,25,30],assault:[22,20,17,20,25],...autoRanges}
function type(weapon){
  const model=weapon.model||weapon.id
  return {heavyPistol:'pistol',veryHeavyPistol:'pistol',heavySmg:'smg'}[model]||model
}
const launchedRocket=(weapon,round)=>(weapon.id==='projectileSystem'||!!weapon.rocketMode)&&round?.caliber==='rocket'
export const rangesFor=(weapon,mode='single',round)=>mode==='auto'?
  (weapon.id==='railgun'||weapon.noAuto||launchedRocket(weapon,round)?undefined:auto[weapon.autoType||type(weapon)]):launchedRocket(weapon,round)?single.rocket:weapon.ranges||single[type(weapon)]
export const permitsSuppression=weapon=>weapon.suppress??(!weapon.autoOnly&&!!rangesFor(weapon,'auto'))
export const autoLimit=weapon=>weapon.autoMax||(weapon.autoOnly?5:type(weapon)==='smg'?3:4)
export const pellets=(weapon,round)=>!!weapon.spray||weapon.caliber==='shot'||round?.caliber==='shot'
const explosive=weapon=>['launcher','rocket'].includes(type(weapon))
export const areaAttack=(weapon,round)=>pellets(weapon,round)||explosive(weapon)||launchedRocket(weapon,round)
const ammoType=round=>round?.ammoType||round?.id
export function matchesAmmo(weapon,round){
  if(!weapon?.caliber||weapon.battery||weapon.prefilled||weapon.thrown||!round?.pack||round.thrown&&!round.grenade)return false
  if(weapon.rocketMode&&round.caliber==='rocket')return round.id==='smart'
  const shotgun=weapon.caliber==='slug'&&!weapon.slugOnly&&type(weapon)==='shotgun'
  if(weapon.caliber!==round.caliber&&!(shotgun&&round.caliber==='shot')&&!launchedRocket(weapon,round))return false
  if(round.id==='enhancedSmart')return weapon.rebuild==='smart'
  if(weapon.only)return weapon.only.includes(round.id==='co2'?'smoke':ammoType(round))
  if(!weapon.exotic||weapon.allAmmo||weapon.id==='cowboy'||weapon.id==='airPistol')return true
  const plain=round.id==='basic'||round.id==='junk'
  if(weapon.id==='dartgun'||(weapon.option||weapon.id)==='fingerDart')return !plain
  if(weapon.id==='flamer')return round.id==='fire'
  return plain
}
const activeSlot=(h,key)=>key+':'+(h.ammo.active[key]||1)
const slotFor=(h,weapon)=>weapon.parent?activeSlot(h,weapon.parent)+':'+(weapon.modeKey||'sub'):activeSlot(h,weapon.sharedMagazine||weapon.key)
const magLimit=(weapon,mounts,slot,round)=>weapon.rocketMode&&launchedRocket(weapon,round)?2:capacity(weapon,mounts,slot)
export const powerSlot=(h,weapon)=>activeSlot(h,weapon.sharedMagazine||weapon.key)+':power'
export const powerLeft=(h,weapon)=>h.ammo.mags[powerSlot(h,weapon)]?.qty??weapon.power
export const jamSlot=(h,weapon)=>activeSlot(h,weapon.parent||weapon.key)+':jam'
// Подствольное оружие использует собственный магазин, но не заводит вторую покупку.
function attachment(mounts,slot,part){
  const list=mounts[slot]||[]
  const parent=slot.split(':')[0],item=items.get(parent)
  if(item?.modes&&Object.hasOwn(item.modes,part)){
    const mode=item.modes[part]
    const weapon={id:item.id,key:parent+':'+part,modeKey:part,section:item.section,tip:item.tip,...mode}
    if(!mode.shared)return {...weapon,parent}
    return mountedWeapon({...weapon,sharedMagazine:parent,power:item.power},mounts,slot)
  }
  if(part==='pellets'&&item?.id==='electroMag')
    return {...mountedWeapon(item,mounts,slot),name:item.name+' · дробь',key:parent+':'+part,sharedMagazine:parent,dice:3,spray:true}
  if(part==='hypoBayonet'&&list.includes(part)){
    const {name,tip}=items.get(part+'.'+(item.model||item.id))
    return {id:part,key:parent+':'+part,parent,name,skill:'Драка',dice:0,tip}
  }
  if(part==='shockBayonet'&&(list.includes(part)||item?.id==='rapidResponder'))
    return {...items.get('stunBaton'),name:'Электроштык',key:parent+':'+part,parent}
  if(part==='melee'&&item?.id==='umbrella')
    return {...items.get('heavyBlade.high'),name:'Тактический зонт · удар',key:parent+':'+part,parent}
  if(part==='motor'&&item?.id==='chainknife')
    return {...items.get('greatBlade.high'),name:'Цепной нож IMI · заведён',key:parent+':'+part,parent}
  const id=part==='sub'?list.find(x=>x==='subLauncher'||x==='subShotgun'):
    part==='blade'&&list.includes('bayonet')?'bayonet':null
  if(!id)return
  const model={subLauncher:'launcher',subShotgun:'shotgun',bayonet:'lightBlade'}[id]
  return {...items.get(model+'.normal'),key:parent+':'+part,parent,
    name:items.get(id+'.'+(item.model||item.id)).name,mag:model==='shotgun'?2:1}
}
export function combatWeapon(h,key){
  const [base,part]=key.split(':')
  if(!h.kit[base]||h.frameOff&&items.get(base)?.externalFrame)return
  if(items.get(base)?.id==='tasmanianClaw'&&(!h.gloves.includes(items.get(base).parts[0])||activeAcpa(h)))return
  if(part&&items.get(base)?.chromeTarget)return chromeWeapon(h,combatWeapon(h,base),part)
  if(part&&items.get(base)?.modes&&!combatWeapon(h,base))return
  if(!part){
    const item=items.get(key)
    if(item?.skill&&(item.cyber||item.option||item.device==='spider')&&activeAcpa(h))return
    if(item?.device==='spider')return h.chair==='spider'?{...item,name:item.label}:undefined
    if(item?.skill&&item.option)return h.gloves.includes(item.hand)?{...item,name:item.label}:undefined
    if(item?.skill&&['arm','finger'].includes(item.section)){
      const hand=item.parts[0]
      if(coveredArm(h.kit,h.gloves,hand,item.id))return
      if(h.kit['neoArm.'+hand]&&equippedBody(h)<8)
        return {...mountedWeapon(item,h.mounts,activeSlot(h,key)),bonus:(item.bonus||0)-1}
    }
    if(item?.id==='hypurrHammer'&&equippedBody(h)>=9)return {...item,dice:5}
    return item?.caliber?mountedWeapon(item,h.mounts,activeSlot(h,key)):item
  }
  return attachment(h.mounts,activeSlot(h,base),part)
}
function connected(h,required=1,plugOnly=false,gripOnly=false){
  if(activeAcpa(h))return true
  const taken=Number(h.net.online&&!deckInfo(h.net,h.kit,h.gloves,h.chair).integrated)+Number(h.net.targets.some(t=>t.direct))
  const plugs=gripOnly?0:freePlugs(h.kit,h.gloves)-taken
  const grips=plugOnly?0:armCount(h.kit,h.gloves,'grip',h.chair)
  return (h.kit.link||h.kit.neuroport)&&plugs+grips>=required
}
export function weaponRequirement(h,weapon){
  if(weapon.requiredBody&&Math.max(equippedBody(h),activeAcpa(h)?.body||0)<weapon.requiredBody)return 'Требуется ТЕЛО '+weapon.requiredBody+' или выше.'
  if(weapon.requiresPlug&&!connected(h,1,true))return 'Нужен свободный интерфейсный разъём.'
  if(weapon.gripOnly&&!connected(h,1,false,true))return 'Нужен подключённый подкожный захват.'
  if(weapon.parent&&items.get(weapon.parent)?.recoverable&&!stock(h,weapon.parent).reserve)return 'Сначала подберите оружие.'
  if(weapon.modeKey==='rail'&&weapon.id==='avarParts'&&(!h.kit['avarParts.receiver']||!h.kit['avarParts.barrel']))return 'Нужны обе сменные части AVAR.'
  return ''
}
const hasOptics=(h,id)=>acpaImplant(h,id)||!!h.kit['bcTacticalPart.'+id]||
  Object.keys(h.kit).some(key=>key.startsWith(id+'.')||key.startsWith('lensPart.'+id+'-'))
export const targetingBonus=h=>hasOptics(h,'target')?1:0
// Стр. 170, 173–174, 191. У стрельбы по площади и атак без обычного урона
// нет зон пробития. Кислотный шарик снимает ОС именно в зоне попадания.
export const shotZones={head:'Голова',item:'Предмет в руках',leg:'Нога',vehicle:'Слабое место транспорта'}
export function aimZones(weapon,round){
  if(!weapon.caliber||weapon.autoOnly||weapon.thrown||weapon.contact||weapon.referee||areaAttack(weapon,round)||
     weapon.id==='hurricane'||weapon.id==='railgun'||weapon.noAim||round?.id==='rupture')return []
  if(round?.key==='paintball.acid')return ['head']
  const {dice,direct,critical}=damageProfile(weapon,round)
  if(!dice||direct)return []
  return Object.keys(shotZones).filter(zone=>zone!=='leg'||critical)
}
export function aimBonus(h,weapon,mode,band){
  const slot=weapon.shareOptics?activeSlot(h,weapon.parent):slotFor(h,weapon)
  const smart=(weapon.smart||weapon.smartLink||hasMount(h.mounts,slot,'smartLink')||hasMount(h.mounts,slot,'smartRebuild'))&&connected(h,1,weapon.plugOnly,weapon.gripOnly)
  const scope=(mode==='single'||mode==='burst')&&band>=4&&(weapon.scope||hasMount(h.mounts,slot,'scope')||hasOptics(h,'tele'))
  return (smart?1:0)+(scope?1:0)
}
export function stock(h,key){
  const total=(h.kit[key]||0)*items.get(key).pack,spent=h.ammo.spent[key]||0
  let loaded=0
  for(const mag of Object.values(h.ammo.mags)){
    if(mag?.mixed)loaded+=mag.mixed.filter(k=>k===key).length
    else if(mag?.key===key)loaded+=mag.qty
  }
  return {total,spent,loaded,reserve:total-spent-loaded}
}
export function readAmmo(raw,kit,mounts={}){
  const state={spent:{},mags:{},active:{}}
  if(raw===undefined)return state
  const invalid=()=>{throw Error('Некорректные боеприпасы Cyberpunk RED.')}
  const record=obj=>obj&&typeof obj==='object'&&!Array.isArray(obj)
  if(!record(raw)||![raw.spent,raw.mags,raw.active].every(record))invalid()
  const validGun=(key,n)=>items.get(key)?.skill&&(items.get(key).caliber||items.get(key).power)&&!items.get(key).thrown&&Number.isInteger(n)&&n>=1&&n<=kit[key]
  for(const [key,n] of Object.entries(raw.active)){
    if(!validGun(key,n))invalid()
    state.active[key]=n
  }
  for(const [key,n] of Object.entries(raw.spent)){
    if(!items.get(key)?.pack||!kit[key]||!Number.isInteger(n)||n<1)invalid()
    state.spent[key]=n
  }
  const allocated={...state.spent}
  for(const [slot,mag] of Object.entries(raw.mags)){
    const [key,num,part]=slot.split(':'),base=key+':'+Number(num)
    if(!validGun(key,+num)||slot!==base+(part?':'+part:''))invalid()
    const item=items.get(key)
    if(part==='power'&&item.power){
      if(!record(mag)||mag.key!==''||!Number.isInteger(mag.qty)||mag.qty<0||mag.qty>item.power)invalid()
      state.mags[slot]={key:'',qty:mag.qty}
      continue
    }
    if(part==='heat'&&item.id==='bubbaBuster'||part==='jam'&&item.id==='m04'){
      if(!record(mag)||mag.key!==''||!(mag.qty===1||part==='heat'&&mag.qty===2))invalid()
      state.mags[slot]={key:'',qty:mag.qty}
      continue
    }
    if(part&&part!=='sub'&&!Object.hasOwn(item.modes||{},part))invalid()
    const weapon=part?attachment(mounts,base,part):mountedWeapon(item,mounts,base)
    if(!weapon?.caliber||weapon.sharedMagazine)invalid()
    if(mag===null&&!weapon.battery&&!weapon.prefilled){state.mags[slot]=null;continue}
    if(!record(mag)||typeof mag.key!=='string'||!Number.isInteger(mag.qty)||mag.qty<0||mag.qty>magLimit(weapon,mounts,slot,items.get(mag.key)))invalid()
    if(mag.broken!==undefined){
      if(!weapon.disposable||mag.broken!==true||mag.key||mag.qty||mag.mixed!==undefined)invalid()
      state.mags[slot]={key:'',qty:0,broken:true}
      continue
    }
    if(mag.mixed!==undefined){
      if(!weapon.mix||!Array.isArray(mag.mixed)||mag.mixed.length!==mag.qty||!mag.mixed.includes(mag.key))invalid()
      if(weapon.mixLimit&&new Set(mag.mixed).size>weapon.mixLimit)invalid()
      for(const key of mag.mixed){
        if(typeof key!=='string'||!kit[key]||!matchesAmmo(weapon,items.get(key)))invalid()
        allocated[key]=(allocated[key]||0)+1
      }
      state.mags[slot]={key:mag.key,qty:mag.qty,mixed:[...mag.mixed]}
      continue
    }
    if(mag.key){
      if(!kit[mag.key]||!matchesAmmo(weapon,items.get(mag.key)))invalid()
      allocated[mag.key]=(allocated[mag.key]||0)+mag.qty
    }else if(mag.qty&&!weapon.battery&&!weapon.prefilled)invalid()
    state.mags[slot]={key:mag.key,qty:mag.qty}
  }
  for(const [key,n] of Object.entries(allocated))if(n>kit[key]*items.get(key).pack)invalid()
  return state
}

// До первого выстрела показываем предполагаемую зарядку, не резервируя
// патроны за каждым оружием одного калибра. null — явный ручной учёт.
export function magazine(h,weapon,slot=slotFor(h,weapon)){
  if(!weapon.parent&&!weapon.sharedMagazine&&h.mounts[slot])weapon=mountedWeapon(items.get(weapon.key),h.mounts,slot)
  const loaded=h.ammo.mags[slot]
  const limit=capacity(weapon,h.mounts,slot)
  if(weapon.thrown)return {slot,limit:0,qty:stock(h,weapon.key).reserve,key:weapon.key,choices:[],manual:false}
  if(loaded?.broken)return {slot,limit,qty:0,choices:[],manual:false,broken:true}
  if(weapon.prefilled)return {slot,limit,key:weapon.prefilled,qty:loaded?.qty??limit,choices:[],manual:false}
  if(weapon.battery)return {slot,limit,qty:loaded?.qty??limit,choices:[],manual:false}
  const choices=Object.keys(h.kit).filter(k=>matchesAmmo(weapon,items.get(k)))
  if(weapon.includedRound&&loaded===undefined)return {slot,limit,key:weapon.includedRound,qty:1,choices,manual:false,included:true}
  const first=choices.find(k=>stock(h,k).reserve>0)||choices[0]
  const manual=loaded===null||!first&&!weapon.includedRound
  const key=loaded===undefined?first:loaded?.key
  const supply=key?stock(h,key).reserve:0
  const size=magLimit(weapon,h.mounts,slot,items.get(key))
  const qty=size?loaded?.qty??Math.min(size,supply):supply
  return {slot,limit:size,choices,manual,key,qty,initial:loaded===undefined,mixed:loaded?.mixed}
}
export function selectGun(h,weapon,n){
  if(weapon.thrown||!Number.isInteger(n)||n<1||n>h.kit[weapon.key])return
  h.ammo.active[weapon.key]=n
}
export function reload(h,weapon,key){
  weapon=weapon?.skill&&weapon.caliber&&combatWeapon(h,weapon.key)
  if(!weapon)return 'Нет такого оружия.'
  const slot=slotFor(h,weapon),old=h.ammo.mags[slot]
  if(weapon.thrown||weapon.prefilled||old?.broken)return 'Это оружие нельзя перезарядить.'
  if(weapon.includedRound&&(old===undefined||old?.qty))return 'Извлечение ракеты уничтожит оружие. Сначала сделайте выстрел.'
  if(weapon.battery)delete h.ammo.mags[slot]
  else if(key==='manual')h.ammo.mags[slot]=null
  else if(key==='')h.ammo.mags[slot]={key:'',qty:0}
  else if(weapon.mix&&key?.startsWith('pick:')){
    const next=key.slice(5)
    if(!old?.mixed?.includes(next))return 'Такого патрона нет в оружии.'
    old.key=next
  }else if(weapon.mix&&key?.startsWith('add:')){
    const next=key.slice(4)
    if(!h.kit[next]||!matchesAmmo(weapon,items.get(next)))return 'Боеприпасы не подходят.'
    if(!stock(h,next).reserve)return 'Запас исчерпан.'
    if(old?.qty>=weapon.mag)return 'В оружии нет места.'
    const mixed=old?.mixed?.slice()||Array(old?.qty||0).fill(old?.key)
    mixed.push(next)
    if(weapon.mixLimit&&new Set(mixed).size>weapon.mixLimit)return 'Допускается не больше '+weapon.mixLimit+' типов боеприпасов.'
    h.ammo.mags[slot]={key:next,qty:mixed.length,mixed}
  }else{
    if(!h.kit[key]||!matchesAmmo(weapon,items.get(key)))return 'Боеприпасы не подходят.'
    const available=stock(h,key).reserve+(old?.mixed?old.mixed.filter(k=>k===key).length:old?.key===key?old.qty:0)
    if(!available)return 'Запас исчерпан.'
    h.ammo.mags[slot]={key,qty:Math.min(available,magLimit(weapon,h.mounts,slot,items.get(key)))}
  }
  return ''
}
export function returnAmmo(h,item,n){
  if(item.pack){
    if(stock(h,item.key).reserve<item.pack)return 'Для возврата нужна целая упаковка в запасе. Проверьте магазины и расход.'
    if(!n)for(const mag of Object.values(h.ammo.mags))if(mag?.key===item.key)mag.key=''
  }else if(item.skill&&(item.caliber||item.power)){
    const slot=item.key+':'+(n+1)
    if(h.ammo.mags[slot]?.broken)return 'Уничтоженное оружие нельзя вернуть.'
    delete h.ammo.mags[slot]
    for(const key of Object.keys(h.ammo.mags))if(key.startsWith(slot+':'))delete h.ammo.mags[key]
    delete h.mounts[slot]
    if(h.ammo.active[item.key]>n)delete h.ammo.active[item.key]
  }
  return ''
}
export function recoverArrows(h,key){
  delete h.ammo.spent[key==='hypoArrow.arrow'?key:'basic.arrow']
}
export function shotCost(weapon,mode,mag){
  if(weapon.referee)return 2
  if(weapon.id==='zhuo')return 8
  if(mode==='single'&&(weapon.triple||weapon.id==='omaha'&&weapon.charged))
    return mag.qty&&!mag.manual?Math.min(mag.qty,3):3
  if(mode==='single')return 1
  if(mode==='burst')return weapon.id==='microCutie'?Math.max(4,mag.qty):weapon.burst
  if(weapon.id==='teenDreem')return Math.max(2,mag.qty)
  if(weapon.id==='pepperShaker'&&mode==='suppress')return 10
  if(weapon.autoOnly)return weapon.autoCost||20
  return mode==='auto'&&weapon.autoCost||10
}
export function ammoBonus(round,mode,aim){
  if(round?.id==='rupture')return -2
  if(round?.id==='precisionAmmo'&&mode==='single')return aim?2:1
  if(round?.id==='tracer'&&mode==='auto')return 1
  return 0
}
export function planShot(h,weapon,mode='single',band,dodge,supported=false,aim,options={}){
  weapon=weapon?.skill&&weapon.caliber&&combatWeapon(h,weapon.key)
  if(!weapon)return {error:'Выберите дальнобойное оружие.'}
  const error=weaponRequirement(h,weapon)
  if(error)return {error}
  if(weapon.id==='m04'&&h.ammo.mags[jamSlot(h,weapon)])return {error:'Оба режима M-04 заблокированы. Устраните клин действием.'}
  const power=weapon.modeKey==='rail'?powerLeft(h,weapon):undefined
  if(power===0)weapon=combatWeapon(h,weapon.sharedMagazine)
  if(weapon.id==='zhuo'&&weapon.rebuild!=='smart')return {error:'Для Zhuo верните умное переоснащение.'}
  if(weapon.rebuild==='smart'&&!connected(h))return {error:'Для умного оружия нужен свободный личный порт, сетевой разъём или смартлинк.'}
  if(weapon.smart&&!connected(h))return {error:'Нужен нейролинк и свободный интерфейсный разъём или подкожный захват.'}
  if(weapon.connections&&!connected(h,weapon.connections))return {error:'Нужны два свободных интерфейсных разъёма или подкожных захвата.'}
  const body=Math.max(equippedBody(h),activeAcpa(h)?.body||0)
  if(weapon.minBody&&body<weapon.minBody&&(!supported||weapon.id==='deathwind'&&body<weapon.prone))
    return {error:'Требуется ТЕЛО '+weapon.minBody+(weapon.id==='deathwind'?' или ТЕЛО 12 лёжа.':weapon.prone?'+, крепление или положение лёжа.':' или крепление.')}
  if(weapon.id==='scatterRatter'){
    if(options.previous==='auto'&&mode==='single')return {error:'После автоогня в прошлом ходу одиночный выстрел недоступен.'}
    if(options.previous==='single')weapon={...weapon,bonus:1,low:false}
  }
  if(weapon.id==='deathwind'&&options.hot)weapon={...weapon,bonus:0,low:true}
  if(weapon.bowString&&options.kyudo)weapon={...weapon,kyudo:true,dice:items.get(weapon.key).dice}
  if(weapon.autoOnly&&mode!=='auto'&&mode!=='suppress'||mode==='suppress'&&!permitsSuppression(weapon))return {error:'Режим недоступен.'}
  const burst=mode==='burst',singleShot=mode==='single'||burst
  if(burst&&!weapon.burst||!singleShot&&(!['auto','suppress'].includes(mode)||!rangesFor(weapon,'auto')))return {error:'Режим недоступен.'}
  const ricochet=weapon.rebuild==='power'&&!!options.ricochet&&mode!=='suppress'
  if(weapon.rebuild==='tech'&&options.charged&&mode!=='suppress')
    weapon={...weapon,charged:true,rof:weapon.id==='omaha'?2:1}
  const mag=magazine(h,weapon),round=items.get(mag.key),cost=shotCost(weapon,mode,mag)
  if(weapon.rocketMode&&launchedRocket(weapon,round)){
    if(!singleShot)return {error:'Умные ракеты допускают только одиночные атаки.'}
    weapon={...weapon,skill:'Тяжёлое оружие'}
  }
  if(weapon.triple&&cost<3)weapon={...weapon,short:true}
  if(weapon.id==='unity'&&aim)weapon={...weapon,aimed:true}
  const skill=singleShot?weapon.skill:'Автоогонь'
  if(round?.id==='precisionAmmo'&&!roleRank(h,'solo')&&!(h.skills[skill]>=7))
    return {error:'Для высокоточных боеприпасов нужен навык «'+skill+'» уровня 7+ или Боевое чутьё.'}
  let drug,doses=0
  if(round?.id==='airburst'||round?.id==='hypoArrow'&&options.drug){
    drug=streetDrugs.find(row=>row.id===options.drug)
    doses=round.id==='airburst'?3:1
    if(!drug||doseCount(h.street,h.kit,drug.id)<doses)return {error:'Выберите уличный наркотик · необходимо доз '+doses+'.'}
  }
  if(mag.broken)return {error:'Оружие уничтожено.'}
  if(weapon.battery&&!mag.qty)return {error:weapon.id==='fisherKitty'?'Втяните гарпуны.':'Замените или зарядите аккумуляторный блок.'}
  if(weapon.prefilled&&!mag.qty)return {error:'Одноразовый магазин пуст. Стрелять больше нельзя.'}
  if(weapon.thrown&&!mag.qty)return {error:'Запас исчерпан.'}
  if(!mag.manual&&mag.qty<cost)return {error:'Нужно '+cost+' шт. Перезарядите оружие или пополните запас.'}
  if(ammoType(round)==='smart'&&!hasOptics(h,'target')&&!(weapon.rocketMode&&launchedRocket(weapon,round)))return {error:'Умные боеприпасы требуют прицельный модуль.'}
  if(aim!==undefined){
    if(mode!=='single'||!aimZones(weapon,round).includes(aim?.zone))return {error:'Такой прицельный выстрел недоступен.'}
    if(band===undefined)return {error:'Выберите дистанцию прицельного выстрела.'}
    if(aim.zone==='vehicle'&&dodge!==undefined)return {error:'Транспорт не уклоняется. Очистите поле Уклонения.'}
    if(aim.sp!==undefined&&(!Number.isInteger(aim.sp)||aim.sp<0||aim.sp>999))return {error:'Укажите целую ОС цели от 0 до 999.'}
    aim={zone:aim.zone,label:shotZones[aim.zone],sp:aim.sp}
  }
  const shot=pellets(weapon,round)
  const dodgePenalty=round?.id==='velocity'&&mode!=='suppress'?2:shot&&mode==='auto'&&weapon.slugAuto?3:0
  let dc,rangeDC
  if(mode!=='suppress'&&!weapon.contact){
    if(shot)rangeDC=13
    else if(band!==undefined)rangeDC=rangesFor(weapon,mode,round)[band]
    if((mode==='auto'||band!==undefined)&&(!Number.isInteger(band)||!Number.isInteger(rangeDC)||shot&&band!==0))
      return {error:'Выберите доступную дистанцию.'}
    if(dodge!==undefined&&(!Number.isInteger(dodge)||areaAttack(weapon,round)))
      return {error:'Проверьте результат Уклонения.'}
    if(!weapon.referee)dc=dodge===undefined?rangeDC:dodge-dodgePenalty
  }
  const ammoMod=ammoBonus(round,mode,aim)
  const bonus=aimBonus(h,weapon,mode,band)+(aim?targetingBonus(h):0)+ammoMod
  const recoil=weapon.recoilBody>body&&!supported?'body.6':weapon.id==='carnage'&&body<10?'body.9':
    weapon.id==='burya'&&!h.kit.muscle&&!Object.keys(h.kit).some(key=>key.startsWith('arm.')||key.startsWith('neoArm.'))?'body.6':''
  return {weapon,mode,band,dc,rangeDC,supported,bonus,aim,ricochet,aimPenalty:aim?8:ricochet?4:0,
    recoil:recoil&&!Object.hasOwn(h.trauma.wounds,recoil)?recoil:'',
    opposed:mode!=='suppress'&&dodge!==undefined,round,mag,cost,skill,drug,doses,ammoMod,dodgePenalty,
    power,burst,broken:weapon.id==='teenDreem'&&!singleShot,jam:weapon.id==='hellbringer'&&body<10}
}
// Только после всех кубиков атаки, включая дополнительный к10.
export function consumeShot(h,shot,face){
  const {mag,round,cost,weapon}=shot
  if(shot.drug){
    const error=spendDoses(h,shot.drug.id,shot.doses)
    if(error)return error
  }
  if(shot.power)h.ammo.mags[powerSlot(h,weapon)]={key:'',qty:shot.power-1}
  if(weapon.id==='m04'&&face===1){
    h.ammo.mags[jamSlot(h,weapon)]={key:'',qty:1}
    shot.locked=true
  }
  if(weapon.breakOnOne&&face===1)shot.broken=true
  if(weapon.id==='bubbaBuster'){
    const heat=mag.slot+':heat',qty=(h.ammo.mags[heat]?.qty||0)+1
    if(qty>=3){
      shot.broken=true
      delete h.ammo.mags[heat]
    }else h.ammo.mags[heat]={key:'',qty}
  }
  if(shot.broken)h.ammo.mags[mag.slot]={key:'',qty:0,broken:true}
  if(mag.included){
    if(!shot.broken)h.ammo.mags[mag.slot]={key:'',qty:0}
    return
  }
  if(weapon.battery||weapon.prefilled){
    h.ammo.mags[mag.slot]={key:'',qty:mag.qty-cost}
    return
  }
  if(!round)return
  h.ammo.spent[round.key]=(h.ammo.spent[round.key]||0)+cost
  if(shot.broken||weapon.thrown)return
  if(mag.mixed&&mag.qty>1){
    const mixed=mag.mixed.slice()
    mixed.splice(mixed.indexOf(round.key),1)
    h.ammo.mags[mag.slot]={key:mixed.includes(round.key)?round.key:mixed[0],qty:mixed.length,mixed}
    return
  }
  h.ammo.mags[mag.slot]={key:round.key,qty:weapon.mag?mag.qty-cost:0}
}
export const ammoEffects={
  toxin:'Сопротивление пыткам/наркотикам СЛ15. При провале 3к6 напрямую по ПЗ.',
  poison:'Сопротивление пыткам/наркотикам СЛ13. При провале 2к6 напрямую по ПЗ.',
  piercing:'Если броня пробита, она теряет 2 ОС.',
  smoke:'Дым на площади 10 × 10 м на минуту. Штраф за помеху обзору обычно −4.',
  fire:'Если урон прошёл сквозь броню, цель горит. До тушения теряет 2 ПЗ в конце каждого хода.',
  rubber:'Без критических травм и износа брони. Если у цели больше 1 ПЗ и урон снизил бы ПЗ ниже 0, остаётся 1 ПЗ.',
  flash:'Сопротивление пыткам/наркотикам СЛ15. При провале на минуту повреждены глаз и ухо без бонусного урона.',
  tear:'Живые глаза · Сопротивление пыткам/наркотикам СЛ13. При провале повреждение глаза на минуту без бонусного урона.',
  smart:'Нужен прицельный модуль. При промахе на 4 или меньше одиночным выстрелом доступен второй шанс с основой 10.',
  enhancedSmart:'Дым, туман и темнота не мешают. При промахе на 5 или меньше сразу повторите атаку без расхода патрона. Основа 14, сохраняются штрафы и можно потратить УДЧ.',
  sleep:'Сопротивление пыткам/наркотикам СЛ13. При провале цель падает и теряет сознание на минуту или до пробуждения.',
  expanding:'При травме «Инородное тело» определите ещё одну другую травму без бонусного урона.',
  emp:'Кибертехника СЛ15. При провале рефери отключает два устройства или импланта на минуту.'
}
export function damageProfile(weapon,round,burst=false,armored=false){
  const id=ammoType(round)
  const hit=burst?weapon.burst:launchedRocket(weapon,round)?8:weapon.id==='zhuo'?4:weapon.modeKey==='scrap'?4:round?.caliber==='shot'?3:
    weapon.short?weapon.dice-1:weapon.aimed&&weapon.id==='unity'?4:weapon.dice
  const dice=round?.ammoDice??({toxin:3,poison:2,smoke:0,co2:0,flash:0,tear:0,sleep:0,emp:0,hypoArrow:0,airburst:0})[id]??(id==='junk'&&armored?Math.max(1,hit-1):hit)
  const effect=weapon.id==='flamer'||weapon.id==='dragon'?weapon.tip:round?.id==='paintball'?
    (round.key==='paintball.acid'?'Кислота снимает 1 ОС в зоне попадания.':'Цель отмечена краской.'):
    burst&&weapon.id==='rapidResponder'&&id==='basic'?ammoEffects.piercing:weapon.referee?weapon.tip+' '+ammoEffects.piercing:
    [ammoEffects[id],round?.tip].filter(Boolean).join(' ')||weapon.attackTip||weapon.tip
  // Стр. 181 и 351. Яд и биотоксин наносят урон прямо по ПЗ без критических травм.
  const direct=id==='toxin'||id==='poison'
  return {dice,effect,direct,critical:!direct&&id!=='rubber'&&!weapon.noCrit}
}
export function shotOutcome({weapon,mode,round,dc,burst,retryAuto},total){
  const profile=damageProfile(weapon,round,burst)
  if(mode==='suppress')return {dice:0,effect:'Пешие цели в линии видимости до 25 м вне укрытия бросают ВОЛЮ + Концентрацию + к10 против результата. При провале следующее перемещение уходит на поиск укрытия. Если нужно, цель бежит.'}
  const missed=dc!==undefined&&total<=dc
  const retry=missed&&(ammoType(round)==='enhancedSmart'?mode!=='retry'&&dc-total<=5:
    (mode==='single'||mode==='burst')&&ammoType(round)==='smart'&&dc-total<=4)
  const scatter=missed&&!retry&&(explosive(weapon)||launchedRocket(weapon,round))
  const max=autoLimit(weapon)
  const limit=round?.id==='junk'?Math.min(max,Math.max(3,max-1)):max
  const multiplier=(mode==='auto'||retryAuto)&&!missed&&!pellets(weapon,round)?Math.min(limit,total-dc):0
  return {...profile,scatter,retry,multiplier,dice:missed&&!scatter?0:multiplier?2:profile.dice}
}
