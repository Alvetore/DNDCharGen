import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide as guide} from '../pf2-book.js'
import {findEntries} from '../book.js'
import {article} from '../views.js'
import {createPF,readPF,calculatePF} from '../pf2.js'
import {peoples,classes,backgrounds,versatileHeritages,abilities,spells,inventory} from '../pf2-play.js'
import {heritages,campaignFeats,deities,philosophies,partnerSources} from '../pf2-tables.js'
import {animals,forms,familiar} from '../pf2-companion-data.js'
import {specialties,specialization} from '../pf2-companions.js'
import {partnerForm} from '../pf2-companion-views.js'
import {sheet} from '../pf2-views.js'
import {skills} from '../pf2-data.js'
import {castingTime} from '../pf2-magic.js'
import {conditions} from '../pf2-reference.js'

const {byType,book}=guide
const card=k=>book.get('pf/'+k)
function sameKeys(type,ids,filter=()=>true){
  const actual=new Set(byType[type].filter(filter).map(e=>e.key.slice(3)))
  const expected=new Set(ids)
  assert.deepEqual([...actual].filter(k=>!expected.has(k)),[],guide.sections[type]+' · только справочник')
  assert.deepEqual([...expected].filter(k=>!actual.has(k)),[],guide.sections[type]+' · только конструктор')
}
function linked(a,b){
  assert.ok(a.related.includes(b.key),a.key+' → '+b.key)
  assert.ok(b.related.includes(a.key),b.key+' → '+a.key)
}
test('player reference covers the actual choices, including legacy IDs and separate campaign progression',()=>{
  sameKeys(4,Object.values(peoples).map(p=>p.ref))
  sameKeys(5,[...Object.keys(versatileHeritages),...Object.values(peoples).flatMap(p=>Object.keys(p.heritages))])
  sameKeys(6,Object.entries(backgrounds).map(([k,b])=>b.ref||'origin/'+k))
  sameKeys(7,Object.values(classes).map(c=>c.ref))
  for(const [k,[name,,parent]] of Object.entries(heritages)){
    assert.equal(card(k).name,name)
    if(parent)linked(card(k),card(peoples[parent].ref))
  }
  for(const [k,b] of Object.entries(backgrounds))assert.equal(card(b.ref||'origin/'+k).name,b.name)
  for(const p of Object.values(peoples))assert.equal(card(p.ref).name,p.name)
  const feats=[],paths=[]
  for(const [k,[name,level,group]] of Object.entries(abilities)){
    const row=card(k)
    assert.equal(row.name,name,k)
    assert.equal(row.level,level||'Особые',k)
    if(['Архетип','Посвящение'].includes(group))paths.push(k)
    else feats.push(k)
  }
  for(const [k,rule] of Object.entries(campaignFeats)){
    if(rule.progression)assert.ok(paths.includes(k),k)
    else feats.push(k)
  }
  sameKeys(8,feats)
  sameKeys(12,paths)
  sameKeys(10,[...Object.keys(inventory),'gear/none'])
  sameKeys(11,Object.keys(spells))
  for(const [k,s] of Object.entries(spells)){
    assert.equal(card(k).name,s.name,k)
    assert.equal(card(k).rank,s.rank,k)
    assert.equal(card(k).fields.Сотворение,castingTime(s),k)
  }
  sameKeys(14,Object.keys(familiar))
  for(const [k,name] of Object.entries(familiar))assert.equal(card(k).name,name)
  sameKeys(15,[...Object.keys(deities),...Object.keys(philosophies)],e=>e.pack==='deities')
  sameKeys(17,Object.keys(animals),e=>e.group==='Верный зверь')
  sameKeys(17,Object.values(forms).map(([id])=>id),e=>e.group==='Эйдолон')
})
test('all paths can be found by class, with a working link in both directions',()=>{
  for(const c of Object.values(classes)){
    const parent=card(c.ref)
    assert.equal(parent.name,c.name)
    const filtered=findEntries(9,'',{job:c.name},undefined,guide)
    for(const [,options] of c.paths)for(const [id,title] of options){
      const choice=card(id)
      assert.equal(choice.name,title,id)
      assert.ok(filtered.includes(choice),title)
      assert.ok(!choice.job.includes('Без класса'),title)
      linked(parent,choice)
    }
  }
})
test('all 18 player sections resolve locally, reference-only records have their own rules',()=>{
  assert.equal(guide.player.length,18)
  for(const type of guide.player)for(const e of byType[type]){
    assert.ok(e.brief&&e.name&&e.sourceBook&&e.related.length,e.key)
    for(const ref of e.related)assert.ok(book.has(ref),e.key+' → '+ref)
    if([1,8,9,12,14].includes(type))assert.ok(e.fields.Применение||e.fields.Активация,e.key)
  }
  sameKeys(2,conditions.map(([k])=>k))
  sameKeys(3,[...Object.keys(skills),'Знание'].map(name=>'skill/'+name))
  for(const skill of byType[3]){
    assert.ok(skill.skillActions.length,skill.name)
    for(const ref of skill.skillActions)linked(skill,book.get(ref))
  }
  for(const rule of byType[0])for(const ref of rule.related)linked(rule,book.get(ref))
  for(const e of byType[13]){
    assert.ok(e.fields.Сотворение&&e.fields['Основная проверка'],e.key)
    assert.ok(e.related.includes('pf/ritual-guide'))
  }
  for(const e of byType[15])if(e.pack==='boons-and-curses'){
    const [owner]=e.linkedFields.Покровитель
    assert.equal(book.get(owner).pack,'deities')
    assert.ok(e.related.includes(owner))
  }
  for(const e of byType[16])for(const field of ['Экипаж','Скорость','Управление','КБ','ПЗ'])assert.ok(e.fields[field]!=null,e.key)
})
test('authored articles retain action costs, acquisition requirements, frequencies and multi-mode targets',()=>{
  for(const [id,cost] of Object.entries({sudden:'◆◆',quick:'◆',reactive:'Реакция',block:'Реакция',hunt:'◆',talent6469:'10 мин.',substitution:'10 мин.'})){
    assert.equal(card(id).fields.Применение,cost)
  }
  for(const id of ['hands','prodigy','stormBorn','overture','linger'])assert.ok(card(id).fields.Требования,id)
  for(const id of ['talent6469','talent6494'])assert.equal(card(id).fields.Частота,'1 / день')
  assert.equal(byType[11].filter(e=>e.fields.Цель).length,933)
  assert.equal(card('arc').fields.Цель,'1 или 2 существа')
  for(const id of ['heal','harm','spell1979']){
    const target=card(id).fields.Цель
    assert.match(target,/◆◆◆.*эманации 30 фт/)
    assert.ok(article(card(id).key).includes(target))
  }
  assert.match(card('barrage').fields.Цель,/на снаряд/)
  assert.match(card('spell1574').fields.Цель,/каждое действие/)
  assert.equal(card('spell1768').fields.Длительность,'Поддержание до 4 раундов')
  for(const [k,a] of [['hunt','db/JYi4MnsdFu618hPm'],['reactive','db/KAVf7AmRnbCAHrkT'],['bond','db/v82XtjAVN4ffgVVR']])linked(card(k),card(a))
})
test('companion maneuvers include use limits on both the action and the species profile',()=>{
  const limited=byType[17].filter(e=>e.fields.Частота)
  assert.equal(limited.length,10)
  for(const action of limited){
    const profiles=action.related.map(k=>book.get(k)).filter(e=>e.group==='Верный зверь')
    assert.ok(profiles.length,action.name)
    for(const e of profiles)assert.ok(e.full.includes(action.fields.Частота),e.name)
  }
  assert.equal(card('ac/Mtc8ep0VRdbTNSL5').fields.Частота,'1 / день')
  assert.equal(card('ac/9LixJ9aVSglXqFxO').fields.Частота,'1 / минуту')
  assert.ok(card('ac/EFIHKMpb0EobvM5S').related.includes('pf/restrained'))
  for(const e of byType[17].filter(e=>e.fields.Требования)){
    assert.ok(e.related.some(k=>[8,12].includes(book.get(k).type)),e.name)
  }
  assert.equal(byType[17].filter(e=>e.fields.Требования).length,4)
})
test('the six companion choices share their guide names, old search aliases and sheet links',()=>{
  const common=card(specialization)
  assert.equal(Object.keys(specialties).length,6)
  for(const k of partnerSources.specialized)linked(card(k),common)
  const aliases={ambush:'Засадник',racer:'Скакун',wrecker:'Разрушитель'}
  for(const [id,ref] of Object.entries(specialties)){
    const e=card(ref)
    linked(common,e)
    for(const q of [e.en,e.name,aliases[id]].filter(Boolean))assert.ok(findEntries(17,q,{},undefined,guide).includes(e),q)
    const h=readPF({...createPF(),level:16,partners:{animal:{name:'Искра',stage:4,model:'ac/eBgMfYf0PVbsGOYp',specialties:[id]}}})
    const d=calculatePF(h),form=partnerForm(h,d,'animal')
    assert.deepEqual(h.partners.animal.specialties,[id])
    assert.ok(form.includes(e.brief))
    assert.equal(form.includes('id="pfRaceSpeed" hidden'),id!=='racer')
    for(const html of [form,sheet(h,d,false),sheet(h,d,true)]){
      assert.ok(html.includes('data-value="'+e.key+'"'),id)
      assert.ok(html.includes(e.name),id)
    }
  }
  const dare=card(specialties.dare)
  assert.equal(dare.license,'OGL')
  assert.equal(dare.publication,'PF2e Animal Companions')
  assert.ok(dare.related.includes('pf/undetected')&&!dare.related.includes('pf/unnoticed'))
})
