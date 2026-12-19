import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed,redCheck} from '../red.js'
import {baseMartialForms,martialForms,martialSkills} from '../red-skills.js'
import {changePurchase} from '../red-gear.js'
import {nextImprovement} from '../red-advancement.js'
import {animals,dlcMoves} from '../red-martial-dlc.js'
import {fightingStyles,martialPlan,martialDamage} from '../red-martial.js'
import {changeMartial,martialView} from '../red-martial-views.js'

const skill=name=>'Боевые искусства ('+name+')'
function trained(){
  const h=createRed()
  h.stats.ТЕЛО=h.stats.ВОЛЯ=h.stats.СКО=8
  for(const name of Object.keys(dlcMoves))h.skills[skill(name)]=4
  h.skills['Холодное оружие']=6
  h.skills['Короткоствольное оружие']=4
  assert.equal(changePurchase(h,'muscle',1),'')
  return h
}

test('Interface keeps core forms first and all 23 styles are independent x2 skills with two moves each',()=>{
  assert.deepEqual(baseMartialForms,['Айкидо','Каратэ','Дзюдо','Тхэквондо'])
  assert.deepEqual(martialForms,[...baseMartialForms,...Object.keys(dlcMoves)])
  assert.equal(new Set(martialSkills).size,27)
  const h=trained(),d=calculateRed(h)
  assert.deepEqual(readRed(h),h)
  assert.equal(d.skillPoints,26+23*8+6+4)
  assert.equal(fightingStyles(d).length,24)
  const ids=new Set(),print=martialView(h,d,true)
  for(const [name,moves] of Object.entries(dlcMoves)){
    assert.equal(moves.length,2)
    assert.equal(nextImprovement(h,'skill',skill(name)).cost,200)
    assert.equal(martialPlan(d,name,'recover').dc,13)
    for(const move of moves){
      ids.add(move.id)
      assert.equal(martialPlan(d,name,move.id,{fbc:true}).blocked,'',move.title)
      assert.ok(print.includes(move.title),move.title)
      assert.ok(move.page>=54&&move.page<=61)
      assert.ok(move.condition&&move.effect)
    }
  }
  assert.equal(ids.size,46)
  assert.doesNotMatch(print,/<button|<select|<input|undefined|NaN/)
})

test('Interface chips, rank alternatives and effective stat requirements use the right source',()=>{
  const h=createRed()
  for(const key of ['link','socket','skillChip.'+skill('Кунг-фу')])assert.equal(changePurchase(h,key,1),'')
  assert.match(martialPlan(calculateRed(h),'Кунг-фу','five').blocked,/4\+/)
  assert.equal(martialPlan(calculateRed(h),'Кунг-фу','stance').dc,17)
  assert.equal(martialPlan(calculateRed(h),'Кендо','stance'),undefined)
  for(const name of ['Ган-фу','Пьяный кулак','Кендо','Цайлифо'])h.skills[skill(name)]=2
  h.spentLuck=h.stats.УДЧ
  const d=calculateRed(h)
  assert.equal(martialPlan(d,'Пьяный кулак','improvise').dc,13)
  assert.equal(martialPlan(d,'Пьяный кулак','luck').blocked,'')
  assert.match(martialPlan(d,'Кендо','bullet').blocked,/ВОЛЯ.*Холодное оружие/)
  assert.match(martialPlan(d,'Ган-фу','woo').blocked,/Соло/)
  h.role='solo'
  assert.equal(martialPlan(calculateRed(h),'Ган-фу','woo').blocked,'')
  h.trauma.wounds['body.8']=false
  assert.match(martialPlan(calculateRed(h),'Цайлифо','sweep').blocked,/СКО/)
})

test('Interface knockout is always a −5 head hit, attacks and grabs keep their different modifiers',()=>{
  const h=trained(),d=calculateRed(h)
  const plan=martialPlan(d,'Бокс','knockout',{sp:11,opposed:13})
  assert.equal(plan.base,5)
  assert.equal(plan.zone,'head')
  assert.equal(plan.injury,'head.6')
  assert.equal(plan.dc,13)
  assert.equal(martialDamage(plan,[4,5,6]).hit.damage,18)
  assert.equal(martialPlan(d,'Бокс','knockout',{zone:'body'}),undefined)
  assert.equal(martialPlan(d,'Боевая подготовка Militech','strip',{opposed:18}).dc,18)
  assert.equal(martialPlan(d,'Тай-чи','lu',{opposed:21}).dc,21)
  assert.equal(martialPlan(d,'Арасака-тэ','slip').base,8)
  assert.equal(martialPlan(d,'ИСС','position',{grapple:true}).base,8)
  assert.equal(martialPlan(d,'Реслинг','strangle').direct,10)
  assert.equal(martialPlan(d,'Джиу-джитсу','throwTechnique',{targetBody:12}).direct,12)
})

test('Interface Kung Fu uses distinct forms, applying only the first Tiger to current armor',()=>{
  const d=calculateRed(trained())
  for(const animal of Object.keys(animals)){
    const same=martialPlan(d,'Кунг-фу','five',{animal,nextAnimal:animal})
    assert.match(same.blocked,/две разные/)
    assert.equal(martialDamage(same,[6,6,6]),undefined)
  }
  assert.equal(martialPlan(d,'Кунг-фу','five',{animal:'constructor'}),undefined)
  for(const [animal,nextAnimal,wear] of [['Тигр','Змея',2],['Змея','Тигр',1]]){
    const plan=martialPlan(d,'Кунг-фу','five',{animal,nextAnimal,sp:11})
    assert.equal(martialDamage(plan,[4,4,4]).hit.wear,wear)
    assert.match(plan.effect,/Змея/)
    assert.match(plan.effect,/Тигр/)
  }
})

test('Interface multi-arm and Panzerfaust variable checks, human and cyberpsycho damage',()=>{
  const h=trained(),d=calculateRed(h)
  const multi='Многорукий ближний бой',borg='Панцерфауст'
  assert.equal(martialPlan(d,multi,'armed').dc,15)
  assert.equal(martialPlan(d,multi,'armed',{repeat:true}).dc,17)
  assert.equal(martialPlan(d,multi,'clash').direct,10)
  assert.match(martialPlan(d,borg,'borg',{targetBody:10}).blocked,/ниже/)
  assert.equal(martialPlan(d,borg,'borg',{targetBody:9}).dice,5)
  assert.match(martialPlan(d,borg,'chrome').blocked,/ПКТ/)
  assert.equal(martialPlan(d,borg,'chrome',{fbc:true,disabled:4}).dc,19)
  for(const n of [0,1.5,NaN,1000])assert.equal(martialPlan(d,borg,'chrome',{disabled:n}),undefined)
  h.loss=70
  const cyber=calculateRed(h)
  assert.equal(martialPlan(cyber,borg,'borg').dice,6)
  assert.equal(martialPlan(cyber,borg,'chrome').blocked,'')
  assert.equal(martialPlan(cyber,borg,'chrome',{disabled:1}).dc,13)
})

test('Interface actions render all 46 cards and distinguish additional strikes and the Dirty Strike reroll',()=>{
  const h=trained(),before=structuredClone(h),d=calculateRed(h)
  let html,faces
  const fields={style:{},move:{},fbc:{checked:true}}
  const panel={querySelector:key=>key==='.redMartialControls'?panel:fields[key.match(/(?:=|=")(\w+)/)?.[1]]}
  const run=value=>changeMartial(h,d,{dataset:value?{value}:{redMartial:'move'},closest:()=>panel},{
    rollRedCheck:check=>check.onResult(redCheck(check.base,d.penalty,9,()=>assert.fail()),d.penalty),
    askDice:(label,[group],done)=>{assert.equal(group.count,faces.length);done(()=>faces.shift())},
    show:(title,body)=>{html=body}
  })
  for(const [name,moves] of Object.entries(dlcMoves))for(const move of moves){
    fields.style.value=name
    fields.move.value=move.id
    run()
    assert.ok(panel.innerHTML.includes(move.title))
    assert.doesNotMatch(panel.innerHTML,/undefined|NaN/)
    run('roll')
    assert.match(html,/diceResult/)
    if(move.follow){
      assert.match(html,/data-value="follow"/)
      run('follow')
      assert.match(html,/data-value="followDamage"/)
      faces=[3,4,5]
      run('followDamage')
      assert.match(html,/3к6/)
    }
    if(move.id==='dirty'){
      faces=[4,4,4]
      run('damage')
      assert.match(html,/data-value="dirtyTrauma"/)
      faces=[4,3]
      run('dirtyTrauma')
      assert.match(html,/Инородное тело.*перебросьте/)
      assert.doesNotMatch(html,/−5 ПЗ/)
      faces=[6,3]
      run('dirtyTrauma')
      assert.match(html,/Разрыв мышц.*−5 ПЗ/)
    }
  }
  assert.deepEqual(h,before)
})
