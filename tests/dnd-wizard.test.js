import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,spells} from '../catalog.js'
import {book} from '../book.js'
import {createHero,readHero,calculate,changeSpell,changeMagicItem,d20Test} from '../rules.js'
import {cards} from '../lss-cards.js'
import {toLss,fromLss} from '../lss.js'
import {editor,missing,sheet,magicReaderTools} from '../views.js'

const job=id=>classes.findIndex(c=>c.id===id)
const wizard=changes=>({...createHero(),job:job('wizard'),bg:11,race:3,...changes})
const necromancer=classes[job('wizard')].sub.findIndex(s=>s.name==='Некромант')
const spell=en=>spells.find(s=>s.en===en)
const familiar=spell('Find Familiar')
const group=(d,key)=>d.magic.groups.find(g=>g.key===key)
const toggle=(h,key,s)=>{
  const {magic}=calculate(h)
  return changeSpell(h,magic,magic.groups.find(g=>g.key===key),s?.id)
}
const ids=g=>new Set(g.selected.map(s=>s.id))
const wand=n=>[...book.values()].find(e=>e.en==='Wand of the War Mage, '+n)

test('a spellbook can grow beyond free spells while preparation, level and cantrip limits stay independent',()=>{
  const h=wizard()
  const first=calculate(h),original=group(first,'book'),prepared=group(first,'prepared')
  assert.equal(original.selected.length,6)
  assert.equal(prepared.selected.length,4)
  assert.equal(missing(first),0)
  const added=spell('Identify')
  assert.ok(toggle(h,'book',added))
  assert.equal(group(calculate(h),'book').selected.length,7)
  assert.ok(!toggle(h,'book',spell('Fireball')))
  assert.ok(!toggle(h,'book',spell('Fire Bolt')))
  assert.ok(!toggle(h,'book',spell('Cure Wounds')))
  assert.ok(!toggle(h,'prepared',added))
  assert.ok(!toggle(h,'book',prepared.selected[0]))
  assert.ok(toggle(h,'prepared',prepared.selected[0]))
  assert.equal(missing(calculate(h)),1)
  assert.ok(toggle(h,'prepared',added))
  assert.ok(toggle(h,'prepared',added))
  assert.ok(toggle(h,'prepared',prepared.selected[0]))
  const after=calculate(readHero(h))
  assert.deepEqual(ids(group(after,'book')),new Set([...ids(original),added.id]))
  assert.deepEqual(ids(group(after,'prepared')),ids(prepared))
  assert.equal(missing(after),0)
  assert.ok(toggle(h,'book',added))
  assert.deepEqual(ids(group(calculate(h),'book')),ids(original))
})

test('old unprepared-only saves merge with prepared spells and can be filled without losing copies',()=>{
  const h=wizard({level:3,picks:{book:[spell('Identify').id,spell('Identify').id],prepared:[spell('Shield').id]}})
  const old=group(calculate(h),'book')
  assert.equal(old.selected.length,2)
  assert.equal(old.target,12)
  assert.ok(toggle(h,'book'))
  const full=group(calculate(h),'book')
  assert.equal(full.selected.length,12)
  for(const s of old.selected)assert.ok(full.selected.includes(s))
  assert.equal(missing(calculate(h)),5)
  assert.ok(toggle(h,'book',spell('Misty Step')))
  h.level=1
  assert.ok(!group(calculate(h),'book').selected.includes(spell('Misty Step')))
  assert.ok(toggle(h,'book',spell('Identify')))
  h.level=3
  assert.ok(group(calculate(h),'book').selected.includes(spell('Misty Step')))
})

test('all available wizard spells survive native JSON and LSS including a secondary wizard',()=>{
  for(const secondary of [false,true]){
    const h=wizard(secondary?{job:job('fighter'),level:18,path:Array(17).fill('wizard')}:{level:17})
    const key=secondary?'wizard_book':'book'
    const pool=group(calculate(h),key).pool
    const all=pool.map(s=>s.id)
    assert.ok(all.length>100)
    h.picks[key]=[...all,all[0],'invalid',null]
    const clean=readHero(JSON.parse(JSON.stringify(h)))
    assert.deepEqual(clean.picks[key],all)
    const file=toLss(clean)
    assert.ok(file.spells.book.length>100)
    assert.deepEqual(fromLss(file).hero.picks[key],all)
    delete file.forge24
    const restored=calculate(fromLss(file).hero)
    assert.deepEqual(ids(group(restored,key)),new Set(all))
    assert.equal(missing(restored),0)
  }
})

test('Undead Familiar is a protected ritual in the book from wizard 3, not an always-prepared gift',()=>{
  const h=wizard({level:2,subclass:necromancer})
  assert.ok(!group(calculate(h),'book').selected.includes(familiar))
  h.level=3
  const d=calculate(h),tome=group(d,'book')
  assert.equal(tome.selected.length,13)
  assert.equal(d.magic.sources[0].school.missing,0)
  assert.equal(group(d,'prepared').selected.length,6)
  assert.ok(!tome.book.prepared.has(familiar))
  assert.ok(!d.magic.sources[0].fixed.some(g=>g.spell===familiar))
  assert.ok(!toggle(h,'book',familiar))
  const file=toLss(h)
  assert.ok(file.spells.book.includes(cards[familiar.id]))
  assert.ok(!file.spells.prepared.includes(cards[familiar.id]))
  const html=editor(h,d,{step:5,group:'book',query:'',queryFilter:''})
  assert.match(html,/Книга заклинаний · 13(?!\/)/)
  assert.match(html,/Немёртвый фамильяр/)
  assert.match(html,/data-value="10508-find-familiar" aria-pressed="true" disabled/)
  assert.ok(toggle(h,'prepared',group(d,'prepared').selected[0]))
  assert.ok(toggle(h,'prepared',familiar))
  const prepared=calculate(h)
  assert.equal(group(prepared,'book').selected.filter(s=>s===familiar).length,1)
  assert.equal(group(prepared,'prepared').selected.length,6)
  for(const paper of [true,false]){
    const html=sheet(h,prepared,paper,false)
    assert.equal(html.split('data-value="spells/'+familiar.id+'"').length-1,1)
  }
  const multi=wizard({job:job('cleric'),level:7,path:['wizard','wizard'],choices:{sub_wizard:necromancer}})
  assert.ok(!group(calculate(multi),'wizard_book').selected.includes(familiar))
  multi.path.push('wizard')
  const second=group(calculate(multi),'wizard_book')
  assert.ok(second.selected.includes(familiar))
  assert.ok(second.pool.every(s=>s.level<=2))
  assert.ok(!toggle(multi,'wizard_book',familiar))
})

test('all three War Mage wands only increase spell attacks when equipped and attuned',()=>{
  for(const n of [1,2,3]){
    const h=wizard({picks:{cantrip:['Fire Bolt','True Strike','Acid Splash'].map(en=>spell(en).id)}})
    const before=calculate(h),key=wand('+'+n).key
    const src=before.magic.sources[0]
    assert.ok(changeMagicItem(h,key,'take'))
    assert.ok(changeMagicItem(h,key,'equip'))
    assert.equal(calculate(h).magicGear.spell,0)
    assert.ok(changeMagicItem(h,key,'attune'))
    const d=calculate(readHero(h))
    assert.equal(d.magic.sources[0].attack,src.attack+n)
    assert.equal(d.magic.sources[0].dc,src.dc)
    assert.equal(d20Test(d,'cantrip',0,()=>12).total,12+src.attack+n)
    assert.equal(d.cantrips[0].damage,before.cantrips[0].damage)
    assert.equal(d.cantrips[1].attack,before.cantrips[1].attack)
    assert.equal(d.cantrips[2].dc,before.cantrips[2].dc)
    assert.deepEqual(d.attacks,before.attacks)
    assert.equal(JSON.parse(toLss(h).data).spellsInfo.mod.value,String(src.attack+n))
    assert.ok(changeMagicItem(h,key,'equip'))
    assert.equal(calculate(h).magicGear.spell,0)
    assert.ok(changeMagicItem(h,key,'equip'))
    assert.ok(changeMagicItem(h,key,'attune'))
    assert.equal(calculate(h).magicGear.spell,0)
  }
})

test('the variable wand remembers its bonus, applies once to linked attacks and does not stack with another wand',()=>{
  const e=wand('+1, +2, or +3')
  const bolt=spell('Fire Bolt')
  const h=wizard({refs:[e.key],picks:{cantrip:[bolt.id]},attacks:[{name:bolt.name,stat:3,trained:true,bonus:1,damage:'1к10',type:'Огонь',notes:''}]})
  const hit=calculate(h).attacks[0].attack
  assert.ok(changeMagicItem(h,e.key,'attune'))
  assert.ok(changeMagicItem(h,e.key,'equip'))
  assert.equal(calculate(h).magicGear.spell,1)
  assert.ok(!changeMagicItem(h,e.key,'wandBonus',100))
  assert.ok(changeMagicItem(h,e.key,'wandBonus',2))
  const d=calculate(fromLss(toLss(h)).hero)
  assert.match(magicReaderTools(e,true,d),/data-bonus="2" aria-pressed="true"/)
  assert.equal(d.attacks[0].attack,hit+2)
  assert.equal(d.attacks[0].damage,'1к10')
  const other=wand('+3').key
  for(const action of ['take','equip','attune'])assert.ok(changeMagicItem(h,other,action))
  assert.equal(calculate(h).magicGear.spell,3)
  assert.ok(!changeMagicItem(h,other,'wandBonus',2))
  assert.ok(changeMagicItem(h,other,'equip'))
  assert.equal(calculate(h).magicGear.spell,2)
})
