import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {benefits,wear,archetypeRules} from '../pf2-tables.js'
import {advancement} from '../pf2-advance.js'
import {abilities,armor} from '../pf2-play.js'
import {talents,damageAdjustment,damageNames} from '../pf2-effects.js'
import {invest,itemBonuses} from '../pf2-wear.js'
import {createPF,editPF,calculatePF,readPF,takeAction,nextTurn,undoAction,healthPF,packPF,recoveryDC,beginDay} from '../pf2.js'
import {sheet,editor} from '../pf2-views.js'

const stat=calculatePF
const feat=en=>[...pfGuide.book.values()].find(e=>e.en===en&&abilities[e.key.slice(3)])?.key.slice(3)
const equipment=en=>[...pfGuide.book.values()].find(e=>e.en===en&&wear[e.key.slice(3)])?.key.slice(3)
function build(job,n=8){
  const h=createPF()
  editPF(h,'profession',job)
  editPF(h,'level',n)
  return h
}
function pick(h,n,name,type='classFeat'){
  const id=feat(name)
  assert.ok(id,name)
  editPF(h,'picks.'+type+n,id)
  assert.equal(h.picks[type+n],id,name)
}
function equip(h,name){
  const k=equipment(name)
  assert.ok(packPF(h,k,1),name)
  assert.ok(invest(h,k),name)
  return k
}
function check(h){
  const copy=readPF(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(copy,h)
  const d=stat(copy)
  for(const html of [sheet(copy,d),sheet(copy,d,true),editor(copy,d,{step:5}),editor(copy,d,{step:6})]){
    assert.doesNotMatch(html,/undefined|NaN|<script/)
    for(const [,key] of html.matchAll(/data-action="read"[^>]+data-value="(pf\/[^"]+)"/g))assert.ok(pfGuide.book.has(key),key)
  }
}
const skill=(h,key)=>stat(h).checks.find(t=>t.key===key)
test('every benefit links to an existing feat or wearable and uses a known damage type',()=>{
  let count=0
  for(const [k,b] of Object.entries(benefits)){
    assert.ok(pfGuide.book.has('pf/'+k))
    assert.ok(abilities[k]||wear[k],k)
    for(const type of [...Object.keys(b.resist||{}),...Object.keys(b.weak||{})])assert.ok(damageNames[type],type)
    if(!wear[k])continue
    count++
    assert.ok(itemBonuses(k))
    assert.doesNotMatch(itemBonuses(k),/NaN|undefined/)
    const h=build('fighter')
    packPF(h,k,1)
    assert.ok(invest(h,k))
    for(const v of b.choice?.[2]||['']){
      editPF(h,'itemChoices.'+k,v)
      const d=stat(h)
      if(b.choice?.[0]==='skill')assert.equal(d.equipment[v],b.choice[1])
      if(b.choice?.[0]==='energy')assert.equal(damageAdjustment(d,v),-b.choice[1])
      assert.deepEqual(readPF(h),h)
    }
  }
  assert.ok(count>=51)
})
test('medic grants expert before future increases and preserves progression order',()=>{
  const h=build('champion')
  editPF(h,'skilled','Скрытность')
  assert.equal(skill(h,'Медицина').rank,1)
  pick(h,2,'Medic Dedication')
  assert.equal(skill(h,'Медицина').rank,2)
  assert.ok(!stat(h).advanced.steps.find(x=>x.level===3).choices.includes('Медицина'))
  editPF(h,'increases.7','Медицина')
  assert.equal(skill(h,'Медицина').rank,3)
  check(h)
})
test('fighter dedication grants training, HP and a reaction without reducing class proficiency',()=>{
  const h=build('investigator',12)
  editPF(h,'folk.1',1)
  const before=stat(h).hp
  assert.equal(stat(h).protection.martial,2)
  pick(h,2,'Fighter Dedication')
  const row=stat(h).advanced.training[0]
  assert.ok(row.list.length>1)
  editPF(h,'study.'+row.id,row.list[0])
  assert.equal(skill(h,row.list[0]).rank,1)
  assert.equal(stat(h).protection.martial,2)
  pick(h,4,'Fighter Resiliency')
  assert.equal(stat(h).hp,before+6)
  pick(h,6,'Reactive Striker')
  assert.equal(stat(h).hp,before+9)
  assert.ok(takeAction(h,'reactive',n=>n))
  pick(h,12,'Diverse Weapon Expert')
  assert.equal(stat(h).hp,before+12)
  assert.equal(stat(h).protection.martial,2)
  assert.equal(stat(h).protection.advanced,1)
  check(h)
  editPF(h,'picks.classFeat2','')
  assert.equal(stat(h).hp,before)
  assert.deepEqual(h.study,{})
  assert.equal(stat(h).protection.martial,2)
  const monk=build('monk',12)
  editPF(monk,'folk.1',1)
  assert.equal(stat(monk).protection.martial,0)
  pick(monk,2,'Fighter Dedication')
  assert.equal(stat(monk).protection.martial,1)
  pick(monk,12,'Diverse Weapon Expert')
  assert.equal(stat(monk).protection.martial,2)
  const ranger=build('ranger')
  pick(ranger,2,'Monk Dedication')
  editPF(ranger,'picks.classFeat4',feat('Monk Resiliency'))
  assert.ok(!ranger.picks.classFeat4)
})
test('rogue dedication provides two distinct skills and one sneak die that changes at level 6',()=>{
  const h=build('monk',5)
  pick(h,2,'Rogue Dedication')
  pick(h,4,'Sneak Attacker')
  const [a,b]=stat(h).advanced.training.filter(row=>row.slot==='classFeat2')
  assert.ok(a.key)
  assert.ok(!b.list.includes(a.key))
  editPF(h,'study.'+b.id,b.list[0])
  assert.equal(skill(h,b.list[0]).rank,1)
  for(const n of [5,6,17]){
    editPF(h,'level',n)
    editPF(h,'sneak',1)
    h.target=5
    const d=stat(h)
    assert.equal(d.sneakDice,1)
    assert.ok(takeAction(h,'strike',s=>s))
    assert.equal(h.log.at(-1).damage,2*(d.w.die+d.dmg+(n<6?4:6)))
    check(h)
    undoAction(h)
  }
  editPF(h,'picks.classFeat4','')
  assert.equal(h.sneak,false)
})
test('sentinel and monk apply armor training, unarmed die and unarmored speed condition',()=>{
  const h=build('wizard',13)
  pick(h,2,'Sentinel Dedication')
  assert.equal(stat(h).protection.medium,2)
  editPF(h,'armor','breastplate')
  assert.equal(h.armor,'breastplate')
  editPF(h,'picks.classFeat2','')
  assert.equal(h.armor,'none')
  const d=build('druid',8)
  pick(d,2,'Sentinel Dedication')
  assert.equal(stat(d).protection.heavy,1)
  const m=build('ranger',8)
  editPF(m,'kit','fist')
  const speed=stat(m).speed
  pick(m,2,'Monk Dedication')
  pick(m,8,'Monk Moves')
  assert.equal(stat(m).w.die,6)
  assert.equal(stat(m).speed,speed)
  editPF(m,'armor','none')
  assert.equal(stat(m).speed,speed+10)
  check(m)
})
test('shield reaction raises AC without a strike, protects Reflex and quick block is separate',()=>{
  const h=build('fighter')
  pick(h,2,'Bastion Dedication')
  pick(h,4,'Shielded Stride')
  pick(h,6,'Reflexive Shield')
  pick(h,8,'Quick Shield Block')
  const before=stat(h)
  assert.equal(takeAction(h,'shieldStride'),false)
  assert.ok(takeAction(h,'reactiveShield',()=>assert.fail('attack roll')))
  assert.equal(takeAction(h,'reactive'),false)
  assert.equal(stat(h).ac,before.ac+2)
  assert.equal(stat(h).saves[1],before.saves[1]+2)
  assert.equal(stat(h).left,3)
  assert.equal(stat(h).attacks,0)
  assert.ok(takeAction(h,'shieldStride'))
  assert.equal(h.log.at(-1).distance,Math.floor(before.speed/2))
  assert.ok(healthPF(h,-7,false,true))
  assert.equal(h.shieldHP,18)
  assert.equal(h.quickBlockSpent,true)
  assert.equal(healthPF(h,-7,false,true),false)
  check(h)
  nextTurn(h)
  assert.equal(stat(h).quickBlock,true)
  takeAction(h,'raise')
  assert.ok(healthPF(h,-7,false,true))
  assert.equal(h.reaction,true)
  assert.ok(healthPF(h,-7,false,true))
  assert.equal(h.reaction,false)
  beginDay(h)
  assert.equal(h.quickBlockSpent,false)
  check(h)
})
test('nimble dodge applies only against the trigger, with no double circumstance bonus',()=>{
  const h=build('rogue',3)
  editPF(h,'classFeat',talents.nimble)
  const ac=stat(h).ac
  assert.ok(takeAction(h,'nimble'))
  assert.equal(h.log[0].ac,ac+2)
  assert.equal(stat(h).ac,ac)
  assert.ok(!h.reaction)
  check(h)
  undoAction(h)
  editPF(h,'shield',1)
  takeAction(h,'raise')
  takeAction(h,'nimble')
  assert.equal(h.log.at(-1).ac,ac+2)
  check(h)
})

test('energy choice, strongest resistance, equipment removal, shield, temporary HP and invalid JSON',()=>{
  const h=build('fighter')
  const k=equip(h,'Charm of Resistance (Major)')
  assert.equal(damageAdjustment(stat(h),'fire'),0)
  editPF(h,'itemChoices.'+k,'fire')
  equip(h,'Hellfire Boots')
  assert.equal(damageAdjustment(stat(h),'fire'),-15)
  assert.equal(damageAdjustment(stat(h),'cold'),0)
  takeAction(h,'raise')
  h.temp=3
  healthPF(h,-25,false,true,'fire')
  assert.deepEqual([h.damage,h.shieldHP,h.temp],[2,15,0])
  check(h)
  const copy=readPF({...h,itemChoices:{[k]:'<script>','bad':'fire'}})
  assert.deepEqual(copy.itemChoices,{})
  assert.equal(damageAdjustment(stat(copy),'fire'),-10)
  assert.ok(invest(h,k))
  assert.equal(damageAdjustment(stat(h),'fire'),-10)
  assert.equal(h.itemChoices[k],'fire')
  assert.ok(packPF(h,k,-1))
  assert.deepEqual(h.itemChoices,{})
})
test('swim and climb use current land speed, senses, languages and recovery follow worn gear',()=>{
  const h=build('fighter')
  equip(h,'Ring of Swimming')
  equip(h,'Ring of Climbing')
  assert.equal(stat(h).swim,Math.floor(stat(h).speed/2))
  assert.equal(stat(h).climb,stat(h).swim)
  equip(h,'Sharkskin Robe')
  assert.equal(stat(h).swim,stat(h).speed)
  equip(h,'Dread Blindfold')
  assert.match(stat(h).vision,/Ночное/)
  const langs=stat(h).extraLanguages
  equip(h,'Choker of Elocution (Greater)')
  assert.equal(stat(h).extraLanguages,langs+3)
  const dc=recoveryDC(h)
  equip(h,'Locket of Love Left Behind')
  assert.equal(recoveryDC(h),dc-1)
  check(h)
})
test('poison resistance and untrained improvisation scale by level without training skills',()=>{
  const h=build('druid',3)
  editPF(h,'secondFeat','resistPoison')
  for(const n of [3,5,7,10]){
    editPF(h,'level',n)
    assert.equal(damageAdjustment(stat(h),'poison'),-Math.floor(n/2))
    editPF(h,'picks.generalFeat3','')
    const key=stat(h).checks.find(t=>t.rank===0).key
    const before=skill(h,key)
    pick(h,3,'Untrained Improvisation','generalFeat')
    assert.equal(skill(h,key).rank,0)
    assert.equal(skill(h,key).bonus-before.bonus,n-(n<5?2:n<7?1:0))
  }
  check(h)
})
test('old saves keep their bag, selected feats and equipment but gain no unchosen options',()=>{
  const h=build('fighter',8)
  const k=equip(h,'Essence Charm')
  pick(h,2,'Bastion Dedication')
  delete h.study
  delete h.itemChoices
  delete h.quickBlockSpent
  const loaded=readPF(h)
  assert.deepEqual(loaded.worn,[k])
  assert.deepEqual(loaded.picks,h.picks)
  assert.equal(loaded.quickBlockSpent,false)
  assert.deepEqual(loaded.itemChoices,{})
  check(loaded)
})

const choices=(h,slot)=>{
  const d=stat(h)
  return advancement(h,d.c,d.learned,d.folk,slot)
}
test('shared paths resolve to real dedications and skill slots unlock later dedications',()=>{
  const rules=Object.values(archetypeRules)
  assert.equal(rules.filter(x=>x.paths).length,40)
  assert.equal(rules.filter(x=>x.skill).length,107)
  for(const rule of rules)for(const path of rule.paths||[])assert.equal(abilities[path][2],'Посвящение')
  const h=build('champion')
  pick(h,2,'Medic Dedication')
  assert.ok(!choices(h,'classFeat4').includes(feat('Treat Condition')))
  assert.ok(choices(h,'skillFeat4').includes(feat('Treat Condition')))
  pick(h,4,'Treat Condition','skillFeat')
  assert.ok(!choices(h,'classFeat6').includes(feat('Bastion Dedication')))
  editPF(h,'increases.3','Дипломатия')
  pick(h,6,'Holistic Care','skillFeat')
  assert.ok(choices(h,'classFeat8').includes(feat('Bastion Dedication')))
  pick(h,8,'Bastion Dedication')
  check(h)
  const legacy=readPF({...h,picks:{classFeat2:feat('Medic Dedication'),classFeat4:feat('Treat Condition')}})
  assert.equal(legacy.picks.classFeat4,feat('Treat Condition'))
})
test('shared Skill Mastery grants two distinct rank increases and a related skill feat',()=>{
  const h=build('fighter',12)
  editPF(h,'folk.1',1)
  assert.ok(!choices(h,'classFeat8').includes(feat('Skill Mastery')))
  pick(h,2,'Rogue Dedication')
  assert.ok(choices(h,'classFeat12').includes(feat('Evasiveness')))
  pick(h,8,'Skill Mastery')
  let rows=stat(h).advanced.training.filter(t=>t.slot==='classFeat8')
  assert.equal(rows.length,3)
  const [master,expert]=rows
  const key1=master.list[0],key2=expert.list.find(k=>k==='Атлетика')||expert.list[0]
  editPF(h,'study.'+master.id,key1)
  editPF(h,'study.'+expert.id,key2)
  assert.equal(skill(h,key1).rank,3)
  assert.equal(skill(h,key2).rank,2)
  const options=stat(h).advanced.training.find(t=>t.id==='classFeat8_feat').list
  assert.ok(options.length)
  editPF(h,'study.classFeat8_feat',options[0])
  assert.ok(stat(h).features.some(t=>t[2]===options[0]))
  pick(h,12,'Evasiveness')
  assert.equal(skill(h,'Рефлекс').rank,3)
  check(h)
  editPF(h,'picks.classFeat8','')
  assert.equal(h.study.classFeat8_feat,undefined)
  assert.equal(skill(h,key1).rank,2)
  assert.equal(skill(h,key2).rank,1)
})
test('Invulnerable Rager grants heavy armor progression and permits Quick-Tempered',()=>{
  const h=build('barbarian',13)
  pick(h,8,'Invulnerable Rager')
  editPF(h,'armor',Object.entries(armor).find(([,v])=>v.category==='heavy')[0])
  const d=stat(h)
  assert.equal(d.a.category,'heavy')
  assert.ok(d.protection.heavy>=2)
  assert.equal(d.protection.heavy,d.protection.medium)
  assert.ok(takeAction(h,'quickRage'))
  check(h)
})
