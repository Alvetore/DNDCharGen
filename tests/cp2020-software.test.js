import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP} from '../cp2020.js'
import {readNative,importFile} from '../lss.js'
import {softwarePlan,softwareTeam,softwareCheck,softwareCards,saveProject} from '../cp2020-software.js'
import {acquire,catalog,deckChange,programStock,discardProject} from '../cp2020-market.js'
import {deckMemory,deckSpeed} from '../cp2020-demons.js'
import {netPrograms,netPlan} from '../cp2020-net.js'

const design=(changes={})=>({name:'Дымка',note:'',functions:['evasion'],params:['speed','invisible'],
  power:6,icon:0,adjust:0,parts:[],...changes})
const hellhound=()=>design({name:'Адская гончая',functions:['personal'],params:['move','tracking','recognize'],icon:5})
const pixie=()=>design({name:'Pixie',functions:['compiler'],params:[],icon:1,power:7,
  parts:[30,25,15,15].map((complexity,i)=>({name:'Модуль '+(i+1),complexity}))})
const runner=()=>({...createCP(),role:'netrunner'})
const first='soft-1',second='soft-2',imp='net-imp',shield='net-shield'
const project=(spec,id=first)=>({id,design:spec,ready:true})
const portable=(programs,demons)=>({active:true,mu:10,speed:0,wall:2,programs,...(demons&&{demons})})
function equipped(...ids){
  const h=runner()
  for(const id of ['deck-portable',...ids])acquire(h,id,{free:true})
  return h
}
function install(h,draft,index=0){
  const {cost,changes}=deckChange(h,index,draft)
  assert.equal(cost,0)
  Object.assign(h,changes)
  assert.deepEqual(readNative(h),h)
  return h.inventory[index].deck
}
function rejectLoad(h,draft){
  const before=structuredClone(h)
  assert.throws(()=>deckChange(h,0,draft))
  assert.deepEqual(h,before)
  before.inventory[0].deck=draft
  assert.throws(()=>readNative(before),/Cyberpunk 2020/)
}

test('CP2020 memory tiers include each upper bound and never round down fractional complexity',()=>{
  const plan=n=>softwarePlan(design({params:[],power:1,adjust:n-11}))
  assert.throws(()=>plan(9))
  assert.equal(plan(10).mu,1)
  for(const [i,n] of [15,20,25,30,35,40].entries()){
    assert.equal(plan(n).mu,i+1)
    assert.equal(plan(n+1).mu,i+2)
    const fractional=softwarePlan(design({functions:['compiler'],params:[],power:2,
      parts:[{name:'Модуль',complexity:11}],adjust:n-17}))
    assert.equal(fractional.complexity,n+0.5)
    assert.equal(fractional.mu,i+2)
  }
  assert.equal(plan(110).mu,7)
})

test('CP2020 Hellhound costs 10,000 eb and two programmers share one inclusive roll and 240 hours',()=>{
  const plan=softwarePlan(hellhound())
  const {base,complexity,mu,power,hours,rate,price}=plan
  assert.deepEqual({base,complexity,mu,power,hours,rate,price},
    {base:40,complexity:40,mu:6,power:6,hours:240,rate:25,price:10000})
  assert.deepEqual(softwareTeam(plan,9,9,[]),{base:18,needed:22,hours:240})
  const team=softwareTeam(plan,8,10,[{int:9,rank:7}])
  assert.deepEqual(team,{base:34,needed:6,hours:120})
  assert.deepEqual(softwareCheck(plan,team,5),{total:39,success:false})
  assert.deepEqual(softwareCheck(plan,team,6),{total:40,success:true})
  for(const face of [0,11,1.5,'6',null])assert.throws(()=>softwareCheck(plan,team,face))
  const boosted=softwareTeam(plan,11,10,[{int:9,rank:7}])
  assert.deepEqual(softwareCheck(plan,boosted,3),{total:40,success:true})
  assert.equal(softwareTeam(plan,13,8,[]).base,21)
  for(const invalid of [[0,9,[]],[14,8,[]],[7,11,[]],[9,9,[{int:11,rank:0}]],[9,9,[{int:8,rank:-1}]],[9,9,[null]],
    [9,9,Array(50).fill({int:1,rank:0})]])assert.throws(()=>softwareTeam(plan,...invalid))
})

test('CP2020 combined functions use the highest known price factor or defer a missing one to the Referee',()=>{
  for(const functions of [['antiIce','detect'],['detect','antiIce']]){
    const p=softwarePlan(design({functions,params:[],adjust:-2}))
    assert.deepEqual([p.complexity,p.rate,p.price],[34,4,1360])
  }
  const p=softwarePlan(design({functions:['personal','alert']}))
  assert.deepEqual([p.rate,p.price],[null,null])
})

test('CP2020 Pixie halves total subroutine complexity once and pays for all four in combat and speed',()=>{
  const spec=pixie(),plan=softwarePlan(spec)
  assert.deepEqual([plan.base,plan.complexity,plan.mu,plan.hours,plan.power],[18,60.5,7,363,3])
  const team=softwareTeam(plan,10,9,[{int:10,rank:9},{int:10,rank:9}])
  assert.deepEqual(team,{base:57,needed:4,hours:121})
  assert.equal(softwareCheck(plan,team,3).success,false)
  assert.equal(softwareCheck(plan,team,4).success,true)
  const h=equipped()
  h.software=saveProject(h,null,spec,true)
  const deck=install(h,portable([first])),cards=softwareCards(h.software)
  assert.equal(deckMemory(deck,programStock(h.inventory,cards)),7)
  assert.equal(deckSpeed(deck,cards),-4)
  assert.equal(deck.speed,0)
  assert.equal(netPlan(h,{mode:'initiative',foe:6}).base,h.stats.ref-4)
  assert.equal(netPlan(h,{mode:'wall',foe:6,program:first,power:99}).power,3)
  assert.throws(()=>netPlan(h,{mode:'initiative',foe:6,boost:first}))
})

test('CP2020 initiative accepts an installed speed below the normal manual limit, including after reload',()=>{
  const h=runner()
  acquire(h,'deck-elysia',{free:true})
  const roll=(hero,speed)=>netPlan(hero,{mode:'initiative',foe:6,speed}).base
  assert.throws(()=>roll(h,-100))
  const compiler=()=>design({functions:['compiler'],params:[],power:10,adjust:-50,
    parts:Array.from({length:9},(_,i)=>({name:'Модуль '+(i+1),complexity:10}))})
  h.software=Array.from({length:12},(_,i)=>project(compiler(),'soft-'+(i+1)))
  const deck=install(h,{active:true,mu:20,speed:3,wall:5,programs:h.software.map(p=>p.id)})
  assert.equal(deckSpeed(deck,softwareCards(h.software)),-105)
  const restored=readNative(h)
  assert.equal(roll(restored),h.stats.ref-105)
  assert.equal(roll(restored,-105),h.stats.ref-105)
  assert.throws(()=>roll(restored,-106))
  assert.throws(()=>roll(restored,100))
})

test('CP2020 native saves isolate drafts, copy finished projects and reconstruct cards per character',()=>{
  const h=runner(),legacy=runner()
  delete legacy.software
  assert.deepEqual(readNative(legacy),h)
  const draft=design()
  h.software=saveProject(h,null,draft,false)
  draft.params.length=0
  assert.deepEqual(h.software,[{id:first,ready:false,design:design()}])
  assert.equal(softwareCards(h.software).size,0)
  assert.deepEqual(netPrograms(h),[])
  assert.throws(()=>saveProject(h,second,design(),true))
  h.software=saveProject(h,first,pixie(),true)
  assert.throws(()=>saveProject(h,first,hellhound(),true))
  h.software=saveProject(h,null,h.software[0].design,false)
  assert.deepEqual(h.software.map(p=>[p.id,p.ready]),[[first,true],[second,false]])
  assert.deepEqual(importFile(JSON.stringify(h)),{hero:h,native:true})
  const restored=readNative(h)
  restored.software[0].design.parts[0].complexity=10
  assert.equal(h.software[0].design.parts[0].complexity,30)
  assert.equal(restored.software[1].design.parts[0].complexity,30)
  assert.equal(softwareCards(h.software).get(first).mu,7)
  assert.ok(!catalog.has(first))
  assert.deepEqual(netPrograms(runner()),[])
  for(const other of [createCP(),{...h,system:'red'}]){
    assert.throws(()=>saveProject(other,null,design(),true))
    assert.throws(()=>discardProject(other,first))
  }
})

test('CP2020 rejects forged derived fields, IDs, options, extra subroutine data and oversized libraries',()=>{
  const valid=project(design())
  const library=Array.from({length:80},(_,i)=>project(design(),'soft-'+(i+1)))
  assert.deepEqual(readNative({...runner(),software:library}).software,library)
  const bad=[null,{},[null],[valid,valid],[...library,project(design(),'soft-81')],
    [{...valid,ready:1}],[{...valid,price:1}],[{...valid,mu:0}],[{...valid,design:null}]]
  for(const id of ['soft-0','soft-01','soft-1000000','net-worm','constructor',1,[first]])bad.push([{...valid,id}])
  for(const patch of [
    {name:'  '},{name:'я'.repeat(81)},{note:'н'.repeat(1001)},{power:0},{power:11},{power:'6'},
    {icon:-1},{icon:6},{adjust:-100},{adjust:100},{adjust:0.5},{functions:[]},{functions:['constructor']},
    {functions:['detect','detect']},{params:['__proto__']},{params:['speed','speed']},{params:[['speed']]},
    {parts:pixie().parts},{mu:1},{complexity:10},{price:0},{ready:true},{fields:{Сила:'99'}}
  ])bad.push([project(design(patch))])
  for(const part of [{name:'',complexity:10},{name:'A',complexity:9},{name:'A',complexity:1000},
    {name:'A',complexity:15.5},{name:'A',complexity:20,power:99}])bad.push([project({...pixie(),parts:[part]})])
  bad.push([project({...pixie(),power:4})])
  for(const software of bad)assert.throws(()=>readNative({...runner(),software}),/Cyberpunk 2020/)
})

test('CP2020 a custom program can run directly or under an Imp, keeping only the applicable bonuses',()=>{
  const h=equipped(imp)
  h.software=[project(design()),project(hellhound(),second)]
  const stock=programStock(h.inventory,softwareCards(h.software))
  const initiative=boost=>netPlan(h,{mode:'initiative',foe:6,boost}).base
  const power=mode=>netPlan(h,{mode,program:first,foe:5,power:99}).power
  const direct=install(h,portable([first]))
  assert.equal(deckMemory(direct,stock),3)
  assert.equal(power('detect'),6)
  assert.equal(power('stealth'),8)
  assert.equal(initiative(),h.stats.ref)
  assert.equal(initiative(first),h.stats.ref+2)
  assert.throws(()=>netPlan(h,{mode:'wall',foe:4,program:second}))
  const nested=install(h,portable([imp],{[imp]:[first]}))
  assert.equal(deckMemory(nested,stock),4.5)
  assert.equal(deckSpeed(nested),-1)
  assert.equal(power('detect'),3)
  assert.equal(power('stealth'),5)
  assert.equal(initiative(first),h.stats.ref+1)
  install(h,portable([imp]))
  assert.throws(()=>initiative(first))
  assert.throws(()=>power('stealth'))
})

test('CP2020 live deck edits and native imports reject nested compilers, drafts, repeated and missing projects',()=>{
  const h=equipped(imp)
  h.software=[project(design()),project(pixie(),second),
    project(design({functions:['compiler']}),'soft-3'),{...project(hellhound(),'soft-4'),ready:false}]
  for(const id of [second,'soft-3','soft-4','soft-5'])rejectLoad(h,portable([imp],{[imp]:[id]}))
  for(const id of ['soft-4','soft-5'])rejectLoad(h,portable([id]))
  rejectLoad(h,portable([imp,first],{[imp]:[first]}))
  rejectLoad(h,portable([second],{[second]:[first]}))
  rejectLoad(h,portable([first,second,imp]))
  install(h,portable([first,second]))
  const forged=structuredClone(h)
  forged.software[0].design=hellhound()
  assert.throws(()=>readNative(forged),/Cyberpunk 2020/)
})

test('CP2020 discarding a custom project unloads all copies without changing other slots, money or original hero',()=>{
  const h=equipped('deck-portable','deck-portable',imp,shield)
  h.software=[project(design()),project(hellhound(),second)]
  install(h,portable([first,second]))
  install(h,portable([imp],{[imp]:[first,shield]}),1)
  install(h,portable([imp],{[imp]:[first]}),2)
  const before=structuredClone(h)
  assert.throws(()=>discardProject(h,'soft-9'))
  const changes=discardProject(h,first)
  assert.deepEqual(h,before)
  Object.assign(h,changes)
  assert.deepEqual(h.software,[project(hellhound(),second)])
  assert.deepEqual(h.inventory[0].deck,{...portable([second]),active:false})
  assert.deepEqual(h.inventory[1].deck,{...portable([imp],{[imp]:[shield]}),active:false})
  assert.deepEqual(h.inventory[2].deck,portable([imp]))
  assert.equal(h.money,before.money)
  assert.deepEqual(readNative(h),h)
  h.software=saveProject(h,null,pixie(),true)
  assert.equal(h.software.at(-1).id,first)
  assert.equal(netPrograms(h).some(p=>p.id===first),false)
})
