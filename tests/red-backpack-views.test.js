import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createRed,readRed} from '../red.js'
import {changeBackpack,changePurchase,equipBackpack} from '../red-gear.js'
import {backpackShop,loadout,shop} from '../red-gear-views.js'
import {sheet} from '../red-views.js'
import {sheetHit} from '../red-sheet.js'
import {pdfValues} from '../red-pdf-values.js'

test('RED sheet separates collecting finds from purchases and keeps the two backpack lists independent',()=>{
  const h=createRed()
  h.edge.enabled=true
  for(const key of ['heavyPistol.normal','chyron.eyeR'])assert.equal(changeBackpack(h,key,1),'')
  const d=calculateRed(h),html=sheet(h,d)
  assert.equal(html.match(/data-action="redBackpack"/g).length,2)
  const gear=loadout(h,d,false,'play'),chrome=loadout(h,d,true,'play')
  assert.match(gear,/redGearMap[\s\S]+data-pack-key="heavyPistol.normal"/)
  assert.doesNotMatch(gear,/data-pack-key="chyron|data-red-weapon/)
  assert.match(chrome,/data-action="redEquip"[^>]+data-value="chyron.eyeR" disabled/)
  assert.match(chrome,/redPackReason/)
  assert.doesNotMatch(chrome,/data-pack-key="heavyPistol/)
  for(const cyber of [true,false]){
    const pack=backpackShop(h,d,cyber)
    assert.match(pack,/data-backpack>[\s\S]+Без оплаты/)
    assert.match(pack,/data-search="redShop"[\s\S]+data-red-source/)
    assert.doesNotMatch(pack,/data-red-direct|redBalance|data-action="redBuy"/)
    assert.match(shop(h,d,cyber),/data-red-direct/)
    assert.doesNotMatch(loadout(h,d,cyber,'edit'),/redBackpack|data-pack-key/)
  }
})

test('RED sheet and market distinguish free copies, mixed purchases and incompatible implants',()=>{
  const h=createRed()
  for(const key of ['rope','eye.eyeR','chyron.eyeR'])assert.equal(changeBackpack(h,key,1),'')
  for(const key of ['rope','eye.eyeR'])assert.equal(equipBackpack(h,key),'')
  const d=calculateRed(h)
  const chrome=loadout(h,d,true,'play')
  assert.match(chrome,/data-action="redUnequip"[^>]+data-value="eye.eyeR"/)
  assert.match(chrome,/data-action="redEquip"[^>]+data-value="chyron.eyeR" >/)
  assert.match(shop(h,d,false,false,'kit:gear'),/Вернуть в рюкзак · Верёвка/)
  assert.match(loadout(h,d,false,'edit'),/Из рюкзака/)
  assert.equal(changePurchase(h,'rope',1),'')
  const next=calculateRed(h)
  assert.match(loadout(h,next,false,'edit'),/Из рюкзака ×1 · Куплено ×1/)
  assert.match(shop(h,next,false,false,'kit:gear'),/Отменить покупку · Верёвка/)
  assert.match(loadout(h,next,false,'play'),/data-action="redUnequip"[^>]+data-value="rope"/)
})

test('RED print and PDF list stored finds outside active weapons and installed cyberware',()=>{
  const h=createRed()
  for(const key of ['heavyPistol.normal','eye.eyeR'])assert.equal(changeBackpack(h,key,2),'')
  const print=sheet(h,calculateRed(h),true),{values,extra}=pdfValues(h)
  assert.doesNotMatch(print,/<button|data-pack-key|data-red-inventory/)
  for(const title of ['Тяжёлый пистолет · Стандартное качество','Киберглаз · Правый глаз']){
    assert.ok(print.includes(title+' ×2'))
    assert.ok(extra.includes('В рюкзаке · '+title+' ×2'))
  }
  assert.ok(!values.Оружие_1&&!values['Флажок 14'])
  assert.equal(equipBackpack(h,'eye.eyeR'),'')
  const pdf=pdfValues(h)
  assert.equal(pdf.values['Флажок 14'],true)
  assert.ok(pdf.extra.includes('В рюкзаке · Киберглаз · Правый глаз'))
})

test('RED undo restores the backpack origin of destroyed disposable armor',()=>{
  const h=createRed(),key='scavenger.body'
  assert.equal(changeBackpack(h,key,1),'')
  assert.equal(equipBackpack(h,key),'')
  h.wear.body=10
  const before=structuredClone(h)
  const hit=sheetHit(h,calculateRed(h),'body',3,'normal',false)
  assert.ok(!h.granted[key]&&!h.kit[key])
  hit.undo()
  assert.deepEqual(readRed(h),before)
  assert.equal(changePurchase(h,key,-1),'')
  assert.equal(h.money,before.money)
})
