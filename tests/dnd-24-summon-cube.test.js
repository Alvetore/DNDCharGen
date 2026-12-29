import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {calculate,changeMagicItem,createHero,readHero,rest} from '../rules.js'
import {applyCast,stopFocus} from '../dnd-session.js'
import {cubeOptions,prepareCube} from '../dnd-summon-cube.js'
import {changeSummonHP,saveSummon,summonStats,tickSummons} from '../dnd-summons.js'
import {takeForm} from '../dnd-forms.js'
import {fromLss,toLss} from '../lss.js'

const cube=[...book.values()].find(e=>e.magicItem&&e.en==='Cube of Summoning')
const key=cube.key
const job=id=>classes.findIndex(c=>c.id===id)
const hero=extra=>readHero({...createHero(),race:3,bg:11,level:5,job:job('fighter'),
  gear:-1,noBgPack:true,armor:'none',shield:'no',magicItems:[{key,equipped:false}],...extra})
const noDice=()=>assert.fail('the form selection must not reroll')
const roll=(h,face,id=key)=>prepareCube(h,id).apply(n=>{assert.equal(n,6);return face})
const choose=(h,face,id=key)=>prepareCube(h,id,cubeOptions(face)[0].key).apply(noDice)
const reload=h=>readHero(JSON.parse(JSON.stringify(h)))

test('all six Cube of Summoning results use level 5 profiles, +9 attack and DC 17 without spell slots or concentration',()=>{
  const table=[
    ['Summon Aberration',16,[50,50,50]],
    ['Summon Beast',16,[45,45,35]],
    ['Summon Construct',18,[55,55,55]],
    ['Summon Dragon',19,[50]],
    ['Summon Elemental',16,[60,60,60,60]],
    ['Summon Fey',17,[50,50,50]]
  ]
  const keys=new Set()
  for(const [i,[en,ac,hits]] of table.entries()){
    const face=i+1,options=cubeOptions(face),spell=spells.find(s=>s.en===en)
    assert.equal(options.length,hits.length)
    for(const [index,form] of options.entries()){
      keys.add(form.key)
      const h=hero()
      applyCast(h,spell,5)
      const focus=structuredClone(h.focus)
      assert.match(roll(h,face).message,new RegExp(spell.name))
      assert.equal(h.magicItems[0].cubeFace,face)
      const plan=prepareCube(h,key,form.key)
      assert.deepEqual(plan.dice,[])
      assert.ok(plan.apply(noDice).summoned)
      assert.equal(plan.apply(noDice),undefined)
      assert.equal(h.summons.length,1)
      const row=h.summons[0],stats=summonStats(calculate(h),row)
      assert.deepEqual([row.spell,row.name,row.level,row.left,row.cube],[spell.id,form.label,5,600,true])
      assert.deepEqual([stats.ac,stats.hp,stats.attack,stats.dc],[ac,hits[index],9,17])
      assert.ok(!row.bound&&!row.slotted&&!row.split&&stats.canAttack)
      assert.ok(book.has(row.key))
      assert.deepEqual(h.focus,focus)
      assert.deepEqual(h.spent,{})
      assert.equal(h.magicItems[0].cubeFace,undefined)
      assert.deepEqual(h.magicItems[0].usedPowers,['summon'])
      assert.deepEqual(reload(h).summons,[row])
      stopFocus(h)
      assert.equal(h.summons.length,1)
    }
  }
  assert.equal(keys.size,17)
})

test('a pending roll persists through closing and LSS, cannot be rerolled or exchanged, and only dawn restores a spent cube',()=>{
  const h=hero({level:13,job:job('rogue'),subclass:classes[job('rogue')].sub.findIndex(s=>s.name==='Вор')})
  const plan=prepareCube(h,key,''),other=prepareCube(h,key)
  assert.deepEqual(plan.dice,[{count:1,sides:6}])
  assert.equal(prepareCube(h,key,cubeOptions(2)[0].key),undefined)
  assert.ok(plan.apply(()=>2).message)
  assert.equal(plan.apply(()=>3),undefined)
  assert.equal(other.apply(noDice),undefined)
  for(const saved of [reload(h),fromLss(toLss(h)).hero]){
    assert.equal(saved.magicItems[0].cubeFace,2)
    assert.equal(prepareCube(saved,key),undefined)
    assert.equal(prepareCube(saved,key,'5:Земля'),undefined)
    assert.equal(prepareCube(saved,key,'__proto__'),undefined)
    assert.ok(choose(saved,2).summoned)
    assert.equal(prepareCube(saved,key),undefined)
    const file=toLss(saved)
    assert.deepEqual(fromLss(file).hero.summons,saved.summons)
    for(const copy of [saved,fromLss({...file,forge24:undefined}).hero]){
      for(const long of [false,true])rest(copy,calculate(copy),long)
      assert.equal(prepareCube(copy,key),undefined)
      assert.equal(changeMagicItem(copy,key,'resetPowers','dusk'),false)
      assert.ok(changeMagicItem(copy,key,'resetPowers','dawn'))
      assert.ok(prepareCube(copy,key))
    }
  }
})

test('reloading keeps the remaining time and damage but rejects forged form, bonuses and binding',()=>{
  const h=hero()
  roll(h,2)
  choose(h,2)
  changeSummonHP(h,calculate(h),0,-5)
  tickSummons(h,237)
  const row=h.summons[0]
  assert.equal(saveSummon(h,calculate(h),{...row,cube:false},0),false)
  assert.equal(saveSummon(h,calculate(h),{...row}),false)
  applyCast(h,spells.find(s=>s.id===row.spell),5)
  const dirty={...row,level:9,attack:50,dc:30,ac:30,hp:500,damage:'8к12',bound:true,slotted:true,
    minuteBeast:true,shadowBeast:true,phantom:true,split:true}
  assert.deepEqual(readHero({...h,summons:[dirty]}).summons,[row])
  for(const bad of [{left:0},{left:2.5},{left:'10'},{lost:row.hp},{key:'bestiary/21215-berserker'},{spiritForm:'Огонь'}])
    assert.deepEqual(readHero({...h,summons:[{...row,...bad}]}).summons,[])
  const saved=reload(h)
  tickSummons(saved,362)
  assert.equal(saved.summons[0].left,1)
  tickSummons(saved,1)
  assert.deepEqual(saved.summons,[])
  changeSummonHP(h,calculate(h),0,-40)
  assert.deepEqual(h.summons,[])
})

test('invalid rolls, a full list, lost capacity and replacing the cube cannot spend a use or change the die',()=>{
  const h=hero()
  for(const invalid of [0,7,'1',true,1.5,NaN,null]){
    assert.deepEqual(cubeOptions(invalid),[])
    assert.equal(roll(h,invalid),undefined)
    assert.equal(readHero({...h,magicItems:[{key,cubeFace:invalid}]}).magicItems[0].cubeFace,undefined)
  }
  const first=prepareCube(h,key)
  const conflict=hero({magicItems:[{key,cubeFace:2,usedPowers:['summon']}]})
  assert.equal(conflict.magicItems[0].cubeFace,undefined)
  assert.equal(prepareCube(conflict,key),undefined)
  assert.ok(changeMagicItem(h,key,'remove'))
  assert.ok(changeMagicItem(h,key,'take'))
  assert.equal(first.apply(noDice),undefined)
  assert.ok(roll(h,6).message)
  const plan=prepareCube(h,key,cubeOptions(6)[0].key)
  h.summons=Array.from({length:20},()=>({name:'Дух',hp:5,ac:10}))
  assert.equal(plan.apply(noDice),undefined)
  assert.equal(prepareCube(h,key,cubeOptions(6)[0].key),undefined)
  assert.equal(h.magicItems[0].cubeFace,6)
  assert.ok(!h.magicItems[0].usedPowers)
  h.summons.pop()
  assert.ok(choose(h,6).summoned)
  assert.equal(h.summons.length,20)
})

test('the cube cannot be wound while incapacitated, at zero HP or merged into a beast form',()=>{
  const h=hero({job:job('druid')})
  const plan=prepareCube(h,key)
  h.conditions=['stunned']
  assert.equal(plan.apply(noDice),undefined)
  h.conditions=[]
  h.effects.potionGas=10
  assert.equal(prepareCube(h,key),undefined)
  delete h.effects.potionGas
  h.damage=calculate(h).hp
  assert.equal(prepareCube(h,key),undefined)
  h.damage=0
  const d=calculate(h)
  assert.ok(takeForm(h,d,d.wildShape.known[0].key))
  assert.equal(prepareCube(h,key),undefined)
})

test('an Artificer replica has its own pending result and dawn limit',()=>{
  const h=hero({job:job('artificer'),level:14,replicas:{plans:[key],items:[{key,copy:1}]}})
  assert.ok(roll(h,2).message)
  assert.ok(roll(h,4,'replica-1').message)
  const saved=reload(h)
  assert.ok(choose(saved,4,'replica-1').summoned)
  assert.equal(prepareCube(saved,'replica-1'),undefined)
  assert.ok(choose(saved,2).summoned)
  assert.deepEqual(saved.summons.map(s=>s.spell),['10662-summon-dragon','10304-summon-beast'])
})
