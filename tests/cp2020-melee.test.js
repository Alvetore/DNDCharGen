import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,changeCP,readCP,calculateCP,trainedStyles} from '../cp2020.js'
import {acquire} from '../cp2020-market.js'
import {meleePlan,meleeMethods,resolveMelee,meleeDice,meleeDamage} from '../cp2020-melee.js'
import {sheet,editor} from '../cp2020-views.js'
import {faceRoller} from '../dnd-dice.js'
import {cpGuide} from '../cp2020-book.js'

function fighter(){
  const h=createCP()
  for(const [key,value] of [['choice.0','martialArts'],['ranks.martialArts',4],['school','karate'],['extraStyles.judo',3]])changeCP(h,key,value)
  return h
}
const punch={move:'punch',method:'karate',opponent:19}
const strike={move:'strike',method:'0/0',opponent:10}
const damage=(result,...faces)=>meleeDamage(result,faceRoller(meleeDice(result),faces))

test('CP2020 schools count separately, follow the role and are preserved in JSON and print',()=>{
  const h=fighter()
  assert.deepEqual(trainedStyles(h),{karate:4,judo:3})
  assert.deepEqual(calculateCP(h).budgets,{stats:[60,60],career:[4,40],pickup:[3,15]})
  changeCP(h,'school','judo')
  changeCP(h,'extraStyles.karate',5)
  assert.deepEqual(trainedStyles(h),{karate:4,judo:3})
  changeCP(h,'role','nomad')
  const d=calculateCP(h)
  assert.deepEqual(d.budgets.pickup,[7,15])
  assert.deepEqual(d.budgets.career,[0,40])
  assert.deepEqual(readCP(JSON.parse(JSON.stringify(h))),h)
  assert.match(editor(h,d,{step:3}),/extraStyles.judo/)
  const printed=sheet(h,d,true)
  assert.match(printed,/Каратэ <small>\+4/)
  assert.match(printed,/Дзюдо <small>\+3/)
  assert.doesNotMatch(printed,/data-action="cpMelee"/)
  changeCP(h,'extraStyles.judo',0)
  assert.deepEqual(trainedStyles(h),{karate:4})
})

test('CP2020 old martial arts ranks keep their cost without fabricating a school',()=>{
  const old=fighter()
  delete old.school
  delete old.extraStyles
  const h=readCP(old)
  assert.deepEqual(trainedStyles(h),{})
  assert.equal(h.ranks.martialArts,4)
  assert.equal(calculateCP(h).budgets.career[0],4)
  assert.ok(calculateCP(h).issues.some(v=>v.includes('школу')))
  assert.throws(()=>meleePlan(h,punch),/навык/)
  for(const school of [null,1,'constructor',['karate']])assert.throws(()=>readCP({...old,school}))
  for(const extraStyles of [null,[],{constructor:1},{karate:2},{boxing:11},{judo:-2},{boxing:0},{boxing:'5'}])
    assert.throws(()=>readCP({...old,school:'karate',extraStyles}))
  changeCP(h,'school','karate')
  assert.equal(meleePlan(h,punch).base,14)
})

test('CP2020 opposed ties favour defence and dodge penalizes the attack only once',()=>{
  const h=fighter()
  const r=resolveMelee(h,punch,5)
  assert.equal(r.total,19)
  assert.equal(r.success,false)
  assert.deepEqual(meleeDice(r),[])
  assert.throws(()=>meleeDamage(r,()=>1))
  assert.equal(resolveMelee(h,{...punch,move:'block'},5).success,true)
  assert.equal(resolveMelee(h,{...punch,dodging:true},7).success,false)
  const dodge=resolveMelee(h,{move:'dodge',method:'judo',opponent:19},5)
  assert.deepEqual([dodge.target,dodge.total,dodge.success],[17,17,true])
  assert.throws(()=>meleePlan(h,{...punch,move:'dodge',dodging:true}))
  assert.throws(()=>meleePlan(h,{...punch,move:'hold',zone:'head',held:true}))
})

test('CP2020 throw and choke require a previous hold, attacks use the chosen rank only',()=>{
  const h=fighter()
  for(const move of ['throw','choke','hold']){
    assert.throws(()=>meleePlan(h,{...punch,move}),/захват/)
    assert.equal(meleePlan(h,{...punch,move,held:true}).base,12)
  }
  const opts={move:'throw',method:'judo',held:true,opponent:12}
  const result=resolveMelee(h,opts,6)
  assert.equal(result.key,3)
  assert.deepEqual(damage(result,[6]),{location:'',faces:[6],rolled:6,total:10})
  const hit=resolveMelee(h,punch,7)
  assert.deepEqual(damage(hit,[1],[5]),{location:'head',faces:[5],rolled:2,total:7})
  const fist=resolveMelee(h,{move:'punch',method:'brawling',opponent:4},4)
  assert.equal(damage(fist,[8],[1]).total,2)
  h.wounds=9
  assert.equal(meleePlan(h,opts).base,10)
  assert.ok(!meleeMethods(h,'punch').has('boxing'))
})

test('CP2020 inventory, directed strike, mono critical damage, fumble, luck and parry',()=>{
  const h=fighter()
  acquire(h,'w-monokatana',{free:true})
  const saved=structuredClone(h)
  const opts={...strike,luck:3,zone:'head'}
  assert.throws(()=>resolveMelee(h,opts,10))
  const hit=resolveMelee(h,opts,10,5)
  assert.deepEqual([hit.base,hit.total,hit.double,hit.changes.luckSpent],[8,23,true,3])
  assert.deepEqual(damage(hit,[1,2,3,4]),{location:'head',faces:[1,2,3,4],rolled:10,total:22})
  assert.throws(()=>damage(hit,[1,2,0,4]))
  const miss=resolveMelee(h,opts,1,7)
  assert.equal(miss.fumble,7)
  assert.equal(miss.broken,true)
  assert.equal(miss.changes.luckSpent,3)
  assert.deepEqual(h,saved)
  assert.equal(meleePlan(h,{...strike,move:'block'}).parry,4)
  acquire(h,'w-sword',{free:true})
  assert.equal(meleePlan(h,{...strike,move:'block',method:'1/0'}).parry,9)
  assert.equal(resolveMelee(h,{...strike,method:'1/0'},10,8).double,false)
  for(const bad of [{move:'toString'},{method:'2/0'},{method:'brawling'},{method:['0/0']},{opponent:NaN},{mod:-100},{luck:7},{zone:'constructor'},{boost:2}])
    assert.throws(()=>meleePlan(h,{...opts,...bad}))
  const links=id=>cpGuide.book.get('cp2020/'+id).related
  assert.ok(links('item/w-monokatana').includes('cp2020/rule/parry'))
  assert.ok(links('skill/martialArts').includes('cp2020/rule/martialArts'))
  assert.ok(!links('item/w-militech-ronin').includes('cp2020/rule/melee'))
})

test('CP2020 cyberarm modifiers require an installed and explicitly selected upgrade',()=>{
  const h=fighter()
  for(const id of ['c-cyberarm','c-myomar','c-hydraulics'])acquire(h,id,{free:true},()=>3)
  assert.equal(meleePlan(h,strike).dice.count,1)
  assert.equal(meleePlan(h,{...strike,boost:3}).dice.count,3)
  assert.throws(()=>meleePlan(h,{...strike,method:'0/1',boost:2}),/захват/)
  assert.equal(meleePlan(h,{...strike,method:'0/1',boost:2,held:true}).dice.count,4)
  assert.throws(()=>meleePlan(h,{...strike,boost:6}))
})
