import test from 'node:test'
import assert from 'node:assert/strict'
import {cpGuide,itemKey} from '../cp2020-book.js'
import {findEntries} from '../book.js'
import {catalog,editions} from '../cp2020-market.js'
import {weapons} from '../cp2020-weapons.js'
import {gear} from '../cp2020-gear.js'
import {cyberware} from '../cp2020-cyber.js'
import {chromebook} from '../cp2020-chromebook.js'
import {ukGear} from '../cp2020-uk-gear.js'
import {ukTravel} from '../cp2020-uk-travel.js'
import {ukGuide} from '../cp2020-uk.js'
import {ukCities} from '../cp2020-uk-cities.js'
import {ukRegions} from '../cp2020-uk-regions.js'
import {ukFactions} from '../cp2020-uk-factions.js'
import {ukNomads} from '../cp2020-uk-nomads.js'
import {gwGear,gwGuide} from '../cp2020-greenwar-guide.js'
import {vegasGuide} from '../cp2020-vegas-guide.js'
import {euGear} from '../cp2020-europe-gear.js'
import {euGuide} from '../cp2020-europe-guide.js'
import {nwGear} from '../cp2020-northwest-gear.js'
import {nwGuide} from '../cp2020-northwest-guide.js'
import {ncGear} from '../cp2020-nightcity-gear.js'
import {ncGuide} from '../cp2020-nightcity-guide.js'
import {tourGuide} from '../cp2020-eurotour-guide.js'

const {book,sections,sectionCounts}=cpGuide
const core='Основная книга',chrome='Chromebook № 1',uk='Грубое руководство по Великобритании'
const war='Зелёная война',vegas='Все рушится',eu='Путеводитель по Европе'
const nw='Северо-Западный проход',nc='Путеводитель по Найт-Сити',tour='Евротур'
// Локальные переводы: число страниц PDF и сдвиг от печатной страницы к PDF (с единицы).
// Проверяем границы ссылок без самих файлов, не смысловое соответствие тексту книг.
const pdf=new Map([
  [core,[256,3]],[chrome,[97,1]],[uk,[151,1]],[war,[63,0]],[vegas,[35,1]],
  [eu,[181,1]],[nw,[65,1]],[nc,[186,1]],[tour,[97,0]]
])
const supplements=new Map([
  ['uk',[uk,[...ukGuide,...ukCities,...ukRegions,...ukNomads,...ukFactions]]],
  ['greenwar',[war,gwGuide]],['vegas',[vegas,vegasGuide]],['europe',[eu,euGuide]],
  ['northwest',[nw,nwGuide]],['nightcity',[nc,ncGuide]],['eurotour',[core,tourGuide]]
])

test('CP2020 references use the nine translations and ordered print ranges within each PDF',()=>{
  const counts=sections.map(()=>0),sources=new Set()
  for(const [key,entry] of book){
    assert.equal(entry.key,key)
    assert.match(key,/^cp2020\/[^/]+\/[^/]+$/)
    counts[entry.type]++
    const {publication}=entry
    const [title,pages,...extra]=publication.split(', с. ')
    assert.ok(pdf.has(title)&&pages&&!extra.length,key+' '+publication)
    sources.add(title)
    const [length,offset]=pdf.get(title)
    let previous=0
    for(const range of pages.split(', ')){
      const message=key+' '+publication
      assert.match(range,/^[1-9]\d*(?:–[1-9]\d*)?$/,message)
      const [first,last=first]=range.split('–').map(Number)
      assert.ok(previous<first&&first<=last&&last+offset<=length,message)
      previous=last
    }
  }
  assert.deepEqual(sources,new Set(pdf.keys()))
  assert.deepEqual(counts,sectionCounts)
})

test('All CP2020 links resolve once and cross-section supplement links go both ways',()=>{
  for(const [key,{related}] of book){
    assert.equal(new Set(related).size,related.length,key)
    const slug=key.split('/')[1]
    for(const ref of related){
      const target=ref.split('/')[1],message=key+' → '+ref
      assert.notEqual(key,ref,message)
      assert.ok(book.has(ref),message)
      if(slug!==target&&(supplements.has(slug)||supplements.has(target))){
        assert.ok(book.get(ref).related.includes(key),message)
      }
    }
  }
})

test('Every equipment row retains its own edition and page in the market and guide filter',()=>{
  const bySource=new Map([
    [core,[...weapons,...gear,...cyberware]],[chrome,chromebook],[uk,[...ukGear,...ukTravel]],
    [war,gwGear],[eu,euGear],[nw,nwGear],[nc,ncGear]
  ])
  assert.deepEqual(new Set(editions),new Set(bySource.keys()))
  const ids=new Set()
  for(const [edition,items] of bySource){
    for(const item of items){
      const {id,page}=item
      assert.ok(id&&!ids.has(id),id)
      ids.add(id)
      assert.deepEqual(catalog.get(id),{...item,edition},id)
      const entry=book.get(itemKey(id))
      assert.equal(entry.itemId,id)
      assert.equal(entry.publication,edition+', с. '+page,id)
      for(const linked of item.links||[])assert.ok(entry.related.includes(itemKey(linked)),id+' → '+linked)
    }
    const found=findEntries(3,'',{edition},new Set(),cpGuide)
    assert.deepEqual(new Set(found.map(e=>e.key)),new Set(items.map(item=>itemKey(item.id))),edition)
  }
  assert.deepEqual(new Set(catalog.keys()),ids)
})

test('Player articles preserve their own citations and links without overwriting duplicate IDs',()=>{
  for(const [slug,[title,rows]] of supplements){
    const path=id=>'cp2020/'+slug+'/'+id
    const keys=new Set()
    for(const {id,name,publication,pages,links=[],items=[],skills=[],references=[],role} of rows){
      const key=path(id),entry=book.get(key)
      assert.ok(id&&!keys.has(key)&&entry,key)
      keys.add(key)
      assert.equal(entry.name,name,key)
      assert.equal(entry.publication,publication||title+', с. '+pages,key)
      const refs=[...links.map(path),...items.map(itemKey),...skills.map(s=>'cp2020/skill/'+s),
        ...references.map(ref=>'cp2020/'+ref)]
      if(role)refs.push('cp2020/role/'+role)
      for(const ref of refs)assert.ok(entry.related.includes(ref),key+' → '+ref)
    }
    assert.deepEqual(new Set([...book.keys()].filter(k=>k.startsWith(path('')))),keys,slug)
  }
})

test('Representative print citations include Eurotour material drawn from three different books',()=>{
  for(const [path,title,pages] of [
    ['item/net-worm',core,'142'],['rule/software',core,'167–170'],['rule/virtual',core,'158, 163, 170–174'],
    ['item/cb-av-9',chrome,'28'],['skill/culture',chrome,'74'],['uk/bristol',uk,'92'],
    ['greenwar/contract',war,'3–5'],['vegas/city',vegas,'5–8'],['europe/travel',eu,'146–149'],
    ['northwest/cold',nw,'58–59'],['nightcity/terminal',nc,'3, 182–184'],['nightcity/site-c3-9',nc,'148'],
    ['eurotour/programme',tour,'27–28'],['eurotour/travel',eu,'9–10, 146–149'],['eurotour/stage',core,'45–53']
  ])assert.equal(book.get('cp2020/'+path)?.publication,title+', с. '+pages,path)
})
