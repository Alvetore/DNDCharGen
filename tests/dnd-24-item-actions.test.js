import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {calculate,changeMagicItem,createHero,readHero,rest} from '../rules.js'
import {prepareItemAction,prepareItemEffect} from '../dnd-gear-casting.js'
import {finishItemRoll} from '../dnd-item-actions.js'
import {recoveryOptions} from '../dnd-item-recovery.js'
import {magicReaderTools,summonMenu} from '../views.js'
import {toLss,fromLss} from '../lss.js'
import {getText,makeText} from '../lss-common.js'

const items=[...book.values()].filter(e=>e.magicItem)
const entry=en=>items.find(e=>e.en===en)
const hero=(en,job='wizard',extra={})=>{
  const e=entry(en)
  return readHero({...createHero(),race:3,bg:11,level:14,job:classes.findIndex(c=>c.id===job),
    subclass:0,magicItems:[{key:e.key,equipped:true}],attunements:e.attune?[{name:e.name,checked:true}]:[],...extra})
}
const plan=(h,key)=>prepareItemAction(h,h.magicItems[0].key,key)
const use=(h,key,...faces)=>{
  const p=plan(h,key)
  assert.ok(p,key)
  const result=p.apply(()=>faces.shift())
  assert.equal(faces.length,0)
  return result
}
const controls=h=>magicReaderTools(book.get(h.magicItems[0].key),false,calculate(h))

test('each immediate choice has a control, spends exactly its listed price once and keeps slots',()=>{
  let total=0,count=0
  for(const entry of items.filter(e=>e.fields.Заряды)){
    const h=hero(entry.en),d=calculate(h),item=d.magicGear.items[0]
    if(!item.actions?.length)continue
    count++
    assert.match(controls(h),/data-action="itemAction"/)
    const keys=item.actions.map(o=>o.key)
    assert.equal(new Set(keys).size,keys.length,entry.en)
    for(const action of item.actions){
      const copy=readHero(h),record=copy.magicItems[0],before=record.charges
      const p=plan(copy,action.key)
      const result=p.apply(n=>n)
      assert.ok(result?.label&&result.spent,entry.en)
      if(entry.en==='Hat of Vermin'){
        assert.ok(result.summoned)
        const text=result.note+summonMenu(copy,calculate(copy))
        assert.equal(text.match(/Пытается сбежать и не подчиняется вам/g)?.length,1)
      }else assert.ok(result.note,entry.en)
      assert.equal(p.apply(()=>1),undefined)
      assert.equal(record.charges,before-action.cost,entry.en)
      assert.equal(readHero(copy).magicItems[0].charges,record.charges)
      assert.deepEqual(copy.spent,h.spent)
      total++
    }
  }
  assert.deepEqual([count,total],[24,77])
})

test('the cone halves odd totals, critical hits double dice and the ram uses a fixed bonus per charge',()=>{
  const teeth=hero('Wand of Teeth')
  const outcome=use(teeth,'cone3',1,5,7)
  assert.equal(outcome.total,13)
  assert.match(outcome.result,/при успехе 6/)
  assert.match(outcome.note,/Отравлена/)
  const hit=hero('Staff of Withering')
  assert.equal(use(hit,'critical',2,5,10,7).total,24)
  assert.equal(hit.magicItems[0].charges,2)
  const ram=hero('Ring of the Ram')
  assert.equal(use(ram,'break2',8).total,18)
  assert.equal(plan(ram,'ram2'),undefined)
  const attack=use(ram,'ram1')
  assert.equal(attack.ram,true)
  assert.match(attack.note,/5 фт/)
  assert.equal(plan(ram,'ram1'),undefined)
})

test('invalid rolls, stale choices and replaced equipment do not partially spend charges',()=>{
  const h=hero('Wand of Teeth','rogue')
  const canceled=plan(h,'cone3')
  assert.deepEqual(canceled.dice.map(x=>[x.count,x.sides]),[[3,8],[1,6]])
  assert.equal(plan(h,'__proto__'),undefined)
  assert.equal(plan(h,'cone4'),undefined)
  assert.equal(use(h,'cone3',1,9,3),undefined)
  assert.equal(use(h,'cone3',2,3,4,0),undefined)
  assert.equal(h.magicItems[0].charges,10)
  assert.match(use(h,'cone3',2,3,4,6).spent,/сохранены/)
  assert.equal(h.magicItems[0].charges,10)
  assert.equal(use(h,'cone3',6,7,8,2).total,21)
  assert.equal(canceled.apply(()=>1),undefined)
  assert.equal(h.magicItems[0].charges,7)
  for(const change of [h=>h.conditions=['paralyzed'],h=>h.damage=500,h=>h.level=1,h=>h.magicItems[0].equipped=false,
    h=>h.magicItems[0]={...h.magicItems[0]}]){
    const copy=readHero(h),p=plan(copy,'cone1')
    change(copy)
    assert.equal(p.apply(()=>1),undefined)
    assert.equal(copy.magicItems[0].charges,7)
  }
})

test('the prism shines for free and goes out even when a Thief conserves charges',()=>{
  const h=hero('Gem of Brightness','rogue'),m=h.magicItems[0]
  assert.ok(prepareItemEffect(h,m.key).apply())
  assert.equal(m.charges,50)
  assert.equal(use(h,'flash',7),undefined)
  assert.equal(m.effectRounds,true)
  assert.match(use(h,'ray',6).spent,/сохранены/)
  assert.equal(m.charges,50)
  assert.equal(m.effectRounds,undefined)
  m.charges=5
  assert.ok(prepareItemEffect(h,m.key).apply())
  assert.match(use(h,'flash',1).spent,/теряет магию/)
  assert.equal(m.charges,0)
  assert.equal(prepareItemEffect(h,m.key),undefined)
  assert.equal(plan(h,'ray'),undefined)
})

test('Rival Coin resolves parity and damage independently of any self damage at the table',()=>{
  const h=hero('Rival Coin'),heads=use(h,'coin',2)
  assert.equal(heads.count,2)
  assert.equal(finishItemRoll(heads,[1]),undefined)
  assert.match(finishItemRoll(heads,[2,3]).result,/урон 5 · при успехе 2/)
  assert.equal(plan(h,'coin'),undefined)
  const tail=use(hero('Rival Coin'),'coin',3)
  assert.match(tail.label,/Решка/)
  assert.equal(finishItemRoll(tail,[0]),undefined)
  const next=finishItemRoll(tail,[4])
  assert.match(next.result,/урон 4/)
  assert.equal(finishItemRoll(next,[4]),undefined)
  assert.equal(h.damage,0)
})

test('the d100, subroll and resulting spell never charge the Wand of Wonder twice',()=>{
  const h=hero('Wand of Wonder')
  const a=use(h,'wonder',20)
  assert.equal(a.die,10)
  assert.equal(finishItemRoll(a,[11]),undefined)
  assert.equal(finishItemRoll(a,[5]).spell.en,'Fireball')
  assert.equal(h.magicItems[0].charges,6)
  assert.equal(finishItemRoll(use(h,'wonder',93),[3]).spell.en,'Polymorph')
  assert.match(finishItemRoll(use(h,'wonder',56),[2]).label,/Слон/)
  assert.match(finishItemRoll(use(h,'wonder',88),[4]).result,/урон 40/)
  assert.match(finishItemRoll(use(h,'wonder',31),[6]).result,/урон 6/)
  assert.equal(use(h,'wonder',51).spell,undefined)
  assert.match(use(h,'wonder',85).spent,/к20/)
  assert.equal(h.magicItems[0].charges,0)
})

test('the brooch needs a reaction, the inscription limit depends on class, and the goat spends each started hour',()=>{
  const h=hero('Brooch of the Elements')
  assert.equal(calculate(h).magicGear.items[0].actions.length,6)
  assert.equal(plan(h,'Силовой'),undefined)
  const p=plan(h,'Звук')
  h.effects.slow=1
  assert.equal(p.apply(),undefined)
  assert.equal(plan(h,'Звук'),undefined)
  assert.match(use(hero('Instrument of Scribing','bard'),'message').note,/13 слов/)
  assert.match(use(hero('Instrument of Scribing'),'message').note,/6 слов/)
  const goats=hero('Figurine of Wondrous Power (ivory goats)')
  use(goats,'hour23')
  assert.equal(plan(goats,'hour2'),undefined)
  use(goats,'hour1')
  assert.equal(goats.magicItems[0].charges,0)
})

test('rune and replica keep individual damage types and charges even with the native copy stripped',()=>{
  const key=entry('Prismatic Rune').key
  const h=hero('Prismatic Rune','artificer',{replicas:{plans:[key],items:[{key,copy:1,runeType:'Звук',charges:1}]}})
  assert.equal(changeMagicItem(h,key,'runeType','Силовой'),false)
  assert.ok(changeMagicItem(h,key,'runeType','Кислота'))
  assert.equal(changeMagicItem(h,key,'runeType','Яд'),false)
  assert.equal(plan(h,'Яд'),undefined)
  assert.match(use(h,'Кислота').note,/Кислота/)
  const f=toLss(h)
  for(const src of [f,{...f,forge24:undefined},JSON.parse(f.data)]){
    const copy=fromLss(src).hero
    assert.deepEqual(copy.magicItems,h.magicItems)
    assert.deepEqual(copy.replicas.items,h.replicas.items)
  }
  const data=JSON.parse(f.data)
  data.text.items=makeText('items',getText(data,'items').replace('Кислота','ладонь').split('\n'))
  const copy=fromLss(data).hero
  assert.match(copy.blocks.find(b=>b.key==='items').text,/ладонь/)
  assert.equal(copy.magicItems.length,0)
  rest(h,calculate(h),true)
  assert.equal(plan(h,'Кислота'),undefined)
  assert.ok(changeMagicItem(h,key,'attune'))
  assert.equal(changeMagicItem(h,key,'runeType','Кислота'),false)
})

test('Clockwork Amulet cannot be recharged by a battery or get a Thief die, retaining its LSS counter',()=>{
  const h=hero('Clockwork Amulet','rogue'),m=h.magicItems[0]
  assert.doesNotMatch(controls(h),/data-charge-op="thief"/)
  const battery=entry('Arcane Battery').key
  assert.ok(changeMagicItem(h,battery,'take'))
  m.charges=0
  assert.deepEqual(recoveryOptions(h,calculate(h),battery).options,[])
  const f=toLss(h)
  assert.ok(Object.values(JSON.parse(f.data).resources).some(r=>r.name==='Заряды · Механистический амулет'))
  delete f.forge24
  assert.equal(fromLss(f).hero.magicItems[0].charges,0)
})

test('every charged item has a specific sheet instruction when eligible',()=>{
  let count=0
  for(const e of items.filter(e=>e.fields.Заряды)){
    const job=classes.find(c=>e.fields.Классы?.split(', ').includes(c.name))?.id||'wizard'
    const h=hero(e.en,job,{race:['Whelm','Dwarven Thrower'].includes(e.en)?2:3,level:5,armor:'none',shield:'no'})
    const item=calculate(h).magicGear.items[0]
    assert.ok(item.active,e.en)
    assert.ok(item.effect&&item.effect!=='Эффекты вручную',e.en)
    assert.doesNotMatch(controls(h),/undefined|NaN/,e.en)
    count++
  }
  assert.equal(count,127)
})
