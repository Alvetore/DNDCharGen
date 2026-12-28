import test from 'node:test'
import assert from 'node:assert/strict'
import {classes14} from '../dnd-14-classes.js'
import {career14,classRequirement14} from '../dnd-14-career.js'
import {spells14} from '../dnd-14-spells.js'
import {skills} from '../dnd-skills.js'

const stats=[16,16,16,16,16,16]
const path=(id,n)=>Array(n).fill(id)
const job=id=>classes14.find(c=>c.id===id)
const subclass=(id,tag)=>job(id).sub.findIndex(s=>s.id===tag)
const single=(id,n,tag,choices={},extra={})=>career14({path:path(id,n),subclasses:{[id]:subclass(id,tag)},choices,...extra},stats)
const resource=(d,key)=>d.resources.find(r=>r.key===key)
const caster=(...args)=>single(...args).casters[0]
const spells=new Map(spells14.map(s=>[s.en,s]))

test('2014 has 13 classes and 118 subclasses across ten books with features from 1 to 20',()=>{
  assert.equal(new Set(classes14.map(c=>c.id)).size,13)
  const branches=classes14.flatMap(c=>c.sub)
  assert.equal(branches.length,118)
  assert.equal(branches.filter(s=>s.source==='PHB').length,40)
  assert.equal(branches.filter(s=>s.source==='XGE').length,31)
  assert.equal(branches.filter(s=>s.source==='TCE').length,30)
  assert.equal(branches.filter(s=>s.source==='SCAG').length,6)
  assert.equal(branches.filter(s=>s.source==='EGW').length,3)
  for(const [code,count] of Object.entries({BPGG:1,DMG:2,VRGR:2,FTD:2,SDQ:1}))
    assert.equal(branches.filter(s=>s.source===code).length,count,code)
  for(const c of classes14){
    assert.deepEqual(c.primary.toSorted(),[0,1,2,3,4,5])
    assert.equal(c.saves.length,2)
    assert.ok(c.skills.every(s=>skills.includes(s)))
    assert.equal(c.subLevel,['warlock','cleric','sorcerer'].includes(c.id)?1:['wizard','druid'].includes(c.id)?2:3)
    assert.match(c.url,new RegExp('^https://dnd[.]su/class/[0-9]+-'+c.id+'/$'))
    assert.equal(c.sub.length,new Set(c.sub.map(s=>s.id)).size)
    for(const branch of c.sub){
      assert.equal(branch.features[0][0],c.subLevel)
      for(let n=1;n<=20;n++){
        const d=single(c.id,n,branch.id),j=d.jobs[0]
        assert.equal(j.sub,n>=c.subLevel?branch:null)
        assert.ok(j.features.length)
        for(const [level,title,brief] of j.features){
          assert.ok(level>=1&&level<=n)
          assert.ok(title&&brief)
        }
        assert.equal(d.resources.length,new Set(d.resources.map(r=>r.key)).size)
        assert.ok(d.resources.every(r=>Number.isInteger(r.max)&&r.max>0&&['short','long','manual'].includes(r.reset)))
        assert.equal(d.choices.length,new Set(d.choices.map(g=>g.key)).size)
        assert.ok(d.choices.every(g=>g.options.length&&(!g.value||g.options.includes(g.value))))
        for(const a of d.casters){
          assert.notEqual(a.prepared>0,a.known>0)
          for(const en of [...a.granted,...a.expanded,...a.ritualGrants]){
            assert.ok(spells.has(en),en)
            assert.ok(spells.get(en).level<=a.maxLevel)
          }
        }
      }
    }
  }
})

test('ability increases follow each class level, retaining the actual level in the full path',()=>{
  assert.deepEqual(single('fighter',20).asi,[4,6,8,12,14,16,19])
  assert.deepEqual(single('rogue',20).asi,[4,8,10,12,16,19])
  const h={path:['fighter',...path('rogue',4),...path('fighter',5)],subclasses:{fighter:0,rogue:1}}
  const d=career14(h,stats)
  assert.deepEqual(d.asi,[5,8,10])
  assert.deepEqual(d.jobs.map(j=>[j.id,j.levels,j.sub.id]),[['fighter',6,'champion'],['rogue',4,'assassin']])
  assert.equal(d.attacks,2)
  assert.equal(d.sneak,2)
  assert.deepEqual(single('monk',20).asi,[4,8,12,16,19])
})

test('multiclass entry tests both sides and grants only the selected multiclass proficiencies',()=>{
  const poor=[8,13,16,8,8,13]
  assert.equal(classRequirement14(job('fighter'),poor),'')
  assert.match(classRequirement14(job('monk'),poor),/Мудрость/)
  const d=career14({path:['wizard','fighter','paladin','rogue','bard']},poor)
  assert.equal(d.warnings.length,2)
  assert.ok(d.warnings.some(w=>w.includes('Волшебник')))
  assert.ok(d.warnings.some(w=>w.includes('Паладин')))
  assert.ok(d.prof.armor.includes('Щиты'))
  assert.ok(!d.prof.armor.includes('Тяжёлые доспехи'))
  assert.ok(d.prof.arms.includes('Воинское оружие'))
  assert.ok(d.prof.tools.includes('Воровские инструменты'))
  assert.deepEqual(d.skillPicks.map(p=>p.count),[2,1,1])
  assert.ok(!career14({path:['fighter','wizard']},stats).prof.arms.includes('Кинжал'))
  assert.equal(single('bard',3,'lore').skillPicks[1].count,3)
  const mix=career14({path:[...path('rogue',6),...path('bard',10)]},stats)
  assert.equal(mix.rogueExpertise,4)
  assert.equal(mix.expertise,8)
})

test('individual spell tables cap known and prepared spells even with high shared slots',()=>{
  assert.equal(single('paladin',1).casters.length,0)
  assert.equal(single('ranger',1).casters.length,0)
  assert.equal(caster('paladin',3).prepared,4)
  assert.equal(caster('ranger',3).known,3)
  assert.deepEqual(single('paladin',3).slots,[3])
  assert.deepEqual(single('ranger',5).slots,[4,2])
  assert.deepEqual(single('wizard',20).slots,[4,3,3,3,3,2,2,1,1])
  assert.equal(caster('wizard',1).book,6)
  assert.equal(caster('wizard',20).book,44)
  assert.equal(caster('wizard',2).prepared,5)
  assert.equal(caster('bard',6,'lore').known,11)
  assert.equal(caster('bard',6,'lore').secrets,2)
  assert.equal(caster('sorcerer',11).known,12)
  assert.equal(caster('sorcerer',20).known,15)
  const mixed=career14({path:['wizard',...path('paladin',3)]},stats)
  assert.deepEqual(mixed.slots,[3])
  const double=career14({path:[...path('ranger',5),...path('wizard',4)]},stats)
  assert.deepEqual(double.slots,[4,3,3])
  assert.deepEqual(double.casters.map(a=>a.maxLevel),[2,2])
  assert.deepEqual(career14({path:['wizard','paladin']},stats).slots,[2])
})

test('Arcane Trickster and Eldritch Knight know limited wizard spells and have third caster progression',()=>{
  const trick=caster('rogue',3,'trickster')
  assert.equal(trick.cantrips,2)
  assert.deepEqual(trick.granted,['Mage Hand'])
  assert.match(trick.restricted,/Иллюзия/)
  assert.equal(caster('fighter',20,'eldritch').unrestricted,4)
  assert.equal(caster('fighter',14,'eldritch').unrestricted,3)
  assert.equal(caster('fighter',8,'eldritch').known,6)
  assert.deepEqual(single('fighter',7,'eldritch').slots,[4,2])
  assert.equal(single('fighter',2,'eldritch').casters.length,0)
  assert.deepEqual(career14({path:[...path('wizard',2),...path('fighter',7)],subclasses:{fighter:2}},stats).slots,[4,3])
})

test('Pact slots restore independently, patron spells expand selection and do not count as known',()=>{
  const h={path:[...path('wizard',3),...path('warlock',17)],choices:{pact:'Договор гримуара'}}
  const d=career14(h,stats)
  assert.deepEqual(d.slots,[4,2])
  assert.deepEqual(d.pact,{level:5,count:4})
  const w=d.casters[1]
  assert.equal(w.known,14)
  assert.equal(w.maxLevel,5)
  assert.deepEqual(w.arcanum,[6,7,8,9])
  assert.deepEqual(w.granted,[])
  assert.equal(w.bonusCantrips,3)
  assert.ok(w.expanded.includes('Fireball'))
  assert.equal(d.choices.filter(g=>g.key.startsWith('invocation')).length,7)
  const chain=single('warlock',3,'fiend',{pact:'Договор цепи'})
  assert.deepEqual(chain.casters[0].ritualGrants,['Find Familiar'])
  assert.ok(!chain.choices.find(g=>g.key==='invocation0').options.includes('Книга древних секретов'))
  assert.deepEqual(single('warlock',1).choices.map(g=>g.key),['tceSpells.warlock'])
  assert.deepEqual(single('warlock',1).pact,{level:1,count:1})
})

test('domain, oath and terrain grants unlock at class levels independently of multiclass slot progression',()=>{
  assert.deepEqual(caster('cleric',1,'life').granted,['Bless','Cure Wounds'])
  assert.equal(caster('cleric',1,'nature').bonusList,'druid')
  assert.equal(single('cleric',1,'knowledge').prof.expert.length,2)
  assert.equal(caster('paladin',2,'devotion').granted.length,0)
  assert.equal(caster('paladin',3,'devotion').granted.length,2)
  assert.equal(caster('paladin',17,'ancients').granted.length,10)
  const land=single('druid',9,'land')
  for(const place of land.choices.find(r=>r.key==='land').options){
    const a=caster('druid',9,'land',{land:place})
    assert.equal(a.granted.length,8)
    for(const name of a.granted)assert.ok(spells.has(name),name)
  }
  assert.equal(caster('druid',2,'land').cantrips,3)
  assert.deepEqual(caster('druid',3,'land',{land:'Лес'}).granted,['Barkskin','Spider Climb'])
})

test('class powers, rest resets and action scaling use 2014 values',()=>{
  assert.equal(resource(single('fighter',18),'wind').max,1)
  assert.equal(resource(single('fighter',18),'wind').reset,'short')
  assert.equal(resource(single('fighter',18),'surge').max,2)
  assert.equal(resource(single('fighter',18,'battle'),'superiority').max,6)
  assert.equal(resource(single('bard',4),'inspire').reset,'long')
  assert.equal(resource(single('bard',5),'inspire').reset,'short')
  assert.equal(resource(single('barbarian',19),'rage').max,6)
  assert.equal(resource(single('barbarian',19),'rage').reset,'long')
  assert.equal(resource(single('barbarian',20),'rage'),undefined)
  assert.equal(resource(single('druid',2),'wildShape').reset,'short')
  assert.equal(resource(single('monk',6),'ki').max,6)
  assert.equal(resource(career14({path:[...path('cleric',6),...path('paladin',3)]},stats),'channel').max,2)
  assert.equal(single('fighter',20).attacks,4)
  assert.equal(single('monk',17).martialDie,10)
  assert.equal(single('barbarian',16).rageDamage,4)
  assert.equal(single('rogue',11).sneak,6)
})

test('class choices keep distinct options and enforce style lists',()=>{
  const fighter=single('fighter',10,'champion',{style_fighter:'Стрельба',style_champion:'Стрельба'})
  assert.ok(fighter.styles.includes('Стрельба'))
  assert.equal(new Set(fighter.styles).size,2)
  const paladin=single('paladin',2)
  assert.ok(!paladin.choices.find(g=>g.key==='style_paladin').options.includes('Стрельба'))
  const maneuvers=single('fighter',7,'battle',{maneuver0:'Выпад',maneuver1:'Выпад'}).choices.filter(g=>g.key.startsWith('maneuver'))
  assert.equal(maneuvers.length,5)
  assert.ok(maneuvers[0].brief)
  assert.equal(maneuvers[1].value,'')
  assert.ok(!maneuvers[1].options.includes('Выпад'))
  assert.equal(single('sorcerer',17,'wild').choices.filter(g=>g.key.startsWith('meta')).length,4)
})
