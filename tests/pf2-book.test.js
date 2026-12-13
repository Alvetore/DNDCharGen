import test from 'node:test'
import assert from 'node:assert/strict'
import {ALL,SAVED,book,guideFor,findEntries} from '../book.js'
import {pfGuide} from '../pf2-book.js'
import {createPF,calculatePF,editPF,readPF} from '../pf2.js'
import {peoples,classes,backgrounds,armor,kit,skills} from '../pf2-data.js'
import {referenceHome,referenceRows,article,previewArticle,referenceFilters,systemSwitch,emptySystem,esc} from '../views.js'
import {editor,sheet} from '../pf2-views.js'
import {offsets} from '../pf2-atlas.js'

const search=(type,q,f={},saved)=>findEntries(type,q,f,saved,pfGuide)

test('player and GM scopes partition the library and class tables lead to real choices',()=>{
  const {book,byType,player,gm}=pfGuide
  assert.deepEqual([...player,...gm].sort((a,b)=>a-b),byType.map((_,i)=>i))
  const heroes=search(ALL,'',{scope:'Игрокам'}),gmCards=search(ALL,'',{scope:'Ведущему'})
  assert.equal(heroes.length+gmCards.length,book.size)
  assert.ok(heroes.every(e=>player.includes(e.type)))
  assert.ok(gmCards.every(e=>gm.includes(e.type)))
  assert.equal(search(ALL,'Adamantine Dragon',{scope:'Игрокам'}).filter(e=>e.type===19).length,0)
  assert.ok(search(19,'Adamantine Dragon',{sourceBook:'Pathfinder Monster Core'}).length)
  for(const e of byType[7]){
    assert.deepEqual(Array.from(e.full.matchAll(/^(\d+)\t/gm),m=>Number(m[1])),Array.from({length:20},(_,i)=>i+1))
    for(const t of [8,9])assert.ok(search(t,'',{job:e.name}).length,e.name+' '+t)
  }
  assert.ok(search(8,'Sudden Charge',{job:'Варвар'}).some(e=>e.key==='pf/sudden'))
  const dedication=search(12,'Acrobat Dedication',{group:'Посвящение'})[0]
  assert.ok(search(12,'',{archetype:dedication.archetype}).length>1)
  assert.ok(byType[13].every(e=>e.related.includes('pf/ritual-guide')))
  assert.ok(byType[14].every(e=>e.related.includes('pf/familiar-guide')))
  assert.ok(book.get('pf/treat').related.includes('pf/wounds-table'))
})
test('personal reading list survives JSON and print, with limits and isolated hero data',()=>{
  const h=createPF()
  h.refs=['pf/wounds-table',pfGuide.byType[12][0].key,'pf/skill/Медицина']
  const copy=readPF(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(copy.refs,h.refs)
  assert.deepEqual(createPF().refs,[])
  for(const paper of [false,true])assert.match(sheet(copy,calculatePF(copy),paper),/Лечение ран по рангам/)
  assert.deepEqual(readPF({...h,refs:[null,1,'spells/fireball','pf/<img>','pf/turn','pf/turn']}).refs,['pf/turn'])
  assert.equal(readPF({...h,refs:[...pfGuide.book.keys()]}).refs.length,100)
  for(const k of pfGuide.book.keys())assert.ok(k.length<140&&/^pf\/[\p{L}\d /_-]+$/u.test(k),k)
  for(const [a,b] of Object.values(offsets))assert.ok(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&a<b&&b<=18741073)
})

test('each PF2e section has a local cover, entries, full text and working links within the same system',()=>{
  const home=referenceHome([],new Set(),pfGuide)
  assert.equal(pfGuide.sectionCounts.reduce((a,b)=>a+b),pfGuide.book.size)
  assert.equal((home.match(/class="cover pfCover"/g)||[]).length,25)
  for(const [type,label] of pfGuide.sections.entries()){
    assert.ok(home.includes(label))
    assert.ok(search(type,'').length,label)
    // Foundry IDs may contain the letters NaN. Only a standalone numeric placeholder is an error.
    assert.doesNotMatch(referenceRows(search(type,''),new Set()),/\bNaN\b|undefined|<script/)
  }
  for(const [k,e] of pfGuide.book){
    assert.equal(guideFor(k),pfGuide)
    assert.ok(!book.has(k))
    assert.ok(e.brief&&e.full&&e.brief!==e.full,k)
    assert.ok(e.related.length,k)
    if(e.original.includes('/Search.aspx?')){
      assert.equal(new URL(e.original).searchParams.get('q'),e.en)
      assert.equal(new URL(e.original).origin,'https://2e.aonprd.com')
    }else assert.match(e.original,/^https:\/\/2e\.aonprd\.com\/\w+\.aspx\?ID=\d+$/,k)
    for(const id of e.related)assert.ok(pfGuide.book.has(id)&&id!==k,k+' → '+id)
    const html=article(k,false,true)
    assert.match(html,/class="expanded" open/)
    assert.match(html,/https:\/\/pf2\.ru\/(?:rules\/player-core|ancestries|heritages)\//)
    assert.doesNotMatch(html+previewArticle(k),/next\.dnd|DnD\.su|undefined|\bNaN\b|<script|onclick=|\[object Object\]|@UUID|@item\.|None фт/,k)
    assert.ok(html.includes(esc(e.name))&&html.includes('Убрать из закладок'),k)
  }
})
test('PF2e search handles two languages, homonyms, body text and independent saved items',()=>{
  assert.equal(search(ALL,'fireball')[0].key,'pf/fireball')
  assert.equal(search(ALL,'   ОГНЕННЫЙ шар')[0].key,'pf/fireball')
  assert.equal(search(ALL,'ошеломление')[0].key,'pf/stunned')
  assert.equal(search(ALL,'Treat Wounds')[0].key,'pf/treat')
  assert.ok(search(ALL,'порог поломки').some(e=>e.key==='pf/gear/shield'))
  assert.deepEqual(search(ALL,'воин').filter(e=>e.name==='Воин').map(e=>e.type).sort(),[6,7,9])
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
