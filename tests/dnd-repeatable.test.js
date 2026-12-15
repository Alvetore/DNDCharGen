import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {backgrounds,classes,feats,spells} from '../catalog.js'
import {species} from '../species.js'
import {calculate,createHero,readHero,repeatableInvocations,rest} from '../rules.js'
import {toLss,importFile} from '../lss.js'
import {editor,sheet} from '../views.js'

const make=(id,changes={})=>({...createHero(),job:classes.findIndex(c=>c.id===id),bg:11,...changes})
const human=species.findIndex(r=>r.id==='human')
const adept='Стихийный адепт',mastery='Дар мастерства школы магии'
const blast='Мучительный взрыв',spear='Мистическое копьё',repel='Отталкивающий заряд'
const bolt='Мистический заряд',spray='Ядовитые брызги',toll='Погребальный звон'
const ids=(...names)=>names.map(name=>spells.find(s=>!s.level&&s.name===name).id)
// Wizard 15, Sorcerer 4, Wizard 16: two separate feat slots at character levels 19 and 20.
const path=[...Array(14).fill('wizard'),...Array(4).fill('sorcerer')]

test('repeatable feats and invocations match the offline book, including epic boons',()=>{
  const repeatable=e=>/повторяемость|более одного раза/i.test(e.full)
  const entries=[...book.values()]
  assert.deepEqual(repeatableInvocations,new Set(entries.filter(e=>e.key.startsWith('class/warlock/invocations@')&&repeatable(e)).map(e=>e.name)))
  for(const f of feats.filter(f=>['origin','general','epic_boon'].includes(f.kind))){
    const level=f.kind==='epic_boon'?19:4
    const d=calculate(make('wizard',{path,level:level===4?8:20,bg:f.name==='Неистово атакующий'?0:11,choices:{['feat'+level]:f.name}}))
    assert.equal(d.advances.at(-2).feat,f)
    assert.equal(d.advances.at(-1).options.includes(f),repeatable(book.get('feats/'+f.id)),f.name)
  }
})
test('human and background can both grant Skilled, Magic Initiate stops at three different lists',()=>{
  const h=make('wizard',{race:human,bg:backgrounds.findIndex(b=>b.feat==='Одарённый'),origin:'Одарённый'})
  const d=calculate(h)
  assert.deepEqual(d.traits,['Одарённый','Одарённый'])
  const trained=d.prof.groups.filter(g=>g.key.startsWith('skilled'))
  assert.equal(new Set(trained.map(g=>g.value)).size,6)
  assert.match(editor(h,d,{step:0,filter:0}),/value="Одарённый" selected/)
  const file=toLss(h)
  delete file.forge24
  assert.equal(importFile(JSON.stringify(file)).hero.origin,'Одарённый')
  const initiate='Посвящённый в магию'
  const mage=calculate(make('wizard',{race:human,bg:9,origin:initiate,level:8,choices:{feat4:initiate,feat8:initiate}}))
  const lists=mage.magic.sources.filter(s=>s.key.startsWith('init')).map(s=>s.label.split(' · ').at(-1))
  assert.deepEqual(new Set(lists),new Set(['Жрец','Друид','Волшебник']))
  assert.ok(!mage.advances[1].options.some(f=>f.name===initiate))
})
test('each Elemental Adept has a distinct type, retains its ability increase and stops at five',()=>{
  const h=make('fighter',{level:20,subclass:1,choices:{feat4:adept,variant4:'Огонь',feat6:adept,variant6:'Холод',stat40:4,stat60:3}})
  const d=calculate(h)
  assert.deepEqual(d.advances.slice(0,2).map(a=>a.changes[0].value),[4,3])
  assert.ok(!d.advances[0].variant.options.includes('Холод'))
  assert.ok(!d.advances[1].variant.options.includes('Огонь'))
  assert.match(editor(h,d,{step:3}),/choices.variant4.*choices.variant6/s)
  for(const data of [h,toLss(h)]){
    const {hero}=importFile(JSON.stringify(data))
    const restored=calculate(hero)
    assert.deepEqual(restored.traitLabels,d.traitLabels)
    assert.match(sheet(hero,restored,true),/Стихийный адепт \(Огонь\).*Стихийный адепт \(Холод\)/s)
  }
  h.choices.variant6='Огонь'
  assert.equal(calculate(h).advances[1].variant.value,'')
  const elements=['Кислота','Огонь','Электричество','Звук','Холод']
  for(const [i,a] of d.advances.slice(0,5).entries()){
    h.choices['feat'+a.level]=adept
    h.choices['variant'+a.level]=elements[i]
  }
  const full=calculate(readHero(h))
  assert.deepEqual(full.advances.slice(0,5).map(a=>a.variant.value),elements)
  assert.ok(!full.advances[5].options.some(f=>f.name===adept))
  assert.ok(calculate(make('fighter',{level:4})).advances[0].blocked.has(adept))
})
test('school mastery grants an independent formula and long-rest arcanum per school',()=>{
  const h=make('wizard',{level:20,path,choices:{feat19:mastery,variant19:'Призыв',feat20:mastery,variant20:'Воплощение'}})
  const d=calculate(h)
  assert.ok(!d.advances.at(-2).variant.options.includes('Воплощение'))
  for(const level of [19,20]){
    const key='featMagic'+level,school=h.choices['variant'+level]
    const [formula,arcanum]=d.magic.sources.find(s=>s.key===key).groups
    assert.ok(formula.pool.length&&formula.pool.every(s=>s.level===1&&s.school===school&&s.classes.some(c=>['Волшебник','Чародей'].includes(c))))
    assert.ok(arcanum.pool.length&&arcanum.pool.every(s=>s.level>=1&&s.level<=7&&s.school===school))
    assert.ok(d.resources.some(r=>r.key===arcanum.key&&r.max===1&&r.reset==='long'))
    assert.ok(!d.resources.some(r=>r.key===formula.key))
  }
  h.spent.featMagic19Arcanum=1
  const copy=readHero(h)
  const uses=()=>calculate(copy).resources.filter(r=>r.key.endsWith('Arcanum')).map(r=>r.left)
  assert.deepEqual(uses(),[0,1])
  rest(copy,calculate(copy),true)
  assert.deepEqual(uses(),[1,1])
  h.choices.variant20='Призыв'
  assert.equal(calculate(h).advances.at(-1).variant.value,'')
  assert.ok(!calculate(h).magic.sources.some(s=>s.key==='featMagic20'))
  const cleric=make('cleric',{level:19,choices:{feat19:mastery,variant19:'Иллюзия'}})
  const source=calculate(cleric).magic.sources.find(s=>s.key==='featMagic19')
  assert.ok(source.notice)
  assert.deepEqual(source.groups.map(g=>g.key),['featMagic19Arcanum'])
})
test('warlock repeats use different known cantrips per invocation and stack across invocations',()=>{
  const h=make('warlock',{level:9,picks:{cantrip:ids(bolt,spray,toll)}})
  for(const [i,name] of [blast,blast,spear,spear,repel,repel].entries()){
    h.choices['warlock'+i]=name
    h.choices['warlock'+i+'Cantrip']=i%2?spray:bolt
  }
  const d=calculate(h)
  assert.deepEqual(d.warnings,[])
  assert.equal(d.special.choices.filter(g=>g.cantrip?.value).length,6)
  assert.ok(!d.special.choices[0].cantrip.options.includes(spray))
  assert.ok(d.special.choices[2].cantrip.options.includes(toll))
  assert.ok(!d.special.choices[4].cantrip.options.includes(toll))
  const attack=d.cantrips.find(a=>a.name===bolt)
  assert.equal(attack.damage,'1к10+'+d.mods[5])
  assert.match(attack.notes,/390 фт.*оттолкнуть/)
  assert.match(sheet(h,d,true),/Мистический заряд.*390 фт\./s)
  assert.match(editor(h,d,{step:1}),/choices.warlock5Cantrip/)
  const file=toLss(h)
  assert.match(file.data,/Мучительный взрыв — Мистический заряд/)
  delete file.forge24
  const {hero}=importFile(JSON.stringify(file))
  assert.deepEqual(calculate(hero).special.choices.slice(0,6).map(g=>g.cantrip.value),[bolt,spray,bolt,spray,bolt,spray])
  h.choices.warlock1Cantrip=bolt
  const invalid=calculate(readHero(h))
  assert.equal(invalid.special.choices[1].cantrip.value,'')
  assert.equal(invalid.cantrips.find(s=>s.name===spray).damage,'2к12')
})
test('multiclass invocation targets use warlock level, class, attack and range, including the tome',()=>{
  const h=make('wizard',{level:8,path:['warlock','warlock','warlock'],choices:{
    warlock_warlock0:'Договор гримуара',warlock_warlock1:spear,warlock_warlock1Cantrip:'Огненный снаряд',
    warlock_warlock2:repel,warlock_warlock2Cantrip:'Леденящее прикосновение'},
    picks:{cantrip:ids('Луч холода'),warlock_cantrip:ids('Леденящее прикосновение',toll),warlock_tome:ids('Огненный снаряд','Фокусы','Свет')}})
  const d=calculate(h),[,reach,push]=d.jobs[1].special.choices
  assert.deepEqual(reach.cantrip.options,[toll,'Огненный снаряд'])
  assert.deepEqual(push.cantrip.options,['Леденящее прикосновение','Огненный снаряд'])
  assert.match(d.cantrips.find(s=>s.name==='Огненный снаряд').notes,/210 фт\./)
  h.choices.warlock_warlock0='Договор цепи'
  const changed=calculate(h)
  assert.equal(changed.jobs[1].special.choices[1].cantrip.value,'')
  assert.ok(changed.warnings.some(w=>w.includes(spear)))
})
