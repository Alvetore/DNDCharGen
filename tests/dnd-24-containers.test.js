import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {prepareContainer,readHero,createHero,calculate} from '../rules.js'
import {containerRule,changeContainer,readContainer} from '../dnd-item-containers.js'
import {tickEffects} from '../dnd-effects.js'
import {sheet} from '../views.js'
import {containerMenu} from '../dnd-container-views.js'
import {toLss,fromLss} from '../lss.js'

const items=[...book.values()].filter(e=>e.magicItem&&containerRule(e))
const get=id=>items.find(e=>e.key.startsWith('items/'+id+'-'))
const hero=(id,data={})=>readHero({...createHero(),race:3,bg:11,level:14,job:classes.findIndex(c=>c.id==='artificer'),
  magicItems:[{key:get(id).key,equipped:true}],...data})
const plan=(h,key,data,id=h.magicItems[0].key)=>prepareContainer(h,id,key,data)
const use=(h,key,data,face,id)=>{
  const op=plan(h,key,data,id)
  assert.ok(op?.apply(()=>face),key)
  assert.equal(op.apply(()=>face),false)
}
const reload=h=>readHero(JSON.parse(JSON.stringify(h)))
const record=h=>h.magicItems[0].container
const menu=h=>containerMenu(calculate(h).magicGear.items[0])

test('twelve item menus, no inventory movements, air is shared within each pocket, overfill rejected',()=>{
  assert.equal(items.length,12)
  const h=hero(15959,{magicItems:items.map(e=>({key:e.key}))})
  const d=calculate(h)
  assert.equal(sheet(h,d).match(/data-action="containerMenu"/g).length,12)
  for(const item of d.magicGear.items)assert.ok(containerMenu(item))
  const bag=hero(15959)
  const values={n0:500,n1:64,n2:2,n3:200,n4:25,n5:4,n6:7.5,n7:1,n8:0,note:'<b>Меч</b>'}
  const before=plan(bag,'save',values)
  use(bag,'save',values)
  assert.equal(before.apply(),false)
  assert.match(menu(bag),/300 с.*150 с.*&lt;b&gt;Меч/s)
  assert.equal(plan(bag,'save',{...values,n6:201}).apply(),false)
  assert.equal(plan(bag,'save',{...values,n8:0.25}).apply(),false)
  assert.deepEqual(reload(bag).magicItems,bag.magicItems)
  assert.deepEqual(fromLss(toLss(bag)).hero.magicItems,bag.magicItems)
  assert.equal(bag.magicItems.length,1)
  const q=hero(16048)
  use(q,'save',{n0:60,n1:18,n2:6})
  assert.equal(plan(q,'save',{n0:61,n1:18,n2:6}).apply(),false)
  assert.equal(plan(q,'save',{n0:1.5,n1:18,n2:6}).apply(),false)
})

test('personal bag and replica keep independent contents, devouring risk only reports the result',()=>{
  const key=get(15848).key
  const h=hero(15848,{replicas:{plans:[key],items:[{key,copy:1}]}})
  use(h,'save',{n0:100,n1:0.5,n2:0})
  use(h,'save',{n0:25,n1:10,n2:1},0,'replica-1')
  const back=reload(h)
  assert.equal(record(back).values[0],100)
  assert.equal(back.replicas.items[0].container.values[0],25)
  const other=hero(15847)
  use(other,'save',{n0:1,note:'Слитки'})
  use(other,'risk',{},50)
  assert.match(record(other).last,/затянуто/)
  use(other,'risk',{},51)
  assert.match(record(other).last,/снаружи/)
  assert.equal(record(other).note,'Слитки')
})

test('mirror asks for a random release only at capacity and keeps names for the table',()=>{
  const h=hero(15990)
  assert.equal(plan(h,'release').apply(()=>1),false)
  const values={on:true,n0:10,...Object.fromEntries(Array.from({length:12},(_,i)=>['cell'+i,'Имя '+(i+1)]))}
  use(h,'save',values)
  use(h,'release',{},12)
  assert.match(record(h).last,/Имя 12/)
  use(h,'save',{...values,n0:0})
  assert.match(menu(h),/все освобождены/)
  assert.equal(record(h).on,false)
  assert.equal(record(h).cells.length,12)
})

test('rope heals after complete five-minute intervals, at zero it stays destroyed',()=>{
  for(const id of [16084,16085]){
    let h=hero(id)
    use(h,'save',{n0:16,knots:true})
    h=reload(h)
    tickEffects(h,49)
    assert.equal(record(h).values[0],16)
    h=reload(h)
    tickEffects(h,51)
    assert.equal(record(h).values[0],18)
    tickEffects(h,9999)
    assert.equal(record(h).values[0],20)
    if(id===16084)assert.match(menu(h),/50 фт.*узлы/)
    use(h,'save',{n0:0})
    tickEffects(h,100)
    assert.equal(record(h).values[0],0)
  }
  const h=hero(16086)
  use(h,'save',{n0:31.5})
  assert.match(menu(reload(h)),/31.5\/50/)
})

test('clone timer starts after material confirmation, survives a reload, cannot open early',()=>{
  let h=hero(21182)
  use(h,'grow')
  assert.equal(plan(h,'clone',{clone:'Лара'}).apply(),false)
  use(h,'clone',{clone:'Лара',paid:true})
  tickEffects(h,120*14400-1)
  h=reload(h)
  assert.equal(record(h).left,1)
  assert.equal(plan(h,'end').apply(),false)
  tickEffects(h)
  use(h,'end')
  assert.deepEqual(record(h),{large:true})
})

test('illusions use a limited deck with two reflections and no repeat of the same creature',()=>{
  const found=hero(15902)
  use(found,'found',{},20)
  assert.equal(record(found).left,15)
  const h=hero(15902)
  use(h,'cards',{cards:34})
  for(let n=1;n<97;n+=3)use(h,'illusion',{},n)
  assert.equal(record(h).left,2)
  use(h,'illusion',{},96)
  assert.equal(record(h).left,2)
  use(h,'illusion',{},100)
  use(h,'illusion',{},97)
  assert.equal(record(h).left,0)
  assert.equal(plan(h,'illusion').apply(()=>1),false)
  assert.deepEqual(reload(h).magicItems,h.magicItems)
})

test('many things uses both d100 columns, Fool and Jester leave permanently, Void ends draws',()=>{
  for(const size of [13,22]){
    const e=get(15903)
    const distinct=new Set()
    for(let n=1;n<=100;n++)
      distinct.add(changeContainer(e,{size,pending:1},'draw',{},()=>n).last.split(' · ')[1])
    assert.equal(distinct.size,size)
  }
  let h=hero(15903)
  use(h,'size',{},76)
  use(h,'declare',{count:2})
  assert.equal(plan(h,'draw').apply(()=>101),false)
  use(h,'draw',{},28)
  assert.equal(record(h).pending,2)
  use(h,'draw',{},37)
  assert.equal(record(h).pending,1)
  assert.equal(plan(h,'draw').apply(()=>35),false)
  h=reload(h)
  use(h,'accept')
  assert.equal(record(h).pending,3)
  for(const n of [28,37])use(h,'draw',{},n)
  assert.equal(record(h).pending,3)
  use(h,'draw',{},100)
  assert.equal(record(h).pending,0)
  assert.match(record(h).last,/Пустота/)
})

test('robe keeps two standard patches each and four dice of extras, torn only when worn',()=>{
  let h=hero(16076)
  use(h,'extras',{},1)
  assert.equal(record(h).extra,4)
  use(h,'patch',{},100)
  assert.equal(record(h).patches[18],1)
  use(h,'add',{patch:6})
  use(h,'patch',{},8)
  use(h,'patch',{},9)
  assert.equal(record(h).patches[6],2)
  h=reload(h)
  h.magicItems[0].equipped=false
  assert.equal(plan(h,'tear',{patch:0}),undefined)
  h.magicItems[0].equipped=true
  for(const [patch,n] of record(h).patches.entries())for(let i=0;i<n;i++)use(h,'tear',{patch})
  assert.match(menu(h),/Обычная мантия/)
  assert.equal(plan(h,'tear',{patch:6}).apply(),false)
  assert.equal(readContainer(get(16076),{patches:Array(19).fill(2),extra:15}).patches,undefined)
})
