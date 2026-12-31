import test from 'node:test'
import assert from 'node:assert/strict'
import {weapons} from '../cp2020-weapons.js'
import {gear} from '../cp2020-gear.js'
import {cyberware} from '../cp2020-cyber.js'
import {chromebook} from '../cp2020-chromebook.js'
import {ukGear} from '../cp2020-uk-gear.js'
import {ukTravel} from '../cp2020-uk-travel.js'
import {gwGear} from '../cp2020-greenwar-guide.js'
import {euGear} from '../cp2020-europe-gear.js'
import {nwGear} from '../cp2020-northwest-gear.js'
import {ncGear} from '../cp2020-nightcity-gear.js'
import {
  catalog,editions,kinds,zones,maxMoney,maxLoss,validMoney,validLoss,
  quote,acquire,removeItem,readInventory,layeredSP,armorProfile,toggleArmor
} from '../cp2020-market.js'

const wallet=(money=maxMoney)=>({inventory:[],money,loss:0})
function unchanged(h,action){
  const before=structuredClone(h)
  assert.throws(action)
  assert.deepEqual(h,before)
}

test('CP2020 market preserves every source ID and attributes all seven books',()=>{
  const ids=new Set()
  for(const [i,items] of [[...weapons,...gear,...cyberware],chromebook,[...ukGear,...ukTravel],gwGear,euGear,nwGear,ncGear].entries()){
    assert.ok(items.length>0)
    for(const item of items){
      const {id,kind,name,group,page,price,priceText}=item
      assert.match(id,/^[a-z0-9-]+$/)
      assert.ok(!ids.has(id),'Duplicate '+id)
      ids.add(id)
      assert.deepEqual(catalog.get(id),{...item,edition:editions[i]},id)
      assert.ok(Object.hasOwn(kinds,kind)&&name&&group&&Number.isInteger(page)&&page>0,id)
      assert.ok(price===null?priceText:validMoney(price),id)
      if(item.sp || kind==='armor'){
        assert.ok(item.zones.length>0&&item.zones.every(k=>Object.hasOwn(zones,k)),id)
        assert.equal(new Set(item.zones).size,item.zones.length,id)
      }
    }
  }
  assert.equal(catalog.size,ids.size)
})

test('CP2020 each catalog item can be quoted, acquired, saved, imported and refunded',()=>{
  for(const [id,item] of catalog){
    const h=wallet()
    // Exercise quantity, maximum level, every available variant and a price set by the referee.
    for(const [variant,[,multiplier]] of (item.variants||[['',1]]).entries()){
      const options={price:item.minPrice??25.25,qty:Math.min(2,item.limit??item.maxQty??2),citizen:1,level:item.levels||1,variant,ev:2,loss:1.5,base:500,rate:60}
      const {row,rule,balance}=quote(h,id,options)
      assert.deepEqual(h,wallet(),id)
      const units=(item.kind==='gear'?options.qty:1)*multiplier*(item.levels||1)
      const fee=item.surgery?{Н:0,М:500,ЗН:1500,КР:2500}[item.surgery]:item.visa?150:0
      const price=item.percent?(item.maxPercent?300:50):item.price??options.price
      assert.equal(row.paid,price*units+fee,id)
      let rolls=0
      const bought=acquire(h,id,options,sides=>{assert.equal(sides,6,id);rolls++;return 3})
      assert.equal(rolls,rule?.count??0,id)
      assert.deepEqual(bought,rule?{...row,loss:rule.base+3*rule.scale*rule.count}:row,id)
      assert.equal(h.money,balance,id)
      assert.equal(balance,maxMoney-row.paid,id)
      assert.deepEqual(h.inventory,[bought],id)
      h.inventory=readInventory(JSON.parse(JSON.stringify(h.inventory)))
      assert.deepEqual(h.inventory,[bought],id)
      removeItem(h,0,true)
      assert.deepEqual(h,wallet(),id)
    }
  }
})

test('UK prices keep equipment versions and deposits separate, and never apply vehicle SP to the hero',()=>{
  const h=wallet(20000)
  assert.equal(ukGear.length,40)
  assert.equal(ukTravel.length,31)
  assert.equal(acquire(h,'uk-mpk-2020').paid,750)
  assert.equal(acquire(h,'uk-mpk-20').paid,775)
  assert.equal(acquire(h,'uk-mpk-ammo',{qty:2}).paid,1000)
  unchanged(h,()=>acquire(h,'uk-wasp'))
  unchanged(h,()=>acquire(h,'uk-wales-board',{price:20.01}))
  assert.equal(acquire(h,'uk-wales-board',{price:12.75,qty:2}).paid,25.5)
  assert.equal(acquire(h,'uk-digest-fax',{qty:3}).paid,14.25)
  unchanged(h,()=>acquire(h,'uk-filter-rent',{price:9.99}))
  acquire(h,'uk-filter-rent',{price:10,qty:4})
  const balance=h.money
  acquire(h,'uk-filter-deposit',{price:25})
  removeItem(h,h.inventory.length-1,true)
  assert.equal(h.money,balance)
  acquire(h,'uk-wyvern',{free:true})
  assert.equal(armorProfile(h.inventory).sp.head,0)
  unchanged(h,()=>acquire(h,'uk-bok'))
  acquire(h,'uk-bok',{ev:1})
  toggleArmor(h,h.inventory.length-1)
  const profile=armorProfile(readInventory(h.inventory))
  assert.deepEqual([profile.sp.head,profile.sp.torso,profile.sp.leftArm,profile.ev],[20,20,0,1])
})

test('Chromebook applies the group tariff, delivery minimum, and agreed percentage before multiplying',()=>{
  const h=wallet(10000)
  assert.equal(quote(h,'cb-continental',{qty:15}).row.paid,3000)
  assert.equal(acquire(h,'cb-continental',{qty:16}).paid,2400)
  assert.equal(acquire(h,'cb-united-purchase',{base:249.99,qty:2}).paid,50)
  assert.equal(acquire(h,'cb-united-purchase',{base:250.05,qty:2}).paid,50.02)
  assert.equal(acquire(h,'cb-chip-backup',{base:800,rate:62.5}).paid,500)
  assert.equal(acquire(h,'cb-chip-backup',{free:true}).paid,0)
  assert.deepEqual(readInventory(h.inventory),h.inventory)
  assert.equal(h.money,6999.98)
  for(const row of h.inventory.slice(0,4))assert.throws(()=>readInventory([{...row,paid:row.paid+1}]))
  for(const data of [{},{base:0},{base:'50'},{base:10.001}])unchanged(h,()=>acquire(h,'cb-united-purchase',data))
  for(const rate of [undefined,49.99,75.01,NaN])unchanged(h,()=>acquire(h,'cb-chip-backup',{base:100,rate}))
  for(const row of [
    {id:'cb-united-purchase',qty:1,paid:25},
    {id:'cb-chip-backup',qty:1,base:100,rate:76,paid:76},
    {id:'cb-fatal-attractor',qty:1,mu:12,paid:750}
  ])assert.throws(()=>readInventory([row]))
  while(h.inventory.length)removeItem(h,0,true)
  assert.deepEqual(h,wallet(10000))
})

test('Chromebook billing keeps deposits separate, enforces ranges and multiplies only the chosen period and level',()=>{
  const h=wallet(2000)
  acquire(h,'cb-asf-phone-advance')
  acquire(h,'cb-asf-phone',{qty:3})
  acquire(h,'cb-pedicab-ride',{qty:5})
  assert.equal(h.money,1980.25)
  assert.equal(acquire(h,'cb-chip-visual-police',{level:3}).paid,600)
  assert.equal(acquire(h,'cb-chip-corporate-update',{level:3,qty:2}).paid,300)
  assert.equal(acquire(h,'cb-security-furniture',{price:20.25,qty:3}).paid,60.75)
  assert.deepEqual(readInventory(h.inventory),h.inventory)
  unchanged(h,()=>acquire(h,'cb-chip-visual-police',{level:4}))
  unchanged(h,()=>acquire(h,'cb-security-furniture',{price:50.01}))
  assert.throws(()=>quote(h,'cb-triumph-tower',{price:799999.99}))
  assert.equal(quote(h,'cb-triumph-tower',{price:800000}).row.paid,800000)
  assert.throws(()=>readInventory([{id:'cb-security-furniture',qty:2,paid:39}]))
})

test('CP2020 prices use cents, multiply the selected variant and refund the actual total',()=>{
  const h=wallet(100)
  assert.equal(acquire(h,'g-maglev',{qty:3}).paid,0.75)
  assert.equal(acquire(h,'g-call').paid,0.50)
  assert.equal(acquire(h,'g-taxi',{qty:2}).paid,11)
  assert.equal(acquire(h,'g-jewelry',{price:10.01,qty:2,variant:2}).paid,60.06)
  assert.equal(h.money,27.69)
  h.inventory=readInventory(h.inventory)
  removeItem(h,3,true)
  assert.equal(h.money,87.75)
  assert.equal(quote(h,'g-jacket',{price:0,variant:3}).row.paid,140)
  assert.equal(quote(h,'g-scooter',{variant:1}).row.paid,1000)
  assert.equal(quote(h,'g-apartment',{qty:3,variant:2}).row.paid,2400)
  assert.equal(quote(h,'g-restaurant',{variant:2}).row.paid,60)
  assert.equal(acquire(h,'g-jewelry',{free:true}).paid,0)
  removeItem(h,3,true)
  removeItem(h,0)
  assert.equal(h.money,87.75)
  for(const bad of [-1,0.001,NaN,Infinity,'10',maxMoney+1]){
    assert.equal(validMoney(bad),false)
    unchanged(h,()=>acquire(h,'g-jewelry',{price:bad}))
  }
  unchanged(h,()=>acquire(h,'g-jewelry',{price:maxMoney,qty:2}))
  unchanged(h,()=>acquire(h,'g-jewelry'))
  unchanged(h,()=>acquire(h,'g-jacket',{variant:5}))
  unchanged(h,()=>acquire(h,'g-taxi',{qty:1.5}))
})

test('CP2020 buying cyberware distinguishes per-level loss, one operation and free items',()=>{
  const h=wallet(4500)
  const muscle=acquire(h,'c-grafted-muscle',{level:2},()=>4)
  assert.deepEqual(muscle,{id:'c-grafted-muscle',level:2,loss:8,paid:3500})
  const booster=acquire(h,'c-kerenzikov',{level:2},()=>5)
  assert.deepEqual(booster,{id:'c-kerenzikov',level:2,loss:10,paid:1000})
  assert.equal(h.money,0)
  const chrome=acquire(h,'c-neural-processor',{free:true},()=>3)
  assert.equal(chrome.paid,0)
  assert.equal(chrome.loss,3)
  assert.equal(acquire(h,'c-realskinn',{free:true},()=>5).loss,-2.5)
  assert.equal(acquire(h,'cb-cutter',{free:true},()=>3).loss,2.5)
  assert.equal(acquire(h,'cb-tazer-grip',{free:true},()=>1).loss,0)
  assert.deepEqual(readInventory(h.inventory),h.inventory)
  removeItem(h,3)
  assert.equal(h.loss,0)
  removeItem(h,0)
  assert.equal(h.loss,8)
  assert.equal(h.money,0)
  removeItem(h,0,true)
  assert.equal(h.loss,8)
  assert.equal(h.money,1000)
})

test('CP2020 failed purchases, invalid indices, and overflows leave the sheet intact',()=>{
  const h=wallet(0)
  let rolls=0
  unchanged(h,()=>acquire(h,'c-neural-processor',{},()=>++rolls))
  assert.equal(rolls,0)
  h.money=5000
  unchanged(h,()=>acquire(h,'c-gills',{},()=>++rolls===2?7:2))
  assert.equal(rolls,2)
  unchanged(h,()=>acquire(h,'c-chemskin',{},()=>1.5))
  unchanged(h,()=>acquire(h,'c-kerenzikov',{level:3},()=>2))
  acquire(h,'c-chemskin',{},()=>3)
  for(const bad of ['length','__proto__','0',NaN,-1,0.5,1]){
    unchanged(h,()=>removeItem(h,bad))
    unchanged(h,()=>toggleArmor(h,bad))
  }
  h.money=maxMoney
  unchanged(h,()=>removeItem(h,0,true))
  h.loss=maxLoss
  unchanged(h,()=>removeItem(h,0))
  assert.ok(validLoss(1.5)&&!validLoss(0.25))
  h.inventory=Array.from({length:500},()=>({id:'g-call',qty:1,paid:0.5}))
  assert.equal(readInventory(h.inventory).length,500)
  unchanged(h,()=>acquire(h,'g-call'))
  assert.throws(()=>readInventory([...h.inventory,h.inventory[0]]))
})

test('CP2020 import discards injected stats and rejects invalid payments, selections and dice',()=>{
  const jacket={id:'a-medium-jacket',worn:true,paid:200}
  assert.deepEqual(readInventory([{...jacket,sp:500,zones:['head'],ev:-20,hard:true,loss:-100,kind:'cyber',name:'<script>'}]),[jacket])
  for(const rows of [null,{},'[]',[null],[[]],[{id:'__proto__',paid:0}],[{id:'missing',paid:0}]]){
    assert.throws(()=>readInventory(rows))
  }
  for(const row of [
    {...jacket,worn:1},{...jacket,paid:-1},{...jacket,paid:0.001},{...jacket,paid:'200'},
    {id:'g-call',qty:1,paid:987654321},{id:'g-call',qty:0,paid:0},{id:'g-call',qty:10000,paid:0},
    {id:'g-jewelry',qty:2,variant:2,paid:60.01},{id:'g-jacket',qty:1,variant:3,paid:35},
    {id:'g-jacket',qty:1,variant:-1,paid:0},{id:'cb-headgear',paid:0,worn:false},
    {id:'cb-headgear',paid:0,worn:true,ev:-1},{id:'c-techhair',paid:200,loss:2},
    {id:'c-neural-processor',paid:1000,loss:2},{id:'c-biomonitor',paid:0,loss:0},
    {id:'c-chemskin',paid:0,loss:2.25},{id:'c-realskinn',paid:0,loss:-4},
    {id:'c-kerenzikov',level:2,paid:0,loss:1},{id:'c-kerenzikov',level:3,paid:0,loss:3},
    {id:'cb-cutter',paid:0,loss:1},{id:'cb-tazer-grip',paid:0,loss:11}
  ])assert.throws(()=>readInventory([row]),JSON.stringify(row))
})

test('CP2020 implant conflicts are enforced on purchase and import in either order',()=>{
  for(const [first,second] of [
    ['c-kerenzikov','c-sandevistan'],['c-kerenzikov','c-kerenzikov'],['c-skinweave','c-skinweave'],
    ['c-grafted-muscle','c-grafted-muscle'],['c-neural-processor','c-neural-processor']
  ]){
    const h=wallet()
    const a=acquire(h,first,{},()=>2),b=acquire(wallet(),second,{},()=>2)
    unchanged(h,()=>acquire(h,second,{},()=>2))
    assert.throws(()=>readInventory([a,b]))
    assert.throws(()=>readInventory([b,a]))
  }
})

test('CP2020 armor uses every bracket on page 102 and the order of wearing, including after reload',()=>{
  for(const [difference,bonus] of [[0,5],[4,5],[5,4],[8,4],[9,3],[14,3],[15,2],[20,2],[21,1],[26,1],[27,0]]){
    assert.equal(layeredSP(30,30-difference),30+bonus)
    assert.equal(layeredSP(30-difference,30),30+bonus)
  }
  assert.equal(layeredSP(1,0),1)
  const h=wallet()
  for(const id of ['a-medium-jacket','a-light-jacket','a-kevlar'])acquire(h,id)
  assert.equal(armorProfile(h.inventory).sp.torso,0)
  for(const i of [2,1,0])toggleArmor(h,i)
  assert.deepEqual(h.inventory.map(row=>row.id),['a-kevlar','a-light-jacket','a-medium-jacket'])
  assert.deepEqual(armorProfile(readInventory(h.inventory)),{
    sp:{head:0,torso:24,rightArm:23,leftArm:23,rightLeg:0,leftLeg:0},ev:3,penalty:2
  })
  for(const i of [0,1,2])toggleArmor(h,i)
  for(const i of [2,1,0])toggleArmor(h,i)
  assert.equal(armorProfile(h.inventory).sp.torso,26)
  acquire(h,'a-heavy-jacket')
  unchanged(h,()=>toggleArmor(h,3))
  const forged=structuredClone(h.inventory)
  forged[3].worn=true
  assert.throws(()=>readInventory(forged))
})

test('CP2020 hard armor conflicts only in shared locations and a referee-supplied EV persists',()=>{
  const h=wallet()
  unchanged(h,()=>acquire(h,'cb-headgear'))
  acquire(h,'cb-headgear',{ev:2})
  toggleArmor(h,0)
  acquire(h,'a-vest')
  toggleArmor(h,1)
  const profile=armorProfile(readInventory(h.inventory))
  assert.equal(profile.sp.head,16)
  assert.equal(profile.sp.torso,20)
  assert.equal(profile.ev,3)
  assert.equal(profile.penalty,0)
  acquire(h,'a-steel-helmet')
  unchanged(h,()=>toggleArmor(h,2))
  unchanged(h,()=>acquire(h,'c-torso-plating',{},()=>3))
  toggleArmor(h,0)
  toggleArmor(h,2)
  assert.equal(armorProfile(h.inventory).sp.head,14)
})

test('CP2020 implants always sit under clothing, skinweave takes a layer without an extra penalty',()=>{
  const h=wallet()
  for(const id of ['a-heavy-jacket','a-light-jacket']){
    acquire(h,id)
    toggleArmor(h,h.inventory.length-1)
  }
  acquire(h,'c-skinweave',{},()=>3)
  const profile=armorProfile(h.inventory)
  assert.equal(profile.sp.torso,27)
  assert.equal(profile.sp.head,12)
  assert.equal(profile.penalty,1)
  assert.equal(profile.ev,3)
  unchanged(h,()=>acquire(h,'c-subdermal-armor',{},()=>3))
  const implants=['c-torso-plating','c-skinweave','c-subdermal-armor'].map(id=>acquire(wallet(),id,{},()=>2))
  for(const rows of [implants,[...implants].reverse()]){
    const armor=armorProfile(readInventory(rows))
    assert.equal(armor.sp.torso,30)
    assert.equal(armor.penalty,1)
  }
})
