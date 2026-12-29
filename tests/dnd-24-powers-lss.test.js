import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {itemPowers} from '../dnd-item-powers.js'
import {calculate,createHero,readHero} from '../rules.js'
import {toLss,fromLss} from '../lss.js'
import {getText,makeText} from '../lss-common.js'

const entries=[...book.values()].filter(e=>e.magicItem&&itemPowers(e).length)
const entry=en=>entries.find(e=>e.en===en)
const key=en=>entry(en).key
const powers=en=>itemPowers(entry(en)).map(p=>p.key)
const hero=(magicItems,extra={})=>readHero({...createHero(),race:3,bg:11,level:14,
  job:classes.findIndex(c=>c.id==='artificer'),wowRace:false,wowJob:false,magicItems,...extra})
const data=f=>JSON.parse(f.data)
const lines=f=>getText(data(f),'items').split('\n')
const change=(f,rows)=>{
  const sheet=data(f)
  sheet.text.items=makeText('items',rows)
  return {...f,data:JSON.stringify(sheet)}
}
const copies=f=>[f,{...f,forge24:undefined},data(f)].map(src=>fromLss(src).hero)
const notes=h=>h.blocks.find(b=>b.key==='items')?.text
const blocks=text=>[{key:'items',title:'Сокровища и предметы',text}]

test('all daily item properties survive complete, stripped and bare LSS without extra charge counters',()=>{
  assert.ok(entries.some(e=>e.wow))
  assert.ok(entries.some(e=>e.fields.Заряды))
  const text='Арфа Анструт\nЖемчужина силы (надето)\nНайти учителя музыки'
  for(const used of [true,false]){
    const h=hero(entries.map((e,i)=>({
      key:e.key,equipped:i%2===0,usedPowers:used?itemPowers(e).map(p=>p.key):[],
      ...(e.en==='Luck Blade'?{charges:1,chargeLimit:3}:{})
    })),{wow:true,blocks:blocks(text)})
    const f=toLss(h),sheet=data(f)
    assert.equal(f.forge24TextVersion,12)
    assert.equal(lines(f).filter(s=>s.startsWith('Магический предмет · ')).length,entries.length)
    const actualPools=calculate(h).magicGear.items.flatMap(m=>m.pools).filter(p=>p.max)
    assert.equal(Object.values(sheet.resources).filter(r=>r.location==='items').length,actualPools.length)
    for(const copy of copies(f)){
      assert.deepEqual(copy.magicItems,h.magicItems)
      assert.deepEqual(copy.resources,[])
      assert.equal(notes(copy),text)
      assert.deepEqual(lines(toLss(copy)),lines(f))
    }
  }
})

test('edits to individual instrument spells or recovery properties do not touch charges or other gear',()=>{
  const harp=key('Anstruth harp'),pearl=key('Pearl of Power'),blade=key('Luck Blade')
  const [flight,invisible,levitate]=powers('Anstruth harp')
  const h=hero([{key:harp,usedPowers:[flight,invisible],equipped:true},
    {key:pearl,usedPowers:['recovery']},{key:blade,charges:2,chargeLimit:3}])
  const f=toLss(h),sheet=data(f)
  const counter=Object.values(sheet.resources).find(r=>r.location==='items')
  assert.ok(counter.name.includes('Клинок удачи'))
  counter.current=1
  f.data=JSON.stringify(sheet)
  const [a,b,c]=lines(f)
  const changed=change(f,['Отдать барду',a.replace('Полёт | Невидимость','Невидимость | Левитация'),
    b.replace('Восстановить ячейку','нет'),c.replace('нет','Желание (надето)')])
  for(const copy of copies(changed)){
    assert.deepEqual(copy.magicItems,[
      {key:harp,usedPowers:[invisible,levitate],equipped:true},
      {key:pearl,equipped:false},
      {key:blade,charges:1,chargeLimit:3,equipped:true,usedPowers:powers('Luck Blade')}
    ])
    assert.deepEqual(copy.resources,[])
    assert.equal(notes(copy),'Отдать барду')
    assert.deepEqual(lines(toLss(copy)),lines(changed))
  }
})

test('personal gear and multiple numbered replicas keep independent uses, including after LSS edits',()=>{
  const circlet=key('Circlet of Blasting'),ring=key('Spell-Refueling Ring'),used=powers('Circlet of Blasting')
  assert.deepEqual(used,['10630-scorching-ray'])
  const h=hero([{key:circlet,usedPowers:used}],{
    replicas:{plans:[circlet,ring],items:[
      {key:circlet,copy:4,equipped:true},{key:circlet,copy:1,usedPowers:used},{key:ring,copy:2,usedPowers:['recovery']}
    ]},blocks:blocks('Обруч сжигания\nРеплика №3 для друга')
  })
  const f=toLss(h)
  for(const copy of copies(f)){
    assert.deepEqual(copy.magicItems,h.magicItems)
    assert.deepEqual(copy.replicas.items,h.replicas.items)
    assert.equal(notes(copy),notes(h))
    assert.deepEqual(lines(toLss(copy)),lines(f))
  }
  const rows=lines(f).map(s=>s.startsWith('Реплика №4')?s.replace('нет','Палящий луч'):
    s.startsWith('Реплика №1')?s.replace('Палящий луч','нет'):s)
  for(const copy of copies(change(f,rows))){
    assert.deepEqual(copy.magicItems,h.magicItems)
    assert.deepEqual(copy.replicas.items,[
      {key:circlet,copy:4,equipped:true,usedPowers:used},{key:circlet,copy:1,equipped:false},h.replicas.items[2]
    ])
    assert.equal(notes(copy),notes(h))
    assert.deepEqual(lines(toLss(copy)),rows)
  }
})

test('unknown powers, duplicate names, incorrect reset times and ambiguous rows are preserved as notes',()=>{
  const harp=key('Anstruth harp'),ring=key('Spell-Refueling Ring')
  const h=hero([{key:harp,usedPowers:[powers('Anstruth harp')[0]]}],{
    replicas:{plans:[ring],items:[{key:ring,copy:1,equipped:true}]}
  })
  const f=toLss(h),[a,b]=lines(f)
  for(const rows of [
    [a.replace('Полёт','Полёт | Палящий луч'),b.replace('нет','Полёт')],
    [a.replace('Полёт','Полёт | Полёт'),b.replace('рассвета','сумерек')],
    [a,a.replace('Полёт','нет'),b,b.replace('нет','Восстановить ячейку')]
  ]){
    for(const [index,copy] of copies(change(f,rows)).entries()){
      assert.deepEqual(copy.magicItems,index===0?h.magicItems:[])
      assert.deepEqual(copy.replicas.items,index===0?h.replicas.items:[])
      assert.equal(notes(copy),rows.join('\n'))
    }
  }
})

test('v5 bare names remain personal text and its real charge resources still work',()=>{
  const pearl=key('Pearl of Power'),blade=key('Luck Blade')
  const h=hero([{key:pearl,equipped:true},{key:blade,chargeLimit:3,charges:1}])
  const f=change(toLss(h),['Жемчужина силы (надето)','Магический предмет · Клинок удачи'])
  f.forge24TextVersion=5
  const [native,...bare]=copies(f)
  assert.deepEqual(native.magicItems,h.magicItems)
  assert.equal(notes(native),undefined)
  for(const copy of bare){
    assert.deepEqual(copy.magicItems,[h.magicItems[1]])
    assert.equal(notes(copy),'Жемчужина силы (надето)')
  }
})

test('editing old v5 notes removes only the generated occurrence of an identical personal item name',()=>{
  const name='Жемчужина силы (надето)'
  const h=hero([{key:key('Pearl of Power'),equipped:true}],{blocks:blocks(name+'\nОтдать барду')})
  const f=change(toLss(h),[name,'Отдать волшебнику',name])
  f.forge24TextVersion=5
  const [native,...bare]=copies(f)
  assert.equal(notes(native),name+'\nОтдать волшебнику')
  assert.deepEqual(native.magicItems,h.magicItems)
  assert.equal(lines(toLss(native)).filter(row=>row===name).length,1)
  for(const copy of bare){
    assert.deepEqual(copy.magicItems,[])
    assert.equal(notes(copy),[name,'Отдать волшебнику',name].join('\n'))
  }
})
