import test from 'node:test'
import assert from 'node:assert/strict'
import {allMagicItems14,settingItems14} from '../dnd-14-setting-items.js'
import {itemKinds14,rarities14} from '../dnd-14-dmg.js'
import {gearItem14} from '../dnd-14-gear.js'
import {guide14} from '../dnd-14-book.js'
import {create14,calculate14,inventory14} from '../dnd-14.js'
import {dndGuide,entryFor,findEntries} from '../book.js'
import {toLss,fromLss,readNative} from '../lss.js'
import {article} from '../views.js'
import {shopRows14} from '../dnd-14-views.js'

const search=(q,filters={})=>findEntries(8,q,filters,new Set(),guide14)
const key=id=>'14/gear/item-'+id
const entry=id=>entryFor(key(id))

test('2014 magic item index retains one inventory ID and article per DnD.su URL',()=>{
  const entries=search('')
  assert.equal(entries.length,934)
  assert.equal(allMagicItems14.length,934)
  assert.equal(settingItems14.length,651)
  assert.equal(new Set(entries.map(e=>e.source)).size,934)
  assert.equal(new Set(settingItems14.map(x=>x.brief)).size,651)
  assert.deepEqual(itemKinds14.map(kind=>search('',{kind}).length),[530,170,67,41,44,5,27,14,36])
  assert.deepEqual(rarities14.map(rarity=>entries.filter(e=>e.rarity===rarity).length),[91,200,227,154,133,45,43,41])
  assert.equal(search('',{attune:'true'}).length,554)
  assert.equal(search('',{attune:'false'}).length,380)
  for(const x of settingItems14){
    assert.match(x.id,/^item-\d+$/)
    const e=entry(x.id.slice(5))
    assert.equal(e.item14,x)
    assert.equal(gearItem14(x.id),x)
    assert.ok(!dndGuide.book.has(e.key))
    assert.ok(e.source.startsWith('https://dnd.su/items/'+x.id.slice(5)+'-'))
    assert.match(e.brief,/[а-яё]/i)
    assert.ok(e.fields.Настройка&&e.fields.Источник)
    assert.doesNotMatch(e.fields.Источник,/undefined|null/)
    for(const q of [e.name,e.en])assert.ok(q&&search(q).includes(e),x.id+' '+q)
    for(const target of e.related)assert.ok(guide14.book.has(target),x.id+' '+target)
  }
})

test('book filter includes reprints once, even when the primary book differs',()=>{
  const counts={DMG:283,XGE:48,TCE:47,AI:24,BPGG:28,BMT:58,RLW:24,EGW:46,GGR:34,MOT:13,PAM:3,SAS:4,
    VRGR:2,BGDA:13,COS:11,SDQ:4,GOS:6,HDQ:6,OTA:7,SCC:9,TOA:11,WBW:23,FTD:17,IDRF:13,'AL00-06':9,
    POA:17,VGM:4,MTF:2,ROT:7,LMOP:5,CM:12,HT:1,EKDC:2,LDR:1,EKSDW:1,SKT:20,TYP:18,WDH:13,
    WDMM:24,CRCN:15,IMR:7,AL:1,JRC:2,'DDHC-SE':6,MC2:1,KGV:9,HaT:5,MC3:2,PBSO:12,DLCT:4,'V:ER':3,QIS:10}
  const options=guide14.filters[8].find(([key])=>key==='bookCode')[2]
  assert.equal(options.length,52)
  assert.deepEqual(new Set(options.map(([code])=>code)),new Set(Object.keys(counts)))
  for(const [bookCode,label] of options){
    const hits=search('',{bookCode})
    assert.equal(hits.length,counts[bookCode],bookCode)
    for(const e of hits)assert.ok(e.fields.Источник.includes(label),e.name)
  }
  assert.equal(search('').filter(e=>e.bookCodes.length>1).length,12)
  for(const bookCode of ['DMG','IMR','AL00-06'])
    assert.deepEqual(search('Камень Йоун',{bookCode}).map(e=>e.key),['14/gear/dmg-79'])
  for(const bookCode of ['FTD','SDQ'])assert.ok(search('Dragonlance',{bookCode}).includes(entry(2965)))
  assert.ok(search('говорящая кукла WBW').includes(entry(394)))
  assert.ok(search("Gambler's Blade").includes(entry(10833)))
})

test('variant rarities, optional attunement and spell links stay in 2014',()=>{
  assert.equal(search('',{rarities:'Варьируется'}).length,43)
  assert.equal(search('',{rarities:'Не имеет редкости'}).length,41)
  for(const x of settingItems14.filter(x=>x.variants)){
    for(const [rarities,detail] of Object.entries(x.variants)){
      assert.ok(detail&&rarities14.includes(rarities))
      assert.ok(search('',{rarities}).some(e=>e.item14===x),x.id)
    }
  }
  assert.match(entry(7161).fields['Очень редкий'],/\+3/)
  assert.equal(entry(2373).attune,false)
  assert.match(entry(2373).fields.Настройка,/записи/)
  assert.match(entry(5506).fields.Настройка,/колдун/i)
  assert.equal(entry(2415).bookCode,'SKT')
  assert.ok(entry(5259).related.includes(key(5266)))
  assert.ok(entry(5266).related.includes('14/spells/fireball'))
  assert.ok(entry(2113).related.includes('14/gear/dmg-2'))
  for(const x of settingItems14)for(const id of x.spells){
    const spell='14/spells/'+id
    assert.ok(entryFor('14/gear/'+x.id).related.includes(spell))
    assert.equal(entryFor(spell).type,0)
  }
})

test('same-name items can be selected independently without applying their effects',()=>{
  const h=create14(),base=calculate14(h)
  const rows=shopRows14(base,{queryFilter:'magic',query:'Посох защиты'})
  assert.match(rows,/LMOP/)
  assert.match(rows,/PBSO/)
  assert.match(shopRows14(base,{queryFilter:'magic',query:'WBW'}),/item-394"/)
  for(const id of [266,6736,10778,10841]){
    assert.match(article(key(id),false,false,undefined,false,false,base),new RegExp('data-action="take14"[^>]+data-value="item-'+id+'"'))
    inventory14(h,calculate14(h),'item-'+id,'take')
  }
  assert.deepEqual(h.bag,{'item-266':1,'item-6736':1,'item-10778':1,'item-10841':1})
  assert.equal(calculate14(h).ac,base.ac)
  assert.equal(calculate14(h).gold,base.gold)
  inventory14(h,calculate14(h),'item-266','drop')
  assert.equal(h.bag['item-6736'],1)
  assert.equal(h.bag['item-266'],undefined)
})

test('native and public LSS fields retain all 934 items and legacy unqualified names',()=>{
  const h=create14()
  h.bag=Object.fromEntries(allMagicItems14.map(x=>[x.id,2]))
  h.refs=[key(6736),'14/gear/dmg-79']
  h.inventory='Письмо с печатью'
  assert.deepEqual(readNative(h).bag,h.bag)
  const file=toLss(h)
  assert.deepEqual(fromLss(file).hero.refs,h.refs)
  assert.match(file.data,/Посох защиты \[LMOP\] × 2/)
  assert.match(file.data,/Силовой доспех \[AL00-06\] × 2/)
  const data=file.data.replace('Посох защиты [PBSO] × 2','Посох защиты [PBSO] × 4')
    .replace('Кольцо защиты [DMG] × 2','Кольцо защиты × 3')
  for(const forge14 of [file.forge14,undefined]){
    const {hero}=fromLss({...file,forge14,data})
    assert.deepEqual(hero.bag,{...h.bag,'item-6736':4,'dmg-94':3})
    assert.equal(hero.inventory,h.inventory)
  }
})
