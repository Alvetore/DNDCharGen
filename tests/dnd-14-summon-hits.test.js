import test from 'node:test'
import assert from 'node:assert/strict'
import {summonProfiles14} from '../dnd-14-summon-data.js'
import {summonRoll14,summonRollMenu14} from '../dnd-14-summon-actions.js'
import {summonImpact14} from '../dnd-14-summon-hits.js'

function setup(id,chain=false){
  const p=summonProfiles14.get(id)
  const g={id:chain?'find-familiar':'conjure-fey',level:6,left:chain?0:600,
    creatures:[{form:id,temp:0,hp:p.hp,name:''}]}
  const h={system:'dnd5e14',conjuration:{groups:[g]},focus:chain?null:{id:g.id,level:6},path:['warlock']}
  const d={classic:true,canAct:true}
  const group=()=>h.conjuration.groups[0],row=()=>group().creatures[0]
  let renders=0
  function click(op,values={},attrs={}){
    const alert={},result={alert}
    const data={weapon:0,replace:chain,mode0:'normal',mode1:'normal',mode2:'normal',ac0:10,ac1:10,ac2:10,
      impact:0,modifier:0,mode:'normal',defense:'normal',skill:'Атлетика',...values}
    const elements=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{value:String(v),checked:v===true,valueAsNumber:Number(v)}]))
    result.target={form:{elements,querySelector:()=>alert},...attrs}
    summonRoll14(h,d,group(),0,0,p,op,result.target,{
      askDice:(label,dice,finish)=>{
        result.dice=dice
        result.roll=(...faces)=>finish(()=>faces.shift())
      },
      render:()=>{renders++;h.conjuration=structuredClone(h.conjuration)},
      show:(_,html)=>result.html=html
    },chain)
    return result
  }
  function hit(weapon=0,face=20){
    click('attack',{weapon}).roll(face)
    const damage=click('damage')
    return damage.roll?damage.roll(...damage.dice.flatMap(r=>Array(r.count).fill(1))):damage.html
  }
  return {h,d,click,hit,group,row,renders:()=>renders,menu:()=>summonRollMenu14(group(),0,0,p,chain)}
}

test('Only confirmed hits lead to one target effect and an invalid or cancelled save can be retried',()=>{
  const {click}=setup('wolf')
  click('attack').roll(1)
  assert.equal(click('impact').roll,undefined)
  click('attack',{ac0:''}).roll(10)
  assert.equal(click('damage').roll,undefined)
  assert.equal(click('impact').roll,undefined)
  const damage=click('damage',{hit0:true})
  assert.match(damage.roll(3,3),/Спасбросок Силы · Сл 11/)
  assert.equal(click('damage').roll,undefined)
  for(const modifier of [100,1.5,NaN])assert.ok(click('impact',{modifier}).alert.textContent)
  const cancelled=click('impact')
  assert.equal(click('impact').roll(21),undefined)
  const adv=click('impact',{modifier:2,mode:'adv'})
  assert.equal(adv.dice[0].count,2)
  const html=adv.roll(1,9)
  assert.match(html,/Успех/)
  assert.doesNotMatch(html,/сбита с ног/)
  assert.equal(cancelled.roll(7),undefined)
  assert.equal(adv.roll(7,7),undefined)
  assert.equal(click('impact').roll,undefined)
})

test('A bite with a separate poison save does not double poison dice on a crit. Halve before resistance',()=>{
  const {hit,click}=setup('giant-spider')
  assert.match(hit(),/2к8\+3/)
  const save=click('impact',{defense:'resist'})
  assert.deepEqual(save.dice.map(r=>[r.count,r.sides]),[[1,20],[2,8]])
  const out=save.roll(11,7,8)
  assert.match(out,/Урон · яд<\/strong> 3 · Сопротивление/)
  assert.match(out,/парализована/)
  hit()
  assert.doesNotMatch(click('impact',{defense:'immune'}).roll(2,8,7),/парализована/)
  const centipede=setup('giant-centipede')
  centipede.hit()
  assert.match(centipede.click('impact').roll(11,5,4,4),/Урон · яд<\/strong> 0/)
})

test('The two attacks with unconditional poison already include its dice. Only the toad can also grapple',()=>{
  for(const id of ['giant-toad','flying-snake']){
    const {hit,click}=setup(id)
    const html=hit()
    assert.equal(html.match(/· яд<\/strong>/g).length,1)
    if(id==='giant-toad'){
      assert.match(html,/Проверить освобождение/)
      assert.equal(click('impact').dice.length,1)
    }else assert.equal(click('impact').roll,undefined)
  }
})

test('The spider web spends on attack even on a miss, never on cancellation, and survives a rebuilt state',()=>{
  const {click,menu,row,h,renders}=setup('giant-spider')
  const cancelled=click('attack',{weapon:1})
  assert.equal(row().recharge,undefined)
  const attack=click('attack',{weapon:1})
  h.conjuration=structuredClone(h.conjuration)
  assert.match(attack.roll(1),/Промах/)
  assert.equal(row().recharge,'spent')
  assert.equal(renders(),1)
  assert.equal(cancelled.roll(20),undefined)
  assert.equal(click('impact').roll,undefined)
  assert.match(menu(),/value="1" disabled/)
  for(const state of ['spent','roll']){
    row().recharge=state
    assert.equal(click('attack',{weapon:1}).roll,undefined)
    assert.ok(click('attack',{weapon:0}).roll)
  }
  delete row().recharge
  assert.match(click('attack',{weapon:1}).roll(20),/Проверка Силы · Сл 12/)
  assert.equal(click('damage').roll,undefined)
  assert.match(click('impact').roll(12),/освободилась/)
  assert.equal(renders(),2)
})

test('Unknown AC requires confirmation before the web allows an escape check',()=>{
  const {click}=setup('giant-spider')
  const hit=click('attack',{weapon:1,ac0:''}).roll(10)
  assert.match(hit,/Подтвердить попадание/)
  assert.doesNotMatch(hit,/Проверить освобождение/)
  assert.equal(click('impact').roll,undefined)
  assert.equal(click('damage',{hit0:true}).html,undefined)
  assert.ok(click('confirm').alert.textContent)
  assert.match(click('confirm',{hit0:true}).html,/Проверить освобождение/)
  assert.match(click('impact').roll(11),/остаётся опутанной/)
})

test('A scorpion resolves two independent grapples and a sting in any order, each exactly once',()=>{
  const {click}=setup('giant-scorpion')
  click('multi').roll(10,11,20)
  const damage=click('damage')
  const out=damage.roll(2,2,2,2)
  assert.equal(out.match(/>Проверить освобождение</g).length,2)
  assert.equal(out.match(/>Бросить за цель</g).length,1)
  const sting=click('impact',{impact:2})
  assert.equal(sting.dice[1].count,4)
  assert.match(sting.roll(5,4,4,4,4),/Урон · яд<\/strong> 16/)
  assert.equal(click('impact',{impact:2}).roll,undefined)
  const check=click('impact',{impact:1,skill:'Акробатика',mode:'dis'})
  assert.match(check.dice[0].label,/Акробатики/)
  assert.match(check.roll(20,10),/Захват сохраняется/)
  const last=click('impact').roll(12)
  assert.match(last,/освободилась/)
  assert.match(last,/Урон · яд<\/strong> 16/)
  assert.match(last,/Захват сохраняется/)
  assert.doesNotMatch(last,/roll:0:0:impact/)
})

test('Charge requires straight movement. Extra damage is independent of the save and doubles on a critical hit',()=>{
  const {click,hit}=setup('unicorn')
  assert.doesNotMatch(hit(0),/С разбега/)
  assert.match(hit(1),/4к8/)
  assert.match(click('impact').alert.textContent,/разбег/)
  const charge=click('impact',{run:true})
  assert.equal(charge.dice[1].count,4)
  const result=charge.roll(15,4,3,2,1)
  assert.match(result,/Дополнительный урон · колющий<\/strong> 10/)
  assert.doesNotMatch(result,/сбита с ног/)
  hit(1,12)
  assert.match(click('impact',{run:true}).roll(11,2,2),/сбита с ног/)
  const lion=setup('lion')
  lion.hit(1)
  assert.match(lion.click('impact',{run:true}).roll(12),/бонусная атака «Укус»/)
})

test('Special familiar attacks and the couatl distinguish poison, sleep thresholds, and paralysis',()=>{
  for(const [id,index,dc] of [['sprite',1,10],['pseudodragon',1,11]]){
    const {hit,click}=setup(id,true)
    assert.doesNotMatch(hit(0),/Бросить за цель/)
    hit(index)
    assert.match(click('impact').roll(dc-5),/теряет сознание/)
    hit(index)
    assert.doesNotMatch(click('impact').roll(dc-4),/теряет сознание/)
  }
  const imp=setup('imp',true)
  imp.hit()
  assert.match(imp.click('impact').roll(11,5,6,6),/Урон · яд<\/strong> 8/)
  const quasit=setup('quasit',true)
  quasit.hit()
  assert.match(quasit.click('impact').roll(9,4,3),/отравлена на минуту/)
  const couatl=setup('couatl')
  couatl.hit()
  assert.match(couatl.click('impact').roll(12),/отравлена на сутки/)
  assert.match(couatl.hit(1),/не крупнее Среднего/)
  assert.match(couatl.click('impact').roll(15),/освободилась/)
})

test('Disease and delayed effects have their own timing. Critical hits never double ongoing damage',()=>{
  const rat=setup('giant-rat-diseased')
  rat.hit()
  assert.match(rat.click('impact').roll(9),/заболела/)
  for(const [id,sides,n] of [['fire-elemental',10,4],['magmin',6,4],['stirge',4,7]]){
    const {hit,click}=setup(id)
    hit()
    assert.ok(click('impact').alert.textContent)
    const later=click('impact',{due:true})
    assert.deepEqual(later.dice.map(g=>[g.count,g.sides]),[[1,sides]])
    assert.ok(later.roll(4).includes('</strong> '+n+'</div>'))
  }
})

test('An expired group, changed creature, newer action or detached button invalidates pending effects',()=>{
  const {group,click,hit,h}=setup('wolf')
  hit()
  const check=click('impact')
  h.focus=null
  assert.equal(check.roll(1),undefined)
  h.focus={id:'conjure-fey',level:6}
  hit()
  assert.equal(click('impact',{},{isConnected:false}).roll,undefined)
  const old=click('impact')
  click('attack').roll(1)
  assert.equal(old.roll(1),undefined)
  hit()
  group().creatures[0].hp--
  assert.equal(click('impact').roll,undefined)
})

test('Every post-hit form resolves from its own attack index including flat damage, saves and escaping',()=>{
  let count=0
  const types=new Set()
  for(const p of summonProfiles14.values())for(const [index] of p.attacks.entries()){
    if(!summonImpact14(p.id,index))continue
    count++
    types.add(p.id)
    const {click}=setup(p.id)
    const result=click('attack',{weapon:index}).roll(20)
    const damage=click('damage')
    const html=damage.roll?damage.roll(...damage.dice.flatMap(r=>Array(r.count).fill(1))):damage.html||result
    assert.match(html,/roll:0:0:impact/,p.id)
    const action=click('impact',{run:true,due:true})
    const after=action.roll(...action.dice.flatMap(r=>Array(r.count).fill(1)))
    assert.doesNotMatch(after,/NaN|undefined|roll:0:0:impact/,p.id)
  }
  assert.deepEqual([count,types.size],[53,49])
})
