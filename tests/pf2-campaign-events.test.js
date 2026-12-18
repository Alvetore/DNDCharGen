import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {createPF,readPF,editPF,calculatePF,beginDay} from '../pf2.js'
import {classInfo} from '../pf2-play.js'
import {requirementsAt,advancement} from '../pf2-advance.js'
import {eventLabels,featRules,abilities,otherCasting} from '../pf2-tables.js'
import {readEvents,eventConflict,eventStatus} from '../pf2-membership.js'
import {advancePicker,editor,sheet} from '../pf2-views.js'

const vampire='db/I5hzE0XT2BsjatS3',curse='db/LJzk4Xxxs9IlbWz6',numb='talent6494'
const were='db/AfreuohzCrdqJdRt',mending='db/oHRCNciSjIBz4xqe',terrify='db/rAUNZfiulXh4zcm6'
const wild='db/U9mK9TXbGriGeMOW',rend='db/9gEVyUjYrDLUWieq',ferocity='db/P10KdjTbRcgXG0JM'
const aldori='db/pI97a5xSg4LbBY1g',sword='db/BEgz2GnG2MKmmaZX',exile='db/i8lCqWJDng4c3Cgp'
const gunner='db/L1gD3VMD5X9JNJzE',lich='db/peUBtdoG5LyVaf5g'
const hero=(options={})=>readPF({...createPF(),level:20,...options})
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))
const mark=(h,key,value)=>editPF(h,'event.'+key,value)
const pick=(h,n,key)=>editPF(h,'picks.classFeat'+n,key)
function reason(h,slot,k){
  const d=calculatePF(h)
  return advancement(h,d.c,d.learned,d.folk,slot,true).find(row=>row.k===k).reason
}
const at=(h,n,k)=>reason(h,'classFeat'+n,k)
const state=(h,slot,k)=>advancePicker(h,calculatePF(h),slot).split('data-advance="'+k+'"')[1]?.match(/data-state="(\w+)"/)?.[1]

test('all 30 dated clauses keep missing marks open and check every independent step',()=>{
  const rules=Object.entries(featRules).filter(([,r])=>r.events)
  assert.equal(rules.length,30)
  assert.equal(Object.keys(eventLabels).length,34)
  assert.deepEqual(new Set(rules.flatMap(([,r])=>r.events)),new Set(Object.keys(eventLabels)))
  for(const [k,r] of rules){
    assert.ok(pfGuide.book.get('pf/'+k)?.fields.Требования,k)
    const h=hero({profession:k===lich?'wizard':'fighter'})
    const [,level,,,requirements]=abilities[k]
    const earlier=new Set(requirements.map(([key])=>key).filter(key=>abilities[key]))
    const check=()=>requirementsAt(h,classInfo(h),level,earlier,{'Оккультизм':1,'Природа':1,'Ремесло':2},[])(k)
    assert.equal(check(),'',k)
    for(const key of r.events){
      assert.ok(eventStatus(h,key,level,r.withoutEvent).unknown)
      mark(h,key,0)
      assert.equal(!!check(),!r.withoutEvent,k+' absent')
      if(level<20){
        mark(h,key,level+1)
        assert.equal(!!check(),!r.withoutEvent,k+' late')
      }
      mark(h,key,level)
      assert.equal(!!check(),!!r.withoutEvent,k+' on time')
      if(r.withoutEvent)mark(h,key,0)
    }
    assert.equal(check(),'',k)
    assert.deepEqual(reload(h).events,h.events)
  }
})

test('prior death follows from each cause, never the reverse or a backdated inference',()=>{
  for(const key of ['vampire','zombie','mummy','ghost','ghoul']){
    const h=hero({events:{[key]:4}})
    assert.equal(eventStatus(h,'died',4).via,eventLabels[key])
    assert.equal(eventStatus(h,'died',3).unknown,true)
    assert.ok(eventConflict(h.events,'died',0))
    assert.ok(eventConflict(h.events,'died',6))
    mark(h,'died',1)
    assert.equal(eventStatus(h,'died',1).from,1)
    mark(h,key,'')
    assert.ok(eventStatus(h,key,10).unknown)
    assert.equal(eventStatus(h,'died',4).from,1)
  }
  const h=hero({events:{died:0}})
  assert.match(at(h,2,vampire),/уже умирал/)
  mark(h,'vampire',2)
  assert.deepEqual(h.events,{died:0})
  assert.equal(eventStatus(h,'lichRitual',12).unknown,true)
})

test('Numb to Death still needs Diehard, even with dated evidence of death',()=>{
  const h=hero({events:{vampire:2}})
  assert.ok(reason(h,'generalFeat7',numb))
  editPF(h,'picks.generalFeat3','talent5140')
  assert.equal(state(h,'generalFeat7',numb),'ready')
  editPF(h,'picks.generalFeat7',numb)
  assert.equal(h.picks.generalFeat7,numb)
  mark(h,'vampire','')
  assert.equal(h.picks.generalFeat7,numb)
  assert.equal(state(h,'generalFeat7',numb),'review')
  mark(h,'died',8)
  assert.equal(h.pendingFeats.generalFeat7,numb)
  assert.match(reason(h,'generalFeat7',numb),/с 8 ур.*7 ур/)
  mark(h,'died',7)
  const saved=reload(h)
  assert.equal(saved.pendingFeats.generalFeat7,numb)
  assert.equal(reason(saved,'generalFeat7',numb),'')
  editPF(saved,'picks.generalFeat7',numb)
  assert.equal(saved.picks.generalFeat7,numb)
})

test('a werecreature uses one curse history for both branches and general curse access',()=>{
  const h=hero({picks:{classFeat2:were},study:{classFeat2_shape:'weretiger'}})
  for(const k of [mending,terrify])assert.equal(state(h,'classFeat8',k),'review')
  mark(h,'curse',0)
  assert.equal(state(h,'classFeat8',mending),'ready')
  assert.ok(at(h,8,terrify))
  mark(h,'wereCurse',3)
  assert.deepEqual(h.events,{curse:0})
  mark(h,'curse',1)
  assert.equal(state(h,'classFeat8',mending),'review')
  mark(h,'wereCurse',0)
  assert.equal(at(h,8,mending),'')
  assert.ok(at(h,8,terrify))
  pick(h,8,mending)
  mark(h,'wereCurse',9)
  assert.equal(h.picks.classFeat8,mending)
  assert.ok(at(h,8,terrify))
  assert.equal(at(h,10,terrify),'')
  mark(h,'wereCurse',2)
  assert.equal(h.pendingFeats.classFeat8,mending)
  assert.match(at(h,8,mending),/отсутствие проклятия/)
  assert.equal(h.study.classFeat2_shape,'weretiger')
  mark(h,'curse','')
  assert.equal(eventStatus(h,'curse',2).via,eventLabels.wereCurse)
  const other=hero({events:h.events})
  assert.equal(at(other,2,curse),'')
  assert.equal(state(other,'classFeat2',curse),'review') // rare access still needs the GM
})

test('wild mimic records each observed ability separately and never grants the underlying dedication',()=>{
  const h=hero({trained:['Природа'],events:{rend:3,ferocity:6}})
  assert.ok(requirementsAt(h,classInfo(h),4,new Set(),{},[])(rend))
  pick(h,2,wild)
  assert.equal(at(h,4,rend),'')
  assert.match(at(h,4,ferocity),/с 6 ур/)
  assert.equal(at(h,6,ferocity),'')
  pick(h,4,rend)
  pick(h,6,ferocity)
  mark(h,'rend',0)
  assert.equal(h.pendingFeats.classFeat4,rend)
  assert.equal(h.picks.classFeat6,ferocity)
  assert.equal(eventStatus(h,'electric',20).unknown,true)
  assert.deepEqual(reload(h),h)
})

test('lich ritual and soul cage are independent, inventory alone cannot prove authorship or cast rank',()=>{
  const h=hero({profession:'wizard',trained:['Ремесло'],increases:{3:'Ремесло'},bag:{'db/qFVPeeJ70B1u2n81':1},events:{lichRitual:12,soulCage:0}})
  assert.match(at(h,12,lich),/клетку души/)
  mark(h,'soulCage',12)
  assert.equal(at(h,12,lich),'')
  pick(h,12,lich)
  mark(h,'lichRitual',13)
  assert.equal(h.pendingFeats.classFeat12,lich)
  assert.equal(at(h,14,lich),'')
  assert.ok(at(hero({events:h.events}),14,lich))
  editPF(h,'ancestry','skeleton')
  assert.match(at(h,14,lich),/живой герой/)
})

test('Beast Gunner verifies ownership and hunt, keeps a suspended spell list, attribute and tradition',()=>{
  const tier=otherCasting[gunner].basic
  const h=hero({profession:'wizard',level:14,trained:['Ремесло'],events:{beastGun:9,hunt:11},
    picks:{classFeat12:gunner,classFeat14:tier},study:{classFeat12_attribute:'5',classFeat12_tradition:'primal'}})
  const spells=h.magic.archetypes.gunner
  spells.spent[0]=spells.book[0]
  mark(h,'hunt',0)
  assert.equal(h.pendingFeats.classFeat12,gunner)
  assert.equal(h.pendingFeats.classFeat14,tier)
  assert.equal(h.magic.archetypes,undefined)
  assert.match(at(h,12,gunner),/честной охоте/)
  assert.deepEqual(h.deferredMagic.gunner.spent,spells.spent)
  const saved=reload(h)
  mark(saved,'hunt',12)
  mark(saved,'beastGun',13)
  assert.match(at(saved,12,gunner),/владел чудовищным оружием/)
  mark(saved,'beastGun',10)
  assert.equal(saved.picks.classFeat12,undefined)
  pick(saved,12,gunner)
  assert.equal(saved.study.classFeat12_attribute,'5')
  assert.equal(saved.study.classFeat12_tradition,'primal')
  assert.deepEqual(saved.magic.archetypes.gunner.ranks,[])
  pick(saved,14,tier)
  assert.deepEqual(saved.magic.archetypes.gunner.book,spells.book)
  assert.deepEqual(saved.magic.archetypes.gunner.spent,spells.spent)
  assert.equal(saved.deferredStudy,undefined)
  beginDay(h)
  assert.ok(h.deferredMagic.gunner.spent.every(k=>!k))
})

test('Aldori history may include an oath and a breach, but both capstones cannot coexist',()=>{
  const h=hero({freeArchetype:true,picks:{classFeat2:aldori},events:{aldoriName:2,swordpact:3,aldoriDuel:0,forsaken:20}})
  assert.match(at(h,20,sword),/Победил в поединке/)
  assert.equal(at(h,20,exile),'')
  mark(h,'aldoriDuel',20)
  for(const [a,b] of [[sword,exile],[exile,sword]]){
    const copy=reload(h)
    pick(copy,20,a)
    assert.equal(copy.picks.classFeat20,a)
    assert.match(reason(copy,'archetypeFeat20',b),/Несовместимо/)
    editPF(copy,'picks.archetypeFeat20',b)
    assert.equal(copy.pendingFeats.archetypeFeat20,b)
    assert.equal(copy.picks.classFeat20,a)
    assert.equal(copy.picks.archetypeFeat20,undefined)
    assert.deepEqual(reload(copy),copy)
  }
})

test('other requirements including language, Occultism and firearm training survive the conversion',()=>{
  const h=hero({profession:'wizard',events:{saumen:1,duel:2,hunt:3,beastGun:4}})
  const pact='db/BVxcuJ5TWfN1px4L',psychic='db/xKKyS9nEQqolJ0SF'
  assert.deepEqual(featRules[pact].profile,['eitherLanguage','erutaki','jotun'])
  assert.deepEqual(featRules[pact].events,['saumen'])
  const check=requirementsAt(h,classInfo(h),6,new Set(),{},[])
  assert.match(check(pact),/Природа/)
  assert.match(check(psychic),/Оккультизм/)
  assert.match(check(gunner),/Огнестрельное.*Эксперт/)
  assert.match(check(gunner),/Мистицизм.*Ремесло/)
})

test('history persists across class and level changes, only explicit dates are printed',()=>{
  const h=hero({events:{vampire:2,duel:11,rend:0},memberships:{armiger:1}})
  editPF(h,'profession','bard')
  editPF(h,'level',5)
  const saved=reload(h)
  assert.deepEqual(saved.events,{vampire:2,duel:11,rend:0})
  assert.deepEqual(saved.memberships,{armiger:1})
  assert.match(at(saved,4,'db/xKKyS9nEQqolJ0SF'),/с 11 ур/)
  const d=calculatePF(saved),html=editor(saved,d,{step:7})
  const keys=[...html.matchAll(/data-key="event\.([a-zA-Z]+)"/g)].map(m=>m[1])
  assert.deepEqual(keys.sort(),Object.keys(eventLabels).sort())
  assert.match(html,/value="11" selected/)
  assert.match(html,/По отметке «Вампир/)
  for(const paper of [true,false]){
    const body=sheet(saved,d,paper)
    assert.ok(body.includes(eventLabels.vampire))
    assert.ok(body.includes(eventLabels.duel))
    assert.ok(body.includes(eventLabels.rend))
    assert.ok(!body.includes(eventLabels.died))
    assert.ok(!body.includes(eventLabels.gaze))
  }
})

test('event input rejects unknown keys, invalid dates and impossible chronology without corrupting memberships',()=>{
  for(const value of [null,5,false,[],{ghost:'2',died:true,curse:-1,duel:21,hunt:3.5,soulCage:[3],unknown:1,ghoul:NaN}]){
    assert.deepEqual(readEvents(value),{})
  }
  const h=hero({events:JSON.parse('{"__proto__":1,"constructor":2,"curse":7,"wereCurse":4,"died":0,"ghost":1,"armiger":2,"axuma":3}'),memberships:{axuma:2}})
  assert.deepEqual(h.events,{curse:7,died:0,axuma:3})
  assert.deepEqual(h.memberships,{})
  for(const [key,n] of [['__proto__',8],['died.bad',3],['ghost',1],['wereCurse',6],['curse','6'],['axuma',25]])mark(h,key,n)
  assert.deepEqual(h.events,{curse:7,died:0,axuma:3})
  assert.deepEqual(reload(h),h)
})

test('existing heroes are never assigned story events from an archetype, an injury, or a death save',()=>{
  const h=hero({dying:2,wounded:1,picks:{classFeat2:vampire}})
  delete h.events
  const saved=reload(h)
  assert.deepEqual(saved.events,{})
  assert.equal(saved.picks.classFeat2,vampire)
  assert.ok(eventStatus(saved,'vampire',2).unknown)
  const d=calculatePF(saved)
  assert.ok(!sheet(saved,d,true).includes('События кампании'))
  assert.match(editor(saved,d,{step:5}),/data-key="event.vampire"/)
  assert.deepEqual(reload(saved),saved)
})
