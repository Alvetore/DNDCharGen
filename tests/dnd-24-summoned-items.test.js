import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {calculate,changeMagicItem,createHero,readHero,rest} from '../rules.js'
import {prepareItemAction} from '../dnd-gear-casting.js'
import {applyCast,stopFocus} from '../dnd-session.js'
import {changeSummonHP,dismissSummon,saveSummon,summonStats} from '../dnd-summons.js'
import {tickEffects} from '../dnd-effects.js'

const hour=600,day=24*hour
const items=new Map([...book.values()].filter(e=>e.magicItem).map(e=>[parseInt(e.key.slice(6)),e.key]))
const key=id=>typeof id==='string'?id:items.get(id)
const job=id=>classes.findIndex(c=>c.id===id)
const thief={job:job('rogue'),subclass:classes[job('rogue')].sub.findIndex(s=>s.name==='Вор')}
const hero=(ids,extra={})=>readHero({...createHero(),race:2,bg:11,level:14,job:job('wizard'),armor:'none',shield:'no',
  wow:false,wowRace:false,wowJob:false,magicItems:ids.map(id=>({key:key(id)})),...extra})
const reload=h=>readHero(JSON.parse(JSON.stringify(h)))
const replicas=ids=>({job:job('artificer'),replicas:{plans:ids.map(key),items:ids.map((id,i)=>({key:key(id),copy:i+1}))}})
const plan=(h,id,choice='summon')=>prepareItemAction(h,key(id),choice)
const recover=(h,id)=>changeMagicItem(h,key(id),'charges',{key:'charges',action:'recover'})
const stats=(h,i=0)=>summonStats(calculate(h),h.summons[i])
const noDice=()=>assert.fail('unexpected roll')
function use(h,id,choice,...faces){
  const action=plan(h,id,choice)
  assert.ok(action,key(id)+' '+(choice||'summon'))
  const count=h.summons.length
  assert.deepEqual(action.dice.map(d=>d.count),faces.map(()=>1))
  assert.ok(action.apply(()=>faces.length?faces.shift():noDice())?.summoned)
  assert.equal(faces.length,0)
  assert.equal(action.apply(noDice),undefined)
  assert.equal(h.summons.length,count+1)
  return h.summons[count]
}

const elements=[[15878,'21167-air-elemental'],[15865,'21618-water-elemental'],
  [15868,'21304-fire-elemental'],[16123,'21290-earth-elemental']]
test('four elemental vessels, the fork and the attuned axe use their own dawn power without concentration',()=>{
  for(const [id,creature] of [...elements,[17496,'27185-eldritch-eddy'],[5389,'21290-earth-elemental']]){
    const h=hero([id],thief)
    if(id===5389){
      assert.equal(plan(h,id),undefined)
      assert.ok(changeMagicItem(h,key(id),'equip'))
      assert.equal(plan(h,id),undefined)
      assert.ok(changeMagicItem(h,key(id),'attune'))
    }
    applyCast(h,spells.find(s=>s.en==='Web'),2)
    const focus=structuredClone(h.focus)
    const pending=plan(h,id)
    const row=use(h,id)
    assert.equal(pending.apply(noDice),undefined)
    assert.equal(row.key,'bestiary/'+creature)
    assert.ok(!row.bound&&!row.slotted)
    assert.deepEqual(h.focus,focus)
    assert.deepEqual(h.spent,{})
    stopFocus(h)
    tickEffects(h,(id===5389?day:hour)-1)
    const back=reload(h)
    assert.equal(stats(back).current,book.get(row.key).hp)
    tickEffects(back)
    assert.equal(back.summons.length,0)
    for(const long of [false,true])rest(back,calculate(back),long)
    assert.equal(plan(back,id),undefined)
    assert.equal(changeMagicItem(back,key(id),'resetPowers','dusk'),false)
    assert.ok(changeMagicItem(back,key(id),'resetPowers','dawn'))
    use(back,id)
  }
})

test('a replica and the original have independent uses and dawn refreshes',()=>{
  const h=hero([15865],replicas([15865]))
  use(h,'replica-1')
  assert.equal(plan(h,'replica-1'),undefined)
  use(h,15865)
  const back=reload(h)
  assert.equal(back.summons.length,2)
  assert.ok(changeMagicItem(back,'replica-1','resetPowers','dawn'))
  assert.equal(plan(back,15865),undefined)
  use(back,'replica-1')
  assert.ok(changeMagicItem(back,key(15865),'resetPowers','dawn'))
  assert.equal(plan(back,'replica-1'),undefined)
  assert.ok(plan(back,15865))
})

test('all 24 bag results use a d8 and a fuzzy object, never a Thief charge roll',()=>{
  const animals=[
    ['21620-weasel','21340-giant-rat','19821-badger','19841-boar','21486-panther','19988-giant-badger','19983-dire-wolf','21332-giant-elk'],
    ['21518-rat','21484-owl','21445-mastiff','21365-goat','21335-giant-goat','21326-giant-boar','21431-lion','19977-brown-bear'],
    ['21414-jackal','19838-ape','21198-baboon','21195-axe-beak','19840-black-bear','21350-giant-weasel','21336-giant-hyena','21588-tiger']
  ]
  for(const [color,table] of animals.entries())for(const [i,id] of table.entries()){
    const h=hero([15849],thief),choice='animal'+color
    assert.deepEqual(plan(h,15849,choice).dice.map(d=>d.sides),[8])
    assert.equal(use(h,15849,choice,i+1).key,'bestiary/'+id)
    assert.equal(h.magicItems[0].charges,2)
    assert.equal(reload(h).summons[0].key,'bestiary/'+id)
  }
})

test('a manual refill to 3/3 still allows dawn to dismiss only that bag’s animals',()=>{
  const h=hero([15849],replicas([15849]))
  const ids=[key(15849),'replica-1']
  for(const id of ids){
    use(h,id,'animal0',1)
    assert.ok(changeMagicItem(h,id,'charges',{key:'charges',action:'adjust',amount:1}))
  }
  const back=reload(h)
  const pool=id=>calculate(back).magicGear.items.find(m=>m.id===id).pools[0]
  for(const id of ids){
    assert.equal(pool(id).left,3)
    assert.ok(pool(id).ready)
    assert.equal(changeMagicItem(back,id,'charges',{key:'wrong',action:'recover'}),false)
    assert.ok(recover(back,id))
    assert.equal(pool(id).left,3)
    assert.equal(pool(id).ready,false)
    assert.equal(recover(back,id),false)
    assert.equal(back.summons.length,id===ids[0]?1:0)
  }
})

test('recovering one bag at dawn removes only its own animals, including after reload',()=>{
  const h=hero([15849,15952],replicas([15849]))
  for(const face of [1,3,7])use(h,15849,'animal0',face)
  assert.equal(plan(h,15849,'animal0'),undefined)
  use(h,'replica-1','animal1',1)
  tickEffects(h,day)
  use(h,15952,'Крыса')
  const back=reload(h)
  assert.equal(back.summons.length,5)
  assert.ok(recover(back,15849))
  assert.equal(back.magicItems[0].charges,3)
  assert.equal(back.replicas.items[0].charges,2)
  assert.deepEqual(back.summons.map(s=>s.key),['bestiary/21518-rat','bestiary/21518-rat'])
  assert.equal(recover(back,15849),false)
  assert.ok(recover(back,'replica-1'))
  assert.equal(back.summons.length,1)
  tickEffects(back,hour)
  assert.equal(back.summons.length,0)
})

test('vermin last at most an hour, use real charges, and can benefit from Use Magic Device',()=>{
  const h=hero([15952],thief)
  assert.deepEqual(plan(h,15952,'Крыса').dice.map(d=>d.sides),[6])
  assert.equal(use(h,15952,'Летучая мышь',6).key,'bestiary/19839-bat')
  assert.equal(h.magicItems[0].charges,3)
  assert.equal(use(h,15952,'Лягушка',2).key,'bestiary/19987-frog')
  assert.equal(use(h,15952,'Крыса',5).key,'bestiary/21518-rat')
  assert.equal(h.magicItems[0].charges,1)
  assert.ok(changeSummonHP(h,calculate(h),1,-1))
  tickEffects(h,hour-1)
  const back=reload(h)
  assert.equal(back.summons.length,2)
  use(back,15952,'Крыса',1)
  assert.equal(plan(back,15952,'Крыса'),undefined)
  tickEffects(back)
  assert.equal(back.summons.length,1)
  assert.ok(recover(back,15952))
  assert.equal(back.magicItems[0].charges,3)
  assert.equal(back.summons.length,1)
})

test('the handbell rolls one d6 for the wait from use, independently of the summoned magen',()=>{
  for(const days of [1,3,6]){
    const h=hero([17498],thief)
    assert.deepEqual(plan(h,17498).dice.map(d=>d.sides),[6])
    assert.equal(use(h,17498,'summon',days).key,'bestiary/27187-terran-magen')
    tickEffects(h,hour-1)
    const back=reload(h)
    assert.equal(stats(back).current,121)
    tickEffects(back)
    assert.equal(back.summons.length,0)
    tickEffects(back,days*day-hour-1)
    assert.equal(plan(back,17498),undefined)
    tickEffects(back)
    use(back,17498,'summon',1)
  }
})

test('each elemental gem consumes one stone and the creature uses its own damage defenses',()=>{
  const h=hero([15920],{...thief,magicItems:[{key:key(15920),quantity:4}]})
  const stale=plan(h,15920,elements[0][1])
  for(const [i,[,id]] of elements.entries()){
    assert.equal(use(h,15920,id).key,'bestiary/'+id)
    if(!i)assert.equal(stale.apply(noDice),undefined)
  }
  assert.equal(h.magicItems.length,0)
  const back=reload(h)
  for(const [i,type,expected] of [[0,'Электричество',4],[1,'Кислота',4],[2,'Огонь',0],[3,'Звук',18]]){
    assert.ok(changeSummonHP(back,calculate(back),i,-9,type))
    assert.ok(changeSummonHP(back,calculate(back),i,-9,'Яд'))
    assert.equal(stats(back,i).lost,expected)
  }
  tickEffects(back,hour-1)
  assert.equal(back.summons.length,4)
  tickEffects(back)
  assert.equal(back.summons.length,0)
})

test('a spent gem leaves a bestiary-backed summon with its original damage and remaining lifetime',()=>{
  const h=hero([15920])
  const row=use(h,15920,'21618-water-elemental')
  assert.ok(changeSummonHP(h,calculate(h),0,-5))
  tickEffects(h,123)
  assert.equal(saveSummon(h,calculate(h),{...row}),false)
  assert.equal(saveSummon(h,calculate(h),{...row,fromItem:''},0),false)
  const load=changes=>readHero({...h,summons:[{...row,...changes}]}).summons
  assert.deepEqual(load({name:'Подмена',ac:30,hp:500,attack:30,damage:'8к12',bound:true,slotted:true}),[row])
  for(const bad of [{left:0},{left:hour+1},{left:1.5},{lost:row.hp},{key:'bestiary/21421-kraken'},{itemChoice:'unknown'}])
    assert.deepEqual(load(bad),[])
  const back=reload(h)
  tickEffects(back,hour-124)
  assert.equal(stats(back).lost,5)
  tickEffects(back)
  assert.deepEqual(back.summons,[])
})

test('each of the seven titan scroll choices summons a hostile creature until it reaches zero HP',()=>{
  const titans=['21179-animal-lord','21220-blob-of-annihilation','21252-colossus','21292-elemental-cataclysm',
    '21297-empyrean','21421-kraken','21585-tarrasque']
  for(const id of titans){
    const h=hero([16092],thief)
    assert.equal(plan(h,16092,'21167-air-elemental'),undefined)
    const row=use(h,16092,id)
    assert.equal(h.magicItems.length,0)
    assert.equal(row.key,'bestiary/'+id)
    const back=reload(h)
    tickEffects(back,30*day)
    assert.equal(back.summons[0].hostile,true)
    assert.equal(stats(back).hp,book.get(row.key).hp)
    assert.ok(changeSummonHP(back,calculate(back),0,-stats(back).hp))
    assert.equal(back.summons.length,0)
  }
})

test('invalid rolls, canceled dialogs, stale choices and blocked actions leave no creature or expense',()=>{
  for(const [id,choice,sides] of [[15849,'animal0',8],[17498,'summon',6],[15952,'Крыса',6]]){
    const h=hero([id],thief)
    const before=structuredClone(h.magicItems)
    const canceled=plan(h,id,choice)
    assert.ok(canceled)
    assert.equal(plan(h,id,'__proto__'),undefined)
    for(const face of [0,sides+1,1.5,NaN])assert.equal(plan(h,id,choice).apply(()=>face),undefined)
    assert.deepEqual(h.magicItems,before)
    h.magicItems[0]={...h.magicItems[0]}
    assert.equal(canceled.apply(noDice),undefined)
    const pending=plan(h,id,choice)
    h.conditions=['incapacitated']
    assert.equal(pending.apply(noDice),undefined)
    assert.equal(plan(h,id,choice),undefined)
    assert.deepEqual(h.magicItems,before)
    assert.equal(h.summons.length,0)
  }
})

test('the last summon slot is rechecked before spending a stone or a daily use',()=>{
  const h=hero([15865,15920,17498],{summons:Array.from({length:19},()=>({name:'Спутник',hp:5,ac:10}))})
  const stone=plan(h,15920,elements[0][1]),bowl=plan(h,15865)
  use(h,17498,'summon',2)
  assert.equal(h.summons.length,20)
  assert.equal(stone.apply(noDice),undefined)
  assert.equal(bowl.apply(noDice),undefined)
  assert.equal(plan(h,15865),undefined)
  assert.ok(dismissSummon(h,0))
  use(h,15920,elements[0][1])
  assert.ok(dismissSummon(h,0))
  use(h,15865)
  assert.equal(h.summons.length,20)
})

test('generic figurines and horns convert only to available variants in their own family',()=>{
  const h=hero([16865,15964,17784])
  const choose=(from,to)=>changeMagicItem(h,key(from),'specifySummon',key(to))
  for(const [from,to] of [[16865,17414],[15964,17784],[16865,17784],[16865,22140],[15964,15865]])
    assert.equal(choose(from,to),false)
  assert.ok(choose(15964,17414))
  assert.ok(choose(16865,17786))
  assert.equal(h.magicItems[0].charges,24)
  assert.equal(choose(15964,17417),false)
  const back=reload(h)
  assert.ok(plan(back,17414))
  assert.ok(plan(back,17786,'travail'))
  const wow=hero([16865],{wow:true})
  assert.ok(changeMagicItem(wow,key(16865),'specifySummon',key(22140)))
  assert.ok(plan(wow,22140))
})
