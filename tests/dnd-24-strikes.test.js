import test from 'node:test'
import assert from 'node:assert/strict'
import {equipment} from '../catalog.js'
import {calculate,createHero,readHero} from '../rules.js'
import {sheet} from '../views.js'
import {strikePlan,strikeRerolls,strikeTools} from '../dnd-strikes.js'
import {attackDamage} from '../dnd-effects.js'
import {toLss,fromLss} from '../lss.js'
const names=['Неистовые кулаки','Сражение большим оружием','Пронзатель','Сражение двумя оружиями','Мастер тяжёлого оружия','Мастер древкового оружия','Сражение метательным оружием','Дебошир','Налётчик']
const equipmentIds=(...x)=>x.map(name=>equipment.findIndex(e=>e.name===name))
const build=(options={},feats=names)=>readHero({...createHero(),wow:true,wowJob:false,wowRace:false,race:3,bg:11,level:6,job:2,subclass:1,gear:-1,noBgPack:true,armor:'none',shield:'no',style:'Дуэлянт',mode:'manual',scores:[16,14,12,10,12,8],loot:equipmentIds('Кинжал','Алебарда','Боевой посох','Одноручный арбалет','Копьё','Тяжёлый арбалет'),rewards:feats.map((feat,i)=>({id:'c'+i,feat})),...options})

const row=(d,name)=>d.attacks.find(a=>a.name===name)
function plan(d,name,picks=[],crit=false){
  const attack=row(d,name)
  return strikePlan(d,attack,attackDamage(attack),crit,picks)
}

test('one-handed, thrown, and versatile are choices for this hit only',()=>{
  const d=calculate(build())
  const basic=plan(d,'Копьё')
  assert.equal(basic.bonus,d.mods[0])
  assert.equal(basic.sides,6)
  const thrown=plan(d,'Копьё',['duel','throw','charge'])
  assert.equal(thrown.bonus,d.mods[0]+4)
  assert.deepEqual(thrown.extra,[])
  const two=plan(d,'Копьё',['grip','great','duel','throw'])
  assert.equal(two.sides,8)
  assert.equal(two.bonus,d.mods[0])
  assert.equal(two.floor,3)
  assert.deepEqual(plan(d,'Копьё'),basic)
  const shield=calculate(build({shield:'yes'}))
  assert.equal(plan(shield,'Копьё',['grip','great']).sides,6)
  assert.equal(plan(shield,'Копьё',['grip','great']).floor,1)
  assert.equal(plan(shield,'Копьё',['duel']).bonus,shield.mods[0]+2)
})

test('heavy mastery includes ranged heavy weapons. Pole Strike replaces the first die and excludes attack action perks',()=>{
  const d=calculate(build({},[...names,'Крушитель','Рубака']))
  const picks=['great','heavy','charge']
  const halberd=plan(d,'Алебарда',picks,true)
  assert.equal(halberd.bonus,d.mods[0]+d.pb)
  assert.equal(halberd.floor,3)
  assert.deepEqual(halberd.extra,[['Налётчик',8,1]])
  assert.match(halberd.notes.join(' '),/Рубака.*Помеха/)
  const pole=plan(d,'Алебарда',[...picks,'butt'],true)
  assert.equal(pole.bonus,d.mods[0])
  assert.equal(pole.sides,4)
  assert.deepEqual(pole.extra,[])
  assert.match(pole.notes.join(' '),/Крушитель.*Преимущество/)
  assert.doesNotMatch(pole.notes.join(' '),/Рубака/)
  const bolt=plan(d,'Тяжёлый арбалет',picks)
  assert.equal(bolt.bonus,d.mods[1]+d.pb)
  assert.equal(bolt.floor,1)
  assert.deepEqual(bolt.extra,[])
  assert.equal(plan(d,'Алебарда').bonus,d.mods[0])
})

test('a Light extra attack omits only a positive modifier except with a style or applicable crossbow feat',()=>{
  const plain=calculate(build({},[]))
  assert.equal(plan(plain,'Кинжал',['second']).bonus,0)
  assert.equal(plan(plain,'Одноручный арбалет',['second']).bonus,0)
  const both=calculate(build())
  assert.equal(plan(both,'Кинжал',['second']).bonus,both.mods[0])
  assert.equal(plan(both,'Одноручный арбалет',['second']).bonus,both.mods[1])
  const expert=calculate(build({},['Эксперт по арбалетам','Мастер боя двумя оружиями']))
  assert.equal(plan(expert,'Одноручный арбалет',['second']).bonus,expert.mods[1])
  assert.equal(plan(expert,'Кинжал',['second']).bonus,0)
  assert.equal(plan(expert,'Копьё',['second']).bonus,0)
  assert.equal(plan(expert,'Алебарда',['second']).bonus,expert.mods[0])
  const weak=calculate(build({scores:[16,5,12,10,12,8]},[]))
  assert.ok(weak.mods[1]<0)
  assert.equal(plan(weak,'Одноручный арбалет',['second']).bonus,weak.mods[1])
})

test('Piercer adds one die only on a critical and offers just one reroll per hit. Savage Attacker excludes unarmed attacks',()=>{
  const d=calculate(build())
  const hit=plan(d,'Кинжал',['pierce','clean'],true)
  assert.ok(hit.pierceDie&&hit.pierce&&hit.savage)
  assert.equal(hit.floor,2)
  assert.equal(hit.combo,false)
  assert.equal(plan(d,'Кинжал',['pierce']).pierceDie,false)
  assert.equal(plan(d,'Алебарда',['pierce','clean'],true).floor,1)
  assert.equal(plan(d,'Алебарда',['pierce'],true).pierceDie,false)
  const groups=[{sides:4},{sides:8,minus:true},{sides:6,fixed:true},{sides:4,label:'Пронзатель'}]
  const faces=[[1,4],[1],[6],[3]]
  assert.deepEqual(strikeRerolls(hit,groups,faces).map(o=>o.key),['0:0','0:1','3:0'])
  assert.deepEqual(strikeRerolls(hit,groups,faces,['0:1']),[])
  const fist=plan(d,'Безоружный удар',['clean'])
  assert.equal(fist.floor,2)
  assert.ok(fist.brawler&&fist.combo&&!fist.savage)
  assert.deepEqual(strikeRerolls(fist,groups,[[1,1],[1],[6],[1]],['0:0']).map(o=>o.key),['0:1'])
  const fixed=calculate(build({},['Неистовые кулаки']))
  assert.deepEqual(attackDamage(row(fixed,'Безоружный удар')),{count:0,sides:0,bonus:1+fixed.mods[0]})
  assert.ok(plan(fixed,'Безоружный удар').combo)
})

test('reaction shortcuts follow the equipped shield, weapons, feats and proficiency bonus, without changing AC',()=>{
  const feats=['Сражение без оружия','Перехват','Защита','Мастер щита','Парирующий дуэлянт','Страж']
  const h=build({shield:'yes'},feats),d=calculate(h)
  const tools=strikeTools(d)
  assert.deepEqual(tools.filter(o=>o.sides).map(o=>[o.sides,o.bonus]),[[10,d.pb],[4,0]])
  assert.ok(tools.some(o=>o.label==='Защита'))
  assert.ok(tools.some(o=>o.label==='Парирование'&&o.text.includes('('+String(d.ac+d.pb)+')')))
  assert.match(sheet(h,d),/data-action="strikeReaction"/)
  assert.equal(calculate(h).ac,d.ac)
  const bare=strikeTools(calculate(build({loot:[]},feats)))
  assert.deepEqual(bare.map(o=>o.label),['Урон в захвате','Страж'])
  assert.deepEqual(strikeTools({...d,classic:true}),[])
  assert.ok(plan(d,'Копьё').notes.some(n=>n.includes('Сл '+(8+d.pb+d.mods[0]))))
})

test('conditional damage never changes native or imported Long Story Short formulas, spells or classic rules',()=>{
  const h=build(),d=calculate(h),a=row(d,'Копьё')
  const initial=a.damage
  for(const picks of [['duel','throw'],['grip','great'],['second','pierce']])plan(d,'Копьё',picks,true)
  assert.equal(a.damage,initial)
  assert.equal(strikePlan({...d,classic:true},a,attackDamage(a),true,['duel']),undefined)
  assert.equal(strikePlan(d,{...a,spell:{}},attackDamage(a),true,['duel']),undefined)
  const lss=toLss(h),native=fromLss(lss).hero
  delete lss.forge24
  for(const source of [native,fromLss(lss).hero]){
    const restored=calculate(source)
    assert.equal(row(restored,'Копьё').damage,initial)
    assert.equal(plan(restored,'Копьё').bonus,d.mods[0])
    assert.equal(plan(restored,'Копьё',['duel']).bonus,d.mods[0]+2)
    assert.equal(plan(restored,'Копьё',['grip']).sides,8)
    assert.equal(row(restored,'Копьё').damage,initial)
  }
})
