import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,feats} from '../catalog.js'
import {species} from '../species.js'
import {book,findEntries} from '../book.js'
import {wowJobs,wowFolk,featRequirement,classRequirement} from '../dnd-career.js'
import {damageAfter,tickEffects} from '../dnd-effects.js'
import {readEncounter,xpTotal,nextCombatant,advanceBastion,capacity,facilities} from '../dnd-table.js'
import {calculate,createHero,readHero,rest,d20Test,changeMagicItem} from '../rules.js'
import {toLss,importFile} from '../lss.js'
import {article,editor,encounterView} from '../views.js'

const job=id=>classes.findIndex(c=>c.id===id)
const make=(id,opts={})=>readHero({...createHero(),job:job(id),shield:'no',armor:'none',...opts})
const monster='bestiary/21153-aarakocra-skirmisher'
const entries=[...book.values()]
const equip=(h,name)=>{
  const e=entries.find(x=>x.en===name&&x.magicItem)
  for(const a of ['take','equip',...(e.attune?['attune']:[])])assert(changeMagicItem(h,e.key,a),name+' '+a)
  return e
}
test('levels belong to their class, saves start with first class, mixed hit dice are stable',()=>{
  const hero=make('fighter',{level:9,path:[...Array(4).fill('cleric'),...Array(4).fill('wizard')],spent:{r1:2,hitDice6:2}})
  const d=calculate(hero)
  assert.deepEqual(d.counts,{fighter:1,cleric:4,wizard:4})
  assert.equal(d.pb,4)
  assert.deepEqual(d.saveProfs,d.c.saves)
  assert.equal(d.hp,10+4*5+4*4+9*d.mods[2])
  assert.deepEqual(d.advances.map(a=>a.level),[5,9])
  assert.deepEqual(d.magic.slots,[4,3,3,2])
  assert.deepEqual(d.resources.slice(0,4).map(r=>[r.key,r.left]),[['hitDice',1],['hitDice8',4],['hitDice6',2],['r1',0]])
  assert(d.magic.groups.filter(g=>g.key.endsWith('_prepared')).every(g=>g.pool.every(s=>s.level<=2)))
  assert(d.warnings.some(w=>w.includes('13+')))
  rest(hero,d,false)
  assert.equal(hero.spent.r1,1)
  assert.deepEqual(make('fighter',{level:4,path:[['wizard'],'__proto__','bad','wizard']}).path,[])
})
test('multiclass pact slots have their own recovery and survive both JSON formats',()=>{
  const h=make('wizard',{level:8,path:['warlock','warlock','warlock'],spent:{slot1:1,pact1:1},
    effects:{haste:4},wards:{weak:['Звук']},bastion:{name:'Дом',rooms:[0],orders:[true]}})
  for(const input of [h,toLss(h)]){
    const hero=importFile(JSON.stringify(input)).hero
    for(const k of ['path','effects','wards','bastion'])assert.deepEqual(hero[k],h[k])
    const d=calculate(hero)
    assert.deepEqual(d.magic.slots,[4,3,2])
    assert.deepEqual(d.magic.pact,[0,2])
    assert.equal(hero.spent.pact1,1)
    rest(hero,d,false)
    assert.equal(hero.spent.pact1,0)
    assert.equal(hero.spent.slot1,1)
  }
  assert.deepEqual(calculate(make('wizard',{level:6,path:['paladin','paladin','paladin']})).magic.slots,[4,3,2])
})
test('external LSS explicit class levels and original interleaved path are distinguished',()=>{
  const h=make('fighter',{level:6,path:['wizard','fighter','wizard','wizard','wizard']})
  const file=toLss(h)
  assert.deepEqual(importFile(JSON.stringify(file)).hero.path,h.path)
  delete file.forge24
  const {hero,warnings}=importFile(JSON.stringify(file))
  assert.deepEqual(calculate(hero).counts,{fighter:2,wizard:4})
  assert.deepEqual(hero.path,h.path)
  assert.ok(!warnings.some(w=>w.includes('последовательность')))
  const sheet=JSON.parse(file.data)
  sheet.text.traits.value.data.content=sheet.text.traits.value.data.content.filter(row=>!row.content?.[0]?.text.startsWith('Уровни · '))
  file.data=JSON.stringify(sheet)
  const legacy=importFile(JSON.stringify(file))
  assert.deepEqual(calculate(legacy.hero).counts,{fighter:2,wizard:4})
  assert.ok(legacy.warnings.some(w=>w.includes('последовательность')))
  sheet.info.level.value=7
  file.data=JSON.stringify(sheet)
  assert.throws(()=>importFile(JSON.stringify(file)),/Сумма уровней/)
})
test('all pairs of classes have valid advances, resources, magic and defenses',()=>{
  for(const first of classes)for(const second of classes){
    if(first===second)continue
    const h=make(first.id,{level:14,path:Array(7).fill(second.id)})
    const d=calculate(h)
    assert.equal(d.jobs.length,2)
    assert([d.hp,d.initiative,d.ac,d.speed,...d.saves,...d.magic.slots,...d.resources.map(r=>r.left)].every(Number.isFinite),first.id+' '+second.id)
    for(const items of [d.resources,d.magic.groups]){
      const keys=items.map(r=>r.key)
      assert.equal(new Set(keys).size,keys.length,first.id+' '+second.id+' '+keys.join(','))
    }
  }
})
test('prerequisites distinguish levels, attributes, prior feats, armor and pact magic',()=>{
  const need=(id,traits=[],magic=false)=>featRequirement(feats.find(f=>parseInt(f.id)===id),[13,10,10,10,10,10],traits,{},magic)
  assert(!classRequirement(classes[job('fighter')],[9,13,9,9,9,9]))
  assert(classRequirement(classes[job('monk')],[9,13,9,9,9,9]))
  assert(need(337))
  assert(need(334))
  assert(need(523))
  assert(!need(523,['Друг-фамильяр']))
  assert(!need(528,['Посвящённый в магию (Жрец)']))
  assert(need(382,[],'pact'))
  assert(!need(358,[],'pact'))
  assert(need(452))
  assert(!need(452,['Аберрантная метка']))
})
test('a later fighting style grants separate wizard cantrips and a casting ability',()=>{
  const h=make('rogue',{level:2,path:['fighter'],choices:{style_fighter:'Воин-маг',fighter_arcaneStyle:5}})
  const d=calculate(h)
  const src=d.magic.sources.find(s=>s.key==='fighter_arcaneStyle')
  assert.equal(src.stat,5)
  assert.equal(src.groups[0].selected.length,2)
  assert(src.groups[0].pool.every(s=>s.level===0&&s.classes.includes('Волшебник')))
})
test('status changes attacks, typed damage, saves and speed only while active',()=>{
  const h=make('fighter',{effects:{bless:8,haste:1,faith:1200},wards:{immune:['Огонь'],resist:['Холод','Яд'],weak:['Холод']}})
  const d=calculate(h)
  assert.equal(h.effects.faith,100)
  assert.equal(damageAfter(d,15,'Огонь'),0)
  assert.equal(damageAfter(d,15,'Яд'),7)
  assert.equal(damageAfter(d,15,'Холод'),14)
  assert.equal(damageAfter(d,15,''),15)
  const roll=d20Test(d,'saveRoll',1,n=>n)
  assert.deepEqual(roll.rolls,[20,20])
  assert.equal(roll.total,24+d.saves[1])
  tickEffects(h)
  const plain=calculate(h)
  assert.equal(plain.ac,d.ac-2)
  assert.equal(plain.speed*2,d.speed)
  h.conditions=['paralyzed']
  const locked=calculate(h)
  assert.equal(locked.speed,0)
  assert(d20Test(locked,'saveRoll',0,()=>assert.fail()).autoFail)
  rest(h,locked,false)
  assert.deepEqual(h.effects,{})
})
test('magic gear checks classes, applies typed reductions before resistance and honors a shield',()=>{
  const h=make('fighter',{wards:{resist:['Холод']}})
  const old=calculate(h)
  equip(h,'Repulsion Shield')
  equip(h,'Ring of Warmth')
  equip(h,'Gauntlets of Ogre Power')
  equip(h,'Ioun Stone (mastery)')
  const d=calculate(h)
  assert.equal(d.scores[0],19)
  assert.equal(d.pb,old.pb+1)
  assert.equal(d.ac,old.ac)
  assert.equal(damageAfter(d,20,'Холод',()=>3),7)
  h.shield='yes'
  assert.equal(calculate(h).ac,old.ac+3)
  const staff=entries.find(e=>e.en==='Staff of Power')
  const fighter=make('fighter')
  assert(changeMagicItem(fighter,staff.key,'take'))
  assert(!changeMagicItem(fighter,staff.key,'attune'))
  equip(make('wizard'),'Staff of Power')
  const dragon=make('rogue',{race:species.findIndex(r=>r.id==='dragonborn'),line:0})
  assert(calculate(dragon).wards.resist.includes('Холод'))
})
test('bestiary includes initiative, Russian actions, local dice and independent English SRD',()=>{
  const monsters=entries.filter(e=>e.cr)
  assert.equal(monsters.length,767)
  for(const e of monsters){
    assert.match(e.full,/Действия|Особенности|Реакции/,e.key)
    assert(Number.isFinite(parseInt(e.fields.Инициатива)),e.key)
    assert(Number.isFinite(Number(e.fields.Опыт)),e.key)
  }
  const html=article(monster)
  assert.match(html,/data-action="monsterRoll"/)
  assert.match(html,/или 9/)
  assert.match(html,/2к4|1к4/)
  assert(findEntries(11,'пилум ветра').some(e=>e.key===monster))
  assert.match(article(entries.find(e=>e.cr&&e.srd).key),/<details class="expanded"><summary><span>Описание · SRD/)
})
test('all Eberron stat blocks have source pages, working action dice and local spell links',()=>{
  const expected=[
    ['37594-boromar-smuggler','1/2',13,27,57,0],
    ['37595-boromar-underboss','8',16,104,57,0],
    ['37607-daask-raider','1',15,33,58,0],
    ['37608-daask-bruiser','9',17,150,58,0],
    ['37610-dreaming-dark-infiltrator','7',15,104,59,2],
    ['37621-dreaming-dark-mindkiller','11',19,180,60,1],
    ['37637-sentinel-marshal','6',16,110,83,1],
    ['37638-ghallanda-troubleshooter','3',14,78,80,2],
    ['37639-jorasco-medic','4',16,58,81,2],
    ['37640-kundarak-warden','5',14,82,81,6],
    ['37647-lyrandar-scion','4',13,60,82,5],
    ['37651-medani-inquisitive','3',14,45,82,3],
    ['37652-orien-enforcer','4',16,55,83,1],
    ['37786-shadow-marked-agent','7',17,132,84,3],
    ['37790-sivis-scribe','3',15,56,84,4],
    ['37792-tharashk-hunter','6',16,97,85,0],
    ['37793-vadalis-heir','4',14,52,85,6],
    ['37802-cannith-artificer','4',16,71,80,5],
    ['37803-emelard-claw-knight','2',18,52,90,0],
    ['37804-emelard-claw-commander','4',20,78,90,0],
    ['37805-vulkoori-stingblade','1/2',14,27,98,0],
    ['37806-vulkoori-venom-priest','2',15,44,98,6],
    ['37807-umbragen-shadow-walker','9',14,162,99,3],
    ['37818-tarkanan-ruffian','1',13,32,73,2],
    ['37824-tarkanan-marauder','11',16,247,73,2]
  ]
  const cards=entries.filter(e=>e.cr&&e.publication==='Eberron: Forge of the Artificer')
  assert.equal(cards.length,expected.length)
  assert.match(book.get('bestiary/37790-sivis-scribe').full,/Бонусное действие\n• Слово стазиса/)
  assert.match(book.get('bestiary/37638-ghallanda-troubleshooter').full,/7 \(3к4\) урона ядом/)
  assert.match(book.get('bestiary/37652-orien-enforcer').full,/Туманный шаг — До 3 раз в день/)
  assert.match(book.get('bestiary/37807-umbragen-shadow-walker').full,/Бонусное действие\n• Иссушающая телепортация.*9 \(2к8\)/)
  for(const [slug,cr,ac,hp,page,spellCount] of expected){
    const key='bestiary/'+slug
    const e=book.get(key)
    assert.ok(cards.includes(e),key)
    assert.deepEqual([e.type,e.source,e.cr,e.ac,e.hp,e.fields.Страница],[11,key,cr,ac,hp,page],key)
    assert.equal(e.fields.Спасброски.split(' · ').length,6,key)
    assert.match(e.fields.Чувства,/пассивное Восприятие \d+/,key)
    assert.match(e.fields['Кости хитов'],/^\d+к\d+([+-]\d+)?$/,key)
    const html=article(key)
    assert.ok(html.includes('https://next.dnd.su/'+key+'/'),key)
    assert.match(html,/data-action="monsterRoll"[^>]+data-value="1к20\+\d+"/,key)
    assert.match(html,/data-action="monsterRoll"[^>]+data-value="\d+к(?:4|6|8|10)\b/,key)
    assert.equal(e.related.filter(k=>k.startsWith('spells/')).length,spellCount,key)
    for(const k of e.related){
      assert.ok(book.has(k),key+' → '+k)
      if(k.startsWith('spells/'))assert.ok(html.includes(book.get(k).name),key+' → '+k)
    }
  }
})
test('encounter saves clamp inputs, omit unrelated records and advance by initiative',()=>{
  const e=book.get(monster)
  const scene=readEncounter({level:47,rows:[{key:monster,hp:500,init:1},{key:'class/wizard'},{key:'',name:'<b>player',max:8,hp:-1,init:5}]},book)
  assert.equal(scene.level,20)
  assert.equal(scene.rows.length,2)
  assert.equal(xpTotal(scene,book),50)
  assert.equal(scene.rows[0].hp,e.hp)
  nextCombatant(scene)
  assert.equal(scene.rows[0].hp,0)
  assert.doesNotMatch(encounterView(scene),/<b>player/)
  nextCombatant(scene)
  nextCombatant(scene)
  assert.equal(scene.round,2)
  assert.deepEqual(readEncounter(scene,book),scene)
})
test('bastion level, single use orders, weekly journal and event boundaries',()=>{
  assert.equal(facilities.length,29)
  assert.deepEqual([4,5,9,13,17].map(capacity),[0,2,4,5,6])
  const h=make('rogue',{level:4,bastion:{rooms:[0,28],orders:[true,true]}})
  advanceBastion(h,1)
  assert.equal(h.bastion.day,0)
  h.level=5
  advanceBastion(h,2)
  assert.match(h.bastion.log[0],/Исследование/)
  assert.doesNotMatch(h.bastion.log[0],/Военный зал/)
  advanceBastion(h,100)
  assert.match(h.bastion.log[0],/Сокровище/)
  assert.equal(h.bastion.day,14)
  assert.deepEqual(readHero(h).bastion,h.bastion)
})
test('Azeroth heroes have distinct class choices and preserve localized names on import',()=>{
  assert.deepEqual([wowJobs.length,wowFolk.length],[13,16])
  for(const [race] of wowFolk.entries()){
    const h=readHero({...createHero(),wow:true,job:race%wowJobs.length,race,level:20})
    const d=calculate(h)
    for(const step of [0,1,2,3,4,5,6,8])assert.doesNotMatch(editor(h,d,{step,query:'',queryFilter:''}),/NaN|undefined/)
    const {hero}=importFile(JSON.stringify(toLss(h)))
    assert.deepEqual([hero.wow,hero.job,hero.race],[true,h.job,race])
  }
})
