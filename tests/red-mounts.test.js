import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,readRed} from '../red.js'
import {items,kitItem,market} from '../red-market.js'
import {changePurchase} from '../red-gear.js'
import {capacity,changeMount,hasMount,readMounts} from '../red-mounts.js'
import {mountView} from '../red-mount-views.js'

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
