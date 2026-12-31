import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP,calculateCP,skillBase,trainedStyles} from '../cp2020.js'
import {catalog,acquire,removeItem} from '../cp2020-market.js'
import {skills} from '../cp2020-data.js'
import {chipChange,speedChange,visualPlan} from '../cp2020-neural.js'
import {cpGuide,itemKey} from '../cp2020-book.js'
import {sheet,editor,action} from '../cp2020-views.js'
import {drivePlan} from '../cp2020-driving.js'
import {shotPlan} from '../cp2020-shooting.js'
import {meleePlan,meleeMethods} from '../cp2020-melee.js'
import {carePlan} from '../cp2020-care.js'
import {pharmacySkill} from '../cp2020-pharmacy.js'
import {trainingChange} from '../cp2020-training.js'
import {netPlan} from '../cp2020-net.js'

const get=(h,id,level=1)=>acquire(h,id,{free:true,level},()=>2)
function prepared(...ids){
  const h=createCP()
  for(const id of ['c-neural-processor','c-interface-plugs',...ids])get(h,id)
  return h
}
const load=h=>readCP(JSON.parse(JSON.stringify(h)))
const profile=h=>calculateCP(h).neural
function change(h,index,data={}){
  const before=structuredClone(h)
  const {inventory}=chipChange(h.inventory,profile(h),index,{mode:'on',days:0,topic:'',...data},catalog)
  assert.deepEqual(h,before)
  h.inventory=inventory
  assert.deepEqual(load(h),h)
  return calculateCP(h)
}
const skillChips=[...catalog.values()].filter(i=>i.chip?.skill)
const visualChips=[...catalog.values()].filter(i=>i.chip?.type==='visual')
const drive={type:'car',skill:'driving',difficulty:15}

test('CP2020 every priced skill chip maps to its own skill, rule, source and real check',()=>{
  assert.equal(skillChips.length,53)
  assert.equal(new Set(skillChips.map(i=>i.chip.skill)).size,53)
  assert.equal(skillChips.filter(i=>i.chip.type==='memory').length,18)
  for(const item of skillChips){
    const {skill,type}=item.chip
    const h=prepared()
    const before=calculateCP(h)
    const row=get(h,item.id,3)
    const days=type==='reflex'?6:0
    const topic=({martialArts:'savate',expert:'Древние машины',language:'Испанский',playInstrument:'Бас'})[skill]||''
    const d=change(h,2,{topic,days})
    assert.equal(row.loss,0)
    assert.equal(d.loss,before.loss)
    assert.deepEqual(d.budgets,before.budgets)
    assert.deepEqual(h.ranks,{})
    assert.equal(d.neural.running,1)
    if(skill==='martialArts')assert.equal(d.schools.savate,3)
    else assert.equal(skillBase(h,d,skill),before.current[skills[skill].stat]+3,item.id)
    const guide=cpGuide.book,card=guide.get(itemKey(item.id)),id='cp2020/skill/'+skill
    assert.ok(card.related.includes(id))
    assert.ok(guide.get(id).related.includes(card.key))
    assert.ok(card.related.includes('cp2020/rule/chipset'))
    assert.ok(!card.related.includes('cp2020/rule/surgery'))
    assert.match(sheet(h,d,true),/чип \+3 · свой \+0/)
  }
})

test('CP2020 chip purchase is inert, memory is immediate and the reminder is not a skill',()=>{
  const h=createCP()
  h.money=1500
  acquire(h,'c-chip-programming',{level:3})
  assert.equal(h.money,600)
  const before=structuredClone(h)
  assert.deepEqual(load(h),h)
  assert.throws(()=>change(h,0),/разъём/)
  assert.deepEqual(h,before)
  get(h,'c-chip-sockets')
  assert.throws(()=>change(h,0),/нейропроцессор/)
  get(h,'c-neural-processor')
  const d=change(h,0)
  assert.equal(d.neural.slots,10)
  assert.equal(d.ranks.programming,3)
  assert.equal(d.current.int+3,skillBase(h,d,'programming'))
  get(h,'c-chip-reminder',3)
  const next=change(h,3)
  assert.equal(next.neural.running,2)
  assert.deepEqual(next.ranks,{programming:3})
  removeItem(h,0,true)
  assert.equal(h.money,1500)
  assert.deepEqual(calculateCP(h).ranks,{})
  assert.deepEqual(load(h),h)
})

test('CP2020 APTR adapts in full two-day steps, overrides a higher rank and never spends or grants IP',()=>{
  const h=prepared('w-budgetarms-c13')
  h.ranks.handgun=5
  const initial=calculateCP(h)
  get(h,'c-chip-handgun',3)
  for(const [days,rank] of [5,5,1,1,2,2,3].entries()){
    const d=change(h,3,{days})
    assert.equal(d.ranks.handgun,rank)
    assert.equal(shotPlan(h,2).skill,8+rank)
    assert.equal(skillBase(h,d,'handgun'),8+rank)
    assert.equal(h.ranks.handgun,5)
    assert.deepEqual(d.budgets,initial.budgets)
    assert.deepEqual(h.training,{})
  }
  Object.assign(h,trainingChange(h,'handgun','award',50))
  Object.assign(h,trainingChange(h,'handgun','raise'))
  assert.equal(h.ranks.handgun,6)
  assert.equal(calculateCP(h).ranks.handgun,3)
  assert.deepEqual(calculateCP(h).budgets,initial.budgets)
  assert.equal(change(h,3,{mode:'off',days:6}).ranks.handgun,6)
  assert.equal(profile(h).used,1)
  assert.equal(change(h,3,{mode:'out',days:6}).neural.used,0)
  assert.equal(load(h).inventory[3].chip.days,6)
})

test('CP2020 chips respect slots, duplicates, temporary INT and restored hardware in inventory order',()=>{
  const h=prepared('c-chip-math','c-chip-physics','c-chip-math','c-chip-sockets')
  h.stats.int=2
  change(h,2)
  change(h,3)
  assert.throws(()=>change(h,4),/уже даёт/)
  get(h,'c-chip-history')
  assert.throws(()=>change(h,6),/предел ИНТ/)
  change(h,6,{mode:'off'})
  assert.equal(profile(h).used,3)
  assert.equal(profile(h).running,2)
  assert.throws(()=>trainingChange(h,'physics','raise'),/математика/i)
  h.wounds=9
  assert.equal(profile(h).int,1)
  assert.equal(profile(h).running,1)
  assert.match(profile(h).chips[1].reason,/ИНТ/)
  assert.equal(calculateCP(h).ranks.physics,undefined)
  h.wounds=0
  assert.equal(calculateCP(h).ranks.physics,1)
  removeItem(h,5)
  assert.equal(profile(h).slots,2)
  assert.match(profile(h).chips.at(-1).reason,/разъёма/)
  assert.throws(()=>change(h,4,{mode:'off'}),/разъёма/)
  removeItem(h,0)
  assert.deepEqual(calculateCP(load(h)).ranks,{})
  get(h,'c-neural-processor')
  assert.deepEqual(calculateCP(load(h)).ranks,{math:1,physics:1})
})

test('CP2020 a martial chip replaces only its selected school for techniques and damage',()=>{
  const h=prepared('c-chip-sockets')
  h.school='karate'
  h.ranks.martialArts=5
  h.extraStyles.judo=3
  const natural=trainedStyles(h)
  const punch=method=>meleePlan(h,{method,move:'punch',opponent:10})
  const bonus=punch('karate').dice.bonus
  for(const [i,topic] of ['karate','judo','boxing'].entries()){
    get(h,'c-chip-martial-arts',2)
    assert.throws(()=>change(h,i+3,{days:2}),/специализацию/)
    change(h,i+3,{days:4,topic})
    assert.equal(punch(topic).skillTotal,10)
    assert.equal(punch(topic).dice.bonus,bonus-3)
  }
  assert.deepEqual(trainedStyles(h),natural)
  const d=calculateCP(h)
  assert.deepEqual(d.schools,{karate:2,judo:2,boxing:2})
  assert.equal(skillBase(h,d,'martialArts'),10)
  assert.equal(punch('boxing').key,3)
  const paper=sheet(h,d,true)
  for(const label of ['Каратэ','Дзюдо','Бокс'])assert.equal(paper.split(label+' <small>').length,2)
  assert.match(paper,/чип \+2 · свой \+5/)
  assert.match(paper,/чип \+2 · свой \+3/)
  removeItem(h,5)
  assert.ok(!meleeMethods(h,'punch').has('boxing'))
  removeItem(h,4)
  removeItem(h,3)
  assert.equal(punch('karate').dice.bonus,bonus)
  assert.deepEqual(calculateCP(h).schools,natural)
})

test('CP2020 chips affect driving, first aid, pharmacy and synergies without changing prerequisites',()=>{
  const h=prepared('c-chip-sockets')
  h.ranks={chemistry:4,zoology:8,driving:7}
  assert.equal(skillBase(h,calculateCP(h),'survival'),8)
  for(const [i,name] of ['driving','first-aid','pharmaceuticals','zoology'].entries()){
    get(h,'c-chip-'+name,2)
    change(h,i+3,{days:name==='zoology'?0:4})
  }
  assert.equal(drivePlan(h,drive).skillTotal,10)
  assert.equal(skillBase(h,calculateCP(h),'survival'),7)
  assert.deepEqual(pharmacySkill(h),{tech:6,rank:2,base:8,reason:''})
  h.ranks.chemistry=3
  assert.match(pharmacySkill(h).reason,/химия/i)
  h.wounds=9
  assert.equal(carePlan(h,{kind:'firstAid',self:true}).base,8)
})

test('CP2020 printed chip topics are escaped, changes to play ranks do not affect the skill editor',()=>{
  const h=prepared('c-chip-expert')
  const d=change(h,2,{topic:'<img onerror="x">'})
  const view=sheet(h,d),paper=sheet(h,d,true),skillsPage=editor(h,d,{step:3})
  for(const html of [view,paper]){
    assert.match(html,/&lt;img onerror=&quot;x&quot;&gt;/)
    assert.doesNotMatch(html,/<img onerror/)
    assert.match(html,/чип \+1 · свой \+0/)
  }
  assert.match(skillsPage,/база 8 · чип \+1/)
  assert.match(skillsPage,/data-key="ranks.expert"[^>]*><option value="0" selected/)
  assert.doesNotMatch(paper,/data-action|<button|<select|<input/)
  assert.deepEqual(h.ranks,{})
})

test('CP2020 a compressed chip shares one socket, one INT point and one clock while practice stays per skill',()=>{
  const h=prepared('cb-chip-compression','cb-chip-neural-feedback','c-chip-handgun')
  get(h,'c-chip-rifle',2)
  const first={mode:'on',pack:1,days:1,hours:0,topic:''}
  change(h,4,first)
  const d=change(h,5,{...first,days:2})
  assert.deepEqual(d.ranks,{handgun:1,rifle:2})
  assert.deepEqual([d.neural.used,d.neural.running],[1,1])
  assert.equal(d.neural.packs.get(1).level,3)
  assert.equal(change(h,5,{...first,mode:'off'}).neural.running,0)
  assert.equal(h.inventory[4].chip.mode,'off')
  change(h,4,{...first,hours:23})
  assert.equal(h.inventory[5].chip.hours,23)
  assert.deepEqual(calculateCP(h).ranks,{handgun:1,rifle:1})
  assert.deepEqual(change(h,4,{...first,hours:24}).ranks,{})
  assert.equal(profile(h).running,0)
  assert.equal(profile(h).used,1)
  assert.ok(profile(h).chips.every(c=>c.reason.includes('исчерпан')))
  assert.match(sheet(h,calculateCP(h),true),/сжатие №1 · отработано 24 \/ 24 ч/)
  for(const i of [2,3]){
    const before=structuredClone(h)
    assert.throws(()=>removeItem(h,i,true),/освободите/)
    assert.deepEqual(h,before)
  }
  change(h,4,{days:2,mode:'out'})
  change(h,5,{days:4,mode:'out'})
  removeItem(h,3,true)
  removeItem(h,2,true)
  assert.deepEqual(load(h),h)
})

test('CP2020 compression rejects mixed types, duplicate skills, missing options and sums above three',()=>{
  const h=prepared('c-chip-sockets','cb-chip-compression','c-chip-handgun','c-chip-rifle','c-chip-math','c-chip-rifle')
  const pack={pack:8,days:2}
  change(h,4,pack)
  assert.throws(()=>change(h,5,{...pack,pack:4}),/Сжатие/)
  assert.throws(()=>change(h,5,{...pack,hours:0}),/режим/)
  assert.throws(()=>change(h,5,{hours:0}),/обратную связь/)
  assert.throws(()=>change(h,6,{pack:8}),/одного типа/)
  change(h,5,pack)
  assert.throws(()=>change(h,7,pack),/разные навыки/)
  get(h,'c-chip-driving',2)
  assert.throws(()=>change(h,8,pack),/до \+3/)
  get(h,'c-chip-driving')
  assert.equal(change(h,9,pack).neural.running,1)
  assert.deepEqual(calculateCP(h).ranks,{handgun:1,rifle:1,driving:1})
})

test('CP2020 a compressed chip cannot enable an unspecialized skill through another member',()=>{
  const h=prepared('cb-chip-compression','c-chip-expert','c-chip-math')
  const pack={mode:'out',pack:1}
  const before=structuredClone(h)
  assert.throws(()=>change(h,3,pack),/специализацию/)
  assert.deepEqual(h,before)
  change(h,3,{...pack,topic:'Робототехника'})
  change(h,4,pack)
  const d=change(h,4,{pack:1})
  assert.deepEqual(d.ranks,{math:1,expert:1})
  assert.equal(d.neural.running,1)
  assert.equal(load(h).inventory[3].chip.topic,'Робототехника')
})

test('CP2020 all seven visual chips require TimesSquare Plus and map four target difficulties to the book',()=>{
  assert.equal(visualChips.length,7)
  for(const item of visualChips){
    const h=prepared()
    get(h,item.id,3)
    assert.throws(()=>change(h,2),/TimesSquare/)
    get(h,'cb-times-square-plus')
    if(item.id==='cb-chip-visual-rocker'){
      const {neural}=change(h,2)
      assert.throws(()=>visualPlan(neural,2,20,0),/кибераудио/)
      assert.equal(visualPlan(neural,2,25,0).base,10)
      get(h,'c-cyberaudio')
    }
    const {neural}=change(h,2)
    for(const dc of [10,15,20,25]){
      const plan=visualPlan(neural,2,dc,2)
      assert.equal(plan.base,12)
      assert.ok(Object.values(item.fields).includes(plan.target))
      assert.ok(cpGuide.book.get(itemKey(item.id)).related.includes('cp2020/rule/recognition'))
    }
    for(const values of [[2,11,0],[2,10,-1],[2,10,11],[2,15,1.5],[1,10,0]])assert.throws(()=>visualPlan(neural,...values))
    removeItem(h,3)
    assert.throws(()=>visualPlan(profile(h),2,15,0),/Включите/)
    assert.equal(profile(h).running,0)
    get(h,'cb-times-square-upgrade')
    assert.equal(profile(h).running,0)
    get(h,'c-display')
    assert.equal(profile(h).running,1)
    assert.deepEqual(load(h),h)
  }
})

test('CP2020 Sandevistan waits 1 then 2 turns, always boosts 5 full turns, never spends a turn on a roll',()=>{
  const h=prepared('c-sandevistan','w-budgetarms-c13')
  h.ranks.combatSense=4
  const baseline=shotPlan(h,3).base
  function move(control,turns){
    const row=h.inventory[2],before=structuredClone(row)
    const next=speedChange(row,control,true)
    assert.deepEqual(row,before)
    h.inventory[2]=next
    const saved=load(h)
    assert.deepEqual(saved,h)
    const d=calculateCP(saved),enabled=turns>0
    assert.equal(d.neural.turns,turns)
    assert.equal(d.initiative,enabled?15:12)
    assert.equal(d.current.ref,8)
    assert.equal(shotPlan(saved,3).base,baseline)
    let result
    action(saved,d,{dataset:{action:'cpRoll',value:'initiative'}},{
      askDice:(title,dice,done)=>done(()=>6),show:(title,html)=>{result=html}
    })
    assert.ok(result.includes('<h3>'+(enabled?21:18)+'</h3>'))
    assert.equal(result.includes('Сандевистан 3'),enabled)
    assert.doesNotMatch(result,/Керезников/)
    assert.deepEqual(saved,h)
    assert.ok(sheet(saved,d,true).includes('Сандевистан · '))
  }
  assert.throws(()=>speedChange(h.inventory[2],'turn',true))
  move('start',-1)
  assert.throws(()=>speedChange(h.inventory[2],'start',true))
  for(let t=5;t>=0;t--)move('turn',t)
  assert.throws(()=>speedChange(h.inventory[2],'turn',true))
  move('start',-2)
  move('turn',-1)
  for(let t=5;t>=0;t--)move('turn',t)
  move('reset',undefined)
  move('start',-1)
  move('turn',5)
  removeItem(h,0)
  assert.equal(calculateCP(load(h)).initiative,12)
  assert.throws(()=>speedChange(h.inventory[1],'turn',false),/нейропроцессор/)
  assert.throws(()=>get(h,'c-kerenzikov'))
  removeItem(h,1)
  get(h,'c-kerenzikov',2)
  assert.equal(calculateCP(h).initiative,14)
  assert.throws(()=>speedChange(h.inventory.at(-1),'start',true))
})

test('CP2020 direct connection is a per-roll choice limited by free plugs, gear and action',()=>{
  const h=prepared('w-militech-ronin','c-smartgun-link','c-vehicle-link','g-interface-cable')
  const base=shotPlan(h,2).base
  const attack=link=>shotPlan(h,2,{link}).base-base
  const move=link=>drivePlan(h,{...drive,link}).base-8
  assert.equal(attack('cable'),2)
  assert.equal(move('cable'),2)
  assert.throws(()=>attack('low'))
  get(h,'c-targeting-scope')
  get(h,'g-low-impedance')
  assert.equal(attack('cable'),3)
  assert.equal(attack('low'),4)
  assert.equal(move('low'),3)
  assert.equal(attack(''),0)
  assert.equal(move(''),0)
  for(const value of [true,'low-cable','constructor',null,2,'__proto__'])assert.throws(()=>attack(value))
  assert.throws(()=>shotPlan(h,2,{link:'low',mode:'suppress',rounds:10,width:2}),/цель/)
  get(h,'c-chip-history')
  get(h,'c-chip-math')
  change(h,8)
  change(h,9,{mode:'off'})
  assert.throws(()=>attack('low'),/разъём/)
  assert.throws(()=>move('cable'),/разъём/)
  get(h,'cb-mag-duck')
  assert.equal(attack('mag-low'),3)
  assert.equal(move('mag-cable'),1)
  get(h,'c-chip-sockets')
  assert.equal(attack('low'),4)
  assert.equal(move('cable'),2)
  assert.deepEqual(load(h),h)
})

test('CP2020 LimbLink provides an alternative for a cyberarm, without a processor or vehicle bonus',()=>{
  const h=createCP()
  for(const id of ['w-militech-ronin','cb-limblink'])get(h,id)
  assert.throws(()=>shotPlan(h,0,{link:'limb'}))
  get(h,'c-cyberarm')
  assert.equal(shotPlan(h,0,{link:'limb'}).base,shotPlan(h,0).base+1)
  assert.throws(()=>drivePlan(h,{...drive,link:'limb'}))
  assert.throws(()=>shotPlan(h,0,{link:'cable'}))
})

test('CP2020 low-impedance cable helps personal NET checks and does not apply the physical speed boost',()=>{
  const h=prepared('c-modem-link','c-sandevistan')
  h.role='netrunner'
  h.ranks.interface=3
  const init={mode:'initiative',speed:2,foe:8}
  const link=opts=>netPlan(h,{...opts,connection:'low'}).base
  assert.throws(()=>link(init))
  get(h,'g-low-impedance')
  assert.equal(link(init),11)
  h.inventory[3]=speedChange(speedChange(h.inventory[3],'start',true),'turn',true)
  assert.equal(calculateCP(h).initiative,11)
  assert.equal(link(init),11)
  const duel={mode:'attack',power:5,foe:4,foeInt:8,foeInterface:4}
  assert.equal(link(duel),16)
  assert.equal(link({...duel,mode:'defense'}),16)
  assert.equal(link({mode:'trace',power:5,route:'2 3'}),5)
  get(h,'cb-mag-duck')
  removeItem(h,1)
  assert.throws(()=>link(init))
})

test('CP2020 JSON refuses forged neural states while old chips and boosters load inactive',()=>{
  const h=prepared('c-chip-handgun','c-chip-physics','c-sandevistan','cb-chip-visual-police','c-chip-martial-arts')
  assert.deepEqual(load(h),h)
  assert.equal(profile(h).running,0)
  const invalid=(i,key,value)=>{
    const bad=structuredClone(h)
    bad.inventory[i][key]=value
    assert.throws(()=>readCP(bad),/Cyberpunk 2020/)
  }
  const valid={mode:'on',days:0,topic:''}
  for(const value of [null,{},[],0,true,{...valid,mode:1},{...valid,mode:'active'},{...valid,rank:99},
    {...valid,days:-1},{...valid,days:1.5},{...valid,days:3},{...valid,days:'2'},{...valid,topic:'чужой'},
    {...valid,hours:25},{...valid,hours:-1},{...valid,hours:null},{...valid,hours:0},{...valid,pack:1},
    {...valid,pack:0},{...valid,pack:501},{...valid,pack:'8'}])invalid(2,'chip',value)
  for(const i of [0,1,4])invalid(i,'chip',valid)
  for(const i of [3,5])invalid(i,'chip',{...valid,days:1})
  for(const topic of ['','constructor','__proto__',' judo',[],null,'x'.repeat(71)])invalid(6,'chip',{...valid,topic})
  for(const turns of [-3,6,null,[],true,{},2.5,'1',NaN])invalid(4,'sandevistan',turns)
  invalid(0,'sandevistan',5)
  const pair=prepared('cb-chip-compression','c-chip-handgun','c-chip-rifle')
  change(pair,3,{pack:1})
  change(pair,4,{pack:1})
  pair.inventory[4].chip.mode='off'
  assert.throws(()=>readCP(pair))
})
