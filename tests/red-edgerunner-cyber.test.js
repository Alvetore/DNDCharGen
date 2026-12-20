import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {items} from '../red-market.js'
import {changePurchase,equipment,toggleGlove} from '../red-gear.js'
import {marketRows} from '../red-gear-views.js'
import {combatWeapon} from '../red-ammo.js'
import {weaponControls} from '../red-ammo-views.js'
import {setChromeUpgrade,chromeProblem} from '../red-edgerunner-cyber.js'
import {chromeUpgrades} from '../red-edgerunner-chrome-views.js'

function buy(h,...keys){
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
function hero(...keys){
  const h={...createRed(),money:500000}
  buy(h,...keys)
  return h
}
function denied(h,action){
  const before=structuredClone(h)
  assert.ok(action())
  assert.deepEqual(h,before)
}

test('RED Edgerunners implants have arm choices and page references, upgrades are ordinary gear',()=>{
  const neural=marketRows(true,'neural','','edge')
  assert.deepEqual(neural.map(x=>x.id).sort(),['berserkEdge','davidSandy','deckPort','intraIce','megaDisk','neuroport'])
  const arms=marketRows(true,'arm','','edge')
  assert.deepEqual(arms.map(x=>x.id).sort(),['gorilla','mantis','monowire','projectileSystem'])
  for(const {choices} of arms)assert.deepEqual(choices.map(i=>i.parts[0]),['armL','armR','arm3','arm4'])
  for(const row of [...neural,...arms])for(const item of row.choices){
    assert.ok(item.sources.edge>=34&&item.sources.edge<=36)
    assert.match(item.tip,/^(Госпиталь|Клиника)\./)
    assert.ok(item.loss>0)
  }
  const mods=marketRows(false,'upgrades','','chrome')
  assert.equal(mods.length,9)
  for(const id of ['gorilla','mantis','monowire']){
    const compatible=mods.filter(row=>row.choices[0].upgradeFor===id)
    assert.equal(compatible.length,3)
    for(const {choices:[item]} of compatible){
      assert.equal(item.cyber,false)
      assert.equal(item.sources.chrome,id==='gorilla'?2:3)
      assert.equal(item.price,['wireShock','tungsten'].includes(item.key)?500:1000)
      assert.ok(item.tip.includes(item.effect))
    }
  }
})

test('RED Edgerunners neural options enforce Neuroport, ICE and deck limits and accelerator exclusivity',()=>{
  const h=hero('link','berserkEdge','davidSandy')
  assert.equal(equipment(h).used.neural,3)
  assert.equal(equipment(h).limitLoss,8)
  for(const key of ['intraIce','megaDisk','deckPort','sandevistan','kerenzikov','davidSandy'])
    denied(h,()=>changePurchase(h,key,1))
  const port=hero('neuroport','deckPort','intraIce','intraIce','intraIce')
  assert.equal(equipment(port).capacity.neural,5)
  assert.equal(equipment(port).used.neural,4)
  for(const key of ['intraIce','deckPort'])denied(port,()=>changePurchase(port,key,1))
  buy(port,'megaDisk')
  denied(port,()=>changePurchase(port,'megaDisk',1))
  denied(port,()=>changePurchase(port,'neuroport',-1))
  assert.deepEqual(readRed(port),port)
})

test('RED Edgerunners upgrades fit one purchased implant copy at a time and detach without refunds or Humanity changes',()=>{
  const h=hero('arm.armL','gorilla.armL','gorilla.armL','arm.armR','mantis.armR','tungsten','mantisMono')
  const {money}=h,{loss,used}=equipment(h)
  assert.equal(used.armL,4)
  assert.equal(used.armR,2)
  assert.equal(loss,56)
  assert.equal(setChromeUpgrade(h,'gorilla.armL:2','tungsten'),'')
  denied(h,()=>setChromeUpgrade(h,'gorilla.armL:1','tungsten'))
  denied(h,()=>setChromeUpgrade(h,'gorilla.armL:2','mantisMono'))
  denied(h,()=>setChromeUpgrade(h,'gorilla.armL:1','mantisMono'))
  denied(h,()=>setChromeUpgrade(h,'glovePart.gorilla-armL:1','tungsten'))
  denied(h,()=>changePurchase(h,'tungsten',-1))
  denied(h,()=>changePurchase(h,'gorilla.armL',-1))
  assert.equal(setChromeUpgrade(h,'mantis.armR:1','mantisMono'),'')
  assert.deepEqual(readRed(h),h)
  assert.equal(setChromeUpgrade(h,'gorilla.armL:2'),'')
  assert.equal(setChromeUpgrade(h,'gorilla.armL:1','tungsten'),'')
  assert.equal(h.money,money)
  assert.equal(equipment(h).loss,loss)
  assert.equal(changePurchase(h,'gorilla.armL',-1),'')
  assert.deepEqual(readRed(h),h)
})

test('RED Edgerunners upgrade controls distinguish available, fitted and absent equipment',()=>{
  const h=hero()
  assert.equal(chromeUpgrades(h),'')
  buy(h,'arm.armR','monowire.armR')
  assert.match(chromeUpgrades(h),/data-value="upgrades"/)
  buy(h,'wireShock','wireHeat','wireBarbs','mantisOpt')
  const choices=chromeUpgrades(h)
  for(const mod of ['wireShock','wireHeat','wireBarbs'])assert.ok(choices.includes('monowire.armR:1|'+mod))
  assert.doesNotMatch(choices,/mantisOpt/)
  assert.equal(setChromeUpgrade(h,'monowire.armR:1','wireShock'),'')
  const fitted=chromeUpgrades(h)
  assert.match(fitted,/data-value="monowire\.armR:1\|"/)
  assert.match(fitted,/Электрошокер/)
  assert.doesNotMatch(fitted,/wireHeat|wireBarbs/)
  assert.match(weaponControls(h,calculateRed(h),combatWeapon(h,'monowire.armR'),1),/без сознания/)
})

test('RED Edgerunners Gorilla extra damage rolls use only the selected fitted copy and respect gloves',()=>{
  const h=hero('arm.armR','gorilla.armR','gorilla.armR','gorillaLever','tungsten','glove.armR')
  const first='gorilla.armR:1',second='gorilla.armR:2'
  assert.equal(combatWeapon(h,first),undefined)
  assert.equal(setChromeUpgrade(h,first,'gorillaLever'),'')
  assert.equal(setChromeUpgrade(h,second,'tungsten'),'')
  const base=combatWeapon(h,'gorilla.armR'),cover=combatWeapon(h,first),heavy=combatWeapon(h,second)
  assert.deepEqual([base.bonus,base.dice,base.rof],[1,3,2])
  assert.deepEqual([cover.dice,cover.noCrit],[6,true])
  assert.deepEqual([heavy.dice,heavy.rof],[4,1])
  const controls=weaponControls(h,calculateRed(h),base,2)
  assert.match(controls,/По укрытию · 6к6/)
  assert.match(controls,/Урон 4к6 · СКОР 1/)
  assert.equal(toggleGlove(h,'armR'),'')
  assert.equal(combatWeapon(h,second),undefined)
  assert.equal(toggleGlove(h,'armR'),'')
  assert.equal(setChromeUpgrade(h,second),'')
  assert.equal(combatWeapon(h,second),undefined)
})

test('RED Edgerunners upgrade import rejects missing targets, malformed state, spoofed IDs, external devices and double use',()=>{
  const h=hero('arm.armL','monowire.armL','monowire.armL','wireBarbs','tungsten')
  const slot='monowire.armL:1'
  for(const chromeMods of [null,[],true,42,'',new Map(),{[slot]:'tungsten'},{[slot]:'wireShock'},
    {[slot]:['wireBarbs']},{[slot]:'toString'},{[slot]:'wireBarbs','monowire.armL:2':'wireBarbs'},
    ...['monowire.armR:1','monowire.armL:0','monowire.armL:01','monowire.armL:3','monowire.armL:1:2',
      'glovePart.monowire-armL:1','spiderPart.monowire:1','__proto__'].map(k=>({[k]:'wireBarbs'}))]){
    assert.ok(chromeProblem({...h,chromeMods}))
    assert.throws(()=>readRed({...h,chromeMods}))
  }
  const old=structuredClone(h)
  delete old.chromeMods
  assert.deepEqual(readRed(old).chromeMods,{})
})
