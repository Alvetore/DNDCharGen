import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {abilities,featRules,hellOrders,membershipLabels,campaignFeats} from '../pf2-tables.js'
import {createPF,readPF,calculatePF,editPF,recordCampaignFeat,campaignIssue,moveArchetypes,castPF,beginDay} from '../pf2.js'
import {selectSpell} from '../pf2-magic.js'
import {membershipStatus,membershipConflict} from '../pf2-membership.js'
import {advancement,requirementsAt} from '../pf2-advance.js'
import {advancePicker,campaignEditor,campaignPreview,editor,sheet} from '../pf2-views.js'

const byName=new Map(Object.keys(abilities).map(k=>[pfGuide.book.get('pf/'+k).en,k]))
function feat(name){
  assert.ok(byName.has(name),name)
  return byName.get(name)
}
const knight=feat('Hellknight Dedication'),minor=feat('Order Training'),major=feat('Advanced Order Training'),cross=feat('Order Cross-Training')
const hero=(options={})=>readPF({...createPF(),level:16,...options})
const reload=h=>assert.deepEqual(readPF(JSON.parse(JSON.stringify(h))),h)
function options(h,slot){
  const d=calculatePF(h)
  return new Map(advancement(h,d.c,d.learned,d.folk,slot,true).map(x=>[x.k,x.reason]))
}
const declare=(h,key,value)=>editPF(h,'membership.'+key,value)
const status=(h,slot,k)=>advancePicker(h,calculatePF(h),slot).match(new RegExp('data-advance="'+k+'" data-state="(\\w+)"'))?.[1]

test('all declared prerequisites distinguish unknown, denied and dated, independently of other checks',()=>{
  const entries=Object.entries(featRules).filter(([,r])=>r.membership)
  assert.equal(entries.length,39)
  assert.deepEqual(new Set(entries.map(([,r])=>r.membership)),new Set(Object.keys(membershipLabels)))
  const h=hero({level:20}),d=calculatePF(h)
  const check=level=>requirementsAt(h,d.c,level,new Set(),{},[4,4,4,4,4,4])
  for(const [k,{membership:key}] of entries){
    const level=Math.max(2,abilities[k][1])
    const original=check(level)(k)
    h.memberships={[key]:level+1}
    assert.ok(check(level)(k).includes(membershipLabels[key]),k)
    h.memberships={[key]:0}
    assert.match(check(level)(k),/отсутствие/)
    h.memberships={[key]:level}
    assert.equal(check(level)(k),original)
    h.memberships={}
  }
})

test('Grey Gardener membership updates all ten feats without backdating or auto-confirming a suspended choice',()=>{
  const judge=feat('Harsh Judgement'),vigilante=feat('Vigilante Dedication')
  const h=hero({trained:['Обман'],picks:{classFeat2:vigilante,classFeat4:judge}})
  assert.equal(h.picks.classFeat4,judge)
  assert.deepEqual(h.memberships,{})
  assert.equal(status(h,'classFeat4',judge),'review')
  assert.equal(Object.values(featRules).filter(r=>r.membership==='gardeners').length,10)
  declare(h,'gardeners',6)
  assert.equal(h.pendingFeats.classFeat4,judge)
  assert.match(calculatePF(h).advanced.review.classFeat4,/Серые Садовники.*с 6 ур.*4 ур/)
  assert.equal(status(h,'classFeat4',judge),'blocked')
  assert.equal(status(h,'classFeat6',judge),'ready')
  reload(h)
  declare(h,'gardeners',4)
  assert.equal(h.pendingFeats.classFeat4,judge)
  editPF(h,'picks.classFeat4',judge)
  assert.equal(h.picks.classFeat4,judge)
  declare(h,'gardeners','')
  assert.equal(h.picks.classFeat4,judge)
  reload(h)
})

test('schools and ranks imply their parent only from the date known, never an unrelated school or rank',()=>{
  for(const [base,child,other] of [['pathfinder','swords','spells'],['pathfinder','spells','scrolls'],['pathfinder','scrolls','swords'],['attendant','conversant','knight'],['lastwall','knight','conversant']]){
    const h=hero({memberships:{[child]:6}})
    assert.ok(membershipStatus(h,base,6).via)
    assert.ok(membershipStatus(h,base,2).unknown)
    assert.ok(membershipStatus(h,other,7).unknown)
    for(const n of [0,7])assert.ok(membershipConflict(h.memberships,base,n))
    declare(h,base,2)
    assert.equal(membershipStatus(h,base,2).from,2)
    assert.ok(membershipStatus(h,child,5).reason)
    declare(h,child,'')
    assert.ok(membershipStatus(h,child,6).unknown)
    declare(h,base,0)
    assert.ok(membershipStatus(h,child,6).reason)
    declare(h,child,3)
    assert.equal(h.memberships[child],undefined)
    reload(h)
  }
})

test('approval does not bypass rarity, spell, attribute or skill requirements',()=>{
  const h=hero({memberships:{swords:1,spells:1,pathfinder:1}})
  const rows=options(h,'classFeat6')
  assert.equal(rows.get(feat('Swordmaster Dedication')),'')
  assert.match(rows.get(feat('Spellmaster Dedication')),/фокусировки/)
  assert.equal(status(h,'classFeat2',feat('Pathfinder Agent Dedication')),'review')
  const key=feat('Ulfen Guard Dedication')
  declare(h,'ulfen',2)
  const check=ranks=>requirementsAt(h,calculatePF(h).c,2,new Set(),ranks,[])(key)
  assert.match(check({}),/Атлетика.*Запугивание/)
  assert.match(check({Атлетика:1}),/^Запугивание/)
  assert.match(check({Запугивание:2}),/^Атлетика/)
  assert.equal(check({Атлетика:1,Запугивание:2}),'')
  declare(h,'ulfen',3)
  assert.match(check({Атлетика:1,Запугивание:2}),/Гвардия.*3 ур/)
})

test('Magaambya keeps the branch, spells, tradition and expended slot while a rank is under review',()=>{
  const first=feat('Magaambyan Attendant Dedication'),speaker=feat('Halcyon Speaker Dedication')
  let h=hero({trained:['Мистицизм'],picks:{classFeat2:first,classFeat6:speaker},
    study:{classFeat2_branch:'2',classFeat2_tradition:'primal',classFeat6_tradition:'primal'}})
  assert.ok(selectSpell(h,'halcyon:book',0,'heal'))
  const i=calculatePF(h).magic.rows.findIndex(r=>r.archetype==='halcyon'&&r.key==='heal')
  assert.ok(castPF(h,i))
  const prior=structuredClone(h.magic.archetypes)
  assert.equal(h.picks.classFeat6,speaker)
  declare(h,'attendant',2)
  declare(h,'conversant',7)
  assert.equal(h.picks.classFeat2,first)
  assert.equal(h.pendingFeats.classFeat6,speaker)
  reload(h)
  declare(h,'conversant',6)
  editPF(h,'picks.classFeat6',speaker)
  assert.equal(h.picks.classFeat6,speaker)
  assert.deepEqual(h.magic.archetypes,prior)
  declare(h,'conversant','')
  declare(h,'attendant',0)
  h=readPF(JSON.parse(JSON.stringify(h)))
  assert.equal(h.pendingFeats.classFeat2,first)
  assert.equal(h.pendingFeats.classFeat6,speaker)
  assert.deepEqual(h.deferredMagic.halcyon.spent,['heal'])
  declare(h,'attendant',2)
  editPF(h,'picks.classFeat2',first)
  assert.equal(h.study.classFeat2_branch,'2')
  assert.equal(h.study.classFeat2_tradition,'primal')
  editPF(h,'picks.classFeat6',speaker)
  assert.deepEqual(h.magic.archetypes,prior)
  assert.equal(h.deferredStudy,undefined)
  assert.equal(h.deferredMagic,undefined)
  declare(h,'conversant',0)
  beginDay(h)
  declare(h,'conversant',5)
  editPF(h,'picks.classFeat6',speaker)
  assert.deepEqual(h.magic.archetypes.halcyon.spent,[''])
  reload(h)
})

test('suspended order choices survive import and only return for their original dedication',()=>{
  let h=hero({picks:{classFeat2:knight,classFeat8:minor,classFeat12:cross},study:{classFeat2_order:'Gate',classFeat12_crossOrder:'Pike'}})
  declare(h,'armiger',3)
  assert.ok(!h.study.classFeat2_order&&!h.study.classFeat12_crossOrder)
  h=readPF({...h,deferredStudy:{...h.deferredStudy,other:'bad',classFeat2_path:'fake'}})
  assert.deepEqual(h.deferredStudy,{classFeat2_order:'Gate',classFeat12_crossOrder:'Pike'})
  declare(h,'armiger',1)
  editPF(h,'picks.classFeat2',knight)
  editPF(h,'picks.classFeat8',minor)
  editPF(h,'picks.classFeat12',cross)
  assert.equal(h.study.classFeat2_order,'Gate')
  assert.equal(h.study.classFeat12_crossOrder,'Pike')
  declare(h,'armiger',0)
  editPF(h,'picks.classFeat2',feat('Pathfinder Agent Dedication'))
  assert.ok(!h.deferredStudy?.classFeat2_order&&!h.study.classFeat2_order)
  reload(h)
})

test('hostile, contradictory and unknown entries cannot create a membership or break reload',()=>{
  for(const memberships of [null,4,[],{passed:5,errant:5},{pathfinder:'3',spells:-1,knight:21,conversant:true,blades:[],passed:3.5,errant:NaN}]){
    assert.deepEqual(hero({memberships}).memberships,{})
  }
  const h=hero({memberships:JSON.parse('{"__proto__":1,"constructor":2,"pathfinder":4,"spells":3,"heroGod":20,"lions":0}')})
  for(const k of ['__proto__','constructor','unknown'])declare(h,k,1)
  assert.deepEqual(h.memberships,{pathfinder:4,heroGod:20,lions:0})
  editPF(h,'level',2)
  editPF(h,'profession','witch')
  assert.equal(h.memberships.pathfinder,4)
  assert.match(editor(h,calculatePF(h),{step:7}),/value="20" selected/)
  reload(h)
})

test('Hellknight titles are exclusive and test results neither grant armor nor enable an earlier promotion',()=>{
  const pass=feat('Hellknight Preferment'),mage=feat('Hellknight Signifer Preferment'),fail=feat('Hellknight-Errant')
  const h=hero({picks:{classFeat2:knight,classFeat6:pass,classFeat8:fail},memberships:{armiger:1,passed:6}})
  assert.equal(h.picks.classFeat6,pass)
  assert.equal(h.pendingFeats.classFeat8,fail)
  assert.match(options(h,'classFeat10').get(mage),/Несовместимо/)
  declare(h,'errant',4)
  assert.equal(h.memberships.errant,undefined)
  declare(h,'passed',7)
  assert.equal(h.pendingFeats.classFeat6,pass)
  declare(h,'passed','')
  declare(h,'errant',5)
  assert.match(options(h,'classFeat6').get(pass),/отказ или провал/)
  assert.equal(options(h,'classFeat6').get(fail),'')
  editPF(h,'picks.classFeat6',fail)
  declare(h,'errant','')
  assert.match(options(h,'classFeat8').get(pass),/Несовместимо/)
  assert.match(options(h,'classFeat8').get(mage),/Несовместимо/)
  reload(h)
})

test('twelve Hellknight orders grant the correct benefits through training without consuming extra slots',()=>{
  assert.equal(Object.keys(hellOrders).length,12)
  const benefits=new Set(Object.values(hellOrders).flatMap(([,a,b])=>[a,b]))
  assert.equal(benefits.size,18)
  for(const [key,[name,a,b]] of Object.entries(hellOrders)){
    const h=hero({picks:{classFeat2:knight,classFeat8:minor,classFeat12:major},study:{classFeat2_order:key}})
    const d=calculatePF(h)
    assert.equal(d.advanced.archetypes[0].count,2)
    assert.deepEqual(d.advanced.lines.map(x=>x[2]).filter(k=>benefits.has(k)),[a,b])
    for(const paper of [false,true]){
      const html=sheet(h,d,paper)
      assert.ok(html.includes(name))
      for(const k of [a,b])assert.ok(html.includes('pf/'+k))
    }
    reload(h)
  }
  const h=hero({picks:{classFeat2:knight,classFeat4:hellOrders.Gate[1],classFeat8:minor}})
  const rows=options(h,'classFeat4')
  for(const k of benefits)assert.ok(!rows.has(k))
  assert.equal(h.pendingFeats.classFeat4,hellOrders.Gate[1])
  assert.match(calculatePF(h).advanced.review.classFeat4,/Бонус ордена/)
  assert.equal(h.study.classFeat2_order,undefined)
  assert.match(sheet(h,calculatePF(h)),/Укажите орден/)
  assert.deepEqual(Object.keys(h.picks),['classFeat2','classFeat8'])
  reload(h)
})

test('cross-training selects different orders and collapses shared benefits',()=>{
  const h=hero({picks:{classFeat2:knight,classFeat8:minor,classFeat12:cross,classFeat14:cross,classFeat16:cross},
    study:{classFeat2_order:'Chain',classFeat12_crossOrder:'Scar',classFeat14_crossOrder:'Scar',classFeat16_crossOrder:'Chain'}})
  assert.equal(h.study.classFeat12_crossOrder,'Scar')
  assert.equal(h.study.classFeat14_crossOrder,undefined)
  assert.equal(h.study.classFeat16_crossOrder,undefined)
  assert.equal(calculatePF(h).advanced.lines.filter(x=>x[2]===hellOrders.Chain[1]).length,1)
  editPF(h,'study.classFeat14_crossOrder','Pike')
  editPF(h,'study.classFeat16_crossOrder','Gate')
  const has=k=>calculatePF(h).advanced.lines.some(row=>row[2]===k)
  assert.ok(has(hellOrders.Pike[1])&&has(hellOrders.Gate[1]))
  assert.ok(!has(hellOrders.Gate[2]))
  editPF(h,'study.classFeat2_order','Pike')
  assert.equal(h.study.classFeat14_crossOrder,undefined)
  assert.ok(has(hellOrders.Pike[1]))
  reload(h)
  editPF(h,'freeArchetype',1)
  assert.ok(moveArchetypes(h))
  assert.equal(h.study.archetypeFeat2_order,'Pike')
  assert.equal(h.study.archetypeFeat16_crossOrder,'Gate')
  reload(h)
})

test('Godling destiny is recorded separately and requires an actual accomplishment for the three myths',()=>{
  const base=feat('Godling Dedication'),h=hero({level:14})
  const keys=Object.keys(campaignFeats).filter(k=>featRules[k]?.membership==='heroGod')
  assert.equal(keys.length,3)
  assert.ok(campaignEditor(h).includes('Мифическая судьба · Божок'))
  assert.ok(!recordCampaignFeat(h,keys[0]))
  assert.ok(recordCampaignFeat(h,base))
  assert.match(campaignPreview(h,keys[0]),/membership.heroGod/)
  for(const k of keys)assert.ok(!recordCampaignFeat(h,k))
  declare(h,'heroGod',15)
  assert.match(campaignIssue(h,keys[0]),/15 ур/)
  declare(h,'heroGod',14)
  assert.ok(recordCampaignFeat(h,keys[0]))
  assert.deepEqual(h.picks,{})
  for(const paper of [true,false]){
    const html=sheet(h,calculatePF(h),paper)
    assert.match(html,/Достижение бога-героя/)
    assert.ok(html.includes('pf/'+keys[0]))
    assert.doesNotMatch(html,/undefined|NaN/)
  }
  declare(h,'heroGod','')
  assert.match(campaignIssue(h,keys[0]),/достижение/)
  assert.ok(recordCampaignFeat(h,base,true))
  assert.match(campaignIssue(h,keys[0]),/требуемую/)
  reload(h)
})
