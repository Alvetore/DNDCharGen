import assert from 'node:assert/strict'
import test from 'node:test'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {readHero,createHero,calculate,changeMagicItem,rest,d20Test} from '../rules.js'
import {chargePools,fixedCharges,isLooseItem} from '../dnd-charges.js'
import {prepareItemAction} from '../dnd-gear-casting.js'
import {tickEffects} from '../dnd-effects.js'
import {endInvisibility} from '../dnd-session.js'
import {fromLss,toLss} from '../lss.js'
import {getText,makeText} from '../lss-common.js'
import {magicReaderTools} from '../views.js'

const entries=[...book.values()].filter(e=>e.magicItem)
const entry=name=>entries.find(e=>e.en===name)
const id=name=>entry(name).key
const stock=entries.filter(e=>chargePools(e,{})[0]?.supply)
const loose=entries.filter(isLooseItem)
const hero=(magicItems,extra={})=>readHero({...createHero(),race:3,bg:11,level:14,job:classes.findIndex(c=>c.id==='rogue'),subclass:0,magicItems,...extra})
const item=(h,name)=>calculate(h).magicGear.items.find(m=>m.id===id(name))
const start=(h,name,key)=>prepareItemAction(h,id(name),key)
const refuse=()=>{throw Error('unexpected roll')}
const pool=(h,name,action,amount,roll)=>changeMagicItem(h,id(name),'charges',{key:'charges',action,amount,roll})
const beads='Necklace of Fireballs',beans='Bag of Beans',ointment='Keoghtom’s Ointment'
const simple=name=>({key:id(name)})

test('supplies have their own units, legal starting rolls and bounds, never a free use or a recharge as a magic device',()=>{
  assert.equal(stock.length,14)
  assert.equal(loose.length,16)
  for(const e of stock){
    const h=hero([{key:e.key}]),p=item(h,e.en).pools[0]
    assert.ok(p.uses&&p.supply&&p.label!=='Заряды')
    assert.equal(fixedCharges(e),0)
    if(p.initial){
      const {count,sides,bonus}=p.initial
      const max=count*sides+bonus
      assert.equal(p.max,0)
      assert.ok(!pool(h,e.en,'recover',0,()=>sides+1))
      assert.ok(!pool(h,e.en,'initial',count+bonus-1))
      assert.ok(!pool(h,e.en,'initial',max+1))
      assert.ok(!pool(h,e.en,'initial','3'))
      assert.equal(h.magicItems[0].charges,undefined)
      const other=readHero(h)
      assert.ok(pool(other,e.en,'initial',max))
      assert.ok(pool(h,e.en,'recover',0,n=>n))
      assert.equal(h.magicItems[0].chargeLimit,max)
      assert.deepEqual(other.magicItems,h.magicItems)
      assert.ok(!pool(h,e.en,'initial',count+bonus))
    }
    const initial=h.magicItems[0].charges
    assert.ok(initial>0)
    assert.ok(pool(h,e.en,'adjust',-initial))
    assert.ok(!pool(h,e.en,'adjust',-1))
    assert.ok(item(h,e.en).pools[0].warning)
    rest(h,calculate(h),true)
    assert.equal(readHero(h).magicItems[0].charges,0,e.en)
    assert.equal(pool(h,e.en,'recover'),!!p.when)
    assert.equal(h.magicItems[0].charges,p.when?initial:0)
  }
})

test('necklace spends all declared beads, caps damage, and rejects stale or invalid rolls before payment',()=>{
  const h=hero([{key:id(beads),charges:9,chargeLimit:9}])
  assert.ok(calculate(h).jobs.some(j=>j.sub?.name==='Вор'))
  assert.equal(item(h,beads).equipped,false)
  assert.doesNotMatch(magicReaderTools(entry(beads),false,calculate(h)),/data-action="equip"|к6 Вора/)
  for(let n=1;n<=9;n++){
    const trial=readHero(h),plan=start(trial,beads,'throw'+n)
    const count=Math.min(12,7+n)
    assert.deepEqual(plan.dice.map(x=>[x.count,x.sides]),[[count,6]])
    const result=plan.apply(()=>3)
    assert.equal(result.total,count*3)
    assert.ok(result.result.endsWith('при успехе '+Math.floor(count*3/2)))
    assert.equal(plan.apply(refuse),undefined)
    assert.equal(trial.magicItems[0].charges,9-n)
  }
  assert.equal(start(h,beads,'throw10'),undefined)
  assert.equal(start(h,beads,'throw1').apply(()=>7),undefined)
  const plan=start(h,beads,'throw2')
  assert.ok(pool(h,beads,'adjust',-1))
  assert.equal(plan.apply(refuse),undefined)
  assert.equal(h.magicItems[0].charges,8)
  const replaced=start(h,beads,'throw2')
  h.magicItems[0]={...h.magicItems[0]}
  assert.equal(replaced.apply(refuse),undefined)
})

test('beans explode as one group, all d100 outcomes have descriptions, water and force have distinct saves',()=>{
  const h=hero([{key:id(beans),charges:12,chargeLimit:12},simple('Bead of Force'),{key:id('Dust of Dryness'),chargeLimit:10}])
  for(const n of [1,11]){
    const outcome=start(h,beans,'spill'+n).apply(()=>3)
    assert.equal(outcome.total,15)
    assert.match(outcome.result,/при успехе 7/)
  }
  assert.equal(start(h,beans,'plant'),undefined)
  const notes=new Set()
  for(let n=1;n<=100;n++){
    pool(h,beans,'adjust',1)
    notes.add(start(h,beans,'plant').apply(()=>n).note)
  }
  assert.equal(notes.size,12)
  const force=start(h,'Bead of Force','force').apply(()=>4)
  assert.equal(force.total,20)
  assert.doesNotMatch(force.result,/при успехе/)
  assert.equal(item(h,'Bead of Force'),undefined)
  assert.equal(start(h,'Dust of Dryness','dry').apply(()=>6).total,60)
  assert.ok(start(h,'Dust of Dryness','water').apply(refuse))
  assert.equal(h.magicItems.at(-1).charges,8)
})

test('ointment from an ally rescues at zero HP, clears only poison and maximizes healing under Beacon of Hope',()=>{
  const h=hero([{key:id(ointment),chargeLimit:4}],{damage:999,conditions:['poisoned','blinded'],deathFails:1,
    conditionRounds:{poisoned:10,blinded:4},buffs:[{kind:'hope',source:'Союзник',left:5}]})
  const hp=calculate(h).hp
  assert.equal(h.damage,hp)
  assert.equal(start(h,ointment,'ally'),undefined)
  const heal=start(h,ointment,'heal')
  assert.deepEqual(heal.dice,[])
  assert.equal(heal.apply(refuse).total,18)
  assert.equal(h.damage,hp-18)
  assert.equal(h.deathFails,0)
  assert.deepEqual(h.conditions,['blinded'])
  assert.deepEqual(h.conditionRounds,{blinded:4})
  assert.equal(start(h,ointment,'ally').apply(()=>4).total,10)
  assert.equal(h.damage,hp-18)
  h.buffs=[]
  assert.equal(start(h,ointment,'heal').apply(()=>0),undefined)
  assert.equal(h.magicItems[0].charges,2)
  assert.equal(start(h,ointment,'heal').apply(()=>8).total,18)
  assert.equal(h.damage,hp-36)
})

test('an invisible character and a strength buff survive reload, expire independently and leave unrelated sources untouched',()=>{
  const bracelet='Mythallar Bracelet',dust='Dust of Disappearance'
  const h=hero([simple(bracelet),simple(dust)])
  assert.ok(start(h,bracelet,'athletics').apply(refuse))
  assert.equal(h.buffs[0].left,10)
  assert.ok(start(h,dust,'disappear').apply(()=>4))
  const copy=readHero(h)
  assert.equal(copy.buffs.find(b=>b.kind==='invisible').left,80)
  assert.ok(calculate(copy).conditions.has('invisible'))
  endInvisibility(copy)
  assert.equal(copy.buffs.length,1)
  assert.equal(d20Test(calculate(copy),'skill','Атлетика',()=>10).rolls.length,2)
  assert.equal(d20Test(calculate(copy),'skill','Акробатика',()=>10).rolls.length,1)
  tickEffects(copy,10)
  assert.equal(d20Test(calculate(copy),'skill','Атлетика',()=>10).rolls.length,1)
  h.buffs=Array.from({length:30},(_,i)=>({kind:'bless',source:String(i),left:10}))
  assert.equal(start(h,bracelet,'athletics'),undefined)
  assert.equal(h.magicItems[0].charges,2)
})

test('the mystery key vanishes only on success and a single-use replica is a separate item',()=>{
  const key=id('Mystery Key')
  const h=hero([{key,quantity:2}],{job:classes.findIndex(c=>c.id==='artificer'),
    replicas:{plans:[key],items:[{key,copy:1}]}})
  assert.equal(prepareItemAction(h,key,'unlock').apply(()=>0),undefined)
  assert.ok(prepareItemAction(h,key,'unlock').apply(()=>6).keep)
  assert.equal(h.magicItems[0].quantity,2)
  assert.ok(prepareItemAction(h,key,'unlock').apply(()=>5))
  assert.equal(item(h,'Mystery Key').quantity,1)
  assert.ok(prepareItemAction(h,'replica-1','unlock').apply(()=>1))
  assert.equal(prepareItemAction(readHero(h),'replica-1','unlock'),undefined)
  assert.equal(item(h,'Mystery Key').quantity,1)
  assert.ok(prepareItemAction(h,key,'unlock').apply(()=>4))
  assert.equal(h.magicItems.length,0)
  assert.equal(h.replicas.items[0].charges,0)
})

test('animal links resolve for all 24 rolls, and changing a table or liquid never replenishes daily uses',()=>{
  const bag='Bag of Tricks',jug='Alchemy Jug',h=hero([simple(bag),simple(jug)])
  const names=new Set()
  for(let i=0;i<3;i++)for(let n=1;n<=8;n++){
    const outcome=start(readHero(h),bag,'animal'+i).apply(()=>n)
    names.add(book.get(outcome.creature).name)
  }
  assert.equal(names.size,24)
  for(let i=0;i<3;i++)assert.ok(start(h,bag,'animal'+i).apply(()=>1))
  assert.equal(start(h,bag,'animal0'),undefined)
  assert.equal(item(h,jug).actions.length,10)
  assert.ok(start(h,jug,'liquid1').apply(refuse))
  assert.equal(start(h,jug,'liquid0'),undefined)
  assert.ok(pool(h,bag,'recover'))
  assert.equal(h.magicItems[0].charges,3)
  assert.equal(h.magicItems[1].charges,0)
})

test('all loose items work in the bag, while worn items check equipment and attunement',()=>{
  for(const e of loose){
    const h=hero([{key:e.key,quantity:2}])
    const actions=item(h,e.en).actions
    assert.ok(actions.length,e.en)
    for(const action of actions){
      const copy=readHero(h)
      assert.ok(prepareItemAction(copy,e.key,action.key).apply(()=>1),e.en)
      assert.equal(item(copy,e.en).quantity,1,e.en)
    }
  }
  for(const name of ["Mage's Manacle",'Rod of Rulership']){
    const h=hero([simple(name)])
    assert.equal(start(h,name,'use'),undefined)
    assert.ok(changeMagicItem(h,id(name),'equip'))
    if(entry(name).attune){
      assert.equal(start(h,name,'use'),undefined)
      assert.ok(changeMagicItem(h,id(name),'attune'))
    }
    assert.ok(start(h,name,'use').apply(refuse))
    assert.equal(start(h,name,'use'),undefined)
  }
})

test('all new units and stacks round-trip through LSS with and without forge24, including zeros and external edits',()=>{
  const h=hero([...stock.map(e=>({key:e.key})),...loose.map(e=>({key:e.key,quantity:3}))])
  for(const e of stock){
    const p=item(h,e.en).pools[0]
    if(p.initial)assert.ok(pool(h,e.en,'recover',0,()=>2))
    assert.ok(pool(h,e.en,'adjust',-1))
  }
  const file=toLss(h),data=JSON.parse(file.data)
  assert.equal(file.forge24TextVersion,12)
  const counters=Object.values(data.resources).filter(r=>r.location==='items')
  assert.equal(counters.length,stock.length)
  assert.ok(counters.every(r=>!r.name.startsWith('Заряды · ')&&!r.isShortRest&&!r.isLongRest))
  assert.deepEqual(fromLss(file).hero.magicItems,h.magicItems)
  counters.find(r=>r.name==='Бусины · Ожерелье огненных шаров').current=0
  h.magicItems.find(m=>m.key===id(beads)).charges=0
  for(const src of [{...file,data:JSON.stringify(data)},{...file,forge24:undefined,data:JSON.stringify(data)},data]){
    const copy=fromLss(src).hero
    assert.deepEqual(copy.magicItems,h.magicItems)
    assert.equal(copy.resources.length,0)
  }
})

test('v6 unmarked items are not duplicated on import and personal text with an identical name survives',()=>{
  const name=entry(beads).name
  const h=hero([simple(beads),simple('Bead of Force')],{blocks:[{key:'items',title:'Предметы',text:name+'\nЗаметка'}]})
  const file=toLss(h),data=JSON.parse(file.data)
  file.forge24TextVersion=6
  data.text.items=makeText('items',[name,'Правка',name,entry('Bead of Force').name])
  file.data=JSON.stringify(data)
  const copy=fromLss(file).hero
  assert.deepEqual(copy.magicItems,h.magicItems)
  assert.equal(copy.blocks.find(b=>b.key==='items').text,name+'\nПравка')
  assert.equal(getText(JSON.parse(toLss(copy).data),'items').split('\n').filter(row=>row===name).length,1)
  assert.equal(fromLss(data).hero.magicItems.length,0)
})
