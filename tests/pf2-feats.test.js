import test from 'node:test'
import assert from 'node:assert/strict'
import {createPF,editPF,calculatePF,readPF,nextTurn,limit} from '../pf2.js'
import {peoples,versatileHeritages,folkFeats} from '../pf2-folk.js'
import {pfGuide} from '../pf2-book.js'
import {alternateNames,ancestrySpells} from '../pf2-atlas.js'
import {article as renderArticle,referenceRows} from '../views.js'
import {findEntries} from '../book.js'
import {editor,sheet} from '../pf2-views.js'

function make(ancestry,heritage){
  const h=createPF()
  editPF(h,'ancestry',ancestry)
  if(heritage)editPF(h,'heritage',heritage)
  return h
}
function pick(h,key){
  editPF(h,'ancestryFeat',key)
  assert.equal(h.ancestryFeat,key)
  assert.deepEqual(readPF(JSON.parse(JSON.stringify(h))),h)
  return calculatePF(h)
}
const article=id=>pfGuide.book.get('pf/'+id)

test('alternative translations keep distinct rules and saved IDs when names overlap',()=>{
  assert.equal(Object.keys(alternateNames).length,1269)
  for(const [id,title] of Object.entries(alternateNames)){
    assert.equal(article(id).otherName,title,id)
    assert.notEqual(article(id).name,title,id)
  }
  const search=(type,q,filter={},saved)=>findEntries(type,q,filter,saved,pfGuide)
  const hits=search(9,'Внезапная атака')
  assert.deepEqual(hits.slice(0,2).map(e=>e.en),['Surprise Attack','Sneak Attack'])
  const html=referenceRows(hits,new Set(),null,'Внезапная атака')
  assert.match(html,/Surprise Attack · В первом раунде/)
  assert.match(html,/Sneak Attack · Подходящий Удар/)
  assert.match(renderArticle('pf/sneak-attack',false),/PF2R · Внезапная атака/)
  assert.ok(article('sneak-attack').related.includes('pf/surprise'))
  assert.match(article('sneak-attack').full,/17–20\t4к6/)
  assert.deepEqual(search(8,'Быстрое восстановление').slice(0,3).map(e=>e.en).sort(),['Bounce Back','Fast Recovery','Quick Recovery'])
  assert.equal(search(8,'Быстрое восстановление',{group:'Общая'})[0].en,'Fast Recovery')
  assert.deepEqual(search(-2,'Внезапная атака',{},new Set(['pf/sneak-attack'])).map(e=>e.key),['pf/sneak-attack'])
  assert.equal(search(11,'плавное падение')[0].en,'Gentle Landing')
  assert.equal(search(5,'Зимний коточеловек')[0].en,'Winter Catfolk')
  assert.equal(search(6,'Полевой врач')[0].en,'Field Medic')
  assert.equal(article('db/ZFWmfZezeJDWSMFA').otherName,undefined)
  assert.equal(article('db/SEzkqVJxr2eJDsuJ').otherName,undefined)
})

test('ancestry frequency and cost appear once in the builder, sheet, print and linked rules',()=>{
  const h=make('sprite'),d=pick(h,'feat9639')
  for(const html of [editor(h,d,{step:0}),sheet(h,d),sheet(h,d,true)]){
    assert.match(html,/◆ Одно действие · Раз в раунд · Совершите Полёт/)
    assert.doesNotMatch(html,/Раз в раунд · Раз в раунд/)
  }
  const limit=k=>article('feat'+k).fields['Частота']
  assert.equal(limit(6835),'После 10 минут в обычном облике')
  assert.equal(limit(3940),'Каждое заклинание раз в день')
  assert.equal(limit(5349),'Одно из двух заклинаний раз в день')
  assert.equal(limit(4437),'Дважды в неделю')
  assert.equal(limit(4566),undefined)
  assert.equal(Object.values(folkFeats).filter(e=>e.frequency).length,381)
  assert.equal(article('feat6888').name,'Горловой карман')
  const nagaji=make('nagaji')
  pick(nagaji,'feat6888')
  assert.equal(findEntries(8,'защечный карман',{},new Set(),pfGuide)[0].key,'pf/feat6888')
})

test('ancestry references link the exact spell or ritual rather than a namesake',()=>{
  assert.equal(Object.keys(ancestrySpells).length,230)
  for(const [id,refs] of Object.entries(ancestrySpells)){
    const feat=article(id)
    assert.equal(feat.group,'Народ')
    for(const ref of refs){
      assert.ok([11,13].includes(article(ref).type),ref)
      assert.equal(feat.related.filter(key=>key==='pf/'+ref).length,1,id)
    }
  }
  assert.ok(article('feat3099').related.includes('pf/invisibility'))
  assert.ok(article('feat3099').related.includes('pf/blur'))
  assert.ok(article('feat4313').related.includes('pf/db/Qj36ramjkoKE8kzJ'))
  assert.equal(article('db/Qj36ramjkoKE8kzJ').type,1)
  assert.ok(!article('feat4313').related.includes('pf/db/AvUDguV71UG7srSj'))
  assert.ok(article('feat5316').related.some(key=>pfGuide.book.get(key).type===13))
})

test('ancestry catalog has unique IDs and one first-level pool per owner, with links both ways',()=>{
  const all=Object.values(folkFeats)
  assert.equal(new Set(all.map(x=>x.id)).size,1237)
  assert.deepEqual([1,5,9,13,17].map(l=>all.filter(x=>x.level===l).length),[445,277,243,165,107])
  for(const [key,f] of Object.entries(folkFeats)){
    const entry=article(key)
    assert.equal(entry.original,'https://2e.aonprd.com/Feats.aspx?ID='+f.id)
    assert.match(entry.brief,/[а-яё]/i,key)
    assert.doesNotMatch(f.req||'',/[a-z]/i,key)
    for(const k of f.owners){
      if(k==='all')continue
      const owner=peoples[k]||versatileHeritages[k]
      assert.equal(owner.feats[key],f.level===1?f:undefined)
      assert.ok(article(peoples[k]?'folk/'+k:k).related.includes(entry.key))
    }
    for(const pre of f.requires||[]){
      assert.ok(entry.related.includes('pf/'+pre))
      assert.ok(article(pre).related.includes(entry.key))
    }
  }
  for(const audience of ['Леший','Яогуай','Арданде']){
    const found=findEntries(8,'Caustic Nectar',{level:'1',audience},new Set(),pfGuide)
    assert.deepEqual(found.map(e=>e.key),['pf/feat7612'])
  }
  assert.equal(article('feat2442').fields['Частота'],'Раз в день')
  assert.match(article('feat8068').full,/1к4 раунда/)
  assert.equal(article('feat8068').fields['Применение'],'◆◆ Два действия')
})

test('kobold heritage, ancestry search, blocked options and direct sheet links',()=>{
  const h=make('kobold','h333')
  const d=calculatePF(h)
  assert.ok(!d.feats.feat8068)
  assert.match(d.blocked.feat8068.reason,/Драконочешуйчатый/)
  for(const step of [0,5]){
    const html=editor(h,d,{step})
    assert.match(html,/data-search="pfFeats"/)
    assert.match(html,/Недоступны/)
    assert.doesNotMatch(html,/option value="feat8068"/)
  }
  editPF(h,'heritage','h334')
  const breath=pick(h,'feat8068')
  assert.match(sheet(h,breath),/data-value="pf\/feat8068"/)
  assert.ok(!breath.feats.feat8072)
  editPF(h,'heritage','h333')
  assert.notEqual(h.ancestryFeat,'feat8068')
  const hero=make('leshy','h265')
  assert.ok(!calculatePF(hero).feats.feat7612)
  editPF(hero,'heritage','ardande')
  pick(hero,'feat7612')
  editPF(hero,'ancestry','yaoguai')
  editPF(hero,'heritage','h412')
  assert.ok(!calculatePF(hero).feats.feat7612)
  editPF(hero,'heritage','h416')
  pick(hero,'feat7612')
})

test('a prerequisite cannot be granted by the chosen feat and repeated training survives reload',()=>{
  const h=make('kobold','h333')
  assert.ok(!calculatePF(h).feats.feat5617)
  editPF(h,'trained.0','Ремесло')
  const before=h.trained.length
  const d=pick(h,'feat5617')
  assert.equal(h.trained.length,before+1)
  assert.ok(d.checks.find(c=>c.key==='Ремесло').rank)
  editPF(h,'trained.0','Медицина')
  assert.notEqual(h.ancestryFeat,'feat5617')
  assert.ok(!calculatePF(h).feats.feat5617)
  editPF(h,'heritage','h334')
  const lore=pick(h,'feat8066')
  assert.ok(lore.checks.some(c=>c.key==='Знание · Драконы'))
  assert.ok(lore.trainingInfo.locked.includes(h.folkSkill))
  assert.ok(lore.trainingInfo.locked.includes('Запугивание'))
})

test('extra first-level choices stack, remain distinct at level two and disappear after a change',()=>{
  const h=make('human','versatile')
  assert.ok(!calculatePF(h).feats.feat4474)
  const general=pick(h,'feat4476')
  assert.equal(general.speed,30)
  assert.equal(general.hp,21)
  assert.notEqual(h.general,h.bonusGeneral)
  editPF(h,'general','tough')
  assert.equal(h.bonusGeneral,'fleet')
  editPF(h,'level',2)
  for(const job of ['fighter','rogue']){
    editPF(h,'profession',job)
    const d=pick(h,'feat4478')
    assert.equal(h.bonusGeneral,'')
    assert.equal(new Set(d.classFeats).size,3)
    assert.ok(!d.c.feats[h.bonusClass][2])
    editPF(h,'classFeat',h.bonusClass)
    assert.equal(new Set(calculatePF(h).classFeats).size,3)
  }
  assert.equal(pick(h,'aid').classFeats.length,2)
  assert.equal(h.bonusClass,'')
  editPF(h,'heritage','aiuvarin')
  assert.equal(pick(h,'feat4568').vision,'Ночное зрение')
  editPF(h,'elfHeritage','h435')
  assert.equal(calculatePF(h).swim,30)
  assert.equal(pick(h,'aid').swim,undefined)
})

test('movement eligibility uses intrinsic speeds before applying the selected feat',()=>{
  const h=make('awakened-animal','h289')
  assert.ok(calculatePF(h).feats.feat5304)
  assert.equal(pick(h,'feat5303').swim,10)
  editPF(h,'heritage','h291')
  assert.ok(!calculatePF(h).feats.feat5303)
  assert.ok(!calculatePF(h).feats.feat5304)
  assert.ok(!calculatePF(h).feats.feat5300)
  editPF(h,'adaptation','aquatic')
  assert.equal(pick(h,'feat5300').speed,20)
  editPF(h,'adaptation','land')
  assert.notEqual(h.ancestryFeat,'feat5300')
  pick(h,'feat5302')
  editPF(h,'featChoice','Ночное зрение')
  assert.equal(calculatePF(h).vision,'Ночное зрение')
  assert.deepEqual(readPF(h),h)
})

test('permanent effects apply only while the matching feat is active',()=>{
  const h=make('dwarf','rock')
  pick(h,'feat4387')
  h.fear=3
  nextTurn(h)
  assert.equal(h.fear,1)
  const n=make('human','nephilim')
  assert.equal(pick(n,'feat4552').speed,30)
  pick(n,'feat4543')
  assert.equal(limit(n),5)
  assert.equal(pick(n,'feat7202').swim,10)
  assert.equal(limit(n),4)
  editPF(n,'featChoice','Лазание')
  assert.equal(calculatePF(n).climb,10)
  const a=make('automaton','h184')
  const plating=pick(a,'feat3095')
  assert.equal(plating.a.bonus,3)
  assert.equal(plating.a.cap,1)
  assert.equal(plating.natural,'feat3095')
  const b=make('human','dragonblood')
  editPF(b,'armor','none')
  assert.equal(pick(b,'feat5735').a.bonus,1)
  editPF(b,'armor','breastplate')
  assert.equal(calculatePF(b).a.bonus,4)
  const dragon=make('dragonet')
  pick(dragon,'feat8049')
  assert.equal(dragon.size,'Небольшой')
  pick(dragon,'feat8048')
  assert.equal(dragon.size,'Крошечный')
})
