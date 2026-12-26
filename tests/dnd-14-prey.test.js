import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {advance14,applySpell14} from '../dnd-14-effects.js'
import {spellById14} from '../dnd-14-magic.js'
import {divine14} from '../dnd-14-divine.js'
import {shape14,shapeControls14,companionControls14} from '../dnd-14-shape-views.js'
import {fromLss,toLss} from '../lss.js'

const hero=(shape,pet)=>{
  const path=[...Array(shape?5:0).fill('druid'),...Array(pet?15:0).fill('ranger')]
  return read14({...create14(),name:'Тест',level:path.length,path,subclasses:{druid:1,ranger:1},
    shape:shape?{id:shape,hp:3,left:100}:null,choices:pet?{beastCompanion:pet}:{}})
}
const moon=id=>read14({...create14(),name:'Луна',level:20,path:Array(20).fill('druid'),subclasses:{druid:1},shape:{id,hp:3,left:100}})
const val=n=>({value:String(n),valueAsNumber:Number(n)})
const yes={checked:true},bite={allowed:yes,ac:val(15)}
const key=(h,pet)=>pet?h.choices.beastCompanion:h.shape.id
function press(h,action,fields={},pet=false,target={}){
  const d=calculate14(h),alert={}
  const node=Object.assign(target,{form:{elements:fields,querySelector:()=>alert}})
  const tools={show:(_,html)=>html,render:()=>calculate14(h),done:text=>{calculate14(h);return text},
    askDice:(_,dice,finish)=>({dice,roll:(...values)=>finish(()=>values.shift())}),
    askTest:(_,test,finish,base)=>({test,roll:(...values)=>finish(()=>values.shift(),base)})}
  const result=pet?divine14(h,d,'pet:'+action,node,tools):shape14(h,d,action,node,tools)
  return result??alert.textContent
}
const hold=(h,name,size=1,pet=false,index=0)=>press(h,'beast:hold:'+key(h,pet)+':'+index+':0',{preyName:val(name),preySize:val(size)},pet)
const act=(h,verb,fields={},pet=false)=>press(h,'prey:'+verb+':'+key(h,pet),fields,pet)
const escape=(h,i,pet=false)=>press(h,'beast:escape:'+key(h,pet)+':0:0',{held:val(i),modifier:val(0),skill:val('Акробатика')},pet)

test('All ten SRD grapples use the correct attack, limit and restrained status',()=>{
  for(const [id,index,dc,restrained,limit] of [
    ['octopus',0,10,false,1],['giant-crab',0,11,false,2],['constrictor-snake',1,14,true,1],
    ['giant-frog',0,11,true,1],['crocodile',0,12,true,1],['giant-octopus',0,16,true,1],
    ['giant-toad',0,13,true,1],['giant-constrictor-snake',1,16,true,1],
    ['giant-scorpion',0,12,false,2],['giant-crocodile',0,16,true,1]
  ]){
    const h=moon(id)
    assert.equal(hold(h,'Другой',1,false,1-index),undefined,id)
    for(let i=0;i<limit;i++)assert.match(hold(h,'Цель '+i,1,false,index),/записан/,id)
    assert.match(hold(h,'Лишняя',1,false,index),/заняты/,id)
    const sheet=shapeControls14(h,calculate14(h),true)
    assert.ok(sheet.includes('Акробатика · Сл '+dc))
    assert.equal(sheet.includes('Захват · опутана'),restrained,id)
    assert.doesNotMatch(sheet,/<button|<input/)
    assert.equal(h.prey.shape.held.length,limit,id)
    assert.deepEqual(read14(h).prey,h.prey)
  }
})

test('The two claws release independently and stale, invalid or cancelled escape rolls cannot drop a replacement',()=>{
  const h=hero(null,'giant-crab')
  assert.match(hold(h,' ',1,true),/Укажите/)
  assert.match(hold(h,'Первый',-1,true),/Укажите/)
  hold(h,' Первый ',1,true)
  assert.match(hold(h,'первый',1,true),/уже отмечена/)
  hold(h,'<Второй>',2,true)
  assert.match(companionControls14(h,calculate14(h),true),/&lt;Второй&gt;/)
  const stale=escape(h,1,true)
  assert.equal(escape(h,3,true),undefined)
  assert.equal(escape(h,1,true).roll(22),undefined)
  assert.match(escape(h,1,true).roll(10),/остаётся схваченной/)
  assert.match(escape(h,0,true).roll(11),/освободилась/)
  assert.equal(h.prey.pet.held[0].name,'<Второй>')
  hold(h,'Третий',1,true)
  assert.equal(stale.roll(20),undefined)
  press(h,'prey:release:giant-crab:1',{},true)
  assert.equal(h.prey.pet.held.length,1)
  press(h,'prey:release:giant-crab:0',{},true)
  assert.deepEqual(h.prey,{})
})

test('Swallow requires a new bite against held prey of the permitted size and permits exactly one swallowed target',()=>{
  for(const [id,size] of [['giant-frog',1],['giant-toad',2]]){
    const h=moon(id)
    assert.equal(act(h,'swallow'),undefined)
    hold(h,'Слишком большой',size+1)
    assert.equal(act(h,'bite',bite),undefined)
    press(h,'prey:release:'+id+':0')
    hold(h,'Гоблин',size)
    assert.match(act(h,'swallow'),/с преимуществом/)
    assert.match(act(h,'bite',{ac:val(-1)}),/КЗ цели/)
    assert.match(act(h,'bite',{ac:val(1)}).roll(1,1),/Промах/)
    assert.equal(h.prey.shape.held.length,1)
    const roll=act(h,'bite',{ac:val(99)})
    assert.match(roll.roll(20,1),/проглочена.*damageRoll.*data-critical/s)
    assert.equal(roll.roll(20,20),undefined)
    assert.equal(h.prey.shape.held.length,0)
    assert.equal(h.prey.shape.swallowed.name,'Гоблин')
    assert.match(hold(h,'Гоблин',size),/уже отмечена/)
    hold(h,'Второй',size)
    assert.equal(act(h,'bite',bite),undefined)
    act(h,'clear')
    assert.match(act(h,'bite',bite).roll(5,15),/проглочена/)
    assert.equal(h.prey.shape.swallowed.name,'Второй')
  }
})

test('A frog companion uses the ranger PB, shared Bless and its own turn, including an independent turn',()=>{
  const h=hero(null,'giant-frog')
  hold(h,'Гоблин',1,true)
  assert.match(act(h,'bite',{ac:val(15)},true),/Подтвердите/)
  const spell=spellById14.get('bless')
  applySpell14(h,spell,spell.level,{self:true})
  press(h,'share:bless',{near:yes},true)
  const roll=act(h,'bite',{...bite,dis:yes},true)
  assert.deepEqual(roll.dice.map(g=>[g.count,g.sides]),[[1,20],[1,4]])
  assert.equal(roll.dice[0].bonus,8)
  assert.match(roll.roll(5,2),/Попадание.*pet:damage:0/s)
  h.focus=null
  assert.match(companionControls14(h,calculate14(h)),/data-action="time14".*Раунд для всех эффектов/)
  assert.doesNotMatch(companionControls14(h,calculate14(h),true),/<button|<input/)
  act(h,'clear',{},true)
  hold(h,'Другая цель',0,true)
  h.conditions.push('stunned')
  const independent=act(h,'bite',{ac:val(99)},true)
  assert.equal(independent.dice[0].count,2)
  assert.match(independent.roll(20,2),/pet:critical:0/)
})

test('A druid and companion keep independent swallowed targets, round counts and acid dice in JSON and LSS',()=>{
  const h=hero('giant-toad','giant-frog')
  for(const pet of [false,true]){
    hold(h,pet?'Кобольд':'Орк',pet?1:2,pet)
    act(h,'bite',bite,pet).roll(20,20)
    assert.equal(act(h,'acid',{},pet),undefined)
  }
  advance14(h,2)
  for(const copy of [read14(h),fromLss(toLss(h)).hero]){
    assert.deepEqual(copy.prey,h.prey)
    for(const pet of [false,true]){
      const state=copy.prey[pet?'pet':'shape']
      const acid=act(copy,'acid',{},pet)
      assert.deepEqual(acid.dice.map(g=>[g.count,g.sides]),pet?[[2,4]]:[[3,6]])
      assert.equal(acid.roll(7,7,7),undefined)
      assert.equal(state.due,2)
      const valid=act(copy,'acid',{},pet)
      assert.match(valid.roll(2,3,4),/Урон кислотой.*Ещё ход/s)
      assert.equal(state.due,1)
      assert.equal(valid.roll(1,2,3),undefined)
      act(copy,'acid',{},pet).roll(2,3,4)
      assert.equal(act(copy,'acid',{},pet),undefined)
    }
    advance14(copy,1)
    assert.equal(copy.prey.pet.due,1)
    assert.equal(copy.prey.shape.due,1)
  }
})

test('Changing or losing a form, losing a companion, and incapacitation release only affected targets',()=>{
  const h=hero('giant-toad','giant-frog')
  hold(h,'Раз')
  hold(h,'Два',1,true)
  h.conditions.push('stunned')
  calculate14(h)
  assert.equal(h.prey.shape,undefined)
  assert.equal(h.prey.pet.held[0].name,'Два')
  h.conditions=[]
  hold(h,'Три')
  const stale=act(h,'bite',bite)
  press(h,'enter:giant-toad')
  assert.equal(stale.roll(20,20),undefined)
  assert.equal(h.prey.shape,undefined)
  hold(h,'Четыре')
  advance14(h,9999)
  assert.equal(h.prey.shape,undefined)
  const dying=act(h,'bite',bite,true)
  press(h,'hp',{petHp:val(0)},true)
  assert.equal(dying.roll(20,20),undefined)
  assert.deepEqual(h.prey,{})
  press(h,'hp',{petHp:val(5)},true)
  hold(h,'Пять',1,true)
  press(h,'select',{beast:val('giant-crab')},true)
  assert.deepEqual(h.prey,{})
})

test('Forged saves cannot attach prey to a different beast, exceed limits or turn a hold into an illegal swallow',()=>{
  const h=hero('giant-toad','giant-crab')
  const target={name:'Маг',size:2},pet={id:'giant-crab',held:[target,target,target],swallowed:target,due:3}
  const shape={id:'giant-toad',held:[target],swallowed:{name:'Орк',size:3},due:2}
  const saved=read14({...h,prey:{pet,shape}})
  assert.deepEqual(saved.prey,{pet:{id:'giant-crab',held:[target]},shape:{id:'giant-toad',held:[target]}})
  assert.deepEqual(read14({...h,prey:{pet:shape,shape:pet}}).prey,{})
  assert.deepEqual(read14({...h,prey:{pet:{...pet,id:'constructor'},shape:{...shape,id:'__proto__'}}}).prey,{})
  assert.deepEqual(read14({...h,prey:{pet},spent:{companionDamage:60}}).prey,{})
  assert.deepEqual(read14({...h,prey:{pet},subclasses:{ranger:0}}).prey,{})
  assert.deepEqual(read14({...h,prey:{shape:{...shape,swallowed:target,due:-1}}}).prey.shape,
    {id:'giant-toad',held:[],swallowed:target,due:0})
})
