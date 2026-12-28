import test from 'node:test'
import assert from 'node:assert/strict'
import {spells14,spellRolls14} from '../dnd-14-spells.js'
import {formula} from '../dnd-dice.js'

const cards=new Map(spells14.map(s=>[s.id,s]))
const rolls=(id,slot,level=1,mod=3)=>spellRolls14(cards.get(id),slot,level,mod)
const dice=(...args)=>rolls(...args).map(formula)

test('PHB 2014 spell attacks distinguish a damaging hit from an attack with no damage roll',()=>{
  const attacks=spells14.filter(s=>s.source==='PHB'&&s.attack)
  const effects=['contagion','dispel-evil-and-good','plane-shift','ray-of-enfeeblement']
  assert.equal(attacks.length,23)
  assert.deepEqual(attacks.filter(s=>!spellRolls14(s).length).map(s=>s.id).sort(),effects)
  for(const s of attacks.filter(s=>!effects.includes(s.id))){
    for(let slot=s.level;slot<=(s.level?9:0);slot++){
      const rows=spellRolls14(s,slot,20,5)
      assert.equal(rows[0].critical,true,s.id)
      assert.ok(rows[0].sides<=12,s.id)
      assert.ok(rows.slice(1).every(r=>!r.critical),s.id)
    }
  }
  for(const id of ['magic-missile','fireball','hail-of-thorns','ensnaring-strike','poison-spray','cure-wounds']){
    assert.ok(rolls(id).every(r=>!r.critical),id)
  }
})

test('an upcast hit doubles only its immediate dice, excluding ongoing damage, checks and splash',()=>{
  for(const [id,expected] of [
    ['melfs-acid-arrow',['11к4','9к4']],
    ['witch-bolt',['9к12','1к12']],
    ['bigbys-hand',['12к8','10к6+3','1к20+8']],
    ['lightning-arrow',['10к8','8к8']],
    ['searing-smite',['9к6','1к6']]
  ]){
    const rows=rolls(id,9)
    assert.deepEqual(rows.map(formula),expected,id)
    assert.deepEqual(rows.filter(r=>r.critical),[rows[0]],id)
  }
  const [weapon]=rolls('spiritual-weapon',9)
  assert.equal(weapon.critical,true)
  assert.equal(formula({...weapon,count:weapon.count*2}),'8к8+3')
})

test('cantrips scale at total levels 5, 11 and 17, with separate attacks for each eldritch beam',()=>{
  for(const [level,tier] of [[1,1],[4,1],[5,2],[10,2],[11,3],[16,3],[17,4],[20,4]]){
    for(const [sides,ids] of [
      [4,['vicious-mockery']],[6,['acid-splash','thorn-whip']],
      [8,['chill-touch','produce-flame','ray-of-frost','sacred-flame','shocking-grasp']],
      [10,['fire-bolt']],[12,['poison-spray']]
    ]){
      for(const id of ids)assert.deepEqual(dice(id,0,level),[tier+'к'+sides],id)
    }
    const beams=rolls('eldritch-blast',0,level)
    assert.deepEqual(beams.map(formula),['1к10'])
    assert.equal(beams[0].label,'Один луч из '+tier)
    assert.equal(beams[0].beams,tier)
    assert.equal(beams[0].critical,true)
  }
})

test('extra rays, darts, bolts and arrows increase the target count without multiplying damage per hit',()=>{
  for(let level=2;level<=9;level++)assert.equal(rolls('scorching-ray',level)[0].beams,level+1)
  for(const [id,count,damage] of [
    ['scorching-ray',10,'2к6'],['magic-missile',11,'1к4+1'],
    ['chain-lightning',7,'10к8'],['cordon-of-arrows',18,'1к6']
  ]){
    const rows=rolls(id,9)
    assert.deepEqual(rows.map(formula),[damage],id)
    assert.ok(rows[0].label.includes(String(count)),id)
  }
  const [color,...rays]=rolls('prismatic-spray')
  assert.equal(formula(color),'1к8')
  const layers=rolls('prismatic-wall')
  for(const rows of [rays,layers]){
    assert.deepEqual(rows.map(r=>r.label.split(' · ').at(-1)),['Огонь','Кислота','Молния','Яд','Холод'])
    assert.ok(rows.every(r=>!r.critical&&formula(r)==='10к6'))
  }
})

test('the casting ability is used for opposed checks, the hand uses its own Strength and the hound adds proficiency',()=>{
  assert.deepEqual(dice('telekinesis',5,9,-1),['1к20-1'])
  assert.deepEqual(dice('bigbys-hand',5,9,-1),['4к8','2к6-1','1к20+8'])
  for(const id of ['counterspell','dispel-magic']){
    assert.deepEqual(dice(id,8,17,5),['1к20+5'])
    assert.deepEqual(dice(id,9,17,5),[])
  }
  assert.deepEqual(dice('mordenkainens-faithful-hound',4,7,3),['4к8','1к20+6'])
  assert.deepEqual(dice('mordenkainens-faithful-hound',9,17,4),['4к8','1к20+10'])
  const objects=rolls('animate-objects',9,20,5)
  assert.deepEqual(objects.filter(r=>r.critical).map(formula),['1к4+4','1к8+2','2к6+1','2к10+2','2к12+4'])
  assert.deepEqual(objects.filter(r=>!r.critical).map(formula),['1к20+8','1к20+6','1к20+5'])
  assert.ok(!cards.get('animate-objects').attack&&!cards.get('mordenkainens-faithful-hound').attack)
})

test('2014 healing, split damage and stepped scaling keep their own dice and modifiers',()=>{
  assert.deepEqual(dice('cure-wounds',9,20,4),['9к8+4'])
  assert.deepEqual(dice('healing-word',9,20,4),['9к4+4'])
  assert.deepEqual(dice('mass-cure-wounds',9,20,4),['7к8+4'])
  assert.deepEqual(dice('mass-healing-word',9,20,4),['7к4+4'])
  assert.deepEqual(dice('prayer-of-healing',9,20,4),['9к8+4'])
  assert.deepEqual(dice('regenerate',9,20,4),['4к8+15'])
  assert.deepEqual(dice('aura-of-vitality',9,20,4),['2к6'])
  assert.deepEqual(dice('flame-strike',9),['4к6','4к6','4к6'])
  assert.deepEqual(dice('ice-storm',9),['7к8','4к6'])
  assert.deepEqual(dice('disintegrate',9),['19к6+40'])
  assert.deepEqual(dice('false-life',9),['1к4+44'])
  assert.deepEqual([2,3,4,5,6,7,8,9].map(n=>rolls('flame-blade',n)[0].count),[3,3,4,4,5,5,6,6])
  assert.deepEqual([3,4,5,6,7,8,9].map(n=>rolls('elemental-weapon',n)[0].count),[1,1,2,2,3,3,3])
})
