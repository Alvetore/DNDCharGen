import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {strike14,strikeOptions14,smiteButton14,criticalDice14} from '../dnd-14-strike.js'
import {damageRoll,faceRoller} from '../dnd-dice.js'
import {extraDamage} from '../dnd-session.js'

const levels=(id,n)=>Array(n).fill(id)
function hero(path,extra={}){
  return {...create14(),level:path.length,path,shield:'off',
    bag:{rapier:1,dagger:1,longsword:1,longbow:1,net:1,blowgun:1,shield:1},...extra}
}
const blade=()=>hero([...levels('paladin',2),...levels('rogue',3)])
const form=(slot,special=false,critical=false)=>({form:{elements:{slot:{value:slot},special:{checked:special},critical:{checked:critical}}}})
function getKey(html,action){
  const key=[...html.matchAll(/data-action="strike14"[^>]+data-value="([^"]+)"/g)].map(m=>m[1]).find(k=>k.startsWith(action+'|'))
  assert.ok(key,'Missing '+action+' in '+html.slice(0,320))
  return key
}
function controls(h){
  const d=calculate14(h)
  const ui={
    d,dialogs:[],rolls:[],messages:[],weaponRolls:[],
    index:id=>d.attacks.findIndex(a=>a.item?.id===id),
    actions:(id,crit=false)=>strikeOptions14(h,d,ui.index(id),crit),
    click(html,action,target){ui.invoke(getKey(html,action),target)},
    invoke(key,target={}){
      return strike14(h,d,key,target,{
        askDice(label,groups,finish){ui.rolls.push({label,groups,finish})},
        show(title,html){ui.dialogs.push({title,html})},
        done(msg){ui.messages.push(msg)},
        damage(...args){ui.weaponRolls.push(args)}
      })
    },
    finish(value){
      const {groups,finish}=ui.rolls.at(-1)
      const faces=Array.isArray(value)?value:Array(groups[0].count).fill(value)
      finish(faceRoller(groups,[faces]))
    },
    get html(){return ui.dialogs.at(-1).html}
  }
  return ui
}

test('weapon damage options distinguish thrown, finesse, ranged, net, unarmed and blocked attacks',()=>{
  const h=blade()
  const ui=controls(h)
  assert.match(ui.actions('rapier'),/Божественная кара/)
  assert.match(ui.actions('rapier'),/Скрытая атака · 2к6/)
  assert.match(ui.actions('rapier'),/раз за ход/)
  assert.match(ui.actions('dagger',true),/Скрытая атака · 4к6/)
  assert.doesNotMatch(ui.actions('longsword'),/Скрытая атака/)
  assert.doesNotMatch(ui.actions('longbow'),/Божественная кара/)
  assert.match(ui.actions('longbow'),/Скрытая атака/)
  assert.equal(ui.actions('net'),'')
  assert.equal(strikeOptions14(h,ui.d,ui.d.attacks.findIndex(a=>!a.item),false),'')
  assert.equal(strikeOptions14(h,ui.d,-1,false),'')
  const thrown=ui.d.attacks.findIndex(a=>a.item?.id==='dagger'&&a.thrown)
  const options=strikeOptions14(h,ui.d,thrown,false)
  assert.doesNotMatch(options,/Божественная кара/)
  assert.match(options,/Скрытая атака/)
  h.shield='on'
  assert.equal(controls(h).actions('longbow'),'')
  const novice=hero(['paladin','wizard'])
  assert.equal(smiteButton14(novice,calculate14(novice)),'')
  assert.equal(controls(novice).actions('rapier'),'')
})

test('improved smite is automatic from paladin 11 for melee weapons only',()=>{
  for(const n of [10,11]){
    const h=hero(levels('paladin',n)),d=calculate14(h)
    for(const a of d.attacks){
      const improved=n>=11&&a.item&&!a.item.ranged
      assert.deepEqual(extraDamage(d,a),improved?[['Улучшенная божественная кара · излучение',8,1]]:[],a.name)
      assert.deepEqual(extraDamage({...d,classic:false},a),[])
    }
    assert.deepEqual(h.spent,{})
    if(n===11){
      const thrown=d.attacks.findIndex(a=>a.thrown&&a.item.id==='dagger')
      assert.equal(strikeOptions14(h,d,thrown,false),'')
      assert.equal(extraDamage(d,d.attacks[thrown])[0][1],8)
    }
  }
})

test('critical-only dice stack and follow weapon grip, not the number of dice in a weapon',()=>{
  for(const [level,n] of [[8,0],[9,1],[12,1],[13,2],[16,2],[17,3]]){
    const h=hero(levels('barbarian',level),{race:7,bag:{greatsword:1,longsword:1,dagger:1,longbow:1}})
    const d=calculate14(h)
    const sword=d.attacks.find(a=>a.item?.id==='greatsword')
    assert.equal(damageRoll(sword.damage).count,2)
    assert.deepEqual(criticalDice14(d,sword,6),[...n?[['Жестокий критический удар',6,1,n]]:[],['Свирепые атаки',6,1]])
    const longswords=d.attacks.filter(a=>a.item?.id==='longsword')
    assert.deepEqual(longswords.map(a=>criticalDice14(d,a,damageRoll(a.damage).sides)[0][1]),[8,10])
    for(const a of d.attacks.filter(a=>a.thrown||a.item?.ranged||!a.item))assert.deepEqual(criticalDice14(d,a,6),[])
  }
})

test('critical sneak attack can be followed by radiant damage and a separate weapon roll on a single hit',()=>{
  const h=blade(),ui=controls(h)
  ui.click(ui.actions('rapier',true),'sneak')
  assert.deepEqual(ui.rolls[0].groups,[{count:4,sides:6}])
  ui.finish([1,2,3,4])
  assert.match(ui.html,/4к6 · 1 \+ 2 \+ 3 \+ 4/)
  assert.match(ui.html,/<b>10<\/b>/)
  assert.doesNotMatch(ui.html,/data-value="sneak\|/)
  assert.deepEqual(h.spent,{})
  ui.click(ui.html,'smite')
  assert.match(ui.html,/Критическое попадание/)
  assert.doesNotMatch(ui.html,/name="critical"/)
  ui.click(ui.html,'spend',form('slot1',true))
  assert.deepEqual(ui.rolls[1].groups,[{count:6,sides:8}])
  assert.deepEqual(h.spent,{})
  ui.finish(4)
  assert.deepEqual(h.spent,{slot1:1})
  assert.match(ui.html,/10 \+ 24 = <b>34<\/b>/)
  assert.doesNotMatch(ui.html,/data-value="(sneak|smite)\|/)
  ui.click(ui.html,'weapon')
  assert.deepEqual(ui.weaponRolls,[[ui.index('rapier'),true,34]])
  assert.equal(ui.messages.length,1)
})

test('2014 Divine Smite uses any available slot, caps at five dice plus one against undead or fiends, and doubles only dice',()=>{
  const path=[...levels('paladin',2),...levels('wizard',18)]
  for(const [level,base] of [[1,2],[2,3],[3,4],[4,5],[5,5],[9,5]]){
    for(const special of [false,true])for(const crit of [false,true]){
      const h=hero(path,{focus:{id:'bless',checks:[]}})
      const ui=controls(h)
      ui.click(smiteButton14(h,ui.d),'smite')
      assert.match(ui.html,/name="critical"/)
      assert.match(ui.html,/name="special"/)
      const key='slot'+level
      ui.click(ui.html,'spend',form(key,special,crit))
      const count=(base+Number(special))*(crit?2:1)
      assert.deepEqual(ui.rolls[0].groups,[{sides:8,count}])
      ui.finish(8)
      assert.ok(ui.html.includes('<b>'+count*8+'</b>'))
      assert.match(ui.html,/Излучение/)
      assert.doesNotMatch(ui.html,/Бросить урон оружия/)
      assert.deepEqual(h.focus,{id:'bless',checks:[]})
      assert.deepEqual(h.spent,{[key]:1})
    }
  }
  // Improved Divine Smite belongs to the weapon roll, not the spent slot.
  const paladin=controls(hero(levels('paladin',11)))
  paladin.click(paladin.actions('longsword'),'smite')
  paladin.click(paladin.html,'spend',form('slot1'))
  assert.deepEqual(paladin.rolls[0].groups,[{sides:8,count:2}])
})

test('Pact slots work in either order with sneak attack and recover on a short rest',()=>{
  const h=hero(['paladin','paladin','rogue',...levels('warlock',5)],{spent:{slot1:2}})
  const ui=controls(h)
  ui.click(ui.actions('rapier'),'smite')
  assert.match(ui.html,/value="pact"/)
  assert.doesNotMatch(ui.html,/value="slot1"/)
  ui.click(ui.html,'spend',form('pact'))
  assert.deepEqual(ui.rolls[0].groups,[{sides:8,count:4}])
  ui.finish(3)
  assert.deepEqual(h.spent,{slot1:2,pact:1})
  assert.doesNotMatch(ui.html,/data-value="smite\|/)
  ui.click(ui.html,'sneak')
  ui.finish(2)
  assert.match(ui.html,/12 \+ 2 = <b>14<\/b>/)
  ui.click(ui.html,'weapon')
  assert.deepEqual(ui.weaponRolls,[[ui.index('rapier'),false,14]])
  const loaded=read14(JSON.parse(JSON.stringify(h)))
  rest14(loaded,calculate14(loaded),false)
  assert.equal(loaded.spent.pact,undefined)
  assert.equal(loaded.spent.slot1,2)
})

test('a cancelled or stale prompt cannot consume a slot and invalid requests never roll',()=>{
  const h=blade(),ui=controls(h)
  ui.click(ui.actions('rapier'),'smite')
  const menu=ui.html
  for(const slot of ['slot2','pact','hit10','__proto__'])ui.click(menu,'spend',form(slot))
  ui.click(menu,'spend')
  ui.invoke('spend|'+ui.index('longbow')+'|0|0',form('slot1'))
  ui.invoke('sneak|'+ui.index('longsword')+'|0|0')
  ui.invoke('spend|manual|1|0',form('slot1'))
  ui.invoke('sneak|999|1|0')
  assert.equal(ui.rolls.length,0)
  ui.click(menu,'spend',form('slot1'))
  assert.deepEqual(h.spent,{})
  assert.equal(ui.messages.length,0)
  ui.click(menu,'spend',form('slot1'))
  ui.finish(9)
  assert.deepEqual(h.spent,{})
  h.conditions.push('unconscious')
  ui.finish(4)
  assert.deepEqual(h.spent,{})
  assert.equal(ui.actions('rapier'),'')
  assert.match(smiteButton14(h,ui.d),/disabled/)
  h.conditions=[]
  ui.click(menu,'spend',form('slot1'))
  const {groups,finish}=ui.rolls.at(-1)
  const next=faceRoller(groups,[[5,6]])
  finish(next)
  finish(next)
  assert.deepEqual(h.spent,{slot1:1})
  const stale=ui.rolls[0]
  stale.finish(faceRoller(stale.groups,[[1,2]]))
  assert.deepEqual(h.spent,{slot1:1})
  assert.equal(ui.messages.length,1)
  h.spent.slot1=2
  const spent=controls(h)
  assert.match(smiteButton14(h,spent.d),/disabled/)
  assert.doesNotMatch(spent.actions('rapier'),/Божественная кара/)
  assert.match(spent.actions('rapier'),/Скрытая атака/)
  h.damage=spent.d.hp
  assert.equal(spent.actions('rapier'),'')
})

test('fixed weapon damage never offers an unusable follow-up damage roll',()=>{
  const h=hero(levels('rogue',20)),ui=controls(h)
  ui.click(ui.actions('blowgun',true),'sneak')
  assert.deepEqual(ui.rolls[0].groups,[{sides:6,count:20}])
  ui.finish(6)
  assert.match(ui.html,/<b>120<\/b>/)
  assert.doesNotMatch(ui.html,/Бросить урон оружия/)
  assert.deepEqual(h.spent,{})
})

test('2014 Hunter’s Mark is optional on weapon attacks, while Hex also applies to spell hits',()=>{
  const h=hero(levels('ranger',20),{focus:{id:'hunters-mark',checks:[]}})
  const ui=controls(h)
  assert.match(ui.actions('longbow',true),/Метка охотника · 2к6/)
  assert.match(ui.actions('blowgun'),/Метка охотника · 1к6/)
  assert.equal(ui.actions('net'),'')
  assert.equal(strikeOptions14(h,ui.d,'spell',true),'')
  assert.deepEqual(extraDamage(ui.d,ui.d.attacks[ui.index('longbow')]),[])
  ui.click(ui.actions('longbow',true),'marked')
  assert.deepEqual(ui.weaponRolls,[[ui.index('longbow'),true,0,['Метка охотника',6,1]]])
  h.focus={id:'hex',checks:[]}
  assert.match(ui.actions('longbow'),/Сглаз/)
  const spell=strikeOptions14(h,ui.d,'spell',true)
  assert.match(spell,/Сглаз · некротический урон · 2к6/)
  ui.click(spell,'marked')
  assert.deepEqual(ui.weaponRolls.at(-1),['spell',true,0,['Сглаз · некротический урон',6,1]])
  h.focus=null
  ui.click(spell,'marked')
  assert.equal(ui.weaponRolls.length,2)
  assert.deepEqual(h.spent,{})
})

test('a marked target can be selected after smite and sneak damage without losing the subtotal',()=>{
  const h=blade()
  h.focus={id:'hex',checks:[]}
  const ui=controls(h)
  ui.click(ui.actions('rapier'),'smite')
  ui.click(ui.html,'spend',form('slot1'))
  ui.finish(4)
  ui.click(ui.html,'sneak')
  ui.finish(3)
  ui.click(ui.html,'marked')
  assert.deepEqual(ui.weaponRolls,[[ui.index('rapier'),false,14,['Сглаз · некротический урон',6,1]]])
  assert.deepEqual(h.spent,{slot1:1})
})
