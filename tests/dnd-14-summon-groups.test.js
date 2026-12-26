import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {cast14} from '../dnd-14-magic.js'
import {conjurationAction14,conjurationControls14} from '../dnd-14-conjuration-views.js'
import {advance14} from '../dnd-14-effects.js'
import {castMenu14,sheet} from '../dnd-14-views.js'
import {fromLss,toLss} from '../lss.js'

const school=classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id==='conjuration')
const make=(job,n,ids,extra={})=>read14({...create14(),name:'Тест',level:n,path:Array(n).fill(job),
  picks:{[job+'_prepared']:ids,[job+'_known']:ids,wizard_book:ids},...extra})
const cast=(h,id,key)=>cast14(h,calculate14(h),h.path[0],id,key)
const val=n=>({value:String(n),valueAsNumber:Number(n)})
const group=(h,i=0)=>h.conjuration.groups[i]
const first=h=>group(h).creatures[0]
function act(h,key,values={},attrs={}){
  const alert={}
  const target={form:{elements:values,querySelector:()=>alert},...attrs}
  const tools={show:(_,html)=>html,done:text=>{calculate14(h);return text},
    askDice:(label,dice,done)=>({label,dice,roll:(...faces)=>done(()=>faces.shift())})}
  const result=conjurationAction14(h,calculate14(h),key,target,tools)
  return result??alert.textContent
}
const pick=(h,n)=>act(h,'pick:0',{choice:val(n)})
const profile=(h,id)=>act(h,'profile:0:0',{species:val(id)})
const familiar=(chain=false)=>{
  const h=chain?make('warlock',3,[],{choices:{pact:'Договор цепи'}}):make('wizard',1,['find-familiar'])
  assert.ok(cast(h,'find-familiar','ritual'))
  return h
}
const bear=()=>{
  const h=make('druid',5,['conjure-animals'])
  assert.ok(cast(h,'conjure-animals','slot3'))
  pick(h,1)
  profile(h,'brown-bear')
  return h
}

test('All eight summons start via their actual spell source, with no free wizard features or repeat slot cost',()=>{
  for(const [job,n,id,key,choice,form] of [
    ['druid',5,'conjure-animals','slot3',3,'wolf'],
    ['ranger',13,'conjure-woodland-beings','slot4',0,'dryad'],
    ['druid',7,'conjure-minor-elementals','slot4',2,'ice-mephit'],
    ['wizard',9,'conjure-elemental','slot5',null,'air-elemental'],
    ['druid',11,'conjure-fey','slot6',null,'mammoth'],
    ['cleric',13,'conjure-celestial','slot7',null,'couatl'],
    ['paladin',5,'find-steed','slot2',null,'warhorse'],
    ['wizard',1,'find-familiar','ritual',null,'owl']
  ]){
    const h=make(job,n,[id])
    assert.equal(cast(h,id,'slot9'),false)
    assert.equal(h.conjuration,null)
    assert.ok(cast(h,id,key),job+' '+id)
    const spent={...h.spent}
    const d=calculate14(h)
    assert.match(castMenu14(h,d,job,id,group(h).level),/data-action="conjuration14"/)
    const ui=conjurationControls14(h,d)
    assert.match(ui,/Призванные существа/)
    assert.doesNotMatch(ui,/Малый вызов|Безопасное перемещение|Надёжный призыв/)
    assert.equal(act(h,'item'),undefined)
    if(choice!==null)pick(h,choice)
    assert.ok(group(h).creatures.every(t=>t.temp===0))
    assert.match(profile(h,form),/summonStats14/)
    assert.equal(first(h).form,form)
    assert.ok(first(h).hp>0)
    assert.deepEqual(h.spent,spent)
    assert.deepEqual(fromLss(toLss(h)).hero.conjuration,h.conjuration)
  }
})

test('Pack templates respect CR, do not overwrite assigned forms, names or entered HP, and survive a 32 creature round trip',()=>{
  const h=make('druid',17,['conjure-animals'])
  cast(h,'conjure-animals','slot9')
  assert.match(pick(h,3),/Вид для всех/)
  assert.equal(group(h).creatures.length,32)
  assert.match(profile(h,'brown-bear'),/Выберите доступный/)
  assert.match(profile(h,'sprite'),/Выберите доступный/)
  act(h,'save:0:1',{creature:val('<Гроза>'),hp:val(3)})
  profile(h,'panther')
  const fill=act(h,'fill:0',{species:val('wolf')})
  assert.match(fill,/&lt;Гроза&gt;/)
  assert.doesNotMatch(fill,/<Гроза>/)
  assert.equal(first(h).form,'panther')
  assert.equal(group(h).creatures.filter(t=>t.form==='wolf'&&t.hp===11).length,30)
  assert.equal(group(h).creatures[1].hp,3)
  assert.ok(group(h).creatures.every(t=>!t.temp))
  assert.equal(act(h,'fill:0',{species:val('panther')}),undefined)
  const copy=fromLss(toLss(h)).hero
  assert.deepEqual(copy.conjuration,h.conjuration)
  assert.equal(group(copy).creatures.length,32)
  const paper=conjurationControls14(copy,calculate14(copy),true)
  assert.match(paper,/КЗ 13/)
  assert.doesNotMatch(paper,/<button|<input|<form/)
})

test('Ordinary HP can be healed up to printed maximum, excess damage removes only the injured creature',()=>{
  const h=bear()
  assert.equal(first(h).hp,34)
  act(h,'hurt:0:0',{amount:val(6)})
  assert.equal(first(h).hp,28)
  for(const n of [NaN,-1,0,1.5,10000])act(h,'heal:0:0',{amount:val(n)})
  assert.equal(first(h).hp,28)
  act(h,'heal:0:0',{amount:val(20)})
  assert.equal(first(h).hp,34)
  act(h,'hurt:0:0',{amount:val(35)})
  assert.equal(group(h).creatures.length,1)
  assert.equal(first(h).form,undefined)
  assert.equal(h.damage,0)
  assert.equal(h.temp,0)
})

test('Durable Summons belongs to the actual cast, not the time the count or template is chosen',()=>{
  const create=n=>make('wizard',n,['conjure-minor-elementals'],{subclasses:{wizard:school}})
  const low=create(13)
  cast(low,'conjure-minor-elementals','slot4')
  low.path.push('wizard')
  low.level++
  pick(low,3)
  assert.equal(first(low).temp,0)
  const h=create(14)
  cast(h,'conjure-minor-elementals','slot4')
  delete group(h).durable // pre-3.2.12 save
  const old=read14(h)
  pick(old,2)
  act(old,'hurt:0:0',{amount:val(13)})
  act(old,'fill:0',{species:val('ice-mephit')})
  assert.equal(first(old).temp,17)
  assert.equal(group(old).creatures[1].temp,30)
  assert.equal(first(old).hp,21)
  act(old,'hurt:0:0',{amount:val(19)})
  assert.equal(first(old).hp,19)
  act(old,'heal:0:0',{amount:val(1)})
  assert.equal(first(old).temp,0)
  assert.equal(first(old).hp,20)
})

test('A group order is private to the controlled summons, follows a save and is cleared by loss of control',()=>{
  const h=make('druid',9,['conjure-elemental'])
  cast(h,'conjure-elemental','slot5')
  profile(h,'earth-elemental')
  act(h,'order:0',{order:val('x'.repeat(161))})
  assert.equal(group(h).order,undefined)
  act(h,'order:0',{order:val('  Береги    <мага>  ')})
  assert.equal(group(h).order,'Береги <мага>')
  assert.match(sheet(h,calculate14(h)),/Береги &lt;мага&gt;/)
  const copy=fromLss(toLss(h)).hero
  assert.deepEqual(group(copy),group(h))
  advance14(copy,120)
  copy.focus=null
  assert.match(act(copy,'edit:0:0'),/управляет мастер/)
  assert.equal(group(copy).order,undefined)
  assert.ok(group(copy).hostile)
  assert.doesNotMatch(act(copy,'edit:0:0'),/roll:0:0/)
  act(copy,'order:0',{order:val('Атакуй')})
  assert.equal(group(copy).order,undefined)
  advance14(copy,480)
  assert.equal(copy.conjuration,null)
})

test('Ordinary familiar has no attacks and may be dismissed and recalled without a second ritual',()=>{
  const h=familiar()
  assert.match(profile(h,'imp'),/Выберите доступный/)
  const menu=profile(h,'owl')
  assert.match(menu,/не может атаковать/)
  assert.doesNotMatch(menu,/roll:0:0:attack/)
  act(h,'dismiss:0:0')
  const saved=fromLss(toLss(h)).hero
  assert.ok(group(saved).dismissed)
  assert.doesNotMatch(act(saved,'edit:0:0'),/roll:0:0/)
  act(saved,'hurt:0:0',{amount:val(30)})
  assert.equal(first(saved).hp,1)
  assert.match(act(saved,'recall:0:0'),/свободное место/)
  act(saved,'recall:0:0',{free:{checked:true}})
  assert.equal(group(saved).dismissed,undefined)
  assert.match(act(saved,'edit:0:0'),/roll:0:0:test/)
  assert.deepEqual(saved.spent,{})
})

test('Chain pact grants extra forms and reaction attack only while qualified',()=>{
  const h=familiar(true)
  assert.match(profile(h,'imp'),/roll:0:0:attack/)
  const fields={weapon:val(0),mode0:val('normal'),ac0:val(14)}
  assert.match(act(h,'roll:0:0:attack',fields),/реакцию/)
  const roll=act(h,'roll:0:0:attack',{...fields,replace:{checked:true}})
  assert.match(roll.roll(20),/Критическое попадание/)
  h.path.pop()
  h.level--
  calculate14(h)
  assert.equal(first(h).form,undefined)
  assert.match(profile(h,'imp'),/Выберите доступный/)
  assert.doesNotMatch(profile(h,'cat'),/roll:0:0:attack/)
})

test('A ritual requiring concentration releases an elemental even though the familiar itself needs no concentration',()=>{
  const h=make('wizard',9,['find-familiar','conjure-elemental'])
  cast(h,'conjure-elemental','slot5')
  assert.match(castMenu14(h,calculate14(h),'wizard','find-familiar'),/Длительное сотворение/)
  assert.ok(cast(h,'find-familiar','ritual'))
  assert.equal(h.focus,null)
  assert.equal(group(h).id,'find-familiar')
  assert.equal(group(h,1).hostile,true)
  assert.equal(first(h).temp,0)
})

test('Invalid saved profiles cannot grant attacks or temporary HP, and disabled controls cannot replace a profile',()=>{
  const h=bear()
  first(h).form='__proto__'
  first(h).temp=30
  first(h).attacks=[{attack:999}]
  const saved=read14(h)
  assert.deepEqual(first(saved),{name:'',hp:34,temp:0})
  act(saved,'profile:0:0',{species:val('wolf')},{isConnected:false})
  act(saved,'profile:0:0',{species:val('wolf')},{disabled:true})
  assert.equal(first(saved).form,undefined)
  assert.equal(conjurationControls14({...saved,system:'dnd5e24'},calculate14(saved)), '')
  assert.equal(act(saved,'roll:0:0:attack',{}),undefined)
})
