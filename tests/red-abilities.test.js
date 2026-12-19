import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed,roles,redCheck} from '../red.js'
import {attackBase,initiative,changeTraining,roleCheck,toggleDrug,techSkills,vehicleSkills} from '../red-abilities.js'
import {callBackup,publishStory,rollInitiative} from '../red-ability-views.js'
import {changePurchase,takeHit} from '../red-gear.js'
import {editor,sheet} from '../red-views.js'

const hero=(role,rank=4)=>({...createRed(),role,rank})
const add=(h,key,n=1)=>{
  for(let i=0;i<n;i++)assert.equal(changeTraining(h,key,1),'',key)
}
const check=(h,key,option)=>roleCheck(h,calculateRed(h),key,option)
const dice=(...faces)=>(title,[group],done)=>{
  assert.equal(group.count,1)
  done(sides=>{
    assert.equal(sides,group.sides)
    const value=faces.shift()
    assert.ok(value>=1&&value<=sides)
    return value
  })
}
test('RED role abilities render at every rank and never place interactive controls on paper',()=>{
  for(const role of Object.keys(roles))for(let rank=1;rank<=10;rank++){
    const h=hero(role,rank),d=calculateRed(h)
    const print=sheet(h,d,true)
    assert.doesNotMatch(print,/<select|<button|<input|<textarea|undefined|NaN/)
    for(const html of [print,sheet(h,d),editor(h,d,{step:0})])assert.ok(html.includes(roles[role][1]+' · '+rank))
  }
})
test('RED Tech points are capped by current rank and workshop checks replace field expertise',()=>{
  const h=hero('tech')
  add(h,'field',4)
  assert.ok(changeTraining(h,'field',1))
  add(h,'upgrade',3);add(h,'fabrication')
  assert.ok(changeTraining(h,'invention',1))
  const d=calculateRed(h)
  assert.equal(d.training.spent,8)
  for(const key of techSkills)assert.equal(d.bases[key],10)
  assert.equal(d.skillPoints,26)
  assert.equal(check(h,'upgrade','Оружейная техника').base,9)
  assert.equal(check(h,'fabrication','Оружейная техника').base,7)
  assert.equal(check(h,'upgrade','Танец'),undefined)
  h.rank=6
  assert.equal(calculateRed(h).training.budget,12)
  assert.equal(calculateRed(h).training.spent,8)
  h.rank=3
  assert.equal(calculateRed(h).training.over,true)
  assert.equal(calculateRed(h).bases['Судоремонт'],6)
  assert.equal(check(h,'upgrade','Судоремонт'),undefined)
  const saved=readRed(h)
  saved.rank=4
  assert.equal(calculateRed(saved).bases['Судоремонт'],10)
  saved.role='nomad'
  assert.equal(calculateRed(saved).bases['Основы техники'],6)
  for(const key of vehicleSkills)assert.equal(calculateRed(saved).bases[key],10)
  saved.role='tech'
  assert.equal(calculateRed(saved).training.spent,8)
})
test('RED Solo only modifies attacks, the first hit can be deflected without preventing ablation',()=>{
  const h=hero('solo',10)
  add(h,'recovery');add(h,'precision');add(h,'deflection');add(h,'threat')
  assert.ok(changeTraining(h,'initiative',1))
  assert.ok(changeTraining(h,'recovery',1))
  assert.equal(changePurchase(h,'lightJack.body',1),'')
  const d=calculateRed(h)
  assert.equal(d.bases['Восприятие'],9)
  assert.equal(d.bases['Драка'],8)
  assert.equal(attackBase(d,'Драка'),9)
  assert.equal(attackBase(d,'Короткоствольное оружие',{bonus:1}),8)
  assert.equal(redCheck(8,0,1,()=>assert.fail(),d.training.active.recovery).total,9)
  assert.equal(redCheck(8,0,1,()=>5).total,4)
  assert.deepEqual(takeHit(h,'body',12,'normal',d.training.active.deflection),
    {absorbed:11,deflected:1,damage:0,wear:1})
  assert.equal(takeHit(h,'body',12,'normal').damage,2)
  assert.equal(h.damage,2)
})
test('RED initiative uses armor, reflex training and the appropriate accelerator without exploding',()=>{
  const h=hero('solo')
  add(h,'initiative',3)
  for(const key of ['mediumJack.body','link','sandevistan'])assert.equal(changePurchase(h,key,1),'')
  const d=calculateRed(h)
  assert.equal(initiative(d),7)
  assert.equal(initiative(d,true),10)
  rollInitiative(d,true,dice(10),(_,html)=>assert.match(html,/<b>20<\/b>/))
  assert.equal(changePurchase(h,'sandevistan',-1),'')
  assert.equal(changePurchase(h,'kerenzikov',1),'')
  assert.equal(initiative(calculateRed(h)),9)
})
test('RED Medtech knows one drug per pharma rank, keeps choices and uses the combined medical skill',()=>{
  const h=hero('medtech',10)
  add(h,'surgery',5);add(h,'pharma',2);add(h,'cryo',3)
  assert.ok(changeTraining(h,'surgery',1))
  assert.equal(toggleDrug(h,'stim'),'')
  assert.equal(toggleDrug(h,'speedheal'),'')
  assert.ok(toggleDrug(h,'detox'))
  assert.ok(changeTraining(h,'pharma',-1))
  assert.equal(check(h,'medicine').base,11)
  assert.equal(check(h,'surgery').base,16)
  assert.equal(check(h,'synthesis','detox'),undefined)
  assert.equal(check(h,'synthesis','stim').dc,13)
  assert.match(check(h,'synthesis','stim').success,/5/)
  h.role='rockerboy'
  assert.equal(check(h,'surgery'),undefined)
  assert.deepEqual(readRed(h),h)
  h.role='medtech'
  assert.equal(toggleDrug(h,'stim'),'')
  assert.equal(changeTraining(h,'pharma',-1),'')
})
test('RED role checks use the proper skill or rank, lawman and media use inclusive unmodified dice',()=>{
  const h=hero('fixer',6)
  h.skills['Торговля']=3
  assert.equal(calculateRed(h).bases['Торговля'],9)
  assert.equal(check(h,'deal').base,15)
  h.role='netrunner'
  assert.equal(check(h,'deal'),undefined)
  assert.equal(check(h,'interface','Контроль').base,6)
  h.role='rockerboy'
  assert.equal(check(h,'fans',10).dc,10)
  assert.equal(check(h,'fans',10).base,6)
  h.role='lawman'
  let out
  const show=(_,html)=>{out=html}
  callBackup(h,5,dice(7),show)
  assert.match(out,/без ответа/)
  callBackup(h,5,dice(6,6),show)
  assert.match(out,/Маршал/)
  h.rank=10
  callBackup(h,10,dice(10,6),show)
  assert.match(out,/две группы/)
  h.role='media'
  publishStory(h,3,dice(10),show)
  assert.match(out,/Аудитория поверила/)
  publishStory(h,2,dice(10),show)
  assert.match(out,/не поверила/)
})
test('RED old files receive empty abilities and malformed hidden specializations are rejected',()=>{
  const h=createRed()
  const {training,recipes,life,netSpent,team,...old}=h
  assert.deepEqual(readRed(old),h)
  for(const patch of [
    {training:null},{training:[]},{training:{solo:{threat:-1}}},{training:{solo:{recovery:2}}},
    {training:{solo:{deflection:6}}},{training:{tech:{field:8,upgrade:8,invention:5}}},
    {training:{medtech:{pharma:6}}},{training:{medtech:{pharma:2}},recipes:['stim','stim']},
    {training:{medtech:{pharma:1}},recipes:['__proto__']},{recipes:['stim']},
    {training:JSON.parse('{"__proto__":{"bad":1}}')},{training:{tech:{constructor:1}}},{netSpent:6},{netSpent:1.5}
  ])assert.throws(()=>readRed({...h,...patch}),/Cyberpunk RED/)
})
