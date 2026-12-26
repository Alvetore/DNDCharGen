import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {criticalDice14,maneuver14,strike14,strikeOptions14} from '../dnd-14-strike.js'
import {maneuvers14} from '../dnd-14-career.js'
import {damageRoll,faceRoller} from '../dnd-dice.js'
import {weaponFollow14} from '../dnd-14-weapon-rolls.js'

const style={style_fighter:'Сражение большим оружием'}
const fighter=(extra={})=>read14({...create14(),level:4,path:Array(4).fill('fighter'),shield:'off',
  bag:{greatsword:1,longsword:1,rapier:1,dagger:1,longbow:1,net:1},advances:{4:{feat:'savage-attacker'}},...extra})
const attack=(d,item)=>d.attacks.find(a=>a.item?.id===item)

// Use the same result/face fields and delayed dice callback as the sheet.
function dialog(d,a,critical,prior,faces,raw,extras=true,h){
  const number={},values={},caption={}
  const result={querySelector:key=>key==='b'?number:values,insertAdjacentHTML(){}}
  const reroll={querySelector:()=>caption,setAttribute(){}}
  const panel={isConnected:true,checked:[],contains:b=>panel.innerHTML.includes('data-weapon="'+b.dataset.weapon+'"'),
    querySelectorAll:()=>panel.checked.map(value=>({value:String(value)}))}
  const modal={open:true,querySelector:key=>key==='.diceResult'?result:key==='[data-weapon-roll]'?panel:reroll}
  const ui={panel,modal,caption,requests:[],
    get html(){return panel.innerHTML},
    get amount(){return Number(number.textContent)},
    get dice(){return values.textContent},
    get last(){return ui.requests.at(-1)},
    click(weapon,selected=[]){
      panel.checked=selected
      panel.onclick({target:{closest:()=>({dataset:{weapon}})}})
    },
    finish(...numbers){ui.last.finish(faceRoller(ui.last.groups,[numbers]))}
  }
  const follow=weaponFollow14(d,a,critical,prior,{modal,h,render:()=>{ui.refreshed=true},askDice:(label,groups,finish)=>ui.requests.push({label,groups,finish})})
  assert.ok(follow)
  follow(faces,extras?Math.max(0,raw):raw,raw)
  return ui
}

test('only PHB 2014 melee weapon damage dice qualify, including natural weapons and excluding thrown attacks',()=>{
  const d=calculate14(fighter()),a=attack(d,'dagger')
  const eligible=(d,a)=>!!weaponFollow14(d,a,false,0,{})
  assert.ok(eligible(d,a))
  assert.ok(eligible(d,{natural:true,damage:'2к8+4'}))
  const thrown=d.attacks.find(a=>a.thrown&&a.item.id==='dagger')
  assert.ok(thrown)
  for(const other of [thrown,attack(d,'longbow'),attack(d,'net'),d.attacks.at(-1),{damage:'1к6+2'},
    {...a,blocked:true},{...a,spell:true},{...a,damage:'1'},{natural:true,ranged:true,damage:'1к6+3'}])
    assert.equal(eligible(d,other),false)
  assert.equal(eligible({...d,classic:false},a),false)
  assert.equal(eligible(calculate14(fighter({advances:{}})),a),false)
})

test('Savage Attacker compares whole pools and accepts either result even if the other is better',()=>{
  const d=calculate14(fighter()),a=attack(d,'greatsword')
  for(const [choice,amount,dice] of [['0',10,'1 + 6'],['1',11,'5 + 3']]){
    const ui=dialog(d,a,false,0,[1,6],10)
    assert.equal(ui.caption.textContent,'Бросить всё заново')
    assert.match(ui.html,/Раз за ход/)
    ui.click('savage')
    assert.deepEqual(ui.last.groups,[{count:2,sides:6}])
    ui.finish(5,3)
    assert.match(ui.html,/Первый · 1 \+ 6 → <b>10<\/b>/)
    assert.match(ui.html,/Второй · 5 \+ 3 → <b>11<\/b>/)
    ui.click(choice)
    assert.equal(ui.amount,amount)
    assert.equal(ui.dice,dice)
    assert.doesNotMatch(ui.html,/data-weapon=/)
    ui.click('savage')
    assert.equal(ui.requests.length,1)
  }
})

test('Savage Attacker spends its use on a valid second roll, not on opening or choosing a set',()=>{
  const h=fighter(),d=calculate14(h),a=attack(d,'greatsword')
  const ui=dialog(d,a,false,0,[4,6],13,true,h)
  ui.click('savage')
  assert.equal(h.spent.savageAttacker,undefined)
  ui.finish(1,1)
  assert.equal(h.spent.savageAttacker,1)
  assert.equal(ui.refreshed,true)
  ui.click('0')
  assert.equal(ui.amount,13)
  assert.equal(weaponFollow14(d,a,false,0,{h}),undefined)
  const withStyle=calculate14({...h,choices:style})
  const second=dialog(withStyle,a,false,0,[1,5],9,true,h)
  assert.match(second.html,/Сражение большим оружием/)
  assert.doesNotMatch(second.html,/Дикий атакующий/)
})

test('the critical weapon pool doubles once, retaining the already rolled half-orc and barbarian bonuses',()=>{
  const d=calculate14(fighter({race:7,level:17,path:Array(17).fill('barbarian')}))
  const a=attack(d,'greatsword')
  assert.deepEqual(criticalDice14(d,a,6),[['Жестокий критический удар',6,1,3],['Свирепые атаки',6,1]])
  const extras=5+4+3+2,modifier=damageRoll(a.damage).bonus
  const ui=dialog(d,a,true,0,[1,2,3,4],10+modifier+extras)
  ui.click('savage')
  assert.deepEqual(ui.last.groups,[{count:4,sides:6}])
  ui.finish(6,5,4,3)
  ui.click('1')
  assert.equal(ui.amount,18+modifier+extras)
  assert.equal(ui.requests.length,1)
})

test('a critical hit carries a maneuver, Sneak Attack, Divine Smite and optional mark through the weapon choice',()=>{
  const path=[...Array(4).fill('fighter'),'paladin','paladin','rogue']
  const h=fighter({path,level:path.length,subclasses:{fighter:1},choices:{maneuver0:'Угрожающая атака'},focus:{id:'hunters-mark',checks:[]}})
  const d=calculate14(h),a=attack(d,'rapier'),i=d.attacks.indexOf(a)
  let html=strikeOptions14(h,d,i,true,19),ui
  function use(prefix,faces=[]){
    const key=[...html.matchAll(/data-value="([^"]+)"/g)].map(m=>m[1]).find(k=>k.startsWith(prefix+'|'))
    assert.ok(key,prefix)
    const form={elements:{pool:{value:'superiority'},slot:{value:'slot1'},special:{checked:false}}}
    const action=/^(open|roll)\|/.test(key)?maneuver14:strike14
    action(h,d,key,{form},{
      done(){},show(label,content){html=content},
      askDice(label,groups,finish){finish(faceRoller(groups,[faces]))},
      damage(index,critical,prior,mark){
        assert.deepEqual([index,critical,prior,mark],[i,true,25,['Метка охотника',6,1]])
        ui=dialog(d,a,critical,prior,[2,3],5+damageRoll(a.damage).bonus+4+6)
      }
    })
  }
  use('open|'+maneuvers14.indexOf('Угрожающая атака'))
  use('roll',[2,3])
  use('sneak',[4,4])
  use('smite')
  use('spend',[3,3,3,3])
  use('marked')
  ui.click('savage')
  assert.deepEqual(ui.last.groups,[{count:2,sides:8}])
  ui.finish(6,7)
  ui.click('1')
  assert.equal(ui.amount,13+damageRoll(a.damage).bonus+10)
  assert.ok(ui.html.includes('25 + '+ui.amount+' = <b>'+(25+ui.amount)+'</b>'))
  assert.deepEqual(h.spent,{superiority:1,slot1:1})
})

test('Great Weapon Fighting requires a two-handed grip and replaces each selected 1 or 2 only once',()=>{
  const d=calculate14(fighter({choices:style,advances:{}}))
  const [one,two]=d.attacks.filter(a=>a.item?.id==='longsword')
  assert.equal(weaponFollow14(d,one,false,0,{}),undefined)
  assert.equal(weaponFollow14(d,attack(d,'longbow'),false,0,{}),undefined)
  const grip=dialog(d,two,false,0,[2],5)
  grip.click('style',[0])
  assert.deepEqual(grip.last.groups,[{count:1,sides:10}])
  grip.finish(1)
  assert.equal(grip.amount,4)
  assert.equal(grip.panel.hidden,true)
  const ui=dialog(d,attack(d,'greatsword'),true,6,[2,6,1,1],13)
  ui.click('style',[1])
  assert.equal(ui.requests.length,0)
  ui.click('style',[0,0,1,3])
  assert.deepEqual(ui.last.groups,[{count:2,sides:6}])
  ui.finish(1,2)
  assert.equal(ui.dice,'1 + 6 + 1 + 2')
  assert.doesNotMatch(ui.html,/Кость [124]/)
  ui.click('style',[0,2,3])
  assert.deepEqual(ui.last.groups,[{count:1,sides:6}])
  ui.finish(5)
  assert.equal(ui.dice,'1 + 6 + 5 + 2')
  assert.match(ui.html,/6 \+ 17 = <b>23<\/b>/)
  assert.doesNotMatch(ui.html,/data-weapon=/)
})

test('Great Weapon Fighting works independently on each Savage Attacker pool',()=>{
  const d=calculate14(fighter({choices:style})),a=attack(d,'greatsword')
  const ui=dialog(d,a,false,0,[1,2],6)
  ui.click('style',[0,1])
  ui.finish(1,5)
  ui.click('savage')
  ui.finish(1,4)
  ui.click('style',[0])
  ui.finish(6)
  assert.match(ui.html,/Первый · 1 \+ 5 → <b>9<\/b>/)
  assert.match(ui.html,/Второй · 6 \+ 4 → <b>13<\/b>/)
  ui.click('1')
  assert.equal(ui.dice,'6 + 4')
  assert.equal(ui.amount,13)
})

test('a negative weapon bonus without extra dice is retained across both features and applied once to the whole hit',()=>{
  const d=calculate14(fighter({choices:style,mode:'manual',scores:[4,8,14,10,10,10],bag:{greataxe:1}}))
  const a=attack(d,'greataxe'),bonus=damageRoll(a.damage).bonus
  assert.equal(bonus,-3)
  for(const prior of [0,1,7]){
    const ui=dialog(d,a,false,prior,[2],2+bonus,false)
    assert.equal(ui.amount,0)
    ui.click('style',[0])
    ui.finish(1)
    assert.equal(ui.amount,0)
    if(prior===7)assert.match(ui.html,/7 − 2 = <b>5<\/b>/)
    if(prior===1)assert.match(ui.html,/1 − 2 = −1 → <b>0<\/b>/)
    ui.click('savage')
    ui.finish(2)
    assert.ok(ui.html.includes('Первый · 1 → <b>'+Math.max(0,prior-2)+'</b>'))
    assert.ok(ui.html.includes('Второй · 2 → <b>'+Math.max(0,prior-1)+'</b>'))
    assert.match(ui.html,/Сражение большим оружием · второй бросок/)
    ui.click('style',[0])
    ui.finish(11)
    ui.click('1')
    assert.equal(ui.amount,8)
    assert.ok(ui.html.includes('Итог попадания · '+(prior+8)+'.'))
  }
})

test('a critical hit can keep the first style result with prior damage and unchanged additional dice',()=>{
  const d=calculate14(fighter({choices:style})),a=attack(d,'greatsword')
  const fixed=damageRoll(a.damage).bonus+6+4,prior=18
  const ui=dialog(d,a,true,prior,[2,6,6,1],15+fixed)
  ui.click('style',[0,3])
  ui.finish(5,5)
  ui.click('savage')
  ui.finish(1,2,1,2)
  ui.click('style',[0,1,2,3])
  ui.finish(2,1,3,3)
  assert.doesNotMatch(ui.html,/data-weapon="style"/)
  ui.click('0')
  assert.equal(ui.dice,'5 + 6 + 6 + 5')
  assert.equal(ui.amount,22+fixed)
  assert.ok(ui.html.includes('Итог попадания · '+(prior+22+fixed)+'.'))
  assert.deepEqual(ui.requests.map(r=>r.groups[0].count),[2,4,4])
})

test('negative raw damage, cancelled or stale prompts and repeated callbacks do not create bonus damage',()=>{
  const d=calculate14(fighter()),a=attack(d,'rapier')
  const ui=dialog(d,a,false,0,[1],-2)
  assert.equal(ui.amount,0)
  ui.click('savage')
  const cancelled=ui.last
  ui.click('savage')
  cancelled.finish(()=>assert.fail('stale callback'))
  ui.finish(9)
  assert.doesNotMatch(ui.html,/Первый ·/)
  ui.click('savage')
  ui.finish(8)
  ui.last.finish(()=>assert.fail('duplicate callback'))
  ui.click('1')
  assert.equal(ui.amount,5)
  const closed=dialog(d,a,false,0,[4],7)
  closed.click('savage')
  closed.panel.isConnected=false
  closed.last.finish(()=>assert.fail('detached result'))
  assert.equal(closed.amount,7)
})
