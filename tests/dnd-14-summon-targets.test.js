import test from 'node:test'
import assert from 'node:assert/strict'
import {act,row,summon} from './dnd-14-summon-fixture.js'
import {calculate14,read14} from '../dnd-14.js'
import {advance14} from '../dnd-14-effects.js'
import {addTarget14} from '../dnd-14-summon-targets.js'
import {conjurationControls14} from '../dnd-14-conjuration-views.js'
import {conjurationTime14} from '../dnd-14-conjuration.js'
import {fromLss,toLss} from '../lss.js'

function setup(id,kind,extra={}){
  const h=summon(id)
  assert.equal(addTarget14(row(h),{kind,name:'<Орк>',...extra}),undefined)
  return h
}
const first=h=>row(h).targets?.[0]
const use=(h,op,fields={},k=0)=>act(h,'target:0:0:'+op+':'+k,{mode:'normal',modifier:0,defense:'normal',...fields})
const copy=h=>fromLss(toLss(h)).hero

test('Independent claws escape by skill or release, with no roll against an old target index',()=>{
  const h=setup('giant-scorpion','grip',{size:2})
  addTarget14(row(h),{kind:'grip',size:3,name:'Огр'})
  const paper=conjurationControls14(h,calculate14(h),true)
  assert.match(paper,/&lt;Орк&gt;/)
  assert.doesNotMatch(paper,/<Орк>|<button|<input|<form/)
  assert.match(act(h,'edit:0:0'),/target:0:0:escape:1/)
  assert.match(use(h,'escape'),/навык/)
  assert.match(use(h,'escape',{skill:'Атлетика'}).roll(11),/сохраняется/)
  const pending=use(h,'escape',{skill:'Акробатика'})
  use(h,'release')
  assert.equal(pending.roll(20),undefined)
  assert.equal(first(h).name,'Огр')
  assert.equal(use(h,'escape',{skill:'Атлетика'},1),undefined)
  assert.match(use(h,'escape',{skill:'Акробатика',mode:'adv',modifier:2}).roll(2,10),/Цель свободна/)
  assert.equal(row(h).targets,undefined)
})

test('Web has 5 HP independently of recharge and allows Strength or damage to break it',()=>{
  const h=setup('giant-spider','web')
  row(h).recharge='spent'
  assert.match(use(h,'cut',{amount:1.5}),/целый урон/)
  use(h,'cut',{amount:4})
  advance14(h,1)
  const restored=copy(h)
  assert.equal(first(restored).hp,1)
  assert.equal(row(restored).recharge,'roll')
  assert.match(use(restored,'cut',{amount:1}),/уничтожена/)
  assert.equal(first(restored),undefined)
  assert.match(use(h,'escape').roll(11),/сохраняется/)
  assert.match(use(h,'escape').roll(12),/Цель свободна/)
  assert.equal(row(h).recharge,'roll')
})

test('Underwater rescue, escape and damage use separate checks and consume the correct pending turn',()=>{
  const h=setup('water-elemental','whelm',{size:2})
  addTarget14(row(h),{kind:'whelm',name:'Два',size:2})
  assert.match(act(h,'edit:0:0'),/Два · Захлёстывание · Средний или меньше/)
  assert.equal(use(h,'damage'),undefined)
  advance14(h,2)
  const pending=use(h,'damage')
  assert.equal(first(h).due,2)
  assert.equal(pending.roll(1,9),undefined)
  assert.match(use(h,'damage',{defense:'resist'}).roll(2,5),/5 · Сопротивление/)
  assert.equal(pending.roll(8,8),undefined)
  const restored=copy(h)
  assert.deepEqual(row(restored).targets.map(r=>r.due),[1,2])
  assert.match(use(restored,'rescue'),/помощника/)
  assert.match(use(restored,'rescue',{near:true}).roll(13),/сохраняется/)
  assert.match(use(restored,'rescue',{near:true}).roll(14),/свободна/)
  assert.equal(first(restored).name,'Два')
  assert.match(use(restored,'escape',{skill:'Атлетика'}).roll(14),/свободна/)
  assert.equal(row(restored).targets,undefined)
})

test('Acid and flames count elapsed turns, apply target defenses and allow no double roll',()=>{
  for(const [id,kind,count,sides] of [['giant-toad','swallowed',3,6],['giant-frog','swallowed',2,4],
    ['fire-elemental','burn',1,10],['magmin','burn',1,6]]){
    const h=setup(id,kind,{size:1})
    assert.equal(use(h,'damage'),undefined)
    advance14(h,2)
    assert.match(use(h,'damage',{defense:'other'}),/защиту/)
    const roll=use(h,'damage',{defense:'weak'})
    assert.deepEqual([roll.dice[0].count,roll.dice[0].sides],[count,sides])
    assert.match(roll.roll(...Array(count).fill(2)),new RegExp(count*4+' · Уязвимость'))
    assert.equal(roll.roll(...Array(count).fill(2)),undefined)
    assert.equal(first(h).due,1)
    assert.match(use(h,'damage',{defense:'immune'}).roll(...Array(count).fill(2)),/0 · Иммунитет/)
    assert.equal(use(h,'damage'),undefined)
    use(h,'release')
    assert.equal(first(h),undefined)
  }
})

test('Blood loss is not attack damage. The stirge detaches when accumulated loss reaches 10',()=>{
  const h=setup('stirge','drain')
  advance14(h,2)
  assert.doesNotMatch(act(h,'edit:0:0'),/Бросить атаку/)
  const attack=()=>act(h,'roll:0:0:attack',{weapon:0,mode0:'normal',ac0:10})
  assert.equal(attack(),undefined)
  assert.match(use(h,'damage',{defense:'immune'}).roll(2),/потеряно хитов<\/strong> 5/)
  assert.equal(first(copy(h)).lost,5)
  assert.match(use(h,'damage').roll(2),/отцепился/)
  assert.equal(row(h).targets,undefined)
  assert.equal(attack().dice[0].sides,20)
})

test('Frightened and poisoned can coexist, each has its own end of turn save and duration',()=>{
  const h=setup('quasit','fear')
  addTarget14(row(h),{kind:'poison',name:'<Орк>'})
  assert.equal(conjurationTime14(h),10)
  const visible=use(h,'repeat',{visible:true})
  assert.equal(visible.dice[0].count,2)
  assert.match(visible.roll(18,9),/сохраняется/)
  assert.equal(use(h,'repeat'),undefined)
  assert.equal(use(copy(h),'repeat'),undefined)
  assert.match(use(h,'repeat',{},1).roll(10),/Эффект снят/)
  advance14(h,1)
  assert.equal(first(h).left,9)
  const cancelled=use(h,'repeat',{mode:'adv',visible:true})
  assert.equal(cancelled.dice[0].count,1)
  advance14(h,9)
  assert.equal(cancelled.roll(11),undefined)
  assert.equal(first(h),undefined)
  assert.equal(conjurationTime14(h),0)
})

test('Hag fear, dust blindness and dryad charm use their own DC and trigger',()=>{
  for(const [id,kind,dc] of [['sea-hag','fear',11],['dust-mephit','blind',10],['dryad','charm',14]]){
    const h=setup(id,kind,{type:'humanoid'})
    if(kind==='charm')assert.match(use(h,'repeat'),/вред/)
    assert.match(use(h,'repeat',{hurt:true}).roll(dc-1),/сохраняется/)
    if(kind!=='charm')advance14(h,1)
    const result=use(h,'repeat',{hurt:true}).roll(dc)
    assert.match(result,/Эффект снят/)
    if(id!=='dust-mephit')assert.match(result,/24 часа/)
    assert.equal(row(h).targets,undefined)
  }
})

test('Awakening removes unconsciousness only and dismissed familiars cannot manipulate the target',()=>{
  const h=setup('pseudodragon','poison',{asleep:true})
  assert.equal(first(h).left,600)
  act(h,'dismiss:0:0')
  assert.equal(use(h,'wake'),undefined)
  assert.equal(use(h,'release'),undefined)
  advance14(h,9)
  act(h,'recall:0:0',{free:true})
  assert.match(use(h,'wake'),/Отравление сохраняется/)
  assert.deepEqual(first(copy(h)),{name:'<Орк>',kind:'poison',left:591})
  assert.equal(use(h,'repeat'),undefined)
  advance14(h,591)
  assert.equal(row(h).targets,undefined)
})

test('A hostile elemental cannot resolve pending damage. Changing form or losing a summon clears its targets',()=>{
  const h=setup('fire-elemental','burn')
  advance14(h,1)
  const pending=use(h,'damage')
  h.focus=null
  calculate14(h)
  assert.equal(pending.roll(6),undefined)
  assert.equal(use(h,'damage'),undefined)
  assert.doesNotMatch(act(h,'edit:0:0'),/target:0:0:damage/)
  const g=setup('giant-spider','web')
  addTarget14(row(g,1),{name:'Другой',kind:'web'})
  act(g,'profile:0:0',{species:'giant-spider'})
  assert.equal(first(g).hp,5)
  act(g,'profile:0:0',{species:'wolf'})
  assert.equal(first(g),undefined)
  act(g,'hurt:0:0',{amount:999})
  assert.equal(first(g).name,'Другой')
  advance14(g,600)
  assert.equal(g.conjuration,null)
})

test('Malformed imports cannot move target abilities between species or raise capacity, timers or DCs',()=>{
  const h=summon('giant-frog')
  row(h).targets=[null,{}, {kind:'constructor',name:'Ложь'},{kind:'web',name:'Маг'},
    {kind:'grip',name:'Цель',size:8},{kind:'swallowed',name:'Гигант',size:3},
    {kind:'grip',name:'  Орк ',size:2,escape:0},{kind:'grip',name:'Ещё',size:1},
    {kind:'swallowed',name:'Орк',size:1},{kind:'swallowed',name:'Гном',size:1,due:1e9}]
  assert.deepEqual(row(read14(h)).targets,[{kind:'grip',name:'Орк',size:2},{kind:'swallowed',name:'Гном',size:1,due:0}])
  const q=summon('quasit')
  row(q).targets=[{kind:'fear',left:11,name:'Враг'},{kind:'poison',left:0,name:'Маг'},{kind:'grip',name:'Орк',size:1}]
  assert.equal(row(read14(q)).targets,undefined)
})
