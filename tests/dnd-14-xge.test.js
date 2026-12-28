import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate14,create14,read14,rest14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {arcaneShots14} from '../dnd-14-xge-classes.js'
import {races14} from '../dnd-14-origins.js'
import {cast14,methods14} from '../dnd-14-magic.js'
import {editor} from '../dnd-14-views.js'
import {guide14} from '../dnd-14-book.js'
import {ALL,dndGuide,findEntries} from '../book.js'
import {importFile,toLss} from '../lss.js'

const race=id=>races14.findIndex(r=>r.id===id)
function hero(id,tag,level,extra={}){
  const index=classes14.find(c=>c.id===id).sub.findIndex(s=>s.id===tag)
  assert.ok(index>=0,tag)
  return read14({...create14(),name:'Тест',level,path:Array(level).fill(id),subclasses:{[id]:index},...extra})
}
const source=(d,id=d.c.id)=>d.magic.sources.find(s=>s.id===id)
const grants=(d,id)=>source(d,id).spells.map(r=>r.spell.id).sort()
const group=(d,key)=>d.magic.groups.find(g=>g.key===key)
const choice=(d,key)=>d.choices.find(c=>c.key===key)
const roundTrip=h=>assert.deepEqual(importFile(JSON.stringify(toLss(h))).hero,h)

test('PHB indices and reference keys stay stable, XGE filters do not cross editions',()=>{
  const phb={barbarian:'berserker totem',bard:'lore valor',fighter:'champion battle eldritch',
    wizard:'evocation abjuration conjuration divination enchantment illusion necromancy transmutation',
    druid:'land moon',cleric:'life knowledge light nature tempest trickery war',warlock:'fiend archfey old',
    monk:'open shadow elements',paladin:'devotion ancients vengeance',rogue:'thief assassin trickster',
    ranger:'hunter beast',sorcerer:'draconic wild'}
  for(const c of classes14){
    const original=phb[c.id]?.split(' ')||[]
    assert.deepEqual(c.sub.slice(0,original.length).map(s=>s.id),original)
    for(const [i,s] of c.sub.entries()){
      const card=guide14.book.get('14/sub/'+c.id+'/'+(i+1))
      assert.equal(card.name,s.name)
      assert.equal(card.brief,s.brief)
      assert.ok(card.brief.length>30&&card.brief!==card.detail)
      assert.equal(card.bookCode,i<original.length?'PHB':s.source)
      for(const key of card.related)assert.equal(guide14.book.get(key).bookCode,card.bookCode)
      if(s.source==='XGE')roundTrip(hero(c.id,s.id,20))
    }
  }
  const find=(type,filters={})=>findEntries(type,'',{bookCode:'XGE',...filters},new Set(),guide14)
  assert.deepEqual([0,1,6,7,8,9,ALL].map(type=>find(type).length),[95,15,31,200,48,2,391])
  assert.equal(find(0,{job:'Жрец',level:'0'}).length,2)
  assert.equal(find(7,{job:'Колдун'}).filter(e=>e.key.startsWith('14/invocation/')).length,14)
  for(const e of find(ALL)){
    assert.equal(dndGuide.book.has(e.key),false)
    assert.match(e.detail,/XGE/)
    assert.match(e.source,/^https:\/\/dnd\.su\//)
  }
})

test('XGE class spell grants stay outside normal picks, patron lists are optional',()=>{
  for(const [id,tag,level,list] of [
    ['cleric','forge',1,['identify','searing-smite']],
    ['cleric','grave',1,['bane','false-life','spare-the-dying']],
    ['paladin','redemption',3,['sanctuary','sleep']],
    ['paladin','conquest',3,['armor-of-agathys','command']],
    ['ranger','gloom-stalker',5,['disguise-self','rope-trick']],
    ['ranger','horizon-walker',5,['misty-step','protection-from-evil-and-good']],
    ['ranger','monster-slayer',5,['protection-from-evil-and-good','zone-of-truth']],
    ['sorcerer','shadow-magic',3,['darkness']],
    ['warlock','celestial',1,['light','sacred-flame']],['warlock','hexblade',1,[]]
  ]){
    const d=calculate14(hero(id,tag,level))
    assert.deepEqual(grants(d),list.sort(),tag)
    assert.ok(source(d).groups.every(g=>g.pool.every(s=>!list.includes(s.id))),tag)
  }
  const h=hero('warlock','hexblade',1,{picks:{warlock_known:['shield','wrathful-smite']}})
  assert.deepEqual(grants(calculate14(h)),['shield','wrathful-smite'])
  h.subclasses.warlock=0
  assert.deepEqual(grants(calculate14(h)),[])
  const mixed=hero('ranger','gloom-stalker',3)
  mixed.path.push('cleric','cleric','cleric','cleric')
  mixed.level=7
  assert.deepEqual(grants(calculate14(mixed)),['disguise-self'])
})

test('Divine Soul offers cleric spells and cantrips with Charisma and preserves XGE titles in LSS',()=>{
  const h=hero('sorcerer','divine-soul',1,{choices:{affinity:'Закон'},
    picks:{sorcerer_cantrips:['word-of-radiance'],sorcerer_known:['ceremony','chaos-bolt']}})
  const d=calculate14(h)
  assert.equal(source(d).stat,5)
  assert.equal(group(d,'sorcerer_known').max,2)
  assert.deepEqual(grants(d),['bless','ceremony','chaos-bolt','word-of-radiance'])
  assert.ok(JSON.stringify(toLss(h).data).includes('Слово сияния'))
  roundTrip(h)
  h.subclasses.sorcerer=0
  assert.deepEqual(grants(calculate14(h)),['chaos-bolt'])
})

test('racial spellcasting uses a separate source, ability and recharge, stale lineage grants disappear',()=>{
  for(const [line,id,stat,ids] of [
    [0,'fey-teleportation',3,['misty-step']],
    [1,'wood-elf-magic',4,['longstrider','pass-without-trace','primal-savagery']],
    [2,'drow-high-magic',5,['detect-magic','dispel-magic','levitate']]
  ]){
    const h=hero('fighter','champion',4,{race:race('elf'),line,advances:{4:{feat:id}},
      picks:{'wood-elf-magic_cantrip':['primal-savagery']}})
    const d=calculate14(h),src=source(d,id)
    assert.equal(src.stat,stat)
    assert.deepEqual(grants(d,id),ids)
    const row=src.spells.find(r=>r.daily)
    assert.ok(cast14(h,d,id,row.spell.id,row.daily))
    const available=()=>methods14(calculate14(h),row).length
    assert.equal(available(),0)
    roundTrip(h)
    rest14(h,calculate14(h),false)
    assert.equal(available(),Number(line===0))
    rest14(h,calculate14(h),true)
    assert.equal(available(),1)
    h.race=race('human')
    h.line=0
    const invalid=calculate14(h)
    assert.equal(source(invalid,id),undefined)
    assert.ok(invalid.warnings.some(w=>w.includes('Требуется')))
    const html=editor(h,invalid,{step:3})
    assert.ok(html.includes('value="'+id+'"'))
    assert.ok(!html.includes('value="dragon-hide"'))
  }
})

test('subclass options limit the sheet to learned arrows and the selected storm',()=>{
  const h=hero('fighter','arcane-archer',7,{picks:{fighter_archer:['druidcraft']},
    choices:{arcaneShot0:arcaneShots14[0],arcaneShot1:arcaneShots14[2]}})
  const d=calculate14(h)
  assert.deepEqual(grants(d),['druidcraft'])
  assert.equal(choice(d,'arcaneShot2').options.length,6)
  assert.deepEqual(d.jobs[0].features.map(f=>f[1]).filter(x=>arcaneShots14.includes(x)),[arcaneShots14[0],arcaneShots14[2]])
  roundTrip(h)
  const storm=calculate14(hero('barbarian','storm-herald',6,{choices:{stormAura:'Море'}}))
  assert.ok(storm.wards.resist.includes('Электричество'))
  assert.ok(storm.jobs[0].features.some(f=>f[1]==='Морская буря'))
  assert.ok(!storm.jobs[0].features.some(f=>f[1]==='Буря пустыни'))
})

test('class equipment, skills, saves and speed depend on subclass level',()=>{
  const forge=calculate14(hero('cleric','forge',6,{bag:{'chain-mail':1},armor:'chain-mail',shield:'off'}))
  assert.ok(forge.prof.tools.includes('Инструменты кузнеца'))
  assert.equal(forge.ac,17)
  const bard=calculate14(hero('bard','swords',6))
  assert.equal(bard.maxAttacks,2)
  assert.deepEqual(choice(bard,'style_swords').options,['Дуэлянт','Сражение двумя оружиями'])
  assert.ok(bard.prof.arms.includes('Скимитар'))
  const scout=calculate14(hero('rogue','scout',9))
  assert.equal(scout.speed,40)
  for(const s of ['Природа','Выживание'])assert.ok(scout.prof.expert.includes(s))
  const stalker=calculate14(hero('ranger','gloom-stalker',7,{race:race('elf')}))
  assert.ok(stalker.saveProfs.includes(4))
  assert.equal(stalker.initiative,stalker.checks[1]+stalker.mods[4])
  assert.equal(stalker.dark,90)
  const kensei=calculate14(hero('monk','kensei',11))
  assert.equal(kensei.prof.kensei.length,4)
  assert.ok(choice(kensei,'kensei1').options.includes('Длинный лук'))
  assert.ok(!choice(kensei,'kensei0').options.includes('Двуручный меч'))
  assert.equal(calculate14(hero('paladin','redemption',20)).resources.some(r=>r.key==='oathPower'),false)
})

test('XGE invocations observe pact and level requirements and grant their own spell uses',()=>{
  const h=hero('warlock','hexblade',5,{choices:{pact:'Договор клинка',invocation0:'Дар глубин'}})
  const d=calculate14(h),options=choice(d,'invocation0').options
  assert.ok(options.includes('Мистическая кара'))
  for(const item of ['Саван теней','Дар вечноживых','Аспект луны'])assert.ok(!options.includes(item))
  assert.deepEqual(grants(d),['water-breathing'])
  assert.deepEqual(methods14(d,source(d).spells[0]).map(m=>m.key),['invoke-water-breathing'])
  roundTrip(h)
})
