import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {peoples,versatileHeritages} from '../pf2-data.js'
import {calculatePF,createPF,editPF,readPF,heritageOptions,limit,recoveryDC} from '../pf2.js'
import {findEntries} from '../book.js'
import {pfGuide} from '../pf2-book.js'
import {editor} from '../pf2-views.js'
import {standardPortrait} from '../views.js'
import {orc,ogl} from '../pf2-licenses.js'

function make(ancestry,heritage){
  const h=createPF()
  editPF(h,'ancestry',ancestry)
  editPF(h,'heritage',heritage)
  return h
}

test('PF2.ru ancestry index, universal heritages and Player Core 2 classes are searchable offline',()=>{
  const roster='Автоматон|Атамару|Ваянг|Гном|Гоблин|Дварф|Дракончик|Йотунорождённый|Кентавр|Кицунэ|Кобольд|Котолюд|Крысолюд|Кукла|Леший|Людоящер|Мерфолк|Минотавр|Нагаджи|Орк|Полурослик|Пробуждённое животное|Самсаран|Сарангай|Скелет|Спрайт|Сурки|Тануки|Трипки|Тэнгу|Хобгоблин|Холо|Человек|Эльф|Якша|Яогуай'
  const universal='Арданде|Аюварин|Дампир|Драконорождённый|Дромаар|Ненасытный|Нефилим|Подменыш|Сумеречный|Талос'
  assert.deepEqual(Object.values(peoples).map(x=>x.name).sort(),roster.split('|').sort())
  assert.deepEqual(Object.values(versatileHeritages).map(x=>x.name).sort(),universal.split('|').sort())
  assert.equal(pfGuide.sectionCounts[4],54)
  assert.equal(pfGuide.sectionCounts[5],357)
  assert.equal(pfGuide.sectionCounts[7],29)
  const search=(type,q,f={})=>findEntries(type,q,f,new Set(),pfGuide)
  assert.equal(search(5,'',{folk:'Универсальная'}).length,18)
  assert.equal(search(5,'',{folk:'Универсальная',access:'Базовый набор'}).length,10)
  assert.equal(search(5,'',{folk:'Эльф'}).length,8)
  assert.equal(search(4,'Awakened Animal')[0].source,'https://pf2.ru/ancestries/awakened%20animal?tab=details')
  assert.equal(search(5,'Древний эльф')[0].source,'https://pf2.ru/ancestries/elf?tab=heritages')
  assert.equal(search(5,'Dragonblood')[0].source,'https://pf2.ru/heritages/dragonblood')
  assert.equal(search(7,'Monk')[0].name,'Монах')
})

test('all legal ancestry, heritage and supported feat combinations save, reload and link to matching articles',()=>{
  const portraits=new Set()
  for(const [id,r] of Object.entries(peoples)){
    for(const style of ['male','female'])portraits.add(standardPortrait(r.art,style))
    for(const key of Object.keys(heritageOptions(id))){
      const h=make(id,key)
      assert.equal(h.heritage,key)
      for(const f of Object.keys(calculatePF(h).feats)){
        editPF(h,'ancestryFeat',f)
        assert.equal(h.ancestryFeat,f)
        const d=calculatePF(h)
        assert.equal(pfGuide.book.get('pf/'+key).name,d.heritage.name)
        assert.equal(pfGuide.book.get('pf/'+f).name,d.feat.name)
        assert.equal(h.trained.length,d.trainingInfo.count)
        assert.equal(new Set([...h.trained,...d.trainingInfo.locked]).size,h.trained.length+d.trainingInfo.locked.length)
        assert.deepEqual(readPF(JSON.parse(JSON.stringify(h))),h)
        assert.ok([d.ac,d.speed,d.hp,...d.checks.map(x=>x.bonus)].every(Number.isFinite))
      }
    }
  }
  assert.equal(portraits.size,72)
})

test('universal heritages replace regular benefits, expand feat selection and never downgrade sight',()=>{
  const h=make('human','aiuvarin')
  editPF(h,'ancestryFeat','nimble')
  assert.equal(calculatePF(h).speed,30)
  assert.equal(calculatePF(h).vision,'Сумеречное зрение')
  editPF(h,'heritage','dromaar')
  assert.notEqual(h.ancestryFeat,'nimble')
  assert.ok(calculatePF(h).feats.ferocity)
  editPF(h,'ancestryFeat','feat4572')
  assert.equal(calculatePF(h).vision,'Ночное зрение')
  editPF(h,'ancestry','elf')
  editPF(h,'heritage','dhampir')
  assert.equal(calculatePF(h).vision,'Ночное зрение')
  editPF(h,'ancestry','goblin')
  editPF(h,'heritage','aiuvarin')
  assert.equal(calculatePF(h).vision,'Ночное зрение')
  editPF(h,'heritage','skilled')
  assert.equal(h.heritage,'unbreakable')
  assert.equal(calculatePF(h).folkHP,10)
  assert.notEqual(make('skeleton','duskwalker').heritage,'duskwalker')
  assert.ok(!calculatePF(make('halfling','h257')).feats.luck)
})

test('size-dependent HP, alternate movement, aquatic animals and land speed of zero survive JSON',()=>{
  const h=make('awakened-animal','h288')
  for(const [size,hp] of [['Крошечный',6],['Небольшой',6],['Средний',8],['Большой',10]]){
    editPF(h,'size',size)
    assert.equal(calculatePF(h).folkHP,hp)
    assert.equal(calculatePF(h).climb,20)
  }
  editPF(h,'heritage','h291')
  editPF(h,'adaptation','aquatic')
  assert.equal(calculatePF(h).speed,0)
  assert.equal(calculatePF(h).swim,30)
  assert.deepEqual(readPF(h),h)
  editPF(h,'heritage','nephilim')
  assert.equal(calculatePF(h).swim,20)
  editPF(h,'ancestry','merfolk')
  assert.equal(h.adaptation,'')
  assert.equal(calculatePF(h).speed,5)
  assert.equal(calculatePF(h).swim,25)
  assert.equal(make('sprite','h482').size,'Небольшой')
  assert.equal(make('minotaur','h305').size,'Средний')
})

test('heritage adjustments affect saves, recovery, armor, training, languages and boosts only when active',()=>{
  const cat=make('catfolk','h317')
  cat.dying=3
  assert.equal(limit(cat),5)
  assert.equal(recoveryDC(cat),10)
  const robot=make('automaton','h438')
  assert.equal(calculatePF(robot).hp,23)
  assert.equal(recoveryDC(robot),9)
  const c=make('centaur','h296')
  assert.equal(calculatePF(c).saves[1],7)
  const n=make('nagaji','h218')
  assert.equal(calculatePF(n).a.name,'Чешуя')
  assert.equal(calculatePF(n).gold,12)
  editPF(n,'profession','rogue')
  assert.equal(calculatePF(n).ac,15)
  editPF(n,'heritage','h220')
  assert.equal(calculatePF(n).a.name,'Кожаный доспех')
  const k=make('kobold','h374')
  editPF(k,'mighty',1)
  editPF(k,'traditional',1)
  assert.equal(calculatePF(k).mods[3],-1)
  assert.equal(calculatePF(k).mods[0],4)
  editPF(k,'heritage','h373')
  assert.equal(k.mighty,false)
  assert.match(calculatePF(k).languages,/драконий/)
  const s=make('sarangay','h394')
  editPF(s,'heritageSkill','Ремесло')
  assert.ok(calculatePF(s).trainingInfo.locked.includes('Ремесло'))
  assert.match(editor(s,calculatePF(s),{step:0}),/optgroup label="Универсальные"/)
})

test('version 1 heroes still load and invalid ancestry fields cannot add foreign benefits',()=>{
  const h=make('orc','scar')
  for(const k of ['size','mighty','adaptation','folkSkill','folkLore','heritageSkill','loreOne','loreTwo'])delete h[k]
  const loaded=readPF(h)
  assert.equal(loaded.heritage,'scar')
  assert.equal(calculatePF(loaded).hp,24)
  const invalid=readPF({...h,heritage:'__proto__',ancestryFeat:'constructor',size:'Большой',folkSkill:'Ремесло',adaptation:'aquatic'})
  assert.deepEqual(invalid,loaded)
  assert.throws(()=>readPF({...h,ancestry:'constructor'}))
})
test('bundled notices match the repository licenses',()=>{
  for(const [name,body] of [['ORC',orc],['OGL',ogl]]){
    assert.equal(readFileSync(new URL('../'+name+'.md',import.meta.url),'utf8').replaceAll('\r','').trim(),body)
  }
})
