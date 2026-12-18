import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {featRules,orderWeapons,weapons} from '../pf2-tables.js'
import {advancement,requirementsAt} from '../pf2-advance.js'
import {classInfo} from '../pf2-play.js'
import {createPF,readPF,calculatePF,editPF} from '../pf2.js'
import {topicKey,validQualification} from '../pf2-qualifications.js'
import {advancePicker,editor,sheet} from '../pf2-views.js'

const [toxin,blood,wings,claws,tail,ambush,efficient,historian,golem,hell]=["feat5706","feat8089","db/c3JnbVKag8I19OA1","db/q2Njx3zvDg2IM2sJ","db/LKHfdSmIg8ZNWDyc","db/knrawm4bMbDL9XS3","db/MWjbG8L5JWg888kJ","db/oKjyD46NmkKx1OvO","db/MxNb97qr1yMhbjiP","db/J5s7NeFHYuFSdhrX"]
const knight='db/qhs0mWbaLKsdckZX',title='db/oNh2vedij8xbDbph'
const make=(props={})=>readPF({...createPF(),level:20,...props})
const again=h=>readPF(JSON.parse(JSON.stringify(h)))
const pick=(h,n,key)=>editPF(h,'picks.classFeat'+n,key)
const mark=(h,key,value)=>editPF(h,'qualification.'+key,value)
const slot=(h,id)=>calculatePF(h).advanced.timeline.find(row=>row.id===id).qualification
function option(h,id,k){
  const d=calculatePF(h)
  return advancement(h,d.c,d.learned,d.folk,id,true).find(r=>r.k===k)
}
const check=(h,n,prior=[],ranks={},study={})=>requirementsAt(h,classInfo(h),n,new Set(prior),ranks,[4,4,4,4,4,4],{},new Set(),study)

test('ten qualifying clauses keep source requirements and distinct checks',()=>{
  const keys=[toxin,blood,wings,claws,tail,ambush,efficient,historian,golem,hell]
  for(const key of keys){
    assert.ok(pfGuide.book.get('pf/'+key).fields.Требования)
    assert.equal(featRules[key].manual,undefined)
  }
  assert.deepEqual(keys.map(k=>featRules[k].qualification),['toxin','plane','wings','claws','appendage','terrain','terrain','orc','grafter','orderWeapon'])
  const entry=pfGuide.book.get('pf/'+golem)
  assert.match(entry.fields.Требования,/и в Мистицизме, и в Ремесле/)
  assert.match(entry.name,/трансплантолога/)
  assert.match(entry.otherName,/трансплатолога/)
})

test('permanent wings exist before flight speed, while temporary divine flight is insufficient',()=>{
  for(const ancestry of ['strix','dragonet']){
    const h=make({ancestry,qualifications:{wings:0},picks:{classFeat2:wings}})
    assert.equal(h.picks.classFeat2,wings)
    assert.match(slot(h,'classFeat2').note,/Учтено/)
  }
  const h=make({heritage:'nephilim',picks:{ancestryFeat9:'feat4560',ancestryFeat17:'feat4566'},qualifications:{wings:0}})
  assert.match(option(h,'classFeat10',wings).reason,/крылья/)
  assert.equal(option(h,'classFeat18',wings).reason,'')
  assert.match(option(h,'classFeat18',wings).qualification.note,/Вечные крылья/)
  for(const key of ['feat2536','feat5621','feat5738','feat9639'])assert.equal(check(h,20,[key])(wings),'')
})

test('claws, talons and chosen animal attacks count only for the corresponding feature',()=>{
  for(const [ancestry,heritage] of [['catfolk','h313'],['tengu','h359'],['strix','db/MUujYQYWg6PNVaaN'],['lizardfolk','h340']]){
    const h=make({ancestry,heritage,qualifications:{claws:0},picks:{classFeat2:claws}})
    assert.equal(h.picks.classFeat2,claws,ancestry)
    assert.match(slot(h,'classFeat2').note,/когтями/)
  }
  for(const [attack,expected] of [['claw',claws],['talon',claws],['wing',wings],['tail',tail],['jaws',null]]){
    const h=make({ancestry:'awakened-animal',heritage:'h289',study:{heritage_attack:attack},qualifications:{claws:0,wings:0,appendage:0}})
    assert.equal(h.study.heritage_attack,attack)
    for(const k of [claws,wings,tail])assert.equal(!option(h,'classFeat2',k).reason,k===expected,attack)
  }
})

test('dated grafts distinguish missing information, a later acquisition and an explicit refusal',()=>{
  for(const [key,feat] of [['wings',wings],['claws',claws],['appendage',tail]]){
    const h=make({picks:{classFeat2:feat}})
    assert.ok(slot(h,'classFeat2').unknown)
    assert.match(sheet(h,calculatePF(h),true),/Уточните условие/)
    mark(h,key,3)
    assert.equal(h.pendingFeats.classFeat2,feat)
    assert.equal(h.picks.classFeat2,undefined)
    assert.match(calculatePF(h).advanced.review.classFeat2,/с 3 ур.*2 ур/)
    assert.equal(option(h,'classFeat4',feat).reason,'')
    mark(h,key,0)
    assert.match(option(h,'classFeat4',feat).reason,/Нет/)
    mark(h,key,2)
    assert.equal(again(h).pendingFeats.classFeat2,feat)
    pick(h,2,feat)
    assert.equal(h.picks.classFeat2,feat)
    mark(h,key,'')
    assert.ok(slot(again(h),'classFeat2').unknown)
  }
})

test('prehensile tongue or tail qualifies before the dedication and a suspended lash cannot qualify itself',()=>{
  for(const props of [{ancestry:'tripkee',heritage:'h363'},{ancestry:'vanara'}]){
    const h=make({...props,picks:{classFeat2:tail},qualifications:{appendage:0}})
    assert.equal(h.picks.classFeat2,tail)
    assert.match(slot(h,'classFeat2').note,/язык|хвост/)
  }
  const h=make({picks:{classFeat2:tail},study:{classFeat2_lash:'tail'}})
  mark(h,'appendage',0)
  assert.equal(h.deferredStudy.classFeat2_lash,'tail')
  const copy=again(h)
  assert.equal(copy.study.classFeat2_lash,undefined)
  assert.match(option(copy,'classFeat2',tail).reason,/Нет/)
  mark(copy,'appendage',1)
  pick(copy,2,tail)
  assert.equal(copy.study.classFeat2_lash,'tail')
})

test('Absorb Toxin excludes either immunity at acquisition, never ordinary poison resistance',()=>{
  const h=make({ancestry:'tripkee',heritage:'h363',picks:{ancestryFeat9:toxin}})
  assert.deepEqual(slot(h,'ancestryFeat9').fields.map(f=>f.key),['poison','disease'])
  mark(h,'poison',0)
  assert.ok(slot(h,'ancestryFeat9').unknown)
  mark(h,'disease',0)
  assert.equal(slot(h,'ancestryFeat9').unknown,false)
  assert.equal(check(h,9,['db/0lieFKdwgNVXep7u'])(toxin),'')
  assert.match(check(h,20,['db/AE1td51wdCoBuBDm'])(toxin),/иммунитет/)
  for(const key of ['poison','disease']){
    const copy=again(h)
    mark(copy,key,10)
    assert.equal(copy.picks.ancestryFeat9,toxin)
    assert.match(check(copy,13)(toxin),/Иммунитет/)
    mark(copy,key,9)
    assert.equal(again(copy).pendingFeats.ancestryFeat9,toxin)
    mark(copy,key,0)
    editPF(copy,'picks.ancestryFeat9',toxin)
    assert.equal(copy.picks.ancestryFeat9,toxin)
  }
})

test('Ascendant Blood uses the actual exemplar and retains spent gifts',()=>{
  const base={heritage:'dragonblood',picks:{ancestryFeat17:blood}}
  const none=make(base)
  assert.ok(slot(none,'ancestryFeat17').dragon)
  assert.match(advancePicker(none,calculatePF(none),'ancestryFeat17'),/Дракон-предок/)
  assert.ok(!none.magic?.gifts?.length)
  for(const [dragon,plane] of [['empyreal','Небеса'],['diabolic','Ад']]){
    const h=make({...base,ancestryFeat:'feat5727',dragon})
    assert.ok(slot(h,'ancestryFeat17').summary.includes(plane))
  }
  const h=make({...base,ancestryFeat:'feat5730',dragon:'adamantine'})
  mark(h,'plane-adamantine',1)
  assert.equal(slot(h,'ancestryFeat17').unknown,false)
  editPF(h,'dragon','bog')
  assert.ok(slot(h,'ancestryFeat17').unknown)
  mark(h,'plane-bog',0)
  assert.equal(h.pendingFeats.ancestryFeat17,blood)
  assert.ok(!h.magic?.gifts?.length)
  editPF(h,'dragon','adamantine')
  editPF(h,'picks.ancestryFeat17',blood)
  h.magic.gifts[0].used=1
  mark(h,'plane-adamantine',0)
  editPF(h,'dragon','bog')
  assert.equal(h.dragon,'adamantine')
  assert.equal(again(h).magic.gifts[0].used,1)
  assert.equal(h.qualifications['plane-adamantine'],1)
})

const military='Знание · Военное дело',woods='Знание · Леса',garden='Знание · Сады'
test('matched Lore auto-selects trained subjects and preserves the Constitution requirement',()=>{
  const h=make({trained:['Знание · Орки',woods],picks:{classFeat2:historian,skillFeat4:ambush,skillFeat6:efficient}})
  assert.equal(h.study.classFeat2_topic,'Знание · Орки')
  assert.equal(h.study.skillFeat4_topic,woods)
  assert.equal(h.study.skillFeat6_topic,woods)
  assert.deepEqual(again(h).study,h.study)
  for(const name of ['Белькзен','Белкзена','Орки','Знания орочьего пантеона']){
    const fn=check(h,2,[],{['Знание · '+name]:1})
    assert.equal(fn(historian),'')
    assert.ok(!fn.qualification(historian).unknown)
  }
  const frail=make({free:[0,1,3,4],folk:[0,1],trained:['Знание · Орки']})
  assert.match(option(frail,'classFeat2',historian).reason,/Телосложение/)
  assert.match(check(h,4,[],{[woods]:0})(ambush),/Знание/)
})

test('confirmation belongs to that Lore and its purpose, never to a replacement or a later skill',()=>{
  const key=topicKey('terrain',military)
  const h=make({picks:{skillFeat4:ambush,skillFeat6:efficient},study:{skillFeat4_topic:military}})
  assert.ok(slot(h,'skillFeat4').unknown)
  mark(h,key,1)
  assert.equal(h.study.skillFeat6_topic,military)
  assert.equal(slot(h,'skillFeat4').unknown,false)
  assert.ok(option(h,'classFeat2',historian).qualification.unknown)
  assert.ok(check(h,4,[],{[garden]:1}).qualification(ambush).unknown)
  mark(h,key,0)
  assert.equal(h.pendingFeats.skillFeat4,ambush)
  assert.equal(h.pendingFeats.skillFeat6,efficient)
  assert.equal(h.deferredStudy.skillFeat4_topic,military)
  const copy=again(h)
  mark(copy,key,'')
  editPF(copy,'picks.skillFeat4',ambush)
  assert.equal(copy.study.skillFeat4_topic,military)
  assert.ok(slot(copy,'skillFeat4').unknown)
  const later=make({ancestry:'surki',heritage:'h309',ancestryFeat:'feat5387',
    picks:{ancestryFeat5:'feat5386',skillFeat4:ambush,skillFeat6:efficient},
    qualifications:{[key]:0,[topicKey('terrain','Знание · Сурки')]:1}})
  assert.equal(later.pendingFeats.skillFeat4,ambush)
  assert.equal(later.study.skillFeat6_topic,'Знание · Сурки')
})

test('legacy chosen Lore survives an automatic match and can be individually approved or changed',()=>{
  const h=make({trained:[garden,woods],picks:{skillFeat4:ambush},study:{skillFeat4_topic:garden}})
  assert.equal(h.study.skillFeat4_topic,garden)
  assert.ok(slot(h,'skillFeat4').unknown)
  mark(h,topicKey('terrain',garden),1)
  assert.equal(slot(h,'skillFeat4').unknown,false)
  assert.equal(again(h).study.skillFeat4_topic,garden)
  editPF(h,'study.skillFeat4_topic',woods)
  assert.equal(h.study.skillFeat4_topic,woods)
  assert.match(editor(h,calculatePF(h),{step:5}),/Другие темы Знания/)
  mark(h,topicKey('terrain',garden),0)
  assert.equal(h.study.skillFeat4_topic,woods)
  assert.equal(h.picks.skillFeat4,ambush)
})

test('Lore field keys survive punctuation, quotes, malformed input and JSON without injecting markup',()=>{
  const name='Знание · Горы "А.Б." и долины',key=topicKey('terrain',name)
  assert.doesNotMatch(key,/[".]/)
  assert.doesNotThrow(()=>topicKey('terrain','Знание · \ud800'))
  const h=make({trained:[name],picks:{skillFeat4:ambush}})
  mark(h,key,1)
  assert.equal(again(h).qualifications[key],1)
  assert.equal(h.study.skillFeat4_topic,name)
  const html=editor(h,calculatePF(h),{step:5})
  assert.ok(html.includes('data-key="qualification.'+key+'"'))
  assert.doesNotMatch(html,/Горы "А.Б."/)
  const invalid=JSON.parse('{"__proto__":1,"constructor":0,"claws":"3","wings":21,"poison":-1,"disease":0.5,"plane-unknown":1,"terrain-%XX":1,"orc-":1,"grafter":3}')
  assert.deepEqual(make({qualifications:invalid}).qualifications,{grafter:3})
  assert.deepEqual(make({qualifications:[1,2]}).qualifications,{})
  mark(h,key+'.extra',0)
  assert.equal(h.qualifications[key],1)
})

test('Golem Grafter requires both experts on one participant and grants HP only while active',()=>{
  const base={level:8,heritage:'versatile',trained:['Мистицизм','Ремесло'],picks:{classFeat8:golem},qualifications:{grafter:0}}
  const skilled=make({...base,heritage:'skilled',skilled:'Мистицизм',increases:{3:'Ремесло'}})
  assert.equal(skilled.picks.classFeat8,golem)
  const own=make({...base,increases:{3:'Мистицизм',5:'Ремесло'}})
  assert.equal(own.picks.classFeat8,golem)
  for(const skill of base.trained){
    const h=make({...base,increases:{3:skill}})
    assert.equal(h.pendingFeats.classFeat8,golem)
    assert.equal(calculatePF(h).hp,calculatePF(own).hp-8)
    mark(h,'grafter',9)
    assert.match(option(h,'classFeat8',golem).reason,/с 9 ур/)
    mark(h,'grafter',8)
    assert.equal(h.picks.classFeat8,undefined)
    pick(h,8,golem)
    assert.equal(calculatePF(h).hp,calculatePF(own).hp)
    mark(h,'grafter',0)
    assert.equal(again(h).pendingFeats.classFeat8,golem)
    assert.equal(calculatePF(h).hp,calculatePF(own).hp-8)
  }
  const later=make({...base,level:12,increases:{3:'Мистицизм',9:'Ремесло'}})
  assert.equal(later.pendingFeats.classFeat8,golem)
  assert.equal(option(later,'classFeat10',golem).reason,'')
})

const orderHero=order=>make({level:12,picks:{classFeat2:knight,classFeat6:title},study:{classFeat2_order:order}})
test('Hell’s Armaments uses the primary order and the expert rank of any one favored weapon',()=>{
  assert.equal(Object.keys(orderWeapons).length,9)
  assert.equal(new Set(Object.values(orderWeapons).flat()).size,13)
  for(const order of Object.keys(orderWeapons)){
    const h=orderHero(order)
    pick(h,12,hell)
    assert.equal(h.picks.classFeat12,hell,order)
    assert.ok(orderWeapons[order].some(k=>slot(h,'classFeat12').summary.includes(weapons[k].name)))
    assert.ok(check(h,12,[knight],{},{classFeat2_order:order})(hell))
  }
  const wizard=make({profession:'wizard',level:12})
  for(const order of Object.keys(orderWeapons)){
    const study={classFeat2_order:order,classFeat10_crossOrder:'Gate'}
    const fn=check(wizard,12,[title],{},study)
    const simple=['Gate','Godclaw','Pike','Scourge'].includes(order)
    assert.equal(!fn(hell),simple,order)
    if(!simple)assert.match(fn(hell),/Эксперт/)
  }
  assert.ok(check(wizard,12,[title],{},{classFeat8_crossOrder:'Gate'}).qualification(hell).unknown)
})

test('only unlisted orders allow a GM weapon, and approval never grants the rank',()=>{
  const wizard=make({profession:'wizard',level:12})
  for(const order of ['Glyph','Scar','Wall']){
    const key='weapon-'+order,rule=()=>check(wizard,12,[title],{},{classFeat2_order:order})
    assert.ok(rule().qualification(hell).unknown)
    mark(wizard,key,'gear/sword')
    assert.match(rule()(hell),/Длинный меч/)
    mark(wizard,key,'gear/dagger')
    assert.equal(rule()(hell),'')
    assert.equal(again(wizard).qualifications[key],'gear/dagger')
  }
  for(const [key,value] of [['weapon-Gate','gear/sword'],['weapon-Wall','__proto__'],['weapon-Wall','db/yY0OkkshPrsoRkAh'],['weapon-Unknown','gear/dagger']]){
    assert.equal(validQualification(key,value),false)
  }
  const h=orderHero('Glyph')
  mark(h,'weapon-Glyph','gear/sword')
  pick(h,12,hell)
  assert.match(slot(h,'classFeat12').summary,/Длинный меч/)
  editPF(h,'study.classFeat2_order','Wall')
  assert.ok(slot(h,'classFeat12').unknown)
  editPF(h,'study.classFeat2_order','Gate')
  assert.match(slot(h,'classFeat12').summary,/Кинжал/)
})
