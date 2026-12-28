import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {cast14,spellById14} from '../dnd-14-magic.js'
import {resetMeta14} from '../dnd-14-metamagic.js'
import {revivalSpells14,revivalMenu14,revivalAction14} from '../dnd-14-revival.js'

const spare='spare-the-dying',repose='gentle-repose',revive='revivify',raise='raise-dead'
const resurrect='resurrection',trueReturn='true-resurrection'
const day=86400,year=365*day
function hero(){
  return read14({...create14(),name:'Тест',level:20,path:[...Array(17).fill('cleric'),...Array(3).fill('sorcerer')],
    choices:{meta0:'Удвоенное заклинание',meta1:'Далёкое заклинание'},damage:8,
    picks:{cleric_prepared:[repose,revive,raise,resurrect,trueReturn],cleric_cantrips:[spare]}})
}
function menu(h,id,n=spellById14.get(id).level){
  const d=calculate14(h)
  return revivalMenu14(h,d,d.magic.sources.find(s=>s.id==='cleric'),spellById14.get(id),n)
}
function cast(h,id,{n=spellById14.get(id).level,method=n?'slot'+n:'free',meta}={}){
  assert.ok(cast14(h,calculate14(h),'cleric',id,method,{meta}),id)
  return menu(h,id,n)
}
function resolve(h,params={},attrs={}){
  const alert={}
  const data={victim:'Союзник',elapsed:0,held:0,elapsedUnit:1,heldUnit:1,body:'present',soul:true,maxHp:65,
    rests:0,remains:true,hp:0,kind:'living',...params}
  const elements=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{value:String(v),valueAsNumber:Number(v),checked:v===true}]))
  const target={form:{elements,querySelector:()=>alert},...attrs}
  const tools={show:(_,html)=>html,askDice:(label,dice,done)=>({dice,roll:value=>done(()=>value)})}
  return revivalAction14(h,calculate14(h),'resolve',target,tools)??alert.textContent
}
function result(id,data){
  const h=hero()
  cast(h,id)
  return resolve(h,data)
}

test('Each revival form requires the matching actual cast and keeps creature results off the hero',()=>{
  assert.deepEqual([...revivalSpells14],[spare,repose,revive,raise,resurrect,trueReturn])
  for(const id of revivalSpells14){
    const h=hero()
    assert.equal(menu(h,id),'')
    assert.equal(resolve(h),undefined)
    assert.match(cast(h,id),/data-revival14/)
    assert.equal(menu(h,id,11),'')
    assert.equal(menu(h,id===spare?repose:spare),'')
    const after=structuredClone(h)
    const outcome=resolve(h,{victim:'<Дух>'})
    assert.match(id===spare?outcome.roll(3):outcome,/&lt;Дух&gt;/)
    assert.equal(resolve(h),undefined)
    assert.doesNotMatch(menu(h,id),/name="victim"/)
    assert.equal(menu(read14(h),id),'')
    assert.deepEqual(h,after)
  }
})

test('All four deadlines include the boundary, exclude one more second and subtract protection only once',()=>{
  for(const [id,limit] of [[revive,60],[raise,10*day],[resurrect,100*year],[trueReturn,200*year]]){
    assert.match(result(id,{elapsed:limit}),/Хиты после возвращения/,id)
    assert.match(result(id,{elapsed:limit+1}),/Срок истёк/,id)
    assert.match(result(id,{elapsed:limit+day,held:1,heldUnit:day}),/Хиты после возвращения/,id)
    assert.match(result(id,{elapsed:limit+day+1,held:1,heldUnit:day}),/Срок истёк/,id)
  }
})

test('Gentle Repose in a ritual pauses unexpired deadlines for ten days and spends no slot',()=>{
  const h=hero()
  assert.match(cast(h,repose,{method:'ritual'}),/Рассчитать сроки/)
  const html=resolve(h,{elapsed:10,elapsedUnit:60})
  assert.match(html,/Возрождение<\/strong> Срок уже истёк/)
  assert.match(html,/Оживление<\/strong> 19 сут. 23 ч 50 мин/)
  assert.deepEqual(h.spent,{})
  assert.match(result(repose,{elapsed:9,elapsedUnit:6}),/Возрождение<\/strong> 10 сут. 6 с/)
  assert.match(result(repose,{elapsed:10,elapsedUnit:6}),/Возрождение<\/strong> 10 сут.</)
  assert.match(result(repose,{elapsed:11,elapsedUnit:day,held:2,heldUnit:day}),/Оживление<\/strong> 11 сут./)
  assert.match(result(repose,{remains:false}),/Подтвердите/)
})

test('Revivify uses one HP even when upcast, cannot cure old age or replace parts',()=>{
  const h=hero()
  cast(h,revive,{n:6})
  assert.equal(menu(h,revive),'')
  assert.match(resolve(h,{elapsed:10,elapsedUnit:6,body:'vital'}),/Хиты после возвращения<\/strong> 1.*Возможность выжить/s)
  assert.deepEqual(h.spent,{slot6:1})
  assert.match(result(revive,{age:true}),/старости/)
  assert.match(result(revive,{body:'gone'}),/Нет тела/)
})

test('Raise Dead and Resurrection use different body rules, the same penalty and a willing soul',()=>{
  for(const id of [raise,resurrect]){
    assert.match(result(id,{undead:true}),/Цель была нежитью/)
    assert.match(result(id,{soul:false}),/Нужна свободная душа/)
    assert.match(result(id,{body:'gone'}),/Нет тела/)
    for(const n of [0,1,2,3,4,8]){
      const html=result(id,{rests:n})
      assert.match(html,id===raise?/Хиты после возвращения<\/strong> 1</:/Хиты после возвращения<\/strong> 65</)
      assert.ok(html.includes(n>=4?'Штраф снят':'Штраф −'+(4-n)))
    }
  }
  assert.match(result(raise,{body:'vital'}),/Возвращение невозможно/)
  assert.match(result(resurrect,{body:'vital'}),/части тела восстановлены/)
  assert.match(result(resurrect,{age:true}),/старости/)
})

test('Caster drawback checks actual time of death at exactly one year, independently of target rests',()=>{
  assert.doesNotMatch(result(resurrect,{elapsed:year-1}),/нельзя накладывать/)
  assert.match(result(resurrect,{elapsed:year,held:day,rests:4}),/Штраф снят.*нельзя накладывать/s)
  assert.doesNotMatch(result(trueReturn,{elapsed:year}),/нельзя накладывать/)
})

test('True Resurrection restores a former undead creature or creates a body by name',()=>{
  const html=result(trueReturn,{elapsed:200,elapsedUnit:year,body:'named',undead:true})
  assert.match(html,/Хиты после возвращения<\/strong> 65.*нежить.*Новое тело.*10 фт/s)
  assert.doesNotMatch(html,/Штраф/)
  assert.match(result(trueReturn,{body:'gone'}),/произнесите имя/)
  assert.match(result(trueReturn,{age:true}),/старости/)
  assert.match(result(trueReturn,{soul:false}),/Нужна свободная душа/)
})

test('Spare the Dying checks living targets at zero HP and rolls recovery only for those eligible',()=>{
  for(const kind of ['dead','undead','construct'])assert.match(result(spare,{kind}),/не действует/)
  assert.match(result(spare,{hp:1}),/не действует/)
  for(const n of [1,4]){
    const pending=result(spare,{hp:0})
    assert.equal(pending.dice[0].sides,4)
    assert.equal(pending.dice[0].count,1)
    assert.match(pending.roll(n),new RegExp('Цель стабильна.*1 хит через '+n+' ч','s'))
  }
})

test('Twinned stabilization protects against duplicate, stale and cancelled rolls with no extra resource cost',()=>{
  const h=hero()
  assert.match(cast(h,spare,{meta:'twinned'}),/0 \/ 2/)
  const stale=resolve(h),pending=resolve(h)
  assert.equal(pending.roll(5),undefined)
  assert.match(pending.roll(3),/1 \/ 2/)
  assert.equal(stale.roll(2),undefined)
  assert.equal(pending.roll(2),undefined)
  assert.match(resolve(h,{victim:'  СОЮЗНИК  '}),/уже проверена/)
  assert.match(resolve(h,{victim:'Другой'}).roll(2),/2 \/ 2/)
  assert.equal(resolve(h),undefined)
  assert.deepEqual(h.spent,{sorcery:1})
  cast(h,spare)
  const before=resolve(h)
  cast(h,spare)
  assert.equal(before.roll(1),undefined)
  const late=resolve(h)
  resetMeta14(h)
  assert.equal(late.roll(1),undefined)
})

test('Invalid fields and detached forms do not consume the journal or replace sibling actions',()=>{
  const h=hero()
  cast(h,resurrect)
  for(const data of [{elapsed:-1},{elapsed:NaN},{elapsed:5.5},{elapsedUnit:7},{held:1},{held:-1},{heldUnit:'foo'},
    {elapsed:1e15,elapsedUnit:year},{body:'oops'},{rests:-1},{maxHp:0},{victim:' '},{victim:'x'.repeat(61)}])
    assert.equal(typeof resolve(h,data),'string')
  assert.match(menu(h,resurrect),/name="victim"/)
  for(const attrs of [{isConnected:false},{disabled:true}])assert.equal(resolve(h,{},attrs),undefined)
  const host={querySelectorAll:()=>[]}
  resolve(h,{victim:'Друг'},{closest:()=>host})
  assert.match(host.innerHTML,/Друг.*Хиты после возвращения/s)
  assert.doesNotMatch(host.innerHTML,/data-revival14/)
  cast(h,spare)
  const delayed=resolve(h)
  h.system='dnd5e24'
  assert.equal(delayed.roll(1),undefined)
  assert.equal(menu(h,spare),'')
})
