import test from 'node:test'
import assert from 'node:assert/strict'
import {skills,abilities} from '../dnd-skills.js'
import {classes14} from '../dnd-14-classes.js'
import {races14,backgrounds14,feats14,featRequirement14,origin14} from '../dnd-14-origins.js'
import {gear14,gearItem14,gearNames14,startGear14} from '../dnd-14-gear.js'

const phbFeats=feats14.filter(f=>f.source==='PHB')
const origin=(race,line=0,bg='sage',choices={},feats=[])=>origin14({
  race:races14.findIndex(r=>r.id===race),line,bg:backgrounds14.findIndex(b=>b.id===bg),choices,feats
})
function checkGroups(groups){
  assert.equal(new Set(groups.map(g=>g.key)).size,groups.length)
  for(const g of groups){
    assert.match(g.key,/^[\w.-]{1,100}$/)
    assert.ok(g.label&&g.options.includes(g.value),g.key)
    assert.equal(new Set(g.options).size,g.options.length,g.key)
    assert.ok(g.options.every(v=>typeof v==='string'&&v.length&&v.length<=250),g.key)
  }
}
test('2014 PHB catalogues use distinct IDs and original edition links',()=>{
  const phbBackgrounds=backgrounds14.filter(b=>b.source==='PHB')
  assert.deepEqual([races14.filter(r=>r.source==='PHB').length,phbBackgrounds.length,phbBackgrounds.filter(b=>b.variant).length,phbFeats.length],[9,13,5,42])
  for(const rows of [races14,backgrounds14,feats14,gear14]){
    assert.equal(new Set(rows.map(r=>r.id)).size,rows.length)
    for(const row of rows){
      assert.match(row.url,/^https:\/\/dnd\.su\//)
      assert.ok(row.name&&row.brief,row.id)
    }
  }
  for(const b of phbBackgrounds){
    assert.equal(b.skills.length,2)
    assert.ok(b.skills.every(s=>skills.includes(s)),b.id)
    assert.equal(b.tools.length+b.languages,2)
  }
})
test('all 2014 races and subraces combine with every background without changing race bonuses',()=>{
  for(const r of races14)for(let line=0;line<Math.max(1,r.sub.length);line++){
    const base=origin(r.id,line)
    for(const bg of backgrounds14){
      const a=origin(r.id,line,bg.id)
      assert.deepEqual(a.bonuses,base.bonuses)
      assert.equal(a.gold,bg.id==='dimir-operative'?10:bg.gold)
      assert.equal(new Set(a.languages).size,a.languages.length)
      assert.ok(a.skills.every(name=>skills.includes(name)))
      assert.ok(a.weapons.every(name=>gear14.some(w=>w.weapon&&w.name===name)))
      checkGroups(a.groups)
    }
  }
  const hill=origin('dwarf',0,'sage',{},['tough'])
  assert.deepEqual(hill.bonuses,[0,0,2,0,1,0])
  assert.equal(hill.hpPerLevel,3)
  assert.deepEqual(origin('dwarf',1).training,['light_armor','medium_armor'])
  assert.deepEqual(origin('dwarf',1).bonuses,[2,0,2,0,0,0])
  assert.equal(origin('elf',1).speed,35)
  assert.equal(origin('elf',2).dark,120)
  assert.equal(origin('halfling',0).dark,0)
  assert.deepEqual(origin('halfling',1).resist,['яд'])
  assert.deepEqual(origin('human').bonuses,[1,1,1,1,1,1])
  assert.equal(origin('human').featSlots,0)
  assert.equal(origin('dragonborn').dark,0)
  assert.equal(races14.find(r=>r.id==='dragonborn').sub.length,15)
  assert.deepEqual(origin('dragonborn',7).resist,['огонь'])
  assert.equal(origin('gnome',1).tools[0],'Инструменты ремонтника')
  assert.ok(origin('half-orc').skills.includes('Запугивание'))
  assert.deepEqual(origin('tiefling').bonuses,[0,0,0,1,0,2])
})
test('variant human and half-elf choose distinct ability increases and skills',()=>{
  const choices={'race.stat.0':'Ловкость','race.stat.1':'Мудрость','race.skill.0':'Запугивание','race.skill.1':'Акробатика'}
  const human=origin('human',1,'sage',choices)
  assert.deepEqual(human.bonuses,[0,1,0,0,1,0])
  assert.equal(human.featSlots,1)
  assert.equal(human.skills.length,3)
  const halfElf=origin('half-elf',0,'sage',choices)
  assert.deepEqual(halfElf.bonuses,[0,1,0,0,1,2])
  assert.deepEqual(halfElf.skills.slice(-2),['Запугивание','Акробатика'])
  assert.equal(halfElf.languages.length,5)
  const invalid=origin('half-elf',0,'sage',{'race.stat.0':'Харизма','race.stat.1':'Сила','race.skill.0':'История'})
  assert.deepEqual(invalid.bonuses,[1,1,0,0,0,2])
  assert.equal(new Set(invalid.skills).size,4)
})
test('background variants keep skills and apply selected tools, equipment and languages',()=>{
  for(const b of backgrounds14.filter(b=>b.variant)){
    const o=origin('human',0,b.id,{'bg.variant':b.variant.name})
    assert.equal(o.variant.name,b.variant.name)
    assert.deepEqual(o.skills,b.variant.skills||b.skills)
    checkGroups(o.groups)
  }
  const merchant=origin('human',0,'guild-artisan',{'bg.variant':'Гильдейский торговец','bg.merchant':'Дополнительный язык'})
  assert.equal(merchant.languages.length,4)
  assert.equal(merchant.tools.length,0)
  assert.equal(merchant.gear[0],'Мул с телегой')
  const artisan=origin('dwarf',1,'guild-artisan',{'bg.tool.0':'Инструменты кузнеца'})
  assert.equal(new Set(artisan.tools).size,2)
  assert.ok(artisan.gear.includes(artisan.tools[1]))
  const gladiator=origin('human',1,'entertainer',{'bg.variant':'Гладиатор','bg.gladiator':'Сеть'})
  assert.equal(gladiator.gear[0],'Сеть')
})
test('2014 feats apply prerequisites, permanent effects, choices and repeat limits',()=>{
  const missing={scores:Array(6).fill(12),training:[],spellcaster:false}
  const enough={scores:Array(6).fill(13),training:['light_armor','medium_armor','heavy_armor'],spellcaster:true}
  assert.equal(phbFeats.filter(f=>featRequirement14(f.id,missing)).length,12)
  for(const f of phbFeats){
    assert.equal(featRequirement14(f.id,enough),'')
    const o=origin('human',1,'soldier',{},[f.id])
    checkGroups(o.groups)
    assert.equal(o.bonuses.reduce((a,b)=>a+b),f.stats.length?3:2,f.id)
  }
  assert.equal(featRequirement14('ritual-caster',{scores:[10,10,10,11,13,10]}),'')
  const o=origin('elf',1,'soldier',{'feat.resilient.stat':abilities[2],'feat.skilled.0':'Лютня'},
    ['alert','tough','tough','mobile','observant','resilient','skilled','linguist','weapon-master','martial-adept'])
  assert.deepEqual([o.speed,o.initiative,o.hpPerLevel,o.passivePerception,o.passiveInvestigation],[45,5,2,5,5])
  assert.equal(o.bonuses[2],1)
  assert.deepEqual(o.saves,[2])
  assert.ok(o.tools.includes('Лютня'))
  assert.equal(o.languages.length,5)
  assert.equal(new Set(o.weapons).size,8)
  assert.equal(new Set(o.maneuvers).size,2)
  const elements=origin('elf',0,'sage',{'feat.elemental-adept.0':'Огонь','feat.elemental-adept.1':'Огонь'},['elemental-adept','elemental-adept'])
  assert.equal(new Set(elements.elements).size,2)
})
test('2014 prices, armor, weapon properties and ammunition are edition-specific',()=>{
  assert.equal(gear14.filter(w=>w.weapon).length,37)
  assert.equal(gear14.filter(w=>w.group.endsWith('_armor')).length,13)
  for(const item of gear14){
    assert.ok(item.price>0&&Number.isFinite(item.price),item.id)
    assert.ok(item.weight>=0,item.id)
  }
  for(const [id,price] of Object.entries({'component-pouch':25,'alchemists-fire':50,chest:5,parchment:.1,blanket:.5,bedroll:1,net:1}))
    assert.equal(gearItem14(id).price,price,id)
  assert.equal(gearItem14('net').group,'ranged_martial_weapon')
  assert.equal(gearItem14('lance').damage,'1d12')
  assert.equal(gearItem14('trident').versatile,'1d8')
  assert.equal(gearItem14('dagger').range,'20/60')
  assert.ok(gearItem14('dagger').finesse)
  assert.ok(gearItem14('scale-mail').stealth)
  assert.equal(gearItem14('plate-armor').base,18)
  assert.equal(gearItem14('chain-mail').strength,13)
  assert.equal(gearItem14('shield').base,2)
  assert.equal(gearItem14('musket'),undefined)
})
test('all 13 class kits resolve each equipment option, retain quantity, and recover from stale choices',()=>{
  assert.equal(classes14.length,13)
  assert.equal(classes14.at(-1).id,'artificer')
  for(const c of classes14){
    const initial=startGear14(c.id)
    assert.ok(initial.items.length&&initial.groups.length,c.id)
    checkGroups(initial.groups)
    for(const group of initial.groups){
      for(const value of group.options){
        const selected=startGear14(c.id,{choices:{[group.key]:value}})
        assert.ok(selected.items.every(id=>gearItem14(id)),c.id)
        assert.equal(selected.groups.find(g=>g.key===group.key).value,value)
        checkGroups(selected.groups)
      }
      assert.deepEqual(startGear14(c.id,{choices:{[group.key]:'Нет такого предмета'}}),initial)
    }
  }
  const knight=startGear14('fighter')
  assert.ok(knight.items.includes('shield')&&knight.items.includes('longsword'))
  const swords=startGear14('fighter',{choices:{'gear.fighter.second':'Длинный меч'}})
  assert.ok(!swords.items.includes('shield'))
  assert.ok(swords.names.includes('Длинный меч × 2'))
  const ranger=startGear14('ranger',{choices:{'gear.ranger.pair':'Два простых рукопашных оружия','gear.ranger.first':'Кинжал','gear.ranger.second':'Булава'}})
  assert.ok(ranger.items.includes('dagger')&&ranger.items.includes('mace'))
  assert.deepEqual(gearNames14(Array(10).fill('dart')),['Дротик × 10'])
  assert.equal(startGear14('monk').items.filter(i=>i==='dart').length,10)
  assert.ok(startGear14('wizard').items.includes('spellbook'))
})
