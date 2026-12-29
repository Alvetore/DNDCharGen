import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {wowSpells} from '../dnd-career.js'
import {createHero,readHero,calculate,changeMagicItem,d20Test} from '../rules.js'
import {applyCast} from '../dnd-session.js'
import {spellRolls} from '../dnd-spells.js'
import {itemCasting,castFromItem} from '../dnd-gear-casting.js'
import {storageLimit,readStoredSpells} from '../dnd-inscriptions.js'
import {storageOptions,storeSpell,storedChoices,removeStoredSpell} from '../dnd-stored-spells.js'
import {castMenu,magicReaderTools,storageLevelOptions,storageSpellOptions,storedSpellMenu} from '../views.js'
import {fromLss,toLss} from '../lss.js'

const gear=en=>[...book.values()].find(e=>e.magicItem&&e.en===en)
const ring=gear('Ring of Spell Storing'),stone=gear('Ioun Stone (reserve)')
const spell=en=>spells.find(s=>s.en===en)
const hero=(entry=ring,job='fighter',extra={})=>readHero({...createHero(),race:3,bg:11,level:10,
  job:classes.findIndex(c=>c.id===job),armor:'none',shield:'no',subclass:0,mode:'manual',scores:[10,13,14,16,12,8],
  magicItems:[{key:entry.key,equipped:true}],attunements:[{name:entry.name,checked:true}],...extra})
const item=(h,id=ring.key)=>calculate(h).magicGear.items.find(m=>m.id===id)
const record=(en='Cure Wounds',level=1)=>({spell:spell(en).id,stat:4,mod:5,dc:19,attack:12,level})
const load=h=>readHero(JSON.parse(JSON.stringify(h)))
const use=(h,c)=>castFromItem(h,c.token,c.options[0]?.method)

test('ring and reserve accept only fitting leveled spells, including an ally’s upcast; release uses the original caster',()=>{
  for(const [entry,limit] of [[ring,5],[stone,4]]){
    const h=hero(entry),id=entry.key,row=record('Cure Wounds',limit)
    assert.equal(storageLimit(entry),limit)
    assert.ok(storeSpell(h,id,row))
    assert.equal(storeSpell(h,id,record()),false)
    const back=load(h)
    assert.deepEqual(back.magicItems[0].storedSpells,[row])
    assert.deepEqual(fromLss(toLss(h)).hero.magicItems[0].storedSpells,[row])
    assert.equal(item(back,id).storedLevels,limit)
    const cast=itemCasting(back,calculate(back),id,row.spell)
    assert.equal(cast.options.length,1)
    assert.equal(cast.options[0].level,limit)
    assert.equal(cast.caster.stat,row.stat)
    assert.equal(cast.caster.attack,row.attack)
    assert.equal(cast.caster.dc,row.dc)
    assert.match(castMenu(cast),/Сл 19/)
    assert.equal(castFromItem(back,cast.token,'slot0'),undefined)
    assert.equal(castFromItem(back,cast.token.replace(/:19$/,':14'),'stored'),undefined)
    const result=use(back,cast)
    assert.ok(result.success)
    assert.equal(result.level,limit)
    const d=calculate(back),heal=spellRolls(d,result.caster,result.spell,result.level).rolls[0]
    assert.deepEqual([heal.count,heal.sides,heal.bonus],[limit*2,8,row.mod])
    assert.equal(d20Test(d,'spellAttack',result.caster,()=>10).total,22)
    assert.equal(use(back,cast),undefined)
    assert.equal(item(back,id).storedLevels,0)
    assert.equal(back.magicItems[0].storedSpells,undefined)
    assert.deepEqual(back.spent,{})
  }
})

test('duplicate spells retain the selected caster and slot, even when the previous item token goes stale',()=>{
  const h=hero(),a=record('Cure Wounds',2),b={...a,attack:7,mod:-1,level:1}
  for(const row of [a,b,a])assert.ok(storeSpell(h,ring.key,row))
  const choices=storedChoices(item(h))
  const casts=choices.map(o=>itemCasting(h,calculate(h),ring.key,o.spell.id,o.sourceKey))
  assert.equal(new Set(casts.map(c=>c.token)).size,3)
  assert.equal(casts[1].caster.mod,-1)
  assert.equal(use(h,casts[1]).level,1)
  assert.deepEqual(h.magicItems[0].storedSpells,[a,a])
  assert.equal(use(h,casts[1]),undefined)
  assert.equal(use(h,casts[0]),undefined)
  const first=storedChoices(item(h))[0]
  assert.ok(removeStoredSpell(h,item(h),first.spell.id,first.sourceKey))
  assert.equal(removeStoredSpell(h,item(h),first.spell.id,first.sourceKey),false)
  assert.deepEqual(h.magicItems[0].storedSpells,[a])
})

test('touching an unattuned item stores an ally spell but release requires wearing and attunement; only release replaces focus',()=>{
  const h=hero(ring,'fighter',{magicItems:[{key:ring.key}],attunements:[]})
  applyCast(h,spell('Bless'),1)
  const before=structuredClone(h.focus),row=record('Web',3)
  assert.ok(storeSpell(h,ring.key,row))
  assert.deepEqual(h.focus,before)
  const select=()=>itemCasting(h,calculate(h),ring.key,row.spell)
  assert.ok(select().reason)
  assert.equal(use(h,select()),undefined)
  assert.ok(changeMagicItem(h,ring.key,'equip'))
  assert.ok(select().reason)
  assert.ok(changeMagicItem(h,ring.key,'attune'))
  assert.ok(use(h,select()).success)
  assert.equal(h.focus.id,row.spell)
  assert.equal(h.focus.level,3)
  assert.equal(load(h).focus.id,row.spell)
})

test('own slots and Pact Magic pay only for storage, never for release; failed choices leave the spell and resources alone',()=>{
  for(const job of ['wizard','warlock']){
    const h=hero(ring,job),d=calculate(h)
    const choices=storageOptions(h,d,item(h),true),o=choices.find(o=>o.spell.level===1)
    const offer={token:o.key,slot:'slot4'}
    const row={spell:o.spell.id,level:5,stat:o.src.stat,mod:d.mods[o.src.stat],attack:o.src.attack,dc:o.src.dc}
    assert.ok(o.levels.some(([key])=>key===offer.slot))
    for(const slot of ['ritual','free','slot5','pact9']){
      assert.equal(storeSpell(h,ring.key,{...offer,slot}),false)
      assert.deepEqual(h.spent,{})
    }
    assert.ok(storeSpell(h,ring.key,offer))
    assert.deepEqual(h.magicItems[0].storedSpells,[row])
    assert.equal(storeSpell(h,ring.key,offer),false)
    assert.equal(h.focus,null)
    assert.deepEqual(h.spent,{slot4:1})
    assert.ok(use(h,itemCasting(h,calculate(h),ring.key,row.spell)).success)
    assert.deepEqual(h.spent,{slot4:1})
    h.spent.slot4=99
    assert.equal(storeSpell(h,ring.key,offer),false)
    assert.equal(item(h).storedLevels,0)
  }
})

test('a replica can store a spell independently of the original reserve and keeps its records after loading',()=>{
  const id=stone.key,copy='replica-1',row=record('Cure Wounds',4),other=record('Web',2)
  const h=hero(stone,'artificer',{level:14,magicItems:[{key:id}],attunements:[],
    replicas:{plans:[id],items:[{key:id,copy:1}]}})
  assert.ok(storeSpell(h,id,other))
  assert.ok(storeSpell(h,copy,row))
  const back=load(h)
  assert.equal(item(back,id).storedLevels,2)
  assert.equal(item(back,copy).storedLevels,4)
  assert.ok(changeMagicItem(back,copy,'equip'))
  assert.ok(changeMagicItem(back,copy,'attune'))
  assert.ok(use(back,itemCasting(back,calculate(back),copy,row.spell)).success)
  assert.equal(item(back,copy).storedLevels,0)
  assert.deepEqual(back.magicItems[0].storedSpells,[other])
})

test('invalid saved rows are discarded, levels are capped and WoW is opt-in for new choices',()=>{
  const h=hero(ring,'wizard',{wow:false}),a=record()
  for(const patch of [{spell:'bogus'},{spell:spell('Fire Bolt').id},{spell:spell('Dispel Magic').id},
    {stat:6},{mod:11},{dc:0},{attack:NaN},{level:-1},{level:0.1},{level:6},{stat:'4'}]){
    const invalid={...a,...patch}
    assert.equal(storeSpell(h,ring.key,invalid),false)
    assert.deepEqual(readStoredSpells(ring,[invalid]),[])
  }
  assert.deepEqual(readStoredSpells(stone,[{...a,level:4},a]),[{...a,level:4}])
  assert.deepEqual(readStoredSpells(gear('Ring of Protection'),[a]),[])
  const wow=wowSpells.find(s=>s.level===1),entry={...a,spell:wow.id}
  assert.equal(storeSpell(h,ring.key,entry),false)
  h.wow=true
  assert.ok(storeSpell(h,ring.key,entry))
  h.wow=false
  assert.deepEqual(load(h).magicItems[0].storedSpells,[entry])
})

test('storage menus offer legal levels, both languages, an offline cast and removal of a mistaken record',()=>{
  const h=hero(),d=calculate(h),m=item(h),rows=storageOptions(h,d,m,false)
  assert.equal(storageOptions(h,d,m,true).length,0)
  assert.doesNotMatch(storedSpellMenu(m,false),/Моя ячейка/)
  const row=rows.find(o=>o.spell.en==='Dispel Magic')
  assert.deepEqual(row.levels.map(([n])=>n),[3,4,5])
  assert.match(storageLevelOptions(row),/5 ур\./)
  for(const q of ['Dispel magic','Рассеивание магии'])assert.match(storageSpellOptions(rows,q),/10245-dispel-magic/)
  assert.ok(storeSpell(h,ring.key,record('Dispel Magic',3)))
  const html=magicReaderTools(ring,false,calculate(h))
  assert.match(html,/data-action="itemCast"/)
  assert.match(html,/data-action="forgetStoredSpell"/)
  assert.match(html,/data-action="storeSpell"/)
  assert.doesNotMatch(html,/NaN|undefined/)
  const result=use(h,itemCasting(h,calculate(h),ring.key,row.spell.id))
  assert.equal(spellRolls(d,result.caster,result.spell,result.level).test.storedMod,5)
})
