import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP,calculateCP} from '../cp2020.js'
import {catalog,zones,acquire,removeItem,toggleArmor,readInventory,armorLayers,armorProfile,repairArmor} from '../cp2020-market.js'

function equip(h,id,options={free:true}){
  acquire(h,id,options,()=>3)
  if(catalog.get(id).kind==='armor')toggleArmor(h,h.inventory.length-1)
  return h.inventory.at(-1)
}

test('Old items have no wear by default. Import copies only the damaged zones of each item',()=>{
  const h=createCP()
  const jacket=equip(h,'a-medium-jacket')
  assert.deepEqual(jacket,{id:'a-medium-jacket',paid:0,worn:true})
  assert.deepEqual(readCP(h),h)
  jacket.wear={torso:18,leftArm:4}
  const restored=readCP(h)
  assert.deepEqual(restored,h)
  assert.deepEqual(armorProfile(restored.inventory),{
    sp:{head:0,torso:0,leftArm:14,rightArm:18,leftLeg:0,rightLeg:0},ev:1,penalty:0
  })
  restored.inventory[0].wear.leftArm=10
  assert.equal(jacket.wear.leftArm,4)
  assert.equal(catalog.get(jacket.id).sp,18)
})

test('Layers preserve row identity and separate wear of identical jackets across changes and removal',()=>{
  const h=createCP()
  const inner=equip(h,'a-light-jacket')
  const outer=equip(h,'a-light-jacket')
  inner.wear={torso:5}
  outer.wear={leftArm:14}
  const layers=armorLayers(h.inventory)
  assert.deepEqual(Object.keys(layers),Object.keys(zones))
  assert.deepEqual(layers.head,[])
  assert.equal(layers.torso[0].row,inner)
  assert.equal(layers.leftArm[1].row,outer)
  assert.equal(layers.torso[0].item,catalog.get(inner.id))
  assert.deepEqual(layers.torso.map(p=>p.sp),[9,14])
  assert.deepEqual(layers.leftArm.map(p=>p.sp),[14,0])
  assert.equal(armorProfile(h.inventory).sp.torso,18)
  assert.equal(armorProfile(h.inventory).sp.leftArm,14)
  toggleArmor(h,0)
  assert.equal(armorProfile(h.inventory).sp.torso,14)
  assert.deepEqual(readInventory(h.inventory),h.inventory)
  toggleArmor(h,0)
  assert.deepEqual(armorLayers(h.inventory).torso.map(p=>p.sp),[14,9])
  removeItem(h,0)
  assert.equal(armorProfile(h.inventory).sp.torso,9)
  assert.deepEqual(readInventory(h.inventory)[0].wear,{torso:5})
})

test('Worn clothing stays outside damaged implants and European skin regardless of acquisition order',()=>{
  const h=createCP()
  equip(h,'a-heavy-jacket').wear={torso:20}
  equip(h,'c-skinweave').wear={torso:4}
  equip(h,'eu-bio-skin').wear={torso:1}
  const restored=readCP(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(restored,h)
  const layers=armorLayers(restored.inventory)
  assert.deepEqual(layers.torso.map(p=>[p.item.id,p.sp]),[['eu-bio-skin',5],['c-skinweave',8],['a-heavy-jacket',0]])
  assert.deepEqual(layers.head.map(p=>p.sp),[6,12])
  const d=calculateCP(restored)
  assert.deepEqual([d.protection.torso,d.protection.head,d.armor.penalty,d.armor.ev],[13,16,1,3])
  repairArmor(restored,2)
  repairArmor(restored,1)
  assert.equal(calculateCP(restored).protection.torso,16)
  assert.equal(calculateCP(restored).loss,d.loss)
})

test('Depleted armor still occupies a hard layer and counts for encumbrance and the three-layer limit',()=>{
  const h=createCP()
  equip(h,'a-vest').wear={torso:20}
  acquire(h,'a-door-gunner',{free:true})
  const snapshot=structuredClone(h)
  assert.throws(()=>toggleArmor(h,1),/жёсткий/)
  assert.deepEqual(h,snapshot)
  equip(h,'a-kevlar').wear={torso:10}
  equip(h,'a-medium-jacket').wear={torso:18}
  const profile=armorProfile(h.inventory)
  assert.deepEqual([profile.sp.torso,profile.ev,profile.penalty],[0,4,2])
  acquire(h,'a-light-jacket',{free:true})
  assert.throws(()=>toggleArmor(h,h.inventory.length-1),/три слоя/)
  assert.throws(()=>readInventory([...h.inventory,{id:'a-kevlar',paid:0,worn:true,wear:{torso:10}}]),/три слоя/)
})

test('Repair clears all zones on one item only and respects manual overrides including zero',()=>{
  const h=createCP()
  h.money=500
  h.wounds=6
  h.armor.leftArm=0
  h.armor.torso=17
  const jacket=equip(h,'cb-gibson-jacket',{ev:2})
  const vest=equip(h,'a-kevlar',{})
  vest.wear={torso:3}
  const intact=structuredClone(h)
  jacket.wear={torso:8,leftArm:12,rightArm:1}
  const d=calculateCP(h)
  assert.deepEqual([d.protection.leftArm,d.protection.torso,d.protection.rightArm],[0,17,13])
  repairArmor(h,0)
  assert.deepEqual(h,intact)
  assert.deepEqual(calculateCP(h).protection,{...d.protection,rightArm:14})
  toggleArmor(h,1)
  repairArmor(h,1)
  assert.deepEqual(h.inventory[1],{id:'a-kevlar',paid:90,worn:false})
})

test('Import rejects untracked zones, nonpositive or forged wear and items with no SP',()=>{
  const jacket={id:'a-light-jacket',paid:0,worn:false}
  for(const wear of [null,undefined,false,0,'',[],{},[1],{leg:1},{head:1},{rightLeg:1},
    {torso:1,unknown:1},{torso:0},{torso:-1},{torso:1.5},{torso:15},{torso:null},{torso:true},
    {torso:'1'},{torso:[1]},{torso:Infinity},JSON.parse('{"__proto__":1}')]){
    assert.throws(()=>readInventory([{...jacket,wear}]))
  }
  for(const row of [{id:'a-clothes',worn:true},{id:'w-ammo-ap-rifle',qty:1},{id:'c-biomonitor',loss:1}]){
    const saved={...row,paid:0}
    assert.doesNotThrow(()=>readInventory([saved]))
    assert.throws(()=>readInventory([{...saved,wear:{torso:1}}]))
  }
})

test('Repair rejects missing indices, intact items and malformed wear without state changes',()=>{
  const h=createCP()
  equip(h,'a-light-jacket')
  equip(h,'a-vest').wear={head:1}
  const before=structuredClone(h)
  for(const index of [-1,0,1,2,null,'1',0.5,NaN])assert.throws(()=>repairArmor(h,index))
  assert.deepEqual(h,before)
})
