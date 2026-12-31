import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP} from '../cp2020.js'
import {catalog} from '../cp2020-market.js'
import {areaWeapon,areaPlan,areaAttack,areaDice,areaResult} from '../cp2020-area.js'
import {rollArea} from '../cp2020-area-views.js'
import {faceRoller} from '../dnd-dice.js'

const plan=(id,opts)=>areaPlan(createCP(),id,opts)
const groups=p=>areaDice(p).map(({count,sides})=>[count,sides])
const effect=(id,opts)=>areaAttack(plan(id,{mode:'effect',...opts}))
const manual=(p,...faces)=>areaResult(p,faceRoller(areaDice(p),faces))
const noRoll=()=>assert.fail('Unexpected die')

test('CP2020 area effects are offered on ten catalog profiles without changing other items',()=>{
  assert.deepEqual([...catalog.values()].filter(areaWeapon).map(x=>x.id).sort(),[
    'c-flamethrower','c-grenade-launcher','c-micro-missile','w-c6','w-grenade','w-grenade-launcher',
    'w-ka-f253','w-militech-rpg-a','w-mine','w-scorpion-16'
  ])
  for(const item of [null,undefined,{id:'constructor'},{id:['w-grenade']},{id:'plastic'}])assert.equal(areaWeapon(item),false)
  for(const id of ['w-knife','constructor','__proto__',null,['w-grenade']])assert.throws(()=>plan(id))
  assert.throws(()=>areaPlan({system:'red'},'w-grenade'))
})

test('CP2020 thrown attack uses current REF, Athletics, BODY and the weight limit',()=>{
  const h=createCP()
  h.wounds=5
  h.ranks.athletics=4
  h.luckSpent=3
  const p=areaPlan(h,'w-grenade',{meters:15,extraKg:2,luck:2,mod:-2,aim:1})
  assert.deepEqual([p.range,p.band,p.skill,p.skillTotal,p.base,p.difficulty],[60,1,'athletics',10,11,15])
  assert.equal(areaAttack(p,4).check.success,true)
  assert.equal(areaAttack(p,3).check.success,false)
  assert.equal(areaPlan(h,'w-grenade',{meters:60,extraKg:2}).band,3)
  assert.equal(h.luckSpent,3)
  for(const opts of [{meters:60.1,extraKg:2},{extraKg:8},{extraKg:-1},{band:4},{luck:4},{aim:4},
    {mod:0.1},{mod:100},{units:2},{payload:'constructor'},{payload:['frag']},{mode:'other'}])
    assert.throws(()=>areaPlan(h,'w-grenade',opts))
  h.nwCold=3
  const cold=areaPlan(h,'w-grenade',{meters:50,extraKg:2})
  assert.deepEqual([cold.range,cold.skillTotal],[50,8])
  assert.throws(()=>areaPlan(h,'w-grenade',{meters:51,extraKg:2}))
})

test('CP2020 grenade launchers, RPG and missiles use their own range, accuracy and area',()=>{
  for(const [id,range,accuracy,size,dice] of [
    ['w-grenade-launcher',225,0,5,[7,6]],['c-grenade-launcher',225,0,5,[7,6]],
    ['w-militech-rpg-a',750,-2,4,[6,10]],['w-scorpion-16',1000,-1,6,[7,10]],['c-micro-missile',200,2,2,[4,6]]
  ]){
    const p=plan(id,{meters:2*range})
    assert.deepEqual([p.skill,p.accuracy,p.difficulty,p.zone],['heavyWeapons',accuracy,30,'Зона '+size+' м'])
    assert.deepEqual(groups(areaAttack(p,10,9)),[[2,10],dice])
    assert.equal(areaAttack(p,10,10).check.success,id==='c-micro-missile')
    assert.throws(()=>plan(id,{meters:2*range+1}))
    assert.throws(()=>plan(id,{extraKg:1}))
  }
})

test('CP2020 scatter uses two independent dice, including repeated axes of the page 99 table',()=>{
  const p=areaAttack(plan('w-grenade',{mode:'scatter'}))
  assert.deepEqual(groups(p),[[2,10]])
  const arrows=Array.from({length:10},(_,i)=>{
    const {scatter,turns}=manual(p,[i+1,10-i])
    assert.equal(scatter.face,i+1)
    assert.equal(scatter.meters,10-i)
    assert.deepEqual(turns,[])
    return scatter.direction[0]
  })
  assert.equal(arrows.join(''),'↓↙↓↘←→↖↑↗↑')
  for(const faces of [[1,0],[11,1],[2,1.5],['4',2]])assert.throws(()=>manual(p,faces))
})

test('CP2020 a miss moves the grenade before damage and a successful point-blank hit maximizes initial damage',()=>{
  const p=plan('w-grenade',{meters:0.5})
  const miss=areaAttack(p,1,3)
  assert.equal(miss.check.fumble,3)
  assert.deepEqual(groups(miss),[[2,10],[7,6]])
  const hit=manual(miss,[9,7],[1,1,2,2,3,3,4])
  assert.deepEqual(hit.scatter,{face:9,direction:'↗ вперёд и вправо',meters:7})
  assert.equal(hit.turns[0].total,16)
  const success=areaAttack(p,2)
  assert.deepEqual(groups(success),[])
  const result=areaResult(success,noRoll)
  assert.equal(result.scatter,null)
  assert.equal(result.turns[0].total,42)
  assert.throws(()=>areaAttack(p,1))
  assert.throws(()=>areaResult(effect('w-grenade'),()=>7))
})

test('CP2020 fire damage is split by turn and does not maximize later burning',()=>{
  const burn=effect('w-grenade',{payload:'fire'})
  assert.deepEqual(groups(burn),[[4,6],[4,6],[4,6]])
  const fire=manual(burn,[3,3,3,3],[2,2,2,2],[5,6,5,6])
  assert.deepEqual(fire.turns.map(t=>t.total),[12,8,22])
  const ka=plan('w-ka-f253',{meters:0})
  assert.equal(ka.skill,'heavyWeapons')
  const near=areaAttack(ka,5)
  assert.deepEqual(groups(near),[[1,10],[1,6]])
  assert.deepEqual(manual(near,[4],[2]).turns.map(t=>t.total),[20,4,2])
  const cyber=plan('c-flamethrower')
  assert.equal(cyber.skill,'handgun')
  const arm=areaAttack(cyber,8)
  assert.deepEqual(manual(arm,[3,4],[1],[5]).turns.map(t=>t.total),[7,1,2])
})

test('CP2020 gas has its own drift after the miss and non-damaging grenades skip damage dice',()=>{
  const p=areaAttack(plan('w-grenade-launcher',{payload:'tear'}),4)
  assert.equal(p.zone,'Радиус облака 3 м')
  assert.deepEqual(groups(p),[[2,10],[2,10]])
  const {scatter,wind,turns}=manual(p,[1,7],[8,3])
  assert.deepEqual([scatter.face,scatter.meters,wind.face,wind.meters],[1,7,8,3])
  assert.deepEqual(turns,[])
  for(const [payload,damage] of [['toxin1',[4,6]],['toxin2',[8,6]],['nerve',[8,10]]])
    assert.deepEqual(groups(effect('w-grenade',{payload})),[[2,10],damage])
  for(const payload of ['stun','blind','sound','flash']){
    const e=effect('w-grenade',{payload})
    assert.ok(e.note)
    assert.deepEqual(groups(e),[])
  }
})

test('CP2020 placed effects expand the zone by unit without multiplying damage dice (page 111)',()=>{
  for(const [id,size,count] of [['w-c6',5,8],['plastic',4,7],['tnt',3,4],['molotov',2,2]]){
    const p=effect(id,{units:4})
    assert.equal(p.zone,'Зона '+size*4+' м')
    assert.deepEqual(groups(p),[[count,10]])
    for(const units of [0,1.1,'2',1000])assert.throws(()=>effect(id,{units}))
  }
  assert.equal(plan('w-mine').zone,'Зона 2 м')
  const claymore=effect('w-mine',{payload:'claymore'})
  assert.match(claymore.note,/6 × 75 м/)
  assert.deepEqual(groups(claymore),[[4,10]])
  assert.throws(()=>plan('w-mine',{mode:'attack'}))
  assert.throws(()=>plan('w-c6',{luck:1}))
  assert.throws(()=>plan('w-mine',{payload:'frag'}))
})

test('CP2020 manual and automatic attack sequences agree, cancellation never commits a partial roll',()=>{
  const h=createCP()
  h.inventory=[{id:'w-grenade',qty:1}]
  const saved=structuredClone(h)
  const p=areaPlan(h,'w-grenade',{luck:1,band:3})
  const faces=[10,4,7,3,1,2,3,4,5,6,1]
  function run(auto,cancel=0){
    let result,calls=0
    const queue=[...faces]
    rollArea(p,(_,groups,done)=>{
      if(++calls===cancel)return
      if(auto)return done(()=>queue.shift())
      const input=groups.map(g=>queue.splice(0,g.count))
      done(faceRoller(groups,input),input)
    },(attack,damage)=>{result={attack,damage}})
    assert.deepEqual(h,saved)
    if(!cancel)assert.deepEqual(queue,[])
    return result
  }
  const result=run(false)
  assert.equal(result.attack.check.total,23)
  assert.equal(result.damage.turns[0].total,22)
  assert.deepEqual(run(true),result)
  for(const cancel of [1,2,3])assert.equal(run(false,cancel),undefined)
})
