import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,equipment} from '../catalog.js'
import {createHero,calculate,points,shopPrice,d20Test,rest,skills} from '../rules.js'
import {toLss,fromLss} from '../lss.js'

// Numeric examples and level progressions from next.dnd.su, see SOURCES.md.
// Soldier grants +2 Str and +1 Con here. No racial or origin spells.
function hero(job,level=1,sub='',overrides={}){
  const index=classes.findIndex(c=>c.id===job)
  const subclass=sub?classes[index].sub.findIndex(s=>s.name===sub):0
  assert.ok(subclass>=0,sub)
  return {...createHero(),job:index,level,subclass,race:3,bg:11,plus2:0,plus1:2,
    mode:'manual',scores:[12,16,13,14,14,16],...overrides}
}
const build=(...args)=>calculate(hero(...args))
const resource=(d,name)=>d.resources.find(r=>r.name===name)
const roll=(d,kind,key,...values)=>d20Test(d,kind,key,()=>values.shift())
const group=(d,key)=>d.magic.groups.find(g=>g.key===key)

test('point buy, ability modifiers, background limit, ASI and level 20 features',()=>{
  assert.equal(points([15,15,15,8,8,8]),27)
  assert.equal(points([8,9,10,11,12,13,14,15]),31)
  const d=build('fighter',1,'',{scores:[19,9,19,3,7,10]})
  assert.deepEqual(d.scores,[20,9,20,3,7,10])
  assert.deepEqual(d.mods,[5,-1,5,-4,-2,0])
  assert.equal(build('fighter',4,'',{scores:[18,15,18,8,8,8]}).scores[0],20)
  assert.deepEqual(build('fighter',20).advances.map(a=>a.level),[4,6,8,12,14,16,19])
  assert.deepEqual(build('rogue',20).advances.map(a=>a.level),[4,8,10,12,16,19])
  assert.equal(build('monk',20).scores[1],24)
  assert.equal(build('barbarian',20,'',{choices:{feat19:'Дар стойкости',stat190:0}}).scores[0],25)
  const ordinary=build('fighter',19,'',{choices:{feat19:'Бдительный'}})
  const boon=build('fighter',19,'',{choices:{feat19:'Дар стойкости',stat190:5}})
  assert.equal(boon.hp,ordinary.hp+40)
  assert.equal(build('fighter',19,'',{choices:{feat19:'Дар скорости'}}).speed,60)
})

test('hit dice with fixed gains, Constitution, toughness and draconic resilience',()=>{
  const dice={barbarian:12,fighter:10,paladin:10,ranger:10,pugilist:10,wizard:6,sorcerer:6}
  for(const c of classes)for(let l=1;l<=20;l++){
    const d=build(c.id,l),die=dice[c.id]??8
    assert.equal(d.hp,die+(l-1)*(die/2+1)+l*d.mods[2],c.id+' '+l)
    assert.equal(d.pb,[2,3,4,5,6][Math.floor((l-1)/4)])
    assert.equal(d.resources.find(r=>r.key==='hitDice').max,l)
  }
  const h=hero('sorcerer',5,'Драконье чародейство',{bg:14,race:2})
  assert.equal(calculate(h).hp,6+4*4+5*(2+1+2+1))
  assert.equal(calculate(h).ac,10+3+4) // Charisma 18 after the level 4 advancement
})

test('shield training, armor caps, styles, Strength penalty and unarmored defense',()=>{
  assert.equal(build('wizard',1,'',{shield:'yes'}).ac,13)
  assert.equal(build('wizard',4,'',{shield:'yes',choices:{feat4:'Знаток лёгких доспехов',stat40:0}}).ac,15)
  assert.equal(build('fighter',1,'',{armor:'Полулаты',shield:'yes',style:'Оборона'}).ac,20)
  assert.equal(build('fighter',4,'',{armor:'Полулаты',shield:'yes',style:'Оборона',choices:{feat4:'Мастер средних доспехов',stat40:1}}).ac,21)
  const heavy=build('fighter',1,'',{armor:'Латный доспех'})
  assert.deepEqual([heavy.ac,heavy.speed],[18,20])
  assert.equal(build('artificer',3,'Бронник',{armor:'Латный доспех',choices:{arcaneArmor:'yes'}}).speed,30)
  assert.equal(build('bard',3,'Коллегия танца',{armor:'none'}).ac,16)
  assert.equal(build('bard',3,'Коллегия доблести',{armor:'Кираса',shield:'yes'}).ac,18)
  assert.equal(build('fighter',7,'Чемпион',{style:'Стрельба',choices:{extraStyle:'Оборона'}}).ac,17)
  assert.equal(build('monk',6,'',{shield:'yes'}).speed,30)
  assert.equal(build('ranger',6,'',{armor:'Колечный доспех'}).speed,30)
})

test('saving throw proficiency stays separate from paladin aura in the sheet and LSS',()=>{
  const h=hero('paladin',6)
  const d=calculate(h)
  assert.equal(d.auraBonus,3)
  assert.deepEqual(d.saveProfs,[4,5])
  assert.deepEqual(d.saves,d.mods.map((mod,i)=>mod+3+(i>=4?3:0)))
  const f=toLss(h),data=JSON.parse(f.data)
  assert.deepEqual(Object.values(data.saves).map(s=>s.isProf),[false,false,false,false,true,true])
  assert.equal(data.bonuses.filter(b=>b.label==='Аура защиты'&&b.expr==='3').length,6)
  delete f.forge24
  assert.deepEqual(calculate(fromLss(f).hero).saves,d.saves)
  h.choices.aura='off'
  assert.deepEqual(calculate(h).saves,d.saves.map(x=>x-3))
  h.scores[5]=8
  delete h.choices.aura
  assert.equal(calculate(h).auraBonus,1)
  const ranger=build('ranger',7,'Сумрачный охотник',{race:1,choices:{feat4:'Устойчивый',stat40:4,ironMind:5}})
  assert.deepEqual(ranger.saveProfs,[0,1,4,5])
  assert.ok(!ranger.advances[0].changes[0].available.includes(1))
  assert.equal(ranger.dark,120)
  assert.equal(ranger.initiative,5)
  assert.equal(build('monk',14).saveProfs.length,6)
})

test('expertise, partial proficiency, subclass skills, initiative and d20 minimums',()=>{
  const bard=build('bard',5)
  for(const s of skills.filter(s=>!bard.prof.trained.includes(s)))assert.equal(bard.skillBonus[s],build('bard',5,'',{adjustments:{trained:skills,expert:[]}}).skillBonus[s]-2)
  const fey=build('ranger',3,'Странник фей')
  assert.equal(fey.checks[5],5)
  assert.equal(fey.skillBonus['Выступление'],7)
  const rogue=build('rogue',7,'Бретёр')
  assert.equal(rogue.initiative,rogue.mods[1]+rogue.mods[5])
  assert.equal(roll(rogue,'skill','Атлетика',4).total,10+rogue.skillBonus['Атлетика'])
  assert.equal(roll(rogue,'test',0,4).total,4+rogue.mods[0])
  const champion=build('fighter',3,'Чемпион')
  assert.equal(roll(champion,'initiative',0,4,17).total,17+champion.initiative)
  assert.equal(roll(champion,'skill','Скрытность',15,4).total,4+champion.skillBonus['Скрытность'])
  assert.equal(roll(champion,'test',1,1,15).total,15+champion.mods[1])
  const barb=build('barbarian',18)
  assert.equal(roll(barb,'saveRoll',0,2).total,barb.scores[0])
  assert.equal(roll(barb,'saveRoll',1,3,16).total,16+barb.saves[1])
  const gnome=build('wizard',1,'',{race:6})
  assert.equal(roll(gnome,'saveRoll',4,4,19).total,19+gnome.saves[4])
  assert.equal(build('fighter',4,'',{choices:{feat4:'Эксперт в навыке'}}).prof.expert.length,1)
  assert.equal(build('wizard',19,'',{choices:{feat19:'Дар умелости'}}).prof.trained.length,18)
  assert.equal(build('cleric',3,'Домен знаний').prof.expert.length,2)
})

test('gold and Crafter discount use identical prices in the shop and balance',()=>{
  const item=equipment.findIndex(e=>e.name==='Щит')
  const h=hero('fighter',1,'',{bg:10,gear:-1,custom:'Плащ, Щит',noBgPack:true,extraGold:8.04,cart:[item]})
  const d=calculate(h)
  assert.equal(shopPrice(equipment[item],d.discount),8)
  assert.equal(d.gold,0.04)
  assert.ok(d.shield)
  assert.ok(d.prof.toolList.length>=4)
  assert.equal(calculate(fromLss(toLss(h)).hero).gold,0.04)
})

test('spell slots, prepared spells and ability by class and level',()=>{
  // Each digit gives the number of slots of a successive spell level.
  const full='2 3 42 43 432 433 4331 4332 43331 43332 433321 433321 4333211 4333211 43332111 43332111 433321111 433331111 433332111 433332211'.split(' ')
  const prepared=[4,5,6,7,9,10,11,12,14,15,16,16,17,17,18,18,19,20,21,22]
  const half=[2,3,4,5,6,6,7,7,9,9,10,10,11,11,12,12,14,14,15,15]
  const wizard=[...prepared.slice(0,13),18,19,21,22,23,24,25]
  for(let l=1;l<=20;l++){
    for(const [id,stat] of Object.entries({wizard:3,artificer:3,cleric:4,druid:4,ranger:4,bard:5,sorcerer:5,paladin:5,warlock:5})){
      const d=build(id,l)
      const halfCaster=['ranger','paladin','artificer'].includes(id)
      const pact=id==='warlock'
      const slots=pact?'0'.repeat(Math.min(4,Math.floor((l-1)/2)))+(l===1?1:l<11?2:l<17?3:4):full[halfCaster?Math.floor((l-1)/2):l-1]
      assert.equal(d.magic.slots.join(''),slots,id+' '+l)
      const expected=halfCaster?half:id==='wizard'?wizard:id==='sorcerer'?[2,4,...prepared.slice(2)]:pact?[2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15]:prepared
      assert.equal(group(d,'prepared').max,expected[l-1],id+' '+l)
      assert.equal(d.magic.sources[0].stat,stat)
      assert.equal(d.magic.sources[0].attack,d.mods[stat]+d.pb)
    }
    if(l<3)continue
    for(const [id,sub] of [['monk','Мистический воин'],['fighter','Мистический рыцарь'],['rogue','Мистический ловкач']]){
      const d=build(id,l,sub)
      assert.equal(d.magic.slots.join(''),full[Math.floor((l-1)/3)])
      assert.equal(group(d,'prepared').max,[3,4,4,4,5,6,6,7,8,8,9,10,10,11,11,11,12,13][l-3])
      assert.equal(d.magic.sources[0].stat,id==='monk'?4:3)
      assert.equal(group(d,'cantrip').max,l<10?2:3)
      assert.ok(group(d,'prepared').pool.every(s=>s.classes.includes(id==='monk'?'Чародей':'Волшебник')))
    }
  }
})

test('bonus spells, independent free uses, wizard book and spell-granting feats',()=>{
  for(const [job,level,name] of [['paladin',5,'Find Steed'],['artificer',1,'Mending'],['warlock',9,'Contact Other Plane']]){
    assert.ok(build(job,level).magic.sources[0].fixed.some(g=>g.spell.en===name))
  }
  const warlock=build('warlock',5,'Архифея',{race:1})
  const misty=warlock.resources.filter(r=>r.name==='Туманный шаг')
  assert.equal(new Set(misty.map(r=>r.key)).size,2)
  assert.deepEqual(misty.map(r=>r.max),[warlock.mods[5],1])
  const wizard=build('wizard',20)
  const book=wizard.magic.groups.flatMap(g=>g.selected).filter(s=>s.level)
  assert.equal(new Set(book).size,6+19*2+9)
  assert.equal(wizard.magic.sources[0].school.missing,0)
  assert.equal(group(wizard,'signature').selected.length,2)
  assert.equal(wizard.resources.filter(r=>r.key.startsWith('signature')&&r.reset==='short').length,2)
  const touched=build('fighter',4,'',{choices:{feat4:'Затронутый феями',stat40:5}})
  assert.equal(touched.magic.sources[0].stat,5)
  assert.ok(group(touched,'featMagic4').pool.every(s=>s.level===1&&['Очарование','Прорицание'].includes(s.school)))
  const mage=build('fighter',8,'',{bg:4,choices:{feat4:'Посвящённый в магию',feat8:'Посвящённый в магию'}})
  assert.equal(new Set(mage.magic.sources.map(s=>s.label.split(' · ').at(-1))).size,3)
})

test('short and long rest restore only eligible charges',()=>{
  const sorc=hero('sorcerer',7)
  const points=resource(calculate(sorc),'Очки чародейства')
  sorc.spent[points.key]=6
  rest(sorc,calculate(sorc),false)
  assert.equal(sorc.spent[points.key],6)
  rest(sorc,calculate(sorc),false,true)
  rest(sorc,calculate(sorc),false,true)
  assert.equal(sorc.spent[points.key],3)
  rest(sorc,calculate(sorc),true)
  assert.deepEqual(sorc.spent,{})
  const soul=hero('rogue',9,'Клинок душ',{spent:{psi:5}})
  rest(soul,calculate(soul),false)
  assert.equal(soul.spent.psi,4)
  assert.equal(resource(calculate(soul),'Кости пси-энергии · к8').max,8)
  const art=build('artificer',11)
  assert.equal(resource(art,'Проблеск гениальности').max,art.mods[3])
  assert.equal(resource(art,'Хранящий заклинания предмет').max,art.mods[3]*2)
})
