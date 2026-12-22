import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createRed} from '../red.js'
import {transfer} from '../red-fbc.js'
import {changePurchase} from '../red-gear.js'
import {marketRows,shop} from '../red-gear-views.js'
import {filterGearRows,gearFacets} from '../red-gear-filters.js'
import {missionPurchase,startMission} from '../red-missions.js'

function keys(h,category,filters={},query='',book=''){
  const rows=marketRows(true,category,query,book,filters.mission)
  return filterGearRows(h,rows,category,filters).flatMap(row=>row.choices.map(item=>item.key))
}
function buy(h,...keys){
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
const compatible={install:'compatible'}
const installed={install:'installed'}

test('RED cyberware departments and body zones offer only relevant filters and start unfiltered',()=>{
  const h=createRed(),d=calculateRed(h),home=shop(h,d,true)
  assert.doesNotMatch(home,/data-red-filter=/)
  const categories=[...home.matchAll(/data-action="redBrowse" data-value="([^"]+)"/g)].map(m=>m[1])
  assert.equal(categories.filter(id=>!id.startsWith('zone:')).length,12)
  for(const category of [...categories,'zone:mono','zone:arm3','zone:eye1']){
    const html=shop(h,d,true,false,category)
    const rows=marketRows(true,category)
    assert.equal(html.match(/data-product=/g).length,rows.length,category)
    for(const field of ['cyberType','install','maxPrice'])assert.ok(html.includes('data-red-filter="'+field+'"'),category+' '+field)
    assert.match(html,/data-action="redClearFilters"/)
    for(const {id,options} of gearFacets(category,rows.flatMap(row=>row.choices))){
      assert.ok(options.length>1)
      for(const [value] of options)assert.ok(filterGearRows(h,rows,category,{[id]:value}).length,category+' '+value)
    }
  }
  assert.doesNotMatch(shop(h,d,true,false,'fashion'),/data-red-filter="(loss|slots|fitting)"/)
})

test('RED filters intersect the exact implant variant, price, location, book and search',()=>{
  const h=createRed()
  const pair={cyberType:'Защита',loss:'4',slots:'1',fitting:'pair'}
  assert.deepEqual(keys(h,'zone:eyeR',pair,'антиослепление','core'),
    ['dazzle.eyeL-eyeR',...[1,2,3,4,5].map(n=>'dazzle.eyeR-eye'+n)])
  assert.deepEqual(keys(h,'eye',{...pair,maxPrice:'100'},'антиослепление'),[])
  assert.deepEqual(keys(h,'eye',{fitting:'mono',loss:'2',maxPrice:'100'},'антиослепление','interface'),['dazzle.mono'])
  assert.deepEqual(keys(h,'eye',{fitting:'eye'},'антиослепление'),[])
  const chip={department:'chip',loss:'7',maxPrice:'1000'}
  assert.deepEqual(keys(h,'',chip,'Кендо','interface'),['skillChip.Боевые искусства (Кендо)'])
  assert.deepEqual(keys(h,'',chip,'Кендо','core'),[])
  assert.deepEqual(keys(h,'chip',{maxPrice:'500'},'Кендо'),[])
  assert.deepEqual(keys(h,'chip',{cyberType:'Щепки навыков'},'восприятие'),['skillChip.Восприятие'])
})

test('RED compatible options follow both eyes and remaining slots without spending or mutating state',()=>{
  const h=createRed()
  h.money=0
  assert.deepEqual(keys(h,'zone:eyeR',compatible,'киберглаз'),['eye.eyeR','sponsoredEye.eyeR'])
  assert.deepEqual(keys(h,'zone:eyeR',compatible,'хирон'),[])
  h.money=2550
  buy(h,'eye.eyeR')
  assert.deepEqual(keys(h,'eye',compatible,'хирон'),['chyron.eyeR'])
  assert.deepEqual(keys(h,'eye',compatible,'антиослепление'),[])
  buy(h,'eye.eyeL')
  assert.deepEqual(keys(h,'eye',compatible,'антиослепление'),['dazzle.eyeL-eyeR'])
  buy(h,'dazzle.eyeL-eyeR','microvideo.eyeR')
  const before=structuredClone(h),catalog=structuredClone(marketRows(true,'eye'))
  assert.deepEqual(keys(h,'eye',compatible,'хирон'),['chyron.eyeL'])
  assert.deepEqual(keys(h,'zone:eyeR',installed).sort(),['dazzle.eyeL-eyeR','eye.eyeR','microvideo.eyeR'])
  assert.deepEqual(keys(h,'zone:eyeL',installed).sort(),['dazzle.eyeL-eyeR','eye.eyeL'])
  assert.deepEqual(h,before)
  assert.deepEqual(marketRows(true,'eye'),catalog)
})

test('RED limb filters distinguish zero loss, zero consumption, zero capacity and flesh options',()=>{
  const h=createRed()
  const free=keys(h,'zone:armL',{slots:'0'})
  assert.ok(free.includes('hand.armL'))
  assert.ok(!free.includes('blitzkrieg.armL'))
  assert.ok(keys(h,'zone:armL',{slots:'0',loss:'0'}).includes('chrome.armL'))
  assert.ok(keys(h,'zone:armL',{cyberType:'Оружие'}).includes('blitzkrieg.armL'))
  assert.deepEqual(keys(h,'arm',{fitting:'flesh'},'стандартная кисть'),['hand.armL','hand.armR'])
  assert.ok(keys(h,'zone:armL',{fitting:'cyber'}).includes('hand.armL'))
  buy(h,'hand.armL','blitzkrieg.armR')
  assert.deepEqual(keys(h,'arm',compatible,'стандартная кисть'),[])
  assert.deepEqual(keys(h,'zone:armR',{...compatible,slots:'0'}),[])
  assert.deepEqual(keys(h,'external',compatible,'Хамелеон'),[])
  assert.deepEqual(keys(h,'borg',compatible,'Киберпроводник'),[])
})

test('RED cyberware cards highlight creation loss, independent rolls, capacities and combat values',()=>{
  const h=createRed()
  function card(category,id){
    const html=shop(h,calculateRed(h),true,false,category)
    return html.split('data-product="'+id+'"')[1].split('</article>')[0]
  }
  const pair=card('zone:eyeR','dazzle')
  assert.match(pair,/ПЧ за пару <strong>4<\/strong>.*В игре дважды по <strong>1к6 \/ 2<\/strong>.*Слотов на глаз <strong>1<\/strong>/)
  assert.match(pair,/каждый бросок округляется вверх/)
  assert.match(pair,/200 eb за пару/)
  assert.match(card('zone:mono','dazzle'),/ПЧ при создании <strong>2<\/strong>.*В игре <strong>1к6 \/ 2<\/strong>/)
  assert.match(card('neural','neuroport'),/бесплатно при создании в 2070-х без ПЧ/)
  assert.match(card('zone:armL','blitzkrieg'),/Всего слотов <strong>0<\/strong>/)
  assert.match(card('zone:armL','mantis'),/Урон <strong>3к6<\/strong>.*СКОР <strong>2<\/strong>/)
  assert.match(card('zone:armL','chrome'),/ПЧ при создании <strong>0<\/strong>.*Слотов <strong>0<\/strong>/)
  assert.match(card('external','subdermal'),/ОС <strong>11<\/strong>/)
  h.money=50000
  assert.equal(transfer(h,'alpha'),'')
  assert.match(card('zone:eyeR','eye'),/Всего слотов <strong>6<\/strong>/)
})

test('RED mission filter lists only issued cyberware and personal purchases respect active loans',()=>{
  const h=createRed()
  buy(h,'eye.eyeR')
  assert.equal(startMission(h,{title:'Разведка',tier:'easy',away:false,budget:2000,pay:500}),'')
  assert.equal(missionPurchase(h,'chyron.eyeR',1),'')
  assert.deepEqual(keys(h,'eye',{...installed,mission:true}),['chyron.eyeR'])
  assert.deepEqual(keys(h,'eye',compatible,'Хирон'),[])
  assert.deepEqual(keys(h,'eye',{...compatible,mission:true},'Хирон'),['chyron.eyeR'])
  assert.match(shop(h,calculateRed(h),true,true,'eye'),/value="installed">Выданы на миссию/)
  assert.equal(missionPurchase(h,'chyron.eyeR',-1),'')
  assert.deepEqual(keys(h,'eye',{...installed,mission:true}),[])
  assert.deepEqual(keys(h,'eye',installed),['eye.eyeR'])
})
