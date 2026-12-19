import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {readChase,chaseSources,newDriver,chaseBase,speeds,distance,positioning,beginChase,
  beginPositioning,decidePosition,nextRound,planManeuver,performManeuver,resolveManeuver,checkEnd} from '../red-chase.js'
import {chaseView,changeChase} from '../red-chase-views.js'

function game(gap=1){
  const h=createRed()
  h.skills.Вождение=4
  const d=calculateRed(h),s=h.chase,source=chaseSources(h,d)[0]
  s.rows.push(newDriver(source,0,true),newDriver({...source,name:'Цель'},gap))
  const [a,b]=s.rows
  assert.equal(beginChase(s,d,()=>5),'')
  const roll=(key,total,i=0,j=1)=>performManeuver(s,d,planManeuver(s,d,i,key,j),total)
  return {h,d,s,a,b,roll}
}

test('Hot Pursuit · defaults, family upgrades and HQ vehicle are independent snapshots',()=>{
  const h=createRed()
  delete h.chase
  assert.deepEqual(readRed(h).chase,readChase())
  h.role='nomad'
  h.fleet={active:1,slots:[{id:'car',damage:7,wear:0},{target:1,mod:'nos'},{target:1,mod:'heavy'}]}
  h.hq={access:true,rooms:{garage:true}}
  const d=calculateRed(h),[v,hq]=chaseSources(h,d)
  assert.deepEqual([v.speed,v.hp,v.max,v.nos],[20,63,70,1])
  assert.match(hq.name,/ШК/)
  v.hp=0
  assert.equal(chaseSources(h,d)[0].hp,63)
  assert.equal(chaseBase(newDriver(v,0,true),d),d.bases.Вождение)
  assert.equal(chaseView(h,d,true),'')
})

test('Hot Pursuit · all combat speeds, strict damage threshold and PIT stack',()=>{
  const {s,a,b,roll}=game()
  assert.deepEqual(speeds.map(speed=>positioning({...a,speed}).dc),[13,15,17,21,24,29])
  b.hp=25
  assert.equal(positioning(b).dc,17)
  b.hp=24
  assert.equal(positioning(b).dc,21)
  assert.equal(roll('pit',16),'')
  assert.equal(positioning(b).dc,24)
  assert.equal(b.hp,24)
  b.speed=10
  assert.equal(beginPositioning(s),'')
  assert.ok(b.out)
  assert.equal(s.phase,'end')
  assert.match(s.log.at(-2),/авария/)
  assert.deepEqual(readChase(s),s)
})

test('Hot Pursuit · damage recorded during positioning cancels a crashed vehicle’s move',()=>{
  const {s,b}=game()
  b.speed=8
  assert.equal(beginPositioning(s),'')
  assert.equal(decidePosition(s,1,1,30),'')
  b.hp=1
  checkEnd(s)
  assert.equal(b.move,null)
  assert.equal(s.phase,'end')
  assert.deepEqual(readChase(s),s)
})

test('Hot Pursuit · simultaneous movement, a tie fails, holding and slowing need no dice',()=>{
  const {h,s,a,b}=game(8)
  assert.equal(beginPositioning(s),'')
  assert.equal(decidePosition(s,1,1,18),'')
  assert.equal(b.pos,8)
  assert.ok(decidePosition(s,1,-1))
  assert.ok(nextRound(s))
  assert.equal(decidePosition(s,0,1,18),'')
  assert.deepEqual(readRed(h).chase,s)
  assert.equal(nextRound(s),'')
  assert.equal(s.phase,'action')
  assert.equal(distance(s,0,1).gap,8)
  assert.equal(beginPositioning(s),'')
  assert.equal(decidePosition(s,0,0),'')
  assert.equal(decidePosition(s,1,1,17),'')
  assert.equal(b.move,0)
  assert.equal(nextRound(s),'')
  assert.equal(beginPositioning(s),'')
  assert.equal(decidePosition(s,0,-1),'')
  assert.equal(decidePosition(s,1,0),'')
  assert.equal(nextRound(s),'')
  assert.equal(s.phase,'end')
  assert.equal(b.pos-a.pos,9)
  assert.match(s.log.at(-1),/8 клеток/)
})

test('Hot Pursuit · jump uses far edge, near edge lasts until end of round, melee requires adjacency',()=>{
  const {s,d,b,roll}=game(2)
  assert.equal(distance(s,0,1).jump,12)
  for(const key of ['pit','pass','ram'])assert.ok(planManeuver(s,d,0,key,1).error)
  assert.equal(roll('close',14),'')
  assert.ok(roll('close',14))
  assert.equal(distance(s,1,0).jump,7)
  assert.equal(distance(s,1,0).melee,false)
  b.pos=1
  assert.equal(distance(s,0,1).melee,true)
  assert.equal(beginPositioning(s),'')
  for(const i of [0,1])assert.equal(decidePosition(s,i,0),'')
  assert.equal(nextRound(s),'')
  assert.equal(distance(s,0,1).melee,false)
  assert.equal(roll('pass',18),'')
  assert.equal(s.rows[0].pos,2)
})

test('Hot Pursuit · NOS consumes a charge before control is resolved, other failures defer to referee',()=>{
  const {s,a,b,roll}=game()
  assert.ok(roll('nos',30))
  a.nos=1
  assert.equal(roll('nos',13),'')
  assert.deepEqual([a.nos,a.pos,a.pending],[0,1,'control'])
  assert.ok(beginPositioning(s))
  assert.ok(resolveManeuver(s,0,'back'))
  assert.equal(resolveManeuver(s,0,'continue'),'')
  assert.equal(roll('turn',12,1,0),'')
  assert.equal(resolveManeuver(s,1,'back'),'')
  assert.equal(b.pos,0)
  assert.equal(beginPositioning(s),'')
})

test('Hot Pursuit · same cell never rams automatically, skill 9 permits a standard action',()=>{
  const {s,a,b,d,roll}=game(0)
  b.base=8
  assert.ok(planManeuver(s,d,1,'ram',0).error)
  b.base=9
  assert.equal(planManeuver(s,d,1,'danger',0,19).dc,19)
  assert.equal(roll('ram',18,1,0),'')
  assert.equal(b.pending,'ram')
  assert.equal(a.hp,50)
  assert.ok(beginPositioning(s))
  assert.equal(resolveManeuver(s,1,'out'),'')
  assert.equal(s.phase,'end')
})

test('Hot Pursuit · passengers roll in order with drivers, names are escaped, print has no controls',()=>{
  const {s,h,d,a,b}=game()
  s.phase='setup';s.round=0;a.init=null;b.init=27
  a.crew.push({name:'<img onerror=alert()>',ref:4,init:null})
  const rolls=[10,1]
  assert.equal(beginChase(s,d,()=>rolls.shift()),'')
  assert.deepEqual([a.init,a.crew[0].init,b.init],[16,5,27])
  assert.deepEqual(readRed(h),h)
  const html=chaseView(h,d,true)
  assert.match(html,/Цель 27.*16.*&lt;img/)
  assert.doesNotMatch(html,/<img|<button|<input|<details/)
  b.hp=0
  checkEnd(s)
  assert.equal(s.phase,'end')
})

test('Hot Pursuit · malformed imports are rejected including cross references and illegal turn state',()=>{
  const {h}=game()
  for(const row of [{speed:35},{hp:51},{hp:-1},{max:0},{nos:0.5},{name:''},{base:NaN},{move:1},
    {near:2,spent:true},{near:0,spent:true},{pending:'failure'},{skill:'x'},{ref:100},{crew:[null]},{init:null}]){
    const file=structuredClone(h)
    Object.assign(file.chase.rows[0],row)
    assert.throws(()=>readRed(file),/погоня/)
  }
  for(const change of [{log:[5]},{rows:[]},{round:0},{phase:'next'},{log:Array(33).fill('x')}]){
    assert.throws(()=>readChase({...h.chase,...change}),/погоня/)
  }
})

test('Hot Pursuit · player uses normal check, NPC rolls independently, cancellation keeps NOS',()=>{
  const {h,d,s,a}=game()
  a.nos=1
  const fields={maneuver:{value:'nos'},target:{value:'1'},total:{value:''},bonus:{valueAsNumber:1},dc:{valueAsNumber:13}}
  const panel={querySelector:q=>fields[q.split('"')[1]]}
  const target={dataset:{value:'maneuver:0'},closest:()=>panel}
  const tools={rollRedCheck:check=>{tools.check=check},show(){},done(){}}
  changeChase(h,d,target,tools)
  assert.equal(tools.check.base,d.bases.Вождение+1)
  assert.equal(a.nos,1)
  assert.equal(s.rows[0].pos,0)
  tools.check.onResult({total:18,face:7})
  assert.equal(h.chase.rows[0].nos,0)
  fields.maneuver.value='pit'
  fields.target.value='0'
  target.dataset.value='maneuver:1'
  tools.askDice=(_,groups,done,luck)=>{assert.equal(luck,false);done(()=>8)}
  changeChase(h,d,target,tools)
  assert.equal(h.chase.rows[0].pit,true)
  assert.deepEqual(readRed(h).chase,h.chase)
})
