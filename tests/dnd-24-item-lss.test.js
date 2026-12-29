import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {spells} from '../catalog.js'
import {wowSpells} from '../dnd-career.js'
import {inscriptionRule,inscriptionList,spellTitle,stockLimit} from '../dnd-inscriptions.js'
import {createHero,readHero} from '../rules.js'
import {fromLss,toLss} from '../lss.js'
import {getText,makeText} from '../lss-common.js'

const entries=[...book.values()].filter(e=>e.magicItem)
const key=en=>entries.find(e=>e.en===en).key
const id=en=>spells.find(s=>s.en===en).id
const potion=key('Potion of Healing'),scroll=key('Spell Scroll (level 1)'),armor=key('Enspelled Armor (level 1)')
const shield=id('Shield'),bolt=id('Magic Missile'),wow=wowSpells.find(s=>s.level===1)
const hero=(magicItems,extra={})=>readHero({...createHero(),race:3,bg:11,wowRace:false,wowJob:false,magicItems,...extra})
const data=f=>JSON.parse(f.data)
const rows=f=>getText(data(f),'items').split('\n')
const change=(f,lines)=>{
  const sheet=data(f)
  sheet.text.items=makeText('items',lines)
  return {...f,data:JSON.stringify(sheet)}
}
const copies=f=>[f,{...f,forge24:undefined},data(f)].map(src=>fromLss(src).hero)
const note=h=>h.blocks.find(b=>b.key==='items')?.text

test('all potions, scrolls and enspelled items round-trip even without the native hero',()=>{
  const catalogue=entries.filter(e=>e.kind==='Зелье'||inscriptionRule(e.en))
  const names=inscriptionList(inscriptionRule('Spell Scroll'),true).map(spellTitle)
  assert.equal(new Set(names).size,names.length)
  const items=catalogue.map((e,i)=>{
    const rule=inscriptionRule(e.en)
    if(!rule)return {key:e.key,quantity:i%2?stockLimit:2}
    const spells=inscriptionList(rule,false)
    const a=spells[0]?.id||'',b=spells.at(-1)?.id||''
    if(rule.kind==='Scroll')return {key:e.key,scrolls:[a,a,'',b,a]}
    return {key:e.key,inscribed:a,charges:i%7,equipped:i%2===0}
  })
  const text='Зелье лечения × 2\nСвиток заклинания (1-й уровень)\nПередать союзнику.'
  const h=hero(items,{wow:true,blocks:[{key:'items',title:'Сокровища и предметы',text}]})
  const f=toLss(h)
  assert.equal(h.magicItems.length,catalogue.length)
  assert.ok(rows(f).includes('Магический предмет · Зелье лечения (редкость варьируется) × '+stockLimit))
  for(const copy of copies(f)){
    assert.deepEqual(copy.magicItems,h.magicItems)
    assert.equal(note(copy),text)
    assert.deepEqual(copy.resources,[])
    assert.deepEqual(rows(toLss(copy)),rows(f))
  }
})

test('LSS stock edits do not reset independent charges or erase player text',()=>{
  const h=hero([{key:potion,quantity:4},{key:scroll,scrolls:[shield,shield,'',bolt]},
    {key:armor,inscribed:shield,charges:4,equipped:true},{key:key('Wand of Secrets'),charges:1}])
  const f=toLss(h),sheet=data(f)
  const pool=Object.values(sheet.resources).find(r=>r.name.includes('Заговорённый доспех'))
  pool.current=0
  f.data=JSON.stringify(sheet)
  const lines=rows(f)
  assert.match(lines[1],/Щит × 2 \| Без заклинания × 1 \| Волшебная стрела × 1$/)
  lines[0]=lines[0].replace('× 4','× 1')
  lines[1]=lines[1].replace('Щит × 2','Лечение ран × 3')
  lines[2]=lines[2].replace('Щит (надето)','Без заклинания')
  lines.unshift('Свиток для жреца')
  for(const copy of copies(change(f,lines))){
    const heal=id('Cure Wounds')
    assert.deepEqual(copy.magicItems,[{key:potion,equipped:false},
      {key:scroll,equipped:false,scrolls:[heal,heal,heal,'',bolt]},
      {key:armor,equipped:false,charges:0},h.magicItems[3]])
    assert.equal(note(copy),'Свиток для жреца')
    assert.deepEqual(copy.resources,[])
    assert.deepEqual(rows(toLss(copy)),lines)
  }
})

test('invalid or ambiguous markers are kept verbatim and never partially applied',()=>{
  const h=hero([{key:potion,quantity:3},{key:scroll,scrolls:[bolt]},{key:armor,inscribed:shield,charges:0}])
  const f=toLss(h),[p,s,a]=rows(f)
  const bad=[
    p,p.replace('3','5'),p.replace('3','0'),p.replace('3','100'),p.replace('3','1.5'),
    s+' | Щит × 99',s+' | Огненный шар × 1',s+' | Заклинание из заметок × 1',
    a.replace('Щит','Волшебная стрела')+' (надето)',a.replace('Щит','Неизвестно'),a+' · заметка'
  ]
  for(const [index,copy] of copies(change(f,bad)).entries()){
    assert.deepEqual(copy.magicItems,index===0?h.magicItems:[])
    assert.equal(note(copy),bad.join('\n'))
  }
})

test('WoW inscriptions enable the catalogue for bare sheets and respect an embedded disabled switch',()=>{
  const h=hero([{key:scroll,scrolls:[wow.id,'']},{key:key('Enspelled Staff'),inscribed:wow.id,charges:3}])
  const f=toLss(h)
  assert.ok(rows(f).every(line=>line.includes(spellTitle(wow))))
  for(const [index,copy] of copies(f).entries()){
    assert.deepEqual(copy.magicItems,h.magicItems)
    assert.equal(copy.wow,index>0)
    assert.equal(copy.wowRace,false)
    assert.equal(copy.wowJob,false)
  }
  const plain=hero([{key:scroll,scrolls:[shield]}])
  const edited=change(toLss(plain),[rows(f)[0]])
  const restored=fromLss(edited).hero
  assert.deepEqual(restored.magicItems,plain.magicItems)
  assert.equal(note(restored),rows(f)[0])
})

test('legacy v4 bare item names stay as text and charged gear still reads its counter',()=>{
  const h=hero([{key:potion},{key:scroll},{key:armor,charges:2,equipped:true}])
  const lines=[book.get(potion).name,book.get(scroll).name,'Магический предмет · '+book.get(armor).name+' (надето)']
  const f=change(toLss(h),lines)
  f.forge24TextVersion=4
  const [native,...bare]=copies(f)
  assert.deepEqual(native.magicItems,h.magicItems)
  assert.equal(note(native),undefined)
  for(const copy of bare){
    assert.deepEqual(copy.magicItems,[h.magicItems[2]])
    assert.equal(note(copy),lines.slice(0,2).join('\n'))
  }
})
