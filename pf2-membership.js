import {abilities,featRules,hellOrders,membershipLabels,eventLabels} from './pf2-tables.js'

// Missing means unrecorded, 0 means explicitly absent, 1–20 is the first
// level confirmed by the player. A later rank doesn't date initial membership.
const parent={spells:'pathfinder',scrolls:'pathfinder',swords:'pathfinder',conversant:'attendant',knight:'lastwall',
  vampire:'died',ghoul:'died',mummy:'died',ghost:'died',zombie:'died',wereCurse:'curse'}
const opposite={passed:'errant',errant:'passed'}
const valid=n=>Number.isInteger(n)&&n>=0&&n<=20
export const membershipConflict=(records,key,n)=>dateConflict(membershipLabels,records,key,n)
export const eventConflict=(records,key,n)=>dateConflict(eventLabels,records,key,n)
function dateConflict(labels,records,key,n){
  if(!Object.hasOwn(labels,key)||n!==''&&!valid(n))return 'Укажите условие и уровень.'
  if(n==='')return ''
  if(key==='signifer'&&n&&n<6)return 'Посвящение сигнифера доступно с 6-го уровня.'
  if(n&&records[opposite[key]])return 'Уже отмечен другой исход испытания. Сначала уберите отметку «'+labels[opposite[key]]+'».'
  const base=parent[key]
  if(n&&base&&Object.hasOwn(records,base)&&(!records[base]||records[base]>n))
    return 'Сначала уточните «'+labels[base]+'». Укажите уровень не позднее '+n+' ур.'
  for(const [child,group] of Object.entries(parent)){
    if(group===key&&records[child]&&(!n||records[child]<n))
      return 'Уже отмечено «'+labels[child]+'» с '+records[child]+' ур. Проверьте уровни.'
  }
  return ''
}
export const readMemberships=input=>readDates(membershipLabels,input)
export const readEvents=input=>readDates(eventLabels,input)
function readDates(labels,input){
  const records={}
  if(!input||typeof input!=='object'||Array.isArray(input))return records
  for(const key of Object.keys(labels)){
    if(!Object.hasOwn(input,key)||!valid(input[key]))continue
    if(input[key]&&opposite[key]&&valid(input[opposite[key]])&&input[opposite[key]])continue
    if(!dateConflict(labels,records,key,input[key]))records[key]=input[key]
  }
  return records
}
export const membershipStatus=(h,key,level)=>dateStatus(membershipLabels,h.memberships||{},key,level)
export function eventStatus(h,key,level,without=false){
  const status=dateStatus(eventLabels,h.events||{},key,level)
  // Both werecreature feats consult the same history at the level of the slot.
  if(!without||status.unknown)return status
  return status.reason?{}:{reason:'Требуется отсутствие проклятия оборотня. Оно получено на '+status.from+' ур.'}
}
function dateStatus(labels,records,key,level){
  const label=labels[key]
  const from=records[key]
  if(from===0)return {reason:label+(labels===eventLabels?' · отмечено «Нет»':' · отмечено отсутствие')}
  if(from>level)return {reason:label+' · с '+from+' ур., выбор на '+level+' ур.'}
  if(from)return {from}
  const other=opposite[key]
  if(other&&records[other])return {reason:labels[other]+' · с '+records[other]+' ур.'}
  const base=parent[key]
  if(base&&(records[base]===0||records[base]>level)){
    const status=dateStatus(labels,records,base,level)
    if(labels===eventLabels)status.via=labels[base]
    return status
  }
  for(const [child,group] of Object.entries(parent)){
    if(group===key&&records[child]&&records[child]<=level)return {via:labels[child]}
  }
  return {unknown:true}
}

const dedication='db/qhs0mWbaLKsdckZX',lesser='db/AgMFfp6fdNZ1mAxn',greater='db/KvKg9pBOpk2oLeO1',cross='db/iFEecf9o6uhJxWcG'
const titles=['db/oNh2vedij8xbDbph','db/62hpJOuvYYSa4X7u','db/3acizttblPMfO1O7']
// Only retain choices for the exact suspended slot. They are never used as
// prerequisites. The normal advancement pass validates them on confirmation.
export function suspendDatedChoices(h,pending){
  const saved={}
  for(const [slot,k] of Object.entries(pending)){
    if(!featRules[k]?.membership&&!featRules[k]?.events&&!featRules[k]?.magicCheck&&!featRules[k]?.elements&&!featRules[k]?.qualification&&k!=='db/lyJ3pPvZAr9nRco6'&&k!==cross)continue
    const fields=h.pendingFeats?.[slot]===k?h.deferredStudy:h.study
    for(const suffix of ['0','1','branch','tradition','order','crossOrder','attribute','source','focusSpell','philosophy','overlap','lash','topic']){
      const id=slot+'_'+suffix,v=fields?.[id]
      if(typeof v==='string'&&v.length<=80)saved[id]=v
    }
  }
  if(Object.keys(saved).length)h.deferredStudy=saved
  else delete h.deferredStudy
}
export const primaryOrder=study=>Object.entries(study).find(([s])=>s.endsWith('_order'))?.[1]
function otherOrders(study,primary){
  const used=new Set(Object.entries(study).filter(([s])=>s.endsWith('_crossOrder')).map(([,v])=>v))
  return Object.keys(hellOrders).filter(k=>k!==primary&&!used.has(k))
}
export function orderIssue(k,taken,study){
  if(featRules[k]?.orderBenefit)
    return 'Бонус ордена · выдаётся через «'+abilities[featRules[k].orderBenefit==='greater'?greater:lesser][0]+'»'
  if(titles.includes(k)){
    const conflict=titles.find(t=>t!==k&&taken.has(t))
    if(conflict)return 'Несовместимо с чертой «'+abilities[conflict][0]+'»'
  }
  if(k===cross){
    const primary=primaryOrder(study)
    if(!primary)return 'Сначала выберите орден в посвящении Адского Рыцаря'
    if(!otherOrders(study,primary).length)return 'Все остальные ордены уже выбраны'
  }
  return ''
}

export function studyOrder(h,k,slot,study,training,lines,taken){
  if(k!==dedication&&k!==lesser&&k!==greater&&k!==cross)return
  let order=primaryOrder(study)
  if(k===dedication||k===cross){
    const id=slot+(k===cross?'_crossOrder':'_order')
    const options=k===cross?otherOrders(study,order):Object.keys(hellOrders)
    order=options.includes(h.study?.[id])?h.study[id]:''
    const label=k===cross?'Другой орден':'Орден Адских Рыцарей'
    const list=[['','Выберите орден'],...options.map(o=>[o,hellOrders[o][0]])]
    training.push({slot,id,key:order,label,attribute:true,list,order:true,
      hint:k===cross?'Уточните у ведущего, готов ли орден обучать героя.':''})
    if(!order)return
    study[id]=order
    if(k===dedication){
      lines.push([hellOrders[order][0],label])
      return
    }
  }
  if(!order){
    lines.push([abilities[k][0],'Укажите орден в посвящении, чтобы получить его бонус.'])
    return
  }
  const [name,minor,major]=hellOrders[order]
  const benefit=k===greater?major:minor
  if(!taken.has(benefit)){
    taken.add(benefit)
    lines.push([abilities[benefit][0],name+' · '+abilities[k][0],benefit])
  }
}
