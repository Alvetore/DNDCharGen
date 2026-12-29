import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {calculate,createHero,readHero} from '../rules.js'
import {prepareItemAction} from '../dnd-gear-casting.js'
import {changeSummonHP,dismissSummon,summonStats} from '../dnd-summons.js'
import {tickEffects} from '../dnd-effects.js'

const hour=600,day=24*hour
const items=new Map([...book.values()].filter(e=>e.magicItem).map(e=>[parseInt(e.key.slice(6)),e.key]))
const hero=(ids,extra={})=>readHero({...createHero(),race:3,bg:11,level:2,job:classes.findIndex(c=>c.id==='wizard'),
  armor:'none',shield:'no',wow:ids.includes(22140),wowRace:false,wowJob:false,
  magicItems:ids.map(id=>({key:items.get(id),equipped:id===17786})),...extra})
const reload=h=>readHero(JSON.parse(JSON.stringify(h)))
const stats=(h,i=0)=>summonStats(calculate(h),h.summons[i])
const plan=(h,id,key='summon')=>prepareItemAction(h,items.get(id),key)
const noDice=()=>assert.fail('unexpected roll')
const use=(h,id,key,roll=noDice)=>{
  const action=plan(h,id,key)
  assert.ok(action,items.get(id)+' '+(key||'summon'))
  assert.ok(action.apply(roll))
  assert.equal(action.apply(noDice),undefined)
}

test('pocket figurines retain their creature and start their full cooldown on reversion',()=>{
  for(const [id,creature,hours,days] of [
    [17784,'21382-griffon',6,5],[17787,'19985-elephant',24,7],[17789,'21445-mastiff',6,7],
    [17790,'21519-raven',12,2],[17791,'21339-giant-owl',8,2],[17792,null,12,2],[22140,'21486-panther',12,2]
  ]){
    const h=hero([id])
    assert.ok(!h.magicItems[0].equipped)
    use(h,id)
    assert.equal(plan(h,id),undefined)
    tickEffects(h,hours*hour-1)
    const back=reload(h)
    assert.equal(back.summons.length,1)
    const s=stats(back)
    if(creature){
      assert.equal(s.key,'bestiary/'+creature)
      assert.equal(s.current,book.get(s.key).hp)
    }else{
      assert.ok(!s.key)
      assert.equal(s.canAttack,false)
      assert.deepEqual([s.ac,s.current],[11,19])
      assert.match(s.speed,/60/)
    }
    if(id===22140)assert.match(s.speed,/50.*40.*30/)
    tickEffects(back)
    assert.equal(back.summons.length,0)
    tickEffects(back,days*day-1)
    const ready=reload(back)
    assert.equal(plan(ready,id),undefined)
    tickEffects(ready)
    use(ready,id)
    assert.equal(ready.summons.length,1)
  }
})

test('an early return and a death start separate timers even when the clock jumps past expiry',()=>{
  const h=hero([17784,17787,17790])
  for(const id of [17784,17787,17790])use(h,id)
  tickEffects(h,100)
  dismissSummon(h,0)
  assert.equal(h.summons.length,2)
  tickEffects(h,50)
  assert.ok(changeSummonHP(h,calculate(h),0,-stats(h).current))
  assert.equal(h.summons.length,1)
  assert.equal(stats(h).key,'bestiary/21519-raven')
  const back=reload(h)
  let time=150
  for(const [id,until] of [[17790,12*hour+2*day],[17784,100+5*day],[17787,150+7*day]]){
    tickEffects(back,until-time-1)
    assert.equal(back.summons.length,0)
    assert.equal(plan(back,id),undefined)
    tickEffects(back)
    assert.ok(plan(back,id))
    time=until
  }
})

test('lions can be called together or separately and keep independent damage and recovery',()=>{
  const h=hero([17785])
  const stale=plan(h,17785,'both')
  use(h,17785,'first')
  assert.equal(stale.apply(noDice),undefined)
  assert.equal(plan(h,17785,'first'),undefined)
  assert.equal(plan(h,17785,'both'),undefined)
  assert.ok(changeSummonHP(h,calculate(h),0,-3))
  tickEffects(h,100)
  use(h,17785,'second')
  const back=reload(h)
  assert.deepEqual(back.summons.map(s=>s.lost),[3,0])
  tickEffects(back,hour-100)
  assert.equal(back.summons.length,1)
  assert.equal(stats(back).lost,0)
  tickEffects(back,7*day)
  assert.ok(plan(back,17785,'first'))
  assert.equal(plan(back,17785,'second'),undefined)
  assert.equal(plan(back,17785,'both'),undefined)
  tickEffects(back,100)
  use(back,17785,'both')
  assert.deepEqual(back.summons.map(s=>s.key),['bestiary/21431-lion','bestiary/21431-lion'])
})

test('the two giant goats recover independently without spending traveling charges',()=>{
  const h=hero([17786])
  use(h,17786,'travail')
  use(h,17786,'terror')
  assert.equal(h.magicItems[0].charges,24)
  tickEffects(h,3*hour-1)
  const back=reload(h)
  assert.deepEqual(back.summons.map(s=>s.key),['bestiary/21335-giant-goat','bestiary/21335-giant-goat'])
  assert.ok(stats(back,0).canAttack)
  assert.equal(stats(back,1).canAttack,false)
  tickEffects(back)
  assert.equal(back.summons.length,0)
  for(const key of ['terror','travail']){
    tickEffects(back,15*day-1)
    assert.equal(plan(back,17786,key),undefined)
    tickEffects(back)
    assert.ok(plan(back,17786,key))
  }
})

test('the obsidian steed checks disobedience at 10 percent on each activation',()=>{
  const h=hero([17788])
  for(const face of [0,101]){
    const action=plan(h,17788)
    assert.deepEqual(action.dice.map(d=>[d.count,d.sides]),[[1,100]])
    assert.equal(action.apply(()=>face),undefined)
    assert.equal(h.summons.length,0)
  }
  for(const face of [1,10,11,100]){
    use(h,17788,'summon',()=>face)
    const back=reload(h)
    assert.equal(stats(back).key,'bestiary/21472-nightmare')
    assert.equal(!!back.summons[0].defiant,face<=10)
    tickEffects(h,day)
    assert.equal(h.summons.length,0)
    tickEffects(h,5*day-1)
    assert.equal(plan(h,17788),undefined)
    tickEffects(h)
  }
})

test('horns call fixed groups, check each training requirement and recover seven days from use',()=>{
  for(const [id,count,training] of [[17414,2,null],[17415,3,'simple'],[17416,4,'medium_armor'],[17417,5,'martial']]){
    for(const trained of [[],['simple'],['medium_armor'],['martial']]){
      const h=hero([id],{adjustments:{training:trained}})
      use(h,id)
      assert.equal(plan(h,id),undefined)
      const back=reload(h)
      assert.equal(back.summons.length,count)
      for(const row of back.summons){
        assert.equal(row.key,'bestiary/21215-berserker')
        assert.equal(!!row.hostile,!!training&&!trained.includes(training))
      }
      assert.ok(changeSummonHP(back,calculate(back),0,-stats(back).current))
      tickEffects(back,hour-1)
      assert.equal(back.summons.length,count-1)
      tickEffects(back)
      assert.equal(back.summons.length,0)
      tickEffects(back,7*day-hour-1)
      assert.equal(plan(back,id),undefined)
      tickEffects(back)
      assert.ok(plan(back,id))
    }
  }
})

test('the 20-summon limit never creates a partial group or spends an unusable item',()=>{
  const h=hero([17417,17785,17784],{summons:Array.from({length:15},()=>({name:'Спутник',hp:5,ac:10}))})
  const stale=plan(h,17417)
  assert.ok(stale)
  use(h,17784)
  assert.equal(stale.apply(noDice),undefined)
  assert.equal(h.summons.length,16)
  assert.equal(plan(h,17417),undefined)
  dismissSummon(h,0)
  use(h,17417)
  assert.equal(h.summons.length,20)
  assert.equal(plan(h,17785,'first'),undefined)
  dismissSummon(h,0)
  assert.equal(plan(h,17785,'both'),undefined)
  use(h,17785,'second')
  assert.equal(h.summons.length,20)
})
