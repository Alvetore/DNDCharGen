import test from 'node:test'
import assert from 'node:assert/strict'
import '../pf2-book.js'
import {createPF,editPF,calculatePF,readPF} from '../pf2.js'
import {advancement} from '../pf2-advance.js'
import {advancePicker,editor} from '../pf2-views.js'
import {abilities,archetypeRules,featRules} from '../pf2-tables.js'

function hero(job='fighter',level=12){
  const h=createPF()
  editPF(h,'profession',job)
  editPF(h,'level',level)
  return h
}
function rows(h,id,explain=true){
  const d=calculatePF(h)
  return advancement(h,d.c,d.learned,d.folk,id,explain)
}
function reason(h,id,k){
  return rows(h,id).find(x=>x.k===k).reason
}
const roundTrip=h=>assert.deepEqual(readPF(JSON.parse(JSON.stringify(h))),h)

test('PF2e: the chooser, import and saved choices use the same OR and AND prerequisites',()=>{
  const h=hero()
  assert.match(reason(h,'generalFeat3','talent5229'),/Мистицизм.*или.*Религия/)
  editPF(h,'trained.2','Природа')
  assert.equal(reason(h,'generalFeat3','talent5229'),'')
  editPF(h,'picks.generalFeat3','talent5229')
  assert.equal(h.picks.generalFeat3,'talent5229')
  editPF(h,'trained.2','Воровство')
  assert.equal(h.picks.generalFeat3,undefined)
  assert.equal(h.pendingFeats.generalFeat3,'talent5229')
  assert.match(editor(h,calculatePF(h),{step:5}),/Снято · .*Обмануть магический предмет/)
  roundTrip(h)
  editPF(h,'picks.generalFeat3','')
  assert.deepEqual(h.pendingFeats,{})
  editPF(h,'increases.3','Акробатика')
  assert.match(reason(h,'skillFeat8','talent6513'),/Воровство · Эксперт/)
  editPF(h,'increases.5','Воровство')
  const id='skillFeat8'
  assert.equal(reason(h,id,'talent6513'),'')
  assert.deepEqual(rows(h,id,false),rows(h,id).filter(t=>!t.reason).map(t=>t.k))
  assert.match(reason(h,'skillFeat6','talent6513'),/с 7 ур/)
  const bad=readPF({...h,picks:{skillFeat6:'talent6513',classFeat4:'constructor'},study:{skillFeat6_focus:'not a skill'}})
  assert.deepEqual(bad.picks,{})
  assert.deepEqual(bad.study,{})
  roundTrip(bad)
})

test('PF2e: later Intelligence, new trained skills, skill ranks and class proficiency do not leak backwards',()=>{
  const h=hero()
  editPF(h,'advances.5.3',3)
  editPF(h,'trained.4','Религия')
  assert.match(reason(h,'generalFeat3','talent5214'),/Интеллект \+1/)
  assert.match(reason(h,'skillFeat4','talent5229'),/Религия/)
  assert.ok(!calculatePF(h).learned.slots.secondSkill.options.includes('Уверенность · Религия'))
  assert.equal(reason(h,'skillFeat6','talent5229'),'')
  editPF(h,'picks.skillFeat6','talent5214')
  editPF(h,'study.skillFeat6_focus','Мистицизм')
  editPF(h,'increases.7','Мистицизм')
  assert.equal(calculatePF(h).advanced.ranks.Мистицизм,2)
  editPF(h,'increases.9','Мистицизм')
  editPF(h,'picks.generalFeat7','talent5205')
  assert.match(reason(h,'skillFeat8','talent5197'),/Мастер/)
  assert.equal(reason(h,'skillFeat10','talent5197'),'')
  editPF(h,'picks.generalFeat7','')
  assert.match(reason(h,'skillFeat10','talent5197'),/Распознать заклинание/)
  roundTrip(h)
  const mage=hero('wizard')
  assert.match(reason(mage,'generalFeat3','talent6510'),/Внимание · Эксперт/)
  assert.equal(reason(mage,'generalFeat11','talent6510'),'')
  editPF(mage,'picks.generalFeat3','talent5130')
  editPF(mage,'acumen','Внимание')
  assert.equal(reason(mage,'generalFeat7','talent6510'),'')
})

test('PF2e: additional lore scales from early and later slots, rejects duplicates and persists on the sheet',()=>{
  const h=hero('fighter',3)
  editPF(h,'secondSkill','Дополнительное знание')
  editPF(h,'secondFocus','Этикет')
  editPF(h,'picks.generalFeat3','talent5114')
  const choose=v=>editPF(h,'study.generalFeat3_focus',v)
  for(const name of ['  этикет ','<b>Нежить</b>','а'.repeat(71),12]){
    choose(name)
    assert.equal(h.study.generalFeat3_focus,undefined)
  }
  choose('  Речные   пути ')
  const area='Знание · Речные пути'
  assert.equal(h.study.generalFeat3_focus,area)
  for(const [level,rank] of [[3,2],[6,2],[7,3],[15,4]]){
    editPF(h,'level',level)
    const d=calculatePF(h)
    for(const key of [area,'Знание · Этикет'])assert.equal(d.checks.find(t=>t.key===key).rank,rank)
    assert.equal(d.advanced.steps[0].choices.includes(area),false)
    roundTrip(h)
  }
  editPF(h,'picks.generalFeat3','tough')
  assert.equal(h.study.generalFeat3_focus,undefined)
  assert.ok(!calculatePF(h).checks.some(t=>t.key===area))
})

test('PF2e: Assurance can be repeated for distinct skills and Automatic Knowledge checks the same skill',()=>{
  const h=hero()
  editPF(h,'increases.3','Медицина')
  editPF(h,'secondSkill','Уверенность · Акробатика')
  assert.match(reason(h,'skillFeat4','talent5122'),/в одном навыке/)
  editPF(h,'picks.generalFeat3','assurance')
  const study=calculatePF(h).advanced.training.find(t=>t.slot==='generalFeat3')
  assert.ok(!study.list.includes('Акробатика'))
  editPF(h,'study.generalFeat3_focus','Медицина')
  editPF(h,'picks.skillFeat4','talent5122')
  assert.equal(h.study.skillFeat4_focus,'Медицина')
  const d=calculatePF(h)
  assert.equal(d.checks.find(t=>t.key==='Медицина').assurance,26)
  assert.ok(d.features.some(x=>x[0]==='Уверенность · Медицина'))
  assert.match(editor(h,d,{step:8}),/Уверенность · 26/)
  roundTrip(h)
  editPF(h,'picks.generalFeat3','')
  assert.equal(h.picks.skillFeat4,undefined)
  assert.equal(h.study.skillFeat4_focus,undefined)
})

test('PF2e: creation-only ancestry feats, granted feats and additional paths',()=>{
  const h=hero()
  editPF(h,'heritage','dromaar')
  assert.match(reason(h,'ancestryFeat5','feat963'),/Только при создании/)
  assert.equal(reason(h,'classFeat8','db/pRqcm5P2ZFihSpVI'),'')
  const bard=hero('bard')
  editPF(bard,'paths.bard-muse','db/4ripp6EfdVpS0d60')
  assert.ok(!calculatePF(bard).initial.second.includes('overture'))
  assert.match(reason(bard,'classFeat4','overture'),/Муза маэстро/)
  editPF(bard,'secondFeat','db/a898miJnjgD93ZsX')
  editPF(bard,'study.classFeat2_path','maestro')
  assert.ok(calculatePF(bard).c.maestro)
  assert.equal(reason(bard,'classFeat4','overture'),'')
  assert.ok(calculatePF(bard).features.some(t=>t[2]==='linger'))
  editPF(bard,'picks.classFeat4','overture')
  roundTrip(bard)
  editPF(bard,'secondFeat','wellVersed')
  assert.ok(!calculatePF(bard).c.maestro)
  assert.deepEqual(bard.study,{})
  assert.equal(bard.picks.classFeat4,undefined)
  const druid=hero('druid')
  editPF(druid,'paths.druid-order','db/FuUXyv2yBs7zRgqT')
  editPF(druid,'picks.classFeat4','db/9onf3uGvZRnNLPR6')
  editPF(druid,'study.classFeat4_path','stormOrder')
  assert.ok(calculatePF(druid).features.some(t=>t[2]==='stormBorn'))
  roundTrip(druid)
})

test('PF2e: shared archetype feats work with either dedication, without unlocking unrelated archetypes',()=>{
  const feat='db/0IVnIC6gQUdQyM8b'
  assert.equal(archetypeRules[feat].paths.length,2)
  for(const path of archetypeRules[feat].paths){
    const h=hero()
    assert.ok(!rows(h,'classFeat4',false).includes(feat))
    editPF(h,'picks.classFeat2',path)
    editPF(h,'picks.classFeat4',feat)
    assert.equal(h.picks.classFeat4,feat)
    roundTrip(h)
  }
})

test('PF2e: picker exposes manual conditions and never renders a select action for a blocked feat',()=>{
  const h=hero()
  const html=advancePicker(h,calculatePF(h),'generalFeat3')
  assert.match(html,/data-advance-filter/)
  assert.match(html,/data-state="review"/)
  assert.match(html,/data-advance="talent5229" data-state="blocked" hidden/)
  assert.doesNotMatch(html,/data-value="generalFeat3.talent5229"/)
  assert.match(html,/data-value="generalFeat3.tough"/)
  assert.doesNotMatch(html,/undefined|NaN/)
  for(const [key,rule] of Object.entries(featRules)){
    assert.ok(abilities[key])
    for(const group of rule.groups||[])for(const [type,ref] of group){
      if(type==='feat')assert.ok(abilities[ref]&&ref!==key)
    }
  }
})
