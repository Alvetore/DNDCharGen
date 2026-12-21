import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed} from '../red.js'
import {readNative} from '../lss.js'
import {sheet} from '../red-views.js'
import {combatLoadout,loadout as gearView} from '../red-gear-views.js'
import {items} from '../red-market.js'
import {changePurchase,takeHit,repairArmor} from '../red-gear.js'
import {magazine,reload,stock,selectGun,planShot,consumeShot,recoverArrows,shotOutcome,damageProfile} from '../red-ammo.js'
import {shotResult,rollDamage} from '../red-ammo-views.js'

function loadout(...keys){
  const h=createRed()
  h.money=12000
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
  return h
}
const pistol=items.get('heavyPistol.normal'),rifle=items.get('assault.normal')
const fire=(h,weapon,...args)=>{
  const shot=planShot(h,weapon,...args)
  assert.equal(shot.error,undefined)
  consumeShot(h,shot)
  return shot
}

test('RED combat owns the only live weapon, ammunition and armor controls, including armed implants',()=>{
  const h=loadout(rifle.key,'basic.rifle','c9','knuckles.armR','lightJack.body','agent','spider','spiderPart.knuckles')
  const d=calculateRed(h),battle=combatLoadout(h,d),gear=gearView(h,d,false,'play')
  assert.match(battle,/data-red-weapon="assault.normal"/)
  assert.match(battle,/data-action="redAttack"[^>]+data-value="knuckles.armR"/)
  assert.match(battle,/data-action="redCharge"/)
  assert.match(battle,/data-action="redHealHit"[^>]*disabled/)
  const gun=battle.split('class="redMagazine"')[1].split('</details>')[1]
  assert.match(gun,/data-red-dodge[\s\S]+data-red-band[\s\S]+data-action="redFire"[^>]+aria-label="Выстрел"/)
  assert.match(battle,/Без СЛ и уклонения/)
  assert.match(battle,/Прицельный · Автоогонь · Подавляющий/)
  assert.match(gear,/Агент/)
  assert.match(gear,/Занято слотов · 1\/4/)
  assert.match(gear,/data-action="jump"[^>]*data-value="combat"/)
  assert.match(gear,/data-value="kit:body"[^>]+Лёгкий арморджек/)
  assert.match(gear,/data-value="kit:ammo"[^>]+Запас 11 · Базовые боеприпасы · Винтовка · Заряд C9/)
  assert.doesNotMatch(gear,/redAttack|redFire|redHit|redCharge|data-red-weapon|data-red-inventory="basic.rifle"/)
  const play=sheet(h,d)
  assert.equal(play.match(/data-action="redAttack"/g).length,2)
  assert.equal(play.match(/id="redHit"/g).length,1)
  const print=sheet(h,d,true)
  assert.match(print,/Штурмовая винтовка/)
  assert.doesNotMatch(print,/redAttack|redHit|redHealHit|redFireModes/)
})

test('RED combat shows current protection and the original value after wear, including skin and shield',()=>{
  const h=loadout('kevlar.body','subdermal','shield')
  takeHit(h,'body',14,'normal')
  takeHit(h,'shield',3,'normal')
  const battle=combatLoadout(h,calculateRed(h))
  assert.match(battle,/Тело <b>ОС 10 из 11<\/b>/)
  assert.match(battle,/Голова <b>ОС 11<\/b>/)
  assert.match(battle,/Щит <b>ПЗ 7 из 10<\/b>/)
  assert.match(battle,/Кевлар · Подкожная броня/)
  assert.doesNotMatch(battle,/data-action="redHealHit"[^>]*disabled/)
})

test('RED two guns share one reserve, never load the same bullets and refund only unspent packs',()=>{
  const h=loadout(pistol.key,pistol.key,'basic.heavy','basic.heavy','basic.medium')
  assert.deepEqual(magazine(h,pistol).choices,['basic.heavy'])
  assert.ok(reload(h,pistol,'basic.medium'))
  const before=structuredClone(h)
  assert.equal(planShot(h,pistol).mag.qty,8)
  assert.deepEqual(h,before)
  fire(h,pistol)
  selectGun(h,pistol,2)
  fire(h,pistol)
  assert.deepEqual(stock(h,'basic.heavy'),{total:20,spent:2,loaded:14,reserve:4})
  const loaded=structuredClone(h)
  assert.ok(changePurchase(h,'basic.heavy',-1))
  assert.deepEqual(h,loaded)
  assert.deepEqual(readNative(h),h)
  assert.match(sheet(h,calculateRed(h),true),/№2 · Магазин · 7 \/ 8/)
  assert.equal(changePurchase(h,pistol.key,-1),'')
  assert.equal(magazine(h,pistol).slot,pistol.key+':1')
  assert.equal(changePurchase(h,'basic.heavy',-1),'')
  assert.deepEqual(stock(h,'basic.heavy'),{total:10,spent:2,loaded:7,reserve:1})
  assert.equal(reload(h,pistol,''),'')
  assert.ok(changePurchase(h,'basic.heavy',-1))
  assert.ok(planShot(h,pistol).error)
  assert.deepEqual(readNative(h),h)
})

test('RED manual tracking works on old sheets, after returning the last pack and when explicitly selected',()=>{
  const old=loadout(pistol.key,'basic.medium')
  delete old.ammo
  const h=readNative(old)
  assert.equal(fire(h,pistol).mag.manual,true)
  assert.equal(changePurchase(h,'basic.heavy',1),'')
  assert.equal(reload(h,pistol,'basic.heavy'),'')
  assert.equal(reload(h,pistol,''),'')
  assert.equal(changePurchase(h,'basic.heavy',-1),'')
  assert.equal(fire(h,pistol).mag.manual,true)
  assert.equal(changePurchase(h,'basic.heavy',1),'')
  assert.equal(reload(h,pistol,'manual'),'')
  assert.equal(fire(h,pistol).mag.manual,true)
  assert.deepEqual(h.ammo.spent,{})
  assert.equal(stock(h,'basic.heavy').reserve,10)
  assert.deepEqual(readNative(h),h)
})

test('RED autofire and suppression consume ten from the current magazine and require valid ranges',()=>{
  const h=loadout(rifle.key,'basic.rifle','basic.rifle','basic.rifle')
  assert.equal(planShot(h,rifle,'single',2).dc,15)
  for(const band of [undefined,-1,1.5,5,'1'])assert.ok(planShot(h,rifle,'auto',band).error)
  const shot=fire(h,rifle,'auto',2)
  assert.equal(shot.skill,'Автоогонь')
  assert.equal(shot.dc,17)
  assert.equal(shotOutcome(shot,17).dice,0)
  assert.equal(shotOutcome(shot,19).multiplier,2)
  assert.equal(shotOutcome(shot,30).multiplier,4)
  assert.equal(shotOutcome(shot,30).dice,2)
  const opposed=planShot(h,rifle,'auto',2,20)
  assert.equal(shotOutcome(opposed,21).multiplier,1)
  assert.equal(shotOutcome(opposed,20).dice,0)
  assert.ok(planShot(h,rifle,'auto',2,20.5).error)
  assert.equal(shotOutcome(fire(h,rifle,'suppress'),40).dice,0)
  assert.equal(magazine(h,rifle).qty,5)
  for(const mode of ['auto','suppress'])assert.ok(planShot(h,rifle,mode,1).error)
  assert.equal(reload(h,rifle,'basic.rifle'),'')
  assert.equal(magazine(h,rifle).qty,10)
  fire(h,rifle,'auto',1)
  assert.ok(planShot(h,rifle).error)
  assert.equal(stock(h,'basic.rifle').spent,30)
  const smg=items.get('heavySmg.normal')
  assert.equal(shotOutcome(fire(loadout(smg.key,'basic.heavy'),smg,'auto',2),27).multiplier,3)
})

test('RED replacing a shotgun slug with shot returns shells and limits range and damage',()=>{
  const gun=items.get('shotgun.normal')
  const h=loadout(gun.key,'basic.slug','fire.shot','basic.arrow')
  assert.equal(shotOutcome(fire(h,gun,'single',4),31).dice,5)
  assert.equal(reload(h,gun,'fire.shot'),'')
  assert.equal(stock(h,'basic.slug').reserve,9)
  assert.ok(planShot(h,gun,'auto',0).error)
  assert.ok(planShot(h,gun,'single',1).error)
  assert.ok(planShot(h,gun,'single',0,4).error)
  const shot=fire(h,gun,'single',0)
  assert.equal(shot.dc,13)
  assert.equal(shotOutcome(shot,14).dice,3)
  assert.match(shotResult(shot,14),/горит/)
  assert.equal(reload(h,gun,'basic.slug'),'')
  assert.equal(stock(h,'fire.shot').reserve,9)
  assert.deepEqual(readNative(h),h)
})

test('RED arrows draw from the quiver, only basic arrows can be recovered',()=>{
  const bow=items.get('bow.normal'),h=loadout(bow.key,'basic.arrow','poison.arrow')
  fire(h,bow)
  assert.equal(magazine(h,bow).qty,9)
  assert.equal(reload(h,bow,'poison.arrow'),'')
  const shot=fire(h,bow)
  assert.equal(shotOutcome(shot,15).dice,2)
  assert.equal(shotOutcome(shot,15).direct,true)
  recoverArrows(h)
  assert.equal(stock(h,'basic.arrow').reserve,10)
  assert.equal(stock(h,'poison.arrow').reserve,9)
  assert.equal(changePurchase(h,'basic.arrow',-1),'')
  assert.deepEqual(readNative(h),h)
})

test('RED smart rounds require targeting, use one shot and resolve their retry before a rocket scatters',()=>{
  const rocket=items.get('rocket.normal'),h=loadout(rocket.key,'smart.rocket','eye.eyeL')
  assert.match(planShot(h,rocket).error,/прицельный модуль/)
  assert.equal(changePurchase(h,'target.eyeL',1),'')
  const shot=fire(h,rocket,'single',0)
  assert.equal(shot.dc,17)
  assert.equal(shotOutcome(shot,12).scatter,true)
  assert.equal(shotOutcome(shot,13).retry,true)
  assert.equal(shotOutcome(shot,16).dice,0)
  assert.doesNotMatch(shotResult(shot,16),/redDamage|точку взрыва/)
  assert.match(shotResult(shot,16),/redSmart/)
  const retry={...shot,mode:'retry'}
  assert.equal(shotOutcome(retry,17).retry,false)
  assert.equal(shotOutcome(retry,17).scatter,true)
  assert.equal(shotOutcome(retry,18).dice,8)
  assert.equal(stock(h,'smart.rocket').spent,1)
  assert.ok(planShot(h,rocket).error)
  assert.equal(damageProfile(rocket,items.get('emp.grenade')).dice,0)
})

test('RED a pair of sixes offers injury for a target without changing the user or spending ammunition',()=>{
  const h=loadout(pistol.key,'basic.heavy','rubber.heavy'),d=calculateRed(h)
  const before=structuredClone(h)
  const damage=round=>{
    let html
    rollDamage(d,pistol,{dataset:{round}},(title,groups,cb)=>cb(()=>6),(title,body)=>{html=body})
    return html
  }
  assert.match(damage('basic.heavy'),/target:head/)
  assert.doesNotMatch(damage('rubber.heavy'),/target:head/)
  assert.deepEqual(h,before)
})

test('RED import rejects impossible quantities, duplicate allocations, bad calibers and unknown guns',()=>{
  const h=loadout(pistol.key,pistol.key,'basic.heavy','basic.medium')
  const bad=[
    {mags:{'heavyPistol.normal:1':{key:'basic.medium',qty:1}}},
    {mags:{'heavyPistol.normal:1':{key:'basic.heavy',qty:9}}},
    {mags:{'heavyPistol.normal:01':null}},
    {mags:{'heavyPistol.normal:1':{key:'',qty:1}}},
    {mags:{'heavyPistol.normal:1':{key:'basic.heavy',qty:6},'heavyPistol.normal:2':{key:'basic.heavy',qty:5}}},
    {mags:{'heavyPistol.normal:1':{key:'basic.heavy',qty:5}},spent:{'basic.heavy':6}},
    {mags:{'assault.normal:1':null}},{active:{[pistol.key]:3}},{active:{constructor:1}},
    {spent:{'basic.medium':0.5}},{spent:{'basic.medium':-1}},{spent:{'basic.rifle':2}},{spent:[]}
  ]
  for(const patch of bad)assert.throws(()=>readNative({...h,ammo:{...h.ammo,...patch}}),/боеприпасы/)
})

test('RED Bodyweight covers both zones for one price and repairs them together, preserving legacy purchases',()=>{
  const h=loadout('bodyweight')
  assert.equal(h.money,11000)
  assert.ok(changePurchase(h,'lightJack.head',1))
  takeHit(h,'head',14,'piercing')
  takeHit(h,'body',12,'normal')
  assert.deepEqual(calculateRed(h).gear.sp,{body:10,head:9,shield:0})
  repairArmor(h,'body')
  assert.deepEqual(calculateRed(h).gear.sp,{body:11,head:10,shield:0})
  assert.deepEqual(readNative(h),h)
  const legacy=readNative({...h,kit:{'bodyweight.head':1}})
  assert.deepEqual(legacy,h)
  const mixed=readNative({...h,kit:{'bodyweight.head':1,'lightJack.body':1}})
  assert.equal(mixed.kit['bodyweight.head'],1)
  assert.equal(changePurchase(mixed,'lightJack.body',-1),'')
  assert.equal(mixed.money,h.money+100)
  assert.deepEqual(mixed.kit,{bodyweight:1})
  assert.deepEqual(mixed.wear,h.wear)
})
