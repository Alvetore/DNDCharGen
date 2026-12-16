import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,backgrounds,spells,equipment} from '../catalog.js'
import {species} from '../species.js'
import {createHero,readHero,calculate,points,rest,standard,rollStat,terrains} from '../rules.js'
import {editor,summary,sheet,referenceRows,library} from '../views.js'
import {findEntries} from '../book.js'

function hero(job,overrides={}){
  return {...createHero(),job:classes.findIndex(c=>c.id===job),bg:11,race:3,...overrides}
}
const derived=(job,overrides)=>calculate(hero(job,overrides))

test('all classes, levels and subclasses have consistent progression and spell choices',()=>{
  for(const c of classes){
    assert.equal(c.levels.length,20)
    assert.equal(c.saves.length,2)
    for(const [subclass,sub] of c.sub.entries()){
      for(const [,id] of sub.gifts) assert.ok(spells.some(s=>s.id===id),id)
      for(let level=1;level<=20;level++){
        const d=derived(c.id,{level,subclass})
        assert.equal(d.pb,2+Math.floor((level-1)/4))
        assert.ok(d.hp>=level&&d.ac>0&&d.speed>0)
        assert.deepEqual(d.sub,level>=3?sub:null)
        assert.ok(d.features.every(([l])=>l<=level))
        assert.ok(d.scores.every(n=>n>=8&&n<=25))
        for(const group of d.magic.groups){
          assert.equal(group.selected.length,group.target,c.name+' '+level+' '+group.label)
          assert.equal(new Set(group.selected).size,group.target)
          assert.ok(group.book?group.max===group.pool.length:group.max===group.target)
          assert.ok(group.selected.every(s=>group.pool.includes(s)))
        }
      }
    }
  }
})

test('background bonuses and unique proficiencies for each species and background',()=>{
  for(const [race,r] of species.entries())for(const [bg,b] of backgrounds.entries()){
    const h=hero('ranger',{race,bg})
    const d=calculate(h)
    assert.equal(d.bonus.reduce((x,y)=>x+y),3)
    assert.ok(b.stats.includes(h.plus2)&&b.stats.includes(h.plus1)&&h.plus1!==h.plus2)
    for(const list of [d.prof.trained,d.prof.known,d.prof.toolList,d.prof.mastery]){
      assert.equal(new Set(list).size,list.length,r.name+' '+b.name)
    }
    assert.ok(b.skills.every(s=>d.prof.trained.includes(s)))
    h.scheme='triple'
    assert.equal(calculate(h).bonus.filter(n=>n===1).length,3)
  }
})

test('elf lineage, background spells and ranger are separate sources',()=>{
  const h=createHero(),d=calculate(h)
  assert.deepEqual(d.scores,[12,17,13,10,15,8])
  assert.deepEqual([d.ac,d.hp,d.gold,d.speed],[15,11,10,30])
  assert.equal(d.magic.sources.length,3)
  assert.deepEqual(d.magic.slots,[2])
  assert.equal(d.magic.sources[0].fixed[0].free,2)
  assert.equal(d.magic.sources[1].groups[0].selected[0].name,'Фокусы')
  assert.equal(d.magic.sources[2].groups[1].selected[0].level,1)
  h.level=5;h.line=1
  assert.equal(calculate(h).speed,35)
  assert.equal(calculate(h).magic.sources[1].fixed.length,3)
  h.line=2
  assert.equal(calculate(h).dark,120)
  assert.equal(calculate(h).speed,30)
})

test('armor, unarmored defense, hp and proficiency thresholds',()=>{
  const manual={mode:'manual',scores:[15,14,14,10,12,8],plus2:0,plus1:2}
  const monk=derived('monk',{...manual,level:6})
  assert.equal(monk.scores[1],16) // +2 Dex at level 4
  assert.deepEqual([monk.ac,monk.hp,monk.speed],[14,45,45])
  const bare=derived('barbarian',{...manual,shield:'yes'})
  assert.equal(bare.ac,16)
  const fighter=derived('fighter',{...manual,style:'Оборона',shield:'yes',level:5,race:2})
  assert.equal(fighter.ac,19)
  assert.equal(fighter.hp,49)
  assert.equal(fighter.prof.mastery.length,4)
  assert.equal(fighter.saves[0],fighter.mods[0]+3)
  const feat=derived('rogue',{level:4,choices:{feat4:'Крепкий'}})
  assert.equal(feat.hp,8+3*5+4*(feat.mods[2]+2))
  assert.equal(derived('rogue',{level:6}).prof.expert.length,4)
})

test('class options, divine orders, pact magic and subclass magic',()=>{
  assert.equal(derived('sorcerer',{level:10}).special.choices.length,4)
  assert.equal(derived('fighter',{level:15}).special.choices.length,9)
  assert.deepEqual(derived('fighter',{level:7,subclass:1}).magic.slots,[4,2])
  const warlock=derived('warlock',{level:17,choices:{warlock0:'Договор гримуара'}})
  assert.deepEqual(warlock.magic.slots,[0,0,0,0,4])
  assert.equal(warlock.magic.groups.filter(g=>g.key.startsWith('arcanum')).length,4)
  assert.equal(warlock.magic.groups.find(g=>g.key==='ritual').selected.length,2)
  for(const terrain of terrains) assert.equal(derived('druid',{level:9,subclass:1,choices:{terrain}}).magic.sources[0].fixed.length,7)
  const a=derived('cleric'),b=derived('cleric',{order:1})
  assert.equal(a.magic.groups[0].max+1,b.magic.groups[0].max)
  assert.equal(a.skillBonus['Религия']+b.mods[4],b.skillBonus['Религия'])
})

test('costs, bounded rolls, shop, exhaustion and rest',()=>{
  assert.equal(points(standard),27)
  for(let i=0;i<100;i++){const value=rollStat();assert.ok(value>=3&&value<=18)}
  const bow=equipment.findIndex(x=>x.name==='Длинный лук')
  const h=hero('fighter',{level:5,cart:[bow],gear:2,goldBg:true,resources:[{name:'Тест',short:true,max:2}],damage:5,temp:3})
  const d=calculate(h)
  assert.equal(d.gold,155)
  for(const r of d.resources)h.spent[r.key]=r.max
  rest(h,calculate(h),false)
  const after=calculate(h)
  assert.equal(after.resources.find(x=>x.name==='Второе дыхание').left,1)
  assert.equal(after.resources.find(x=>x.name==='Тест').left,2)
  assert.equal(h.damage,5)
  rest(h,after,true)
  assert.equal(h.damage+h.temp,0)
  assert.ok(calculate(h).resources.every(r=>r.left===r.max))
})

test('JSON import round trip, validation, and escaping',()=>{
  const h=hero('wizard',{level:5,name:'<img onerror=alert(1)>',notes:'</textarea><script>alert()</script>',resources:[{name:'<svg onload=alert()>',short:true,max:2}]})
  const d=calculate(h)
  assert.deepEqual(readHero(JSON.parse(JSON.stringify(h))),h)
  for(const bad of [{job:42},{race:-1},{bg:'3'},{level:21},{scores:null},{portrait:'javascript:alert()'}]) assert.throws(()=>readHero({...h,...bad}))
  const pages=Array.from({length:9},(_,step)=>editor(h,d,{step,filter:0,query:'',queryFilter:''}))
  for(const html of [...pages,summary(h,d,0),sheet(h,d,true),library([['test',h]],'test')]) assert.doesNotMatch(html,/<script>|<img onerror|<svg onload|NaN|undefined/)
  assert.match(referenceRows(findEntries(0,'Fireball'),new Set()),/Огненный шар/)
  assert.doesNotMatch(referenceRows(findEntries(0,'<img onerror=alert(1)>'),new Set()),/<img/)
})
