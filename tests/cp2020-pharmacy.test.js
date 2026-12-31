import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP} from '../cp2020.js'
import {pharmacyEffects,pharmacySideEffects,pharmacyDurations,pharmacyPlan,pharmacySkill} from '../cp2020-pharmacy.js'
import {pharmacyDialog} from '../cp2020-pharmacy-views.js'

const plan=options=>pharmacyPlan({effects:['ref'],strength:1,unit:'turn',...options})

test('CP2020 pharmacy tables keep the two stun rows, signed costs and printed duration multipliers',()=>{
  assert.deepEqual(pharmacyEffects.map(row=>row.points),[15,15,15,15,15,15,10,10,5,5,10,10,5,10,10,10])
  assert.deepEqual(pharmacySideEffects.map(row=>row.points),[-8,-10,-15,-5,-5,-2,-5,-3,-5,-8,-10,-10,-12,-12,-15])
  assert.deepEqual(pharmacyDurations.map(row=>row.multiplier),[1,2,3])
  for(const rows of [pharmacyEffects,pharmacySideEffects]){
    assert.equal(new Set(rows.map(row=>row.id)).size,rows.length)
    for(const {id,name,note,points} of rows){
      assert.ok(name&&note)
      if(points>0)assert.equal(plan({effects:[id]}).difficulty,points+1)
      else assert.equal(plan({effects:['ref','cool'],side:[id]}).difficulty,31+points)
    }
  }
})

test('CP2020 pharmacy adds Strength once, floors at 2 before multiplying, and prices the final difficulty',()=>{
  const mixed=plan({effects:['stun','pain'],side:['paranoia','tremor'],unit:'minute',strength:3})
  assert.deepEqual(mixed,{main:20,penalty:-5,base:18,duration:pharmacyDurations[1],difficulty:36,price:900})
  for(const [unit,dc] of [['turn',2],['minute',4],['hour',6]]){
    const p=plan({unit,effects:['sleep'],side:['death']})
    assert.equal(p.difficulty,dc)
    assert.equal(p.price,dc*25)
  }
  assert.equal(plan({effects:['pain'],side:['paranoia'],strength:2,unit:'minute'}).price,450)
})

test('CP2020 pharmacy rejects missing, duplicate and foreign effects and invalid units or strength',()=>{
  for(const strength of [0,4,1.5,'1',NaN,null])assert.throws(()=>plan({strength}))
  for(const unit of [0,'constructor','day',undefined])assert.throws(()=>plan({unit}))
  for(const effects of [null,{},[],['ref','ref'],['tremor'],['constructor'],[1]])assert.throws(()=>plan({effects}))
  for(const side of [null,{},['ref'],['death','death'],['__proto__']])assert.throws(()=>plan({side}))
  assert.throws(()=>pharmacySkill({system:'red'}))
})

function dialog(h){
  const fields={},form={isConnected:true,querySelector:s=>fields[s.split('"')[1]],
    querySelectorAll:s=>s.includes('data-effect')?[{dataset:{effect:'ref'}}]:[{dataset:{side:'tremor'}}]}
  const modal={open:true,querySelector:()=>form}
  const rolls=[]
  pharmacyDialog(h,{modal,show(_,html){
    for(const [,key] of html.matchAll(/data-pharmacy="(\w+)"/g))fields[key]={
      replaceChildren(){this.innerHTML=''},scrollIntoView(){}
    }
    fields.strength.value='1'
    fields.unit.value='turn'
    assert.match(html,/cp2020\/rule\/pharmacy/)
    assert.equal([...html.matchAll(/data-effect=/g)].length,16)
    assert.equal([...html.matchAll(/data-side=/g)].length,15)
  },askDice:(_,groups,done)=>rolls.push({groups,done})})
  return {form,fields,rolls}
}

test('CP2020 referee can calculate and roll time without a trained character, skill check needs Chemistry +4',()=>{
  const h=createCP()
  const {fields,rolls}=dialog(h)
  assert.equal(fields.check.disabled,true)
  assert.match(fields.total.innerHTML,/СЛ 14 · 350 eb/)
  fields.check.onclick()
  assert.equal(rolls.length,0)
  fields.duration.onclick()
  assert.deepEqual(rolls[0].groups,[{count:1,sides:6,bonus:1}])
  rolls[0].done(()=>6)
  assert.match(fields.time.textContent,/Ходы .* = 7/)
  h.ranks.chemistry=4
  assert.ok(pharmacySkill(h).reason)
  h.ranks.pharmaceuticals=4
  h.ranks.chemistry=3
  assert.match(pharmacySkill(h).reason,/химия \+4/i)
  assert.equal(dialog(h).fields.check.disabled,true)
  h.ranks.chemistry=4
  assert.deepEqual(pharmacySkill(h),{tech:6,rank:4,reason:'',base:10})
})

test('CP2020 pharmacy uses normal critical and fumble dice without mutating hero or applying stale rolls',()=>{
  const h=createCP()
  h.ranks={chemistry:4,pharmaceuticals:4}
  h.money=500
  const before=structuredClone(h)
  const {fields,rolls,form}=dialog(h)
  assert.equal(fields.check.disabled,false)
  fields.check.onclick()
  rolls.shift().done(()=>4,true)
  assert.match(fields.result.innerHTML,/Успех · 14 против 14/)
  fields.check.onclick()
  rolls.shift().done(()=>10,true)
  rolls.shift().done(()=>7,true)
  assert.match(fields.result.innerHTML,/Успех · 27/)
  fields.check.onclick()
  const faces=[1,8]
  rolls.shift().done(()=>faces.shift())
  assert.match(fields.result.innerHTML,/Неудача · 11/)
  assert.match(fields.result.innerHTML,/Сбой · 1к10 \(8\)/)
  fields.check.onclick()
  rolls.shift().done(()=>1,true)
  fields.unit.value='hour'
  form.oninput()
  rolls.shift().done(()=>8,true)
  assert.equal(fields.result.innerHTML,'')
  assert.match(fields.total.innerHTML,/СЛ 42/)
  assert.deepEqual(h,before)
})
