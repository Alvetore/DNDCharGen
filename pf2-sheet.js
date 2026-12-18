import {moves,rollSpellEffect,strikeDamage} from './pf2.js'
import {battleState} from './pf2-combat.js'
import {spells} from './pf2-play.js'
import {curseLimit,isHealing} from './pf2-spellcasting.js'
import {spellCost,collectionSlot} from './pf2-magic.js'
import {spellPool} from './pf2-archetype-magic.js'
import {giftFor} from './pf2-innate.js'
import {partnerChecks,partnerInfo,damageRoll} from './pf2-companions.js'
import {dice,sign} from './rules.js'

// Keep the real turn intact. Ignore its target, temporary bonuses and action
// history when calculating the sheet, including spells and companion stats.
export function sheetHero(h){
  const battle={...h.battle},initial=battleState(h.profession)
  for(const key of ['rage','fatigued','prey','panache','trance','psyche','strain','drive','power','boost','exposed','empower','spark','aura']){
    if(key in battle)battle[key]=initial[key]
  }
  return {...h,log:[],manual:0,battle,magic:h.magic&&{...h.magic,anthem:0}}
}

export function sheetRoll(h,d,value,roll=dice){
  const [type,key,index]=value.split(':')
  const rolled=[]
  const die=n=>{
    const v=roll(n)
    rolled.push('к'+n+' → '+v)
    return v
  }
  const check=(title,bonus)=>{
    const face=die(20)
    return {title,formula:'к20 '+sign(bonus),total:face+bonus,face,rolled}
  }
  const amount=(title,total)=>({title,total,rolled})
  if(type==='check'){
    const t=d.checks[Number(key)]
    if(t)return check(t.key,t.bonus)
  }
  if(type==='attack'&&['0','1','2'].includes(key))return check(d.w.name,d.baseAttack-Number(key)*d.combat.penalty)
  if(type==='damage')return amount(key==='crit'?'Критический урон':'Урон',strikeDamage(h,d,key==='crit',die).damage)
  if(type==='spellAttack'&&d.magic){
    if(key==='focus'){
      const row=d.magic.rows[Number(index)]
      return row?.grant&&spells[row.key].attack?check('Атака заклинанием фокусировки',row.attack):undefined
    }
    if(key==='innate'){
      const row=d.magic.rows[Number(index)]
      return row?.innate?check('Атака врождённым заклинанием',row.attack):undefined
    }
    if(key&&!Object.hasOwn(d.magic.sources,key))return
    return check('Атака заклинанием',(key?d.magic.sources[key]:d.magic).attack)
  }
  if(type==='spell'){
    const row=d.magic?.rows[Number(key)]
    if(!row)return
    const s=spells[row.key],cost=spellCost(s,Number(index))
    if(cost===null)return
    const item={cost}
    rollSpellEffect(h,d,row,item,2,die)
    if(item.amount==null)return
    const healing=row.key==='heal'||row.key==='harm'
    const result=amount(s.name,item.amount)
    if(healing&&cost===2)result.note='При лечении за два действия добавьте '+8*row.rank+' ПЗ.'
    else if(isHealing(row.key))result.note='Восстановление ПЗ'
    return result
  }
  if(type==='petAttack'||type==='petDamage'||type==='petCheck'){
    const p=partnerInfo(h,d,key)
    if(!p)return
    if(type==='petCheck'){
      const t=partnerChecks(p)[Number(index)]
      return t&&check(...t)
    }
    const a=p.attacks[Number(index)]
    if(a)return type==='petAttack'?check(a.name,a.base):amount('Урон · '+a.name,damageRoll(h,p,a,false,die))
  }
}

// Counters show what remains. Curse and thralls show their actual value.
export function sheetCounters(h,d){
  const list=[]
  const add=(field,label,max,used=true,magic=false)=>{
    if(!max)return
    const obj=magic?h.magic:h.battle
    const current=Number(obj[field])
    list.push({field,label,max,value:used?max-current:current,used,magic})
  }
  if(d.resources){
    add('vials','Склянки',d.resources.vials)
    add('prepared','Заготовки',d.resources.prepared)
  }
  if(h.profession==='oracle')add('curse','Проклятие',curseLimit(h),false)
  if(h.profession==='necromancer')add('thralls','Трэллы',99,false)
  if(d.magic){
    add('focusUsed','Фокус',d.magic.focusMax,true,true)
    if(d.magic.font!==null)add('fontUsed','Источник',d.magic.fontMax,true,true)
    if(h.profession==='wizard')add('bondUsed','Магическая связь',1,true,true)
  }
  return list
}

// Undo owns the resources spent in the suspended turn. Never erase a log
// entry or double-refund it by changing a reserved balance on the sheet.
const reserved={
  focusUsed:m=>m.focus||m.id==='consumeThrall'||m.mode==='focus',
  fontUsed:m=>m.font,
  bondUsed:m=>m.bond,
  curse:m=>moves[m.id]?.curse,
  thralls:m=>m.thralls||m.id==='consumeThrall'||m.id==='returnThrall',
  vials:m=>m.id==='alchemy'
}
export function adjustSheet(h,d,value){
  const [field,step]=value.split(':')
  const delta=Number(step)
  if(![1,-1].includes(delta))return false
  if(/^\d+$/.test(field)){
    const row=d.magic?.rows[Number(field)]
    if(!row)return false
    if(row.innate){
      const gift=giftFor(h,row.innate)
      const locked=h.log.filter(x=>x.innate===row.innate).length
      if(!gift?.uses||gift.used-delta<locked||gift.used-delta>gift.uses)return false
      gift.used-=delta
      return true
    }
    if(row.source==='aura'){
      if(h.log.some(x=>x.id==='cast'&&x.aura===row.aura)||row.exhausted!==(delta>0))return false
      h.magic.auraSpent[row.aura]=delta>0?'':row.key
      return true
    }
    const spirit=row.source==='apparition'&&row.spirit!=null
    if(!spirit&&!['prepared','slot'].includes(row.source))return false
    const m=spellPool(h.magic,row.archetype),spent=spirit?m.spiritSpent:m.spent
    const ranks=spirit?m.spiritRanks:m.ranks
    const locked=i=>h.log.some(x=>x.id==='cast'&&x.archetype===row.archetype&&(spirit?x.spirit===i:x.slot===i||x.bond&&x.key===spent[i]))
    let slot=spirit?row.spirit:row.slot
    if(delta>0&&row.source!=='prepared'){
      slot=spent.findLastIndex((k,i)=>k&&ranks[i]===row.rank&&!locked(i)&&(!row.collection||collectionSlot(m,i)))
    }
    if(slot<0||locked(slot)||!!spent[slot]!==(delta>0))return false
    spent[slot]=delta>0?'':row.key
    return true
  }
  const counter=sheetCounters(h,d).find(c=>c.field===field)
  if(!counter||counter.value+delta<0||counter.value+delta>counter.max)return false
  if(reserved[field]&&h.log.some(reserved[field]))return false
  const obj=counter.magic?h.magic:h.battle
  const next=Number(obj[field])+(counter.used?-delta:delta)
  obj[field]=field==='bondUsed'?Boolean(next):next
  return true
}
