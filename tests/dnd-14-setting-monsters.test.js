import test from 'node:test'
import assert from 'node:assert/strict'
import {settingMonsters14 as monsters,monsterFamilies14} from '../dnd-14-setting-monsters.js'
import {monsterKinds14} from '../dnd-14-mm.js'
import {guide14} from '../dnd-14-book.js'
import {findEntries,entryFor,dndGuide} from '../book.js'
import {create14,read14} from '../dnd-14.js'
import {fromLss,toLss} from '../lss.js'
import {article} from '../views.js'

const search=(q='',filters={})=>findEntries(9,q,filters,new Set(),guide14)
const key=id=>'14/bestiary/'+id
const card=n=>entryFor(key(monsters.find(m=>m.id.startsWith(n+'-')).id))

test('2014 bestiary separates printed books and retains one entry for each indexed version',()=>{
  const all=search()
  assert.equal(all.length,2875)
  assert.equal(new Set(all.map(e=>e.source)).size,2875)
  const sizes=guide14.filters[9].find(([filter])=>filter==='size')[2]
  assert.deepEqual(new Set(sizes),new Set(all.map(e=>e.size)))
  assert.equal(new Set(monsters.map(m=>m.brief)).size,354)
  for(const [bookCode,count] of [['MM',453],['MPMM',266],['FTD',88],['OTA',103],['WDMM',108],['SKT',94],['COS',89],
    ['WDH',90],['TOA',88],['IDRF',84],['BGDA',60],['GOS',60],['CM',41],['WBW',50],['TYP',21],['VRGR',32],['JRC',35],['KGV',38],['PBSO',28],['PHB',33],
    ['LMOP',7],['HDQ',15],['POA',42],['SDQ',29],['MC2',11],['AI',40],['V:ER',34],['QIS',32],
    ['RLW',38],['MOT',52],['VD',1],['GGR',81],['SCC',47],['PAM',55],['BMT',37],['MC4',25],['SAS',92],['MC1',10],['EGW',76],['CRCN',68],['BPGG',71],['GSF',8],['DMG',10],['MTF',2],['TCE',18],['VGM',12],['XGE',2],['AL',44],
    ['EKDIP',9],['EKSLW',7],['EKSDW',6],['EKDC',6],['ROT',9],['AL00-06',15],
    ['MFF1',17],['HT',2],['IMR',5],['LDR',9],['AAM',4],['HaT',7],['MiM',6],['MC3',5],['DLCT',1]])
    assert.equal(search('',{bookCode}).length,count,bookCode)
  assert.deepEqual(new Set(search('',{bookCode:'OTA'}).filter(e=>e.bookCode==='MPMM').map(e=>e.key)),new Set([card(6594).key,card(6595).key]))
  assert.deepEqual(monsterKinds14.map(kind=>monsters.filter(m=>m.kind===kind).length),[13,58,54,62,50,19,14,25,16,5,14,18,1,5,0,0])
  for(const m of monsters){
    const e=entryFor(key(m.id))
    assert.equal(e.monster14,m)
    assert.ok(e.classic&&!dndGuide.book.has(e.key))
    assert.equal(e.source,'https://dnd.su/bestiary/'+m.id+'/')
    assert.ok(e.fields.Источник&&e.fields.Чувства&&e.brief.length>60,m.id)
    for(const q of [m.name,m.en,...m.aliases])assert.ok(q&&search(q).includes(e),m.id+' '+q)
    const html=article(e.key)
    assert.match(html,/art14-mm/)
    assert.doesNotMatch(html,/undefined|NaN|\{@|data-action="(?:enemy|encounter|toActions)"|next\.dnd\.su/,m.id)
    assert.ok(html.includes('href="'+e.source+'"'))
    assert.equal(html.includes('<span>Атаки</span>'),m.attacks.length>0)
  }
})

test('fixed profiles use consistent hit dice and speed, including the guard drake variants',()=>{
  for(const m of monsters){
    assert.equal(m.scores.length,6)
    assert.ok(m.scores.every(x=>Number.isInteger(x)&&x>=1&&x<=30),m.id)
    for(const v of Object.values(m.speed))assert.ok(parseInt(v)>0&&parseInt(v)%5===0,m.id)
    if(m.challenge==='По уровню')continue
    const [,count,die,bonus='0']=/^(\d+)к(4|6|8|10|12|20)([+-]\d+)?$/.exec(m.dice)
    assert.equal(+bonus,count*Math.floor((m.scores[2]-10)/2),m.id)
    assert.equal(m.hp,Math.floor(count*(+die+1)/2)+Number(bonus),m.id)
    assert.ok(m.facts.Опасность.startsWith('ПО '+m.challenge+' · '),m.id)
  }
  assert.equal(card(7057).fields.Хиты,'127 (17к10+34)')
  assert.equal(card(6917).fields.КЗ,'17, 20 с Палочкой Оркуса в руке')
  assert.ok(monsters.every(m=>!/^\d+, \d+$/.test(m.ac)))
  assert.deepEqual(card(6717).movement,['Полёт'])
  assert.equal(card(6800).size,'Большой')
  assert.equal(card(6312).size,'Огромный')
  const drakes={kind:'Дракон',bookCode:'MPMM',size:'Средний',challenge:'2'}
  for(const [movement,ids] of [['Копание',[6788,6791]],['Лазание',[6788,6790]],['Плавание',[6789,6792]]]){
    assert.deepEqual(new Set(search('guard drake',{...drakes,movement}).map(e=>e.key)),new Set(ids.map(n=>card(n).key)))
  }
  assert.equal(card(6788).fields['Сопротивление урону'],'холод')
  assert.equal(card(6792).fields['Сопротивление урону'],'кислота')
})

test('attacks, legendary costs, mythic forms and spell lists refer to their own stat blocks',()=>{
  assert.equal(monsters.flatMap(m=>m.attacks).length,606)
  assert.match(card(6583).full,/некротический 3к6\+3/)
  assert.match(card(7063).full,/2к6\+3, излучение 3к6/)
  assert.match(card(8259).fields['Легендарные действия · 3 за раунд'],/Атака \(2\)/)
  assert.match(card(5541).fields.Пробуждение,/425/)
  assert.ok(card(5541).fields['Мифические действия'])
  assert.match(card(6239).fields.Пробуждение,/телекинез/)
  assert.equal(search('',{challenge:'28',bookCode:'FTD'}).length,5)
  let links=0
  for(const m of monsters){
    const e=entryFor(key(m.id))
    for(const [label,ids] of Object.entries(m.magic)){
      assert.deepEqual(e.linkedFields[label],ids.map(id=>'14/spells/'+id))
      for(const k of e.linkedFields[label]){
        assert.equal(guide14.book.get(k).type,0)
        links++
      }
    }
  }
  assert.deepEqual(card(6917).linkedFields['Власть над нежитью · 3 в день'],['14/spells/create-undead'])
  assert.equal(links,815)
  for(const [parent,...children] of monsterFamilies14)for(const child of children){
    assert.ok(entryFor(key(parent)).related.includes(key(child)))
    assert.ok(entryFor(key(child)).related.includes(key(parent)))
  }
})

test('scaling companions and summoned spirit keep their formulas, links and saved references',()=>{
  const drakes=[4842,14130,14131].map(card),spirit=card(5037)
  assert.equal(search('',{challenge:'По уровню'}).length,30)
  assert.deepEqual(search('Drake Companion',{bookCode:'FTD'}).map(e=>e.key),drakes.map(e=>e.key))
  assert.deepEqual(drakes.map(e=>e.size),['Маленький','Средний','Большой'])
  assert.deepEqual(drakes.map(e=>e.monster14.speed.Полёт),[undefined,'40 (без всадника)',40])
  assert.match(drakes[1].full,/ещё 1к6/)
  assert.match(drakes[2].full,/ещё 2к6/)
  for(const e of drakes)assert.match(e.fields.Хиты,/5 \+ 5 × уровень следопыта/)
  assert.match(spirit.fields.КЗ,/14 \+ уровень ячейки/)
  assert.match(spirit.fields.Хиты,/50 \+ 10/)
  const feature=[...guide14.book.values()].find(e=>e.type===7&&e.name==='Параметры дрейка')
  assert.deepEqual(feature.linkedFields['В бестиарии'],drakes.map(e=>e.key))
  assert.deepEqual(entryFor('14/spells/summon-draconic-spirit').linkedFields['В бестиарии'],[spirit.key])
  const h=create14()
  h.refs=[key('wolf'),...drakes.map(e=>e.key),spirit.key,card(6595).key]
  assert.deepEqual(read14(h).refs,h.refs)
  assert.deepEqual(fromLss(toLss(h)).hero.refs,h.refs)
})
