import test from 'node:test'
import assert from 'node:assert/strict'
import {classes} from '../catalog.js'
import {calculate,createHero,readHero,rest,craftItem,d20Test} from '../rules.js'
import {brewDie,elixirEffect,focusPool,tickCrafted} from '../dnd-crafted.js'
import {craftedMenu,craftedPanel} from '../dnd-crafted-views.js'
import {fromLss,toLss} from '../lss.js'
import {getText,makeText} from '../lss-common.js'

const make=(name,level)=>{
  const job=classes.findIndex(c=>c.sub.some(s=>s.name===name))
  const subclass=classes[job].sub.findIndex(s=>s.name===name)
  return readHero({...createHero(),job,level,subclass,race:3})
}
const finish=(h,long=true)=>rest(h,calculate(h),long)
const brew='Воин таинственных отваров'
const stone='Преобразователь'
const tools={tools:true}
const items=h=>calculate(h).crafted.items
const slot=(h,key='slot0')=>calculate(h).magic.slotPools.find(p=>p.key===key).left

test('Камень существует до замены, зависит от носителя и не дублирует владение',()=>{
  const h=make(stone,3),initial=calculate(h)
  const speed={first:'Скорость'}
  assert.equal(craftItem(h,'stone',speed),undefined)
  finish(h,false)
  assert.equal(craftItem(h,'stone',speed),undefined)
  finish(h)
  assert.equal(craftItem(h,'stone',{...speed,second:'Холод'}),undefined)
  assert.equal(craftItem(h,'stone',{first:'Чувство вибрации'}),undefined)
  assert.ok(craftItem(h,'stone',speed))
  assert.equal(calculate(h).speed,initial.speed+10)
  assert.equal(calculate(h).saves[2],initial.saves[2]+initial.pb)
  assert.equal(craftItem(h,'stone',{first:'Холод'}),undefined)
  assert.equal(craftItem(h,'transform',{first:'Тёмное зрение'}),undefined)
  assert.ok(craftItem(h,'transform',{first:'Тёмное зрение',cast:true}))
  assert.equal(calculate(h).dark,initial.dark+60)
  assert.equal(calculate(h).speed,initial.speed)
  finish(h)
  assert.equal(items(h).length,1)
  assert.ok(craftItem(h,'transfer'))
  assert.equal(items(h).length,0)
  assert.equal(calculate(h).dark,initial.dark)
  assert.deepEqual(calculate(h).saves,initial.saves)
  assert.ok(craftItem(h,'stone',{first:'Холод'}))
  h.adjustments.saves=[2]
  assert.equal(calculate(h).saveProfs.filter(x=>x===2).length,1)
  assert.ok(calculate(h).wards.resist.includes('Холод'))
  h.subclass=0
  assert.equal(items(h).length,0)
})

test('Могущественный камень, Мастер преобразования и сохранение за ячейку 7+',()=>{
  const h=make(stone,14),before=calculate(h)
  finish(h)
  assert.equal(craftItem(h,'stone',{first:'Огонь',second:'Огонь'}),undefined)
  assert.ok(craftItem(h,'stone',{first:'Огонь',second:'Холод'}))
  const d=calculate(h)
  for(const type of ['Огонь','Холод'])assert.ok(d.wards.resist.includes(type))
  assert.ok(craftItem(h,'transform',{first:'Могучее сложение',second:'Чувство вибрации',cast:true}))
  assert.equal(calculate(h).carry,before.carry*2)
  assert.equal(d20Test(calculate(h),'saveRoll',0,()=>12).rolls.length,2)
  assert.equal(craftItem(h,'master',{slot:'slot5'}),undefined)
  assert.ok(craftItem(h,'master',{slot:'slot6'}))
  assert.equal(slot(h,'slot6'),0)
  assert.equal(items(h).length,1)
  assert.equal(craftItem(h,'master',{slot:'slot6'}),undefined)
  assert.ok(craftItem(h,'master'))
  assert.equal(items(h).length,0)
  assert.equal(calculate(h).carry,before.carry)
})

test('Партия Алхимика, выбор на шестёрке, покупка за ячейку и сброс флаконов',()=>{
  for(const [level,n,healing] of [[3,2,2],[5,3,2],[9,4,3],[15,5,4]]){
    const h=make('Алхимик',level),gold=calculate(h).gold
    finish(h)
    assert.equal(craftItem(h,'batch',{},()=>1),undefined)
    const rolls=[6,1,2,3,4]
    assert.ok(craftItem(h,'batch',tools,()=>rolls.shift()))
    assert.equal(h.crafted.pending,1)
    assert.equal(h.crafted.elixirs.length,n-1)
    assert.ok(craftItem(h,'choose',{first:'Полёт'}))
    assert.equal(craftItem(h,'choose',{first:'Полёт'}),undefined)
    assert.equal(craftItem(h,'batch',tools,()=>1),undefined)
    assert.ok(elixirEffect(calculate(h),'Лечение').startsWith(healing+'к8'))
    const left=slot(h)
    assert.equal(craftItem(h,'extra',{...tools,slot:'slot0',first:'Ошибка'}),undefined)
    assert.equal(slot(h),left)
    assert.ok(craftItem(h,'extra',{...tools,slot:'slot0',first:'Лечение'}))
    assert.equal(slot(h),left-1)
    assert.ok(craftItem(h,'useElixir',{first:'Лечение'}))
    assert.equal(items(h).length,n)
    finish(h,false)
    assert.equal(items(h).length,n)
    assert.equal(calculate(h).gold,gold)
    finish(h)
    assert.equal(items(h).length,0)
  }
})

test('Отвары доступны с 6 уровня, исчезают после отдыха, усиление расходует очко',()=>{
  const h=make(brew,5),first='Небесный хмель'
  finish(h)
  assert.equal(craftedPanel(h,calculate(h),false),'')
  h.level=6
  finish(h,false)
  assert.equal(craftItem(h,'brew',{...tools,first:'Синяя молния'}),undefined)
  assert.equal(craftItem(h,'brew',{...tools,first,second:'Коричный дракон'}),undefined)
  assert.equal(craftItem(h,'brew',{first}),undefined)
  assert.ok(craftItem(h,'brew',{...tools,first}))
  finish(h,false)
  assert.equal(items(h).length,0)
  assert.ok(craftItem(h,'brew',{...tools,first,strong:true}))
  assert.equal(focusPool(calculate(h)).left,5)
  assert.equal(craftItem(h,'brew',{...tools,first,strong:true}),undefined)
  assert.equal(craftItem(h,'drink',{first:'Холод',second:'Холод'}),undefined)
  assert.ok(craftItem(h,'drink',{first:'Холод',second:'Излучение'}))
  assert.equal(h.crafted.active.rounds,4800)
  finish(h,false)
  assert.equal(h.crafted.active.rounds,4200)
  assert.ok(calculate(h).wards.resist.includes('Излучение'))
  assert.ok(craftItem(h,'brew',{...tools,first:'Коричный дракон'}))
  assert.ok(craftItem(h,'drink'))
  assert.deepEqual(h.crafted.active.types,[])
  tickCrafted(h,599)
  assert.equal(h.crafted.active.rounds,1)
  tickCrafted(h)
  assert.equal(h.crafted.active,undefined)
})

test('Мастер-хмелевар создаёт одну пинту с двумя разными эффектами',()=>{
  const h=make(brew,17),first='Удача пьяницы'
  finish(h)
  assert.equal(craftItem(h,'brew',{...tools,first,second:first}),undefined)
  assert.ok(craftItem(h,'brew',{...tools,first,second:'Укрепляющий бальзам'}))
  assert.equal(items(h).length,1)
  assert.ok(craftItem(h,'drink'))
  assert.ok(h.inspiration)
  const d=calculate(h),dice=d.mods[4]+8
  assert.equal(h.crafted.active.dice,dice)
  assert.equal(brewDie(d),12)
  assert.match(craftItem(h,'brewDie',{},n=>n),/\+12/)
  assert.equal(h.crafted.active.dice,dice-1)
  assert.deepEqual(readHero(h).crafted,h.crafted)
  finish(h)
  assert.equal(h.crafted.active,undefined)
})

test('Атлас переживает отдых до замены, личная карта даёт 1к4 только к инициативе',()=>{
  const h=make('Картограф',15),o={...tools,held:true,maps:2}
  finish(h)
  assert.equal(craftItem(h,'atlas',{...o,maps:1}),undefined)
  assert.equal(craftItem(h,'atlas',{...o,maps:calculate(h).crafted.atlasMax+1}),undefined)
  assert.ok(craftItem(h,'atlas',o))
  assert.equal(craftItem(h,'atlas',o),undefined)
  const d=calculate(h)
  assert.equal(d20Test(d,'initiative',null,n=>n).total,24+d.initiative)
  assert.equal(d20Test(d,'saveRoll',1,n=>n).total,20+d.saves[1])
  assert.equal(items(h).length,1)
  finish(h)
  assert.equal(h.crafted.atlas.maps,2)
  assert.ok(craftItem(h,'atlas',{...o,held:false}))
  assert.equal(items(h).length,0)
  assert.equal(craftItem(h,'destroyOwn'),undefined)
  assert.ok(craftItem(h,'destroyOther'))
  assert.equal(h.crafted.atlas.maps,1)
  finish(h)
  assert.ok(craftItem(h,'atlas',o))
  h.damage=d.hp
  assert.ok(craftItem(h,'destroyOwn'))
  assert.equal(h.crafted.atlas.maps,1)
  h.deathFails=3
  assert.equal(calculate(h).crafted.mapped,false)
  assert.equal(h.crafted.atlas,undefined)
})

test('Мультикласс, лист и LSS сохраняют предметы отдельно от покупок и выдачи',()=>{
  const h=make(stone,8)
  h.path=Array(5).fill('artificer')
  h.choices.sub_artificer=classes.find(c=>c.id==='artificer').sub.findIndex(s=>s.name==='Алхимик')
  h.loot=[1]
  finish(h)
  assert.ok(craftItem(h,'stone',{first:'Скорость'}))
  assert.ok(craftItem(h,'batch',tools,()=>1))
  const d=calculate(h)
  assert.equal(d.crafted.items.length,4)
  assert.equal(d.personalItems.length,1)
  for(const key of ['stone','elixir']){
    assert.match(craftedMenu(h,d,key),/data-action="craftItem"/)
    assert.ok(craftedPanel(h,d,false).includes(d.crafted.keys[key]))
  }
  const file=toLss(h),data=JSON.parse(file.data)
  const lines=getText(data,'equipment').split('\n')
  assert.equal(lines.filter(row=>row.startsWith('Создано · ')).length,4)
  assert.deepEqual(fromLss(file).hero.crafted,h.crafted)
  lines.splice(lines.findIndex(row=>row.includes('Экспериментальный эликсир')),1)
  data.text.equipment=makeText('equipment',lines)
  const back=fromLss({...file,data:JSON.stringify(data)}).hero
  assert.equal(back.crafted.elixirs.length,2)
  assert.deepEqual(back.loot,h.loot)
  assert.equal(back.custom,h.custom)
})
