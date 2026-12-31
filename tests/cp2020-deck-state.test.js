import test from 'node:test'
import assert from 'node:assert/strict'
import {changeCP,createCP,readCP} from '../cp2020.js'
import {deckProfile} from '../cp2020-decks.js'
import {acquire,catalog,deckChange,maxMoney,programStock,readInventory,refund,removeItem} from '../cp2020-market.js'
import {importFile} from '../lss.js'

const portable='deck-portable',elysia='deck-elysia',fatal='cb-fatal-attractor'
const worm='net-worm',guard='cb-guard-dog',hammer='net-hammer',bunnies='cb-bunnies'
function runner(...ids){
  const h={...createCP(),role:'netrunner'}
  for(const id of ids)acquire(h,id,{free:true,ev:1})
  return h
}
function config(h,index,patch={}){
  const row=h.inventory[index],{mu,speed,wall}=deckProfile(catalog.get(row.id))
  return {active:true,mu,speed,wall,programs:[],...row.deck,...patch}
}
function apply(h,index,patch,cost=0){
  const before=structuredClone(h)
  const result=deckChange(h,index,config(h,index,patch))
  assert.deepEqual(h,before)
  assert.equal(result.cost,cost)
  Object.assign(h,result.changes)
  assert.deepEqual(readInventory(h.inventory),h.inventory)
}
function reject(h,action){
  const before=structuredClone(h)
  assert.throws(action)
  assert.deepEqual(h,before)
}
function invalid(h,index,deck){
  reject(h,()=>deckChange(h,index,deck))
  const rows=h.inventory.map((row,i)=>i===index?{...row,deck}:row)
  assert.throws(()=>readInventory(rows))
  assert.throws(()=>importFile(JSON.stringify({...h,inventory:rows})),/Cyberpunk 2020/)
}

test('CP2020 decks accept a full load, but reject overflow, ambiguous MU and duplicate program IDs',()=>{
  const h=runner(portable,worm,guard,hammer,fatal,worm)
  assert.deepEqual(programStock(h.inventory),new Map([[worm,5],[guard,5],[hammer,1],[fatal,null]]))
  const programs=[worm,guard]
  apply(h,0,{programs})
  programs.pop()
  assert.deepEqual(h.inventory[0].deck.programs,[worm,guard])
  for(const list of [[worm,guard,hammer],[fatal],[worm,worm],[portable],['cb-wolf'],['constructor'],[[hammer]],null,''])
    invalid(h,0,config(h,0,{programs:list}))
  const restored=readInventory([...h.inventory].reverse())
  restored.at(-1).deck.programs.shift()
  assert.deepEqual(h.inventory[0].deck.programs,[worm,guard])
})

test('CP2020 p. 134 charges upgrades only once, prevents downgrades and refunds the purchase plus improvements',()=>{
  const h=runner()
  h.money=25000.03
  acquire(h,portable)
  assert.equal(refund(h.inventory[0]),2000)
  apply(h,0,{mu:20},5000)
  apply(h,0,{speed:3,wall:6},10000)
  apply(h,0,{speed:5,wall:10},8000)
  apply(h,0,{})
  assert.equal(h.money,0.03)
  assert.equal(h.inventory[0].paid,2000)
  for(const patch of [{mu:10},{speed:4},{wall:9}])
    reject(h,()=>deckChange(h,0,config(h,0,patch)))
  const restored=importFile(JSON.stringify(h)).hero
  assert.equal(refund(restored.inventory[0]),25000)
  removeItem(restored,0,true)
  assert.deepEqual(restored.inventory,[])
  assert.equal(restored.money,25000.03)
  removeItem(h,0)
  assert.equal(h.money,0.03)
})

test('CP2020 built-in deck features are free, and insufficient funds or a refund over the wallet cap are atomic',()=>{
  const h=runner(elysia,'cb-net-runner')
  apply(h,0,{})
  apply(h,1,{})
  assert.equal(refund(h.inventory[0]),0)
  assert.equal(refund(h.inventory[1]),0)
  h.money=2999.99
  reject(h,()=>deckChange(h,0,config(h,0,{speed:4,wall:6})))
  h.money=3000
  apply(h,0,{speed:4,wall:6},3000)
  assert.equal(refund(h.inventory[0]),3000)
  assert.equal(h.money,0)
  h.money=maxMoney
  reject(h,()=>removeItem(h,0,true))
})

test('CP2020 all deck forms retain their loads across activation changes, role changes and native JSON import',()=>{
  const ids=[...catalog.values()].filter(item=>deckProfile(item)).map(item=>item.id)
  const h=runner(...ids,hammer)
  assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
  for(const [index,id] of ids.entries()){
    apply(h,index,{programs:[hammer]})
    assert.deepEqual(h.inventory.filter(row=>row.deck?.active).map(row=>row.id),[id])
  }
  const loaded=structuredClone(h.inventory)
  for(const row of loaded.slice(0,-1))assert.deepEqual(row.deck.programs,[hammer])
  changeCP(h,'role','solo')
  reject(h,()=>deckChange(h,0,config(h,0,{active:true})))
  const restored=importFile(JSON.stringify(h)).hero
  assert.deepEqual(restored.inventory,loaded)
  changeCP(restored,'role','netrunner')
  apply(restored,0,{active:true})
  apply(restored,0,{active:false})
  assert.ok(!restored.inventory.some(row=>row.deck?.active))
  for(const row of restored.inventory.slice(0,-1))assert.deepEqual(row.deck.programs,[hammer])
})

test('CP2020 equal deck models are independent and an imported sheet cannot activate both',()=>{
  const h=runner(portable,portable,hammer,worm)
  apply(h,0,{programs:[hammer]})
  apply(h,1,{programs:[worm]})
  assert.deepEqual(h.inventory[0].deck.programs,[hammer])
  assert.equal(h.inventory[0].deck.active,false)
  assert.deepEqual(h.inventory[1].deck.programs,[worm])
  h.inventory[0].deck.active=true
  assert.throws(()=>readInventory(h.inventory))
  assert.throws(()=>readCP(h),/Cyberpunk 2020/)
  assert.throws(()=>importFile(JSON.stringify(h)),/Cyberpunk 2020/)
})

test('CP2020 removing program copies keeps the smallest known MU and unloads only where a replacement no longer fits',()=>{
  const h=runner(portable,elysia,bunnies,fatal)
  acquire(h,fatal,{free:true,mu:10})
  acquire(h,fatal,{free:true,mu:7})
  for(const rows of [h.inventory,[...h.inventory].reverse()])assert.equal(programStock(rows).get(fatal),7)
  for(const index of [0,1])apply(h,index,{programs:[bunnies,fatal]})
  removeItem(h,5)
  assert.equal(programStock(h.inventory).get(fatal),10)
  assert.deepEqual(h.inventory[0].deck.programs,[bunnies])
  assert.deepEqual(h.inventory[1].deck.programs,[bunnies,fatal])
  removeItem(h,4)
  assert.equal(programStock(h.inventory).get(fatal),null)
  assert.deepEqual(h.inventory[1].deck.programs,[bunnies])
  acquire(h,bunnies,{free:true,qty:2})
  removeItem(h,2)
  for(const row of h.inventory.slice(0,2))assert.deepEqual(row.deck.programs,[bunnies])
  removeItem(h,3)
  for(const row of h.inventory.slice(0,2))assert.deepEqual(row.deck.programs,[])
  assert.equal(h.inventory[1].deck.active,true)
  assert.deepEqual(readCP(h),h)
})

test('CP2020 deck validation enforces device-specific bounds, the one-device rule and complete save records',()=>{
  const h=runner(portable,elysia,'cb-net-runner','g-laptop')
  h.money=50000
  const normal=config(h,0)
  for(const [index,patches] of [
    [0,[{mu:9},{mu:11},{mu:21},{speed:-1},{speed:6},{speed:1.5},{wall:1},{wall:11},{wall:'3'}]],
    [1,[{mu:10},{mu:30},{speed:2},{wall:4}]],
    [2,[{mu:20},{mu:34},{speed:0},{wall:2}]]
  ])for(const patch of patches)invalid(h,index,config(h,index,patch))
  for(const deck of [false,null,[],{},[normal],{...normal,extra:true},{...normal,active:1}])invalid(h,0,deck)
  for(const key of Object.keys(normal)){
    const partial={...normal}
    delete partial[key]
    invalid(h,0,partial)
  }
  invalid(h,3,normal)
  acquire(h,portable,{free:true,qty:2})
  invalid(h,4,normal)
  for(const i of [-1,5,0.5,'0',null])reject(h,()=>deckChange(h,i,normal))
  const foreign={...h,system:'red'}
  reject(foreign,()=>deckChange(foreign,0,normal))
})
