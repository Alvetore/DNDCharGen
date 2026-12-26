import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {cast14} from '../dnd-14-magic.js'
import {conjurationAction14} from '../dnd-14-conjuration-views.js'

export const row=(h,j=0)=>h.conjuration.groups[0].creatures[j]
export function act(h,key,data={},attrs={}){
  const alert={}
  const elements=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{value:String(v),valueAsNumber:Number(v),checked:v===true}]))
  const target={form:{elements,querySelector:()=>alert},...attrs}
  const render=()=>calculate14(h)
  const tools={render,show:(_,html)=>html,done:text=>{render();return text},
    askDice:(label,dice,done)=>({dice,roll:(...faces)=>done(()=>faces.shift())})}
  return conjurationAction14(h,render(),key,target,tools)??alert.textContent
}
export function summon(species,chain=false){
  const [job,n,id,method]=['quasit','sprite','pseudodragon'].includes(species)?['warlock',3,'find-familiar','ritual']:
    species==='couatl'?['cleric',13,'conjure-celestial','slot7']:
    ['tyrannosaurus-rex','giant-scorpion'].includes(species)?['druid',15,'conjure-fey','slot8']:
    ['dryad','sea-hag'].includes(species)?['druid',7,'conjure-woodland-beings','slot4']:
    species==='dust-mephit'?['druid',11,'conjure-minor-elementals','slot4']:
    ['water-elemental','fire-elemental','magmin','salamander'].includes(species)?['druid',9,'conjure-elemental','slot5']:
    ['druid',5,'conjure-animals','slot3']
  const path=Array(n).fill(job)
  if(chain)path.push('warlock','warlock','warlock')
  const h=read14({...create14(),name:'Тест',level:path.length,path,
    picks:{[job+'_prepared']:[id]},choices:chain||job==='warlock'?{pact:'Договор цепи'}:{}})
  assert.ok(cast14(h,calculate14(h),job,id,method),id)
  if(id==='conjure-animals')act(h,'pick:0',{choice:1})
  if(id==='conjure-woodland-beings')act(h,'pick:0',{choice:species==='dryad'?1:0})
  if(id==='conjure-minor-elementals')act(h,'pick:0',{choice:2})
  act(h,'fill:0',{species})
  assert.equal(row(h).form,species)
  return h
}
