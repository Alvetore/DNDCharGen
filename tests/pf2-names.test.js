import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide as guide} from '../pf2-book.js'
import {foldPF} from '../pf2-base.js'
import {alternateNames,searchNames} from '../pf2-atlas.js'
import {abilities,armor,backgrounds,classes,kit,peoples,spells,versatileHeritages} from '../pf2-play.js'
import {deities,paths} from '../pf2-tables.js'
import {animals} from '../pf2-companion-data.js'
import {findEntries,SAVED} from '../book.js'
import {article,referenceRows,esc} from '../views.js'
import {createPF,editPF,calculatePF,readPF} from '../pf2.js'
import {spellPicker} from '../pf2-magic-views.js'
import {editor,sheet} from '../pf2-views.js'

const get=id=>guide.book.get('pf/'+id)
const search=(type,q,f={},saved)=>findEntries(type,q,f,saved,guide)

test('all displayed PF2R titles resolve and every offline article link has a local target',()=>{
  let links=0
  for(const e of guide.all){
    if(e.otherName)assert.ok(search(e.type,e.otherName).includes(e),e.key)
    const html=article(e.key)
    for(const [,id] of html.matchAll(/data-action="read"[^>]*?data-value="([^"]+)"/g)){
      assert.ok(guide.book.has(id),e.key+' → '+id)
      links++
    }
  }
  assert.ok(links>=129535)
})

test('PF2 display titles agree across selectable data, character references and the guide',()=>{
  const check=(id,name)=>assert.equal(get(id)?.name,name,id)
  for(const p of Object.values(peoples)){
    check(p.ref,p.name)
    for(const [id,h] of Object.entries(p.heritages))check(id,h.name)
  }
  for(const [id,h] of Object.entries(versatileHeritages))check(id,h.name)
  for(const [id,b] of Object.entries(backgrounds))check(b.ref||'origin/'+id,b.name)
  for(const c of Object.values(classes))check(c.ref,c.name)
  for(const [id,name] of Object.values(paths).flat())check(id,name)
  for(const list of [abilities,animals])for(const [id,[name]] of Object.entries(list))check(id,name)
  for(const list of [spells,deities])for(const [id,e] of Object.entries(list))check(id,e.name)
  for(const w of Object.values(kit)){
    if(w.ref==='attack')continue // Кулак uses the Strike action.
    check(w.ref,w.name)
  }
  for(const a of Object.values(armor))check(a.ref||'gear/none',a.name)
})

test('PF2R spelling corrections stay searchable without presenting them as rule titles',()=>{
  assert.equal(Object.keys(alternateNames).length,1269)
  assert.equal(Object.keys(searchNames).length,117)
  assert.equal(Object.keys(searchNames).filter(k=>k.startsWith('ac/')).length,105)
  for(const [id,q] of Object.entries(searchNames)){
    const e=get(id)
    assert.equal(e.lookupName,q)
    assert.equal(e.otherName,undefined)
    assert.ok(search(e.type,q).includes(e),id)
    assert.ok(!article(e.key).includes('PF2R · '+esc(q)),id)
  }
  for(const [q,id] of [['Атнтрополог Белькзена','db/zAE9QOrE4DzEFS1Y'],['Урон клятв','db/ZFWmfZezeJDWSMFA'],
    ['Совместное ремесло [Player Core]','talent5135'],['Дерганный','feat1424'],['Лихач','ac/Pa0h9IoePPvnEvUn']]){
    const e=get(id)
    assert.equal(search(e.type,q)[0],e)
    assert.deepEqual(search(SAVED,q,{},new Set([e.key])),[e])
  }
  assert.equal(search(17,'Преимущество поддержки (Акула)')[0].en,'Shark Support Benefit')
  assert.equal(search(17,'Преимущество поддержки (Акула)',{group:'Верный зверь'})[0].en,'Shark')
})

test('different actors, ancestry feats and meanings remain separate across the 22 reviewed exceptions',()=>{
  const excluded={
    'db/i6y4DiKvqitdE0PW':'Шустрый','db/22X8QMu7Z1mJzNWC':'Быстрый беженец',
    'db/MoZX4RTMYe8HelV0':'Плавающий маскировочный укрытие',
    'db/5DuBTf37u88IrphJ':'(Вампир, Веталаран) Уязвимости вампира','db/SEzkqVJxr2eJDsuJ':'(Гуль) Вонь',
    h323:'Хобгоблин курильщик',talent5167:'Легендарный шифровальщик',feat3351:'Взвешенная кукла',
    feat3352:'Забросить и поджечь',feat4400:'Каменщик',feat5754:'Находящий духов',
    'ac/IoWvKP6WDijlkrin':'Сбить с ног','ac/xssFjTXqGlsaddvl':'Захват живьём'
  }
  for(const [id,label] of Object.entries(excluded)){
    const e=get(id)
    assert.equal(e.lookupName,undefined,id)
    assert.equal(e.otherName,undefined,id)
    assert.ok(search(e.type,e.en).includes(e),id)
    assert.ok(!search(e.type,label).includes(e),id)
  }
  assert.equal(search(22,'(Гаст) Вонь')[0].en,'(Ghast) Stench')
  assert.equal(search(17,'Сбить с ног')[0].en,'Takedown')
})

test('edition filters use the record and preserve unmarked entries independently of license',()=>{
  const counts={}
  for(const e of guide.all)counts[e.edition]=(counts[e.edition]||0)+1
  assert.deepEqual(counts,{'Без отметки':440,Remaster:18080,Legacy:9000})
  for(const t of guide.sectionOrder){
    const cards=guide.byType[t],editions=new Set(cards.map(e=>e.edition))
    const filter=guide.filters[t].find(f=>f[0]==='edition')
    if(editions.size===1){assert.equal(filter,undefined);continue}
    assert.deepEqual(new Set(filter[2]),editions)
    for(const edition of editions){
      assert.deepEqual(search(t,'',{edition}).map(e=>e.key),cards.filter(e=>e.edition===edition).map(e=>e.key))
    }
  }
  const ardande=get('ardande'),crystal=get('db/V2IIQlLvYdarBh5N')
  assert.deepEqual([ardande.license,ardande.edition],['OGL','Remaster'])
  assert.deepEqual([crystal.license,crystal.edition],['ORC','Legacy'])
  assert.equal(get('gm-camp').edition,'Без отметки')
  for(const e of guide.all.filter(e=>e.name.includes('[Legacy]')))assert.equal(e.edition,'Legacy',e.key)
})

test('seven reviewed Remaster articles keep their book, license and direct AoN references offline',()=>{
  const dark='Pathfinder Dark Archive (Remastered)',vault='Pathfinder Treasure Vault (Remastered)'
  for(const [id,title,page,license,path,rule] of [
    ['db/eUv2L0CLidxtA3sh',dark,57,'ORC','Feats.aspx?ID=8412',/все эффекты черты исчезают/],
    ['db/UA3iZTAZrugKClKE',dark,28,'OGL','Feats.aspx?ID=8342',/1к6 рубящего урона за ранг/],
    ['db/MUwIeDV0pBtqeU3p',dark,57,'ORC','Feats.aspx?ID=8415',/вражеского умения/],
    ['db/TXXrkkFfNSWgHrn5',dark,184,'ORC','Feats.aspx?ID=8481',/легенда в Мистицизме.*Действовать в это время вы не можете/s],
    ['db/emh9kvqSJtxTX8He',vault,10,'OGL','Armor.aspx?ID=18',/Нагрузкой до 3 вместо 2/],
    ['db/q11aZe8Gc09QkP0y',vault,196,'OGL','Equipment.aspx?ID=2401',/Внимание \+30 · Воля \+30/],
    ['ac/kKbXAP5Vk6iYC98b','Pathfinder Player Core',209,'ORC','AnimalCompanions.aspx?ID=75',/неточное обоняние 30 фт/]
  ]){
    const e=get(id),html=article(e.key)
    assert.deepEqual([e.edition,e.publication,e.sourceBook,e.license,e.sourcePage],['Remaster',title,title,license,page],id)
    assert.equal(e.original,'https://2e.aonprd.com/'+path)
    assert.ok(html.includes('href="'+e.original+'"')&&html.includes('Оригинал')&&html.includes(title+' · стр. '+page),id)
    assert.doesNotMatch(html,/Сверьте правило с книгой/)
    assert.match(html,rule)
    assert.ok(search(e.type,e.en,{edition:'Remaster'}).includes(e))
  }
  const buckle=get('db/emh9kvqSJtxTX8He'),storage=get('db/AiYlhL35OEtkqsHo')
  assert.ok(buckle.related.includes(storage.key)&&storage.related.includes(buckle.key))
})

test('ambiguous Russian titles are distinguishable before opening a result',()=>{
  const rows=guide.all.filter(e=>e.nameHint)
  assert.equal(rows.length,241)
  assert.equal(new Set(rows.map(e=>[e.type,foldPF(e.name),e.nameHint,e.detail].join('/'))).size,rows.length)
  for(const e of rows)assert.ok(referenceRows([e],new Set()).includes(esc(e.nameHint)),e.key)
  const messages=search(11,'Послание',{edition:'Remaster',sourceBook:'Pathfinder Player Core'})
  assert.deepEqual(messages.slice(0,2).map(e=>e.nameHint),['Message','Sending'])
  assert.equal(search(11,'Громовой удар',{sourceBook:'Pathfinder Impossible Magic'})[0].en,'Thunderous Strike')
  assert.deepEqual(search(9,'Внезапная атака').slice(0,2).map(e=>e.en),['Surprise Attack','Sneak Attack'])
  assert.equal(search(8,'Dissolution’s Clarity')[0].key,'pf/feat6955')
  assert.equal(search(8,'Кукла‑скалолаз')[0].key,'pf/feat3351')
})

test('Web stays at rank two in a saved spellbook and loses the wrong Legacy label everywhere',()=>{
  const id='db/9s5tqqXNzcoKamWx',web=get(id)
  assert.equal(web.edition,'Remaster')
  assert.equal(search(11,'Паутина [Legacy]')[0],web)
  assert.ok(!search(11,'Паутина',{edition:'Legacy'}).includes(web))
  assert.equal(spells[id].name,'Паутина')
  assert.equal(spells[id].rank,2)
  assert.match(article(web.key),/Remaster.*Web/s)
  for(const e of guide.all)assert.doesNotMatch([e.name,e.full,e.brief,...Object.values(e.fields)].join(' '),/Паутина (?:\[Legacy\]|\(прежняя версия\))/)
  const h=createPF()
  editPF(h,'profession','wizard')
  editPF(h,'level',5)
  const slot=h.magic.bookRanks.indexOf(2)
  h.magic.book[slot]=id
  h.refs=[web.key]
  const saved=readPF(JSON.parse(JSON.stringify(h))),d=calculatePF(saved)
  assert.equal(saved.magic.book[slot],id)
  assert.deepEqual(saved.refs,[web.key])
  for(const html of [spellPicker(saved,'book.'+slot),editor(saved,d,{step:9}),sheet(saved,d),sheet(saved,d,true)]){
    assert.match(html,/Паутина/)
    assert.doesNotMatch(html,/Паутина \[Legacy\]/)
  }
})
