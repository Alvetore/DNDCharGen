import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createRed,readRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {loadout,marketRows,shop} from '../red-gear-views.js'
import {cyberMap,zoneInfo} from '../red-cyber-map.js'
import {editor} from '../red-views.js'

function buy(h,...keys){
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}

test('RED market opens on departments and shows every product exactly once in the relevant directory',()=>{
  const h=createRed(),d=calculateRed(h)
  for(const cyber of [true,false]){
    const html=shop(h,d,cyber)
    const keys=[...html.matchAll(/data-action="redBrowse" data-value="(\w+)"/g)].map(m=>m[1])
    assert.equal(keys.length,cyber?11:23)
    const directory=keys.flatMap(key=>marketRows(cyber,key))
    assert.deepEqual(directory.map(r=>r.id).sort(),marketRows(cyber).map(r=>r.id).sort())
    assert.doesNotMatch(html,/data-red-section|data-product=/)
  }
  assert.ok(marketRows(false,'medical','Медсканер','core').length)
  assert.ok(marketRows(false,'transport','Велосипед','danger').length)
  assert.equal(marketRows(false,'transport','Велосипед','interface').length,0)
  assert.equal(marketRows(false,'clothes','Велосипед').length,0)
})

test('RED armor has independent, directly accessible controls for each zone, single suits and shields',()=>{
  const h=createRed()
  buy(h,'lightJack.head','mediumJack.body')
  const armor=shop(h,calculateRed(h),false,false,'armor')
  assert.doesNotMatch(armor,/data-red-variant/)
  for(const key of ['lightJack.head','lightJack.body','mediumJack.head','mediumJack.body','shield','bodyweight']){
    for(const action of ['redBuy','redRemove'])assert.match(armor,new RegExp('data-action="'+action+'"[^>]*data-value="'+key.replace('.','\\.')+'"'))
  }
  assert.match(armor,/Тело · ОС 12.*Средний арморджек/)
  assert.match(armor,/Голова · ОС 11.*Лёгкий арморджек/)
  assert.match(armor,/data-value="lightJack.head"[^>]*disabled/)
  assert.match(armor,/data-value="bodyweight"[^>]*>.*Тело и голова/)
})

test('RED cyberware map follows body sides, options, paired slots and extra sockets after reload',()=>{
  const h=createRed()
  h.money=50000
  buy(h,'eye.eyeR','eye.eyeL','dazzle.eyeL-eyeR','chyron.eyeR','arm.armL','shoulder','face','link','socket','pain')
  const d=calculateRed(readRed(h)),map=cyberMap(d.gear)
  assert.equal(zoneInfo(d.gear,'eyeR').status,'2/3')
  assert.equal(zoneInfo(d.gear,'eyeL').status,'1/3')
  assert.equal(zoneInfo(d.gear,'chip').status,'1/1')
  assert.equal(zoneInfo(d.gear,'neural').status,'1/5')
  assert.equal(zoneInfo(d.gear,'armL').status,'0/4')
  assert.equal(zoneInfo(d.gear,'armR').status,'Нет основы')
  assert.match(map,/zone:arm4/)
  assert.match(map,/zone:eye5/)
  assert.ok(map.indexOf('zone:eyeR')<map.indexOf('zone:eyeL'))
  const right=shop(h,d,true,false,'zone:eyeR')
  assert.match(right,/data-value="chyron.eyeR"/)
  assert.doesNotMatch(right,/data-value="chyron.eyeL"/)
  assert.match(right,/data-value="dazzle.eyeL-eyeR"/)
  assert.match(right,/data-value="bugEye.eyeR"/)
  assert.match(loadout(h,d,true,'play'),/zone:armL/)
  assert.doesNotMatch(loadout(h,d,true,'print'),/redMap|redBrowse/)
})

test('RED MonoVision, flesh options, zero-slot arms and additional audio slots use the actual capacities',()=>{
  const h=createRed()
  h.money=50000
  buy(h,'monoVision','dazzle.mono','knuckles.armR','blitzkrieg.armL','audio','array')
  const d=calculateRed(h)
  assert.match(cyberMap(d.gear),/zone:mono/)
  assert.doesNotMatch(cyberMap(d.gear),/zone:eyeL|zone:eyeR/)
  assert.equal(zoneInfo(d.gear,'mono').status,'1/3')
  assert.equal(zoneInfo(d.gear,'armR').status,'1/1')
  assert.equal(zoneInfo(d.gear,'armL').status,'Без слотов')
  assert.equal(zoneInfo(d.gear,'audio').status,'0/8')
  assert.match(shop(h,d,true,false,'zone:mono'),/data-value="dazzle.mono"/)
  assert.ok(marketRows(true,'zone:armR').some(row=>row.id==='chrome'))
})

test('RED skill columns keep every level editable once and put optional styles after the base groups',()=>{
  const h=createRed(),d=calculateRed(h)
  const html=editor(h,d,{step:2})
  assert.match(html,/redSkillEditor/)
  assert.ok(html.indexOf('Технические навыки')<html.indexOf('redStyleRanks'))
  assert.equal((html.match(/data-group="skills"/g)||[]).length,Object.values(d.groups).flat().length)
})
