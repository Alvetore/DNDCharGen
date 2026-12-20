import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {items,kitItem} from '../red-market.js'
import {changePurchase} from '../red-gear.js'
import {marketRows} from '../red-gear-views.js'
import {changeMount,mountOptions} from '../red-mounts.js'
import {combatWeapon,magazine,reload,stock,planShot,consumeShot,shotOutcome} from '../red-ammo.js'
import {weaponControls,shotResult,smartRetry,rollDamage} from '../red-ammo-views.js'
import {changeTrauma} from '../red-trauma-views.js'

function hero(...keys){
  const h={...createRed(),money:500000}
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
  return h
}
const roundtrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
const load=(h,key,round)=>reload(h,items.get(key),round)
const mag=(h,key)=>magazine(h,items.get(key))
const install=(h,key,id)=>changeMount(h,{dataset:{value:key+':1'},closest:()=>({querySelector:()=>({value:id})})},kitItem)
const remove=(h,key,id)=>changeMount(h,{dataset:{value:key+':1:'+id}},kitItem)
const plan=(h,key,options={},aim,mode='single')=>planShot(h,items.get(key),mode,0,undefined,false,aim,options)
const controls=(h,key)=>weaponControls(h,calculateRed(h),combatWeapon(h,key),1)
function click(html,action){
  const tag=html.match(new RegExp('<button[^>]*data-action="'+action+'"[^>]*>'))?.[0]
  assert.ok(tag,html)
  return {dataset:Object.fromEntries([...tag.matchAll(/data-(\w+)="([^"]*)"/g)].map(([,name,value])=>[name,value]))}
}
function damage(h,shot,faces,total=40){
  const target=click(shotResult(shot,total),'redDamage')
  let html
  rollDamage(calculateRed(h),combatWeapon(h,shot.weapon.key),target,(title,[group],done)=>{
    assert.equal(group.count,faces.length)
    let i=0
    done(()=>faces[i++])
  },(title,body)=>{html=body})
  return html
}

test('RED Edgerunners weapon cards, source pages, removable factory parts and ammunition prices',()=>{
  const guns=marketRows(false,'dlcWeapon','','edge').map(row=>row.choices[0])
  assert.equal(guns.length,13)
  const h=hero(...guns.map(g=>g.key))
  for(const gun of guns){
    assert.ok(gun.sources.edge>=31&&gun.sources.edge<=34&&gun.tip&&gun.price)
    assert.equal(gun.freeSlots,gun.exotic?0:1)
    assert.deepEqual(h.mounts[gun.key+':1'],gun.factory)
    const weapon=combatWeapon(h,gun.key)
    assert.equal(weapon.rebuild+'Rebuild',gun.factory[0])
    assert.doesNotMatch(controls(h,gun.key),/undefined|NaN/)
    assert.equal(plan(h,gun.key).error!==undefined,weapon.rebuild==='smart')
  }
  const rounds=marketRows(false,'ammo','','edge')[0].choices
  assert.equal(rounds.length,9)
  for(const item of rounds){
    const explosive=['rocket','grenade'].includes(item.caliber)
    assert.deepEqual([item.pack,item.price,item.sources.edge],explosive?[1,500,31]:[10,50,31])
  }
  roundtrip(h)
})

test('RED Edgerunners rebuilds share the existing mount inventory, optic rails do not grant rebuild slots',()=>{
  const parts=marketRows(false,'mount','','edge').flatMap(row=>row.choices)
  assert.equal(parts.length,31)
  for(const part of parts){
    const gun=part.key.split('.')[1]+'.normal'
    const h=hero(gun,part.key)
    assert.equal(part.price,1000)
    assert.equal(install(h,gun,part.id),'')
    assert.equal(mountOptions(h,items.get(gun),gun+':1').used,2)
    assert.ok(changePurchase(h,part.key,-1))
    roundtrip(h)
  }
  const gun='heavyPistol.normal'
  const h=hero(gun,'unity','hellbringer','opticRail.veryHeavyPistol','smartRebuild.veryHeavyPistol','smartLink.heavyPistol','smartRebuild.heavyPistol')
  assert.equal(install(h,'hellbringer','opticRail'),'')
  assert.ok(install(h,'hellbringer','smartRebuild'))
  assert.ok(install(h,'unity','smartRebuild'))
  assert.equal(remove(h,'unity','powerRebuild'),'')
  assert.equal(install(h,'unity','smartRebuild'),'')
  assert.equal(mountOptions(h,items.get('unity'),'unity:1').used,1)
  assert.equal(install(h,gun,'powerRebuild'),'')
  assert.ok(changePurchase(h,'unity',-1))
  assert.equal(remove(h,gun,'powerRebuild'),'')
  assert.equal(install(h,gun,'smartLink'),'')
  assert.match(install(h,gun,'smartRebuild'),/смартлинка/)
  assert.ok(!items.has('techRebuild.launcher')&&!items.has('techRebuild.rocket'))
  roundtrip(h)
})

test('RED Edgerunners enhanced ammunition requires a connected smart weapon and repeats once with penalties',()=>{
  const gun='heavyPistol.normal',round='enhancedSmart.heavy'
  const h=hero(gun,round,'smartLink.heavyPistol','smartRebuild.heavyPistol')
  assert.equal(install(h,gun,'smartLink'),'')
  assert.ok(load(h,gun,round))
  assert.equal(remove(h,gun,'smartLink'),'')
  assert.equal(install(h,gun,'smartRebuild'),'')
  assert.equal(load(h,gun,round),'')
  assert.ok(plan(h,gun).error)
  assert.equal(changePurchase(h,'neuroport',1),'')
  h.damage=29
  const first=plan(h,gun,{},{zone:'head',sp:3})
  assert.equal(first.bonus,1)
  assert.equal(shotOutcome(first,first.dc-6).retry,false)
  assert.equal(shotOutcome(first,first.dc-5).retry,true)
  consumeShot(h,first)
  const d=calculateRed(h)
  const check=smartRetry(click(shotResult(first,first.dc-5),'redSmart'),d,combatWeapon(h,gun))
  assert.equal(check.base,14-8-d.penalty)
  assert.equal(check.shot.aim.sp,3)
  assert.doesNotMatch(shotResult(check.shot,check.dc),/redSmart/)
  assert.equal(stock(h,round).spent,1)
  assert.ok(remove(h,gun,'smartRebuild'))
  assert.throws(()=>readRed({...h,mounts:{}}))
  assert.equal(load(h,gun,''),'')
  assert.equal(remove(h,gun,'smartRebuild'),'')
  roundtrip(h)
})

test('RED Edgerunners three-round attacks, short magazines and smart autofire preserve round costs',()=>{
  for(const [gun,round,dice] of [['yukimura','enhancedSmart.medium',3],['shingen','basic.heavy',3],['masamune','basic.rifle',5]]){
    const h=hero(gun,'link','plugs',round)
    for(let i=0;i<3;i++){
      const shot=plan(h,gun)
      assert.equal(shot.cost,3)
      assert.equal(shotOutcome(shot,40).dice,dice)
      consumeShot(h,shot)
    }
    const last=plan(h,gun)
    assert.equal(last.cost,1)
    consumeShot(h,last)
    assert.ok(plan(h,gun).error)
    assert.match(damage(h,last,Array(dice-1).fill(3)),/к6/)
    if(gun==='yukimura'){
      const retry=smartRetry(click(shotResult(last,last.dc),'redSmart'),calculateRed(h),combatWeapon(h,gun))
      assert.equal(shotOutcome(retry.shot,40).dice,2)
      assert.equal(remove(h,gun,'smartRebuild'),'')
    }
    roundtrip(h)
  }
  const h=hero('shingen','neuroport','enhancedSmart.heavy')
  const shot=plan(h,'shingen',{},undefined,'auto')
  assert.equal(shot.cost,10)
  const check=smartRetry(click(shotResult(shot,shot.dc),'redSmart'),calculateRed(h),shot.weapon)
  assert.equal(shotOutcome(check.shot,40).multiplier,4)
})

test('RED Edgerunners Zhuo fires eight enhanced shells only, Satara can mix its two barrels',()=>{
  const h=hero('neuroport','zhuo','satara','basic.shot','enhancedSmart.shot','fire.slug')
  assert.ok(load(h,'zhuo','basic.shot'))
  assert.ok(load(h,'satara','enhancedSmart.shot'))
  const shot=plan(h,'zhuo')
  assert.equal(shot.dc,13)
  assert.equal(shotOutcome(shot,20).dice,4)
  consumeShot(h,shot)
  assert.equal(mag(h,'zhuo').qty,2)
  assert.ok(plan(h,'zhuo').error)
  for(const round of ['basic.shot','fire.slug'])assert.equal(load(h,'satara','add:'+round),'')
  assert.equal(load(h,'satara','pick:basic.shot'),'')
  consumeShot(h,plan(h,'satara'))
  assert.equal(mag(h,'satara').key,'fire.slug')
  roundtrip(h)
})

test('RED Edgerunners power ricochet, aimed Unity and critical injury results include the power bonus',()=>{
  const h=hero('unity','basic.heavy','carnage','burya','grad')
  assert.equal(plan(h,'unity',{ricochet:true}).aimPenalty,4)
  const shot=plan(h,'unity',{ricochet:true},{zone:'head',sp:4})
  assert.equal(shot.aimPenalty,8)
  const result=damage(h,shot,[6,6,2,2])
  assert.match(result,/урон после брони 24 ПЗ/)
  assert.match(result,/травма · 10/)
  let trauma
  changeTrauma(h,calculateRed(h),click(result,'redTrauma'),{
    askDice:(title,groups,done)=>done(()=>3),show:(title,html)=>{trauma=html}
  })
  assert.match(trauma,/теряет 10 ПЗ/)
  assert.match(shotResult(plan(h,'carnage'),40),/разрыв мышц/)
  assert.match(shotResult(plan(h,'burya'),40),/перелом руки/)
  assert.equal(changePurchase(h,'arm.armL',1),'')
  assert.equal(plan(h,'burya').recoil,'')
  assert.match(shotResult(plan(h,'grad'),40),/затвор/)
})

test('RED Edgerunners electromagnetic attacks handle odd SP, the Omaha charged cost and armor piercing wear',()=>{
  const h=hero('omaha','basic.heavy','nekomata','piercing.rifle')
  const aim={zone:'head',sp:7},charged={charged:true}
  assert.equal(plan(h,'omaha').cost,1)
  const shot=plan(h,'omaha',charged,aim)
  assert.equal(shot.cost,3)
  assert.equal(shot.weapon.rof,2)
  assert.match(damage(h,shot,[3,3,3]),/Поглощено 4 .*урон после брони 10 ПЗ/)
  assert.match(damage(h,plan(h,'nekomata',charged,aim),[3,3,3,3,3]),/ОС 7 → 5/)
  assert.match(controls(h,'omaha'),/data-red-charged/)
  consumeShot(h,shot)
  consumeShot(h,plan(h,'omaha',charged))
  consumeShot(h,plan(h,'omaha'))
  assert.equal(plan(h,'omaha',charged).cost,2)
  roundtrip(h)
})

test('RED Edgerunners arm launcher switches between grenades and rockets, supports only smart rebuild',()=>{
  const gun='projectileSystem.armL'
  const h=hero('arm.armL',gun,'neuroport','enhancedSmart.rocket','piercing.grenade','piercing.rocket','powerRebuild.launcher','smartRebuild.launcher','scope.launcher')
  assert.ok(install(h,gun,'powerRebuild'))
  assert.ok(install(h,gun,'scope'))
  assert.ok(load(h,gun,'enhancedSmart.rocket'))
  assert.equal(install(h,gun,'smartRebuild'),'')
  for(const [round,dc,dice] of [['piercing.grenade',16,6],['piercing.rocket',17,8],['enhancedSmart.rocket',17,8]]){
    assert.equal(load(h,gun,round),'')
    const shot=plan(h,gun)
    assert.equal(shot.dc,dc)
    assert.equal(shotOutcome(shot,40).dice,dice)
    consumeShot(h,shot)
    roundtrip(h)
  }
})
