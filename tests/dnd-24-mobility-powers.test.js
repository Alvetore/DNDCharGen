import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {calculate,changeMagicItem,createHero,readHero,rest} from '../rules.js'
import {tickEffects} from '../dnd-effects.js'
import {prepareItemEffect} from '../dnd-gear-casting.js'
import {magicReaderTools,sheet} from '../views.js'
import {toLss,fromLss} from '../lss.js'

const items=new Map([...book.values()].filter(e=>e.magicItem).map(e=>[e.en,e]))
const hero=(en,props={})=>{
  const entry=items.get(en)
  return readHero({...createHero(),race:3,bg:11,level:13,subclass:0,job:classes.findIndex(c=>c.id==='wizard'),
    armor:'none',shield:'no',wow:!!entry.wow,wowRace:false,wowJob:false,magicItems:[{key:entry.key,equipped:true,...props}],
    attunements:entry.attune?[{name:entry.name,checked:true}]:[]})
}
const reload=h=>readHero(JSON.parse(JSON.stringify(h)))
const prepare=(h,load)=>prepareItemEffect(h,h.magicItems[0].key,false,load)
const stop=h=>prepareItemEffect(h,h.magicItems[0].key,true).apply(()=>assert.fail('unexpected roll'))
const view=h=>magicReaderTools(book.get(h.magicItems[0].key),false,calculate(h))
const ride=h=>calculate(h).magicGear.items[0].activation.ride

test('flight and the subsequent 1d12 hours are distinct even when rest spans both timers',()=>{
  for(const name of ['Wings of Flying','Experimental Goblin Jetpack']){
    const h=hero(name)
    assert.equal(calculate(h).flight,undefined)
    const plan=prepare(h),stale=prepare(h)
    assert.deepEqual(plan.dice,[{count:1,sides:12}])
    assert.ok(plan.apply(n=>{assert.equal(n,12);return 8}))
    assert.equal(stale.apply(()=>3),undefined)
    assert.equal(calculate(h).flight,60)
    assert.equal(h.magicItems[0].cooldown,4800)
    assert.equal(h.magicItems[0].effectRounds,600)
    tickEffects(h,300)
    const back=reload(h)
    assert.equal(back.magicItems[0].cooldown,4800)
    rest(back,calculate(back),true)
    assert.equal(calculate(back).flight,undefined)
    assert.equal(back.magicItems[0].cooldown,300)
    assert.equal(prepare(back),undefined)
    assert.match(view(back),/До повторного полёта · 300 р\./)
    assert.match(sheet(back,calculate(back)),/data-action="tickHour"/)
    tickEffects(back,299)
    assert.equal(prepare(back),undefined)
    tickEffects(back)
    assert.ok(prepare(back))
  }
})

test('ending flight early, removing the cloak or losing attunement starts the full delay',()=>{
  for(const action of ['stop','equip','attune']){
    const h=hero('Wings of Flying'),key=h.magicItems[0].key
    assert.ok(prepare(h).apply(()=>2))
    tickEffects(h,15)
    if(action==='stop')assert.ok(stop(h))
    else assert.ok(changeMagicItem(h,key,action))
    assert.equal(calculate(h).flight,undefined)
    assert.match(view(h),/До повторного полёта · 2 ч\./)
    if(action!=='stop')assert.ok(changeMagicItem(h,key,action))
    assert.equal(prepare(h),undefined)
    rest(h,calculate(h),false)
    assert.equal(h.magicItems[0].cooldown,600)
    rest(h,calculate(h),false)
    assert.ok(prepare(h))
  }
})

test('a bad roll cannot grant flight and invalid or forged timers are normalized',()=>{
  const h=hero('Wings of Flying')
  for(const face of [-1,0,13,NaN,1.1,'6']){
    assert.equal(prepare(h).apply(()=>face),undefined)
    assert.equal(h.magicItems[0].effectRounds,undefined)
    assert.equal(h.magicItems[0].cooldown,undefined)
  }
  assert.equal(hero('Wings of Flying',{effectRounds:30}).magicItems[0].effectRounds,undefined)
  assert.equal(hero('Wings of Flying',{cooldown:999999}).magicItems[0].cooldown,7200)
  assert.equal(hero('Cloak of the Bat',{cooldown:100}).magicItems[0].cooldown,undefined)
})

test('gripping the bat cloak grants 40 feet, with movement effects and no additional speed stacking',()=>{
  const h=hero('Cloak of the Bat')
  assert.equal(calculate(h).flight,undefined)
  assert.ok(prepare(h).apply())
  assert.equal(calculate(h).flight,40)
  const key=items.get('Winged Boots').key
  for(const action of ['take','equip','attune'])assert.ok(changeMagicItem(h,key,action))
  assert.ok(prepareItemEffect(h,key).apply())
  h.effects.haste=1
  h.exhaustion=1
  assert.equal(calculate(h).flight,70)
  h.conditions.push('grappled')
  assert.equal(calculate(h).flight,0)
  h.conditions=[]
  assert.ok(stop(h))
  assert.equal(calculate(h).flight,50)
})

test('mobility wonder raises low speed for 24 hours and applies restrictions afterwards',()=>{
  const h=hero('Mechanical Mobility Wonder')
  h.armor='Латный доспех'
  assert.equal(calculate(h).speed,20)
  assert.ok(prepare(h).apply())
  assert.equal(calculate(h).speed,30)
  h.exhaustion=1
  assert.equal(calculate(h).speed,25)
  h.exhaustion=0
  rest(h,calculate(h),true)
  tickEffects(h,9599)
  assert.equal(reload(h).magicItems[0].effectRounds,1)
  tickEffects(h)
  assert.equal(calculate(h).speed,20)
  h.race=8
  h.armor='none'
  assert.ok(prepare(h).apply())
  assert.equal(calculate(h).speed,35)
})

test('vehicle load includes passengers and affects only the vehicle up to double capacity',()=>{
  for(const [size,capacity,normal,loaded] of [[undefined,200,50,30],['3×5',200,80,40],['4×6',400,60,30],
    ['5×7',600,40,20],['6×9',800,30,15]]){
    const h=hero(size?'Carpet of Flying':'Broom of Flying')
    assert.match(view(h),/data-ride-weight/)
    if(size)assert.match(view(h),/data-ride-size/)
    for(const weight of [undefined,NaN,-1,'150',Infinity,capacity*2+0.5])
      assert.equal(prepare(h,{size,weight}),undefined)
    if(size)assert.equal(prepare(h,{size:'other',weight:10}),undefined)
    for(const [weight,speed] of [[capacity,normal],[capacity+0.25,loaded],[capacity*2,loaded]]){
      assert.ok(prepare(h,{size,weight}).apply())
      assert.equal(calculate(h).flight,undefined)
      assert.equal(calculate(h).speed,30)
      assert.equal(ride(h).flight,speed)
      h.magicItems[0].ride.flight=9999
      const back=reload(h)
      assert.equal(ride(back).flight,speed)
      assert.ok(sheet(back,calculate(back)).includes('полёт транспорта '+speed+' фт.'))
      assert.ok(stop(h))
      assert.equal(ride(h),undefined)
    }
  }
  const forged=hero('Carpet of Flying',{effectRounds:true,ride:{size:'4×6',weight:801,flight:99}})
  assert.equal(ride(forged),undefined)
  assert.equal(forged.magicItems[0].effectRounds,undefined)
})

test('gyrocopter is a vehicle, lasts eight hours and cannot start above 2,000 pounds',()=>{
  const h=hero('Mechanical Gyrocopter Wonder')
  assert.equal(prepare(h,{weight:2001}),undefined)
  assert.ok(prepare(h,{weight:2000}).apply())
  assert.equal(ride(h).flight,20)
  assert.equal(calculate(h).flight,undefined)
  tickEffects(h,4799)
  const back=reload(h)
  assert.equal(ride(back).flight,20)
  tickEffects(back)
  assert.equal(ride(back),undefined)
  assert.equal(back.magicItems[0].ride,undefined)
})

test('LSS with the embedded Forge sheet retains transport load, flight and cooldown',()=>{
  for(const name of ['Wings of Flying','Experimental Goblin Jetpack','Mechanical Mobility Wonder',
    'Cloak of the Bat','Carpet of Flying','Broom of Flying','Mechanical Gyrocopter Wonder']){
    const h=hero(name)
    assert.ok(prepare(h,{size:'4×6',weight:201}).apply(()=>7))
    tickEffects(h,100)
    const back=fromLss(JSON.parse(JSON.stringify(toLss(h)))).hero
    assert.deepEqual(back.magicItems,h.magicItems,name)
    assert.equal(calculate(back).flight,calculate(h).flight,name)
    assert.equal(calculate(back).speed,calculate(h).speed,name)
  }
})
