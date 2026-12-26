import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14,change14} from '../dnd-14.js'
import {sheet,castMenu14,projectMenu14} from '../dnd-14-views.js'
import {cast14} from '../dnd-14-magic.js'
import {projectWard14} from '../dnd-14-ward.js'
import {changeHitPoints,d20Test,missingHp} from '../rules.js'
import {sheetNav,saveContext} from '../views.js'
import {toLss,importFile} from '../lss.js'

function wizard(n=6){
  const book=['shield','alarm','mage-armor','haste','magic-missile','counterspell']
  return {...create14(),name:'Тарин',level:n,path:Array(n).fill('wizard'),subclasses:{wizard:1},
    picks:{wizard_book:book,wizard_prepared:book.filter(id=>id!=='alarm')}}
}
const cast=(h,id='shield',key='slot1',options)=>cast14(h,calculate14(h),'wizard',id,key,options)
const ward=h=>calculate14(h).ward
const transfer=h=>importFile(JSON.stringify(toLss(h))).hero

test('Arcane Ward is optional on creation and only successful abjurations of level 1+ restore it',()=>{
  const h=wizard(),d=calculate14(h)
  assert.equal(d.ward.max,12+d.mods[3])
  assert.equal(d.ward.left,0)
  assert.match(castMenu14(h,d,'wizard','shield'),/name="createWard14"/)
  assert.doesNotMatch(castMenu14(h,d,'wizard','haste'),/name="createWard14"/)
  assert.ok(cast(h,'shield','slot1',{createWard:false}))
  assert.equal(ward(h).dormant,true)
  assert.ok(cast(h,'magic-missile'))
  assert.equal(ward(h).dormant,true)
  assert.equal(cast(h,'shield','slot7'),false)
  assert.equal(ward(h).left,0)
  assert.ok(cast(h,'alarm','ritual'))
  assert.equal(ward(h).left,d.ward.max)
  const hp=d.ward.max
  changeHitPoints(h,calculate14(h),-hp)
  assert.equal(ward(h).dormant,false)
  assert.equal(ward(h).left,0)
  assert.equal(cast(h,'shield','slot7'),false)
  assert.equal(ward(h).left,0)
  assert.ok(cast(h,'shield','slot2'))
  assert.equal(ward(h).left,4)
  assert.ok(cast(h,'counterspell','slot3'))
  assert.equal(ward(h).left,10)
  assert.ok(cast(h,'alarm','ritual'))
  assert.ok(cast(h,'alarm','ritual'))
  assert.ok(cast(h,'alarm','ritual'))
  assert.equal(ward(h).left,hp)
  rest14(h,calculate14(h),false)
  assert.equal(ward(h).left,hp)
  rest14(h,calculate14(h),true)
  assert.equal(ward(h).dormant,true)
  assert.equal(ward(h).left,0)
  assert.equal(h.spent.ward,undefined)
})

test('the ward absorbs before resistance, temporary HP and concentration, with no spill on fully absorbed damage',()=>{
  const h=wizard(14)
  assert.ok(cast(h,'haste','slot3'))
  assert.ok(cast(h))
  h.temp=10
  const d=calculate14(h)
  assert.ok(changeHitPoints(h,d,-6))
  assert.equal(h.temp,10)
  assert.deepEqual(h.focus.checks,[])
  const remaining=ward(h).left
  assert.ok(changeHitPoints(h,calculate14(h),-remaining-49,false,'Огонь','spell'))
  assert.equal(h.temp,0)
  assert.equal(ward(h).left,0)
  assert.equal(h.damage,14)
  assert.deepEqual(h.focus.checks,[12])
  assert.ok(changeHitPoints(h,calculate14(h),-5,false,'Огонь'))
  assert.equal(h.damage,19)
  assert.deepEqual(h.focus.checks,[12,10])
  const low=wizard(13)
  assert.ok(changeHitPoints(low,calculate14(low),-5,false,'Огонь','spell'))
  assert.equal(low.damage,5)
})

test('Spell Resistance never stacks with another resistance or gives advantage against unrelated effects',()=>{
  const h=wizard(14),d=calculate14(h)
  d.wards.resist.push('Огонь')
  changeHitPoints(h,d,-15,false,'Огонь','spell')
  assert.equal(h.damage,7)
  assert.equal(d20Test(d,'saveRoll',3,()=>9).rolls.length,1)
  assert.equal(d20Test(d,'magicSave',3,()=>9).rolls.length,1)
  assert.equal(d20Test(d,'spellSave',3,()=>9).rolls.length,2)
  assert.match(saveContext(d,3),/Против заклинания/)
  assert.match(sheet(h,d),/id="spellDamage14"/)
  assert.doesNotMatch(sheet(wizard(13),calculate14(wizard(13))),/id="spellDamage14"/)
})

test('Projected Ward requires an active 6th-level abjurer, only spends its own pool and reports overflow',()=>{
  const low=wizard(5)
  cast(low)
  assert.equal(projectWard14(low,calculate14(low),2),undefined)
  const h=wizard()
  cast(h)
  const d=calculate14(h),hp=d.ward.left
  assert.match(projectMenu14(d),/30 футов/)
  assert.match(sheet(h,d),/data-action="project14"/)
  assert.doesNotMatch(sheet(h,d,true),/data-action="project14"/)
  for(const n of [0,-5,1.5,NaN,99999])assert.equal(projectWard14(h,d,n),undefined)
  assert.deepEqual(projectWard14(h,d,2),{absorbed:2,remaining:0})
  assert.equal(projectWard14(h,d,2),undefined)
  h.conditions.push('stunned')
  assert.equal(projectWard14(h,calculate14(h),4),undefined)
  h.conditions=[]
  assert.deepEqual(projectWard14(h,calculate14(h),hp),{absorbed:hp-2,remaining:2})
  assert.equal(h.damage,0)
  assert.equal(ward(h).left,0)
})

test('a dormant, full, partially spent or depleted ward remains distinct across JSON and LSS',()=>{
  const h=wizard()
  for(const spent of [undefined,0,4,ward(h).max]){
    if(spent!==undefined)h.spent.ward=spent
    for(const copy of [read14(h),transfer(h)]){
      assert.deepEqual(ward(copy),ward(h))
      assert.equal(copy.spent.ward,spent)
    }
  }
})

test('damage flows through a ward, temporary HP, shape and body once. LSS keeps original scores and HP',()=>{
  const h=wizard()
  h.path.push('druid','druid')
  h.level=8
  h.subclasses.druid=1
  const base=calculate14(h)
  assert.ok(cast(h))
  assert.ok(cast(h,'haste','slot3'))
  h.damage=3
  h.temp=2
  h.shape={id:'brown-bear',hp:12,left:150}
  const d=calculate14(h)
  assert.equal(d.shape.hp,34)
  assert.equal(missingHp(h,d),22)
  assert.match(sheetNav(h,d),/12\/34/)
  const file=toLss(h),external=JSON.parse(file.data)
  assert.equal(external.stats.str.score,base.scores[0])
  assert.equal(+external.vitality['hp-current'].value,base.hp-3)
  const copy=transfer(h)
  assert.deepEqual(copy.shape,h.shape)
  assert.deepEqual(calculate14(copy).scores,d.scores)
  assert.deepEqual(copy.spent,h.spent)
  assert.equal(copy.acBonus,0)
  assert.ok(changeHitPoints(h,d,-d.ward.left-6))
  assert.equal(h.shape.hp,8)
  assert.equal(h.damage,3)
  assert.equal(h.temp,0)
  assert.deepEqual(h.focus.checks,[10])
  assert.ok(changeHitPoints(h,calculate14(h),5))
  assert.equal(h.shape.hp,13)
  assert.equal(h.damage,3)
  assert.ok(changeHitPoints(h,calculate14(h),-18))
  assert.equal(h.shape,null)
  assert.equal(h.damage,8)
  assert.deepEqual(h.focus.checks,[10,10])
  assert.deepEqual(calculate14(h).scores,base.scores)
})

test('editing HP in a form never changes the druid body, and zero returns to it',()=>{
  const h={...create14(),level:3,path:Array(3).fill('druid'),damage:3,shape:{id:'wolf',hp:10,left:1}}
  change14(h,calculate14(h),'hp',999)
  assert.equal(h.shape.hp,11)
  assert.equal(h.damage,3)
  change14(h,calculate14(h),'hp',0)
  assert.equal(h.shape,null)
  assert.equal(h.damage,3)
})

test('elemental resistance requires a nonmagical attack and immune states cannot end a form',()=>{
  const h={...create14(),level:10,path:Array(10).fill('druid'),subclasses:{druid:1},
    shape:{id:'air-elemental',hp:50,left:120}}
  const d=calculate14(h)
  assert.match(sheet(h,d),/id="mundane14"/)
  for(const k of ['grappled','paralyzed','unconscious','poisoned'])change14(h,d,'condition',k)
  change14(h,d,'exhaustion',3)
  assert.deepEqual(h.conditions,[])
  assert.equal(h.exhaustion,0)
  assert.ok(changeHitPoints(h,d,-9,false,'Колющий','mundane'))
  assert.equal(h.shape.hp,46)
  assert.ok(changeHitPoints(h,d,-9,false,'Колющий'))
  assert.equal(h.shape.hp,37)
  assert.ok(changeHitPoints(h,d,-9,false,'Холод','mundane'))
  assert.equal(h.shape.hp,28)
})
