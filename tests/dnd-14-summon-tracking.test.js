import test from 'node:test'
import assert from 'node:assert/strict'
import {act,row,summon} from './dnd-14-summon-fixture.js'
import {read14} from '../dnd-14.js'
import {fromLss,toLss} from '../lss.js'

function saved(h){
  assert.deepEqual(read14(JSON.parse(JSON.stringify(h))).conjuration,h.conjuration)
  assert.deepEqual(fromLss(toLss(h)).hero.conjuration,h.conjuration)
}
const roll=(h,key,data={},j=0)=>act(h,'roll:0:'+j+':'+key,data)
const attack=(h,weapon=0,ac0=10)=>roll(h,'attack',{weapon,ac0,mode0:'normal',replace:true})
const grip=(h,preyName,preySize,impact=0)=>roll(h,'track',{impact,preyName,preySize})
const track=(h,victim,impact=0,j=0)=>roll(h,'track',{impact,victim},j)
const impact=(h,victim,index=0)=>roll(h,'impact',{impact:index,modifier:0,mode:'normal',defense:'normal',victim})
function hit(h,weapon=0){
  assert.match(attack(h,weapon).roll(15),/Урон попаданий/)
  const damage=roll(h,'damage')
  return damage.roll?damage.roll(...damage.dice.flatMap(d=>Array(d.count).fill(2))):damage
}

test('A scorpion records two distinct claw hits in any order without consuming the sting',()=>{
  const h=summon('giant-scorpion')
  const multi=roll(h,'multi',{ac0:11,ac1:12,ac2:13,mode0:'normal',mode1:'normal',mode2:'normal'})
  multi.roll(12,13,14)
  const html=roll(h,'damage').roll(4,5,6)
  assert.equal(html.match(/roll:0:0:track/g).length,2)
  assert.equal(grip(h,'Не клешня',2,2),undefined)
  const first=grip(h,'  <Маг>   Севера  ',1,1)
  assert.match(first,/&lt;Маг&gt; Севера/)
  assert.doesNotMatch(first,/<Маг>/)
  assert.equal(grip(h,'Копия',1,1),undefined)
  assert.match(grip(h,'<МАГ> СЕВЕРА',2),/уже отмечена/)
  assert.match(grip(h,'Воин',2),/Жало/)
  assert.match(impact(h,'Воин',2).roll(2,1,1,1,1),/Провал/)
  assert.deepEqual(row(h).targets,[{kind:'grip',name:'<Маг> Севера',size:1},{kind:'grip',name:'Воин',size:2}])
  hit(h)
  assert.match(grip(h,'Третий',0),/захваты заняты/)
  saved(h)
})

test('Unconfirmed and missed claws cannot be tracked under a different hit index',()=>{
  const h=summon('giant-scorpion')
  roll(h,'multi',{ac0:'',ac1:10,ac2:10,mode0:'normal',mode1:'normal',mode2:'normal'}).roll(8,14,1)
  const html=roll(h,'damage').roll(5)
  assert.match(html,/name="impact" value="1"/)
  assert.doesNotMatch(html,/name="impact" value="[02]"/)
  assert.equal(grip(h,'Не подтверждена',2),undefined)
  assert.equal(grip(h,'Промах',2,2),undefined)
  assert.match(grip(h,'Воин',0,1),/записано/)
  assert.deepEqual(row(h).targets,[{kind:'grip',name:'Воин',size:0}])
})

test('Constrict and tyrannosaurus bite reject bad sizes and cannot hold a Large target',()=>{
  for(const [species,weapon] of [['couatl',1],['tyrannosaurus-rex',0]]){
    const h=summon(species)
    assert.match(hit(h,weapon),/name="preySize"/)
    for(const size of [-1,1.5,6,''])assert.match(grip(h,'Зверь',size),/размер/)
    for(const size of [3,4,5])assert.match(grip(h,'Зверь',size),/не крупнее Среднего/)
    assert.match(grip(h,' ',2),/имя/)
    assert.match(grip(h,'а'.repeat(61),2),/имя/)
    assert.equal(row(h).targets,undefined)
    assert.match(grip(h,'Зверь',2),/записано/)
    assert.deepEqual(row(h).targets,[{kind:'grip',name:'Зверь',size:2}])
    saved(h)
  }
})

test('A web can be named only after the actual hit, by the right spider and once',()=>{
  const h=summon('giant-spider')
  const cancelled=attack(h,1)
  assert.equal(track(h,'Маг'),undefined)
  assert.match(attack(h,1,'').roll(14),/Подтвердить попадание/)
  assert.equal(cancelled.roll(20),undefined)
  assert.equal(track(h,'Маг'),undefined)
  assert.match(roll(h,'confirm'),/Отметьте/)
  assert.match(roll(h,'confirm',{hit0:true}),/roll:0:0:track/)
  assert.equal(track(h,'Маг',0,1),undefined)
  assert.match(track(h,'  '),/имя/)
  assert.match(track(h,'<Маг>'),/&lt;Маг&gt;/)
  assert.equal(track(h,'Второй'),undefined)
  assert.deepEqual(row(h).targets,[{kind:'web',name:'<Маг>',hp:5}])
  assert.equal(row(h,1).targets,undefined)
  saved(h)
  const miss=summon('giant-spider')
  assert.match(attack(miss,1).roll(1),/Промах/)
  assert.equal(track(miss,'Маг'),undefined)
  assert.equal(row(miss).targets,undefined)
})

test('Burn and drain require damage resolution and reject stale callbacks or a different profile',()=>{
  for(const [species,kind] of [['magmin','burn'],['fire-elemental','burn'],['stirge','drain']]){
    const h=summon(species)
    attack(h).roll(12)
    const cancelled=roll(h,'damage')
    assert.equal(track(h,'Воин'),undefined)
    assert.match(roll(h,'damage').roll(4,3),/name="victim"/)
    assert.equal(cancelled.roll(1,1),undefined)
    assert.equal(track(h,'Воин',1),undefined)
    assert.match(track(h,'Воин'),/записано/)
    assert.equal(row(h).targets.length,1)
    const target=row(h).targets[0]
    assert.equal(target.kind,kind)
    assert.equal(target.name,'Воин')
    assert.equal(target.due,0)
    if(kind==='drain'){
      assert.equal(target.lost,0)
      assert.equal(attack(h),undefined)
    }
    saved(h)
  }
  const h=summon('stirge')
  hit(h)
  act(h,'profile:0:0',{species:'wolf'})
  assert.equal(track(h,'Воин'),undefined)
  assert.equal(row(h).targets,undefined)
})

test('Poison is recorded only on a failed named save. Sleep thresholds use the attack profile',()=>{
  for(const [species,weapon,face,left,asleep] of [
    ['quasit',0,1,10,false],['sprite',1,5,10,true],['sprite',1,6,10,false],
    ['pseudodragon',1,6,600,true],['pseudodragon',1,7,600,false],['couatl',0,12,14400,true]
  ]){
    const h=summon(species)
    const html=hit(h,weapon)
    assert.match(html,/name="victim"/)
    assert.doesNotMatch(html,/roll:0:0:track/)
    assert.equal(track(h,'Воин'),undefined)
    const cancelled=impact(h,'Воин')
    assert.equal(row(h).targets,undefined)
    const result=impact(h,' <Враг> ').roll(face,4,4)
    assert.match(result,/записано.*&lt;Враг&gt;/s)
    assert.doesNotMatch(result,/<Враг>/)
    assert.equal(cancelled.roll(1,1,1),undefined)
    assert.deepEqual(row(h).targets,[{kind:'poison',name:'<Враг>',left,...(asleep?{asleep:true}:{})}],species)
    saved(h)
  }
})

test('Passing, anonymous or stale saves never create named poison records',()=>{
  const h=summon('quasit')
  hit(h)
  assert.match(impact(h,'а'.repeat(61)),/имя/)
  assert.match(impact(h,'Маг').roll(10,2,2),/Успех/)
  assert.equal(row(h).targets,undefined)
  hit(h)
  assert.match(impact(h,'').roll(9,1,2),/Провал/)
  assert.equal(row(h).targets,undefined)
  hit(h)
  const pending=impact(h,'Воин')
  act(h,'dismiss:0:0')
  assert.equal(pending.roll(1,2,2),undefined)
  assert.equal(row(h).targets,undefined)
})
