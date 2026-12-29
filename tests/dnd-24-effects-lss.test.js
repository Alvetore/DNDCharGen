import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {spells,classes} from '../catalog.js'
import {createHero,readHero,calculate,changeMagicItem} from '../rules.js'
import {tickEffects} from '../dnd-effects.js'
import {applyCast} from '../dnd-session.js'
import {toLss,fromLss} from '../lss.js'
import {sheetNumbers,getText,makeText} from '../lss-common.js'

const items=[...book.values()].filter(e=>e.magicItem)
const get=en=>items.find(e=>e.en===en)
const hero=(extra={})=>readHero({...createHero(),wow:true,wowRace:false,wowJob:false,race:3,bg:11,level:5,
  job:classes.findIndex(c=>c.id==='fighter'),mode:'manual',scores:[10,13,14,16,12,8],armor:'none',shield:'no',...extra})
const stats=h=>{
  const d=calculate(h)
  return [d.ac,d.speed,d.scores[0],d.hp,d.saves[1],d.flight,h.damage,h.temp,...d.passive,d.skillBonus['Скрытность']]
}
const copies=f=>[f,{...f,forge24:undefined},JSON.parse(f.data)].map(src=>fromLss(src).hero)
const update=(f,fn)=>{
  const data=JSON.parse(f.data)
  fn(data)
  return {...f,data:JSON.stringify(data)}
}

test('standalone LSS keeps separate scroll wards even after both scrolls have been consumed',()=>{
  const key=get('Scroll of Protection').key
  const h=hero({magicItems:[{key,wardScrolls:['Драконы','Нежить']}]})
  assert.ok(changeMagicItem(h,key,'readWard','Драконы'))
  tickEffects(h,11)
  assert.ok(changeMagicItem(h,key,'readWard','Нежить'))
  const f=toLss(h),data=JSON.parse(f.data)
  assert.equal(data.effects.length,2)
  assert.match(data.effects[0].name,/Драконы/)
  assert.equal(data.effects[0].description,'39 р.')
  for(const copy of copies(f)){
    assert.equal(copy.magicItems.length,0)
    assert.deepEqual(copy.effects,h.effects)
    assert.equal(copy.blocks.find(b=>b.key==='effects'),undefined)
    assert.deepEqual(JSON.parse(toLss(copy).data).effects,data.effects)
    tickEffects(copy,39)
    assert.deepEqual(copy.effects,{scrollWard14:11})
  }
})

test('potions, pending poison, timed conditions and curses survive JSON and leave no permanent modifiers',()=>{
  const h=hero({effects:{potionHaste:8,potionStr25:20,potionTitans:400,potionHeroism:20,potionFire:40,potionDragon:5,potionLove:199},
    damage:25,temp:5,conditions:['poisoned'],conditionRounds:{poisoned:33},vulnerabilityCurse:'Рубящий',
    choices:{heroismTemp:5,potionFireUses:2,potionDragonType:'Яд',loveMix:1,potionPoisonSave:2,ogreCurse:1}})
  const f=toLss(h),data=JSON.parse(f.data),math=sheetNumbers(data,h.level,[])
  const before=calculate(h)
  assert.equal(math.apply('ac',Number(data.vitality.ac.value)),before.ac)
  assert.equal(math.apply('speed.walk',Number(data.vitality.speed.value)),before.speed)
  assert.equal(math.apply('hp.max',data.vitality['hp-max'].value),before.hp)
  assert.equal(math.totals[0],25)
  const expected=readHero(h)
  tickEffects(expected,500)
  for(const copy of copies(f)){
    assert.deepEqual(copy.effects,h.effects)
    assert.deepEqual(copy.conditionRounds,h.conditionRounds)
    assert.equal(copy.vulnerabilityCurse,h.vulnerabilityCurse)
    for(const key of ['heroismTemp','potionFireUses','potionDragonType','loveMix','potionPoisonSave','ogreCurse'])
      assert.equal(copy.choices[key],h.choices[key],key)
    assert.deepEqual(stats(copy),stats(h))
    tickEffects(copy,500)
    assert.deepEqual(stats(copy),stats(expected))
    assert.deepEqual(copy.conditionRounds,{})
    assert.equal(copy.choices.ogreCurse,1)
  }
})

test('boots and animated shield remember their individual timers, occupied hands, charges and shield drop',()=>{
  const gear=['Animated Shield','Boots of Speed','Winged Boots'].map(get)
  const h=hero({shield:'yes',magicItems:gear.map((e,i)=>({key:e.key,equipped:true,...[
    {effectRounds:7,shieldDrop:true},{effectRounds:35,speedSpent:65},{effectRounds:599,charges:3}][i]})),
    attunements:gear.map(e=>({name:e.name,checked:true}))})
  const expected=readHero(h)
  tickEffects(expected,7)
  for(const copy of copies(toLss(h))){
    assert.deepEqual(copy.magicItems,h.magicItems)
    assert.deepEqual(stats(copy),stats(h))
    tickEffects(copy,7)
    assert.deepEqual(stats(copy),stats(expected))
    assert.equal(copy.shield,'no')
    assert.deepEqual(copy.magicItems,expected.magicItems)
  }
})

test('spell concentration and outside effects resume separately including pending checks and custom modifiers',()=>{
  const h=hero({buffs:[{kind:'pass',left:4,source:'Товарищ'},{kind:'custom',name:'Защитник',scope:'ac',mode:'flat',value:2,left:9},
    {kind:'enhance',choice:'3',left:0,source:'Архимаг'}]})
  applyCast(h,spells.find(s=>s.en==='Bless'),1)
  h.focus.checks=[10,18]
  h.focus.failedCheck={dc:10,total:2,rolls:[1],ring:{base:2,rolls:[3]}}
  for(const copy of copies(toLss(h))){
    assert.deepEqual(copy.focus,h.focus)
    assert.deepEqual(copy.buffs,h.buffs)
    assert.deepEqual(stats(copy),stats(h))
    tickEffects(copy,10)
    assert.equal(copy.focus,null)
    assert.deepEqual(copy.buffs,[h.buffs[2]])
    assert.deepEqual(stats(copy),stats(hero()))
  }
})

test('updated, disabled, missing, foreign, malformed and ambiguous effect rows do not turn into extra bonuses',()=>{
  const h=hero({effects:{haste:8,faith:8}}),f=toLss(h)
  const changed=update(f,s=>{
    s.effects.find(e=>e.name==='Ускорение').disabled=true
    s.effects.find(e=>e.name==='Щит веры').description='4 р.'
    s.effects.push({id:'another',name:'Ускорение',description:'9 р.'})
    s.bonuses.push({id:'outside',source:{kind:'effect',refId:'another'},target:'ac',mode:'add',value:1,label:'Помощь'})
  })
  for(const copy of copies(changed)){
    assert.deepEqual(copy.effects,{faith:4})
    assert.equal(calculate(copy).ac,calculate(hero()).ac+3)
    assert.equal(calculate(copy).speed,calculate(hero()).speed)
    assert.equal(copy.blocks.find(b=>b.key==='effects')?.text,'Ускорение · активен · 9 р.')
    tickEffects(copy,4)
    assert.equal(calculate(copy).ac,calculate(hero()).ac+1)
  }
  for(const change of [s=>{s.effects.find(e=>e.name==='Ускорение').description='9999 р.'},
    s=>{s.effects.push(s.effects.find(e=>e.name==='Ускорение'))}]){
    const [full,...bare]=copies(update(f,change))
    assert.deepEqual(full.effects,h.effects)
    for(const copy of bare){
      assert.deepEqual(copy.effects,{faith:8})
      assert.match(copy.blocks.find(b=>b.key==='effects')?.text,/Ускорение/)
    }
  }
  assert.deepEqual(fromLss(update(f,s=>{delete s.effects})).hero.effects,h.effects)
  assert.deepEqual(fromLss(update(f,s=>{s.effects=[]})).hero.effects,{})
})

test('old gear notes and active states remain compatible with v11',()=>{
  const boots=get('Boots of Speed')
  const h=hero({magicItems:[{key:boots.key,equipped:true,effectRounds:80,speedSpent:20}],
    attunements:[{name:boots.name,checked:true}],blocks:[{key:'items',title:'Предметы',text:boots.name}]})
  const f=update(toLss(h),s=>{
    delete s.effects
    s.bonuses=s.bonuses.filter(b=>b.source.kind!=='effect')
    s.vitality.speed.value=String(calculate(h).speed)
    const old=getText(s,'items').replace('Магический предмет · ','')
    s.text.items=makeText('items',[old,'Запись игрока'])
  })
  f.forge24TextVersion=11
  const [full,...bare]=copies(f)
  assert.deepEqual(full.magicItems,h.magicItems)
  assert.equal(full.blocks.find(b=>b.key==='items').text,boots.name+'\nЗапись игрока')
  for(const copy of bare)assert.equal(copy.magicItems.length,0)
})
