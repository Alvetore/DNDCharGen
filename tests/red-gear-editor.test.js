import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createFromTemplate,createRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {loadout} from '../red-gear-views.js'
import {setEra} from '../red-edgerunner.js'
import {startMission,missionPurchase} from '../red-missions.js'

const edit=(h,cyber=false)=>loadout(h,calculateRed(h),cyber,'edit')
function row(html,key){
  const block=html.split(`<details data-red-panel="kit-${key}">`)[1].split('<div class="redItem')[0]
  const [summary,details]=block.split('</details>')[0].split('</summary>')
  return {summary,details,controls:block.split('</details>')[1]}
}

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
