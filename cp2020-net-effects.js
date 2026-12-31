import {catalog} from './cp2020-market.js'
import {demonPrograms,demonSlots,canNest} from './cp2020-demons.js'

// Результаты настольной сцены, с. 137–143 и 153. Броски не меняют характеристики участников.
const rules=new Map()
function register(ids,rule){
  for(const id of ids.split(' '))rules.set(id.startsWith('cb-')?id:'net-'+id,rule)
}
register('hammer',{count:2,sides:6,label:'Потеря Силы стены',noise:1})
register('jackhammer',{count:1,sides:6,label:'Потеря Силы стены',noise:8})
register('worm',{duration:2,noise:9})
register('killer-ii killer-iv killer-vi cb-wolf',{killer:true,sides:6,label:'Потеря Силы программы'})
register('crash cb-fatal-attractor',{timed:true,count:1,sides:6,bonus:1})
register('deckcrash stun spasm knockout jack-attack',{timed:true,count:1,sides:6})
register('glue',{timed:true,count:1,sides:10})
register('hellbolt',{count:1,sides:10,label:'Урон'})
register('sword',{count:1,sides:6,label:'Урон'})
register('brainwipe zombie',{count:1,sides:6,label:'Потеря ИНТ',repeat:true})
register('hellhound',{count:2,sides:10,label:'Урон',repeat:true})
register('cb-psychodrome',{count:1,sides:6,label:'Без сознания, ч'})
register('file-packer',{duration:2})

const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const requireValid=ok=>{if(!ok)throw Error('Проверьте журнал эффектов программ.')}
const object=(o,n)=>o&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===n
// Личный проект можно удалить, а его номер использовать снова. В журнале
// остаётся только текст на момент броска, без ссылки на текущий проект.
export function effectPlan(id,demon=null,custom){
  if(demon!==null)requireValid(demonSlots.has(demon)&&canNest(id))
  if(id==='custom'){
    requireValid(object(custom,2)&&typeof custom.name==='string'&&custom.name.trim()&&custom.name.length<=80&&
      typeof custom.note==='string'&&custom.note.length<=2500)
    return {count:0,dice:[]}
  }
  requireValid(custom===undefined&&catalog.get(id)?.group==='Программы')
  const rule=rules.get(id)??{}
  const count=rule.killer?Number(catalog.get(demon??id).fields.Сила):rule.count??0
  const dice=[]
  if(count)dice.push({count,sides:rule.sides,label:rule.timed?'Длительность':rule.label})
  if(rule.noise>1)dice.push({count:1,sides:10,label:'Проверка тревоги'})
  return {...rule,count,dice}
}

export function readNetLog(raw){
  if(raw===null)return null
  requireValid(object(raw,2)&&integer(raw.round,1,9999)&&Array.isArray(raw.entries)&&raw.entries.length>0&&raw.entries.length<=50)
  const entries=Array.from(raw.entries,row=>{
    requireValid(object(row,row?.id==='custom'?8:7)&&typeof row.target==='string'&&row.target.length<=80&&integer(row.start,1,raw.round))
    const {id,demon,target,start,faces,noise,prior,custom}=row
    const plan=effectPlan(id,demon,custom)
    requireValid(demon!==undefined&&Array.isArray(faces)&&faces.length===plan.count&&
      Array.from(faces).every(n=>integer(n,1,plan.sides)))
    requireValid(plan.noise>1?integer(noise,1,10):noise===null)
    const previous=plan.repeat?(raw.round-start)*plan.count:0
    requireValid(integer(prior,previous,previous*(plan.sides??0)))
    return {id,demon,target,start,faces:[...faces],noise,prior,...(custom?{custom:{...custom}}:{})}
  })
  return {round:raw.round,entries}
}
export const effectDemon=(h,id)=>demonPrograms(h.inventory.find(r=>r.deck?.active)?.deck).get(id)??null
const sum=entry=>entry.faces.reduce((total,x)=>total+x,0)
const rollFaces=(plan,roll)=>Array.from({length:plan.count},()=>roll(plan.sides))
export function addEffect(log,{id,demon=null,target='',custom},roll){
  const current=log??{round:1,entries:[]}
  if(current.entries.length>=50)throw Error('В журнале 50 записей. Уберите завершённый эффект.')
  const plan=effectPlan(id,demon,custom)
  const entry={id,demon,target,start:current.round,faces:rollFaces(plan,roll),noise:plan.noise>1?roll(10):null,prior:0}
  if(custom)entry.custom=custom
  return readNetLog({...current,entries:[...current.entries,entry]})
}
export function nextEffectDice(log){
  return log.entries.flatMap(row=>{
    const p=effectPlan(row.id,row.demon,row.custom)
    return p.repeat?[{...p.dice[0],label:catalog.get(row.id).name+(row.target?' · '+row.target:'')}]:[]
  })
}
export function nextNetRound(log,roll){
  if(!log||log.round>=9999)throw Error('Начните новый журнал.')
  const entries=log.entries.map(row=>{
    const plan=effectPlan(row.id,row.demon,row.custom)
    return plan.repeat?{...row,prior:row.prior+sum(row),faces:rollFaces(plan,roll)}:row
  })
  return readNetLog({round:log.round+1,entries})
}
export function effectText(row,round){
  const p=effectPlan(row.id,row.demon,row.custom),item=row.custom??catalog.get(row.id)
  const parts=[item.name]
  if(row.demon)parts.push('через '+catalog.get(row.demon).name)
  if(row.target)parts.push(row.target)
  if(row.faces.length)parts.push(p.count+'к'+p.sides+' ('+row.faces.join(' + ')+')'+(p.bonus?' + '+p.bonus:''))
  if(p.label)parts.push(p.label+' '+sum(row))
  if(p.repeat)parts.push('всего '+(row.prior+sum(row)))
  const duration=p.timed?sum(row)+(p.bonus||0):p.duration
  if(duration){
    const left=duration-(round-row.start)
    parts.push(left>0?'Осталось раундов · '+left:'Отсчёт завершён')
  }
  if(p.noise)parts.push((row.noise?'1к10 ('+row.noise+') · ':'')+(p.noise===1||row.noise>=p.noise?'Тревога':'Без тревоги'))
  if(!p.label)parts.push(item.note)
  return parts.join(' · ')
}
