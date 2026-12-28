import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {cast14,spellById14} from '../dnd-14-magic.js'
import {advance14} from '../dnd-14-effects.js'
import {investigationMenu14,investigationAction14,investigationSpells14} from '../dnd-14-investigation.js'

const school=id=>classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id===id)
const phantasm='phantasmal-force'
const ids=['minor-illusion','silent-image','disguise-self',phantasm,'major-image','glyph-of-warding',
  'hallucinatory-terrain','seeming','programmed-illusion','symbol','project-image']
function hero(id,job='wizard',sub='illusion'){
  const level=job==='wizard'?17:10
  return read14({...create14(),name:'Тест',level,path:Array(level).fill(job),subclasses:{wizard:school(sub)},
    mode:'manual',scores:[10,13,12,16,14,14],choices:{meta0:'Удвоенное заклинание',meta1:'Непреодолимое заклинание'},
    picks:{wizard_book:[id],wizard_prepared:[id],sorcerer_known:[id]}})
}
function menu(h,id,n=spellById14.get(id).level){
  const d=calculate14(h),src=d.magic.sources.find(s=>s.id===h.path[0])
  return investigationMenu14(h,d,src,spellById14.get(id),n)
}
function cast(h,id,n=spellById14.get(id).level,options={}){
  assert.ok(cast14(h,calculate14(h),h.path[0],id,n?'slot'+n:'free',options),id)
  return menu(h,id,n)
}
function check(h,data={},attrs={}){
  const alert={}
  const elements=Object.fromEntries(Object.entries({observer:'Страж',subject:'Маг',confirmed:true,modifier:0,mode:'normal',...data})
    .map(([k,v])=>[k,{value:String(v),valueAsNumber:Number(v),checked:v===true}]))
  const target={form:{elements,querySelector:()=>alert},...attrs}
  const render=()=>calculate14(h)
  const tools={show:(_,html)=>html,render,
    askDice:(_,dice,finish)=>({dice,target,roll:(...faces)=>finish(()=>faces.shift())})}
  return investigationAction14(h,render(),'examine',target,tools)??alert.textContent
}

test('All eleven Intelligence (Investigation) spells require a real casting and compare even ties to its DC',()=>{
  assert.deepEqual([...investigationSpells14].sort(),[...ids].sort())
  for(const id of ids){
    const h=hero(id)
    assert.equal(menu(h,id),'',id)
    assert.match(cast(h,id),/data-action="investigate14"/,id)
    const test=check(h,{modifier:1})
    assert.match(test.dice[0].label,/Проверка Интеллекта \(Расследование\) · Сл 17/,id)
    assert.match(test.roll(16),/17 · Успех/,id)
    assert.equal(menu(read14(JSON.parse(JSON.stringify(h))),id),'',id)
  }
  for(const id of ['mislead','mirage-arcane','phantasmal-killer']){
    assert.equal(cast(hero(id),id),'',id)
  }
})

test('Failed examinations can be repeated. A success is per observer, not global, and is not a dispel',()=>{
  const h=hero('silent-image','wizard','abjuration')
  cast(h,'silent-image')
  assert.match(check(h,{mode:'dis'}).roll(20,1),/Иллюзия не распознана/)
  assert.match(check(h,{mode:'adv'}).roll(1,19),/видит сквозь образ/)
  assert.match(check(h,{observer:'  СТРАЖ '}),/уже распознал/)
  const html=check(h,{observer:'<Дух>',touch:true})
  assert.match(html,/&lt;Дух&gt;/)
  assert.doesNotMatch(html,/<Дух>/)
  assert.match(html,/Физический осмотр/)
  assert.equal(h.focus.id,'silent-image')
  assert.equal(h.spent.slot1,1)
})

test('Contact requires an image or a tangible discrepancy. Sound alone cannot be touched',()=>{
  const h=hero('minor-illusion')
  cast(h,'minor-illusion')
  h.illusion.casts[0].mode='sound'
  assert.doesNotMatch(menu(h,'minor-illusion'),/name="touch"/)
  assert.match(check(h,{touch:true}),/недоступно/)
  assert.match(check(h).roll(17),/едва различимым/)
  advance14(h,10)
  assert.equal(menu(h,'minor-illusion'),'')
  const terrain=hero('hallucinatory-terrain')
  assert.match(cast(terrain,'hallucinatory-terrain'),/очевидно на ощупь/)
  assert.match(check(terrain,{touch:true}),/смутный образ/)
  const programmed=hero('programmed-illusion')
  cast(programmed,'programmed-illusion')
  assert.match(check(programmed,{confirmed:false,touch:true}),/Подтвердите/)
  assert.match(check(programmed,{touch:true}),/отзвук/)
})

test('Seeming records watcher and inspected creature separately and updates only the inspection panel',()=>{
  const h=hero('seeming')
  cast(h,'seeming')
  assert.match(check(h,{subject:' '}),/Заполните/)
  const host={querySelector:()=>null}
  check(h,{touch:true},{closest:selector=>selector==='[data-investigate14]'?host:null})
  assert.match(host.innerHTML,/Страж → Маг/)
  assert.match(check(h,{subject:'Друг'}).roll(17),/Страж → Друг/)
  assert.match(check(h,{observer:'Друг',subject:'Маг'}).roll(17),/Друг → Маг/)
  assert.match(check(h),/уже распознал/)
})

test('Glyph of Warding and Symbol are found, not disarmed, with no automatic touch or save modifiers',()=>{
  for(const id of ['glyph-of-warding','symbol']){
    const h=hero(id)
    assert.doesNotMatch(cast(h,id),/name="touch"/)
    assert.match(check(h,{touch:true}),/недоступно/)
    assert.match(check(h).roll(16),/Руна не найдена/)
    assert.match(check(h).roll(17),/Руна обнаружена. Она по-прежнему действует/)
  }
})

test('Phantasmal Force requires an affected target. Its investigation ignores Heightened Spell and ends concentration on success',()=>{
  const h=hero(phantasm,'sorcerer')
  cast(h,phantasm,2,{meta:'heightened'})
  assert.match(check(h,{confirmed:false}),/Подтвердите/)
  assert.match(check(h,{touch:true}),/недоступно/)
  const first=check(h)
  assert.equal(first.dice[0].count,1)
  assert.match(first.dice[0].label,/Сл 14/)
  assert.match(first.roll(13),/не распознана/)
  assert.equal(h.focus.id,phantasm)
  assert.match(check(h,{observer:'Друг'}),/все цели/)
  assert.match(check(h).roll(14),/Заклинание завершено/)
  assert.equal(h.focus,null)
  assert.equal(check(h),undefined)
})

test('A twinned Phantasmal Force continues for its second target',()=>{
  const h=hero(phantasm,'sorcerer')
  cast(h,phantasm,2,{meta:'twinned'})
  assert.match(check(h).roll(14),/Иллюзия для этой цели окончена/)
  assert.equal(h.focus.id,phantasm)
  assert.match(check(h),/уже распознал/)
  assert.match(check(h,{observer:'Друг'}).roll(14),/Заклинание завершено/)
  assert.equal(h.focus,null)
  assert.equal(h.spent.sorcery,2)
})

test('A successful initial save leaves only one affected target of a twinned Phantasmal Force',()=>{
  const h=hero(phantasm,'sorcerer')
  assert.match(cast(h,phantasm,2,{meta:'twinned'}),/Вторая цель прошла/)
  const cancelled=check(h,{only:true})
  assert.match(menu(h,phantasm),/Вторая цель прошла/)
  assert.doesNotMatch(check(h,{only:true}).roll(2),/Вторая цель прошла/)
  assert.equal(cancelled.roll(19),undefined)
  assert.match(check(h,{observer:'Друг'}),/все цели/)
  assert.match(check(h).roll(14),/Заклинание завершено/)
  assert.equal(h.focus,null)
})

test('Concentration loss cancels a stale check. Major Image at level six is independent of concentration',()=>{
  const h=hero('major-image')
  cast(h,'major-image')
  const pending=check(h)
  h.focus=null
  assert.equal(pending.roll(20),undefined)
  assert.equal(menu(h,'major-image'),'')
  assert.match(cast(h,'major-image',6),/Распознавание иллюзии/)
  assert.equal(h.focus,null)
  assert.match(check(h).roll(20),/Остальные ощущения слабеют/)
})

test('Invalid fields, cancelled or stale callbacks and duplicated submissions have no effect',()=>{
  const h=hero('silent-image')
  cast(h,'silent-image')
  for(const observer of [' ','я'.repeat(61)])assert.match(check(h,{observer}),/Заполните/)
  for(const data of [{modifier:1.5},{modifier:100},{mode:'other'}])assert.match(check(h,data),/Проверьте/)
  for(const attrs of [{disabled:true},{isConnected:false}])assert.equal(check(h,{},attrs),undefined)
  const early=check(h),bad=check(h),stale=check(h)
  assert.equal(bad.roll(21),undefined)
  assert.match(early.roll(11),/Провал/)
  assert.equal(early.roll(11),undefined)
  assert.equal(stale.roll(20),undefined)
  const gone=check(h)
  gone.target.isConnected=false
  assert.equal(gone.roll(17),undefined)
  const previous=check(h)
  assert.doesNotMatch(cast(h,'silent-image'),/Провал/)
  assert.equal(previous.roll(17),undefined)
})
