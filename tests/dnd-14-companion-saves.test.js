import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {companions14} from '../dnd-14-shape.js'
import {companionSaves14} from '../dnd-14-companion-saves.js'
import {companionControls14} from '../dnd-14-shape-views.js'
import {divine14} from '../dnd-14-divine.js'
import {applySpell14,advance14} from '../dnd-14-effects.js'
import {spellById14} from '../dnd-14-magic.js'

const hero=(id='wolf',level=15)=>read14({...create14(),name:'Тест',level,
  path:Array(level).fill('ranger'),subclasses:{ranger:1},choices:{beastCompanion:id}})
const cast=(h,id)=>applySpell14(h,spellById14.get(id),spellById14.get(id).level)
const yes={checked:true},val=v=>({value:String(v),valueAsNumber:Number(v)})
const fields=(i,dc='',extra={})=>({stat:val(i),dc:val(dc),...extra})
function press(h,key,elements={},target={},d=calculate14(h)){
  const alert={}
  target.form??={elements,querySelector:()=>alert}
  const result=divine14(h,d,'pet:'+key,target,{
    done:message=>message,show:(label,html)=>html,
    askDice:(label,dice,finish)=>({dice,roll:(...values)=>finish(()=>values.shift())})
  })
  return result??alert.textContent
}
const save=(h,...args)=>press(h,'save',fields(...args))
const share=(h,id)=>press(h,'share:'+id,{near:yes})

test('All 42 companions use six beast saves on screen and paper, without ranger skill or ability bonuses',()=>{
  assert.equal(companions14.length,42)
  for(const f of companions14){
    const h=hero(f.id,3),d=calculate14(h)
    const saves=companionSaves14(d.companion,d.pb)
    assert.equal(saves.length,6,f.id)
    assert.ok(saves.every(Number.isInteger),f.id)
    assert.deepEqual(saves,companionSaves14(f,6),f.id)
    const menu=press(h,'saves'),sheet=companionControls14(h,d,true)
    assert.equal(menu.match(/<option /g)?.length,6,f.id)
    assert.match(companionControls14(h,d,false),/pet:saves/)
    assert.match(sheet,/Спасброски зверя.*Сил .*Лов .*Тел .*Инт .*Мдр .*Хар /)
    assert.doesNotMatch(menu+sheet,/undefined|NaN/)
    assert.doesNotMatch(sheet,/<button|<input|<select/)
    for(let i=0;i<6;i++)assert.equal(press(h,'save',fields(i),{},d).dice[0].bonus,saves[i],f.id)
  }
  const wolf=calculate14(hero('wolf',20)).companion
  assert.deepEqual(companionSaves14(wolf,6),[1,2,1,-4,1,-2])
  // A listed save is the beast's full bonus, including its own proficiency.
  assert.deepEqual(companionSaves14({...wolf,saves:{1:4,3:0}},6),[1,10,1,6,1,-2])
})

test('A save compares the modified total to an optional DC, even with a natural 1 or 20',()=>{
  const h=hero()
  h.conditions.push('stunned')
  h.exhaustion=3
  const before=structuredClone(h.spent)
  const dex=save(h,1,3)
  assert.deepEqual(dex.dice.map(g=>[g.count,g.sides,g.bonus]),[[1,20,2]])
  assert.match(dex.roll(1),/Ловкость против Сл 3.*Успех/s)
  assert.equal(dex.roll(20),undefined)
  const intelligence=save(h,3,17).roll(20)
  assert.match(intelligence,/Сл 17.*16.*Провал/s)
  assert.doesNotMatch(intelligence,/Критическ|магическими/)
  assert.match(save(h,4).roll(16),/17.*Сравните со Сл/s)
  assert.match(save(h,5,0).roll(1),/Сл 0.*Провал/s)
  assert.deepEqual(h.spent,before)
})

test('Only shared Bless adds a separate d4. Expiry and removal also invalidate pending rolls',()=>{
  const h=hero()
  cast(h,'bless')
  assert.equal(save(h,1).dice.length,1)
  share(h,'bless')
  const d=calculate14(h)
  assert.match(companionControls14(h,d,true),/спасброскам зверя добавлен 1к4/)
  const roll=save(h,1,16,{dis:yes})
  assert.deepEqual(roll.dice.map(g=>[g.sides,g.count]),[[20,2],[4,1]])
  assert.match(roll.roll(20,10,4),/16.*Благословение \+4.*Успех/s)
  assert.match(save(h,1,16,{dis:yes}).roll(20,10,3),/Провал/)
  const stale=save(h,1)
  press(h,'unshare:bless')
  assert.equal(stale.roll(12,2),undefined)
  assert.equal(press(h,'save',fields(1),{},d).dice.length,1)
  share(h,'bless')
  const expired=save(h,1)
  advance14(h,10)
  assert.equal(expired.roll(12,2),undefined)
  assert.equal(save(h,1).dice.length,1)
})

test('Haste, Dodge and advantage do not stack and cancel against a single disadvantage',()=>{
  const h=hero()
  cast(h,'haste')
  assert.equal(save(h,1).dice[0].count,1)
  assert.equal(save(h,1,'',{dodge:yes}).dice[0].count,2)
  share(h,'haste')
  assert.equal(save(h,1).dice[0].count,2)
  assert.equal(save(h,0,'',{dodge:yes}).dice[0].count,1)
  const context={dodge:yes,adv:yes}
  assert.match(save(h,1,20,context).roll(1,18),/Ускорение.*Уклонение.*Успех/s)
  const cancelled=save(h,1,20,{...context,dis:yes})
  assert.equal(cancelled.dice[0].count,1)
  assert.match(cancelled.roll(17),/погашены.*Провал/s)
  assert.match(save(h,5,16,{adv:yes}).roll(18,1),/Успех/)
})

test('Poison protection and Sure-Footed require relevant circumstances and the right beast',()=>{
  const h=hero()
  cast(h,'protection-from-poison')
  assert.doesNotMatch(press(h,'saves'),/name="poison"|name="prone"/)
  assert.equal(save(h,2,'',{poison:yes}).dice[0].count,1)
  assert.equal(save(h,1,'',{prone:yes}).dice[0].count,1)
  share(h,'protection-from-poison')
  assert.match(press(h,'saves'),/name="poison"/)
  assert.equal(save(h,2).dice[0].count,1)
  assert.match(save(h,2,17,{poison:yes}).roll(1,16),/Защита от яда.*Успех/s)
  for(const id of ['goat','mule']){
    const pet=hero(id,3)
    assert.match(press(pet,'saves'),/name="prone"/)
    for(let i=0;i<6;i++){
      assert.equal(save(pet,i).dice[0].count,1)
      assert.equal(save(pet,i,'',{prone:yes}).dice[0].count,i<2?2:1)
    }
  }
})

test('Invalid fields, cancelled or stale saves, dead or replaced beasts cannot resolve',()=>{
  const h=hero()
  for(const i of [-1,'',6,1.5,'01'])assert.equal(save(h,i),undefined)
  for(const dc of [-1,1.5,100,NaN])assert.match(save(h,0,dc),/целую Сл/)
  assert.match(save(h,0,'',{dc:{value:'',validity:{badInput:true}}}),/целую Сл/)
  for(const v of [0,21,1.5,undefined])assert.equal(save(h,2).roll(v),undefined)
  assert.equal(press(h,'save',fields(0),{disabled:true}),undefined)
  const target={isConnected:true,form:{elements:fields(1)}}
  const stale=press(h,'save',{},target)
  target.isConnected=false
  assert.equal(stale.roll(12),undefined)
  const pending=save(h,1)
  press(h,'select',{beast:val('owl')})
  assert.equal(pending.roll(12),undefined)
  const injured=save(h,1)
  press(h,'hp',{petHp:val(0)})
  assert.equal(injured.roll(12),undefined)
  assert.equal(save(h,1),undefined)
  assert.equal(press(h,'saves'),undefined)
  assert.doesNotMatch(companionControls14(h,calculate14(h),false),/pet:saves/)
})
