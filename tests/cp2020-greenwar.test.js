import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP,calculateCP} from '../cp2020.js'
import {journal,previewEntry,impactRolls,marketRoll,reward,issued,majority,finale} from '../cp2020-greenwar.js'
import {gwInvestors} from '../cp2020-greenwar-investors.js'
import {gwReferee} from '../cp2020-greenwar-referee.js'
import {cpGuide} from '../cp2020-book.js'
import {ALL,findEntries} from '../book.js'
import {sheet} from '../cp2020-views.js'
import {importFile} from '../lss.js'

const buy={day:1,kind:'buy',qty:500000,price:10,privateDeal:false,note:''}
const sell={...buy,kind:'sell',qty:1,price:11.05}
const expense={day:1,kind:'expense',price:20000,fund:'reserve',note:'Расход'}

test('Greenwar separates the two accounts, direct sales, votes and Browning fees',()=>{
  assert.equal(issued,10000000)
  assert.equal(majority,5000001)
  assert.equal(finale,5100000)
  const rows=[buy,expense,{...sell,privateDeal:true},{day:1,kind:'support',qty:4500002,note:''},{day:1,kind:'fee',qty:900,note:''}]
  const book=journal(rows)
  assert.deepEqual(book.state,{day:1,capital:4500001105,reserve:8000000,shares:499999,quote:10,buy:500000,sell:0,support:4500002,fee:900})
  const before=structuredClone(book)
  assert.equal(previewEntry(book,{...expense,fund:'capital',price:0.01}).state.capital,4500001104)
  assert.deepEqual(book,before)
  assert.equal(book.state.shares+book.state.support,majority)
  assert.ok(book.state.shares<finale)
  assert.equal(journal(rows.slice(0,-1)).state.fee,500)
})

test('Greenwar volume counts complete five percent blocks per day and direction',()=>{
  const rows=[{...buy,qty:1999999},{...buy,privateDeal:true},sell]
  assert.equal(impactRolls(journal(rows).state,'buy'),3)
  rows.push({...buy,qty:1},{...sell,qty:499999})
  const book=journal(rows)
  assert.equal(impactRolls(book.state,'buy'),4)
  assert.equal(impactRolls(book.state,'sell'),1)
  const next=previewEntry(book,{kind:'quote',day:2,price:9.55,note:''}).state
  assert.deepEqual([next.day,next.quote,next.buy,next.sell,next.shares],[2,9.55,0,0,2000000])
})

test('Greenwar JSON uses only replayable public rows, preserves old heroes and rejects corrupt journals',()=>{
  const h=createCP()
  const legacy={...h}
  delete legacy.greenwar
  assert.deepEqual(readCP(legacy),h)
  assert.doesNotMatch(sheet(h,calculateCP(h),true),/Зелёная война/)
  h.money=52.23
  h.greenwar=[buy,expense,sell]
  assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
  assert.deepEqual(readCP({...h,greenwar:[{...buy,modifier:3,capital:1,spoiler:'test'},expense,sell]}),h)
  const print=sheet(h,calculateCP(h),true)
  assert.match(print,/Зелёная война/)
  assert.doesNotMatch(print,/Вудрафф|Biotechnica|Расход|<input|<button/)
  for(const greenwar of [null,{},'test',[null],[sell],[{...buy,qty:5000001}],
    [buy,{...sell,qty:500001}],[{...buy,price:1,qty:10000000},buy],
    [buy,{...buy,kind:'support',qty:9500001}],[{...buy,privateDeal:1}],
    [{...expense,fund:'__proto__'}],[{...expense,price:100000.01}],[{...buy,qty:-1}],
    [{...buy,price:2.001}],[{...buy,qty:'10'}],[{...buy,day:0}],[{...buy,day:2},expense],
    [{...buy,note:'x'.repeat(181)}],[{...buy,kind:'constructor'}],[{...buy,kind:'fee',qty:1001}],
    Array(501).fill({...buy,qty:1})])assert.throws(()=>readCP({...h,greenwar}),/Cyberpunk 2020/)
})

test('Greenwar market applies the effective daily roll, one-time modifiers and an extra die only at extremes',()=>{
  const run=options=>marketRoll({price:10,modifier:0,table:9,...options})
  for(const [face,price,modifier] of [[2,9,-2],[3,9,1],[4,9,1],[5,11,0],[6,11,0],[7,11,-1],[8,11,-1],[9,11,2]]){
    assert.deepEqual(run({face}),{price,modifier,table:9,total:face})
  }
  assert.deepEqual(run({face:1,modifier:-3,extra:5}),{price:7.5,modifier:-3,table:10,total:-2})
  assert.deepEqual(run({face:9,modifier:1,pr:true,extra:2}),{price:12.5,modifier:-4,table:11,total:12})
  assert.deepEqual(run({face:2,modifier:1,pr:true}),{price:11,modifier:0,table:9,total:5})
  for(const face of [0,11,1,10,2.1])assert.throws(()=>run({face}))
  assert.throws(()=>run({face:4,price:1}))
})

test('Greenwar event rolls preserve pending effects and use the reversal on a natural ten',()=>{
  for(const [table,prices,mods] of [
    [10,[5,7.5,7.5,7.5,7.5,9,9,9,9,11],[0,1,1,-2,-2,-2,-2,-2,-2,0]],
    [11,[15,12.5,12.5,12.5,12.5,11,11,11,11,9],[0,-1,-1,2,2,2,2,2,2,0]]
  ])for(let face=1;face<=10;face++){
    const result=marketRoll({price:10,modifier:1,table,face,pr:true})
    assert.deepEqual(result,{price:prices[face-1],modifier:1+mods[face-1],table,total:face})
  }
  assert.equal(marketRoll({price:10.01,modifier:0,table:10,face:1}).price,5.01)
})

test('Greenwar compensation applies damage before losing the contract and keeps half-cents',()=>{
  assert.deepEqual(reward(500,0,false),{now:8000,dividend:125,later:15000})
  assert.deepEqual(reward(500,2,true),{now:4500,dividend:37.5,later:7000})
  assert.equal(reward(501,0,true).dividend,62.625)
  assert.throws(()=>reward(500,-1,false))
})

test('Greenwar player search and bookmarks never index referee dossiers',()=>{
  const search=(q,group)=>findEntries(5,q,{group},new Set(),cpGuide)
  assert.equal(search('Greenwar')[0].key,'cp2020/greenwar/briefing')
  assert.equal(search('','Брифинг').length,4)
  assert.equal(findEntries(3,'',{edition:'Зелёная война'},new Set(),cpGuide).length,3)
  assert.ok(cpGuide.book.get('cp2020/skill/stockMarket').related.includes('cp2020/greenwar/quote'))
  assert.equal(findEntries(ALL,'Вудрафф',{},new Set(),cpGuide).length,0)
  assert.equal(gwInvestors.reduce((sum,i)=>sum+(i.shares??0),0),3500000)
  assert.equal(gwInvestors.find(i=>i.id==='michaud').shares,null)
  assert.equal(gwReferee.length,18)
  assert.equal(new Set(gwReferee.map(r=>r.group)).size,5)
  for(const r of gwReferee)assert.ok(!cpGuide.book.has('cp2020/greenwar/'+r.id))
})
