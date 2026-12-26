import test from 'node:test'
import assert from 'node:assert/strict'
import {classes} from '../catalog.js'
import {book,findEntries,ALL} from '../book.js'
import {hunterFamilies,beasts,shamanTotems} from '../dnd-azeroth.js'
import {wowJobs,toggleWarcraft} from '../dnd-career.js'
import {calculate,createHero,readHero,rest,useClassPower} from '../rules.js'
import {toLss,fromLss} from '../lss.js'
import {article,sheet,editor,classMenu} from '../views.js'

const make=(name,level,subclass,choices={},extra={})=>readHero({...createHero(),wow:true,wowJob:true,wowRace:false,
  job:wowJobs.findIndex(c=>c.name===name),race:3,level,subclass,choices,bg:11,...extra})
const hunter=(level,choices={},extra)=>make('Охотник',level,1,choices,extra)
const standard=(h,id)=>readHero({...h,wowJob:false,job:classes.findIndex(c=>c.id===id)})
const uses=(h,key)=>calculate(h).resources.find(r=>r.key===key)?.left
const has=(d,name)=>d.features.some(f=>f[1]===name)

test('Azeroth guide connects the thirteen classes, companions and totems without leaking into base search',()=>{
  assert.equal(findEntries(13,'',{group:'Классы'}).length,13)
  for(const key of ['class/wow/hunter','class/wow/shaman','class/wow/hunter/pets','class/wow/shaman#feature.totems',
    ...Object.values(beasts).map(b=>b.key)]){
    const e=book.get(key)
    assert.ok(e.wow&&e.related.length&&e.related.every(k=>book.has(k)),key)
    assert.ok(article(key).includes('https://next.dnd.su/'+key))
    assert.ok(!findEntries(ALL,e.name).includes(e))
  }
  assert.ok(findEntries(13,'Механозверь').some(e=>e.key==='class/wow/hunter/pets'))
  assert.equal(shamanTotems.length,4)
  for(const [name] of shamanTotems)assert.ok(book.get('class/wow/shaman#feature.totems').full.includes(name))
})

test('all 47 families, including both serpent forms, preserve the beast and mastery through LSS',()=>{
  assert.equal(new Set(hunterFamilies.map(f=>f.training)).size,47)
  assert.equal(hunterFamilies.filter(f=>f.name.includes('*')).length,5)
  let count=0
  for(const f of hunterFamilies)for(const form of f.forms){
    count++
    const h=hunter(11,{classPet:f.name,classPetForm:form,mastery0:f.training,mastery1:'Кинжал'})
    if(count%2===0)toggleWarcraft(h)
    const file=toLss(h),{forge24,...external}=file
    assert.ok(forge24)
    for(const copy of [readHero(h),fromLss(file).hero,fromLss(external).hero]){
      const d=calculate(copy),p=d.pet
      assert.equal(p.form,form,f.name)
      assert.equal(p.family,f)
      assert.equal(p.mastered,true)
      assert.equal(p.ac,13+d.mods[4])
      assert.equal(p.hp,(form==='sky'?4:5)*12+(f.spec==='Упорство'?11:0))
      assert.equal(p.attack,d.magic.sources.find(s=>s.key==='job').attack)
      assert.equal(p.dc,d.magic.sources.find(s=>s.key==='job').dc)
      assert.deepEqual(d.prof.mastery,[f.training,'Кинжал'])
      assert.ok(!d.prof.groups.find(g=>g.key==='mastery1').options.some(v=>v.startsWith('Питомец · ')))
    }
  }
  assert.equal(count,48)
})

test('pet specialization replaces Roving only for Beast Mastery at 6 and within range for bonuses',()=>{
  const h=hunter(5,{classPet:'Бык'})
  const base=()=>calculate(standard(h,'ranger'))
  assert.equal(calculate(h).pet.benefit,null)
  assert.equal(calculate(h).hp,base().hp)
  h.level=6
  const near=calculate(h)
  assert.equal(near.hp,base().hp+6)
  assert.equal(near.speed,base().speed-10)
  assert.equal(near.pet.hp,41)
  assert.ok(has(near,'Специализация питомца')&&!has(near,'Вездеходность'))
  h.choices.classPetRange='far'
  assert.equal(calculate(h).hp,base().hp)
  assert.equal(calculate(h).pet.hp,35)
  assert.equal(useClassPower(h,'petSpell'),null)
  h.choices.classPet='Змей'
  assert.equal(calculate(h).speed,base().speed-10)
  h.choices.classPetRange='near'
  assert.equal(calculate(h).speed,base().speed)
  assert.ok(useClassPower(h,'petSpell'))
  h.choices.classPet='Волк'
  assert.equal(useClassPower(h,'petSpell'),null)
  rest(h,calculate(h),false)
  assert.equal(uses(h,'petSpell'),0)
  rest(h,calculate(h),true)
  assert.equal(uses(h,'petSpell'),1)
  h.choices.classHunter='Выживание'
  assert.ok(has(calculate(h),'Вездеходность'))
  assert.equal(calculate(h).speed,base().speed)
  assert.equal(uses(h,'petSpell'),undefined)
  assert.equal(base().pet,undefined)
  h.level=2
  assert.equal(calculate(h).pet,undefined)
})

test('invalid family and form are constrained and a character never inherits a different family mastery',()=>{
  const h=hunter(7,{classPet:'<script>',classPetForm:'unknown',mastery0:'Питомец · Бык'})
  const d=calculate(h)
  assert.equal(d.pet.form,'land')
  assert.equal(d.pet.family.name,'Волк')
  assert.equal(d.pet.mastered,false)
  assert.match(editor(h,d,{step:1}),/choices.classPet/)
  assert.match(sheet(h,d),/choices.classPetRange/)
  assert.doesNotMatch(sheet(h,d,true),/choices.classPetRange/)
  assert.doesNotMatch(sheet(h,d),/<script>/)
  h.subclass=0
  assert.equal(calculate(h).pet,undefined)
  assert.ok(calculate(h).prof.mastery.every(name=>!name.startsWith('Питомец · ')))
})

test('Shaman receives totems instead of Primal Knowledge and can spend one rage to recover knowledge',()=>{
  const h=make('Шаман',2,4)
  assert.equal(uses(h,'totemKnowledge'),undefined)
  h.level=3
  const d=calculate(h),base=calculate(standard(h,'barbarian'))
  assert.ok(has(d,'Тотемы')&&!has(d,'Первобытное знание'))
  assert.ok(has(base,'Первобытное знание')&&!has(base,'Тотемы'))
  const skills=d=>d.prof.groups.filter(g=>/^class\d+$/.test(g.key)).length
  assert.deepEqual([skills(d),skills(base)],[2,3])
  const rage=d.resources.find(r=>r.action==='rage')
  assert.equal(useClassPower(h,'restoreTotem'),null)
  assert.ok(useClassPower(h,'totemKnowledge'))
  assert.match(classMenu(h,calculate(h)),/Восстановить за 1 Ярость/)
  assert.equal(uses(fromLss(toLss(h)).hero,'totemKnowledge'),0)
  assert.ok(useClassPower(h,'restoreTotem'))
  assert.equal(uses(h,rage.key),rage.max-1)
  assert.equal(h.effects.rage,undefined)
  assert.ok(useClassPower(h,'totemKnowledge'))
  h.spent[rage.key]=rage.max
  assert.equal(useClassPower(h,'restoreTotem'),null)
  rest(h,calculate(h),false)
  assert.equal(uses(h,'totemKnowledge'),0)
  assert.equal(uses(h,rage.key),1)
  rest(h,calculate(h),true)
  assert.equal(uses(h,'totemKnowledge'),1)
  assert.equal(uses(h,rage.key),rage.max)
})
