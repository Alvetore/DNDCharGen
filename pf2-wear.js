import {benefits,wear,otherCasting} from './pf2-tables.js'
import {firstFrost} from './pf2-archetype-magic.js'
import {itemNotes} from './pf2-effects.js'

const labels={'land-speed':'Скорость',bulk:'Предел нагрузки',perception:'Внимание',ac:'КБ','saving-throw':'Спасброски',
  will:'Воля',reflex:'Рефлекс',fortitude:'Стойкость'}
export function limitInvested(h){
  const feats=[h.heritage==='versatile'&&h.general,h.bonusGeneral,...Object.values(h.picks)]
  return (feats.includes('talent5161')?12:10)+Math.max(0,...feats.map(k=>benefits[k]?.invested||0))
}
export const wearable=k=>Object.hasOwn(wear,k)
export function itemBonuses(k,chosen){
  if(!wearable(k))return ''
  const flat=Object.entries(wear[k][1]).map(([key,v])=>(labels[key]||key)+' +'+v+(key==='land-speed'?' фт.':'')).join(' · ')
  return [flat,itemNotes(k,chosen)].filter(Boolean).join(' · ')
}
function conflict(h,k){
  const [slot]=wear[k]
  return slot&&slot!=='ring'&&h.worn.find(other=>wear[other][0]===slot)
}
export const splinterItem='db/MEJfmtMXXnIV4Lzx'
export const investedCount=h=>h.worn.length+Number(!!h.artifact)
export const fullInvestment=h=>h.invested>=limitInvested(h)
export function normalizeWorn(h,items,spent){
  const max=limitInvested(h)
  // The bond survives removing an inventory copy. Old saves counted only worn gear.
  const artifact=Object.values(h.picks).includes(firstFrost)?otherCasting[firstFrost].item:
    h.qualifications.splinter>0&&h.qualifications.splinter<=h.level?splinterItem:''
  const added=Number(!!artifact&&artifact!==h.artifact&&!(artifact===splinterItem&&h.pausedSplinter))
  if(h.qualifications.splinter>h.level&&(h.artifact===splinterItem||h.pausedSplinter))h.pausedSplinter=true
  else delete h.pausedSplinter
  if(artifact)h.artifact=artifact
  else delete h.artifact
  const choices={}
  for(const key of Object.keys(h.bag)){
    const selected=h.itemChoices?.[key]
    if(benefits[key]?.choice?.[2].includes(selected))choices[key]=selected
  }
  h.itemChoices=choices
  h.worn=[]
  const saved=Array.isArray(items)?items.slice(0,200):[]
  if(Array.isArray(h.reservedWorn))saved.push(...h.reservedWorn.slice(0,14))
  for(const k of saved){
    if(typeof k==='string'&&wearable(k)&&h.bag[k]&&!h.worn.includes(k)&&!conflict(h,k))h.worn.push(k)
    if(h.worn.length===14)break
  }
  const reserve=h.worn.splice(max-Number(!!artifact))
  if(reserve.length)h.reservedWorn=reserve
  else delete h.reservedWorn
  // Dropping a feat cannot refund today's expenditure.
  h.invested=Math.min(14,Math.max(investedCount(h),(Number.isSafeInteger(spent)?spent:0)+added))
}
export function invest(h,k){
  if(!wearable(k)||!h.bag[k])return false
  if(h.worn.includes(k)){
    h.worn=h.worn.filter(x=>x!==k)
    return true
  }
  if(fullInvestment(h))return false
  const old=conflict(h,k)
  h.worn=h.worn.filter(x=>x!==old)
  h.worn.push(k)
  h.invested++
  return true
}
export function wornBonuses(h){
  const effects={}
  for(const key of h.worn){
    for(const [k,value] of Object.entries(wear[key][1]))effects[k]=Math.max(effects[k]||0,value)
    const choice=benefits[key]?.choice,selected=h.itemChoices[key]
    if(choice?.[0]==='skill'&&choice[2].includes(selected))effects[selected]=Math.max(effects[selected]||0,choice[1])
  }
  return effects
}
