import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {classes,classInfo} from '../pf2-play.js'
import {campaignFeats,featRules,archetypeRules} from '../pf2-tables.js'
import {advancement,requirementsAt} from '../pf2-advance.js'
import {calculatePF,createPF,readPF,editPF,campaignIssue,recordCampaignFeat as record} from '../pf2.js'
import {beastmaster as beast,undeadMaster as master,additionalCompanion as more,maturePack as mature} from '../pf2-companions.js'
import {campaignPreview,editor,sheet} from '../pf2-views.js'

const [undying,visage,sepulchral,lord,reborn,myth,call]=["db/xSYkYRKlSyLzPrH1","db/PxBQ4JdaPS2KTAG7","db/wnrlBkwVr8BSVAZt","db/DgYC8yxISZ6Dfmky","db/z74e0oQxRSiviC91","db/FQzAifYHaMd9Qf1R","db/VS28L98uFhr3j1HC"]
const incredible='db/aEws1NR19Lbu1Kio',special='db/bki36RiEM5FR4aiT',lead='db/Aeea44xyJqYArFun',scion='db/JbE823xBNt12IAD5'
const make=(props={})=>readPF({...createPF(),level:20,...props})
const again=h=>readPF(JSON.parse(JSON.stringify(h)))
const wizard=props=>make({profession:'wizard',legacySchool:'yes',...props})
const undead=picks=>make({legacyAlignment:'evil',picks:{classFeat2:master,...picks}})
const pick=(h,n,key)=>editPF(h,'picks.classFeat'+n,key)
const mark=(h,key,value)=>editPF(h,'qualification.'+key,value)
const choice=(h,n,k)=>{
  const d=calculatePF(h)
  return advancement(h,d.c,d.learned,d.folk,'classFeat'+n,true).find(row=>row.k===k)
}
const book={book:['spell1706'],bookRanks:[1]}
const grade=(h,n,prior,ranks={})=>requirementsAt(h,classInfo(h),n,new Set(prior),ranks,[4,4,4,4,4,4]).qualification

test('eight clauses on seven cards keep prerequisites separate from use reminders',()=>{
  const keys=[undying,visage,sepulchral,lord,reborn,myth,call]
  assert.deepEqual(keys.map(k=>featRules[k].qualification),['undead','undead','permanentUndead','united','reincarnated','specialized','undeadCall'])
  for(const key of keys){
    assert.ok(pfGuide.book.get('pf/'+key).fields.Требования)
    assert.equal(featRules[key].manual,undefined)
  }
  for(const k of [call,sepulchral])assert.equal(pfGuide.book.get('pf/'+k).fields['При применении'],featRules[k].onUse)
  assert.doesNotMatch(pfGuide.book.get('pf/'+call).fields.Требования,/останки/)
  for(const k of [more,mature,incredible,special,lead])assert.deepEqual(archetypeRules[k].paths,[beast,master])
  for(const [root,n] of [[lord,11],[scion,15]]){
    const cards=Object.entries(campaignFeats).filter(([,v])=>v.progression===campaignFeats[root].progression)
    assert.equal(cards.length,n)
    for(const [k,v] of cards)if(k!==root)assert.equal(v.requires,root)
  }
})

test('temporary summons meet only the first two checks and preserve the necromancy school requirement',()=>{
  const h=wizard({picks:{classFeat4:undying,classFeat12:visage,classFeat14:sepulchral},magic:book})
  for(const [n,k] of [[4,undying],[12,visage]])assert.match(choice(h,n,k).qualification.note,/Призыв нежити/)
  assert.equal(choice(h,14,sepulchral).qualification.unknown,true)
  assert.match(sheet(h,calculatePF(h),true),/в пределах 60 футов/)
  mark(h,'permanentUndead',0)
  assert.deepEqual(h.picks,{classFeat4:undying,classFeat12:visage})
  assert.equal(again(h).pendingFeats.classFeat14,sepulchral)
  const other=wizard({magic:book,legacySchool:'no'})
  assert.ok(choice(other,4,undying).reason)
  const cleric=make({profession:'cleric',font:'harm',deity:'db/22n3N47sqbqbDxbp',legacyAlignment:'evil'})
  assert.match(choice(cleric,4,undying).qualification.note,/Призыв нежити/)
})

test('an earlier permanent source also counts as control, a later one cannot unlock an earlier slot',()=>{
  const h=wizard()
  assert.equal(choice(h,4,undying).qualification.unknown,true)
  mark(h,'undead',5)
  assert.match(choice(h,4,undying).reason,/с 5 ур/)
  assert.equal(choice(h,12,visage).reason,'')
  mark(h,'permanentUndead',15)
  assert.match(choice(h,14,sepulchral).reason,/с 15 ур/)
  mark(h,'permanentUndead',3)
  assert.match(choice(h,4,undying).qualification.note,/Постоянный/)
  assert.equal(choice(h,14,sepulchral).reason,'')
  assert.deepEqual(again(h).qualifications,h.qualifications)
})

test('command feats are temporary evidence and an undead companion alone proves neither check',()=>{
  const h=wizard({qualifications:{undead:0,permanentUndead:0}})
  for(const feat of ['db/xYakFeP6olBsxpZN','db/1HvSkbUjqrIMXLiY','db/Tt6WVxyR4YjmvZLO','db/lBo4ddvo98PEUiIJ']){
    const check=grade(h,14,[feat])
    assert.match(check(undying).note,/Учтено/)
    assert.ok(check(sepulchral).reason)
  }
  for(const k of [undying,sepulchral])assert.ok(grade(h,14,[master,more])(k).reason)
})

test('Create Undead needs both a ritual grant and expert training in a primary skill',()=>{
  const h=wizard({qualifications:{permanentUndead:0}})
  for(const feat of ['feat3542','db/RDVkxam8T6khP1XX','db/reoylyGMDPl7H6L5','db/z3tH63RsLkVze82H']){
    assert.ok(grade(h,14,[feat],{Религия:1})(sepulchral).reason)
    for(const skill of ['Мистицизм','Оккультизм','Религия']){
      assert.match(grade(h,14,[feat],{[skill]:2})(sepulchral).summary,/Создание нежити/)
    }
  }
  const real=wizard({picks:{classFeat2:'db/5Cm2TYHzoO2DbQNM',classFeat6:'db/reoylyGMDPl7H6L5',classFeat14:sepulchral},
    increases:{3:'Мистицизм'},magic:book,qualifications:{permanentUndead:0}})
  assert.equal(real.picks.classFeat14,sepulchral)
  assert.match(choice(real,14,sepulchral).qualification.note,/Мрачный виртуоз/)
})

test('old calls survive reload and unrelated study choices until clarified, new calls require evidence',()=>{
  const h=undead({classFeat12:call})
  assert.equal(h.reviewCall,true)
  assert.equal(h.picks.classFeat12,call)
  assert.ok(choice(h,12,call).qualification.unknown)
  pick(h,4,mature)
  assert.equal(again(h).picks.classFeat12,call)
  const removed=again(h)
  pick(removed,12,'')
  assert.match(choice(removed,12,call).reason,/второй спутник/)
  mark(h,'undeadCall',0)
  assert.equal(h.reviewCall,undefined)
  assert.equal(h.pendingFeats.classFeat12,call)
  mark(h,'undeadCall','')
  assert.match(choice(h,12,call).reason,/второй спутник/)
  mark(h,'undeadCall',13)
  assert.match(choice(h,12,call).reason,/с 13 ур/)
  mark(h,'undeadCall',12)
  assert.equal(h.picks.classFeat12,undefined)
  pick(h,12,call)
  assert.equal(again(h).picks.classFeat12,call)
  const late=undead({classFeat12:call,classFeat14:more})
  assert.equal(late.pendingFeats.classFeat12,call)
  assert.equal(choice(late,16,call).reason,'')
})

test('the inactive companion anchor is a use reminder, never an inventory gate',()=>{
  const h=undead({classFeat4:more,classFeat6:mature,classFeat8:incredible,classFeat12:call,classFeat14:special,classFeat16:lead})
  const d=calculatePF(h)
  assert.equal(d.advanced.pack,0)
  assert.equal(d.advanced.undeadPack,2)
  assert.equal(h.study.classFeat4_master,master)
  assert.equal(h.picks.classFeat12,call)
  assert.equal(h.picks.classFeat16,lead)
  for(const html of [sheet(h,d,true),sheet(h,d),editor(h,d,{step:5})])assert.match(html,/останки или якорь/)
  assert.match(campaignIssue(h,lord),/разрешение ведущего/)
  assert.equal(record(h,lord),false)
  mark(h,'undeadUnion',1)
  assert.ok(record(h,lord))
  assert.equal(h.qualifications.united,'undead')
  assert.ok(record(h,myth))
  assert.equal(campaignIssue(again(h),myth),'')
  pick(h,4,'')
  assert.equal(h.pendingFeats.classFeat12,call)
  assert.equal(h.pendingFeats.classFeat16,lead)
  assert.equal(again(h).picks.classFeat12,undefined)
})

test('two dedications keep extra companions, maturity and their calls in the right pack',()=>{
  const old=make({trained:['Природа'],legacyAlignment:'evil',picks:{
    classFeat2:beast,classFeat4:mature,classFeat6:more,classFeat8:master,classFeat12:call
  }})
  assert.equal(again(old).reviewCall,true)
  assert.equal(calculatePF(old).advanced.undeadPack,1)
  assert.equal(choice(old,12,call).qualification.unknown,true)
  const h=make({trained:['Природа'],legacyAlignment:'evil',picks:{
    classFeat2:beast,classFeat4:mature,classFeat6:more,classFeat8:master,classFeat10:more,classFeat12:call
  },study:{classFeat10_master:master}})
  const {pack,undeadPack}=calculatePF(h).advanced
  assert.deepEqual([pack,undeadPack],[2,2])
  assert.equal(h.picks.classFeat12,call)
  editPF(h,'study.classFeat10_master',beast)
  assert.equal(h.pendingFeats.classFeat12,call)
  assert.equal(calculatePF(h).advanced.pack,3)
  assert.equal(calculatePF(h).advanced.undeadPack,1)
  assert.equal(choice(h,16,lead).reason,'')
  const other=make({trained:['Природа'],legacyAlignment:'evil',picks:{
    classFeat2:master,classFeat4:mature,classFeat6:more,classFeat8:incredible,classFeat10:beast,classFeat12:more,classFeat14:more
  },study:{classFeat12_master:beast,classFeat14_master:beast}})
  assert.equal(choice(other,16,lead).reason,'')
  pick(other,6,'')
  assert.equal(calculatePF(other).advanced.pack,3)
  assert.match(choice(other,16,lead).reason,/два спутника-нежити/)
})

test('animal progression earns a bond, losing its specialization warns without deleting either award',()=>{
  const h=make({trained:['Природа'],picks:{classFeat2:beast,classFeat4:mature,classFeat8:incredible,classFeat14:special}})
  const slots={...h.picks}
  assert.ok(record(h,lord))
  assert.ok(record(h,myth))
  assert.equal(h.qualifications.united,'animal')
  assert.deepEqual(h.picks,slots)
  pick(h,14,'')
  assert.deepEqual(again(h).campaignFeats,[lord,myth])
  assert.match(campaignIssue(h,myth),/специализация/)
  assert.match(sheet(h,calculatePF(h),true),/Нужна специализация/)
  pick(h,14,special)
  assert.equal(campaignIssue(h,myth),'')
  mark(h,'united','')
  assert.match(campaignIssue(again(h),lord),/Выберите спутника/)
  assert.ok(campaignIssue(h,myth))
  mark(h,'united','animal')
  assert.equal(campaignIssue(h,myth),'')
})

test('an advanced construct can be united but its specialization needs a separate ruling',()=>{
  const innovation=classes.inventor.paths[0][1].find(row=>row[2]==='Construct Innovation')[0]
  const h=make({profession:'inventor',paths:{'inventor-innovation':innovation}})
  assert.equal(record(h,lord),false)
  pick(h,4,'db/cTR67ZKDD1EKntXw')
  assert.ok(record(h,lord))
  assert.equal(h.qualifications.united,'construct')
  assert.equal(record(h,myth),false)
  assert.match(campaignPreview(h,myth),/специализац/)
  mark(h,'constructSpecial',19)
  assert.ok(campaignIssue(h,myth))
  mark(h,'award-'+myth,19)
  assert.ok(record(h,myth))
  assert.equal(campaignIssue(again(h),myth),'')
  record(h,lord,true)
  assert.equal(h.qualifications.constructSpecial,undefined)
  assert.equal(h.qualifications.united,undefined)
  assert.ok(campaignIssue(h,myth))
})

test('a late companion cannot replace the saved bond or lend its specialization to a construct',()=>{
  const h=make({partners:{animal:{externalAt:13,stage:4},construct:{externalAt:6,stage:3}}})
  mark(h,'award-'+lord,14)
  assert.match(campaignIssue(h,lord),/Выберите спутника/)
  mark(h,'united','animal')
  assert.ok(record(h,lord))
  assert.ok(record(h,myth))
  mark(h,'award-'+lord,12)
  assert.match(campaignIssue(h,lord),/Прежний спутник/)
  assert.equal(again(h).qualifications.united,'animal')
  mark(h,'united','construct')
  assert.equal(campaignIssue(h,lord),'')
  assert.match(campaignIssue(h,myth),/специализац/)
  mark(h,'constructSpecial',18)
  assert.equal(campaignIssue(h,myth),'')
  mark(h,'award-'+lord,19)
  assert.match(campaignIssue(h,myth),/позже/)
  mark(h,'united','animal')
  assert.equal(h.qualifications.constructSpecial,undefined)
})

test('a familiar or an incredible animal can reincarnate after Heroic Scion, a profile alone cannot',()=>{
  const witch=make({profession:'witch'})
  assert.equal(record(witch,reborn),false)
  assert.ok(record(witch,scion))
  assert.ok(record(witch,reborn))
  assert.equal(again(witch).qualifications.reincarnated,'familiar')
  for(const stage of [1,2,3]){
    const h=make({partners:{animal:{externalAt:14,stage}}})
    assert.ok(record(h,scion))
    assert.equal(record(h,reborn),stage>=2)
    if(stage>=2)assert.equal(h.qualifications.reincarnated,'animal')
  }
  const h=make({partners:{animal:{stage:5}}})
  assert.equal(record(h,lord),false)
  assert.ok(record(h,scion))
  assert.equal(record(h,reborn),false)
})

test('invalid companion kinds, cross-quest fields and impossible levels do not survive import',()=>{
  const h=make({qualifications:{united:'familiar',reincarnated:'construct',undeadUnion:2,undeadCall:-1,undead:22,permanentUndead:'1',
    constructSpecial:1.5,['award-'+lord]:11,['award-'+myth]:17,['award-'+scion]:12,['award-'+reborn]:14}})
  assert.deepEqual(h.qualifications,{['award-'+reborn]:14})
})
