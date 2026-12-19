import test from 'node:test'
import assert from 'node:assert/strict'
import {bodies} from '../red-fbc-data.js'
import {items} from '../red-market.js'

test('Interface p.159 lists thirteen chassis with separate package price and humanity costs',()=>{
  const rows=Object.values(bodies).sort((a,b)=>a.price-b.price)
  assert.deepEqual(rows.map(b=>[b.price,b.loss]),[
    [9900,21],[10200,14],[12200,39],[13000,37],[16800,53],[17300,52],[17600,53],
    [19600,32],[20500,39],[24900,73],[27480,70],[29200,67],[35000,64]
  ])
  for(const b of rows){
    assert.ok(b.name&&b.tip&&b.page>=145&&b.page<=153)
    assert.ok(Number.isInteger(b.limitLoss)&&b.limitLoss>0&&b.limitLoss<=b.loss)
    assert.equal(b.kit.biosystem,undefined)
  }
  // Джо с ЭМП 8 в освоенном корпусе после терапии, стр. 144.
  assert.equal(80-4-bodies.enforcer.limitLoss,50)
})

test('RED factory chassis meet the minimum implant list, supported frames and vision layouts',()=>{
  for(const [id,{body,kit}] of Object.entries(bodies)){
    for(const key of ['link','audio','cyberSkull','arm.armL','arm.armR','leg.legL','leg.legR']){
      assert.equal(kit[key],1,id+' '+key)
    }
    const frames=['sigma','beta','omega'].filter(key=>kit[key])
    assert.deepEqual(frames,[{12:'sigma',14:'beta',16:'omega'}[body]])
    if(kit.monoVision){
      assert.ok(!kit['eye.eyeL']&&!kit['eye.eyeR'])
      assert.ok(!Object.keys(kit).some(key=>key.includes('.eye')))
    }else{
      assert.equal(kit['eye.eyeL'],1)
      assert.equal(kit['eye.eyeR'],1)
      assert.ok(!Object.keys(kit).some(key=>key.endsWith('.mono')))
    }
  }
  assert.deepEqual(Object.keys(bodies.spyder.kit).filter(k=>k.startsWith('arm.')).sort(),
    ['arm.arm3','arm.arm4','arm.armL','arm.armR'])
  assert.equal(bodies.spyder.kit.shoulder,1)
  assert.equal(bodies.spyder.kit['microvideo.mono'],1)
  assert.equal(bodies.kildare.kit['microWaldo.armR'],1)
  assert.equal(bodies.copernicus.kit['zeroG.legL-legR'],1)
})

test('RED chassis factory parts use real market keys, paired slots and package quantities',()=>{
  for(const [id,b] of Object.entries(bodies)){
    let price=0
    for(const [key,n] of Object.entries(b.kit)){
      const item=items.get(key)
      assert.ok(item,id+' '+key)
      assert.ok(Number.isInteger(n)&&n>0,key)
      assert.ok(item.cyber||key.startsWith('deck.')||item.id==='stunBaton'||item.id==='monoThree',key)
      price+=item.price*n
    }
    // У «Мудреца» цена комплекта включает установленное ПО и оборудование дек.
    assert.equal(price,id==='wiseman'?19800:b.price,id)
  }
})

test('RED Wiseman carries four integrated decks, each upgraded on the correct arm',()=>{
  const {kit}=bodies.wiseman
  for(const arm of ['armL','armR']){
    assert.equal(kit['armDeck.'+arm],2)
    assert.equal(kit['deckUpgrade.'+arm],2)
  }
  assert.equal(kit.fbcSuit,3)
  assert.equal(kit['deck.high'],2)
  assert.equal(kit['deck.fighter'],1)
  assert.equal(kit['deck.kestrel'],1)
})
