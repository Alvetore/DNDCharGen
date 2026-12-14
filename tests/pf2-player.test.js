import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pfGuide} from '../pf2-book.js'
import {findEntries} from '../book.js'
import {abilities,inventory,backgrounds,spells,peoples,versatileHeritages} from '../pf2-play.js'
import {animals} from '../pf2-companion-data.js'
import {calculatePF,createPF,editPF,packPF,readPF} from '../pf2.js'
import {editor,sheet} from '../pf2-views.js'
import {article} from '../views.js'

const rows=readFileSync(new URL('../tools/pf2_player.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).map(line=>line.split('\t'))
const entry=id=>pfGuide.book.get('pf/'+id)
const idOf=(en,type)=>rows.find(([id,label])=>label===en&&(!type||entry(id).type===type))[0]
const search=(type,q)=>findEntries(type,q,{},new Set(),pfGuide)
const build=options=>{
  const h=createPF()
  for(const [k,v] of Object.entries(options))editPF(h,k,v)
  return h
}

test('ancestry restrictions preserve incompatible old choices for review and restore them when valid',()=>{
  const flight='db/3xik5W8vs6bPA9rA',sea='db/Xr4JQO9vPvTcyR1X'
  const h=build({ancestry:'gremlin',heritage:idOf('Mitflit Gremlin'),level:5})
  const old={...h,ancestryFeat:flight,picks:{ancestryFeat5:sea}}
  const restored=readPF(old)
  assert.deepEqual(old.pendingFeats,{})
  assert.notEqual(restored.ancestryFeat,flight)
  assert.deepEqual(restored.pendingFeats,{ancestryFeat1:flight,ancestryFeat5:sea})
  assert.match(editor(restored,calculatePF(restored),{step:0}),/Прежняя черта.*Полёт гремлина.*Нужна родословная/)
  const next=readPF(JSON.parse(JSON.stringify(restored)))
  editPF(next,'heritage',idOf('Haniver Gremlin'))
  assert.equal(next.ancestryFeat,flight)
  editPF(next,'picks.ancestryFeat5',sea)
  assert.equal(next.picks.ancestryFeat5,sea)
  editPF(restored,'ancestryFeat',restored.ancestryFeat)
  assert.equal(restored.pendingFeats.ancestryFeat1,undefined)
  assert.equal(restored.pendingFeats.ancestryFeat5,sea)
})

test('heritage choices survive loading, follow level and leave no stale effects',()=>{
  const h=build({ancestry:'fetchling',heritage:idOf('Deep Fetchling')})
  assert.equal(calculatePF(h).passive.resistances.cold,1)
  assert.match(editor(h,calculatePF(h),{step:0}),/heritageResist/)
  editPF(h,'heritageResist','void')
  editPF(h,'level',9)
  assert.deepEqual(calculatePF(readPF(h)).passive.resistances,{void:4})
  assert.equal(readPF({...h,heritageResist:'__proto__'}).heritageResist,'cold')
  editPF(h,'heritage',idOf('Wisp Fetchling'))
  assert.equal(h.heritageResist,'')
  assert.deepEqual(calculatePF(h).passive.resistances,{})
  const shisk=build({ancestry:'shisk',heritage:idOf('Lorekeeper Shisk'),heritageSkill:'Религия',level:4})
  assert.equal(calculatePF(shisk).advanced.ranks['Религия'],1)
  editPF(shisk,'level',5)
  const ranks=calculatePF(readPF(shisk)).advanced.ranks
  assert.equal(ranks['Религия'],2)
  assert.equal(ranks['Знание · Родословная 1'],2)
})

test('granted feats and training follow android heritage without stacking or forgetting craft',()=>{
  const h=build({ancestry:'android',profession:'wizard',heritage:idOf('Artisan Android'),craft:'Керамика'})
  const d=calculatePF(readPF(h))
  assert.ok(d.features.some(([name])=>name==='Специализация в ремесле · Керамика'))
  assert.ok(d.trainingInfo.locked.includes('Ремесло'))
  editPF(h,'heritage',idOf('Laborer Android'))
  assert.equal(h.craft,'')
  const worker=calculatePF(h)
  assert.equal(worker.bulkLimit,d.bulkLimit+2)
  assert.ok(worker.features.some(row=>row[2]==='talent5156'))
  editPF(h,'heritage',idOf('Warrior Android'))
  assert.equal(calculatePF(h).protection.martial,1)
  assert.equal(calculatePF(h).bulkLimit,d.bulkLimit)
})

test('polyglot android gets three languages per Multilingual feat, including later levels',()=>{
  const h=build({ancestry:'android',heritage:idOf('Polyglot Android'),level:5,'trained.0':'Общество'})
  const start=calculatePF(h).extraLanguages
  editPF(h,'picks.generalFeat3','talent5181')
  editPF(h,'picks.skillFeat4','talent5181')
  assert.equal(calculatePF(readPF(h)).extraLanguages,start+6)
})

test('all player titles are localized and authored summaries keep stable pack identifiers',()=>{
  assert.equal(new Set(rows.map(([id])=>id)).size,639)
  for(const e of pfGuide.book.values()){
    if(e.scope==='Игрокам'&&/[a-z]/i.test(e.name))assert.match(e.name,/[а-яё]/i,e.key)
  }
  for(const [id,en,name,note] of rows){
    const e=entry(id)
    assert.equal(e.scope,'Игрокам',id)
    assert.equal(e.name,name,id)
    assert.equal(e.packName,en,id)
    assert.equal(e.en,en,id)
    if(e.type===13)assert.match(e.brief,/[а-яё]{3,}/i)
    else assert.equal(e.brief,note,id)
    for(const text of [e.brief,e.detail,...Object.values(e.fields)]){
      assert.doesNotMatch(String(text).replace(/d\d+/g,''),/[a-z]|@UUID|<|>|\[\[/i,id)
    }
    if(e.type===8||e.type===12)assert.equal(abilities[id][0],name)
    if(e.type===10)assert.ok(inventory[id])
    if(e.type===11)assert.equal(spells[id].name,name)
    if(e.type===6)assert.equal(backgrounds[id].name,name)
  }
})

test('GM titles retain pack IDs and original names for both searches, including tier variants',()=>{
  const titles=readFileSync(new URL('../tools/pf2_gm.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).map(line=>line.split('\t'))
  assert.equal(new Set(titles.map(([id])=>id)).size,4381)
  for(const [id,en,name] of titles){
    const card=entry(id)
    assert.equal(card.scope,'Ведущему',id)
    assert.equal(card.en,en,id)
    assert.equal(card.name,name,id)
  }
  for(const card of pfGuide.book.values()){
    if(card.scope==='Ведущему'&&/[a-z]/i.test(card.name))assert.match(card.name,/[а-яё]/i,card.key)
  }
  for(const [type,en,ru] of [[19,'Ghost','Призрак'],[21,'A Broken Promise','Нарушенное обещание'],[22,'Shadow Touch','Касание тени'],[23,'A Devil Comes Calling','Дьявол наносит визит']]){
    const expected=titles.filter(([id,label])=>entry(id).type===type&&label.includes(en)&&entry(id).name.includes(ru))
    assert.ok(expected.length>=(type===21?2:1),en)
    for(const term of [en,ru]){
      const results=new Set(search(type,term).map(e=>e.key))
      for(const [id] of expected)assert.ok(results.has('pf/'+id),term+' '+id)
    }
  }
})

test('English and Russian searches find the same cards including homonyms and companion entries',()=>{
  for(const [type,en] of [[10,'Contract Blade'],[12,'Contract Blade'],[11,'Theatrical Throwdown'],[8,'Theatrical Throwdown'],[17,'Unicorn'],[13,'Fey Sidekick']]){
    const id=idOf(en,type),card=entry(id)
    for(const term of [en,card.name])assert.ok(search(type,term).some(e=>e.key===card.key),term)
  }
  assert.equal(animals[idOf('Unicorn')][0],'Единорог')
  assert.equal(entry(idOf('Turnip Lantern')).fields['Цель'],undefined)
  assert.match(entry(idOf('Shadow Chaser')).fields['Скорость'],/Плавание 40/)
  assert.match(entry(idOf('Fey Sidekick')).fields['Стоимость'],/ранг ритуала/)
  assert.match(article(entry(idOf('Bottle Memory')).key),/отрезок длительностью до часа/)
})

test('first-level choices show the rule and requirement inline and survive export',()=>{
  const heritage=idOf('Grimple Gremlin'),feat=idOf('Gremlin Flight')
  const h=build({ancestry:'gremlin',heritage,ancestryFeat:feat,background:idOf('Borderborn')})
  assert.equal(peoples.gremlin.heritages[heritage].name,entry(heritage).name)
  assert.equal(h.ancestryFeat,feat)
  const d=calculatePF(h),html=editor(h,d,{step:0})
  assert.ok(html.includes(entry(heritage).brief))
  assert.ok(html.includes(entry(feat).brief))
  assert.match(html,/Гремлин-гримпл или ханивер/)
  assert.ok(editor(h,d,{step:1}).includes(entry(h.background).brief))
  assert.ok(sheet(h,d).includes(entry(heritage).brief))
  assert.deepEqual(readPF(JSON.parse(JSON.stringify(h))),h)
})

test('versatile pack heritages unlock their level-one feats by trait while keeping save IDs',()=>{
  for(const [id,v] of Object.entries(versatileHeritages).filter(([id])=>id.startsWith('db/'))){
    const h=build({heritage:id})
    const matching=Object.entries(abilities).filter(([,f])=>f[1]===1&&f[2]==='Народ'&&f[3].includes(v.en.toLowerCase()))
    assert.ok(matching.length,v.name)
    if(v.en==='Fadrim')assert.equal(matching.length,5)
    for(const [key] of matching)assert.ok(v.feats[key],key)
    const first=matching.find(([k])=>calculatePF(h).feats[k])[0]
    editPF(h,'ancestryFeat',first)
    assert.equal(readPF(h).ancestryFeat,first)
  }
  const heritage=idOf('Fadrim')
  assert.equal(calculatePF(build({heritage})).vision,'Сумеречное зрение')
  assert.equal(calculatePF(build({ancestry:'elf',heritage})).vision,'Ночное зрение')
})

test('heritage size, HP and swim speed agree with the notes and revert after a switch',()=>{
  const h=build({ancestry:'gremlin',heritage:idOf('Mitflit Gremlin')})
  assert.equal(h.size,'Небольшой')
  const before=calculatePF(h)
  assert.equal(before.folkHP,8)
  editPF(h,'heritage',idOf('Haniver Gremlin'))
  assert.equal(h.size,'Крошечный')
  assert.equal(calculatePF(h).hp,before.hp-2)
  assert.equal(calculatePF(h).swim,10)
  const bugbear=build({ancestry:'bugbear',heritage:idOf('Towering Bugbear')})
  assert.equal(bugbear.size,'Большой')
  editPF(bugbear,'heritage',idOf('Murd Bugbear'))
  assert.equal(bugbear.size,'Средний')
  assert.equal(calculatePF(bugbear).swim,10)
  assert.equal(calculatePF(build({ancestry:'nymph',heritage:idOf('Oceanid Nymph')})).swim,15)
})

test('old background Lore retains rank, Assurance and related choices without rewriting custom Lore',()=>{
  const current='Знание · Первый мир',old='Знание · First World Lore',background=idOf('Borderborn')
  const h=build({profession:'rogue',level:2,background,expert:current,skillFeat:'Уверенность · '+current,secondSkill:'Автоматическое знание'})
  const legacy={...h,originLore:'First World Lore',expert:old,skillFeat:'Уверенность · '+old}
  const copy=readPF(legacy)
  assert.equal(copy.expert,current)
  assert.equal(copy.skillFeat,'Уверенность · '+current)
  assert.equal(copy.secondSkill,'Автоматическое знание')
  assert.equal(legacy.expert,old)
  const fighter=build({level:3,background,'increases.3':current})
  const input={...fighter,originLore:'First World Lore',increases:{3:old}}
  const restored=readPF(input)
  assert.equal(restored.increases[3],current)
  assert.equal(input.increases[3],old)
  assert.equal(calculatePF(restored).checks.find(c=>c.key===current).rank,2)
  assert.deepEqual(readPF(restored),restored)
  const personal=build({'trained.0':old})
  assert.ok(readPF({...personal,trained:[old,...personal.trained.slice(1)]}).trained.includes(old))
})

test('inventory links, pack cost and light Bulk totals survive an offline round trip',()=>{
  const h=createPF(),id=idOf('Magic Mushroom (Bigger)'),start=calculatePF(h)
  assert.match(article(entry(id).key),/одурманенность 3/)
  for(let n=0;n<11;n++)assert.ok(packPF(h,id,1))
  const restored=readPF(h),d=calculatePF(restored)
  assert.equal(restored.bag[id],11)
  assert.equal(start.gold-d.gold,176)
  assert.equal(d.bulk,start.bulk+1)
  for(const html of [editor(restored,d,{step:6}),sheet(restored,d),sheet(restored,d,true)]){
    assert.match(html,/Волшебный гриб роста/)
    assert.match(html,/Нагрузка 1 \+ 1Л/)
    assert.ok(html.includes(entry(id).key))
  }
})
