import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {nameSkill,removeSkillName} from '../red-skills.js'
import {homeLanguage,setLife} from '../red-lifepath.js'
import {improve,nextImprovement,undoAdvancement} from '../red-advancement.js'
import {editor,sheet,skillTitle} from '../red-views.js'

const home='Знание района (твой дом)',native='Язык (культурные корни)',music='Игра на инструменте'
const save=h=>readRed(JSON.parse(JSON.stringify(h)))
const name=(h,id,title)=>nameSkill(h,id,title,homeLanguage(h.life))
const add=(h,id,title)=>assert.equal(name(h,id,title),'')
const blocked=(h,act)=>{
  const before=structuredClone(h)
  assert.ok(act())
  assert.deepEqual(h,before)
}

test('RED naming a legacy skill preserves the chip, personal levels, creation points and undo history',()=>{
  for(const [type,key,title] of [['science','Наука','Биология'],['area',home,'Уотсон'],['music',music,'Гитара']]){
    const old=createRed()
    delete old.skillNames
    const initial=key===home?2:1
    old.skills[key]=initial
    for(const item of ['link','socket','skillChip.'+key])assert.equal(changePurchase(old,item,1),'')
    old.ip=100
    assert.equal(improve(old,'skill',key),'')
    const h=save(old),before=calculateRed(h)
    assert.deepEqual(h.skillNames,{})
    assert.equal(h.ip,100-20*(initial+1))
    add(h,type,title)
    assert.deepEqual(h.skillNames,{[key]:title})
    const d=calculateRed(h)
    assert.equal(d.skillPoints,before.skillPoints)
    assert.equal(d.starting[key],initial)
    assert.equal(d.gear.chips[key],3)
    assert.equal(d.levels[key],3)
    assert.equal(h.skills[key],initial+1)
    assert.equal(nextImprovement(h,'skill',key).cost,20*(initial+2))
    assert.deepEqual(h.advancement,old.advancement)
    const copy=save(h)
    assert.deepEqual(copy,h)
    assert.equal(removeSkillName(copy,key),'')
    assert.deepEqual(copy,save(old))
    assert.equal(undoAdvancement(copy),'')
    assert.equal(copy.ip,100)
    assert.equal(copy.skills[key],initial)
    assert.equal(calculateRed(copy).levels[key],3)
  }
})

test('RED new specialties start at zero, use independent stats and levels and keep the heritage language free',()=>{
  const h=createRed()
  h.stats.ИНТ=8
  h.stats.ТЕХ=4
  h.life={region:3,language3:4}
  for(const [type,title] of [['science','Физика'],['science','Химия'],['music','Гитара'],['music','Бас'],
    ['area','Уотсон'],['area','Кабуки'],['language','Японский']])add(h,type,title)
  assert.equal(skillTitle(h,native),'Язык (Русский)')
  assert.equal(skillTitle(h,home),'Знание района (Уотсон, дом)')
  assert.equal(skillTitle(h,'area.1'),'Знание района (Кабуки)')
  assert.equal(h.skills[home],2)
  assert.equal(h.skills[native],4)
  assert.equal(calculateRed(h).skillPoints,26)
  const extras=[['science.1','ИНТ'],['music.1','ТЕХ'],['area.1','ИНТ'],['language.1','ИНТ']]
  for(const [i,[key]] of extras.entries()){
    assert.equal(h.skills[key],0)
    h.skills[key]=i+1
  }
  const d=calculateRed(h)
  assert.deepEqual(d.groups.Специализации,extras)
  assert.equal(d.skillPoints,36)
  for(const [i,[key,stat]] of extras.entries()){
    assert.equal(d.starting[key],i+1)
    assert.equal(d.bases[key],h.stats[stat]+i+1)
    blocked(h,()=>removeSkillName(h,key))
  }
  assert.deepEqual(save(h),h)
  assert.equal(calculateRed(createRed()).groups.Специализации,undefined)
})

test('RED specialty advancement follows a stable key through renaming, import, refund and reuse',()=>{
  const h=createRed()
  h.ip=60
  add(h,'language','Испанский')
  add(h,'language','Японский')
  const key='language.1'
  for(const cost of [20,40]){
    assert.equal(nextImprovement(h,'skill',key).cost,cost)
    assert.equal(improve(h,'skill',key),'')
  }
  assert.equal(h.ip,0)
  assert.equal(calculateRed(h).skillPoints,26)
  add(h,key,'Португальский')
  assert.equal(skillTitle(h,key),'Язык (Португальский)')
  assert.equal(h.skills[key],2)
  const copy=save(h)
  assert.deepEqual(copy,h)
  blocked(copy,()=>removeSkillName(copy,key))
  copy.skills[key]=0
  blocked(copy,()=>removeSkillName(copy,key))
  copy.skills[key]=2
  for(const balance of [40,60]){
    assert.equal(undoAdvancement(copy),'')
    assert.equal(copy.ip,balance)
  }
  assert.equal(removeSkillName(copy,key),'')
  assert.equal(Object.hasOwn(copy.skills,key),false)
  assert.equal(Object.hasOwn(calculateRed(copy).bases,key),false)
  add(copy,'language','Китайский')
  assert.deepEqual(copy.skillNames,{[key]:'Китайский','language.2':'Японский'})
  assert.equal(copy.skills[key],0)
  assert.deepEqual(save(copy),copy)
})

test('RED specialty names are trimmed, unique per type and cannot shadow built-in skills or the home language',()=>{
  const h=createRed()
  h.life={region:3,language3:4}
  add(h,'science','  Теория полёта  ')
  assert.equal(h.skillNames.Наука,'Теория полёта')
  add(h,'science','Физика')
  add(h,'music','Физика')
  for(const [id,title] of [['science','ТЕОРИЯ   ПОЛЕТА'],['Наука','физика'],['science.1',' Теория полёта '],
    ['language',' русский '],['language','Уличный   сленг'],['language','культурные корни'],['area','ТВОЙ ДОМ'],
    ['science',''],['science',' '],['science','А'.repeat(61)],['science','а\nб'],['science',null],
    ['constructor','Имя'],['science.3','Имя'],['Драка','Имя']])blocked(h,()=>name(h,id,title))
  add(h,'music','А'.repeat(60))
  assert.deepEqual(save(h),h)
})

test('RED lifepath cannot duplicate a learned language by selection, switching regions or a bulk reroll',()=>{
  const h=createRed()
  add(h,'language','Китайский')
  blocked(h,()=>setLife(h,'reroll',undefined,()=>1))
  assert.equal(setLife(h,'region','0'),'')
  blocked(h,()=>setLife(h,'language0','0'))
  blocked(h,()=>setLife(h,'fill',undefined,()=>1))
  h.life={region:3,language3:4,language0:0}
  assert.deepEqual(save(h),h)
  blocked(h,()=>setLife(h,'region','0'))
  assert.equal(removeSkillName(h,'language.1'),'')
  assert.equal(setLife(h,'region','0'),'')
  assert.equal(skillTitle(h,native),'Язык (Китайский)')
})

test('RED import rejects orphan levels or purchases, forged identifiers and duplicate specialties',()=>{
  const h=createRed(),key='language.1'
  for(const key of ['science.01','area.0','music.1.1','language.foo']){
    assert.throws(()=>readRed({...h,skills:{...h.skills,[key]:3}}),/Cyberpunk RED/)
  }
  h.ip=100
  add(h,'language','Русский')
  assert.equal(improve(h,'skill',key),'')
  for(const invalid of [undefined,null,-1,1.5,11,'2']){
    assert.throws(()=>readRed({...h,skills:{...h.skills,[key]:invalid}}),/Cyberpunk RED/)
  }
  for(const skillNames of [undefined,{},null,[],{[key]:''},{[key]:'Русский','language.2':'русский'},
    {[key]:'Русский',Драка:'Карате'},{constructor:'А'},JSON.parse('{"__proto__":"А"}')]){
    assert.throws(()=>readRed({...h,skillNames}),/Cyberpunk RED/)
  }
  for(const id of ['science.0','science.01','area.10000','music.1.a','other.1']){
    assert.throws(()=>readRed({...h,skillNames:{...h.skillNames,[id]:'А'},skills:{...h.skills,[id]:1}}),/специализац/)
  }
  assert.throws(()=>readRed({...h,life:{region:3,language3:4}}),/специализац/)
  assert.throws(()=>readRed({...h,skillNames:{},skills:createRed().skills}),/история развития/)
  assert.throws(()=>readRed({...h,advancement:[{...h.advancement[0],delta:-40}]}),/история развития/)
})

test('RED editor, check buttons, advancement and print use escaped names but retain stable keys',()=>{
  const h=createRed()
  add(h,'science','Биология')
  add(h,'science','<Лёд> & "вода"')
  h.ip=20
  assert.equal(improve(h,'skill','science.1'),'')
  const d=calculateRed(h),edit=editor(h,d,{step:2}),play=sheet(h,d),print=sheet(h,d,true)
  for(const html of [edit,play,print]){
    assert.ok(html.includes('Наука (&lt;Лёд&gt; &amp; &quot;вода&quot;)'))
    assert.ok(!html.includes('<Лёд>'))
  }
  assert.ok(edit.includes('data-red-number="science.1"'))
  assert.ok(play.includes('data-value="science.1" aria-label="Проверка · Наука'))
  assert.ok(play.includes('<option value="science.1">Наука'))
  assert.ok(play.includes('&quot;вода&quot;) · 0 → 1'))
  assert.ok(!print.includes('data-focus-name'))
})
