import test from 'node:test'
import assert from 'node:assert/strict'
import {spellData14 as phb} from '../dnd-14-spell-data.js'
import {xgeSpellData14 as xge} from '../dnd-14-xge-spells.js'
import {tceSpellData14 as tce,artificerSpells14,tceExtraSpells14} from '../dnd-14-tce-spells.js'

const spell=id=>tce.find(row=>row[0]===id)
const levels=(rows,n)=>Array.from({length:n},(_,i)=>rows.filter(row=>row[3]===i).length)

test('Tasha adds 21 unique cards including four revised SCAG cantrips',()=>{
  assert.equal(tce.length,21)
  const all=[...phb,...xge,...tce]
  for(const key of [0,1,2,13,14])assert.equal(new Set(all.map(row=>row[key])).size,all.length,'field '+key)
  assert.deepEqual(levels(tce,10),[5,1,2,5,3,1,2,1,0,1])
  assert.equal(tce.filter(row=>row[11]).length,14)
  const counts={}
  for(const row of tce){
    const [id,name,en,level,school,classes,time,range,components,duration,ritual,concentration,checks,brief,path,lssId]=row
    assert.equal(row.length,16,id)
    assert.match(id,/^[a-z]+(-[a-z]+)*$/)
    assert.match(en,/[A-Za-z]/)
    assert.ok(classes.length&&classes.length===new Set(classes).size,id)
    for(const cls of classes)counts[cls]=(counts[cls]||0)+1
    for(const field of [name,school,time,range,components,duration,brief])assert.match(field,/[а-яё]/i,id)
    assert.equal(ritual,false,id)
    assert.equal(checks.includes('Концентрация'),concentration,id)
    if(level===0)assert.match(brief,/5-м.*11-м.*17-м/,id)
    assert.match(path,/^\/spells\/\d+-[^/]+\/$/,id)
    assert.equal(lssId,null,id)
  }
  assert.deepEqual(counts,{artificer:7,bard:2,cleric:2,druid:3,paladin:2,ranger:3,sorcerer:11,warlock:15,wizard:19})
  for(const id of ['sword-burst','lightning-lure','green-flame-blade','booming-blade']){
    assert.equal(spell(id)[3],0)
    assert.deepEqual(spell(id)[5],['artificer','sorcerer','warlock','wizard'])
  }
})

test('Tasha distinguishes melee weapon attacks, spell attacks, costly components and slot scaling',()=>{
  for(const id of ['booming-blade','green-flame-blade']){
    assert.match(spell(id)[8],/^С, М .+1 серебряной монеты/)
    assert.equal(spell(id)[12],'Рукопашная атака оружием')
  }
  assert.match(spell('blade-of-disaster')[12],/атака заклинанием/)
  assert.match(spell('spirit-shroud')[13],/5-го.*7-го.*9-го/)
  const spirits=tce.filter(row=>row[0].startsWith('summon-'))
  assert.equal(spirits.length,9)
  for(const row of spirits){
    assert.equal(row[11],true,row[0])
    assert.ok(row[8].includes(row[3]*100+' зм'),row[0])
    assert.match(row[13],/уровень ячейки/i,row[0])
  }
})

test('2014 artificer learns 73 PHB, 15 XGE and 7 TCE spells, without subclass grants',()=>{
  const ids=new Set(artificerSpells14)
  assert.equal(ids.size,88)
  assert.equal(ids.size,artificerSpells14.length)
  const core=phb.filter(row=>ids.has(row[0]))
  const xanathar=xge.filter(row=>ids.has(row[0]))
  const tasha=tce.filter(row=>row[5].includes('artificer'))
  assert.deepEqual([core.length,xanathar.length,tasha.length],[73,15,7])
  assert.deepEqual(levels([...core,...xanathar,...tasha],6),[23,18,21,15,11,7])
  assert.ok(ids.has('mending')&&ids.has('absorb-elements')&&ids.has('revivify'))
  assert.ok(!ids.has('shield')&&!ids.has('fireball'))
  assert.deepEqual(spell('summon-construct')[5],['artificer','wizard'])
})

test('Tasha optional class lists describe only new grants on older spells',()=>{
  const counts={}
  const existing=new Map(phb.map(row=>[row[0],row[5]]))
  for(const [cls,ids] of Object.entries(tceExtraSpells14)){
    counts[cls]=ids.length
    assert.equal(new Set(ids).size,ids.length,cls)
    for(const id of ids){
      assert.ok(existing.has(id),id)
      assert.ok(!existing.get(id).includes(cls),cls+' '+id)
    }
  }
  assert.deepEqual(counts,{barbarian:0,bard:13,cleric:6,druid:13,fighter:0,monk:0,paladin:3,ranger:11,rogue:0,sorcerer:10,warlock:5,wizard:4})
  assert.equal(new Set(Object.values(tceExtraSpells14).flat()).size,54)
  assert.ok(tceExtraSpells14.bard.includes('aid'))
  assert.ok(tceExtraSpells14.ranger.includes('revivify'))
  assert.ok(tceExtraSpells14.druid.includes('aura-of-vitality'))
})
