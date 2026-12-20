import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,readRed} from '../red.js'
import {items,kitItem,market} from '../red-market.js'
import {changePurchase} from '../red-gear.js'
import {capacity,changeMount,compatibleMounts,hasMount,mountOptions,readMounts} from '../red-mounts.js'
import {mountView} from '../red-mount-views.js'
import {reload} from '../red-ammo.js'
import {buyGun} from '../red-gun.js'
import {startMission,missionPurchase} from '../red-missions.js'

const gun=items.get('assault.normal'),slot=gun.key+':1'
function buy(...keys){
  const h=createRed()
  h.money=15000
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
  return h
}
const install=(h,id,copy=slot)=>changeMount(h,{
  dataset:{value:copy},closest:()=>({querySelector:()=>({value:id})})
},kitItem)
const remove=(h,id,copy=slot)=>changeMount(h,{dataset:{value:copy+':'+id}},kitItem)

test('RED every catalog mount variant agrees with actual installation on its standard weapon',()=>{
  assert.deepEqual(compatibleMounts(buy('agent','scope.assault','blade.normal')),new Set())
  for(const item of items.values())if(item.mount){
    const type=item.mountType||item.key.split('.')[1],key=type+'.normal',h=buy(key)
    const matches=compatibleMounts(h)
    assert.equal(changePurchase(h,item.key,1),'')
    const error=install(h,item.mountId||item.id,key+':1')
    assert.equal(matches.has(item.key),!error,item.key+' · '+error)
  }
})

test('RED shop checks each copy and keeps slotless modifications distinct from space and stock',()=>{
  const h=buy(gun.key,'smartLink.assault','scope.assault','rangeMod.assault-carbine','smartRebuild.assault')
  const fresh=compatibleMounts(h)
  assert.ok(fresh.has('smartRebuild.assault')&&!fresh.has('scope.sniper'))
  for(const id of ['smartLink','scope','range-carbine'])assert.equal(install(h,id),'')
  const before=structuredClone(h)
  assert.deepEqual(compatibleMounts(h),new Set(['ammoModule.assault']))
  assert.deepEqual(h,before)
  assert.equal(changePurchase(h,'smartRebuild.assault',-1),'')
  assert.equal(changePurchase(h,gun.key,1),'')
  assert.deepEqual(compatibleMounts(h),fresh)
  const smg=buy('heavySmg.normal','smgCycle.heavySmg-smg')
  assert.ok(compatibleMounts(smg).has('smgCycle.heavySmg-autoPistol'))
  assert.equal(install(smg,'cycle-smg','heavySmg.normal:1'),'')
  assert.ok(!compatibleMounts(smg).has('smgCycle.heavySmg-autoPistol'))
})

test('RED exotic rail, factory rebuild, fixed magazine and arm launcher respect their own profiles',()=>{
  const h=buy('hellbringer','opticRail.veryHeavyPistol','scope.veryHeavyPistol')
  assert.ok(compatibleMounts(h).has('opticRail.veryHeavyPistol'))
  assert.ok(!compatibleMounts(h).has('scope.veryHeavyPistol'))
  assert.equal(install(h,'opticRail','hellbringer:1'),'')
  assert.ok(compatibleMounts(h).has('scope.veryHeavyPistol'))
  assert.ok(!compatibleMounts(h).has('smartRebuild.veryHeavyPistol'))
  assert.equal(install(h,'scope','hellbringer:1'),'')
  assert.ok(!compatibleMounts(h).has('nightSight.veryHeavyPistol'))
  const unity=buy('unity')
  assert.ok(!compatibleMounts(unity).has('smartRebuild.heavyPistol'))
  assert.equal(remove(unity,'powerRebuild','unity:1'),'')
  assert.ok(compatibleMounts(unity).has('smartRebuild.heavyPistol'))
  assert.ok(!compatibleMounts(buy('ocelot')).has('extended.shotgun'))
  assert.deepEqual(compatibleMounts(buy('arm.armL','projectileSystem.armL')),new Set(['smartRebuild.launcher']))
})

test('RED shopping honors the individual bow, mission loan and loaded magazine restrictions',()=>{
  const h=buy()
  const draft={maker:21,type:'bow',grade:'normal',mod:'scope',pattern:0,name:'MK-12'}
  assert.equal(buyGun(h,draft),'')
  assert.ok(!compatibleMounts(h).has('grappleMount.bow'))
  assert.equal(buyGun(h,{...draft,type:'crossbow'}),'')
  assert.ok(compatibleMounts(h).has('grappleMount.bow'))
  assert.equal(startMission(h,{title:'Контракт',tier:'easy',away:false,budget:2000,pay:2000}),'')
  assert.equal(missionPurchase(h,'sniper.normal',1),'')
  assert.ok(compatibleMounts(h).has('scope.sniper'))
  assert.ok(!compatibleMounts(h).has('sniperCaliber.sniper'))
  const mg=buy('victoria','extended.assault',...Array(4).fill('basic.rifle'))
  const weapon=items.get('victoria')
  assert.equal(reload(mg,weapon,'basic.rifle'),'')
  assert.ok(compatibleMounts(mg).has('drumMag.assault'))
  assert.ok(!compatibleMounts(mg).has('extended.assault'))
  assert.match(mountOptions(mg,weapon,'victoria:1').choices.find(p=>p.id==='extended').blocked,/разрядите/)
  assert.equal(reload(mg,weapon,''),'')
  assert.ok(compatibleMounts(mg).has('extended.assault'))
})

test('RED all twelve attachments have type-specific variants, prices and magazine capacities',()=>{
  const rows=market.filter(row=>row.section==='mount'&&!row.choices[0].sources?.edge)
  assert.equal(rows.length,12)
  for(const {choices} of rows)for(const item of choices){
    const type=item.key.split('.')[1],weapon=items.get(type+'.normal')
    assert.ok(weapon.skill&&weapon.caliber&&!weapon.exotic)
    assert.equal(item.label.startsWith(weapon.name),true)
    assert.equal(item.price,['bayonet','shockBayonet','scope','extended','hypoBayonet','grappleMount','silencer'].includes(item.id)?100:500)
    const h=buy(weapon.key,item.key)
    assert.equal(install(h,item.id,weapon.key+':1'),'')
    assert.deepEqual(readRed(h),h)
  }
  assert.ok(items.has('scope.bow'))
  assert.ok(!items.has('extended.bow')&&!items.has('subShotgun.smg')&&!items.has('bayonet.launcher'))
  const sizes={pistol:[18,36],heavyPistol:[14,28],veryHeavyPistol:[14,28],smg:[40,50],heavySmg:[50,60],
    shotgun:[8,16],assault:[35,45],sniper:[8,12],launcher:[4,6],rocket:[2,3]}
  for(const [type,expected] of Object.entries(sizes)){
    const weapon=items.get(type+'.high'),copy=weapon.key+':1'
    assert.deepEqual(['extended','drumMag'].map(id=>capacity(weapon,{[copy]:[id]},copy)),expected)
  }
})

test('RED mount stock is shared across qualities but not between weapon types',()=>{
  const h=buy(gun.key,gun.key,'assault.low','sniper.normal','smartLink.assault','scope.assault','extended.assault')
  assert.equal(install(h,'scope'),'')
  assert.equal(install(h,'smartLink'),'')
  const before=structuredClone(h)
  assert.ok(install(h,'scope'))
  assert.ok(install(h,'extended'))
  assert.ok(install(h,'scope','assault.low:1'))
  assert.ok(install(h,'extended','sniper.normal:1'))
  assert.ok(changePurchase(h,'smartLink.assault',-1))
  assert.deepEqual(h,before)
  assert.equal(changePurchase(h,gun.key,-1),'')
  assert.ok(changePurchase(h,gun.key,-1))
  assert.equal(remove(h,'scope'),'')
  assert.equal(install(h,'scope','assault.low:1'),'')
  assert.ok(hasMount(h.mounts,'assault.low:1','scope'))
  assert.equal(changePurchase(h,'scope.assault',1),'')
  assert.equal(changePurchase(h,'scope.assault',-1),'')
  assert.ok(changePurchase(h,'scope.assault',-1))
  assert.deepEqual(readRed(h),h)
})

test('RED dismounting a magazine or underbarrel weapon cannot discard ammunition',()=>{
  const h=buy(gun.key,'drumMag.assault','extended.assault','subLauncher.assault','subShotgun.assault')
  assert.equal(install(h,'drumMag'),'')
  assert.ok(install(h,'extended'))
  assert.equal(install(h,'subLauncher'),'')
  assert.equal(capacity(gun,h.mounts,slot),45)
  const mags=h.ammo.mags
  mags[slot]={key:'basic.rifle',qty:26}
  mags[slot+':sub']={key:'smoke.grenade',qty:1}
  const before=structuredClone(h)
  assert.match(remove(h,'drumMag'),/разрядите/)
  assert.match(remove(h,'subLauncher'),/разрядите/)
  assert.deepEqual(h,before)
  mags[slot].qty=25
  assert.equal(remove(h,'drumMag'),'')
  assert.equal(capacity(gun,h.mounts,slot),25)
  assert.equal(mags[slot].qty,25)
  mags[slot+':sub'].qty=0
  assert.equal(remove(h,'subLauncher'),'')
  assert.deepEqual(h.mounts,{})
  assert.equal(Object.hasOwn(mags,slot+':sub'),false)
  assert.equal(install(h,'subShotgun'),'')
})

test('RED mount imports reject malformed copies, incompatible upgrades and oversubscribed stock',()=>{
  const h=buy(gun.key,gun.key,'smartLink.assault','extended.assault','drumMag.assault','subLauncher.assault')
  assert.deepEqual(readMounts(undefined,h.kit),{})
  for(const mounts of [null,[],{[slot]:{}},{[slot]:[]},{[slot]:[null]},{[slot]:['__proto__']},
    {[slot]:['scope']},{[slot]:['smartLink','subLauncher']},{[slot]:['drumMag','extended']},
    {[slot]:['extended','extended']},{[slot]:['extended'],'assault.normal:2':['extended']},
    ...['assault.normal:0','assault.normal:01','assault.normal:3','assault.normal:1:sub',
      'assault.high:1','sniper.normal:1','constructor'].map(key=>({[key]:['extended']}))]){
    assert.throws(()=>readRed({...h,mounts}),/приспособления/)
  }
  assert.throws(()=>readMounts({'bow.normal:1':['extended']},{'bow.normal':1,'extended.bow':1}))
})

test('RED attachment controls use the selected copy and print its fitted hardware only',()=>{
  const h=buy(gun.key,gun.key,'extended.assault','scope.assault')
  assert.equal(install(h,'extended'),'')
  const view=mountView(h,gun,slot,false)
  assert.match(view,/Приспособления · 1\/3/)
  assert.match(view,/value="scope"/)
  assert.match(view,/data-value="assault.normal:1:extended"/)
  const print=mountView(h,gun,slot,true)
  assert.match(print,/№1 · Расширенный магазин · ёмкость 35/)
  assert.doesNotMatch(print,/прицел|<button|<select|undefined/)
  assert.equal(mountView(h,gun,gun.key+':2',true),'')
})
