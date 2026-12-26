import {companion14} from './dnd-14-shape.js'

// These timers are class features, not spells. They can coexist with
// concentration and ordinary invisibility has no effect on Empty Body.
export function readMartial14(h,data){
  const state={}
  if(!data)return state
  const monk=h.path.filter(id=>id==='monk').length
  if(h.rage&&h.path.filter(id=>id==='barbarian').length>=3&&!h.subclasses.barbarian&&data.frenzy===true)state.frenzy=true
  if(monk>=2&&data.dodge===1)state.dodge=1
  if(monk>=2&&data.step===1)state.step=1
  if(monk>=18&&Number.isInteger(data.empty)&&data.empty>0&&data.empty<=10)state.empty=data.empty
  if(monk>=3&&h.subclasses.monk===2&&data.fangs===1)state.fangs=1
  if(data.pin===true&&Object.values(h.advances).some(a=>a.feat==='grappler'))state.pin=true
  return state
}

export function endRage14(h){
  h.rage=0
  if(h.martial?.frenzy){
    delete h.martial.frenzy
    h.exhaustion=Math.min(6,h.exhaustion+1)
  }
}

export function advanceMartial14(h,rounds){
  if(!h.martial||!Number.isSafeInteger(rounds)||rounds<1)return
  if(!h.rage&&h.martial.frenzy)endRage14(h)
  for(const key of ['dodge','empty','fangs','step'])if(h.martial[key]&&(h.martial[key]-=rounds)<=0)delete h.martial[key]
}

export const unarmed=a=>a&&!a.item&&!a.natural&&!a.spell
export const technique=(d,name)=>d.choices.some(c=>c.key.startsWith('discipline')&&c.value===name)
export const fangs='Клыки огненной змеи'

export function applyMartial14(h,d,damageTypes){
  h.martial=readMartial14(h,h.martial)
  if(h.martial.empty){
    d.conditions.add('invisible')
    d.wards.resist=[...new Set([...d.wards.resist,...damageTypes.filter(t=>t!=='Силовой')])]
  }
  if(h.martial.dodge){
    if(d.speed&&d.canAct)d.effects.dodge=true
    else delete h.martial.dodge
  }
  if(h.martial.fangs){
    if(!technique(d,fangs))delete h.martial.fangs
    else for(const a of d.attacks)if(unarmed(a))a.type='огонь'
  }
}

const job=(d,id)=>d.jobs.find(j=>j.id===id)
const sub=(d,id)=>job(d,id)?.sub?.id
const resource=(d,key)=>d.resources.find(r=>r.key===key)
export const days=h=>Math.min(7,h.spent.interventionDays||0)

export function applyDivine14(h,d){
  const {druid,cleric,paladin}=d.counts
  if(druid&&d.worn&&['chain-shirt','scale-mail','breastplate','half-plate-armor','ring-mail','chain-mail','splint-armor','plate-armor'].includes(d.worn.id))
    d.warnings.push('Друиды не носят металлические доспехи. Проверьте материал предмета «'+d.worn.name+'».')
  if(druid>=10&&sub(d,'druid')==='land'){
    if(!d.wards.immune.includes('Яд'))d.wards.immune.push('Яд')
    d.immuneConditions.add('poisoned')
    d.effects.natureWard=true
  }
  if(cleric>=17&&sub(d,'cleric')==='war')d.effects.avatarBattle=true
  if(d.auraBonus){
    if(paladin>=10)d.immuneConditions.add('frightened')
    if(paladin>=7&&sub(d,'paladin')==='devotion')d.immuneConditions.add('charmed')
    if(paladin>=7&&sub(d,'paladin')==='ancients')d.effects.ancients=true
  }
  const intervention=resource(d,'intervention')
  if(intervention&&days(h))intervention.left=0
  const companion=companion14(h,d)
  if(companion)d.companion=companion
}

export function restDivine14(h,d){
  if(d.companion?.hp)delete h.spent.companionDamage
  // The campaign clock advances by one day per long rest.
  if(days(h)>1){
    h.spent.interventionDays=days(h)-1
    h.spent.intervention=1
  }else if(days(h))delete h.spent.interventionDays
}
