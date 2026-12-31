import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,calculateCP,readCP,textLimits} from '../cp2020.js'
import {editor,sheet} from '../cp2020-views.js'
import {lifeYears,lifeEntry,lifeNotes} from '../cp2020-lifepath.js'

const fail=()=>assert.fail('Лишний бросок')
const sequence=(...faces)=>sides=>{
  const n=faces.shift()
  assert.ok(n>=1&&n<=sides,'Нужна грань 1к'+sides)
  return n
}
const hero=()=>({...createCP(),age:19})
const change=(entry,index,face)=>{
  const rolls=entry.rolls.slice()
  rolls[index]={...rolls[index],face}
  return {...entry,rolls}
}

test('Жизненный путь начинается с 17 лет и не выходит за возраст героя',()=>{
  const h=hero()
  for(const n of [0,15,16])assert.deepEqual(lifeYears(n),[])
  assert.deepEqual(lifeYears(17),[17])
  assert.deepEqual(lifeYears(h.age),[17,18,19])
  assert.equal(lifeYears(150).length,134)
  for(const n of [NaN,-1,17.1,151,'20'])assert.throws(()=>lifeYears(n),/возраст/)
  for(const n of [16,20,17.1,'17'])assert.throws(()=>lifeEntry(h,n,fail),/год/)
  assert.equal(lifeEntry(h,19,sequence(9)).text,'19 · Спокойный год')
  assert.equal(lifeEntry(createCP(),'style',sequence(1,5,3)).text,'Стиль · байкерская кожа, бритая голова, ритуальные шрамы.')
})

test('У внешности три независимых столбца, у мотивов пять, у каждой группы свой набор языков',()=>{
  const h=hero()
  for(const [i,n] of [1,6,2,6,7,6,2,2,2,11].entries()){
    const origin=lifeEntry(h,'origin',sequence(i+1))
    assert.equal(origin.languages.length,n)
    for(const language of origin.languages){
      const chosen=lifeEntry(h,'origin',fail,{...origin,language})
      assert.ok(chosen.text.includes(language+' +8. Знаю уличный жаргон.'))
    }
    for(const [id,count] of [['style',3],['motives',5]]){
      const entry=lifeEntry(h,id,()=>i+1)
      assert.equal(entry.rolls.length,count)
      for(const roll of entry.rolls){
        assert.equal(new Set(roll.options).size,10)
        assert.ok(entry.text.includes(roll.options[i]))
      }
    }
  }
  const russian=lifeEntry(h,'origin',sequence(4),{language:'русский'})
  assert.equal(russian.language,'русский')
  assert.equal(lifeEntry(h,'origin',fail,change(russian,0,3)).language,'японский')
  assert.equal(lifeEntry(h,'origin',fail,{...russian,language:'<script>'}).language,'болгарский')
})

test('Замена одного броска сохраняет общие результаты и удаляет ненужные уточнения',()=>{
  const h=hero()
  const original=lifeEntry(h,'family',sequence(7,6,7,5,9))
  const next=lifeEntry(h,'family',sequence(4),change(original,1,7))
  assert.match(next.text,/потеряли память/)
  assert.match(next.text,/охраняемом корпоративном квартале/)
  assert.deepEqual(lifeEntry(h,'family',fail,change(next,1,6)),original)
  const european=lifeEntry({...h,euOrigin:'core'},'family',sequence(6),original)
  assert.deepEqual(european.rolls.at(-1),{label:'Братья и сёстры',sides:6,face:6,options:undefined})
  assert.throws(()=>lifeEntry({...h,euOrigin:'core'},'family',fail,change(european,4,7)),/1к6/)
  for(const face of [0,-1,1.5,11,NaN,'2'])assert.throws(()=>lifeEntry(h,'style',()=>face),/1к10/)
})

test('Портрет друга, врага или партнёра можно добавить и убрать без переброса события',()=>{
  const h=hero()
  for(const face of [4,5,6,7,8]){
    const event=lifeEntry(h,17,()=>face)
    assert.equal(event.portrait,false)
    const full=lifeEntry(h,17,sequence(2,3,7,5,10),{...event,portrait:true})
    assert.match(full.text,/Портрет · синий деним.*длинные ногти.*Главное · дружба/)
    assert.deepEqual(lifeEntry(h,17,fail,{...full,portrait:false}),event)
    const quiet=lifeEntry(h,17,fail,change(full,0,9))
    assert.equal(quiet.rolls.length,1)
    assert.equal(quiet.portrait,undefined)
    assert.equal(quiet.text,'17 · Спокойный год')
    assert.match(lifeEntry(h,17,sequence(2,2,5),change(quiet,0,1)).text,/500 eb/)
  }
})

test('Только выбранные записи дополняют лист, не изменяя ранги, бюджет, кошелёк и текст других книг',()=>{
  const h={...hero(),euOrigin:'core',euLanguage:'итальянский',ranks:{language:2},money:550,
    background:'Зацепка из Вегаса\n',style:'<Гонщик>',events:'18 · Риск и удача (с. 37)'}
  const before=structuredClone(h)
  const origin=lifeEntry(h,'origin',sequence(4),{language:'русский'})
  const family=lifeEntry(h,'family',sequence(1,5,1,7,1,6))
  const event=lifeEntry(h,18,sequence(1,2,2,3,6,7))
  const notes=lifeNotes(h,[origin,family,event,family])
  assert.deepEqual(h,before)
  assert.equal(notes.count,3)
  assert.match(notes.changes.events,/^18 · Риск.*\n18 · Удача.*1600 eb/)
  assert.match(notes.changes.background,/^Зацепка из Вегаса\nСемья · Комиссионер/)
  assert.match(notes.changes.style,/^<Гонщик>\n.*русский \+8/)
  const saved=readCP(JSON.parse(JSON.stringify({...h,...notes.changes})))
  assert.deepEqual(saved,{...before,...notes.changes})
  assert.deepEqual(lifeNotes(saved,[family,origin,event]),{changes:{},count:0})
  assert.deepEqual(calculateCP(saved).budgets,calculateCP(before).budgets)
  const d=calculateCP(saved)
  for(const html of [editor(saved,d,{step:4}),sheet(saved,d)]){
    assert.match(html,/data-action="cpLife"/)
    assert.match(html,/1600 eb/)
  }
  const print=sheet(saved,d,true)
  assert.match(print,/&lt;Гонщик&gt;\n.*русский \+8/)
  assert.ok(print.includes(family.text)&&print.includes(event.text))
  assert.doesNotMatch(print,/cpLife|<Гонщик>/)
})

test('Превышение лимита одного поля отменяет все добавления, точная граница допустима',()=>{
  const h=hero()
  const entries=[lifeEntry(h,'style',()=>1),lifeEntry(h,'motives',()=>1),lifeEntry(h,17,()=>10)]
  for(const [i,field] of ['style','background','events'].entries()){
    const base={...h,[field]:'я'.repeat(textLimits[field]-entries[i].text.length-1)}
    const notes=lifeNotes(base,entries)
    assert.equal(notes.changes[field].length,textLimits[field])
    const full={...base,[field]:base[field]+'я'}
    const over=lifeNotes(full,entries)
    assert.match(over.error,/лишних знаков — 1\./)
    assert.equal(over.changes,undefined)
    assert.equal(lifeNotes(full,entries.filter((_,index)=>index!==i)).count,2)
  }
  const old={...h,age:150}
  const years=lifeYears(old.age).map(age=>lifeEntry(old,age,()=>6))
  assert.match(lifeNotes(old,years).error,/Жизненные события/)
  assert.equal(lifeNotes(old,years.slice(-2)).count,2)
})
