import {calculate,dice,isDead,changeMagicItem,spend,resolveFocus} from './rules.js'
import {deviceExpert,spendItemCharges} from './dnd-gear-casting.js'
import {itemRecord} from './dnd-item-powers.js'

const amulet='Clockwork Amulet',ring='Ring of Evasion',sharpener='Mind Sharpener'
const is24=h=>h?.version===1&&(!h.system||h.system==='dnd5e24')
const remaining=item=>item.pools.find(p=>p.key==='charges')?.left
const eligible=(h,d)=>is24(h)&&!d.classic&&h.damage<d.hp&&!isDead(h,d)&&!d.conditions.has('incapacitated')

export const canSnare=(h,d)=>d.magicGear.snaring&&eligible(h,d)&&!d.effects.slow&&!d.effects.potionGas

// Intercept before the character's own defenses, temporary HP and concentration.
// The user confirms a free hand and reaction for the gloves. A trap needs neither.
export function interceptHit(h,d,amount,kind,roll=dice){
  if(!is24(h)||d.classic||!Number.isSafeInteger(amount)||amount<=0)return
  if(kind==='missile'&&canSnare(h,d)){
    const face=roll(10)
    if(!Number.isInteger(face)||face<1||face>10)return
    const reduction=Math.max(0,face+d.mods[1])
    const left=Math.max(0,amount-reduction)
    return {left,note:'Перчатки · к10 ['+face+'] с Ловкостью → −'+reduction+
      (left?'':' · можно поймать снаряд, если он помещается в руке')}
  }
  const thimble=d.magicGear.thimble
  if(kind!=='trap'||!thimble)return
  const record=itemRecord(h,thimble)
  const before=record?.trapDamage||0
  if(!record||thimble.trapHp!==30-before)return
  const taken=Math.min(thimble.trapHp,amount)
  record.trapDamage=before+taken
  return {left:amount-taken,note:'Напёрсток −'+taken+' · '+(record.trapDamage===30?'сломан':(30-record.trapDamage)+'/30 хитов'),
    undo(){if(before)record.trapDamage=before
      else delete record.trapDamage}}
}

// The amulet replaces the attack die before the roll. The other two items
// require a reaction after a failed save, which the player confirms.
export function rollItem(h,d,test){
  if(!test||!eligible(h,d))return
  const {kind,key}=test
  const attack=kind==='attack'?d.attacks[key]:kind==='cantrip'?d.cantrips[key]:
    kind==='spellAttack'?(typeof key==='object'?key:d.magic.sources[key]):kind==='strike'?key:null
  let name
  if(Number.isFinite(attack?.attack)&&!attack.save)name=amulet
  else if(d.effects.slow)return
  else if(key===1&&['saveRoll','magicSave','spellSave','conditionSave','poisonSave','charmSave'].includes(kind))name=ring
  else if(kind==='concentration'&&key===2&&h.focus?.checks?.[0])name=sharpener
  else return
  return d.magicGear.items.find(m=>m.active&&m.entry.en===name&&remaining(m)>0)
}

// Unlike the two reactions the ring spends Hit Dice, even if they do not
// rescue the save. Choose the entire cost before rolling either die.
export function focusItems(h,d){
  if(!is24(h)||!h.focus?.checks?.length)return []
  d??=calculate({...h})
  if(!eligible(h,d))return []
  const choices=[]
  const pools=d.resources.filter(r=>r.hitDie&&r.left)
  for(const item of d.magicGear.items){
    if(!item.active)continue
    const name=item.entry.en
    if(name===sharpener&&!d.effects.slow&&remaining(item))choices.push({key:'sharpener',item})
    if(name==="Scholar's Anchoring Bangle"&&!d.effects.slow&&!item.usedPowers.includes('focus'))
      choices.push({key:'bangle',item})
    if(name!=='Ring of Dedicated Focus'||h.focus.failedCheck?.ring)continue
    for(const [i,p] of pools.entries()){
      const one={pool:p,sides:p.hitDie,count:1}
      choices.push({key:p.key,item,dice:[one]})
      if(p.left>=2)choices.push({key:p.key+'+'+p.key,item,dice:[{...one,count:2}]})
      for(const q of pools.slice(i+1))
        choices.push({key:p.key+'+'+q.key,item,dice:[one,{pool:q,sides:q.hitDie,count:1}]})
    }
  }
  return choices
}

export function prepareFocusItem(h,key,tableTotal){
  const focus=h.focus,failed=focus?.failedCheck
  if(!failed||failed.dc!==focus.checks[0]||key==='sharpener')return
  const choice=focusItems(h).find(o=>o.key===key)
  if(!choice)return
  const {item,dice:groups=[]}=choice
  const base=failed.total??tableTotal
  if(groups.length&&(!Number.isSafeInteger(base)||base>=failed.dc))return
  const record=itemRecord(h,item),label=item.label||item.entry.name
  const queue=focus.checks.slice()
  let used=false
  return {label,dice:groups.map(({count,sides})=>({count,sides})),apply(roll=dice){
    if(used||h.focus!==focus||focus.failedCheck!==failed||focus.checks.length!==queue.length||
      queue.some((n,i)=>n!==focus.checks[i]))return
    used=true
    const now=focusItems(h).find(o=>o.key===key&&o.item.id===item.id)
    if(!now||!record||itemRecord(h,now.item)!==record)return
    if(key==='bangle'){
      if(!changeMagicItem(h,item.id,'usePower','focus'))return
      return {...resolveFocus(h,'keep'),message:label+' · Реакция использована, следующее применение на рассвете.'}
    }
    if(typeof roll!=='function'||now.dice.some(({sides,pool},i)=>sides!==groups[i].sides||pool.left!==groups[i].pool.left))return
    const rolls=groups.flatMap(g=>Array.from({length:g.count},()=>{
      const n=roll(g.sides)
      return Number.isInteger(n)&&n>=1&&n<=g.sides?n:null
    }))
    if(rolls.includes(null))return
    for(const {pool,count} of now.dice)spend(h,pool,count)
    const total=rolls.reduce((sum,n)=>sum+n,base)
    const message=label+' · '+[base,...rolls].join(' + ')+' = '+total
    if(total<failed.dc){
      failed.ring={base,rolls}
      if(focusItems(h).length)return {dc:failed.dc,pending:true,message}
    }
    return {...resolveFocus(h,total>=failed.dc?'keep':'fail'),message}
  }}
}

function currentRoll(h,test,id){
  if(!is24(h))return
  // calculate can end concentration and dismiss summons. Resolving the
  // pending save belongs to the caller, even if this choice has gone stale.
  const hero={...h},d=calculate(hero)
  const item=rollItem(hero,d,test)
  if(!item||item.id!==id)return
  // The amulet's daily use is represented by a counter, not a magic charge.
  return {item,thief:item.entry.en!==amulet&&deviceExpert(d)}
}

export function prepareRollItem(h,test,id){
  const state=currentRoll(h,test,id)
  if(!state)return
  const {item,thief}=state,{kind,key}=test
  const record=itemRecord(h,item),label=item.label||item.entry.name
  const focus=item.entry.en===sharpener?h.focus:null
  const checks=focus?.checks,queue=checks?.slice()
  let used=false
  return {label:label+(thief?' · Вор, на 6 заряд сохранится':''),dice:thief?[{count:1,sides:6}]:[],apply(roll=dice){
    if(used)return
    used=true
    if(test.kind!==kind||test.key!==key||thief&&typeof roll!=='function')return
    if(focus&&(h.focus!==focus||focus.checks!==checks||checks.length!==queue.length||queue.some((dc,i)=>checks[i]!==dc)))return
    const now=currentRoll(h,test,id)
    if(!now||now.thief!==thief||!record||itemRecord(h,now.item)!==record||remaining(now.item)!==remaining(item))return
    const notes=spendItemCharges(h,now.item,'charges',1,thief,roll)
    if(!notes)return
    if(item.entry.en===amulet)return label+' · к20 считается за 10 · использован до рассвета'
    return [label,'Реакция · успешный спасбросок',...notes].join(' · ')
  }}
}
