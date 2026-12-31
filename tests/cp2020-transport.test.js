import test from 'node:test'
import assert from 'node:assert/strict'
import {skills} from '../cp2020-data.js'
import {catalog} from '../cp2020-market.js'
import {vehicleProfile,vehicleSections} from '../cp2020-transport.js'

const profile=id=>vehicleProfile(catalog.get(id))
const stats=id=>{
  const {type,skill,handling,sp,sdp}=profile(id)
  return [type,skill,handling,sp,sdp]
}

test('CP2020 transport covers vehicles from five sources, excluding rides and upgrades',()=>{
  const vehicles=[...catalog.values()].filter(item=>vehicleProfile(item))
  assert.equal(vehicles.length,48)
  assert.deepEqual(['g','cb','uk','gw','nw'].map(prefix=>vehicles.filter(item=>item.id.startsWith(prefix+'-')).length),[13,13,8,2,12])
  const rejected=[...catalog.values()].filter(item=>item.group==='Транспорт'&&!vehicleProfile(item))
  assert.deepEqual(rejected.map(item=>item.id).sort(),[
    'cb-bell-ir','cb-bell-modem','cb-pedicab-ride','cb-shiva-plugs','cb-thundergod-control'
  ])
  for(const item of vehicles){
    const p=vehicleProfile(item)
    assert.ok(['car','limo','sport','av4','av6','av7','motorcycle','truck','rotor','tilt','boat','other'].includes(p.type))
    if(p.skill!==null)assert.ok(Object.hasOwn(skills,p.skill),item.id)
    assert.equal(typeof p.speed,'string')
    assert.equal(typeof p.note,'string')
    assert.ok(p.note.includes(item.note))
    assert.ok(Number.isInteger(p.handling))
    for(const n of [p.sp,p.sdp])assert.ok(n===null||(Number.isInteger(n)&&n>=0))
    assert.ok(Array.isArray(p.parts))
  }
  const car=catalog.get('g-sedan')
  for(const item of [null,undefined,{...car,id:'constructor'},{...car,id:'unknown'},{...car,kind:'weapon'},{...car,group:'Другое'}])
    assert.equal(vehicleProfile(item),null)
})

test('CP2020 standard cars use generic SDP while optional armour and type bonuses stay separate',()=>{
  for(const id of ['g-city-car','g-subcompact','g-sedan','g-luxury-car']){
    assert.deepEqual(stats(id),['car','driving',0,null,50])
    assert.match(profile(id).note,/до 20 SP/)
  }
  assert.deepEqual(stats('g-sports-car'),['sport','driving',0,null,50])
  assert.equal(profile('g-sports-car').speed,'340 км/ч')
  assert.deepEqual(stats('g-scooter'),['motorcycle','motorcycle',0,null,null])
  assert.match(profile('g-motorcycle').speed,/105 км\/ч.*225 км\/ч/)
})

test('CP2020 Chromebook preserves opposite manoeuvre adjustments and distinguishes absent, variable and unknown armour',()=>{
  assert.deepEqual(stats('cb-shiva'),['motorcycle','motorcycle',5,null,32])
  assert.deepEqual(stats('cb-bell-spy-eye'),['rotor','pilotRotor',-2,12,65])
  assert.deepEqual(stats('cb-thundergod'),['motorcycle','motorcycle',0,0,35])
  assert.equal(profile('cb-thundergod').speed,'')
  assert.deepEqual(stats('cb-sikorsky-dragon'),['rotor','pilotRotor',0,null,400])
  assert.match(profile('cb-sikorsky-dragon').note,/до 90 SP/)
  assert.deepEqual(stats('cb-punknaught'),['other',null,0,null,null])
  assert.match(profile('cb-punknaught').note,/20 SP.*60–80 SDP/)
  assert.deepEqual(stats('cb-av-9'),['other','pilotAV',0,45,180])
  assert.deepEqual(stats('cb-pedicab'),['other',null,0,null,15])
  assert.equal(profile('cb-bmw-9018s').speed,'210 миль/ч')
})

test('CP2020 UK and Greenwar retain source units, only applying actual check modifiers',()=>{
  assert.deepEqual(stats('uk-titan'),['other','heavyMachinery',-1,30,500])
  assert.deepEqual(stats('uk-pursuit'),['car','driving',2,25,100])
  assert.deepEqual(stats('uk-patrol-boat'),['boat',null,1,40,100])
  assert.deepEqual(stats('uk-wyvern'),['tilt','pilotRotor',0,20,120])
  assert.deepEqual(stats('uk-goodyear'),['other','pilotDirigible',0,20,200])
  assert.deepEqual(stats('gw-bell'),['other','pilotFixed',0,25,150])
  assert.deepEqual(stats('gw-cetaen'),['boat',null,0,40,500])
  assert.equal(profile('gw-bell').speed,'1,5 Маха')
  assert.equal(profile('gw-cetaen').speed,'30 узлов')
})

test('CP2020 Northwest keeps all 47 parts independent, preserving source order and stable IDs',()=>{
  const vehicles=[...catalog.values()].map(vehicleProfile).filter(p=>p?.parts.length)
  assert.equal(vehicles.length,11)
  assert.equal(vehicles.flatMap(p=>p.parts).length,47)
  for(const p of vehicles){
    assert.equal(p.sp,null)
    assert.equal(p.sdp,null)
    assert.equal(new Set(p.parts.map(part=>part.id)).size,p.parts.length)
  }
  assert.deepEqual(stats('nw-twin-otter'),['other','pilotFixed',0,40,80])
  assert.deepEqual(stats('nw-wolverine'),['other','driving',1,null,null])
  assert.equal(profile('nw-arctic-cat').handling,-2)
  const wolverine=profile('nw-wolverine')
  assert.deepEqual(wolverine.parts,[
    {id:'tracks',name:'Гусеницы',sp:15,sdp:25},
    {id:'body',name:'кузов',sp:10,sdp:20},
    {id:'engine',name:'двигатель',sp:10,sdp:20},
    {id:'skis',name:'рулевые полозья',sp:5,sdp:10},
    {id:'windshield',name:'лобовое стекло',sp:5,sdp:10}
  ])
  assert.deepEqual(profile('nw-grizzly').parts[1],{id:'engine',name:'двигатель',sp:20,sdp:2})
  assert.deepEqual(profile('nw-grader').parts[3],{id:'bucket',name:'ковш',sp:100,sdp:100})
  assert.equal(profile('nw-mitsubishi').parts[0].sdp,6)
  wolverine.parts[0].sdp=0
  assert.equal(profile('nw-wolverine').parts[0].sdp,25)
})

test('CP2020 sections use the hull only for vehicles without individual parts',()=>{
  assert.deepEqual(vehicleSections(null),[])
  assert.deepEqual(vehicleSections(undefined),[])
  assert.deepEqual(vehicleSections(profile('cb-thundergod')),[{id:'hull',name:'Корпус',sp:0,sdp:35}])
  assert.deepEqual(vehicleSections(profile('cb-countach')),[{id:'hull',name:'Корпус',sp:null,sdp:null}])
  const grader=profile('nw-grader')
  assert.equal(vehicleSections(grader),grader.parts)
})

test('CP2020 malformed stats never become partial numbers or shift damage onto a different part',()=>{
  const base=catalog.get('nw-ford')
  const read=fields=>vehicleProfile({...base,note:undefined,fields})
  const summary=read({SP:'',SDP:'60–80',Манёвренность:'+1 за скорость'})
  assert.deepEqual(summary,{type:'truck',skill:'driving',speed:'',handling:0,sp:null,sdp:null,parts:[],note:''})
  for(const fields of [{SP:'12'},{SDP:'5 / 12 / 7 / ?'},{'Узлы для SP и SDP':'шины / шины / кузов / окна'}]){
    const p=read({...base.fields,...fields})
    assert.deepEqual(p.parts,[])
    assert.equal(p.sp,null)
    assert.equal(p.sdp,null)
  }
})
