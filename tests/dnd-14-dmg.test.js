import test from 'node:test'
import assert from 'node:assert/strict'
import {magicItems14,itemKinds14} from '../dnd-14-dmg.js'
import {gear14,gearItem14,inventoryItems14} from '../dnd-14-gear.js'
import {replicas14} from '../dnd-14-tce-infusions.js'
import {guide14} from '../dnd-14-book.js'
import {create14,read14,calculate14,inventory14} from '../dnd-14.js'
import {ALL,dndGuide,entryFor,findEntries} from '../book.js'
import {toLss,fromLss,readNative} from '../lss.js'
import {article} from '../views.js'
import {sheet,editor,shopRows14} from '../dnd-14-views.js'

const key=id=>'14/gear/dmg-'+id
const search=(q,filters={})=>findEntries(8,q,{bookCode:'DMG',...filters},new Set(),guide14)

test('DMG 2014 matches the book-filtered DnD.su index including named instruments and artifacts',()=>{
  const ids=[...Array.from({length:262},(_,i)=>i+1),277,278,...Array.from({length:11},(_,i)=>2223+i),
    7133,9041,9042,9043,9044,9046,9047,9048]
  const all=findEntries(ALL,'',{bookCode:'DMG'},new Set(),guide14)
  assert.equal(all.length,309)
  const entries=search('',{bookCode:'DMG'})
  assert.equal(entries.length,283)
  assert.deepEqual(entries.map(e=>Number(e.item14.id.slice(4))).sort((a,b)=>a-b),ids)
  assert.deepEqual(itemKinds14.map(kind=>search('',{kind}).length),[139,38,20,26,22,2,14,9,13])
  assert.equal(search('',{attune:'true'}).length,154)
  assert.equal(search('',{rarities:'Артефакт'}).length,7)
  assert.equal(new Set(entries.map(e=>e.brief)).size,283)
  assert.equal(new Set(inventoryItems14.map(x=>x.id)).size,1128)
  assert.equal(gear14.length,194)
  for(const e of entries){
    const x=e.item14
    assert.equal(e.type,8)
    assert.equal(e.key,'14/gear/'+x.id)
    assert.equal(gearItem14(x.id),x)
    assert.ok(!dndGuide.book.has(e.key))
    assert.ok(e.source.startsWith('https://dnd.su/items/'+x.id.slice(4)+'-'))
    assert.ok(x.page>=150&&x.page<=228,e.name)
    assert.ok(e.brief.trim()&&e.brief!==e.detail&&e.brief!==e.name,e.name)
    assert.ok(e.fields.Настройка&&e.fields.Тип&&e.fields.Редкость)
    for(const q of [e.name,e.en])assert.equal(search(q)[0]?.key,e.key,q)
  }
})

test('filters include every matching variant and preserve attunement conditions',()=>{
  const families=search('',{rarities:'Варьируется'})
  assert.equal(families.length,15)
  for(const e of families)for(const r of Object.keys(e.item14.variants))
    assert.ok(search('',{rarities:r}).includes(e))
  assert.deepEqual(search('healing',{kind:'Зелье',rarities:'Обычный',attune:'false'}).map(e=>e.key),[key(61)])
  assert.equal(search('флейта крысолова')[0].key,key(208))
  assert.match(entryFor(key(149)).fields.Настройка,/пояс силы великана и рукавицы силы огра/)
  assert.match(entryFor(key(212)).fields.Настройка,/Паладин/)
  assert.equal(entryFor(key(33)).fields.Легендарный,'+3')
  assert.equal(entryFor(key(160)).fields['Очень редкий'],'+3')
  assert.equal(search('weapon +1',{rarities:'Легендарный'}).length,0)
})

test('DMG related links and all 49 artificer recipes open the correct 2014 entries',()=>{
  const copy=[...guide14.book.values()].find(e=>e.name==='Копия магического предмета')
  const html=article(copy.key)
  assert.equal(Object.values(copy.linkedFields).flat().length,49)
  for(const [level,name] of replicas14){
    const k=search(name)[0].key
    assert.ok(copy.linkedFields['С '+level+' ур.'].includes(k),name)
    assert.ok(html.includes('data-value="'+k+'"')&&html.includes('>'+name+' '),name)
  }
  assert.equal(magicItems14.filter(x=>x.spells.length).length,83)
  assert.equal(magicItems14.reduce((n,x)=>n+x.spells.length,0),224)
  for(const x of magicItems14)for(const id of x.spells){
    const spell='14/spells/'+id
    assert.ok(entryFor('14/gear/'+x.id).related.includes(spell))
    assert.equal(entryFor(spell).type,0)
  }
  for(const [parent,child] of [[76,9041],[67,7133],[149,203],[2223,2226]]){
    assert.ok(entryFor(key(parent)).related.includes(key(child)))
    assert.ok(entryFor(key(child)).related.includes(key(parent)))
  }
})

test('magic items can be taken from the matching reader or shop and removed without trade or automatic effects',()=>{
  const h=create14(),d=calculate14(h),id='dmg-94'
  const read=(pin,hero)=>article(key(94),false,false,undefined,pin,false,hero)
  for(const html of [read(undefined,d),read(false,{classic:false}),article(key(94))])
    assert.doesNotMatch(html,/data-action="take14"/)
  assert.match(read(false,d),/data-action="take14"[^>]+data-value="dmg-94"/)
  assert.doesNotMatch(read(false,d),/data-action="attune"/)
  const list=shopRows14(d,{queryFilter:'magic',query:''})
  assert.equal(list.match(/data-action="take14"/g).length,934)
  assert.doesNotMatch(list,/data-action="buy14"/)
  assert.match(shopRows14(d,{queryFilter:'',query:'ring of protection'}),/dmg-94/)
  assert.doesNotMatch(shopRows14(d,{query:'',queryFilter:'other'}),/dmg-/)
  for(let n=0;n<2;n++)inventory14(h,calculate14(h),id,'take')
  for(const action of ['sell','buy'])assert.match(inventory14(h,calculate14(h),id,action),/нет цены/)
  const after=calculate14(h)
  assert.match(read(false,after),/role="status">В рюкзаке · 2/)
  assert.equal(after.gold,d.gold)
  assert.equal(after.ac,d.ac)
  assert.deepEqual(after.saves,d.saves)
  assert.equal(h.bag[id],2)
  const edit=editor(h,after,{step:6,query:'',queryFilter:'magic'})
  assert.match(edit,/data-action="drop14"[^>]+data-value="dmg-94"/)
  assert.doesNotMatch(edit,/data-action="sell14"[^>]+data-value="dmg-94"/)
  for(const paper of [false,true])assert.match(sheet(h,after,paper),/14\/gear\/dmg-94/)
  for(let n=0;n<3;n++)inventory14(h,calculate14(h),id,'drop')
  assert.deepEqual(h.bag,{})
  h.bag[id]=9999
  assert.match(inventory14(h,calculate14(h),id,'take'),/9999/)
  assert.equal(h.bag[id],9999)
})

test('the entire catalog survives native and local LSS saves without a 200-item cut-off',()=>{
  const h=create14()
  h.bag=Object.fromEntries(magicItems14.map(x=>[x.id,2]))
  h.refs=[key(2233)]
  h.bag['potion-of-healing']=1
  h.inventory='Подписанный свёрток'
  const d=calculate14(h),base=calculate14(create14())
  assert.equal(d.ac,base.ac)
  assert.deepEqual(d.attacks,base.attacks)
  assert.deepEqual(readNative({...h,bag:{...h.bag,'dmg-297':1,'dmg-99999':1}}).bag,h.bag)
  assert.deepEqual(read14(JSON.parse(JSON.stringify(h))).refs,h.refs)
  const file=toLss(h)
  assert.deepEqual(fromLss(file).hero.bag,h.bag)
  assert.match(file.data,/Зелье лечения \[DMG\] × 2/)
  const edited=file.data.replace('Зелье лечения [DMG] × 2','Зелье лечения [DMG] × 3').replace('Кольцо защиты [DMG] × 2','Кольцо защиты × 4')
  for(const forge14 of [h,undefined]){
    const {hero}=fromLss({...file,forge14,data:edited})
    assert.deepEqual(hero.bag,{...h.bag,'dmg-61':3,'dmg-94':4})
    assert.equal(hero.inventory,h.inventory)
  }
})
