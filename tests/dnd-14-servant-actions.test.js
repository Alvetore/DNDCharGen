import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {cast14} from '../dnd-14-magic.js'
import {advance14} from '../dnd-14-effects.js'
import {servantAction14,servantControls14} from '../dnd-14-servant-views.js'
import {servants14} from '../dnd-14-servants.js'
import {fromLss,toLss} from '../lss.js'

function setup(type,bonus=6,extra={}){
  const hp=servants14.get(type).hp+(bonus?17:0)
  const h=read14({...create14(),level:17,path:Array(17).fill('wizard'),name:'Ника',
    subclasses:{wizard:classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id==='necromancy')},
    servants:[{id:1,type,name:'Страж',hp,bonusHp:bonus?17:0,damage:bonus,left:14400,order:'Защитить башню'}],...extra})
  const d=calculate14(h)
  function click(op='',data={},target={}){
    const alert={},result={alert}
    const elements=Object.fromEntries(Object.entries({mode14:'normal',ac14:'',distance14:'',modifier14:0,...data}).map(([k,v])=>
      [k,{value:String(v),checked:v===true,valueAsNumber:Number(v)}]))
    result.target={form:{elements,querySelector:()=>alert},...target}
    const key=op==='list'?'list':'combat:1'+(op?':'+op:'')
    servantAction14(h,d,key,result.target,{
      show(title,html){result.title=title;result.html=html},
      done(msg){result.done=msg},
      askDice(label,groups,finish){
        result.label=label
        result.groups=groups
        result.roll=(...faces)=>{finish(()=>faces.shift());return result.html}
      }
    })
    return result
  }
  const attack=(weapon14,data={})=>click('attack',{weapon14,...data})
  const html=click().html
  return {h,d,t:h.servants[0],click,attack,html}
}

test('All six 2014 servants use their own weapon profiles with the necromancer bonus once per hit',()=>{
  const cases=[
    ['skeleton','sword',4,1,6,2],['skeleton','bow',4,1,6,2],['zombie','slam',3,1,6,1],
    ['ghoul','claws',4,2,4,2],['ghoul','bite',2,2,6,2],['ghast','claws',5,2,6,3],['ghast','bite',3,2,8,3],
    ['wight','sword',4,1,8,2],['wight','versatile',4,1,10,2],['wight','bow',4,1,8,2],['wight','drain',4,1,6,2],
    ['mummy','fist',5,2,6,3]
  ]
  for(const [type,weapon,hit,count,sides,bonus] of cases)for(const school of [0,6]){
    const {h,click,attack,html}=setup(type,school)
    const before=structuredClone(h)
    assert.ok(html.includes('value="'+weapon+'"'))
    const a=attack(weapon,{ac14:13})
    assert.equal(a.groups[0].bonus,hit)
    assert.match(a.roll(13-hit),/Попадание/)
    const damage=click('damage')
    assert.deepEqual(damage.groups.map(g=>[g.count,g.sides,g.bonus]),[
      [count,sides,bonus+school],...type==='mummy'?[[3,6,undefined]]:[]])
    assert.match(damage.roll(...Array(6).fill(1)),new RegExp('Урон до защит цели</strong> '+(count+bonus+school+(type==='mummy'?3:0))+'<'))
    assert.equal(click('damage').groups,undefined)
    assert.deepEqual(h,before)
  }
})

test('The combat menu follows actual summoned creatures and is absent on paper or after control expires',()=>{
  const {h,d,click}=setup('skeleton',6,{servants:[],picks:{wizard_prepared:['animate-dead']}})
  assert.ok(cast14(h,d,'wizard','animate-dead','slot3',{servants:{counts:{skeleton:1,zombie:1}}}))
  assert.match(click('list').html,/combat:1/)
  assert.match(click('list').html,/combat:2/)
  assert.match(click().html,/1к6\+8/)
  assert.match(click().html,/только защищается/)
  const print=servantControls14(h,d,true)
  assert.match(print,/Короткий лук/)
  assert.doesNotMatch(print,/button|combat:/)
  advance14(h,14400)
  assert.doesNotMatch(click('list').html,/combat:/)
  assert.equal(click().html,undefined)
})

test('Attacks respect reach, long range, sunlight, advantage, known AC and natural rolls',()=>{
  const {click,attack}=setup('wight',0)
  assert.match(attack('bow',{distance14:601}).alert.textContent,/досягаемости/)
  assert.match(attack('sword',{distance14:6}).alert.textContent,/досягаемости/)
  assert.ok(attack('sword',{ac14:1.5}).alert.textContent)
  assert.equal(attack('constructor').groups,undefined)
  assert.equal(attack('fist').groups,undefined)
  for(const data of [{distance14:151},{sun14:true},{distance14:600,sun14:true}]){
    assert.equal(attack('bow',data).groups[0].count,2)
    assert.equal(attack('bow',{...data,mode14:'adv'}).groups[0].count,1)
  }
  assert.equal(attack('bow',{distance14:150}).groups[0].count,1)
  assert.match(attack('bow',{ac14:3,sun14:true}).roll(20,1),/Промах/)
  assert.equal(click('damage').groups,undefined)
  click()
  assert.match(attack('bow',{ac14:20}).roll(15),/Промах/)
  click()
  assert.match(attack('bow',{ac14:99,mode14:'adv'}).roll(1,20),/Критическое попадание/)
  assert.equal(click('damage').groups[0].count,2)
  click()
  assert.match(attack('sword').roll(4),/Сравните с КЗ/)
})

test('Wight Multiattack permits two bow attacks or two sword attacks with only one drain substitution',()=>{
  const {click,attack,h}=setup('wight')
  const before=structuredClone(h)
  assert.match(attack('bow',{multi14:true}).roll(1),/Вторая атака/)
  assert.equal(attack('sword').groups,undefined)
  assert.equal(attack('bow',{multi14:true}).groups,undefined)
  assert.doesNotMatch(attack('bow').roll(1),/Вторая атака/)
  assert.equal(attack('bow').groups,undefined)
  click()
  assert.match(attack('sword',{multi14:true}).roll(9),/combat:1:miss/)
  assert.match(click('miss').html,/Вторая атака/)
  assert.equal(attack('bow').groups,undefined)
  assert.doesNotMatch(attack('drain').roll(1),/Вторая атака/)
  click()
  attack('drain',{multi14:true,ac14:10}).roll(12)
  assert.equal(attack('sword').groups,undefined)
  const html=click('damage').roll(3)
  assert.match(html,/value="11"/)
  assert.match(html,/Сл 13/)
  assert.equal(attack('drain').groups,undefined)
  assert.equal(attack('bow').groups,undefined)
  assert.ok(click('save',{taken14:-1}).alert.textContent)
  const save=click('save',{taken14:5})
  assert.match(save.roll(12),/Максимум хитов −5/)
  assert.equal(click('save',{taken14:5}).groups,undefined)
  assert.match(attack('versatile').roll(20),/Критическое попадание/)
  assert.doesNotMatch(click('damage').roll(3,4),/Вторая атака/)
  assert.deepEqual(h,before)
})

test('Ghoul and ghast claws differ on elves, bites never paralyze and only the ghast has Stench',()=>{
  for(const type of ['ghoul','ghast']){
    const {attack,click,h}=setup(type)
    const before=structuredClone(h)
    assert.equal(attack('bite',{multi14:true}).groups,undefined)
    attack('bite').roll(15)
    assert.doesNotMatch(click('damage').roll(2,2),/Спасбросок за цель/)
    click()
    attack('claws').roll(12)
    const html=click('damage').roll(2,2)
    assert.equal(html.includes('эльфов'),type==='ghoul')
    assert.match(html,/нежить/)
    assert.ok(click('save',{modifier14:0.25}).alert.textContent)
    assert.match(click('save',{mode14:'dis',modifier14:2}).roll(20,7),/Паралич на 1 минуту/)
    click()
    const stench=click('stench')
    if(type==='ghoul')assert.equal(stench.html,undefined)
    else{
      assert.match(stench.html,/Зловоние/)
      assert.match(click('save').roll(10),/этого вурдалака на 24 ч/)
      click()
      click('stench')
      assert.match(click('save').roll(9),/Цель отравлена/)
    }
    assert.deepEqual(h,before)
  }
})

test('Mummy Glare checks the fail-by-five threshold independently of a follow-up fist',()=>{
  const {click,attack}=setup('mummy')
  for(const [face,expected] of [[6,/Испуг и паралич/],[7,/Испуг до конца/],[11,/всех обычных мумий на 24 ч/]]){
    click()
    assert.match(click('glare').html,/Мудрость · Сл 11/)
    assert.match(click('save').roll(face),expected)
    assert.equal(attack('fist').groups,undefined)
  }
  click()
  assert.match(click('multi').html,/Гниющий кулак/)
  assert.match(click('save').roll(6),/Удар после взгляда/)
  assert.equal(click('multi').html,undefined)
  assert.match(attack('fist').roll(1),/Промах/)
  assert.equal(attack('fist').groups,undefined)
})

test('Paralysis gives advantage but only a successful attack within five feet becomes a critical hit',()=>{
  const {click,attack}=setup('mummy')
  click('multi')
  click('save').roll(6)
  const fist=attack('fist',{paralyzed14:true,ac14:15})
  assert.equal(fist.groups[0].count,2)
  assert.match(fist.roll(2,10),/Критическое попадание/)
  assert.deepEqual(click('damage').groups.map(g=>g.count),[4,6])
  click()
  assert.match(attack('fist',{paralyzed14:true,ac14:15}).roll(2,9),/Промах/)
  assert.equal(click('damage').groups,undefined)
  const archer=setup('skeleton')
  assert.ok(archer.attack('bow',{paralyzed14:true}).alert.textContent)
  const bow=archer.attack('bow',{paralyzed14:true,distance14:30,ac14:12})
  assert.equal(bow.groups[0].count,2)
  assert.doesNotMatch(bow.roll(3,12),/Критическое/)
  assert.equal(archer.click('damage').groups[0].count,1)
  archer.click()
  assert.equal(archer.attack('bow',{paralyzed14:true,distance14:90}).groups[0].count,1)
})

test('A mummy critical doubles both damage pools but neither school bonus nor later daily rot',()=>{
  const {h,click,attack}=setup('mummy')
  const before=structuredClone(h)
  attack('fist').roll(20)
  const damage=click('damage')
  assert.deepEqual(damage.groups.map(g=>[g.count,g.sides,g.bonus]),[[4,6,9],[6,6,undefined]])
  assert.match(damage.roll(...Array(10).fill(1)),/Урон до защит цели<\/strong> 19/)
  assert.match(click('save').roll(11),/Проклятие/)
  const rot=click('rot')
  assert.equal(rot.groups[0].count,3)
  assert.match(rot.roll(1,2,3),/−6 к максимуму/)
  assert.deepEqual(h,before)
})

test('Undead Fortitude uses full incoming damage, preserves orders on success and never spends caster resources',()=>{
  const {h,t,click}=setup('zombie')
  t.hp=2
  click()
  const before=structuredClone(h)
  const request=click('incoming',{amount14:12})
  assert.match(request.label,/Сл 17/)
  assert.equal(request.groups[0].bonus,3)
  assert.equal(request.roll(21),undefined)
  assert.deepEqual(h,before)
  request.roll(14)
  assert.equal(t.hp,1)
  assert.equal(t.order,'Защитить башню')
  request.roll(1)
  assert.equal(t.hp,1)
  assert.deepEqual(fromLss(toLss(h)).hero.servants,h.servants)
  click()
  click('incoming',{amount14:19}).roll(20)
  assert.deepEqual([t.hp,t.left,t.order],[0,0,''])
  assert.equal(click().html,undefined)
  assert.doesNotMatch(click('list').html,/combat:1/)
  before.servants[0]=t
  assert.deepEqual(h,before)
})

test('Radiant or critical damage bypasses Fortitude. Ordinary nonlethal damage works for all servants',()=>{
  for(const flag of ['critical14','radiant14']){
    const {click,t}=setup('zombie')
    assert.equal(click('incoming',{amount14:t.hp,[flag]:true}).groups,undefined)
    assert.deepEqual([t.hp,t.left,t.order],[0,0,''])
  }
  for(const type of servants14.keys()){
    const {click,t}=setup(type)
    const hp=t.hp
    for(const n of [0,-1,1.5,99999])assert.ok(click('incoming',{amount14:n}).alert.textContent)
    assert.ok(click('incoming',{amount14:2}).done)
    assert.equal(t.hp,hp-2)
    assert.equal(t.left,14400)
  }
})

test('Independent undead can act while their caster is stunned. Old, detached and duplicate rolls are inert',()=>{
  const {h,t,click,attack}=setup('zombie',0,{conditions:['stunned'],damage:1})
  const hp=t.hp
  const old=attack('slam')
  click()
  assert.equal(old.roll(20),undefined)
  const detached=click('incoming',{amount14:hp})
  detached.target.isConnected=false
  detached.roll(1)
  assert.equal(t.hp,hp)
  const changed=click('incoming',{amount14:hp})
  advance14(h,1)
  changed.roll(1)
  assert.equal(t.hp,hp)
  click()
  const removed=click('incoming',{amount14:hp})
  h.servants=[{...t}]
  removed.roll(1)
  assert.equal(t.hp,hp)
  assert.equal(h.servants[0].hp,hp)
  click()
  assert.match(attack('slam').roll(20),/Критическое/)
  assert.equal(click('damage').groups[0].count,2)
  assert.deepEqual(h.conditions,['stunned'])
  assert.equal(h.damage,1)
})
