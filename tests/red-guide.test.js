import test from 'node:test'
import assert from 'node:assert/strict'
import {prepareRedGuide} from '../red-guide.js'
import {market} from '../red-market.js'
import {arcana} from '../red-tarot.js'
import {apps} from '../red-agents.js'
import {ALL,SAVED,entryFor,guideFor,findEntries,dndGuide} from '../book.js'
import {pfGuide} from '../pf2-base.js'
import {article,referenceHome,referenceRows,reference,referenceFilters} from '../views.js'
import {emptySystem} from '../red-views.js'

const guide=prepareRedGuide()
const search=(text,type=ALL,filter={})=>findEntries(type,text,filter,new Set(),guide)
test('RED guide · Edgerunners articles, book filters and links to the shop',()=>{
  assert.equal(guide.sections[12],'Бегущие по Грани')
  assert.equal(search('',12,{group:'Скрипты'}).length,11)
  assert.equal(search('',12,{source:'Руководство Бегущего по Грани'}).length,148)
  assert.equal(search('',12,{group:'Герои Бегущих по Грани'}).length,9)
  assert.equal(search('Смешер',12,{group:'Герои Бегущих по Грани'})[0].name,'Адам Смешер')
  assert.equal(search('',9,{source:'Бегущие по Грани'}).length,17)
  assert.equal(search('',11,{source:'Бегущие по Грани'}).length,10)
  assert.equal(search('',10,{source:'Улучшения киберимплантов'}).length,9)
  assert.ok(entryFor('red/12/armory11').related.includes('red/11/neuroport'))
  assert.match(referenceFilters(12,guide),/Руководство Бегущего по Грани/)
  for(const entry of search('',12))assert.match(entry.publication,/стр\. \d+/)
})
test('RED guide uses the shared sections, thumbnails, article reader and isolated shelf',()=>{
  assert.equal(prepareRedGuide(),guide)
  assert.equal(guide.book.size,guide.sectionCounts.reduce((n,x)=>n+x))
  assert.equal(new Set(guide.sectionOrder).size,13)
  for(const entry of guide.book.values()){
    assert.equal(entryFor(entry.key),entry)
    assert.equal(guideFor(entry.key),guide)
    assert.ok(!dndGuide.book.has(entry.key)&&!pfGuide.book.has(entry.key))
    for(const key of entry.related)assert.ok(guide.book.has(key),key)
    const html=article(entry.key)
    assert.match(html,/Cyberpunk RED/)
    assert.doesNotMatch(html,/адаптация 5e14|undefined|NaN|\[object Object\]/)
  }
  for(const system of ['red','pf2e','dnd5e24']){
    assert.match(reference(system),new RegExp('value="'+system+'" selected'))
  }
  for(const home of [emptySystem(),referenceHome([],new Set(),guide)]){
    for(const type of guide.sectionOrder)assert.ok(home.includes('data-action="refType" data-value="'+type+'"'))
    assert.equal(home.match(/class="cover redBookArt"/g).length,13)
  }
})
test('RED search indexes abilities, rules and full card text, recents and bookmarks',()=>{
  assert.equal(search('харизматическое влияние')[0].name,'Рокербой')
  assert.equal(search('боевое чутье')[0].name,'Соло')
  assert.ok(search('смертельном',5).some(e=>e.name==='Стабилизация'))
  for(const card of arcana)assert.ok(search(card.name,2).some(e=>e.name.includes(card.name)))
  for(const app of Object.values(apps))assert.ok(search(app.name,3).some(e=>e.name===app.name))
  const solo=search('Соло',0)[0],saved=new Set([solo.key])
  assert.deepEqual(findEntries(SAVED,'',{},saved,guide),[solo])
  assert.match(referenceRows([solo],saved),/Убрать из закладок/)
  const home=referenceHome([solo.key],saved,guide)
  assert.match(home,/Закладки/)
  assert.match(home,/Недавно открывали/)
  assert.equal(home.match(/data-action="read" data-value="red\/0\/solo"/g).length,2)
})
test('RED guide includes market variants and filters skills and implants without a hero',()=>{
  for(const row of market){
    const type=row.choices[0].cyber?11:guide.book.has('red/9/'+row.id)?9:10
    const item=entryFor('red/'+type+'/'+row.id)
    assert.equal(item.name,row.name)
    assert.ok(item.fields.Цена.includes('eb'))
    for(const choice of row.choices)if(row.choices.length>1&&choice.label)assert.ok(item.full.includes(choice.label))
  }
  assert.match(referenceFilters(11,guide),/Нейроимпланты/)
  const [implant]=search('Керензиков',11,{group:'Нейроимпланты'})
  assert.match(article(implant.key),/инициатив/)
  assert.equal(search('Керензиков',11,{group:'Кибераудио'}).length,0)
  assert.match(referenceFilters(4,guide),/Все ХАР/)
  assert.ok(search('акробатика',4,{stat:'ЛВК'}).length)
  assert.equal(search('акробатика',4,{stat:'ИНТ'}).length,0)
})
