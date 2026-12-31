import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog,editions,ammoOptions} from '../cp2020-market.js'
import {firearm,shotStats} from '../cp2020-firearms.js'

const items=[...catalog.values()]
const guns=items.filter(firearm)
const profile=id=>firearm(catalog.get(id))
const shot=(id,mode='single',band=1,meters=null)=>shotStats(catalog.get(id),{mode,band,meters})
const ids=predicate=>guns.filter(item=>predicate(firearm(item),item)).map(item=>item.id).sort()

test('CP2020 firearm profiles require a ranged skill and printed accuracy, including zero',()=>{
  assert.equal(guns.length,111)
  assert.deepEqual(editions.slice(0,3).map(edition=>guns.filter(x=>x.edition===edition).length),[56,29,26])
  assert.equal(firearm(null),null)
  for(const id of ['w-knife','w-grenade','w-shuriken','w-mine','w-ammo-rifle','cb-glock-thirty',
    'cb-goncs-taurus','cb-hk-g6','cb-apex','cb-dcr-at','cb-dcr-frag']){
    assert.ok(catalog.has(id),id)
    assert.equal(profile(id),null,id)
    assert.equal(shot(id),null,id)
  }
  assert.deepEqual(profile('w-budgetarms-c13'),{
    range:50,capacity:8,auto:0,burst:false,burstOnly:false,jam:5,shotgun:false
  })
  assert.equal(shot('w-tomcat').accuracy,0)
  assert.equal(profile('w-stryker').range,50)
  assert.deepEqual(shot('w-militech-avenger'),{accuracy:0,damage:{count:2,sides:6,bonus:1},spread:0})
})

test('CP2020 unknown ranges, conflicting capacities and untranslated reliability stay unresolved',()=>{
  assert.equal(ids(p=>p.range===null).length,45)
  assert.equal(profile('w-old-fn-fal').range,null)
  assert.equal(profile('w-fn-fal').range,400)
  assert.equal(profile('uk-fn-fal').range,500)
  assert.deepEqual(ids(p=>p.capacity===null),[
    'cb-crusher','uk-lpa1','uk-sterling','w-enertex-akm','w-ka-f253','w-militech-laser'
  ])
  for(const mag of [0,-1,1.5,Number.MAX_SAFE_INTEGER+1,'10/34',undefined])
    assert.equal(firearm({...catalog.get('w-budgetarms-c13'),mag}).capacity,null)
  assert.equal(profile('w-uzi-miniauto-9').jam,3)
  assert.equal(profile('w-hk-mp-2013').jam,5)
  assert.equal(profile('w-m16').jam,8)
  assert.deepEqual(ids(p=>p.jam===null),[
    'cb-goncs-taurus-select','cb-militech-mgl','cb-militech-mgu','cb-setsuko-pms','cb-setsuko-pms-basic','uk-auto-gl','uk-brg-15'
  ])
})

test('CP2020 distinct ROF formats keep cyclic fire, magazine and three-round burst separate',()=>{
  assert.equal(ids(p=>p.auto>0).length,53)
  assert.deepEqual(ids(p=>p.burstOnly),['uk-browning'])
  assert.equal(profile('uk-browning').burst,true)
  assert.equal(profile('uk-browning').auto,0)
  for(const [id,rate] of Object.entries({
    'w-uzi-miniauto-9':35,'uk-fn-fal':21,'cb-laser-niner':20,'cb-goncs-taurus-select':10,
    'cb-malorian-smg':35,'cb-fa-15':25,'cb-fa-15-smart':25,'uk-lpa1':20,'uk-brg-15':100
  })){
    assert.equal(profile(id).auto,rate,id)
    assert.equal(profile(id).burst,true,id)
  }
  assert.equal(profile('w-uzi-miniauto-9').capacity,30)
  for(const id of ['w-budgetarms-auto-3','cb-wrist-racate','w-fabrica-m2012','w-ingram-mac-10']){
    assert.equal(profile(id).auto,0,id)
    assert.equal(profile(id).burst,false,id)
  }
  for(const id of ['cb-fa-15','cb-fa-15-smart']){
    assert.equal(shot(id).accuracy,0)
    assert.equal(shot(id,'burst').accuracy,1)
    assert.equal(shot(id,'auto').accuracy,0)
  }
  assert.equal(shot('cb-laser-niner','burst').accuracy,1)
  assert.equal(shot('uk-mpk-2020','burst').accuracy,2)
})

test('CP2020 shotgun bands follow pp. 99 and 109 across three editions and distinct skill labels',()=>{
  const shotguns=['cb-military-10','cb-military-12','uk-caws-11','uk-double-barrel','uk-sawed-off',
    'w-arasaka-rapid-12','w-caws','w-sternmeyer-stakeout-10']
  assert.deepEqual(ids(p=>p.shotgun),shotguns)
  assert.deepEqual(ids(p=>p.shotgun&&p.auto>0),['uk-caws-11','w-arasaka-rapid-12','w-caws'])
  for(const id of shotguns){
    assert.equal(profile(id).burst,false,id)
    for(const [band,count,spread] of [[0,4,1],[1,4,1],[2,3,2],[3,2,3],[4,0,3]]){
      const expected=count?{count,sides:6,bonus:id==='cb-military-10'?3:0}:null
      assert.deepEqual(shot(id,'single',band),{accuracy:catalog.get(id).accuracy,damage:expected,spread},id)
    }
  }
})

test('CP2020 AP shotgun slugs match the five compatible models and replace the entire shot pattern',()=>{
  const ammoId='w-ammo-ap-shotgun'
  const ten=['w-sternmeyer-stakeout-10','cb-military-10']
  const twelve=['w-arasaka-rapid-12','cb-military-12','uk-caws-11']
  assert.deepEqual(ids((p,item)=>ammoOptions(item).includes(ammoId)),[...ten,...twelve].sort())
  for(const id of [...ten,...twelve]){
    const item=catalog.get(id)
    const damage=ten.includes(id)?{count:5,sides:6,bonus:3}:{count:4,sides:6,bonus:2}
    for(const band of [0,1,2,3,4]){
      for(const mode of profile(id).auto?['single','auto']:['single']){
        const options={band,mode,meters:null}
        assert.deepEqual(shotStats(item,{...options,ammoId}),{accuracy:item.accuracy,damage,spread:0},id)
        assert.deepEqual(shotStats(item,{...options,ammoId:'w-ammo-shotgun'}),shotStats(item,options),id)
      }
    }
  }
  const vintage=catalog.get('w-caws')
  assert.equal(shotStats(vintage,{band:1,mode:'single',ammoId}).damage,null)
  assert.equal(shotStats(vintage,{band:4,mode:'single',ammoId:'w-ammo-cased-shotgun'}).spread,3)
})

test('Chromebook Crusher uses its own 12 m threshold, including a manual band with no metres',()=>{
  assert.equal(profile('cb-crusher').shotgun,false)
  const near={accuracy:-1,damage:{count:3,sides:6,bonus:2},spread:0}
  const far={accuracy:-3,damage:{count:1,sides:6,bonus:2},spread:0}
  for(const [band,meters] of [[0,0],[1,null],[2,12],[2,null]])
    assert.deepEqual(shot('cb-crusher','single',band,meters),near)
  for(const [band,meters] of [[2,12.5],[3,null],[3,25]])
    assert.deepEqual(shot('cb-crusher','single',band,meters),far)
})

test('CP2020 damage accepts a complete dice expression with optional AP tag, never part of a special effect',()=>{
  for(const [id,count,bonus] of [['uk-cockerill',5,10],['uk-milan-c',12,0],['uk-brg-15',7,0],['uk-auto-gl',4,0]])
    assert.deepEqual(shot(id).damage,{count,sides:10,bonus},id)
  const manual=['w-ka-f253','w-grenade-launcher','w-militech-laser','w-avante-p1135','w-enertex-akm',
    'w-nelspot-wombat','w-militech-taser','cb-sliver','cb-goncs-taurus-select','cb-militech-mgl','cb-militech-mgu',
    'cb-malorian-smg','cb-dragon','cb-stundart','cb-darra-m9','cb-stein-f','uk-lpa1']
  assert.deepEqual(ids((p,item)=>!shot(item.id).damage),manual.sort())
  for(const mode of ['single','burst','auto'])assert.equal(shot('uk-lpa1',mode).damage,null)
  const special={...catalog.get('w-budgetarms-c13'),damage:'1D6 (в первый раунд)'}
  assert.equal(shotStats(special,{mode:'single',band:1,meters:null}).damage,null)
  for(const item of guns){
    const snapshot=structuredClone(item)
    const {damage,accuracy}=shot(item.id)
    assert.ok(Number.isInteger(accuracy),item.id)
    if(damage){
      assert.ok(Number.isInteger(damage.count)&&damage.count>0,item.id)
      assert.ok([6,10].includes(damage.sides),item.id)
      assert.ok(Number.isInteger(damage.bonus),item.id)
    }
    assert.deepEqual(item,snapshot)
  }
})
