import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {races14} from '../dnd-14-origins.js'
import {spells14} from '../dnd-14-spells.js'
import {cast14} from '../dnd-14-magic.js'
import {advance14} from '../dnd-14-effects.js'
import {createHero,changeHitPoints} from '../rules.js'
import {fromLss,toLss,importFile,readNative} from '../lss.js'

const card=id=>spells14.find(s=>s.id===id).lssId
const hero=(id,level,extra={})=>read14({...create14(),name:'Тест',path:Array(level).fill(id),level,...extra})
const selections=d=>d.magic.groups.map(g=>[g.key,g.selected.map(s=>s.id).sort()])

test('2014 native heroes, v2 metadata and edition-specific spell cards stay separate from 2024',()=>{
  const h=hero('wizard',3,{picks:{wizard_book:['shield','detect-magic'],wizard_copied:['witch-bolt','sleep'],
    wizard_prepared:['shield','witch-bolt'],wizard_cantrips:['fire-bolt']}})
  assert.deepEqual(readNative(h),h)
  assert.deepEqual(importFile(JSON.stringify(h)),{hero:h,native:true})
  const file=toLss(h),data=JSON.parse(file.data)
  assert.deepEqual([file.version,file.edition,file.sheetEdition,file.spells.edition],['2','2014','2014','2014'])
  assert.equal(file.forge24,undefined)
  assert.equal(data.info.charClass.value,'Волшебник')
  assert.ok(file.spells.book.includes(card('detect-magic')))
  assert.ok(file.spells.book.includes(card('sleep')))
  assert.ok(!file.spells.prepared.includes(card('sleep')))
  assert.ok(!file.spells.prepared.includes(card('detect-magic')))
  assert.ok(file.spells.prepared.includes(card('fire-bolt')))
  assert.match(file.data,/Ведьмин снаряд/)
  assert.deepEqual(fromLss(file).hero,h)
  assert.throws(()=>fromLss({...file,edition:'2024'}),/Редакция/)
  assert.throws(()=>fromLss({...file,edition:'2025'}),/редакция/)
  assert.deepEqual(fromLss({...file,edition:''}).hero,h)
  delete file.forge14
  file.sheetEdition='2024'
  assert.deepEqual(selections(calculate14(importFile(JSON.stringify(file)).hero)),selections(calculate14(h)))
  const modern=toLss(createHero())
  modern.sheetEdition='2014'
  assert.notEqual(fromLss(modern).hero.system,'dnd5e14')
  assert.throws(()=>readNative({...h,path:[]}))
  assert.throws(()=>fromLss({...file,data:{...data,stats:{}}}))
})

test('all 2014 classes, levels, resources and casting groups round-trip with and without forge14',()=>{
  for(const c of classes14)for(let level=1;level<=20;level++){
    const h=hero(c.id,level,{damage:2,temp:3,goldDelta:1.04,saveBonus:level%2,resources:[{name:'Пример',max:2,reset:'short'}]})
    // Choose a non-default spell from each group. Preparation follows the spellbook.
    for(let n=0;n<2;n++)for(const g of calculate14(h).magic.groups){
      const selected=g.pool.findLast(s=>!g.limit||g.limit(s,[]))
      if(selected)h.picks[g.key]=[selected.id]
    }
    for(const r of calculate14(h).resources)h.spent[r.key]=Math.min(1,r.max)
    const expected=calculate14(h),file=toLss(h),label=c.name+' '+level
    assert.deepEqual(fromLss(file).hero,h,label)
    delete file.forge14
    const {hero:copy,missing}=fromLss(file)
    assert.deepEqual(missing,[],label)
    assert.deepEqual(copy.path,h.path,label)
    const actual=calculate14(copy)
    for(const key of ['hp','speed','dark','ac','gold','saves','scores','initiative','skillBonus','resources'])
      assert.deepEqual(actual[key],expected[key],label+' '+key)
    assert.deepEqual(selections(actual),selections(expected),label)
    assert.deepEqual([copy.damage,copy.temp],[2,3],label)
  }
})

test('multiclass level order, secondary subclasses, hit dice and Pact Magic survive an external round trip',()=>{
  const h=hero('fighter',8,{path:['fighter','warlock','fighter','wizard','fighter','warlock','wizard','warlock'],
    race:races14.findIndex(r=>r.id==='elf'),line:1,subclasses:{fighter:2,warlock:1,wizard:2},
    picks:{warlock_known:['hex','sleep'],wizard_book:['shield'],wizard_prepared:['shield']},
    spent:{pact:1,slot1:1,hit8:2,hit10:1}})
  const file=toLss(h)
  assert.deepEqual(fromLss(file).hero,h)
  const data=JSON.parse(file.data)
  assert.equal(data.spellsPact['slots-2'].filled,1)
  assert.deepEqual(data.vitality['hp-dice-multi'],{d8:{max:3,current:1},d10:{max:3,current:2},d6:{max:2,current:2}})
  data.spellsPact={'slots-1':{value:2,filled:2}}
  assert.equal(fromLss({...file,data}).hero.spent.pact,2)
  delete file.forge14
  const {hero:copy}=fromLss(file)
  for(const key of ['path','race','line','subclasses','spent'])assert.deepEqual(copy[key],h[key],key)
  assert.deepEqual(selections(calculate14(copy)),selections(calculate14(h)))
})

test('external LSS edits override the 2014 snapshot and unmatched names request mapping',()=>{
  const h=hero('cleric',4,{notes:'Прежде',picks:{cleric_prepared:['guiding-bolt']}})
  const file=toLss(h),data=JSON.parse(file.data)
  const old=calculate14(h)
  data.name.value='Новое имя'
  data.stats.wis.score=18
  data.vitality['hp-max'].value=55
  data.vitality['hp-current'].value=23
  data.vitality['hp-temp'].value=4
  data.vitality.ac.value=String(Number(data.vitality.ac.value)+3)
  data.spells['level-1-slot-0']={isChecked:true}
  data.spells['slots-2'].filled=1
  data.text.features='<p>После</p>'
  data.coins.gp.value=17
  data.bonuses.push({target:'save.all',expr:'1'})
  data.resources['resource-42']={name:'Добавлено',current:2,maxExpr:'[prof]+1',isShortRest:true}
  file.spells.prepared=file.spells.prepared.filter(s=>s!==card('guiding-bolt'))
  file.spells.prepared.push(card('healing-word'))
  const {hero:copy}=fromLss({...file,data}),d=calculate14(copy)
  assert.deepEqual([copy.name,copy.notes,d.scores[4],d.hp,copy.damage,copy.temp,d.ac,d.gold],['Новое имя','После',18,55,32,4,old.ac+3,17])
  assert.deepEqual([copy.spent.slot1,copy.spent.slot2,copy.spent.custom0],[1,1,1])
  assert.equal(copy.saveBonus,1)
  assert.deepEqual(copy.picks.cleric_prepared,['healing-word'])
  data.info.race.value='Неизвестный'
  assert.equal(fromLss({...file,data}).missing[0].key,'race')
  assert.equal(fromLss({...file,data},{race:0}).hero.race,0)
})

function buffedWizard(){
  const spells=['mage-armor','darkvision','longstrider','haste','shield']
  const h=hero('wizard',7,{acBonus:1,picks:{wizard_book:spells,wizard_prepared:spells}})
  const base=calculate14(h)
  for(const id of spells){
    if(id==='shield')advance14(h,3)
    const level=spells14.find(s=>s.id===id).level
    assert.ok(cast14(h,calculate14(h),'wizard',id,'slot'+level))
  }
  changeHitPoints(h,calculate14(h),-3)
  assert.deepEqual(h.focus.checks,[10])
  assert.equal(h.focus.left,7)
  assert.equal(calculate14(h).ac,base.ac+10)
  return {h,base,file:toLss(h)}
}

test('public LSS stats omit timed spell bonuses while forge14 preserves exact timers and pending checks',()=>{
  const {h,base,file}=buffedWizard()
  const v=JSON.parse(file.data).vitality
  assert.deepEqual([Number(v.ac.value),Number(v.speed.value),v.darkvision.value],[base.ac,base.speed,base.dark])
  assert.deepEqual(file.forge14,h)
  const saved=importFile(JSON.stringify(file)).hero
  assert.deepEqual(saved,h)
  advance14(saved,1)
  assert.equal(calculate14(saved).ac,base.ac+5)
  assert.equal(saved.focus.left,6)
  assert.deepEqual(saved.focus.checks,[10])
  delete file.forge14
  const copy=fromLss(file).hero,d=calculate14(copy)
  assert.equal(copy.focus,null)
  assert.deepEqual(copy.ongoing,[])
  assert.equal(copy.acBonus,h.acBonus)
  assert.deepEqual([d.ac,d.speed,d.dark],[base.ac,base.speed,base.dark])
  assert.deepEqual(copy.spent,h.spent)
})

test('edited LSS conditions and zero HP end concentration without converting it into permanent armor',()=>{
  const {h,base,file}=buffedWizard()
  for(const change of ['stunned','zero']){
    const data=JSON.parse(file.data)
    if(change==='zero')data.vitality['hp-current'].value=0
    else data.conditions=[change]
    const copy=fromLss({...file,data}).hero
    assert.equal(copy.focus,null,change)
    assert.deepEqual(copy.ongoing,h.ongoing)
    assert.equal(copy.acBonus,h.acBonus)
    assert.equal(calculate14(copy).ac,base.ac+8)
    advance14(copy,4800)
    assert.equal(calculate14(copy).ac,base.ac)
  }
})

test('an explicit external AC adjustment survives the expiry of concurrent spell bonuses',()=>{
  const {h,base,file}=buffedWizard()
  const data=JSON.parse(file.data)
  data.vitality.ac.value=String(Number(data.vitality.ac.value)+2)
  const copy=fromLss({...file,data}).hero
  assert.equal(copy.acBonus,h.acBonus+2)
  assert.deepEqual(copy.focus,h.focus)
  assert.deepEqual(copy.ongoing,h.ongoing)
  assert.equal(calculate14(copy).ac,base.ac+12)
  advance14(copy,4800)
  assert.equal(calculate14(copy).ac,base.ac+2)
})
