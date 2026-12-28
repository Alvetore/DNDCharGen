import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {races14} from '../dnd-14-origins.js'
import {cast14,spellById14} from '../dnd-14-magic.js'
import {advance14,applySpell14} from '../dnd-14-effects.js'
import {castOutcome14} from '../dnd-14-metamagic.js'
import {castMenu14,sheet} from '../dnd-14-views.js'
import {counters} from '../views.js'
import {relentless14} from '../dnd-14-rage.js'
import {changeHitPoints,isDead,setHitPoints} from '../rules.js'
import {fromLss,toLss} from '../lss.js'

const id='death-ward'
const halfOrc=races14.findIndex(r=>r.id==='half-orc')
const sub=(job,key)=>classes14.find(c=>c.id===job).sub.findIndex(s=>s.id===key)
const levels=(job,n)=>Array(n).fill(job)
const hero=(path=levels('cleric',9),extra={})=>read14({...create14(),name:'Дара',level:path.length,path,
  picks:{cleric_prepared:[id,'bless'],paladin_prepared:[id]},...extra})
const cast=(h,options={},job='cleric')=>cast14(h,calculate14(h),job,id,'slot4',options)
const ward=h=>h.ongoing.find(e=>e.id===id)
const receive=h=>applySpell14(h,spellById14.get(id),4)

test('Death Ward spends a real slot, respects self/ally targeting and refreshes without stacking',()=>{
  const h=hero()
  assert.match(castMenu14(h,calculate14(h),'cleric',id),/name="self14"/)
  assert.ok(cast(h,{self:false}))
  assert.equal(ward(h),undefined)
  assert.equal(h.spent.slot4,1)
  assert.ok(cast(h))
  assert.equal(ward(h).left,4800)
  assert.equal(h.focus,null)
  advance14(h,300)
  assert.ok(cast(h))
  assert.equal(h.spent.slot4,3)
  assert.equal(h.ongoing.length,1)
  assert.equal(ward(h).left,4800)
  assert.equal(cast(h),false)
  const d=calculate14(h)
  assert.match(sheet(h,d),/data-action="endEffect14"[^>]*Отменить мгновенную смерть без урона[^>]*data-value="death-ward"/)
  assert.doesNotMatch(sheet(h,d,true),/data-action="endEffect14"|Отменить мгновенную смерть без урона/)
})

test('Import rejects expired and invalid levels, clamps the remaining duration and removes duplicates',()=>{
  const h=hero()
  const effect={id,level:4,left:10000}
  const invalid=[null,{...effect,left:0},{...effect,level:3},{...effect,level:10},{...effect,left:0.5}]
  assert.deepEqual(read14({...h,ongoing:invalid}).ongoing,[])
  const copy=read14({...h,ongoing:[...invalid,effect,{...effect,extended:true}]})
  assert.equal(copy.ongoing.length,1)
  assert.equal(ward(copy).left,4800)
  rest14(copy,calculate14(copy),true)
  assert.equal(ward(copy),undefined)
})

test('Extended Spell persists for sixteen hours across JSON, local LSS and rests',()=>{
  const h=hero([...levels('cleric',7),...levels('sorcerer',3)],{
    choices:{meta0:'Продлённое заклинание',meta1:'Удвоенное заклинание'}})
  assert.ok(cast(h,{meta:'extended'}))
  assert.equal(h.spent.sorcery,1)
  assert.equal(ward(h).left,9600)
  rest14(h,calculate14(h),false)
  assert.equal(ward(h).left,9000)
  for(const copy of [read14(JSON.parse(JSON.stringify(h))),fromLss(toLss(h)).hero]){
    assert.deepEqual(ward(copy),ward(h))
    rest14(copy,calculate14(copy),true)
    assert.equal(ward(copy).left,4200)
    advance14(copy,4200)
    assert.equal(ward(copy),undefined)
    const d=calculate14(copy)
    assert.ok(changeHitPoints(copy,d,-d.hp))
    assert.equal(copy.damage,d.hp)
  }
})

test('Lethal spell damage consumes only Death Ward and keeps the full concentration check',()=>{
  const h=hero()
  assert.ok(cast14(h,calculate14(h),'cleric','bless','slot1'))
  assert.ok(cast(h))
  applySpell14(h,spellById14.get('longstrider'),1)
  const d=calculate14(h)
  h.damage=d.hp-2
  h.temp=6
  assert.ok(changeHitPoints(h,d,-30,false,'Огонь','spell'))
  assert.equal(h.temp,0)
  assert.equal(h.damage,d.hp-1)
  assert.equal(ward(h),undefined)
  assert.deepEqual(h.ongoing.map(e=>e.id),['longstrider'])
  assert.deepEqual(h.focus.checks,[15])
  // A second hit with the same calculated sheet must not re-use the spent effect.
  assert.ok(changeHitPoints(h,d,-1))
  assert.equal(h.damage,d.hp)
  assert.equal(h.focus,null)
})

test('Death Ward also prevents massive damage from positive HP, but never fires at zero or on manual edits',()=>{
  const h=hero()
  assert.ok(cast(h))
  const d=calculate14(h)
  setHitPoints(h,d,0)
  assert.ok(changeHitPoints(h,d,-1,true))
  assert.equal(h.deathFails,2)
  assert.ok(ward(h))
  assert.ok(changeHitPoints(h,d,1))
  assert.ok(ward(h))
  assert.ok(changeHitPoints(h,d,-(d.hp+1)))
  assert.equal(h.damage,d.hp-1)
  assert.equal(h.massiveDamage,false)
  assert.equal(isDead(h,d),false)
  assert.equal(ward(h),undefined)
  assert.ok(changeHitPoints(h,d,-(d.hp+1)))
  assert.equal(isDead(h,d),true)
})

test('Arcane Ward, resistance and temporary HP prevent a premature trigger before Relentless Rage',()=>{
  for(const extra of [0,11,12]){
    const h=hero([...levels('barbarian',11),'wizard','wizard'],{
      race:halfOrc,rage:8,temp:3,subclasses:{wizard:sub('wizard','abjuration')},spent:{ward:0}})
    receive(h)
    const d=calculate14(h)
    assert.ok(d.ward.left)
    assert.doesNotMatch(counters(h,d),/id="lastHit14"/)
    h.damage=d.hp-3
    const delta=-(d.ward.left+extra)
    assert.equal(relentless14(h,d,delta,false,'Рубящий','mundane',assert.fail,assert.fail),false)
    assert.ok(ward(h))
    assert.ok(changeHitPoints(h,d,delta,false,'Рубящий','mundane','endurance'))
    assert.equal(h.spent.ward,d.ward.max)
    assert.equal(h.temp,extra?0:3)
    assert.equal(h.damage,d.hp-(extra?1:3))
    assert.equal(!!ward(h),extra<12)
    assert.equal(h.spent.endurance,undefined)
    assert.equal(h.spent.relentless,undefined)
    assert.equal(h.rage,8)
    if(extra===12){
      assert.match(counters(h,calculate14(h)),/id="lastHit14"/)
      assert.ok(changeHitPoints(h,calculate14(h),-1,false,'',null,'endurance'))
      assert.equal(h.spent.endurance,1)
      assert.equal(h.damage,d.hp-1)
    }
  }
})

test('A pending rage save cannot spend a newly received ward or resolve against old defenses',()=>{
  const h=hero(levels('barbarian',11),{rage:8})
  const d=calculate14(h)
  let resolve
  assert.ok(relentless14(h,d,-d.hp,false,'',null,(_,test,done)=>{resolve=done},()=>assert.fail('stale hit')))
  receive(h)
  resolve(()=>20)
  assert.equal(h.damage,0)
  assert.equal(h.spent.relentless,undefined)
  assert.ok(ward(h))
})

test('An Ancients paladin keeps Undying Sentinel available for the hit after Death Ward',()=>{
  const h=hero(levels('paladin',15),{subclasses:{paladin:sub('paladin','ancients')}})
  assert.ok(cast(h,{},'paladin'))
  const d=calculate14(h)
  assert.ok(changeHitPoints(h,d,-d.hp,false,'',null,'sentinel'))
  assert.equal(ward(h),undefined)
  assert.equal(h.spent.sentinel,undefined)
  assert.equal(h.damage,d.hp-1)
  assert.ok(changeHitPoints(h,calculate14(h),-1,false,'',null,'sentinel'))
  assert.equal(h.spent.sentinel,1)
  assert.equal(h.damage,d.hp-1)
})

test('The currently active Wild Shape or sheep stays at one HP and absorbs all excess exactly once',()=>{
  for(const sheep of [true,false]){
    const h=sheep?hero(levels('sorcerer',5),{subclasses:{sorcerer:1},wild:{effects:{77:600},sheepHp:3}}):
      hero(levels('druid',4),{subclasses:{druid:sub('druid','moon')},shape:{id:'brown-bear',hp:6,left:250}})
    receive(h)
    const d=calculate14(h)
    assert.ok(sheep?d.sheep:d.shape)
    h.temp=2
    const hp=()=>sheep?h.wild?.sheepHp:h.shape?.hp
    assert.ok(changeHitPoints(h,d,-hp()))
    assert.equal(hp(),2)
    assert.ok(ward(h))
    assert.ok(changeHitPoints(h,d,-(2*d.hp)))
    assert.equal(hp(),1)
    assert.equal(ward(h),undefined)
    assert.equal(h.damage,0)
    assert.ok(changeHitPoints(h,calculate14(h),-4))
    assert.equal(hp(),undefined)
    assert.equal(h.damage,3)
  }
})

test('Overchannel spends Death Ward instead of half-orc Endurance and reports it on the paid cast',()=>{
  const spell='flaming-sphere'
  const h=hero(levels('wizard',14),{race:halfOrc,subclasses:{wizard:sub('wizard','evocation')},
    picks:{wizard_book:[spell],wizard_prepared:[spell]},spent:{overchannel:1}})
  receive(h)
  const d=calculate14(h)
  h.damage=d.hp-2
  assert.doesNotMatch(castMenu14(h,d,'wizard',spell),/name="endurance14"/)
  assert.ok(cast14(h,d,'wizard',spell,'slot2',{overchannel:[7,7,8,8],lastHit:'endurance'}))
  const result=castOutcome14(h,'wizard',spellById14.get(spell),2)
  assert.equal(result.deathWard,true)
  assert.equal(result.endured,false)
  assert.equal(ward(h),undefined)
  assert.equal(h.spent.endurance,undefined)
  assert.equal(h.damage,d.hp-1)
  assert.deepEqual(h.focus.checks,[15])
  assert.match(castMenu14(h,calculate14(h),'wizard',spell,2),/Защита от смерти/)
})
