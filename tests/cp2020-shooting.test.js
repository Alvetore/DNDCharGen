import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP} from '../cp2020.js'
import {acquire,ammoStock,loadAmmo,toggleArmor} from '../cp2020-market.js'
import {shotPlan,resolveShot,hitDice,shotHits} from '../cp2020-shooting.js'
import {faceRoller} from '../dnd-dice.js'

const mp='w-hk-mp-2013',light='w-ammo-light'
function shooter(id=mp,ammo=light,count=32){
  const h=createCP()
  acquire(h,id,{free:true})
  if(ammo){
    acquire(h,ammo,{free:true})
    loadAmmo(h,0,ammo,count)
  }
  return h
}

test('CP2020 vehicle targeting skips anatomical rolls and keeps mount independent of the target',()=>{
  const h=shooter()
  const normal=shotPlan(h,0).base
  assert.equal(shotPlan(h,0,{zone:'vehicle'}).base,normal)
  assert.equal(shotPlan(h,0,{zone:'vehicle',mount:2}).base,normal+2)
  assert.equal(shotPlan(h,0,{mount:-4}).base,normal-4)
  assert.equal(shotPlan(h,0,{zone:'torso',mount:2}).base,normal-2)
  for(const mount of [-1,1,'2',null])assert.throws(()=>shotPlan(h,0,{mount}))
  assert.throws(()=>shotPlan(h,0,{mode:'suppress',width:2,rounds:10,mount:2}))
  const r=resolveShot(h,0,{mode:'burst',zone:'vehicle',mount:2},{face:8,burst:5})
  const groups=hitDice(r)
  assert.deepEqual(groups.map(g=>[g.sides,g.count]),[[6,4]])
  assert.deepEqual(shotHits(r,faceRoller(groups,[[2,3,4,5]])),[
    {zone:'vehicle',faces:[2,3],total:8},{zone:'vehicle',faces:[4,5],total:12}
  ])
  assert.equal(r.changes.inventory[0].load.count,29)
  assert.equal(h.inventory[0].load.count,32)
})

test('CP2020 range bands include their upper limits except at one metre',()=>{
  const h=shooter()
  for(const [meters,band] of [[0,0],[0.99,0],[1,1],[37.5,1],[37.51,2],[75,2],[75.01,3],[150,3],[150.01,4],[300,4]]){
    const plan=shotPlan(h,0,{meters})
    assert.deepEqual([plan.band,plan.difficulty],[band,10+5*band])
  }
  for(const meters of [-1,300.01,NaN,Infinity,'10'])assert.throws(()=>shotPlan(h,0,{meters}))
  const old=shooter('w-m16',null)
  assert.throws(()=>shotPlan(old,0,{meters:10}),/категорию/)
  assert.equal(shotPlan(old,0,{band:4}).difficulty,30)
  assert.throws(()=>shotPlan(old,0,{band:5}))
})

test('CP2020 current REF, armour, wounds, aim, luck and called shots each contribute once',()=>{
  const h=shooter()
  h.ranks.smg=4
  assert.equal(shotPlan(h,0).base,13)
  acquire(h,'a-heavy-jacket',{free:true})
  toggleArmor(h,2)
  h.wounds=5
  h.luckSpent=5
  const p=shotPlan(h,0,{mode:'burst',zone:'head',aim:2,luck:1,mod:-2})
  assert.deepEqual([p.skill,p.accuracy,p.rate,p.base],[8,1,3,8+1+3+2-4+1-2])
  assert.equal(h.luckSpent,5)
  for(const options of [{aim:4},{luck:2},{mod:1.5},{zone:'constructor'},{mode:'toString'},{series:2},
    {ammoId:light},{mode:'auto',rounds:33}])assert.throws(()=>shotPlan(h,0,options))
  assert.deepEqual([0,1,2,3,4].map(band=>shotPlan(h,0,{mode:'burst',band}).rate),[0,3,3,0,0])
})

test('CP2020 manual burst stages the attack and rolls damage separately for each hit',()=>{
  const h=shooter(),before=structuredClone(h),options={mode:'burst',luck:2}
  for(const dice of [{},{face:1},{face:10},{face:11},{face:5},{face:5,burst:7}])
    assert.throws(()=>resolveShot(h,0,options,dice))
  const r=resolveShot(h,0,options,{face:10,extra:4,burst:4})
  assert.deepEqual([r.check.total,r.hits,r.count],[28,2,3])
  const groups=hitDice(r)
  assert.deepEqual(groups.map(g=>[g.count,g.sides]),[[2,10],[4,6]])
  assert.throws(()=>shotHits(r,faceRoller(groups,[[1,10],[2,3,4]])))
  assert.throws(()=>shotHits(r,faceRoller(groups,[[1,10],[2,3,4,7]])))
  assert.deepEqual(shotHits(r,faceRoller(groups,[[1,10],[2,3,4,5]])),[
    {zone:'head',face:1,faces:[2,3],total:8},{zone:'leftLeg',face:10,faces:[4,5],total:12}
  ])
  assert.deepEqual(h,before)
  Object.assign(h,r.changes)
  assert.equal(h.luckSpent,2)
  assert.deepEqual(ammoStock(h.inventory,light),{total:100,free:68,loaded:29,spent:3})
  assert.deepEqual(readCP(h),h)
})

test('CP2020 misses and fumbles expend rounds and luck, a jam blocks only the affected gun',()=>{
  const h=shooter(mp,light,4)
  acquire(h,mp,{free:true})
  const miss=resolveShot(h,0,{mode:'burst',band:4,luck:1},{face:2})
  assert.equal(miss.hits,0)
  assert.deepEqual(hitDice(miss),[])
  Object.assign(h,miss.changes)
  assert.throws(()=>shotPlan(h,0,{mode:'burst'}),/магазине/)
  const fumble=resolveShot(h,0,{luck:2},{face:1,extra:5})
  assert.equal(fumble.jammed,true)
  assert.equal(fumble.hits,0)
  assert.equal(h.inventory[0].jammed,undefined)
  Object.assign(h,fumble.changes)
  assert.deepEqual([h.inventory[0].load.count,h.inventory[1].spent,h.luckSpent],[0,4,3])
  assert.deepEqual(readCP(h),h)
  assert.throws(()=>shotPlan(h,0),/заклинивание/)
  assert.equal(shotPlan(h,2).count,1)
  for(const [id,threshold] of [['w-uzi-miniauto-9',3],[mp,5],['w-m16',8]]){
    const gun=shooter(id,null)
    assert.equal(resolveShot(gun,0,{},{face:1,extra:threshold}).jammed,true)
    assert.equal(resolveShot(gun,0,{},{face:1,extra:threshold+1}).jammed,false)
  }
  for(const id of ['cb-setsuko-pms','w-budgetarms-c13'])
    assert.equal(resolveShot(shooter(id,null),0,{},{face:1,extra:1}).jammed,false)
})

test('CP2020 automatic hits use the positive margin capped by rounds, not the magazine size',()=>{
  const h=shooter(),auto={mode:'auto',rounds:20}
  assert.deepEqual([1,2,3,4].map(band=>shotPlan(h,0,{...auto,band}).rate),[2,-2,-2,-2])
  assert.equal(shotPlan(h,0,{...auto,rounds:9}).rate,0)
  const tie=resolveShot(h,0,auto,{face:4})
  assert.equal(tie.check.total,tie.difficulty)
  assert.equal(tie.hits,0)
  assert.deepEqual(hitDice(tie),[])
  assert.equal(tie.changes.inventory[0].load.count,12)
  assert.equal(resolveShot(h,0,auto,{face:7}).hits,3)
  assert.equal(resolveShot(h,0,{...auto,rounds:4,mod:30},{face:2}).hits,4)
})

test('CP2020 suppression spends the declared rounds with a target-side check only',()=>{
  const h=shooter(),options={mode:'suppress',rounds:32,width:5}
  for(const invalid of [{width:1.99},{width:Infinity},{aim:1},{zone:'head'},{luck:1},{mod:1}])
    assert.throws(()=>shotPlan(h,0,{...options,...invalid}))
  const r=resolveShot(h,0,options)
  assert.deepEqual([r.check,r.difficulty,r.hits,r.jammed],[null,6,0,false])
  assert.deepEqual(hitDice(r),[])
  assert.equal(h.inventory[0].load.count,32)
  Object.assign(h,r.changes)
  assert.equal(h.inventory[1].spent,32)
  assert.throws(()=>shotPlan(h,0),/магазине/)
})

test('CP2020 burst-only guns, manual ammunition choice and effects without a damage formula',()=>{
  const h=shooter('uk-browning',null)
  assert.throws(()=>shotPlan(h,0),/режим/)
  const options={mode:'burst',ammoId:'w-ammo-ap-medium'}
  assert.throws(()=>shotPlan(h,0,{...options,ammoId:light}),/боеприпасов/)
  for(const [burst,hits] of [[1,1],[4,2],[6,3]]){
    const r=resolveShot(h,0,options,{face:6,burst})
    assert.deepEqual([r.hits,r.count,r.ammoId],[hits,3,options.ammoId])
    assert.ok(!Object.hasOwn(r.changes,'inventory'))
  }
  const effect=resolveShot(shooter('w-militech-laser',null),0,{},{face:8})
  const groups=hitDice(effect)
  assert.deepEqual(groups.map(g=>[g.count,g.sides]),[[1,10]])
  assert.deepEqual(shotHits(effect,faceRoller(groups,[[6]])),[{zone:'leftArm',face:6}])
})

test('CP2020 automatic shotguns apply the same series penalty to every attack and AP slugs replace the pattern',()=>{
  const h=shooter('w-arasaka-rapid-12','w-ammo-shotgun',10)
  for(const mode of ['auto','burst','suppress'])assert.throws(()=>shotPlan(h,0,{mode,rounds:3,width:2}),/режим/)
  assert.throws(()=>shotPlan(h,0,{series:11}))
  for(let i=0;i<5;i++){
    const p=resolveShot(h,0,{series:5,meters:20},{face:6})
    assert.deepEqual([p.rate,p.count,p.spread,p.damage.count],[-8,1,2,3])
    Object.assign(h,p.changes)
  }
  assert.equal(h.inventory[0].load.count,5)
  const slug='w-ammo-ap-shotgun'
  assert.throws(()=>shotPlan(h,0,{ammoId:slug}))
  acquire(h,slug,{free:true})
  loadAmmo(h,0,slug,4)
  const r=resolveShot(h,0,{meters:0.5,zone:'torso',mod:10},{face:4})
  assert.deepEqual([r.ammoId,r.spread,r.hits],[slug,0,1])
  assert.deepEqual(hitDice(r),[])
  assert.deepEqual(shotHits(r,()=>assert.fail('unexpected roll')),[{zone:'torso',faces:[6,6,6,6],total:26}])
  assert.equal(r.changes.inventory[0].load.count,3)
})
