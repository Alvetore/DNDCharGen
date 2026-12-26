import {wizardLevel14} from './dnd-14-tradition.js'
import {animate14,servantLimits14} from './dnd-14-servants.js'

// PHB 2014 pp. 118–119, 212. Command Undead and Animate Dead have
// independent targets, durations and limits. Only the former needs a save.
const hour=600
const valid=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const nameOf=value=>typeof value==='string'?value.normalize().trim().replace(/\s+/gu,' '):''
const same=(a,b)=>a.toLowerCase()===b.toLowerCase()
export const necromancyLevel14=h=>wizardLevel14(h,'necromancy')
const wizardDC=d=>d.magic.sources.find(s=>s.id==='wizard')?.dc
const validStats=t=>valid(t.int,1,30)&&valid(t.bonus,-99,99)

export function thralls14(d,level){
  const group=servantLimits14(d,animate14,level)[0]
  if(!group?.hp||!d.magic.slotPools.some(p=>p.level===level&&p.max))return
  const {create,renew,hp,damage}=group
  return {create,renew,hp,damage}
}

// Keep names as data, not object keys. A successful save forbids targeting
// that individual again, including after a long rest or loading a save.
export function readUndead14(h,data){
  if(!data||necromancyLevel14(h)<14)return null
  const immune=[],seen=new Set()
  if(Array.isArray(data.immune))for(const raw of data.immune){
    const name=nameOf(raw)
    if(!name||name.length>60||seen.has(name.toLowerCase()))continue
    seen.add(name.toLowerCase())
    immune.push(name)
  }
  const t=data.current,name=nameOf(t?.name)
  let current=null
  if(name&&name.length<=60&&!seen.has(name.toLowerCase())&&validStats(t)&&valid(t.dc,8,24)){
    if(t.int<12)current={name,int:t.int,bonus:t.bonus,dc:t.dc}
    else if(valid(t.left,1,hour)&&valid(t.due,0,Number.MAX_SAFE_INTEGER))
      current={name,int:t.int,bonus:t.bonus,dc:t.dc,left:t.left,due:t.due}
  }
  return current||immune.length?{current,immune}:null
}
export function syncUndead14(h,d){
  if(h.undead&&(!d.classic||necromancyLevel14(h)<14))h.undead=null
}

// At the end of each hour the creature may repeat its save. A rest can
// cross several boundaries. Queue the decisions instead of rolling for it.
export function tickUndead14(h,rounds){
  const state=h.undead,t=state?.current
  if(!t||t.int<12||!Number.isSafeInteger(rounds)||rounds<=0)return
  const elapsed=rounds-t.left
  const left=elapsed<0?-elapsed:hour-elapsed%hour
  const due=elapsed<0?t.due:Math.min(Number.MAX_SAFE_INTEGER,t.due+1+Math.floor(elapsed/hour))
  h.undead={...state,current:{...t,left,due}}
}

export function commandPlan14(h,d,input){
  if(!d.classic||necromancyLevel14(h)<14)return
  const previous=h.undead?.current
  if(input.repeat)return previous?.due?{target:previous,repeat:true,skipAll:input.skipAll}:undefined
  if(!d.canAct||h.damage>=d.hp)return {error:'Сейчас вы не можете действовать.'}
  if(!input.visible||h.conditions.includes('blinded'))return {error:'Выберите одну нежить, которую вы видите.'}
  if(!valid(input.distance,0,60))return {error:'Укажите дистанцию от 0 до 60 футов.'}
  const name=nameOf(input.name)
  if(!name||name.length>60)return {error:'Укажите уникальное имя цели длиной до 60 знаков.'}
  if(h.undead?.immune.some(n=>same(n,name)))return {error:'Эта цель уже преуспела в спасброске. Повторно выбрать её нельзя.'}
  if(!validStats(input))return {error:'Укажите Интеллект от 1 до 30 и бонус спасброска Харизмы от −99 до 99.'}
  if(previous?.due)return {error:'Сначала разрешите повторные спасброски прежней цели.'}
  if(previous&&!input.replace)return {error:'Подтвердите прекращение прежнего контроля.'}
  const dc=wizardDC(d)
  if(!valid(dc,8,24))return
  const target={name,int:input.int,bonus:input.bonus,dc}
  if(target.int>=12)Object.assign(target,{left:hour,due:0})
  return {target,repeat:false}
}

export function commandResult14(state,plan,faces){
  const {target,repeat}=plan
  if(repeat&&(!target.due||target!==state?.current))return
  const skip=repeat&&faces===null
  if(!skip&&(!Array.isArray(faces)||faces.length!==(target.int>=8?2:1)||!faces.every(n=>valid(n,1,20))))return
  const total=skip?null:Math.max(...faces)+target.bonus
  const passed=!skip&&total>=target.dc
  const immune=state?.immune||[]
  if(immune.some(n=>same(n,target.name)))return
  // Using the feature again ends the old command even if the new save
  // succeeds. Cancelling a dialog never reaches this point.
  const current=passed?null:repeat?{...target,due:skip&&plan.skipAll?0:target.due-1}:target
  return {total,passed,state:{current,immune:passed?[...immune,target.name]:immune}}
}
