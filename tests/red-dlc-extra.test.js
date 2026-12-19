import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {market,items} from '../red-market.js'
import {changePurchase,takeHit,toggleChair,toggleGlove} from '../red-gear.js'
import {marketRows} from '../red-gear-views.js'
import {housingBill,updateHousing} from '../red-housing.js'
import {combatWeapon,reload,magazine,planShot,consumeShot} from '../red-ammo.js'
import {sheet} from '../red-views.js'

function buy(h,...keys){
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
function hero(...keys){
  const h={...createRed(),money:50000}
  buy(h,...keys)
  return h
}
function blocked(h,key,delta=1){
  const before=structuredClone(h)
  assert.ok(items.has(key),key)
  assert.ok(changePurchase(h,key,delta),key)
  assert.deepEqual(h,before)
}

test('RED core refills are separate equipment and Bohemian shoes cost 50 eb',()=>{
  const keys=['pumpCharge','trackerBug','airTank']
  const rows=marketRows(false,'gear','','core')
  const h=hero()
  assert.deepEqual(marketRows(false,'gear','маячок','core').map(row=>row.id),['trackerBug'])
  for(const key of keys){
    const [item]=rows.find(row=>row.id===key).choices
    assert.equal(item.price,50)
    assert.ok(item.tip)
  }
  buy(h,...keys)
  assert.equal(h.money,49850)
  assert.equal(calculateRed(h).humanity,60)
  assert.deepEqual(readRed(h),h)
  for(const key of keys)assert.equal(changePurchase(h,key,-1),'')
  assert.equal(h.money,50000)
  assert.equal(items.get('bohemian.g3').label,'Обувь')
  assert.equal(items.get('bohemian.g3').price,50)
})

test('RED Interface equipment keeps the printed pages and prices, including the shared Militech umbrella',()=>{
  const offers={
    11:{rainLining:500,heatLining:500,coldLining:500,rainUmbrella:10,umbrella:1000},
    67:{twoPartCompound:50,brandedSuit:50,camoSleeve:500},
    68:{printGlove:500,palmScanner:20,laserMic:100,ghostsuit:5000},
    69:{nymph:500,parabolicMic:100,makeupKit:100,retinalLens:500,retinaScanner:50},
    70:{translationChip:1000,tankCommander:100},
    79:{derbyArmor:50,derbySkates:50},
    269:{drinkMaster:5000,drinkCartridge:100,animalChip:1000,dynalarPro:100,cyberLiver:100},
    270:{signalJammer:500,vicJammer:100,mird113:500,shiningFinger:50}
  }
  for(const [page,prices] of Object.entries(offers)){
    for(const [id,price] of Object.entries(prices)){
      const choices=market.find(row=>row.id===id).choices
      assert.equal(choices[0].price,price,id)
      for(const item of choices){
        assert.equal(item.sources.interface,Number(page),item.key)
        assert.ok(item.tip,item.key)
      }
    }
  }
  assert.deepEqual(items.get('umbrella').sources,{danger:144,interface:11})
  for(const source of ['danger','interface']){
    assert.deepEqual(marketRows(false,'','Тактический зонт',source).map(r=>r.id),['umbrella'])
  }
  const suits=marketRows(false,'gear','комбинезон','interface')[0].choices
  assert.deepEqual(suits.map(item=>item.price),[50,100,500,1000])
  const h=hero(...suits.map(item=>item.key))
  assert.equal(h.money,48350)
  assert.deepEqual(readRed(h),h)
})

test('RED Segotari and housing lists use individual Interface prices and do not duplicate Double Agent',()=>{
  const prices={
    236:{rushUsed:100,rushRevolution:500,vricade:1000,revolutionGame:50,agentGame:20,mindgames:50,rushUsedGame:20},
    241:{secondHand:50,containerChic:100,dropOfLuxury:500},
    242:{koffPopper:100,koffPops:10,fireSafe:100,hiddenCompartment:100,smartVanity:500,wallArt:20},
    250:{creativeCouture:100,friendlyApartment:500,desiredDecor:1000},
    251:{instantCoffee:100,smartOven:1000,kTechSound:1000,pressureTech:500},
    252:{virtualBBQ:500,an73tr:5000}
  }
  for(const [page,list] of Object.entries(prices)){
    for(const [key,price] of Object.entries(list)){
      const item=items.get(key)
      const section=page==='236'||key==='virtualBBQ'?'games':'furniture'
      assert.deepEqual([item.section,item.price,item.sources.interface],[section,price,Number(page)],key)
      assert.ok(item.tip&&!item.style&&!item.cyber,key)
    }
  }
  assert.equal(items.get('koffPops').pack,10)
  assert.equal(items.get('doubleAgent').price,50)
  assert.deepEqual(marketRows(false,'','Double Agent','interface').map(c=>c.id),['doubleAgent'])
  assert.deepEqual(marketRows(false,'games','RUSH','interface').map(c=>c.id).sort(),
    ['revolutionGame','rushRevolution','rushUsed','rushUsedGame'])
  assert.deepEqual(marketRows(false,'furniture','сейф','interface').map(c=>c.id),['fireSafe'])
  assert.deepEqual(marketRows(false,'furniture','','danger'),[])
  assert.deepEqual(marketRows(true,'games'),[])
})

test('RED home furnishings and games are reversible purchases, with no change to rent, meals, Agents or cyberware',()=>{
  const h=hero('doubleAgent')
  for(const [op,value] of [['home','studio'],['lifestyle','prepack'],['next']]){
    assert.equal(updateHousing(h,calculateRed(h),op,value),'')
  }
  const before=structuredClone(h)
  const bill=()=>housingBill(h,calculateRed(h))
  const expected=bill()
  assert.equal(expected.total,1800)
  const keys=['friendlyApartment','friendlyApartment','kTechSound','kTechSound','smartOven',
    'fireSafe','koffPops','koffPops','agentGame','mindgames','virtualBBQ','an73tr']
  buy(h,...keys)
  assert.equal(h.money,before.money-(2*500+2*1000+1000+100+2*10+20+50+500+5000))
  assert.deepEqual(h.housing,before.housing)
  assert.deepEqual(h.agent,before.agent)
  assert.deepEqual(bill(),expected)
  const d=calculateRed(h)
  assert.equal(d.gear.loss,0)
  assert.equal(d.gear.used.chip,undefined)
  assert.equal(d.gear.sp.body,0)
  const html=sheet(h,d,true)
  for(const text of ['20 шт. всего','Цена за комнату','Zhirafa AN7-3TR','Взлом замков СЛ15','Segotari Mindgames']){
    assert.ok(html.includes(text),text)
  }
  assert.deepEqual(readRed(h),h)
  for(const key of keys)assert.equal(changePurchase(h,key,-1),'',key)
  assert.deepEqual(h,before)
})

test('RED derby uses two separately purchased zones and conditional movement, distinct from regular skates',()=>{
  const h=hero('derbyArmor.body','derbyArmor.head','derbySkates')
  assert.equal(h.money,49850)
  blocked(h,'kevlar.head')
  assert.equal(calculateRed(h).effective.СКО,h.stats.СКО)
  assert.match(items.get('derbySkates').tip,/СКО \+4/)
  assert.match(items.get('skates').tip,/4 м/)
  takeHit(h,'body',8,'normal')
  const {gear}=calculateRed(h)
  assert.deepEqual([gear.sp.head,gear.sp.body,gear.armorPenalty],[7,6,0])
  assert.deepEqual(readRed(h),h)
})

test('RED Translation Chip needs a working Chyron as well as a socket, independent of purchase order',()=>{
  for(const [base,display] of [['eye.eyeR','chyron.eyeR'],['smartLens.eyeL','lensPart.chyron-eyeL']]){
    const h=hero(base,display,'link')
    blocked(h,'translationChip')
    buy(h,'socket','translationChip')
    assert.equal(calculateRed(h).gear.used.chip,1)
    blocked(h,display,-1)
    blocked(h,'socket',-1)
    const reordered={...h,kit:Object.fromEntries(Object.entries(h.kit).reverse())}
    assert.deepEqual(readRed(reordered),reordered)
    const corrupted=structuredClone(h)
    delete corrupted.kit[display]
    assert.throws(()=>readRed(corrupted),/снаряжение/)
    assert.equal(changePurchase(h,'translationChip',-1),'')
    assert.equal(changePurchase(h,display,-1),'')
    blocked(h,'translationChip')
  }
})

test('RED context-dependent effects never grant blanket bonuses and appear as reminders on paper',()=>{
  const h=hero('link','socket','animalChip','cyberLiver','eye.eyeL','vicJammer.eyeL',
    'makeupKit','rainLining','nymph','ghostsuit','drinkCartridge')
  const d=calculateRed(h)
  for(const skill of ['Сопротивление пыткам/наркотикам','Актёрское мастерство','Уход за собой','Скрытность','Проницательность']){
    assert.equal(d.gear.bonuses[skill],undefined)
  }
  const html=sheet(h,d,true)
  for(const text of ['50 распылений','20 раундов','цифровую оптику','алкоголя','100 единиц']){
    assert.ok(html.includes(text),text)
  }
  assert.deepEqual(readRed(h),h)
})

test('RED VA-11 HALL-A implants share installed slots, external equipment uses its own capacity without humanity loss',()=>{
  const h=hero('dynalarPro.armR')
  blocked(h,'mird113.armR')
  blocked(h,'signalJammer')
  blocked(h,'vicJammer.eyeR')
  buy(h,'eye.eyeR','vicJammer.eyeR','chyron.eyeR','audio','signalJammer','cyberLiver')
  blocked(h,'micro.eyeR')
  assert.equal(items.has('lensPart.vicJammer-eyeR'),false)
  const {gear}=calculateRed(h)
  assert.deepEqual([gear.used.eyeR,gear.used.audio,gear.used.armR,gear.used.internal],[3,1,1,1])
  assert.equal(gear.loss,3+7+7+2+7+3+2)
  buy(h,'smartEars','earsPart.signalJammer','spider','spiderPart.dynalarPro')
  assert.equal(calculateRed(h).gear.loss,gear.loss)
  assert.deepEqual(readRed(h),h)
})

test('RED MIRD113 fires nonstandard medium ammunition from an arm, glove or Spider and persists each magazine',()=>{
  for(const [key,base] of [['mird113.armL'],['glovePart.mird113-armL','glove.armL'],['spiderPart.mird113','spider']]){
    const h=hero('piercing.medium','basic.heavy')
    if(base)buy(h,base)
    buy(h,key)
    if(base){
      assert.equal(combatWeapon(h,key),undefined)
      assert.equal(base==='spider'?toggleChair(h,'spider'):toggleGlove(h,'armL'),'')
    }
    const gun=combatWeapon(h,key)
    assert.deepEqual([gun.mag,gun.dice,gun.rof,gun.caliber],[5,2,2,'medium'])
    assert.equal(calculateRed(h).gear.loss,base?0:7)
    assert.ok(reload(h,gun,'basic.heavy'))
    assert.equal(reload(h,gun,'piercing.medium'),'')
    const shot=planShot(h,gun,'single',0)
    assert.equal(shot.dc,13)
    consumeShot(h,shot)
    assert.equal(magazine(h,gun).qty,4)
    assert.deepEqual(readRed(h),h)
    const invalid=structuredClone(h)
    invalid.ammo.mags[key+':1'].qty=6
    assert.throws(()=>readRed(invalid),/боеприпасы/)
  }
})
