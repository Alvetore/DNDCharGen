import test from 'node:test'
import assert from 'node:assert/strict'
import {classes14} from '../dnd-14-classes.js'
import {races14} from '../dnd-14-origins.js'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {advance14} from '../dnd-14-effects.js'
import {cast14,spellById14} from '../dnd-14-magic.js'
import {castOutcome14,overchannelDice14,maximumDamage14,empowerMenu14,potent14,resetMeta14} from '../dnd-14-metamagic.js'
import {castMenu14,spellHit14} from '../dnd-14-views.js'
import {toLss,fromLss} from '../lss.js'

const school=id=>classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id===id)
const spells=['fireball','scorching-ray','blight','magic-missile','flaming-sphere','color-spray','bigbys-hand','sleep']
const spell=id=>spellById14.get(id)
function hero(level=14,sub='evocation',extra={}){
  return read14({...create14(),name:'Ада',level,path:Array(level).fill('wizard'),subclasses:{wizard:school(sub)},
    picks:{wizard_book:spells,wizard_prepared:spells,wizard_cantrips:['acid-splash','fire-bolt']},...extra})
}
const cast=(h,id,key,options={},src='wizard')=>cast14(h,calculate14(h),src,id,key,options)
const outcome=(h,id,level,src='wizard')=>castOutcome14(h,src,spell(id),level)
const menu=(h,id,level,src='wizard')=>castMenu14(h,calculate14(h),src,id,level)
const maxed=(h,id,level,index=0,src='wizard')=>maximumDamage14(h,src,spell(id),level,index)
const wiz=(n=14)=>Array(n).fill('wizard')

test('Sculpt Spells validates the number of visible creatures against actual level before spending',()=>{
  const h=hero()
  assert.match(menu(h,'fireball'),/name="protect14"/)
  assert.doesNotMatch(menu(h,'blight'),/name="protect14"/)
  for(const protectedCount of [-1,1.5,NaN,5]){
    assert.equal(cast(h,'fireball','slot3',{protectedCount,overchannel:[]}),false)
  }
  assert.equal(cast(h,'blight','slot4',{protectedCount:1}),false)
  assert.deepEqual(h.spent,{})
  assert.ok(cast(h,'fireball','slot4',{protectedCount:5}))
  assert.match(menu(h,'fireball',4),/Защищено существ · 5 из 5/)
  assert.equal(cast(hero(14,'illusion'),'fireball','slot3',{protectedCount:1}),false)
})

test('Potent Cantrip shows rounded-down damage after a successful save',()=>{
  assert.equal(potent14(hero(5),spell('acid-splash')),false)
  const h=hero(10)
  assert.equal(potent14(h,spell('fire-bolt')),false)
  assert.equal(potent14(h,spell('sacred-flame')),true)
  assert.ok(cast(h,'acid-splash','free'))
  const d=calculate14(h),source=d.magic.sources[0]
  const actions={insertAdjacentHTML(){this.previousElementSibling={isConnected:true}}}
  const modal={querySelector:s=>s==='.rollActions'?actions:{}}
  empowerMenu14(h,d,source,spell('acid-splash'),0,0,[4,5],9,{modal})
  assert.match(actions.previousElementSibling.textContent,/4 урона/)
  assert.match(menu(h,'acid-splash'),/Мощный заговор/)
})

test('Overchannel requires a damaging wizard spell cast at levels 1 to 5, including other schools and free mastery',()=>{
  const h=hero()
  for(const [id,key] of [['color-spray','slot1'],['sleep','slot1'],['acid-splash','free'],['fireball','slot6']]){
    assert.equal(cast(h,id,key,{overchannel:[]}),false)
    assert.deepEqual(h.spent,{})
  }
  assert.equal(cast(hero(13),'fireball','slot3',{overchannel:[]}),false)
  assert.equal(cast(hero(14,'enchantment'),'fireball','slot3',{overchannel:[]}),false)
  assert.equal(overchannelDice14(h,'sorcerer',spell('fireball'),3),undefined)
  assert.ok(cast(h,'blight','slot5',{overchannel:[]}))
  assert.ok(maxed(h,'blight',5))
  assert.equal(h.damage,0)
  assert.equal(h.spent.overchannel,1)
  const master=hero(18)
  master.picks.wizard_mastery1=['magic-missile']
  assert.ok(cast(master,'magic-missile','free',{overchannel:[]}))
  assert.equal(master.spent.slot1,undefined)
})

test('Overchannel increases the price on each repeat and only a long rest clears the count',()=>{
  let h=hero()
  assert.ok(cast(h,'fireball','slot3',{overchannel:[]}))
  assert.match(menu(h,'fireball',3),/максимум 48/)
  assert.equal(overchannelDice14(h,'wizard',spell('fireball'),5),10)
  for(const overchannel of [true,[],[1,2],Array(6),[1,2,3,4,5,0],[1,2,3,4,5,13]]){
    assert.equal(cast(h,'fireball','slot3',{overchannel}),false)
  }
  assert.deepEqual(h.spent,{slot3:1,overchannel:1})
  h=fromLss(toLss(h)).hero
  assert.ok(cast(h,'fireball','slot3',{overchannel:[1,2,3,4,5,6]}))
  assert.equal(h.damage,21)
  assert.match(menu(h,'fireball',3),/Некротический урон · 6к12[\s\S]*21/)
  rest14(h,calculate14(h),false)
  assert.equal(overchannelDice14(h,'wizard',spell('blight'),4),12)
  assert.ok(cast(h,'magic-missile','slot1',{overchannel:[2,3,4]}))
  assert.equal(h.damage,30)
  rest14(h,calculate14(h),true)
  assert.equal(h.spent.overchannel,undefined)
  assert.equal(maxed(h,'magic-missile',1),false)
  assert.equal(overchannelDice14(h,'wizard',spell('fireball'),3),0)
})

test('Backlash ignores resistance and immunity, uses temporary HP and checks the new concentration',()=>{
  const h=hero()
  h.temp=6
  h.spent.overchannel=1
  const d=calculate14(h)
  d.wards.resist.push('Некротический')
  d.wards.immune.push('Некротический')
  assert.ok(cast14(h,d,'wizard','flaming-sphere','slot2',{overchannel:[7,7,8,8]}))
  assert.equal(h.damage,24)
  assert.equal(h.temp,0)
  assert.deepEqual(h.focus.checks,[15])
  assert.equal(h.focus.id,'flaming-sphere')
  assert.match(menu(h,'flaming-sphere',2),/концентрация · Сл 15/)
})

test('Lethal overchannel respects the half-orc decision and otherwise ends concentration',()=>{
  for(const lastHit of ['endurance',undefined]){
    const h=hero(14,'evocation',{race:races14.findIndex(r=>r.id==='half-orc')})
    h.spent.overchannel=1
    const d=calculate14(h)
    h.damage=d.hp-2
    assert.ok(cast(h,'flaming-sphere','slot2',{overchannel:[1,1,1,1],lastHit}))
    assert.equal(d.hp-h.damage,lastHit?1:0)
    assert.equal(!!h.focus,!!lastHit)
    assert.equal(outcome(h,'flaming-sphere',2).endured,!!lastHit)
  }
})

test('Maximum is scoped to the paid spell, all rays and actual damage rows, excluding a check',()=>{
  const h=hero()
  assert.ok(cast(h,'bigbys-hand','slot5',{overchannel:[]}))
  assert.equal(maxed(h,'bigbys-hand',5,0),true)
  assert.equal(maxed(h,'bigbys-hand',5,1),true)
  assert.equal(maxed(h,'bigbys-hand',5,2),false)
  assert.ok(cast(h,'scorching-ray','slot2',{overchannel:[1,1,1,1]}))
  const d=calculate14(h),source=d.magic.sources[0]
  for(const beam of [1,2,3]){
    const hit=spellHit14(h,d,{source,spell:spell('scorching-ray'),level:2,beam},true)
    assert.match(hit,/максимум 24/)
  }
  assert.equal(maxed(h,'scorching-ray',3),false)
  assert.equal(maxed(h,'scorching-ray',2,0,'sorcerer'),false)
  assert.equal(maxed(h,'bigbys-hand',5),false)
  resetMeta14(h)
  assert.equal(maxed(h,'scorching-ray',2),false)
})

test('Wild surges 21 and 33 wait for different qualifying spells and apply across classes',()=>{
  const h=hero(15,'evocation',{path:[...wiz(),'sorcerer'],subclasses:{wizard:0,sorcerer:1},wild:{effects:{21:10,33:10}}})
  assert.equal(cast(h,'fireball','slot9'),false)
  assert.ok(cast(h,'color-spray','slot1'))
  assert.deepEqual(h.wild.effects,{21:10,33:10})
  assert.doesNotMatch(menu(h,'scorching-ray'),/name="overchannel14"/)
  assert.ok(cast(h,'scorching-ray','slot2'))
  assert.equal(outcome(h,'scorching-ray',2).maximum,'Дикая магия')
  assert.equal(h.spent.overchannel,undefined)
  assert.deepEqual(h.wild.effects,{21:10})
  assert.ok(cast(h,'fireball','slot3'))
  assert.match(menu(h,'fireball',3),/Спасброски целей с помехой/)
  assert.equal(maxed(h,'fireball',3),false)
  assert.deepEqual(h.wild.effects,{})
})

test('Wild maximum supports cantrips and expires without modifying later casts or triggering Bombardment',()=>{
  const h=read14({...create14(),level:18,path:Array(18).fill('sorcerer'),subclasses:{sorcerer:1},
    picks:{sorcerer_cantrips:['fire-bolt']},wild:{effects:{33:10}},choices:{meta0:'Усиленное заклинание'}})
  const fire=()=>cast(h,'fire-bolt','free',{},'sorcerer')
  assert.ok(fire())
  const d=calculate14(h)
  assert.equal(maxed(h,'fire-bolt',0,0,'sorcerer'),true)
  const actions={insertAdjacentHTML(){assert.fail('Maximum damage is not a natural maximum die roll')}}
  empowerMenu14(h,d,d.magic.sources[0],spell('fire-bolt'),0,0,[10,10,10,10],40,{modal:{querySelector:()=>actions}})
  h.wild.effects[33]=10
  advance14(h,10)
  assert.ok(fire())
  assert.equal(maxed(h,'fire-bolt',0,0,'sorcerer'),false)
})

test('Illusionists who knew Minor Illusion before wizard 2 get one replacement, never two for overlapping sources',()=>{
  const extra={race:races14.findIndex(r=>r.id==='gnome'),line:0}
  const h=hero(2,'illusion',extra)
  h.picks.wizard_illusion=['light']
  const d=calculate14(h)
  assert.equal(d.magic.groups.find(g=>g.key==='wizard_illusion').selected[0].id,'light')
  assert.equal(d.magic.sources.flatMap(s=>s.spells).filter(r=>r.spell.id==='minor-illusion').length,1)
  assert.ok(cast(h,'minor-illusion','free',{},'race'))
  assert.ok(cast(h,'light','free'))
  assert.deepEqual(fromLss(toLss(h)).hero.picks.wizard_illusion,['light'])
  for(const before of [true,false]){
    const path=before?['bard',...wiz(2)]:[...wiz(2),'bard']
    const mixed=hero(3,'illusion',{path,picks:{bard_cantrips:['minor-illusion']}})
    assert.equal(calculate14(mixed).magic.groups.some(g=>g.key==='wizard_illusion'),before)
  }
})
