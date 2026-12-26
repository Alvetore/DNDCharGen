import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate14,create14} from '../dnd-14.js'
import {situationMenu14,situationAction14} from '../dnd-14-feat-situations.js'
import {d20Test} from '../rules.js'

const mounted='mounted-combatant',slayer='mage-slayer',skulker='skulker'
function setup(id,extra={}){
  const h={...create14(),level:4,path:Array(4).fill('rogue'),mode:'manual',scores:[10,15,12,10,14,10],
    advances:{4:{feat:id}},...extra}
  const d=calculate14(h)
  const menu=()=>situationMenu14(h,d,id)
  function press(op,values={},overrides={}){
    const error={},ui={results:[],error}
    const elements=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,typeof v==='boolean'?{checked:v}:{valueAsNumber:v}]))
    const target={form:{elements,querySelector:()=>error},...overrides}
    situationAction14(h,d,id,op,target,{
      show(title,html){ui.results.push({title,html})},
      rollTest(label,check,stats,note){
        ui.note=note
        ui.roll=(...faces)=>d20Test(stats,check.kind,check.key,()=>faces.shift())
      },
      askDice(label,groups,finish){
        ui.request={label,groups}
        ui.roll=(...faces)=>finish(()=>faces.shift())
      },
      done(){assert.fail('External results must not change this sheet')}
    })
    return ui
  }
  return {h,d,menu,press}
}

test('Mounted Combatant evasion only affects the mount and rounds down before its resistances',()=>{
  const {h,menu,press}=setup(mounted,{temp:6,damage:4})
  const before=structuredClone(h)
  assert.match(menu(),/scenePass.*sceneFail/)
  for(const [op,n,result] of [['scenePass',27,0],['sceneFail',27,13],['sceneFail',1,0]]){
    const ui=press(op,{damage:n})
    assert.match(ui.results[0].html,new RegExp(n+' → '+result+'<'))
  }
  assert.deepEqual(h,before)
})

test('Mounted Combatant redirects against current AC with ties, automatic misses and critical hits',()=>{
  const {h,d,menu,press}=setup(mounted)
  const before=structuredClone(h)
  assert.match(menu(),/mounted-combatant:sceneRedirect/)
  for(const [face,bonus,text] of [[10,d.ac-10,'Попадание'],[10,d.ac-11,'Промах'],[1,99,'Автоматический промах'],[20,-99,'Критическое попадание']]){
    const html=press('sceneRedirect',{face,bonus}).results[0].html
    assert.match(html,new RegExp('КЗ '+d.ac+'<'))
    assert.ok(html.includes(text))
  }
  assert.deepEqual(h,before)
})

test('Skulker preserves unrelated penalties and passive bonuses while hiding and observing',()=>{
  const {h,d,menu,press}=setup(skulker,{exhaustion:1,level:8,path:Array(8).fill('rogue'),
    advances:{4:{feat:skulker},8:{feat:'observant'}}})
  const before=structuredClone(h)
  assert.match(menu(),/skulker:sceneHide/)
  assert.match(menu(),new RegExp('Пассивное Восприятие в сумраке</strong> '+d.passive[0]))
  const sight=press('sceneSight')
  assert.ok(sight.note.includes(String(d.passive[0])))
  assert.equal(sight.roll(13,4).total,4+d.skillBonus['Восприятие'])
  assert.equal(press('sceneHide').roll(5,19).total,5+d.skillBonus['Скрытность'])
  assert.deepEqual(h,before)
  const plain=setup(skulker)
  assert.equal(plain.press('sceneSight').roll(14).rolls.length,1)
  const blind=setup(skulker,{conditions:['blinded']})
  assert.doesNotMatch(blind.menu(),/sceneSight/)
  assert.equal(blind.press('sceneSight').roll,undefined)
  assert.equal(blind.press('sceneHide').roll(14).face,14)
})

test('Mage Slayer computes an uncapped 2014 DC for a single source, no roll required',()=>{
  const {menu,press}=setup(slayer)
  assert.match(menu(),/mage-slayer:sceneDC/)
  for(const [damage,dc] of [[1,10],[21,10],[23,11],[81,40]]){
    const ui=press('sceneDC',{damage})
    assert.equal(ui.results[0].title,'Концентрация противника · Сл '+dc)
    assert.equal(ui.request,undefined)
  }
})

test('Mage Slayer rolls for the enemy with disadvantage, allowing advantage to cancel it',()=>{
  const {h,press}=setup(slayer,{level:8,path:Array(8).fill('rogue'),advances:{4:{feat:slayer},8:{feat:'lucky'}},
    focus:{id:'bless',self:true,checks:[12],level:1,left:5}})
  const before=structuredClone(h)
  const ui=press('sceneSave',{damage:25,bonus:3,advantage:false})
  assert.equal(ui.request.groups[0].count,2)
  assert.equal(ui.request.groups[0].sides,20)
  ui.roll(20,8)
  ui.roll(14,14)
  assert.equal(ui.results.length,1)
  assert.match(ui.results[0].html,/20 \/ 8.*8 \+3 = 11.*прервана/)
  const flat=press('sceneSave',{damage:25,bonus:-1,advantage:true})
  assert.equal(flat.request.groups[0].count,1)
  flat.roll(13)
  assert.match(flat.results[0].html,/13 −1 = 12.*сохранена/)
  const low=press('sceneSave',{damage:12,bonus:10})
  low.roll(1,1)
  assert.match(low.results[0].html,/сохранена/)
  assert.deepEqual(h,before)
})

test('Actions reject invalid data and stale, disabled or mismatched controls',()=>{
  const r=setup(mounted)
  for(const n of [undefined,NaN,0,-1,1.5,10000]){
    const ui=r.press('scenePass',{damage:n})
    assert.ok(ui.error.textContent)
    assert.deepEqual(ui.results,[])
  }
  assert.ok(r.press('sceneRedirect',{face:21,bonus:4}).error.textContent)
  assert.ok(r.press('sceneRedirect',{face:8,bonus:2.5}).error.textContent)
  assert.equal(r.press('sceneSave',{damage:12,bonus:1}).roll,undefined)
  assert.deepEqual(r.press('scenePass',{damage:12},{isConnected:false}).results,[])
  assert.deepEqual(r.press('sceneFail',{damage:12},{disabled:true}).results,[])
  const enemy=setup(slayer)
  assert.ok(enemy.press('sceneSave',{damage:12,bonus:NaN}).error.textContent)
  const stale=enemy.press('sceneSave',{damage:12,bonus:1})
  stale.roll(12,21)
  assert.deepEqual(stale.results,[])
  enemy.h.conditions.push('stunned')
  stale.roll(12,13)
  assert.deepEqual(stale.results,[])
  assert.equal(enemy.menu(),'')
  assert.equal(setup(skulker,{advances:{}}).menu(),'')
  r.h.system='dnd5e24'
  assert.equal(r.menu(),'')
  assert.deepEqual(r.press('scenePass',{damage:12}).results,[])
})
