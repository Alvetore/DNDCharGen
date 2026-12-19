import test from 'node:test'
import assert from 'node:assert/strict'
import {faceRoller} from '../dnd-dice.js'
import {createRed,calculateRed,readRed,redCheck} from '../red.js'
import {askRedCheck,checkFormula,spendLuck} from '../red-check.js'
import {luckChoice,result} from '../red-views.js'
import {changePurchase} from '../red-gear.js'
import {changeProgram,deckAction} from '../red-net.js'
import {rollInterface} from '../red-net-views.js'

const check={title:'Проверка',base:12,penalty:2}
function prompts(){
  const queue=[]
  return {
    askDice(title,groups,done,allowLuck=false){queue.push({title,groups,done,allowLuck})},
    next(faces,commitLuck){
      const {groups,done}=queue.shift()
      assert.equal(groups[0].count,faces.length)
      done(faceRoller(groups,[faces]),[faces],commitLuck)
    },
    queue
  }
}

test('RED luck spending is integral, cannot exceed the remaining pool and survives a round trip',()=>{
  const h=createRed()
  assert.equal(spendLuck(h,4),4)
  for(const invalid of [-1,0,1.5,3,'1',true,Infinity,NaN,null,undefined]){
    assert.equal(spendLuck(h,invalid),0)
    assert.equal(h.spentLuck,4)
  }
  const copy=readRed(JSON.parse(JSON.stringify(h)))
  assert.equal(calculateRed(copy).luck,2)
  assert.deepEqual([...luckChoice(2).matchAll(/option value="(\d+)"/g)].map(m=>m[1]),['0','1','2'])
  assert.equal(spendLuck(copy,2),2)
  assert.equal(spendLuck(copy,1),0)
  assert.equal(calculateRed(copy).luck,0)
  for(const spentLuck of [-1,1.5,7])assert.throws(()=>readRed({...h,spentLuck}),/Cyberpunk RED/)
})

test('RED cancelling either manual prompt preserves luck and leaves the check unfinished',()=>{
  for(const first of [null,1,10]){
    const h=createRed(),p=prompts()
    askRedCheck(p.askDice,check,()=>assert.fail('cancelled check must not resolve'))
    assert.equal(p.queue[0].allowLuck,true)
    assert.deepEqual(p.queue[0].groups,[{count:1,sides:10,bonus:10}])
    if(first){
      p.next([first],()=>spendLuck(h,2))
      assert.equal(p.queue[0].allowLuck,false)
      assert.deepEqual(p.queue[0].groups,[{count:1,sides:10}])
    }
    p.queue.shift() // Closing the dialog discards the pending callback.
    assert.equal(p.queue.length,0)
    assert.equal(h.spentLuck,0)
  }
})

test('RED manual critical failure subtracts one extra die and uses the original luck choice exactly once',()=>{
  const h=createRed(),p=prompts()
  let roll
  askRedCheck(p.askDice,check,r=>{roll=r})
  p.next([1],()=>spendLuck(h,3))
  assert.equal(h.spentLuck,0)
  p.next([10],()=>assert.fail('the extra die cannot spend luck'))
  assert.equal(p.queue.length,0)
  assert.deepEqual(roll,{face:1,extra:-10,total:4,luck:3})
  assert.equal(h.spentLuck,3)
  assert.match(checkFormula(12,2,roll),/к10 \(1\) − 10 − 2 .*\+ 3 \(УДЧ\)/)
  assert.match(result({...check,dc:4},roll,2),/СЛ4 · Провал/)
  assert.match(result({...check,dc:3},roll,2),/СЛ3 · Успех/)
})

test('RED automatic double checks resolve primary faces before extras and charge one shared luck bonus',()=>{
  const h=createRed(),faces=[1,10,2,10]
  let best,results
  askRedCheck((title,groups,done,lucky)=>{
    assert.equal(lucky,true)
    assert.deepEqual(groups,[{count:2,sides:10,bonus:10}])
    done(sides=>{assert.equal(sides,10);return faces.shift()},false,()=>spendLuck(h,2))
  },{...check,twice:true},(winner,all)=>{best=winner;results=all})
  assert.deepEqual(faces,[])
  assert.deepEqual(results,[{face:1,extra:-2,total:11,luck:2},{face:10,extra:10,total:32,luck:2}])
  assert.equal(best,results[1])
  assert.equal(h.spentLuck,2)
})

test('RED recovery removes only the critical failure, disallowed luck is ignored, and ties keep the first roll',()=>{
  const p=prompts()
  let roll
  askRedCheck(p.askDice,{...check,recovery:true,allowLuck:false},r=>{roll=r})
  assert.equal(p.queue[0].allowLuck,false)
  p.next([1],()=>assert.fail('luck disabled'))
  assert.deepEqual(roll,{face:1,extra:0,total:11,luck:0})
  assert.doesNotMatch(checkFormula(12,2,roll),/УДЧ/)
  assert.deepEqual(redCheck(12,2,10,()=>6,true),{face:10,extra:6,total:26})
  let pair
  askRedCheck(p.askDice,{...check,twice:true},(best,all)=>{pair={best,all}})
  p.next([7,7])
  assert.equal(pair.best,pair.all[0])
  assert.equal(pair.best.total,17)
  assert.equal(p.queue.length,0)
})

test('RED Quick Wash commits the NET action and luck together only after both additional dice',()=>{
  const h={...createRed(),role:'netrunner',money:20000}
  for(const key of ['link','plugs','deck.normal'])assert.equal(changePurchase(h,key,1),'')
  assert.equal(changeProgram(h,'quickWash'),'')
  assert.equal(deckAction(h,'enter'),'')
  const before=structuredClone(h)
  const p=prompts(),output=[]
  const run=()=>rollInterface(h,calculateRed(h),'Плащ',{
    askDice:p.askDice,done:err=>assert.equal(err,''),show:(title,html)=>output.push(html)
  })
  for(const cancel of [true,false]){
    run()
    p.next([10,1],()=>spendLuck(h,2))
    assert.deepEqual(h,before)
    assert.deepEqual(output,[])
    assert.deepEqual(p.queue[0].groups,[{count:2,sides:10}])
    assert.equal(p.queue[0].allowLuck,false)
    if(cancel)p.queue.shift()
    else p.next([3,5])
  }
  assert.equal(h.netSpent,before.netSpent+1)
  assert.equal(h.net.washUsed,true)
  assert.equal(h.spentLuck,2)
  assert.equal(output.length,1)
  assert.match(output[0],/\+ 2 \(УДЧ\)/)
  assert.match(output[0],/результаты 19 и 2/)
})
