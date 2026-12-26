import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,change14,rest14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {wildAction14,wildControls14} from '../dnd-14-wild-views.js'
import {advance14} from '../dnd-14-effects.js'
import {sheet} from '../dnd-14-views.js'
import {rollContext14} from '../dnd-14-feat-actions.js'
import {cast14} from '../dnd-14-magic.js'
import {changeHitPoints,d20Test,missingHp} from '../rules.js'
import {fromLss,toLss} from '../lss.js'

const hero=(extra={})=>read14({...create14(),name:'Тест',level:10,path:Array(10).fill('sorcerer'),
  subclasses:{sorcerer:1},picks:{sorcerer_known:['magic-missile','blur']},...extra})
function press(h,key,values={}){
  const alert={},result={alert}
  const elements=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,{value:v,valueAsNumber:v}]))
  const target=result.target={form:{elements,querySelector:()=>alert}}
  wildAction14(h,calculate14(h),key,target,{
    done:message=>result.message=message,
    show:(label,html)=>{result.html=html},
    askTest:(label,test,done,d)=>{
      result.test=test
      result.roll=(...faces)=>done(()=>faces.shift(),d)
    },
    askDice:(label,dice,done)=>{result.roll=(...faces)=>done(()=>faces.shift())}
  })
  return result
}
function wave(h,n,face){
  h.wild??={effects:{}}
  h.wild.pending={reason:'surge',faces:[n]}
  const result=press(h,'pick:0')
  if(face)result.roll(...Array(8).fill(face))
  return result
}
function sheep(h){
  wave(h,78)
  press(h,'sheep').roll(1)
  assert.equal(h.wild.sheepHp,3)
  return calculate14(h)
}
const copy=h=>fromLss(toLss(h)).hero

test('77–78 offers the sorcerer Wisdom save, leaves a cancelled check pending and rejects stale or duplicate resolutions',()=>{
  const h=hero()
  assert.match(wave(h,77).html,/Спасбросок Мудрости/)
  const save=press(h,'sheep')
  assert.deepEqual(save.test,{kind:'magicSave',key:4})
  assert.equal(h.wild.sheepHp,undefined)
  const saved=copy(h)
  save.target.isConnected=false
  save.roll(1)
  assert.equal(h.wild.sheepHp,undefined)
  const repeat=press(saved,'sheep')
  repeat.roll(20)
  repeat.roll(1)
  assert.equal(saved.wild.effects[77],undefined)
  assert.equal(press(saved,'sheep').roll,undefined)
  const timeout=press(h,'sheep')
  advance14(h,600)
  timeout.roll(1)
  assert.equal(h.wild.sheepHp,undefined)
})

test('Sheep replaces all six scores, training, class actions and casting, retaining concentration and the original sheet',()=>{
  const h=hero({advances:{4:{feat:'war-caster'}},acBonus:4,saveBonus:3,damage:5})
  const base=calculate14(h)
  assert.ok(cast14(h,base,'sorcerer','blur','slot2'))
  const d=sheep(h)
  assert.deepEqual(d.scores,[12,10,11,2,10,5])
  assert.deepEqual(d.saves,[1,0,0,-4,0,-3])
  assert.deepEqual([d.ac,d.speed,d.canCast,d.attacks.length],[10,30,false,0])
  assert.equal(h.focus.id,'blur')
  assert.equal(cast14(h,d,'sorcerer','magic-missile','slot1'),false)
  assert.equal(d20Test(d,'concentration',2,()=>5).rolls.length,1)
  const stats=rollContext14(d,{kind:'saveRoll',key:1,sureFooted14:true}).stats
  assert.equal(d20Test(stats,'saveRoll',1,()=>5).rolls.length,2)
  assert.match(sheet(h,d),/Хиты овцы из 3/)
  assert.doesNotMatch(sheet(h,d),/data-action="cast14"|Действия черт/)
  assert.match(sheet(h,d,true),/Овца/)
  assert.deepEqual(calculate14(h,false).scores,base.scores)
  press(h,'end:77')
  assert.deepEqual(calculate14(h).scores,base.scores)
  assert.equal(h.damage,5)
  assert.equal(h.wild.sheepHp,undefined)
})

test('Sheep keeps the spell but loses Focused Conjuration until the form ends',()=>{
  const wizard=classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id==='conjuration')
  const h=hero({level:11,path:['sorcerer',...Array(10).fill('wizard')],
    subclasses:{sorcerer:1,wizard},focus:{id:'fog-cloud',level:1,left:10}})
  assert.ok(calculate14(h).magic.focusedConjuration)
  changeHitPoints(h,sheep(h),-1)
  assert.deepEqual(h.focus.checks,[10])
  press(h,'end:77')
  changeHitPoints(h,calculate14(h),-1)
  assert.deepEqual(h.focus.checks,[10])
})

test('The sheep HP pool accepts healing, uses temporary HP first, checks concentration and transfers only excess damage',()=>{
  const h=hero({damage:9,temp:2})
  assert.ok(cast14(h,calculate14(h),'sorcerer','blur','slot2'))
  let d=sheep(h)
  assert.ok(changeHitPoints(h,d,-4))
  assert.equal(h.temp,0)
  assert.equal(missingHp(h,d),2)
  assert.deepEqual(h.focus.checks,[10])
  assert.ok(changeHitPoints(h,d,10))
  assert.equal(h.wild.sheepHp,3)
  assert.equal(h.damage,9)
  change14(h,d,'hp',2)
  for(const saved of [copy(h),read14(h)]){
    d=calculate14(saved)
    assert.equal(saved.wild.sheepHp,2)
    assert.ok(changeHitPoints(saved,d,-5))
    assert.equal(saved.damage,12)
    assert.equal(saved.wild.effects[77],undefined)
    assert.equal(calculate14(saved).canCast,true)
  }
  change14(h,calculate14(h),'hp',0)
  assert.equal(h.wild.sheepHp,undefined)
  assert.equal(h.damage,9)
})

test('Sheep timers split regeneration across forms and expire on rest without damaging original HP',()=>{
  const h=hero({damage:10})
  sheep(h)
  h.wild.sheepHp=1
  h.wild.effects[77]=1
  h.wild.effects[15]=3
  assert.equal(advance14(h,2),7)
  assert.equal(h.damage,5)
  assert.equal(h.wild.sheepHp,undefined)
  sheep(h)
  h.spent.slot1=1
  rest14(h,calculate14(h),true)
  assert.equal(h.wild.sheepHp,undefined)
  assert.equal(h.spent.slot1,undefined)
  assert.equal(h.damage,0)
  assert.equal(hero({wild:{effects:{77:600},sheepHp:4}}).wild.sheepHp,undefined)
})

test('85–86 redirects on 6, 8 and 11. Only hits remove an image, at most once per attack',()=>{
  const h=hero()
  const image=(face,total,natural='normal')=>{
    const action=press(h,'images',{total,natural})
    action.roll(face)
    action.roll(face)
    return action.html
  }
  assert.match(wave(h,85).html,/подмена на 6/)
  assert.ok(press(h,'images',{total:NaN,natural:'normal'}).alert.textContent)
  assert.match(image(5,99),/Попадание по вам/)
  assert.match(image(6,0),/Промах по двойнику/)
  assert.match(image(6,99,'miss'),/Промах по двойнику/)
  assert.equal(h.wild.images,3)
  assert.match(image(6,99),/подмена на 8/)
  assert.equal(copy(h).wild.images,2)
  assert.match(image(7,99),/Попадание по вам/)
  assert.match(image(8,0,'crit'),/подмена на 11/)
  assert.match(image(11,99),/Двойников не осталось/)
  assert.equal(h.wild.images,undefined)
  assert.equal(h.wild.effects[85],undefined)
  assert.equal(h.damage,0)
  wave(h,86)
  advance14(h,10)
  assert.equal(h.wild.images,undefined)
  assert.equal(press(h,'images',{}).roll,undefined)
})

test('83–84 heals the actual total dealt once, rejects invalid input and expires with the current turn',()=>{
  const h=hero({damage:16})
  assert.match(wave(h,84,6).html,/Поглощение жизни/)
  for(const amount of [NaN,-1,1.5,10000])assert.ok(press(h,'drain',{amount}).alert.textContent)
  const saved=copy(h)
  press(saved,'drain',{amount:9})
  press(saved,'drain',{amount:9})
  assert.equal(saved.damage,7)
  assert.equal(saved.wild.drain,undefined)
  advance14(h,1)
  press(h,'drain',{amount:9})
  assert.equal(h.damage,16)
})

test('07–08 resolves the caster save against the original DC without a slot, then applies resistance once',()=>{
  const h=hero()
  wave(h,71)
  assert.match(wave(h,7,3).html,/Спасбросок Ловкости/)
  assert.equal(h.wild.fireball.damage,24)
  const action=press(h,'fireSave')
  action.roll(20)
  assert.equal(h.wild.fireball.loss,12)
  assert.equal(press(h,'fireSave').roll,undefined)
  const saved=copy(h)
  assert.match(wildControls14(saved,calculate14(saved)),/Применить урон к себе/)
  press(saved,'fireHit')
  press(saved,'fireHit')
  assert.equal(saved.damage,6)
  assert.deepEqual(saved.spent,{})
  assert.equal(saved.wild.fireball,undefined)
})

test('Circle of Power cancels surge Fireball on a successful save, not on failure',()=>{
  const h=hero({level:11,path:['sorcerer',...Array(10).fill('bard')],
    focus:{id:'circle-of-power',level:5,self:true,left:10}})
  assert.ok(calculate14(h).effects.circle)
  wave(h,7,3)
  press(h,'fireSave').roll(1,20)
  assert.equal(h.wild.fireball.loss,0)
  press(h,'fireHit')
  assert.equal(h.damage,0)
  wave(h,7,3)
  press(h,'fireSave').roll(1,1)
  assert.equal(h.wild.fireball.loss,24)
})

test('Fireball allows auto-failure and Evasion, and can be resolved manually',()=>{
  const h=hero({conditions:['paralyzed'],path:[...Array(3).fill('sorcerer'),...Array(7).fill('rogue')]})
  wave(h,8,2)
  press(h,'fireSave').roll()
  assert.equal(h.wild.fireball.loss,8)
  press(h,'skipFire')
  assert.equal(h.damage,0)
  h.conditions=[]
  wave(h,8,2)
  press(h,'fireSave').roll(20)
  assert.equal(h.wild.fireball.loss,0)
  press(h,'fireHit')
  assert.equal(h.damage,0)
})
