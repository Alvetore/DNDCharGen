import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {calculate,createHero,readHero,changeHitPoints,spendHitDie,spend,rest,preparePotion,changeMagicItem} from '../rules.js'
import {tickEffects,damageAfter} from '../dnd-effects.js'
import {potionChoices} from '../dnd-potions.js'
import {extraDamage,endInvisibility} from '../dnd-session.js'
import {magicReaderTools,sheet} from '../views.js'

const bottles=new Map([...book.values()].filter(e=>e.magicItem&&e.kind==='Зелье').map(e=>[parseInt(e.key.slice(6)),e.key]))
const key=id=>bottles.get(id)
const wizard=classes.findIndex(c=>c.id==='wizard')
const hero=(extra={})=>readHero({...createHero(),level:15,job:wizard,race:3,bg:11,wowRace:false,wowJob:false,damage:20,...extra})
function take(h,id,count=1){
  assert.ok(changeMagicItem(h,key(id),'take'),String(id))
  for(let i=1;i<count;i++)assert.ok(changeMagicItem(h,key(id),'addCopy'))
}
const item=(d,id)=>d.magicGear.items.find(m=>m.id===key(id))
const options=(h,id,d=calculate(h))=>potionChoices(item(d,id),d)
const plan=(h,id,option=options(h,id)[0],ally=false)=>preparePotion(h,key(id),option.key,ally)
const amount=(h,id)=>item(calculate(h),id)?.quantity||0
const apply=(h,id,option)=>plan(h,id,option).apply(()=>{throw Error('unexpected roll')})
const slot=(d,key)=>d.magic.slotPools.find(p=>p.key===key)
const remaining=(h,key)=>slot(calculate(h),key).left

test('54 potion cards use the potion workflow. Oil of Sharpness is applied directly to equipment',()=>{
  const manual=[]
  const h=hero()
  for(const p of calculate(h).magic.slotPools)spend(h,p)
  let count=0
  for(const [id,k] of bottles){
    const owner=readHero(h)
    take(owner,id)
    const d=calculate(owner),choices=options(owner,id,d)
    const html=magicReaderTools(book.get(k),false,d)
    assert.equal(html.includes('data-action="usePotion"'),!!choices.length,k)
    if(!choices.length){manual.push(id);continue}
    count++
    assert.equal(new Set(choices.map(o=>o.key)).size,choices.length,k)
    for(const choice of choices){
      const copy=readHero(owner)
      const use=plan(copy,id,choice)
      assert.ok(use,k+' · '+choice.key)
      assert.ok(use.apply(()=>2),choice.key)
      assert.equal(amount(copy,id),0)
      assert.equal(amount(owner,id),1)
      assert.ok(calculate(readHero(copy)).hp>0)
    }
  }
  assert.equal(count,54)
  assert.deepEqual(manual,[16003])
})

test('four healing variants use d4s, cap at missing HP and do not spend until confirmed',()=>{
  for(const [id,count,bonus] of [[256,2,2],[16523,4,4],[16524,8,8],[16525,10,20]]){
    for(const card of [id,16522]){
      const h=hero({level:20,damage:65})
      take(h,card,2)
      const chosen=options(h,card).find(o=>o.key.startsWith(id+'-'))
      const before=h.damage
      const pending=plan(h,card,chosen)
      assert.deepEqual(pending.dice,[{count,sides:4,bonus}])
      assert.equal(amount(h,card),2)
      const duplicate=plan(h,card,chosen)
      let rolls=0
      assert.ok(pending.apply(n=>{assert.equal(n,4);rolls++;return 3}))
      assert.equal(rolls,count)
      assert.equal(h.damage,Math.max(0,before-(3*count+bonus)))
      assert.equal(pending.apply(),undefined)
      assert.equal(duplicate.apply(),undefined)
      assert.equal(amount(h,card),1)
      h.damage=1
      assert.ok(plan(h,card,chosen).apply(()=>4))
      assert.equal(h.damage,0)
      assert.equal(amount(h,card),0)
    }
  }
})

test('legacy single bottles, invalid dice, replaced stacks and handing a potion to another creature',()=>{
  const h=hero({magicItems:[{key:key(256),equipped:true}]})
  assert.equal(amount(h,256),1)
  assert.equal(plan(h,256).apply(()=>5),undefined)
  assert.equal(preparePotion(h,key(256),'16525-use'),undefined)
  const stale=plan(h,256)
  assert.ok(changeMagicItem(h,key(256),'remove'))
  take(h,256)
  assert.equal(stale.apply(()=>1),undefined)
  assert.equal(h.damage,20)
  h.damage=0
  assert.equal(plan(h,256),undefined)
  assert.match(plan(h,256,undefined,true).apply(()=>3),/8 хитов/)
  assert.equal(h.damage,0)
  assert.equal(amount(h,256),0)
})

test('an ally can administer a potion at zero. Beacon of Hope maximizes healing, death cannot be undone',()=>{
  const h=hero({damage:9999,deathFails:1,deathSuccesses:2,buffs:[{kind:'hope',source:'Союзник',left:5}]})
  take(h,256,2)
  const d=calculate(h)
  assert.ok(sheet(h,d,false).includes('Вливает союзник'))
  assert.equal(plan(h,256,undefined,true),undefined)
  assert.match(apply(h,256),/Максимум/)
  assert.equal(d.hp-h.damage,10)
  assert.deepEqual([h.deathFails,h.deathSuccesses],[0,0])
  h.damage=d.hp
  h.deathFails=3
  assert.equal(plan(h,256),undefined)
  assert.equal(amount(h,256),1)
})

test('Elixir of Health clears exactly four conditions and timers. Vitality maximizes only Hit Dice',()=>{
  const keys=['poisoned','blinded','deafened','paralyzed','frightened']
  const h=hero({conditions:keys,conditionRounds:Object.fromEntries(keys.map(k=>[k,5])),exhaustion:2})
  take(h,15921)
  assert.ok(apply(h,15921))
  assert.deepEqual(h.conditions,['frightened'])
  assert.deepEqual(h.conditionRounds,{frightened:5})
  assert.equal(h.exhaustion,2)
  h.conditions.push('poisoned')
  take(h,16042)
  assert.ok(apply(h,16042))
  assert.equal(h.exhaustion,0)
  assert.deepEqual(h.conditions,['frightened'])
  assert.equal(h.effects.vitality,14400)
  assert.equal(spendHitDie(h,'hitDice',false,()=>{throw Error('must maximize')}).die,6)
  take(h,256)
  assert.equal(plan(h,256).dice.length,1)
  tickEffects(h,14400)
  assert.equal(h.effects.vitality,undefined)
})

test('timed protection, speed and movement survive native reload and end independently',()=>{
  const h=hero(),base=calculate(h)
  for(const id of [16024,16028,16035,16040,16041,16043]){
    take(h,id)
    const choice=id===16040?options(h,id).find(o=>o.label.includes('Огонь')):undefined
    assert.ok(apply(h,id,choice))
  }
  const saved=readHero(h),d=calculate(saved)
  assert.equal(d.ac,base.ac+2)
  assert.equal(d.speed,2*base.speed)
  assert.equal(d.flight,d.speed)
  assert.equal(d.climb,d.speed)
  assert.ok(d.magicGear.hover&&d.magicGear.waterBreathing)
  assert.equal(damageAfter(d,15,'Кислота'),7)
  tickEffects(saved,10)
  const after=calculate(saved)
  assert.equal(after.speed,base.speed)
  assert.equal(after.ac,base.ac)
  assert.equal(damageAfter(after,15,'Кислота'),15)
  assert.equal(damageAfter(after,15,'Огонь'),7)
  tickEffects(saved,590)
  const end=calculate(saved)
  assert.equal(end.flight,base.flight)
  assert.equal(end.climb,base.climb)
  assert.equal(damageAfter(end,15,'Огонь'),15)
  assert.ok(end.magicGear.waterBreathing)
})

test('temporary HP from heroism expire only if still owned by the potion',()=>{
  const h=hero({temp:4})
  take(h,16033)
  const keep=readHero(h)
  assert.ok(apply(keep,16033,options(keep,16033).find(o=>o.keep)))
  tickEffects(keep,600)
  assert.equal(keep.temp,4)
  assert.ok(apply(h,16033,options(h,16033).find(o=>!o.keep)))
  assert.equal(h.temp,10)
  assert.ok(calculate(h).effects.bless)
  changeHitPoints(h,calculate(h),-6)
  assert.equal(h.temp,4)
  const copy=readHero(h)
  tickEffects(h,600)
  assert.equal(h.temp,0)
  assert.ok(!calculate(h).effects.bless)
  copy.temp=12
  tickEffects(copy,600)
  assert.equal(copy.temp,12)
})

test('giant strength uses a floor, regular invisibility breaks independently and pugilism affects only unarmed strikes',()=>{
  const h=hero(),base=calculate(h)
  take(h,16827)
  assert.ok(apply(h,16827,options(h,16827).find(o=>o.label.includes('Штормовой'))))
  assert.equal(calculate(h).scores[0],29)
  take(h,16829)
  assert.equal(plan(h,16829),undefined)
  for(const id of [16031,16034,16039]){take(h,id);assert.ok(apply(h,id))}
  assert.ok(calculate(h).effects.invisible)
  endInvisibility(h)
  const d=calculate(h)
  assert.ok(!d.effects.invisible&&d.conditions.has('invisible'))
  assert.equal(extraDamage(d,{name:'Безоружный удар'})[0][1],6)
  assert.deepEqual(extraDamage(d,{name:'Кинжал'}),[])
  tickEffects(h,600)
  assert.equal(calculate(h).scores[0],base.scores[0])
  assert.ok(!calculate(h).conditions.has('invisible'))
  assert.equal(amount(h,16829),1)
})

test('Diminution rolls duration separately and Tirelessness can shorten the long rest without shortening 24-hour effects',()=>{
  const h=hero(),base=calculate(h)
  take(h,16026)
  const use=plan(h,16026)
  assert.equal(use.dice[0].sides,4)
  assert.ok(use.apply(()=>3))
  assert.equal(h.effects.potionDiminution,1800)
  assert.notEqual(calculate(h).size,base.size)
  tickEffects(h,1800)
  assert.equal(calculate(h).size,base.size)
  take(h,21166)
  assert.ok(apply(h,21166))
  rest(h,calculate(h),true,false,true)
  assert.equal(h.effects.potionTireless,12000)
  assert.equal(h.damage,0)
})

test('WoW mana tiers restore one chosen missing slot, reject forged or stale selections, and handle pact pools',()=>{
  const h=hero({wow:true}),d=calculate(h)
  for(const id of [22234,22235,22236])take(h,id)
  assert.equal(plan(h,22234),undefined)
  for(const p of d.magic.slotPools)spend(h,p)
  for(const [id,limit] of [[22234,1],[22235,3],[22236,5]])assert.deepEqual(options(h,id).map(o=>o.slot.level),Array.from({length:limit},(_,i)=>i+1))
  assert.equal(preparePotion(h,key(22234),'22234-slot1'),undefined)
  const stale=plan(h,22235)
  assert.ok(apply(h,22234))
  assert.equal(stale.apply(),undefined)
  assert.equal(amount(h,22235),1)
  const warlock=hero({job:classes.findIndex(c=>c.id==='warlock'),level:12,path:Array(4).fill('wizard')})
  const mixed=calculate(warlock)
  for(const p of mixed.magic.slotPools)spend(warlock,p)
  take(warlock,22236)
  const pact=options(warlock,22236).find(o=>o.slot.pact)
  assert.ok(apply(warlock,22236,pact))
  assert.equal(remaining(warlock,pact.slot.key),pact.slot.max)
  assert.equal(remaining(warlock,'slot0'),slot(mixed,'slot0').max-1)
})

test('WoW rejuvenation heals and restores one slot together. Titans raises both current and max HP without stacking',()=>{
  const h=hero({wow:true}),d=calculate(h)
  take(h,22125)
  spend(h,slot(d,'slot2'))
  const choice=options(h,22125).find(o=>o.key==='22238-slot2')
  assert.ok(plan(h,22125,choice).apply(()=>2))
  assert.equal(h.damage,2)
  assert.equal(remaining(h,'slot2'),slot(d,'slot2').max)
  take(h,22141,2)
  assert.ok(apply(h,22141))
  assert.ok(apply(h,22141))
  assert.equal(calculate(h).hp,d.hp+30)
  assert.equal(h.damage,2)
  tickEffects(h,600)
  assert.equal(calculate(h).hp,d.hp)
  assert.equal(h.damage,2)
})
