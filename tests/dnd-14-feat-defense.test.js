import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate14,create14} from '../dnd-14.js'
import {defenseMenu14,defenseAction14} from '../dnd-14-feat-defense.js'
import {d20Test} from '../rules.js'

const duelist='defensive-duelist',shield='shield-master',delver='dungeon-delver',slayer='mage-slayer'
function setup(extra={}){
  const h={...create14(),path:Array(12).fill('fighter'),level:12,mode:'manual',scores:[15,15,12,10,12,12],
    advances:{4:{feat:duelist},6:{feat:delver},8:{feat:shield},12:{feat:slayer}},
    bag:{rapier:1,dagger:1,dart:1,shield:1},...extra}
  const d=calculate14(h)
  const menu=id=>defenseMenu14(h,d,id)
  function press(id,op,values={},overrides={}){
    const error={},ui={error}
    const elements=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,
      typeof v==='boolean'?{checked:v}:typeof v==='number'?{valueAsNumber:v}:{value:v}]))
    const target={form:{elements,querySelector:()=>error},...overrides}
    defenseAction14(h,d,id,op,target,{
      show(title,html){ui.html=html},
      rollTest(label,check,stats,note){
        Object.assign(ui,{label,check,stats,note})
        ui.roll=(...faces)=>d20Test(stats,check.kind,check.key,()=>faces.shift())
      }
    })
    return ui
  }
  return {h,d,menu,press}
}

test('Defensive Duelist raises AC for one hit, preserving natural 1 and 20 and ties at both AC thresholds',()=>{
  const {h,d,menu,press}=setup()
  const before=structuredClone(h),ac=d.ac
  assert.match(menu(duelist),/defensive-duelist:parry/)
  assert.match(menu(duelist),/value="dart"/)
  assert.equal(menu(duelist).match(/value="dagger"/g).length,1)
  for(const [face,bonus,text] of [[10,ac-11,/Промах без/],[10,ac-10,/в промах/],[10,ac+d.pb-11,/в промах/],
    [10,ac+d.pb-10,/Попадание даже/],[1,99,/Промах без/],[20,-99,/Критическое попадание/]]){
    const {html}=press(duelist,'parry',{weapon:'rapier',face,bonus})
    assert.match(html,text)
    assert.ok(html.includes('КЗ '+ac+' → '+(ac+d.pb)))
  }
  assert.equal(d.ac,ac)
  assert.deepEqual(h,before)
})

test('Defensive Duelist requires proficiency, a held finesse weapon and an available reaction',()=>{
  const wizard=setup({path:Array(12).fill('wizard'),bag:{rapier:1},advances:{4:{feat:duelist}}})
  assert.equal(wizard.d.attacks.find(a=>a.item?.id==='rapier').trained,false)
  assert.doesNotMatch(wizard.menu(duelist),/:parry/)
  assert.equal(wizard.press(duelist,'parry',{weapon:'rapier',face:17,bonus:3}).html,undefined)
  const {h,press}=setup()
  for(const weapon of ['longsword','invalid'])assert.equal(press(duelist,'parry',{weapon,face:17,bonus:3}).html,undefined)
  for(const [face,bonus] of [[NaN,0],[0,2],[21,10],[4.5,0],[10,Infinity],[10,-1000]]){
    assert.ok(press(duelist,'parry',{weapon:'rapier',face,bonus}).error.textContent)
  }
  h.conditions.push('incapacitated')
  assert.equal(press(duelist,'parry',{weapon:'rapier',face:17,bonus:3}).html,undefined)
})

test('Shield Master adds only the equipped shield bonus on single-target Dex saves and still allows area reactions',()=>{
  const {h,d,menu,press}=setup()
  const before=structuredClone(h),saves=[...d.saves]
  assert.match(menu(shield),/только на меня · \+2/)
  for(const single of [true,false]){
    const {check,roll,stats}=press(shield,'save',{single,stat:'0'})
    assert.equal(check.key,1)
    assert.equal(roll(12).total,12+saves[1]+(single?2:0))
    assert.equal(stats.saves[0],saves[0])
    assert.match(check.after14(roll(12)),/shield-master:block/)
    assert.equal(check.after14({autoFail:true}),'')
  }
  assert.deepEqual(d.saves,saves)
  assert.deepEqual(h,before)
  h.shield='off'
  assert.equal(press(shield,'block',{damage:29,outcome:'block'}).html,undefined)
  assert.equal(press(shield,'save',{single:true}).roll,undefined)
})

test('Shield Master checks reactions, odd damage and Evasion before resistances without applying HP changes',()=>{
  const {h,press}=setup({damage:4,temp:6})
  const before=structuredClone(h)
  for(const [outcome,n] of [['block',0],['pass',13],['fail',27]]){
    assert.match(press(shield,'block',{damage:27,outcome}).html,new RegExp('27 → '+n+'<'))
  }
  assert.deepEqual(h,before)
  for(const job of ['rogue','monk','ranger']){
    const evasion=setup({path:Array(15).fill(job),level:15,shield:'on',advances:{4:{feat:shield}},
      subclasses:{ranger:'hunter'},choices:{hunterDefense:'Увёртливость'}})
    assert.match(evasion.menu(shield),/Увёртливость/)
    assert.doesNotMatch(evasion.menu(shield),/value="block"/)
    for(const [outcome,n] of [['pass',0],['fail',13]]){
      const {html}=evasion.press(shield,'block',{damage:27,outcome})
      assert.match(html,new RegExp('27 → '+n+'<'))
      assert.match(html,/без реакции/)
    }
  }
})

test('Dungeon Delver uses the right skill for each secret door check and preserves other modifiers',()=>{
  const {d,menu,press}=setup()
  assert.match(menu(delver),/Восприятие.*Анализ/)
  for(const [op,key] of [['notice','Восприятие'],['investigate','Расследование']]){
    const ui=press(delver,op)
    assert.deepEqual(ui.check,{kind:'skill',key})
    assert.equal(ui.roll(3,14).total,14+d.skillBonus[key])
    assert.equal(d20Test(ui.stats,'skill','История',()=>10).rolls.length,1)
    assert.equal(d20Test(d,'skill',key,()=>10).rolls.length,1)
  }
  const tired=setup({exhaustion:1})
  assert.deepEqual(tired.press(delver,'notice').roll(4,17).rolls,[4])
})

test('Trap and adjacent spell saves gain advantage once and stack with a targeted shield bonus only on Dex',()=>{
  const {d,press}=setup()
  for(const id of [delver,slayer])for(let i=0;i<6;i++){
    const ui=press(id,'save',{stat:String(i),single:true})
    assert.equal(ui.check.key,i)
    assert.equal(ui.roll(4,16).total,16+d.saves[i]+(i===1?2:0))
    assert.equal(!!ui.check.after14,i===1)
    assert.deepEqual(d20Test(d,'saveRoll',i,()=>12).rolls,[12])
  }
  const near=press(shield,'save',{nearSpell:true,single:true})
  assert.equal(near.roll(3,15).total,15+d.saves[1]+2)
  d.effects.circle=true
  assert.deepEqual(press(shield,'save',{magic:true}).roll(2,7).rolls,[2,7])
  assert.deepEqual(press(slayer,'save',{stat:'3'}).roll(2,7,17).rolls,[2,7])
  const tired=setup({exhaustion:3})
  assert.deepEqual(tired.press(slayer,'save',{stat:'2'}).roll(3,16).rolls,[3])
})

test('Shield bonuses and active checks are unavailable without gear or actions, passive saves keep auto-failure',()=>{
  for(const extra of [{shield:'off'},{conditions:['paralyzed']}]){
    const {d,menu,press}=setup(extra)
    assert.doesNotMatch(menu(shield),/:save|:block/)
    assert.doesNotMatch(menu(delver),/name="single"/)
    assert.equal(press(shield,'save',{single:true}).roll,undefined)
    assert.equal(press(shield,'block',{damage:9,outcome:'block'}).html,undefined)
    const trap=press(delver,'save',{stat:'1',single:true})
    assert.equal(trap.check.after14,undefined)
    if(d.canAct)assert.equal(trap.roll(3,14).total,14+d.saves[1])
    else{
      assert.equal(trap.roll().autoFail,true)
      assert.equal(press(delver,'notice').roll,undefined)
      assert.doesNotMatch(menu(delver),/:notice/)
    }
  }
})

test('Defense forms reject invalid values, stale or disabled controls, missing feats and other editions',()=>{
  const {h,d,press,menu}=setup()
  for(const stat of ['',undefined,'-1','6','1.5',' 0'])assert.equal(press(delver,'save',{stat}).roll,undefined)
  for(const damage of [0,1.5,NaN,10000])assert.ok(press(shield,'block',{damage,outcome:'block'}).error.textContent)
  assert.equal(press(shield,'block',{damage:9,outcome:'unknown'}).html,undefined)
  for(const overrides of [{disabled:true},{isConnected:false},{form:null}]){
    assert.equal(press(slayer,'save',{stat:'1'},overrides).roll,undefined)
  }
  d.feats=d.feats.filter(f=>f.id!==slayer)
  assert.equal(menu(slayer),'')
  assert.equal(press(slayer,'save',{stat:'1'}).roll,undefined)
  assert.deepEqual(press(shield,'save',{nearSpell:true}).roll(10,11).rolls,[10])
  h.system='dnd5e24'
  assert.equal(menu(shield),'')
  assert.equal(press(delver,'notice').roll,undefined)
})
