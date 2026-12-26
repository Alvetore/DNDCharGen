import {skillStat} from './dnd-skills.js'
import {damageRoll,formula} from './dnd-dice.js'
import {shapes14} from './dnd-14-shape-data.js'

const forms=new Map(shapes14.map(f=>[f.id,f]))
const unique=list=>[...new Set(list)]
// PHB 2014 p. 93. A ranger companion keeps its own statistics. Unlike Wild
// Shape it can fly or swim at level 3 and benefits from the hero's full PB.
export const companions14=shapes14.filter(f=>!f.elemental&&f.cr<=0.25&&['Крошечный','Маленький','Средний'].includes(f.size))
  .sort((a,b)=>a.name.localeCompare(b.name,'ru'))

// Shared spells refer to the caster's original effects. They have no second
// duration, slot or concentration check. Only supported self targets qualify.
const sharedIds=new Set(['bless','shield-of-faith','mage-armor','shield','barkskin','haste',
  'longstrider','darkvision','greater-invisibility','protection-from-energy','protection-from-poison',
  'fire-shield','divine-favor'])
export function companionSpells14(h,d){
  if(!(d.counts.ranger>=15&&d.jobs.some(j=>j.sub?.id==='beast')))return []
  return [...h.ongoing,h.focus].filter(e=>e?.self&&e.left>0&&sharedIds.has(e.id))
}

export function companion14(h,d,id=h.choices.beastCompanion){
  const f=companions14.find(f=>f.id===id)
  const level=d.counts.ranger
  if(!f||level<3||!d.jobs.some(j=>j.sub?.id==='beast'))return
  const max=Math.max(f.hp,4*level)
  const hp=Math.max(0,max-(id===h.choices.beastCompanion?h.spent.companionDamage||0:0))
  const bonus=d.pb
  const attacks=f.attacks.map(a=>{
    const dice=damageRoll(a.damage)
    const damage=dice?formula({...dice,bonus:dice.bonus+bonus}):/^\d+$/.test(a.damage)?String(+a.damage+bonus):a.damage
    return {...a,attack:a.attack+bonus,damage}
  })
  const skills=Object.fromEntries(Object.entries(f.skills||{}).map(([skill,value])=>[skill,value+bonus]))
  const shared=id===h.choices.beastCompanion?companionSpells14(h,d).filter(e=>e.companion===id):[]
  const has=key=>shared.some(e=>e.id===key)
  let ac=f.ac+bonus
  if(has('mage-armor'))ac=Math.max(ac,13+Math.floor((f.scores[1]-10)/2)+bonus)
  if(has('shield-of-faith'))ac+=2
  if(has('shield'))ac+=5
  if(has('haste'))ac+=2
  if(has('barkskin'))ac=Math.max(ac,16)
  const c={...f,hp,max,ac,attacks,skills,shared,magical:level>=7,swings:level>=11?2:1,
    bonusCommand:level>=7,masterAttack:d.jobs.some(j=>j.features.some(([,name])=>name==='Дополнительная атака'))}
  if(has('darkvision'))c.dark=Math.max(c.dark||0,60)
  for(const key of ['speed','swim','fly','climb','burrow']){
    if(c[key])c[key]=(c[key]+(has('longstrider')?10:0))*(has('haste')?2:1)
  }
  return c
}

export function shapeRules14(h){
  const level=h.path.filter(id=>id==='druid').length
  const moon=level>=2&&h.subclasses.druid===1
  const cr=moon?Math.max(1,Math.floor(level/3)):level>=8?1:level>=4?0.5:0.25
  return {level,moon,cr,duration:Math.floor(level/2)*600,unlimited:level===20}
}

export function allowedShape14(rules,f){
  const {level,moon,cr}=rules
  if(!f||level<2)return false
  if(f.elemental)return moon&&level>=10
  return f.cr<=cr&&(!f.swim||level>=4)&&(!f.fly||level>=8)
}

export const shapeHp14=(h,f)=>Math.max(1,Math.floor(f.hp/(h.exhaustion>=4&&!f.elemental?2:1)))

export function readShape14(h,value){
  if(!value||h.exhaustion>=6||h.conditions.includes('unconscious'))return null
  const {id,hp,left}=value
  const f=forms.get(id),rules=shapeRules14(h)
  if(!allowedShape14(rules,f)||!Number.isSafeInteger(hp)||hp<1||!Number.isSafeInteger(left)||left<1)return null
  const state={id,hp:Math.min(hp,shapeHp14(h,f)),left:Math.min(left,rules.duration)}
  if(id==='giant-spider'&&(value.web==='spent'||value.web==='roll'))state.web=value.web
  return state
}

export function hurtShape14(h,amount){
  if(!Number.isSafeInteger(amount)||amount<=0)return 0
  if(!h.shape)return amount
  const loss=Math.min(h.shape.hp,amount)
  h.shape.hp-=loss
  if(!h.shape.hp)h.shape=null
  return amount-loss
}

export function healShape14(h,amount){
  const f=forms.get(h.shape?.id)
  if(!f||!Number.isSafeInteger(amount)||amount<=0)return 0
  const gain=Math.max(0,Math.min(amount,shapeHp14(h,f)-h.shape.hp))
  h.shape.hp+=gain
  return gain
}

function elementalWards(d,f){
  if(d.exhaustion){
    d.exhaustion=0
    d.passive=d.passive.map(n=>n+5)
  }
  const w=d.wards
  w.immune.push('Яд')
  if(f.id==='air-elemental')w.resist.push('Звук','Электричество')
  if(f.id==='earth-elemental')w.weak.push('Звук')
  if(f.id==='fire-elemental')w.immune.push('Огонь')
  if(f.id==='water-elemental')w.resist.push('Кислота')
  // Only resistance to nonmagical attacks, not all physical damage.
  d.shape.conditionalResist=true
  const immunity=['paralyzed','petrified','poisoned','unconscious']
  if(f.id!=='earth-elemental')immunity.push('grappled','prone','restrained')
  d.shape.immuneConditions=immunity
  for(const key of immunity)d.conditions.delete(key)
}

function shapedAttack(a,d){
  const row={...a}
  if(d.effects.rage&&a.stat===0&&!a.ranged){
    const dice=damageRoll(a.damage)
    if(dice)row.damage=formula({...dice,bonus:dice.bonus+d.rageDamage})
    else if(/^\d+$/.test(a.damage))row.damage=String(+a.damage+d.rageDamage)
  }
  return row
}

// Apply after calculating the body HP, before ongoing spells. Physical mods
// must change in place because the base saving throws are computed afterwards.
export function applyShape14(h,d){
  const state=h.damage<d.hp?readShape14(h,h.shape):null
  if(!state){h.shape=null;return}
  Object.assign(h.shape,state)
  if(!state.web)delete h.shape.web
  const f=forms.get(state.id)
  const {moon,level}=shapeRules14(h)
  d.shape={...f,hp:shapeHp14(h,f),magical:moon&&level>=6&&!f.elemental,immuneConditions:[]}
  d.worn=undefined
  d.noisy=d.shield=d.untrained=false
  d.dark=f.dark||0
  const before=d.mods.slice()
  for(const [i,n] of f.scores.entries()){
    d.scores[i]=n
    d.mods[i]=Math.floor((n-10)/2)
    d.checks[i]+=d.mods[i]-before[i]
  }
  d.initiative+=d.mods[1]-before[1]
  const perception=d.skillBonus['Восприятие']
  for(const [name,i] of Object.entries(skillStat)){
    const own=d.skillBonus[name]+d.mods[i]-before[i]
    d.skillBonus[name]=Math.max(own,f.skills?.[name]??own)
  }
  d.prof.trained=unique([...d.prof.trained,...Object.keys(f.skills||{})])
  d.passive[0]+=d.skillBonus['Восприятие']-perception
  const defense=h.path.find(k=>k==='monk'||k==='barbarian')
  const unarmored=defense?10+d.mods[1]+d.mods[defense==='monk'?4:2]:0
  d.ac=Math.max(f.ac,unarmored)+h.acBonus
  if(f.elemental)elementalWards(d,f)
  if(h.rage&&!d.effects.rage){
    d.effects.rage=h.rage
    d.wards.resist=unique([...d.wards.resist,'Дробящий','Колющий','Рубящий'])
  }
  d.attacks=f.attacks.map(a=>shapedAttack(a,d))
  if(f.id==='giant-spider'){
    const web=d.attacks.find(a=>a.ranged)
    web.web14=true
    web.blocked=!!state.web
  }
  d.maxAttacks=d.attacks.length?Math.max(f.multi||1,d.maxAttacks):0
}

// No SRD form here adds save proficiencies. Keep the hero's recalculated
// saves and display alternative speeds separately from walking.
export function finishShape14(h,d){
  const f=d.shape
  if(!f)return
  const stopped=['grappled','restrained','paralyzed','stunned','petrified','unconscious'].some(k=>d.conditions.has(k))
  const fatigue=f.elemental?0:h.exhaustion
  const bonus=(d.effects.longstrider?10:0)+(d.counts.barbarian>=5?10:0)+
    (d.counts.monk>=2?10+5*[6,10,14,18].filter(n=>d.counts.monk>=n).length:0)
  const speed=n=>stopped||fatigue>=5?0:Math.floor((n+bonus)*(d.effects.haste?2:1)/(fatigue>=2?2:1))
  f.movement={}
  for(const key of ['speed','climb','swim','fly','burrow'])if(f[key])f.movement[key]=speed(f[key])
  d.speed=f.movement.speed??f.movement.fly??f.movement.swim??0
}
