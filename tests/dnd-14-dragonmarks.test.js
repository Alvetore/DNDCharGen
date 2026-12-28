import test from 'node:test'
import assert from 'node:assert/strict'
import {dragonmarks14} from '../dnd-14-dragonmarks.js'
import {calculate14,create14,read14,rest14} from '../dnd-14.js'
import {races14} from '../dnd-14-origins.js'
import {artisanTools14} from '../dnd-14-gear.js'
import {cast14,methods14,spellById14} from '../dnd-14-magic.js'
import {castMenu14} from '../dnd-14-views.js'
import {importFile,toLss} from '../lss.js'

// RLW pp. 40–51. Each column pair is a spell level, with one spell at 5th.
const lists={
  detection:'detect-evil-and-good detect-poison-and-disease detect-thoughts find-traps clairvoyance nondetection arcane-eye divination legend-lore',
  finding:'faerie-fire longstrider locate-animals-or-plants locate-object clairvoyance speak-with-plants divination locate-creature commune-with-nature',
  handling:'animal-friendship speak-with-animals beast-sense calm-emotions beacon-of-hope conjure-animals aura-of-life dominate-beast awaken',
  healing:'cure-wounds healing-word lesser-restoration prayer-of-healing aura-of-vitality mass-healing-word aura-of-purity aura-of-life greater-restoration',
  hospitality:'goodberry sleep aid calm-emotions create-food-and-water leomunds-tiny-hut aura-of-purity mordenkainens-private-sanctum hallow',
  making:'identify tensers-floating-disk continual-flame magic-weapon conjure-barrage elemental-weapon fabricate stone-shape creation',
  passage:'expeditious-retreat jump misty-step pass-without-trace blink phantom-steed dimension-door freedom-of-movement teleportation-circle',
  scribing:'comprehend-languages illusory-script animal-messenger silence sending tongues arcane-eye confusion dream',
  sentinel:'compelled-duel shield-of-faith warding-bond zone-of-truth counterspell protection-from-energy death-ward guardian-of-faith bigbys-hand',
  shadow:'disguise-self silent-image darkness pass-without-trace clairvoyance major-image greater-invisibility hallucinatory-terrain mislead',
  storm:'feather-fall fog-cloud gust-of-wind levitate sleet-storm wind-wall conjure-minor-elementals control-water conjure-elemental',
  warding:'alarm armor-of-agathys arcane-lock knock glyph-of-warding magic-circle leomunds-secret-chest mordenkainens-faithful-hound antilife-shell'
}
// Total racial bonuses with Strength selected whenever the mark offers +1.
const variants=[
  ['dwarf','warding',[2,2,3],3,'alarm mage-armor','arcane-lock'],
  ['elf','shadow',[1,1,5],5,'minor-illusion','invisibility'],
  ['gnome','scribing',[3,3,5],3,'message comprehend-languages','magic-mouth'],
  ['halfling','healing',[1,1,4],4,'cure-wounds','lesser-restoration'],
  ['halfling','hospitality',[1,1,5],5,'prestidigitation purify-food-and-drink unseen-servant'],
  ['half-elf','detection',[4,4,0],4,'detect-magic detect-poison-and-disease','see-invisibility'],
  ['half-elf','storm',[5,5,1],5,'gust','gust-of-wind'],
  ['half-orc','finding',[4,4,2],4,'hunters-mark','locate-object'],
  ['human','finding',[4,4,2],4,'hunters-mark','locate-object'],
  ['human','handling',[4,4,0],4,'animal-friendship speak-with-animals'],
  ['human','making',[3,3,0],3,'mending magic-weapon'],
  ['human','passage',[1,1,0],1,'misty-step'],
  ['human','sentinel',[2,2,4],4,'shield']
]
function hero(base,mark,level=3,job='fighter'){
  const race=races14.findIndex(r=>r.id===base),line=races14[race].sub.findIndex(s=>s.id==='mark-'+mark)
  assert.ok(line>0,base+' '+mark)
  return read14({...create14(),name:'Тест',race,line,bg:0,level,path:Array(level).fill(job),choices:{'race.stat.0':'Сила'}})
}
const source=d=>d.magic.sources.find(s=>s.id==='race')
const ids=d=>source(d).spells.map(r=>r.spell.id).sort()

test('RLW has twelve marks in thirteen lineages with complete lists and independent innate grants',()=>{
  assert.equal(Object.values(dragonmarks14).flat().length,13)
  for(const [base,key,,stat,first,third] of variants){
    const mark=dragonmarks14[base].find(s=>s.id==='mark-'+key)
    assert.equal(mark.source,'RLW')
    assert.match(mark.name,/^Метка /)
    assert.equal(mark.en.toLowerCase(),'mark of '+key)
    assert.ok(mark.brief.includes('Дом'))
    assert.ok(mark.traits.every(([name,text])=>name&&text))
    assert.ok(mark.traits.some(([,text])=>text.includes('1к4')))
    assert.equal(mark.spellStat,stat)
    assert.deepEqual(mark.spells,lists[key].split(' '))
    assert.deepEqual(mark.spells.map(id=>spellById14.get(id)?.level),[1,1,2,2,3,3,4,4,5],key)
    const grants=first.split(' ').map(id=>[1,id])
    if(third)grants.push([3,third])
    assert.deepEqual(mark.innate.map(([min,id])=>[min,id]),grants)
    for(const [,id,extra] of mark.innate){
      assert.ok(spellById14.has(id))
      assert.equal(!!extra?.noMaterial,['handling','warding','detection'].includes(key))
      assert.equal(extra?.reset==='short',key==='handling'||id==='comprehend-languages')
      assert.equal(!!extra?.noConcentration,id==='magic-weapon')
    }
  }
})

test('marks preserve the expected PHB traits without turning 1d4 checks into proficiencies',()=>{
  for(const [base,key,stats,stat] of variants){
    const h=hero(base,key),d=calculate14(h),o=d.origin
    const expected=Array(6).fill(0)
    for(const stat of stats)expected[stat]++
    assert.deepEqual(o.bonuses,expected,key)
    assert.equal(o.spellStat,stat,key)
    assert.equal(o.featSlots,0)
    assert.deepEqual(o.skills,[...o.backgroundSkills,...base==='elf'?['Восприятие']:[]],key)
    assert.equal(o.speed,key==='passage'?35:['dwarf','gnome','halfling'].includes(base)?25:30)
    assert.equal(o.dark,base==='halfling'||base==='human'&&key!=='finding'?0:60)
    assert.equal(o.resist.includes('электричество'),key==='storm')
    assert.equal(o.resist.includes('яд'),key==='warding')
    if(key==='finding')assert.deepEqual(o.languages,['Общий','Гоблинский'])
    else if(base==='half-elf'){
      assert.ok(o.languages.includes('Эльфийский'))
      assert.equal(o.languages.length,3)
    }else if(base==='human')assert.equal(o.languages.length,2)
    if(key==='making'){
      const artisan=o.groups.find(g=>g.key==='race.artisan')
      assert.deepEqual(artisan.options,artisanTools14)
      assert.ok(o.tools.includes(artisan.value))
    }
    assert.equal(o.groups.filter(g=>g.key.startsWith('race.stat.')).length,stats.includes(0)?1:0)
  }
})

test('marks expand wizard choices without preparing spells and grant only innate magic to a fighter',()=>{
  for(const [base,key,,stat,first,third] of variants){
    for(const level of [1,2,3]){
      const d=calculate14(hero(base,key,level))
      assert.equal(source(d).stat,stat)
      const expected=first.split(' ')
      if(level===3&&third)expected.push(third)
      assert.deepEqual(ids(d),expected.sort(),key)
    }
    const h=hero(base,key,9,'wizard'),d=calculate14(h)
    const book=d.magic.groups.find(g=>g.key==='wizard_book')
    for(const id of lists[key].split(' '))assert.ok(book.pool.some(s=>s.id===id),key+' '+id)
    assert.deepEqual(d.magic.sources.find(s=>s.id==='wizard').spells,[])
    for(const r of source(d).spells){
      assert.deepEqual(methods14(d,r).map(m=>m.key),[r.spell.level?r.daily:'free'])
    }
    const file=toLss(h)
    assert.deepEqual(importFile(JSON.stringify(file)).hero,h)
    delete file.forge14
    const copy=importFile(JSON.stringify(file)).hero
    assert.deepEqual([copy.race,copy.line],[h.race,h.line],base+' '+key)
    assert.deepEqual(ids(calculate14(copy)),ids(d))
  }
})

test('short rests renew primal connection and comprehend languages, leaving magic mouth spent',()=>{
  for(const [base,key] of [['human','handling'],['gnome','scribing']]){
    const h=hero(base,key)
    for(const r of source(calculate14(h)).spells){
      if(r.daily)assert.ok(cast14(h,calculate14(h),'race',r.spell.id,r.daily))
    }
    rest14(h,calculate14(h),false)
    const d=calculate14(h)
    for(const r of source(d).spells)assert.equal(methods14(d,r).length,r.spell.id==='magic-mouth'?0:1)
    rest14(h,d,true)
    const rested=calculate14(h)
    assert.ok(source(rested).spells.every(r=>methods14(rested,r).length===1))
  }
})

test('only the Mark of Making version of magic weapon leaves concentration intact',()=>{
  const h=hero('human','making',5,'wizard')
  h.picks.wizard_book=['web','magic-weapon']
  h.picks.wizard_prepared=[...h.picks.wizard_book]
  assert.ok(cast14(h,calculate14(h),'wizard','web','slot2'))
  assert.equal(h.focus.id,'web')
  const d=calculate14(h),grant=source(d).spells.find(r=>r.spell.id==='magic-weapon')
  assert.doesNotMatch(castMenu14(h,d,'race','magic-weapon'),/ · Концентрация/)
  assert.match(castMenu14(h,d,'wizard','magic-weapon'),/ · Концентрация/)
  assert.ok(cast14(h,d,'race','magic-weapon',grant.daily))
  assert.equal(h.focus.id,'web')
  assert.ok(!cast14(h,calculate14(h),'race','magic-weapon','slot2'))
  assert.ok(cast14(h,calculate14(h),'wizard','magic-weapon','slot2'))
  assert.equal(h.focus.id,'magic-weapon')
  assert.ok(spellById14.get('magic-weapon').concentration)
})
