import test from 'node:test'
import assert from 'node:assert/strict'
import {faceRoller} from '../dnd-dice.js'
import {transitAt,transitDelay,upcomingTransit,transitPanel,setupTransit} from '../cp2020-nightcity-transit.js'

test('Night City buses and trains respect rush hour boundaries and uncovered periods',()=>{
  assert.deepEqual(transitAt('bus','04:59'),{next:'05:00'})
  assert.equal(transitAt('bus','05:00').interval,20)
  assert.equal(transitAt('bus','08:00').interval,35)
  assert.deepEqual(transitAt('bus','16:00'),{next:'16:30'})
  assert.equal(transitAt('bus','16:30').interval,10)
  assert.deepEqual(transitAt('bus','19:00'),{start:'19:00',end:'24:00',interval:30,chance:40})
  assert.deepEqual(transitAt('rail','00:00'),{next:'05:00'})
  assert.deepEqual(transitAt('rail','08:15'),{next:'08:30'})
  assert.deepEqual(transitAt('rail','12:29'),{next:'12:30'})
  assert.deepEqual(transitAt('rail','19:00'),{next:'19:30'})
  for(const [t,i,c] of [['05:00',10,30],['08:30',15,20],['12:30',30,10],['16:30',10,50],['23:59',30,30]]){
    const window=transitAt('rail',t)
    assert.deepEqual([window.interval,window.chance],[i,c])
  }
  for(const t of ['24:00','8:00','10:60','',null,42])assert.equal(transitAt('bus',t),null)
  assert.equal(transitAt('air','16:30'),null)
})

test('Night City delays consume 3d10 minutes followed by one transport-specific d6',()=>{
  const groups=[{count:3,sides:10},{count:1,sides:6}]
  assert.deepEqual(transitDelay('bus',faceRoller(groups,[[10,2,4],[5]])),
    {faces:[10,2,4],minutes:16,event:5,reason:'Угон автобуса'})
  assert.equal(transitDelay('rail',faceRoller(groups,[[1,1,1],[5]])).reason,'Человек на путях')
  for(const mode of ['rail','bus']){
    assert.equal(transitDelay(mode,n=>n).minutes,30)
    assert.equal(transitDelay(mode,()=>1).minutes,3)
    assert.throws(()=>transitDelay(mode,()=>11))
    assert.throws(()=>transitDelay(mode,n=>n===6?7:1))
  }
  assert.throws(()=>transitDelay('ferry',()=>1))
})

test('Night City ferries use the correct direction, including the first long crossing and overnight wait',()=>{
  assert.deepEqual(upcomingTransit('ferry',1,'06:00')[0],{at:'06:00',arrival:'10:30',duration:270,wait:0,nextDay:false})
  assert.deepEqual(upcomingTransit('ferry',0,'21:01')[0],{at:'06:00',arrival:'07:00',duration:60,wait:539,nextDay:true})
  assert.deepEqual(upcomingTransit('ferry',2,'07:31')[0],{at:'08:00',arrival:'09:00',duration:60,wait:29,nextDay:false})
  assert.deepEqual(upcomingTransit('ferry',3,'17:00')[0],{at:'18:00',arrival:'20:30',duration:150,wait:60,nextDay:false})
})

test('Night City flights merge carriers by wait and discard impossible departures',()=>{
  const la=upcomingTransit('air',0,'23:59')
  assert.equal(la.length,11)
  assert.ok(la.slice(0,3).every(t=>t.at==='00:00'&&t.wait===1&&t.nextDay))
  assert.equal(upcomingTransit('air',8,'01:59')[0].at,'02:00')
  for(let i=0;i<13;i++){
    const trips=upcomingTransit('air',i,'13:24')
    assert.ok(trips.length)
    assert.ok(trips.every((t,j)=>t.wait>=0&&t.wait<1440&&(!j||t.wait>=trips[j-1].wait)))
  }
  for(const input of [['rail',0,'13:00'],['air',13,'22:00'],['air',1.5,'00:00'],['ferry',-1,'14:00'],['ferry',1,'']]){
    assert.deepEqual(upcomingTransit(...input),[])
  }
})

test('Night City transit panel asks for extra dice only on delays and clears old results on change',()=>{
  const fields=Object.fromEntries([...transitPanel.matchAll(/data-transit="(\w+)"/g)].map(([,id])=>[id,{}]))
  fields.mode.value='bus'
  fields.time.value='09:00'
  const rolls=[[[21]],[[20]],[[2,3,4],[1]]]
  setupTransit({querySelector:selector=>fields[selector.split('"')[1]]},(_,groups,done)=>{
    done(faceRoller(groups,rolls.shift()))
  })
  fields.roll.onclick()
  assert.match(fields.result.textContent,/без задержки/)
  assert.equal(rolls.length,2)
  fields.roll.onclick()
  assert.match(fields.result.textContent,/9 мин.*Драка/)
  assert.equal(rolls.length,0)
  fields.time.value='16:10'
  fields.time.oninput()
  assert.equal(fields.result.textContent,'')
  assert.equal(fields.roll.disabled,true)
  fields.mode.value='ferry'
  fields.route.value='0'
  fields.mode.onchange()
  assert.equal(fields.actions.hidden,true)
  assert.equal(fields.destination.hidden,false)
  assert.match(fields.preview.textContent,/17:00.*18:00/)
  fields.mode.value='air'
  fields.mode.onchange()
  assert.match(fields.note.textContent,/50:00/)
  assert.doesNotMatch(fields.list.innerHTML,/50:00/)
})
