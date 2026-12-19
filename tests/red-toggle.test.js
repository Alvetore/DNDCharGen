import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {items,kitItem} from '../red-market.js'
import {changePurchase,writeOff} from '../red-gear.js'
import {marketRows} from '../red-gear-views.js'
import {sheet} from '../red-views.js'
import {changeMount,mountOptions} from '../red-mounts.js'
import {mountView} from '../red-mount-views.js'
import {combatWeapon,magazine,reload,stock,selectGun,planShot,consumeShot,shotOutcome,rangesFor} from '../red-ammo.js'
import {shotResult,weaponControls,rollDamage} from '../red-ammo-views.js'

function buy(...keys){
  const h={...createRed(),money:200000}
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
  return h
}
const roundtrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
const mag=(h,key)=>magazine(h,combatWeapon(h,key))
const load=(h,key,round)=>assert.equal(reload(h,combatWeapon(h,key),round),'')
const install=(h,key,id)=>changeMount(h,{dataset:{value:key+':1'},closest:()=>({querySelector:()=>({value:id})})},kitItem)
const remove=(h,key,id)=>changeMount(h,{dataset:{value:key+':1:'+id}},kitItem)
function fire(h,key,...args){
  const shot=planShot(h,combatWeapon(h,key),...args)
  assert.equal(shot.error,undefined,key)
  consumeShot(h,shot)
  return shot
}

test('RED Toggle’s Temple has 72 named weapons with profiles, sources and printable loadouts',()=>{
  const rows=marketRows(false,'toggle','','interface')
  assert.equal(rows.length,72)
  assert.equal(marketRows(false,'toggle','','core').length,0)
  const all=rows.flatMap(row=>row.choices)
  const h=buy(...all.map(item=>item.key))
  const types=new Map()
  for(const {choices:[item]} of rows){
    const type=item.crossbow?'crossbow':item.model
    types.set(type,(types.get(type)||0)+1)
  }
  assert.equal(types.size,12)
  for(const count of types.values())assert.equal(count,6)
  for(const item of all){
    assert.ok(item.sources.interface>=163&&item.sources.interface<=174)
    assert.ok(!item.exotic&&item.mountSlots&&item.price&&item.skill&&rangesFor(item))
    const slot=item.key+':1'
    assert.deepEqual(h.mounts[slot],item.factory)
    assert.equal(mag(h,item.key).limit,item.factoryMag)
    const {used,limit,concealable}=mountOptions(h,item,slot)
    assert.equal(limit-used,item.freeSlots)
    assert.equal(concealable,item.factoryConcealable)
  }
  for(const print of [false,true]){
    const html=sheet(h,calculateRed(h),print)
    for(const row of rows)assert.ok(html.includes(row.name),row.name)
    assert.doesNotMatch(html,/undefined|NaN/)
    if(print)assert.doesNotMatch(html,/<input|<button|<textarea/)
  }
  assert.equal(items.get('markII').bonus,1)
  assert.equal(items.get('bulldog').price,1000)
  assert.equal(items.get('daiMagnum').price,50)
  assert.equal(mag(h,'kodiakHunter').limit,3)
  assert.equal(mag(h,'cybermag').limit,50)
  assert.equal(mag(h,'portaMorta').limit,6)
  assert.equal(items.get('snipeStarr').mountSlots,1)
  roundtrip(h)
})

test('RED replacing factory magazines changes capacity and concealment for the selected copy only',()=>{
  const h=buy('nomad357','nomad357','basic.medium','basic.medium','basic.medium','basic.medium')
  const gun=items.get('nomad357')
  assert.equal(gun.hands,1)
  assert.equal(gun.factoryConcealable,false)
  assert.equal(items.get('origami').hands,2)
  assert.equal(items.get('origami').factoryConcealable,true)
  assert.equal(items.get('hiddenCougar').factoryConcealable,true)
  assert.equal(items.get('happyDancer').factoryConcealable,false)
  load(h,gun.key,'basic.medium')
  assert.equal(mag(h,gun.key).qty,18)
  assert.match(remove(h,gun.key,'extended'),/разрядите/)
  load(h,gun.key,'')
  assert.equal(remove(h,gun.key,'extended'),'')
  assert.equal(mag(h,gun.key).limit,12)
  assert.match(mountView(h,gun,'nomad357:1'),/можно скрыть/)
  assert.match(mountView(h,gun,'nomad357:2',true),/ёмкость 18 · нельзя скрыть/)
  assert.equal(install(h,gun.key,'extended'),'')
  assert.equal(mag(h,gun.key).limit,18)
  roundtrip(h)
})

test('RED factory attachments transfer by type without creating extra copies or separate refunds',()=>{
  const h=buy('m95a4','ronin','hyperlight','sniper.normal')
  assert.equal(mag(h,'m95a4').limit,45)
  assert.equal(mag(h,'hyperlight').limit,35)
  assert.equal(fire(h,'m95a4','single',4).bonus,1)
  assert.ok(changePurchase(h,'drumMag.assault',-1))
  assert.equal(remove(h,'m95a4','drumMag'),'')
  assert.equal(mag(h,'m95a4').limit,25)
  assert.ok(install(h,'sniper.normal','drumMag'))
  assert.equal(install(h,'ronin','drumMag'),'')
  assert.equal(mag(h,'ronin').limit,45)
  assert.ok(install(h,'m95a4','drumMag'))
  const before=structuredClone(h)
  assert.match(changePurchase(h,'m95a4',-1),/комплектное/)
  assert.deepEqual(h,before)
  assert.throws(()=>readRed({...h,mounts:{...h.mounts,'m95a4:1':['scope','drumMag']}}),/приспособления/)
  roundtrip(h)
  assert.equal(changePurchase(h,'drumMag.assault',1),'')
  assert.equal(changePurchase(h,'m95a4',-1),'')
  assert.equal(h.mounts['m95a4:1'],undefined)
  assert.ok(changePurchase(h,'drumMag.assault',-1))
  roundtrip(h)
})

test('RED factory underbarrel weapons and new attachments follow the selected copy',()=>{
  const h=buy('binary','binary','smoke.grenade','mountaineer','origami','arbelest','deathstalker','p35Covert')
  assert.equal(remove(h,'binary','subLauncher'),'')
  assert.equal(combatWeapon(h,'binary:sub'),undefined)
  selectGun(h,items.get('binary'),2)
  load(h,'binary:sub','smoke.grenade')
  assert.match(changePurchase(h,'binary',-1),/разрядите/)
  load(h,'binary:sub','')
  assert.equal(changePurchase(h,'binary',-1),'')
  assert.equal(Object.hasOwn(h.ammo.mags,'binary:2:sub'),false)
  assert.equal(remove(h,'mountaineer','grappleMount'),'')
  assert.ok(install(h,'origami','grappleMount'))
  assert.equal(install(h,'arbelest','grappleMount'),'')
  assert.equal(combatWeapon(h,'deathstalker:hypoBayonet').skill,'Драка')
  assert.match(weaponControls(h,calculateRed(h),items.get('deathstalker'),1),/deathstalker:hypoBayonet/)
  assert.ok(!items.has('silencer.rocket')&&!items.has('silencer.bow')&&!items.has('silencer.launcher'))
  assert.deepEqual(h.mounts['p35Covert:1'],['silencer'])
  roundtrip(h)
})

test('RED prefilled firearms keep fixed ammo by copy and cannot become free ammunition or cash',()=>{
  const key='onlyChance.fire-shot',gun=items.get(key)
  const h=buy(key,key,'fire.shot','convenience.rubber','drumMag.shotgun')
  assert.equal(gun.price,50)
  assert.equal(items.get('convenience.rubber').price,20)
  assert.equal(items.has('onlyChance.rubber-shot'),false)
  assert.equal(mag(h,key).qty,4)
  assert.ok(install(h,key,'drumMag'))
  for(const round of ['','manual','fire.shot'])assert.ok(reload(h,gun,round))
  const shot=fire(h,key,'single',0)
  assert.equal(shot.dc,13)
  assert.equal(shotOutcome(shot,20).dice,3)
  assert.match(shotOutcome(shot,20).effect,/горит/)
  assert.equal(stock(h,'fire.shot').reserve,10)
  assert.deepEqual(h.ammo.spent,{})
  assert.equal(shotOutcome(fire(h,'convenience.rubber'),20).critical,false)
  selectGun(h,gun,2)
  assert.equal(mag(h,key).qty,4)
  assert.equal(writeOff(h,gun),false)
  for(let i=0;i<4;i++)fire(h,key)
  assert.match(planShot(h,gun).error,/пуст/)
  assert.equal(writeOff(h,gun),true)
  roundtrip(h)
  for(const bad of [null,{key:'fire.shot',qty:1},{key:'',qty:5}]){
    const file=structuredClone(h)
    file.ammo.mags[key+':1']=bad
    assert.throws(()=>readRed(file),/боеприпасы/)
  }
  const money=h.money
  assert.equal(changePurchase(h,key,-1),'')
  assert.equal(h.money,money)
  assert.equal(mag(h,key).qty,3)
  roundtrip(h)
})

test('RED ElectroMag uses one magnetic magazine for both damage modes',()=>{
  const h=buy('electroMag','electroMag','magnetic.fire','basic.shot','shotgun.normal')
  const gun=items.get('electroMag')
  assert.deepEqual(mag(h,gun.key).choices,['magnetic.fire'])
  assert.ok(reload(h,items.get('shotgun.normal'),'magnetic.fire'))
  assert.ok(reload(h,gun,'basic.shot'))
  assert.match(weaponControls(h,calculateRed(h),gun,2),/electroMag:pellets/)
  const shot=fire(h,'electroMag:pellets','single',0)
  assert.equal(shotOutcome(shot,21).dice,3)
  assert.match(shotResult(shot,21),/видимые цели/)
  assert.equal(mag(h,gun.key).qty,3)
  assert.equal(shotOutcome(fire(h,gun.key,'single',1),21).dice,5)
  assert.equal(mag(h,'electroMag:pellets').qty,2)
  assert.equal(stock(h,'magnetic.fire').spent,2)
  selectGun(h,gun,2)
  assert.equal(mag(h,'electroMag:pellets').qty,4)
  roundtrip(h)
})

test('RED poisons and biotoxins on arrows and grenades deal direct damage without critical injuries',()=>{
  const h=buy('origami','miniGrenade','poison.arrow','toxin.arrow','poison.grenade','toxin.grenade')
  for(const [key,caliber] of [['origami','arrow'],['miniGrenade','grenade']]){
    for(const [type,dice] of [['poison',2],['toxin',3]]){
      const round=type+'.'+caliber
      load(h,key,round)
      const shot=fire(h,key)
      const profile=shotOutcome(shot,20)
      assert.equal(profile.dice,dice)
      assert.equal(profile.direct,true)
      assert.equal(profile.critical,false)
      let html
      rollDamage(calculateRed(h),shot.weapon,{dataset:{round}},(_,groups,done)=>done(()=>6),(_,body)=>{html=body})
      assert.match(html,/напрямую по ПЗ/)
      assert.doesNotMatch(html,/Критическая травма|data-action="redTarot/)
    }
  }
})

test('RED Towa and Big Gulp support independent loads, Rodeo and Ronin have special damage',()=>{
  for(const [key,first,second] of [['bigGulp','rubber.veryHeavy','basic.veryHeavy'],
    ['typeG2','smoke.grenade','fire.grenade'],['typeR2','piercing.rocket','smart.rocket']]){
    const h=buy(key,first,second)
    load(h,key,'add:'+first)
    load(h,key,'add:'+second)
    load(h,key,'pick:'+first)
    assert.equal(fire(h,key).round.key,first)
    assert.equal(mag(h,key).key,second)
    roundtrip(h)
  }
  const h=buy('rodeo','hyperlight')
  assert.equal(shotOutcome(fire(h,'rodeo'),20).dice,3)
  assert.equal(shotOutcome(fire(h,'hyperlight'),20).dice,4)
  const shot=fire(h,'rodeo','auto',1)
  assert.equal(shotOutcome(shot,25).multiplier,2)
  assert.match(shotResult(shot,25),/×3/)
  assert.doesNotMatch(shotResult(shot,19),/data-multiplier="3"/)
  assert.equal(shotOutcome(fire(h,'hyperlight','auto',2),25).multiplier,4)
})
