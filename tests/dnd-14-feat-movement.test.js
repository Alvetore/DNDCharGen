import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,calculate14,read14} from '../dnd-14.js'
import {action14} from '../dnd-14-actions.js'
import {featAction14,featControls14} from '../dnd-14-feat-actions.js'
import {athlete14} from '../dnd-14-feat-movement.js'
import {applySpell14,advance14} from '../dnd-14-effects.js'
import {cast14,spellById14} from '../dnd-14-magic.js'
import {shape14} from '../dnd-14-shape-views.js'
import {toLss,fromLss} from '../lss.js'

const hero=(job='fighter',level=4,extra={})=>({...create14(),level,path:Array(level).fill(job),advances:{4:{feat:'athlete'}},
  mode:'manual',scores:[15,14,12,10,14,10],armor:'off',shield:'off',...extra})
const movement=(h,options)=>athlete14(h,calculate14(h),options)
const menu=h=>featAction14(h,calculate14(h),'athlete',{}, {show:(_,html)=>html})
function click(h,op,spent,dashes=0,rough=false){
  const alert={},result={alert}
  const elements={spent:{valueAsNumber:spent},dashes:{value:String(dashes)},rough:{checked:rough}}
  featAction14(h,calculate14(h),'athlete:'+op,{form:{elements,querySelector:()=>alert}},
    {done(message){result.message=message},show(_,html){result.html=html},rollTest(_,check){result.check=check}})
  return result
}

test('Athlete uses Strength for distance, its modifier for height, half from rest and five feet to run',()=>{
  const h=hero(),d=calculate14(h),m=movement(h)
  assert.match(featControls14(h,d),/data-value="athlete"/)
  assert.doesNotMatch(featControls14(h,d,true),/athlete/)
  assert.match(menu(h),/athlete:calculate/)
  assert.equal(m.run,5)
  assert.equal(m.climbing,d.speed)
  assert.equal(m.long.running,d.scores[0])
  assert.equal(m.long.standing,Math.floor(d.scores[0]/2))
  assert.equal(m.high.running,3+d.mods[0])
  assert.equal(m.high.standing,Math.floor((3+d.mods[0])/2))
  const limited=movement(h,{spent:d.speed-7})
  assert.equal(limited.long.fromRest,7)
  assert.equal(limited.long.afterRun,2)
  assert.equal(limited.high.afterRun,2)
  const rough=movement(h,{spent:d.speed-15,rough:true})
  assert.equal(rough.run,10)
  assert.equal(rough.climbing,7)
  assert.equal(rough.long.afterRun,5)
  assert.match(click(h,'calculate',d.speed-15,0,true).html,/затраты 10 фт/)
  h.advances={}
  assert.equal(movement(h),undefined)
  assert.equal(menu(h),undefined)
})

test('Standing costs five feet only when prone and succeeds only with sufficient movement',()=>{
  const h=hero('fighter',4,{conditions:['prone','poisoned']})
  const speed=calculate14(h).speed
  for(const [spent,dashes] of [[-1,0],[1.5,0],[NaN,0],[speed+1,0],[0,8],[0,-1],[0,0.5],[speed-4,0]]){
    assert.ok(click(h,'stand',spent,dashes).alert.textContent)
    assert.ok(h.conditions.includes('prone'))
  }
  assert.equal(movement(h,{spent:speed-4}).climbing,0)
  assert.equal(movement(h,{spent:speed-5}).canStand,true)
  assert.equal(movement(h,{spent:speed-5,dashes:1}).left,speed)
  assert.match(click(h,'stand',speed-5).message,/осталось 0 фт/)
  assert.deepEqual(h.conditions,['poisoned'])
  assert.equal(click(h,'stand',0).message,undefined)
  h.conditions=['prone','grappled']
  assert.equal(movement(h).canStand,false)
  assert.equal(movement(h).long.afterRun,0)
  assert.match(menu(h),/движение недоступно/)
  assert.equal(click(h,'stand',0,1).message,undefined)
  assert.ok(h.conditions.includes('prone'))
})

test('Athlete combines running jump bonuses from Thief and Champion with the active movement limit',()=>{
  const h=hero('fighter',10,{path:[...Array(7).fill('fighter'),'rogue','rogue','rogue'],subclasses:{fighter:0,rogue:0}})
  const d=calculate14(h),m=movement(h)
  assert.equal(m.champion,true)
  assert.equal(m.thief,true)
  assert.equal(m.long.running,d.scores[0]+d.mods[0]+d.mods[1])
  assert.equal(m.high.running,3+d.mods[0]+d.mods[1])
  assert.equal(m.long.standing,Math.floor(d.scores[0]/2))
  assert.equal(m.high.standing,Math.floor((3+d.mods[0])/2))
  h.exhaustion=2
  const tired=movement(h)
  assert.equal(tired.long.afterRun,Math.floor(d.speed/2)-5)
  assert.equal(tired.long.running,m.long.running)
})

test('Athlete uses skill checks for climbs, obstacles and difficult landings, with optional fall confirmation',()=>{
  const h=hero()
  assert.equal(click(h,'climb',0).check.key,'Атлетика')
  const obstacle=click(h,'obstacle',0).check
  assert.equal(obstacle.key,'Атлетика')
  assert.match(obstacle.after14({total:9}),/задели/)
  assert.match(obstacle.after14({total:10}),/преодолено/)
  const landing=click(h,'land',0).check
  assert.equal(landing.key,'Акробатика')
  assert.doesNotMatch(landing.after14({total:10}),/athlete:fall/)
  click(h,'fall')
  assert.deepEqual(h.conditions,[])
  assert.match(landing.after14({total:9}),/athlete:fall/)
  assert.deepEqual(h.conditions,[])
  click(h,'fall')
  click(h,'fall')
  assert.deepEqual(h.conditions,['prone'])
  assert.equal(click(h,'land',0).check,undefined)
})

test('Expeditious Retreat allows a second Dash only during concentration',()=>{
  const h=hero('wizard')
  assert.equal(movement(h,{dashes:2}),undefined)
  applySpell14(h,spellById14.get('expeditious-retreat'),1)
  assert.equal(movement(h,{dashes:2}).budget,3*calculate14(h).speed)
  advance14(h,100)
  assert.equal(movement(h,{dashes:2}),undefined)
})

test('Jump and Step of the Wind combine, cost a slot and ki, reload from both save formats and expire separately',()=>{
  const h=hero('wizard',6,{path:['wizard','wizard','wizard','wizard','monk','monk'],
    picks:{wizard_book:['jump','longstrider'],wizard_prepared:['jump','longstrider']}})
  assert.ok(cast14(h,calculate14(h),'wizard','jump','slot1'))
  assert.ok(cast14(h,calculate14(h),'wizard','longstrider','slot1'))
  const step=()=>action14(h,calculate14(h),'martial:step:use',{form:{elements:{}}},{done(){}})
  step()
  step()
  assert.deepEqual(h.spent,{slot1:2,ki:1})
  for(const saved of [h,read14(h),fromLss(toLss(h)).hero]){
    const d=calculate14(saved)
    const m=movement(saved,{dashes:1})
    assert.equal(m.multiplier,6)
    assert.equal(m.long.running,d.scores[0]*6)
    assert.equal(m.long.standing,d.scores[0]*3)
    assert.equal(m.long.afterRun,Math.min(m.long.running,d.speed*2-5))
    assert.equal(m.high.running,(3+d.mods[0])*6)
    assert.match(menu(saved),/Поступь ветра ×2/)
    advance14(saved,1)
    assert.equal(movement(saved).multiplier,3)
    advance14(saved,9)
    assert.equal(movement(saved).multiplier,1)
    assert.equal(movement(saved).speed,d.speed)
  }
})

test('Athlete uses form Strength and walking speed, including Haste, without turning swimming into a run',()=>{
  const h=hero('druid',8,{subclasses:{druid:1}})
  const enter=id=>shape14(h,calculate14(h),'enter:'+id,null,{show(){},done(){}})
  applySpell14(h,spellById14.get('haste'),3)
  enter('brown-bear')
  const d=calculate14(h),m=movement(h)
  assert.equal(d.shape.id,'brown-bear')
  assert.equal(m.long.running,d.shape.scores[0])
  assert.equal(m.speed,80)
  assert.equal(m.climbing,80)
  enter('reef-shark')
  assert.equal(calculate14(h).shape.id,'reef-shark')
  assert.equal(movement(h).long.afterRun,0)
  assert.equal(movement(h).climbing,0)
})
