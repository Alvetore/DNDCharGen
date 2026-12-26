import {classes14} from './dnd-14-classes.js'
import {readFocusChecks14} from './dnd-14-effects.js'
import {enchantmentName14} from './dnd-14-enchantment.js'

const origins=classes14.find(c=>c.id==='sorcerer').sub
// Match the default origin used by career14 when no choice has been saved yet.
const level=h=>h?.system==='dnd5e14'&&(origins[h.subclasses.sorcerer]||origins[0]).id==='draconic'?
  h.path.filter(id=>id==='sorcerer').length:0
export const hasWings14=h=>level(h)>=14
export const hasPresence14=h=>level(h)>=18
export function ancestorElement14(d){
  if(d.jobs.some(j=>j.sub?.id==='draconic'&&j.levels>=6))return d.selected.dragon.split(' · ')[1]
}

export const readWings14=(h,value)=>value===true&&hasWings14(h)?true:null

// Only sprouting wings requires suitable armor. The wings last until dismissed.
// Copy the final speed so haste, exhaustion and immobilization apply exactly once.
export function applyDraconic14(h,d){
  if(h.affinity){
    const element=ancestorElement14(d)
    if(!element||h.affinity.type!==element)h.affinity=null
    else{
      const type=element[0].toUpperCase()+element.slice(1)
      if(!d.wards.resist.includes(type))d.wards.resist.push(type)
    }
  }
  h.wings=readWings14(h,h.wings)
  if(h.wings)d.effects.dragonWings=d.speed
  if((presence14(h)||h.presenceImmunity?.length)&&!hasPresence14(h)){
    if(presence14(h))h.focus=null
    h.presenceImmunity=[]
  }
}

const day=14400
export const presence14=h=>h.focus?.id==='draconic-presence'?h.focus:null
const same=(a,b)=>a.toLowerCase()===b.toLowerCase()
export const presenceImmune14=(h,name)=>h.presenceImmunity.some(e=>same(e.name,name))
export const presenceTime14=h=>h.presenceImmunity?.reduce((max,e)=>Math.max(max,e.left),0)||0

// Immunity is shared by both modes and lasts a full day from each success,
// independently of concentration or rest.
export function readPresenceImmunity14(h,rows){
  if(!Array.isArray(rows)||!hasPresence14(h))return []
  const found=new Map()
  for(const row of rows){
    const name=enchantmentName14(row?.name),left=row?.left
    if(!name||!Number.isInteger(left)||left<1||left>day)continue
    if(!found.has(name.toLowerCase()))found.set(name.toLowerCase(),{name,left})
  }
  return [...found.values()]
}

export function readPresence14(h,data){
  if(data?.id!=='draconic-presence'||!hasPresence14(h))return null
  const {id,mode,left}=data
  if(!['awe','fear'].includes(mode)||!Number.isInteger(left)||left<1||left>10)return null
  const affected=[],seen=new Set(h.presenceImmunity.map(e=>e.name.toLowerCase()))
  if(Array.isArray(data.affected))for(const raw of data.affected){
    const name=enchantmentName14(raw)
    if(!name||seen.has(name.toLowerCase()))continue
    seen.add(name.toLowerCase())
    affected.push(name)
  }
  return {id,mode,left,checks:readFocusChecks14(data.checks),affected}
}

export function tickDraconic14(h,rounds){
  if(h.affinity&&(h.affinity.left-=rounds)<=0)h.affinity=null
  if(h.presenceImmunity?.length)h.presenceImmunity=h.presenceImmunity.filter(e=>(e.left-=rounds)>0)
}

export function presenceSave14(h,name,passed,conditionImmune){
  const aura=presence14(h)
  if(!aura||presenceImmune14(h,name))return
  const i=aura.affected.findIndex(s=>same(s,name))
  if(passed||conditionImmune){
    if(i>=0)aura.affected.splice(i,1)
    if(passed)h.presenceImmunity.push({name,left:day})
  }else if(i<0)aura.affected.push(name)
}
