import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,spells} from '../catalog.js'
import {book,findEntries} from '../book.js'
import {createHero,readHero,calculate,castSpell,castingOptions,changeSpell,setCustomSpell,rollStat,d20Test,damageRoll} from '../rules.js'
import {applyCast,stopFocus,tickSession} from '../dnd-session.js'
import {readFaces,faceRoller,formula} from '../dnd-dice.js'
import {customSpell,spellRolls} from '../dnd-spells.js'
import {spirits,spiritStats} from '../dnd-spirits.js'
import {activeSummon,summonPreset,spiritPreset,saveSummon,summonStats,summonSpells,changeSummonHP} from '../dnd-summons.js'
import {toLss,fromLss} from '../lss.js'
import {diceChoice,spellRollMenu,summonEditor,sheet,spellRows} from '../views.js'

const spell=en=>spells.find(s=>s.en===en)
const job=id=>classes.findIndex(c=>c.id===id)
const wizard=(extra={})=>({...createHero(),race:3,bg:11,level:6,job:job('wizard'),...extra})
const reload=h=>readHero(JSON.parse(JSON.stringify(h)))
const group=(h,key)=>calculate(h).magic.groups.find(g=>g.key===key)
const toggle=(h,key,id)=>{
  const {magic}=calculate(h)
  return changeSpell(h,magic,magic.groups.find(g=>g.key===key),id)
}
const own={id:'own-0123456789ab',name:'Луч <тест>',school:'Воплощение',level:1,stat:4,check:'attack',result:'damage',
  count:2,sides:6,scale:1,bonus:1,addMod:true,duration:'1 минута',concentration:true,description:'<img onerror=alert()>'}

test('physical dice keep the actual faces and reject incomplete or out-of-range input',()=>{
  const g={count:3,sides:8,bonus:-1}
  for(const input of ['','9 3 2','2 3','1 2 3 4','12','-1 2 3','0 2 3','1.5 2 3','2e0 2 3'])assert.equal(readFaces(input,g),undefined)
  assert.deepEqual(readFaces(' 1, 8  8 ',g),[1,8,8])
  assert.deepEqual(readFaces('100',{count:1,sides:100}),[100])
  assert.equal(formula(g),'3к8-1')
  assert.equal(rollStat(faceRoller([{count:4,sides:6}],[[6,2,1,3]])),11)
  const markup=diceChoice('<тест>',[g])
  assert.match(markup,/Бросить в приложении/)
  assert.match(markup,/Применить мой бросок/)
  assert.doesNotMatch(markup,/<тест>/)
  const d=calculate(wizard({effects:{bless:2},buffs:[{kind:'custom',name:'Бонус',scope:'attack',mode:'adv'}]}))
  const roll=d20Test(d,'spellAttack',0,faceRoller([{sides:20},{sides:4}],[[4,15],[3]]))
  assert.equal(roll.total,18+d.magic.sources[0].attack)
})
test('the spell roll menu uses the paid level, separates hit rolls and saves, and never spends another slot',()=>{
  const s=spell('Chromatic Orb'),h=wizard({picks:{prepared:[s.id]}})
  const token='job|prepared|'+s.id
  assert.ok(castSpell(h,token,'slot1'))
  const d=calculate(h),src=d.magic.sources[0]
  const plan=spellRolls(d,src,s,2)
  assert.ok(plan.orb&&plan.attack&&plan.rolls[0].hit)
  assert.equal(formula(plan.rolls[0]),'4к8')
  assert.match(spellRollMenu(src,s,plan,true),/Крит · 8к8/)
  const dice=(en,l)=>spellRolls(d,src,spell(en),l).rolls.map(formula)
  assert.deepEqual(dice('Chromatic Orb'),['3к8'])
  assert.deepEqual(dice('Fireball',5),['10к6'])
  assert.deepEqual(dice('Magic Missile',2),['1к4+1','4к4+4'])
  assert.deepEqual(dice('Scorching Ray',4),['2к6'])
  assert.deepEqual(dice('Cure Wounds',2),['4к8+'+d.mods[src.stat]])
  assert.deepEqual(dice('Ice Knife',2),['1к10','3к6'])
  assert.deepEqual(dice('Wall of Ice',7),['12к6','6к6'])
  assert.deepEqual(dice('Eldritch Blast'),['1к10'])
  assert.deepEqual(dice('Fire Bolt'),['2к10'])
  assert.deepEqual(dice('Mirror Image'),['3к6','2к6','1к6'])
  assert.deepEqual(dice('Teleport'),['1к100','3к10','2к12','1к8'])
  const fire=spellRolls(d,src,spell('Fireball'))
  assert.ok(!fire.attack&&!fire.rolls[0].hit)
  assert.deepEqual(fire.saves,['Спасбросок Ловкости'])
  assert.equal(fire.dc,src.dc)
  const dispel=spellRolls(d,src,spell('Dispel Magic'))
  assert.equal(dispel.test.key,src.stat)
  assert.equal(dispel.test.kind,'test')
  const contact=spellRolls(d,src,spell('Contact Other Plane'))
  assert.equal(contact.test.kind,'magicSave')
  assert.equal(contact.test.key,3)
  assert.deepEqual(contact.saves,[])
  const strike=spellRolls(d,src,spell('True Strike'))
  assert.ok(strike.weapons.length)
  assert.equal(strike.strike.stat,src.stat)
  assert.equal(strike.rolls[0].bonus,d.mods[src.stat])
  assert.deepEqual(strike.strikeDice,['Излучение',6,1,1])
  assert.deepEqual(spellRolls(d,src,spell('Wall of Ice')).saves,['Спасбросок Ловкости','Спасбросок Телосложения'])
  assert.equal(h.spent.slot1,1)
  assert.equal(calculate(h).magic.slotPools[1].left,2)
})
test('all catalogue spells with specified dice have a roll or a creature block, including upcasts',()=>{
  const d=calculate(wizard({level:17})),src=d.magic.sources[0]
  for(const s of spells){
    const text=book.get('spells/'+s.id).full
    for(const level of new Set([s.level,s.level?9:0])){
      const p=spellRolls(d,src,s,level)
      if(/\d+к\d+|бросьте к\d+|бросает к\d+|\d+%/i.test(text))
        assert.ok(p.rolls.length||p.attack||spirits.has(s.id),s.en)
      if(/атак[ауи] заклинанием/i.test(text))assert.ok(p.attack,s.en)
      for(const r of p.rolls){
        assert.ok(Number.isInteger(r.count)&&r.count>0&&Number.isInteger(r.bonus),s.en)
        assert.ok([4,6,8,10,12,20,100].includes(r.sides),s.en)
      }
    }
  }
})
test('wizard preparation is restricted to the spellbook, including autofill and multiclass heroes',()=>{
  for(const second of [false,true]){
    const prefix=second?'wizard_':'',key=prefix+'book',prep=prefix+'prepared'
    const h=wizard(second?{job:job('fighter'),path:Array(5).fill('wizard')}:{})
    const inside=spell('Identify'),outside=spell('Fireball')
    h.picks[key]=[inside.id]
    h.picks[prep]=[]
    assert.deepEqual(group(h,prep).pool,[inside])
    assert.doesNotMatch(spellRows(group(h,prep),{}),/Огненный шар/)
    assert.equal(toggle(h,prep,outside.id),false)
    assert.ok(toggle(h,prep))
    assert.deepEqual(group(h,prep).selected,[inside])
    assert.ok(toggle(h,key,outside.id))
    assert.deepEqual(group(h,prep).selected,[inside])
    assert.ok(toggle(h,prep,outside.id))
    assert.ok(toggle(h,prep,outside.id))
    assert.ok(group(reload(h),prep).pool.includes(outside))
  }
})
test('custom spells support preparation, ritual, concentration, editing, import, and removal',()=>{
  const h=wizard({picks:{prepared:[],book:[]}})
  assert.ok(setCustomSpell(h,own.id,{...own,inBook:true,ritual:true}))
  const s=h.customSpells[0]
  assert.equal(s.stat,3)
  assert.deepEqual(group(h,'prepared').pool,[s])
  assert.ok(castSpell(h,'job|book|'+s.id,'ritual'))
  assert.equal(h.focus.left,10)
  assert.equal(h.spent.slot0,undefined)
  assert.ok(toggle(h,'prepared',s.id))
  assert.ok(castSpell(h,'job|prepared|'+s.id,'slot1'))
  assert.equal(h.focus.level,2)
  assert.equal(h.spent.slot1,1)
  for(const restored of [reload(h),fromLss(toLss(h)).hero]){
    assert.deepEqual(restored.customSpells,[s])
    assert.deepEqual(restored.focus,h.focus)
    assert.deepEqual(group(restored,'prepared').selected,[s])
    assert.doesNotMatch(sheet(restored,calculate(restored)),/<тест>|<img onerror/)
  }
  assert.ok(setCustomSpell(h,own.id,{...own,mode:'once',name:'Дар'}))
  assert.ok(!group(h,'book').selected.some(s=>s.id===own.id))
  assert.ok(setCustomSpell(h,own.id,null))
  assert.equal(h.focus,null)
  assert.equal(h.customSpells.length,0)
  assert.ok(!book.has('spells/'+own.id))
})
test('custom grants have independent counters, scaling, and validated save data',()=>{
  const h=wizard({job:job('fighter')})
  const second='own-aaaaaaaaaaaa'
  for(const id of [own.id,second])assert.ok(setCustomSpell(h,id,{...own,mode:'once'}))
  const d=calculate(h),src=d.magic.sources.find(s=>s.key===own.id)
  const [r]=spellRolls(d,src,h.customSpells[0],3).rolls
  assert.equal(r.count,4)
  assert.equal(r.bonus,1+d.mods[own.stat])
  const token=id=>id+'||'+id
  assert.ok(castSpell(h,token(own.id),'free_'+own.id))
  const restored=reload(h)
  assert.equal(castingOptions(restored,calculate(restored),token(own.id)).options.length,0)
  assert.ok(castSpell(restored,token(second),'free_'+second))
  for(const bad of [{id:'__proto__'},{stat:6},{check:['attack']},{count:51},{sides:3},{level:10},{bonus:'0'},{scale:-1}])
    assert.equal(customSpell({...own,...bad}),undefined)
  const cantrip=customSpell({...own,level:0,check:'dex',ritual:true})
  const plan=spellRolls(d,src,cantrip)
  assert.deepEqual(plan.saves,['Спасбросок Ловкости'])
  assert.ok(!plan.attack&&!cantrip.ritual)
  assert.equal(plan.rolls[0].count,3)
})
function summon(d,en,form,level){
  const id=spell(en).id
  return {spell:id,spiritForm:form,level,slotted:true,bound:true,...spiritPreset(d,id,form,level,'job')}
}
test('summoning articles are searchable, linked both ways, and support every form and slot level',()=>{
  const d=calculate(wizard()),results=findEntries(11,'',{cr:'По заклинанию'})
  assert.equal(results.length,16)
  for(const [id,c] of spirits){
    const article=book.get(c.key),key='spells/'+id
    assert.equal(results.includes(article),!c.wow)
    assert.equal(article.wow,!!c.wow)
    assert.ok(article.related.includes(key)&&book.get(key).related.includes(c.key))
    assert.match(article.full,/Сил\tЛов\tТел\tИнт\tМдр\tХар/)
    assert.doesNotMatch(article.full,/NaN|undefined/)
    assert.ok(summonSpells.includes(book.get(key).spell))
    for(const form of c.forms)for(let level=c.base;level<=9;level++){
      const {preset,attacks}=spiritStats(c,form.label,level,3)
      assert.ok(preset.hp>0&&preset.ac>0&&damageRoll(preset.damage),c.name)
      assert.equal(attacks,c.single?1:Math.floor(level/2))
      const h=wizard(),row={spell:id,spiritForm:form.label,level,slotted:true,bound:true,...spiritPreset(d,id,form.label,level,'job')}
      assert.equal(row.key,c.key)
      assert.ok(saveSummon(h,d,row))
      assert.deepEqual(reload(h).summons,h.summons,c.name)
    }
  }
})
test('a spirit inherits spell attack and DC, responds to damage type and disappears with concentration',()=>{
  const h=wizard({subclass:2})
  applyCast(h,spell('Summon Undead'),5)
  const d=calculate(h),row=summon(d,'Summon Undead','Скелетный',5)
  assert.equal(row.ac,16)
  assert.equal(row.hp,40)
  assert.equal(row.damage,'2к4+8')
  assert.equal(row.attack,d.magic.sources[0].attack)
  assert.equal(row.dc,d.magic.sources[0].dc)
  assert.match(summonEditor(h,d,-1,row),/Скелетный/)
  assert.ok(saveSummon(h,d,row))
  assert.equal(summonStats(d,h.summons[0]).hp,43+d.mods[3])
  changeSummonHP(h,d,0,-10,'Некротический')
  assert.equal(h.summons[0].lost,0)
  stopFocus(h)
  assert.deepEqual(h.summons,[])
  const metal=summon(d,'Summon Construct','Металл',5)
  assert.equal(metal.hp,55)
  assert.equal(metal.ac,18)
  assert.ok(saveSummon(h,d,metal))
  assert.equal(formula(summonStats(d,h.summons[0]).rolls[0]),'1к10')
  changeSummonHP(h,d,0,-7,'Яд')
  assert.equal(h.summons[0].lost,3)
  assert.ok(saveSummon(h,d,summon(d,'Summon Plant','Дерево',5)))
  changeSummonHP(h,d,1,-7,'Огонь')
  assert.equal(h.summons[1].lost,14)
  assert.equal(saveSummon(h,d,{...metal,spell:row.spell}),false)
})
test('battle familiar transforms a single familiar and restores it after temporary HP or time runs out',()=>{
  const h=wizard(),d=calculate(h)
  const key=[...book.values()].find(e=>e.en==='Owl'&&e.cr).key
  const owl={...summonPreset(key),key,spell:spell('Find Familiar').id}
  assert.ok(saveSummon(h,d,owl))
  const battle=summon(d,'Battle Familiar','Могучий',3)
  assert.equal(activeSummon(h,battle.spell),0)
  assert.ok(!saveSummon(h,d,battle))
  assert.ok(saveSummon(h,d,battle,0))
  const b=reload(h)
  assert.equal(b.summons.length,1)
  const stats=summonStats(d,b.summons[0])
  assert.equal(stats.hp,owl.hp)
  assert.equal(stats.temp,35)
  assert.equal(stats.ac,16)
  assert.ok(stats.canAttack)
  changeSummonHP(b,d,0,-35)
  assert.ok(!b.summons[0].battle&&!summonStats(d,b.summons[0]).canAttack)
  tickSession(h,600)
  assert.equal(h.summons[0].temp,0)
  assert.equal(h.summons[0].name,owl.name)
  const single=wizard()
  assert.ok(saveSummon(single,d,battle))
  tickSession(single,600)
  assert.deepEqual(single.summons,[])
})
