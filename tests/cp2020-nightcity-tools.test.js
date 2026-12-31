import test from 'node:test'
import assert from 'node:assert/strict'
import {faceRoller} from '../dnd-dice.js'
import {information,callRate,phoneNumber,lines,prefixes,parkingRisk} from '../cp2020-nightcity-terminal.js'
import {parking} from '../cp2020-nightcity-gear.js'
import {ncZones,decodeThreat} from '../cp2020-nightcity.js'
import {districts,opponents,streetTables,rollStreet,storefronts} from '../cp2020-nightcity-referee.js'

test('DataTerm adds each relevant modifier and bounds only the final percentile chance',()=>{
  assert.deepEqual(information({}),{mods:[95],total:95,chance:95})
  assert.equal(information({publications:1}).chance,100)
  assert.deepEqual(information({publications:2,open:true,subjects:[0]}),{mods:[95,10,10,-30],total:85,chance:85})
  assert.equal(information({publications:3,open:true,subjects:[1,4],age:2,person:4,place:2}).chance,45)
  assert.equal(information({publications:5,person:4,place:1}).chance,100)
  assert.equal(information({secret:true,place:5,person:1,age:7}).chance,0)
  assert.equal(information({age:7,person:3,place:4}).chance,0)
  for(const publications of [NaN,-1,2.4,'1',Number.MAX_SAFE_INTEGER])assert.equal(information({publications}),null)
  assert.equal(information({subjects:[5]}),null)
})

test('Night City numbers use four separate six-sided dice. Call tariffs use the printed direction',()=>{
  assert.equal(prefixes.length,14)
  assert.deepEqual(lines.map(([,p])=>p),[95,80,20,95,20,10])
  const roll=faceRoller([{count:4,sides:6}],[[6,2,1,6]])
  assert.equal(phoneNumber(551,roll),'(666) 551-6216')
  assert.equal(callRate(553,664,true),1.11)
  assert.equal(callRate(664,553,true),1.11)
  assert.equal(callRate(551,551,true),0)
  assert.equal(callRate(551,552,true),0.01)
  assert.equal(callRate(415,213,false),3.30)
  assert.equal(callRate(213,415,false),3)
  assert.equal(callRate(666,515,false),1.75)
  assert.equal(callRate(213,666,false),2.5)
  assert.equal(callRate(666,666,false),null)
  assert.equal(callRate(415,213,true),null)
})

test('Parking probabilities are for a full garage or landing pad and apply to the airport lot too',()=>{
  for(const item of parking){
    assert.deepEqual([parkingRisk(item,false),parkingRisk(item,true)],item.id.startsWith('nc-pad-')?[70,20]:[40,15])
  }
})

test('Only the eighteen central districts have 1d10 encounters, with separate referee contacts',()=>{
  assert.equal(districts.size,24)
  let contacts=0,events=0
  for(const [code] of ncZones){
    if(code==='D'){assert.ok(!districts.has(code));continue}
    const data=districts.get(code)
    const central=/^[ABC]/.test(code)
    assert.equal(data.encounters.length,central?10:0,code)
    assert.equal(data.contacts.length>0,central,code)
    assert.ok([...data.contacts,...data.encounters].every(s=>typeof s==='string'&&s.trim()),code)
    contacts+=data.contacts.length
    events+=data.encounters.length
  }
  assert.equal(contacts,141)
  assert.equal(events,180)
  assert.equal(opponents.length,29)
  for(const g of opponents)assert.equal(decodeThreat(g.threat).code,g.threat,g.name)
})

test('Combat Zone rolls keep type, condition and crew size separate. Shops use one d10 each',()=>{
  const results=(index,...faces)=>{
    const table=streetTables[index]
    return rollStreet(table,faceRoller([table],[faces]))
  }
  assert.match(results(0,1,2),/Церковь.*пустует/)
  assert.match(results(0,8,7),/Завод.*банда/)
  assert.match(results(0,10,10),/Офисы.*Муверов/)
  assert.match(results(1,1,1),/Сердце Воина.*Численность 2.*B2C/)
  assert.match(results(1,10,10),/Кровавые Бритвы.*Численность 11/)
  assert.match(results(2,6),/скримлистами/)
  assert.match(results(3,10),/Канализация/)
  const shops=storefronts(10,faceRoller([{count:10,sides:10}],[[1,2,3,4,5,6,7,8,9,10]]))
  assert.equal(shops.length,10)
  assert.equal(shops.filter(s=>s.includes('Безделушки')).length,3)
  assert.match(shops[8],/Линг По/)
})
