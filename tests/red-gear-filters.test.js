import test from 'node:test'
import assert from 'node:assert/strict'
import {items,market} from '../red-market.js'
import {department,fitsSlot,gearFacets,matchesGearFilters} from '../red-gear-filters.js'

const stock=market.flatMap(row=>row.choices).filter(item=>!item.cyber)
const slots=['weapon','ammo','mount','head','body','shield','medical','devices','clothes','gear']
const inSlot=slot=>stock.filter(item=>fitsSlot(item,slot))
const matches=(key,filters)=>matchesGearFilters(items.get(key),filters)

test('RED each equipment slot and market department offers only distinct filters with real matches',()=>{
  const check=(slot,products)=>{
    const facets=gearFacets(slot,products)
    assert.ok(facets.length,slot)
    for(const {id,label,options} of facets){
      assert.ok(label&&options.length>1,slot+' '+id)
      assert.equal(new Set(options.map(([,text])=>text)).size,options.length)
      for(const [value,text] of options){
        assert.ok(value&&text&&typeof value==='string')
        const found=products.filter(item=>matchesGearFilters(item,{[id]:value}))
        assert.ok(found.length&&found.length<products.length,slot+' '+id+' '+text)
      }
    }
  }
  for(const slot of slots)check(slot,inSlot(slot))
  for(const dept of new Set(stock.map(department)))check(dept,stock.filter(item=>department(item)===dept))
  check('',stock)
  assert.deepEqual(gearFacets('weapon',[items.get('umbrella')]),[])
  assert.deepEqual(gearFacets('shield',[items.get('shield'),items.get('compactShield')]),[])
  assert.deepEqual(gearFacets('medical',[]),[])
  assert.ok(matches('scanner',{category:'',price:'all'}))
})

test('RED slot membership is variant-specific and full suits cover both head and body',()=>{
  for(const item of items.values()){
    const found=slots.filter(slot=>fitsSlot(item,slot))
    if(item.zone==='both')assert.deepEqual(found,['head','body'])
    else assert.equal(found.length,item.cyber?0:1,item.key)
  }
  assert.ok(fitsSlot(items.get('glovePart.knuckles-armL'),'weapon'))
  assert.ok(fitsSlot(items.get('miniC9'),'ammo'))
  assert.ok(fitsSlot(items.get('ammoModule.pistol'),'mount'))
  assert.ok(matches('lightJack.head',{zone:'head',sp:'11',penalty:'no'}))
  assert.ok(matches('denseShield',{hp:'15'}))
})

test('RED weapons combine combat type, class and maximum range without inferring weight from damage',()=>{
  assert.ok(matches('heavyBlade.normal',{range:'melee',weight:'heavy'}))
  assert.ok(!matches('heavyBlade.normal',{range:'ranged'}))
  assert.ok(matches('heavyPistol.high',{range:'ranged',weight:'heavy',distance:'200 м'}))
  assert.ok(matches('crusherShot',{weight:'veryHeavy',distance:'6 м'}))
  assert.ok(matches('hellbringer',{weight:'veryHeavy'}))
  assert.ok(matches('sniper.normal',{weight:'unclassified',distance:'800 м'}))
  assert.ok(matches('helix',{distance:'100 м'}))
  assert.ok(matches('fisherKitty',{distance:'50 м'}))
  assert.ok(matches('umbrella',{range:'melee'}))
  assert.ok(matches('umbrella',{range:'ranged'}))
  assert.ok(!matches('molotov',{range:'ranged'}))
  assert.ok(!matches('ammoModule.pistol',{weight:'medium'}))
})

test('RED accepts any checked value within a weapon filter and requires every active filter',()=>{
  const weight=['light','medium'],distance=['100 м','200 м','400 м']
  assert.ok(matches('lightBlade.normal',{weight}))
  assert.ok(matches('blade.normal',{weight}))
  assert.ok(!matches('heavyBlade.normal',{weight}))
  for(const key of ['helix','heavyPistol.high','smg.normal'])assert.ok(matches(key,{distance}),key)
  for(const key of ['fisherKitty','sniper.normal','blade.normal'])assert.ok(!matches(key,{distance}),key)
  assert.ok(matches('pistol.normal',{weight,distance,skill:['Луки и арбалеты','Короткоствольное оружие']}))
  assert.ok(!matches('heavyPistol.high',{weight,distance}))
  assert.ok(!matches('blade.normal',{weight,distance}))
  assert.ok(matches('umbrella',{range:['ranged','melee']}))
  assert.ok(matches('umbrella',{range:['melee'],distance:[],weight:[]}))
})

test('RED drug, medical, device, gear and module categories retain independent products',()=>{
  assert.ok(matches('blackLace',{category:'Наркотики'}))
  assert.ok(!matches('blackLace',{category:'Медицина'}))
  for(const key of ['scanner','medicalBag','immunoblocker'])assert.ok(matches(key,{category:'Медицина'}))
  assert.ok(matches('toxinVial',{category:'Яды и биотоксины'}))
  assert.ok(matches('deck.normal',{category:'Кибердеки и подключение'}))
  assert.ok(matches('sendMe',{category:'Приложения'}))
  assert.ok(matches('grapple',{department:'tools'}))
  assert.ok(matches('scope.pistol',{category:'Прицелы и оптика'}))
  assert.ok(matches('drumMag.pistol',{category:'Магазины'}))
})

test('RED calibre and garment filters select the exact variant within the same product',()=>{
  const select=(slot,criteria)=>inSlot(slot).filter(item=>matchesGearFilters(item,criteria)).map(item=>item.key)
  assert.deepEqual(select('ammo',{caliber:'rifle',ammo:'basic'}),['basic.rifle'])
  assert.deepEqual(select('ammo',{caliber:'city',ammo:'smart'}),['cityAmmo.smart'])
  assert.deepEqual(select('ammo',{caliber:'liquid',ammo:'poison'}),['sprayLoad.poison'])
  assert.deepEqual(select('clothes',{garment:'Куртка',style:'nomad'}),['nomad.g2'])
})
