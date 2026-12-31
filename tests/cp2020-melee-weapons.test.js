import test from 'node:test'
import assert from 'node:assert/strict'
import {catalog} from '../cp2020-market.js'
import {meleeWeapons} from '../cp2020-melee-weapons.js'
import {formula} from '../dnd-dice.js'

const profiles=id=>meleeWeapons(catalog.get(id))
const stats=id=>profiles(id).map(({skill,accuracy,damage,divisor,kind})=>[
  skill,accuracy,damage&&formula(damage),divisor,kind
])

test('CP2020 melee profiles include only handheld weapons and supported implants',()=>{
  const items=[...catalog.values()].filter(item=>meleeWeapons(item).length)
  const weapons=items.filter(item=>item.kind==='weapon')
  assert.equal(weapons.length,16)
  assert.equal(items.filter(item=>item.kind==='cyber').length,19)
  assert.equal(items.flatMap(meleeWeapons).length,40)
  for(const item of weapons)for(const p of meleeWeapons(item)){
    assert.equal(p.skill,item.skill)
    assert.equal(p.accuracy,item.accuracy)
    assert.ok(p.damage)
  }
  for(const item of items){
    const attacks=meleeWeapons(item)
    assert.equal(new Set(attacks.map(p=>p.name)).size,attacks.length)
    for(const p of attacks){
      assert.ok(p.name.startsWith(item.name))
      assert.ok(['melee','fencing','brawling'].includes(p.skill))
      assert.ok(Number.isInteger(p.accuracy))
      assert.ok([1,2,3].includes(p.divisor))
      assert.ok(['normal','blade','mono','special'].includes(p.kind))
      assert.equal(typeof p.note,'string')
      if(p.kind==='special')assert.ok(p.note)
      if(!p.damage)assert.equal(item.id,'cb-tazer-grip')
    }
  }
  for(const id of ['w-shuriken','w-grenade','w-militech-ronin','c-cybersnake','c-myomar',
    'c-hydraulics','c-frame-beta','cb-black-zap','cb-dodgeball','cb-derringer','cb-sliver-arm']){
    assert.ok(catalog.has(id),id)
    assert.deepEqual(profiles(id),[],id)
  }
  for(const item of [null,undefined,{kind:'cyber',id:'constructor'},{...catalog.get('w-knife'),accuracy:null}])
    assert.deepEqual(meleeWeapons(item),[])
})

test('CP2020 blade armour, mono rules and M-33 remain distinct from blunt weapons',()=>{
  for(const [id,dice] of [['w-monoknife','2к6'],['w-monokatana','4к6'],['cb-mono-two','2к6'],['cb-mono-two-large','4к6']])
    assert.deepEqual(stats(id),[['fencing',1,dice,1,'mono']])
  assert.deepEqual(stats('w-sword'),[['fencing',0,'2к6+2',1,'blade']])
  assert.deepEqual(stats('w-axe'),[['melee',-1,'2к6+3',1,'blade']])
  assert.deepEqual(stats('w-folding-knife'),[['melee',0,'1к6',2,'blade']])
  assert.deepEqual(stats('w-sledgehammer'),[['melee',-1,'4к6',1,'normal']])
  assert.deepEqual(stats('cb-m33'),[['fencing',0,'4к6',1,'special']])
  assert.match(profiles('cb-m33')[0].note,/четверть SP.*половину.*вручную/)
})

test('CP2020 melee options keep punch, crush, bite and whip damage independent',()=>{
  assert.deepEqual(stats('w-battleglove'),[['melee',-2,'2к6',1,'normal'],['melee',-2,'3к6',1,'normal']])
  assert.deepEqual(stats('c-cyberarm'),[['brawling',0,'1к6',1,'normal'],['brawling',0,'2к6',1,'normal']])
  assert.deepEqual(stats('c-cyberleg'),[['brawling',0,'2к6',1,'normal']])
  assert.deepEqual(stats('c-vampires'),[['melee',0,'1к6',3,'normal'],['melee',0,'1к6',2,'normal']])
  assert.deepEqual(stats('cb-whip'),[['melee',0,'1к6',2,'normal'],['melee',0,'1к6',1,'normal']])
  assert.deepEqual(stats('cb-flail'),[['melee',-2,'2к6+1',1,'normal'],['brawling',-2,'1к10-2',1,'normal']])
  const a=profiles('c-cyberarm')
  a[0].damage.count=3
  assert.equal(profiles('c-cyberarm')[0].damage.count,1)
  assert.equal(a[1].damage.count,2)
})

test('CP2020 cyberweapons keep knife-like, mono and special effects separate',()=>{
  assert.deepEqual(stats('c-big-knucks'),[['melee',0,'1к6+2',1,'normal']])
  assert.deepEqual(stats('c-rippers'),[['melee',0,'1к6+3',1,'blade']])
  assert.deepEqual(stats('c-ripper-hand'),stats('c-rippers'))
  assert.deepEqual(stats('c-wolvers'),[['melee',0,'3к6',1,'blade']])
  assert.deepEqual(stats('c-slice-dice'),[['melee',0,'2к6',1,'mono']])
  assert.deepEqual(stats('c-hammer-hand'),[['melee',0,'1к10',1,'normal']])
  assert.deepEqual(stats('c-spike-hand'),[['melee',0,'1к6+3',1,'special']])
  assert.deepEqual(stats('c-heel-spike'),[['melee',0,'2к6',1,'special']])
  assert.deepEqual(stats('c-buzz-hand'),[['melee',0,'2к6+2',1,'special']])
  assert.deepEqual(stats('cb-tazer-grip'),[['melee',0,null,1,'special']])
})
