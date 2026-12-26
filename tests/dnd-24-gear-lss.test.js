import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,equipment} from '../catalog.js'
import {wowJobs} from '../dnd-career.js'
import {calculate,createHero,readHero} from '../rules.js'
import {fromLss,toLss} from '../lss.js'
import {getText,makeText} from '../lss-common.js'

const make=(id,name,extra={})=>{
  const catalog=extra.wowJob?wowJobs:classes
  const job=catalog.findIndex(c=>c.id===id&&(!extra.wowJob||c.demonHunter))
  const subclass=catalog[job].sub.findIndex(s=>s.name===name)
  assert.ok(subclass>=0)
  return readHero({...createHero(),wowRace:false,race:3,bg:11,level:12,gear:-1,noBgPack:true,job,subclass,...extra})
}
const item=(h,id)=>calculate(h).classGear.find(g=>g.id===id)
const content=file=>JSON.parse(file.data)
const equipmentRows=file=>getText(content(file),'equipment').split('\n')
const changeRows=(file,fn)=>{
  const data=content(file)
  data.text.equipment=makeText('equipment',fn(equipmentRows(file)))
  return {...file,data:JSON.stringify(data)}
}
const standalone=({forge24,...file})=>file
const restore=file=>{
  const {hero,missing}=fromLss(file)
  assert.deepEqual(missing,[])
  return hero
}
const disguise='Набор для грима'
const poisoner='Инструменты отравителя'
const disguiseIndex=equipment.findIndex(e=>e.name===disguise)
const assassin=extra=>make('rogue','Убийца',extra)

test('permanent subclass equipment stays separate from personal copies with and without forge24',()=>{
  const h=assassin({cart:[disguiseIndex],loot:[disguiseIndex],extraGold:50})
  const file=toLss(h),rows=equipmentRows(file)
  assert.equal(rows.filter(row=>row===disguise).length,2)
  assert.equal(rows.filter(row=>row==='Подкласс · Убийца · '+disguise).length,1)
  for(const copy of [file,standalone(file),content(file)]){
    const hero=restore(copy),d=calculate(hero)
    assert.equal(d.gold,25)
    assert.equal(item(hero,'disguise').count,1)
    assert.equal(item(hero,'poisoner').count,1)
    assert.doesNotMatch(hero.custom,/Подкласс · /)
    assert.deepEqual(equipmentRows(toLss(hero)),rows)
  }
  const original=restore(file)
  assert.deepEqual(original.cart,h.cart)
  assert.deepEqual(original.loot,h.loot)
})

test('deleting a grant leaves ordinary copies and gold intact and survives repeated exports',()=>{
  const h=assassin({cart:[disguiseIndex],loot:[disguiseIndex],extraGold:50})
  const file=changeRows(toLss(h),rows=>rows.filter(row=>row!=='Подкласс · Убийца · '+disguise))
  for(const copy of [file,standalone(file),content(file)]){
    const hero=restore(copy)
    assert.ok(item(hero,'disguise').hidden)
    assert.equal(item(hero,'poisoner').count,1)
    assert.equal(calculate(hero).gold,25)
    assert.deepEqual(equipmentRows(toLss(hero)),equipmentRows(file))
  }
  assert.deepEqual(restore(file).cart,h.cart)
  assert.deepEqual(restore(file).loot,h.loot)
  const empty=changeRows(file,rows=>rows.filter(row=>!row.startsWith('Подкласс · ')))
  for(const copy of [empty,standalone(empty)]){
    const hero=restore(copy)
    assert.ok(item(hero,'disguise').hidden&&item(hero,'poisoner').hidden)
    assert.deepEqual(equipmentRows(toLss(hero)),equipmentRows(empty))
  }
})

test('legacy v2 saves keep purchases and start with their new subclass grants',()=>{
  const h=assassin({gear:0,cart:[disguiseIndex],extraGold:50})
  const file=changeRows(toLss(h),rows=>rows.filter(row=>!row.startsWith('Подкласс · ')))
  file.forge24TextVersion=2
  const hero=restore(file)
  assert.equal(hero.gear,0)
  assert.deepEqual(hero.cart,[disguiseIndex])
  assert.equal(calculate(hero).gold,calculate(h).gold)
  assert.equal(item(hero,'disguise').count,1)
  assert.equal(item(hero,'poisoner').count,1)
})

test('plain LSS inventory keeps explicitly listed tools and gains only missing ones',()=>{
  const sheet=content(toLss(assassin()))
  sheet.text.equipment={value:'<p>Кинжал, '+disguise+', Верёвка</p><p>Записка про Инструменты отравителя</p>'}
  const hero=restore(sheet)
  assert.match(hero.custom,/Кинжал, Набор для грима, Верёвка/)
  assert.match(hero.custom,/Записка про Инструменты отравителя/)
  assert.equal(item(hero,'poisoner').count,1)
  const file=toLss(hero)
  assert.equal(equipmentRows(file).join('\n').match(/Набор для грима/g).length,1)
  assert.deepEqual(equipmentRows(toLss(restore(standalone(file)))),equipmentRows(file))
})

test('the only grant can be hidden for a bard or a druid even without the embedded hero',()=>{
  for(const [id,name,key] of [['bard','Коллегия духов','cards'],['druid','Круг звёзд','starMap']]){
    const h=make(id,name),given=toLss(h)
    assert.equal(item(h,key).count,1)
    assert.equal(equipmentRows(given).filter(row=>row.startsWith('Подкласс · ')).length,1)
    const removed=changeRows(given,()=>[])
    assert.ok(item(restore(standalone(removed)),key).hidden)
    h.choices['stash_'+key]=1
    const hidden=toLss(h)
    assert.ok(item(restore(hidden),key).hidden)
    assert.ok(item(restore(standalone(hidden)),key).hidden)
  }
})

test('edited resource counters override stale equipment quantities for trinkets and soul fragments',()=>{
  const phantom=make('rogue','Фантом',{trinkets:2})
  const hunter=make('ranger','Отмщение',{wow:true,wowJob:true,level:18,spent:{soulFragments:1}})
  for(const [h,key] of [[phantom,'soulTrinkets'],[hunter,'soulFragments']]){
    const grant=item(h,key),file=toLss(h)
    assert.ok(grant.count>=2)
    assert.ok(equipmentRows(file).some(row=>row.includes(grant.name)&&row.includes('× '+grant.count)))
    for(const n of [-1,0,1,grant.count,grant.pool.max+5]){
      const data=content(file)
      const counter=Object.values(data.resources).find(r=>r.name===grant.pool.name)
      counter.current=n
      for(const source of [file,standalone(file)]){
        const hero=restore({...source,data})
        const count=Math.max(0,Math.min(grant.pool.max,n))
        assert.equal(item(hero,key).count,count)
        assert.doesNotMatch(hero.custom,/Подкласс · /)
        if(key==='soulTrinkets'){
          assert.equal(hero.trinkets,count)
          assert.equal(hero.spent.soulTrinkets,undefined)
        }
        assert.equal(item(restore(toLss(hero)),key).count,count)
        const rows=equipmentRows(toLss(hero)).filter(row=>row.includes(grant.name))
        assert.equal(rows.length,1)
        assert.ok(rows[0].endsWith('× '+count))
      }
    }
  }
})

test('unmarked resource rows in an external text inventory do not create an extra stock',()=>{
  const sheet=content(toLss(make('rogue','Фантом')))
  delete sheet.resources
  sheet.text.equipment=makeText('equipment',['Сувенир усопшего × 1','Памятка про сувенир усопшего'])
  const hero=restore(sheet)
  assert.equal(hero.custom,'Памятка про сувенир усопшего')
  assert.equal(hero.trinkets,1)
  assert.equal(item(hero,'soulTrinkets').count,1)
})

test('a text-only editor can discard counters without restoring empty stocks',()=>{
  for(const [h,key] of [
    [make('rogue','Фантом',{trinkets:0}),'soulTrinkets'],
    [make('ranger','Отмщение',{wow:true,wowJob:true,spent:{soulFragments:99}}),'soulFragments']
  ]){
    const sheet=content(toLss(h))
    delete sheet.resources
    const hero=restore(sheet)
    assert.equal(item(hero,key).count,0)
    assert.doesNotMatch(hero.custom,/Подкласс · /)
  }
})
