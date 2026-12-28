import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate14,create14} from '../dnd-14.js'
import {backgrounds14} from '../dnd-14-origins.js'
import {backgroundBooks14} from '../dnd-14-backgrounds.js'
import {guide14,backgroundGroups14} from '../dnd-14-book.js'
import {findEntries,entryFor} from '../book.js'
import {article} from '../views.js'

const search=(q='',filters={})=>findEntries(5,q,filters,new Set(),guide14)
const create=(id,job,level=11)=>({...create14(),level,path:Array(level).fill(job),bg:backgrounds14.findIndex(b=>b.id===id)})
const offers=(d,key,id)=>d.magic.groups.find(g=>g.key===key)?.pool.some(s=>s.id===id)

test('the 2014 index distinguishes playable backgrounds from adaptation notes and the pirate variant',()=>{
  const rows=search()
  assert.equal(rows.length,89)
  assert.equal(new Set(rows.map(e=>e.source)).size,89)
  assert.equal(search('',{bgType:'Предыстория'}).length,83)
  assert.equal(search('',{bgType:'Адаптация'}).length,5)
  assert.deepEqual(search('',{bgType:'Вариант'}).map(e=>e.key),['14/bg/pirate'])
  assert.deepEqual(guide14.filters[5][0][2].map(([code])=>code),['PHB',...backgroundBooks14.map(([code])=>code)])
  assert.deepEqual(backgroundBooks14.map(([bookCode])=>search('',{bookCode}).length),
    [5,2,2,1,3,10,1,2,2,12,2,14,1,3,4,1,1,5,2,2])
  assert.deepEqual(backgroundGroups14.flatMap(g=>g.items).sort(([a],[b])=>a-b),backgrounds14.map((b,i)=>[i,b.name]))
  for(const e of rows){
    assert.match(e.source,/^https:\/\/dnd\.su\/(?:multiverse\/)?backgrounds\/\d+-[a-z0-9-]+\/$/)
    for(const q of [e.name,e.en].filter(Boolean))assert.equal(search(q)[0]?.key,e.key,q)
    for(const k of e.related){
      const target=entryFor(k)
      if(target.type===9){
        const label={GGR:'Предыстория гильдии',SCC:'Предыстория факультета',PAM:'Предыстория Сигила'}[e.bookCode]
        assert.deepEqual(target.linkedFields[label],[e.key],k)
      }else assert.ok(target.related.includes(e.key),k)
    }
  }
  assert.equal(search('Сыщик')[0].key,'14/bg/city-watch')
  assert.equal(search('Пират')[0].key,'14/bg/pirate')
  assert.equal(search('Адаптация предысторий HDQ')[0].bookCode,'HDQ')
  assert.ok(entryFor('14/bg/sage').related.includes('14/bg/baldurs-gate-sage'))
})

test('the 15 guild and college lists link 180 spells at their printed levels and expand actual class choices',()=>{
  const rows=backgrounds14.filter(b=>b.spells)
  assert.equal(rows.length,15)
  assert.equal(rows.flatMap(b=>b.spells).length,180)
  assert.equal(new Set(rows.flatMap(b=>b.spells)).size,138)
  for(const b of rows){
    const e=entryFor('14/bg/'+b.id),html=article(e.key)
    const d=calculate14(create(b.id,'wizard'))
    const magic=Object.entries(e.linkedFields).filter(([label])=>label!=='Бонусная черта')
    assert.deepEqual(magic.flatMap(([,keys])=>keys),b.spells.map(id=>'14/spells/'+id),b.id)
    if(b.source==='SCC')assert.deepEqual(e.linkedFields['Бонусная черта'],['14/feats/strixhaven-initiate'])
    for(const [label,keys] of magic)for(const k of keys){
      const {spell}=entryFor(k)
      assert.equal(label,spell.level?spell.level+' ур.':'Заговоры')
      assert.ok(html.includes('data-value="'+k+'"'),k)
      assert.ok(offers(d,spell.level?'wizard_book':'wizard_cantrips',spell.id),k)
      assert.ok(!d.magic.sources[0].spells.some(r=>r.spell.id===spell.id),k)
    }
  }
})

test('Dimir-only magic is unavailable through ordinary class, Secrets and Tome lists without that background',()=>{
  for(const bg of ['dimir-operative','sage']){
    for(const job of ['warlock','bard','wizard']){
      const h=create(bg,job)
      h.choices.pact='Договор гримуара'
      const id='encode-thoughts',key=job+'_cantrips'
      h.picks[key]=[id]
      const d=calculate14(h)
      assert.equal(offers(d,key,id),bg==='dimir-operative')
      assert.equal(d.magic.sources[0].spells.some(r=>r.spell.id===id),bg==='dimir-operative')
      if(bg==='sage'&&job!=='wizard')assert.equal(offers(d,job==='warlock'?'warlock_bonus':'bard_known',id),false)
    }
  }
  assert.ok(entryFor('14/spells/encode-thoughts').related.includes('14/bg/dimir-operative'))
  assert.ok(!offers(calculate14(create('dimir-operative','wizard',1)),'wizard_book','modify-memory'))
})
