import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed,roles} from '../red.js'
import {maxMoney} from '../red-gear.js'
import {weeklyJob,earnWeek,undoWeek,recognized,keyEvent,recordEvent,undoEvent,faceOff,readReputation} from '../red-reputation.js'
import {changeReputation,reputationView,hustle} from '../red-reputation-views.js'

const copy=h=>JSON.parse(JSON.stringify(h))
function blocked(h,act){
  const before=copy(h)
  assert.ok(act())
  assert.deepEqual(h,before)
}

test('RED weekly jobs match the three wage columns for every role, rank and die on pp. 385–388',()=>{
  const expected={
    rockerboy:['203332','315553','638886'],solo:['122101','233212','566535'],
    netrunner:['120222','231333','563666'],tech:['012111','123222','356555'],
    medtech:['121021','232132','565365'],media:['322203','533315','866638'],
    lawman:['120122','231233','563566'],exec:['302332','513553','836886'],
    fixer:['222023','333135','666368'],nomad:['111210','222321','555653']
  }
  assert.deepEqual(Object.keys(expected).sort(),Object.keys(roles).sort())
  for(const [role,columns] of Object.entries(expected)){
    for(let rank=1;rank<=10;rank++){
      const rows=Array.from({length:6},(_,i)=>weeklyJob(role,rank,i+1))
      assert.equal(rows.map(r=>r.pay/100).join(''),columns[rank<5?0:rank<8?1:2],role+' '+rank)
      assert.equal(new Set(rows.map(r=>r.title)).size,6)
    }
  }
})

test('RED a week uses one retained or current role and snapshots its rank and month without changing the calendar',()=>{
  const h=createRed()
  h.role='nomad'
  h.rank=1
  h.previousRoles={tech:8}
  h.housing.month=2
  const money=h.money
  assert.equal(earnWeek(h,'tech',3).pay,600)
  assert.equal(earnWeek(h,'nomad',6).pay,0)
  assert.equal(h.housing.month,2)
  assert.equal(h.money,money+600)
  assert.deepEqual(h.reputationLog.weeks,[{role:'tech',rank:8,die:3,month:2},{role:'nomad',rank:1,die:6,month:2}])
  h.previousRoles.tech=4
  h.housing.month++
  assert.equal(undoWeek(h),'')
  assert.equal(h.money,money+600)
  h.money=599
  blocked(h,()=>undoWeek(h))
  h.money=600
  assert.equal(undoWeek(h),'')
  assert.equal(h.money,0)
  blocked(h,()=>undoWeek(h))
})

test('RED invalid job requests and wallet overflow do not record a week or change funds',()=>{
  const h=createRed()
  for(const role of ['nomad','bad','constructor',['rockerboy']])blocked(h,()=>earnWeek(h,role,1).error)
  for(const die of [0,2.1,7,'1',NaN])blocked(h,()=>earnWeek(h,h.role,die).error)
  h.money=maxMoney-200
  assert.equal(earnWeek(h,h.role,1).pay,200)
  assert.equal(h.money,maxMoney)
  blocked(h,()=>earnWeek(h,h.role,1).error)
  assert.equal(earnWeek(h,h.role,2).pay,0)
})

test('RED reputation records lesser deeds but only a higher one replaces the defining event',()=>{
  const h=createRed()
  assert.equal(recordEvent(h,'Концерт',4,false),'')
  assert.equal(recordEvent(h,'Побег',3,true),'')
  assert.equal(recordEvent(h,'Молчание',4,true),'')
  assert.equal(keyEvent(h).text,'Концерт')
  assert.equal(h.reputation,4)
  assert.equal(recordEvent(h,'Бросил команду',7,true),'')
  assert.equal(keyEvent(h).text,'Бросил команду')
  assert.equal(h.reputation,7)
  assert.equal(undoEvent(h),'')
  assert.equal(h.reputation,4)
  assert.equal(keyEvent(h).text,'Концерт')
  assert.equal(undoEvent(h),'')
  assert.equal(undoEvent(h),'')
  h.reputation=6
  assert.equal(undoEvent(h),'')
  assert.equal(h.reputation,6)
  assert.equal(recordEvent(h,'Старая история',6,true),'')
  assert.equal(keyEvent(h).coward,true)
  assert.equal(undoEvent(h),'')
  assert.equal(h.reputation,6)
  blocked(h,()=>undoEvent(h))
  for(const args of [['',1,false],[' ',1,false],['X',0,false],['X',11,false],['Y',2,1],['Z'.repeat(241),3,true]])
    blocked(h,()=>recordEvent(h,...args))
})

test('RED first impressions are strict, facedowns use signed reputation, active COOL and an unmodified d10',()=>{
  const h=createRed()
  for(let level=0;level<=10;level++){
    const hits=Array.from({length:10},(_,i)=>recognized(level,i+1)).filter(Boolean)
    assert.equal(hits.length,Math.max(0,level-1))
  }
  const d={...calculateRed(h),effective:{КРУТ:8},penalty:2}
  recordEvent(h,'Рейд',4,false)
  assert.deepEqual(faceOff(h,d,10),{reputation:4,total:20,result:''})
  assert.equal(faceOff(h,d,1,11).result,'tie')
  assert.equal(faceOff(h,d,1,10).result,'win')
  recordEvent(h,'Побег',7,true)
  assert.deepEqual(faceOff(h,d,1,1),{reputation:-7,total:0,result:'loss'})
  assert.equal(recognized(h.reputation,6),true)
  assert.equal(h.reputation,7)
  assert.equal(faceOff(h,d,11),undefined)
  assert.equal(faceOff(h,d,9,2.5),undefined)
})

function command(h,value,fields={},die){
  const trace={rolls:0}
  const panel={querySelector:key=>{
    const v=fields[key.split('"')[1]]
    if(v===undefined)return
    return {checked:v===true,value:String(v),valueAsNumber:Number(v),reportValidity:()=>v!==false}
  }}
  changeReputation(h,calculateRed(h),{dataset:{value},closest:()=>panel},{
    askDice:(label,[g],done)=>{
      trace.rolls++
      assert.equal(g.count,1)
      if(die!==undefined)done(sides=>{
        assert.equal(sides,g.sides)
        return die
      })
    },
    show:(title,body)=>{trace.body=body},
    done:msg=>{trace.message=msg}
  })
  return trace
}
test('RED weekly action requires a free week, cancels cleanly and records only confirmed rolls',()=>{
  const h=createRed(),before=copy(h)
  const fields={role:h.role,week:true}
  assert.equal(command(h,'hustle',{...fields,week:false},2).rolls,0)
  assert.equal(command(h,'hustle',fields).rolls,1)
  assert.deepEqual(h,before)
  assert.match(command(h,'hustle',fields,5).body,/300 eb/)
  assert.equal(h.money,before.money+300)
  command(h,'undoWeek',fields)
  assert.deepEqual(h,before)
  command(h,'add',{level:4,text:'Дело',coward:true})
  assert.match(command(h,'recognize',{},4).body,/не слышали/)
  assert.match(command(h,'face',{opponent:3},1).body,/Ничья/)
  assert.match(command(h,'face',{opponent:4},1).body,/Поражение/)
  assert.match(command(h,'face',{opponent:''},10).body,/Сравните/)
  assert.equal(h.spentLuck,0)
})

test('RED reputation and weekly history print escaped snapshots and survive a native save',()=>{
  const h=createRed()
  recordEvent(h,'<img src=x>',6,true)
  recordEvent(h,'<script>event</script>',2,false)
  earnWeek(h,h.role,1)
  assert.deepEqual(readReputation(copy(h.reputationLog),1),h.reputationLog)
  assert.deepEqual(readRed(copy(h)),h)
  const old=copy(h)
  delete old.reputationLog
  assert.deepEqual(readRed(old).reputationLog,readReputation())
  assert.equal(readRed(old).reputation,6)
  for(const print of [true,false]){
    const d=calculateRed(h)
    const html=reputationView(h,d,print)+(print?'':hustle(h,d))
    assert.match(html,/&lt;img/)
    assert.match(html,/&lt;script/)
    assert.match(html,/200 eb/)
    assert.doesNotMatch(html,/<img|<script|undefined|NaN/)
    if(print)assert.doesNotMatch(html,/<input|<button|<select/)
  }
})

test('RED reputation import rejects malformed entries, invalid rolls and weeks from future months',()=>{
  const empty=readReputation()
  const wrong=[null,[],{},1,{events:[{}],weeks:[]}]
  const event={text:'Эфир',level:4,coward:false,before:2}
  for(const patch of [{level:0},{level:11},{before:-1},{before:11},{text:' '},{text:2},{coward:0}]){
    wrong.push({...empty,events:[{...event,...patch}]})
  }
  for(const patch of [{role:'constructor'},{die:0},{rank:0},{rank:11},{die:'3'},{month:2},{month:0}]){
    wrong.push({...empty,weeks:[{role:'solo',rank:4,die:3,month:1,...patch}]})
  }
  for(const bad of wrong)assert.throws(()=>readReputation(bad,1),/Cyberpunk RED/)
})
