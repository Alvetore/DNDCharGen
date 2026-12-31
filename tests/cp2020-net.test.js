import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP} from '../cp2020.js'
import {acquire,deckChange,removeItem} from '../cp2020-market.js'
import {connections,netModes,netPrograms,netPlan,resolveNet} from '../cp2020-net.js'

const runner=()=>({...createCP(),role:'netrunner',ranks:{interface:4}})
const initiative={mode:'initiative',speed:2,foe:8}
const duel={mode:'attack',power:5,foe:4,foeInt:8,foeInterface:4}

test('CP2020 NET initiative compares current REF and deck speed against computer INT',()=>{
  const h=runner()
  h.wounds=5
  assert.equal(resolveNet(h,initiative,4,4).success,null)
  assert.equal(resolveNet(h,initiative,4,3).success,true)
  assert.equal(resolveNet(h,initiative,3,4).success,false)
  const base=connection=>netPlan(h,{...initiative,connection}).base
  assert.deepEqual(Object.keys(connections).map(base),[8,6,4,8,8])
  h.wounds=13
  assert.equal(base('keyboard'),3)
})

test('CP2020 NET ties favor concealment and intact walls but the attacker in personal contests',()=>{
  const h=runner(),before=structuredClone(h)
  for(const [mode,expected] of [['detect',false],['stealth',true],['wall',false]]){
    const options={mode,power:4,foe:4}
    assert.equal(resolveNet(h,options,4,4).success,expected)
    assert.equal(resolveNet(h,options,10,9).success,true)
    assert.equal(resolveNet(h,options,1,2).success,false)
  }
  const attack=resolveNet(h,duel,2,2)
  assert.deepEqual([attack.total,attack.opposingTotal,attack.success],[18,18,true])
  assert.equal(resolveNet(h,{...duel,mode:'defense'},2,2).success,false)
  assert.equal(resolveNet(h,{...duel,mode:'defense'},3,2).success,true)
  assert.deepEqual(h,before)
})

test('CP2020 NET duels use current INT and active Interface, applying one connection ruling at a time',()=>{
  const h=runner()
  h.wounds=9
  const base=connection=>netPlan(h,{...duel,connection}).base
  assert.deepEqual(Object.keys(connections).map(base),[13,13,13,9,11])
  h.ranks.interface=0
  assert.equal(netPlan(h,{...duel,connection:'terminal'}).penalty,0)
  h.role='solo'
  h.ranks.interface=9
  for(const mode of Object.keys(netModes))assert.throws(()=>netPlan(h,{...duel,mode}),/Нетраннеру/)
  assert.throws(()=>netPlan({...h,system:'red',role:'netrunner'},duel))
})

test('CP2020 NET utility and trace rolls use one die with inclusive thresholds',()=>{
  const h=runner(),utility={mode:'utility',power:4}
  assert.equal(resolveNet(h,utility,4).success,true)
  assert.equal(resolveNet(h,utility,5).success,false)
  for(const route of ['1+2+3+3+4+2',' 1, 2, 3, 3, 4, 2 ','1 2 3 3 4 2']){
    const trace={mode:'trace',power:6,route}
    const r=resolveNet(h,trace,9)
    assert.deepEqual([r.dice,r.total,r.opposingTotal,r.success],[1,15,15,true])
    assert.equal(resolveNet(h,trace,8).success,false)
  }
  for(const route of ['',{},null,'1+','1,,2','-1','1.2','2 + + 3','1 '.repeat(251)])
    assert.throws(()=>netPlan(h,{mode:'trace',power:6,route}),/LDL/)
})

test('CP2020 NET inventory deduplicates programs, keeps unknown strength manual and honors a selected target',()=>{
  const h=runner(),power=(program,n)=>netPlan(h,{mode:'utility',program,power:n}).power
  for(const id of ['cb-wolf','w-knife','cb-wolf','cb-termite','cb-psychodrome'])acquire(h,id,{free:true})
  const before=structuredClone(h)
  assert.deepEqual(netPrograms(h).map(p=>[p.id,p.power]),[['cb-wolf',4],['cb-termite',null],['cb-psychodrome',4]])
  assert.equal(power('cb-wolf',42),4)
  assert.equal(power('cb-psychodrome',5),5)
  assert.equal(power('cb-psychodrome'),4)
  assert.equal(power('cb-termite',3),3)
  assert.throws(()=>power('cb-termite'))
  for(const id of ['cb-bulldog','w-knife',['cb-wolf']])assert.throws(()=>power(id,6))
  assert.deepEqual(h,before)
  h.role='solo'
  assert.deepEqual(netPrograms(h),[])
})

test('CP2020 active deck supplies speed and filters installed software while preserving manual play',()=>{
  const h=runner()
  for(const id of ['deck-elysia','net-wizards-book','net-flak','net-replicator','cb-wolf'])acquire(h,id,{free:true})
  const load={active:true,mu:20,speed:3,wall:5,programs:['net-wizards-book','net-flak','net-replicator']}
  Object.assign(h,deckChange(h,0,load).changes)
  assert.equal(netPlan(h,{mode:'initiative',foe:8}).base,11)
  assert.equal(netPlan(h,{mode:'initiative',foe:8,speed:4}).base,12)
  assert.deepEqual(netPrograms(h).map(p=>p.id),load.programs)
  for(const [program,values] of [['net-wizards-book',[4,6]],['net-flak',[4,2]],['net-replicator',[3,4]]]){
    const power=n=>netPlan(h,{mode:'wall',foe:5,program,power:n}).power
    assert.equal(power(),values[0])
    assert.equal(power(values[1]),values[1])
    assert.throws(()=>power(9))
  }
  assert.throws(()=>netPlan(h,{mode:'utility',program:'cb-wolf'}))
  assert.equal(netPlan(h,{mode:'utility',power:5}).power,5)
  removeItem(h,0)
  assert.equal(netPrograms(h).length,4)
  assert.equal(netPlan(h,{mode:'initiative',foe:8}).base,8)
})

test('CP2020 NET rejects malformed choices and dice before reporting a result',()=>{
  const h=runner()
  for(const bad of [{mode:'constructor'},{mode:['wall']},{connection:'toString'},{connection:null},
    {power:-1},{foe:1.5},{foeInt:Infinity},{foeInterface:'5'},{mode:'initiative',speed:-100}])
    assert.throws(()=>netPlan(h,{...duel,...bad}))
  for(const face of [0,11,undefined,'1',NaN,2.5]){
    assert.throws(()=>resolveNet(h,initiative,face,2))
    assert.throws(()=>resolveNet(h,initiative,2,face))
  }
})
