import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createRed,readRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {loadout,marketRows,shop} from '../red-gear-views.js'
import {filterGearRows} from '../red-gear-filters.js'
import {compatibleMounts} from '../red-mounts.js'
import {missionPurchase,startMission,remaining} from '../red-missions.js'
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

test('RED equipment shop and Night Market share the live map, filters and highlighted combat values',()=>{
  const h=createRed()
  buy(h,'heavyPistol.normal')
  const d=calculateRed(h),home=shop(h,d,false)
  const slots=[...home.matchAll(/data-action="redBrowse" data-value="(kit:\w+)"/g)].map(m=>m[1])
  assert.equal(slots.length,10)
  assert.doesNotMatch(home,/aria-pressed="true"|data-red-filter=/)
  for(const slot of slots){
    const html=shop(h,d,false,false,slot)
    assert.ok(html.includes('data-value="'+slot+'" aria-pressed="true"'))
    assert.match(html,/redClinic[\s\S]+redGearMap[\s\S]+redCatalog[\s\S]+data-red-filter=/)
    assert.match(html,/data-action="redClearFilters"/)
    assert.match(html,/data-red-filter="maxPrice"/)
  }
  const weapons=shop(h,d,false,false,'kit:weapon')
  assert.match(weapons,/redSlotOwned[\s\S]+?Урон <strong>3к6<\/strong>.*СКОР <strong>2<\/strong>.*Магазин <strong>8<\/strong>/)
  for(const field of ['range','weight','distance','skill'])assert.ok(weapons.includes('data-red-filter="'+field+'"'))
  assert.doesNotMatch(shop(h,d,true),/redGearMap|data-red-filter=/)
})

test('RED mount picker filters variants per weapon by default and can reveal the complete catalogue',()=>{
  for(const section of ['kit:mount','mount']){
    const h=createRed(),all=marketRows(false,section)
    const empty=shop(h,calculateRed(h),false,false,section)
    assert.match(empty,/data-red-incompatible>Показывать несовместимое/)
    assert.match(empty,/Подходящих модулей не найдено/)
    assert.doesNotMatch(empty,/data-product=/)
    buy(h,'heavyPistol.normal')
    const html=shop(h,calculateRed(h),false,false,section)
    assert.match(html,/data-value="scope.heavyPistol"/)
    assert.doesNotMatch(html,/scope\.assault/)
    const allKeys=rows=>rows.flatMap(row=>row.choices.map(item=>item.key))
    const compatible=compatibleMounts(h)
    assert.deepEqual(allKeys(filterGearRows(h,all,section)),allKeys(all).filter(key=>compatible.has(key)))
    assert.deepEqual(filterGearRows(h,all,section,{incompatible:true}),all)
    assert.deepEqual(filterGearRows(h,marketRows(false,section,'винтовка'),section),[])
  }
})

test('RED a module can still be returned after returning its last compatible weapon',()=>{
  for(const mission of [false,true]){
    const h=createRed()
    if(mission)assert.equal(startMission(h,{title:'Закупка',tier:'easy',away:false,budget:2000,pay:500}),'')
    const purchase=mission?missionPurchase:changePurchase
    assert.equal(purchase(h,'assault.normal',1),'')
    assert.equal(purchase(h,'scope.assault',1),'')
    assert.equal(purchase(h,'assault.normal',-1),'')
    for(const section of ['kit:mount','mount']){
      const html=shop(h,calculateRed(h),false,mission,section)
      assert.match(html,/redSlotOwned[\s\S]+data-action="redRemove"[^>]+data-value="scope.assault"/)
      assert.doesNotMatch(html,/data-action="redBuy"/)
      assert.match(html,/Сейчас не подходит/)
      assert.ok(!marketRows(false,section).some(row=>row.choices.some(item=>item.returnOnly)))
    }
    assert.equal(purchase(h,'scope.assault',-1),'')
    assert.equal(h.money,2550)
    if(mission)assert.equal(remaining(h),2000)
  }
})

test('RED filters intersect book, search, price and exact variant without hiding unrelated choices later',()=>{
  const h=createRed(),all=marketRows(false,'kit:weapon','пистолет','core')
  const filters={range:'ranged',weight:'heavy',maxPrice:'100'}
  const rows=filterGearRows(h,all,'kit:weapon',filters)
  assert.deepEqual(rows.flatMap(row=>row.choices.map(item=>item.key)).sort(),['heavyPistol.low','heavyPistol.normal'])
  assert.ok(all.find(row=>row.id==='heavyPistol').choices.some(item=>item.key==='heavyPistol.high'))
  assert.deepEqual(filterGearRows(h,all,'kit:weapon',{...filters,range:'melee'}),[])
})

test('RED weapon filters allow several selections in the loadout, Night Market and mission shop',()=>{
  const h=createRed(),d=calculateRed(h)
  for(const section of ['kit:weapon','weapon','exotic','toggle','soloWeapon','dlcWeapon']){
    const html=shop(h,d,false,false,section)
    for(const id of ['weight','distance','skill']){
      assert.ok(html.includes('aria-controls="redOptions-'+id+'"'))
      assert.ok(html.includes('type="checkbox" data-red-filter="'+id+'"'))
    }
    assert.match(html,/<select data-red-filter="maxPrice"/)
  }
  assert.match(shop(h,d,false,true,'weapon'),/type="checkbox" data-red-filter="range"/)
  const all=marketRows(false,'kit:weapon','пистолет','core')
  const filters={range:['ranged'],weight:['medium','heavy'],distance:['100 м','200 м','400 м'],maxPrice:100}
  const rows=filterGearRows(h,all,'kit:weapon',filters)
  assert.ok(rows.some(row=>row.id==='pistol'))
  assert.ok(rows.some(row=>row.id==='heavyPistol'))
  assert.ok(!rows.some(row=>row.id==='veryHeavyPistol'))
  assert.ok(rows.every(row=>row.choices.every(item=>item.price<=100)))
})

test('RED clothing cards keep every garment available for a set, including previously bought copies',()=>{
  const h=createRed()
  buy(h,'leisure.g1')
  for(const section of ['kit:clothes','clothes']){
    const html=shop(h,calculateRed(h),false,false,section)
    assert.doesNotMatch(html,/data-red-variant/)
    assert.equal(html.match(/data-garment="leisure\.g\d"/g).length,9)
    assert.match(html,/data-action="redBuyOutfit"[^>]+data-value="leisure" disabled/)
    assert.match(html,/data-action="redRemove"[^>]+data-value="leisure.g1"/)
  }
  const mission=shop(h,calculateRed(h),false,true,'kit:clothes')
  assert.doesNotMatch(mission,/redBuyOutfit/)
  assert.match(mission,/Получить на миссию/)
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
