import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate14,read14,create14,rest14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {cast14,methods14} from '../dnd-14-magic.js'
import {guide14} from '../dnd-14-book.js'
import {ALL,dndGuide,findEntries} from '../book.js'
import {importFile,toLss} from '../lss.js'

function hero(id,tag,level,extra={}){
  const index=classes14.find(c=>c.id===id).sub.findIndex(s=>s.id===tag)
  assert.ok(index>=0,tag)
  return read14({...create14(),name:'Тест',level,path:Array(level).fill(id),subclasses:{[id]:index},...extra})
}
const source=(d,id=d.c.id)=>d.magic.sources.find(s=>s.id===id)
const grants=(d,id)=>source(d,id).spells.map(r=>r.spell.id).sort()
const group=(d,key)=>d.magic.groups.find(g=>g.key===key)
const choice=(d,key)=>d.choices.find(c=>c.key===key)
const features=d=>d.jobs[0].features.map(([,name])=>name)
const roundTrip=h=>assert.deepEqual(importFile(JSON.stringify(toLss(h))).hero,h)

test('artificer slots, cantrips, preparation and infusions follow class levels 1–20',()=>{
  const slots=[[2],[3],[4,2],[4,3],[4,3,2],[4,3,3],[4,3,3,1],[4,3,3,2],[4,3,3,3,1],[4,3,3,3,2]]
  for(let level=1;level<=20;level++){
    const d=calculate14(hero('artificer','battle-smith',level))
    assert.deepEqual(d.slots,slots[Math.ceil(level/2)-1])
    assert.equal(source(d).stat,3)
    assert.equal(group(d,'artificer_cantrips').max,level<10?2:level<14?3:4)
    assert.equal(group(d,'artificer_prepared').max,Math.max(1,d.mods[3]+Math.floor(level/2)))
    assert.equal(grants(d).length,2*[3,5,9,13,17].filter(n=>level>=n).length)
    assert.equal(d.maxAttacks,level<5?1:2)
    const picks=d.choices.filter(c=>c.key.startsWith('infusion'))
    assert.equal(picks.length,level<2?0:4+2*[6,10,14,18].filter(n=>level>=n).length)
    if(level<2)continue
    for(const [min,name] of [[2,'Возвращающееся оружие'],[6,'Копия · Эльфийский плащ'],
      [10,'Копия · Шлем телепатии'],[14,'Копия · Сапоги скорости']]){
      assert.equal(picks[0].options.includes(name),level>=min,level+' '+name)
    }
  }
})

test('artificer equipment, specialty tools, armor model and selected infusions survive LSS',()=>{
  for(const [tag,tool] of [['armorer','кузнеца'],['battle-smith','кузнеца'],['alchemist','алхимика'],['artillerist','резчика по дереву']]){
    const h=hero('artificer',tag,5,{choices:{artificerTool:'Инструменты пивовара','gear.artificer.armor':'Чешуйчатый доспех',
      armorModel:'Лазутчик',infusion0:'Возвращающееся оружие',infusion1:'Улучшенная защита'}})
    const d=calculate14(h)
    assert.deepEqual(d.start.items,['quarterstaff','dagger','scale-mail','light-crossbow','crossbow-bolts','thieves-tools','dungeoneers-pack'])
    for(const item of ['Воровские инструменты','Инструменты ремонтника','Инструменты пивовара','Инструменты '+tool])
      assert.ok(d.prof.tools.includes(item),tag+' '+item)
    assert.equal(d.prof.armor.includes('Тяжёлые доспехи'),tag==='armorer')
    assert.equal(d.prof.arms.includes('Воинское оружие'),tag==='battle-smith')
    assert.equal(d.maxAttacks,['armorer','battle-smith'].includes(tag)?2:1)
    assert.equal(choice(d,'infusion0').value,'Возвращающееся оружие')
    assert.ok(!choice(d,'infusion1').options.includes('Возвращающееся оружие'))
    if(tag==='armorer'){
      assert.ok(features(d).includes('Лазутчик')&&!features(d).includes('Страж'))
      roundTrip(h)
      h.choices.armorModel='Страж'
      const names=features(calculate14(h))
      assert.ok(names.includes('Страж')&&!names.includes('Лазутчик'))
    }
    roundTrip(h)
  }
})

test('wizard 1 and artificer 3 share tier-three slots but prepare first-level spells separately',()=>{
  const h=hero('artificer','armorer',4,{path:['wizard','artificer','artificer','artificer']})
  const d=calculate14(h)
  assert.deepEqual(d.slots,[4,2])
  assert.deepEqual(d.casters.map(c=>[c.id,c.maxLevel]),[['wizard',1],['artificer',1]])
  assert.deepEqual(grants(d,'artificer'),['magic-missile','thunderwave'])
  assert.ok(group(d,'artificer_prepared').pool.every(s=>s.level===1))
  assert.ok(!choice(d,'artificerTool'))
  assert.ok(d.prof.tools.includes('Инструменты ремонтника'))
  roundTrip(h)
})

test('rune knight chooses only unlocked runes and shows only the chosen ones',()=>{
  const low=calculate14(hero('fighter','rune-knight',3))
  assert.equal(choice(low,'rune0').options.length,4)
  assert.ok(!choice(low,'rune0').options.includes('Руна бури'))
  const chosen=['Руна огня','Руна бури','Руна холма']
  const h=hero('fighter','rune-knight',7,{choices:{rune0:chosen[0],rune1:chosen[1],rune2:chosen[2]}})
  const d=calculate14(h)
  assert.deepEqual(features(d).filter(name=>name.startsWith('Руна ')).sort(),chosen.sort())
  assert.ok(!choice(d,'rune1').options.includes('Руна огня'))
  roundTrip(h)
})

test('TCE bonus spells do not occupy normal picks and respect subclass levels',()=>{
  for(const [job,tag,level,list] of [
    ['artificer','alchemist',3,['healing-word','ray-of-sickness']],
    ['artificer','artillerist',3,['shield','thunderwave']],
    ['cleric','twilight',1,['faerie-fire','sleep']],
    ['druid','spores',2,['chill-touch']],
    ['druid','stars',2,['guidance','guiding-bolt']],
    ['paladin','watchers',3,['alarm','detect-magic']],
    ['ranger','swarmkeeper',5,['mage-hand','faerie-fire','web']],
    ['ranger','fey-wanderer',11,['charm-person','misty-step','dispel-magic','summon-fey']],
    ['sorcerer','aberrant-mind',1,['arms-of-hadar','dissonant-whispers','mind-sliver']],
    ['sorcerer','clockwork-soul',1,['alarm','protection-from-evil-and-good']],
    ['warlock','fathomless',9,[]],['warlock','fathomless',10,['evards-black-tentacles']]
  ]){
    const d=calculate14(hero(job,tag,level))
    assert.deepEqual(grants(d),list.sort(),tag)
    assert.ok(source(d).groups.every(g=>g.pool.every(s=>!list.includes(s.id))),tag)
  }
})

test('ranger optional TCE list controls access to Aid without losing saved choices',()=>{
  const h=hero('ranger','hunter',5,{picks:{ranger_known:['aid']}})
  const available=()=>group(calculate14(h),'ranger_known').pool.some(s=>s.id==='aid')
  assert.equal(available(),false)
  assert.deepEqual(grants(calculate14(h)),[])
  h.choices['tceSpells.ranger']='С дополнениями Таши'
  assert.equal(available(),true)
  assert.deepEqual(grants(calculate14(h)),['aid'])
  roundTrip(h)
  h.choices['tceSpells.ranger']='Основной'
  assert.deepEqual(grants(calculate14(h)),[])
  assert.deepEqual(h.picks.ranger_known,['aid'])
})

test('Fey Touched and Shadow Touched have two independent long-rest uses plus spell slots',()=>{
  for(const [id,first,second] of [['fey-touched','bless','misty-step'],['shadow-touched','disguise-self','invisibility']]){
    const h=hero('wizard','scribes',4,{advances:{4:{feat:id}},choices:{['feat.'+id+'.stat']:'Мудрость'},picks:{[id+'_first']:[first]}})
    const d=calculate14(h)
    assert.equal(source(d,id).stat,4)
    assert.deepEqual(grants(d,id),[first,second])
    const keys=spell=>{
      const now=calculate14(h)
      return methods14(now,source(now,id).spells.find(r=>r.spell.id===spell)).map(m=>m.key)
    }
    for(const [spell,free,slot] of [[second,id,'slot2'],[first,id+'-first','slot1']]){
      assert.ok(keys(spell).includes(free))
      assert.ok(cast14(h,calculate14(h),id,spell,free))
      assert.ok(!keys(spell).includes(free))
      assert.ok(keys(spell).includes(slot))
      assert.ok(!h.spent[slot])
      assert.ok(cast14(h,calculate14(h),id,spell,slot))
      assert.equal(h.spent[slot],1)
    }
    roundTrip(h)
    rest14(h,calculate14(h),false)
    assert.ok(!keys(second).includes(id)&&!keys(first).includes(id+'-first'))
    rest14(h,calculate14(h),true)
    assert.ok(keys(second).includes(id)&&keys(first).includes(id+'-first'))
  }
})

test('TCE guide filters keep class, lineages, feats, infusions and paths in the 2014 guide',()=>{
  const find=(type,filters={})=>findEntries(type,'',{bookCode:'TCE',...filters},new Set(),guide14)
  assert.deepEqual([0,1,3,4,6].map(type=>find(type).length),[21,15,4,1,30])
  assert.deepEqual(find(3,{classType:'Класс героя'}).map(e=>e.name),['Изобретатель'])
  assert.equal(find(6,{job:'Изобретатель'}).length,4)
  const infusions=find(7,{job:'Изобретатель'}).filter(e=>e.key.startsWith('14/infusion/'))
  assert.equal(infusions.length,16)
  assert.match(infusions.find(e=>e.name==='Копия магического предмета').fields['С 14 ур.'],/Сапоги скорости/)
  for(const e of find(ALL)){
    assert.equal(dndGuide.book.has(e.key),false)
    assert.match(e.detail,/TCE/)
    assert.match(e.source,/^https:\/\/dnd\.su\//)
  }
  for(const c of classes14)for(const sub of c.sub.filter(s=>s.source==='TCE'))roundTrip(hero(c.id,sub.id,20))
})
