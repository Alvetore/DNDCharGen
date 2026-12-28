import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,calculate14,read14,change14,rest14} from '../dnd-14.js'
import {advance14,applySpell14} from '../dnd-14-effects.js'
import {spellById14,methods14} from '../dnd-14-magic.js'
import {shapeRules14,allowedShape14} from '../dnd-14-shape.js'
import {shapes14} from '../dnd-14-shape-data.js'
import {shape14,shapeControls14} from '../dnd-14-shape-views.js'
import {changeHitPoints,missingHp} from '../rules.js'
import {damageAfter} from '../dnd-effects.js'

const druid=(n,moon=true,other=[])=>({...create14(),path:[...Array(n).fill('druid'),...other],
  level:n+other.length,subclasses:{druid:moon?1:0}})
const press=(h,key,handlers={},d=calculate14(h))=>shape14(h,d,key,null,{show(){},done(){},askDice(){},...handlers})
const enter=(h,id='brown-bear')=>press(h,'enter:'+id)
const hit=(h,n)=>changeHitPoints(h,calculate14(h),-n)
const effect=(h,id)=>applySpell14(h,spellById14.get(id),spellById14.get(id).level)
const menu=h=>press(h,'choose',{show:(_,html)=>html})
const controls=(h,paper=false)=>shapeControls14(h,calculate14(h),paper)

test('2014 Wild Shape thresholds use druid levels, circle and all listed forms of movement',()=>{
  const allowed=(h,id)=>allowedShape14(shapeRules14(h),shapes14.find(f=>f.id===id))
  assert.equal(controls(druid(1)),'')
  assert.equal(allowed(druid(1),'wolf'),false)
  for(const [id,n,moon] of [['wolf',2,false],['ape',4,false],['brown-bear',8,false],
    ['frog',4,true],['bat',8,true],['brown-bear',2,true],['polar-bear',6,true],
    ['elephant',12,true],['mammoth',18,true],['fire-elemental',10,true]]){
    assert.equal(allowed(druid(n,moon),id),true,id)
    assert.equal(allowed(druid(n-1,moon,['fighter']),id),false,id)
  }
  assert.equal(allowed(druid(20,false),'earth-elemental'),false)
  const h=druid(2,false)
  enter(h)
  enter(h,'bogus')
  assert.equal(h.shape,null)
  assert.deepEqual(h.spent,{})
  assert.doesNotMatch(menu(h),/enter:(brown-bear|frog|bat)/)
  assert.match(menu(h),/enter:wolf/)
})

test('all SRD beast and elemental choices render and calculate at level 20 without consuming uses',()=>{
  const h=druid(20),html=menu(h)
  assert.equal(shapes14.filter(f=>!f.elemental).length,84)
  assert.equal(shapes14.filter(f=>f.elemental).length,4)
  assert.equal(new Set(shapes14.map(f=>f.id)).size,88)
  assert.equal(html.match(/aria-label="Принять облик · /g).length,88)
  assert.match(html,/aria-label="Принять облик · Бурый медведь"/)
  assert.doesNotMatch(html,/undefined|NaN|\+-|\+−/)
  for(const f of shapes14){
    assert.ok(html.includes('data-value="14/bestiary/'+f.id+'"'),f.id)
    enter(h,f.id)
    const d=calculate14(h)
    assert.equal(d.shape.id,f.id)
    assert.ok(shapeControls14(h,d).includes('data-value="14/bestiary/'+f.id+'"'),f.id)
    assert.doesNotMatch(shapeControls14(h,d,true),/14\/bestiary\//)
    assert.equal(h.shape.hp,f.hp)
    assert.ok(d.speed>0,f.id)
    assert.ok([d.ac,d.initiative,...d.saves,...Object.values(d.skillBonus)].every(Number.isFinite),f.id)
    assert.deepEqual(d.scores.slice(0,3),f.scores)
    for(const a of d.attacks)assert.ok(a.natural&&a.name&&a.damage&&a.type&&Number.isInteger(a.attack),f.id)
    if(!d.attacks.length){
      assert.equal(d.maxAttacks,0)
      assert.match(controls(h),/нет собственных атак/)
    }
  }
  assert.deepEqual(h.spent,{})
  assert.match(controls(h),/без ограничений/)
})

test('the bear replaces physical statistics, natural attacks and armor without changing the druid body',()=>{
  const h=druid(2)
  Object.assign(h,{damage:2,bag:{'leather-armor':1,shield:1},armor:'leather-armor',shield:'on'})
  const base=calculate14(h)
  enter(h)
  const d=calculate14(h)
  assert.deepEqual(h.shape,{id:'brown-bear',hp:34,left:600})
  assert.deepEqual(d.scores,[19,10,16,...base.scores.slice(3)])
  assert.equal(d.hp,base.hp)
  assert.equal(d.saves[2],3)
  assert.equal(d.ac,11)
  assert.equal(d.speed,40)
  assert.equal(d.shape.movement.climb,30)
  assert.equal(d.shield,false)
  assert.equal(d.worn,undefined)
  assert.equal(d.maxAttacks,2)
  assert.deepEqual(d.attacks.map(a=>[a.attack,a.damage]),[[5,'1к8+4'],[5,'2к6+4']])
  assert.match(controls(h),/Хиты друида/)
  assert.doesNotMatch(controls(h,true),/<button/)
  press(h,'leave')
  assert.equal(calculate14(h).ac,base.ac)
  assert.equal(h.damage,2)
  assert.equal(h.spent.wildShape,1)
})

test('form HP takes damage after temporary HP, preserves concentration checks and transfers only overflow',()=>{
  const h=druid(4)
  effect(h,'haste')
  h.temp=5
  h.damage=3
  enter(h)
  hit(h,29)
  assert.equal(h.temp,0)
  assert.deepEqual(h.focus.checks,[14])
  assert.equal(h.shape.hp,10)
  assert.equal(missingHp(h,calculate14(h)),24)
  assert.equal(changeHitPoints(h,calculate14(h),6),true)
  assert.equal(h.shape.hp,16)
  assert.equal(h.damage,3)
  hit(h,18)
  assert.equal(h.shape,null)
  assert.equal(h.damage,5)
  enter(h)
  hit(h,34)
  assert.equal(h.shape,null)
  assert.equal(h.damage,5)
})

test('both uses refresh on a short rest while all clocks advance and long rest ends the form',()=>{
  const h=druid(4)
  enter(h)
  enter(h,'wolf')
  enter(h)
  assert.equal(h.shape.id,'wolf')
  assert.equal(h.spent.wildShape,2)
  rest14(h,calculate14(h),false)
  assert.equal(h.spent.wildShape,undefined)
  assert.equal(h.shape.left,600)
  advance14(h,599)
  assert.match(controls(h),/1 раунд</)
  advance14(h,1)
  assert.equal(h.shape,null)
  enter(h)
  rest14(h,calculate14(h),true)
  assert.equal(h.shape,null)
  assert.equal(h.spent.wildShape,undefined)
})

test('save and load validates HP, duration, current circle and incapacity',()=>{
  const h=druid(2)
  h.conditions=['stunned']
  enter(h)
  assert.equal(h.shape,null)
  h.conditions=[]
  enter(h)
  hit(h,3)
  advance14(h,11)
  assert.deepEqual(read14(JSON.parse(JSON.stringify(h))).shape,h.shape)
  const load=changes=>read14({...h,shape:{...h.shape,...changes}}).shape
  assert.deepEqual(load({hp:100,left:900}),{id:'brown-bear',hp:34,left:600})
  for(const changes of [{id:'__proto__'},{id:'mammoth'},{hp:0},{hp:'4'},{left:-1},{left:1.5}])
    assert.equal(load(changes),null)
  assert.equal(read14({...h,subclasses:{druid:0}}).shape,null)
  change14(h,calculate14(h),'condition','unconscious')
  calculate14(h)
  assert.equal(h.shape,null)
})

test('Moon healing spends one ordinary or pact slot after a valid roll, at most once',()=>{
  const h=druid(3,true,['warlock','warlock','warlock'])
  enter(h)
  hit(h,25)
  let apply
  const heal=key=>press(h,'heal:'+key,{askDice:(_,dice,resolve)=>{
    assert.deepEqual(dice,[{count:2,sides:8}])
    apply=resolve
  }})
  heal('slot2')
  apply(()=>9)
  assert.equal(h.spent.slot2,undefined)
  apply(()=>5)
  apply(()=>5)
  assert.equal(h.shape.hp,19)
  assert.equal(h.spent.slot2,1)
  heal('pact')
  apply(()=>6)
  assert.equal(h.shape.hp,31)
  assert.equal(h.spent.pact,1)
  heal('pact')
  press(h,'leave')
  apply(()=>8)
  assert.equal(h.spent.pact,1)
  enter(h)
  hit(h,3)
  effect(h,'beacon-of-hope')
  press(h,'heal:slot1')
  assert.equal(h.shape.hp,34)
  assert.equal(h.spent.slot1,1)
})

test('elementals cost two uses and have distinct defenses and speeds',()=>{
  const h=druid(10)
  enter(h)
  enter(h,'fire-elemental')
  assert.equal(h.shape.id,'brown-bear')
  assert.equal(h.spent.wildShape,1)
  for(const [id,type,n,speed] of [['fire','Огонь',0,50],['air','Звук',5,90],['earth','Звук',20,30],['water','Кислота',5,30]]){
    rest14(h,calculate14(h),false)
    enter(h,id+'-elemental')
    const d=calculate14(h)
    assert.equal(h.spent.wildShape,2)
    assert.equal(damageAfter(d,10,'Яд'),0)
    assert.equal(damageAfter(d,10,type),n)
    assert.equal(d.speed,speed)
    assert.equal(d.shape.magical,false)
  }
})

test('elemental immunities suppress existing exhaustion and applicable conditions only until reversion',()=>{
  const h=druid(10),normal=calculate14(h)
  h.exhaustion=3
  h.conditions=['poisoned','grappled','frightened']
  enter(h,'air-elemental')
  const d=calculate14(h)
  assert.equal(d.speed,90)
  assert.equal(d.exhaustion,0)
  assert.deepEqual([...d.conditions],['frightened'])
  assert.deepEqual(d.passive,normal.passive)
  press(h,'leave')
  const body=calculate14(h)
  assert.equal(body.exhaustion,3)
  assert.equal(body.speed,0)
  assert.equal(body.conditions.has('poisoned'),true)
})

test('ongoing magic, unarmored defense and rage interact with the current form',()=>{
  const h=druid(6,true,['barbarian'])
  effect(h,'mage-armor')
  effect(h,'haste')
  effect(h,'longstrider')
  enter(h)
  let d=calculate14(h)
  assert.equal(d.shape.magical,true)
  assert.equal(d.ac,15)
  assert.equal(d.speed,100)
  assert.equal(d.shape.movement.climb,80)
  h.rage=10
  d=calculate14(h)
  assert.equal(h.focus,null)
  assert.equal(d.ac,13)
  assert.equal(d.attacks[0].damage,'1к8+6')
  assert.equal(damageAfter(d,10,'Рубящий'),5)
})

test('Beast Spells permits druid spells at 18 and ordinary material components at 20',()=>{
  for(const n of [17,18,20]){
    const h=druid(n)
    h.picks.druid_prepared=['cure-wounds','goodberry']
    enter(h)
    const d=calculate14(h),source=d.magic.sources.find(s=>s.id==='druid')
    const can=id=>methods14(d,source.spells.find(row=>row.spell.id===id)).length>0
    assert.equal(can('cure-wounds'),n>=18)
    assert.equal(can('goodberry'),n===20)
  }
})
