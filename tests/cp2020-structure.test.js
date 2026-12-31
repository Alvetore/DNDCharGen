import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP,calculateCP} from '../cp2020.js'
import {acquire,catalog,changeStructure,readInventory} from '../cp2020-market.js'
import {vehicleProfile,vehicleSections} from '../cp2020-transport.js'
import {importFile} from '../lss.js'
import {createRed} from '../red.js'

function equipped(...ids){
  const h=createCP()
  for(const id of ids)acquire(h,id,{free:true})
  return h
}
function apply(h,index,id,max,loss){
  const before=structuredClone(h)
  const inventory=changeStructure(h,index,id,max,loss)
  assert.notEqual(inventory,h.inventory)
  assert.notEqual(inventory[index],h.inventory[index])
  assert.deepEqual(h,before)
  h.inventory=inventory
}
function rejected(h,...args){
  const before=structuredClone(h)
  assert.throws(()=>changeStructure(h,...args))
  assert.deepEqual(h,before)
}

test('CP2020 all 42 vehicles save damage on each section and return to the original JSON after repair',()=>{
  const ids=[...catalog.values()].filter(item=>vehicleProfile(item)).map(item=>item.id)
  const h=equipped(...ids),before=structuredClone(h)
  assert.equal(h.inventory.length,42)
  let count=0
  for(const [index,id] of ids.entries()){
    const expected={}
    for(const part of vehicleSections(vehicleProfile(catalog.get(id)))){
      const max=part.sdp??(100+index)
      apply(h,index,part.id,max,1)
      expected[part.id]={max,left:max-1}
      count++
    }
    assert.deepEqual(h.inventory[index],{...before.inventory[index],structure:expected},id)
  }
  assert.equal(count,78)
  assert.deepEqual(calculateCP(h),calculateCP(before))
  const file=importFile(JSON.stringify(h))
  assert.deepEqual(file,{native:true,hero:h})
  for(const [index,row] of file.hero.inventory.entries()){
    for(const [part,{max}] of Object.entries(row.structure))apply(file.hero,index,part,max,null)
  }
  assert.deepEqual(file.hero,before)
})

test('CP2020 repeated hits clamp at zero, and each repair affects only the selected vehicle and part',()=>{
  const h=equipped('nw-grizzly','nw-grizzly'),original=structuredClone(h)
  apply(h,1,'body',45,9)
  apply(h,1,'engine',2,1)
  apply(h,1,'body',45,4)
  apply(h,1,'engine',2,999999)
  assert.deepEqual(h.inventory[0],original.inventory[0])
  assert.deepEqual(h.inventory[1].structure,{body:{max:45,left:32},engine:{max:2,left:0}})
  const restored=readInventory(h.inventory)
  assert.deepEqual(restored,h.inventory)
  restored[1].structure.engine.left=1
  assert.equal(h.inventory[1].structure.engine.left,0)
  apply(h,1,'engine',2,null)
  assert.deepEqual(h.inventory[1].structure,{body:{max:45,left:32}})
  rejected(h,1,'engine',2,null)
  apply(h,1,'body',45,null)
  assert.deepEqual(h,original)
})

test('CP2020 referee SDP is bounded and stays fixed between first damage and full repair',()=>{
  const h=equipped('g-scooter')
  for(const max of [0,-1,1.5,10000,'50',true,null,undefined,NaN,Infinity])rejected(h,0,'hull',max,1)
  for(const max of [1,9999]){
    apply(h,0,'hull',max,1)
    assert.deepEqual(h.inventory[0].structure,{hull:{max,left:max-1}})
    assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
    rejected(h,0,'hull',12,1)
    rejected(h,0,'hull',12,null)
    apply(h,0,'hull',max,null)
    assert.ok(!Object.hasOwn(h.inventory[0],'structure'))
  }
})

test('CP2020 legacy JSON keeps old prices, variants, group purchases and intact vehicles unchanged',()=>{
  const h=createCP(),legacy={...h}
  delete legacy.inventory
  assert.deepEqual(importFile(JSON.stringify(legacy)).hero,h)
  h.inventory=[
    {id:'g-sedan',qty:1,variant:1,paid:20000},
    {id:'g-sedan',qty:2,variant:0,paid:20000},
    {id:'nw-wolverine',qty:1,paid:0}
  ]
  const restored=importFile('\uFEFF'+JSON.stringify(h)).hero
  assert.deepEqual(restored,h)
  rejected(restored,1,'hull',50,1)
  apply(restored,0,'hull',50,10)
  assert.deepEqual(restored.inventory[0],{...h.inventory[0],structure:{hull:{max:50,left:40}}})
  assert.deepEqual(restored.inventory.slice(1),h.inventory.slice(1))
  apply(restored,0,'hull',50,null)
  assert.deepEqual(restored,h)
})

test('CP2020 structure changes reject invalid indices, section IDs, amounts and undamaged repairs',()=>{
  const h=equipped('g-sedan','nw-grizzly','cb-bell-ir','w-knife')
  for(const index of [-1,2,3,4,0.5,'0',false,undefined,NaN])rejected(h,index,'hull',50,1)
  for(const id of ['','body','constructor','__proto__',['hull'],null,undefined])rejected(h,0,id,50,1)
  rejected(h,1,'hull',50,1)
  rejected(h,1,'tracks',25,1)
  rejected(h,1,'engine',20,1)
  rejected(h,0,'hull',49,1)
  for(const loss of [0,-1,0.5,1000000,'1',true,undefined,NaN,Infinity,null])rejected(h,0,'hull',50,loss)
  apply(h,0,'hull',50,5)
  rejected(h,0,'hull',51,null)
})

test('CP2020 invalid or incomplete damage records cannot pass inventory validation, JSON import or a later hit',()=>{
  const hull={max:50,left:4},saved={hull}
  function invalid(row,structure,id='hull',max=50){
    const h={...createCP(),inventory:[{...row,structure}]}
    assert.throws(()=>readInventory(h.inventory))
    assert.throws(()=>importFile(JSON.stringify(h)),/Cyberpunk 2020/)
    rejected(h,0,id,max,1)
    rejected(h,0,id,max,null)
  }
  const [sedan,grader,scooter,option,knife]=equipped('g-sedan','nw-grader','g-scooter','cb-bell-ir','w-knife').inventory
  for(const structure of [null,0,true,'',[],{},[saved],{engine:hull},{...saved,extra:hull},{...saved,['__proto__']:hull}])
    invalid(sedan,structure)
  for(const value of [null,false,4,'4',[],{},[50,4],{max:50},{left:4},{...hull,sp:5},{max:49,left:4},
    {max:'50',left:4},{max:50,left:'4'},{max:50,left:-1},{max:50,left:1.5},{max:50,left:50},{max:50,left:51}])
    invalid(sedan,{hull:value})
  for(const max of [0,1.5,10000])invalid(scooter,{hull:{max,left:0}})
  invalid(grader,{bucket:{max:100,left:5},hull},'bucket',100)
  invalid(grader,{bucket:{max:100,left:5},engine:{max:2,left:1}},'bucket',100)
  for(const row of [{...sedan,qty:2},option,knife])invalid(row,saved)
})

test('CP2020 vehicle damage neither updates foreign systems nor imports into Cyberpunk RED',()=>{
  const cp=equipped('g-sedan'),red=createRed()
  apply(cp,0,'hull',50,3)
  for(const system of ['red','pf2e','dnd5e14','dnd5e24','',undefined]){
    const foreign={...cp,system}
    rejected(foreign,0,'hull',50,1)
    rejected(foreign,0,'hull',50,null)
    assert.throws(()=>readCP(foreign),/Cyberpunk 2020/)
  }
  assert.deepEqual(importFile(JSON.stringify({...red,inventory:cp.inventory})),{native:true,hero:red})
})
