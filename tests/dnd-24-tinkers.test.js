import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,equipment} from '../catalog.js'
import {calculate,createHero,readHero,craftItem,rest} from '../rules.js'
import {tinkersItems,tinkersPool} from '../dnd-crafted.js'
import {craftedMenu,craftedPanel} from '../dnd-crafted-views.js'
import {fromLss,toLss} from '../lss.js'
import {getText,makeText} from '../lss-common.js'

const job=id=>classes.findIndex(c=>c.id===id)
const make=options=>readHero({...createHero(),race:3,bg:11,level:1,job:job('artificer'),
  gear:-1,noBgPack:true,...options})
const create=(h,first)=>craftItem(h,'tinkersMagic',{first,tools:true})
const drop=(h,first)=>craftItem(h,'dropTinkered',{first})
const left=h=>tinkersPool(calculate(h)).left

test('Магия вещей · только 31 предмет из таблицы, по одному применению и с инструментами',()=>{
  assert.equal(new Set(tinkersItems).size,31)
  for(const name of tinkersItems){
    const h=make(),d=calculate(h)
    assert.equal(d.crafted.levels.tinkersMagic,1)
    assert.ok(d.magic.sources.some(s=>s.fixed.some(f=>f.spell.name==='Починка')))
    const max=Math.max(1,d.mods[3])
    assert.equal(left(h),max)
    assert.equal(craftItem(h,'tinkersMagic',{first:name}),undefined)
    assert.equal(create(h,'Длинный меч'),undefined)
    assert.equal(left(h),max)
    assert.ok(create(h,name))
    const after=calculate(h)
    assert.ok(after.addedItems.includes(name))
    assert.equal(after.gold,d.gold)
    assert.equal(left(h),max-1)
    const item=equipment.find(e=>e.name===name)
    const menu=craftedMenu(h,after,'tinkersMagic')
    assert.ok(menu.includes('equipment/'+item.id))
    assert.doesNotMatch(menu,/Создание доступно при завершении/)
    assert.ok(craftedPanel(h,after,true).includes(name))
    assert.deepEqual(readHero(h).crafted,h.crafted)
  }
  assert.equal(create(make({job:job('wizard')}),'Факел'),undefined)
  assert.equal(create(make({conditions:['incapacitated']}),'Факел'),undefined)
})

test('Мультикласс · отдача вещи не возвращает заряд, долгий отдых сохраняет личные копии',()=>{
  const lamp=equipment.findIndex(e=>e.name==='Лампа')
  const h=make({job:job('wizard'),level:4,path:['artificer'],loot:[lamp],cart:[lamp],extra:'Лампа'})
  const d=calculate(h),pool=tinkersPool(d)
  assert.equal(pool.key,'artificer_tinkersMagic')
  for(let i=0;i<pool.max;i++)assert.ok(create(h,'Лампа'))
  assert.equal(h.crafted.tinkered.length,pool.max)
  assert.equal(create(h,'Лампа'),undefined)
  assert.ok(drop(h,'Лампа'))
  assert.equal(drop(h,'Факел'),undefined)
  assert.equal(left(h),0)
  rest(h,calculate(h),false)
  assert.equal(left(h),0)
  assert.equal(h.crafted.tinkered.length,pool.max-1)
  rest(h,calculate(h),true)
  assert.equal(left(h),pool.max)
  assert.deepEqual(h.crafted.tinkered,[])
  assert.deepEqual(calculate(h).personalItems,['Лампа','Лампа'])
  assert.equal(h.extra,'Лампа')
  assert.equal(calculate(h).gold,d.gold)
})

test('LSS · временные вещи отделены от одноимённых покупок, включая плоский JSON и удаление копии',()=>{
  const torch=equipment.findIndex(e=>e.name==='Факел')
  const h=make({level:9,loot:[torch]})
  assert.ok(create(h,'Факел'))
  assert.ok(create(h,'Факел'))
  const file=toLss(h),data=JSON.parse(file.data)
  const rows=getText(data,'equipment').split('\n')
  const label='Создано · Магия вещей · Факел'
  assert.equal(rows.filter(row=>row===label).length,2)
  assert.deepEqual(fromLss(file).hero.crafted,h.crafted)
  rows.splice(rows.lastIndexOf(label),1)
  data.text.equipment=makeText('equipment',rows)
  const edited=fromLss({...file,data}).hero
  assert.deepEqual(edited.loot,[torch])
  assert.deepEqual(edited.crafted.tinkered,['Факел'])
  assert.equal(left(edited),left(h))
  delete file.forge24
  const restored=fromLss(file).hero
  assert.deepEqual(restored.crafted.tinkered,['Факел','Факел'])
  assert.equal(left(restored),left(h))
  assert.equal(restored.custom,'Факел')
  rest(restored,calculate(restored),true)
  assert.deepEqual(restored.crafted.tinkered,[])
  assert.equal(restored.custom,'Факел')
})
