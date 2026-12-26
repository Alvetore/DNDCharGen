import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,calculate14,read14,rest14} from '../dnd-14.js'
import {advance14} from '../dnd-14-effects.js'
import {importFile,toLss} from '../lss.js'
import {d20Test} from '../rules.js'
import {sheet} from '../dnd-14-views.js'
import {featAction14,featControls14,rollContext14,greatWeaponFollow14} from '../dnd-14-feat-actions.js'
import {strike14,strikeOptions14} from '../dnd-14-strike.js'

function setup(feats,extra={}){
  const h={...create14(),level:12,path:Array(12).fill('fighter'),mode:'manual',scores:[15,15,12,10,12,12],
    advances:Object.fromEntries(feats.map((feat,i)=>[[4,6,8,12][i],{feat}])),
    shield:'off',bag:{spear:1,'hand-crossbow':1,'heavy-crossbow':1,blowgun:1,rapier:1,shield:1},...extra}
  const d=calculate14(h)
  const index=id=>d.attacks.findIndex(a=>a.item?.id===id&&!a.mode&&!a.thrown)
  const menu=id=>featAction14(h,d,id,{}, {show:(title,html)=>html})
  function attack(id,key,{eligible=true,ac='',run=false,op='attack',target={},trigger='',distance=NaN,cover='none'}={}){
    const error={},ui={error}
    const elements={eligible:{checked:eligible},ac:{value:String(ac),valueAsNumber:Number(ac)},weapon:{value:String(key)},run:{checked:run},
      trigger:{value:trigger},distance:{valueAsNumber:distance},cover:{value:cover}}
    featAction14(h,d,id+':'+op,{form:{elements,querySelector:()=>error},...target},{
      rollTest(label,check,stats,note){
        Object.assign(ui,{label,check,stats,note})
        ui.roll=(...faces)=>d20Test(stats,check.kind,check.key,()=>faces.shift())
      }
    })
    return ui
  }
  return {h,d,index,menu,attack}
}
test('2014 sheet exposes each feat menu only when owned, with no printed controls or 2024 actions',()=>{
  const ids=['sentinel','skulker','mounted-combatant','mage-slayer','charger','shield-master','grappler','defensive-duelist','dungeon-delver','crossbow-expert','great-weapon-master','sharpshooter']
  for(const id of ids){
    const {h,d,menu}=setup([id],{shield:id==='shield-master'?'on':'off'})
    const html=sheet(h,d)
    assert.match(html,/Действия черт/)
    assert.equal(html.match(/data-action="feat14"/g)?.length,1)
    assert.ok(html.includes('data-value="'+id+'"'))
    assert.match(menu(id),/data-action="feat14"/)
    assert.doesNotMatch(sheet(h,d,true),/data-action="feat14"/)
    assert.equal(featControls14({...h,system:'dnd5e24'},d),'')
    assert.equal(menu('not-owned'),undefined)
  }
  const {h,d}=setup([])
  assert.equal(featControls14(h,d),'')
  assert.equal(rollContext14({...d,classic:false},{kind:'spellAttack'}).html,'')
})
test('Great Weapon Master triggers on a crit or a kill with a melee weapon, even if thrown',()=>{
  const id='great-weapon-master'
  const {h,d,menu,index,attack}=setup([id,'polearm-master'],{bag:{spear:1,glaive:1,longbow:1}})
  const thrown=d.attacks.findIndex(a=>a.thrown&&a.item.id==='spear')
  assert.match(greatWeaponFollow14(h,d,d.attacks[thrown],true),/master:crit/)
  assert.match(greatWeaponFollow14(h,d,d.attacks[index('spear')],false),/master:zero/)
  for(const a of [d.attacks.at(-1),d.attacks[index('longbow')],{spell:true},{natural:true,ranged:true}]){
    assert.equal(greatWeaponFollow14(h,d,a,true),'')
  }
  assert.match(menu(id+':crit'),/value="crit" selected/)
  assert.match(menu(id+':zero'),/value="zero" selected/)
  assert.doesNotMatch(menu(id),/метание|древко|Длинный лук/i)
  assert.equal(attack(id,thrown,{trigger:'zero'}).check,undefined)
  assert.equal(attack(id,index('spear'),{trigger:'crit',eligible:false}).check,undefined)
  assert.match(attack(id,index('spear')).error.textContent,/Выберите/)
  assert.ok(attack(id,index('spear'),{trigger:'zero'}).check)
  assert.ok(attack(id,d.attacks.findIndex(a=>a.item?.id==='glaive'&&a.mode&&!a.pole),{trigger:'crit'}).check)
})

test('Great Weapon Master spends once even on a miss, but closing a pending attack is free',()=>{
  const id='great-weapon-master'
  const {h,d,index,attack,menu}=setup([id])
  const key=index('spear'),options={trigger:'zero',ac:20}
  const hit=attack(id,key,options)
  assert.equal(h.spent.greatWeapon,undefined)
  const other=attack(id,key,options)
  assert.equal(hit.check.commit14(),true)
  assert.match(hit.check.after14(hit.roll(1)),/Промах/)
  assert.equal(other.check.commit14(),false)
  assert.equal(greatWeaponFollow14(h,d,d.attacks[key],true),'')
  assert.match(menu(id),/уже использована/)
  assert.equal(attack(id,key,options).check,undefined)
})

test('Both weapon limits persist in JSON and forge14 and reset on another turn, time advance or rest',()=>{
  const {h}=setup(['great-weapon-master','savage-attacker'])
  h.spent={greatWeapon:1,savageAttacker:1,harvest:1}
  for(const saved of [read14(JSON.parse(JSON.stringify(h))),importFile(JSON.stringify(toLss(h))).hero]){
    const d=calculate14(saved)
    assert.match(featControls14(saved,d),/Начался другой ход/)
    assert.equal(saved.spent.greatWeapon,1)
    assert.equal(saved.spent.savageAttacker,1)
    featAction14(saved,d,'turn',{}, {done:()=>{}})
    assert.deepEqual(saved.spent,{harvest:1})
    assert.doesNotMatch(featControls14(saved,d),/Начался другой ход/)
  }
  for(const reset of [x=>advance14(x,1),x=>rest14(x,calculate14(x),false),x=>rest14(x,calculate14(x),true)]){
    const saved=read14(h)
    reset(saved)
    assert.equal(saved.spent.greatWeapon,undefined)
    assert.equal(saved.spent.savageAttacker,undefined)
  }
})

test('Sharpshooter checks distance and full cover, ignoring partial cover even for thrown melee weapons',()=>{
  const id='sharpshooter'
  const {d,menu,attack,index}=setup([id])
  const spear=d.attacks.findIndex(a=>a.thrown&&a.item.id==='spear')
  assert.match(menu(id),/20\/60 фт/)
  assert.equal(d.attacks.filter(a=>a.thrown&&a.item.id==='spear').length,1)
  assert.equal(attack(id,index('spear'),{distance:5}).check,undefined)
  for(const distance of [-1,1.2,NaN,61])assert.ok(attack(id,spear,{distance}).error.textContent)
  assert.match(attack(id,spear,{distance:20,cover:'full'}).error.textContent,/полным укрытием/)
  for(const [cover,ac] of [['half',2],['three',5]]){
    const shot=attack(id,spear,{distance:60,cover,ac:10+d.attacks[spear].attack})
    assert.match(shot.note,/дальняя дистанция без помехи/)
    assert.ok(shot.note.includes('+'+ac))
    assert.match(shot.check.after14(shot.roll(10)),/Попадание/)
  }
  const strong=d.attacks.findIndex(a=>a.item?.id==='heavy-crossbow'&&a.mode)
  assert.match(attack(id,strong,{distance:100}).note,/обычная дистанция/)
  assert.ok(attack(id,strong,{distance:400}).check)
  assert.equal(attack(id,strong,{distance:401}).check,undefined)
})

test('Long range affects ordinary weapon attacks independently of hostile creatures within five feet',()=>{
  for(const feats of [[],['sharpshooter'],['crossbow-expert'],['crossbow-expert','sharpshooter']]){
    const {d,index}=setup(feats),key=index('hand-crossbow')
    const context=rollContext14(d,{kind:'attack',key,longRange14:true,nearby14:true})
    assert.equal(context.html.includes('data-context14="longRange14"'),!feats.includes('sharpshooter'))
    assert.equal(d20Test(context.stats,'attack',key,()=>12).notes.includes('Помеха'),feats.length!==2)
    assert.doesNotMatch(rollContext14(d,{kind:'attack',key:index('spear')}).html,/longRange14/)
  }
})

test('Charger allows melee, versatile and unarmed attacks but not thrown, blocked or bonus-action pole attacks',()=>{
  const {h,d,menu,attack,index}=setup(['charger','polearm-master'])
  assert.match(menu('charger'),/Толчок после Рывка/)
  assert.doesNotMatch(menu('charger'),/метание|древко|арбалет/i)
  for(const [i,a] of d.attacks.entries()){
    const valid=!a.thrown&&!a.item?.ranged&&!a.pole
    assert.equal(!!attack('charger',i).check,valid,a.name)
    if(valid)assert.equal(attack('charger',i).check.charge14,false)
  }
  const i=index('spear')
  assert.match(attack('charger',i,{eligible:false}).error.textContent,/Подтвердите/)
  for(const ac of [-1,1.1,100,NaN])assert.match(attack('charger',i,{ac}).error.textContent,/КЗ/)
  for(const target of [{disabled:true},{isConnected:false}])assert.equal(attack('charger',i,{target}).check,undefined)
  h.conditions.push('incapacitated')
  assert.equal(attack('charger',i).check,undefined)
})
test('Charger carries one flat +5 into critical damage, smites, marks, precision and fixed unarmed damage',()=>{
  const {h,d,attack,index}=setup(['charger'],{path:[...Array(10).fill('fighter'),'paladin','paladin'],
    subclasses:{fighter:1},choices:{maneuver0:'Точная атака'}})
  const i=index('spear'),hit=attack('charger',i,{run:true})
  const result=hit.roll(20)
  assert.equal(hit.check.charge14,true)
  assert.equal(result.total,20+d.attacks[i].attack)
  h.focus={id:'hex'}
  const html=strikeOptions14(h,d,i,result.critical,result.total,5)
  for(const op of ['weapon','smite','marked'])assert.ok(html.includes(op+'|'+i+'|1|5'))
  const damage=[]
  strike14(h,d,'weapon|'+i+'|1|5',{}, {damage:(...args)=>damage.push(args)})
  assert.deepEqual(damage,[[i,true,5]])
  const unarmed=d.attacks.findIndex(a=>!a.item)
  assert.ok(strikeOptions14(h,d,unarmed,false,14,5).includes('<b>'+(Number(d.attacks[unarmed].damage)+5)+'</b>'))
  const miss=strikeOptions14(h,d,i,false,12,5,true)
  assert.match(miss,/Точная атака/)
  assert.doesNotMatch(miss,/Бросить урон оружия|Божественная кара/)
})
test('Sentinel checks AC, Champion critical range and natural 1, and distinguishes its two reactions',()=>{
  const {attack,index}=setup(['sentinel','mage-slayer'])
  const i=index('rapier')
  const hit=attack('sentinel',i,{ac:99})
  assert.match(hit.check.after14(hit.roll(19)),/Скорость цели равна 0/)
  assert.doesNotMatch(hit.check.after14(hit.roll(18)),/Скорость/)
  const miss=attack('sentinel',i,{ac:1})
  assert.match(miss.check.after14(miss.roll(1)),/Промах/)
  const protect=attack('sentinel',i,{ac:12,op:'protect'})
  assert.doesNotMatch(protect.check.after14(protect.roll(20)),/Скорость/)
  assert.equal(attack('mage-slayer',i,{op:'protect'}).check,undefined)
  assert.ok(attack('mage-slayer',i).check)
  for(const id of ['sentinel','mage-slayer'])assert.equal(attack(id,index('hand-crossbow')).check,undefined)
})
test('Grappler and Mounted Combatant add single-roll advantage without bypassing restraint',()=>{
  const {d,attack,index}=setup(['grappler','mounted-combatant'])
  const i=index('rapier'),j=index('hand-crossbow')
  for(const id of ['grappler','mounted-combatant']){
    assert.equal(attack(id,i).roll(8,15).face,15)
    assert.equal(d20Test(d,'attack',i,()=>8).rolls.length,1)
  }
  assert.equal(attack('mounted-combatant',j).check,undefined)
  assert.equal(attack('grappler',j).roll(12,17).face,17)
  const pinned=setup(['grappler'],{martial:{pin:true}})
  assert.equal(pinned.attack('grappler',i).roll(9).rolls.length,1)
  assert.deepEqual(d.bonuses,[])
})
test('Skulker hidden attack covers thrown weapons and preserves position only on miss',()=>{
  const {d,attack,index}=setup(['skulker'])
  assert.equal(attack('skulker',index('spear')).check,undefined)
  const shot=attack('skulker',d.attacks.findIndex(a=>a.thrown),{ac:19})
  assert.match(shot.check.after14(shot.roll(2,3)),/не выдал/)
  assert.doesNotMatch(shot.check.after14(shot.roll(2,20)),/не выдал/)
  const close=rollContext14(shot.stats,{...shot.check,nearby14:true})
  assert.equal(d20Test(close.stats,'attack',shot.check.key,()=>3).rolls.length,1)
})
test('Crossbow Expert bypasses loading only for proficient crossbows and requires a free hand for the bonus shot',()=>{
  const id='crossbow-expert'
  const {d,menu,attack,index}=setup([id,'sharpshooter'])
  for(const weapon of ['light-crossbow','heavy-crossbow','hand-crossbow']){
    const i=index(weapon)
    assert.equal(d.attacks[i].shots,3)
    assert.equal(!!attack(id,i).check,weapon==='hand-crossbow')
  }
  assert.match(menu(id),/Меткий стрелок/)
  assert.equal(d.attacks[index('blowgun')].shots,1)
  const ordinary=setup([])
  assert.equal(ordinary.d.attacks[ordinary.index('light-crossbow')].shots,1)
  const wizard=setup([id],{path:Array(12).fill('wizard')})
  assert.equal(wizard.d.attacks[wizard.index('hand-crossbow')].shots,1)
  const shield=setup([id],{shield:'on'})
  assert.equal(shield.d.attacks[shield.index('hand-crossbow')].shots,0)
  assert.doesNotMatch(shield.menu(id),/crossbow-expert:attack/)
  assert.equal(shield.attack(id,shield.index('hand-crossbow')).check,undefined)
})
test('Adjacent opponent affects only ranged attacks, including spells, leaving unrelated disadvantage in place',()=>{
  const mage=feats=>setup(feats,{path:Array(12).fill('wizard'),advances:Object.fromEntries(feats.map((feat,i)=>[4+i*4,{feat}]))})
  const {d,index}=mage(['grappler','mounted-combatant'])
  const ray={kind:'spellAttack',key:0,cast14:{spell:{checks:'Дальнобойная атака заклинанием'}},nearby14:true}
  const melee={...ray,cast14:{spell:{checks:'Рукопашная атака заклинанием'}}}
  const close=rollContext14(d,ray)
  assert.match(close.html,/nearby14/)
  assert.doesNotMatch(close.html,/saddle14/)
  assert.deepEqual(d20Test(close.stats,'spellAttack',0,()=>9).rolls,[9,9])
  const saddle=rollContext14(d,{...melee,saddle14:true})
  assert.doesNotMatch(saddle.html,/nearby14/)
  assert.ok(d20Test(saddle.stats,'spellAttack',0,()=>9).notes.includes('Преимущество'))
  assert.doesNotMatch(rollContext14(d,{kind:'attack',key:index('rapier'),nearby14:true}).html,/nearby14/)
  const expert=mage(['crossbow-expert']).d
  const adjusted=rollContext14(expert,ray)
  assert.doesNotMatch(adjusted.html,/nearby14/)
  assert.equal(d20Test(adjusted.stats,'spellAttack',0,()=>9).rolls.length,1)
  expert.conditions.add('blinded')
  assert.ok(d20Test(rollContext14(expert,ray).stats,'spellAttack',0,()=>9).notes.includes('Помеха'))
})
test('Opportunity attacks and other reactions can combine with Grappler or Mounted Combatant, and feints cancel nearby disadvantage',()=>{
  const {d,index,attack}=setup(['grappler','sentinel','mounted-combatant','mage-slayer'])
  for(const feat14 of ['sentinel','mage-slayer']){
    const key=index('rapier')
    const {check,stats}=attack(feat14,key)
    for(const field of ['held14','saddle14']){
      const current=rollContext14(stats,{...check,feat14,[field]:true})
      assert.ok(d20Test(current.stats,'attack',key,()=>12).notes.includes('Преимущество'))
    }
  }
  const held=attack('grappler',index('rapier'))
  assert.doesNotMatch(rollContext14(held.stats,{...held.check,feat14:'grappler'}).html,/held14/)
  const key=index('hand-crossbow')
  const feint={...d,bonuses:[{kind:'custom',scope:'attack',mode:'adv',name:'Финт'}]}
  const close=rollContext14(feint,{kind:'attack',key,nearby14:true})
  assert.equal(d20Test(close.stats,'attack',key,()=>11).rolls.length,1)
  assert.deepEqual(d.bonuses,[])
})
test('Poison and exhaustion lower passive checks once, and poison immunity cancels that penalty',()=>{
  const base=setup(['skulker']).d.passive
  for(const exhaustion of [0,1,3]){
    const {d}=setup(['skulker'],{conditions:['poisoned'],exhaustion})
    assert.deepEqual(d.passive,base.map(n=>n-5))
  }
  const monk={path:Array(12).fill('monk')}
  assert.deepEqual(setup([],{...monk,conditions:['poisoned']}).d.passive,setup([],monk).d.passive)
})
