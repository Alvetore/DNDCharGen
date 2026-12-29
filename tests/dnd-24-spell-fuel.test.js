import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {wowSpells} from '../dnd-career.js'
import {customSpell,schools,spellRolls} from '../dnd-spells.js'
import {calculate,changeMagicItem,createHero,readHero} from '../rules.js'

const all=[...spells,...wowSpells]
const spell=name=>all.find(s=>s.en===name)
const src={label:'Класс',attack:9,gearAttack:0,dc:17,stat:4}
const hero={level:17,mods:[0,0,0,0,4,0],attacks:[],cantrips:[],jobs:[{c:{die:8}}]}
const wearer={...hero,magicGear:{spellFuel:true}}
const flags=(name,d=wearer,slot)=>spellRolls(d,src,spell(name),slot).rolls.map(r=>r.spellFuel===true)

test('Spell-Fueling Armor requires attunement, equipment and an actual suit of armor',()=>{
  const h=readHero({...createHero(),race:3,bg:11,level:7,job:classes.findIndex(c=>c.id==='cleric'),
    gear:-1,noBgPack:true,armor:'Кожаный доспех',shield:'no'})
  const key=[...book.values()].find(e=>e.en==='Spell-Fueling Armor').key
  const check=expected=>{
    const d=calculate(readHero(h))
    const [row]=spellRolls(d,d.magic.sources[0],spell('Guiding Bolt'),4).rolls
    assert.equal(row.count,7)
    assert.equal(row.spellFuel,expected)
  }
  check(undefined)
  for(const action of ['take','equip','attune']){
    assert.ok(changeMagicItem(h,key,action))
    check(action==='attune'?true:undefined)
  }
  h.armor='none'
  check(undefined)
  h.armor='Кожаный доспех'
  assert.ok(changeMagicItem(h,key,'equip'))
  check(undefined)
})

test('spell damage is distinguished from saves, penalties, healing, random tables and weapon dice',()=>{
  for(const name of ['Fireball','Shatter','Fire Bolt','Spiritual Weapon','Web','Azure Sweep','Chromatic Orb'])
    assert.deepEqual(flags(name),[true],name)
  for(const name of ['Cure Wounds','False Life','Reweave Fate','Heroes’ Feast','Shillelagh','Alter Self',
    'Guidance','Bless','Ray of Enfeeblement','Entropic Embrace','Augury','Enlarge/Reduce'])
    assert.deepEqual(flags(name),[false],name)
  for(const name of ['Leeching Strike','Holy Nova','Mind Sliver','Conjure Constructs','Negative Energy Flood',
    'Grave Ground','Synaptic Static','Control Water'])assert.deepEqual(flags(name),[true,false],name)
  for(const name of ['Bonestorm','Living Flame','Conjure Celestial','Prismatic Spray','Backlash'])
    assert.deepEqual(flags(name,wearer,9),[false,true],name)
  for(const name of ['Time Dilation','Wish','Mirror Image'])assert.deepEqual(flags(name),[false,false,false],name)
  for(const name of ['Ice Knife','Enervation','Lightning Ring','Magic Missile','Throw Glaive'])
    assert.deepEqual(flags(name),[true,true],name)
  assert.deepEqual(flags('Tsunami'),[true,true,false])
  assert.deepEqual(flags('Earthquake'),[false,false,true])
  assert.deepEqual(flags('Teleport'),[false,true,false,false])
  assert.deepEqual(flags('Wither and Bloom'),[true,false,false,false,false])
  assert.deepEqual(flags('Counterspell',{...wearer,jobs:[{sub:{name:'Чародейство чаропламени'},levels:6}]}),[false])
  assert.deepEqual(flags('True Strike'),[true])
  const weapon={item:true,trained:true,attack:6,damage:'1к8+2',stat:1,name:'Оружие'}
  assert.deepEqual(flags('True Strike',{...wearer,attacks:[weapon]}),[false])
  assert.deepEqual(flags('Fireball',{...wearer,classic:true}),[false])
})

test('custom spells use the declared result type and require actual dice after scaling',()=>{
  const custom=(result,slot=1,count=2)=>spellRolls(wearer,src,customSpell({
    id:'own-0123456789ab',name:'Урон',school:schools[0],level:1,stat:4,check:'attack',
    damageType:'Урон',result,count,sides:6,bonus:3,scale:1
  }),slot).rolls[0]
  for(const result of ['heal','temp','other'])assert.ok(!('spellFuel' in custom(result)))
  assert.equal(custom('damage').spellFuel,true)
  assert.ok(!('spellFuel' in custom('damage',1,0)))
  assert.equal(custom('damage',2,0).spellFuel,true)
})

test('ordinary catalogue plans stay unchanged apart from optional flags on damage dice',()=>{
  for(const s of all){
    for(const slot of new Set([s.level,s.level?9:0])){
      const base=spellRolls(hero,src,s,slot)
      const plan=spellRolls(wearer,src,s,slot)
      for(const row of plan.rolls){
        if(!Object.hasOwn(row,'spellFuel'))continue
        assert.equal(row.spellFuel,true,s.en)
        assert.ok(row.count>0&&row.sides!==100,s.en)
        delete row.spellFuel
      }
      assert.deepEqual(plan,base,s.en)
    }
  }
})
