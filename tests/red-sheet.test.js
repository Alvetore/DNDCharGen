import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createFromTemplate,createRed,readRed,roles} from '../red.js'
import {sheetHit,changeHitZone} from '../red-sheet.js'
import {pendingTraumaLinks} from '../red-trauma-views.js'
import {sheet,sheetNav,sectionMenu} from '../red-views.js'
import {changePurchase} from '../red-gear.js'
import {buyAcpa,pilotAcpa} from '../red-acpa.js'

const solo=()=>createFromTemplate({name:'Дым',role:'solo',method:'street',rolls:[6]})
const hit=(h,amount=14,zone='body',kind='normal')=>sheetHit(h,calculateRed(h),zone,amount,kind,false)
test('RED play shortcuts point to the displayed sections and leave one hit form per character',()=>{
  for(const role of Object.keys(roles)){
    const h=createFromTemplate({name:'Дым',role,method:'street',rolls:[6]})
    const d=calculateRed(h),page=sheet(h,d),nav=sheetNav(h,d)
    assert.equal(page.match(/id="redHit"/g)?.length,1)
    assert.match(page,/Прямой урон/)
    assert.match(page,/Урон с учётом брони/)
    assert.match(nav,/data-action="redNotes"/)
    assert.match(nav,/data-action="redSections"/)
    assert.match(nav,/data-action="redSpendLuck"/)
    for(const key of ['top','combat','skills','role','trauma','gear','implants','story']){
      assert.ok(nav.includes('data-value="'+key+'"'))
      assert.ok(page.includes('data-part="'+key+'"'))
    }
    const menu=sectionMenu({querySelector:selector=>page.includes('class="'+selector.slice(1)+'"')})
    for(const [key,owner] of [['deck','netrunner'],['projects','tech'],['medicine','medtech']]){
      assert.equal(menu.includes('data-value="'+key+'"'),role===owner)
    }
    assert.doesNotMatch(sheet(h,d,true),/id="redHit"|redHealHit|redArmorHit|redSkillFilters|redBattleHeader|<button/)
  }
})
test('RED undo restores worn armor and mortal hit effects without replacing unrelated player notes',()=>{
  const h=solo()
  h.damage=6
  const shot=hit(h)
  assert.equal(shot.message(calculateRed(h)),'ПЗ 39 → 36 · Тело · ОС 11 → 10 · Поглощено 11')
  h.notes='Погоня'
  shot.undo()
  assert.deepEqual([h.damage,h.wear.body,h.notes],[6,0,'Погоня'])
  h.damage=45
  const before=structuredClone(h)
  const mortal=hit(h,14,'head','piercing')
  assert.deepEqual([h.trauma.pending.head,h.trauma.penalty,h.wear.head],[1,1,2])
  assert.match(mortal.message(calculateRed(h)),/Добавьте травму/)
  const page=sheet(h,calculateRed(h))
  assert.match(page,/Травмы и спасбросок · добавить 1/)
  assert.match(page,/class="small redUrgent" data-action="redTrauma" aria-label="Голова · 2к6 · осталось 1" data-value="roll:head"/)
  assert.doesNotMatch(page,/Тело · 2к6 · осталось/)
  assert.match(pendingTraumaLinks(h),/Травмы · Голова · 1.*data-injury-zone="head"/)
  mortal.undo()
  assert.equal(pendingTraumaLinks(h),'')
  assert.deepEqual(h,before)
  assert.deepEqual(readRed(h),before)
})
test('RED the shield disables personal armor options and a single undo restores a broken shield',()=>{
  const h=createRed()
  assert.equal(changePurchase(h,'shield',1),'')
  const form={elements:{zone:{value:'shield'},kind:{},deflect:{}}}
  changeHitZone(form)
  assert.ok(form.elements.kind.disabled&&form.elements.deflect.disabled)
  const before=structuredClone(h)
  const shot=hit(h,999,'shield')
  assert.match(shot.message(calculateRed(h)),/Щит · ПЗ 10 → 0/)
  shot.undo()
  assert.deepEqual(h,before)
  form.elements.zone.value='head'
  changeHitZone(form)
  assert.ok(!form.elements.kind.disabled&&!form.elements.deflect.disabled)
})
test('RED a lost disposable vest and a destroyed powered suit can each be restored',()=>{
  const h=createRed()
  h.money=50000
  assert.equal(changePurchase(h,'scavenger.body',1),'')
  h.wear.body=10
  const before=structuredClone(h)
  const shot=hit(h,3)
  assert.equal(h.kit['scavenger.body'],undefined)
  shot.undo()
  assert.deepEqual(h,before)
  for(const item of ['link','plugs','plugs'])assert.equal(changePurchase(h,item,1),'')
  assert.equal(buyAcpa(h,'guardian'),'')
  assert.equal(pilotAcpa(h,0),'')
  const armored=structuredClone(h)
  const crash=hit(h,999)
  assert.match(crash.message(calculateRed(h)),/ACPA · ПЗ 25 → 0/)
  assert.equal(h.acpa.active,-1)
  crash.undo()
  assert.deepEqual(h,armored)
  assert.deepEqual(readRed(h),armored)
  assert.equal(hit(h,0),undefined)
  assert.deepEqual(h,armored)
})
