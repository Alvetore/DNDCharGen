import test from 'node:test'
import assert from 'node:assert/strict'
import {createPF,editPF,calculatePF,readPF,nextTurn,limit} from '../pf2.js'
import {peoples,versatileHeritages,folkFeats} from '../pf2-folk.js'
import {pfGuide} from '../pf2-book.js'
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
