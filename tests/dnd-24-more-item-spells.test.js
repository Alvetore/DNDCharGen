import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {calculate,changeMagicItem,createHero,readHero,rest} from '../rules.js'
import {applyCast} from '../dnd-session.js'
import {spellRolls} from '../dnd-spells.js'
import {itemCasting,castFromItem,deviceExpert} from '../dnd-gear-casting.js'
import {takeForm} from '../dnd-forms.js'
import {itemSpells} from '../dnd-item-spells.js'
import {fromLss,toLss} from '../lss.js'
import {castMenu} from '../views.js'

const item=en=>[...book.values()].find(e=>e.magicItem&&e.en===en)
const brooch=item("Masquerader's Brooch"),rod=item('Rod of the Sleepwalker')
const spell=en=>spells.find(s=>s.en===en)
const alter=spell('Alter Self'),dominate=spell('Dominate Monster'),haste=spell('Haste')
const hero=entry=>readHero({...createHero(),race:3,bg:11,level:5,job:classes.findIndex(c=>c.id==='wizard'),
  wow:true,wowJob:false,wowRace:false,armor:'none',shield:'no',
  magicItems:[{key:entry.key,equipped:true}],attunements:entry.attune?[{name:entry.name,checked:true}]:[]})
const menu=(h,e,s)=>itemCasting(h,calculate(h),e.key,s.id)
const use=(h,c,opts)=>castFromItem(h,c.token,c.options[0].method,opts,()=>assert.fail('unexpected die roll'))
const slots=h=>calculate(h).magic.slotPools.map(p=>p.left)

test('Masquerader’s Brooch changes appearance at will without attacking, spending slots or breaking concentration',()=>{
  const h=hero(brooch),before=slots(h)
  assert.deepEqual(itemSpells(brooch).map(o=>o.spell),[alter])
  applyCast(h,haste,3)
  const original=structuredClone(h.focus)
  const c=menu(h,brooch,alter)
  const html=castMenu(c,h.focus)
  assert.match(html,/Изменение внешности.*без концентрации/)
  assert.doesNotMatch(html,/Новая концентрация/)
  for(let i=0;i<2;i++){
    const result=use(h,c,{self:false})
    assert.ok(result.success)
    assert.equal(result.level,2)
    const plan=spellRolls(calculate(h),result.caster,result.spell,result.level)
    assert.deepEqual(plan.rolls,[])
    assert.match(plan.notes.join(' '),/внешности.*без концентрации/)
    assert.deepEqual(h.focus,original)
    assert.deepEqual(slots(h),before)
  }
  assert.ok(changeMagicItem(h,brooch.key,'attune'))
  assert.equal(use(h,c),undefined)
  assert.deepEqual(h.focus,original)
  applyCast(h,alter,2)
  assert.equal(h.focus.id,alter.id)
  assert.equal(h.focus.left,600)
  assert.ok(spellRolls(calculate(h),{stat:3,dc:15},alter).rolls.length)
})

test('Rod of the Sleepwalker grants the level 8 spell at DC 17 for up to 8 hours, once until dawn',()=>{
  const h=hero(rod),before=slots(h)
  assert.deepEqual(itemSpells(rod).map(o=>o.spell),[dominate])
  applyCast(h,haste,3)
  const c=menu(h,rod,dominate)
  assert.equal(c.caster.dc,17)
  const html=castMenu(c,h.focus)
  assert.match(html,/Новая концентрация/)
  assert.match(html,/8 часов.*сон.*Истощению/)
  const result=use(h,c)
  assert.ok(result.success)
  assert.equal(result.level,8)
  assert.equal(h.focus.id,dominate.id)
  assert.equal(h.focus.left,4800)
  const plan=spellRolls(calculate(h),result.caster,result.spell,result.level)
  assert.match(plan.notes.join(' '),/до 8 ч/)
  assert.equal(plan.dc,17)
  assert.deepEqual(slots(h),before)
  assert.equal(use(h,c),undefined)
  h.focus.left-=777
  const restored=readHero(h)
  assert.deepEqual(restored.focus,h.focus)
  const file=toLss(h)
  assert.deepEqual(fromLss(file).hero.focus,h.focus)
  for(const copy of [restored,fromLss({...file,forge24:undefined}).hero]){
    assert.ok(menu(copy,rod,dominate).options[0].unavailable)
    rest(copy,calculate(copy),true)
    assert.ok(menu(copy,rod,dominate).options[0].unavailable)
    assert.ok(changeMagicItem(copy,rod.key,'resetPowers','dawn'))
    assert.ok(use(copy,menu(copy,rod,dominate)).success)
  }
})

test('ordinary spell durations stay independent of the rod and malformed item markers',()=>{
  const h=hero(rod)
  for(const [s,level,rounds] of [[dominate,8,600],[dominate,9,4800],[alter,2,600],[haste,3,10]]){
    applyCast(h,s,level)
    assert.equal(h.focus.left,rounds)
    const marker=s===alter?'appearance':s===dominate?'unknown':'sleepwalker'
    const copy=readHero({...h,focus:{...h.focus,left:12000,itemVariant:marker}})
    assert.deepEqual(copy.focus,h.focus)
  }
  const plan=spellRolls(calculate(h),{stat:3,dc:15},dominate,8)
  assert.match(plan.notes.join(' '),/до 1 ч/)
})

test('a Thief spends finite keys or chime uses from the backpack without a charge-saving roll',()=>{
  const rogue=classes.findIndex(c=>c.id==='rogue')
  for(const [en,name,max,label] of [['Chime of Opening','Knock',10,'Применения'],['Arcane Chatelaine','Arcane Lock',6,'Ключи']]){
    const e=item(en),s=spell(name)
    const h=readHero({...createHero(),race:3,bg:11,level:13,job:rogue,
      subclass:classes[rogue].sub.findIndex(sub=>sub.name==='Вор'),magicItems:[{key:e.key,equipped:false}]})
    assert.ok(deviceExpert(calculate(h)))
    const before=slots(h)
    const c=menu(h,e,s)
    assert.equal(c.options.length,1)
    assert.equal(c.options[0].cost,1)
    assert.equal(c.options[0].saveCharge,false)
    assert.match(c.options[0].label,new RegExp(label+' · −1 из '+max))
    assert.doesNotMatch(castMenu(c,null),/на 6 на к6/)
    for(let n=max-1;n>=0;n--){
      const result=use(h,c)
      assert.ok(result.success)
      if(!n)assert.match(result.message,en==='Chime of Opening'?/Колокольчик сломан/:/Шатлен исчезает/)
      assert.equal(h.magicItems[0].charges,n)
    }
    assert.deepEqual(slots(h),before)
    assert.equal(use(h,c),undefined)
    const saved=readHero(h)
    rest(saved,calculate(saved),true)
    const empty=menu(saved,e,s)
    assert.ok(empty.reason)
    assert.doesNotMatch(empty.reason,/наденьте|заряд/i)
    assert.deepEqual(empty.options,[])
    assert.equal(saved.magicItems[0].charges,0)
  }
})

test('items in a merged Wild Shape or an incapacitated character’s backpack cannot be cast',()=>{
  const e=item('Chime of Opening'),s=spell('Knock')
  const h=readHero({...createHero(),race:3,bg:11,level:18,job:classes.findIndex(c=>c.id==='druid'),
    magicItems:[{key:e.key,equipped:false}]})
  const d=calculate(h),c=menu(h,e,s)
  assert.ok(takeForm(h,d,d.wildShape.known[0].key))
  assert.ok(menu(h,e,s).reason)
  assert.equal(use(h,c),undefined)
  h.beastForm=null
  h.conditions=['stunned']
  assert.equal(use(h,c),undefined)
  assert.equal(h.magicItems[0].charges,10)
})
