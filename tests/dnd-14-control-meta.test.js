import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {cast14} from '../dnd-14-magic.js'
import {advance14} from '../dnd-14-effects.js'
import {controlLimit14} from '../dnd-14-control.js'
import {controlAction14} from '../dnd-14-control-views.js'
import {castMenu14} from '../dnd-14-views.js'
import {fromLss,toLss} from '../lss.js'

const id='hold-person'
const school=classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id==='enchantment')
function mixed(){
  return read14({...create14(),name:'Тест',level:13,path:[...Array(10).fill('wizard'),'sorcerer','sorcerer','sorcerer'],
    subclasses:{wizard:school},mode:'manual',scores:[10,13,12,16,14,10],advances:{4:{feat:'war-caster'}},
    choices:{meta0:'Удвоенное заклинание',meta1:'Непреодолимое заклинание'},
    picks:{wizard_book:[id],wizard_prepared:[id],sorcerer_known:[id]}})
}
function sorcerer(extra={}){
  return read14({...create14(),name:'Тест',level:10,path:Array(10).fill('sorcerer'),subclasses:{sorcerer:1},
    mode:'manual',scores:[10,13,12,14,12,14],
    choices:{meta0:'Аккуратное заклинание',meta1:'Непреодолимое заклинание',meta2:'Продлённое заклинание'},
    picks:{sorcerer_known:[id,'hypnotic-pattern']},...extra})
}
const group=h=>h.control[0]
function act(h,key,data={}){
  const alert={}
  const elements=Object.fromEntries(Object.entries({confirmed:true,modifier:0,mode:'normal',...data})
    .map(([k,v])=>[k,{value:String(v),valueAsNumber:Number(v),checked:v===true}]))
  const target={form:{elements,querySelector:()=>alert}}
  const render=()=>calculate14(h)
  const tools={render,show:(_,html)=>html,done:render,
    askDice:(label,dice,done)=>({dice,roll:(...faces)=>done(()=>faces.shift())})}
  return controlAction14(h,render(),key,target,tools)??alert.textContent
}
function cast(h,level,options={},src='sorcerer'){
  assert.ok(cast14(h,calculate14(h),src,id,'slot'+level,options))
  act(h,['start',src,id,level].join('|'))
  assert.equal(group(h).id,id)
  assert.equal(group(h).level,level)
}
const save=(h,victim,data={})=>act(h,'save:0',{victim,...data})

test('Hold Person uses the selected class DC. Split Enchantment also works for the other source',()=>{
  const h=mixed()
  assert.deepEqual(calculate14(h).magic.sources.map(s=>[s.id,s.dc]),[['wizard',16],['sorcerer',13]])
  cast(h,2)
  assert.equal(group(h).dc,13)
  assert.equal(controlLimit14(group(h)),2)
  save(h,'Страж').roll(13)
  save(h,'Маг').roll(12)
  assert.deepEqual(group(h).rows.map(r=>r.status),['pass','active'])
  cast(h,2,{},'wizard')
  assert.equal(group(h).dc,16)
  assert.equal(h.control.length,1)
  assert.equal(group(h).rows.length,0)
  save(h,'Страж').roll(13)
  assert.equal(group(h).rows[0].status,'active')
  const copy=fromLss(toLss(h)).hero
  assert.deepEqual(copy.control,h.control)
  assert.equal(controlLimit14(group(copy)),2)
  assert.equal(h.spent.slot2,2)
})

test('Split Enchantment, Twinned Spell and upcasting never stack. War Caster always has just one target',()=>{
  for(const [level,options,limit] of [[2,{meta:'twinned'},2],[3,{},2],[4,{},3],[2,{warCaster:true},1],[4,{warCaster:true},1]]){
    const h=mixed()
    cast(h,level,options)
    assert.equal(controlLimit14(group(h)),limit)
    for(let i=0;i<limit;i++)save(h,'Враг '+i).roll(8)
    assert.equal(save(h,'Лишняя цель')?.roll,undefined)
    assert.equal(group(h).rows.length,limit)
    assert.equal(h.spent['slot'+level],1)
    assert.equal(h.spent.sorcery||0,options.meta?2:0)
  }
})

test('A transmuter can track an unwilling Polymorph target only when casting with a slot',()=>{
  const wizard=classes14.find(c=>c.id==='wizard')
  const h=read14({...create14(),name:'Тест',level:10,path:Array(10).fill('wizard'),
    subclasses:{wizard:wizard.sub.findIndex(s=>s.id==='transmutation')},picks:{wizard_prepared:['polymorph']}})
  const menu=()=>castMenu14(h,calculate14(h),'wizard','polymorph',4)
  const start='start|wizard|polymorph|4'
  assert.ok(cast14(h,calculate14(h),'wizard','polymorph','shapechange'))
  assert.doesNotMatch(menu(),/data-control14/)
  act(h,start)
  assert.deepEqual(h.control,[])
  assert.equal(h.spent.shapechange,1)
  assert.ok(cast14(h,calculate14(h),'wizard','polymorph','slot4'))
  assert.match(menu(),/data-control14/)
  act(h,start)
  save(h,'Страж').roll(1)
  assert.equal(group(h).rows[0].status,'active')
  assert.equal(h.spent.slot4,1)
})

test('Heightened Spell applies to the sole target automatically and only on its first save',()=>{
  const h=sorcerer()
  cast(h,2,{meta:'heightened'})
  assert.equal(controlLimit14(group(h)),1)
  assert.equal(save(h,'Страж',{mode:'adv'}).dice[0].count,1)
  const first=save(h,'Страж')
  assert.equal(first.dice[0].count,2)
  first.roll(20,1)
  assert.equal(group(h).rows[0].status,'active')
  assert.equal(act(h,'end:0:0').dice[0].count,1)
  assert.equal(h.spent.sorcery,3)
})

test('Heightened Spell imposes disadvantage on one initial save only, even after cancellation',()=>{
  const h=sorcerer()
  cast(h,3,{meta:'heightened'})
  const cancelled=save(h,'Отмена',{heightened:true})
  assert.equal(cancelled.dice[0].count,2)
  assert.equal(group(h).rows.length,0)
  const first=save(h,'Один',{heightened:true})
  assert.equal(first.dice[0].count,2)
  first.roll(20,1)
  assert.equal(group(h).rows[0].status,'active')
  assert.equal(group(h).rows[0].heightened,true)
  cancelled.roll(2,3)
  assert.equal(group(h).rows.length,1)
  const second=save(h,'Два')
  assert.equal(second.dice[0].count,1)
  second.roll(13)
  advance14(h,1)
  const again=act(h,'end:0:0')
  assert.equal(again.dice[0].count,1)
  again.roll(14)
  assert.equal(group(h).rows[0].status,'ended')
  assert.equal(group(h).rows[1].status,'active')
  assert.equal(h.spent.sorcery,3)
})

test('Careful Spell spends one point and protects only the chosen targets up to the Charisma limit',()=>{
  const h=sorcerer()
  cast(h,4,{meta:'careful'})
  assert.equal(group(h).protectedCount,2)
  for(const name of ['Союзник','Спутник'])assert.equal(save(h,name,{protected:true})?.roll,undefined)
  assert.deepEqual(group(h).rows.map(r=>[r.status,r.protected]),[['pass',true],['pass',true]])
  assert.equal(save(h,'Третий',{protected:true})?.roll,undefined)
  assert.equal(group(h).rows.length,2)
  save(h,'Третий').roll(1)
  assert.equal(group(h).rows[2].status,'active')
  assert.equal(h.spent.sorcery,1)
})

test('Wild Magic 21 imposes disadvantage across targets and later saves, never on a new casting',()=>{
  const h=sorcerer({wild:{effects:{21:10}}})
  cast(h,3)
  assert.equal(group(h).disadvantage,true)
  assert.equal(h.wild?.effects?.[21],undefined)
  const first=save(h,'Один')
  assert.equal(first.dice[0].count,2)
  first.roll(20,1)
  const cancelledByAdvantage=save(h,'Два',{mode:'adv'})
  assert.equal(cancelledByAdvantage.dice[0].count,1)
  cancelledByAdvantage.roll(11)
  const copy=read14(JSON.parse(JSON.stringify(h)))
  advance14(copy,1)
  const again=act(copy,'end:0:0')
  assert.equal(again.dice[0].count,2)
  again.roll(2,18)
  assert.equal(group(copy).rows[0].status,'active')
  cast(copy,3)
  assert.equal(save(copy,'Три').dice[0].count,1)
})

test('Extended Spell retains its actual duration after export and expires with concentration',()=>{
  const h=sorcerer()
  cast(h,2,{meta:'extended'})
  assert.equal(group(h).left,20)
  save(h,'Один').roll(9)
  advance14(h,11)
  const copy=fromLss(toLss(h)).hero
  assert.equal(group(copy).left,9)
  assert.equal(group(copy).left,copy.focus.left)
  advance14(copy,9)
  assert.deepEqual(copy.control,[])
  assert.equal(copy.focus,null)
})
