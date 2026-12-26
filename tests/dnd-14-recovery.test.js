import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {cast14} from '../dnd-14-magic.js'
import {recoveryActions14,recovery14} from '../dnd-14-recovery.js'

function hero(levels,extra={}){
  const path=Object.entries(levels).flatMap(([id,n])=>Array(n).fill(id))
  return read14({...create14(),path,level:path.length,...extra})
}
const actions=h=>recoveryActions14(h,calculate14(h))
const pool=(h,key)=>calculate14(h).resources.find(r=>r.key===key)
const rest=(h,long=false)=>rest14(h,calculate14(h),long)
function click(h,key,values={},source=key.split(':')[1],d=calculate14(h)){
  const result={html:'',rests:0,updates:0}
  const panel={
    dataset:{recovery:source},querySelector:()=>result,
    querySelectorAll:()=>Object.entries(values).map(([name,value])=>({name,value:String(value)}))
  }
  recovery14(h,d,key,{closest:()=>panel},{
    show(title,html){Object.assign(result,{title,html})},
    rest(){result.rests++;rest(h)},
    done(message){result.done=message},
    render(){result.updates++;return calculate14(h)}
  })
  return result
}

test('wizard and Land druid recover using their own class levels on separate short rests',()=>{
  const h=hero({wizard:5,druid:3,warlock:3},{spent:{slot1:3,slot2:2,slot3:1,pact:2,wildShape:2}})
  assert.match(actions(h),/Магическое восстановление/)
  assert.match(actions(h),/Естественное восстановление/)
  const wizard=click(h,'recovery'),druid=click(h,'naturalRecovery')
  assert.match(wizard.html,/До 3/)
  assert.match(wizard.html,/name="slot3"/)
  assert.match(druid.html,/До 2/)
  assert.doesNotMatch(druid.html,/name="slot3"|name="pact"/)
  const before=structuredClone(h)
  assert.match(click(h,'rest:recovery',{slot2:2}).textContent,/превышает предел 3/)
  for(const [key,values,source] of [
    ['rest:naturalRecovery',{slot3:1}],['rest:naturalRecovery',{slot2:1,slot1:1}],
    ['rest:recovery',{slot1:2,slot2:1}],['rest:recovery',{slot1:1,pact:1}],
    ['rest:recovery',{slot1:-1,slot2:1}],['rest:recovery',{slot1:0.5}],
    ['rest:recovery',{slot1:0}],['rest:recovery',{slot1:1},'naturalRecovery'],
    ['rest:recovery',{slot1:1,naturalRecovery:1}]
  ]){
    const result=click(h,key,values,source)
    assert.equal(result.rests,0)
    assert.deepEqual(h,before)
  }
  const stale=calculate14(h)
  assert.equal(click(h,'rest:recovery',{slot1:1,slot2:1}).rests,1)
  assert.deepEqual([h.spent.slot1,h.spent.slot2,h.spent.slot3],[2,1,1])
  assert.equal(pool(h,'pact').left,2)
  assert.equal(pool(h,'wildShape').left,2)
  assert.equal(pool(h,'recovery').left,0)
  assert.equal(pool(h,'naturalRecovery').left,1)
  assert.equal(click(h,'rest:recovery',{slot1:1},'recovery',stale).rests,0)
  assert.equal(click(h,'rest:naturalRecovery',{slot1:2}).rests,1)
  assert.equal(h.spent.slot1,0)
  assert.equal(actions(h),'')
  rest(h,true)
  assert.equal(pool(h,'naturalRecovery').left,1)
  assert.equal(pool(h,'recovery').left,1)
})

test('one short rest restores both class budgets, sharing a spent slot level without double spending',()=>{
  for(const first of ['recovery','naturalRecovery']){
    const h=hero({wizard:5,druid:3,warlock:3},{spent:{slot1:3,slot2:1,slot3:1,pact:2,wildShape:2}})
    const opening=calculate14(h)
    const menu=click(h,first)
    assert.match(menu.html,/<legend>Магическое восстановление<\/legend>/)
    assert.match(menu.html,/<legend>Естественное восстановление<\/legend>/)
    assert.doesNotMatch(menu.html,/name="(?:\w+\.)?pact"/)
    const values=first==='recovery'?{slot1:1,slot2:1,'naturalRecovery.slot1':2}:
      {slot1:2,'recovery.slot1':1,'recovery.slot2':1}
    for(const name of Object.keys(values))assert.ok(menu.html.includes('name="'+name+'"'))
    const result=click(h,'rest:'+first,values)
    assert.equal(result.rests,1)
    assert.ok(result.done)
    assert.deepEqual([h.spent.slot1,h.spent.slot2,h.spent.slot3],[0,0,1])
    assert.equal(pool(h,'pact').left,2)
    assert.equal(pool(h,'wildShape').left,2)
    assert.equal(pool(h,'recovery').left,0)
    assert.equal(pool(h,'naturalRecovery').left,0)
    assert.equal(actions(h),'')
    const after=structuredClone(h)
    assert.equal(click(h,'rest:'+first,values,first,opening).rests,0)
    assert.deepEqual(h,after)
  }
})

test('a joint recovery validates each class limit and the shared number spent before applying any rest effects',()=>{
  const h=hero({wizard:5,druid:3,warlock:3},{spent:{slot1:2,slot2:2,slot3:1,pact:2,wildShape:2}})
  const before=structuredClone(h)
  for(const values of [
    {slot1:2,'naturalRecovery.slot1':1}, // Both fit separately, but only two first-level slots were spent.
    {slot2:2,'naturalRecovery.slot1':1}, // No borrowing unused budget from another class.
    {slot1:1,'naturalRecovery.slot2':1,'naturalRecovery.slot1':1},
    {slot1:1,'naturalRecovery.slot3':1},
    {slot1:1,'naturalRecovery.slot1':-1},
    {slot1:1,'naturalRecovery.slot1':1.5},
    {slot1:1,'naturalRecovery.slot1':''},
    {slot1:1,'naturalRecovery.pact':1},
    {slot1:1,'recovery.slot1':1},
    {slot1:0,'naturalRecovery.slot1':0}
  ]){
    const result=click(h,'rest:recovery',values)
    assert.equal(result.rests,0)
    assert.ok(result.textContent)
    assert.deepEqual(h,before)
  }
  const stale=calculate14(h)
  h.spent.slot1=0
  assert.equal(click(h,'rest:recovery',{slot2:1,'naturalRecovery.slot1':1},'recovery',stale).rests,0)
  assert.equal(h.spent.slot2,2)
  assert.equal(h.spent.pact,2)
  assert.equal(h.spent.recovery,undefined)
})

test('zeroes preserve the unused ability and the remaining single-source menu still works',()=>{
  const h=hero({wizard:5,druid:3},{spent:{slot1:2,slot2:1}})
  const values={slot1:0,slot2:0,'naturalRecovery.slot1':0,'naturalRecovery.slot2':1}
  const stale=calculate14(h)
  assert.equal(click(h,'rest:recovery',values).rests,1)
  assert.equal(h.spent.slot2,0)
  assert.equal(pool(h,'naturalRecovery').left,0)
  assert.equal(pool(h,'recovery').left,1)
  assert.equal(click(h,'rest:recovery',values,'recovery',stale).rests,0)
  const menu=click(h,'recovery')
  assert.equal(menu.title,'Магическое восстановление')
  assert.doesNotMatch(menu.html,/naturalRecovery|name="slot2"|<legend>/)
  assert.equal(click(h,'rest:recovery',{slot1:2}).rests,1)
  assert.equal(h.spent.slot1,0)
  assert.equal(actions(h),'')
})

test('sixth-level slots, missing abilities and unspent slots never count toward recovery',()=>{
  const h=hero({wizard:20},{spent:{slot6:2,slot5:2,slot1:1}})
  assert.doesNotMatch(click(h,'recovery').html,/name="slot6"/)
  assert.equal(click(h,'rest:recovery',{slot1:2}).rests,0)
  assert.equal(click(h,'rest:recovery',{slot6:1}).rests,0)
  assert.equal(click(h,'rest:recovery',{slot5:2}).rests,1)
  assert.equal(h.spent.slot6,2)
  assert.equal(h.spent.slot5,0)
  for(const noPower of [hero({druid:1}),hero({druid:8},{subclasses:{druid:1}}),hero({cleric:2}),hero({sorcerer:1})]){
    noPower.spent.slot1=1
    assert.equal(actions(noPower),'')
    assert.equal(click(noPower,'rest:naturalRecovery',{slot1:1}).rests,0)
  }
  assert.equal(actions(hero({wizard:4})),'')
  assert.match(actions(hero({wizard:1},{spent:{slot1:1}})),/recovery14/)
})

test('2014 flexible casting uses the point cost, including a fifth-level slot for a level-seven sorcerer',()=>{
  for(const [i,cost] of [2,3,5,6,7].entries()){
    const h=hero({sorcerer:cost})
    const old=calculate14(h),key='slot'+(i+1),base=pool(h,key)?.max||0
    assert.match(click(h,'sorcery').html,new RegExp((i+1)+' ур. · за '+cost))
    assert.equal(click(h,'create:'+(i+1)).updates,1)
    assert.equal(h.createdSlots[i],1)
    assert.equal(pool(h,'sorcery').left,0)
    assert.equal(pool(h,key).left,base+1)
    assert.equal(click(h,'create:1',{},null,old).updates,0)
    assert.deepEqual(read14(h).createdSlots,h.createdSlots)
    rest(h)
    assert.equal(pool(h,key).max,base+1)
    rest(h,true)
    assert.deepEqual(h.createdSlots,[0,0,0,0,0])
    assert.equal(pool(h,key)?.max||0,base)
    assert.equal(pool(h,'sorcery').left,cost)
  }
  const h=hero({sorcerer:7},{picks:{sorcerer_known:['magic-missile']}})
  click(h,'create:5')
  assert.ok(cast14(h,calculate14(h),'sorcerer','magic-missile','slot5'))
  assert.equal(pool(h,'slot5').left,0)
  assert.equal(click(h,'convert:slot5').updates,0)
  rest(h,true)
  assert.equal(h.spent.slot5,undefined)
})

test('conversions cap points, consume the chosen pool and keep Pact Magic separate',()=>{
  const h=hero({sorcerer:2,warlock:5,wizard:9})
  const before=structuredClone(h)
  for(const key of ['create:0','create:6','create:2','create:1.5','convert:slot1','convert:pact','convert:sorcery'])
    assert.equal(click(h,key).updates,0)
  assert.deepEqual(h,before)
  click(h,'create:1')
  assert.match(click(h,'sorcery').html,/Договор · 3 ур. · 2\/2 → \+2 очк. · сгорит 1/)
  click(h,'convert:pact')
  assert.equal(pool(h,'sorcery').left,2)
  assert.equal(pool(h,'pact').left,1)
  assert.equal(pool(h,'slot3').left,3)
  click(h,'create:1')
  click(h,'convert:slot6')
  assert.equal(pool(h,'sorcery').left,2)
  assert.equal(pool(h,'slot6').left,0)
  assert.equal(pool(h,'slot1').max,6)
  rest(h)
  assert.equal(pool(h,'pact').left,2)
  assert.equal(pool(h,'slot1').max,6)
  rest(h,true)
  assert.equal(pool(h,'slot1').max,4)
  const full=hero({sorcerer:5},{createdSlots:[99]})
  assert.equal(click(full,'create:1').updates,0)
  assert.equal(pool(full,'sorcery').left,5)
})

test('magic actions require a conscious hero and level 20 sorcery restoration respects the point maximum',()=>{
  for(const state of [{damage:999},{exhaustion:6},{conditions:['stunned']},{conditions:['unconscious']}]){
    const h=hero({sorcerer:4,wizard:2},{...state,spent:{slot1:1,sorcery:1}})
    assert.equal(actions(h),'')
    const before=structuredClone(h)
    assert.equal(click(h,'rest:recovery',{slot1:1}).rests,0)
    assert.equal(click(h,'convert:slot1').updates,0)
    assert.equal(click(h,'create:1').updates,0)
    assert.deepEqual(h,before)
  }
  const h=hero({sorcerer:20},{spent:{sorcery:6}})
  rest(h)
  assert.equal(pool(h,'sorcery').left,18)
  rest(h)
  assert.equal(pool(h,'sorcery').left,20)
})
