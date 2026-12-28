import test from 'node:test'
import assert from 'node:assert/strict'
import {damageRoll} from '../dnd-dice.js'
import {skills} from '../dnd-skills.js'
import {shapes14} from '../dnd-14-shape-data.js'
import {summonProfiles14,summonForms14} from '../dnd-14-summon-data.js'
import {summonSpells14,summonOptions14} from '../dnd-14-conjuration.js'
import {act,summon} from './dnd-14-summon-fixture.js'
import {guide14} from '../dnd-14-book.js'

const ids=(...args)=>summonForms14(...args).map(f=>f.id).sort()
const profile=id=>summonProfiles14.get(id)

test('summoned creatures link to their original MM profile without changing the saved form',()=>{
  for(const id of summonProfiles14.keys()){
    const slug=id==='giant-rat-diseased'?'diseased-giant-rat':id
    assert.ok(guide14.book.has('14/bestiary/'+slug),id)
  }
  for(const [id,slug] of [['wolf','wolf'],['giant-rat-diseased','diseased-giant-rat'],['sprite','sprite']]){
    const h=summon(id)
    assert.ok(act(h,'edit:0:0').includes('data-value="14/bestiary/'+slug+'"'),id)
    assert.equal(h.conjuration.groups[0].creatures[0].form,id)
  }
})

test('Every SRD summon profile supplies six scores and usable attacks, skills and saving throw totals',()=>{
  assert.equal(summonProfiles14.size,113)
  for(const [id,p] of summonProfiles14){
    assert.equal(p.id,id)
    assert.ok(!id.startsWith('swarm')&&p.name&&p.size&&p.ac>0&&p.hp>0&&p.speed>=0,id)
    assert.equal(p.scores.length,6,id)
    assert.ok(p.scores.every(n=>Number.isInteger(n)&&n>=1&&n<=30),id)
    for(const [key,n] of Object.entries(p.skills||{}))assert.ok(skills.includes(key)&&Number.isInteger(n),id)
    for(const [key,n] of Object.entries(p.saves||{}))assert.ok(/^[0-5]$/.test(key)&&Number.isInteger(n),id)
    for(const a of p.attacks){
      assert.ok(a.name&&Number.isInteger(a.attack)&&typeof a.ranged==='boolean'&&a.type,id)
      assert.ok(damageRoll(a.damage)||/^\d+$/.test(a.damage)||a.damage==='—'&&id==='giant-spider',id)
      if(a.extra)assert.ok(a.extra.type&&damageRoll(a.extra.damage),id)
    }
    for(const slot of p.multiSlots||[])assert.ok(p.attacks[slot],id)
  }
  assert.deepEqual(profile('couatl').saves,{2:5,4:7,5:6})
  assert.deepEqual(profile('pegasus').saves,{1:4,4:4,5:3})
  assert.equal(profile('sprite').skills['Скрытность'],8)
  assert.deepEqual(profile('air-elemental').scores,[14,20,14,6,10,6])
})

test('All eight PHB spells have valid choices at each slot level and jointly reach the full catalog',()=>{
  const seen=new Set()
  assert.equal(summonSpells14.length,8)
  for(const s of summonSpells14)for(let level=s.level;level<=9;level++){
    for(const {cr} of summonOptions14(s.id,level)){
      const rows=summonForms14(s.id,cr,true)
      assert.ok(rows.length,s.id)
      assert.equal(rows.length,new Set(rows.map(f=>f.id)).size,s.id)
      const max=cr==='1/4'?0.25:cr==='1/2'?0.5:cr
      for(const f of rows){
        assert.ok(max===null||f.cr<=max,s.id+' / '+f.id)
        seen.add(f.id)
      }
    }
  }
  assert.deepEqual(seen,new Set(summonProfiles14.keys()))
})

test('Find Familiar uses the 2014 list, including quipper, with exactly four extra Pact forms',()=>{
  const base=ids('find-familiar',null)
  assert.deepEqual(base,['bat','cat','crab','frog','hawk','lizard','octopus','owl','poisonous-snake',
    'quipper','rat','raven','sea-horse','spider','weasel'])
  assert.deepEqual(ids('find-familiar',null,true).filter(id=>!base.includes(id)),['imp','pseudodragon','quasit','sprite'])
  assert.deepEqual(ids('find-familiar',null,'true'),base)
  assert.deepEqual(ids('find-familiar',null),base)
})

test('Find Steed raises Intelligence only for the chosen spell and preserves Wild Shape data',()=>{
  assert.deepEqual(ids('find-steed'),['camel','elk','mastiff','pony','warhorse'])
  for(const steed of summonForms14('find-steed')){
    assert.equal(steed.scores[3],6)
    assert.ok(profile(steed.id).scores[3]<6)
  }
  assert.ok(shapes14.every(f=>f.scores.length===3))
  assert.equal(summonForms14('conjure-animals',1).find(f=>f.id==='warhorse').scores[3],2)
})

test('The three group spells filter by kind and fractional CR, including forms below the limit',()=>{
  for(const [spell,kind] of [['conjure-animals','beast'],['conjure-minor-elementals','elemental'],['conjure-woodland-beings','fey']]){
    for(const limit of ['1/4','1/2',1,2])assert.ok(summonForms14(spell,limit).every(f=>f.kind===kind))
    assert.deepEqual(ids(spell,'1/4'),ids(spell,0.25))
    assert.deepEqual(ids(spell,'1/2'),ids(spell,0.5))
  }
  assert.deepEqual(ids('conjure-minor-elementals','1/4'),['steam-mephit'])
  assert.deepEqual(ids('conjure-woodland-beings','1/4'),['blink-dog','sprite'])
  assert.ok(ids('conjure-animals','1/4').includes('wolf'))
  assert.ok(!ids('conjure-animals','1/4').includes('ape'))
  assert.ok(ids('conjure-animals',2).includes('ape'))
})

test('Single summons distinguish fey in beast form, elemental and celestial limits and reject invalid requests',()=>{
  assert.deepEqual(ids('conjure-celestial',4),['couatl','pegasus'])
  assert.deepEqual(ids('conjure-celestial',5),['couatl','pegasus','unicorn'])
  assert.ok(!ids('conjure-elemental',5).includes('invisible-stalker'))
  assert.ok(ids('conjure-elemental',6).includes('invisible-stalker'))
  const fey=ids('conjure-fey',6)
  assert.ok(fey.includes('mammoth')&&fey.includes('green-hag')&&!fey.includes('giant-ape'))
  assert.ok(ids('conjure-fey',7).includes('giant-ape'))
  assert.ok(ids('conjure-fey',8).includes('tyrannosaurus-rex'))
  for(const [id,cr] of [['unknown',2],['find-familiar',1],['find-steed',0],['conjure-fey','9'],
    ['conjure-elemental',Infinity],['conjure-celestial',9],['conjure-animals',3],['conjure-animals',null]])
    assert.deepEqual(ids(id,cr),[])
})

test('Multiattack follows the monster sequence and never chooses two targets or a weapon variant for the player',()=>{
  assert.deepEqual(profile('ape').multiSlots,[0,0])
  assert.deepEqual(profile('brown-bear').multiSlots,[0,1])
  assert.deepEqual(profile('giant-scorpion').multiSlots,[0,0,1])
  assert.deepEqual(profile('xorn').multiSlots,[1,1,1,0])
  for(const id of ['salamander','tyrannosaurus-rex','giant-crocodile'])assert.equal(profile(id).multiSlots,undefined)
})

test('Only unconditional additional damage is included in the summon attack roll',()=>{
  assert.deepEqual(profile('flying-snake').attacks[0].extra,{damage:'3к4',type:'яд'})
  assert.deepEqual(profile('giant-toad').attacks[0].extra,{damage:'1к10',type:'яд'})
  assert.deepEqual(profile('ice-mephit').attacks[0].extra,{damage:'1к4',type:'холод'})
  assert.equal(profile('imp').attacks[0].extra,undefined)
  assert.match(profile('imp').notes,/Тел Сл 11/)
  assert.equal(shapes14.find(f=>f.id==='flying-snake').attacks[0].extra,undefined)
})
