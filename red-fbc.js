import {bodies} from './red-fbc-data.js'
import {kitItem} from './red-market.js'
import {equipment,emptyWear,maxHealth,healthFor,changeBackpack,readBackpack} from './red-gear.js'
import {netProblem} from './red-net-data.js'
import {leaveFactory,readPresets} from './red-net.js'
import {readTrauma,syncTrauma} from './red-trauma.js'
import {hasMaintenance} from './red-housing.js'
import {activeAcpa} from './red-acpa.js'

// Interface, 142–144. В активном kit находятся и штатные импланты.
// Снятые корпуса хранят только собственные импланты, износ и повреждения.
export const bioPrice=10000
const shellWear=['skinHead','skinBody','plateHead','plateBody']
const known=id=>typeof id==='string'&&Object.hasOwn(bodies,id)
const record=value=>!!value&&typeof value==='object'&&!Array.isArray(value)
const valid=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max
function invalid(){throw Error('Некорректная полная конверсия тела Cyberpunk RED.')}
function implants(raw){
  if(!record(raw))invalid()
  const kit={}
  for(const [key,n] of Object.entries(raw)){
    if(!kitItem(key)?.cyber||key==='neuroport'||!valid(n,1,999))invalid()
    kit[key]=n
  }
  return kit
}
function refittings(raw,model,kit){
  const result=implants(raw??{})
  for(const [key,n] of Object.entries(result)){
    if(kitItem(key).fbcOnly||!(kit?.[key]>=n+(bodies[model].kit[key]||0)))invalid()
  }
  return result
}
export function clampReserve(h){
  for(const [id,shell] of Object.entries(h.fbc?.reserve||{})){
    const hp=healthFor(bodies[id].body,h.stats.ВОЛЯ)
    shell.damage=Math.min(shell.damage,hp)
    syncTrauma(shell,hp)
  }
}
function reserveBody(h,model,raw){
  if(!record(raw)||!record(raw.wear)||typeof raw.platesOff!=='boolean')invalid()
  const kit=implants(raw.kit),wear={},platesOff=raw.platesOff
  if(raw.techSlots!==undefined&&!record(raw.techSlots))invalid()
  const techSlots={...raw.techSlots}
  // Нейропорт остаётся у владельца. Проверяем совместимость опций снятого
  // корпуса с портом, а реальное подключение и слоты — при переходе в него.
  const test={...h,edge:undefined,chromeMods:{},techSlots,fbc:{model,loss:4+bodies[model].loss},platesOff,
    kit:{...bodies[model].kit,...kit,...(techSlots.neural!=='link'&&{neuroport:1})},wear:emptyWear()}
  const g=equipment(test)
  if(g.problem||platesOff&&!g.durability.plateBody||!valid(raw.damage,0,maxHealth(test,g)))invalid()
  for(const key of shellWear){
    if(!valid(raw.wear[key],0,g.durability[key]))invalid()
    wear[key]=raw.wear[key]
  }
  for(const key of Object.keys(bodies[model].kit))if(kitItem(key).cyber&&!kit[key])invalid()
  const presets=readPresets(raw.presets)
  if(model!=='wiseman'&&Object.keys(presets).length)invalid()
  if(!valid(raw.spent,0,kit.empCoat||0))invalid()
  const refitted=refittings(raw.refitted,model,kit),granted={}
  readBackpack({kit,fbc:{model,refitted},granted},{granted:raw.granted})
  return {kit,techSlots,wear,platesOff,damage:raw.damage,trauma:readTrauma(raw.trauma),spent:raw.spent,presets,refitted,granted}
}
export function readFbc(raw,h,kit){
  if(raw==null)return null
  const {model,loss,bio,missed,fed,spent}=raw
  if(!record(raw)||!known(model)||!valid(bio,4,24)||!valid(loss,4+bodies[model].limitLoss,999999)||
    !valid(missed,0,2)||typeof fed!=='boolean'||fed&&missed||!valid(spent,0,999)||!record(raw.reserve))invalid()
  const reserve={}
  for(const [id,shell] of Object.entries(raw.reserve)){
    if(!known(id)||id===model)invalid()
    reserve[id]=reserveBody(h,id,shell)
  }
  const packed=implants(raw.packed)
  if(Object.keys(packed).some(key=>kitItem(key).fbcOnly))invalid()
  return {model,loss,bio,missed,fed,spent,reserve,packed,refitted:refittings(raw.refitted,model,kit)}
}
function saveShell(h,kit,presets,granted){
  const wear=Object.fromEntries(shellWear.map(k=>[k,h.wear[k]]))
  return {kit,techSlots:h.techSlots,wear,platesOff:h.platesOff,damage:h.damage,trauma:h.trauma,spent:h.fbc.spent,presets,refitted:h.fbc.refitted,granted}
}
// ПЧ, уже понесённая ранее, сохраняется даже после смены тела. Терапия
// ограничена только установленным сейчас оборудованием и Биосистемой.
function carryLoss(h,amount){
  const gear=equipment(h)
  const target=Math.max(gear.limitLoss,amount)
  h.fbc.loss+=Math.max(0,target-gear.loss)
  h.therapy.restored=Math.max(0,gear.loss-target)
}
export function bodyPrice(h,model){
  return h.fbc?.reserve[model]?0:bodies[model].price+(h.fbc?0:bioPrice)
}
export function transfer(h,model,bio=14){
  if(Object.keys(h.chromeMods||{}).length)return 'Перед сменой корпуса снимите улучшения киберимплантов.'
  if(h.edge?.berserk)return 'Сначала дождитесь восстановления Берсерка.'
  if([...Object.keys(h.mounts),...Object.keys(h.ammo.mags),...Object.keys(h.ammo.active),...Object.keys(h.guns.names)]
    .some(key=>key.startsWith('projectileSystem.')))return 'Перед операцией снимите Систему Запуска Снарядов и её модификации.'
  if(activeAcpa(h))return 'Перед операцией покиньте силовую броню.'
  if(Object.keys(h.missions?.active?.loans||{}).some(key=>kitItem(key).cyber))return 'Сначала верните импланты работодателю.'
  if(!known(model)||h.fbc?.model===model||!valid(bio,4,24))return 'Выберите другой корпус.'
  if(h.trauma.failed||h.fbc?.missed===2)return 'Установка недоступна после гибели персонажа.'
  if(h.net.online)return 'Перед операцией отключитесь от сети.'
  const cost=bodyPrice(h,model)
  if(h.money<cost)return 'Не хватает '+(cost-h.money)+' eb.'
  const old=equipment(h)
  const next=structuredClone(h),current=next.fbc,prior=current?.reserve[model],body=bodies[model]
  const removed={},granted={}
  for(const {item,n,included} of old.lines){
    const key=item.key
    if(item.id==='neuroport')continue
    if(item.cyber){
      // При первой конверсии возвращаем выдачу в рюкзак. Между корпусами
      // она остаётся вместе с остальными установленными опциями корпуса.
      const free=next.granted[key]||0
      if(free){
        if(current)granted[key]=free
        else{
          const error=changeBackpack(next,key,free)
          if(error)return error
        }
        delete next.granted[key]
      }
      if(current||n>free)removed[key]=current?n:n-free
      delete next.kit[key]
      if(next.creation)delete next.creation.issued[key]
      // У имплантированного Дугомёта встроенная батарея. Разъединяем её с листом.
      if(item.battery){
        delete next.ammo.active[key]
        delete next.ammo.mags[key+':1']
      }
    }else if(included){
      if(n===included)delete next.kit[key]
      else next.kit[key]-=included
    }
  }
  const presets=leaveFactory(next.net)
  if(current){
    current.reserve[current.model]=saveShell(next,removed,presets,granted)
    delete current.reserve[model]
  }else{
    next.fbc={bio,packed:removed,reserve:{},missed:0,fed:false}
  }
  const fbc=next.fbc
  // Модификации принадлежат конкретному корпусу. Нейропорт переезжает с владельцем.
  const portSlot=next.techSlots.neural==='neuroport'
  next.techSlots=prior?.techSlots||{}
  if(next.kit.neuroport||next.techSlots.neural==='neuroport')delete next.techSlots.neural
  if(portSlot)next.techSlots.neural='neuroport'
  fbc.model=model
  fbc.refitted=prior?.refitted||{}
  fbc.spent=prior?.spent||0
  fbc.loss=4+body.limitLoss
  for(const [key,n] of Object.entries(body.kit))next.kit[key]=(next.kit[key]||0)+n
  if(prior){
    Object.assign(next.kit,prior.kit)
    Object.assign(next.granted,prior.granted)
  }
  if(!next.kit[next.net.deck])next.net.deck=''
  next.net.presets=prior?.presets||{}
  next.platesOff=prior?.platesOff||false
  for(const key of shellWear)next.wear[key]=prior?.wear[key]||0
  next.trauma=prior?.trauma||readTrauma()
  next.damage=prior?.damage||0
  const gear=equipment(next)
  if(gear.problem)return gear.problem
  if(gear.lines.some(row=>row.n>999))return 'Слишком много одинаковых предметов.'
  const error=netProblem(next.net,next.kit,next.gloves,next.chair)
  if(error)return error
  const previous=old.loss-h.therapy.restored
  carryLoss(next,previous+(current?0:bio)+(prior?0:body.loss))
  next.money-=cost
  Object.assign(h,next)
  return ''
}

export function fitPacked(h,key){
  const item=kitItem(key)
  if(!h.fbc?.packed[key]||!item?.cyber)return 'Нет такого снятого импланта.'
  const kit={...h.kit,[key]:(h.kit[key]||0)+1}
  if(kit[key]>999)return 'Слишком много одинаковых имплантов.'
  const previous=equipment(h).loss-h.therapy.restored
  const refitted={...h.fbc.refitted,[key]:(h.fbc.refitted[key]||0)+1}
  const error=equipment({...h,kit,fbc:{...h.fbc,refitted}}).problem||netProblem(h.net,kit,h.gloves,h.chair)
  if(error)return error
  h.kit=kit
  h.fbc.refitted=refitted
  if(!--h.fbc.packed[key])delete h.fbc.packed[key]
  carryLoss(h,previous)
  return ''
}
export function repairBody(h,total){
  if(!h.fbc||!hasMaintenance(h)||h.trauma.failed||!Number.isInteger(total))return
  const hp=maxHealth(h,equipment(h)),before=h.damage
  h.damage=total>15?0:Math.min(before,Math.floor(hp/2))
  syncTrauma(h,hp)
  return before-h.damage
}
export function feedBio(h){
  if(!h.fbc||h.fbc.fed||hasMaintenance(h)||h.fbc.missed===2)return 'Раствор не требуется.'
  if(h.money<100)return 'Для раствора нужно 100 eb.'
  h.money-=100
  h.fbc.fed=true
  h.fbc.missed=0
  return ''
}
