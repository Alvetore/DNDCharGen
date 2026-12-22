import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {items,kitItem,market} from '../red-market.js'
import {changeMount} from '../red-mounts.js'
import {sheet} from '../red-views.js'
import {changePurchase} from '../red-gear.js'
import {combatWeapon,magazine,reload,stock,selectGun,planShot,consumeShot,shotOutcome,damageProfile,rangesFor} from '../red-ammo.js'
import {shotResult,rollDamage} from '../red-ammo-views.js'

function buy(...keys){
  const h={...createRed(),money:200000}
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
  return h
}
function fire(h,key,...args){
  const shot=planShot(h,combatWeapon(h,key),...args)
  assert.equal(shot.error,undefined,key)
  consumeShot(h,shot)
  return shot
}
const roundtrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
const mag=(h,key)=>magazine(h,items.get(key))
const load=(h,key,round)=>assert.equal(reload(h,items.get(key),round),'')

test('RED DLC weapons carry source pages, print and coexist with the original 14 exotics',()=>{
  const weapons=market.filter(row=>row.section==='dlcWeapon'&&!row.choices[0].sources.edge&&!row.choices[0].sources.black)
  assert.equal(weapons.length,31)
  assert.equal(market.filter(row=>row.section==='exotic').length,14)
  const h=buy(...weapons.map(row=>row.id))
  for(const {id,name} of weapons){
    const weapon=items.get(id)
    assert.equal(weapon.name,name)
    assert.ok(weapon.tip&&weapon.price>0)
    assert.ok(weapon.sources.interface||weapon.sources.danger)
    if(weapon.caliber)assert.ok(rangesFor(weapon))
  }
  assert.deepEqual(items.get('arasakaWaa').sources,{interface:83,danger:144})
  assert.deepEqual(items.get('multiAmmo').sources,{interface:83,danger:144})
  for(const print of [false,true]){
    const html=sheet(h,calculateRed(h),print)
    for(const {name} of weapons)assert.ok(html.includes(name),name)
    assert.doesNotMatch(html,/undefined|NaN/)
    if(print)assert.doesNotMatch(html,/<input|<button|<textarea/)
  }
  roundtrip(h)
})

test('RED mixed cylinders reserve each round once and select a specific type without reloading',()=>{
  const h=buy('multiAmmo','multiAmmo','basic.veryHeavy','piercing.veryHeavy','rubber.veryHeavy')
  const gun=items.get('multiAmmo')
  for(const round of ['basic','piercing','rubber','basic','piercing'])load(h,gun.key,'add:'+round+'.veryHeavy')
  assert.equal(magazine(h,gun).qty,5)
  assert.equal(stock(h,'basic.veryHeavy').loaded,2)
  assert.ok(reload(h,gun,'add:basic.veryHeavy'))
  assert.ok(reload(h,gun,'pick:toxin.arrow'))
  load(h,gun.key,'pick:rubber.veryHeavy')
  assert.equal(shotOutcome(fire(h,gun.key),20).critical,false)
  assert.equal(stock(h,'rubber.veryHeavy').spent,1)
  selectGun(h,gun,2)
  load(h,gun.key,'basic.veryHeavy')
  assert.equal(stock(h,'basic.veryHeavy').reserve,3)
  selectGun(h,gun,1)
  roundtrip(h)
  load(h,gun.key,'piercing.veryHeavy')
  assert.equal(stock(h,'piercing.veryHeavy').loaded,5)
  assert.equal(stock(h,'basic.veryHeavy').reserve,5)
  roundtrip(h)
})

test('RED ModBalls use their own effects and cannot be allocated twice on import',()=>{
  const key='modBall',h=buy(key,'modRound.slippy','modRound.mega','modRound.ouchie','modRound.dazzle','modRound.splashie')
  for(const code of ['slippy','mega','ouchie','dazzle','splashie'])load(h,key,'add:modRound.'+code)
  const bad=structuredClone(h)
  bad.ammo.mags['modBall:1'].mixed[0]='modRound.mega'
  assert.throws(()=>readRed(bad),/боеприпасы/)
  assert.match(shotOutcome(fire(h,key),20).effect,/Краска/)
  load(h,key,'pick:modRound.mega')
  assert.equal(shotOutcome(fire(h,key),20).dice,3)
  load(h,key,'pick:modRound.ouchie')
  assert.equal(shotOutcome(fire(h,key),20).direct,true)
  load(h,key,'pick:modRound.dazzle')
  assert.match(shotOutcome(fire(h,key),20).effect,/СЛ15/)
  assert.equal(shotOutcome(fire(h,key),20).dice,0)
  assert.ok(planShot(h,items.get(key)).error)
  roundtrip(h)
})

test('RED proprietary ammunition respects calibers, smart targeting, optics and armor wear',()=>{
  const h=buy('needler','needle','cityhunter','cityAmmo.basic','cityAmmo.smart','basic.heavy','mustangArs','heavyPistol.normal')
  assert.deepEqual(mag(h,'needler').choices,['needle'])
  assert.deepEqual(mag(h,'cityhunter').choices,['cityAmmo.basic','cityAmmo.smart'])
  assert.deepEqual(mag(h,'heavyPistol.normal').choices,['basic.heavy'])
  assert.equal(mag(h,'cityhunter').qty,18)
  const auto=fire(h,'needler','auto',1)
  assert.equal(shotOutcome(auto,30).multiplier,4)
  assert.match(shotOutcome(auto,30).effect,/4 ОС/)
  load(h,'cityhunter','cityAmmo.smart')
  assert.ok(planShot(h,items.get('cityhunter')).error)
  assert.equal(changePurchase(h,'smartLens.eyeL',1),'')
  assert.equal(changePurchase(h,'lensPart.target-eyeL',1),'')
  const smart=fire(h,'cityhunter','single',1)
  assert.equal(shotOutcome(smart,14).retry,true)
  assert.equal(fire(h,'mustangArs','single',4).bonus,1)
  for(const key of ['link','plugs'])assert.equal(changePurchase(h,key,1),'')
  assert.equal(fire(h,'mustangArs','single',4).bonus,2)
  roundtrip(h)
})

test('RED rapid burst, Hypurrburst and disposable SMG spend the right amounts per copy',()=>{
  const h=buy('rapidResponder','microCutie','teenDreem','teenDreem',...Array(3).fill('basic.medium'))
  const shot=fire(h,'rapidResponder','burst',0)
  assert.equal(shot.cost,3)
  assert.equal(shotOutcome(shot,20).dice,3)
  assert.match(shotResult(shot,20),/2 ОС/)
  assert.match(shotResult(shot,20),/data-burst="yes"/)
  assert.equal(combatWeapon(h,'rapidResponder:shockBayonet').noCrit,true)
  for(let i=0;i<5;i++)fire(h,'microCutie')
  const burst=fire(h,'microCutie','burst',0)
  assert.equal(burst.cost,5)
  assert.equal(shotOutcome(burst,20).dice,4)
  assert.equal(mag(h,'microCutie').qty,0)
  const teen=items.get('teenDreem')
  const disposable=fire(h,teen.key,'auto',2)
  assert.equal(disposable.cost,2)
  assert.ok(planShot(h,teen).error)
  assert.ok(reload(h,teen,'manual'))
  selectGun(h,teen,2)
  assert.ok(!magazine(h,teen).broken)
  load(h,teen.key,'manual')
  fire(h,teen.key,'suppress')
  assert.ok(magazine(h,teen).broken)
  assert.equal(stock(h,'basic.medium').spent,15)
  roundtrip(h)
})

test('RED range tables, area effects, reusable harpoons and throwables are distinct',()=>{
  const h=buy('raveGrenade','molotov','nat','fisherKitty','dragon','nomadAir','sprayLoad.acid','crusherSlug','crusherShot','basic.shot','basic.slug','fire.shot','tearjerker','smoke.grenade','tear.grenade','piercing.grenade')
  assert.deepEqual(rangesFor(items.get('nat')),[14,13,14,20,25,28,30])
  assert.deepEqual(mag(h,'tearjerker').choices,['smoke.grenade','tear.grenade'])
  assert.deepEqual(mag(h,'crusherShot').choices,['basic.shot'])
  assert.deepEqual(mag(h,'crusherSlug').choices,['basic.slug'])
  assert.deepEqual(mag(h,'dragon').choices,['fire.shot'])
  assert.equal(shotOutcome(fire(h,'dragon','single',0),19).critical,false)
  assert.match(shotOutcome(fire(h,'nomadAir','single',0),20).effect,/1 ОС/)
  assert.ok(planShot(h,items.get('fisherKitty'),'single',4).error)
  const harpoon=fire(h,'fisherKitty','single',3)
  assert.equal(harpoon.skill,'Луки и арбалеты')
  assert.equal(harpoon.dc,25)
  assert.equal(shotOutcome(harpoon,26).critical,false)
  assert.equal(mag(h,'fisherKitty').qty,3)
  fire(h,'fisherKitty')
  fire(h,'fisherKitty')
  assert.match(sheet(h,calculateRed(h)),/data-discharge="3"/)
  let html
  rollDamage(calculateRed(h),combatWeapon(h,'fisherKitty'),{dataset:{discharge:'3'}},
    (name,[group],done)=>done(()=>6),(title,body)=>{html=body})
  assert.match(html,/18<\/b>/)
  assert.match(html,/напрямую по ПЗ/)
  assert.doesNotMatch(html,/Критическая травма/)
  load(h,'fisherKitty')
  assert.equal(mag(h,'fisherKitty').qty,4)
  assert.ok(planShot(h,items.get('molotov'),'single',3).error)
  const burn=fire(h,'molotov','single',2)
  assert.equal(burn.skill,'Атлетика')
  assert.equal(shotOutcome(burn,20).dice,5)
  assert.ok(planShot(h,items.get('molotov')).error)
  assert.ok(changePurchase(h,'molotov',-1))
  assert.equal(shotOutcome(fire(h,'raveGrenade','single',0),20).dice,0)
  roundtrip(h)
})

test('RED paired rockets and Ocelot use their own costs and limits',()=>{
  const h=buy('sdf45','piercing.rocket','piercing.rocket','smart.rocket','ocelot','basic.shot','basic.slug')
  assert.deepEqual(mag(h,'sdf45').choices,['piercing.rocket'])
  assert.ok(planShot(h,items.get('sdf45'),'single',7).error)
  const rockets=fire(h,'sdf45','single',6)
  assert.equal(rockets.dc,undefined)
  assert.equal(rockets.cost,2)
  assert.match(shotResult(rockets),/Рефери/)
  assert.equal(stock(h,'piercing.rocket').spent,2)
  assert.deepEqual(mag(h,'ocelot').choices,['basic.slug'])
  const shot=fire(h,'ocelot','auto',1)
  assert.equal(shot.cost,4)
  assert.equal(shot.dc,17)
  assert.equal(shotOutcome(shot,22).multiplier,4)
  roundtrip(h)
})

test('RED junk rounds support basic ammo guns and reduce autofire and damage against armor',()=>{
  const h=buy('assault.normal','railgun','junk.rifle','junk.arrow','dartgun','bow.normal')
  assert.deepEqual(mag(h,'railgun').choices,['junk.rifle'])
  assert.deepEqual(mag(h,'dartgun').choices,[])
  assert.deepEqual(mag(h,'bow.normal').choices,['junk.arrow'])
  assert.equal(stock(h,'junk.rifle').total,50)
  const shot=fire(h,'assault.normal','auto',2)
  assert.equal(shotOutcome(shot,26).multiplier,3)
  assert.equal(damageProfile(shot.weapon,shot.round,false,true).dice,4)
  const single=fire(h,'assault.normal','single',1)
  assert.match(shotResult(single,25),/ОС 1\+ · 4к6/)
  let count
  rollDamage(calculateRed(h),shot.weapon,{dataset:{round:shot.round.key,armored:'yes'}},
    (name,[group])=>{count=group.count})
  assert.equal(count,4)
  roundtrip(h)
})

test('RED alternative melee attacks, BODY scaling and Blitzkrieg battery use the correct profiles',()=>{
  const h=buy('umbrella','chainknife','hypurrHammer','blitzkrieg.armL','basic.shot','hellbringer')
  assert.equal(combatWeapon(h,'umbrella:melee').bonus,1)
  assert.equal(combatWeapon(h,'chainknife:motor').dice,4)
  assert.equal(combatWeapon(h,'hypurrHammer').dice,4)
  h.stats.ТЕЛО=8
  assert.equal(fire(h,'hellbringer').jam,true)
  assert.equal(changePurchase(h,'muscle',1),'')
  assert.equal(combatWeapon(h,'hypurrHammer').dice,5)
  assert.equal(fire(h,'hellbringer').jam,false)
  const shot=fire(h,'blitzkrieg.armL','single',0)
  assert.equal(shot.dc,13)
  assert.equal(shotOutcome(shot,17).dice,4)
  assert.equal(shotOutcome(shot,17).critical,false)
  assert.equal(mag(h,'blitzkrieg.armL').qty,31)
  assert.ok(planShot(h,items.get('blitzkrieg.armL'),'single',1).error)
  roundtrip(h)
  h.ammo.mags['blitzkrieg.armL:1']={key:'basic.shot',qty:1}
  assert.throws(()=>readRed(h),/боеприпасы/)
})

test('RED DLC mount limits, shock bayonets and smart lens teleoptics use standard weapon families',()=>{
  const h=buy('gunGun','ocelot','nat','subLauncher.assault','shockBayonet.shotgun','extended.shotgun',
    'extended.veryHeavyPistol','piercing.grenade','smartLens.eyeR','lensPart.tele-eyeR')
  const mount=(key,id)=>changeMount(h,{dataset:{value:key+':1'},closest:()=>({querySelector:()=>({value:id})})},kitItem)
  assert.ok(mount('ocelot','extended'))
  assert.equal(mount('ocelot','shockBayonet'),'')
  assert.equal(combatWeapon(h,'ocelot:shockBayonet').noCrit,true)
  assert.equal(mount('gunGun','subLauncher'),'')
  assert.equal(fire(h,'gunGun:sub','single',1).round.key,'piercing.grenade')
  assert.equal(mount('nat','extended'),'')
  assert.equal(mag(h,'nat').limit,14)
  assert.equal(fire(h,'nat','single',5).bonus,1)
  roundtrip(h)
})
