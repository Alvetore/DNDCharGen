import test from 'node:test'
import assert from 'node:assert/strict'
import {programs} from '../cp2020-programs.js'

const byId=new Map(programs.map(p=>[p.id,p]))

test('CP2020 core program tables contain 70 distinct gear cards with valid references',()=>{
  assert.equal(programs.length,70)
  assert.equal(byId.size,70)
  assert.equal(new Set(programs.map(p=>p.name)).size,70)
  const counts={}
  for(const p of programs){
    assert.match(p.id,/^net-[a-z0-9-]+$/)
    assert.equal(p.kind,'gear')
    assert.equal(p.group,'Программы')
    assert.ok(p.note.trim()&&p.name.trim())
    assert.equal(p.fields.Память,p.mu+' MU')
    assert.match(p.fields.Сила,/^[1-8](\/[1-8])?$/)
    assert.ok(Number.isInteger(p.mu)&&p.mu>0&&Number.isInteger(p.price)&&p.price>0)
    for(const id of p.links)assert.ok(id!==p.id&&byId.has(id),p.name+' → '+id)
    const type=p.fields.Класс
    counts[type]=(counts[type]||0)+1
  }
  assert.deepEqual(counts,{
    'Вторжение':3,'Расшифровка':3,'Обнаружение / Тревога':6,'Анти-системный':7,
    'Уклонение / Скрытность':3,'Защита':5,'Анти-ЛЁД':7,'Анти-личностные':12,
    'Контроллер':9,'Утилиты':11,'Демон':4
  })
})

test('CP2020 core Strength, MU and prices follow the columns of the two summary pages',()=>{
  function check(page,powers,memory,prices){
    const cards=programs.filter(p=>p.page===page)
    assert.equal(cards.map(p=>p.fields.Сила).join(' '),powers)
    assert.equal(cards.map(p=>p.mu).join(' '),memory)
    assert.deepEqual(cards.map(p=>p.price),prices)
  }
  check(142,
    '4 2 2 3 4/6 5 3 4 2 3 3 4 3 2 3 4 4 4 3 3 4 3/4 3 4 5 4 4/2 2 4 6 2 3 4 4 3 4 3 3 5',
    '1 2 5 2 2 3 5 5 6 1 1 4 2 2 2 2 2 2 2 1 3 2 1 2 2 2 2 5 5 5 3 3 3 3 3 4 4 4 4',
    [400,360,600,380,400,560,610,700,780,280,280,600,570,540,570,600,600,590,600,300,480,320,150,160,160,170,180,
      1320,1400,1480,880,920,960,1000,6000,6750,6250,6500,7500])
  check(143,
    '4 4 6 4 5 4 3 4 4 3 5 3 3 4 4 5 8 6 3 8 5 4 7 4 4 4 4 3 3 4 5',
    '4 4 6 3 4 3 3 1 1 1 1 1 1 1 1 1 2 2 1 2 1 2 2 1 1 1 1 3 4 4 5',
    [7250,6250,10000,6250,6500,6250,6000,140,140,130,150,130,130,140,140,150,180,160,130,180,150,160,170,140,
      150,140,140,1000,1160,1200,1240])
})

test('CP2020 only three dual Strength cards have alternative powers, in printed order',()=>{
  const choices=programs.filter(p=>p.powers)
  assert.deepEqual(choices.map(p=>[p.id,p.powers]),[
    ['net-wizards-book',[4,6]],['net-replicator',[3,4]],['net-flak',[4,2]]
  ])
  for(const p of choices)assert.equal(p.fields.Сила,p.powers.join('/'))
  assert.match(byId.get('net-wizards-book').note,/Файлового замка.*4.*Кодовых врат.*6/)
  for(const id of ['net-replicator','net-flak']){
    const card=byId.get(id)
    assert.deepEqual(card.links.map(key=>byId.get(key).name),['Питбуль','Ищейка','Адская гончая'])
    assert.match(card.note,/Псы/)
  }
})

test('CP2020 capacity, conditional bonuses and conflicting prices stay distinct from the main columns',()=>{
  const demons=programs.filter(p=>p.fields.Класс==='Демон')
  assert.deepEqual(demons.map(p=>[p.name,Number(p.note.match(/\d+/)[0])]),[
    ['Бес',2],['Ифрит',3],['Суккуб',4],['Балрог',5]
  ])
  assert.equal(byId.get('net-worm').price,600)
  assert.match(byId.get('net-worm').note,/660 eb/)
  assert.equal(byId.get('net-electrolock').fields.Сила,'7')
  assert.match(byId.get('net-electrolock').note,/Силой 3/)
  assert.equal(byId.get('net-home-phone').fields.Сила,'5')
  assert.match(byId.get('net-home-phone').note,/\+2/)
})
