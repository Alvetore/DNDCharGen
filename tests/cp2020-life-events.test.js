import test from 'node:test'
import assert from 'node:assert/strict'
import {lifeEvent,lifeTheme} from '../cp2020-life-events.js'

// Любой лишний бросок, повтор метки или пропуск уточнения ломает сценарий.
function year(dice,origin=''){
  const labels=[]
  const text=lifeEvent((label,sides=10)=>{
    assert.match(label,/[А-Яа-яЁё]/)
    if(!labels.length)assert.equal(label,'Тема года')
    assert.ok(!labels.includes(label),label)
    const die=dice[labels.length]
    assert.notEqual(die,undefined,'Лишний бросок «'+label+'» для '+JSON.stringify(dice))
    labels.push(label)
    const [n,max]=Array.isArray(die)?die:[die,10]
    assert.equal(sides,max,label)
    return n
  },origin)
  assert.equal(labels.length,dice.length,JSON.stringify(dice))
  assert.match(text,/^(?:(?:Удача|Бедствие|Друг|Враг|Роман) · .+|Спокойный год)$/)
  assert.doesNotMatch(text,/[\r\n:;]|undefined|NaN/)
  return text
}
const faces=Array.from({length:10},(_,i)=>i+1)

test('CP2020 life themes match the quick list and quiet years stop immediately',()=>{
  assert.deepEqual(faces.map(lifeTheme),[
    ...Array(3).fill('Риск и удача (с. 37)'),...Array(3).fill('Друзья и враги (с. 38)'),
    ...Array(2).fill('Романтическая история (с. 39)'),'Спокойный год','Спокойный год'
  ])
  for(const n of [9,10])assert.equal(year([n]),'Спокойный год')
  for(const n of faces){
    if(n%2)assert.match(year([1,n,3,1]),/^Бедствие/)
    else assert.match(year([3,n,6]),/^Удача/)
  }
})

test('CP2020 p. 37 rolls the European amount only for losses, windfalls and extra profits',()=>{
  for(const [prefix,suffix,kind] of [[[2,1,1],[9],/Потеря.*долг/],[[2,2,2],[],/поступление/],[[2,2,3],[],/Сверхприбыль/]]){
    for(const [origin,dice,expected] of [['',[7],'700 eb'],['core',[1,6,9],'1600 eb'],['europe',[10,10,10],'3000 eb']]){
      const text=year([...prefix,...dice,...suffix],origin)
      assert.match(text,kind)
      assert.ok(text.includes(expected),text)
    }
  }
  assert.match(year([3,5,2,10,1],'core'),/Тюрьма.*10 мес\./)
})

test('CP2020 p. 37 misfortunes, secondary rolls, lasting losses and responses',()=>{
  const outcome=(kind,...details)=>year([1,3,kind,...details,1])
  assert.match(outcome(3),/РЕФ −1 навсегда/)
  for(const n of faces){
    assert.match(outcome(4,n),n<=3?/шантаж/:n<=7?/секрет/:/предал/)
    const crash=n<=4||n>=9?outcome(5,n):outcome(5,n,7)
    assert.match(crash,n<=4?/ПРВЛ −5/:n<=6?/больнице 7 мес/:n<=8?/не помню 7 мес/:/8 шансов из 10/)
    assert.match(outcome(6,n),n<=5?/несчастного случая/:n<=8?/неизвестны/:/доказательства/)
    assert.match(outcome(7,n),n<=3?/краже/:n<=5?/трусости/:n<=8?/убийстве/:n===9?/изнасиловании/:/предательстве/)
    assert.match(outcome(8,n),n<=3?/пара местных/:n<=6?/местная полиция/:n<=8?/полиция штата/:/ФБР/)
    assert.match(outcome(9,n),n<=3?/местная фирма/:n<=6?/по всему штату/:n<=8?/городах страны/:/по всему миру/)
    assert.match(outcome(10,n),n<=3?/Нервное.*РЕФ −1/:n<=7?/фобии.*КРУТ −1/:/КРУТ −1 и РЕФ −1/)
    const reactions=[/доброе имя/,/прошлом/,/отомщу/,/принадлежит/,/спасти/]
    assert.match(year([1,1,3,n]),reactions[Math.floor((n-1)/2)])
  }
})

test('CP2020 p. 37 city contacts, training, favours and information never trigger a misfortune response',()=>{
  for(const n of faces)assert.match(year([3,10,1,n]),n<=4?/полиции/:n<=7?/прокуратуре/:/мэрии/)
  const outcomes=[/Сэнсэй.*\+2.*\+1/,/Учитель.*\+1.*ИНТ.*\+2/,/корпорации.*услугу/,
    /Номадов.*месяц.*\+2/,/Знание улиц \+2/,/бустеров.*месяц.*\+2/,/\+1.*Боевых искусств и Драки.*\+2/]
  outcomes.forEach((expected,i)=>assert.match(year([3,2,i+4],'europe'),expected))
})

test('CP2020 p. 38 both sexes and all ten friend and enemy identities',()=>{
  const friends=[/старш/,/младш/,/Наставник/,/Напарник/,/возлюбленн/,/противник/,/приёмн/,/Родственник/,/детства/,/увлечение/]
  const enemies=[/Бывший друг/,/возлюбленн/,/Родственник/,/детства/,/подчинённый/,/начальник/,/Напарник/,/бустеров/,/корпорации/,/Чиновник/]
  for(const n of faces){
    const friend=year([4,5,2,n])
    assert.match(friend,/^Друг/)
    assert.match(friend,friends[n-1])
    assert.notEqual(friend,year([5,1,1,n]))
    const enemy=year([6,6,10,n,1,4,2,8])
    assert.match(enemy,/^Враг.*Он ненавидит меня/)
    assert.match(enemy,enemies[n-1])
    assert.match(year([4,10,9,n,1,1,2,8]),/^Враг.*Она ненавидит меня/)
  }
})

test('CP2020 p. 38 only a disabling injury uses a d6, all enemy tables keep their own thresholds',()=>{
  const causes=[/статуса/,/Потеря/,/оскорбление/,/трусости/,/Увечье/,/беде/,/Отказ/,/неприязнь/,/Соперничество/,/планы/]
  const actions=[/яростная атака/,/избежать/,/удар в спину/,/безразличие/,/грубость/]
  for(const n of faces){
    const text=year([5,7,3,6,n,...(n===5?[[1,6]]:[]),n,n,n])
    assert.match(text,causes[n-1])
    assert.match(text,n<=4?/Она ненавидит меня/:n<=7?/Я ненавижу её/:/Ненависть взаимна/)
    assert.match(text,actions[Math.floor((n-1)/2)])
    assert.match(text,n<=3?/Поддержки нет/:n<=5?/несколько друзей/:n<=7?/целая банда/:
      n===8?/малая корпорация/:n===9?/большая корпорация/:/госведомство/)
  }
  for(const n of [1,2,3,4,5,6]){
    assert.match(year([4,9,2,8,5,[n,6],5,9,1]),n<=2?/потеря зрения/:n<=4?/потеря руки/:/шрамы/)
  }
})

test('CP2020 p. 39 only tragic romances need feelings, problems and ordinary romances end sooner',()=>{
  for(const n of [1,2,3,4])assert.match(year([7,n]),/Роман · Счастливая/)
  for(const n of [8,9,10])assert.match(year([8,n]),/Интрижки/)
  const problems=[/Близкие.*ненавидят/,/избавиться/,/Мои близкие/,/соперник/,/пути разошлись/,
    /ссоримся/,/по работе/,/ревность/,/связь на стороне/,/семейная вражда/]
  const tragedies=[/несчастном случае/,/исчезновение/,/не начались/,/кровная месть/,/похитили/,
    /рассудка/,/покончил с собой/,/погиб в бою/,/Соперник/,/тюрьме/]
  const feelings=[/Меня всё ещё любят/,/Я всё ещё люблю/,/любим друг друга/,/Я ненавижу/,/Меня ненавидят/,
    /ненавидим друг друга/,/остались друзьями/,/Чувства угасли/,/мою симпатию/,/чужую симпатию/]
  for(const n of faces){
    for(const kind of [6,7])assert.match(year([8,kind,n]),problems[n-1])
    const tragedy=year([7,5,n,11-n])
    assert.match(tragedy,tragedies[n-1])
    assert.match(tragedy,feelings[10-n])
  }
})
