import test from 'node:test'
import assert from 'node:assert/strict'
import {act,row,summon} from './dnd-14-summon-fixture.js'
import {read14,calculate14} from '../dnd-14.js'
import {advance14} from '../dnd-14-effects.js'
import {fromLss,toLss} from '../lss.js'

const save=(h,victim,data={})=>act(h,'zone:save',{victim,size:'small',modifier:0,mode:'normal',defense:'normal',...data})
const whelm=(h,occupied=0)=>act(h,'area:0:0',{occupied}).roll(4,6)
const recharge=(h,j=0)=>{
  advance14(h,1)
  assert.match(act(h,'recharge:0:'+j).roll(6),/Действие готово/)
}

test('Whelm keeps named captives after the dialog closes, including JSON and LSS round trips',()=>{
  const h=summon('water-elemental')
  assert.match(whelm(h),/skipEffect/)
  const cancelled=save(h,'Отмена')
  assert.equal(row(h).targets,undefined)
  assert.equal(cancelled.roll(21),undefined)
  const first=save(h,' <Орк> ').roll(14)
  assert.match(first,/Удерживает по карточке.*&lt;Орк&gt;/)
  assert.doesNotMatch(first,/<Орк>/)
  assert.equal(cancelled.roll(1),undefined)
  assert.match(save(h,'<орк>'),/уже проверена/)
  assert.match(save(h,'Огр',{size:'large'}).roll(9),/Захват занят/)
  assert.match(save(h,'Эльф').roll(4),/Предыдущие цели · 2/)
  assert.match(act(h,'zone:finish'),/целей · 3/)
  assert.deepEqual(row(h).targets.map(t=>[t.name,t.size,t.kind]),[['<Орк>',2,'whelm'],['Эльф',2,'whelm']])
  for(const copy of [read14(JSON.parse(JSON.stringify(h))),fromLss(toLss(h)).hero]){
    assert.deepEqual(row(copy).targets,row(h).targets)
    assert.equal(save(copy,'Ещё'),undefined)
    recharge(copy)
    assert.doesNotMatch(act(copy,'edit:0:0'),/name="occupied"/)
    assert.match(whelm(copy),/&lt;Орк&gt;, Эльф/)
    assert.match(save(copy,'<орк>').roll(1),/Захват сохраняется/)
    assert.equal(row(copy).targets[0].due,1)
    assert.match(save(copy,'ЭЛЬФ').roll(15),/Захват снят/)
    save(copy,'Гном').roll(7)
    assert.deepEqual(row(copy).targets.map(t=>t.name),['<Орк>','Гном'])
  }
})

test('Tracked slots and unrecorded holds stack, while immune victims still take the initial damage',()=>{
  const h=summon('water-elemental')
  whelm(h)
  assert.match(save(h,'Дух',{skipEffect:true}).roll(1),/дробящий<\/strong> 14.*Захват не добавлен/)
  save(h,'Титан',{size:'huge'}).roll(1)
  assert.equal(row(h).targets,undefined)
  save(h,'Страж').roll(1)
  act(h,'zone:finish')
  recharge(h)
  assert.match(act(h,'edit:0:0'),/Занято мест по карточке.*1 из 2.*name="occupied"/s)
  assert.equal(act(h,'area:0:0',{occupied:2}),undefined)
  whelm(h,1)
  assert.match(save(h,'Ловец').roll(1),/Захват занят/)
  assert.equal(row(h).targets.length,1)
  save(h,'Страж').roll(20)
  assert.match(save(h,'Огр',{size:'large'}).roll(1),/Захват занят/)
  save(h,'Воин').roll(1)
  assert.deepEqual(row(h).targets.map(t=>t.name),['Воин'])
})

test('One Large captive fills Whelm. Delayed saves cannot mutate a new round or a hostile elemental',()=>{
  const h=summon('water-elemental')
  whelm(h)
  save(h,'Огр',{size:'large'}).roll(1)
  assert.equal(row(h).targets[0].size,3)
  assert.match(save(h,'Страж').roll(1),/Захват занят/)
  const stale=save(h,'Жрец')
  advance14(h,1)
  assert.equal(stale.roll(1),undefined)
  act(h,'recharge:0:0').roll(6)
  whelm(h)
  const lost=save(h,'Огр')
  h.focus=null
  calculate14(h)
  assert.equal(h.conjuration.groups[0].hostile,true)
  const before=structuredClone(h.conjuration)
  assert.equal(lost.roll(20),undefined)
  assert.deepEqual(h.conjuration,before)
})

test('Dust breath records blindness for one mephit only, refreshes the same name and expires after ten rounds',()=>{
  const h=summon('dust-mephit')
  assert.match(act(h,'area:0:1'),/skipEffect/)
  save(h,'Вор').roll(10)
  save(h,'Дух',{skipEffect:true}).roll(1)
  assert.equal(row(h,1).targets,undefined)
  assert.match(save(h,'Ловец').roll(9),/Слепота записана/)
  save(h,'Маг').roll(1)
  assert.equal(row(h).targets,undefined)
  assert.deepEqual(row(h,1).targets.map(t=>[t.kind,t.left]),[['blind',10],['blind',10]])
  act(h,'zone:finish')
  recharge(h,1)
  act(h,'area:0:1')
  save(h,' ловец ').roll(9)
  const pending=save(h,'Разведчик')
  act(h,'zone:finish')
  assert.equal(pending.roll(1),undefined)
  assert.deepEqual(row(h,1).targets.map(t=>t.left).sort((a,b)=>a-b),[9,10])
  const copy=fromLss(toLss(h)).hero
  advance14(copy,9)
  assert.deepEqual(row(copy,1).targets.map(t=>t.name.toLowerCase()),['ловец'])
  advance14(copy,1)
  assert.equal(row(copy,1).targets,undefined)
})

test('A dying dust mephit never passes blindness from its burst to another creature at the same index',()=>{
  const h=summon('dust-mephit')
  act(h,'area:0:0')
  const pending=save(h,'Поздняя цель')
  assert.match(act(h,'hurt:0:0',{amount:100}),/zone:burst/)
  assert.equal(pending.roll(1),undefined)
  assert.doesNotMatch(act(h,'zone:burst',{death:true}),/skipEffect/)
  assert.match(save(h,'Наёмник').roll(1),/ослеплена на минуту/)
  assert.equal(row(h).targets,undefined)
})
