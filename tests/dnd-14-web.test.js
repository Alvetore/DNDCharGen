import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {advance14} from '../dnd-14-effects.js'
import {shape14,shapeControls14} from '../dnd-14-shape-views.js'
import {beastFollow14} from '../dnd-14-beast.js'
import {webAttack14} from '../dnd-14-web.js'
import {rollContext14} from '../dnd-14-feat-actions.js'
import {maneuvers14} from '../dnd-14-career.js'
import {maneuver14} from '../dnd-14-strike.js'
import {sheet} from '../dnd-14-views.js'
import {d20Test} from '../rules.js'
import {toLss,fromLss} from '../lss.js'

const giant='giant-spider'
const spider=(web,extra={})=>read14({...create14(),name:'Тест',level:4,path:Array(4).fill('druid'),
  subclasses:{druid:1},shape:{id:giant,hp:26,left:1200,web},...extra})
const attack=(h,d=calculate14(h),options={})=>webAttack14(h,d,{kind:'attack',key:1,...options})
const controls=(h,paper=false)=>shapeControls14(h,calculate14(h),paper)
const press=(h,key='web',target={})=>shape14(h,calculate14(h),key,target,{
  done:text=>text,show:(_,html)=>html,
  askDice:(_,dice,finish)=>({dice,roll:value=>finish(()=>value)})
})

test('Web has 30/60 ft. range and spends only after accepting the attack, including a natural 1',()=>{
  const h=spider(),d=calculate14(h)
  assert.equal(d.attacks[1].attack,5)
  assert.equal(d.attacks[1].blocked,false)
  assert.equal(press(h),undefined)
  const first=attack(h,d),pending=attack(h,d)
  assert.equal(first.web14,true)
  assert.match(rollContext14(d,first).html,/Дальше 30 фт. и до 60 фт./)
  const far=rollContext14(d,{...first,longRange14:true})
  assert.ok(d20Test(far.stats,'attack',1,()=>13).notes.includes('Помеха'))
  assert.equal(h.shape.web,undefined)
  assert.equal(attack(h,d,{commit14:()=>false}).commit14(),false)
  assert.equal(h.shape.web,undefined)
  assert.equal(d20Test(d,'attack',1,()=>1).miss,true)
  assert.equal(first.commit14(),true)
  assert.equal(first.commit14(),false)
  assert.equal(pending.commit14(),false)
  assert.equal(h.shape.web,'spent')
  assert.equal(attack(h,d),undefined)
  const spent=calculate14(h)
  assert.equal(spent.attacks[1].blocked,true)
  assert.equal(attack(h),undefined)
  const bite={kind:'attack',key:0}
  assert.equal(webAttack14(h,spent,bite),bite)
  assert.ok(sheet(h,spent).includes('Паутина перезаряжается'))
  assert.doesNotMatch(controls(h),/data-value="web"/)
  assert.match(press(h,'beast:open:giant-spider:1:0'),/опутана/)
  assert.equal(h.shape.web,'spent')
})

test('A successful Web hit still offers its escape check after the sheet refreshes with the attack blocked',()=>{
  const h=spider(),d=calculate14(h),test=attack(h,d)
  const hit=d20Test(d,test.kind,test.key,()=>20)
  assert.equal(hit.critical,true)
  assert.equal(test.commit14(),true)
  const refreshed=calculate14(h)
  assert.equal(refreshed.attacks[test.key].blocked,true)
  const follow=beastFollow14(h,refreshed,test.key,hit.critical)
  assert.match(follow,/data-value="beast:open:giant-spider:1:1"/)
  const html=press(h,'beast:open:giant-spider:1:1')
  assert.match(html,/beast:escape:giant-spider:1:1/)
  const target={form:{elements:{modifier:{valueAsNumber:0}}}}
  assert.match(press(h,'beast:escape:giant-spider:1:1',target).roll(12),/освободилась/)
  assert.equal(h.shape.web,'spent')
})

test('One recharge check per turn uses one d6. Only a 5 or 6 restores the attack',()=>{
  for(let face=1;face<=6;face++){
    const h=spider('spent')
    assert.equal(press(h),undefined)
    advance14(h,1)
    assert.match(controls(h),/data-value="web"/)
    assert.doesNotMatch(controls(h,true),/<button/)
    assert.match(controls(h,true),/перезарядка на 5–6/)
    const check=press(h)
    assert.deepEqual(check.dice,[{count:1,sides:6}])
    assert.equal(h.shape.web,'roll')
    assert.equal(attack(h),undefined)
    assert.match(check.roll(face),face>=5?/Паутина готова/:/Новая попытка/)
    assert.equal(check.roll(6),undefined)
    assert.equal(press(h),undefined)
    assert.equal(calculate14(h).attacks[1].blocked,face<5)
    assert.equal(!!attack(h),face>=5)
    advance14(h,1)
    assert.equal(!!press(h),face<5)
  }
})

test('Pending recharge and spent states survive native and LSS saves, only on the giant spider',()=>{
  for(const web of ['spent','roll']){
    const h=spider(web)
    for(const copy of [read14(JSON.parse(JSON.stringify(h))),fromLss(toLss(h)).hero]){
      assert.equal(copy.shape.web,web)
      assert.equal(attack(copy),undefined)
      assert.equal(!!press(copy),web==='roll')
    }
    const wolf=read14({...h,shape:{...h.shape,id:'wolf'}})
    assert.equal(wolf.shape.web,undefined)
    assert.doesNotMatch(controls(wolf),/Паутина/)
    assert.equal(press(wolf),undefined)
  }
  for(const bad of [true,'5','ready',1,{},['spent']])assert.equal(spider(bad).shape.web,undefined)
})

test('Short rest restores Web if the form survives. Replacing or losing the form discards its charge state',()=>{
  const h=spider('spent')
  rest14(h,calculate14(h),false)
  assert.equal(h.shape.left,600)
  assert.ok(attack(h))
  const stale=attack(h)
  press(h,'enter:'+giant)
  assert.equal(stale.commit14(),false)
  assert.equal(attack(h).commit14(),true)
  press(h,'enter:'+giant)
  assert.ok(attack(h))
  rest14(h,calculate14(h),true)
  assert.equal(h.shape,null)
  const expired=spider('spent')
  advance14(expired,1200)
  assert.equal(expired.shape,null)
  assert.equal(press(expired),undefined)
})

test('Cancelled, invalid, stale and disabled recharge attempts do not change the form',()=>{
  const h=spider('roll')
  assert.equal(press(h,'web',{disabled:true}),undefined)
  for(const bad of [0,2.5,7,undefined])assert.equal(press(h).roll(bad),undefined)
  const target={isConnected:true},detached=press(h,'web',target)
  target.isConnected=false
  assert.equal(detached.roll(6),undefined)
  const old=press(h)
  advance14(h,1)
  assert.equal(old.roll(6),undefined)
  const stunned=press(h)
  h.conditions.push('stunned')
  assert.equal(stunned.roll(5),undefined)
  assert.equal(press(h),undefined)
  assert.equal(h.shape.web,'roll')
  h.conditions=[]
  const replaced=press(h)
  press(h,'enter:wolf')
  assert.equal(replaced.roll(6),undefined)
  assert.equal(h.shape.id,'wolf')
})

test('Feint spends both resources once on a Web attack, including table outcomes, and never offers Web damage',()=>{
  const name='Атака с финтом'
  const fighter=()=>spider(undefined,{level:7,path:[...Array(4).fill('druid'),...Array(3).fill('fighter')],
    subclasses:{druid:1,fighter:1},choices:{maneuver0:name}})
  const use=(h,verb)=>maneuver14(h,calculate14(h),[verb,maneuvers14.indexOf(name),'manual',0,0,0,''].join('|'),
    {form:{elements:{pool:{value:'superiority'},weapon:{value:'1'}}}},
    {askTest:(_,test,finish,stats)=>face=>finish(()=>face,stats),done:message=>message,show:(_,html)=>html})
  for(const face of [1,20]){
    const h=fighter(),roll=use(h,'attack')
    assert.equal(h.spent.superiority,undefined)
    assert.equal(h.shape.web,undefined)
    const result=roll(face)
    assert.match(result,face===1?/промах/:/beast:open:giant-spider:1/)
    assert.doesNotMatch(result,/добавить кость к урону|damage\|/)
    assert.equal(h.shape.web,'spent')
    assert.equal(h.spent.superiority,1)
    assert.equal(use(h,'attack'),undefined)
  }
  for(const verb of ['hit','crit','miss']){
    const h=fighter()
    assert.match(use(h,verb),/Паутина израсходована/)
    assert.equal(h.spent.superiority,1)
    assert.equal(h.shape.web,'spent')
    assert.equal(use(h,verb),undefined)
    assert.equal(h.spent.superiority,1)
  }
})
