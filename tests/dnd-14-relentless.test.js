import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {rage14,rageControls14,relentless14} from '../dnd-14-rage.js'
import {luckyTest14} from '../dnd-14-luck.js'
import {races14} from '../dnd-14-origins.js'
import {counters} from '../views.js'
import {changeHitPoints,isDead,relentlessDC14} from '../rules.js'
import {toLss,fromLss} from '../lss.js'

function barbarian(level=11,extra={},other=[]){
  const path=[...Array(level).fill('barbarian'),...other]
  return read14({...create14(),name:'Тест',level:path.length,path,rage:8,...extra})
}
function pending(h,amount,type='',source){
  const d=calculate14(h)
  const ui={d,calls:0,before:structuredClone(h)}
  function askTest(label,test,finish,stats){
    assert.deepEqual(test,{kind:'saveRoll',key:2})
    Object.assign(ui,{label,test,finish,stats})
  }
  function apply(choice){
    ui.calls++
    ui.choice=choice
    ui.changed=changeHitPoints(h,d,-amount,false,type,source,choice)
    ui.after=calculate14(h)
  }
  ui.waiting=relentless14(h,d,-amount,false,type,source,askTest,apply)
  if(!ui.waiting)apply('relentless')
  else assert.deepEqual(h,ui.before)
  return ui
}

test('Relentless Rage requires eleven barbarian levels, active rage and a hit dropping positive HP to zero',()=>{
  const novice=barbarian(10,{},['fighter']),calm=barbarian(11,{rage:0}),veteran=barbarian()
  for(const h of [novice,calm]){
    const d=calculate14(h)
    assert.equal(relentlessDC14(h,d),0)
    assert.doesNotMatch(rageControls14(h,d),/Непреклонная ярость/)
    assert.equal(pending(h,d.hp).waiting,false)
    assert.equal(h.damage,d.hp)
    assert.equal(h.spent.relentless,undefined)
  }
  const d=calculate14(veteran)
  assert.match(rageControls14(veteran,d),/Непреклонная ярость.*Сл 10/)
  assert.equal(pending(veteran,d.hp-1).waiting,false)
  assert.equal(veteran.damage,d.hp-1)
  assert.equal(veteran.spent.relentless,undefined)
  for(const delta of [0,1,-1.5,NaN])assert.equal(relentless14(veteran,d,delta,false,'',null,assert.fail,assert.fail),false)
  const ui=pending(veteran,1)
  assert.equal(ui.waiting,true)
  assert.equal(ui.calls,0)
  ui.finish(()=>10-ui.stats.saves[2])
  assert.equal(ui.choice.total,10)
  assert.match(ui.choice.message,/Сл 10.*успех/)
  assert.equal(veteran.damage,d.hp-1)
  assert.equal(veteran.rage,8)
  assert.equal(veteran.spent.relentless,1)
  const fallen=barbarian(11,{damage:d.hp})
  assert.equal(pending(fallen,1).waiting,false)
  assert.equal(fallen.deathFails,1)
  assert.equal(fallen.spent.relentless,undefined)
})

test('the DC increases even on failure, survives saves and separate rages, and resets on either rest',()=>{
  const h=barbarian()
  const hp=calculate14(h).hp
  for(const dc of [10,15,20]){
    const ui=pending(h,hp-h.damage)
    assert.equal(relentlessDC14(h,ui.d),dc)
    ui.finish(()=>20)
    assert.equal(h.damage,hp-1)
    assert.equal(h.spent.relentless,(dc-5)/5)
    assert.equal(h.rage,8)
  }
  rage14(h,calculate14(h),'end')
  rage14(h,calculate14(h),'start')
  for(const copy of [read14(h),fromLss(toLss(h)).hero]){
    assert.equal(relentlessDC14(copy,calculate14(copy)),25)
    for(const long of [false,true]){
      const rested=structuredClone(copy)
      rest14(rested,calculate14(rested),long)
      assert.equal(rested.spent.relentless,undefined)
      rage14(rested,calculate14(rested),'start')
      assert.equal(relentlessDC14(rested,calculate14(rested)),10)
    }
  }
  const fail=pending(h,1)
  fail.finish(()=>1)
  assert.match(fail.choice.message,/Сл 25.*провал/)
  assert.equal(h.spent.relentless,4)
  assert.equal(h.damage,hp)
  assert.equal(h.rage,0)
  assert.equal(h.massiveDamage,false)
})

test('success keeps Frenzy active, failure ends it once, and instant death never prompts or consumes an attempt',()=>{
  for(const roll of [1,20]){
    const h=barbarian(11,{martial:{frenzy:true}})
    const hp=calculate14(h).hp
    const ui=pending(h,2*hp-1)
    ui.finish(()=>roll)
    ui.finish(()=>assert.fail('duplicate callback'))
    assert.equal(ui.calls,1)
    assert.equal(h.exhaustion,roll===1?1:0)
    assert.equal(!!h.martial.frenzy,roll===20)
    assert.equal(h.spent.relentless,1)
    assert.equal(h.damage,roll===20?hp-1:hp)
    assert.equal(isDead(h,ui.after),false)
    assert.equal(changeHitPoints(h,ui.after,-1,false,'',null,ui.choice),false)
  }
  const h=barbarian(11,{temp:2,damage:5})
  const hp=calculate14(h).hp
  const ui=pending(h,2*hp-5+2)
  assert.equal(ui.waiting,false)
  assert.equal(h.massiveDamage,true)
  assert.equal(h.spent.relentless,undefined)
  assert.equal(h.rage,0)
})

test('Arcane Ward, resistance and temporary HP apply exactly once before checking the trigger',()=>{
  for(const amount of [0,11,12]){
    const h=barbarian(11,{temp:3,subclasses:{wizard:1},spent:{ward:0}},['wizard','wizard'])
    const d=calculate14(h)
    assert.ok(d.ward.left)
    h.damage=d.hp-3
    const ui=pending(h,d.ward.left+amount,'Рубящий','mundane')
    if(amount===12){
      assert.equal(ui.waiting,true)
      assert.equal(h.temp,3)
      assert.equal(h.spent.ward,0)
      ui.finish(()=>20)
    }else assert.equal(ui.waiting,false)
    assert.equal(h.spent.ward,d.ward.max)
    assert.equal(h.temp,amount?0:3)
    assert.equal(h.damage,d.hp-(amount?1:3))
    assert.equal(h.spent.relentless,amount===12?1:undefined)
  }
})

test('Wild Shape can absorb the whole hit, and lethal overflow uses the restored Constitution save',()=>{
  for(const overflow of [0,3]){
    const h=barbarian(11,{subclasses:{druid:1},mode:'manual',scores:[15,14,9,10,14,12]},['druid','druid'])
    const base=calculate14(h)
    h.damage=base.hp-3
    h.shape={id:'brown-bear',hp:6,left:250}
    const ui=pending(h,6+overflow)
    assert.ok(ui.d.shape)
    assert.equal(ui.waiting,!!overflow)
    if(overflow){
      assert.notEqual(ui.stats.saves[2],ui.d.saves[2])
      assert.equal(ui.stats.saves[2],base.saves[2])
      assert.equal(h.shape.hp,6)
      ui.finish(()=>20)
    }
    assert.equal(h.shape,null)
    assert.equal(h.damage,base.hp-(overflow?1:3))
    assert.equal(h.spent.relentless,overflow?1:undefined)
  }
})

test('half-orc Endurance is an independent choice and is never spent automatically on a failed rage save',()=>{
  const h=barbarian(11,{race:races14.findIndex(r=>r.id==='half-orc')})
  const d=calculate14(h)
  const html=counters(h,d)
  assert.match(html,/id="lastHit14"/)
  assert.match(html,/value="relentless"/)
  assert.match(html,/value="endurance"/)
  const copy=structuredClone(h)
  const ui=pending(h,d.hp)
  ui.finish(()=>1)
  assert.equal(h.damage,d.hp)
  assert.equal(h.spent.endurance,undefined)
  assert.equal(h.spent.relentless,1)
  assert.ok(changeHitPoints(copy,d,-d.hp,false,'',null,'endurance'))
  assert.equal(copy.spent.endurance,1)
  assert.equal(copy.spent.relentless,undefined)
  assert.equal(copy.damage,d.hp-1)
  assert.equal(copy.rage,8)
  assert.doesNotMatch(counters(copy,calculate14(copy)),/<option value="endurance"/)
})

test('Lucky can rescue the save, consumes one point only on the extra die and waits for selection',()=>{
  const h=barbarian(11,{advances:{4:{feat:'lucky'}},temp:5})
  const hp=calculate14(h).hp
  const ui=pending(h,hp+5)
  let draw,pick
  luckyTest14(h,ui.stats,ui.label,ui.test,()=>1,ui.finish,{
    save(){},refresh(){},
    askDice(label,groups,finish){draw=finish},
    choose(label,choices,original,finish){pick=finish}
  })
  assert.deepEqual(h,ui.before)
  draw(()=>20)
  assert.equal(h.spent.featLucky,1)
  assert.equal(h.spent.relentless,undefined)
  assert.equal(h.damage,0)
  assert.equal(h.temp,5)
  pick(20)
  pick(1)
  assert.match(ui.choice.message,/Везунчик.*успех/)
  assert.equal(ui.calls,1)
  assert.equal(h.damage,hp-1)
  assert.equal(h.temp,0)
  assert.deepEqual(h.spent,{featLucky:1,relentless:1})
  assert.equal(h.rage,8)
})

test('cancellation, invalid faces and state changes while the save is open do not apply the hit',()=>{
  for(const reason of ['cancel','rage','ward','spent','hp','path','shape','invalid']){
    const h=barbarian(11,{temp:2})
    const ui=pending(h,calculate14(h).hp+2)
    if(reason==='rage')h.rage=0
    if(reason==='ward')h.spent.ward=1
    if(reason==='spent')h.spent.relentless=1
    if(reason==='hp')h.damage=1
    if(reason==='path')h.path[0]='fighter'
    if(reason==='shape')h.shape={id:'wolf',hp:9,left:20}
    if(reason==='invalid')ui.finish(()=>21)
    else if(reason!=='cancel')ui.finish(()=>assert.fail('stale callback'))
    assert.equal(ui.calls,0)
    assert.equal(h.temp,2)
    assert.equal(h.spent.relentless,reason==='spent'?1:undefined)
  }
})
