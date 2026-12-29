import {book} from './book.js'
import {spells} from './catalog.js'
import {itemBonus,itemResistances} from './dnd-effects.js'
import {validWeaponMode} from './dnd-weapon-properties.js'
import {fixedCharges,readCharges,changeCharges} from './dnd-charges.js'
import {readItemPowers} from './dnd-item-powers.js'
import {readStoredSpells} from './dnd-inscriptions.js'
import {ownsSummon,transformed} from './dnd-item-summons.js'

// EFA, Replicate Magic Item. Use the individual +1 / +2 entries, never the
// adjustable family. Explicit plans can unlock before a general rarity tier.
const tables=[
  [2,[15831,16084,17576,17060,16156,16162,16093,17572,15947,17411,16817,17574,15848,15873,17707]],
  [6,[16164,16157,17408,17577,16064,16069,15996,17570,16168,17575,15933,15932,15946,15890,17569,16015,17573,15976,17571,16094,15885,15859]],
  [10,[17061,15842,15898,16053,16056,16057,17412,16818,17708,15922]],
  [14,[17409,16066,16058,16054,15844,15936]]
]
const plans=new Map()
const recommended=[]
for(const e of book.values()){
  if(!e.magicItem||e.wow||e.cursed||/прокляти[ея]|\bcurse\b/i.test([e.brief,e.full,e.srdText].join(' ')))continue
  const id=parseInt(e.key.split('/')[1])
  const min=tables.find(([,ids])=>ids.includes(id))?.[0]||
    (e.rarity==='обычные'&&!['Зелье','Свиток'].includes(e.kind)?2:
      e.kind==='Чудесный предмет'&&e.rarity==='необычные'?10:
      e.kind==='Чудесный предмет'&&e.rarity==='редкие'?14:0)
  if(!min)continue
  plans.set(e.key,{key:e.key,name:e.name,min,armor:e.kind==='Доспех',attune:e.attune,
    charges:fixedCharges(e),
    slot:e.rarity==='обычные'?1:['необычные','редкие'].includes(e.rarity)?2:0})
  if([17060,16093,15848,15873].includes(id))recommended.push(e.key)
}
export const replicaPlans=[...plans.values()].sort((a,b)=>a.min-b.min||a.name.localeCompare(b.name,'ru'))
const armor=key=>plans.get(key)?.armor
export const replicaLabel=item=>'Реплика №'+item.copy+' · '+plans.get(item.key).name
export const gearId=item=>item.copy?'replica-'+item.copy:item.key
export function readReplicas(raw){
  const known=new Set(),items=[]
  const chosen=Array.from({length:9},(_,i)=>{
    const key=raw?.plans?.[i]
    if(!plans.has(key)||known.has(key)||i===8&&!armor(key))return ''
    known.add(key)
    return key
  })
  if(Array.isArray(raw?.items))for(const row of raw.items.slice(0,7)){
    if(!known.has(row?.key)||!Number.isInteger(row.copy)||row.copy<1||row.copy>7||items.some(m=>m.copy===row.copy))continue
    const e=book.get(row.key)
    const item={key:row.key,copy:row.copy,equipped:row.equipped===true}
    if(typeof row.weaponTarget==='string'&&itemBonus(e)?.kind==='Weapon')item.weaponTarget=row.weaponTarget.slice(0,260)
    if(row.weaponMode&&validWeaponMode(e,row.weaponMode))item.weaponMode=row.weaponMode
    if(e.en==='Manifold Tool'&&typeof row.tool==='string')item.tool=row.tool.slice(0,150)
    if(row.battleReady===true&&itemBonus(e)?.kind==='Weapon')item.battleReady=true
    if(itemResistances(e)?.includes(row.resistance))item.resistance=row.resistance
    readCharges(e,item,row)
    readItemPowers(e,item,row)
    const stored=readStoredSpells(e,row.storedSpells)
    if(stored.length)item.storedSpells=stored
    items.push(item)
  }
  // Made is the batch since the most recent long rest. Removing an item
  // or changing a plan must not refund a use or allow a repeat in that batch.
  const made=Array.isArray(raw?.made)?[...new Set(raw.made.slice(0,7).filter(k=>plans.has(k)))]:null
  const result={plans:chosen,items,made,converted:raw?.converted===true,slot:[1,2].includes(raw?.slot)?raw.slot:0}
  const {spell,name}=raw?.stored||{}
  if(typeof name==='string'&&name.trim()&&spells.some(s=>s.id===spell)){
    result.stored={spell,name:name.replace(/[\r\n]/g,' ').trim().slice(0,80)}
  }
  if(raw?.canStore===true&&made)result.canStore=true
  return result
}

// The spell can be unprepared. Include spells granted as Artificer spells
// by the specialization, but not spells of another class in a multiclass build.
export function spellStorage(h,magic){
  const granted=new Set(magic.sources.find(s=>s.jobId==='artificer')?.fixed.map(g=>g.spell))
  const options=spells.filter(s=>s.level>=1&&s.level<=3&&(s.classes.includes('Артефактор')||granted.has(s))&&
    s.info.startsWith('Действие')&&!/расходу/i.test(book.get('spells/'+s.id)?.fields['Компоненты']))
  const spell=options.find(s=>s.id===h.replicas.stored?.spell)
  return {options,spell,name:spell?h.replicas.stored.name:''}
}

export function replicaProfile(h,jobs){
  const j=jobs.find(j=>j.id==='artificer')
  if(!j||j.levels<2)return
  const r=h.replicas,level=j.levels,extra=level>=9&&j.sub?.name==='Бронник'
  const base=Number(j.row['Магические предметы']),limit=base+Number(extra)
  const indices=Array.from({length:Number(j.row['Известные схемы'])},(_,i)=>i)
  if(extra)indices.push(8)
  const slots=indices.map(index=>{
    const plan=plans.get(r.plans[index])
    return {index,plan:plan?.min<=level?plan:null}
  })
  const known=slots.flatMap(s=>s.plan?[s.plan]:[])
  // Each higher table allows one replacement per level starting at
  // its unlock, plus the new plans gained at or after that level.
  const excess=[6,10,14].filter(min=>level>=min).find(min=>{
    const gained=[6,10,14,18,...(extra?[9]:[])].filter(n=>n>=min&&n<=level).length
    return known.filter(x=>x.min>=min).length>gained+level-min+1
  })
  const fits=keys=>keys.length<=base||extra&&keys.length===limit&&keys.some(armor)
  // A temporary class/level edit suspends inaccessible replicas. Personal
  // inventory and the order of the stored copies are both preserved.
  const items=[]
  for(const item of r.items){
    if(known.some(p=>p.key===item.key)&&fits([...items,item].map(m=>m.key)))items.push(item)
  }
  const canMake=key=>r.made!==null&&!r.made.includes(key)&&fits([...r.made,key])
  return {level,extra,base,limit,slots,known,items,canMake,fits,slot:level>=6?r.slot:0,
    suggest:!r.plans.slice(0,4).some(Boolean)&&!r.plans.some(k=>recommended.includes(k)),
    warning:excess?'Слишком много схем из таблиц '+excess+'-го уровня и выше. При повышении уровня можно заменить одну схему.':'',
    options:replicaPlans.filter(p=>p.min<=level),ready:r.made!==null,used:r.made?.length||0}
}

export function restReplicas(h,d,long){
  h.replicas.made=long&&d.replicas?[]:null
  if(long&&d.replicas?.storage)h.replicas.canStore=true
  else delete h.replicas.canStore
  if(long){h.replicas.slot=0;h.replicas.converted=false}
}
function vanish(h,item){
  const i=h.replicas.items.indexOf(item)
  if(i<0)return
  h.replicas.items.splice(i,1)
  h.summons=h.summons.filter(s=>!ownsSummon(item,s)||!transformed(s))
  h.attunements=h.attunements.filter(a=>a.name!==replicaLabel(item))
}
function newCopy(r,key){
  let copy=1
  while(r.items.some(m=>m.copy===copy))copy++
  const max=plans.get(key).charges
  return {key,copy,equipped:false,...(max?{charges:max}:{})}
}

// Only commit a destructive change after the user has seen which copies go.
export function changeReplica(h,d,action,o,spend){
  const p=d.replicas,r=h.replicas
  if(!p)return
  const plan=p.known.find(x=>x.key===o.key)
  const item=p.items.find(m=>m.copy===o.copy)
  const current=item&&plans.get(item.key)
  const confirm=items=>({confirm:items.map(replicaLabel)})
  switch(action){
    case 'suggest':
      if(!p.suggest)return
      r.plans.splice(0,4,...recommended)
      return 'Выбраны четыре рекомендованные схемы.'
    case 'store':{
      const spell=p.storage?.options.find(s=>s.id===o.spell)
      const pool=d.resources.find(x=>x.action==='storing')
      if(!r.canStore||!pool||!spell||typeof o.name!=='string'||!o.name.trim()||o.name.length>80)return
      r.stored={spell:spell.id,name:o.name.trim()}
      delete r.canStore
      delete h.spent[pool.key]
      return 'Сохранено заклинание «'+spell.name+'».'
    }
    case 'plan':{
      if(!p.slots.some(s=>s.index===o.index))return
      if(o.key!==''&&(!p.options.some(x=>x.key===o.key)||o.index===8&&!armor(o.key)||r.plans.includes(o.key)))return
      const old=r.items.filter(m=>m.key===r.plans[o.index])
      if(old.length&&!o.confirmed)return confirm(old)
      old.forEach(m=>vanish(h,m))
      r.plans[o.index]=o.key
      return o.key?'Схема изучена.':'Схема убрана.'
    }
    case 'make':{
      if(!plan||!o.tools||!p.canMake(plan.key))return
      const keys=p.items.map(m=>m.key)
      // When the bonus armor place is occupied, the oldest regular
      // item leaves first if losing the only armor would exceed the cap.
      const old=p.fits([...keys,plan.key])?null:p.items.find((m,i)=>p.fits([...keys.filter((k,n)=>n!==i),plan.key]))
      if(old&&!o.confirmed)return confirm([old])
      if(!old&&r.items.length>=7)return
      if(old)vanish(h,old)
      const made=newCopy(r,plan.key)
      r.items.push(made)
      r.made.push(plan.key)
      return {message:'Создана '+replicaLabel(made),attune:o.attune&&plan.attune?gearId(made):null}
    }
    case 'remove':
      if(!item)return
      if(!o.confirmed)return confirm([item])
      vanish(h,item)
      return 'Реплика убрана.'
    case 'charge':
      if(!current?.charges||![1,-1].includes(o.delta)||!changeCharges(book.get(item.key),item,{key:'charges',action:'adjust',amount:o.delta}))return
      return 'Заряды · '+item.charges+'/'+current.charges
    case 'refill':{
      const pool=d.magic.slotPools.find(s=>s.key===o.slot&&s.left)
      if(p.level<6||!pool||!current?.charges||item.charges>=current.charges)return
      spend(h,pool)
      item.charges=Math.min(current.charges,item.charges+pool.level)
      return 'Заряды · '+item.charges+'/'+current.charges
    }
    case 'drain':
      if(p.level<6||r.slot||!current?.slot)return
      if(!o.confirmed)return confirm([item])
      vanish(h,item)
      r.slot=current.slot
      return 'Добавлена ячейка '+r.slot+'-го уровня до долгого отдыха.'
    case 'convert':
      if(p.level<6||r.converted||!item||!plan||plan===current||!p.fits(p.items.map(m=>m===item?plan.key:m.key)))return
      if(!o.confirmed)return confirm([item])
      vanish(h,item)
      r.items.push(newCopy(r,plan.key))
      r.converted=true
      return 'Новая реплика · '+plan.name
    case 'save':{
      if(p.level<20||h.damage!==d.hp||!Array.isArray(o.copies))return
      const lost=p.items.filter(m=>o.copies.includes(m.copy)&&plans.get(m.key).slot===2)
      if(!lost.length||lost.length!==o.copies.length)return
      if(!o.confirmed)return confirm(lost)
      lost.forEach(m=>vanish(h,m))
      return {hp:20*lost.length}
    }
  }
}
