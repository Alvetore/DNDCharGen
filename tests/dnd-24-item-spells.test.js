import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {spells} from '../catalog.js'
import {chargePools} from '../dnd-charges.js'
import {itemSpells} from '../dnd-item-spells.js'

const items=[...book.values()].filter(e=>e.magicItem)
const choices=name=>{
  const entry=items.find(e=>e.en===name)
  assert.ok(entry,name)
  return itemSpells(entry)
}
const find=(name,spell)=>choices(name).filter(o=>o.spell.en===spell)
const ranks=(name,spell)=>find(name,spell).map(o=>[o.level,o.cost,o.dc])

test('all fixed item spells have a live offline card, legal casting level and applicable limits',()=>{
  const active=items.filter(e=>itemSpells(e).length)
  const all=active.flatMap(itemSpells)
  assert.equal(active.length,99)
  assert.equal(active.filter(e=>e.wow).length,6)
  assert.equal(all.length,296)
  assert.equal(new Set(all.map(x=>x.spell)).size,157)
  assert.equal(all.filter(o=>o.cost===0&&!o.reset).length,41)
  assert.equal(all.filter(o=>o.reset==='dawn').length,81)
  assert.equal(all.filter(o=>o.cost>0).length,175)
  assert.deepEqual(active.filter(e=>chargePools(e,{})[0]?.supply).map(e=>e.en).sort(),['Arcane Chatelaine','Chime of Opening'])
  for(const entry of active){
    const pools=chargePools(entry,{chargeLimit:3})
    const seen=new Set()
    for(const o of itemSpells(entry)){
      const {spell,level,cost,dc,attack,note,pool}=o
      const key=[entry.en,spell.en,level,pool].join(' · ')
      assert.ok(!seen.has(key),key)
      seen.add(key)
      assert.ok(spells.includes(spell),key)
      assert.equal(book.get('spells/'+spell.id)?.name,spell.name,key)
      assert.ok(Number.isInteger(level)&&level>=spell.level&&level<=9,key)
      const p=pools.find(p=>p.key===pool)
      assert.ok(Number.isInteger(cost)&&cost>=0&&(!cost||p&&cost<=p.max),key)
      if(o.reset)assert.equal(o.reset,'dawn',key)
      assert.equal(o.group,undefined,key)
      assert.ok(dc===null||Number.isInteger(dc)&&dc>=13&&dc<=20,key)
      assert.equal(attack,({'Orb of Damara':10,'Circlet of Blasting':5})[entry.en]??null,key)
      assert.equal(typeof note,'string')
    }
  }
})

test('each bard instrument grants exactly its own spells, with separate uses per spell',()=>{
  const instruments=['Anstruth harp','Canaith mandolin','Cli lyre','Doss lute','Fochlucan bandore','Mac-Fuirmidh cittern','Ollamh harp']
  for(const name of instruments){
    const entry=items.find(e=>e.en===name),options=choices(name)
    assert.equal(entry.fields['Кем настраивается'],'Бардом')
    assert.equal(options.length,name==='Fochlucan bandore'?8:7)
    assert.deepEqual(options.map(o=>'spells/'+o.spell.id).sort(),entry.related.filter(k=>k.startsWith('spells/')).sort())
    assert.ok(options.every(o=>o.cost===0&&o.dc===null&&o.reset==='dawn'&&!o.group))
  }
  assert.deepEqual(ranks('Anstruth harp','Cure Wounds'),[[5,0,null]])
  assert.deepEqual(ranks('Canaith mandolin','Cure Wounds'),[[3,0,null]])
  assert.deepEqual(ranks('Mac-Fuirmidh cittern','Cure Wounds'),[[1,0,null]])
  assert.deepEqual(ranks('Fochlucan bandore','Shillelagh'),[[0,0,null]])
  assert.equal(find('Canaith mandolin','Protection from Energy')[0].overrideChoice,'Электричество')
  assert.equal(find('Doss lute','Protection from Energy')[0].overrideChoice,'Огонь')
})

test('daily limits and charges can be combined or independent on the same item',()=>{
  assert.deepEqual(ranks('Luck Blade','Wish'),[[9,1,null]])
  assert.equal(find('Luck Blade','Wish')[0].reset,'dawn')
  assert.deepEqual(ranks('Ring of Three Wishes','Wish'),[[9,1,null]])
  assert.equal(find('Ring of Three Wishes','Wish')[0].reset,undefined)
  assert.deepEqual(ranks('Wave','Globe of Invulnerability'),[[9,0,null]])
  assert.equal(find('Wave','Globe of Invulnerability')[0].reset,'dawn')
  assert.equal(find('Wave','Dominate Beast')[0].reset,undefined)
  assert.deepEqual(choices('Helm of Telepathy').map(o=>[o.spell.en,o.dc,o.reset]),[
    ['Detect Thoughts',13,'dawn'],['Suggestion',13,'dawn']
  ])
  assert.equal(find("Spell Duelist's Trophy",'Mage Hand')[0].reset,undefined)
  assert.equal(find("Spell Duelist's Trophy",'Dispel Magic')[0].reset,'dawn')
  assert.equal(find('Sulfuras, Hand of Ragnaros','Incendiary Cloud')[0].reset,'dawn')
  assert.equal(find('Circlet of Blasting','Scorching Ray')[0].attack,5)
})

test('crystal balls only cast spells with normal concentration and preserve the save DC',()=>{
  const balls=items.filter(e=>e.en.startsWith('Crystal Ball'))
  assert.equal(balls.length,5)
  for(const e of balls){
    const options=itemSpells(e)
    assert.deepEqual(options.map(o=>o.spell.en),e.en==='Crystal Ball of Ominous Portent'?['Scrying','Hex']:['Scrying'])
    assert.ok(options.every(o=>o.dc===17&&o.cost===0&&!o.reset))
  }
  assert.ok(choices('Rod of Alertness').every(o=>!o.reset))
  assert.equal(choices('Rod of Alertness').length,4)
})

test('restrictions belong to the specific item spell rather than the shared spell card',()=>{
  for(const [item,spell] of [
    ['Hag Eye','Darkvision'],['Diamond Staff','Tongues'],['Boots of Levitation','Levitate'],
    ['Cloak of the Bat','Polymorph'],['Calimemnon Crystal','Invisibility'],['Golden Harper Pin','Nondetection'],
    ['Ring of Jumping','Jump'],['Ring of Water Walking','Water Walk']
  ])assert.equal(find(item,spell)[0].selfOnly,true,item)
  for(const [item,spell] of [['Canaith mandolin','Levitate'],['Canaith mandolin','Invisibility'],
    ['Wand of Polymorph','Polymorph'],['Hag Eye','See Invisibility']])assert.equal(find(item,spell)[0].selfOnly,undefined)
  assert.match(find('Grave Reaper','Spirit Lantern')[0].note,/пяти частиц/)
  assert.match(find('Book of Vile Darkness','Animate Dead')[0].note,/80 часов/)
})

test('2024 wand limits and permitted upcasting are independent of total remaining charges',()=>{
  assert.deepEqual(ranks('Wand of Fireballs','Fireball'),[[3,1,15],[4,2,15],[5,3,15]])
  assert.deepEqual(ranks('Wand of Lightning Bolts','Lightning Bolt'),[[3,1,15],[4,2,15],[5,3,15]])
  assert.deepEqual(ranks('Wand of Magic Missiles','Magic Missile'),[[1,1,null],[2,2,null],[3,3,null]])
  assert.deepEqual(ranks('Eyes of Charming','Charm Person'),[[1,1,13],[2,2,13],[3,3,13]])
  assert.deepEqual(ranks('Staff of Healing','Cure Wounds'),[[1,1,null],[2,2,null],[3,3,null],[4,4,null]])
  assert.deepEqual(ranks('Wand of Binding','Hold Monster'),[[5,5,17]])
  assert.deepEqual(ranks('Wand of Web','Web'),[[2,1,13]])
})

test('item prices do not determine the spell level, DC or attack modifier',()=>{
  assert.deepEqual(ranks('Ring of Elemental Command (fire)','Fireball'),[[3,2,18]])
  assert.deepEqual(ranks('Staff of Frost','Wall of Ice'),[[6,4,null]])
  assert.deepEqual(ranks('Staff of Power','Ray of Enfeeblement'),[[2,1,null]])
  assert.deepEqual(ranks('Staff of Power','Lightning Bolt'),[[5,5,null]])
  assert.deepEqual(ranks('Staff of the Magi','Fireball'),[[7,7,null]])
  assert.deepEqual(ranks('Staff of the Magi','Conjure Elemental'),[[5,7,null]])
  assert.deepEqual(ranks('Staff of the Magi','Arcane Lock'),[[2,0,null]])
  assert.deepEqual(ranks('Orb of Dragonkind','Cure Wounds'),[[9,4,null]])
  assert.deepEqual(ranks('Orb of Damara','Summon Dragon'),[[9,4,18]])
  assert.equal(find('Orb of Damara','Summon Dragon')[0].attack,10)
  assert.deepEqual(ranks('Robe of Stars','Magic Missile'),[[5,1,null]])
  assert.deepEqual(ranks('Rod of Resurrection','Resurrection'),[[7,5,null]])
  assert.deepEqual(ranks('Helm of Domination','Telepathy'),[[8,5,18]])
  assert.deepEqual(ranks('Life-Staff of the Web Lair','Web'),[[2,1,18]])
})

test('Vecna artefacts have separate pools and risks, and conditional spells keep their restrictions',()=>{
  const vecna=choices('Eye and Hand of Vecna')
  assert.deepEqual(vecna.filter(o=>o.pool==='charges').map(o=>o.spell.en),[
    'Crown of Madness','Clairvoyance','Disintegrate','Eyebite','Dominate Monster'
  ])
  assert.deepEqual(vecna.filter(o=>o.pool==='handCharges').map(o=>o.spell.en),[
    'Sleep','Slow','Teleport','Finger of Death'
  ])
  for(const o of vecna)assert.match(o.note,o.pool==='charges'?/5 %/:/Внушение/)
  assert.deepEqual(ranks('Demonomicon of Iggwilv','Planar Binding'),[[5,2,20],[9,2,20]])
  assert.match(find('Demonomicon of Iggwilv','Planar Binding')[1].note,/Исчадия/)
  assert.match(find('Wand of Fear','Command')[0].note,/Беги.*Падай/)
  assert.match(find('Ring of Animal Influence','Fear')[0].note,/Зверей/)
  assert.match(find('Trident of Fish Command','Dominate Beast')[0].note,/плавания/)
  assert.match(find('Luck Blade','Wish')[0].note,/рассвета/)
  assert.match(find('Spirit Board','Commune')[0].note,/1 минуты/)
  assert.match(find("Queen Ehlissa's Marvelous Nightingale",'Slow')[0].note,/Бонусное.*поёт.*60/)
})

test('a related spell, a random result or an unchosen variant does not give a new cast',()=>{
  assert.deepEqual(itemSpells(undefined),[])
  for(const name of ['Wand of Wonder','Ring of Elemental Command','Instrument of Scribing','Enspelled Staff','Spell Scroll',
    'Instrument of the Bards','Blackrazor','Wind Fan','Driftglobe','Helm of Brilliance','Cube of Summoning',
    'Amulet of the Planes','Judgment Armor'])
    assert.deepEqual(choices(name),[])
  for(const [name,en] of [['Eye and Hand of Vecna','Suggestion'],['Crown of Horns','Teleport'],
    ['Staff of Swarming Insects','Gust of Wind'],['Spirit-Binding Censer','Protection from Evil and Good'],["Masquerader's Brooch",'Lightning Bolt'],
    ["Queen Ehlissa's Marvelous Nightingale",'Counterspell'],['Ring of Elemental Command (fire)','Tsunami']])
    assert.deepEqual(find(name,en),[])
})
