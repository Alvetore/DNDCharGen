import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {companions14} from '../dnd-14-shape.js'
import {divine14} from '../dnd-14-divine.js'
import {companionControls14} from '../dnd-14-shape-views.js'
import {applySpell14,advance14} from '../dnd-14-effects.js'
import {spellById14} from '../dnd-14-magic.js'
import {toLss,fromLss} from '../lss.js'

const hero=(level=3,id='wolf',extra=[])=>read14({...create14(),name:'Тест',level:level+extra.length,
  path:[...Array(level).fill('ranger'),...extra],subclasses:{ranger:1},choices:{beastCompanion:id},armor:'none'})
const cast=(h,id,options={})=>applySpell14(h,spellById14.get(id),spellById14.get(id).level,options)
const pet=h=>calculate14(h).companion
const yes={checked:true},hit={hit0:yes,hit1:yes}
const val=v=>({value:String(v),valueAsNumber:Number(v)})
const plan={attack0:val(0),attack1:val(0),ac0:val(''),ac1:val('')}
const share=(h,id)=>press(h,'share:'+id,{near:yes})
function press(h,key,elements={},target={},d=calculate14(h)){
  const alert={}
  const result=divine14(h,d,'pet:'+key,{form:{elements,querySelector:()=>alert},...target},{
    done:message=>message,show:(label,html)=>html,
    askDice:(label,dice,finish)=>({dice,roll:(...values)=>finish(()=>values.shift())})
  })
  return result??alert.textContent
}
const wounds=html=>html.match(/data-value="pet:(wounds:[^"]+)"/)?.[1]

test('Beast Master commands follow ranger levels 3, 5, 7, 11 and 15 and the multiclass Extra Attack feature',()=>{
  for(let n=1;n<=20;n++){
    const h=hero(n),c=pet(h),menu=press(h,'orders')
    if(n<3){
      assert.equal(c,undefined)
      assert.equal(menu,undefined)
      continue
    }
    assert.match(menu,/pet:action:dash/)
    assert.equal(menu.includes('pet:bonus:dash'),n>=7)
    assert.equal(c.magical,n>=7)
    assert.equal(c.masterAttack,n>=5)
    assert.equal(press(h,'roll:order',plan).dice.length,n>=11?2:1)
    assert.equal(!!press(h,'spells'),n>=15)
    assert.equal(press(h,'roll:reaction',plan).dice.length,1)
  }
  for(const [job,n,attack] of [['fighter',4,false],['fighter',5,true],['fighter',11,true],['wizard',12,false]]){
    const h=hero(3,'wolf',Array(n).fill(job)),c=pet(h)
    assert.equal(c.masterAttack,attack)
    assert.equal(c.magical,false)
    assert.equal(c.swings,1)
    assert.equal(c.max,12)
    assert.equal(!!press(h,'spells'),false)
    assert.equal(press(h,'roll:order',plan).roll(14).includes('data-action="attack"'),attack)
  }
})

test('All 42 companions expose only available attacks, Giant Badger has the only ordered Multiattack',()=>{
  for(const f of companions14){
    const h=hero(11,f.id),menu=press(h,'orders')
    assert.equal(menu.includes('pet:plan:order'),!!f.attacks.length,f.id)
    assert.equal(menu.includes('pet:plan:multi'),f.id==='giant-badger',f.id)
    assert.equal(!!press(h,'roll:multi',plan),f.id==='giant-badger',f.id)
    assert.equal(!!press(h,'roll:order',plan),!!f.attacks.length,f.id)
    assert.doesNotMatch(menu,/undefined|NaN/)
  }
  assert.equal(press(hero(10,'giant-badger'),'roll:multi',plan),undefined)
  const h=hero(11,'giant-badger')
  const multi=press(h,'roll:multi',{...plan,attack0:val(1),attack1:val(0)})
  assert.deepEqual(multi.dice.map(g=>g.label),['Укус','Когти'])
  const result=multi.roll(20,14)
  assert.match(result,/Критическое попадание.*Сравните с КЗ цели/s)
  assert.match(result,/Одна атака следопыта/)
  const damage=press(h,wounds(result),hit)
  assert.deepEqual(damage.dice.map(g=>[g.count,g.sides,g.bonus]),[[2,6,5],[2,4,5]])
  assert.match(damage.roll(2,3,4,4),/Укус.*10.*Когти.*13/s)
  const paired=press(h,'roll:order',{...plan,attack0:val(1),attack1:val(1)})
  assert.deepEqual(paired.dice.map(g=>g.label),['Когти','Когти'])
})

test('Independent actions and reactions remain available without commands, and never grant Bestial Fury or ranger attacks',()=>{
  const h=hero(11,'giant-badger')
  assert.match(press(h,'roll:alone',plan),/отсутствие следопыта/)
  assert.equal(press(h,'roll:alone',{...plan,absent:yes}).dice.length,1)
  h.conditions.push('stunned')
  assert.doesNotMatch(press(h,'orders'),/pet:action:|pet:bonus:|pet:plan:order/)
  for(const key of ['roll:multi','roll:order','action:dash','bonus:help','move','dodge','choose']){
    assert.equal(press(h,key,{...plan,peace:yes}),undefined,key)
  }
  assert.equal(press(h,'roll:alone',plan).dice.length,1)
  assert.equal(press(h,'roll:aloneMulti',plan).dice.length,2)
  assert.doesNotMatch(press(h,'roll:reaction',plan).roll(20),/Одна атака следопыта/)
  h.conditions=[]
  h.damage=calculate14(h).hp
  assert.equal(press(h,'roll:order',plan),undefined)
  assert.equal(press(h,'roll:reaction',plan).dice.length,1)
  press(h,'hp',{petHp:val(0)})
  for(const key of ['orders','plan:alone','roll:alone','roll:reaction','attack:0','damage:0','critical:0']){
    assert.equal(press(h,key,plan),undefined,key)
  }
})

test('Movement and Dodge need no action. Bonus Help, Dash and Disengage require a nonattacking beast',()=>{
  const h=hero(7,'owl')
  assert.match(press(h,'move'),/Полёт.*60 фт./)
  assert.match(press(h,'dodge'),/преимущество на спасброски Ловкости/)
  assert.match(press(h,'action:dash'),/Полёт.*120 фт./)
  for(const key of ['dash','disengage','help']){
    assert.match(press(h,'action:'+key),/Действие следопыта/)
    assert.equal(press(hero(6),'bonus:'+key,{peace:yes}),undefined)
    assert.match(press(h,'bonus:'+key),/Подтвердите/)
    assert.match(press(h,'bonus:'+key,{peace:yes}),/Бонусное действие следопыта/)
  }
  assert.equal(press(h,'bonus:attack',{peace:yes}),undefined)
  assert.equal(press(h,'action:dodge'),undefined)
})

test('Ordered attacks distinguish advantage, disadvantage and AC on each hit, double dice but not modifiers',()=>{
  const h=hero(11)
  const roll=press(h,'roll:order',{...plan,adv0:yes,dis1:yes,ac0:val(99),ac1:val(1)})
  assert.deepEqual(roll.dice.map(g=>g.count),[2,2])
  const result=roll.roll(12,20,19,1)
  assert.match(result,/Критическое попадание.*Промах/s)
  assert.match(result,/name="hit0" checked/)
  assert.doesNotMatch(result,/name="hit1"/)
  assert.deepEqual(press(h,wounds(result),hit).dice.map(g=>[g.count,g.bonus]),[[4,6]])
  assert.equal(roll.roll(20,20,20,20),undefined)
  const cancelled=press(h,'roll:order',{...plan,adv0:yes,dis0:yes,ac0:val(20),ac1:val(20)})
  assert.equal(cancelled.dice[0].count,1)
  const hits=cancelled.roll(11,12)
  assert.doesNotMatch(hits,/name="hit0"/)
  assert.match(hits,/name="hit1" checked/)
  assert.match(press(h,wounds(hits)),/Отметьте попадания/)
  assert.equal(wounds(press(h,'roll:order',plan).roll(1,1)),undefined)
  const fixed=press(hero(3,'cat'),'critical:0')
  assert.deepEqual(fixed.dice,[])
  assert.match(fixed.roll(),/Когти.*3/)
})

test('Invalid orders, malformed hits, stale or cancelled rolls and disabled buttons cannot resolve',()=>{
  const h=hero(7)
  assert.equal(press(h,'roll:order',{...plan,attack0:val(3)}),undefined)
  assert.match(press(h,'roll:order',{...plan,ac0:val(2.5)}),/целый КЗ/)
  for(const key of ['wounds:order:100','wounds:order:002','wounds:order:000100','wounds:order:010','wounds:multi:000','roll:order:001']){
    assert.equal(press(h,key,hit),undefined,key)
  }
  assert.equal(press(h,'plan:order',{}, {disabled:true}),undefined)
  assert.equal(press(h,'roll:order',plan).roll(21),undefined)
  const dropped=press(h,'roll:order',plan)
  h.conditions.push('paralyzed')
  assert.equal(dropped.roll(14),undefined)
  const stale=press(h,'roll:reaction',plan)
  press(h,'hp',{petHp:val(0)})
  assert.equal(stale.roll(13),undefined)
  assert.equal(h.spent.companionDamage,28)
})

test('Share Spells requires a supported self effect, level 15, a living beast and a distance confirmation',()=>{
  const h=hero(15)
  cast(h,'haste',{self:false})
  assert.equal(share(h,'haste'),undefined)
  cast(h,'invisibility')
  assert.equal(share(h,'invisibility'),undefined)
  cast(h,'longstrider')
  assert.match(press(h,'spells'),/Скороход/)
  assert.match(press(h,'share:longstrider'),/Подтвердите/)
  assert.equal(pet(h).speed,40)
  const spent={...h.spent}
  share(h,'longstrider')
  assert.equal(pet(h).speed,50)
  assert.deepEqual(h.spent,spent)
  assert.equal(share(h,'longstrider'),undefined)
  press(h,'unshare:longstrider')
  assert.equal(h.ongoing[0].left,600)
  assert.equal(pet(h).speed,40)
  press(h,'hp',{petHp:val(0)})
  assert.equal(share(h,'longstrider'),undefined)
  const low=hero(14)
  cast(low,'longstrider')
  low.ongoing[0].companion='wolf'
  assert.equal(pet(read14(low)).speed,40)
})

test('Shared spell effects use the original timers through native and LSS saves without following a replacement beast',()=>{
  const h=hero(15)
  for(const key of ['longstrider','darkvision','haste']){cast(h,key);share(h,key)}
  for(const copy of [read14(h),fromLss(toLss(h)).hero]){
    assert.equal(pet(copy).speed,100)
    assert.equal(pet(copy).ac,20)
    assert.equal(pet(copy).dark,60)
    assert.doesNotMatch(companionControls14(copy,calculate14(copy),true),/<button|<input/)
    advance14(copy,10)
    assert.equal(pet(copy).speed,50)
    assert.equal(pet(copy).ac,18)
    advance14(copy,590)
    assert.equal(pet(copy).speed,40)
  }
  const forged=read14({...h,choices:{beastCompanion:'cat'}})
  assert.equal(pet(forged).shared.length,0)
  press(h,'select',{beast:val('owl')})
  assert.equal(pet(h).shared.length,0)
  press(h,'select',{beast:val('wolf')})
  assert.equal(pet(h).shared.length,0)
  assert.equal(h.focus.id,'haste')
})

test('Bless, Greater Invisibility and Divine Favor affect only the shared companion rolls',()=>{
  const h=hero(15)
  cast(h,'bless')
  assert.equal(press(h,'attack:0').dice.length,1)
  share(h,'bless')
  const roll=press(h,'roll:order',{...plan,ac0:val(23),ac1:val(23)})
  assert.deepEqual(roll.dice.map(g=>g.sides),[20,4,20,4])
  assert.match(roll.roll(11,3,11,2),/Попадание.*Промах/s)
  cast(h,'greater-invisibility')
  share(h,'greater-invisibility')
  assert.equal(press(h,'attack:0').dice[0].count,2)
  assert.equal(press(h,'roll:order',{...plan,dis0:yes}).dice[0].count,1)
  cast(h,'divine-favor')
  share(h,'divine-favor')
  const damage=press(h,'critical:0')
  assert.deepEqual(damage.dice.map(g=>[g.sides,g.count]),[[4,4],[4,2]])
  assert.match(damage.roll(4,4,4,4,3,4),/23.*Излучение.*7/s)
  h.focus=null
  assert.equal(press(h,'critical:0').dice.length,1)
})

test('Shared defenses adjust the beast AC and display its own resistance choices',()=>{
  const h=hero(15,'badger')
  const normal=pet(h).ac
  for(const [id,expected] of [['shield-of-faith',normal+2],['barkskin',Math.max(16,normal)],['shield',normal+5]]){
    cast(h,id)
    share(h,id)
    assert.equal(pet(h).ac,expected,id)
  }
  advance14(h,1)
  assert.equal(pet(h).ac,16)
  cast(h,'mage-armor')
  share(h,'mage-armor')
  assert.equal(pet(h).ac,18)
  for(const [id,choice] of [['protection-from-energy','Кислота'],['fire-shield','Холод'],['protection-from-poison']]){
    cast(h,id,{choice})
    share(h,id)
  }
  const sheet=companionControls14(h,calculate14(h),true)
  assert.match(sheet,/Кислота/)
  assert.match(sheet,/Холод/)
  assert.match(sheet,/Сопротивление урону ядом/)
})
