import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {calculate,changeMagicItem,createHero,d20Test,readHero,resolveFocus} from '../rules.js'
import {calculate14,create14} from '../dnd-14.js'
import {applyCast} from '../dnd-session.js'
import {prepareRollItem,rollItem} from '../dnd-item-reactions.js'
import {focusCheck} from '../views.js'

const entry=en=>[...book.values()].find(e=>e.magicItem&&e.en===en)
const amulet=entry('Clockwork Amulet'),ring=entry('Ring of Evasion'),sharpener=entry('Mind Sharpener')
const attack={kind:'attack',key:0},dex={kind:'saveRoll',key:1},con={kind:'concentration',key:2}
function hero(e,id='wizard',extra={}){
  const job=classes.findIndex(c=>c.id===id)
  const subclass=id==='rogue'?classes[job].sub.findIndex(s=>s.name==='Вор'):0
  return readHero({...createHero(),race:3,bg:11,level:13,job,subclass,magicItems:[{key:e.key,equipped:true}],
    attunements:e===amulet?[]:[{name:e.name,checked:true}],...extra})
}
function focus(h){
  applyCast(h,spells.find(s=>s.en==='Bless'),1)
  h.focus.checks=[10,10,12]
  return h
}
const forbid=()=>assert.fail('unexpected die roll')

test('Clockwork Amulet replaces only attack d20s, preserving extra dice and ordinary modifiers',()=>{
  const h=hero(amulet)
  h.conditions=['poisoned']
  h.effects.bless=10
  const d=calculate(h)
  const clockwork=Object.assign(n=>{assert.equal(n,4);return 3},{clockwork24:true})
  assert.equal(d20Test(d,'attack',0,()=>2).rolls.length,2)
  for(const [kind,key] of [['attack',0],['cantrip',0],['spellAttack',0],['spellAttack',{stat:-1,attack:8}],['strike',d.attacks[0]]]){
    assert.equal(rollItem(h,d,{kind,key})?.id,amulet.key)
    const r=d20Test(d,kind,key,clockwork)
    assert.deepEqual(r.rolls,[10])
    assert.equal(r.total,10+r.modifier+3)
    assert.equal(r.critical,false)
    assert.equal(r.miss,false)
    assert.match(r.notes.join(' '),/Механистический амулет/)
  }
  for(const kind of ['skill','test','saveRoll','deathSave','initiative','damage','concentration'])
    assert.equal(rollItem(h,d,{kind,key:0}),undefined)
  assert.equal(prepareRollItem(h,{kind:'attack',key:999},amulet.key),undefined)
  const save=d.cantrips.findIndex(a=>a.save)
  assert.ok(save>=0)
  assert.equal(rollItem(h,d,{kind:'cantrip',key:save}),undefined)
  const regular=Object.assign(()=>15,{clockwork24:true})
  assert.deepEqual(d20Test(d,'saveRoll',1,regular).rolls,[15])
  const old=create14(),classic=calculate14(old)
  assert.equal(rollItem(old,classic,attack),undefined)
  assert.equal(prepareRollItem(old,attack,amulet.key),undefined)
  assert.equal(d20Test(classic,'attack',0,regular).face,15)
})

test('the amulet is once until dawn, even for a slowed level 13 Thief',()=>{
  const h=hero(amulet,'rogue')
  h.effects.slow=1
  const use=prepareRollItem(h,attack,amulet.key)
  assert.deepEqual(use.dice,[])
  assert.equal(h.magicItems[0].charges,1)
  assert.match(use.apply(forbid),/10.*рассвета/)
  assert.equal(use.apply(forbid),undefined)
  assert.equal(readHero(h).magicItems[0].charges,0)
  assert.equal(prepareRollItem(h,attack,amulet.key),undefined)
  assert.ok(changeMagicItem(h,amulet.key,'charges',{key:'charges',action:'recover'}))
  assert.ok(prepareRollItem(h,attack,amulet.key))
})

test('Ring of Evasion applies only to Dexterity saves and spends just once after confirmation',()=>{
  const h=hero(ring),d=calculate(h)
  for(const kind of ['saveRoll','magicSave','spellSave','conditionSave','poisonSave']){
    assert.equal(rollItem(h,d,{kind,key:1})?.id,ring.key)
    assert.equal(rollItem(h,d,{kind,key:2}),undefined)
  }
  for(const kind of ['test','skill','attack','initiative','deathSave','concentration'])
    assert.equal(rollItem(h,d,{kind,key:1}),undefined)
  assert.equal(prepareRollItem(h,dex,sharpener.key),undefined)
  const canceled=prepareRollItem(h,dex,ring.key)
  assert.deepEqual(canceled.dice,[])
  assert.equal(h.magicItems[0].charges,3)
  const use=prepareRollItem(h,dex,ring.key)
  assert.match(use.apply(forbid),/2\/3/)
  assert.equal(use.apply(forbid),undefined)
  assert.equal(canceled.apply(forbid),undefined)
  assert.equal(h.magicItems[0].charges,2)
})

test('Mind Sharpener only spends for the current pending check, leaving focus resolution to the sheet',()=>{
  const h=hero(sharpener)
  assert.equal(prepareRollItem(h,con,sharpener.key),undefined)
  focus(h)
  h.summons.push({bound:true})
  assert.equal(prepareRollItem(h,{kind:'saveRoll',key:2},sharpener.key),undefined)
  const first=prepareRollItem(h,con,sharpener.key)
  resolveFocus(h,'keep')
  assert.equal(first.apply(forbid),undefined)
  const second=prepareRollItem(h,con,sharpener.key)
  h.focus={...h.focus}
  assert.equal(second.apply(forbid),undefined)
  assert.equal(h.magicItems[0].charges,4)
  const original=h.focus
  assert.match(prepareRollItem(h,con,sharpener.key).apply(forbid),/3\/4/)
  assert.equal(h.focus,original)
  assert.deepEqual(h.focus.checks,[10,12])
  assert.deepEqual(h.summons,[{bound:true}])
  const stale=prepareRollItem(h,con,sharpener.key)
  h.damage=calculate(h).hp
  assert.equal(stale.apply(forbid),undefined)
  assert.equal(h.focus,original)
  assert.equal(h.summons.length,1)
  assert.equal(h.magicItems[0].charges,3)
})

test('a failed concentration check remains pending across dismissal and reload until accepted or saved',()=>{
  const h=focus(hero(sharpener))
  h.focus.checks=[25,25]
  assert.equal(resolveFocus(h,'roll',()=>3,calculate(h),true).pending,true)
  const back=readHero(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(back.focus.failedCheck,h.focus.failedCheck)
  assert.match(focusCheck(back),/sharpenerReaction/)
  assert.doesNotMatch(focusCheck(back),/resolveFocus/)
  assert.equal(resolveFocus(back,'roll',forbid),undefined)
  assert.ok(prepareRollItem(back,con,sharpener.key).apply())
  assert.ok(resolveFocus(back,'keep').success)
  assert.equal(back.focus.failedCheck,undefined)
  assert.deepEqual(back.focus.checks,[25])
  assert.equal(back.magicItems[0].charges,3)
  assert.ok(resolveFocus(back,'fail',forbid,calculate(back),true).pending)
  assert.deepEqual(readHero(back).focus.failedCheck,{dc:25})
  assert.equal(resolveFocus(back,'fail',forbid,calculate(back),true).success,false)
  assert.equal(back.focus,null)
  assert.equal(back.magicItems[0].charges,3)
  for(const bad of [{dc:10},{dc:25,rolls:[1,3,7],total:2},{dc:25,rolls:[-1],total:0},{dc:25,rolls:[20],total:25}]){
    h.focus.failedCheck=bad
    assert.equal(readHero(h).focus.failedCheck,undefined)
  }
})

test('only charged reactions can save a charge on the Thief d6 and reject stale levels or invalid dice',()=>{
  for(const [e,t] of [[sharpener,con],[ring,dex]]){
    const h=focus(hero(e,'rogue')),item=h.magicItems[0],max=item.charges
    const use=prepareRollItem(h,t,e.key)
    assert.deepEqual(use.dice,[{count:1,sides:6}])
    assert.match(use.apply(n=>{assert.equal(n,6);return 6}),/сохранены/)
    assert.equal(use.apply(forbid),undefined)
    for(const invalid of [null,()=>7,()=>0,()=>1.5])assert.equal(prepareRollItem(h,t,e.key).apply(invalid),undefined)
    assert.equal(item.charges,max)
    assert.match(prepareRollItem(h,t,e.key).apply(()=>5),/к6 → 5/)
    const changed=prepareRollItem(h,t,e.key)
    h.level=12
    assert.equal(changed.apply(forbid),undefined)
    assert.equal(item.charges,max-1)
    assert.deepEqual(prepareRollItem(h,t,e.key).dice,[])
  }
})

test('recheck equipment, attunement, available reactions, charges and condition before spending',()=>{
  for(const change of [h=>h.magicItems[0].equipped=false,h=>h.attunements=[],h=>h.effects.slow=1,
    h=>h.conditions=['paralyzed'],h=>h.damage=calculate(h).hp,h=>h.exhaustion=6,h=>h.magicItems[0].charges=0]){
    const h=hero(ring,'rogue'),use=prepareRollItem(h,dex,ring.key)
    change(h)
    const before=h.magicItems[0].charges
    assert.equal(use.apply(forbid),undefined)
    assert.equal(prepareRollItem(h,dex,ring.key),undefined)
    assert.equal(h.magicItems[0].charges,before)
  }
})

test('a Mind Sharpener replica has independent charges and a recycled copy number is stale',()=>{
  const key=sharpener.key
  const h=focus(hero(sharpener,'artificer',{magicItems:[{key}],attunements:[{name:'Реплика №1 · '+sharpener.name,checked:true}],
    replicas:{plans:[key],items:[{key,copy:1,equipped:true}]}}))
  const use=prepareRollItem(h,con,'replica-1')
  h.replicas.items[0]={...h.replicas.items[0]}
  assert.equal(use.apply(forbid),undefined)
  assert.match(prepareRollItem(h,con,'replica-1').apply(forbid),/Реплика №1/)
  assert.equal(h.replicas.items[0].charges,3)
  assert.equal(h.magicItems[0].charges,4)
})
