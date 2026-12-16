import test from 'node:test'
import assert from 'node:assert/strict'
import {createPF,editPF,calculatePF,readPF} from '../pf2.js'
import {classes,traditions} from '../pf2-play.js'
import {pfGuide} from '../pf2-book.js'
import {findEntries} from '../book.js'
import {editor,sheet} from '../pf2-views.js'
import {configurePartner,partnerInfo} from '../pf2-companions.js'

function hero(job,path){
  const h=createPF()
  editPF(h,'profession',job)
  if(path)specialize(h,path)
  return h
}
function specialize(h,path){
  const [tag,options]=classes[h.profession].paths[0]
  editPF(h,'paths.'+tag,options.find(o=>o[2]===path)[0])
}
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))

// Initial Proficiencies from the linked Archives of Nethys class pages.
// ID, HP, additional skills, key attribute indices, Perception/Fortitude/Reflex/Will.
const initial={
  alchemist:[56,8,3,[3],[1,2,2,1]],
  animist:[64,8,2,[4],[1,1,1,2]],
  barbarian:[57,12,3,[0],[2,2,1,2]],
  bard:[32,8,4,[5],[2,1,1,2]],
  champion:[58,10,2,[0,1],[1,2,1,2]],
  cleric:[33,8,2,[4],[1,1,1,2]],
  commander:[66,8,2,[3],[2,1,2,2]],
  druid:[34,8,2,[4],[1,1,1,2]],
  exemplar:[65,10,3,[0,1],[1,2,1,2]],
  fighter:[35,10,3,[0,1],[2,2,2,1]],
  guardian:[67,12,3,[0],[1,2,1,2]],
  gunslinger:[20,8,3,[1],[2,2,2,1]],
  inventor:[71,8,3,[3],[1,2,1,2]],
  investigator:[59,8,4,[3],[2,1,2,2]],
  kineticist:[23,8,3,[2],[1,2,2,1]],
  magus:[74,8,2,[0,1],[1,2,1,2]],
  monk:[60,10,4,[0,1],[1,2,2,2]],
  necromancer:[75,8,2,[3],[1,2,1,1]],
  oracle:[61,8,3,[5],[1,1,1,2]],
  psychic:[68,6,3,[3,5],[1,1,1,2]],
  ranger:[36,10,4,[0,1],[2,2,2,1]],
  rogue:[37,8,7,[1],[2,1,2,2]],
  runesmith:[76,8,2,[3],[1,2,1,2]],
  sorcerer:[62,6,2,[5],[1,1,1,2]],
  summoner:[77,10,3,[5],[1,2,1,2]],
  swashbuckler:[63,10,4,[1],[2,1,2,2]],
  thaumaturge:[69,8,3,[5],[2,2,1,2]],
  witch:[38,6,3,[3],[1,1,1,2]],
  wizard:[39,6,2,[3],[1,1,1,2]]
}
test('starting profiles of all classes match the source pages, including direct links',()=>{
  assert.deepEqual(Object.keys(classes).sort(),Object.keys(initial).sort())
  for(const [job,[id,hp,count,keys,ranks]] of Object.entries(initial)){
    const c=classes[job],e=pfGuide.book.get('pf/'+c.ref)
    assert.equal(e.original,'https://2e.aonprd.com/Classes.aspx?ID='+id,job)
    assert.equal(c.hp,hp,job)
    assert.equal(c.trained,count,job)
    assert.deepEqual([...c.keys].sort(),keys,job)
    assert.deepEqual([c.perception,...c.saves],ranks,job)
    assert.ok(e.fields.Обучение.includes(count+' + ИНТ'),job)
  }
  for(const [job,q] of [['magus','Магус'],['ranger','Рейнджер'],['investigator','Следователь'],['commander','Командующий'],['exemplar','Герой']]){
    const found=findEntries(7,q,{},undefined,pfGuide)
    assert.ok(found.some(e=>e.key==='pf/'+classes[job].ref),q)
  }
  for(const [id,q] of Object.entries({jotunborn:'Ётунорожденный',catfolk:'Коточеловек',samsaran:'Самсар',surki:'Суркай',kholo:'Кхоло',yaoguai:'Яогай'})){
    assert.ok(findEntries(4,q,{},undefined,pfGuide).some(e=>e.key==='pf/folk/'+id),q)
  }
  for(const e of pfGuide.book.values()){
    assert.doesNotMatch(e.brief+JSON.stringify(e.fields),/\d[dD]\d/,e.en)
  }
})

test('magus keeps the physical class DC separate from Intelligence for magic and familiar',()=>{
  const h=hero('magus')
  for(const key of [0,1])for(const n of [1,8,9,16,17,20]){
    editPF(h,'key',key)
    editPF(h,'level',n)
    const d=calculatePF(h)
    assert.equal(d.classDC,10+n+2+d.mods[key])
    const spellDC=10+n+(n>=17?6:n>=9?4:2)+d.mods[3]
    assert.equal(d.magic.dc,spellDC)
    assert.equal(d.magic.attack,spellDC-10)
    assert.equal(d.dc,spellDC)
    for(const paper of [true,false]){
      const html=sheet(h,d,paper)
      assert.ok(html.includes('СЛ класса</span><b>'+d.classDC+'</b>'))
      assert.ok(html.includes('СЛ заклинаний · ИНТ</span><b>'+spellDC+'</b>'))
    }
  }
  const d=calculatePF(h)
  configurePartner(h,d,'familiar',{enabled:true,abilities:[]})
  const copy=reload(h)
  assert.equal(partnerInfo(copy,calculatePF(copy),'familiar').perception,copy.level+d.mods[3])
  const frightened=calculatePF(reload({...copy,fear:2}))
  assert.equal(frightened.magic.dc,d.magic.dc-2)
  assert.equal(frightened.classDC,d.classDC-2)
})

test('skill choices from classes and paths apply once, survive JSON and reject unrelated skills',()=>{
  for(const [job,path,choice] of [
    ['runesmith',null,'Религия'],['animist',null,'Оккультизм'],['champion',null,'Медицина'],
    ['fighter',null,'Акробатика'],['rogue','Mastermind','Природа'],['gunslinger','Way of the Pistolero','Обман'],
    ['investigator','Palatine Detective','Религия'],['investigator','Empiricism Methodology','Знание · Сады']
  ]){
    const h=hero(job,path)
    editPF(h,'baseSkill',choice)
    const copy=reload(h),d=calculatePF(copy)
    assert.equal(copy.baseSkill,choice,job)
    assert.ok(d.trainingInfo.locked.includes(choice),job)
    assert.equal(d.checks.filter(row=>row.key===choice&&row.rank>0).length,1,job)
    assert.ok(editor(copy,d,{step:2}).includes('data-key="baseSkill"'))
    assert.ok(!copy.trained.includes(choice))
    const invalid=reload({...copy,baseSkill:'Знание · <img>'})
    assert.notEqual(invalid.baseSkill,'Знание · <img>')
  }
  const h=hero('champion')
  editPF(h,'baseSkill','Медицина')
  const count=h.trained.length
  editPF(h,'baseSkill','Религия')
  assert.equal(h.trained.length,count+1)
  assert.equal(calculatePF(h).checks.find(t=>t.key==='Религия').rank,1)
})

test('ranger and draconic paths update training when the selection changes',()=>{
  const h=hero('ranger')
  assert.deepEqual(calculatePF(h).c.skills,['Выживание','Природа'])
  specialize(h,'Vindicator')
  assert.deepEqual(calculatePF(reload(h)).c.skills,['Выживание','Религия'])
  specialize(h,'Outwit')
  assert.deepEqual(calculatePF(h).c.skills,['Выживание','Природа'])
  for(const [job,path] of [['sorcerer','Bloodline: Draconic'],['summoner','Dragon Eidolon']]){
    const x=hero(job,path)
    for(const [i,skill] of ['Мистицизм','Религия','Оккультизм','Природа'].entries()){
      editPF(x,'tradition',traditions[i])
      assert.deepEqual(calculatePF(reload(x)).c.skills,['Запугивание',skill])
    }
  }
})

test('Avenger replaces ordinary rogue training and Surprise Attack, keeping excess skills from older saves',()=>{
  const h=hero('rogue','Avenger')
  editPF(h,'baseSkill','Выживание')
  const d=calculatePF(h)
  assert.deepEqual(d.c.skills,['Скрытность','Запугивание','Религия','Выживание'])
  assert.equal(d.c.trained,3)
  assert.ok(d.c.features.some(([,id])=>id==='hunt'))
  assert.ok(!d.c.features.some(([,id])=>id==='surprise'))
  const extra=['Знание · Порты','Знание · Мосты','Знание · Сады','Знание · Библиотеки']
  const copy=reload({...h,trained:[...h.trained,...extra],deferredSkills:[]})
  assert.deepEqual(copy.deferredSkills,extra)
  assert.deepEqual(reload(copy),copy)
  assert.ok(!calculatePF(copy).checks.some(row=>extra.includes(row.key)&&row.rank))
  for(const n of [1,13,19]){
    editPF(copy,'level',n)
    const {medium,light}=calculatePF(copy).protection
    assert.ok(light>0&&medium===light)
  }
  specialize(copy,'Thief')
  assert.equal(calculatePF(copy).c.trained,7)
  assert.ok(!copy.deferredSkills)
})

test('psychic specialization grants its extra damage from level 13 only',()=>{
  const h=hero('psychic')
  for(const level of [12,13,20,12]){
    editPF(h,'level',level)
    const d=calculatePF(reload(h))
    assert.equal(d.c.specialization,Number(level>=13))
    assert.equal(d.attackRank,2)
    assert.equal(d.dmg,d.mods[0]+(level>=13?2:0))
  }
})
