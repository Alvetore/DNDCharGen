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

test('all player titles are localized and authored summaries keep stable pack identifiers',()=>{
  assert.equal(new Set(rows.map(([id])=>id)).size,555)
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
