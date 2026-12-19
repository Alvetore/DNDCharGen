import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createRed,readRed,roles} from '../red.js'
import {sheet,editor} from '../red-views.js'
import {library} from '../views.js'
import {attackBase,changeTraining,roleCheck,toggleDrug} from '../red-abilities.js'
import {chooseMartialForm,improve,undoAdvancement} from '../red-advancement.js'
import {legacyMartial,martialSkills} from '../red-skills.js'
import {changePurchase} from '../red-gear.js'
import {deckAction,interfaceProblem} from '../red-net.js'
import {changeTeam} from '../red-team.js'
import {changeFleet} from '../red-fleet.js'
import {setLife} from '../red-lifepath.js'
import {callBackup,publishStory} from '../red-ability-views.js'

function blocked(h,act){
  const before=structuredClone(h)
  assert.ok(act())
  assert.deepEqual(h,before)
}
const career=(h,role)=>assert.equal(improve(h,'career',role),'')
const raise=(h,role)=>assert.equal(improve(h,'role',role),'')
const reload=h=>readRed(JSON.parse(JSON.stringify(h)))

test('RED career changes require current rank 4, pay 60 once, and undo restores the entire order',()=>{
  const h={...createRed(),role:'solo',rank:3,ip:1200}
  blocked(h,()=>improve(h,'career','nomad'))
  h.rank=4
  h.ip=59
  blocked(h,()=>improve(h,'career','nomad'))
  h.ip=1200
  const start=structuredClone(h)
  career(h,'nomad')
  assert.deepEqual(calculateRed(h).ranks,{nomad:1,solo:4})
  assert.equal(h.ip,1140)
  for(const key of ['nomad','solo','tech','__proto__'])blocked(h,()=>improve(h,'career',key))
  raise(h,'solo')
  assert.equal(h.ip,840)
  assert.equal(h.previousRoles.solo,5)
  assert.equal(h.rank,1)
  for(let n=2;n<=4;n++)raise(h,'nomad')
  career(h,'tech')
  assert.equal(h.ip,240)
  assert.deepEqual(h.previousRoles,{solo:5,nomad:4})
  const copy=reload(h)
  assert.deepEqual(copy,h)
  assert.match(library([['red',h]],'red'),/Техник · ранг 1 \/ Соло · ранг 5 \/ Кочевник · ранг 4/)
  assert.doesNotMatch(editor(h,calculateRed(h),{step:0}),/data-action="redRole"/)
  while(copy.advancement.length)assert.equal(undoAdvancement(copy),'')
  assert.deepEqual(copy,start)
})

test('RED career history rejects invalid roles, forged costs and conflicting undo',()=>{
  const h={...createRed(),ip:900}
  career(h,'netrunner')
  for(const previousRoles of [null,[],{constructor:7},{tech:2},{netrunner:4},{exec:6.5},{nomad:11}]){
    assert.throws(()=>readRed({...h,previousRoles}),/Cyberpunk RED/)
  }
  for(const change of [{previous:'netrunner'},{previous:'constructor'},{previousRank:3},{delta:-50},{level:2}]){
    assert.throws(()=>readRed({...h,advancement:[{...h.advancement[0],...change}]}),/Cyberpunk RED/)
  }
  for(const edit of [{rank:2},{ip:1},{previousRoles:{rockerboy:5}},{previousRoles:{rockerboy:4,nomad:4}}]){
    const edited={...h,...edit}
    blocked(edited,()=>undoAdvancement(edited))
  }
  for(const key of ['link','plugs','deck.normal'])assert.equal(changePurchase(h,key,1),'')
  assert.equal(deckAction(h,'enter'),'')
  blocked(h,()=>undoAdvancement(h))
  assert.equal(deckAction(h,'leave'),'')
  assert.equal(undoAdvancement(h),'')
  assert.equal(h.role,'rockerboy')
  assert.deepEqual(reload(h),h)
})

test('RED only learned roles contribute, with independent training budgets and stacked vehicle bonuses',()=>{
  const h={...createRed(),role:'tech',ip:800,training:{tech:{field:3,upgrade:2},medtech:{pharma:2},solo:{precision:1}}}
  career(h,'nomad')
  let d=calculateRed(h)
  assert.equal(d.bases.Автомеханика,10)
  assert.equal(d.bases.Вождение,7)
  assert.equal(roleCheck(h,d,'upgrade','Автомеханика').base,9)
  assert.equal(attackBase(d,'Драка'),8)
  assert.equal(roleCheck(h,d,'medicine'),undefined)
  blocked(h,()=>changeTraining(h,'surgery',1))
  assert.equal(changeTraining(h,'field',1),'')
  for(let i=1;i<4;i++)raise(h,'nomad')
  career(h,'medtech')
  d=calculateRed(h)
  assert.equal(d.bases.Автомеханика,14)
  assert.equal(d.training.byRole.tech.budget,8)
  assert.equal(d.training.byRole.medtech.over,true)
  assert.equal(changeTraining(h,'pharma',-1),'')
  assert.equal(toggleDrug(h,'stim'),'')
  assert.equal(roleCheck(h,calculateRed(h),'medicine').base,7)
  assert.deepEqual(reload(h),h)
})

test('RED all ten careers retain actions, transport, team, deck and separate histories on paper',()=>{
  const h={...createRed(),ip:15000,money:4000}
  for(const key of Object.keys(roles).slice(1)){
    while(h.rank<4)raise(h,h.role)
    career(h,key)
  }
  raise(h,'exec')
  assert.equal(changeTraining(h,'precision',1),'')
  assert.equal(changeTraining(h,'pharma',1),'')
  assert.equal(toggleDrug(h,'stim'),'')
  assert.equal(changeFleet(h,{dataset:{redFleet:'1'},value:'bike'}),'')
  for(const [redTeam,value] of [['job:1','guard'],['line:1','2'],['name:1','Искра']])
    changeTeam(h,{dataset:{redTeam},value},null,msg=>assert.equal(msg,''))
  assert.equal(h.team[1].name,'Искра')
  for(const key of ['link','plugs','deck.normal'])assert.equal(changePurchase(h,key,1),'')
  assert.equal(deckAction(h,'enter'),'')
  h.netSpent=2
  assert.equal(interfaceProblem(h,'Контроль'),'')
  h.netSpent=3
  assert.ok(interfaceProblem(h,'Контроль'))
  assert.equal(setLife(h,'fill',undefined,()=>1),'')
  const d=calculateRed(h)
  assert.equal(roleCheck(h,d,'interface','Контроль').base,4)
  assert.equal(roleCheck(h,d,'fans',8).base,4)
  assert.equal(roleCheck(h,d,'deal').base,10)
  assert.equal(roleCheck(h,d,'attack','Драка').base,9)
  assert.equal(roleCheck(h,d,'synthesis','stim').base,7)
  const die=(title,groups,done)=>done(()=>3)
  callBackup(h,3,die,(_,html)=>assert.match(html,/вызов принят/))
  publishStory(h,3,die,(_,html)=>assert.match(html,/Аудитория поверила/))
  const print=sheet(h,d,true)
  assert.equal(print.match(/Ролевое становление ·/g).length,10)
  assert.equal(print.match(/class="redAbility"/g).length,10)
  assert.match(print,/Искра/)
  assert.doesNotMatch(print,/<input|<button|<select|undefined|NaN/)
  assert.deepEqual(reload(h),h)
})

test('RED old generic martial levels, chip and paid improvements transfer once without altering the budget',()=>{
  const h={...createRed(),ip:300}
  for(const key of ['link','socket'])assert.equal(changePurchase(h,key,1),'')
  h.kit['skillChip.'+legacyMartial]=1
  h.skills[legacyMartial]=3
  assert.equal(improve(h,'skill',legacyMartial),'')
  for(const key of martialSkills)delete h.skills[key]
  for(const key of ['previousRoles','therapy','housing'])delete h[key]
  const copy=reload(h),before=calculateRed(copy)
  const [a,b]=martialSkills
  copy.skills[b]=2
  blocked(copy,()=>chooseMartialForm(copy,b))
  copy.skills[b]=0
  assert.match(sheet(copy,before),/Перенести навык/)
  assert.equal(chooseMartialForm(copy,a),'')
  blocked(copy,()=>chooseMartialForm(copy,b))
  const d=calculateRed(copy)
  assert.equal(d.skillPoints,before.skillPoints)
  assert.equal(d.humanity,before.humanity)
  assert.equal(d.gear.chips[a],3)
  assert.equal(copy.advancement[0].key,a)
  assert.deepEqual(reload(copy),copy)
  assert.equal(undoAdvancement(copy),'')
  assert.equal(copy.skills[a],3)
  assert.equal(copy.ip,300)
  assert.doesNotMatch(sheet(copy,calculateRed(copy)),/Перенести навык/)
})
