import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP} from '../cp2020.js'
import {importFile} from '../lss.js'
import {
  acquire,ammoOptions,ammoSize,ammoStock,catalog,loadAmmo,readInventory,removeItem,spendAmmo,toggleArmor
} from '../cp2020-market.js'

const rifle='w-ammo-rifle',ap='w-ammo-ap-rifle',gun='w-sternmeyer-cg13'
function equipped(...ids){
  const h=createCP()
  for(const id of ids)acquire(h,id,{free:true})
  return h
}
function rejected(h,action){
  const before=structuredClone(h)
  assert.throws(action)
  assert.deepEqual(h,before)
}
const options=id=>ammoOptions(catalog.get(id))

test('CP2020 ammunition follows the box sizes on page 64, including AP and cased variants',()=>{
  for(const [type,size] of Object.entries({light:100,medium:50,heavy:50,'very-heavy':50,rifle:100,shotgun:12})){
    for(const prefix of ['','ap-','cased-'])assert.equal(ammoSize('w-ammo-'+prefix+type),size)
  }
  for(const [id,n] of [['w-ammo-cannon',1],['w-arrows',12],['w-bolts',12],['w-needles',50],
    ['w-pellets',100],['w-pellets-drug',100],['w-micro-grenades',4],['cb-racate-pack',6],['uk-mpk-ammo',25]]){
    assert.equal(ammoSize(id),n)
  }
  for(const id of [gun,'w-ammo-ap-cannon','constructor',[rifle],null])assert.equal(ammoSize(id),0)
  for(const item of catalog.values()){
    const ids=ammoOptions(item)
    assert.equal(ids.length,new Set(ids).size,item.id)
    for(const id of ids){
      assert.equal(catalog.get(id)?.group,'Боеприпасы',item.id)
      assert.ok(ammoSize(id)>0,item.id)
    }
  }
})

test('CP2020 magazine choices respect listed weapon classes, vintage weapons and special ammunition',()=>{
  for(const [type,ids] of [
    ['light',['w-uzi-miniauto-9','w-hk-mp-2013','uk-mp-2013','w-budgetarms-c13']],
    ['medium',['w-arasaka-minami-10','w-hk-mpk-9','w-streetmaster','uk-browning']],
    ['heavy',['w-hk-mpk-11','w-sternmeyer-35','uk-mpk-11']],
    ['very-heavy',['w-armalite-44','uk-spitfire']],
    ['rifle',[gun,'w-akr-20','cb-fa-15','uk-l85a1']],
    ['shotgun',['w-arasaka-rapid-12','w-sternmeyer-stakeout-10','uk-caws-11','cb-military-10','cb-military-12']]
  ])for(const id of ids)assert.deepEqual(options(id),['w-ammo-'+type,'w-ammo-ap-'+type],id)
  assert.deepEqual(options('w-caws'),['w-ammo-cased-shotgun'])
  assert.deepEqual(options('uk-double-barrel'),['w-ammo-cased-shotgun'])
  assert.deepEqual(options('w-old-fn-fal'),['w-ammo-cased-rifle'])
  assert.deepEqual(options('w-hk-mp5'),['w-ammo-cased-medium'])
  assert.deepEqual(options('w-barrett-arasaka'),['w-ammo-cannon'])
  assert.deepEqual(options('w-nelspot-wombat'),['w-pellets','w-pellets-drug'])
  assert.deepEqual(options('cb-wrist-racate'),['cb-racate-pack'])
  assert.ok(options('uk-mpk-2020').includes('uk-mpk-ammo'))
  assert.ok(!options('uk-mpk-20').includes('uk-mpk-ammo'))
  for(const id of ['cb-crusher','uk-lpa1','w-militech-laser','w-knife','w-ammo-light','missing']){
    assert.deepEqual(options(id),[],id)
  }
})

test('Every compatible box can be reserved, spent, and saved on its corresponding weapon',()=>{
  for(const {id} of catalog.values())for(const ammo of options(id)){
    const h=equipped(id,ammo)
    loadAmmo(h,0,ammo,1)
    spendAmmo(h,0,1)
    assert.deepEqual(h.inventory[0].load,{id:ammo,count:0},id)
    assert.deepEqual(ammoStock(h.inventory,ammo),{free:ammoSize(ammo)-1,total:ammoSize(ammo),loaded:0,spent:1},id)
    assert.deepEqual(readInventory(h.inventory),h.inventory,id)
  }
})

test('Identical guns share a stock without double loading, and switching ammunition releases only that gun',()=>{
  const h=equipped(gun,gun,rifle,ap)
  loadAmmo(h,0,rifle,90)
  loadAmmo(h,1,rifle,10)
  rejected(h,()=>loadAmmo(h,1,rifle,11))
  loadAmmo(h,0,rifle,80)
  loadAmmo(h,1,rifle,20)
  spendAmmo(h,1,12)
  assert.deepEqual(ammoStock(h.inventory,rifle),{total:100,free:0,spent:12,loaded:88})
  loadAmmo(h,0,ap,79)
  assert.deepEqual(ammoStock(h.inventory,rifle),{total:100,free:80,spent:12,loaded:8})
  assert.deepEqual(ammoStock(h.inventory,ap),{total:100,free:21,spent:0,loaded:79})
  rejected(h,()=>loadAmmo(h,1,ap,22))
  loadAmmo(h,0,'',0)
  assert.ok(!Object.hasOwn(h.inventory[0],'load'))
  assert.equal(ammoStock(h.inventory,ap).free,100)
  assert.deepEqual(h.inventory[1].load,{id:rifle,count:8})
})

test('CP2020 fire consumes the oldest purchases first, preserving original quantities and prices',()=>{
  const h=equipped('w-arasaka-rapid-12')
  const shells='w-ammo-shotgun'
  h.money=100
  const first=acquire(h,shells),second=acquire(h,shells,{qty:2})
  loadAmmo(h,0,shells,20)
  spendAmmo(h,0,9)
  assert.ok(!Object.hasOwn(second,'spent'))
  spendAmmo(h,0,9)
  assert.deepEqual(first,{id:shells,qty:1,paid:15,spent:12})
  assert.deepEqual(second,{id:shells,qty:2,paid:30,spent:6})
  assert.equal(h.money,55)
  assert.deepEqual(ammoStock(h.inventory,shells),{total:36,free:16,loaded:2,spent:18})
  loadAmmo(h,0,shells,18)
  spendAmmo(h,0,18)
  assert.deepEqual(ammoStock(h.inventory,shells),{total:36,free:0,loaded:0,spent:36})
  assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
})

test('Manual tracking preserves old sheets. Empty tracked magazines still require a reload',()=>{
  const h=equipped(gun)
  const before=structuredClone(h)
  spendAmmo(h,0,20)
  assert.deepEqual(h,before)
  assert.deepEqual(readInventory(h.inventory),h.inventory)
  rejected(h,()=>loadAmmo(h,0,rifle,1))
  loadAmmo(h,0,rifle,0)
  rejected(h,()=>spendAmmo(h,0,1))
  assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
  loadAmmo(h,0,'',0)
  assert.deepEqual(h,before)
})

test('Undo never refunds spent ammunition or removes reserved rounds. Removing a gun frees its magazine',()=>{
  const h=equipped(gun)
  h.money=100
  acquire(h,rifle)
  loadAmmo(h,0,rifle,35)
  for(const undo of [false,true])rejected(h,()=>removeItem(h,1,undo))
  acquire(h,rifle)
  removeItem(h,2,true)
  assert.equal(h.money,60)
  spendAmmo(h,0,10)
  rejected(h,()=>removeItem(h,1))
  removeItem(h,0,true)
  assert.deepEqual(ammoStock(h.inventory,rifle),{total:100,free:90,spent:10,loaded:0})
  rejected(h,()=>removeItem(h,0,true))
  removeItem(h,0)
  assert.deepEqual(h.inventory,[])
  assert.equal(h.money,60)
})

test('Reordering armor and deleting an exhausted box cannot switch loads between weapon copies',()=>{
  const h=equipped('a-kevlar','w-ammo-cannon','w-barrett-arasaka','w-barrett-arasaka','w-ammo-cannon')
  loadAmmo(h,2,'w-ammo-cannon',1)
  loadAmmo(h,3,'w-ammo-cannon',1)
  spendAmmo(h,2,1)
  toggleArmor(h,0)
  removeItem(h,0)
  rejected(h,()=>spendAmmo(h,0,1))
  spendAmmo(h,1,1)
  assert.equal(h.inventory[2].spent,1)
  assert.deepEqual(readInventory(h.inventory),h.inventory)
})

test('Inventory import validates the shared reserve after reading all rows, and copies loaded magazines',()=>{
  const h=equipped(gun,gun,rifle)
  loadAmmo(h,0,rifle,80)
  loadAmmo(h,1,rifle,20)
  spendAmmo(h,0,3)
  h.inventory[0].jammed=true
  const reverse=readInventory([...h.inventory].reverse())
  assert.deepEqual(reverse,[...h.inventory].reverse())
  assert.notEqual(reverse[2].load,h.inventory[0].load)
  assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
  h.inventory[1].load.count++
  rejected(h,()=>readInventory(h.inventory))
  rejected(h,()=>importFile(JSON.stringify(h)))
})

test('Invalid indices, coercible IDs, illegal amounts and impossible reservations leave the inventory intact',()=>{
  const h=equipped(gun,rifle,'w-knife')
  loadAmmo(h,0,rifle,10)
  for(const i of [1,2,-1,3,0.5,'0',false,null,NaN]){
    rejected(h,()=>loadAmmo(h,i,rifle,1))
    rejected(h,()=>spendAmmo(h,i,1))
  }
  for(const id of ['','constructor','w-ammo-heavy','w-ammo-cased-rifle',[rifle],undefined,null])
    rejected(h,()=>loadAmmo(h,0,id,1))
  for(const n of [91,-1,0.5,'1',true,NaN,Infinity,null,undefined]){
    rejected(h,()=>loadAmmo(h,0,rifle,n))
    rejected(h,()=>spendAmmo(h,0,n))
  }
  rejected(h,()=>spendAmmo(h,0,11))
  rejected(h,()=>spendAmmo(h,0,0))
  h.inventory[1].spent=91
  rejected(h,()=>spendAmmo(h,0,1))
})

test('A malformed later purchase cannot cause partial spending from the first box',()=>{
  const h=equipped(gun,rifle,rifle,rifle)
  h.inventory[1].spent=99
  loadAmmo(h,0,rifle,10)
  for(const fields of [{spent:101},{spent:-1},{spent:'5'},{qty:'1'},{qty:0}]){
    h.inventory[2]={id:rifle,qty:1,paid:0,...fields}
    rejected(h,()=>spendAmmo(h,0,10))
  }
})

test('CP2020 import rejects malformed loads, fake spent counts, and jam markers on unsupported items',()=>{
  const h=equipped(gun,rifle,'w-knife','w-sternmeyer-35','uk-browning','cb-beretta-m24','w-arasaka-rapid-12')
  for(const i of [0,4,5,6])h.inventory[i].jammed=true
  assert.deepEqual(readInventory(h.inventory),h.inventory)
  function invalid(i,fields){
    const list=h.inventory.slice()
    list[i]={...list[i],...fields}
    rejected(list,()=>readInventory(list))
  }
  for(const value of [true,'5',-1,1.5,undefined,null,[],{}]){
    invalid(1,{spent:value})
    invalid(0,{load:{id:rifle,count:value}})
  }
  for(const spent of [0,101])invalid(1,{spent})
  for(const i of [0,2,3])invalid(i,{spent:1})
  for(const load of [false,{},null,[],{id:[rifle],count:1},{id:'w-ammo-heavy',count:0},
    {id:rifle,count:91},{id:'',count:0}])invalid(0,{load})
  for(const i of [1,2,3])invalid(i,{load:{id:rifle,count:1}})
  for(const jammed of [null,false,1,'true',[],{}])invalid(0,{jammed})
  for(const i of [1,2,3])invalid(i,{jammed:true})
})
