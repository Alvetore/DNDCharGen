import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,calculateCP} from '../cp2020.js'
import {importFile,readNative} from '../lss.js'
import {acquire} from '../cp2020-market.js'
import {recognized,repBase,facedown,readFame,changeRival,reputationLevels} from '../cp2020-reputation.js'
import {rivalField,refereeDuel} from '../cp2020-reputation-views.js'
import {meleePlan,resolveMelee} from '../cp2020-melee.js'
import {shotPlan,resolveShot} from '../cp2020-shooting.js'
import {areaPlan} from '../cp2020-area.js'
import {tourScenes} from '../cp2020-eurotour-referee.js'
import {editor,sheet} from '../cp2020-views.js'
import {cpGuide} from '../cp2020-book.js'

const fighter=(cool,reputation,coward=false)=>({cool,reputation,coward})
const rival='Тень <Север> & "Лёд"'
function hero(){
  const h=createCP()
  h.reputation=6
  h.fame=changeRival({note:'Поступок <img src=x>',coward:true,rivals:[]},rival)
  return h
}

test('CP2020 recognition includes equality for every rank, independently of cowardice',()=>{
  assert.equal(reputationLevels.length,11)
  const article=cpGuide.book.get('cp2020/rule/reputation')
  assert.equal(article.publication,'Основная книга, с. 54–55')
  for(let i=0;i<=10;i++){
    assert.ok(article.full.includes(i+'\t'+reputationLevels[i]))
    for(let n=1;n<=10;n++)assert.equal(recognized(i,n),n<=i)
    assert.equal(repBase(fighter(3,i)),3+i)
    assert.equal(repBase(fighter(3,i,true)),3-i)
  }
  for(const n of [0,11,1.5,'1',null,NaN])assert.throws(()=>recognized(4,n))
  for(const n of [-1,11,2.5,'2',null,NaN])assert.throws(()=>recognized(n,1))
})

test('CP2020 p. 55 facedown uses one die apiece, no penalty on ties, signed reputations and current COOL',()=>{
  const a=fighter(4,6),b=fighter(10,3)
  assert.deepEqual(facedown(a,b,4,3),{total:14,opposingTotal:16,outcome:-1})
  assert.deepEqual(facedown(a,b,4,1),{total:14,opposingTotal:14,outcome:0})
  assert.deepEqual(facedown(a,b,10,1),{total:20,opposingTotal:14,outcome:1})
  assert.equal(facedown(fighter(1,10,true),fighter(2,9,true),1,1).total,-8)
  const h=hero()
  h.wounds=9
  assert.equal(repBase(fighter(calculateCP(h).current.cool,h.reputation,h.fame.coward)),-2)
  assert.equal(repBase(fighter(11,10,true)),1)
  assert.deepEqual(facedown(fighter(12,10),b,10,1),{total:32,opposingTotal:14,outcome:1})
  assert.equal(repBase(fighter(13,10)),23)
  assert.throws(()=>facedown(a,fighter(11,10),4,3))
  for(const bad of [fighter(0,0),fighter(14,10),fighter(4,-2),fighter(2,11),fighter(4,3,'true')]){
    assert.throws(()=>facedown(a,bad,4,3))
    assert.throws(()=>facedown(bad,b,4,3))
  }
  for(const bad of [0,11,1.5,'3',null,undefined]){
    assert.throws(()=>facedown(a,b,4,bad))
    assert.throws(()=>facedown(a,b,bad,4))
  }
})

test('CP2020 saved opponents are per hero, deduplicated and removable individually without altering a roll',()=>{
  const h=hero()
  const original=structuredClone(h)
  const next=changeRival(h.fame,'Блик')
  assert.deepEqual(next.rivals,[rival,'Блик'])
  assert.deepEqual(changeRival(next,rival,true).rivals,['Блик'])
  assert.throws(()=>changeRival(next,'БЛИК'))
  assert.throws(()=>changeRival(next,rival.replace(' ','  ')))
  assert.throws(()=>changeRival(next,'Неизвестный',true))
  assert.equal(rivalField(createCP()),'')
  assert.deepEqual(h,original)
  const json=JSON.stringify(h)
  const copy=importFile(json)
  assert.deepEqual(copy,{native:true,hero:h})
  copy.hero.fame.rivals.pop()
  assert.deepEqual(h,original)
  const legacy={...h}
  delete legacy.fame
  delete legacy.startFund
  assert.deepEqual(readNative(legacy),{...h,fame:createCP().fame})
})

test('CP2020 imports validate renown notes, flags, distinct names and the list limit',()=>{
  const h=hero(),valid=h.fame
  const names=Array.from({length:50},(_,i)=>'Имя '+(i+1))
  assert.equal(readFame({...valid,rivals:names}).rivals.length,50)
  for(const rivals of [[...names,'Лишний'],[''],['  '],['Имя '],['а'.repeat(81)],['A\nB'],[1],['A','a'],{},null]){
    assert.throws(()=>readNative({...h,fame:{...valid,rivals}}),/Cyberpunk 2020/)
  }
  for(const fame of [null,[],{}, {...valid,coward:0},{...valid,note:null},{...valid,note:'я'.repeat(241)},
    {...valid,note:'A\nB'},{...valid,note:'A\rB'},{...valid,penalty:-9}]){
    assert.throws(()=>readNative({...h,fame}),/Cyberpunk 2020/)
  }
})

test('CP2020 fear applies to chosen opponents on attacks only, with unchanged damage and no automatic victory',()=>{
  const h=hero()
  acquire(h,'w-hk-mp-2013',{free:true})
  const before=structuredClone(h)
  const punch={move:'punch',method:'brawling',opponent:12}
  const shot=opts=>shotPlan(h,0,opts)
  const melee=opts=>meleePlan(h,{...punch,...opts})
  const area=opts=>areaPlan(h,'w-grenade',opts)
  for(const plan of [shot,melee,area]){
    assert.equal(plan({rival}).base,plan({}).base-3)
    assert.equal(plan({rival,mod:2,luck:1}).base,plan({}).base)
    assert.throws(()=>plan({rival:'Другой'}))
  }
  assert.deepEqual(melee({rival}).dice,melee({}).dice)
  assert.deepEqual(shot({rival}).damage,shot({}).damage)
  assert.deepEqual(area({rival}).damage,area({}).damage)
  assert.equal(resolveMelee(h,punch,6).success,true)
  assert.equal(resolveMelee(h,{...punch,rival},6).success,false)
  assert.equal(resolveShot(h,0,{}, {face:6}).hits,1)
  assert.equal(resolveShot(h,0,{rival},{face:6}).hits,0)
  assert.throws(()=>shot({rival,zone:'vehicle'}))
  assert.throws(()=>shot({rival,mode:'suppress',rounds:10,width:2}))
  for(const move of ['block','escape','dodge'])assert.throws(()=>melee({rival,move,method:move==='dodge'?'dodge':'brawling'}),/соперника/)
  for(const mode of ['effect','scatter'])assert.throws(()=>area({rival,mode}))
  assert.deepEqual(h,before)
  h.fame=changeRival(h.fame,rival,true)
  assert.throws(()=>shot({rival}))
})

test('CP2020 reputation, funds and private referee scenes stay separate in builder, play and print',()=>{
  const h=hero()
  h.money=2667.7
  const d=calculateCP(h)
  assert.match(editor(h,d,{step:4}),/data-action="cpReputation"/)
  assert.match(editor(h,d,{step:5}),/data-action="cpIncome"/)
  for(const name of ['cpReputation','cpIncome'])assert.ok(sheet(h,d).includes('data-action="'+name+'"'))
  const print=sheet(h,d,true)
  assert.match(print,/Репутация труса/)
  assert.match(print,/За что знают · Поступок &lt;img src=x&gt;/)
  assert.match(print,/2\s667,7<\/span> eb/)
  for(const html of [print,rivalField(h)]){
    assert.match(html,/Тень &lt;Север&gt; &amp; &quot;Лёд&quot;/)
    assert.doesNotMatch(html,/<Север>|<img src=x>|data-action=|data-duel|Психоиглы/)
  }
})

test('CP2020 Eurotour confrontations on pp. 20, 31, 70 and 80 preserve the printed opposition and dice count',()=>{
  const rows=tourScenes.filter(s=>s.duel)
  assert.deepEqual(rows.map(s=>s.chapter),[1,2,5,6])
  const [a,b,c,d]=rows.map(s=>s.duel)
  assert.deepEqual([a,b,c,d],[{cool:8,reputation:0},{base:12},{total:15},{cool:8,reputation:6}])
  const actor=fighter(9,0)
  assert.deepEqual([a,b,c,d].map(foe=>facedown(actor,foe,6,foe===c?undefined:2).opposingTotal),[10,14,15,16])
  assert.equal(facedown(actor,c,6).outcome,0)
  assert.throws(()=>facedown(actor,c,6,2))
  assert.throws(()=>facedown(actor,b,6))
  for(const [index,s] of rows.entries()){
    const html=refereeDuel(s.duel,index)
    assert.ok(html.includes('data-duel="'+index+'"'))
    assert.doesNotMatch(html,/<option value="1[12]"/)
    assert.doesNotMatch(html,/data-rep="add"|data-rep="save"|data-action=/)
  }
})
