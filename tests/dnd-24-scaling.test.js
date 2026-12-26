import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {spells} from '../catalog.js'
import {wowSpells} from '../dnd-career.js'
import {formula} from '../dnd-dice.js'
import {spellRolls,hasSpellRolls} from '../dnd-spells.js'
import {spirits,spiritStats} from '../dnd-spirits.js'

const all=[...spells,...wowSpells]
const source={label:'Класс',attack:9,gearAttack:0,dc:17,stat:4}
const hero={level:1,mods:[0,0,0,0,4,0],attacks:[],cantrips:[],jobs:[{c:{die:8}}]}
const plan=(name,slot,h=hero)=>spellRolls(h,source,all.find(s=>s.en===name),slot)
const dice=(...args)=>plan(...args).rolls.map(formula)
const note=(...args)=>plan(...args).notes.join(' ')

test('all 514 catalogue entries produce valid plans for every slot and cantrip breakpoint',()=>{
  assert.equal(spells.length,444)
  assert.equal(wowSpells.length,70)
  assert.equal(new Set(all.map(s=>s.id)).size,514)
  let slots=0,cantrips=0
  for(const s of all){
    const entry=book.get('spells/'+s.id)
    const levels=s.level?Array.from({length:10-s.level},(_,i)=>s.level+i):[1,4,5,10,11,16,17,20]
    for(const n of levels){
      if(s.level)slots++
      else cantrips++
      for(const mod of [-1,0,4]){
        const d={...hero,mods:[0,0,0,0,mod,0],level:s.level?20:n}
        const p=spellRolls(d,source,s,s.level?n:0)
        assert.equal(p.level,s.level?n:0,s.en)
        assert.ok(!p.notes.some(t=>/undefined|NaN/.test(t)),s.en)
        assert.equal(p.saves.length,new Set(p.saves).size,s.en)
        if(/\d+к\d+/i.test(entry.full+' '+entry.fields?.['Числовые эффекты']))
          assert.ok(p.rolls.length||p.attack||spirits.has(s.id),s.en)
        for(const r of p.rolls){
          assert.ok(Number.isInteger(r.count)&&r.count>0&&r.count<=100,s.en)
          assert.ok([4,6,8,10,12,20,100].includes(r.sides)&&Number.isInteger(r.bonus),s.en)
          if(r.hit)assert.ok(p.attack,s.en)
        }
      }
    }
  }
  assert.deepEqual([slots,cantrips],[2908,288])
})

test('all 156 standard higher-slot sections affect the plan or the associated summon block',()=>{
  const scaled=spells.filter(s=>book.get('spells/'+s.id).full.includes('Используя ячейку заклинания большего уровня.'))
  assert.equal(scaled.length,156)
  for(const s of scaled){
    const summon=spirits.get(s.id)
    if(summon){
      for(const form of summon.forms){
        const stats=n=>spiritStats(summon,form.label,n,4)
        assert.notDeepEqual(stats(s.level),stats(9),s.en)
      }
    }else{
      const payload=n=>{const {rolls,notes}=plan(s.en,n);return {rolls,notes}}
      assert.notDeepEqual(payload(s.level),payload(9),s.en)
    }
  }
})

test('fixed amounts, target limits, thresholds and durations use paid slot level',()=>{
  for(const [name,slot,expected] of [
    ['Aid',4,/15/],['Heal',9,/100/],['Armor of Agathys',3,/15.*15/],
    ['Bless',4,/6/],['Invisibility',6,/5/],['Dueling Ground',4,/4/],
    ['Chain Lightning',8,/5/],['Cordon of Arrows',3,/6/],['Confusion',6,/20/],
    ['Magic Weapon',2,/\+1/],['Magic Weapon',5,/\+2/],['Magic Weapon',6,/\+3/],
    ['Major Image',4,/без концентрации/],['Bestow Curse',5,/Без концентрации.*8 ч/],
    ['Dominate Person',6,/10 мин/],['Dominate Beast',7,/8 ч/],['Dominate Monster',9,/8 ч/],
    ['Hex',2,/4 ч/],["Hunter's Mark",2,/1 ч/],['Syluné’s Viper',5,/25/],
    ['Elminster’s Effulgent Spheres',9,/9/],['Grasping Vine',5,/2/]
  ]){
    assert.ok(hasSpellRolls(plan(name,slot)),name)
    assert.match(note(name,slot),expected,name)
  }
  assert.deepEqual(dice("Hunter's Mark",5,{...hero,counts:{ranger:20}}),['1к10'])
  assert.deepEqual(dice("Hunter's Mark",5,{...hero,level:20,counts:{ranger:19}}),['1к6'])
})

test('secondary effects scale only where specified and saves use the spell rules',()=>{
  for(const [name,slot,expected] of [
    ['Call Lightning',5,['5к10','6к10']],['Searing Smite',2,['2к6','2к6']],
    ['Wall of Thorns',8,['9к8','9к8']],['Grave Ground',7,['8к6','1к6']],
    ['Spirit Lantern',5,['4к8+4']],['Witch Bolt',4,['5к12','1к12']],
    ['Backlash',6,['6к6+4','6к6']],['Conjure Constructs',4,['4к6','2к6+4']],
    ['Melf’s Acid Arrow',3,['5к4','3к4']],['Cure Wounds',4,['8к8+4']]
  ])assert.deepEqual(dice(name,slot),expected,name)
  assert.deepEqual(dice('Spirit Lantern',5,{...hero,mods:[0,0,0,0,-1,0]}),['4к8-1'])
  for(const [stat,names] of [
    ['Харизмы',['Calm Emotions','Forcecage']],
    ['Ловкости',['Moonfire','Hunger of Hadar','Mordenkainen’s Faithful Hound','Otiluke’s Resilient Sphere']],
    ['Мудрости',['Dominate Beast','Polymorph','Compulsion']],
    ['Телосложения',['Holy Aura','Otiluke’s Freezing Sphere']]
  ])for(const name of names)assert.deepEqual(plan(name).saves,['Спасбросок '+stat],name)
  assert.deepEqual(plan('Haste').saves,[])
})

test('cantrip range, dice, separate beams and fixed species effects follow different rules',()=>{
  for(const [level,n] of [[4,1],[5,2],[10,2],[11,3],[16,3],[17,4],[20,4]]){
    const h={...hero,level}
    assert.deepEqual(dice('Wrath',0,h),[n+'к8'])
    assert.deepEqual(dice('Arcane Pulse',0,h),['1к8'])
    assert.deepEqual(dice('Eldritch Blast',0,h),['1к10'])
    assert.ok(note('Eldritch Blast',0,h).includes('Лучей · '+n))
    assert.ok(note('Spare the Dying',0,h).includes(15*2**(n-1)+' фт.'))
  }
})

test('all WoW dice effects are present, including separate damage and healing at higher levels',()=>{
  const noDice=wowSpells.filter(s=>!spellRolls(hero,source,s).rolls.length)
  assert.deepEqual(noDice.map(s=>s.en).sort(),[
    'Apotheosis','Death Grip','Demon Spikes','Divine Shield','Emerald Blossom','Feral Prowl',
    'Find Steed','Freezing Trap','Innervate','Mass Polymorph','Rescue','Roar of Ursoc'
  ])
  for(const [name,slot,expected] of [
    ['Chains of Ice',3,['3к10']],['Frostscythe',5,['6к8']],['Leeching Strike',5,['5к8','5к4']],
    ['Remorseless Winter',5,['8к6']],['Rune Strike',4,['5к8','6к8']],['Scourge Strike',4,['5к6']],
    ['Vampiric Blood',2,['2к6']],['Frost Nova',2,['3к6']],['Holy Nova',7,['8к6','6к6']],
    ['Psychic Horror',5,['3к10']],['Shadow Word: Pain',4,['4к10+4','1к10']],
    ['Rain of Fire',6,['6к8','1к6']],['Moonfire',3,['4к8','3к8']],['Tranquility',8,['4к8+4']],
    ['Entropic Embrace',4,['4к4']],['Void Eruption',7,['5к6','2к6+4']],
    ['Bonestorm',5,['4к6','4к6']],['Hand of Gul’dan',5,['2к8','2к8','1к8','1к8']],
    ['Curse of Agony',5,['1к4','1к6','1к8','1к10','1к12']],['Flurry',6,['3к6']],
    ['Prayer of Mending',6,['1к8+4']],['Throw Glaive',5,['1к8','5к8']],
    ['Sigil of Flame',3,['3к8','2к8']],['Upheaval',5,['2к12','3к8']],['Dream Breath',5,['8к6']]
  ])assert.deepEqual(dice(name,slot),expected,name)
  assert.deepEqual(plan('Void Eruption').rolls.map(r=>r.hit),[false,true])
  assert.equal(plan('Flurry').rolls[0].hit,true)
  assert.equal(plan('Holy Nova').rolls[1].label,'Лечение')
  for(const [name,slot,n] of [
    ['Flurry',6,6],['Prayer of Mending',6,8],['Blistering Scales',5,7],
    ['Emerald Blossom',7,40],['Living Flame',2,1],['Living Flame',3,2],['Living Flame',9,5]
  ])assert.ok(note(name,slot).includes('· '+n),name)
})
