import {wizardLevel14} from './dnd-14-tradition.js'
import {spells14} from './dnd-14-spells.js'
import {summonForms14,conjuredName14} from './dnd-14-summon-data.js'
import {readTargets14,tickTargets14} from './dnd-14-summon-targets.js'

const hour=600
const levelOf=h=>wizardLevel14(h,'conjuration')
const valid=(value,min,max)=>Number.isSafeInteger(value)&&value>=min&&value<=max
const positive=(value,max)=>Number.isFinite(value)&&value>0&&value<=max
export {conjuredName14}

export function minorItem14(data){
  const name=conjuredName14(data?.name)
  if(!name||name.length>60||!positive(data.size,3)||!positive(data.weight,10)||!valid(data.left,1,hour))return null
  const {size,weight,place,left}=data
  if(place!=='hand'&&(place!=='ground'||!Number.isFinite(data.distance)||data.distance<0||data.distance>10))return null
  return {name,size,weight,place,distance:place==='ground'?data.distance:0,left}
}

const permanent=['find-familiar','find-steed']
const unruly=['conjure-elemental','conjure-fey']
const multiple=['conjure-minor-elementals','conjure-woodland-beings','conjure-animals']
const ids=[...permanent,...unruly,...multiple,'conjure-celestial']
export const summonSpells14=spells14.filter(s=>ids.includes(s.id))
export const chainPact14=h=>h.choices.pact==='Договор цепи'&&h.path.filter(id=>id==='warlock').length>=3

// SRD 5.1, Limited Usage. A skipped turn doesn't bank another d6.
const recharges=new Map([
  ['giant-spider',5],['blink-dog',4],['air-elemental',4],['water-elemental',4],
  ['dust-mephit',6],['ice-mephit',6],['magma-mephit',6],['steam-mephit',6]
])
export const rechargeMin14=id=>recharges.get(id)
export const inkRadius14=id=>id==='octopus'?5:id==='giant-octopus'?20:0

function readPowers(row,data){
  if(rechargeMin14(row.form)&&['spent','roll'].includes(data.recharge))row.recharge=data.recharge
  if(inkRadius14(row.form)){
    if(data.ink===true)row.ink=true
    if(row.ink&&valid(data.cloud,1,10))row.cloud=data.cloud
  }
  if(row.form==='quasit'&&data.scare===true)row.scare=true
  if(row.form==='unicorn'){
    if(valid(data.touches,1,3))row.touches=data.touches
    if(data.teleported===true)row.teleported=true
  }
}

// Monsters rest independently of the hero. X/day uses return on a long rest.
export function restSummon14(t,long){
  delete t.recharge
  delete t.ink
  delete t.cloud
  if(long){
    t.temp=0
    delete t.scare
    delete t.touches
    delete t.teleported
  }
}

export function assignSummon14(row,profile){
  if(row.form&&row.form!==profile.id){
    // A replacement stat block inherits the recorded name and hit pools,
    // not the old creature's limited-use abilities.
    for(const key of ['recharge','ink','cloud','scare','touches','teleported','targets'])delete row[key]
  }
  row.form=profile.id
  row.hp??=profile.hp
}

export function groupForms14(h,g){
  const option=summonOptions14(g.id,g.level)[g.choice]
  return option?summonForms14(g.id,option.cr,chainPact14(h)):[]
}

// PHB 2014 pp. 225–226. The group spells list particular slot levels for
// multiplying the chosen count. The higher count keeps the same CR limit.
export function summonOptions14(id,level){
  const spell=summonSpells14.find(s=>s.id===id)
  if(!spell||!valid(level,spell.level,9))return []
  if(!multiple.includes(id)){
    const cr=unruly.includes(id)?level:id==='conjure-celestial'?(level===9?5:4):null
    return [{count:1,cr}]
  }
  const slots=id==='conjure-animals'?{5:2,7:3,9:4}:{6:2,8:3}
  return [2,1,'1/2','1/4'].map((cr,i)=>({count:(slots[level]||1)*2**i,cr}))
}

export function chooseSummons14(group,choice){
  if(group.choice!==null||!valid(choice,0,3))return false
  const option=summonOptions14(group.id,group.level)[choice]
  if(!option)return false
  group.choice=choice
  group.creatures=Array.from({length:option.count},()=>({name:'',temp:group.durable?30:0}))
  return true
}

function creature(data,durable,forms){
  const name=conjuredName14(data?.name)
  if(name.length>60||!valid(data?.temp,0,30)||data.hp!=null&&!valid(data.hp,1,9999))return
  const row={name,temp:durable?data.temp:0}
  if(forms.some(p=>p.id===data.form))row.form=data.form
  if(data.hp!=null)row.hp=data.hp
  readPowers(row,data)
  readTargets14(row,data.targets)
  return row
}

// Breaking concentration releases an elemental or fey until one hour after
// summoning. Recasting even the same spell cannot put it back under control.
function release(group){
  if(!unruly.includes(group.id))return
  const left=group.left-(group.extended?hour:0)
  if(left>0){
    const hostile={...group,left,hostile:true}
    delete hostile.extended
    delete hostile.order
    return hostile
  }
}

function readGroup(h,data,canGrant){
  if(!data||!Array.isArray(data.creatures))return
  const {id,level,choice,left}=data
  const options=summonOptions14(id,level)
  if(!options.length)return
  // Saves from 3.2.11 only had groups for Durable Summons. New casts
  // record eligibility even when the player chooses a count much later.
  const durable=canGrant&&(data.durable===true||data.durable===undefined)
  const group={id,level,choice,left,durable,creatures:[]}
  if(choice===null){
    if(options.length===1||data.creatures.length)return
  }else{
    if(!valid(choice,0,options.length-1)||!valid(data.creatures.length,1,options[choice].count))return
    const forms=groupForms14(h,group)
    group.creatures=data.creatures.map(t=>creature(t,durable,forms))
    if(group.creatures.some(row=>!row))return
  }
  if(permanent.includes(id)){
    if(id==='find-familiar'&&data.dismissed===true){
      group.dismissed=true
      // Leaving the battlefield breaks contact. Fear and poison on the
      // target are independent of the familiar's current location.
      for(const row of group.creatures){
        if(row.targets?.some(r=>r.kind==='grip'))delete row.targets
      }
    }
    return left===0&&!data.hostile?group:undefined
  }
  if(data.hostile===true){
    if(unruly.includes(id)&&valid(left,1,hour))return {...group,hostile:true}
    return
  }
  if(data.extended===true)group.extended=true
  if(!valid(left,1,group.extended?2*hour:hour))return
  const {focus}=h
  if(focus?.id!==id||focus.level!==level||!(focus.left>0))return release(group)
  const order=conjuredName14(data.order)
  if(order&&order.length<=160)group.order=order
  group.left=Math.min(left,focus.left)
  return group
}

export function readConjuration14(h,data){
  if(!data||h.system!=='dnd5e14')return null
  const level=levelOf(h)
  const item=level?minorItem14(data.item):null,groups=[]
  let controlled=false
  if(Array.isArray(data.groups)){
    for(const entry of data.groups.slice(0,64)){
      const group=readGroup(h,entry,level>=14)
      if(!group)continue
      if(!group.left){
        if(groups.some(g=>g.id===group.id))continue
      }else if(!group.hostile){
        if(controlled)continue
        controlled=true
      }
      groups.push(group)
    }
  }
  return item||groups.length?{item,groups}:null
}

export function syncConjuration14(h,d){
  if(h.conjuration)h.conjuration=d.classic?readConjuration14(h,h.conjuration):null
}

export function conjurationTime14(h){
  const state=h.conjuration
  let longest=state?.item?.left||0
  for(const g of state?.groups||[]){
    longest=Math.max(longest,g.left)
    for(const t of g.creatures){
      longest=Math.max(longest,t.cloud||0)
      for(const r of t.targets||[])longest=Math.max(longest,r.left||0)
    }
  }
  return longest
}

export function tickConjuration14(h,rounds){
  if(!h.conjuration||!valid(rounds,1,Number.MAX_SAFE_INTEGER))return
  const state=h.conjuration=readConjuration14(h,h.conjuration)
  if(!state)return
  if(state.item&&(state.item.left-=rounds)<=0)state.item=null
  state.groups=state.groups.filter(g=>!g.left||(g.left-=rounds)>0)
  for(const g of state.groups)for(const t of g.creatures){
    if(t.recharge==='spent')t.recharge='roll'
    if(t.cloud&&(t.cloud-=rounds)<=0)delete t.cloud
    tickTargets14(t,rounds)
  }
  if(!state.item&&!state.groups.length)h.conjuration=null
}

// Called only after a successful cast. Durable Summons is not restricted to
// spells prepared as a wizard. A familiar changing form is still one creature.
export function conjurationCast14(h,d,sourceId,spell,level,options){
  if(!d.classic||h.system!=='dnd5e14')return
  const state=h.conjuration||{item:null,groups:[]}
  const id=spell.id,lasting=permanent.includes(id)
  // Both instantaneous summon spells still take longer than one action
  // to cast. That casting requires concentration (PHB 2014 p. 202).
  if(lasting)h.focus=null
  // Upcast Major Image and Bestow Curse have no concentration requirement.
  // Trust the effect actually installed by applySpell14 for this casting.
  const focused=h.focus?.id===spell.id&&h.focus.level===level&&h.focus.left>0
  if(focused||lasting){
    state.groups=state.groups.map(g=>g.left&&!g.hostile?release(g):g).filter(Boolean)
    h.conjuration=state.item||state.groups.length?state:null
  }
  const choices=summonOptions14(id,level)
  if(!choices.length||spell.school!=='Вызов')return
  if(lasting&&state.groups.some(g=>g.id===id))return
  if(!lasting&&!focused)return
  const group={id,level,choice:null,left:lasting?0:h.focus.left,durable:levelOf(h)>=14,creatures:[]}
  if(!lasting&&h.focus.extended)group.extended=true
  if(choices.length===1)chooseSummons14(group,0)
  state.groups.unshift(group)
  h.conjuration=state
}

// Ordinary hit points belong to the creature, never to the caster. When the
// player keeps those on another sheet, report exactly what remains to apply.
export function damageSummon14(group,index,amount){
  const row=group.creatures[index]
  if(!row||!valid(amount,1,9999))return
  const absorbed=Math.min(amount,row.temp)
  row.temp-=absorbed
  const rest=amount-absorbed
  if(row.hp==null)return {absorbed,rest}
  row.hp=Math.max(0,row.hp-rest)
  if(!row.hp)group.creatures.splice(index,1)
  return {absorbed,rest,hp:row.hp}
}
