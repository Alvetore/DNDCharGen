import test from 'node:test'
import assert from 'node:assert/strict'
import {createPF,editPF,calculatePF,readPF,castPF,takeAction,undoAction,healthPF,setPFCondition,applyRecovery,recoverPF} from '../pf2.js'
import {classes} from '../pf2-play.js'
import {sheetHero,sheetRoll,adjustSheet,sheetCounters} from '../pf2-sheet.js'
import {editor,sheet,sheetNav,rollDialog,result} from '../pf2-views.js'
import '../pf2-book.js'

function make(job,level=1){
  const h=createPF()
  editPF(h,'profession',job)
  editPF(h,'level',level)
  return h
}
const top=n=>n
const stats=h=>calculatePF(sheetHero(h))
const adjust=(h,key,delta)=>adjustSheet(h,stats(h),key+':'+delta)
const roundtrip=h=>assert.deepEqual(readPF(JSON.parse(JSON.stringify(h))),h)

test('condition marks share fear, respect health and keep manual levels through save and print',()=>{
  const h=make('fighter'),before=stats(h)
  setPFCondition(h,'fear',2)
  setPFCondition(h,'dying',1)
  assert.equal(h.dying,0)
  assert.equal(stats(h).baseAttack,before.baseAttack-2)
  setPFCondition(h,'slowed',3)
  setPFCondition(h,'prone',5)
  setPFCondition(h,'unknown',4)
  assert.deepEqual(h.trackedConditions,{slowed:3,prone:1})
  roundtrip(h)
  const d=stats(h)
  assert.match(sheet(h,d),/data-action="stateLess"[^>]+data-value="slowed"/)
  assert.doesNotMatch(sheet(h,d),/data-action="stateLess"[^>]+data-value="prone"/)
  assert.match(sheet(h,d,true),/Замедление 3/)
  assert.doesNotMatch(sheet(h,d,true),/stateToggle|stateOff/)
  assert.deepEqual(readPF({...h,trackedConditions:{slowed:-1,fear:3,prone:'yes',unknown:8}}).trackedConditions,{})
  setPFCondition(h,'slowed',0)
  assert.deepEqual(h.trackedConditions,{prone:1})
})

test('manual recovery uses the same four degrees as a rolled recovery',()=>{
  for(const [grade,face] of [1,6,14,20].entries()){
    const h=make('fighter')
    assert.equal(applyRecovery(h,grade),false)
    healthPF(h,-stats(h).hp,true)
    assert.match(sheet(h,stats(h)),/data-action="pfRecoveryMark"/)
    const copy=structuredClone(h)
    assert.equal(recoverPF(copy,face).grade,grade)
    assert.ok(applyRecovery(h,grade))
    assert.deepEqual(h,copy)
    if(grade===3)assert.deepEqual([h.dying,h.wounded],[0,1])
  }
})

test('only d20 rolls offer a DC and a natural twenty promotes a single degree',()=>{
  const h=make('fighter'),d=stats(h)
  const check=sheetRoll(h,d,'check:0',top)
  assert.equal(check.face,20)
  assert.match(rollDialog('check:0',check,0),/id="pfDifficulty"/)
  assert.doesNotMatch(rollDialog('damage:normal',sheetRoll(h,d,'damage:normal',top),0),/pfDifficulty/)
  assert.match(result(20,0,20),/degree3/)
  assert.match(result(20,0,25),/degree2/)
  assert.match(result(11,10,11),/degree3/)
})

test('each class opens on a free sheet with explicit combat opt-in and clean print',()=>{
  for(const job of Object.keys(classes)){
    const h=make(job,5),d=stats(h),before=structuredClone(h)
    const free=editor(h,d,{step:8}),assist=editor(h,calculatePF(h),{step:8,pfAssist:true})
    assert.match(free,/pfFreeAttacks/)
    assert.match(free,/Помощник в бою/)
    assert.match(sheetNav(h,d),/Атаки/)
    assert.doesNotMatch(free,/data-action="pf(Act|Next|Undo|Cast|PartnerAct|End|Reaction)"|data-pf-number|КБ цели|Нужна команда|undefined|NaN/)
    assert.match(assist,/data-action="pfNext"/)
    assert.match(assist,/КБ цели/)
    assert.doesNotMatch(assist,/data-action="pf(Free|Adjust)"/)
    assert.doesNotMatch(sheet(h,d,true),/data-action="pf(Assist|Free|Adjust|Cast|Next)"/)
    assert.deepEqual(h,before)
  }
})

test('paused turns do not impose MAP, manual dice, shields, rage or combat targets on sheet rolls',()=>{
  for(const job of ['fighter','barbarian']){
    const h=make(job),base=stats(h)
    h.manual=1
    h.dc=90
    h.target=99
    assert.ok(takeAction(h,job==='fighter'?'raise':'rage'))
    assert.ok(takeAction(h,'strike'))
    assert.ok(takeAction(h,'move'))
    assert.equal(calculatePF(h).left,0)
    const saved=structuredClone(h),hero=sheetHero(h),d=calculatePF(hero)
    assert.equal(d.ac,base.ac)
    assert.equal(d.dmg,base.dmg)
    assert.equal(d.map,0)
    for(const n of [0,1,2,2,0]){
      assert.equal(sheetRoll(hero,d,'attack:'+n,top).total,20+d.baseAttack-n*d.combat.penalty)
    }
    assert.equal(sheetRoll(hero,d,'check:0',top).total,20+d.perception)
    const damage=sheetRoll(hero,d,'damage:normal',top).total
    assert.equal(damage,d.dmg+d.w.die)
    assert.equal(sheetRoll(hero,d,'damage:crit',top).total,2*damage)
    assert.deepEqual(h,saved)
    roundtrip(h)
    assert.ok(healthPF(h,-2))
    assert.deepEqual(h.log,saved.log)
  }
})

test('prepared copies, spontaneous ranks and apparition slots survive manual spending and restoration',()=>{
  for(const job of ['wizard','bard','animist']){
    const h=make(job,5),source={wizard:'prepared',bard:'slot',animist:'apparition'}[job]
    const rows=stats(h).magic.rows
    const index=rows.findIndex(r=>r.source===source&&(job!=='animist'||r.spirit>=0))
    assert.ok(index>=0)
    const row=rows[index],spent=job==='animist'?'spiritSpent':'spent'
    if(job==='wizard')h.magic.prepared[1]=row.key
    assert.ok(adjust(h,index,-1))
    assert.equal(h.magic[spent].filter(Boolean).length,1)
    if(job==='wizard'){
      assert.ok(adjust(h,index+1,-1))
      assert.equal(h.magic.spent[1],row.key)
      assert.ok(adjust(h,index+1,1))
      assert.equal(h.magic.spent[0],row.key)
    }
    roundtrip(h)
    assert.ok(adjust(h,index,1))
    assert.equal(h.magic[spent].filter(Boolean).length,0)
    assert.equal(adjust(h,index,1),false)
    assert.deepEqual(h.log,[])
    roundtrip(h)
  }
})

test('free spell dice and shared counters never refund a logged cast twice',()=>{
  const h=make('wizard')
  const index=stats(h).magic.rows.findIndex(r=>r.key==='barrage')
  assert.ok(castPF(h,index,{cost:2},top))
  const before=structuredClone(h)
  assert.equal(sheetRoll(sheetHero(h),stats(h),'spell:'+index+':2',top).total,h.log[0].amount)
  assert.equal(adjust(h,index,1),false)
  assert.deepEqual(h,before)
  assert.ok(adjust(h,index+1,-1))
  roundtrip(h)
  undoAction(h)
  assert.equal(h.magic.spent[0],'')
  assert.ok(h.magic.spent[1])
  roundtrip(h)
  const cleric=make('cleric')
  const font=stats(cleric).magic.rows.findIndex(r=>r.source==='font')
  assert.ok(castPF(cleric,font,{cost:2},top))
  assert.equal(adjust(cleric,'fontUsed',1),false)
  roundtrip(cleric)
})

test('class counters are bounded, shared with the assistant and persist through JSON',()=>{
  for(const job of ['wizard','cleric','alchemist','oracle','necromancer']){
    const h=make(job),counters=sheetCounters(h,stats(h))
    assert.ok(counters.length)
    for(const {field,value,max,used,magic} of counters){
      const step=used?-1:1
      assert.equal(adjust(h,field,-step),false)
      assert.ok(adjust(h,field,step))
      assert.equal(Number((magic?h.magic:h.battle)[field]),1)
      assert.equal(sheetCounters(h,stats(h)).find(c=>c.field===field).value,value+step)
      assert.ok(value+step<=max)
      roundtrip(h)
      assert.ok(adjust(h,field,-step))
    }
    assert.equal(adjust(h,'target',1),false)
  }
})

test('unmanifested eidolon rolls attacks and checks without spending actions or changing shared HP',()=>{
  const h=make('summoner'),hero=sheetHero(h),d=calculatePF(hero),before=structuredClone(h)
  assert.equal(h.partners.eidolon.manifested,false)
  for(const action of ['petAttack','petDamage','petCheck']){
    const result=sheetRoll(hero,d,action+':eidolon:0',top)
    assert.ok(Number.isInteger(result.total))
    assert.ok(result.rolled.length)
  }
  assert.deepEqual(h,before)
})
