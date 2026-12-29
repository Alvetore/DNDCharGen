import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,spells} from '../catalog.js'
import {wowJobs} from '../dnd-career.js'
import {calculate,createHero,readHero,spend,rest,restOptions,recoverSlots,useClassPower,psiPowers,refillOptions,
  initiativeRecovery,initiativePowers,useInitiativePower,castingOptions,castSpell} from '../rules.js'
import {classMenu,recoveryMenu} from '../views.js'
import {toLss,fromLss} from '../lss.js'
import {tickEffects} from '../dnd-effects.js'

const paths=[false,true].flatMap(wow=>(wow?wowJobs:classes).flatMap((c,job)=>c.sub.map((sub,subclass)=>({
  c,sub,subclass,wow,make:(level,extra={})=>readHero({...createHero(),race:3,bg:11,wow,wowJob:wow,wowRace:false,level,job,subclass,...extra})
}))))
const path=name=>paths.find(p=>p.sub.name===name)
const make=(name,n,extra)=>path(name).make(n,extra)
const pool=(d,key)=>d.resources.find(r=>r.key===key)
const named=(d,name)=>d.resources.find(r=>r.name===name)
const left=(h,key)=>pool(calculate(h),key).left
const apply=(h,key)=>useClassPower(h,key,()=>{throw Error('unexpected roll')})

test('all 37 refillable powers accept only their own costs and never overflow',()=>{
  const seen=new Set()
  for(const p of paths){
    const h=p.make(20,p.c.deathKnight?{effects:{horsemen:100}}:{}),d=calculate(h)
    for(const r of d.resources.filter(r=>r.refill)){
      seen.add(r.name)
      assert.deepEqual(refillOptions(d,r),[],r.name)
      const copy=readHero(h)
      spend(copy,r)
      const before=calculate(copy),options=refillOptions(before,pool(before,r.key))
      assert.ok(options.length,p.sub.name+' · '+r.name)
      const {key,source,cost}=options[0]
      assert.ok(classMenu(copy,before).includes('data-value="'+key+'"'),r.name)
      assert.equal(apply(copy,'refill:'+r.key+':hitDice'),null)
      const empty=readHero(copy)
      spend(empty,source,source.left)
      assert.equal(apply(empty,key),null)
      assert.equal(left(empty,r.key),r.max-1)
      assert.ok(apply(copy,key),key)
      assert.equal(left(copy,r.key),r.max,r.name)
      assert.equal(left(copy,source.key),source.left-cost,r.name)
      assert.equal(apply(copy,key),null)
    }
  }
  assert.equal(seen.size,37)
})

test('Psi Warrior powers use Intelligence, remove both conditions and timers, and recharge separately',()=>{
  const h=make('Пси-воин',15,{conditions:['charmed','frightened','poisoned'],conditionRounds:{charmed:1,frightened:3,poisoned:2}})
  const d=calculate(h)
  assert.equal(apply(make('Пси-воин',9,{conditions:['charmed']}),'psi:mind'),null)
  assert.ok(apply(h,'psi:mind'))
  assert.deepEqual(h.conditions,['poisoned'])
  assert.deepEqual(h.conditionRounds,{poisoned:2})
  assert.equal(apply(h,'psi:mind'),null)
  assert.match(useClassPower(h,'psi:shield',s=>{assert.equal(s,10);return 1}),new RegExp('на '+Math.max(1,1+d.mods[3])+'$'))
  assert.ok(useClassPower(h,'psi:strike',()=>5).includes('Сила Сл '+(8+d.pb+d.mods[3])))
  assert.equal(left(h,'psi'),7)
  assert.ok(apply(h,'psiMove'))
  assert.ok(apply(h,'psiLeap').includes(2*d.speed+' фт.'))
  const bulwark=named(d,'Оплот силы')
  assert.ok(apply(h,bulwark.key))
  assert.ok(apply(h,'refill:psiMove:psi'))
  assert.equal(left(h,'psi'),6)
  assert.equal(left(h,'psiLeap'),0)
  assert.equal(left(h,'psiMove'),1)
  rest(h,calculate(h),false)
  assert.equal(left(h,'psiLeap'),1)
  assert.equal(left(h,'psi'),7)
  assert.equal(left(h,bulwark.key),0)
  assert.ok(apply(h,'refill:'+bulwark.key+':psi'))
  assert.equal(left(h,'psi'),6)
})

test('Telekinetic Master restores the free cast actually spent through the spell menu',()=>{
  for(const p of paths.filter(p=>p.sub.name==='Пси-воин')){
    assert.ok(!calculate(p.make(17)).resources.some(r=>r.action==='telekinesis'))
    const h=p.make(18),d=calculate(h),tk=d.resources.find(r=>r.action==='telekinesis')
    assert.ok(classMenu(h,d).includes('data-value="'+tk.cast+'"'))
    const spell=castingOptions(h,d,tk.cast)
    assert.equal(spell.spell.en,'Telekinesis')
    assert.ok(castSpell(h,tk.cast,tk.key))
    assert.equal(left(h,tk.key),0)
    assert.ok(apply(h,'refill:'+tk.key+':psi'))
    assert.equal(left(h,tk.key),1)
    assert.equal(left(h,'psi'),11)
    assert.ok(castingOptions(h,calculate(h),tk.cast).options.some(o=>o.method===tk.key))
  }
})

test('Soulknife rolls skill and attack bonuses before deciding to spend, Whisper is free once per long rest',()=>{
  const h=make('Клинок душ',9),d=calculate(h)
  const max=pool(d,'psi').max
  for(const key of ['psi:knack','psi:homing']){
    assert.ok(psiPowers(d).find(p=>p.key===key).conditional)
    assert.match(useClassPower(h,key,()=>7),/\+7/)
    assert.equal(left(h,'psi'),max)
  }
  assert.match(classMenu(h,d,'+7','psi'),/Успех · потратить кость Плута/)
  assert.ok(apply(h,'psi'))
  assert.match(useClassPower(h,'psi:teleport',()=>8),/80 фт/)
  assert.equal(useClassPower(make('Клинок душ',8),'psi:teleport',()=>5),null)
  assert.match(useClassPower(h,'psi:whispers',()=>3),/3 ч. · без траты/)
  assert.equal(left(h,'psi'),max-2)
  assert.match(useClassPower(h,'psi:whispers',()=>2),/потрачена/)
  assert.equal(left(h,'psi'),max-3)
  rest(h,calculate(h),false)
  assert.equal(left(h,'psiWhispers'),0)
  assert.equal(left(h,'psi'),max-2)
  spend(h,pool(calculate(h),'psi'),max)
  assert.equal(apply(h,'psi:whispers'),null)
  rest(h,calculate(h),true)
  assert.equal(left(h,'psiWhispers'),1)
  assert.equal(left(h,'psi'),max)
})

test('a Soulknife cannot borrow Psi Warrior dice or pay an incomplete Rend Mind cost, including after LSS',()=>{
  const h=make('Пси-воин',20,{path:Array(17).fill('rogue'),choices:{sub_rogue:path('Клинок душ').subclass}})
  const d=calculate(h),rend=d.resources.find(r=>r.name.endsWith('Раздирание разума'))
  assert.ok(rend.hint.includes('Сл '+(8+d.pb+d.mods[1])))
  assert.equal(pool(d,'psi').die,6)
  assert.equal(pool(d,'rogue_psi').die,12)
  assert.ok(apply(h,rend.key))
  assert.equal(apply(h,'refill:'+rend.key+':psi'),null)
  assert.ok(apply(h,'refill:'+rend.key+':rogue_psi'))
  assert.equal(left(h,'rogue_psi'),9)
  assert.equal(left(h,'psi'),4)
  assert.ok(apply(h,rend.key))
  spend(h,pool(calculate(h),'rogue_psi'),7)
  assert.equal(apply(h,'refill:'+rend.key+':rogue_psi'),null)
  assert.equal(left(h,'rogue_psi'),2)
  assert.ok(apply(h,'psiMove'))
  assert.ok(useClassPower(h,'psi:whispers',()=>1))
  spend(h,pool(calculate(h),'hitDice8'),3)
  const file=toLss(h)
  const data=JSON.parse(file.data)
  assert.deepEqual(data.vitality['hp-dice-multi'],{d10:{max:3,current:3},d8:{max:17,current:14}})
  assert.equal(data.vitality['hp-dice-current'].value,17)
  assert.equal(Object.values(data.resources).filter(r=>r.name.includes('Кости пси-энергии')&&r.shortRestRegain==='1').length,2)
  for(const native of [true,false]){
    if(!native)delete file.forge24
    const copy=fromLss(file).hero
    for(const key of ['hitDice','hitDice8','psi','psiMove','rogue_psi','rogue_psiWhispers',rend.key])assert.equal(left(copy,key),left(h,key),key)
  }
})

test('Ever-Ready Shot restores one missing use at fighter 10, including when some remain',()=>{
  for(const p of paths.filter(p=>p.sub.name==='Чародейный стрелок')){
    for(const level of [9,10]){
      const h=p.make(level,{mode:'manual',scores:[12,15,13,16,10,8]}),shot=pool(calculate(h),'arcaneShot')
      assert.equal(useInitiativePower(h,'shot'),null)
      spend(h,shot,2)
      const before=left(h,shot.key)
      assert.ok(before>0)
      assert.equal(!!useInitiativePower(h,'shot'),level>=10)
      assert.equal(left(h,shot.key),before+Number(level>=10))
    }
  }
  const h=make('Пси-воин',10)
  assert.equal(useInitiativePower(h,'shot'),null)
})

test('initiative restores limited rage, up to 2 inspirations and up to 4 focus, with optional healing and dance',()=>{
  const rage=make('Путь берсерка',15)
  spend(rage,pool(calculate(rage),'r1'),3)
  assert.ok(useInitiativePower(rage,'rage'))
  assert.equal(left(rage,'persistentRage'),0)
  spend(rage,pool(calculate(rage),'r1'))
  assert.equal(useInitiativePower(rage,'rage'),null)
  const bard=make('Коллегия танца',18)
  spend(bard,pool(calculate(bard),'r1'),99)
  assert.equal(initiativeRecovery(bard,calculate(bard)).length,1)
  assert.equal(left(bard,'r1'),2)
  assert.equal(useInitiativePower(bard,'dance',s=>s).bonus,12)
  assert.equal(left(bard,'r1'),1)
  const monk=make('Воин открытой ладони',15,{damage:30})
  spend(monk,pool(calculate(monk),'r1'),14)
  assert.equal(initiativeRecovery(monk,calculate(monk)).length,1)
  assert.equal(left(monk,'r1'),4)
  assert.equal(left(monk,'r2'),1)
  assert.equal(initiativePowers(monk,calculate(monk))[0].dice.sides,10)
  assert.ok(useInitiativePower(monk,'metabolism',()=>4))
  assert.equal(monk.damage,11)
  assert.equal(left(monk,'r1'),15)
  assert.equal(left(monk,'r2'),0)
  assert.equal(useInitiativePower(monk,'metabolism'),null)
})

test('pact-only, minimum, exact slot level and class-level gates are independent of total level',()=>{
  const pact=make('Очарователь',14,{path:Array(10).fill('warlock'),choices:{sub_warlock:path('Архифея').subclass}})
  const options=(h,name)=>{
    const r=calculate(h).resources.find(r=>r.name.endsWith(name))
    spend(h,r)
    const d=calculate(h)
    return refillOptions(d,pool(d,r.key)).map(o=>o.source)
  }
  assert.ok(calculate(pact).magic.slotPools.some(p=>!p.pact))
  assert.deepEqual(options(pact,'Чарующая защита').map(p=>p.key),['pact4'])
  assert.deepEqual(options(make('Призыватель',5),'Безопасный перенос'),[])
  assert.deepEqual(options(make('Призыватель',8),'Безопасный перенос').map(p=>p.level),[3,4])
  const knight=paths.find(p=>p.c.deathKnight)
  assert.deepEqual(options(knight.make(19),'Власть над рунами'),[])
  const active=knight.make(20)
  assert.deepEqual(options(active,'Власть над рунами'),[])
  assert.ok(apply(active,'horsemen'))
  assert.equal(active.effects.horsemen,100)
  assert.deepEqual(options(active,'Власть над рунами').map(p=>p.level),[4])
  const dismissed=readHero(active)
  assert.ok(apply(dismissed,'endHorsemen'))
  assert.equal(apply(dismissed,'refill:runeMastery:slot3'),null)
  tickEffects(active,99)
  assert.ok(apply(active,'refill:runeMastery:slot3'))
  assert.ok(apply(active,'runeMastery'))
  tickEffects(active,1)
  assert.equal(apply(active,'refill:runeMastery:slot3'),null)
  assert.deepEqual(options(knight.make(20),'Всадник Апокалипсиса').map(p=>p.level),[5])
  const monk=make('Мистический воин',13)
  spend(monk,pool(calculate(monk),'r1'),4)
  assert.ok(apply(monk,'refill:r1:slot2'))
  assert.equal(left(monk,'r1'),12)
  assert.ok(apply(monk,'refill:r1:slot1'))
  assert.equal(left(monk,'r1'),13)
})

test('Mystic Focus spends remaining focus before rest or metabolism and restores only one allowed slot',()=>{
  const h=make('Мистический воин',13),d=calculate(h)
  for(const key of ['slot0','slot1','slot2'])spend(h,pool(d,key))
  spend(h,pool(d,'r1'),10)
  const before=calculate(h),choices=restOptions(before).options.find(r=>r.focus)
  assert.deepEqual(choices.pools.map(p=>p.level),[1,2])
  assert.match(recoveryMenu(before),/Мистическая сосредоточенность/)
  const select=pool=>({source:'r1',pool,count:1})
  assert.equal(recoverSlots(h,[select('slot1'),select('slot0')]),false)
  assert.equal(recoverSlots(h,[select('slot2')]),false)
  assert.equal(useInitiativePower(h,'metabolism:slot2'),null)
  assert.equal(left(h,'r1'),3)
  const copy=readHero(h)
  assert.ok(useInitiativePower(copy,'metabolism:slot1',()=>3))
  assert.equal(left(copy,'r1'),13)
  assert.equal(left(copy,'r2'),0)
  assert.equal(left(copy,'slot1'),pool(d,'slot1').max)
  assert.equal(left(copy,'slot0'),pool(d,'slot0').max-1)
  assert.equal(useInitiativePower(copy,'metabolism:slot0'),null)
  assert.ok(recoverSlots(h,[select('slot1')]))
  assert.equal(left(h,'r1'),13)
  assert.equal(left(h,'r2'),1)
  assert.equal(left(h,'slot1'),pool(d,'slot1').max)
  assert.equal(left(h,'slot0'),pool(d,'slot0').max-1)
})

test('Instinctive Charm needs an Enchantment spell cast using a slot, Bloodthirst returns one from rogue 17',()=>{
  const spell=spells.find(s=>s.en==='Charm Person')
  const h=make('Очарователь',10,{picks:{prepared:[spell.id],book:[spell.id]}})
  const charm=named(calculate(h),'Инстинктивное очарование')
  assert.ok(apply(h,charm.key))
  assert.ok(castSpell(h,'job|prepared|'+spell.id,'slot0'))
  assert.equal(left(h,charm.key),1)
  for(const n of [16,17]){
    const rogue=make('Наследник троицы',n)
    const blood=named(calculate(rogue),'Кровожадность')
    spend(rogue,blood,blood.max)
    rest(rogue,calculate(rogue),false)
    assert.equal(left(rogue,blood.key),Number(n===17))
  }
})
