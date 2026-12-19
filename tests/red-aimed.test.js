import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {combatWeapon,consumeShot,planShot,shotOutcome,stock,reload} from '../red-ammo.js'
import {readAim,rollDamage,shotResult,snagItem,weaponControls} from '../red-ammo-views.js'

function loadout(...keys){
  const h={...createRed(),money:50000}
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
  return h
}
const pistol='heavyPistol.normal'
const aim=(h,key,zone,sp,band=0,dodge)=>planShot(h,combatWeapon(h,key),'single',band,dodge,true,{zone,sp})
const controls=(h,key)=>weaponControls(h,calculateRed(h),combatWeapon(h,key),1)
function damage(h,shot,faces,total=40){
  const html=shotResult(shot,total)
  const button=html.match(/<button[^>]*data-action="redDamage"[^>]*>/)?.[0]
  assert.ok(button,html)
  const dataset=Object.fromEntries([...button.matchAll(/data-(\w+)="([^"]*)"/g)].map(([,name,value])=>[name,value]))
  let result
  const dice=(title,[group],done)=>{
    assert.deepEqual(group,{count:faces.length,sides:6})
    let i=0
    done(()=>faces[i++])
  }
  rollDamage(calculateRed(h),shot.weapon,{dataset},dice,(title,body)=>{result=body})
  return result
}

test('RED aimed fire combines the targeting scope, smartgun and one long-range bonus exactly once',()=>{
  const h=loadout('mustangArs','link','plugs','eye.eyeL','eye.eyeR','target.eyeL','target.eyeR','tele.eyeL','basic.heavy')
  const gun=combatWeapon(h,'mustangArs')
  const shot=aim(h,gun.key,'head',7,4)
  assert.equal(shot.aimPenalty,8)
  assert.equal(shot.bonus,3)
  assert.equal(shot.dc,25)
  assert.equal(shot.cost,1)
  assert.equal(shotOutcome(shot,25).dice,0)
  assert.equal(shotOutcome(shot,26).dice,3)
  assert.equal(aim(h,gun.key,'head',7,3).bonus,2)
  assert.equal(planShot(h,gun,'single',4).bonus,2)
  assert.equal(planShot(h,gun,'single',4).aimPenalty,0)
  assert.equal(planShot(h,gun,'auto',4).bonus,1)
  assert.match(controls(h,gun.key),/Прицельный модуль даёт \+1/)
  assert.match(shotResult(shot,26),/data-mode="single".*data-band="4".*data-aimed="yes".*data-zone="head".*data-sp="7"/)
  assert.equal(stock(h,'basic.heavy').spent,0)
  consumeShot(h,shot)
  assert.equal(stock(h,'basic.heavy').spent,1)
  assert.deepEqual(readRed(h),h)
})

test('RED smart ammunition, opposed checks and the second chance retain the zone and armor without another shot',()=>{
  const h=loadout(pistol,'smart.heavy','smartLens.eyeL','lensPart.target-eyeL')
  const shot=aim(h,pistol,'head',7,2,18)
  assert.equal(shot.bonus,1)
  assert.equal(shot.dc,18)
  assert.equal(shot.rangeDC,20)
  assert.equal(shot.opposed,true)
  const missed=shotResult(shot,14)
  assert.match(missed,/data-action="redSmart".*data-dc="20".*data-zone="head".*data-sp="7"/)
  assert.doesNotMatch(missed,/data-action="redDamage"|Следующий прицельный/)
  consumeShot(h,shot)
  const retry={mode:'retry',weapon:shot.weapon,round:shot.round,dc:20,aim:readAim({dataset:{aimed:'yes',zone:'head',sp:'7'}})}
  const result=damage(h,retry,[6,6,2])
  assert.match(result,/урон после брони 14 ПЗ/)
  assert.match(result,/target:head/)
  assert.doesNotMatch(result,/target:body/)
  assert.equal(stock(h,'smart.heavy').spent,1)
  assert.doesNotMatch(shotResult(retry,18),/redSmart|redDamage/)
})

test('RED aimed attacks reject invalid inputs, bursts, autofire, suppression, area and prohibited weapons',()=>{
  const h=loadout('rapidResponder','basic.medium','smg.normal','shotgun.normal','basic.slug','basic.shot',
    'hurricane','railgun','launcher.normal','rocket.normal','helix','electroMag','bow.normal','toxin.arrow')
  const before=structuredClone(h)
  for(const zone of ['body','toString',null,['head'],''])assert.ok(aim(h,'smg.normal',zone).error)
  for(const sp of [-1,1.8,1000,NaN,null,'7'])assert.ok(aim(h,'smg.normal','head',sp).error)
  for(const [key,mode] of [['rapidResponder','burst'],['smg.normal','auto'],['smg.normal','suppress']])
    assert.ok(planShot(h,combatWeapon(h,key),mode,0,undefined,false,{zone:'head'}).error)
  for(const key of ['hurricane','railgun','launcher.normal','rocket.normal','helix','electroMag:pellets','bow.normal']){
    assert.ok(aim(h,key,'head').error,key)
    if(!key.includes(':'))assert.doesNotMatch(controls(h,key),/data-red-aim/,key)
  }
  assert.ok(aim(h,'shotgun.normal','head').aim)
  assert.match(controls(h,'shotgun.normal'),/data-red-aim/)
  assert.deepEqual(h,before)
  assert.equal(reload(h,combatWeapon(h,'shotgun.normal'),'basic.shot'),'')
  assert.ok(aim(h,'shotgun.normal','head').error)
  assert.doesNotMatch(controls(h,'shotgun.normal'),/data-red-aim/)
})

test('RED aimed body attacks require penetration for their special effects, but regular critical injuries ignore armor',()=>{
  const h=loadout(pistol,'basic.heavy')
  const before=structuredClone(h)
  const hit=zone=>damage(h,aim(h,pistol,zone,13),[6,6,2])
  assert.match(hit('leg'),/перелом ноги/)
  assert.match(hit('leg'),/target:body/)
  assert.doesNotMatch(hit('leg'),/target:head/)
  assert.match(hit('item'),/роняет выбранный предмет/)
  assert.match(hit('item'),/урон после брони 1 ПЗ/)
  const stopped=damage(h,aim(h,pistol,'leg',14),[6,6,2])
  assert.match(stopped,/урон после брони 0 ПЗ/)
  assert.match(stopped,/target:body/)
  assert.doesNotMatch(stopped,/перелом ноги/)
  const manual=damage(h,aim(h,pistol,'item'),[4,4,4])
  assert.match(manual,/При пробитии брони/)
  assert.doesNotMatch(manual,/урон после брони/)
  assert.deepEqual(h,before)
})

test('RED Tarot is offered for valid aimed shots but not for vehicles, which cannot dodge or take injuries',()=>{
  const h=loadout(pistol,'basic.heavy')
  h.tarot.enabled=true
  assert.ok(aim(h,pistol,'vehicle',6,1,16).error)
  const vehicle=damage(h,aim(h,pistol,'vehicle',6),[6,6,6])
  assert.match(vehicle,/урон после брони 24 ПСП/)
  assert.doesNotMatch(vehicle,/target:|redTarotPrompt/)
  const head=damage(h,aim(h,pistol,'head',6),[6,6,6])
  assert.match(head,/урон после брони 24 ПЗ/)
  assert.match(head,/redTarotPrompt/)
  assert.match(head,/data-total="18"/)
  assert.match(head,/data-zone="head" data-sp="6"/)
})

test('RED aimed damage respects specialty ammunition, variable dice and armor wear',()=>{
  const h=loadout(pistol,'piercing.heavy','rubber.heavy','junk.heavy','airPistol','paintball.acid','needler','needle')
  assert.match(damage(h,aim(h,pistol,'head',8),[4,4,4]),/ОС 8 → 6/)
  assert.match(shotResult(aim(h,'airPistol','head',8),25),/ОС головы 8 → 7/)
  assert.match(damage(h,aim(h,'needler','head',15),[2,2,2]),/ОС 15 → 11/)
  const gun=combatWeapon(h,pistol)
  assert.equal(reload(h,gun,'rubber.heavy'),'')
  assert.ok(aim(h,pistol,'leg',8).error)
  const rubber=damage(h,aim(h,pistol,'head',8),[6,6,6])
  assert.match(rubber,/ОС 8 → 8/)
  assert.doesNotMatch(rubber,/target:/)
  assert.equal(reload(h,gun,'junk.heavy'),'')
  assert.match(damage(h,aim(h,pistol,'head',4),[4,4]),/урон после брони 8 ПЗ/)
  assert.match(damage(h,aim(h,pistol,'head',0),[4,4,4]),/урон после брони 24 ПЗ/)
})

test('RED Cuddlefish uses its own disarm penalty, opposed melee attack and targeting scope with no damage roll',()=>{
  const h=loadout('cuddlefish','eye.eyeL','target.eyeL')
  const d=calculateRed(h),before=structuredClone(h)
  assert.match(controls(h,'cuddlefish'),/redSnag/)
  const field={validity:{valid:true},value:'17',valueAsNumber:17}
  const target={closest:()=>({querySelector:()=>field})}
  let check
  snagItem(h,d,combatWeapon(h,'cuddlefish'),target,{rollRedCheck:c=>{check=c}})
  assert.equal(check.base,d.bases['Холодное оружие']-6+1)
  assert.equal(check.dc,17)
  assert.equal(check.attack,true)
  assert.match(check.success,/Предмет у вас/)
  assert.deepEqual(h,before)
})
