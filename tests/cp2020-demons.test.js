import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP} from '../cp2020.js'
import {catalog,acquire,deckChange,programStock,removeItem,refund} from '../cp2020-market.js'
import {inventory} from '../cp2020-market-views.js'
import {deckProfile} from '../cp2020-decks.js'
import {deckForm} from '../cp2020-deck-views.js'
import {demonSlots,demonPrograms,deckSpeed,deckMemory} from '../cp2020-demons.js'
import {importFile} from '../lss.js'

const portable='deck-portable',elysia='deck-elysia'
const imp='net-imp',efreet='net-efreet',succubus='net-succubus',balrog='net-balrog'
const worm='net-worm',hammer='net-hammer',flak='net-flak',shield='net-shield',lottery='net-lottery'
const fatal='cb-fatal-attractor'
function runner(...ids){
  const h={...createCP(),role:'netrunner'}
  for(const id of ids)acquire(h,id,{free:true})
  return h
}
function config(h,index,programs,demons){
  const {mu,speed,wall}=deckProfile(catalog.get(h.inventory[index].id))
  const draft={active:true,mu,speed,wall,programs}
  if(demons!==undefined)draft.demons=demons
  return draft
}
function install(h,index,programs,demons){
  const before=structuredClone(h)
  const {changes}=deckChange(h,index,config(h,index,programs,demons))
  assert.deepEqual(h,before)
  Object.assign(h,changes)
  assert.deepEqual(readCP(h),h)
  return h.inventory[index].deck
}
function reject(h,programs,demons){
  const before=structuredClone(h)
  const draft=config(h,0,programs,demons)
  assert.throws(()=>deckChange(h,0,draft))
  const bad=structuredClone(h)
  bad.inventory[0].deck=draft
  assert.throws(()=>importFile(JSON.stringify(bad)),/Cyberpunk 2020/)
  assert.deepEqual(h,before)
}

test('CP2020 bought Demons use the four slot limits on page 143 and charge half MU per child',()=>{
  const children=[worm,flak,shield,hammer,lottery]
  assert.deepEqual([...demonSlots],[[imp,2],[efreet,3],[succubus,4],[balrog,5]])
  for(const [parent,count] of demonSlots){
    const h=runner(elysia,parent,...children,'net-invisibility')
    const slots=children.slice(0,count)
    const deck=install(h,0,[parent],{[parent]:slots})
    const stock=programStock(h.inventory)
    assert.equal(deckMemory(deck,stock),stock.get(parent)+slots.reduce((s,id)=>s+stock.get(id)/2,0))
    assert.equal(deckSpeed(deck),3-count)
    assert.deepEqual(demonPrograms(deck),new Map(slots.map(id=>[id,parent])))
    reject(h,[parent],{[parent]:[...slots,'net-invisibility']})
    slots.pop()
    assert.equal(deck.demons[parent].length,count)
  }
})

test('CP2020 deck saves keep the flat format until a subroutine is loaded and never alias child arrays',()=>{
  const h=runner(portable,imp,worm,shield)
  const plain=install(h,0,[imp,shield])
  assert.ok(!Object.hasOwn(plain,'demons'))
  assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
  assert.deepEqual(demonPrograms(plain),new Map())
  assert.equal(deckSpeed(plain),plain.speed)
  assert.deepEqual(install(h,0,[imp,shield],{}),plain)
  const deck=install(h,0,[imp],{[imp]:[worm,shield]})
  const restored=readCP(h)
  assert.deepEqual(restored,h)
  restored.inventory[0].deck.demons[imp].shift()
  assert.deepEqual(deck.demons[imp],[worm,shield])
  assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
  assert.deepEqual(install(h,0,[imp,shield]),plain)
})

test('CP2020 deck rejects missing, ambiguous, repeated, nested or unowned subroutines before spending',()=>{
  const h=runner(elysia,imp,efreet,worm,worm,flak,fatal,'cb-vampyre-ii')
  for(const raw of [null,1,[],false,'net-imp',{[imp]:[]},{[imp]:worm},{[imp]:[worm,worm]},
    {[imp]:[imp]},{[imp]:[efreet]},{[imp]:['cb-vampyre-ii']},{[imp]:[fatal]},{[imp]:[hammer]},
    {[imp]:['constructor']},{[imp]:[[worm]]},{[imp]:[elysia]},{[imp]:[null]},
    {[efreet]:[worm]},{[worm]:[flak]},{constructor:[worm]},{['__proto__']:[worm]}])
    reject(h,[imp],raw)
  reject(h,[worm],{[worm]:[flak]})
  reject(h,[imp,worm],{[imp]:[worm]})
  reject(h,[imp,efreet],{[imp]:[worm],[efreet]:[worm]})
  reject(h,['cb-vampyre-ii'],{'cb-vampyre-ii':[worm]})
})

test('CP2020 half MU over capacity is rejected and speed penalties do not change upgrade costs or refunds',()=>{
  const h=runner(portable,imp,efreet,worm,shield,hammer,flak)
  const nested={[imp]:[worm],[efreet]:[shield]}
  const deck=install(h,0,[imp,efreet],nested)
  assert.equal(deckMemory(deck,programStock(h.inventory)),10)
  assert.equal(deckSpeed(deck),-2)
  reject(h,[imp,efreet],{[imp]:[worm,hammer],[efreet]:[shield]})
  h.money=2000
  const bill=deckChange(h,0,{...deck,speed:1})
  assert.equal(bill.cost,2000)
  Object.assign(h,bill.changes)
  assert.equal(deckSpeed(h.inventory[0].deck),-1)
  assert.equal(refund(h.inventory[0]),2000)
  removeItem(h,0,true)
  assert.equal(h.money,2000)
  assert.deepEqual(h.inventory.map(r=>r.id),[imp,efreet,worm,shield,hammer,flak])
})

test('CP2020 removing a copy reconciles slots independently on active and inactive decks',()=>{
  const h=runner(portable,elysia,lottery,imp,fatal)
  acquire(h,fatal,{free:true,mu:10})
  acquire(h,fatal,{free:true,mu:7})
  for(const i of [0,1])install(h,i,[lottery,imp],{[imp]:[fatal]})
  removeItem(h,6)
  assert.ok(!h.inventory[0].deck.demons)
  assert.deepEqual(h.inventory[1].deck.demons,{[imp]:[fatal]})
  assert.equal(deckSpeed(h.inventory[0].deck),0)
  assert.equal(deckSpeed(h.inventory[1].deck),2)
  removeItem(h,5)
  assert.ok(!h.inventory[1].deck.demons)
  assert.deepEqual(h.inventory[1].deck.programs,[lottery,imp])
  assert.deepEqual(readCP(h),h)
})

test('CP2020 removing a Demon unloads its children without erasing owned programs or other Demons',()=>{
  const h=runner(elysia,imp,imp,efreet,hammer,flak,worm,shield)
  const deck=install(h,0,[imp,efreet],{[imp]:[worm,shield],[efreet]:[hammer,flak]})
  removeItem(h,1)
  assert.equal(demonPrograms(deck).size,4)
  removeItem(h,1)
  assert.deepEqual(deck.programs,[efreet])
  assert.deepEqual(deck.demons,{[efreet]:[hammer,flak]})
  assert.deepEqual(h.inventory.map(r=>r.id),[elysia,efreet,hammer,flak,worm,shield])
  removeItem(h,2)
  assert.deepEqual(deck.demons,{[efreet]:[flak]})
  removeItem(h,2)
  assert.ok(!Object.hasOwn(deck,'demons'))
  assert.equal(deckSpeed(deck),3)
  assert.deepEqual(readCP(h),h)
})

test('CP2020 slots reopen with the saved load and the paper sheet shows core strength, net speed and MU',()=>{
  const h=runner(portable,imp,worm,flak,fatal)
  const deck=install(h,0,[imp],{[imp]:[worm,flak]})
  const form=deckForm(programStock(h.inventory),deckProfile(catalog.get(portable)),deck)
  assert.equal((form.match(/data-deck-child="net-imp"/g)||[]).length,2)
  assert.match(form,/data-slot="0".*?value="net-worm" selected/s)
  assert.match(form,/data-slot="1".*?value="net-flak" selected/s)
  assert.doesNotMatch(form,/<option value="(?:cb-fatal-attractor|net-imp)"/)
  const paper=inventory(h,true)
  for(const html of [inventory(h),paper]){
    assert.match(html,/Скорость \+0 − 2 = −2/)
    assert.match(html,/Занято 6,5 MU/)
    assert.match(html,/Бес \(Сила 3 · Червь, Зенитка\)/)
    assert.doesNotMatch(html,/undefined|NaN|Infinity/)
  }
  assert.doesNotMatch(paper,/<button|<select|data-action/)
})
