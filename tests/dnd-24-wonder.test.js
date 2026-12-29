import test from 'node:test'
import assert from 'node:assert/strict'
import {spells} from '../catalog.js'
import {book} from '../book.js'
import {wonderResult} from '../dnd-wonder.js'

function checkCast(result,en){
  const spell=spells.find(s=>s.en===en)
  assert.equal(result.spell,spell)
  assert.equal(result.label,spell.name)
  assert.equal(book.get('spells/'+spell.id).name,spell.name)
  assert.match(result.note,/Сл .*15/)
}

test('all 100 faces follow the 2024 DMG ranges and only three ranges require a second roll',()=>{
  const rows=[
    [1,20,'Случайное заклинание',10],[21,25,'Ошеломление'],[26,30,'Порыв ветра',undefined,'Gust of Wind'],
    [31,35,'Психический удар'],[36,40,'Ливень'],[41,45,'Облако бабочек'],[46,50,'Молния',undefined,'Lightning Bolt'],
    [51,55,'Увеличение'],[56,60,'Появление зверя',4],[61,64,'Буйная трава'],[65,68,'Исчезновение предмета'],
    [69,72,'Уменьшение'],[73,77,'Листва'],[78,82,'Ослепительная вспышка'],
    [83,87,'Невидимость',undefined,'Invisibility'],[88,92,'Поток самоцветов'],
    [93,97,'Превращение',4,'Polymorph'],[98,100,'Окаменение']
  ]
  for(let face=1;face<=100;face++){
    const [,,label,die,en]=rows.find(([lo,hi])=>face>=lo&&face<=hi)
    const result=wonderResult(face)
    assert.equal(result.label,label,'к100 = '+face)
    assert.equal(result.die,die)
    assert.ok(result.note.trim())
    if(en)checkCast(result,en)
    else assert.equal(result.spell,undefined)
    if(!die)assert.equal(wonderResult(face,1),undefined)
  }
})

test('the first fifth of the d100 uses an independent d10 to pick one of five spell cards',()=>{
  const outcomes=['Darkness','Faerie Fire','Fireball','Slow','Stinking Cloud']
  for(let face=1;face<=20;face++){
    for(let d10=1;d10<=10;d10++){
      const result=wonderResult(face,d10)
      checkCast(result,outcomes[Math.ceil(d10/2)-1])
      assert.equal(result.die,undefined)
      assert.match(result.note,/точка.*120 фт/)
    }
  }
})

test('the two d4 tables distinguish an uncontrolled animal from the target of Polymorph',()=>{
  const animals=['Носорог','Слон','Крыса','Крыса']
  const forms=['чёрный медведь','гигантская оса','лягушка','лягушка']
  for(let d4=1;d4<=4;d4++){
    for(let face=56;face<=60;face++){
      const result=wonderResult(face,d4)
      assert.equal(result.label,animals[d4-1])
      assert.equal(result.die,undefined)
      assert.equal(result.spell,undefined)
      assert.match(result.note,/самостоятельно.*1 час.*0 Хитов/)
    }
    for(let face=93;face<=97;face++){
      const result=wonderResult(face,d4)
      checkCast(result,'Polymorph')
      assert.equal(result.die,undefined)
      assert.ok(result.note.includes(forms[d4-1]))
      assert.match(result.note,/ближайшее.*120 фт/)
    }
  }
})

test('range, targeting, damage and repeat saves are explicit in the unusual results',()=>{
  for(const face of [26,46])assert.match(wonderResult(face).note,/Линия.*от вас.*120 фт/)
  assert.match(wonderResult(21).note,/до начала своего следующего хода/)
  assert.match(wonderResult(31).note,/1к6 Психического/)
  assert.match(wonderResult(36).note,/Слабое.*1 минуту.*60 фт.*120 фт/)
  assert.match(wonderResult(41).note,/Сильное.*10 минут.*600.*30 фт.*60 фт/)
  assert.match(wonderResult(51).note,/целью становитесь вы/)
  assert.match(wonderResult(65).note,/120 фт.*10 фт/)
  assert.match(wonderResult(69).note,/1 минуту.*уменьшаетесь/)
  assert.match(wonderResult(78).note,/30 фт.*Телосложения Сл 15.*в конце каждого/)
  assert.match(wonderResult(83).note,/на себя/)
  assert.match(wonderResult(88).note,/1к4 × 10.*1 ЗМ.*30 фт.*5 фт.*1 Дробящего.*поровну/)
  assert.match(wonderResult(100).note,/Телосложения Сл 15.*Опутано.*конце своего следующего хода.*Высшего восстановления/)
})

test('invalid rolls or a mismatched secondary die never resolve to a valid effect',()=>{
  for(const bad of [false,null,NaN,Infinity,-1,0,1.5,'1',[],{}]){
    assert.equal(wonderResult(bad),undefined)
    for(const face of [1,56,93])assert.equal(wonderResult(face,bad),undefined)
  }
  assert.equal(wonderResult(),undefined)
  assert.equal(wonderResult(101),undefined)
  assert.equal(wonderResult(20,11),undefined)
  assert.equal(wonderResult(60,5),undefined)
  assert.equal(wonderResult(97,5),undefined)
})
