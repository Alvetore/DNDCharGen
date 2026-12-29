import test from 'node:test'
import assert from 'node:assert/strict'
import {classes} from '../catalog.js'
import {book} from '../book.js'
import {createHero,readHero,calculate,rest,replicate,changeMagicItem,spend,setHitPoints} from '../rules.js'
import {replicaPlans,replicaLabel} from '../dnd-replicas.js'
import {replicaMenu} from '../dnd-replica-views.js'
import {article,editor,sheet} from '../views.js'
import {readiness} from '../dnd-check.js'
import {toLss,fromLss} from '../lss.js'
import {getText} from '../lss-common.js'

const job=classes.findIndex(c=>c.id==='artificer')
const hero=(level,sub='Бронник',extra={})=>readHero({...createHero(),race:3,bg:11,level,job,
  subclass:classes[job].sub.findIndex(s=>s.name===sub),...extra})
const key=name=>replicaPlans.find(p=>book.get(p.key).en===name).key
const wand=key('Wand of the War Mage, +1'),bag=key('Bag of Holding'),goggles=key('Goggles of Night')
const armor=key('Armor, +1'),secrets=key('Wand of Secrets'),cloak=key('Cloak of Protection')
const choose=(h,index,key,confirmed=false)=>replicate(h,'plan',{index,key,confirmed})
const make=(h,key,options={})=>replicate(h,'make',{key,tools:true,...options})
const finish=(h,long=true)=>rest(h,calculate(h),long)
const slot=(h,n=0)=>calculate(h).magic.slotPools.find(p=>p.key==='slot'+n)

test('Схемы открываются по уровню Артефактора, с точными вариантами бонусов',()=>{
  assert.equal(calculate(hero(1)).replicas,undefined)
  for(const [level,n,limit] of [[2,4,2],[5,4,2],[6,5,3],[10,6,4],[14,7,5],[18,8,6]]){
    const {replicas:p}=calculate(hero(level,'Алхимик'))
    assert.equal(p.slots.length,n)
    assert.equal(p.limit,limit)
    assert.ok(p.options.every(x=>x.min<=level))
  }
  for(const [name,min] of [['Wand of the War Mage, +1',2],['Armor, +1',6],['Shield, +2',10],
    ['Wraps of Unarmed Power, +2',10],['Cloak of Protection',10],['Armor, +2',14],['Ring of Protection',14]]){
    assert.equal(replicaPlans.find(x=>x.key===key(name)).min,min,name)
  }
  for(const plan of replicaPlans){
    const e=book.get(plan.key)
    assert.ok(e.magicItem&&!e.wow&&!['Свиток','Зелье'].includes(e.kind)&&!e.name.includes('+3'),e.name)
  }
  const h=hero(12,'Бронник',{job:0,path:Array(5).fill('artificer'),choices:{sub_artificer:3}})
  assert.equal(calculate(h).replicas.level,5)
  assert.equal(choose(h,0,armor),undefined)
  assert.equal(choose(h,8,bag),undefined)
  assert.ok(replicate(h,'suggest'))
  assert.equal(replicate(h,'suggest'),undefined)
  assert.deepEqual(new Set(calculate(h).replicas.known.map(x=>x.key)),new Set([bag,wand,key('Sending Stones'),key('Cap of Water Breathing')]))
  assert.equal(choose(h,2,bag),undefined)
})

test('Долгий отдых, разные схемы, вытеснение старейшей копии и личные предметы',()=>{
  const h=hero(2),r=h.replicas
  const gold=calculate(h).coins
  for(const [i,k] of [wand,bag,goggles].entries())assert.ok(choose(h,i,k))
  assert.ok(changeMagicItem(h,wand,'take'))
  assert.equal(make(h,wand),undefined)
  finish(h,false)
  assert.equal(make(h,bag),undefined)
  finish(h)
  assert.equal(replicate(h,'make',{key:wand}),undefined)
  assert.ok(make(h,wand,{attune:true}))
  assert.ok(changeMagicItem(h,'replica-1','equip'))
  assert.equal(changeMagicItem(h,'replica-1','wandBonus',3),false)
  assert.equal(calculate(h).magicGear.spell,1)
  assert.equal(make(h,wand),undefined)
  assert.ok(make(h,bag))
  assert.equal(make(h,goggles),undefined)
  finish(h)
  assert.deepEqual(make(h,goggles).confirm,[replicaLabel(r.items[0])])
  assert.equal(r.made.length,0)
  assert.ok(make(h,goggles,{confirmed:true}))
  assert.deepEqual(r.items.map(m=>m.key),[bag,goggles])
  assert.equal(calculate(h).magicGear.spell,0)
  assert.equal(h.attunements.length,0)
  assert.ok(changeMagicItem(h,wand,'attune'))
  assert.ok(changeMagicItem(h,wand,'equip'))
  assert.equal(calculate(h).magicGear.spell,1)
  assert.equal(h.magicItems.length,1)
  assert.deepEqual(calculate(h).coins,gold)
})

test('Замена схемы убирает все её копии, без сброса личной вещи или расхода за отдых',()=>{
  const h=hero(6)
  assert.ok(choose(h,0,goggles))
  assert.ok(changeMagicItem(h,goggles,'take'))
  const before=calculate(h).dark
  for(const i of [1,2]){
    finish(h)
    assert.ok(make(h,goggles))
    assert.ok(changeMagicItem(h,'replica-'+i,'equip'))
  }
  assert.equal(calculate(h).dark,before+60)
  h.level=1
  assert.equal(calculate(h).dark,before)
  h.level=6
  assert.equal(calculate(h).dark,before+60)
  assert.equal(choose(h,0,bag).confirm.length,2)
  assert.ok(choose(h,0,bag,true))
  assert.deepEqual(h.replicas.items,[])
  assert.deepEqual(h.magicItems,[{key:goggles,equipped:false}])
  assert.ok(choose(h,1,goggles))
  assert.equal(make(h,goggles),undefined)
})

test('Бронник с 9-го уровня получает дополнительную схему и место только под доспех',()=>{
  const h=hero(8)
  assert.equal(choose(h,8,armor),undefined)
  h.level=9
  assert.equal(choose(h,8,wand),undefined)
  assert.ok(choose(h,8,armor))
  assert.ok(calculate(h).replicas.suggest)
  for(const [i,k] of [bag,goggles,wand,secrets].entries())assert.ok(choose(h,i,k))
  finish(h)
  for(const k of [bag,goggles,wand])assert.ok(make(h,k))
  assert.equal(make(h,secrets),undefined)
  assert.ok(make(h,armor))
  assert.equal(h.replicas.items.length,4)
  const before=calculate(h).ac
  assert.ok(changeMagicItem(h,'replica-4','equip'))
  assert.equal(calculate(h).ac,before+1)
  assert.equal(replicate(h,'convert',{copy:4,key:secrets,confirmed:true}),undefined)
  h.level=8
  assert.equal(calculate(h).ac,before)
  assert.equal(calculate(h).replicas.items.length,3)
})

test('Магический мастеровой расходует реальные ячейки, преобразует и вытягивает энергию раз за отдых',()=>{
  const h=hero(6)
  for(const [i,k] of [secrets,bag,key('Armor of Gleaming')].entries())choose(h,i,k)
  finish(h)
  assert.ok(make(h,secrets))
  const before=slot(h)
  assert.equal(replicate(h,'refill',{copy:1,slot:'slot0'}),undefined)
  assert.ok(replicate(h,'charge',{copy:1,delta:-1}))
  assert.ok(replicate(h,'refill',{copy:1,slot:'slot0'}))
  assert.equal(slot(h).left,before.left-1)
  assert.equal(h.replicas.items[0].charges,3)
  assert.ok(replicate(h,'convert',{copy:1,key:bag,confirmed:true}))
  assert.equal(replicate(h,'convert',{copy:1,key:secrets,confirmed:true}),undefined)
  const tier2=slot(h,1).max
  assert.equal(replicate(h,'drain',{copy:1}).confirm.length,1)
  assert.ok(replicate(h,'drain',{copy:1,confirmed:true}))
  assert.equal(slot(h,1).max,tier2+1)
  assert.ok(make(h,key('Armor of Gleaming')))
  assert.equal(replicate(h,'drain',{copy:1,confirmed:true}),undefined)
  finish(h,false)
  assert.equal(slot(h,1).max,tier2+1)
  finish(h)
  assert.equal(slot(h,1).max,tier2)
  assert.ok(replicate(h,'drain',{copy:1,confirmed:true}))
  assert.equal(slot(h).left,before.max+1)
})

test('Душа творения, Проблеск гениальности и Обман смерти',()=>{
  const h=hero(20)
  const genius=()=>calculate(h).resources.find(r=>r.key==='genius')
  spend(h,genius(),2)
  finish(h,false)
  assert.equal(genius().left,genius().max-1)
  choose(h,0,bag)
  choose(h,1,cloak)
  finish(h)
  make(h,bag)
  make(h,cloak,{attune:true})
  spend(h,genius(),2)
  finish(h,false)
  assert.equal(genius().left,genius().max)
  setHitPoints(h,calculate(h),0)
  const options={copies:[1,2],confirmed:true}
  h.massiveDamage=true
  assert.equal(replicate(h,'save',options),undefined)
  h.massiveDamage=false
  assert.ok(replicate(h,'save',options))
  assert.equal(calculate(h).hp-h.damage,40)
  assert.equal(h.attunements.length,0)
})

test('Схемы и реплики видны на листе и в LSS, сохраняются при импорте и не дублируются',()=>{
  const h=hero(15,'Реаниматор',{choices:{companionMod0:'Влажный',companionMod1:'Свирепость',companionMod2:'Тощий'}})
  choose(h,0,wand)
  choose(h,1,secrets)
  finish(h)
  make(h,wand,{attune:true})
  make(h,secrets)
  changeMagicItem(h,'replica-1','equip')
  replicate(h,'charge',{copy:2,delta:-1})
  const d=calculate(h)
  assert.match(editor(h,d,{step:1,query:''}),/data-action="replicaMenu"/)
  assert.match(replicaMenu(h,d),/Зарядить/)
  assert.match(sheet(h,d),/data-value="replica-1"/)
  assert.match(sheet(h,d,true),/Реплика №1/)
  assert.deepEqual(readHero(h).replicas,h.replicas)
  const file=toLss(h)
  assert.deepEqual(fromLss(file).hero.replicas,h.replicas)
  delete file.forge24
  const imported=fromLss(file).hero
  assert.deepEqual(imported.replicas.plans,h.replicas.plans)
  assert.deepEqual(imported.replicas.items,h.replicas.items)
  assert.equal(calculate(imported).magicGear.spell,1)
  assert.deepEqual(calculate(imported).special.choices.map(g=>g.value),d.special.choices.map(g=>g.value))
  const text=getText(JSON.parse(toLss(imported).data),'items')
  assert.equal(text.match(/Реплика №/g).length,2)
})

test('Невалидные ключи, дубли и номера копий отбрасываются при чтении героя',()=>{
  const h=hero(6,'Алхимик',{replicas:{plans:[wand,wand,'bad'],items:[
    {key:wand,copy:1},{key:wand,copy:1},{key:bag,copy:2},{key:wand,copy:8},null
  ],slot:8}})
  assert.equal(h.replicas.items.length,1)
  assert.equal(calculate(h).replicas.known.length,1)
  assert.equal(h.replicas.slot,0)
})

test('Справочник показывает все схемы, а проверка героя предупреждает о числе замен',()=>{
  const articleKey='class/artificer#feature.replicate-magic-item'
  const html=article(articleKey)
  for(const plan of replicaPlans)assert.ok(html.includes('data-value="'+plan.key+'"'),plan.key)
  const h=hero(6)
  const notices=()=>readiness(h,calculate(h)).filter(row=>row.rule===articleKey)
  assert.equal(notices().length,1)
  for(const [i,p] of replicaPlans.filter(x=>x.min===6).slice(0,3).entries())choose(h,i,p.key)
  choose(h,3,wand)
  choose(h,4,bag)
  assert.match(notices()[0].text,/Слишком много схем/)
  h.level=7
  assert.deepEqual(notices(),[])
})

test('Хранящий заклинания предмет доступен с 11-го, учитывает список специализации и не тратит ячейки',()=>{
  const h=hero(10,'Артиллерист')
  assert.equal(calculate(h).replicas.storage,undefined)
  h.level=11
  const d=calculate(h),options=d.replicas.storage.options
  for(const en of ['Shield','Revivify','Continual Flame','Arcane Lock','Mending','Fire Shield'])assert.ok(!options.some(s=>s.en===en),en)
  const spell=options.find(s=>s.en==='Fireball').id,name='Кинжал'
  const store=()=>replicate(h,'store',{name,spell})
  const pool=h=>calculate(h).resources.find(r=>r.action==='storing')
  assert.equal(store(),undefined)
  finish(h)
  assert.equal(replicate(h,'store',{name,spell:'invalid'}),undefined)
  assert.ok(store())
  assert.equal(store(),undefined)
  assert.equal(pool(h).max,d.mods[3]*2)
  spend(h,pool(h),2)
  assert.equal(slot(h,2).left,d.magic.slots[2])
  const file=toLss(h)
  for(const embedded of [true,false]){
    if(!embedded)delete file.forge24
    const imported=fromLss(file).hero
    assert.deepEqual(imported.replicas.stored,{name,spell})
    assert.equal(pool(imported).left,pool(h).left)
    assert.equal(imported.resources.length,0)
  }
  finish(h)
  assert.equal(pool(h).left,pool(h).max-2)
  assert.ok(store())
  assert.equal(pool(h).left,pool(h).max)
})
