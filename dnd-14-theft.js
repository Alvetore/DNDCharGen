import {career14} from './dnd-14-career.js'
import {spells14} from './dnd-14-spells.js'

const byId=new Map(spells14.map(s=>[s.id,s]))
const duration=8*600
const eligible=d=>d.jobs.some(j=>j.sub?.id==='trickster'&&j.levels>=17)

// Spell Thief (PHB 2014 p. 98) asks what level the character can cast.
// An upcast spell assumes the level of its slot for this casting (p. 201).
// An expended slot still counts for this test, but cannot pay for a later cast.
export const theftLimit14=d=>Math.max(d.slots.length,d.pact?.level||0)

export function theftResult14(d,id,slot,save){
  if(!eligible(d))return
  const spell=byId.get(id)
  if(!spell)return {error:'Выберите заклинание противника.'}
  const level=slot==='base'?spell.level:/^[0-9]$/.test(slot)?Number(slot):NaN
  if(!Number.isInteger(level)||level<spell.level||!spell.level&&level)
    return {error:spell.level?'Укажите круг не ниже '+spell.level+'-го.':'Для заговора выберите базовый круг.'}
  if(!['passed','failed'].includes(save))return {error:'Отметьте результат спасброска заклинателя.'}
  const cancelled=save==='failed'
  const stolen=cancelled&&level>0&&level<=theftLimit14(d)
  return {spell,level,cancelled,theft:stolen?{id,level,left:duration}:null}
}

export function readTheft14(h,data,d){
  if(!data||!Number.isInteger(data.left)||data.left<1||data.left>duration||
    !Number.isInteger(data.level)||!data.level||h.spent.spellThief!==1)return null
  const result=theftResult14(d||career14(h,h.scores),data.id,String(data.level),'failed')
  return result?.theft?{...result.theft,left:data.left}:null
}

// Add temporary access only after all permanent choices have been resolved.
// Never turn a borrowed spell into a pick or a second copy of a known spell.
export function grantTheft14(h,d,sources){
  if(!h.theft)return
  h.theft=readTheft14(h,h.theft,d)
  if(!h.theft)return
  const src=sources.find(s=>s.id==='rogue')
  const spell=byId.get(h.theft.id)
  if(!src||src.spells.some(r=>r.spell===spell))return
  src.spells.push({spell,stolen:true,hint:'Похититель заклинаний · временно известно сверх лимита. Для применения нужна ячейка.'})
}
