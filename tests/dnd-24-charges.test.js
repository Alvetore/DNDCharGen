import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {calculate,changeMagicItem,createHero,readHero,rest} from '../rules.js'
import {chargePools} from '../dnd-charges.js'
import {magicReaderTools,sheet} from '../views.js'
import {toLss,fromLss} from '../lss.js'
import {getText,makeText} from '../lss-common.js'

const entries=[...book.values()].filter(e=>e.magicItem&&e.fields.Заряды)
const key=en=>entries.find(e=>e.en===en).key
const hero=(...names)=>readHero({...createHero(),race:3,bg:11,level:6,job:classes.findIndex(c=>c.id==='artificer'),
  magicItems:names.map(en=>({key:key(en)}))})
const adjust=(h,id,amount,key='charges')=>changeMagicItem(h,id,'charges',{key,action:'adjust',amount})
const recover=(h,id,roll,key='charges')=>changeMagicItem(h,id,'charges',{key,action:'recover',roll})
const wand='Wand of Secrets',vecna='Eye and Hand of Vecna'

test('all charged items use bounded, independent pools and only explicit recovery',()=>{
  assert.equal(entries.length,127)
  let dawn=0,finite=0,rolled=0
  for(const entry of entries){
    const h=hero(entry.en),item=h.magicItems[0]
    for(let p of chargePools(entry,item)){
      const {key:k}=p,id=entry.key
      if(p.initial){
        assert.equal(item[k],undefined)
        assert.equal(recover(h,id,()=>0,k),false)
        assert.equal(recover(h,id,n=>n,k),true)
        p=chargePools(entry,item)[0]
        assert.equal(recover(h,id,()=>1,k),false)
        rolled++
      }
      assert.equal(item[k],p.max,entry.en)
      assert.equal(adjust(h,id,-p.max-1,k),false)
      assert.equal(adjust(h,id,-p.max,k),true)
      assert.equal(readHero(h).magicItems[0][k],0)
      assert.equal(adjust(h,id,-1,k),false)
      assert.equal(adjust(h,id,0.5,k),false)
      if(p.when){
        if(p.when==='На рассвете')dawn++
        const faces=[]
        assert.equal(recover(h,id,n=>{faces.push(n);return 1},k),true,entry.en)
        assert.equal(item[k],Math.min(p.max,p.roll?p.roll.count+p.roll.bonus:Number(p.restore)))
        assert.equal(faces.length,p.roll?.count||0)
        if(item[k]<p.max)assert.ok(recover(h,id,n=>n,k))
        assert.ok(item[k]<=p.max)
      }else{
        finite++
        assert.equal(recover(h,id,()=>1,k),false)
        assert.equal(item[k],0)
      }
    }
  }
  assert.deepEqual({dawn,finite,rolled},{dawn:118,finite:8,rolled:2})
})

test('short and long rests never trigger dawn, dusk or the goat’s seven-day return',()=>{
  const h=hero('Rod of Resurrection','Robe of Stars','Figurine of Wondrous Power (ivory goats)','Wand of Polymorph')
  const [rod,robe,goats,poly]=h.magicItems
  for(const m of h.magicItems)assert.ok(adjust(h,m.key,-m.charges))
  for(const long of [false,true])rest(h,calculate(h),long)
  assert.deepEqual(h.magicItems.map(m=>m.charges),[0,0,0,0])
  assert.ok(recover(h,rod.key))
  assert.equal(rod.charges,1)
  assert.ok(recover(h,robe.key,n=>n-1))
  assert.equal(robe.charges,5)
  assert.ok(adjust(h,goats.key,1))
  assert.equal(recover(h,goats.key),false)
  assert.ok(adjust(h,goats.key,-1))
  assert.ok(recover(h,goats.key))
  assert.equal(goats.charges,24)
  const d=calculate(h)
  assert.match(magicReaderTools(book.get(poly.key),false,d),/Последний заряд.*к20/)
  assert.match(sheet(h,d),/В сумерках \+1к6/)
  assert.match(sheet(h,d,true),/Звёзды 5\/6/)
  assert.ok(recover(h,poly.key,()=>3))
  assert.equal(poly.charges,4)
  assert.ok(recover(h,poly.key,()=>6))
  assert.equal(poly.charges,7)
})

test('a destroyed scarab stops granting protection without erasing the record or preventing a correction',()=>{
  const h=hero('Scarab of Protection'),id=h.magicItems[0].key
  const base=calculate(h).ac
  assert.ok(changeMagicItem(h,id,'equip')&&changeMagicItem(h,id,'attune'))
  assert.equal(calculate(h).ac,base+1)
  assert.ok(adjust(h,id,-12))
  assert.equal(calculate(readHero(h)).ac,base)
  assert.ok(adjust(h,id,1))
  assert.equal(calculate(h).ac,base+1)
})

test('invalid charge fields cannot replace inventory keys, equip items or forge a variable maximum',()=>{
  const h=hero(wand,'Nine Lives Stealer')
  const [a,b]=h.magicItems
  for(const k of ['key','equipped','__proto__','handCharges'])assert.equal(adjust(h,a.key,-1,k),false)
  assert.equal(recover(h,b.key,()=>9),false)
  assert.ok(recover(h,b.key,()=>1))
  assert.equal(b.chargeLimit,2)
  assert.ok(adjust(h,b.key,-1))
  assert.deepEqual(readHero(h).magicItems,h.magicItems)
  const [x,y]=readHero({...h,magicItems:[{...a,charges:-12},{...b,chargeLimit:99}]}).magicItems
  assert.deepEqual(x,{key:a.key,equipped:false,charges:0})
  assert.equal(y.chargeLimit,undefined)
  assert.equal(y.charges,undefined)
})

test('LSS item counters survive edits independently of replicas, personal gear and the native snapshot',()=>{
  const h=hero(wand,vecna,'Luck Blade')
  const [a,b,c]=h.magicItems
  h.replicas.plans[0]=a.key
  h.replicas.items=[{copy:1,key:a.key,charges:3,equipped:false}]
  h.blocks=[{key:'items',title:'Сокровища и предметы',text:book.get(a.key).name+'\nЛичная заметка'}]
  assert.ok(changeMagicItem(h,a.key,'equip'))
  assert.ok(adjust(h,a.key,-1))
  assert.ok(adjust(h,'replica-1',-3))
  assert.match(magicReaderTools(book.get(a.key),false,calculate(h)),/Заряды 2\/3[\s\S]*Реплика №1[\s\S]*Заряды 0\/3/)
  assert.ok(adjust(h,b.key,-2,'handCharges'))
  assert.ok(recover(h,c.key,()=>2))
  assert.ok(adjust(h,c.key,-2))
  const f=toLss(h),data=JSON.parse(f.data)
  const pools=Object.values(data.resources).filter(r=>r.location==='items')
  assert.equal(pools.length,5)
  for(const r of pools){
    assert.ok(data.text.items.value.data.content.some(node=>node.type==='resource'&&node.attrs.id===r.id&&node.attrs.textName==='items'))
    assert.equal(r.isShortRest||r.isLongRest,false)
    assert.equal(r.resolvedMax,undefined)
  }
  assert.deepEqual(fromLss(f).hero.magicItems,h.magicItems)
  pools.find(r=>r.name.startsWith('Рука ·')).current=0
  pools.find(r=>r.name.includes('Реплика №')).current=1
  f.data=JSON.stringify(data)
  for(const embedded of [true,false]){
    if(!embedded)delete f.forge24
    const copy=fromLss(f).hero
    assert.deepEqual(copy.magicItems,[a,{...b,handCharges:0},c])
    assert.equal(copy.replicas.items[0].charges,1)
    assert.deepEqual(copy.resources,[])
    assert.equal(copy.blocks.find(x=>x.key==='items').text,h.blocks[0].text)
    assert.equal(getText(JSON.parse(toLss(copy).data),'items'),getText(data,'items'))
  }
})

test('legacy replica charge text and ordinary item names do not create extra magic gear',()=>{
  const h=hero()
  h.replicas.plans[0]=key(wand)
  h.replicas.items=[{copy:1,key:key(wand),charges:3,equipped:false}]
  const f=toLss(h),data=JSON.parse(f.data),name=book.get(key(wand)).name
  f.forge24TextVersion=3
  data.text.items=makeText('items',[name,'Реплика №1 · '+name+' · заряды 0'])
  for(const [id,r] of Object.entries(data.resources))if(r.location==='items')delete data.resources[id]
  f.data=JSON.stringify(data)
  for(const embedded of [true,false]){
    if(!embedded)delete f.forge24
    const copy=fromLss(f).hero
    assert.deepEqual(copy.magicItems,[])
    assert.equal(copy.replicas.items[0].charges,0)
    assert.equal(copy.blocks.find(x=>x.key==='items').text,name)
  }
})
