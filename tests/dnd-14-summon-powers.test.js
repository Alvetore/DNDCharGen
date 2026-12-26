import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {cast14} from '../dnd-14-magic.js'
import {conjurationAction14} from '../dnd-14-conjuration-views.js'
import {advance14} from '../dnd-14-effects.js'
import {conjurationTime14} from '../dnd-14-conjuration.js'
import {fromLss,toLss} from '../lss.js'

const val=value=>({value:String(value),valueAsNumber:Number(value)})
const yes={checked:true},confirmed={confirmed:yes},event={confirm:yes}
const row=(h,j=0)=>h.conjuration.groups[0].creatures[j]
const save={modifier:val(2),mode:val('adv'),defense:val('resist'),victim:val('А')}
function act(h,key,elements={},attrs={}){
  const alert={}
  const target={form:{elements,querySelector:()=>alert},...attrs}
  const render=()=>calculate14(h)
  const tools={render,show:(_,html)=>html,done:message=>{render();return message},
    askDice:(label,dice,done)=>({label,dice,roll:(...faces)=>done(()=>faces.shift())})}
  return conjurationAction14(h,render(),key,target,tools)??alert.textContent
}
function summon(id,species,choice){
  const [job,n,method]=id==='find-familiar'?['warlock',3,'ritual']:
    id==='conjure-celestial'?['cleric',17,'slot9']:
    ['druid',11,id==='conjure-elemental'?'slot5':id==='conjure-animals'?'slot3':'slot4']
  const h=read14({...create14(),name:'Тест',level:n,path:Array(n).fill(job),
    picks:{[job+'_prepared']:[id]},choices:job==='warlock'?{pact:'Договор цепи'}:{}})
  assert.ok(cast14(h,calculate14(h),job,id,method),id)
  if(choice!=null)act(h,'pick:0',{choice:val(choice)})
  act(h,'fill:0',{species:val(species)})
  assert.equal(row(h).form,species)
  return h
}
function saved(h){
  const copy=fromLss(toLss(h)).hero
  assert.deepEqual(copy.conjuration,h.conjuration)
  assert.deepEqual(read14(JSON.parse(JSON.stringify(h))).conjuration,h.conjuration)
  return copy
}
const ice=()=>summon('conjure-minor-elementals','ice-mephit',2)
const dog=()=>summon('conjure-woodland-beings','blink-dog',3)
const celestial=()=>summon('conjure-celestial','unicorn')

test('Each recharge threshold applies once per turn after a real attack, breath or teleport',()=>{
  for(const [species,min] of [['giant-spider',5],['blink-dog',4],['air-elemental',4],['water-elemental',4],
    ['dust-mephit',6],['ice-mephit',6],['steam-mephit',6],['magma-mephit',6]]){
    const h=species==='giant-spider'?summon('conjure-animals',species,1):species==='blink-dog'?dog():
      species.endsWith('-elemental')?summon('conjure-elemental',species):summon('conjure-minor-elementals',species,2)
    if(species==='giant-spider'){
      const attack=act(h,'roll:0:0:attack',{weapon:val(1),mode0:val('normal'),ac0:val(10)})
      assert.match(attack.roll(1),/Промах/)
    }else if(species==='blink-dog')act(h,'teleport:0:0',{distance:val(40),...confirmed})
    else act(h,'area:0:0',{occupied:val(0)}).roll?.(2,2,2)
    assert.equal(row(h).recharge,'spent',species)
    assert.equal(act(h,'recharge:0:0'),undefined)
    assert.equal(act(h,'short:0:0',event),undefined)
    advance14(h,10)
    const copy=saved(h)
    assert.equal(row(copy).recharge,'roll')
    const stale=act(copy,'recharge:0:0')
    assert.equal(stale.roll(7),undefined)
    assert.equal(row(copy).recharge,'roll')
    const action=act(copy,'recharge:0:0')
    assert.match(action.roll(min-1),/следующий ход/)
    assert.equal(act(copy,'recharge:0:0'),undefined)
    assert.equal(stale.roll(6),undefined)
    advance14(copy,1)
    assert.equal(action.roll(6),undefined)
    assert.match(act(copy,'recharge:0:0').roll(min),/Действие готово/)
    assert.equal(row(copy).recharge,undefined)
  }
})

test('Breath is spent per creature on a valid roll and the same damage feeds individual saves',()=>{
  const h=ice(),cancelled=act(h,'area:0:0')
  assert.equal(row(h).recharge,undefined)
  assert.equal(cancelled.roll(4,5),undefined)
  assert.match(act(h,'area:0:0').roll(4,4),/Общий бросок/)
  assert.equal(cancelled.roll(2,2),undefined)
  assert.equal(row(h).recharge,'spent')
  assert.equal(row(h,1).recharge,undefined)
  assert.equal(act(h,'area:0:0'),undefined)
  const first=act(h,'zone:save',save)
  assert.equal(first.dice[0].count,2)
  assert.match(first.roll(1,8),/Успех.*холод.*2 · Сопротивление/s)
  assert.match(act(h,'zone:save',save),/уже проверена/)
  assert.match(act(h,'zone:save',{...save,victim:val('Б')}).roll(2,3),/Провал.*холод.*4 · Сопротивление/s)
  assert.match(act(h,'zone:finish'),/целей · 2/)
  assert.equal(act(h,'zone:save',save),undefined)
  assert.equal(act(saved(h),'zone:save',save),undefined)
})

test('Removing a mephit opens a separate decision about death and preserves its neighbours',()=>{
  for(const [op,fields] of [['hurt',{amount:val(500)}],['remove',event]]){
    const h=ice()
    act(h,'area:0:1').roll(4,3)
    assert.match(act(h,op+':0:0',fields),/zone:burst/)
    assert.equal(row(h).recharge,'spent')
    assert.match(act(h,'zone:burst'),/Подтвердите/)
    const burst=act(h,'zone:burst',{death:yes})
    assert.match(burst.roll(8),/рубящий/)
    assert.equal(act(h,'zone:burst',{death:yes}),undefined)
    assert.equal(h.conjuration.groups[0].creatures.length,3)
  }
})

test('A salamander automatically hits its existing captive with both damage types but no new grapple',()=>{
  const h=summon('conjure-elemental','salamander')
  assert.match(act(h,'roll:0:0:tail'),/Подтвердите захват/)
  const tail=act(h,'roll:0:0:tail',{held:yes})
  assert.deepEqual(tail.dice.map(d=>[d.count,d.sides,d.bonus]),[[2,6,4],[2,6,0]])
  const result=tail.roll(1,1,1,1)
  assert.match(result,/дробящий.*огонь/s)
  assert.doesNotMatch(result,/освобождение|Промах/)
  assert.equal(act(ice(),'roll:0:0:tail',{held:yes}),undefined)
})

test('A lost elemental cannot resolve a delayed ability or roll for the caster',()=>{
  const h=summon('conjure-elemental','air-elemental')
  const wind=act(h,'area:0:0')
  h.focus=null
  calculate14(h)
  assert.equal(wind.roll(2,3,4),undefined)
  assert.equal(act(h,'area:0:0'),undefined)
  assert.equal(row(h).recharge,undefined)
  assert.doesNotMatch(act(h,'edit:0:0'),/area:0:0/)
})

test('Changing species retains wounds but drops unrelated powers, identical selection keeps costs',()=>{
  const h=dog()
  act(h,'hurt:0:0',{amount:val(3)})
  const hp=row(h).hp
  assert.match(act(h,'teleport:0:0',{distance:val(41),...confirmed}),/расстояние/)
  assert.match(act(h,'teleport:0:0',{distance:val(40)}),/Подтвердите/)
  assert.match(act(h,'teleport:0:0',{distance:val(40),...confirmed}),/укус/)
  act(h,'profile:0:0',{species:val('blink-dog')})
  assert.equal(row(h).recharge,'spent')
  advance14(h,1)
  const roll=act(h,'recharge:0:0')
  act(h,'profile:0:0',{species:val('sprite')})
  assert.equal(roll.roll(1),undefined)
  assert.equal(row(h).hp,hp)
  assert.equal(row(h).recharge,undefined)
  assert.equal(act(h,'teleport:0:0',{distance:val(1),...confirmed}),undefined)
  Object.assign(row(h),{touches:3,teleported:true,scare:true,ink:true,cloud:9,recharge:'roll'})
  assert.deepEqual(row(read14(h)),{name:'',form:'sprite',hp,temp:0})
})

test('Ink radius follows the creature. Cloud time and rest are independent of its remaining use',()=>{
  for(const [species,radius] of [['octopus',5],['giant-octopus',20]]){
    const familiar=species==='octopus'
    const h=familiar?summon('find-familiar',species):summon('conjure-animals',species,1)
    assert.match(act(h,'ink:0:0'),/под водой/)
    assert.match(act(h,'ink:0:0',{underwater:yes}),new RegExp(radius+' фт'))
    if(familiar)assert.equal(conjurationTime14(h),10)
    advance14(h,9)
    const copy=saved(h)
    assert.equal(row(copy).cloud,1)
    if(familiar)advance14(copy,1)
    else act(copy,'clearink:0:0')
    assert.equal(row(copy).cloud,undefined)
    assert.equal(act(copy,'ink:0:0',{underwater:yes}),undefined)
    if(familiar){
      assert.match(act(copy,'short:0:0'),/Подтвердите/)
      act(copy,'short:0:0',event)
      assert.equal(row(copy).ink,undefined)
      assert.equal(conjurationTime14(copy),0)
    }
  }
})

test('A quasit spends Scare on a successful save, not on cancel, and rests separately',()=>{
  const h=summon('find-familiar','quasit'),fields={...save,distance:val(20)}
  const scare=()=>act(h,'fey:0:0:scare',fields)
  const pending=scare()
  act(h,'dismiss:0:0')
  assert.equal(pending.roll(20,19),undefined)
  assert.equal(scare(),undefined)
  act(h,'recall:0:0',{free:yes})
  assert.match(scare().roll(15,9),/избежала/)
  advance14(h,14400)
  assert.equal(row(saved(h)).scare,true)
  assert.equal(scare(),undefined)
  assert.equal(act(h,'short:0:0',event),undefined)
  act(h,'rest:0:0',event)
  assert.equal(row(h).scare,undefined)
  assert.match(scare().roll(1,2),/помехой/)
})

test('Unicorn heals the hero only on request, up to three touches and one teleport per summon',()=>{
  const h=celestial()
  h.damage=12
  h.conditions=['poisoned','blinded']
  const touch=()=>act(h,'touch:0:0',{...confirmed,self:yes})
  assert.match(act(h,'touch:0:0'),/Подтвердите/)
  const pending=touch()
  assert.equal(pending.roll(1,9),undefined)
  assert.equal(row(h).touches,undefined)
  assert.match(touch().roll(3,4),/Восстановлено герою/)
  assert.equal(h.damage,3)
  assert.deepEqual(h.conditions,['blinded'])
  assert.equal(pending.roll(1,1),undefined)
  act(h,'touch:0:0',confirmed).roll(8,8)
  assert.equal(h.damage,3)
  touch().roll(8,8)
  assert.equal(h.damage,0)
  assert.equal(touch(),undefined)
  const trip=(distance,allies)=>act(h,'teleport:0:0',{...confirmed,distance:val(distance),allies:val(allies)})
  assert.match(trip(5281,3),/расстояние/)
  assert.match(trip(5280,4),/спутников/)
  assert.match(trip(5280,3),/вместе с единорогом/)
  assert.equal(trip(1,0),undefined)
  const copy=saved(h)
  assert.equal(row(copy).teleported,true)
  assert.equal(row(copy).touches,3)
  assert.equal(act(copy,'rest:0:0',event),undefined)
})
