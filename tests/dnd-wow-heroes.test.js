import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {calculate,createHero,readHero,castingOptions,castSpell,rest,useClassPower,soulStrike,restoreInitiativeFragment} from '../rules.js'
import {wowJobs,toggleWarcraft} from '../dnd-career.js'
import {spellRolls} from '../dnd-spells.js'
import {article,sheet,editor,classMenu} from '../views.js'

const make=(job,level,subclass=0,extra={})=>readHero({...createHero(),wow:true,wowJob:true,wowRace:false,
  race:3,bg:11,job,level,subclass,...extra})
const source=d=>d.magic.sources.find(s=>s.key==='job')
const fixed=d=>source(d).fixed.map(g=>parseInt(g.spell.id))
const pool=(d,key='soulFragments')=>d.resources.find(r=>r.key===key)
const left=(h,key)=>pool(calculate(h),key)?.left
const options=(h,token)=>castingOptions(h,calculate(h),token)?.options.map(o=>o.method)
const standard=(h,id,subclass=0)=>readHero({...h,wowJob:false,job:classes.findIndex(c=>c.id===id),subclass})

test('heroic spell rolls scale the right dice and separate damage, healing, and delayed effects',()=>{
  const plan=(id,level)=>{
    const d=calculate(make(id.startsWith('158')?11:12,20))
    return spellRolls(d,source(d),book.get('spells/'+id).spell,level)
  }
  for(const [id,level,expected] of [
    ['15870-throw-glaive',3,['1d8','3d8']],['15866-sigil-of-flame',4,['4d8','3d8']],
    ['15868-soul-reap',5,['8d6','1d6']],['15858-consume-soul',3,['6d4']],
    ['15860-eye-beam',3,['4d6']],['15863-infernal-strike',4,['5d6']],['15861-fel-rush',4,['5d6']],
    ['15556-azure-strike',3,['4d6']],['15562-dream-breath',4,['6d6']],['15560-blistering-scales',4,['1d8']],
    ['15565-emberstorm',6,['8d8','1d8']],['15567-eruption',4,['5d8']],['15573-shattering-star',6,['11d8']],
    ['15574-time-dilation',4,['4d8','4d8','1d8']],['15575-upheaval',6,['3d12','3d8']]
  ])assert.deepEqual(plan(id,level).rolls.map(r=>r.count+'d'+r.sides),expected,id)
  assert.ok(plan('15870-throw-glaive',1).rolls.every(r=>r.hit))
  const flame=plan('15572-living-flame',5)
  assert.deepEqual(flame.rolls.map(r=>[r.sides,r.hit]),[[6,false],[8,true]])
  assert.match(flame.notes[0],/целей · 3/)
  for(const id of ['15562-dream-breath','15563-dream-flight'])assert.equal(plan(id,5).rolls[0].label,'Лечение')
})

test('heroic paths grant just the common and selected columns at each class level, outside the preparation limit',()=>{
  for(const [job,levels,common,specs] of [
    [11,[3,5,9,13,17],[15870,15866,15864,15856,10477],[
      [15858,10251,15868,15857,10303],[15861,15860,10449,10512,10210],[15863,15862,15859,10230,15865]]],
    [12,[3,3,5,7,9],[10489,10458,10518,10427,10662],[
      [15567,15564,15560,15575,15561],[15556,10630,10514,15565,15573],[15562,15572,15566,15574,15563]]]
  ]){
    const c=wowJobs[job],entry=book.get(c.path)
    assert.equal(entry.cellLinks.size,20)
    assert.ok(entry.related.every(k=>book.has(k)))
    const html=article(c.path)
    for(const key of entry.cellLinks.values())assert.ok(html.includes('data-value="'+key+'"'),key)
    for(const [subclass,spells] of specs.entries())for(let level=1;level<=20;level++){
      const h=make(job,level,subclass),d=calculate(h)
      const expected=levels.flatMap((l,i)=>level>=l?[common[i],spells[i]]:[])
      if(job===11)expected.unshift(10195)
      assert.deepEqual(fixed(d),expected,c.name+' · '+level)
      assert.equal(source(d).stat,job===11?4:5)
      const prepared=source(d).groups.find(g=>g.key==='prepared')
      assert.equal(prepared.max,Number(d.row['Подготовленные заклинания']))
      assert.equal(prepared.selected.length,prepared.max)
      assert.ok(prepared.pool.every(s=>!expected.includes(parseInt(s.id))))
      assert.equal(d.sub?.name,level>=3?c.sub[subclass].name:undefined)
      toggleWarcraft(h)
      assert.deepEqual(fixed(calculate(h)),expected)
    }
  }
})

test('Demon Hunter retains Ranger progression, changes focus and senses, and may select two Warlock cantrips on Wisdom',()=>{
  const h=make(11,2,1,{style:'Воин Бездны'})
  const d=calculate(h)
  assert.ok(d.c.gear[0].includes('Магическая фокусировка'))
  assert.ok(d.combatStyles.includes('Воин-друид'))
  assert.ok(d.prof.known.includes('Эредун')&&d.prof.known.includes('Натрезимский'))
  const style=source(d).groups.find(g=>g.key==='style')
  assert.equal(style.selected.length,2)
  assert.ok(style.pool.every(s=>!s.level&&s.classes.includes('Колдун')))
  assert.equal(source(d).stat,4)
  assert.equal(pool(d),undefined)
  assert.ok(source(d).groups.every(g=>g.pool.every(s=>!s.wow)))
  assert.ok(!calculate(make(11,1)).combatStyles.includes('Воин Бездны'))
  for(const level of [3,7,11,15,17,18,20]){
    const hero=make(11,level),dh=calculate(hero),ranger=calculate(standard(hero,'ranger'))
    assert.equal(dh.hp,ranger.hp)
    assert.deepEqual(dh.magic.slots,ranger.magic.slots)
    assert.ok(!ranger.combatStyles.includes('Воин Бездны'))
    assert.equal(pool(ranger),undefined)
    assert.ok(!dh.features.some(f=>f[2]==='feature.feral-senses'))
    assert.equal(dh.features.some(f=>f[2]==='feature.improved-spectral-sight'),level>=18)
    assert.equal(ranger.features.some(f=>f[2]==='feature.feral-senses'),level>=18)
    const html=sheet(hero,dh)
    assert.match(html,/Слепое 10 фт./)
    assert.equal(html.includes('Истинное 30 фт.'),level>=18)
    assert.match(editor(hero,dh,{step:1}),/Специализация/)
  }
})

test('Evoker uses Draconic Sorcery HP, AC and resistance, replacing only the draconic spell list',()=>{
  const base=classes.find(c=>c.id==='sorcerer')
  const subclass=base.sub.findIndex(s=>s.name==='Драконье чародейство')
  for(const level of [2,3,6,14,18])for(const index of [0,1,2]){
    const h=make(12,level,index,{choices:{draconicWard:'Огонь'}}),d=calculate(h)
    const draconic=calculate(standard(h,'sorcerer',subclass))
    assert.equal(d.hp,draconic.hp)
    assert.equal(d.ac,draconic.ac)
    assert.deepEqual(d.magic.slots,draconic.magic.slots)
    assert.equal(d.wards.resist.includes('Огонь'),level>=6)
    assert.deepEqual(d.features.filter(f=>f[2]!=='feature.evoker-spells'),draconic.features.filter(f=>!f[2].endsWith('.draconic-spells')))
    if(level>=3){
      assert.equal(d.ac,10+d.mods[1]+d.mods[5])
      assert.ok(fixed(draconic).includes(10196)&&!fixed(d).includes(10196))
      assert.ok(!source(draconic).groups.flatMap(g=>g.pool).some(s=>s.wow))
      assert.ok(d.features.some(f=>f[2]==='feature.evoker-spells'))
    }
  }
})

test('soul fragments share one pool, respect costs and stay independent from ordinary casts',()=>{
  const counter='souls||10219-counterspell',glaive='job||15870-throw-glaive',jump='souls||10288-jump'
  const early=make(11,10)
  assert.equal(options(early,counter),undefined)
  assert.ok(!options(early,glaive).includes('soulFragments'))
  const h=make(11,11,0,{picks:{prepared:['10288-jump']}})
  const max=left(h),slots=left(h,'slot0')
  assert.ok(max>=2)
  assert.deepEqual(options(h,counter),['soulFragments'])
  assert.deepEqual(options(h,jump),['soulFragments'])
  assert.deepEqual(options(h,'souls||10506-feather-fall'),['soulFragments'])
  assert.ok(options(h,'job|prepared|10288-jump').includes('slot0'))
  assert.ok(options(h,glaive).includes('slot0'))
  assert.match(castSpell(h,glaive,'slot0'),/Ячейка/)
  assert.equal(left(h),max)
  assert.equal(left(h,'slot0'),slots-1)
  assert.match(castSpell(h,counter,'soulFragments'),/2 фрагмента/)
  assert.equal(left(h),max-2)
  rest(h,calculate(h),false)
  assert.equal(left(h),max-2)
  rest(h,calculate(h),true)
  assert.equal(left(h),max)
  assert.equal(useClassPower(h,'restoreFragment'),null)
  h.spent.soulFragments=max-1
  assert.deepEqual(options(h,counter),[])
  assert.equal(castSpell(h,counter,'soulFragments'),null)
  assert.match(castSpell(h,glaive,'soulFragments'),/Бонусное действие/)
  assert.equal(left(h),0)
  assert.equal(left(h,'slot0'),slots)
  assert.equal(castSpell(h,jump,'soulFragments'),null)
  assert.ok(useClassPower(h,'restoreFragment'))
  assert.ok(castSpell(h,jump,'soulFragments'))
  assert.equal(left(h),0)
})

test('Metamorphosis consumes its material and slot together or neither',()=>{
  const token='job||15864-metamorphosis',h=make(11,9)
  const max=left(h),slots=left(h,'slot2')
  h.spent.soulFragments=max
  assert.equal(castSpell(h,token,'slot2'),null)
  assert.equal(left(h,'slot2'),slots)
  h.spent.soulFragments=0
  h.spent.slot2=slots
  assert.equal(castSpell(h,token,'slot2'),null)
  assert.equal(left(h),max)
  h.spent.slot2=0
  assert.match(castSpell(h,token,'slot2'),/1 фрагмент души/)
  assert.equal(left(h,'slot2'),slots-1)
  assert.equal(left(h),max-1)
})

test('soul strike uses entered dice, preserves HP until the save is known and restores one fragment on initiative only when empty',()=>{
  for(const [level,bonus] of [[3,0],[12,0],[13,1],[14,1],[15,1],[16,1],[17,2],[20,2]]){
    const h=make(11,level,0,{damage:5}),d=calculate(h)
    const max=Math.max(1,d.mods[4]+bonus),count=level>=15?2:1
    assert.equal(left(h),max)
    assert.equal(restoreInitiativeFragment(h,d),false)
    assert.deepEqual(soulStrike(d),{count,sides:12,bonus:d.mods[4],dc:source(d).dc})
    assert.match(classMenu(h,d),/Скалывание душ/)
    let rolls=0
    const msg=useClassPower(h,'soulFragments',sides=>{assert.equal(sides,12);rolls++;return 7})
    assert.ok(msg.includes('= '+(7*count+d.mods[4])+' Психического'))
    assert.equal(rolls,count)
    assert.equal(h.damage,5)
    assert.equal(left(h),max-1)
    h.spent.soulFragments=max
    assert.equal(useClassPower(h,'soulFragments'),null)
    assert.equal(restoreInitiativeFragment(h,calculate(h)),level>=15)
    assert.equal(left(h),level>=15?1:0)
    assert.equal(restoreInitiativeFragment(h,calculate(h)),false)
  }
})
