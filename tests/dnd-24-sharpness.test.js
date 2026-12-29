import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,equipment,spells} from '../catalog.js'
import {calculate,changeMagicItem,createHero,readHero,rest} from '../rules.js'
import {applyCast} from '../dnd-session.js'
import {takeForm} from '../dnd-forms.js'
import {shotWithAmmo} from '../dnd-effects.js'
import {toLss,fromLss} from '../lss.js'
import {sharpnessOptions,applySharpness} from '../dnd-sharpness.js'

const oil='items/16003-oil-of-sharpness',weapon='items/16819-weapon-3',ammo='items/16823-ammunition-3'
const sword='0:Длинный меч',dagger='0:Кинжал'
const job=id=>classes.findIndex(c=>c.id===id)
const gear=name=>equipment.findIndex(e=>e.name===name)
const hero=opts=>readHero({...createHero(),race:3,bg:11,level:5,job:job('fighter'),gear:-1,noBgPack:true,
  armor:'none',shield:'no',loot:[gear('Длинный меч')],magicItems:[{key:oil}],...opts})
const options=h=>sharpnessOptions(calculate(h))
const keys=h=>options(h).map(o=>o.key)
const stack=(h,key)=>calculate(h).magicGear.items.find(m=>m.id===key)
const strikes=h=>calculate(h).attacks.map(a=>[a.name,a.attack,a.damage])
function reject(h,key,count=1,id=oil){
  const before=structuredClone(h.magicItems)
  assert.equal(applySharpness(h,id,key,count),undefined)
  assert.deepEqual(h.magicItems,before)
}

test('one vial permanently enhances one existing piercing or slashing melee weapon',()=>{
  const h=hero({extra:'Кинжал, Боевой посох, Дротик, Длинный лук'})
  assert.deepEqual(keys(h),[dagger,sword,'ammo'])
  for(const key of ['0:Боевой посох','0:Дротик','0:Длинный лук','0:Рапира','0:Безоружный удар'])reject(h,key)
  reject(h,sword,2)
  const before=strikes(h)
  assert.match(applySharpness(h,oil,sword),/Длинный меч.*\+3/)
  assert.deepEqual(h.magicItems,[{key:weapon,equipped:true,weaponTarget:sword}])
  const expected=before.map(row=>row[0]==='Длинный меч'?['Длинный меч',10,'1к8+7']:row)
  assert.deepEqual(strikes(h),expected)
  rest(h,calculate(h),true)
  assert.deepEqual(strikes(readHero(h)),expected)
  assert.deepEqual(strikes(fromLss(toLss(h)).hero),expected)
  assert.ok(changeMagicItem(h,weapon,'equip'))
  assert.deepEqual(strikes(h),before)
  assert.deepEqual(keys(h),[])
  reject(h,dagger)
})

test('manual and imported attacks, magic bindings and elemental weapon are ineligible',()=>{
  const h=hero({attacks:[{name:'Длинный меч',stat:0,trained:true,bonus:0,damage:'1к8+4',type:'Рубящий'}]})
  const external=toLss(h)
  delete external.forge24
  for(const actor of [h,fromLss(external).hero]){
    assert.deepEqual(keys(actor),['ammo'])
    reject(actor,sword)
  }
  const enchanted=hero({magicItems:[{key:oil},{key:'items/16817-weapon-1',weaponTarget:sword,equipped:true}]})
  reject(enchanted,sword)
  enchanted.magicItems[1].equipped=false
  reject(enchanted,sword)
  const caster=hero()
  applyCast(caster,spells.find(s=>s.en==='Elemental Weapon'),3,{weapon:'Длинный меч',choice:'Огонь'})
  assert.ok(calculate(caster).attacks[0].elemental)
  reject(caster,sword)
})

test('recheck the weapon, bottle, user and current form at the moment of application',()=>{
  const h=hero()
  assert.ok(keys(h).includes(sword))
  h.loot=[]
  reject(h,sword)
  reject(h,'ammo',1,'items/16002-oil-of-etherealness')
  const druid=hero({job:job('druid')}),d=calculate(druid)
  assert.ok(takeForm(druid,d,d.wildShape.known[0].key))
  for(const actor of [druid,hero({conditions:['stunned']}),hero({damage:999}),hero({exhaustion:6}),hero({effects:{potionGas:100}})]){
    assert.deepEqual(options(actor),[])
    reject(actor,sword)
    reject(actor,'ammo')
  }
})

test('ammunition consumes one vial per batch, respects capacity and keeps previous inventory intact',()=>{
  const h=hero({magicItems:[{key:oil,quantity:3},{key:ammo,quantity:77},{key:weapon,equipped:true,weaponTarget:'0:Длинный лук'}]})
  const saved=structuredClone(h.magicItems[2])
  assert.deepEqual(keys(h),['ammo'])
  assert.equal(options(h)[0].max,20)
  reject(h,sword)
  for(const n of [0,-1,1.5,NaN,Infinity,'5',21])reject(h,'ammo',n)
  assert.ok(applySharpness(h,oil,'ammo',20))
  assert.equal(stack(h,ammo).quantity,97)
  assert.equal(stack(h,oil).quantity,2)
  assert.equal(options(h)[0].max,2)
  reject(h,'ammo',3)
  assert.ok(applySharpness(h,oil,'ammo',2))
  assert.equal(stack(h,ammo).quantity,99)
  assert.equal(stack(h,oil).quantity,1)
  assert.deepEqual(options(h),[])
  reject(h,'ammo')
  assert.deepEqual(h.magicItems[2],saved)
})

test('new +3 ammunition and unused oil survive native and standalone LSS without double counting',()=>{
  const h=hero({extra:'Короткий лук',magicItems:[{key:oil,quantity:3}]})
  assert.ok(applySharpness(h,oil,'ammo',17))
  assert.ok(applySharpness(h,oil,sword))
  const file=toLss(h)
  for(const src of [file,{...file,forge24:undefined},JSON.parse(file.data)]){
    const restored=fromLss(src).hero,d=calculate(restored)
    const bow=d.attacks.find(a=>a.name==='Короткий лук')
    assert.equal(stack(restored,oil).quantity,1)
    assert.equal(stack(restored,ammo).quantity,17)
    assert.equal(shotWithAmmo(bow,stack(restored,ammo)).attack,bow.attack+3)
    assert.deepEqual(strikes(restored),strikes(h))
    reject(restored,sword)
  }
})

test('a full inventory can reuse the last vial row or top up existing stock, never lose items',()=>{
  const filler=[...book.values()].filter(e=>e.magicItem&&!e.attune&&!e.wow&&e.kind==='Чудесный предмет')
    .slice(0,99).map(e=>({key:e.key}))
  const h=hero({magicItems:[...filler,{key:oil,quantity:2}]})
  assert.equal(h.magicItems.length,100)
  assert.deepEqual(options(h),[])
  reject(h,sword)
  reject(h,'ammo')
  const next=hero({magicItems:[...filler.slice(1),{key:ammo},{key:oil,quantity:2}]})
  assert.ok(applySharpness(next,oil,'ammo',2))
  assert.equal(stack(next,ammo).quantity,3)
  assert.ok(applySharpness(next,oil,sword))
  assert.equal(next.magicItems.length,100)
  assert.deepEqual(next.magicItems.slice(0,98).map(m=>m.key),filler.slice(1).map(m=>m.key))
  assert.equal(stack(next,oil),undefined)
  assert.equal(stack(next,weapon).weaponTarget,sword)
})
