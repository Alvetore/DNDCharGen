import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {wowSpells} from '../dnd-career.js'
import {calculate,changeMagicItem,createHero,d20Test,readHero,setCondition} from '../rules.js'
import {inscriptionRule,inscriptionList,itemDC,stockLimit} from '../dnd-inscriptions.js'
import {itemCasting,castFromItem,prepareItemAction} from '../dnd-gear-casting.js'
import {itemSpells} from '../dnd-item-spells.js'
import {spellRolls} from '../dnd-spells.js'
import {castMenu,inscriptionOptions,magicReaderTools} from '../views.js'

const items=[...book.values()].filter(e=>e.magicItem)
const key=en=>items.find(e=>e.en===en).key
const spell=en=>spells.find(s=>s.en===en)
const hero=(job='wizard',level=5,extra={})=>readHero({...createHero(),race:3,bg:11,level,job:classes.findIndex(c=>c.id===job),
  armor:'none',shield:'no',subclass:0,mode:'manual',scores:[10,13,14,16,12,8],...extra})
const take=(h,id)=>assert.ok(changeMagicItem(h,id,'take'),id)
const inscribe=(h,id,s,from='')=>changeMagicItem(h,id,'inscribe',{spell:s.id,from})
const scroll=key('Spell Scroll')
const addScroll=(h,s)=>{
  if(h.magicItems.some(m=>m.key===scroll))assert.ok(changeMagicItem(h,scroll,'addCopy'))
  else take(h,scroll)
  assert.ok(inscribe(h,scroll,s))
  return itemCasting(h,calculate(h),scroll,s.id)
}
const cast=(h,c,roll=()=>assert.fail('unexpected roll'),i=0)=>castFromItem(h,c.token,c.options[i].method,{},roll)
const slots=h=>calculate(h).magic.slotPools.map(p=>p.left)

test('all fixed item casting choices use the correct pool without spending slots or leaving a broken roll',()=>{
  let total=0
  for(const entry of items.filter(e=>itemSpells(e).length)){
    const job=classes.find(c=>entry.fields.Классы?.split(', ').includes(c.name))?.id||'wizard'
    const h=hero(job,5,{race:entry.en==='Whelm'?2:3,magicItems:[{key:entry.key,equipped:true,chargeLimit:3}],
      attunements:entry.attune?[{name:entry.name,checked:true}]:[]})
    if(entry.en==='Figurine of Wondrous Power (silver raven)'){
      assert.match(itemCasting(h,calculate(h),entry.key,itemSpells(entry)[0].spell.id).reason,/ворона/)
      assert.ok(prepareItemAction(h,entry.key,'summon').apply())
    }
    const d=calculate(h),before=slots(h)
    assert.match(magicReaderTools(entry,false,d),/data-action="itemCast"/,entry.name)
    for(const o of itemSpells(entry)){
      const c=itemCasting(h,d,entry.key,o.spell.id)
      assert.ok(!c.reason,entry.name+' · '+c.reason)
      const i=c.options.findIndex(x=>x.cost===o.cost&&x.level===o.level&&x.pool===o.pool)
      assert.ok(i>=0)
      assert.doesNotMatch(castMenu(c,h.focus,d.attacks),/NaN|undefined/)
      const copy=readHero(h),r=cast(copy,c,undefined,i)
      assert.ok(r.success)
      assert.equal(r.level,o.level)
      if(o.reset){
        const again=itemCasting(copy,calculate(copy),entry.key,o.spell.id)
        assert.ok(again.options[i].unavailable)
        assert.equal(cast(copy,again,undefined,i),undefined)
      }
      assert.deepEqual(slots(copy),before)
      for(const p of d.magicGear.items[0].pools)
        assert.equal(copy.magicItems[0][p.key],p.left-(o.pool===p.key?o.cost:0))
      const plan=spellRolls(calculate(copy),r.caster,r.spell,r.level)
      assert.ok(Number.isFinite(plan.dc)&&plan.rolls.every(x=>Number.isFinite(x.bonus)))
      total++
    }
  }
  assert.equal(total,items.flatMap(itemSpells).length)
})

test('fixed level, school and edition are checked on selection and reload',()=>{
  const h=hero(),fire=spell('Fireball'),wand=key('Enspelled Weapon (level 3)'),armor=key('Enspelled Armor')
  for(const id of [wand,armor,scroll])take(h,id)
  assert.equal(inscribe(h,wand,spell('Magic Missile')),false)
  assert.equal(inscribe(h,armor,fire),false)
  assert.equal(inscribe(h,armor,spell('Wish')),false)
  assert.equal(inscribe(h,wand,fire),true)
  assert.ok(inscribe(h,armor,spell('Shield')))
  assert.equal(inscribe(h,scroll,wowSpells[0]),false)
  h.wow=true
  assert.ok(inscribe(h,scroll,wowSpells[0]))
  const d=calculate(h)
  assert.match(inscriptionOptions(d.magicGear.items[0],false,'','Fireball'),/10514-fireball/)
  assert.doesNotMatch(inscriptionOptions(d.magicGear.items[1],true,''),/10514-fireball/)
  h.magicItems[0].inscribed='__proto__'
  h.magicItems[1].inscribed=fire.id
  h.magicItems[2].scrolls=Array(220).fill('unknown')
  const back=readHero(h)
  assert.deepEqual(back.magicItems.map(i=>i.inscribed),[undefined,undefined,undefined])
  assert.deepEqual(back.magicItems[2].scrolls,Array(stockLimit).fill(''))
  assert.equal(changeMagicItem(back,scroll,'addCopy'),false)
  assert.equal(changeMagicItem(back,scroll,'consume',fire.id),false)
  assert.equal(changeMagicItem(back,armor,'consume'),false)
  const entries=items.filter(e=>inscriptionRule(e.en))
  assert.equal(entries.length,41)
  for(const e of entries){
    const rule=inscriptionRule(e.en)
    const list=inscriptionList(rule,false)
    assert.ok(list.length,e.name)
    if(rule.level!==null){
      assert.ok(list.every(s=>s.level===rule.level))
      const dc=[13,13,13,15,15,17,17,18,18,19][rule.level]
      assert.equal(itemDC(rule.level),dc)
      assert.ok(e.brief.includes('Сл '+dc+', атака +'+(dc-8)),e.name)
    }
  }
})

test('a failed attempt only consumes the selected scroll and keeps concentration. An invalid die consumes nothing',()=>{
  const h=hero('wizard',3),before=slots(h)
  const fly=spell('Fly'),web=spell('Web')
  const first=addScroll(h,web)
  const next=addScroll(h,fly)
  assert.ok(changeMagicItem(h,scroll,'addCopy',fly.id))
  assert.ok(cast(h,first).success)
  assert.equal(h.focus.id,web.id)
  assert.equal(next.check.dc,13)
  assert.equal(next.caster.dc,15)
  assert.equal(cast(h,next,()=>0),undefined)
  assert.equal(castFromItem(h,next.token,'charges:9:0'),undefined)
  assert.equal(h.magicItems[0].scrolls.length,2)
  assert.equal(cast(h,next,()=>2).success,false)
  assert.equal(h.focus.id,web.id)
  assert.equal(h.magicItems[0].scrolls.length,1)
  assert.ok(cast(h,next,()=>20).success)
  assert.equal(h.focus.id,fly.id)
  assert.equal(readHero(h).focus.id,fly.id)
  assert.equal(h.magicItems.length,0)
  assert.equal(cast(h,next),undefined)
  assert.deepEqual(slots(h),before)
})

test('only actual class lists and class picks qualify, including the grimoire and Mystic Arcanum',()=>{
  const bard=hero('bard',10)
  assert.match(addScroll(bard,spell('Fire Bolt')).reason,/списках/)
  assert.match(addScroll(bard,spell('Wish')).reason,/списках/)
  const warlock=hero('warlock',17,{choices:{warlock0:'Договор гримуара'},picks:{tome:[spell('Guidance').id]}})
  const source=calculate(warlock).magic.sources[0]
  const arcanum=source.groups.find(g=>g.key==='arcanum9').selected[0]
  for(const s of [spell('Guidance'),arcanum]){
    const c=addScroll(warlock,s)
    assert.ok(!c.reason&&!c.check)
    assert.ok(cast(warlock,c).success)
  }
  const wizard=hero('wizard',5)
  for(const p of calculate(wizard).magic.slotPools)wizard.spent[p.key]=p.max
  assert.ok(cast(wizard,addScroll(wizard,spell('Fireball'))).success)
  assert.match(addScroll(wizard,spell('Bless')).reason,/списках/)
})

test('Thief 13 uses Intelligence (Arcana) for higher scrolls and rolls a single d6 for the full cost',()=>{
  const low=hero('rogue',12),h=hero('rogue',13)
  assert.match(addScroll(low,spell('Bless')).reason,/списках/)
  for(const en of ['Guidance','Bless'])assert.ok(cast(h,addScroll(h,spell(en))).success)
  const c=addScroll(h,spell('Fireball'))
  assert.equal(c.sourceKey,'thief')
  assert.equal(c.check.key,'Тайная магия')
  assert.equal(c.check.dc,13)
  assert.ok(cast(h,c,()=>20).success)
  const id=key('Wand of Magic Missiles')
  take(h,id)
  changeMagicItem(h,id,'equip')
  const w=itemCasting(h,calculate(h),id,spell('Magic Missile').id)
  let rolls=0
  assert.equal(cast(h,w,()=>7,2),undefined)
  assert.ok(cast(h,w,n=>{assert.equal(n,6);rolls++;return 6},2).success)
  assert.equal(rolls,1)
  assert.equal(h.magicItems[0].charges,7)
  assert.ok(cast(h,w,()=>4,2).success)
  assert.equal(h.magicItems[0].charges,4)
  assert.ok(cast(h,w,()=>1,2).success)
  assert.equal(cast(h,w,()=>6,2),undefined)
  assert.equal(h.magicItems[0].charges,1)
  assert.match(cast(h,w,()=>3).message,/к20/)
  assert.equal(h.magicItems[0].charges,0)
})

test('armor requires training and attunement. A wielder without a spellcasting ability uses a zero modifier',()=>{
  const h=hero('fighter'),id=key('Enspelled Armor')
  const dispel=spell('Dispel Magic')
  take(h,id)
  assert.ok(inscribe(h,id,dispel))
  const menu=()=>itemCasting(h,calculate(h),id,dispel.id)
  assert.match(menu().reason,/наденьте/)
  changeMagicItem(h,id,'equip')
  assert.match(menu().reason,/настройка/)
  assert.ok(changeMagicItem(h,id,'attune'))
  assert.match(menu().reason,/доспех/)
  h.armor='Кожаный доспех'
  const c=menu()
  assert.equal(c.caster.stat,-1)
  const result=cast(h,c)
  const d=calculate(h),plan=spellRolls(d,result.caster,result.spell,result.level)
  assert.equal(d20Test(d,plan.test.kind,plan.test.key,()=>10).total,10)
  assert.equal(h.magicItems[0].charges,5)
  setCondition(h,'incapacitated',true)
  assert.equal(cast(h,c),undefined)
  assert.equal(h.magicItems[0].charges,5)
})

test('an artificer replica and an ordinary wand keep independent spells and pools',()=>{
  const id=key('Wand of Magic Missiles')
  const h=hero('artificer',6,{magicItems:[{key:id,charges:4}]})
  h.replicas.plans[0]=id
  h.replicas.items=[{copy:1,key:id,charges:7,equipped:true}]
  const c=itemCasting(h,calculate(h),'replica-1',spell('Magic Missile').id)
  assert.ok(cast(h,c,undefined,2).success)
  assert.equal(h.magicItems[0].charges,4)
  assert.equal(h.replicas.items[0].charges,4)
  assert.ok(changeMagicItem(h,'replica-1','equip'))
  assert.equal(cast(h,c),undefined)
  assert.equal(readHero(h).replicas.items[0].charges,4)
})
