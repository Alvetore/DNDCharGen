import {benefits,wear} from './pf2-tables.js'
import {itemNotes} from './pf2-effects.js'

const labels={'land-speed':'Скорость',bulk:'Предел нагрузки',perception:'Внимание',ac:'КБ','saving-throw':'Спасброски',
  will:'Воля',reflex:'Рефлекс',fortitude:'Стойкость'}
export function limitInvested(h){
  const feats=Object.values(h.picks)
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
export function normalizeWorn(h,items,spent){
  const max=limitInvested(h)
  const choices={}
  for(const key of Object.keys(h.bag)){
    const selected=h.itemChoices?.[key]
    if(benefits[key]?.choice?.[2].includes(selected))choices[key]=selected
  }
  h.itemChoices=choices
  h.worn=[]
  if(Array.isArray(items))for(const k of items.slice(0,12)){
    if(typeof k==='string'&&wearable(k)&&h.bag[k]&&!h.worn.includes(k)&&!conflict(h,k))h.worn.push(k)
    if(h.worn.length===max)break
  }
  h.invested=Math.min(max,Math.max(h.worn.length,Number.isInteger(spent)?spent:0))
}
export function invest(h,k){
  if(!wearable(k)||!h.bag[k])return false
  if(h.worn.includes(k)){
    h.worn=h.worn.filter(x=>x!==k)
    return true
  }
  if(h.invested>=limitInvested(h))return false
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
