import assert from 'node:assert/strict'
import test from 'node:test'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {createHero,readHero,calculate,changeMagicItem,d20Test,changeHitPoints,rest} from '../rules.js'
import {damageAfter,tickEffects} from '../dnd-effects.js'
import {interceptHit} from '../dnd-item-reactions.js'
import {prepareItemEffect} from '../dnd-gear-casting.js'
import {studyAbility} from '../dnd-item-powers.js'
import {sheet} from '../views.js'
import {fromLss,toLss} from '../lss.js'
import {getText,makeText} from '../lss-common.js'

const items=[...book.values()].filter(e=>e.magicItem)
const entry=en=>items.find(e=>e.en===en)
const key=en=>entry(en).key
const job=id=>classes.findIndex(c=>c.id===id)
const hero=(names,extra={})=>readHero({...createHero(),race:3,bg:11,level:5,job:job('wizard'),
  mode:'manual',scores:[10,13,14,16,12,8],armor:'none',shield:'no',
  magicItems:names.map(en=>({key:key(en),equipped:true})),
  attunements:names.filter(en=>entry(en).attune).map(en=>({name:entry(en).name,checked:true})),...extra})
const load=h=>readHero(JSON.parse(JSON.stringify(h)))
const allCopies=h=>{
  const f=toLss(h)
  assert.equal(f.forge24TextVersion,12)
  return [load(h),...[f,{...f,forge24:undefined},JSON.parse(f.data)].map(src=>fromLss(src).hero)]
}
const books=['Manual of Gainful Exercise','Manual of Quickness of Action','Manual of Bodily Health',
  'Tome of Clear Thought','Tome of Understanding','Tome of Leadership and Influence']
const study=(h,en,n)=>changeMagicItem(h,key(en),'studyBook',n)

test('every magic item offers its own effect, choice or reminder on an eligible sheet',()=>{
  assert.ok(items.length>=602)
  for(const e of items){
    const caster=classes.findIndex(c=>e.fields.Классы?.split(', ').includes(c.name))
    const h=hero([],{job:caster<0?job('wizard'):caster,wow:!!e.wow,wowJob:false,wowRace:false,
      race:['Whelm','Dwarven Thrower'].includes(e.en)?2:3,
      magicItems:[{key:e.key,equipped:true}],attunements:e.attune?[{name:e.name,checked:true}]:[]})
    const item=calculate(h).magicGear.items[0]
    assert.ok(item.active,e.key)
    assert.ok(item.effect,e.key)
    assert.doesNotMatch(item.effect,/Эффекты вручную|undefined|NaN|\[object Object\]/,e.key)
  }
})

test('six books give permanent rewards once, keep progress in LSS and never depend on being worn',()=>{
  assert.equal(items.filter(e=>studyAbility(e)!=null).length,6)
  for(const [stat,en] of books.entries()){
    const h=hero([en])
    assert.ok(changeMagicItem(h,key(en),'equip'))
    const before=calculate(h)
    assert.equal(before.magicGear.items[0].study.stat,stat)
    assert.ok(study(h,en,24))
    assert.deepEqual(calculate(h).scores,before.scores)
    for(const copy of allCopies(h))assert.equal(copy.magicItems[0].studyHours,24)
    assert.ok(study(h,en,48))
    assert.equal(study(h,en,48),false)
    assert.equal(study(h,en,0),false)
    assert.equal(h.rewards.length,1)
    const expected=before.scores.map((n,i)=>n+(i===stat?2:0))
    assert.deepEqual(calculate(h).scores,expected)
    if(stat===2)assert.equal(calculate(h).hp,before.hp+h.level)
    for(const copy of allCopies(h)){
      assert.deepEqual(calculate(copy).scores,expected)
      assert.equal(copy.magicItems[0].studyHours,48)
      assert.equal(study(copy,en,48),false)
    }
    const back=fromLss(toLss(h)).hero
    assert.deepEqual(back.rewards,h.rewards)
    assert.ok(changeMagicItem(back,key(en),'remove'))
    assert.deepEqual(calculate(back).scores,expected)
  }
})

test('book bonuses respect the natural ability and cap, including simultaneous gear and reward limits',()=>{
  const h=hero([books[0],'Belt of Storm Giant Strength'])
  const base=hero([]),before=calculate(base).scores[0]
  assert.equal(calculate(h).scores[0],29)
  for(const n of [-1,24.5,49,'48',NaN])assert.equal(study(h,books[0],n),false)
  assert.ok(study(h,books[0],48))
  assert.equal(calculate(h).scores[0],29)
  assert.ok(changeMagicItem(h,key('Belt of Storm Giant Strength'),'equip'))
  assert.equal(calculate(h).scores[0],before+2)
  const capped=hero([books[0]],{scores:[29,10,10,10,10,10]})
  assert.ok(study(capped,books[0],48))
  assert.equal(capped.rewards[0].increase,1)
  assert.equal(calculate(capped).scores[0],30)
  for(const extra of [{scores:[30,10,10,10,10,10]},{conditions:['incapacitated']},
    {rewards:Array.from({length:100},(_,i)=>({id:String(i),name:'Бонус'}))}]){
    const c=hero([books[0]],extra)
    assert.ok(study(c,books[0],21))
    assert.equal(study(c,books[0],48),false)
    assert.equal(c.magicItems[0].studyHours,21)
  }
})

const thimble="Thief's Thimble",cloak='Cloak of Displacement',gloves='Gloves of Missile Snaring'
test('a trap hits the thimble first, only overflow costs temporary HP, interrupts the cloak and checks concentration',()=>{
  const h=hero([thimble,cloak],{temp:10,focus:{id:'10700-web',left:99,level:2,self:false,checks:[]}})
  const trap=n=>interceptHit(h,calculate(h),n,'trap')
  assert.equal(trap(20).left,0)
  assert.equal(h.temp,10)
  assert.deepEqual(h.focus.checks,[])
  assert.equal(h.effects.cloakHit,undefined)
  const cancel=trap(15)
  assert.equal(cancel.left,5)
  assert.equal(trap(1),undefined)
  cancel.undo()
  assert.equal(calculate(h).magicGear.thimble.trapHp,10)
  assert.ok(changeHitPoints(h,calculate(h),-trap(15).left))
  assert.equal(h.temp,5)
  assert.equal(h.damage,0)
  assert.deepEqual(h.focus.checks,[10])
  const back=load(h)
  assert.equal(back.effects.cloakHit,1)
  assert.match(sheet(back,calculate(back)),/data-action="cloakTurn"/)
  tickEffects(back)
  assert.equal(back.effects.cloakHit,undefined)
  back.conditions.push('grappled')
  assert.match(sheet(back,calculate(back)),/подавлен при Скорости 0/)
  for(const copy of allCopies(h)){
    rest(copy,calculate(copy),true)
    assert.equal(copy.magicItems[0].trapDamage,30)
    assert.equal(calculate(copy).magicGear.thimble,undefined)
    assert.equal(interceptHit(copy,calculate(copy),10,'trap'),undefined)
  }
})
test('a replica thimble has its own hit points and never repairs a destroyed original',()=>{
  const id=key(thimble),h=hero([],{level:14,job:job('artificer'),
    replicas:{plans:[id],items:[{key:id,copy:1,equipped:true}]},
    magicItems:[{key:id,equipped:true,trapDamage:30}],attunements:[{name:'Реплика №1 · '+entry(thimble).name,checked:true}]})
  const d=calculate(h)
  assert.equal(interceptHit(h,d,14,'trap').left,0)
  assert.equal(interceptHit(h,d,14,'trap'),undefined)
  for(const copy of allCopies(h)){
    assert.equal(copy.magicItems[0].trapDamage,30)
    assert.equal(copy.replicas.items[0].trapDamage,14)
  }
})

test('missile snaring uses a reaction before resistance, invalid rolls and slowing cannot reduce damage',()=>{
  const h=hero([gloves],{wards:{resist:['Колющий']}})
  const d=calculate(h),roll=n=>interceptHit(h,d,21,'missile',()=>n)
  for(const n of [0,11,1.1])assert.equal(roll(n),undefined)
  assert.equal(roll(6).left,15-d.mods[1])
  assert.equal(damageAfter(d,roll(6).left,'Колющий'),Math.floor((15-d.mods[1])/2))
  assert.match(interceptHit(h,d,1,'missile',()=>10).note,/поймать/)
  for(const extra of [{conditions:['incapacitated']},{effects:{slow:3}},{attunements:[]}]){
    const c=hero([gloves],extra)
    assert.equal(interceptHit(c,calculate(c),8,'missile',()=>10),undefined)
  }
})

test('Study alternatives include the playbill bonus with and without a trained skill, but avoid ordinary rolls',()=>{
  const h=hero(["Thespian's Playbill","Scholar's Anchoring Bangle"],{scores:[10,13,14,16,12,18]})
  const d=calculate(h),bonus=Math.max(1,d.mods[5])
  const training=d.prof.trained.find(k=>['Тайная магия','История','Расследование','Природа','Религия'].includes(k))
  assert.ok(training)
  const t=d20Test(d,'skill',training,()=>4)
  assert.equal(t.total,t.modifier+4)
  assert.ok(t.notes.some(s=>s.includes('программка')&&s.endsWith(String(t.total+bonus))))
  assert.ok(t.notes.some(s=>s.includes('Браслет')&&s.endsWith(String(t.total+6+bonus))))
  assert.ok(!d20Test(d,'saveRoll',3,()=>3).notes.some(s=>s.includes('программка')))
  const low=hero(["Thespian's Playbill"])
  assert.ok(d20Test(calculate(low),'test',3,()=>2).notes.some(s=>s.includes('+1,')))
  const ranger=hero(['Nature’s Mantle'],{job:job('ranger')})
  assert.ok(d20Test(calculate(ranger),'skill','Скрытность',()=>13).notes.some(n=>n.includes('Затаивание')))
})

test('mount, movement, utility and puppet controls persist independently of the hero’s speed and other timers',()=>{
  const timed=['Dictation Quill',"Spell-Slinger's Puppet"]
  const toggles=['Portable Hole','Sweeping Broom','Saddle of the Cavalier','Horseshoes of Speed','Horseshoes of a Zephyr','Boots of False Tracks']
  const h=hero([...timed,...toggles])
  const speed=calculate(h).speed
  for(const m of h.magicItems)assert.ok(prepareItemEffect(h,m.key)?.apply(),m.key)
  tickEffects(h,9)
  const back=load(h)
  assert.equal(calculate(back).speed,speed)
  assert.equal(back.magicItems[1].effectRounds,1)
  assert.ok(prepareItemEffect(back,key(timed[1]),false,{mode:'movePuppet'}).apply())
  tickEffects(back,10)
  assert.equal(back.magicItems[0].effectRounds,581)
  assert.equal(back.magicItems[1].effectRounds,undefined)
  for(const en of toggles){
    assert.ok(prepareItemEffect(back,key(en),true).apply())
    assert.equal(back.magicItems.find(m=>m.key===key(en)).effectRounds,undefined)
  }
  for(const copy of allCopies(back))assert.deepEqual(copy.magicItems.map(m=>m.key),back.magicItems.map(m=>m.key))
})

test('one WoW hearthstone leaves all normal slots usable in either order and preserves arbitrary destination text',()=>{
  const en='Hearthstone',id=key(en)
  const dest='Таверна «У волка» · Изучение — утро (надето)'
  for(const first of [false,true]){
    const h=hero([en,gloves,cloak,thimble],{attunements:[],wow:true})
    const slots=[gloves,cloak,thimble]
    for(const name of first?[en,...slots]:[...slots,en])assert.ok(changeMagicItem(h,key(name),'attune'))
    const d=calculate(h)
    assert.equal(d.magicGear.count,3)
    assert.ok(d.magicGear.items.every(m=>m.active))
    for(const bad of ['',' \nшум','a'.repeat(101)])assert.equal(changeMagicItem(h,id,'returnPoint',bad),false)
    assert.ok(changeMagicItem(h,id,'returnPoint',dest))
    for(const copy of allCopies(h)){
      assert.equal(copy.magicItems[0].returnPoint,dest)
      assert.equal(calculate(copy).magicGear.count,3)
    }
    assert.ok(changeMagicItem(h,id,'attune'))
    assert.equal(changeMagicItem(h,id,'returnPoint','Другое место'),false)
    assert.equal(calculate(h).magicGear.items.filter(m=>m.active).length,3)
  }
})

test('a v9 inventory edit does not duplicate prior book labels or erase personal notes about previously supported items',()=>{
  const name=entry(books[0]).name,ring=entry('Ring of Regeneration').name
  const h=hero([books[0],'Ring of Regeneration'],{blocks:[{key:'items',title:'Предметы',text:name+'\n'+ring}]})
  const f=toLss(h),data=JSON.parse(f.data)
  const lines=getText(data,'items').split('\n').map(r=>r.startsWith('Магический предмет · '+name)?name+' (надето)':r)
  data.text.items=makeText('items',[...lines,'Ещё заметка'])
  const file={...f,data:JSON.stringify(data),forge24TextVersion:9}
  const back=fromLss(file).hero
  assert.deepEqual(back.magicItems,h.magicItems)
  assert.equal(back.blocks.find(b=>b.key==='items').text,[name,ring,'Ещё заметка'].join('\n'))
  assert.equal(fromLss({...file,forge24:undefined}).hero.magicItems.length,1)
})

test('malformed LSS counters stay in player notes and cannot silently replace an existing value',()=>{
  const h=hero([books[2],thimble])
  study(h,books[2],36)
  interceptHit(h,calculate(h),8,'trap')
  const f=toLss(h),data=JSON.parse(f.data)
  const lines=getText(data,'items').replace('36/48','49/48').replace('22/30','31/30')
  data.text.items=makeText('items',lines.split('\n'))
  const back=fromLss({...f,data:JSON.stringify(data)}).hero
  assert.deepEqual(back.magicItems,h.magicItems)
  assert.equal(back.blocks.find(b=>b.key==='items').text,lines)
})
