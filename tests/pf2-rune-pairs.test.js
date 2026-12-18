import test from 'node:test'
import assert from 'node:assert/strict'
import '../pf2-book.js'
import {createPF,readPF,editPF,calculatePF,normalizePF,takeAction,undoAction,beginDay,takeBreak,nextTurn,endEncounter} from '../pf2.js'
import {runes,tattooFeat,flyFree,fluency,shades,markIssue,runeValues} from '../pf2-runes.js'
import {runeGroups,activeRunes} from '../pf2-disciplines.js'
import {runeForm,applyRunes} from '../pf2-discipline-views.js'
import {sheet} from '../pf2-views.js'

const name=n=>runes[n-1].name
const copy=h=>readPF(JSON.parse(JSON.stringify(h)))
const inputs=(list,etched=[],body=0)=>{
  const data=new FormData()
  data.set('runes',list.map(name).join('\n'))
  data.set('etched',etched.map(name).join('\n'))
  if(body)data.set('tattoo',name(body))
  return data
}
const build=(level=10,etched=[1,18,1])=>{
  const h=readPF({...createPF(),profession:'runesmith',level,secondFeat:tattooFeat,
    battle:{runes:[1,6,17,18,19,23,24].map(name),etched:etched.map(name),tattoo:name(6)},
    picks:{classFeat6:fluency,classFeat8:flyFree,classFeat20:shades}})
  assert.equal(h.secondFeat,tattooFeat)
  assert.equal(h.battle.inactiveTattoo,false)
  return h
}
const select=(h,key,value)=>editPF(h,'discipline.'+key,value)
test('scaled values cover every rune with a numerical upgrade at the actual level',()=>{
  for(const r of runes.filter(r=>r.upgrade&&!r.upgrade.includes('одна активная'))){
    assert.ok(runeValues(r,r.level),r.name)
    assert.notEqual(runeValues(r,r.level),runeValues(r,20),r.name)
  }
  assert.match(runeValues(runes[0],20),/−14 · 10к8/)
  assert.match(runeValues(runes[23],19),/\+11/)
  assert.match(runeValues(runes[35],15),/60 ПЗ/)
})
test('runic tattoo uses its own slot, a sign and its base count as one invocation, reload and undo preserve copies',()=>{
  let h=build()
  assert.equal(activeRunes(h.battle).length,3)
  for(const html of [sheet(h,calculatePF(h)),sheet(h,calculatePF(h),true),runeForm(h)])assert.match(html,/татуировка/i)
  select(h,'invoke','0')
  select(h,'invoke','2')
  const before=structuredClone(h.battle)
  assert.ok(takeAction(h,'invoke'))
  assert.deepEqual(h.battle.etched,[name(1)])
  assert.ok(h.battle.faded)
  h=copy(h)
  assert.deepEqual(h.log[0].names,[name(1)+' + '+name(18),name(6)])
  assert.ok(!takeAction(h,'flyFree'))
  undoAction(h)
  assert.deepEqual(h.battle,before)
  assert.ok(takeAction(h,'flyFree'))
  assert.deepEqual(h.battle.traces,[name(6)])
  assert.equal(calculatePF(h).left,2)
  nextTurn(h)
  nextTurn(h)
  assert.deepEqual(h.battle.traces,[])
  assert.ok(h.battle.faded)
  editPF(h,'level',1)
  h=copy(h)
  assert.ok(h.battle.inactiveTattoo)
  editPF(h,'level',10)
  editPF(h,'secondFeat',tattooFeat)
  assert.ok(h.battle.faded)
  beginDay(h)
  assert.equal(runeGroups(h.battle).at(-1).id,'body')
})
test('all 384 core and mark combinations validate by usage. No orphan, second accent, or duplicate limited sign',()=>{
  let checked=0
  for(const r of runes.filter(x=>!x.diacritic))for(const m of runes.filter(x=>x.diacritic)){
    const id=Number(r.id.split('/')[1]),sign=Number(m.id.split('/')[1])
    const damage=[1,3,4,7,8,11,14,26,31,32,42].includes(id)
    const allowed=sign===23?[1,7,11,14,31,42].includes(id):sign===20?damage&&id!==26:
      sign===19?!damage:[18,24,37].includes(sign)?damage:true
    assert.equal(!markIssue(r.name,m.en),allowed,r.en+' / '+m.en)
    checked++
  }
  assert.equal(checked,384)
  assert.ok(markIssue(name(1),name(19)))
  assert.ok(markIssue(name(26),name(20)))
  assert.ok(markIssue(name(3),name(23)))
  assert.equal(markIssue(name(11),name(23)),'')
  const h=build(20)
  for(const etched of [[17],[1,17,18],[1,17,1,17],[6,18]]){
    assert.ok(applyRunes(h,inputs([1,6,17,18],etched)))
  }
  assert.ok(applyRunes(h,inputs([1,6,18],[1,18],18)))
  const data=inputs([1,6,18],[1,18],1)
  assert.equal(applyRunes(h,data),'')
  normalizePF(h)
  assert.deepEqual(activeRunes(h.battle),[name(1)+' + '+name(18),name(1)])
  editPF(h,'level',3)
  assert.deepEqual(h.battle.etched,[name(1)])
  editPF(h,'level',20)
  assert.deepEqual(h.battle.etched,[name(1),name(18)])
})
test('a fresh sign on a specific etched copy expires independently and follows the right copy after an invocation',()=>{
  let h=build(10,[1,1])
  select(h,'selected',name(18))
  assert.ok(!takeAction(h,'trace'))
  select(h,'onto','e1')
  assert.ok(takeAction(h,'trace'))
  select(h,'invoke','0')
  assert.ok(takeAction(h,'invoke'))
  h=copy(h)
  assert.equal(runeGroups(h.battle)[0].mark,name(18))
  nextTurn(h)
  assert.equal(runeGroups(h.battle)[0].mark,name(18))
  nextTurn(h)
  assert.equal(runeGroups(h.battle)[0].mark,'')
  assert.deepEqual(h.battle.etched,[name(1)])
})
test('Diacritic Fluency and limited signs recharge after ten minutes, Shades of Meaning does not spend Fluency',()=>{
  let h=build(10,[])
  select(h,'accent',name(17))
  assert.ok(takeAction(h,'trace'))
  assert.equal(h.battle.fluentUsed,true)
  select(h,'invoke','0')
  assert.ok(takeAction(h,'invoke'))
  h=copy(h)
  assert.deepEqual(h.battle.cooling,[name(17)])
  undoAction(h)
  assert.deepEqual(h.battle.cooling,[])
  undoAction(h)
  assert.equal(h.battle.fluentUsed,false)
  assert.ok(takeAction(h,'trace'))
  select(h,'invoke','0')
  assert.ok(takeAction(h,'invoke'))
  endEncounter(h)
  assert.ok(h.battle.fluentUsed)
  assert.ok(takeBreak(h))
  assert.equal(h.battle.fluentUsed,false)
  assert.deepEqual(h.battle.cooling,[])
  h=build(20,[])
  for(const i of [18,24]){
    select(h,'accent',name(i))
    assert.ok(takeAction(h,'trace'))
  }
  assert.equal(h.battle.fluentUsed,false)
  assert.deepEqual(runeGroups(copy(h).battle).map(r=>r.mark),[name(18),name(24),''])
})
