import test from 'node:test'
import assert from 'node:assert/strict'
import {spells14} from '../dnd-14-spells.js'
import {create14,read14,calculate14} from '../dnd-14.js'
import {cast14,spellById14} from '../dnd-14-magic.js'
import {castMenu14} from '../dnd-14-views.js'
import {info} from '../views.js'
import {utility14} from '../dnd-14-utility.js'

const values=(id,...args)=>utility14(spellById14.get(id),...args).map(([,value])=>value)

test('PHB 2014 utility results cover only their actual casting levels',()=>{
  const found=[]
  for(const s of spells14){
    for(const level of [s.level-1,s.level+0.5,10,NaN,null,String(s.level)])
      assert.deepEqual(utility14(s,level),[],s.id)
    if(!utility14(s,s.level).length)continue
    found.push(s.id)
    for(let n=s.level;n<=9;n++){
      const rows=utility14(s,n)
      assert.ok(rows.length,s.id)
      for(const [label,value] of rows){
        assert.ok(label&&value,s.id)
        assert.doesNotMatch(String(value),/undefined|NaN|Infinity/,s.id)
      }
    }
  }
  assert.equal(found.length,13)
  for(const s of [null,{id:'constructor',level:1},{id:'fly',level:1}])assert.deepEqual(utility14(s,1),[])
})

test('Higher slots scale water, rain, fog, sanctum and object dimensions independently of range',()=>{
  assert.deepEqual(values('create-or-destroy-water',1),['до 10 галлонов','куб со стороной 30 фт.'])
  assert.deepEqual(values('create-or-destroy-water',9,'distant'),['до 90 галлонов','куб со стороной 70 фт.'])
  assert.deepEqual(values('fog-cloud',1),['20 фт.','40 фт.'])
  assert.deepEqual(values('fog-cloud',5,'distant'),['100 фт.','200 фт.'])
  assert.deepEqual(values('mordenkainens-private-sanctum',4),['от 5 до 100 фт.'])
  assert.deepEqual(values('mordenkainens-private-sanctum',9),['от 5 до 600 фт.'])
  assert.deepEqual(values('creation',5),['сторона 5 фт.'])
  assert.deepEqual(values('creation',9),['сторона 25 фт.'])
})

test('Animal Messenger gains two days per higher slot, with a separate distance per mode of travel',()=>{
  assert.deepEqual(values('animal-messenger',2),['24 ч','около 50 миль','около 25 миль'])
  assert.deepEqual(values('animal-messenger',3),['72 ч','около 150 миль','около 75 миль'])
  assert.deepEqual(values('animal-messenger',9),['360 ч','около 750 миль','около 375 миль'])
})

test('Fly and Etherealness use different target limits, including the caster in the latter',()=>{
  assert.deepEqual(values('fly',3),[1])
  assert.deepEqual(values('fly',3,'twinned'),[2])
  assert.deepEqual(values('fly',5),[3])
  assert.deepEqual(values('fly',9,'',true),[1])
  assert.deepEqual(values('etherealness',7),[1,'до 8 ч'])
  assert.deepEqual(values('etherealness',8),[3,'до 8 ч'])
  assert.deepEqual(values('etherealness',9,'extended'),[6,'до 16 ч'])
})

test('Magic Circle and Major Image respect Extended Spell and the sixth-level concentration boundary',()=>{
  assert.deepEqual(values('magic-circle',3),['1 ч'])
  assert.deepEqual(values('magic-circle',4,'extended'),['4 ч'])
  assert.deepEqual(values('magic-circle',9),['7 ч'])
  assert.deepEqual(values('major-image',5,'extended'),['до 20 мин с концентрацией'])
  assert.deepEqual(values('major-image',6),['до рассеивания, без концентрации'])
  assert.deepEqual(values('major-image',9),values('major-image',6))
})

test('Memory, binding and mass suggestion follow different nonlinear progressions',()=>{
  const levels=(id,field)=>Array.from({length:10-spellById14.get(id).level},(_,i)=>
    values(id,spellById14.get(id).level+i)[field])
  assert.deepEqual(levels('modify-memory',0),['до 24 ч','до 7 суток','до 30 суток','до 1 года','любое событие в прошлом'])
  assert.deepEqual(levels('planar-binding',0),['24 ч','10 суток','30 суток','180 суток','год и один день'])
  assert.deepEqual(levels('mass-suggestion',1),['24 ч','10 суток','30 суток','год и один день'])
  assert.deepEqual(values('mass-suggestion',7,'',true),[1,'10 суток'])
  assert.deepEqual(values('mass-suggestion',7),[12,'10 суток'])
})

test('The globe threshold concerns base spell level, even on higher slots',()=>{
  for(let n=6;n<=9;n++)assert.match(values('globe-of-invulnerability',n)[0],new RegExp((n-1)+'-го круга.*базовому уровню'))
})

test('Each utility result is shown after spending a real higher slot, never while choosing a method',()=>{
  for(const spell of spells14){
    const results=utility14(spell,9)
    if(!results.length)continue
    const job=spell.classes.includes('wizard')?'wizard':'druid'
    const {id}=spell
    const h=read14({...create14(),name:'Тест',level:17,path:Array(17).fill(job),
      picks:{[job+'_prepared']:[id],wizard_book:[id]}})
    const d=calculate14(h)
    const before=castMenu14(h,d,job,id)
    assert.ok(cast14(h,d,job,id,'slot9'),id)
    const after=castMenu14(h,calculate14(h),job,id,9)
    for(const [label,value] of results){
      assert.ok(!before.includes(info(label,value)),id)
      assert.ok(after.includes(info(label,value)),id)
    }
    assert.equal(h.spent.slot9,1)
  }
})
