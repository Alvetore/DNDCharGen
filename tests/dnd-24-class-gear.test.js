import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,equipment} from '../catalog.js'
import {wowJobs} from '../dnd-career.js'
import {calculate,changeGear,changeLevel,createHero,d20Test,readHero,rest,restoreInitiativeTrinket,spend,useClassPower} from '../rules.js'
import {editor,sheet,shopContents} from '../views.js'

const make=(id,name,level=3,wow=false,extra={})=>{
  const list=wow?wowJobs:classes
  const job=list.findIndex(c=>(c.path||c.id)===id)
  const subclass=list[job].sub.findIndex(s=>s.name===name)
  assert.ok(subclass>=0,name)
  return readHero({...createHero(),race:3,bg:11,gear:-1,noBgPack:true,wow,wowJob:wow,wowRace:false,job,subclass,level,...extra})
}
const kits=['Набор для грима','Инструменты отравителя']
const tokens=h=>calculate(h).resources.find(r=>r.key==='soulTrinkets')
const inventory=html=>html.match(/<section data-part="inventory">([\s\S]*?)<\/section>/)[1]
const cases=[
  ['bard','Коллегия духов',3,['Игральные карты']],
  ['rogue','Убийца',3,kits],
  ['druid','Круг звёзд',3,['Звёздная карта']],
  ['rogue','Фантом',9,['Сувенир усопшего','Сувенир усопшего']]
]

test('only explicit grants from the 169 standard and Warcraft subclass paths enter the inventory',()=>{
  let total=0
  for(const list of [classes,wowJobs])for(const c of list)for(const sub of c.sub){
    const h=make(c.path||c.id,sub.name,20,list===wowJobs)
    const d=calculate(h)
    const expected=cases.find(([id,school])=>id===c.id&&school===sub.name)?.[3]||[]
    const fragments=d.resources.find(r=>r.key==='soulFragments')
    assert.deepEqual(d.addedItems,c.demonHunter?Array(fragments.left).fill('Фрагмент души'):expected,sub.name)
    assert.ok(d.classGear.every(g=>book.has(g.key)),sub.name)
    assert.equal(d.gold,0)
    total++
  }
  assert.equal(total,169)
})

test('an active feature grants its items exactly once, including Azeroth variants and existing saves',()=>{
  for(const [id,school,level,items] of cases)for(const wow of id==='bard'?[false]:[false,true]){
    const h=make(wow?'class/wow/'+id:id,school,level-1,wow)
    assert.deepEqual(calculate(h).addedItems,[])
    changeLevel(h,calculate(h),level)
    const old=JSON.parse(JSON.stringify(h))
    delete old.trinkets
    for(const hero of [h,readHero(old),readHero(readHero(h))]){
      const d=calculate(hero)
      assert.deepEqual(d.addedItems,items)
      assert.deepEqual([...hero.cart,...hero.loot],[])
      for(const item of items)assert.ok(d.carried.includes(item.toLowerCase().replaceAll('ё','е')))
      assert.equal(d.gold,0)
      if(school==='Убийца'||id==='bard')for(const name of items)assert.equal(d.prof.toolList.filter(t=>t===name).length,1)
      assert.deepEqual(calculate(hero).addedItems,items)
    }
    changeLevel(h,calculate(h),level-1)
    assert.deepEqual(calculate(h).addedItems,[])
    changeLevel(h,calculate(h),level)
    assert.deepEqual(calculate(h).addedItems,items)
    h.subclass=h.subclass===0?1:0
    assert.deepEqual(calculate(h).addedItems,[])
  }
})

test('the secondary class uses its own level and each subclass keeps its own inventory source',()=>{
  const assassin=classes.find(c=>c.id==='rogue').sub.findIndex(s=>s.name==='Убийца')
  const h=make('bard','Коллегия духов',5,false,{path:['bard','bard','rogue','rogue'],choices:{sub_rogue:assassin}})
  assert.deepEqual(calculate(h).addedItems,['Игральные карты'])
  changeLevel(h,calculate(h),6,'rogue')
  const d=calculate(h)
  assert.deepEqual(d.addedItems,['Игральные карты',...kits])
  assert.deepEqual(d.classGear.map(g=>g.source),['Коллегия духов','Убийца','Убийца'])
  for(const name of d.addedItems)assert.ok(d.prof.toolList.includes(name))
})

test('putting aside an issued tool leaves proficiency, gifts, purchases and the purse untouched',()=>{
  const h=make('rogue','Убийца',3,false,{extraGold:50})
  const kit=equipment.findIndex(e=>e.name===kits[0])
  for(const action of ['buy','takeGear'])assert.equal(changeGear(h,calculate(h),kit,action),undefined)
  const d=calculate(h)
  assert.equal(d.addedItems.filter(n=>n===kits[0]).length,3)
  assert.equal(changeGear(h,d,'disguise','toggleClassGear'),undefined)
  const saved=readHero(h),after=calculate(saved)
  assert.deepEqual(after.addedItems,[kits[0],kits[0],kits[1]])
  assert.ok(after.prof.toolList.includes(kits[0]))
  assert.equal(after.gold,d.gold)
  assert.match(shopContents(saved,after),/Вернуть/)
  assert.equal(changeGear(saved,after,'disguise','toggleClassGear'),undefined)
  assert.deepEqual(calculate(saved).addedItems,d.addedItems)
  saved.subclass=0
  assert.deepEqual(calculate(saved).addedItems,[kits[0],kits[0]])
  assert.ok(changeGear(saved,calculate(saved),'disguise','toggleClassGear'))
})

test('the builder, interactive inventory and printed sheet link to actual tools and feature cards',()=>{
  for(const [id,school,level] of cases){
    const h=make(id,school,level),d=calculate(h)
    const builder=editor(h,d,{step:6,query:'',queryFilter:''})
    for(const g of d.classGear)for(const html of [builder,inventory(sheet(h,d)),inventory(sheet(h,d,true))]){
      assert.ok(html.includes('data-value="'+g.key+'"'),g.key)
      assert.ok(html.includes(g.source))
    }
    if(id==='druid'){
      changeGear(h,d,'starMap','toggleClassGear')
      assert.doesNotMatch(inventory(sheet(h,calculate(h))),/Звёздная карта/)
      changeGear(h,calculate(h),'starMap','toggleClassGear')
      assert.deepEqual(calculate(h).addedItems,['Звёздная карта'])
    }
  }
})

test('a Phantom carries two tokens initially, learns higher capacity and only refills to two on long rest',()=>{
  const h=make('rogue','Фантом',9)
  const state=()=>[tokens(h).left,tokens(h).max,calculate(h).addedItems.length]
  assert.deepEqual(state(),[2,2,2])
  assert.ok(useClassPower(h,'soulTrinkets'))
  changeLevel(h,calculate(h),13)
  assert.deepEqual(state(),[1,3,1])
  rest(h,calculate(h),false)
  assert.deepEqual(state(),[1,3,1])
  rest(h,calculate(h),true)
  assert.deepEqual(state(),[2,3,2])
  spend(h,tokens(h),-1)
  changeLevel(h,calculate(h),17)
  rest(h,calculate(h),true)
  assert.deepEqual(state(),[3,4,3])
  spend(h,tokens(h),-1)
  assert.deepEqual(state(),[4,4,4])
  assert.equal(tokens(readHero(h)).left,4)
  assert.ok(changeGear(h,calculate(h),'soulTrinkets','toggleClassGear'))
  assert.equal(tokens(readHero({...h,trinkets:100})).left,4)
  assert.equal(tokens(readHero({...h,trinkets:-1})).left,0)
})

test('the last Phantom token controls Constitution and death saves, initiative restores one only from level 17',()=>{
  for(const level of [16,17]){
    const h=make('rogue','Фантом',level)
    const roll=(kind,key)=>d20Test(calculate(h),kind,key,()=>10).rolls.length
    assert.equal(roll('deathSave'),2)
    assert.equal(roll('saveRoll',2),2)
    assert.equal(roll('concentration',2),2)
    assert.equal(roll('saveRoll',1),1)
    spend(h,tokens(h),2)
    assert.equal(roll('saveRoll',2),1)
    assert.equal(roll('deathSave'),1)
    assert.equal(tokens(readHero(h)).left,0)
    assert.equal(restoreInitiativeTrinket(h,calculate(h)),level===17)
    assert.equal(tokens(h).left,level===17?1:0)
    assert.equal(restoreInitiativeTrinket(h,calculate(h)),false)
  }
})

test('demon hunter crystals follow the existing resource instead of producing a second stack',()=>{
  const h=make('class/wow/demon-hunter','Истребление',11,true)
  const d=calculate(h),pool=d.resources.find(r=>r.key==='soulFragments')
  assert.equal(d.classGear[0].pool,pool)
  assert.equal(d.addedItems.length,pool.left)
  assert.ok(useClassPower(h,'soulFragments'))
  assert.equal(calculate(readHero(h)).addedItems.length,pool.left-1)
  rest(h,calculate(h),true)
  assert.equal(calculate(h).addedItems.length,pool.max)
})
