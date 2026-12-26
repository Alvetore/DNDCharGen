import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,change14,rest14} from '../dnd-14.js'
import {rage14,rageControls14} from '../dnd-14-rage.js'
import {cast14} from '../dnd-14-magic.js'
import {races14} from '../dnd-14-origins.js'
import {damageAfter,damageTypes} from '../dnd-effects.js'
import {changeHitPoints,d20Test,damageRoll} from '../rules.js'

const hero=(level=1,extra={})=>({...create14(),level,path:Array(level).fill('barbarian'),...extra})
const act=(h,key='start')=>rage14(h,calculate14(h),key)
const controls=h=>rageControls14(h,calculate14(h))
const attack=(d,id)=>d.attacks.find(a=>a.item?.id===id)
const roll=(d,kind,key)=>d20Test(d,kind,key,()=>12)

test('2014 rage consumes one use, survives save and reload and expires after ten rounds',()=>{
  const h=hero()
  assert.match(controls(h),/data-action="rage14".*data-value="start"/)
  act(h)
  act(h)
  assert.equal(h.spent.rage,1)
  assert.equal(h.rage,10)
  assert.match(controls(h),/data-value="round"/)
  assert.match(controls(h),/data-value="end"/)
  act(h,'round')
  const saved=read14(JSON.parse(JSON.stringify(h)))
  assert.equal(saved.rage,9)
  for(let i=8;i>=0;i--){
    act(saved,'round')
    assert.equal(saved.rage,i)
  }
  assert.ok(!calculate14(saved).effects.rage)
  act(saved)
  assert.equal(saved.spent.rage,2)
  act(saved,'end')
  assert.equal(saved.rage,0)
  assert.match(controls(saved),/data-value="start" disabled/)
  assert.match(act(saved),/закончились/)
  assert.equal(saved.rage,0)
})

test('both rests end rage, only a long rest restores uses, level 20 has no limit',()=>{
  const h=hero(19)
  act(h)
  rest14(h,calculate14(h),false)
  assert.equal(h.rage,0)
  assert.equal(h.spent.rage,1)
  act(h)
  rest14(h,calculate14(h),true)
  assert.equal(h.rage,0)
  assert.equal(h.spent.rage,undefined)
  const epic=hero(20)
  assert.match(controls(epic),/без ограничений/)
  for(let i=0;i<8;i++){
    act(epic)
    assert.equal(epic.rage,10)
    assert.match(controls(epic),/Непрерывная ярость/)
    act(epic,'end')
  }
  assert.equal(epic.spent.rage,undefined)
})

test('incapacitation prevents starting, unconsciousness and zero HP end an existing rage',()=>{
  const h=hero()
  const toggle=key=>change14(h,calculate14(h),'condition',key)
  toggle('stunned')
  act(h)
  assert.equal(h.rage,0)
  assert.equal(h.spent.rage,undefined)
  toggle('stunned')
  act(h)
  toggle('stunned')
  assert.equal(h.rage,10)
  toggle('stunned')
  toggle('unconscious')
  assert.equal(h.rage,0)
  toggle('unconscious')
  act(h)
  const d=calculate14(h)
  changeHitPoints(h,d,-d.hp)
  assert.ok(!calculate14(h).effects.rage)
  assert.equal(h.rage,0)
  const down=hero(1,{damage:d.hp})
  act(down)
  assert.equal(down.spent.rage,undefined)
  const dead=hero(1,{exhaustion:6})
  assert.match(act(dead),/недееспособен/)
  assert.equal(dead.rage,0)
})

test('native imports reject invalid duration and do not give non-barbarians rage',()=>{
  for(const rage of [undefined,0,-1,11,1.5,'1',true,{},[]])assert.equal(read14({...hero(),rage}).rage,0)
  const fighter=read14({...create14(),rage:7})
  assert.equal(controls(fighter),'')
  act(fighter)
  assert.equal(fighter.rage,0)
  const h=hero()
  act(h)
  change14(h,calculate14(h),'path.0','fighter')
  assert.equal(h.rage,0)
  assert.deepEqual(calculate14(h).wards.resist,[])
})

test('rage interrupts concentration and prevents multiclass spellcasting without using a slot',()=>{
  const h=hero(2,{path:['cleric','barbarian']})
  const bless=()=>cast14(h,calculate14(h),'cleric','bless','slot1')
  assert.ok(bless())
  const focus=h.focus
  assert.match(controls(h),/прервёт концентрацию/)
  assert.match(act(h),/концентрация прервана/)
  assert.equal(h.focus,null)
  assert.equal(read14({...h,focus}).focus,null)
  assert.equal(bless(),false)
  assert.equal(h.spent.slot1,1)
  act(h,'end')
  assert.ok(bless())
})

test('rage gives advantage to Strength checks and saves, never to attacks, and halves physical damage',()=>{
  const h=hero(1,{race:races14.findIndex(r=>r.id==='tiefling')})
  act(h)
  const d=calculate14(h)
  for(const [kind,key] of [['test',0],['skill','Атлетика'],['saveRoll',0]])
    assert.deepEqual(roll(d,kind,key).notes,['Преимущество'])
  for(const [kind,key] of [['attack',0],['test',1],['saveRoll',2]])
    assert.equal(roll(d,kind,key).rolls.length,1)
  for(const type of damageTypes)assert.equal(damageAfter(d,9,type),['Дробящий','Колющий','Рубящий','Огонь'].includes(type)?4:9,type)
  act(h,'end')
  assert.deepEqual(calculate14(h).wards.resist,['Огонь'])
})

test('only Strength melee damage gets the bonus, including unarmed, both grips and thrown weapon distinctions',()=>{
  for(const [level,bonus] of [[1,2],[9,3],[16,4]]){
    const h=hero(level,{bag:{spear:1,longbow:1,dart:1}})
    const calm=calculate14(h)
    act(h)
    const d=calculate14(h)
    for(const id of ['longbow','dart'])assert.deepEqual(attack(d,id),attack(calm,id))
    assert.equal(attack(d,'dart').stat,0)
    assert.equal(attack(d,'greataxe').attack,attack(calm,'greataxe').attack)
    assert.equal(damageRoll(attack(d,'greataxe').damage).bonus,d.mods[0]+bonus)
    const spear=d.attacks.filter(a=>a.item?.id==='spear')
    assert.equal(spear.length,3)
    assert.deepEqual(spear.map(a=>damageRoll(a.damage).bonus),[d.mods[0]+bonus,d.mods[0]+bonus,d.mods[0]])
    assert.equal(spear.find(a=>a.thrown).damage,attack(calm,'spear').damage)
    assert.equal(+d.attacks.find(a=>!a.item).damage,1+d.mods[0]+bonus)
  }
  const h=hero(2,{path:['monk','barbarian'],bag:{dagger:1}})
  const calm=calculate14(h)
  act(h)
  const d=calculate14(h)
  assert.equal(attack(d,'dagger').stat,1)
  assert.deepEqual(attack(d,'dagger'),attack(calm,'dagger'))
  assert.equal(d.attacks.find(a=>!a.item).damage,calm.attacks.find(a=>!a.item).damage)
})

test('heavy armor suppresses base benefits, with the separate Bear spirit resistance retained',()=>{
  const h=hero(4,{path:['fighter','barbarian','barbarian','barbarian'],bag:{'plate-armor':1},armor:'plate-armor'})
  const calm=calculate14(h)
  assert.equal(calm.untrained,false)
  assert.equal(calm.canCast,true)
  act(h)
  const heavy=calculate14(h)
  assert.ok(h.rage&&!heavy.effects.rage)
  assert.equal(heavy.canCast,false)
  assert.deepEqual(heavy.wards.resist,[])
  assert.equal(roll(heavy,'saveRoll',0).rolls.length,1)
  assert.deepEqual(heavy.attacks,calm.attacks)
  assert.match(controls(h),/Тяжёлый доспех/)
  h.subclasses.barbarian=1
  h.choices.spirit='Медведь'
  for(const armor of ['plate-armor','none']){
    h.armor=armor
    const bear=calculate14(h)
    for(const type of damageTypes)assert.equal(damageAfter(bear,9,type),type==='Психический'?9:4,type)
    assert.equal(bear.wards.resist.length,damageTypes.length-1)
    assert.equal(!!bear.effects.rage,armor==='none')
  }
  h.choices.spirit='Волк'
  assert.equal(damageAfter(calculate14(h),9,'Кислота'),9)
})

test('Mindless Rage suspends fear and charm without erasing conditions from the sheet',()=>{
  const h=hero(6,{conditions:['charmed','frightened','poisoned']})
  act(h)
  assert.deepEqual([...calculate14(h).conditions],['poisoned'])
  act(h,'end')
  assert.deepEqual([...calculate14(h).conditions],['charmed','frightened','poisoned'])
})
