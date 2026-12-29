import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {calculate,changeMagicItem,createHero,readHero,rest} from '../rules.js'
import {prepareItemRecovery,recoveryOptions,recoveryRule} from '../dnd-item-recovery.js'
import {takeForm} from '../dnd-forms.js'

const entries=new Map([...book.values()].filter(e=>e.magicItem).map(e=>[e.en,e]))
const key=name=>entries.get(name).key
const pearl=key('Pearl of Power'),ring=key('Spell-Refueling Ring'),armor=key('Spell-Fueling Armor')
const battery=key('Arcane Battery'),wand=key('Wand of Secrets'),vecna=key('Eye and Hand of Vecna')
const hero=(job='cleric',opts={})=>readHero({...createHero(),race:3,bg:11,level:7,
  job:classes.findIndex(c=>c.id===job),gear:-1,noBgPack:true,armor:'none',shield:'no',...opts})
function take(h,id,wear=true){
  assert.ok(changeMagicItem(h,id,'take'))
  if(wear)assert.ok(changeMagicItem(h,id,'equip'))
  if(book.get(id).attune)assert.ok(changeMagicItem(h,id,'attune'))
}
const adjust=(h,id,amount,key='charges')=>assert.ok(changeMagicItem(h,id,'charges',{key,action:'adjust',amount}))
const status=(h,id)=>recoveryOptions(h,calculate(h),id)
const choices=(h,id)=>status(h,id).options.map(o=>o.key)
const noRoll=()=>assert.fail('this action should not roll dice')

test('the three slot restorers and sorcery orb have dawn powers, and the battery is consumable',()=>{
  const daily=[pearl,ring,armor,key('Orb of Sorcery')]
  assert.deepEqual([...entries.values()].filter(e=>recoveryRule(e)).map(e=>e.key).sort(),[...daily,battery].sort())
  for(const id of daily)assert.equal(recoveryRule(book.get(id)).reset,'dawn')
  assert.ok(!recoveryRule(book.get(battery)).reset)
  const h=hero()
  take(h,wand)
  for(const id of [wand,ring,'unknown']){
    assert.equal(status(h,id),undefined)
    assert.equal(prepareItemRecovery(h,id,'slot0'),undefined)
  }
})

test('pearl only needs attunement and possession, ring must be worn, uses last until an explicit dawn',()=>{
  const h=hero('wizard',{spent:{slot0:3,slot1:1,slot2:1,slot3:1}})
  take(h,pearl,false)
  take(h,ring,false)
  assert.deepEqual(choices(h,pearl),['slot0','slot1','slot2'])
  assert.match(status(h,ring).reason,/наденьте/)
  assert.ok(changeMagicItem(h,ring,'equip'))
  assert.deepEqual(choices(h,ring),choices(h,pearl))
  for(const key of ['slot3','slot0+slot1','pact0','__proto__'])assert.ok(!prepareItemRecovery(h,ring,key))
  const plan=prepareItemRecovery(h,pearl,'slot0')
  assert.deepEqual(plan.dice,[])
  assert.ok(plan.apply(noRoll))
  assert.ok(!plan.apply(noRoll))
  assert.deepEqual(h.spent,{slot0:2,slot1:1,slot2:1,slot3:1})
  assert.match(status(readHero(h),pearl).reason,/рассвета/)
  assert.ok(prepareItemRecovery(h,ring,'slot1').apply(noRoll))
  assert.equal(h.spent.slot1,0)
  for(const long of [false,true])rest(h,calculate(h),long)
  h.spent.slot0=1
  for(const id of [pearl,ring])assert.match(status(h,id).reason,/рассвета/)
  assert.ok(!changeMagicItem(h,ring,'resetPowers','dusk'))
  assert.ok(changeMagicItem(h,ring,'resetPowers','dawn'))
  assert.deepEqual(choices(h,ring),['slot0'])
  assert.ok(!prepareItemRecovery(h,pearl,'slot0'))
})

test('the ring and pearl support single-class and multiclass Pact Magic without changing the level or ordinary slots',()=>{
  const high=hero('warlock',{spent:{slot3:1}})
  take(high,pearl)
  assert.deepEqual(choices(high,pearl),[])
  const pure=hero('warlock',{level:5,spent:{slot2:2}})
  take(pure,ring)
  assert.match(status(pure,ring).options[0].label,/Магия договора.*3 ур/)
  assert.ok(prepareItemRecovery(pure,ring,'slot2').apply(noRoll))
  assert.equal(pure.spent.slot2,1)
  const mixed=hero('cleric',{path:['warlock','warlock','warlock'],spent:{slot0:1,slot1:1,pact1:2}})
  take(mixed,pearl)
  assert.deepEqual(choices(mixed,pearl),['slot0','slot1','pact1'])
  assert.ok(prepareItemRecovery(mixed,pearl,'pact1').apply(noRoll))
  assert.deepEqual(mixed.spent,{slot0:1,slot1:1,pact1:1})
})

test('Spell-Fueling Armor recovers every legal combination up to three levels at once without running another short rest',()=>{
  const spent={slot0:3,slot1:2,slot2:1,slot3:1,pact0:1}
  const h=hero('cleric',{level:9,path:['warlock','warlock'],spent})
  take(h,armor)
  assert.match(status(h,armor).reason,/доспех/)
  h.armor='Кожаный доспех'
  assert.match(status(h,armor).note,/короткого отдыха/)
  const legal=['slot0','slot1','slot2','slot0+slot0','slot0+slot1','slot0+slot0+slot0']
  assert.deepEqual(choices(h,armor).sort(),legal.sort())
  for(const bad of ['slot3','slot0+slot2','slot1+slot1','slot0+slot0+slot0+slot0','pact0'])
    assert.equal(prepareItemRecovery(h,armor,bad),undefined)
  for(const key of legal){
    const copy=readHero(h)
    assert.ok(prepareItemRecovery(copy,armor,key).apply(noRoll))
    const expected={...spent}
    for(const pool of key.split('+'))expected[pool]--
    assert.deepEqual(copy.spent,expected)
    assert.deepEqual(choices(copy,armor),[])
  }
  h.spent.slot0=1
  assert.ok(!choices(h,armor).includes('slot0+slot0'))
})

test('an expired or conflicting slot choice does not consume any part of the power',()=>{
  const h=hero('cleric',{armor:'Кожаный доспех',spent:{slot0:3,slot1:1}})
  take(h,armor)
  const choose=()=>prepareItemRecovery(h,armor,'slot0+slot1')
  const stale=choose()
  h.spent.slot0=2
  assert.ok(!stale.apply(noRoll))
  const removed=choose()
  changeMagicItem(h,armor,'attune')
  assert.match(status(h,armor).reason,/настройтесь/)
  assert.ok(!removed.apply(noRoll))
  changeMagicItem(h,armor,'attune')
  const swapped=choose()
  changeMagicItem(h,armor,'attune')
  assert.ok(changeMagicItem(h,armor,'remove'))
  take(h,armor)
  assert.ok(!swapped.apply(noRoll))
  const first=choose(),second=choose()
  assert.deepEqual(h.spent,{slot0:2,slot1:1})
  assert.ok(first.apply(noRoll))
  assert.ok(!second.apply(noRoll))
  assert.deepEqual(h.spent,{slot0:1,slot1:0})
})

test('merged gear and an incapacitated character cannot use a pearl or battery',()=>{
  const h=hero('druid',{level:5,spent:{slot0:1}})
  take(h,pearl,false)
  take(h,battery,false)
  take(h,wand)
  adjust(h,wand,-1)
  const before=calculate(h)
  assert.ok(takeForm(h,before,before.wildShape.known[0].key))
  for(const id of [pearl,battery])assert.match(status(h,id).reason,/слилось/)
  h.beastForm=null
  h.conditions=['stunned']
  for(const id of [pearl,battery])assert.match(status(h,id).reason,/недееспособен/)
  h.conditions=[]
  h.damage=calculate(h).hp
  assert.ok(!prepareItemRecovery(h,pearl,'slot0'))
})

test('the battery accepts only depleted dawn pools, including independent Vecna pools, and clamps to the maximum',()=>{
  const h=hero()
  take(h,battery,false)
  for(const name of ['Robe of Stars','Figurine of Wondrous Power (ivory goats)','Scarab of Protection','Wand of Secrets','Eye and Hand of Vecna']){
    const id=key(name)
    assert.ok(changeMagicItem(h,id,'take'))
    if(id!==wand)adjust(h,id,-1)
  }
  adjust(h,vecna,-5,'handCharges')
  const state=status(h,battery)
  assert.match(state.note,/потеряет магию.*удалён/)
  assert.deepEqual(state.options.map(o=>o.key),[vecna+':charges',vecna+':handCharges'])
  const plan=prepareItemRecovery(h,battery,vecna+':charges')
  assert.deepEqual(plan.dice,[{count:1,sides:4,bonus:1}])
  assert.match(plan.apply(n=>{assert.equal(n,4);return 4}),/Глаз \+1/)
  assert.ok(!plan.apply(noRoll))
  assert.ok(!h.magicItems.some(m=>m.key===battery))
  assert.deepEqual(calculate(h).magicGear.items.find(m=>m.id===vecna).pools.map(p=>p.left),[8,3])
  take(h,battery,false)
  assert.match(prepareItemRecovery(h,battery,vecna+':handCharges').apply(()=>1),/Рука \+2/)
  assert.equal(h.magicItems.find(m=>m.key===vecna).handCharges,5)
})

test('invalid rolls, a changing target and cancelled confirmations keep the battery intact',()=>{
  const h=hero()
  take(h,battery,false)
  take(h,wand)
  assert.deepEqual(choices(h,battery),[])
  adjust(h,wand,-3)
  const prepare=()=>prepareItemRecovery(h,battery,wand+':charges')
  for(const bad of [0,5,1.5,NaN,'2'])assert.ok(!prepare().apply(()=>bad))
  assert.ok(!prepareItemRecovery(h,battery,wand+':handCharges'))
  const stale=prepare()
  adjust(h,wand,1)
  assert.ok(!stale.apply(noRoll))
  const gone=prepare()
  assert.ok(changeMagicItem(h,wand,'remove'))
  take(h,wand)
  adjust(h,wand,-2)
  assert.ok(!gone.apply(noRoll))
  assert.deepEqual(h.magicItems.map(m=>m.key),[battery,wand])
  assert.equal(h.magicItems[1].charges,1)
})

test('personal items and replicas retain independent uses and charges, and consuming a replica does not refund its plan',()=>{
  const plans=[battery,wand,ring]
  const h=hero('artificer',{level:12,spent:{slot0:2},
    replicas:{plans,made:plans,items:plans.map((key,i)=>({key,copy:i+1,equipped:true,charges:0}))}})
  take(h,battery,false)
  take(h,wand)
  adjust(h,wand,-1)
  assert.ok(changeMagicItem(h,'replica-3','attune'))
  assert.ok(prepareItemRecovery(h,'replica-3','slot0').apply(noRoll))
  assert.match(status(readHero(h),'replica-3').reason,/рассвета/)
  assert.ok(changeMagicItem(h,'replica-3','resetPowers','dawn'))
  assert.deepEqual(choices(h,'replica-3'),['slot0'])
  assert.deepEqual(choices(h,'replica-1'),[wand+':charges','replica-2:charges'])
  const replace=prepareItemRecovery(h,battery,'replica-2:charges')
  h.replicas.items[1]={...h.replicas.items[1]}
  assert.ok(!replace.apply(noRoll))
  assert.ok(prepareItemRecovery(h,'replica-1','replica-2:charges').apply(()=>1))
  assert.equal(h.replicas.items.find(m=>m.copy===2).charges,2)
  assert.equal(h.magicItems.find(m=>m.key===wand).charges,2)
  assert.ok(h.magicItems.some(m=>m.key===battery))
  assert.ok(!h.replicas.items.some(m=>m.key===battery))
  assert.deepEqual(h.replicas.made,plans)
  assert.ok(!calculate(h).replicas.canMake(battery))
})
