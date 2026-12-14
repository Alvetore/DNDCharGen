import test from 'node:test'
import assert from 'node:assert/strict'
import {book,findEntries,ALL} from '../book.js'
import {calculate,createHero,readHero,skills,skillLabel} from '../rules.js'
import {skillKey} from '../dnd-skills.js'
import {article,editor,sheet} from '../views.js'
import {pfGuide} from '../pf2-book.js'
import {calculatePF,createPF,editPF,readPF} from '../pf2.js'
import {loreChoice} from '../pf2-training.js'
import * as pfView from '../pf2-views.js'

const guide=(key,d)=>article(key,false,false,undefined,false,false,d)
test('D&D 2024 skill cards share keys, display names and passive scores with the LSS sheet',()=>{
  const h=createHero(),d=calculate(h)
  const builder=editor(h,d,{step:4}),html=sheet(h,d)
  const cards=findEntries(10,'',{group:'Навыки'})
  assert.equal(cards.length,18)
  for(const s of skills){
    const key=skillKey(s),e=book.get(key)
    assert.equal(e.name,skillLabel(s))
    for(const term of [e.name,s,e.en])assert.equal(findEntries(10,term,{group:'Навыки'})[0]?.key,key)
    for(const body of [html,builder]){
      assert.ok(body.includes('data-value="'+key+'"'))
      assert.ok(body.includes('data-action="skill" data-value="'+s+'"'))
    }
    assert.ok(book.get(e.source).related.includes(e.key))
    assert.ok(guide(key,d).includes('skillSummary'))
    assert.ok(!article(key).includes('skillSummary'))
  }
  assert.ok(guide('skill/investigation',d).includes('Пассивно '+d.passive[2]))
  assert.ok(!sheet(h,d,true).includes('data-value="skill/investigation"'))
  h.refs=['skill/investigation']
  assert.deepEqual(readHero(JSON.parse(JSON.stringify(h))).refs,h.refs)
})

test('all PF2e skills have action shortcuts with real targets, times and reverse links',()=>{
  const actions=pfGuide.byType[1].filter(e=>e.time)
  assert.equal(actions.length,57)
  assert.equal(actions.filter(e=>e.shortText).length,47)
  assert.ok(pfGuide.byType[1].filter(e=>e.group==='Навыки').every(e=>e.time))
  for(const skill of pfGuide.byType[3]){
    const html=article(skill.key)
    assert.ok(skill.skillActions.length>0,skill.name)
    assert.equal(skill.skillActions.length,new Set(skill.skillActions).size)
    for(const k of skill.skillActions){
      const action=pfGuide.book.get(k)
      assert.ok(action.related.includes(skill.key))
      assert.ok(action.skillNames.includes(skill.name))
      assert.ok(action.target&&action.time!=='Пассивное'&&action.brief&&action.full)
      assert.equal(html.split('data-value="'+k+'"').length,2)
    }
  }
  const actionList=(skillNames,training)=>findEntries(1,'',{skillNames,training},new Set(),pfGuide)
  assert.deepEqual(actionList('Воровство','Требуется обучение').map(e=>e.packName).sort(),['Disable a Device','Pick a Lock'])
  assert.deepEqual(actionList('Воровство','Можно без обучения').map(e=>e.packName).sort(),['Palm an Object','Steal'])
  assert.equal(actionList('Медицина','Требуется обучение').length,3)
  assert.ok(actionList('Мистицизм','Требуется обучение').some(e=>e.packName==='Learn a Spell'))
  assert.ok(actionList('Акробатика','Нужна черта').some(e=>e.packName==='Plummeting Roll'))
  assert.ok(findEntries(ALL,'Отключение устройства',{},new Set(),pfGuide)[0].full.includes('критический успех'))
})

test('PF2e skill cards reflect current training without blocking other actions',()=>{
  const h=createPF()
  const key='pf/skill/Воровство',d=calculatePF(h)
  const untrained=guide(key,d)
  assert.match(untrained,/Без обучения/)
  assert.match(untrained,/needsTraining/)
  assert.match(untrained,/Отключение устройства/)
  assert.doesNotMatch(article(key),/skillSummary|needsTraining/)
  editPF(h,'trained.0','Воровство')
  const trained=guide(key,calculatePF(h))
  assert.match(trained,/Обучен/)
  assert.doesNotMatch(trained,/needsTraining/)
  assert.match(guide('pf/db/cYdz2grcOcRt4jk6',calculatePF(h)),/Воровство.*СЛ устройства/s)
})

test('custom Lore costs a training slot, can advance and round trips without granting a second skill',()=>{
  const h=createPF(),count=h.trained.length
  editPF(h,'level',5)
  const key=loreChoice('  Знание ·  Гербы   Абсалома  ')
  assert.equal(key,'Знание · Гербы Абсалома')
  editPF(h,'trained.0',key)
  editPF(h,'increases.3',key)
  const d=calculatePF(h),t=d.checks.find(c=>c.key===key)
  assert.equal(h.trained.length,count)
  assert.equal(t.rank,2)
  assert.equal(t.attr,3)
  assert.equal(t.bonus,9+d.mods[3])
  assert.ok(pfView.editor(h,d,{step:4}).includes('Своё Знание'))
  assert.ok(pfView.sheet(h,d,true).includes(key))
  assert.ok(guide('pf/skill/Знание',d).includes(key))
  assert.deepEqual(readPF(JSON.parse(JSON.stringify(h))),h)
  const imported=readPF({...h,trained:[key,'Знание · гербы абсалома','Знание · <script>','Знание · Военное дело']})
  assert.equal(imported.trained.length,count)
  assert.deepEqual(imported.trained.filter(s=>s.startsWith('Знание · ')),[key])
  assert.equal(calculatePF(imported).checks.filter(t=>t.key==='Знание · Военное дело').length,1)
  for(const bad of ['','  ','Знание · ','<img src=x>',null, 'А'.repeat(71)])assert.equal(loreChoice(bad),'')
  editPF(h,'trained.0','Медицина')
  assert.ok(!calculatePF(h).checks.some(c=>c.key===key))
  assert.ok(!h.increases[3])
})
