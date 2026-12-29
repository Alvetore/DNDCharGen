import assert from 'node:assert/strict'
import test from 'node:test'
import {classes} from '../catalog.js'
import {book} from '../book.js'
import {createHero,readHero,calculate,changeMagicItem,rest} from '../rules.js'
import {tickEffects} from '../dnd-effects.js'
import {prepareItemEffect} from '../dnd-gear-casting.js'
import {magicReaderTools,sheet} from '../views.js'
import {toLss,fromLss} from '../lss.js'

const candle='items/15872-candle-of-the-deep',globe='items/15911-driftglobe'
const lantern='items/15976-lantern-of-revealing',bottle='items/15929-eversmoking-bottle'
const hero=(key,data={},extra={})=>readHero({...createHero(),race:3,bg:11,level:14,job:classes.findIndex(c=>c.id==='artificer'),
  magicItems:[{key,equipped:true,...data}],...extra})
const reload=h=>readHero(JSON.parse(JSON.stringify(h)))
const prepare=(h,mode,id=h.magicItems[0].key)=>prepareItemEffect(h,id,mode==='stop',mode&&mode!=='stop'?{mode}:undefined)
const use=(...args)=>{
  const plan=prepare(...args)
  assert.ok(plan?.apply(()=>assert.fail('unexpected roll')))
  assert.equal(plan.apply(),undefined)
}
const active=h=>calculate(h).magicGear.items[0].activation
const view=h=>magicReaderTools(book.get(h.magicItems[0].key),false,calculate(h))
const play=h=>sheet(h,calculate(h))

test('a candle and a lantern preserve unused burn time when put away or extinguished',()=>{
  for(const [key,duration] of [[candle,600],[lantern,3600]]){
    let h=hero(key)
    use(h)
    tickEffects(h,100)
    use(h,'stop')
    tickEffects(h,600)
    assert.equal(active(h).remaining,duration-100)
    h=reload(h)
    use(h)
    tickEffects(h,17)
    assert.ok(changeMagicItem(h,key,'equip'))
    assert.equal(active(h).left,undefined)
    assert.equal(active(h).remaining,duration-117)
    assert.equal(prepare(h),undefined)
    assert.ok(changeMagicItem(h,key,'equip'))
    use(h)
    tickEffects(h,duration-117)
    assert.equal(active(h).left,undefined)
    assert.equal(active(h).remaining,duration)
    assert.doesNotMatch(view(h),/Зажечь снова/)
  }
})

test('the hood toggles revealing light without changing oil or applying global vision',()=>{
  let h=hero(lantern)
  assert.equal(prepare(h,'hood'),undefined)
  use(h)
  assert.match(play(h),/обнаружение 30 фт/)
  tickEffects(h,599)
  const duplicate=prepare(h,'hood')
  use(h,'hood')
  assert.equal(duplicate.apply(),undefined)
  h=reload(h)
  assert.equal(active(h).left,3001)
  assert.match(view(h),/Поднять колпак/)
  assert.match(play(h),/тусклый свет 5 фт.*без обнаружения/)
  assert.ok(!calculate(h).truesight)
  use(h,'unhood')
  assert.equal(active(h).left,3001)
  assert.equal(prepare(h,'daylight'),undefined)
})

test('Driftglobe has independent light commands, one daylight per dawn and no flight for the holder',()=>{
  let h=hero(globe)
  assert.equal(prepare(h,'float'),undefined)
  use(h)
  tickEffects(h,25)
  use(h,'float')
  assert.equal(active(h).left,575)
  assert.match(active(h).status,/20 \+ 20.*парит/)
  assert.ok(!calculate(h).flight)
  const old=prepare(h,'daylight')
  use(h,'daylight')
  assert.equal(old.apply(),undefined)
  assert.equal(active(h).left,600)
  assert.equal(prepare(h,'daylight'),undefined)
  h=reload(h)
  assert.match(active(h).status,/солнечный свет 60 \+ 60.*парит/)
  assert.deepEqual(fromLss(toLss(h)).hero.magicItems,h.magicItems)
  assert.deepEqual(fromLss({...toLss(h),forge24:undefined}).hero.magicItems[0].usedPowers,['daylight'])
  use(h,'catch')
  use(h,'light')
  assert.doesNotMatch(active(h).status,/парит|солнечный/)
  use(h,'stop')
  rest(h,calculate(h),true)
  assert.equal(prepare(h,'daylight'),undefined)
  use(h)
  assert.match(active(h).status,/20 \+ 20/)
  assert.ok(changeMagicItem(h,globe,'resetPowers','dawn'))
  use(h,'daylight')
  tickEffects(h,600)
  assert.equal(active(h).left,undefined)
  assert.equal(prepare(h,'daylight'),undefined)
})

test('a replica and the original have independent daylight uses and timers',()=>{
  const h=hero(globe,{equipped:false},{replicas:{plans:[globe],items:[{key:globe,copy:1,equipped:true}]}})
  use(h,'daylight','replica-1')
  assert.ok(changeMagicItem(h,'replica-1','equip'))
  assert.ok(changeMagicItem(h,globe,'equip'))
  assert.equal(h.magicItems[0].usedPowers,undefined)
  use(h,'daylight')
  tickEffects(h,10)
  const back=reload(h)
  assert.equal(active(back).left,590)
  assert.equal(back.replicas.items[0].effectRounds,undefined)
  assert.deepEqual(back.replicas.items[0].usedPowers,['daylight'])
})

test('smoke grows by complete minutes, stays at closure radius even after reopening, and disperses',()=>{
  let h=hero(bottle)
  assert.doesNotMatch(play(h),/data-action="tickMinute"/)
  use(h)
  tickEffects(h,9)
  assert.match(active(h).status,/60 фт/)
  assert.match(play(h),/data-action="tickMinute"/)
  h=reload(h)
  tickEffects(h,1)
  assert.match(active(h).status,/70 фт/)
  tickEffects(h,800)
  assert.match(active(h).status,/120 фт/)
  use(h,'stop')
  assert.deepEqual(active(h).clouds,[{radius:120,left:100}])
  use(h)
  tickEffects(h,23)
  assert.ok(changeMagicItem(h,bottle,'equip'))
  h=reload(h)
  assert.deepEqual(active(h).clouds,[{radius:120,left:77},{radius:80,left:100}])
  assert.match(play(h),/Дым на месте.*120 фт.*80 фт/)
  tickEffects(h,77)
  assert.deepEqual(active(h).clouds,[{radius:80,left:23}])
  tickEffects(h,23)
  assert.equal(active(h).clouds,undefined)
  assert.doesNotMatch(play(h),/Дым на месте|data-action="tickMinute"/)
})

test('strong wind caps stationary smoke at one minute without extending an older cloud',()=>{
  const h=hero(bottle)
  use(h)
  tickEffects(h,34)
  use(h,'stop')
  tickEffects(h,95)
  assert.equal(prepare(h,'wind'),undefined)
  use(h)
  use(h,'wind')
  assert.deepEqual(active(h).clouds,[{radius:90,left:5},{radius:60,left:10}])
  use(h)
  use(h,'wind')
  assert.equal(active(h).clouds.length,2)
  tickEffects(h,10)
  assert.equal(active(h).clouds,undefined)
})

test('malformed data cannot turn other items into a light source or extend cloud durations',()=>{
  const data={effectRounds:true,hooded:true,daylight:true,floating:true,smokeAge:9876,clouds:[null,{},'bad',{left:500,radius:100},{left:60,radius:27}],fuelLeft:9999}
  const h=hero(bottle,data)
  assert.deepEqual(h.magicItems,[{key:bottle,equipped:true,effectRounds:true,smokeAge:60}])
  assert.deepEqual(hero(candle,data).magicItems,[{key:candle,equipped:true,fuelLeft:600}])
  assert.deepEqual(hero(globe,data).magicItems,[{key:globe,equipped:true}])
  assert.equal(prepare(h,'__proto__'),undefined)
  assert.equal(prepare(h,'hood'),undefined)
})
