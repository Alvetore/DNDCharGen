import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,calculate14,read14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {featAction14,featControls14} from '../dnd-14-feat-actions.js'
import {cast14,methods14,rollsFor14,spellById14} from '../dnd-14-magic.js'
import {castMenu14,sheet} from '../dnd-14-views.js'
import {pendingEnchantment14} from '../dnd-14-enchantment.js'
import {heal14} from '../dnd-14-healing.js'
import {warCasterSpell14} from '../dnd-14-metamagic.js'

const hero=(job='sorcerer',level=10,extra={})=>({...create14(),path:Array(level).fill(job),level,advances:{4:{feat:'war-caster'}},
  choices:{meta0:'Удвоенное заклинание',meta1:'Ускоренное заклинание',meta2:'Непреодолимое заклинание'},
  picks:{sorcerer_cantrips:['fire-bolt','acid-splash','blade-ward'],
    sorcerer_known:['fireball','magic-missile','jump','haste','scorching-ray','invisibility','hold-person','shield','misty-step']},...extra})
const menu=h=>featAction14(h,calculate14(h),'war-caster',{}, {show:(_,html)=>html})
const open=(h,id,used,meta='')=>castMenu14(h,calculate14(h),h.path[0],id,used,meta,false,true)
const react=(h,id,key,extra={})=>cast14(h,calculate14(h),h.path[0],id,key,{warCaster:true,...extra})
const row=(d,id)=>d.magic.sources[0].spells.find(r=>r.spell.id===id)

test('War Caster offers action spells on the character sheet and defers every roll until paid',()=>{
  const h=hero(),d=calculate14(h),html=menu(h)
  assert.match(featControls14(h,d),/data-value="war-caster"/)
  assert.doesNotMatch(sheet(h,d,true),/data-value="war-caster"/)
  for(const id of ['fire-bolt','acid-splash','jump','haste','magic-missile','scorching-ray','hold-person','invisibility'])
    assert.ok(html.includes('sorcerer|'+id+'|war-caster'),id)
  for(const id of ['blade-ward','shield','misty-step','fireball']){
    assert.ok(row(d,id))
    assert.ok(!html.includes('|'+id+'|'))
    assert.equal(react(h,id,id==='blade-ward'?'free':'slot3'),false)
  }
  const before=open(h,'scorching-ray')
  assert.match(before,/name="provoked14"/)
  assert.doesNotMatch(before,/в одну или разные цели/)
  assert.match(castMenu14(h,d,'sorcerer','scorching-ray'),/в одну или разные цели/)
  assert.match(before,/sorcerer\|scorching-ray\|slot4\|war-caster/)
  assert.doesNotMatch(before,/dice14|spellAttack14|Ускоренное заклинание/)
  assert.deepEqual(h.spent,{})
  assert.ok(react(h,'scorching-ray','slot4'))
  assert.deepEqual(h.spent,{slot4:1})
  assert.equal(rollsFor14(d,d.magic.sources[0],spellById14.get('scorching-ray'),4)[0].beams,5)
  const paid=open(h,'scorching-ray',4)
  assert.match(paid,/spellAttack14/)
  assert.match(paid,/scorching-ray\|4\|0/)
  assert.doesNotMatch(paid,/provoked14|use14/)
  assert.ok(react(h,'magic-missile','slot3'))
  assert.match(open(h,'magic-missile',3),/Один дротик из 5/)
  assert.ok(react(h,'fire-bolt','free'))
  assert.deepEqual(h.spent,{slot4:1,slot3:1})
})

test('War Caster rejects extra targets and action changes before spending or replacing concentration',()=>{
  const h=hero(),d=calculate14(h)
  assert.ok(cast14(h,d,'sorcerer','haste','slot3'))
  const old=h.focus
  for(const options of [{self:true},{allies:true},{meta:'twinned'},{meta:'quickened'},{protectedCount:2}]){
    assert.equal(react(h,'hold-person','slot2',options),false)
    assert.equal(h.focus,old)
    assert.deepEqual(h.spent,{slot3:1})
  }
  const normal=castMenu14(h,d,'sorcerer','hold-person')
  assert.match(normal,/Удвоенное заклинание/)
  assert.match(normal,/Ускоренное заклинание/)
  const reaction=open(h,'hold-person')
  assert.match(reaction,/Непреодолимое заклинание/)
  assert.doesNotMatch(reaction,/Удвоенное заклинание|Ускоренное заклинание/)
  assert.ok(react(h,'hold-person','slot4',{meta:'heightened'}))
  assert.deepEqual(h.spent,{slot3:1,slot4:1,sorcery:3})
  assert.equal(h.focus.id,'hold-person')
  assert.equal(h.focus.level,4)
  assert.doesNotMatch(open(h,'invisibility'),/self14|allies14/)
  assert.ok(react(h,'invisibility','slot3'))
  assert.equal(read14(h).focus.self,false)
  assert.ok(!calculate14(h).conditions.has('invisible'))
  assert.ok(react(h,'jump','slot1'))
  assert.equal(calculate14(h).effects.jump,undefined)
})

test('War Caster checks ownership, legal spell modes and resources including invocation and pact costs',()=>{
  const h=hero('warlock',9,{choices:{invocation0:'Потусторонний прыжок',invocation1:'Воровство пяти судеб'},
    picks:{warlock_cantrips:['eldritch-blast']}})
  assert.match(menu(h),/warlock\|eldritch-blast\|war-caster/)
  assert.doesNotMatch(menu(h),/\|jump\|/)
  assert.equal(react(h,'jump','free'),false)
  assert.ok(react(h,'eldritch-blast','free'))
  assert.ok(react(h,'bane','invoke-bane'))
  assert.deepEqual(h.spent,{pact:1,'invoke-bane':1})
  assert.equal(react(h,'bane','invoke-bane'),false)
  assert.doesNotMatch(menu(h),/\|bane\|/)
  const stale=calculate14(h)
  h.advances={}
  assert.equal(cast14(h,stale,'warlock','eldritch-blast','free',{warCaster:true}),false)
  assert.equal(menu(h),undefined)
  assert.equal(react(h,'eldritch-blast','free'),false)
  assert.ok(cast14(h,calculate14(h),'warlock','eldritch-blast','free'))
  const mage=hero()
  mage.conditions=['stunned']
  assert.equal(react(mage,'fire-bolt','free'),false)
  assert.doesNotMatch(menu(mage),/data-action="cast14"/)
  mage.conditions=['blinded']
  assert.equal(react(mage,'fire-bolt','free'),false)
  assert.match(menu(mage),/видеть врага/)
})

test('War Caster excludes rituals and self-only transformations and keeps ordinary cast methods intact',()=>{
  const book=['water-breathing','polymorph']
  const h=hero('wizard',14,{subclasses:{wizard:classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id==='transmutation')},
    picks:{wizard_book:book,wizard_prepared:book}})
  const d=calculate14(h)
  for(const [id,key] of [['water-breathing','ritual'],['polymorph','shapechange']]){
    const r=row(d,id)
    assert.ok(methods14(d,r).some(m=>m.key===key))
    assert.ok(!methods14(d,r,true).some(m=>m.key===key))
    assert.equal(react(h,id,key),false)
    assert.ok(react(h,id,'slot4'))
  }
  for(const id of ['fireball','sleep','cone-of-cold','spiritual-weapon','mage-hand','shield','hex','counterspell','raise-dead','revivify','spare-the-dying'])
    assert.equal(warCasterSpell14(spellById14.get(id)),false,id)
})

test('War Caster cannot split enchantments or heal the caster as an extra target',()=>{
  const h=hero('wizard',14,{subclasses:{wizard:classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id==='enchantment')},
    picks:{wizard_book:['charm-person'],wizard_prepared:['charm-person']}})
  assert.ok(react(h,'charm-person','slot1'))
  assert.equal(pendingEnchantment14(h).split,false)
  assert.equal(pendingEnchantment14(h).memory,true)
  assert.ok(cast14(h,calculate14(h),'wizard','charm-person','slot1'))
  assert.equal(pendingEnchantment14(h).split,true)
  const c=hero('cleric',17,{damage:30,subclasses:{cleric:classes14.find(k=>k.id==='cleric').sub.findIndex(s=>s.id==='life')},
    picks:{cleric_prepared:['mass-heal']}})
  assert.ok(react(c,'mass-heal','slot9'))
  const html=open(c,'mass-heal',9)
  assert.doesNotMatch(html,/Себе из|\|self|\|both/)
  assert.match(html,/\|ally/)
  for(const mode of ['self','both','ally'])heal14(c,calculate14(c),'cleric|mass-heal|9|'+mode,
    {form:{elements:{amount:{valueAsNumber:15}}}},{done(){},show(){}})
  assert.equal(c.damage,19)
})
