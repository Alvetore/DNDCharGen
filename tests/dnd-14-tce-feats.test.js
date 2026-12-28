import test from 'node:test'
import assert from 'node:assert/strict'
import {abilities} from '../dnd-skills.js'
import {create14,read14,calculate14} from '../dnd-14.js'
import {backgrounds14,races14,feats14,origin14,featRequirement14} from '../dnd-14-origins.js'
import {importFile,toLss} from '../lss.js'

const custom=races14.findIndex(r=>r.id==='custom-lineage')
const sage=backgrounds14.findIndex(b=>b.id==='sage')
function hero(job,feat,choices={},level=1){
  return read14({...create14(),race:custom,bg:sage,level,path:Array(level).fill(job),
    advances:{[level===1?0:4]:{feat}},choices})
}
const pick=(d,key)=>d.choices.find(c=>c.key===key)

test('TCE adds the fifteen feats with DnD.su references and distinct ability choices',()=>{
  const feats=feats14.filter(f=>f.source==='TCE')
  const ids=['metamagic-adept','eldritch-adept','shadow-touched','fey-touched','gunner','crusher','poisoner',
    'fighting-initiate','artificer-initiate','piercer','slasher','telekinetic','telepathic','chef','skill-expert']
  assert.deepEqual(feats.map(f=>f.id),ids)
  const mental=[3,4,5]
  const stats=[[],[],mental,mental,[1],[0,2],[],[],[],[0,1],[0,1],mental,mental,[2,4],[0,1,2,3,4,5]]
  for(const [i,f] of feats.entries()){
    assert.equal(f.url,'https://dnd.su/feats/'+(158+i)+'-'+f.id+'/')
    assert.deepEqual(f.stats,stats[i],f.id)
    for(const stat of f.stats){
      const choices={['feat.'+f.id+'.stat']:abilities[stat]}
      const o=origin14({race:custom,line:0,bg:sage,choices,feats:[f.id,f.id]})
      const bonuses=[2,0,0,0,0,0]
      bonuses[stat]++
      assert.deepEqual(o.bonuses,bonuses,f.id)
      assert.equal(o.featStats[f.id],stat)
    }
  }
})

test('Custom lineage follows the PHB races and has independent size, language, ability and trait choices',()=>{
  assert.equal(custom,9)
  assert.equal(races14[custom].url,'https://dnd.su/race/223-custom-lineage/')
  assert.equal(races14[custom].source,'TCE')
  const h=hero('fighter','skill-expert',{'race.stat.0':'Мудрость','race.language.0':'Сильван',
    'feat.skill-expert.skill':'Медицина','feat.skill-expert.expert':'Медицина','feat.skill-expert.stat':'Мудрость'})
  const d=calculate14(read14(JSON.parse(JSON.stringify(h))))
  assert.deepEqual(d.origin.bonuses,[0,0,0,0,3,0])
  assert.deepEqual([d.origin.size,d.dark,d.speed,d.origin.featSlots],['Средний',60,30,1])
  assert.equal(d.prof.languages.filter(s=>s==='Сильван').length,1)
  assert.ok(d.prof.trained.includes('Медицина'))
  assert.deepEqual(d.prof.expert,['Медицина'])
  h.line=1
  h.choices['race.trait']='Владение навыком'
  h.choices['race.skill.0']='Природа'
  h.advances[0]={feat:'squat-nimbleness'}
  const small=calculate14(h)
  assert.deepEqual([small.origin.size,small.dark,small.speed],['Маленький',0,35])
  assert.ok(small.origin.skills.includes('Природа'))
  assert.deepEqual(importFile(JSON.stringify(toLss(h))).hero,h)
  h.line=0
  assert.equal(calculate14(h).feats.length,0)
})

test('Fighting Initiate accepts one martial weapon from a class or race, excluding known styles',()=>{
  assert.ok(featRequirement14('fighting-initiate',{arms:['Простое оружие','Кинжал']}))
  for(const arm of ['Воинское оружие','Рапира','Длинный лук'])
    assert.equal(featRequirement14('fighting-initiate',{arms:[arm]}),'')
  const key='feat.fighting-initiate.style'
  const f=calculate14(hero('fighter','fighting-initiate',{style_fighter:'Оборона',[key]:'Стрельба'}))
  assert.deepEqual(f.styles,['Оборона','Стрельба'])
  assert.ok(!pick(f,key).options.includes('Оборона'))
  assert.ok(pick(f,key).options.includes('Сражение вслепую'))
  assert.ok(!pick(f,key).options.includes('Воин-друид'))
  const h=hero('wizard','fighting-initiate',{},4)
  assert.equal(calculate14(h).feats.length,0)
  h.race=races14.findIndex(r=>r.id==='elf')
  assert.equal(calculate14(h).feats[0].id,'fighting-initiate')
})

test('Adept feats require class magic and respect metamagic, invocation, level and pact requirements',()=>{
  for(const id of ['eldritch-adept','metamagic-adept']){
    assert.ok(featRequirement14(id,{spellcaster:true}))
    const h=hero('fighter',id,{},4)
    h.race=races14.findIndex(r=>r.id==='tiefling')
    assert.equal(calculate14(h).feats.length,0)
  }
  const d=calculate14(hero('sorcerer','metamagic-adept',{
    meta0:'Аккуратное заклинание',meta1:'Ускоренное заклинание',
    'feat.metamagic-adept.0':'Далёкое заклинание','feat.metamagic-adept.1':'Далёкое заклинание'
  },4))
  const first=pick(d,'feat.metamagic-adept.0'),second=pick(d,'feat.metamagic-adept.1')
  assert.equal(first.value,'Далёкое заклинание')
  assert.ok(first.options.includes('Ищущее заклинание'))
  assert.equal(new Set([pick(d,'meta0').value,pick(d,'meta1').value,first.value,second.value]).size,4)
  const wizard=calculate14(hero('wizard','eldritch-adept',{invocationAdept:'Завораживающее влияние'}))
  const inv=pick(wizard,'invocationAdept')
  assert.ok(inv.options.includes('Завораживающее влияние'))
  assert.ok(inv.options.includes('Мистический разум'))
  assert.ok(wizard.prof.trained.includes('Обман')&&wizard.prof.trained.includes('Убеждение'))
  assert.ok(!inv.options.includes('Мучительный взрыв'))
  const warlock=calculate14(hero('warlock','eldritch-adept',{
    pact:'Договор гримуара',invocation0:'Маска многих лиц',invocationAdept:'Книга древних секретов'
  },4))
  const pact=pick(warlock,'invocationAdept')
  assert.equal(pact.value,'Книга древних секретов')
  for(const name of ['Маска многих лиц','Дар вечноживых','Видения далёких миров'])assert.ok(!pact.options.includes(name))
})

test('TCE tool and weapon proficiencies include a choice of artisan tools',()=>{
  for(const [feat,tool] of [['chef','Инструменты повара'],['poisoner','Инструменты отравителя'],
    ['artificer-initiate','Инструменты алхимика']]){
    const d=calculate14(hero('fighter',feat,{'feat.artificer-initiate.tool':tool}))
    assert.ok(d.prof.tools.includes(tool),feat)
  }
  assert.ok(calculate14(hero('fighter','gunner')).origin.weapons.includes('Огнестрельное оружие'))
})
