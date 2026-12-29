import assert from 'node:assert/strict'
import test from 'node:test'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {calculate,createHero,readHero,changeMagicItem} from '../rules.js'
import {tickEffects} from '../dnd-effects.js'
import {prepareItemAction} from '../dnd-gear-casting.js'
import {summonRule,summonFamily} from '../dnd-item-summons.js'
import {dismissSummon,changeSummonHP,summonStats} from '../dnd-summons.js'
import {fromLss,toLss} from '../lss.js'
import {getText,makeText} from '../lss-common.js'

const entries=[...book.values()].filter(e=>e.magicItem&&(summonRule(e)||summonFamily(e)))
const key=id=>entries.find(e=>e.key.startsWith('items/'+id+'-')).key
const hero=(ids,extra={})=>readHero({...createHero(),race:3,bg:11,level:14,job:classes.findIndex(c=>c.id==='artificer'),
  armor:'none',shield:'no',wow:false,wowJob:false,wowRace:false,magicItems:ids.map(id=>({key:key(id)})),...extra})
const act=(h,id,mode='summon')=>prepareItemAction(h,typeof id==='string'?id:key(id),mode)
const call=(h,id,mode)=>assert.ok(act(h,id,mode)?.apply(()=>4).summoned)
const data=f=>JSON.parse(f.data)
const lines=f=>getText(data(f),'items').split('\n')
function edited(file,items){
  const d=data(file)
  d.text.items=makeText('items',items)
  return {...file,data:JSON.stringify(d)}
}
const bareAndNative=f=>[f,{...f,forge24:undefined},data(f)].map(src=>fromLss(src).hero)

test('all summon items survive standalone LSS including independent waits, daily powers, and stacked scrolls',()=>{
  assert.equal(entries.length,39)
  const h=hero([],{wow:true,magicItems:entries.map(e=>({key:e.key}))})
  call(h,17785,'both')
  dismissSummon(h,0)
  tickEffects(h,250)
  call(h,17414)
  call(h,15865)
  call(h,17498)
  changeMagicItem(h,key(16092),'addCopy')
  const active=fromLss(toLss(h)).hero
  assert.deepEqual(active.summons,h.summons)
  assert.deepEqual(active.magicItems,h.magicItems)
  dismissSummon(h,0)
  assert.deepEqual(h.magicItems.find(m=>m.key===key(17785)).summonWait,[100550,100800])
  const file=toLss(h)
  for(const copy of bareAndNative(file)){
    assert.deepEqual(copy.magicItems,h.magicItems)
    assert.equal(copy.blocks.find(b=>b.key==='items'),undefined)
    assert.equal(act(copy,17785,'both'),undefined)
    assert.equal(act(copy,15865),undefined)
    assert.equal(act(copy,17414),undefined)
    assert.equal(act(copy,17498),undefined)
  }
})

test('a replica and the real lion pair have separate origins, HP, and waits after round-trip',()=>{
  const id=key(17785)
  const h=hero([17785],{replicas:{plans:[id],items:[{key:id,copy:1}]}})
  call(h,id,'first')
  call(h,'replica-1','both')
  const back=fromLss(toLss(h)).hero
  assert.equal(back.summons.length,3)
  assert.ok(changeSummonHP(back,calculate(back),1,-22))
  assert.equal(back.magicItems[0].summonWait,undefined)
  assert.deepEqual(back.replicas.items[0].summonWait,[100800,0])
  assert.ok(changeSummonHP(back,calculate(back),0,-5))
  tickEffects(back,600)
  for(const copy of bareAndNative(toLss(back))){
    assert.deepEqual(copy.replicas.items[0].summonWait,[100200,100800])
    assert.deepEqual(copy.magicItems[0].summonWait,[100800,0])
  }
})

test('dancing broom and python require attunement and break only if reduced to zero in creature form',()=>{
  for(const id of [15845,16119]){
    const h=hero([id])
    assert.equal(act(h,id),undefined)
    assert.ok(changeMagicItem(h,key(id),'equip'))
    assert.equal(act(h,id),undefined)
    assert.ok(changeMagicItem(h,key(id),'attune'))
    call(h,id)
    const hp=h.summons[0].hp
    changeSummonHP(h,calculate(h),0,-hp+1)
    tickEffects(h,14400)
    const back=fromLss(toLss(h)).hero
    assert.equal(summonStats(calculate(back),back.summons[0]).current,1)
    assert.equal(act(back,id),undefined)
    dismissSummon(back,0)
    if(id===16119){
      tickEffects(back,599)
      assert.equal(act(back,id),undefined)
      tickEffects(back)
    }
    call(back,id)
    assert.equal(back.summons[0].lost,0)
    changeSummonHP(back,calculate(back),0,-hp)
    assert.equal(back.summons.length,0)
    assert.ok(back.magicItems[0].broken)
    for(const copy of bareAndNative(toLss(back))){
      assert.ok(copy.magicItems[0].broken)
      assert.equal(act(copy,id),undefined)
    }
  }
})

test('the traveling goat spends an hour, never interferes with either giant goat, and has no separate wait',()=>{
  const h=hero([17786])
  call(h,17786,'travel')
  assert.equal(h.magicItems[0].charges,23)
  assert.equal(h.summons[0].key,'bestiary/21526-riding-horse')
  assert.equal(act(h,17786,'travel'),undefined)
  call(h,17786,'terror')
  const copy=readHero(h)
  tickEffects(copy,600)
  assert.equal(copy.summons.length,1)
  assert.equal(copy.summons[0].itemChoice,'terror')
  call(copy,17786,'travel')
  dismissSummon(copy,0)
  assert.deepEqual(copy.magicItems[0].summonWait,[0,15*14400])
  assert.equal(copy.magicItems[0].charges,22)
})

test('invalid summon identities, impossible waits and forged creature stats never bypass catalogue bounds',()=>{
  const h=hero([17784])
  call(h,17784)
  const row=h.summons[0]
  const sanitized=readHero({...h,summons:[{...row,hp:9000,ac:79,attack:90,slotted:true,split:true},
    {...row,key:'bestiary/21585-tarrasque'},{...row,itemChoice:'invented'},{...row,left:0},{...row,lost:row.hp}]})
  assert.deepEqual(sanitized.summons,[row])
  dismissSummon(h,0)
  const f=toLss(h)
  for(const value of ['1 | 2','-4','999999','0','90.5','2 | foo']){
    const changes=lines(f).map(s=>s.replace('72000',value))
    const copy=fromLss(edited(f,changes)).hero
    assert.deepEqual(copy.magicItems,h.magicItems)
    assert.equal(copy.blocks.find(b=>b.key==='items').text,changes[0])
  }
})

test('original v7 summoning item names remain personal text without forge24 and do not duplicate on editing a legacy sheet',()=>{
  const name=book.get(key(17785)).name
  const h=hero([17785],{blocks:[{key:'items',title:'Предметы',text:name+'\nЗаметка'}]})
  const file=edited(toLss(h),[name,'Правка',name])
  file.forge24TextVersion=7
  const [withCopy,...bare]=bareAndNative(file)
  assert.deepEqual(withCopy.magicItems,h.magicItems)
  assert.equal(withCopy.blocks.find(b=>b.key==='items').text,name+'\nПравка')
  for(const copy of bare)assert.equal(copy.magicItems.length,0)
})
