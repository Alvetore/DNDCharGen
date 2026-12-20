import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {setEra} from '../red-edgerunner.js'
import {changePurchase} from '../red-gear.js'
import {scripts,targetAction,targetProblem,connectTarget,connectionProblem} from '../red-scripts.js'
import {changeProgram,deckAction,interfaceProblem,newNetTurn,toggleDeckPort} from '../red-net.js'
import {deckInfo} from '../red-net-data.js'
import {netLimit} from '../red-role-tables.js'
import {netView,rollInterface} from '../red-net-views.js'

function runner(rank=4,...keys){
  const h=createRed()
  h.money=30000
  h.role='netrunner'
  h.rank=rank
  assert.equal(setEra(h,'starter'),'')
  for(const key of ['deck.normal',...keys])assert.equal(changePurchase(h,key,1),'',key)
  return h
}
const a={name:'Мишень',ice:0,direct:false},b={name:'Вторая цель',ice:3,direct:false}
const roundTrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
test('RED 2070 · rank gates, firewall failure, stealth, ICE tiers and a single attempt even when a script fails',()=>{
  assert.equal(scripts.length,11)
  assert.deepEqual([1,2,3,4].map(rank=>scripts.filter(s=>s.rank===rank).length),[2,2,4,3])
  for(const rank of [1,2,3,4]){
    const h=runner(rank)
    assert.equal(connectTarget(h,a,6,true),'')
    assert.equal(h.netSpent,1)
    if(rank<3){
      assert.ok(!h.net.online)
      assert.equal(h.net.targets.length,0)
      assert.equal(connectTarget(h,a,7,true),'')
    }
    newNetTurn(h)
    for(const s of scripts)assert.equal(!targetProblem(h,0,s.id),s.rank<=rank)
    assert.equal(targetAction(h,0,'move',6),'')
    assert.equal(h.net.targets[0].noticed,false)
    assert.match(targetProblem(h,0,'shock'),/уже потрачена/)
    newNetTurn(h)
    assert.equal(targetAction(h,0,'shock',7),'')
    assert.ok(h.net.targets[0].noticed)
    roundTrip(h)
  }
  for(const ice of [1,2,3]){
    const h=runner(10)
    connectTarget(h,{...a,ice},0,false)
    assert.ok(targetProblem(h,0,'puppet'))
    const dc=4+2*ice
    assert.equal(targetAction(h,0,'gate',dc),'')
    assert.equal(h.net.targets[0].left,ice)
    for(let i=0;i<ice;i++)assert.equal(targetAction(h,0,'gate',dc+1),'')
    newNetTurn(h)
    assert.ok(targetProblem(h,0,'bait'))
    assert.equal(targetAction(h,0,'puppet',14),'')
    roundTrip(h)
  }
})
test('RED 2070 · independent targets, safe exit, hour lockout and saved per-turn attempts',()=>{
  const h=runner(10)
  assert.equal(connectTarget(h,a,0,true),'')
  assert.ok(connectionProblem(h,{...a,name:'МИШЕНЬ'}))
  assert.equal(connectTarget(h,b,0,true),'')
  assert.equal(targetAction(h,0,'bait',11),'')
  assert.equal(h.net.targets[0].noticed,false)
  assert.equal(targetAction(h,1,'gate',11),'')
  assert.equal(h.net.targets[1].left,2)
  assert.equal(targetAction(h,0,'leave'),'')
  assert.equal(h.netSpent,5)
  assert.ok(h.net.online)
  assert.ok(deckAction(h,'leave'))
  assert.equal(targetAction(h,0,'unsafe'),'')
  assert.ok(!h.net.online)
  roundTrip(h)
  newNetTurn(h)
  assert.match(connectionProblem(h,b),/час/)
  assert.equal(connectTarget(h,a,0,true),'')
  assert.equal(targetAction(h,0,'move',6),'')
  assert.equal(targetAction(h,0,'leave'),'')
  assert.equal(connectTarget(h,a,0,true),'')
  assert.ok(targetProblem(readRed(h),0,'shock'))
})
test('RED 2070 · deck port uses external hardware slots, 20/50 m and a single free personal cable',()=>{
  const h=runner(10,'deckPort')
  const deck=()=>deckInfo(h.net,h.kit)
  assert.equal(deck().range,6)
  assert.equal(changeProgram(h,'range'),'')
  assert.equal(deck().targetRange,8)
  assert.ok(toggleDeckPort(h))
  assert.equal(changePurchase(h,'megaDisk',1),'')
  assert.equal(toggleDeckPort(h),'')
  assert.deepEqual([deck().range,deck().targetRange,deck().disks,deck().used,deck().virtual],[20,50,1,0,true])
  assert.ok(changePurchase(h,'deckPort',-1))
  assert.ok(changePurchase(h,'megaDisk',-1))
  assert.equal(changePurchase(h,'megaDisk',1),'')
  assert.equal(connectTarget(h,{...b,direct:true},0,false),'')
  assert.equal(h.net.targets[0].left,0)
  assert.ok(connectionProblem(h,{...a,direct:true}))
  assert.equal(netLimit(h),7)
  h.netSpent=7
  roundTrip(h)
  assert.ok(changePurchase(h,'megaDisk',-1))
  assert.equal(targetAction(h,0,'unsafe'),'')
  assert.equal(netLimit(h),5)
  roundTrip(h)
  assert.ok(connectionProblem(runner(),{...b,direct:true}))
})
test('RED 2070 · Scanner shares the action pool, role penalties and turn reset; import rejects invalid connections',()=>{
  const h=runner(4)
  connectTarget(h,a,0,true)
  const d=calculateRed(h)
  assert.equal(interfaceProblem(h,'Сканер'),'')
  rollInterface(h,d,'Сканер',{askDice:(title,g,cb)=>cb(()=>4),done:error=>assert.ok(!error),show:()=>{}})
  assert.equal(h.netSpent,2)
  assert.equal(h.net.meat,false)
  assert.match(netView(h,d),/Скрипты · до 6 м/)
  roundTrip(h)
  for(const patch of [{targets:[{...h.net.targets[0],left:2}]},{locked:[a.name]},{port:true},{tried:[2]},{targets:[]},{online:false}]){
    assert.throws(()=>readRed({...h,net:{...h.net,...patch}}))
  }
  assert.ok(setEra(h,'red'))
  assert.equal(targetAction(h,0,'leave'),'')
  assert.equal(setEra(h,'red'),'')
  newNetTurn(h)
  assert.equal(deckAction(h,'enter'),'')
  assert.match(interfaceProblem(h,'Сканер'),/мясного/)
  assert.doesNotMatch(netView(h,calculateRed(h)),/Скрипты · до/)
})
