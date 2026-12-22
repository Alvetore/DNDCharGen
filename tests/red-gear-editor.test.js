import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createFromTemplate,createRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {gearSlotName,loadout,marketRows,shop} from '../red-gear-views.js'
import {items} from '../red-market.js'
import {reload} from '../red-ammo.js'
import {setEra} from '../red-edgerunner.js'
import {startMission,missionPurchase} from '../red-missions.js'

const edit=(h,cyber=false)=>loadout(h,calculateRed(h),cyber,'edit')
function row(html,key){
  const block=html.split(`<details data-red-panel="kit-${key}">`)[1].split('<div class="redItem')[0]
  const [summary,details]=block.split('</details>')[0].split('</summary>')
  return {summary,details,controls:block.split('</details>')[1]}
}

test('RED deck shortcut opens the market with the visible connection filter applied',()=>{
  const h=createRed(),html=shop(h,calculateRed(h),false,false,'decks')
  assert.match(html,/data-dept="electronics"/)
  assert.match(html,/data-red-filter="category"[\s\S]*value="Кибердеки и подключение" selected/)
  const products=[...html.matchAll(/data-product="([^"]+)"/g)].map(m=>m[1])
  assert.ok(products.includes('deck')&&products.includes('deck.kestrel'))
  assert.ok(!products.includes('agent'))
})

test('RED builder shows kit variants and numbers before opening descriptions and keeps removal outside',()=>{
  const h=createFromTemplate({role:'solo',method:'street',rolls:[6]})
  const html=edit(h),armor=row(html,'lightJack.head'),gun=row(html,'assault.normal')
  assert.match(armor.summary,/Голова ×1.*Стартовый комплект.*ОС 11/)
  assert.match(gun.summary,/Стандартное качество ×1.*5к6.*СКОР 1/)
  assert.match(gun.details,/штатный магазин/)
  assert.match(gun.controls,/Без возврата eb.*data-action="redRemove"/)
  assert.equal(setEra(h,'starter'),'')
  const port=row(edit(h,true),'neuroport')
  assert.match(port.summary,/Нейропорт ×1.*Стартовый комплект.*ПЧ 0/)
  assert.match(port.controls,/Без возврата eb/)
})

test('RED builder distinguishes issued, purchased and temporary stock of the same item',()=>{
  const h=createFromTemplate({role:'solo',method:'street',rolls:[6]})
  assert.equal(changePurchase(h,'basic.rifle',1),'')
  assert.doesNotMatch(row(edit(h),'basic.rifle').controls,/Без возврата eb/)
  assert.equal(startMission(h,{tier:'danger',title:'Побег',away:true,budget:30000,pay:6000}),'')
  assert.equal(missionPurchase(h,'basic.rifle',1),'')
  const {summary,controls}=row(edit(h),'basic.rifle')
  assert.match(summary,/Винтовка ×9.*Стартовый комплект ×7.*На время миссии ×1.*Куплено ×1.*Запас 90/)
  assert.match(controls,/data-value="loanGear"/)
  assert.doesNotMatch(controls,/redRemove/)
})

test('RED corrections sit outside the replaceable balance in the builder only',()=>{
  const h=createRed(),d=calculateRed(h),field='<input data-test-correction>'
  assert.match(loadout(h,d,false,'edit',field),/class="redBalance">[^]*?<\/div><input data-test-correction>/)
  assert.match(loadout(h,d,true,'edit',field),/ПЧ от имплантов [^<]*<b>0<\/b>.*<\/p><input data-test-correction>/)
  for(const mode of ['play','print'])for(const cyber of [true,false]){
    assert.doesNotMatch(loadout(h,d,cyber,mode,field),/data-test-correction|redKitRow/)
  }
})

const picker=(h,slot)=>shop(h,calculateRed(h),false,false,'kit:'+slot)
const tile=(h,slot)=>edit(h).split('data-value="kit:'+slot+'"')[1].split('</button>')[0]

test('RED gear map links every market choice to its slot, sharing only full suits across zones',()=>{
  const h=createRed(),d=calculateRed(h),html=edit(h)
  const slots=[...html.matchAll(/data-action="redShop" data-value="(kit:\w+)"/g)].map(m=>m[1])
  assert.equal(slots.length,10)
  assert.match(html,/data-value="gear"/)
  assert.match(tile(h,'head'),/ОС 0 · Не надето/)
  assert.match(tile(h,'weapon'),/Добавить/)
  const play=loadout(h,d,false,'play')
  assert.match(play,/redGearMap/)
  assert.deepEqual([...play.matchAll(/data-action="redShop" data-value="(kit:\w+)"/g)].map(m=>m[1]),slots)
  for(const view of [edit(h,true),loadout(h,d,true,'play'),loadout(h,d,false,'print')]){
    assert.doesNotMatch(view,/redGearMap|data-value="kit:/)
  }
  const keys=[]
  for(const slot of slots){
    assert.ok(gearSlotName(slot))
    const choices=marketRows(false,slot).flatMap(row=>row.choices)
    assert.ok(choices.length)
    keys.push(...choices.map(item=>item.key))
  }
  const all=marketRows(false).flatMap(row=>row.choices.flatMap(item=>item.zone==='both'?[item.key,item.key]:[item.key]))
  assert.deepEqual(keys.sort(),all.sort())
  assert.equal(gearSlotName('gear'),'')
  assert.equal(gearSlotName('kit:__proto__'),'')
})

test('RED map separates head, body and shield and updates both halves of a full suit',()=>{
  const h=createRed()
  for(const slot of ['head','body']){
    const catalog=picker(h,slot),other=slot==='head'?'body':'head'
    assert.ok(catalog.includes('data-value="lightJack.'+slot+'"'))
    assert.ok(!catalog.includes('data-value="lightJack.'+other+'"'))
    assert.match(catalog,/data-value="bodyweight"/)
    assert.doesNotMatch(catalog,/data-value="shield"|redDeptGroup/)
  }
  assert.equal(changePurchase(h,'bodyweight',1),'')
  h.wear.head=2
  assert.match(tile(h,'head'),/ОС 9 · Костюм Bodyweight/)
  assert.match(tile(h,'body'),/ОС 11 · Костюм Bodyweight/)
  assert.match(picker(h,'head'),/redSlotOwned[\s\S]*?data-action="redRemove"[^>]+data-value="bodyweight"/)
  assert.equal(changePurchase(h,'bodyweight',-1),'')
  assert.equal(changePurchase(h,'shield',1),'')
  assert.match(tile(h,'shield'),/ПЗ 10 · Пуленепробиваемый щит/)
  assert.match(tile(h,'body'),/ОС 0 · Не надето/)
  h.kit['bodyweight.head']=1
  assert.match(picker(h,'head'),/data-action="redRemove"[^>]+data-value="bodyweight.head"/)
})

test('RED ammo slot suggests a compatible caliber while preserving alternatives, actual reserves and loan restrictions',()=>{
  const h=createRed()
  assert.equal(changePurchase(h,'heavyPistol.normal',1),'')
  const ammo=picker(h,'ammo')
  assert.equal(ammo.match(/data-product="([^"]+)"/)[1],'basic')
  assert.match(ammo,/value="basic.heavy" selected/)
  assert.match(ammo,/value="basic.rifle"/)
  const rifle=marketRows(false,'kit:ammo','винтовка','core').find(row=>row.id==='basic')
  assert.deepEqual(rifle.choices.map(item=>item.key),['basic.rifle'])
  assert.equal(changePurchase(h,'basic.heavy',1),'')
  assert.equal(reload(h,items.get('heavyPistol.normal'),'basic.heavy'),'')
  const label=tile(h,'ammo')
  assert.match(label,/title="Боеприпасы · Запас 2 · заряжено 8 · Базовые боеприпасы · Тяжёлый пистолет"/)
  assert.match(label,/<small>Тяжёлый пистолет · базовые<\/small>/)
  const current=picker(h,'ammo')
  assert.equal(current.match(/data-action="redBuy"[^>]+data-value="basic.heavy"/g).length,1)
  assert.match(current,/<summary>Базовые боеприпасы · Тяжёлый пистолет/)
  assert.match(current,/redSlotOwned[\s\S]*?Запас 2/)
  assert.equal(startMission(h,{tier:'danger',title:'Побег',away:true,budget:30000,pay:6000}),'')
  assert.equal(missionPurchase(h,'basic.heavy',1),'')
  const loan=picker(h,'ammo')
  assert.match(loan,/Выдано на миссию · 1 из 2/)
  assert.doesNotMatch(loan,/data-action="red(?:Remove|Buy)"[^>]+data-value="basic.heavy"/)
})
