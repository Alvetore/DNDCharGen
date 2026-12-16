import test from 'node:test'
import assert from 'node:assert/strict'
import {createPF,calculatePF,readPF,editPF,normalizePF,takeAction,takePartnerAction,castPF,undoAction,nextTurn,
  healthPF,beginDay,endEncounter,takeBreak,limit} from '../pf2.js'
import {configurePartner,changePartnerHealth,partnerInfo} from '../pf2-companions.js'
import {evo,fam,familiarSlots,patronGift,firstEvolutions,resistanceFor} from '../pf2-bonds.js'
import {classes,spells} from '../pf2-play.js'
import {pfGuide} from '../pf2-book.js'
import {sheet,editor} from '../pf2-views.js'
import {refocus} from '../pf2-magic.js'
import {orders,transcend,apparitions} from '../pf2-discipline-data.js'
import {grave,activeRunes} from '../pf2-disciplines.js'
import {applyRunes,runeForm} from '../pf2-discipline-views.js'
import {runes} from '../pf2-runes.js'

function hero(job,n=1){
  const h=createPF()
  editPF(h,'profession',job)
  editPF(h,'level',n)
  return h
}
const top=n=>n
const stat=h=>calculatePF(h)
const pet=(h,k='eidolon')=>partnerInfo(h,stat(h),k)
const act=(h,mode,kind='eidolon')=>takePartnerAction(h,kind,mode,top)
function set(h,k,v){
  assert.ok(configurePartner(h,stat(h),k,v))
  normalizePF(h)
}
function cast(h,key,source){
  const row=stat(h).magic.rows.findIndex(r=>r.key===key&&(!source||r.source===source))
  assert.ok(row>=0,key)
  return castPF(h,row,{},top)
}
function reload(h){
  const copy=readPF(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(copy,h)
  const d=stat(copy)
  for(const html of [sheet(copy,d),sheet(copy,d,true),editor(copy,d,{step:2})]){
    assert.doesNotMatch(html,/undefined|NaN|<script/)
    for(const [,key] of html.matchAll(/data-action="read"[^>]+data-value="(pf\/[^"]+)"/g))assert.ok(pfGuide.book.has(key),key)
  }
  return copy
}
test('first evolution is a distinct grant, compatible with prior summoners and prerequisite chains',()=>{
  const h=hero('summoner',12)
  delete h.evolution
  assert.equal(readPF(h).evolution,'')
  for(const k of firstEvolutions){
    editPF(h,'evolution',k)
    assert.equal(stat(h).c.grants.filter(g=>g[0]===k).length,1)
    assert.notEqual(h.secondFeat,k)
    reload(h)
  }
  editPF(h,'evolution',evo.heart)
  editPF(h,'picks.classFeat4',evo.dual)
  editPF(h,'picks.classFeat8',evo.resist)
  set(h,'eidolon',{energy:'fire',second:'cold',energyAttack:1,manifested:true})
  const p=pet(h)
  assert.equal(p.attacks[1].type,'fire')
  assert.deepEqual(p.resistances,{fire:12,cold:12})
  assert.ok(changePartnerHealth(h,stat(h),'eidolon',-20,'fire',healthPF))
  assert.equal(h.damage,8)
  reload(h)
  editPF(h,'evolution','not-a-feat')
  assert.equal(h.evolution,'')
  assert.equal(pet(h).resistances.fire,undefined)
})

test('only logged recoveries can finance casts in a saved turn',()=>{
  const h=hero('necromancer',5)
  editPF(h,'discipline.thralls',5)
  h.magic.focusUsed=1
  assert.ok(cast(h,grave.bomb))
  assert.ok(takeAction(h,'consumeThrall'))
  reload(h)
  const corrupt=structuredClone(h)
  corrupt.log.pop()
  corrupt.magic.focusUsed=0
  assert.equal(readPF(corrupt).log.length,0)
  const noRecovery=structuredClone(h)
  noRecovery.magic.focusUsed=2
  assert.deepEqual(readPF(noRecovery).log.map(t=>t.id),['cast'])
  const w=hero('witch',5)
  set(w,'familiar',{abilities:[fam.refocus,fam.focus]})
  w.magic.focusUsed=1
  w.partners.familiar.damage=7
  assert.equal(refocus(w,true),false)
  assert.equal(w.partners.familiar.damage,7)
  const spell=stat(w).magic.rows.find(r=>r.source==='focus').key
  assert.ok(act(w,'command','familiar'))
  assert.ok(act(w,'focus','familiar'))
  assert.ok(cast(w,spell))
  reload(w)
  undoAction(w)
  undoAction(w)
  assert.equal(w.magic.focusUsed,1)
  assert.deepEqual(w.partners.familiar.used,[])
})
test('malformed saves cannot restore unselected ikons, excessive etchings or free teamwork',()=>{
  const h=hero('exemplar')
  const [outside]=Object.keys(transcend).filter(k=>!h.battle.others.includes(k)&&k!==h.paths['exemplar-ikon'])
  h.log=[{id:'shiftSpark',spark:outside,to:''},{id:transcend[outside][0],spark:h.battle.others[0],to:''}]
  assert.deepEqual(readPF(h).log,[])
  const r=hero('runesmith')
  r.battle.runes=['A']
  r.log=[{id:'invoke',before:{etched:Array(25).fill('A'),invoke:['4','1']},names:['A']}]
  const copy=readPF(r)
  undoAction(copy)
  assert.ok(copy.battle.etched.length<=2)
  assert.ok(copy.battle.invoke.every(k=>Number(k)<copy.battle.etched.length))
  const n=hero('necromancer')
  n.log=[{id:'teamwork'},{id:'returnThrall'}]
  assert.deepEqual(readPF(n).log,[])
})
test('old animists retain displaced cantrips and each apparition spell round-trips separately',()=>{
  const h=hero('animist',19)
  const older=structuredClone(h)
  delete older.magic.spiritRanks
  delete older.battle
  const displaced=Object.keys(spells).filter(k=>!spells[k].owner&&!spells[k].rank&&spells[k].tradition.includes(classes.animist.magic)&&!h.magic.known.includes(k)).slice(0,3)
  assert.equal(displaced.length,3)
  older.magic.known.push(...displaced)
  assert.deepEqual(readPF(older).magic.archive,displaced)
  for(const [main,[,keys]] of Object.entries(apparitions)){
    editPF(h,'paths.animist-apparition',main)
    for(const key of keys){
      const row=stat(h).magic.rows.findIndex(r=>r.key===key&&r.source==='apparition')
      assert.ok(row>=0,key)
      assert.ok(castPF(h,row,{},top),key)
      assert.deepEqual(readPF(h),h,key)
      undoAction(h)
    }
  }
})
test('eidolon movement, size, ranged damage, agile penalty, defense and retort work with shared actions',()=>{
  const h=hero('summoner',18)
  editPF(h,'evolution',evo.glide)
  editPF(h,'secondFeat',evo.ranged)
  for(const [n,k] of [[4,evo.guard],[6,evo.retort],[8,evo.large],[10,evo.nimble],[12,evo.huge],[14,evo.fly],[16,evo.vigilant],[18,evo.slow]]){
    editPF(h,'picks.classFeat'+n,k)
    assert.equal(h.picks['classFeat'+n],k)
  }
  set(h,'eidolon',{manifested:true,rangedType:'fire'})
  h.target=5
  const p=pet(h),ac=stat(h).ac
  assert.equal(p.reach,15)
  assert.equal(p.speeds.fly,p.speed)
  assert.equal(p.attacks[2].type,'fire')
  assert.ok(act(h,'ranged'))
  assert.equal(h.log[0].damage,2*(4+p.add+Math.floor(p.stats[0]/2)))
  assert.equal(pet(h).attacks[1].bonus,p.attacks[1].base-3)
  assert.ok(act(h,'retort'))
  assert.equal(h.log.at(-1).bonus,p.attacks[0].bonus)
  assert.equal(stat(h).attacks,1)
  assert.equal(h.reaction,false)
  assert.equal(act(h,'retort'),false)
  assert.ok(act(h,'guard'))
  assert.equal(stat(h).ac,ac+2)
  reload(h)
  undoAction(h)
  assert.equal(stat(h).ac,ac)
  undoAction(h)
  assert.equal(h.reaction,true)
})
test('familiar skills, movement, resistance and witch gifts follow the selected build',()=>{
  const h=hero('witch',12)
  for(const [k] of classes.witch.paths[0][1]){
    editPF(h,'paths.'+classes.witch.paths[0][0],k)
    const gift=patronGift(h,stat(h).c)
    assert.ok(gift&&pfGuide.book.has('pf/'+gift))
  }
  set(h,'familiar',{abilities:[fam.skill,fam.fly,fam.fast,fam.climb,fam.dig,fam.swim,fam.resist,fam.greater,fam.accompany,fam.scent],
    skill:'Атлетика',extraSkills:['Медицина','Акробатика','Медицина'],fast:'fly',resistance:'cold',other:'acid'})
  const f=pet(h,'familiar')
  assert.deepEqual(f.speeds,{fly:40,climb:25,swim:25,burrow:5})
  assert.equal(f.speed,25)
  assert.equal(resistanceFor(f,'cold'),9)
  assert.deepEqual(h.partners.familiar.extraSkills,['Медицина'])
  assert.equal(f.checks.find(t=>t[0]==='Медицина')[1],12+stat(h).mods[h.key])
  assert.ok(familiarSlots(h,stat(h))>=5)
  const performance=()=>stat(h).checks.find(t=>t.key==='Исполнение').bonus
  const before=performance()
  set(h,'familiar',{nearby:false})
  assert.equal(performance(),before-1)
  reload(h)
})
test('familiar daily healing and focus survive JSON, cannot be refreshed by editing, and can be undone',()=>{
  const h=hero('witch',5)
  set(h,'familiar',{abilities:[fam.focus,fam.restore,fam.refocus,fam.cantrip]})
  assert.equal(h.magic.cantrips.length,6)
  healthPF(h,-25)
  assert.ok(act(h,'command','familiar'))
  assert.ok(act(h,'restore','familiar'))
  assert.equal(h.damage,9)
  assert.equal(pet(h,'familiar').left,0)
  reload(h)
  undoAction(h)
  assert.equal(h.damage,25)
  act(h,'restore','familiar')
  nextTurn(h)
  set(h,'familiar',{name:'Иголка',used:[]})
  act(h,'command','familiar')
  assert.equal(act(h,'restore','familiar'),false)
  nextTurn(h)
  h.magic.focusUsed=1
  act(h,'command','familiar')
  assert.ok(act(h,'focus','familiar'))
  assert.equal(h.magic.focusUsed,0)
  reload(h)
  undoAction(h)
  assert.equal(h.magic.focusUsed,1)
  nextTurn(h)
  changePartnerHealth(h,stat(h),'familiar',-10)
  assert.ok(refocus(h))
  assert.equal(h.partners.familiar.damage,5)
  beginDay(h)
  assert.deepEqual(h.partners.familiar.used,[])
})
test('37 tactics respect acquisition level, preparation, time limits and daily use',()=>{
  assert.equal(Object.keys(orders).length,37)
  const h=hero('commander',19)
  assert.equal(h.battle.ready.length,6)
  assert.equal(stat(h).checks.find(t=>t.key==='Знание · Военное дело').rank,4)
  assert.equal(stat(h).advanced.steps.some(step=>step.choices.includes('Знание · Военное дело')),false)
  for(const [k,[,cost,level,duration]] of Object.entries(orders)){
    assert.ok(pfGuide.book.has('pf/'+k))
    const index=h.battle.folio.length-1
    if(!h.battle.folio.includes(k))editPF(h,'discipline.folio.'+index,k)
    assert.ok(h.battle.folio.includes(k),k)
    if(!h.battle.ready.includes(k))editPF(h,'discipline.ready.0',k)
    assert.ok(takeAction(h,k),k)
    assert.equal(stat(h).left,3-cost)
    if(duration)assert.ok(h.battle.used.includes(k))
    assert.deepEqual(readPF(h),h)
    undoAction(h)
    assert.equal(h.battle.used.includes(k),false)
    if(duration){
      takeAction(h,k)
      endEncounter(h)
      assert.equal(takeAction(h,k),false)
      takeBreak(h)
      assert.equal(h.battle.used.includes(k),duration==='day')
      beginDay(h)
    }
    assert.ok(h.level>=level)
  }
  editPF(h,'level',1)
  assert.equal(h.battle.ready.length,3)
  assert.ok(h.battle.folio.every(k=>orders[k][2]===1))
  reload(h)
})
test('21 ikons have named transcendence actions, spark transfer and passive bonuses',()=>{
  assert.equal(Object.keys(transcend).length,21)
  const h=hero('exemplar',7)
  const sandals='db/6dtTNqL4SdPFKOrh',scar='db/9mYcuun58wYNL1Ci'
  const original=stat(h).speed
  editPF(h,'discipline.others.0',sandals)
  editPF(h,'discipline.others.1',scar)
  editPF(h,'discipline.to',sandals)
  assert.ok(takeAction(h,'firstSpark'))
  assert.equal(stat(h).speed,original+10)
  editPF(h,'discipline.to',scar)
  assert.ok(takeAction(h,'shiftSpark'))
  assert.equal(takeAction(h,'shiftSpark'),false)
  reload(h)
  undoAction(h)
  assert.ok(takeAction(h,transcend[sandals][0]))
  assert.equal(limit(h),5)
  assert.equal(stat(h).speed,original)
  reload(h)
  undoAction(h)
  assert.equal(h.battle.spark,sandals)
  for(const [k,[id,,cost]] of Object.entries(transcend)){
    assert.ok(pfGuide.book.has('pf/'+k)&&pfGuide.book.has('pf/'+id))
    assert.ok(cost>=1&&cost<=3)
  }
})

test('rune catalogue respects level and keeps repeated engravings and custom entries on save and print',()=>{
  const h=hero('runesmith'),data=new FormData()
  const rune=runes.find(r=>r.id==='runesmith/11')
  data.set('runes',runes.find(r=>r.level===5).name)
  assert.match(applyRunes(h,data),/5-го уровня/)
  assert.deepEqual(h.battle.runes,[])
  data.set('runes',[rune.name,rune.name,'Мой <знак>'].join('\n'))
  data.set('etched',[rune.name,rune.name].join('\n'))
  assert.equal(applyRunes(h,data),'')
  normalizePF(h)
  assert.ok(takeAction(h,'trace'))
  nextTurn(h)
  assert.equal(applyRunes(h,data),'')
  const copy=readPF(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(copy.battle.runes,[rune.name,'Мой <знак>'])
  assert.deepEqual(copy.battle.etched,[rune.name,rune.name])
  assert.deepEqual(copy.battle.traces,[rune.name])
  const live=sheet(copy,stat(copy),false),paper=sheet(copy,stat(copy),true)
  assert.match(live,/data-value="pf\/runesmith\/11"/)
  assert.ok(paper.includes(rune.effect)&&paper.includes(rune.invoke))
  assert.ok(live.includes('Мой &lt;знак&gt;')&&paper.includes('Мой &lt;знак&gt;'))
})

test('runesmith feats grant two limited choices, one flexible and one custom rune across reloads',()=>{
  const h=hero('runesmith',20),data=new FormData()
  for(const [n,id] of [[12,'whpgUz2YV7hWeIRY'],[18,'C3Tt3ciAZiAFTyOe'],[20,'Y5yPsY9qhLiHE87e']])
    editPF(h,'picks.classFeat'+n,'db/'+id)
  const names=runes.slice(0,16).map(r=>r.name)
  data.set('runes',names.join('\n'))
  assert.match(applyRunes(h,data),/собственной/)
  names[15]='Авторская руна'
  data.set('runes',names.join('\n'))
  assert.equal(applyRunes(h,data),'')
  const copy=readPF(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(copy.battle.runes,names)
  assert.match(runeForm(copy),/Репертуар · до 16/)
  assert.match(runeForm(copy),/Гравировки · до 6/)
})

test('rune inscriptions expire after the following turn and invocation consumes the chosen copies only',()=>{
  const h=hero('runesmith',5)
  const data=new FormData()
  data.set('runes','Свет\n<script>Гром')
  data.set('etched','Ошибка')
  assert.match(applyRunes(h,data),/репертуара/)
  data.set('etched','Свет\nСвет')
  assert.equal(applyRunes(h,data),'')
  normalizePF(h)
  editPF(h,'discipline.selected','<script>Гром')
  assert.ok(takeAction(h,'traceFar'))
  assert.ok(takeAction(h,'trace'))
  assert.equal(stat(h).left,0)
  assert.ok(applyRunes(h,data))
  nextTurn(h)
  assert.ok(takeAction(h,'trace'))
  editPF(h,'discipline.invoke','0')
  editPF(h,'discipline.invoke','3')
  assert.ok(takeAction(h,'invoke'))
  assert.equal(h.battle.older,1)
  assert.deepEqual(activeRunes(h.battle),['Свет','<script>Гром','<script>Гром'])
  reload(h)
  undoAction(h)
  assert.equal(h.battle.older,2)
  assert.equal(activeRunes(h.battle).length,5)
  nextTurn(h)
  assert.equal(h.battle.traces.length,1)
  nextTurn(h)
  assert.deepEqual(activeRunes(h.battle),['Свет','Свет'])
  reload(h)
})
test('puppeteer proliferation, detonation, focus and sacrifices survive undo and rest',()=>{
  const h=hero('necromancer',5)
  assert.equal(stat(h).magic.focusMax,2)
  assert.equal(cast(h,grave.bomb),false)
  assert.ok(cast(h,grave.create))
  assert.equal(h.battle.thralls,3)
  assert.ok(cast(h,grave.create))
  assert.equal(h.battle.thralls,5)
  reload(h)
  nextTurn(h)
  assert.ok(cast(h,grave.bomb))
  assert.equal(h.battle.thralls,4)
  assert.equal(h.magic.focusUsed,1)
  assert.equal(takeAction(h,'consumeThrall'),false)
  reload(h)
  undoAction(h)
  assert.equal(h.battle.thralls,5)
  h.magic.focusUsed=1
  assert.ok(cast(h,grave.bomb))
  assert.ok(takeAction(h,'consumeThrall'))
  assert.equal(h.battle.thralls,3)
  assert.equal(h.magic.focusUsed,1)
  reload(h)
  undoAction(h)
  assert.equal(h.magic.focusUsed,2)
  assert.equal(h.battle.thralls,4)
  endEncounter(h)
  assert.ok(refocus(h,true))
  assert.equal(h.magic.focusUsed,0)
  assert.equal(h.battle.thralls,3)
  beginDay(h)
  assert.equal(h.battle.thralls,0)
  assert.equal(h.battle.consumed,false)
})
test('reaper can strike for free only directly after creating a thrall',()=>{
  const h=hero('necromancer',5)
  editPF(h,'discipline.method','reaper')
  editPF(h,'discipline.immediate',true)
  assert.equal(takeAction(h,'teamwork',top),false)
  assert.ok(cast(h,grave.create))
  assert.equal(h.battle.thralls,1)
  assert.ok(takeAction(h,'teamwork',top))
  assert.equal(stat(h).attacks,1)
  assert.equal(stat(h).left,2)
  assert.equal(takeAction(h,'teamwork',top),false)
  reload(h)
  undoAction(h)
  undoAction(h)
  assert.equal(h.battle.thralls,0)
})
test('all apparition spells exist, heightening consumes only the separate pool, swapping preserves expenditure',()=>{
  assert.equal(Object.keys(apparitions).length,14)
  for(const [key,[lore,keys]] of Object.entries(apparitions)){
    assert.ok(pfGuide.book.has('pf/'+key))
    assert.equal(lore.length,2)
    assert.equal(keys.length,10)
    keys.forEach((k,i)=>assert.equal(spells[k].rank,i,k))
  }
  const h=hero('animist',5)
  assert.equal(h.battle.others.length,1)
  assert.deepEqual(h.magic.spiritRanks,[1,2,3])
  assert.equal(h.magic.cantrips.length,2)
  const key=stat(h).magic.rows.find(r=>r.source==='apparition'&&spells[r.key].rank===1).key
  editPF(h,'spiritHeight.'+key,3)
  assert.ok(cast(h,key,'apparition'))
  assert.equal(h.magic.spiritSpent[2],key)
  assert.ok(!h.magic.spent.some(Boolean))
  assert.equal(cast(h,key,'apparition'),false)
  reload(h)
  undoAction(h)
  assert.ok(!h.magic.spiritSpent.some(Boolean))
  cast(h,key,'apparition')
  endEncounter(h)
  const prev=h.paths['animist-apparition'],next=h.battle.others[0]
  editPF(h,'discipline.primary',next)
  assert.equal(h.paths['animist-apparition'],next)
  assert.equal(h.battle.others[0],prev)
  assert.equal(h.magic.spiritSpent[2],key)
  editPF(h,'level',19)
  assert.equal(h.battle.others.length,3)
  assert.deepEqual(h.magic.spiritRanks,[1,1,2,2,3,3,4,4,5,5,6,6,7,7,8,8,9,10])
  assert.equal(h.magic.spiritSpent[4],key)
  beginDay(h)
  assert.ok(!h.magic.spiritSpent.some(Boolean))
  reload(h)
})
