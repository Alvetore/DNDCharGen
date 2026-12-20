import test from 'node:test'
import assert from 'node:assert/strict'
import {prepareRedGuide} from '../red-guide.js'
import {findEntries,ALL} from '../book.js'
import {article} from '../views.js'
import {programs} from '../red-net-data.js'
import {netSkills} from '../red-abilities.js'
import {vehicles,upgrades} from '../red-fleet.js'
import {rooms,morale} from '../red-hq.js'
import {acpaModels,factoryMods} from '../red-acpa-data.js'
import {acpaParts} from '../red-acpa.js'
import {bodies} from '../red-fbc-data.js'
import {kitItem,marketBooks} from '../red-market.js'
import {injuries,injuryScale} from '../red-trauma.js'

const guide=prepareRedGuide()
const search=(text,type=ALL,filter={})=>findEntries(type,text,filter,new Set(),guide)
function card(path,name){
  const key='red/'+path,e=guide.book.get(key)
  assert.ok(e,key)
  assert.ok(e.name.includes(name),name)
  assert.ok(search(name).includes(e),name)
  assert.ok(e.brief.trim()&&e.full.trim(),key)
  assert.match(e.publication,/стр\. \d+/)
  assert.ok(e.related.length&&e.related.every(k=>guide.book.has(k)),key)
  assert.doesNotMatch(article(key),/undefined|NaN|\[object Object\]/)
  return e
}

test('RED guide · netrunning covers Interface actions, combat, all deck items and source filters',()=>{
  const access=card('13/access','Вход в сеть')
  assert.match(access.full,/1–3\t2\n4–6\t3\n7–9\t4\n10\t5/)
  assert.match(article(access.key),/<table>/)
  const rules=card('13/interface','Интерфейс')
  for(const name of netSkills)assert.ok((rules.brief+rules.full).includes(name),name)
  assert.match(card('13/combat','Сетевой бой').full,/ЦЕЛ 0/)
  assert.match(card('13/ice','Чёрный ЛЁД').full,/ВСП.*1к10/)
  for(const [id,p] of programs){
    const e=card('13/program-'+id,p.name)
    assert.equal(e.fields['Слоты деки'],String(p.slots))
    assert.equal(e.brief,p.tip)
    if(p.kind==='ice'){
      assert.equal(e.fields['Обнаружение'],'ВСП '+p.per+' · РЕА '+p.speed)
      assert.ok(e.fields['Атака и защита'].includes('ЦЕЛ '+p.rez))
    }
    if(p.kind==='attack')assert.equal(e.fields['Цель'],p.target)
    if(p.once)assert.match(e.full,/раз за нетран/)
  }
  assert.equal(search('',13,{source:marketBooks.interface}).length,3)
  assert.equal(search('',13,{group:'Чёрный лёд'}).length,12)
  assert.match(guide.book.get('red/13/program-backup').full,/лимиты/)
})

test('RED guide · family fleet, ranks, capacities and tuning prerequisites',()=>{
  for(const [id,v] of Object.entries(vehicles)){
    const e=card('14/vehicle-'+id,v.name)
    assert.equal(e.fields['ПСП'],String(v.hp))
    assert.equal(e.fields['Мото'],v.rank+'+')
    if(v.perRoom)assert.ok(e.full.includes('Минимум комнат — '+v.seats/v.perRoom+'.'))
  }
  for(const [id,[name,rank]] of Object.entries(upgrades)){
    const e=card('14/upgrade-'+id,name)
    assert.equal(e.fields['Ранг Мото'],rank+'+')
    assert.match(e.full,/Совместимость/)
  }
  const rocket=guide.book.get('red/14/upgrade-rocket')
  assert.match(rocket.full,/Автомобиль/)
  assert.doesNotMatch(rocket.full,/Zonda|Гирокоптер|мотоцикл|Гидроцикл/)
  assert.ok(rocket.related.includes('red/14/upgrade-heavy'))
  assert.match(guide.book.get('red/14/upgrade-glass').full,/30 ПЗ/)
  assert.equal(search('',14,{group:'Тюнинг'}).length,Object.keys(upgrades).length)
})

test('RED guide · HQ upgrades include modernizations and all morale tiers',()=>{
  for(const [id,[name,brief,upgrade]] of Object.entries(rooms)){
    const e=card('7/hq-'+id,name)
    assert.equal(e.brief,brief)
    assert.equal(e.fields['Покупка'],'40 ОУ ШК')
    for(const text of id==='morale'?morale:[upgrade])assert.ok(e.full.includes(text),text)
  }
})

test('RED guide · ACPA has actual components and factory modifications',()=>{
  const parts=acpaParts()
  for(const [id,m] of Object.entries(acpaModels)){
    const e=card('6/acpa-'+id,m.name)
    assert.equal(e.fields['ПЗ'],String(m.hp))
    assert.equal(e.fields['ОС'],String(m.sp))
    for(const kind of ['weapons','implants'])for(const k of m[kind]){
      assert.ok(e.full.includes(parts[kind].get(k).name),k)
      const extra=factoryMods[id]?.[k]
      if(extra)assert.ok(e.full.includes(extra),extra)
    }
  }
})

test('RED guide · full-body conversion separates Biosystem and chassis costs and losses',()=>{
  assert.equal(search('',11,{group:'Полная конверсия тела'}).length,Object.keys(bodies).length)
  const rules=card('11/fbc','Полная конверсия тела')
  assert.match(rules.full,/4 часа.*СЛ 17/)
  for(const [key,injury] of injuries)if(!injuryScale({fbc:true},key))
    assert.ok(rules.full.toLowerCase().includes(injury.name.toLowerCase()),injury.name)
  for(const [id,b] of Object.entries(bodies)){
    const e=card('11/fbc-'+id,b.name)
    assert.equal(e.fields['ТЕЛО'],String(b.body))
    assert.equal(e.fields['Средняя ПЧ корпуса'],String(b.loss))
    assert.match(e.fields['Бросок ПЧ'],/\d+к6/)
    assert.equal(Number(e.fields['С Биосистемой'].replace(/\D/g,'')),10000+b.price)
    for(const k of Object.keys(b.kit))assert.ok(e.full.includes(kitItem(k).name),k)
  }
})
