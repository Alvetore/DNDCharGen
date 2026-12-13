import test from 'node:test'
import assert from 'node:assert/strict'
import {ALL,SAVED,book,guideFor,findEntries} from '../book.js'
import {pfGuide} from '../pf2-book.js'
import {createPF,calculatePF,editPF} from '../pf2.js'
import {peoples,classes,backgrounds,armor,kit,skills} from '../pf2-data.js'
import {referenceHome,referenceRows,article,previewArticle,referenceFilters,systemSwitch,emptySystem} from '../views.js'
import {editor} from '../pf2-views.js'

const search=(type,q,f={},saved)=>findEntries(type,q,f,saved,pfGuide)

test('each PF2e section has a local cover, entries, full text and working links within the same system',()=>{
  const home=referenceHome([],new Set(),pfGuide)
  assert.equal(pfGuide.sectionCounts.reduce((a,b)=>a+b),pfGuide.book.size)
  assert.equal((home.match(/class="cover pfCover"/g)||[]).length,12)
  for(const [type,label] of pfGuide.sections.entries()){
    assert.ok(home.includes(label))
    assert.ok(search(type,'').length,label)
    assert.doesNotMatch(referenceRows(search(type,''),new Set()),/NaN|undefined|<script/)
  }
  for(const [k,e] of pfGuide.book){
    assert.equal(guideFor(k),pfGuide)
    assert.ok(!book.has(k))
    assert.ok(e.brief&&e.full&&e.brief!==e.full,k)
    assert.ok(e.related.length,k)
    assert.match(e.original,/^https:\/\/2e\.aonprd\.com\/\w+\.aspx\?ID=\d+$/,k)
    for(const id of e.related)assert.ok(pfGuide.book.has(id)&&id!==k,k+' → '+id)
    const html=article(k,false,true)
    assert.match(html,/class="expanded" open/)
    assert.match(html,/https:\/\/pf2\.ru\/(?:rules\/player-core|ancestries|heritages)\//)
    assert.doesNotMatch(html+previewArticle(k),/next\.dnd|DnD\.su|undefined|NaN|<script|onclick=/,k)
    assert.ok(html.includes(e.name)&&html.includes('Убрать из закладок'))
  }
})
test('PF2e search handles two languages, homonyms, body text and independent saved items',()=>{
  assert.equal(search(ALL,'fireball')[0].key,'pf/fireball')
  assert.equal(search(ALL,'   ОГНЕННЫЙ шар')[0].key,'pf/fireball')
  assert.equal(search(ALL,'ошеломление')[0].key,'pf/stunned')
  assert.equal(search(ALL,'Treat Wounds')[0].key,'pf/treat')
  assert.ok(search(ALL,'порог поломки').some(e=>e.key==='pf/gear/shield'))
  assert.deepEqual(search(ALL,'воин').filter(e=>e.name==='Воин').map(e=>e.type).sort(),[6,7])
  const saved=new Set(['pf/fireball','spells/10514-fireball'])
  assert.deepEqual(search(SAVED,'',{},saved).map(e=>e.key),['pf/fireball'])
  assert.deepEqual(findEntries(SAVED,'',{},saved).map(e=>e.key),['spells/10514-fireball'])
  assert.match(referenceHome(['pf/fireball'],new Set(['pf/turn']),pfGuide),/Ход и реакция.*Огненный шар/s)
  assert.match(article('pf/class/fighter',false,false,2),/aria-current="true"><td>2/)
})
test('every PF2e filter has matching articles and filters work together',()=>{
  for(const [id,groups] of Object.entries(pfGuide.filters)){
    const type=Number(id)
    for(const [field,title,options] of groups){
      const ids=new Set()
      assert.ok(referenceFilters(type,pfGuide).includes(title))
      for(const value of options){
        const hits=search(type,'',{[field]:String(Array.isArray(value)?value[0]:value)})
        assert.ok(hits.length,title+' '+value)
        hits.forEach(e=>ids.add(e.key))
      }
      assert.equal(ids.size,pfGuide.sectionCounts[type],field)
    }
  }
  assert.equal(search(11,'heal',{rank:'1',tradition:'Божественная'})[0].name,'Исцеление')
  assert.equal(search(11,'heal',{rank:'0',tradition:'Божественная'}).length,0)
})
test('all supported PF2e choices have guide entries and the sheet links to their articles',()=>{
  for(const [path,map] of Object.entries({folk:peoples,origin:backgrounds,class:classes,gear:{...kit,...armor},skill:skills})){
    for(const id of Object.keys(map))assert.ok(pfGuide.book.has('pf/'+path+'/'+id),id)
  }
  for(const [id,r] of Object.entries(peoples)){
    for(const k of [...Object.keys(r.heritages),...Object.keys(r.feats)])assert.ok(pfGuide.book.has('pf/'+k))
    for(const job of Object.keys(classes)){
      const h=createPF()
      editPF(h,'profession',job)
      editPF(h,'ancestry',id)
      editPF(h,'level',2)
      const d=calculatePF(h)
      const html=Array.from({length:9},(_,step)=>editor(h,d,{step})).join('')
      for(const [,key] of html.matchAll(/data-action="read"[^>]*data-value="([^"]+)"/g))assert.ok(pfGuide.book.has(key),key)
      for(const k of [h.ancestryFeat,h.heritage,h.classFeat,h.secondFeat,'class/'+job])assert.ok(html.includes('data-value="pf/'+k+'"'),k)
    }
  }
  assert.match(systemSwitch(true),/data-action="switchSystem"/)
  assert.match(systemSwitch(false,true),/data-action="refSystem"/)
  assert.match(emptySystem(true,pfGuide),/createPF.*import.*reference.*refType/s)
})
