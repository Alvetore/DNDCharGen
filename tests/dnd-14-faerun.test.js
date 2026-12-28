import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {races14} from '../dnd-14-origins.js'
import {faerun14} from '../dnd-14-faerun.js'
import {cast14,methods14,spellById14} from '../dnd-14-magic.js'
import {spellRange14} from '../dnd-14-range.js'
import {fromLss,toLss} from '../lss.js'

function hero(id,lineId,level=5,extra={}){
  const race=races14.findIndex(r=>r.id===id),line=races14[race].sub.findIndex(s=>s.id===lineId)
  assert.ok(line>=0,id+' '+lineId)
  return read14({...create14(),name:'Тест',race,line,level,path:Array(level).fill('wizard'),...extra})
}
const source=d=>d.magic.sources.find(s=>s.id==='race')
const row=(d,id)=>source(d).spells.find(r=>r.spell.id===id)
const spells=d=>source(d)?.spells.map(r=>r.spell.id).sort()||[]
const choices={'race.feral':'Ловкость'}

test('all Faerûn options keep PHB at index zero and survive both native and public LSS saves',()=>{
  assert.equal(faerun14['half-elf'].length,6)
  assert.equal(faerun14.tiefling.filter(s=>s.source==='SCAG').length,4)
  assert.equal(faerun14.tiefling.filter(s=>s.source==='MTF').length,9)
  for(const [id,lines] of Object.entries(faerun14)){
    const r=races14.find(r=>r.id===id)
    assert.equal(r.sub[0].id,'standard')
    for(const s of lines){
      assert.equal(r.sub.filter(o=>o.id===s.id).length,1)
      const h=hero(id,s.id,5,{choices}),d=calculate14(h)
      for(const [title,text] of s.traits)assert.ok(d.origin.raceTraits.some(([n,t])=>n===title&&t===text),s.name+' '+title)
      const file=toLss(h)
      assert.deepEqual(fromLss(file).hero,h)
      delete file.forge14
      const copy=fromLss(file).hero
      assert.deepEqual([copy.race,copy.line],[h.race,h.line],s.name)
      assert.deepEqual(calculate14(copy).origin.bonuses,d.origin.bonuses,s.name)
    }
  }
})

test('SCAG half-elves trade only their two skill picks for one heritage benefit',()=>{
  const base=calculate14(hero('half-elf','standard')).origin
  const skillPicks=o=>o.groups.filter(g=>g.key.startsWith('race.skill.')).length
  assert.equal(skillPicks(base),2)
  for(const {id} of faerun14['half-elf']){
    const h=hero('half-elf',id,5,{picks:{race_cantrip:['guidance','fire-bolt','light']}})
    const d=calculate14(h),o=d.origin
    assert.equal(skillPicks(o),0,id)
    assert.deepEqual(o.bonuses,base.bonuses)
    assert.deepEqual(o.languages,base.languages)
    assert.equal(o.dark,60)
    assert.equal(d.speed,id==='fleet-of-foot'?35:30,id)
    assert.equal(d.swim,id==='aquatic'?30:undefined,id)
    assert.deepEqual(o.weapons,id==='elf-weapon-training'?['Длинный меч','Короткий меч','Длинный лук','Короткий лук']:[])
    if(id==='wizard-cantrip'){
      const src=source(d),g=src.groups[0]
      assert.equal(src.stat,3)
      assert.equal(g.max,1)
      assert.ok(g.pool.every(s=>!s.level&&s.classes.includes('wizard')))
      assert.deepEqual(spells(d),['fire-bolt'])
    }else if(id!=='drow-magic')assert.equal(source(d),undefined,id)
  }
})

test('SCAG feral works with every legacy, MTF bloodlines keep their own fixed bonuses',()=>{
  const fixed={standard:3,asmodeus:3,baalzebul:3,glasya:1,dispater:1,zariel:0,levistus:2,mammon:3,mephistopheles:3,fierna:4}
  for(const {id,source} of [{id:'standard'},...faerun14.tiefling]){
    for(const feral of ['Харизма','Ловкость']){
      const h=hero('tiefling',id,5,{choices:{'race.feral':feral}}),o=calculate14(h).origin
      const variant=source==='SCAG',expected=[0,0,0,0,0,0]
      expected[variant?3:fixed[id]]=1
      expected[variant&&feral==='Ловкость'?1:5]=2
      assert.deepEqual(o.bonuses,expected,id)
      assert.equal(o.groups.some(g=>g.key==='race.feral'),variant)
      assert.ok(o.languages.includes('Инфернальный'))
      assert.ok(o.resist.includes('огонь'))
      assert.equal(o.dark,60)
    }
  }
})

test('winged tiefling can fly in medium armor, with no inherited spells',()=>{
  const h=hero('tiefling','winged',1,{path:['fighter'],bag:{'scale-mail':1,'leather-armor':1}})
  for(const armor of ['none','leather-armor','scale-mail','chain-mail']){
    h.armor=armor
    const d=calculate14(h)
    if(armor!=='none')assert.equal(d.worn.id,armor)
    assert.equal(d.fly,armor==='chain-mail'?undefined:30,armor)
    assert.equal(source(d),undefined)
  }
})

test('innate spells unlock at levels 1, 3 and 5, use Charisma and never consume class slots',()=>{
  const infernal=['thaumaturgy','hellish-rebuke','darkness']
  const lists={
    'drow-magic':['dancing-lights','faerie-fire','darkness'],
    standard:infernal,'infernal-legacy':infernal,asmodeus:infernal,
    'devils-tongue':['vicious-mockery','charm-person','enthrall'],
    hellfire:['thaumaturgy','burning-hands','darkness'],
    baalzebul:['thaumaturgy','ray-of-sickness','crown-of-madness'],
    glasya:['minor-illusion','disguise-self','invisibility'],
    dispater:['thaumaturgy','disguise-self','detect-thoughts'],
    zariel:['thaumaturgy','searing-smite','branding-smite'],
    levistus:['ray-of-frost','armor-of-agathys','darkness'],
    mammon:['mage-hand','tensers-floating-disk','arcane-lock'],
    mephistopheles:['mage-hand','burning-hands','flame-blade'],
    fierna:['friends','charm-person','suggestion']
  }
  const elevated=['hellish-rebuke','charm-person','burning-hands','ray-of-sickness','searing-smite','armor-of-agathys']
  for(const [id,list] of Object.entries(lists))for(const level of [1,2,3,4,5,20]){
    const h=hero(id==='drow-magic'?'half-elf':'tiefling',id,level,{choices}),d=calculate14(h)
    const expected=list.slice(0,Math.ceil(level/2)).sort()
    assert.deepEqual(spells(d),expected,id+' '+level)
    assert.equal(source(d).stat,5)
    for(const key of expected){
      const r=row(d,key),methods=methods14(d,r)
      assert.equal(r.spell,spellById14.get(key))
      assert.deepEqual(methods.map(m=>m.key),[r.spell.level?r.daily:'free'],id+' '+key)
      assert.equal(methods[0].level,elevated.includes(key)?2:r.spell.level,key)
    }
  }
})

test('Mammon grants a short-rest disk and a material-free long-rest lock',()=>{
  const h=hero('tiefling','mammon'),d=calculate14(h)
  const disk='tensers-floating-disk',lock='arcane-lock'
  assert.equal(spellRange14(d,row(d,lock)).info.split(' · ')[2],'В, С')
  assert.match(spellById14.get(lock).components,/М/)
  for(const id of [disk,lock]){
    assert.ok(cast14(h,calculate14(h),'race',id,row(d,id).daily))
    const after=calculate14(h)
    assert.deepEqual(methods14(after,row(after,id)),[])
  }
  rest14(h,calculate14(h),false)
  const short=calculate14(h)
  assert.equal(methods14(short,row(short,disk)).length,1)
  assert.deepEqual(methods14(short,row(short,lock)),[])
  rest14(h,short,true)
  const long=calculate14(h)
  assert.equal(methods14(long,row(long,lock)).length,1)
})
