import test from 'node:test'
import assert from 'node:assert/strict'
import {backgrounds,talents} from '../pf2-data.js'
import {calculatePF,createPF,editPF,readPF,skillOptions,limit,healthPF,takeAction} from '../pf2.js'
import {pfGuide} from '../pf2-book.js'
import {findEntries} from '../book.js'
import {editor,sheet} from '../pf2-views.js'

function set(h,values){
  for(const [k,v] of Object.entries(values))editPF(h,k,v)
  return calculatePF(h)
}
const article=id=>pfGuide.book.get('pf/'+id)
const knows=(d,key)=>d.checks.find(s=>s.key===key)
const has=(d,id)=>d.features.some(line=>line[2]===talents[id].key)

test('Player Core origin and talent IDs, filters, stable bookmarks and reciprocal links',()=>{
  const search=(type,q,f)=>findEntries(type,q,f,new Set(),pfGuide)
  assert.equal(Object.keys(backgrounds).length,64)
  assert.equal(search(6,'',{group:'Редкое',access:'Базовый набор'}).length,8)
  assert.equal(search(6,'',{group:'Редкое'}).length,150)
  assert.equal(search(6,'Hermit',{training:'Природа',stats:'ТЕЛ'})[0].name,'Отшельник')
  assert.equal(search(6,'Scholar',{training:'Религия',stats:'ХАР'}).length,0)
  assert.equal(search(6,'',{group:'Редкое',training:'Природа',access:'Базовый набор'}).length,2)
  assert.ok(search(6,'Кошачье падение').some(x=>x.en==='Martial Disciple'))
  for(const key of ['medicine','glare','jump','cat','pickpocket','forager','lie','smuggler','survey','canon','assurance','fleet','tough'])assert.ok(article(key))
  const ids=(from,to)=>Array.from({length:to-from+1},(_,i)=>i+from)
  assert.deepEqual(Object.keys(talents).map(Number),[...ids(5114,5239),...ids(6457,6515)])
  assert.equal(search(8,'',{group:'Навык'}).length,232)
  assert.equal(search(8,'',{group:'Общая'}).length,41)
  for(const t of Object.values(talents)){
    const a=article(t.key)
    assert.equal(a.en,t.en)
    assert.ok(a.original.endsWith('Feats.aspx?ID='+t.id))
    for(const id of t.requires||[])assert.ok(article(talents[id].key).related.includes(a.key))
  }
  for(const [key,b] of Object.entries(backgrounds)){
    const a=article('origin/'+key)
    assert.ok(a.original.endsWith('Backgrounds.aspx?ID='+b.id))
    for(const id of b.feats)assert.ok(article(talents[id].key).related.includes(a.key))
    const h=createPF()
    for(const skill of b.choice||['']){
      const d=set(h,{background:key,originSkill:skill})
      for(const line of d.b.lines)assert.ok(a.related.includes('pf/'+line[2]))
      for(const step of [1,3,4,5,8])assert.doesNotMatch(editor(h,d,{step}),/undefined|NaN|<script/)
      assert.deepEqual(readPF(h),h)
    }
  }
})

test('old heroes retain saved skills and lore, imported boosts are bounded by their source',()=>{
  const old=createPF()
  for(const key of ['originSkill','originLore','craft','skillFocus','secondFocus'])delete old[key]
  for(const [background,lore] of Object.entries({warrior:'Военное дело',street:'Родной город',medic:'Военное дело',hunter:'Выделка кож',scholar:'Академическая среда',acolyte:'Письменность'})){
    const h=readPF({...old,background,origin:[0,0,1,2,3,4,5],profession:'rogue',level:2,skillFeat:'Карманник',secondSkill:'Уверенность · Воровство'})
    assert.equal(h.origin.length,2)
    assert.equal(new Set(h.origin).size,2)
    assert.equal(calculatePF(h).b.lore,lore)
    assert.equal(h.secondSkill,'Уверенность · Воровство')
    if(background==='scholar')assert.equal(h.originSkill,'Мистицизм')
  }
})

test('background choices govern free training, expertise, prerequisites and special senses',()=>{
  const h=createPF()
  let d=set(h,{background:'martial-disciple',profession:'rogue',level:2})
  assert.ok(has(d,5131)&&!has(d,5196))
  assert.ok(skillOptions(h).includes('Приземление перекатом'))
  assert.ok(!skillOptions(h,1).includes('Приземление перекатом'))
  d=set(h,{secondSkill:'Приземление перекатом',originSkill:'Атлетика'})
  assert.ok(has(d,5196)&&!has(d,5131)&&!has(d,6500))
  d=set(h,{background:'amnesiac'})
  assert.equal(new Set(h.origin).size,3)
  assert.equal(d.b.lines.length,0)
  assert.equal(d.b.lore,'')
  d=set(h,{background:'feral-child'})
  assert.equal(h.origin.length,1)
  assert.equal(d.vision,'Сумеречное зрение')
  assert.ok(['Выживание','Природа'].every(k=>knows(d,k).rank))
  d=set(h,{ancestry:'elf'})
  assert.equal(d.vision,'Ночное зрение')
  d=set(h,{background:'haunted',originSkill:'Медицина'})
  assert.ok(d.trainingInfo.locked.includes('Медицина'))
  assert.ok(d.trainingInfo.locked.includes('Оккультизм'))
  d=set(h,{background:'returned'})
  assert.ok(has(d,5140)&&has(d,5114))
  assert.equal(limit(h),5)
  assert.ok(knows(d,'Знание · Могильник'))
  d=set(h,{background:'blessed'})
  assert.equal(limit(h),4)
  assert.match(sheet(h,d),/pf\/guidance/)
})

test('Assurance and Automatic Knowledge refer to the same skill and ignore modifiers',()=>{
  const h=createPF()
  h.fear=3
  const key='Знание · Пилотирование'
  let d=set(h,{profession:'rogue',level:2,background:'driver',originLore:'Пилотирование',expert:key,secondSkill:'Автоматическое знание'})
  assert.ok(has(d,5122))
  assert.equal(knows(d,key).assurance,16)
  assert.equal(knows(d,key).bonus,6+d.mods[3]-3)
  assert.ok(!skillOptions(h).includes('Уверенность · '+key))
  assert.match(sheet(h,d),/pfAssurance/)
  assert.match(sheet(h,d,true),/Уверенность/)
  assert.deepEqual(readPF(h),h)
  d=set(h,{expert:'Медицина'})
  assert.ok(!has(d,5122))
  assert.equal(knows(d,key).assurance,14)
  d=set(h,{background:'scholar',originSkill:'Религия',expert:'Религия',level:1})
  assert.equal(knows(d,'Религия').assurance,13)
  assert.ok(!knows(d,key))
})

test('extra training, selected fields, repeatable feats and special stat prerequisites',()=>{
  const h=createPF()
  let d=set(h,{profession:'rogue',background:'emissary',level:2,skillFeat:'Многоязычие',secondSkill:'Многоязычие'})
  assert.equal(d.extraLanguages,Math.max(0,d.mods[3])+1+6)
  d=set(h,{skillFeat:'Обучение навыку',skillFocus:'Ремесло',expert:'Ремесло',secondSkill:'Магическое ремесло'})
  assert.equal(knows(d,'Ремесло').rank,2)
  assert.ok(has(d,5178))
  d=set(h,{skillFeat:'Дополнительное знание',skillFocus:'<script>test</script>',expert:'Знание · <script>test</script>',secondSkill:'Безошибочное знание'})
  assert.ok(has(d,5232))
  assert.doesNotMatch(sheet(h,d)+editor(h,d,{step:5}),/<script>/)
  assert.deepEqual(readPF(h),h)
  d=set(h,{background:'noble',expert:'Общество'})
  assert.ok(skillOptions(h).includes('Использовать связи'))
  assert.ok(!skillOptions(h).includes('Подпольная сеть'))
  d=set(h,{background:'detective',secondSkill:'Подпольная сеть'})
  assert.ok(has(d,6514))
  d=set(h,{background:'artisan',craft:'Керамика'})
  assert.match(sheet(h,d),/Керамика/)
  assert.deepEqual(readPF(h),h)
  d=set(h,{background:'miner',skillFeat:'Знаток местности',secondSkill:'Знаток местности'})
  assert.notEqual(h.skillFocus,h.secondFocus)
  assert.ok(!d.learned.slots.secondSkill.focuses.includes('Подземелья'))
  assert.deepEqual(readPF(h),h)
  d=set(h,{background:'warrior',expert:'Запугивание'})
  assert.ok(!skillOptions(h).includes('Устрашающая мощь'))
  d=set(h,{'folk.1':0,'free.1':0})
  assert.equal(d.mods[0],3)
  assert.ok(skillOptions(h).includes('Устрашающая мощь'))
})

test('permanent effects use the right acquisition level and reset on replacement',()=>{
  const h=createPF()
  let d=set(h,{background:'merchant'})
  assert.equal(d.gold,6)
  d=set(h,{background:'laborer'})
  assert.equal(d.gold,4)
  assert.equal(d.bulkLimit,7+d.mods[0])
  d=set(h,{background:'emissary',profession:'rogue',heritage:'versatile',level:2,secondSkill:'Охотник за выгодой'})
  assert.equal(d.learned.budget,15)
  d=set(h,{skillFeat:'Охотник за выгодой'})
  assert.equal(d.learned.budget,17)
  assert.notEqual(h.skillFeat,h.secondSkill)
  d=set(h,{general:'talent5160'})
  assert.equal(knows(d,'Инициатива · Внимание').bonus,d.perception+2)
  d=set(h,{general:'talent5130'})
  assert.equal(knows(d,'Стойкость').rank,2)
  d=set(h,{general:'talent5120',armor:'breastplate'})
  assert.equal(h.armor,'breastplate')
  d=set(h,{general:'talent5212',shield:1})
  assert.equal(h.armor,'leather')
  assert.ok(d.canBlock)
  assert.ok(takeAction(h,'raise')&&healthPF(h,-7,false,true))
  assert.equal(h.damage,2)
  assert.equal(h.reaction,false)
})
