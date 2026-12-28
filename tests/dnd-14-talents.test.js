import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate14,create14,read14,change14,rest14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {feats14,races14} from '../dnd-14-origins.js'
import {talent14,talents14,hitDie14,songDie14,portentButtons14,portents14,usePortent14,bonusButtons14,initiative14} from '../dnd-14-talents.js'
import {d20Test,changeHitPoints} from '../rules.js'
import {damageAfter} from '../dnd-effects.js'
import {sheet} from '../dnd-14-views.js'
import {toLss,importFile} from '../lss.js'

function hero(id,level,sub,extra={}){
  const c=classes14.find(c=>c.id===id)
  const index=sub?c.sub.findIndex(s=>s.id===sub):0
  assert.ok(index>=0)
  return {...create14(),name:'Тест',level,path:Array(level).fill(id),subclasses:{[id]:index},...extra}
}
const feat=(id,extra={})=>hero('fighter',4,null,{advances:{4:{feat:id}},...extra})
function controls(...faces){
  const ui={
    askDice(label,groups,finish){ui.groups=groups;ui.finish=()=>finish(()=>faces.shift())},
    show(label,html){ui.html=html},done(message){ui.message=message}
  }
  return ui
}
function press(h,key,...faces){
  const ui=controls(...faces)
  const input={valueAsNumber:12,reportValidity:()=>true}
  talent14(h,calculate14(h),key,{form:{elements:{total:input}}},ui)
  ui.finish?.()
  return ui
}

test('Portent is recorded once, can be cancelled, and keeps distinct equal dice through LSS and short rests',()=>{
  let h=hero('wizard',14,'divination')
  const ui=controls(18,1,18)
  talent14(h,calculate14(h),'record',null,ui)
  assert.deepEqual(h.portent,[])
  assert.equal(ui.groups[0].count,3)
  ui.finish()
  ui.finish()
  press(h,'record',20,20,20)
  assert.deepEqual(h.portent,[18,1,18])
  const d=calculate14(h)
  assert.match(portentButtons14(h,d),/data-portent="2"/)
  assert.equal(usePortent14(h,d,1),1)
  assert.equal(usePortent14(h,d,1),undefined)
  h=importFile(JSON.stringify(toLss(h))).hero
  rest14(h,calculate14(h),false)
  assert.deepEqual(portents14(h,calculate14(h)),[18,18])
  assert.match(talents14(h,calculate14(h),true),/18 · 18/)
  press(h,'other:0')
  press(h,'other:0')
  assert.equal(h.spent.portent,3)
  assert.equal(portentButtons14(h,calculate14(h)),'')
  rest14(h,calculate14(h),true)
  assert.deepEqual(h.portent,[])
  assert.equal(h.spent.portent,undefined)
})

test('Portent replaces both d20s and suppresses halfling rerolls, retaining Bless and criticals',()=>{
  const h=hero('wizard',2,'divination',{race:races14.findIndex(r=>r.id==='halfling'),conditions:['prone']})
  press(h,'record',1,20)
  for(const face of [1,20]){
    const d=calculate14(h)
    d.effects.bless=true
    const dice=[]
    const next=Object.assign(sides=>{dice.push(sides);return 3},{portent14:usePortent14(h,d,0)})
    const check=d20Test(d,'attack',0,next)
    assert.deepEqual(dice,[4])
    assert.deepEqual(check.rolls,[face])
    assert.equal(check.total,face+d.attacks[0].attack+3)
    assert.equal(check.critical,face===20)
    assert.equal(check.miss,face===1)
  }
  assert.equal(portentButtons14(h,calculate14(h)),'')
  for(const data of [[20,0],['20',1],null,[1,2,3,4],[21],[-1],[1.5]])
    assert.deepEqual(read14({...h,portent:data}).portent,[])
  const mage=hero('wizard',13,'divination',{portent:[4,7]})
  change14(mage,calculate14(mage),'level',14)
  press(mage,'record',15)
  assert.deepEqual(mage.portent,[15,4,7])
  mage.conditions=['stunned']
  assert.equal(usePortent14(mage,calculate14(mage),0),undefined)
})

test('Third Eye ends at incapacitation or rest, the use returns only after rest',()=>{
  const h=hero('wizard',10,'divination')
  press(h,'eye:dark')
  assert.equal(calculate14(h).dark,60)
  change14(h,calculate14(h),'condition','stunned')
  assert.equal(calculate14(h).dark,0)
  change14(h,calculate14(h),'condition','stunned')
  press(h,'eye:dark')
  assert.equal(calculate14(h).dark,0)
  rest14(h,calculate14(h),false)
  press(h,'eye:read')
  assert.match(talents14(h,calculate14(h),true),/Чтение любых языков/)
})

test('Song of Rest scales on bard levels and applies to one Hit Die before completing a short rest',()=>{
  for(const [level,sides] of [[1,0],[2,6],[8,6],[9,8],[12,8],[13,10],[16,10],[17,12]])
    assert.equal(songDie14(calculate14(hero('bard',level))),sides)
  const h=hero('bard',9,'lore',{damage:30})
  h.path.push('fighter');h.level++
  const d=calculate14(h),ui=controls(3,6)
  hitDie14(h,d,'hit10',true,ui)
  assert.deepEqual(ui.groups.map(g=>g.sides),[10,8])
  assert.equal(h.damage,30)
  ui.finish()
  ui.finish()
  assert.equal(h.damage,30-9-d.mods[2])
  assert.equal(h.spent.hit10,1)
  assert.doesNotMatch(sheet(h,calculate14(h)),/data-action="song14"/)
  rest14(h,calculate14(h),false)
  assert.match(sheet(h,calculate14(h)),/data-action="song14"/)
  h.conditions.push('deafened')
  assert.doesNotMatch(sheet(h,calculate14(h)),/data-action="song14"/)
})

test('Cutting Words, Peerless Skill, Bend Luck and Dark One’s Own Luck validate the pool and modify the supplied total',()=>{
  const bard=hero('bard',14,'lore')
  const cut=press(bard,'cut:minus',7)
  assert.match(cut.html,/<b>5<\/b>/)
  cut.finish()
  assert.equal(bard.spent.inspire,1)
  assert.equal(bonusButtons14(bard,calculate14(bard),'attack',10),'')
  assert.match(press(bard,'bonus:inspire:skill:12',8).html,/<b>20<\/b>/)
  const sorc=hero('sorcerer',6,'wild')
  assert.match(press(sorc,'bend:plus',4).html,/<b>16<\/b>/)
  assert.equal(sorc.spent.sorcery,2)
  sorc.spent.sorcery=5
  assert.ok(!press(sorc,'bend:minus',1).finish)
  const fiend=hero('warlock',6,'fiend')
  assert.match(press(fiend,'bonus:darkLuck:saveRoll:9',4).html,/<b>13<\/b>/)
  assert.equal(fiend.spent.darkLuck,1)
  press(fiend,'blessing:apply')
  assert.equal(fiend.temp,6+calculate14(fiend).mods[5])
})

test('initiative restores only empty pools at class level 20 and shows the second thief turn',()=>{
  for(const [id,key,gain] of [['monk','ki',4],['bard','inspire',1]]){
    const h=hero(id,20),r=calculate14(h).resources.find(r=>r.key===key)
    h.spent[key]=r.max-1
    assert.deepEqual(initiative14(h,calculate14(h),12),[])
    h.spent[key]=r.max
    const d=calculate14(h)
    assert.equal(initiative14(h,d,12).length,1)
    assert.equal(h.spent[key],r.max-gain)
    assert.deepEqual(initiative14(h,d,12),[])
  }
  const thief=hero('rogue',17,'thief')
  assert.match(initiative14(thief,calculate14(thief),8)[0],/второй ход.*-2/)
})

test('Eldritch Master restores only pact slots, advances ten rounds and costs one use',()=>{
  const h=hero('warlock',20,'old',{spent:{pact:4,arcanum6:1},focus:{id:'hex',left:20,level:5,checks:[]}})
  press(h,'master')
  assert.deepEqual(h.spent,{arcanum6:1,eldritchMaster:1})
  assert.equal(h.focus.left,10)
  h.spent.pact=2
  press(h,'master')
  assert.equal(h.spent.pact,2)
})

test('subclass protections, monk purity and Danger Sense respect level and conditions',()=>{
  for(const [id,tag,type] of [['wizard','necromancy','Некротический'],['warlock','old','Психический']]){
    assert.equal(damageAfter(calculate14(hero(id,9,tag)),9,type),9)
    assert.equal(damageAfter(calculate14(hero(id,10,tag)),9,type),4)
  }
  for(const [id,tag,status] of [['monk','open','poisoned'],['warlock','archfey','charmed']]){
    const h=hero(id,10,tag),d=calculate14(h)
    change14(h,d,'condition',status)
    assert.deepEqual(h.conditions,[])
    if(id==='monk')assert.equal(damageAfter(d,15,'Яд'),0)
  }
  for(const status of ['blinded','deafened','incapacitated','']){
    const h=hero('barbarian',2,null,{conditions:status?[status]:[]})
    assert.equal(d20Test(calculate14(h),'saveRoll',1,()=>9).rolls.length,status?1:2)
  }
})

test('Relentless Endurance and Undying Sentinel prevent dropping to zero before concentration is lost',()=>{
  const h=hero('paladin',15,'ancients',{race:races14.findIndex(r=>r.id==='half-orc'),
    focus:{id:'bless',self:true,level:1,checks:[],left:9}})
  const d=calculate14(h)
  assert.match(sheet(h,d),/id="lastHit14"/)
  changeHitPoints(h,d,-1,false,'',null,'sentinel')
  assert.equal(h.spent.sentinel,undefined)
  for(const key of ['sentinel','endurance']){
    changeHitPoints(h,calculate14(h),-d.hp,false,'',null,key)
    assert.equal(h.damage,d.hp-1)
    assert.equal(h.spent[key],1)
    assert.equal(h.focus.id,'bless')
  }
  assert.equal(h.focus.checks.length,3)
  assert.doesNotMatch(sheet(h,calculate14(h)),/id="lastHit14"/)
  changeHitPoints(h,d,-1,false,'',null,'sentinel')
  assert.equal(h.damage,d.hp)
  assert.equal(h.focus,null)
  const p=hero('paladin',15,'ancients'),stats=calculate14(p)
  changeHitPoints(p,stats,-2*stats.hp,false,'',null,'sentinel')
  assert.ok(p.massiveDamage)
  assert.equal(p.spent.sentinel,undefined)
})

test('every PHB feat applies on a legal sheet and survives native and LSS round trips',()=>{
  let n=0
  for(const f of feats14.filter(f=>f.source==='PHB')){
    const h=feat(f.id,{mode:'manual',scores:Array(6).fill(14),subclasses:{fighter:2}})
    const d=calculate14(h)
    assert.equal(d.feats[0]?.id,f.id,f.name)
    assert.deepEqual(importFile(JSON.stringify(toLss(h))).hero,h,f.id)
    assert.equal(calculate14(read14(h)).feats[0].id,f.id)
    n++
  }
  assert.equal(n,42)
})

test('optional power attacks are distinct, preserve the normal hit and do not modify nets or thrown melee weapons',()=>{
  for(const [id,item] of [['sharpshooter','longbow'],['great-weapon-master','greatsword']]){
    const h=feat(id,{shield:'off',bag:{[item]:1,net:1,dagger:1}})
    const list=calculate14(h).attacks
    const [normal,power]=list.filter(a=>a.item?.id===item)
    assert.equal(power.attack,normal.attack-5)
    assert.equal(+power.damage.split('+')[1],+normal.damage.split('+')[1]+10)
    assert.equal(list.filter(a=>a.mode&&['net','dagger'].includes(a.item.id)).length,0)
    assert.match(sheet(h,calculate14(h)),/−5 \/ \+10/)
  }
  const pike=calculate14(feat('polearm-master',{bag:{spear:1,pike:1}}))
  assert.deepEqual(pike.attacks.filter(a=>a.mode).map(a=>a.item.id),['spear'])
})

test('Dual Wielder, Heavy Armor Master and Durable apply only under the PHB conditions',()=>{
  const h=feat('dual-wielder',{shield:'off',bag:{dagger:1},choices:{style_fighter:'Дуэлянт'}})
  const base=calculate14(h)
  h.choices.dual='on'
  const dual=calculate14(h)
  assert.equal(dual.ac,base.ac+1)
  assert.notEqual(dual.attacks[0].damage,base.attacks[0].damage)
  h.shield='on'
  assert.ok(!calculate14(h).effects.dual)
  const heavy=feat('heavy-armor-master')
  const armor=calculate14(heavy)
  assert.equal(damageAfter(armor,9,'Рубящий',null,'mundane'),6)
  assert.equal(damageAfter(armor,9,'Рубящий'),9)
  armor.wards.resist.push('Рубящий')
  assert.equal(damageAfter(armor,10,'Рубящий',null,'mundane'),3)
  heavy.armor='none'
  assert.equal(damageAfter(calculate14(heavy),9,'Рубящий',null,'mundane'),9)
  const durable=feat('durable',{damage:14,mode:'manual',scores:Array(6).fill(16)})
  const stats=calculate14(durable),ui=controls(1)
  hitDie14(durable,stats,'hit10',false,ui)
  ui.finish()
  assert.equal(durable.damage,14-2*stats.mods[2])
})
