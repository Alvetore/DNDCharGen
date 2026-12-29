import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,backgrounds,feats} from '../catalog.js'
import {species} from '../species.js'
import {wowFeats,wowFolk} from '../dnd-career.js'
import {calculate,campaignReward,changeMagicItem,createHero,d20Test,readHero,rest} from '../rules.js'
import {damageAfter,damageTypes} from '../dnd-effects.js'
import {article} from '../views.js'

const items=new Map([...book.values()].filter(e=>e.magicItem).map(e=>[e.en,e]))
const job=id=>classes.findIndex(c=>c.id===id)
const make=opts=>readHero({...createHero(),race:3,bg:11,job:job('fighter'),armor:'none',shield:'no',...opts})
const race=id=>species.findIndex(x=>x.id===id)
const wow=(id,line=0,level=1)=>make({wow:true,wowJob:false,race:wowFolk.findIndex(x=>x.id==='wow/'+id),line,level})
function equip(h,name){
  const e=items.get(name)
  assert.ok(e,name)
  for(const action of ['take','equip',...(e.attune?['attune']:[])])assert.ok(changeMagicItem(h,e.key,action),name+' '+action)
}
const rolls=(d,kind,key)=>d20Test(d,kind,key,()=>10).rolls.length

test('all species and lineages produce finite defenses and known damage types',()=>{
  for(const [list,extra] of [[species,false],[wowFolk,true]])for(const [i,r] of list.entries()){
    const lines=r.options?.length||1
    for(let line=0;line<lines;line++)for(const level of [1,5,20]){
      const d=calculate(make({wow:extra,wowJob:false,race:i,line,level}))
      assert.ok([d.ac,d.hp,d.speed,d.dark,...d.saves].every(Number.isFinite),r.name)
      for(const types of Object.values(d.wards))assert.ok(types.every(t=>damageTypes.includes(t)),r.name)
    }
  }
})

test('all catalog feats have an offline article and survive loading a campaign reward',()=>{
  for(const feat of [...feats,...wowFeats]){
    assert.ok(book.get('feats/'+feat.id)?.full,feat.id)
    const reward=campaignReward({id:'c',feat:feat.name})
    const d=calculate(make({level:19,wow:true,wowJob:false,wowRace:false,rewards:[reward]}))
    assert.ok(d.traits.includes(feat.name),feat.id)
    assert.ok([d.ac,d.hp,d.speed,...d.scores,...d.saves].every(Number.isFinite),feat.id)
  }
})

test('each magic item can be calculated in isolation',()=>{
  for(const e of book.values()){
    if(!e.magicItem)continue
    const allowed=e.fields.Классы?.split(', ')||[]
    const index=classes.findIndex(c=>allowed.includes(c.name))
    const dwarf=['Dwarven Thrower','Whelm'].includes(e.en)
    if(dwarf)assert.equal(changeMagicItem(make({race:race('human'),refs:[e.key]}),e.key,'attune'),false,e.key)
    const d=calculate(make({level:5,race:dwarf?race('dwarf'):3,job:index<0?job('wizard'):index,magicItems:[{key:e.key,equipped:true}],
      attunements:e.attune?[{name:e.name,checked:true}]:[]}))
    const item=d.magicGear.items[0]
    assert.ok(item.active,e.key)
    assert.doesNotMatch(item.effect,/undefined|NaN/,e.key)
    assert.ok([d.ac,d.speed,d.dark,d.hp,...d.scores,...d.saves,...d.passive,d.initiative].every(Number.isFinite),e.key)
  }
})

test('Azeroth item notes include random properties and the cost of each helm spell offline',()=>{
  const random=[22128,22137,22143,22166,22224,22228,22240]
  for(const id of [...random,22167,22171,22226,22241]){
    const item=[...items.values()].find(e=>e.key.startsWith('items/'+id+'-'))
    assert.ok(item?.wow&&item.brief&&item.full,item?.key||id)
    const html=article(item.key)
    if(random.includes(id))assert.match(html,/Случайные свойства/,item.key)
    if(id===22166){
      for(const rule of [/1 заряд .*Поднятие мертвеца.*Разговор с мёртвыми/,/2 заряда .*Подсматривание/,
        /4 заряда .*Грёзы/,/5 зарядов .*Слово возврата.*Телепатия/])assert.match(html,rule)
    }
  }
})

test('Drow start with Dancing Lights, then gain Faerie Fire and Darkness',()=>{
  for(const [level,count] of [[1,1],[3,2],[5,3]]){
    const d=calculate(make({race:race('elf'),line:2,level}))
    const innate=d.magic.sources.find(s=>s.key==='innate')
    assert.deepEqual(innate.fixed.map(g=>g.spell.en),['Dancing Lights','Faerie Fire','Darkness'].slice(0,count))
    assert.equal(d.dark,120)
  }
})

test('Azeroth passive benefits use the selected lineage and not just the species',()=>{
  for(const [id,types] of [
    ['dwarf',['Яд']],['earthen',['Яд']],['worgen',['Некротический']],['forsaken',['Некротический']],['vulpera',['Огонь']],
    ['gnome',[null,'Яд']],['draenei',['Некротический','Яд','Излучение','Огонь']],['tauren',[null,null,'Холод']]
  ])for(const [line,type] of types.entries()){
    const d=calculate(wow(id,line))
    assert.deepEqual(d.wards.resist,type?[type]:[],id+' '+line)
    if(type)assert.equal(damageAfter(d,9,type),4)
  }
  assert.equal(calculate(wow('tauren',2)).ac,calculate(wow('tauren')).ac+1)
  for(const level of [1,5,20])assert.equal(calculate(wow('dwarf',0,level)).hp,calculate(wow('vulpera',0,level)).hp+level)
  for(const key of [3,4,5]){
    assert.equal(rolls(calculate(wow('gnome')),'saveRoll',key),2)
    assert.equal(rolls(calculate(wow('gnome',1)),'saveRoll',key),1)
  }
})

test('the four adapted genasi lineages match their stated defenses',()=>{
  for(const [line,type] of ['Огонь','Кислота',null,'Электричество'].entries()){
    const d=calculate(make({race:species.findIndex(r=>r.name==='Дженази'),line}))
    assert.deepEqual(d.wards.resist,type?[type]:[])
  }
})

test('Reborn death saves have advantage, Touch of Death has disadvantage, both cancel',()=>{
  for(const reborn of [true,false])for(const gift of [true,false]){
    const h=make({race:reborn?race('reborn'):race('orc'),bg:gift?backgrounds.findIndex(b=>b.darkGift):11,
      choices:{darkGift:'Касание смерти'}})
    const d=calculate(h)
    const values=[9,14]
    const result=d20Test(d,'deathSave',undefined,()=>values.shift())
    assert.equal(result.rolls.length,reborn===gift?1:2)
    assert.equal(result.face,reborn&&!gift?14:9)
    assert.equal(rolls(d,'saveRoll',4),1)
  }
})

test('Spell Resistant applies one damage type and refreshes the PB pool after a long rest',()=>{
  const options=['Некротический','Психический','Звук','Излучение']
  for(const type of options){
    const h=make({job:job('wizard'),level:4,choices:{feat4:'Сопротивление заклинаниям',variant4:type}})
    const d=calculate(h)
    assert.deepEqual(d.advances[0].variant.options,options)
    assert.deepEqual(d.wards.resist,[type])
    assert.equal(damageAfter(d,11,type),5)
    const left=()=>calculate(h).resources.find(r=>r.key==='spellResist').left
    h.spent.spellResist=1
    assert.equal(left(),d.pb-1)
    rest(h,calculate(h),true)
    assert.equal(left(),d.pb)
  }
})

test('poison mastery protects against both damage and the poisoned condition',()=>{
  const h=make({level:19,conditions:['poisoned'],choices:{feat19:'Дар владения ядами'}})
  const d=calculate(h)
  assert.equal(damageAfter(d,11,'Яд'),0)
  assert.ok(!d.conditions.has('poisoned'))
})

test('desperate resilience checks the actual hit point threshold, except force damage',()=>{
  const h=make({level:19,choices:{feat19:'Дар отчаянного упорства'}})
  const half=Math.ceil(calculate(h).hp/2)
  for(const damage of [half-1,half,half+1,0]){
    h.damage=damage
    const d=calculate(h)
    assert.deepEqual(d.wards.resist,damage>=half?damageTypes.filter(t=>t!=='Силовой'):[])
  }
})

test('fixed armor and shield enchantments need compatible gear and do not stack in the same slot',()=>{
  const h=make({armor:'Кираса',shield:'yes'})
  const base=calculate(h).ac
  for(const n of [1,2,3]){
    for(const kind of ['Armor','Shield']){
      const name=kind+', +'+n
      equip(h,name)
      assert.ok(items.get(name).brief.includes('Добавьте '+n))
    }
    assert.equal(calculate(h).ac,base+2*n)
  }
  h.shield='no'
  assert.equal(calculate(h).ac,base+1)
  h.armor='none'
  assert.equal(calculate(h).ac,calculate(make()).ac)
})

test('named armor checks the actual worn type and releases its effects on removal',()=>{
  for(const [en,armor,bonus] of [['Demon Armor','Кираса',1],['Dragon Scale Mail','Чешуйчатый доспех',1],
    ['Dwarven Plate','Латный доспех',2],['Dwarven Plate','Полулаты',2],['Efreeti Chain','Кольчужный доспех',3],
    ['Glamoured Studded Leather','Проклёпанный кожаный доспех',1],['Tramontane Armor','Кираса',1]]){
    const h=make({armor}),ac=calculate(h).ac
    equip(h,en)
    assert.equal(calculate(h).ac,ac+bonus,en)
    if(en==='Efreeti Chain')assert.ok(calculate(h).wards.immune.includes('Огонь'))
    h.armor='none'
    assert.equal(calculate(h).ac,calculate(make()).ac,en)
    assert.deepEqual(calculate(h).wards.immune,[])
  }
  const h=make({armor:'Кольчужная рубаха',job:job('wizard')})
  assert.ok(calculate(h).untrained)
  equip(h,'Elven Chain')
  assert.ok(!calculate(h).untrained)
  h.armor='Кираса'
  assert.ok(calculate(h).untrained)
})

test('shield and rod AC bonuses distinguish permanent defenses from triggered effects',()=>{
  const h=make({shield:'yes'}),base=calculate(h)
  equip(h,'Arrow-Catching Shield')
  equip(h,'Rod of Alertness')
  const d=calculate(h)
  assert.equal(d.ac,base.ac)
  assert.deepEqual(d.saves,base.saves)
  assert.equal(d.passive[0],base.passive[0]+5)
  assert.equal(rolls(d,'initiative'),2)
  equip(h,'Shield of the Cavalier')
  assert.equal(calculate(h).ac,base.ac+2)
})

test('elemental rings apply a specific defense and the highest swimming speed',()=>{
  for(const [element,type] of [['air','Электричество'],['earth','Кислота'],['fire','Огонь']]){
    const h=make()
    equip(h,'Ring of Elemental Command ('+element+')')
    assert.equal(damageAfter(calculate(h),9,type),element==='fire'?0:4)
  }
  const order=['Ring of Swimming','Ring of Elemental Command (water)']
  for(const names of [order,[...order].reverse()]){
    const h=make()
    names.forEach(n=>equip(h,n))
    assert.equal(calculate(h).magicGear.swim,60)
  }
})

test('item immunities, passive resistance and activated auras stay distinct',()=>{
  const h=make({conditions:['poisoned']})
  equip(h,'Axe of the Dwarvish Lords')
  const axe=calculate(h)
  assert.equal(axe.dark,60)
  assert.equal(damageAfter(axe,10,'Яд'),0)
  assert.equal(damageAfter(axe,10,'Огонь'),5)
  assert.ok(axe.conditions.has('poisoned'))
  equip(h,'Periapt of Proof against Poison')
  assert.ok(!calculate(h).conditions.has('poisoned'))
  const staff=make()
  equip(staff,'Staff of the Spirit Aegis')
  assert.deepEqual(calculate(staff).wards.resist,['Некротический'])
  equip(staff,'Crown of Horns')
  assert.equal(damageAfter(calculate(staff),11,'Некротический'),0)
  const plate=make()
  equip(plate,'Armor of Invulnerability')
  assert.deepEqual(calculate(plate).wards.resist,[])
  plate.armor='Латный доспех'
  assert.deepEqual(calculate(plate).wards.resist,damageTypes.slice(0,3))
  assert.deepEqual(calculate(plate).wards.immune,[])
})

test('spell protection only grants advantage to matching saves, and worn gear unlocks the correct rolls',()=>{
  for(const name of ['Scarab of Protection','Staff of the Magi','Ring of Spell Turning','Robe of the Archmagi']){
    const h=make({job:job('wizard')}),base=calculate(h)
    equip(h,name)
    const d=calculate(h)
    assert.equal(rolls(d,'spellSave',1),2,name)
    assert.equal(rolls(d,'magicSave',1),name==='Robe of the Archmagi'?2:1,name)
    assert.equal(rolls(d,'saveRoll',1),1,name)
    if(name==='Scarab of Protection')assert.equal(d.ac,base.ac+1)
  }
  const h=make(),base=calculate(h)
  equip(h,'Weapon of Warning')
  equip(h,'Cloak of Elvenkind')
  equip(h,'Wand of Orcus')
  const d=calculate(h)
  assert.equal(d.ac,base.ac+3)
  assert.equal(rolls(d,'initiative'),2)
  assert.equal(rolls(d,'skill','Скрытность'),2)
})
