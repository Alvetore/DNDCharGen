import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {races14} from '../dnd-14-origins.js'
import {cast14,methods14,spellById14} from '../dnd-14-magic.js'
import {castMenu14} from '../dnd-14-views.js'
import {importFile,toLss} from '../lss.js'

const index=id=>races14.findIndex(r=>r.id===id)
function hero(id,level,job='fighter',extra={}){
  const [race,line]=id.split('.')
  return read14({...create14(),name:'Тест',race:index(race),line:line?races14[index(race)].sub.findIndex(x=>x.id===line):0,
    level,path:Array(level).fill(job),choices:{'race.spellStat':'Мудрость'},...extra})
}
const source=d=>d.magic.sources.find(s=>s.id==='race')
const row=(d,id)=>source(d).spells.find(r=>r.spell.id===id)
const grants=d=>source(d)?.spells.map(r=>r.spell.id).sort()||[]
const methods=(d,id)=>methods14(d,row(d,id)).map(m=>m.key)
const roundTrip=h=>assert.deepEqual(importFile(JSON.stringify(toLss(h))).hero,h)

test('MPMM innate spells unlock at character levels 1, 3 and 5 for every lineage',()=>{
  const spells={
    aarakocra:['','gust-of-wind'],aasimar:['light'],
    githzerai:['mage-hand','shield','detect-thoughts'],githyanki:['mage-hand','jump','misty-step'],
    'deep-gnome':['','disguise-self','nondetection'],duergar:['','enlarge-reduce','invisibility'],
    'genasi.air':['shocking-grasp','feather-fall','levitate'],'genasi.earth':['blade-ward','','pass-without-trace'],
    'genasi.fire':['produce-flame','burning-hands','flame-blade'],'genasi.water':['acid-splash','create-or-destroy-water','water-walk'],
    triton:['fog-cloud','gust-of-wind','water-walk'],firbolg:['detect-magic disguise-self'],
    fairy:['druidcraft','faerie-fire','enlarge-reduce'],'yuan-ti':['poison-spray animal-friendship','suggestion']
  }
  for(const [race,levels] of Object.entries(spells))for(const level of [1,2,3,4,5,20]){
    const h=hero(race,level),d=calculate14(h),src=source(d)
    const expected=levels.slice(0,Math.ceil(level/2)).join(' ').split(' ').filter(Boolean).sort()
    assert.deepEqual(grants(d),expected,race+' '+level)
    if(!expected.length){assert.equal(src,undefined);continue}
    assert.equal(src.stat,race==='aasimar'?5:4)
    assert.equal(src.dc,8+d.pb+d.mods[src.stat])
    for(const id of expected){
      const r=row(d,id)
      assert.equal(r.spell,spellById14.get(id))
      if(!r.spell.level||id==='animal-friendship')assert.deepEqual(methods(d,id),['free'])
      else{
        assert.ok(r.daily)
        assert.deepEqual(methods(d,id),[r.daily])
      }
      assert.doesNotMatch(castMenu14(h,d,'race',id),/undefined|NaN/)
    }
    if(level===5)roundTrip(h)
  }
  const mixed=calculate14(hero('triton',5,'fighter',{path:['fighter','fighter','fighter','fighter','wizard']}))
  assert.deepEqual(grants(mixed),['fog-cloud','gust-of-wind','water-walk'])
  assert.deepEqual(methods(mixed,'water-walk'),[row(mixed,'water-walk').daily])
})

test('MPMM free uses recover independently on a long rest and permit ordinary and pact slots',()=>{
  const h=hero('firbolg',3,'warlock',{path:['warlock','warlock','wizard']})
  const d=calculate14(h),{daily}=row(d,'disguise-self')
  assert.deepEqual(methods(d,'disguise-self'),[daily,'slot1','pact'])
  assert.ok(cast14(h,d,'race','disguise-self',daily))
  assert.ok(!cast14(h,d,'race','disguise-self',daily))
  assert.deepEqual(h.spent,{[daily]:1})
  const after=calculate14(h),detect=row(after,'detect-magic')
  assert.deepEqual(methods(after,'detect-magic'),[detect.daily,'slot1','pact'])
  assert.ok(cast14(h,after,'race','disguise-self','pact'))
  assert.ok(cast14(h,calculate14(h),'race','disguise-self','slot1'))
  roundTrip(h)
  rest14(h,calculate14(h),false)
  assert.deepEqual(methods(calculate14(h),'disguise-self'),['slot1','pact'])
  rest14(h,calculate14(h),true)
  assert.deepEqual(methods(calculate14(h),'disguise-self'),[daily,'slot1','pact'])
})

test('MPMM self-only magic and snake charm stay distinct from spells learned through a class',()=>{
  const h=hero('duergar',5,'wizard',{advances:{4:{feat:'war-caster'}},
    picks:{wizard_book:['invisibility'],wizard_prepared:['invisibility']}})
  const d=calculate14(h),r=row(d,'invisibility')
  assert.match(r.hint,/на себя/)
  assert.deepEqual(methods(d,'invisibility'),[r.daily,'slot2','slot3'])
  assert.deepEqual(methods14(d,r,true),[])
  assert.ok(!cast14(h,d,'race','invisibility',r.daily,{self:false}))
  assert.ok(!cast14(h,d,'race','invisibility','slot3',{allies:true}))
  assert.deepEqual(h.spent,{})
  assert.ok(cast14(h,d,'wizard','invisibility','slot2',{self:false}))
  assert.ok(cast14(h,calculate14(h),'race','invisibility',r.daily))
  assert.equal(h.focus.id,'invisibility')
  const yuan=hero('yuan-ti',3,'wizard'),snake=calculate14(yuan)
  assert.match(row(snake,'animal-friendship').hint,/змей/)
  assert.deepEqual(methods(snake,'animal-friendship'),['free'])
  assert.ok(cast14(yuan,snake,'race','animal-friendship','free'))
  assert.deepEqual(yuan.spent,{})
  assert.equal(row(snake,'suggestion').spell.level,2)
})

test('kobold sorcerer cantrip, genasi inheritance and PHB high elf picks stay separate on race change',()=>{
  const h=hero('kobold',4,'fighter',{choices:{'race.kobold.variant':'Драконье чародейство','race.spellStat':'Харизма'},
    picks:{race_kobold:['guidance','fire-bolt','light'],race_cantrip:['minor-illusion']}})
  const d=calculate14(h),g=source(d).groups[0]
  assert.equal(source(d).stat,5)
  assert.equal(g.max,1)
  assert.ok(g.pool.every(s=>s.classes.includes('sorcerer')&&!s.level))
  assert.deepEqual(grants(d),['fire-bolt'])
  roundTrip(h)
  delete h.choices['race.kobold.variant']
  assert.equal(source(calculate14(h)),undefined)
  h.race=index('elf')
  assert.deepEqual(grants(calculate14(h)),['minor-illusion'])
  h.race=index('genasi')
  h.choices['race.spellStat']='Интеллект'
  assert.equal(source(calculate14(h)).stat,3)
  assert.deepEqual(grants(calculate14(h)),['feather-fall','shocking-grasp'])
  h.line=races14[h.race].sub.findIndex(s=>s.id==='fire')
  assert.deepEqual(grants(calculate14(h)),['burning-hands','produce-flame'])
})
