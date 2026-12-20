import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,createFromTemplate,readRed} from '../red.js'
import {buyOutfit,changePurchase,equipment} from '../red-gear.js'
import {startMission,missionPurchase,remaining} from '../red-missions.js'
import {setEra} from '../red-edgerunner.js'

const leisure=['leisure.g0','leisure.g1','leisure.g2','leisure.g3']
function blocked(h,keys,direct=false){
  const before=structuredClone(h)
  assert.ok(buyOutfit(h,keys,direct))
  assert.deepEqual(h,before)
}

test('RED Leisurewear outfit adds all four pieces, supports extra copies and saves individual items',()=>{
  const h=createRed()
  assert.equal(buyOutfit(h,leisure),'')
  assert.deepEqual(h.kit,{'leisure.g0':1,'leisure.g1':1,'leisure.g2':1,'leisure.g3':1})
  assert.equal(equipment(h).styleLeft,530)
  assert.equal(buyOutfit(h,['leisure.g1','leisure.g1']),'')
  assert.equal(h.kit['leisure.g1'],3)
  assert.equal(equipment(h).styleLeft,490)
  assert.equal(h.money,2550)
  assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
})

test('RED outfit spends style credit first and rolls back if the last item fails',()=>{
  const h=createRed(),outfit=['business.g0','business.g2']
  h.money=199
  blocked(h,outfit)
  h.money=200
  assert.equal(buyOutfit(h,outfit),'')
  assert.equal(h.money,0)
  assert.equal(equipment(h).styleLeft,0)
  assert.equal(changePurchase(h,'business.g0',-1),'')
  assert.equal(h.money,200)
  assert.equal(equipment(h).styleLeft,300)
})

test('RED outfit rejects invalid items, mixed styles and excessive quantities without partial purchases',()=>{
  const h=createRed()
  for(const keys of [null,[],'leisure.g0',['tattoo'],['rope'],['leisure.g0','urban.g2'],['leisure.g0','leisure.g9']])
    blocked(h,keys)
  h.kit['leisure.g0']=998
  blocked(h,['leisure.g0','leisure.g0'])
})

test('RED outfit can add and refund copies of issued clothes without spending the starter kit',()=>{
  const h=createFromTemplate({method:'street',role:'solo',rolls:[5]})
  const before=structuredClone(h)
  blocked(h,[...leisure,...leisure])
  assert.equal(buyOutfit(h,leisure),'')
  assert.equal(h.money,230)
  assert.deepEqual(h.creation.issued,before.creation.issued)
  for(const key of leisure)assert.equal(changePurchase(h,key,-1),'')
  assert.equal(h.money,before.money)
  assert.deepEqual(h.kit,before.kit)
  assert.deepEqual(h.creation,before.creation)
  assert.deepEqual(readRed(h),h)
})

test('RED loaned clothes block that variant only and personal outfits leave mission funds intact',()=>{
  const h=createRed()
  assert.equal(startMission(h,{title:'Приём',tier:'easy',away:false,budget:1000,pay:500}),'')
  assert.equal(missionPurchase(h,'leisure.g3',1),'')
  blocked(h,leisure)
  assert.equal(buyOutfit(h,leisure.slice(0,3)),'')
  assert.equal(remaining(h),950)
  assert.equal(equipment(h).styleLeft,580)
  assert.deepEqual(readRed(h),h)
})

test('RED direct orders in the 2070s apply the same surcharge as separate purchases',()=>{
  const h=createRed()
  blocked(h,leisure,true)
  assert.equal(setEra(h,'edge'),'')
  const separate=structuredClone(h)
  for(const key of leisure)assert.equal(changePurchase(separate,key,1,false,true),'')
  assert.equal(buyOutfit(h,leisure,true),'')
  assert.equal(h.money,2280)
  assert.deepEqual(h,separate)
})
