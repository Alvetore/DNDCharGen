import {acpaModels,frames,shells,tuning} from './red-acpa-data.js'
import {items} from './red-market.js'
import {freePlugs} from './red-exotics.js'
import {roleRank} from './red-role-tables.js'
import {armorHit,takeHit} from './red-gear.js'
export {acpaModels}

const has=(obj,id)=>typeof id==='string'&&Object.hasOwn(obj,id)
const record=x=>x&&typeof x==='object'&&!Array.isArray(x)
const within=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const ready=row=>row&&!row.stage
const fresh=(id,issued=false)=>({id,issued,damage:0,wear:0,air:1440})
const parts=['weapons','implants']

// Установка в корпус не занимает личные слоты и не вызывает ПЧ.
// Сопряжённое оборудование ставится за цену одной стороны (пример на стр. 218).
// Справочник строим после инициализации Ночного рынка.
let catalog
export function acpaParts(){
  if(catalog)return catalog
  const weapons=new Map(),implants=new Map()
  for(const item of items.values()){
    if(item.skill&&!item.cyber&&['weapon','exotic','dlcWeapon','toggle','soloWeapon'].includes(item.section)){
      weapons.set(item.key,{...item,name:item.name+(item.label?' · '+item.label:'')})
    }
    if(!item.cyber||item.skin||item.plates||item.frame||item.fbcOnly||item.id==='integratedConductor'||item.option)continue
    const key=item.skillChip?item.key:item.id
    if(!implants.has(key))implants.set(key,{...item,key,name:item.name+(item.skillChip?' · '+item.label:''),
      price:item.price/(item.pair?2:1)})
  }
  return catalog={weapons,implants}
}
function fit(raw){
  if(!record(raw))return
  const result={},all=acpaParts()
  for(const key of parts){
    const list=raw[key]
    if(!Array.isArray(list)||list.length>6||!Array.from(list).every(k=>all[key].has(k)))return
    result[key]=[...list]
  }
  return result
}
function specData(raw){
  const mounts=fit(raw)
  if(!mounts||typeof raw.name!=='string'||!raw.name.trim()||raw.name.length>60||/[\u0000-\u001f]/.test(raw.name)||
     !has(frames,raw.frame)||!has(shells,raw.shell)||!record(raw.tuning))return
  const choices={}
  for(const id of Object.keys(tuning)){
    const choice=raw.tuning[id]
    if(choice!=='A'&&choice!=='B')return
    choices[id]=choice
  }
  return {name:raw.name.trim(),frame:raw.frame,shell:raw.shell,tuning:choices,...mounts}
}
function componentCosts(next,old={}){
  const costs=[]
  for(const key of parts){
    const available=[...(old[key]||[])]
    for(const id of next[key]){
      const i=available.indexOf(id)
      if(i!==-1)available.splice(i,1)
      else costs.push(acpaParts()[key].get(id).price)
    }
  }
  return costs
}
export function designAcpa(raw){
  const spec=specData(raw)
  if(!spec)return {error:'Проверьте название, раму, оболочку, четыре настройки и бортовое оснащение.'}
  const frame=frames[spec.frame],shell=shells[spec.shell],{acceleration,hydraulics,agility,mass}=spec.tuning
  const hp=frame.hp+shell.hp-(acceleration==='A'?7:0)-(agility==='A'?7:0)+(mass==='A'?7:0)
  const move=frame.move+shell.move-(hydraulics==='B'?1:0)+(mass==='B'?1:0)
  const costs=componentCosts(spec),components=frame.price+shell.price+costs.reduce((sum,n)=>sum+n,0)
  const highest=Math.max(frame.price,shell.price,...costs)
  return {...spec,hp,sp:shell.sp-(hydraulics==='A'?1:0),body:frame.body,move,
    dex:acceleration==='A'?0:-1,ref:agility==='A'?0:-1,
    price:4000+components+500*costs.length,components,
    availability:highest>=10000?'Супер роскошь':highest>=2000?'Роскошь':'Очень дорого'}
}

export function suitInfo(row){
  if(!row)return null
  const base=row.id==='custom'?designAcpa(row.spec):acpaModels[row.id]
  if(!base||base.error)return null
  return {...base,...row.modules,id:row.id,current:base.hp-row.damage,protection:base.sp-row.wear}
}
export function activeAcpa(h){
  const row=h.acpa?.suits[h.acpa.active]
  if(!ready(row))return null
  const suit=suitInfo(row)
  return suit?.current>0?suit:null
}
export function acpaImplant(h,id){
  return !!activeAcpa(h)?.implants.includes(id)
}
export function acpaProblem(h){
  if(h.chair)return 'Сначала встаньте с киберкресла.'
  if(h.net?.online)return 'Перед пилотированием отключитесь от сети.'
  if(!h.kit.link&&!h.kit.neuroport||freePlugs(h.kit,h.gloves)<2)return 'Для пилотирования нужны нейролинк и два свободных интерфейсных разъёма.'
  return ''
}
export function pilotStats(h,effective){
  const suit=activeAcpa(h)
  if(suit){
    effective.ТЕЛО=Math.max(effective.ТЕЛО,suit.body)
    effective.РЕФ+=suit.ref
    effective.ЛВК+=suit.dex
    effective.СКО+=suit.move
  }
  return effective
}
export function acpaDodge(h,d){
  const suit=activeAcpa(h)
  if(!suit||!d.trauma.evade)return false
  return suit.move>=3||roleRank(h,'solo')>=6||
    d.effective.РЕФ>=8&&suit.ref>=0&&!!(d.gear.count.reflexCoProcessor||suit.implants.includes('reflexCoProcessor'))||
    d.effective.ЛВК>=8&&suit.ref>=0&&suit.dex>=0&&suit.move>=0
}
export function pilotAcpa(h,index){
  if(index===-1){
    h.acpa.active=-1
    return ''
  }
  if(h.acpa.active!==-1)return 'Сначала покиньте другую силовую броню.'
  const row=h.acpa.suits[index]
  if(!within(index,0,h.acpa.suits.length-1)||!ready(row)||!suitInfo(row).current)return 'Нужна исправная силовая броня.'
  if(h.trauma?.failed)return 'Пилот погиб.'
  const error=acpaProblem(h)
  if(error)return error
  h.acpa.active=index
  return ''
}

// Стр. 215. Нагрузка принадлежит пилоту, а кислород хранится отдельно у каждого костюма.
export const acpaPenalty=h=>h.acpa?.fatigue||0
export function logAcpaTime(h,minutes,air=true){
  const state=h.acpa,row=state.suits[state.active]
  if(!activeAcpa(h)||!within(minutes,1,1440-state.minutes))return 'Укажите время в пределах текущих суток.'
  if(air&&minutes>row.air)return 'Не хватает кислорода. Заправьте баллоны в атмосфере.'
  if(air)row.air-=minutes
  state.minutes+=minutes
  const adapted=h.fbc||roleRank(h,'nomad')>=4||roleRank(h,'netrunner')>=4
  const penalty=state.minutes>480?2:state.minutes>240&&!adapted?1:0
  state.fatigue=Math.max(state.fatigue,penalty)
  return ''
}
export function endAcpaDay(h,rest){
  if(!h.acpa)return
  h.acpa.minutes=0
  if(rest)h.acpa.fatigue=0
}
export function hitAcpa(h,amount,kind='normal',critical=false,deflection=0){
  const suit=activeAcpa(h)
  if(!suit||!within(amount,1,999)||!['normal','melee','piercing','direct'].includes(kind))return
  const row=h.acpa.suits[h.acpa.active]
  const {absorbed,damage:through,wear}=armorHit(suit.protection,amount,kind)
  const deflected=Math.min(through,Math.max(0,deflection||0)),damage=through-deflected
  row.damage=Math.min(suit.hp,row.damage+damage)
  row.wear+=wear
  const destroyed=row.damage===suit.hp
  if(destroyed)h.acpa.active=-1
  const feedback=critical&&!h.fbc?5:0
  if(feedback)takeHit(h,'body',feedback,'direct')
  return {absorbed,damage,wear,feedback,destroyed,...(deflected?{deflected}:{})}
}

export function buyAcpa(h,id,raw){
  const custom=id==='custom'
  const spec=custom?specData(raw):null
  const suit=spec?designAcpa(spec):has(acpaModels,id)&&acpaModels[id]
  if(!suit||suit.error)return 'Проверьте комплектацию силовой брони.'
  if(h.money<suit.price)return 'Не хватает '+(suit.price-h.money)+' eb.'
  h.money-=suit.price
  h.acpa.suits.push({...fresh(id),...(spec?{spec}:{})})
  return ''
}
export function issueAcpa(h,id){
  if(!has(acpaModels,id))return 'Неизвестная модель.'
  h.acpa.suits.push(fresh(id,true))
  return ''
}
function removeAcpa(h,index,issued){
  if(!within(index,0,h.acpa.suits.length-1)||h.acpa.suits[index].issued!==issued)return 'Силовая броня недоступна.'
  if(!issued&&h.acpa.active===index)return 'Сначала покиньте силовую броню.'
  if(h.acpa.active===index)h.acpa.active=-1
  if(h.acpa.active>index)h.acpa.active--
  h.acpa.suits.splice(index,1)
  return ''
}
export const returnAcpa=(h,index)=>removeAcpa(h,index,true)
export const discardAcpa=(h,index)=>removeAcpa(h,index,false)

// Стр. 216. При повторе храним оплаченные компоненты до успешной сборки.
export function repairQuote(row){
  if(!ready(row)||!row.damage&&!row.wear)return null
  const suit=suitInfo(row)
  if(!suit.current)return {dc:17,time:'1 неделя',half:'½ недели'}
  if(suit.current*2<suit.hp)return {dc:13,time:'1 день',half:'½ дня'}
  return {dc:9,time:'4 ч',half:'2 ч'}
}
const workTitles={repair:'Модульный ремонт',assemble:'Сборка',build:'Сборка',strip:'Разборка',refit:'Переоснащение'}
export function planAcpaWork(h,op,index,raw,own=false){
  const row=op==='build'?null:h.acpa.suits[index]
  if(!has(workTitles,op)||op!=='build'&&(!row||!within(index,0,h.acpa.suits.length-1)))return {error:'Выберите силовую броню.'}
  if(h.acpa.active!==-1)return {error:'Сначала покиньте силовую броню.'}
  if(op!=='repair'&&row?.issued)return {error:'Выданную броню можно только ремонтировать.'}
  const work={op,index:row?index:h.acpa.suits.length,row,spend:0,title:workTitles[op],dc:24,time:'24 ч',half:'12 ч'}
  if(op==='repair'){
    const quote=repairQuote(row)
    if(!quote)return {error:'Нет повреждений для ремонта.'}
    Object.assign(work,quote)
  }else if(op==='refit'){
    if(!ready(row)||!suitInfo(row).current)return {error:'Сначала соберите или почините броню.'}
    const next=row.pending||fit(raw)
    if(!next)return {error:'Проверьте бортовое оснащение.'}
    const current=suitInfo(row)
    if(parts.every(key=>next[key].length===current[key].length&&next[key].every((id,i)=>id===current[key][i])))
      return {error:'Измените бортовое оснащение.'}
    work.dc=21
    work.modules=next
    if(!own&&!row.pending)work.spend=componentCosts(next,current).reduce((sum,n)=>sum+n,0)
  }else if(op==='strip'){
    if(!roleRank(h,'tech'))return {error:'Для разборки нужен Техник.'}
    if(!ready(row)||row.damage||row.wear||row.pending)return {error:'Завершите сборку, ремонт и переоснащение.'}
  }else{
    if(!roleRank(h,'tech'))return {error:'Для самостоятельной сборки нужен Техник.'}
    if(op==='build'){
      const spec=specData(raw)
      if(!spec)return {error:'Проверьте проект костюма.'}
      work.spec=spec
      work.spend=2000+(own?0:designAcpa(spec).components)
    }else{
      if(!row.stage)return {error:'Броня уже собрана.'}
      if(row.stage==='parts')work.spend=2000
    }
  }
  if(work.spend>h.money)return {error:'Не хватает '+(work.spend-h.money)+' eb.'}
  return work
}
export function finishAcpaWork(h,plan,total){
  if(!plan||plan.error||!Number.isSafeInteger(total)||!has(workTitles,plan.op)||
     (h.acpa.suits[plan.index]??null)!==plan.row||h.money<plan.spend||h.acpa.active!==-1)
    return {error:'Проверьте броню и стоимость работы.'}
  const success=total>plan.dc,{op}=plan
  h.money-=plan.spend
  const row=plan.row||{...fresh('custom'),spec:plan.spec}
  if(op==='build')h.acpa.suits.push(row)
  if(op==='assemble'||op==='build'){
    if(success)delete row.stage
    else row.stage='building'
  }else if(op==='strip'&&success)row.stage='parts'
  else if(op==='refit'){
    if(success){
      row.modules=plan.modules
      delete row.pending
    }else row.pending=plan.modules
  }else if(op==='repair'&&success)row.damage=row.wear=0
  return {success,time:success?plan.time:plan.half}
}

export function readAcpa(raw,h){
  if(raw===undefined)return {suits:[],active:-1,minutes:0,fatigue:0}
  const invalid=()=>{throw Error('Некорректная силовая броня Cyberpunk RED.')}
  if(!record(raw)||!Array.isArray(raw.suits)||!within(raw.active,-1,raw.suits.length-1)||
     !within(raw.minutes,0,1440)||!within(raw.fatigue,0,2)||raw.minutes>480&&raw.fatigue!==2)invalid()
  const suits=Array.from(raw.suits,source=>{
    if(!record(source)||typeof source.issued!=='boolean'||!within(source.air,0,1440))invalid()
    const {id,issued,air,damage,wear,stage}=source
    const row={id,issued,air,damage,wear}
    if(id==='custom'){
      if(issued||!(row.spec=specData(source.spec)))invalid()
    }else if(!has(acpaModels,id)||source.spec!==undefined)invalid()
    if(stage!==undefined){
      if(issued||!['building','parts'].includes(stage)||damage||wear)invalid()
      row.stage=stage
    }
    for(const key of ['modules','pending'])if(source[key]!==undefined){
      if(issued||key==='pending'&&stage||!(row[key]=fit(source[key])))invalid()
    }
    const suit=suitInfo(row)
    if(!within(damage,0,suit.hp)||!within(wear,0,suit.sp))invalid()
    return row
  })
  const {active,minutes,fatigue}=raw
  const state={suits,active,minutes,fatigue}
  if(active!==-1&&(!activeAcpa({acpa:state})||!h||acpaProblem(h)))invalid()
  return state
}
