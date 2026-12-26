import test from 'node:test'
import assert from 'node:assert/strict'
import {classes14} from '../dnd-14-classes.js'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {advance14} from '../dnd-14-effects.js'
import {cast14,spellById14} from '../dnd-14-magic.js'
import {sheet,castMenu14} from '../dnd-14-views.js'
import {enchantmentAction14} from '../dnd-14-enchantment-views.js'
import {enchantmentTime14,memoryLimit14,splitEnchantment14} from '../dnd-14-enchantment.js'

const school=id=>classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id===id)
function hero(w=14,other=[]){
  const path=[...Array(w).fill('wizard'),...other]
  const book=['charm-person','hold-person','suggestion','sleep','geas','dominate-person','modify-memory','shield']
  return {...create14(),level:path.length,path,subclasses:{wizard:school('enchantment')},mode:'manual',
    scores:[10,13,12,16,14,14],picks:{wizard_book:book,wizard_prepared:book}}
}
const reload=h=>read14(JSON.parse(JSON.stringify(h)))
function press(h,key,values={},overrides={}){
  const alert={},ui={alert,done:0}
  const elements=Object.fromEntries(Object.entries({bonus:0,mode:'normal',...values}).map(([k,v])=>[k,
    typeof v==='boolean'?{checked:v}:typeof v==='number'?{valueAsNumber:v}:{value:v}]))
  ui.target={form:{elements,querySelector:()=>alert},...overrides}
  enchantmentAction14(h,calculate14(h),key,ui.target,{
    show(title,html){ui.html=html},done(){ui.done++},
    askDice(label,groups,finish){
      ui.label=label
      ui.group=groups[0]
      ui.roll=(...faces)=>finish(()=>faces.shift())
    }
  })
  return ui
}
const gaze=(h,v={})=>press(h,'hypnotize',{creature:'Бард',visible:true,distance:5,senses:true,...v})
const reaction=(h,v={})=>press(h,'redirect',{creature:'Бард',visible:true,distance:30,reaction:true,other:true,...v})
function cast(h,id,level,src='wizard',meta=''){
  assert.ok(cast14(h,calculate14(h),src,id,'slot'+level,{meta}),id)
  return castMenu14(h,calculate14(h),src,id,level,meta)
}
const mark=(h,name='Страж')=>press(h,'declare',{first:name,chosen:'first'})

test('Hypnotic Gaze needs a visible, receptive target within 5 feet and extends only on a subsequent turn',()=>{
  let h=hero(2)
  for(const v of [{creature:' '},{visible:false},{distance:6},{distance:NaN},{senses:false},{bonus:0.5}]){
    assert.ok(gaze(h,v).alert.textContent)
  }
  assert.equal(reaction(h).roll,undefined)
  const ui=gaze(h,{mode:'dis'})
  assert.match(ui.label,/Сл 13/)
  assert.equal(ui.group.count,2)
  ui.roll(17,12)
  ui.roll(20,20)
  assert.equal(ui.done,1)
  assert.equal(enchantmentTime14(h),2)
  assert.match(sheet(h,calculate14(h)),/скорость 0|Скорость 0/)
  assert.doesNotMatch(sheet(h,calculate14(h),true),/data-action="enchantment14"/)
  assert.equal(press(h,'extend:0',{sustain:true}).done,0)
  advance14(h,1)
  h=reload(h)
  assert.equal(enchantmentTime14(h),1)
  assert.match(press(h,'gaze').html,/extend:0/)
  assert.equal(press(h,'extend:0',{sustain:false}).done,0)
  assert.equal(press(h,'extend:0',{sustain:true}).done,1)
  assert.equal(enchantmentTime14(h),2)
  advance14(h,2)
  assert.deepEqual(h.enchantment.gazeUsed,['Бард'])
  assert.equal(gaze(h,{creature:'  бАРД '}).roll,undefined)
  rest14(h,calculate14(h),false)
  assert.equal(gaze(h).roll,undefined)
  rest14(h,calculate14(h),true)
  assert.ok(gaze(h).roll)
})

test('Instinctive Charm and Gaze track independent targets. Only a successful redirect save grants protection',()=>{
  const h=hero(6)
  for(const v of [{distance:31},{distance:-1},{visible:false},{reaction:false},{other:false}])assert.ok(reaction(h,v).alert.textContent)
  gaze(h).roll(14)
  assert.equal(gaze(h).roll,undefined)
  const ui=reaction(h,{mode:'adv',bonus:-7})
  ui.roll(20,14)
  assert.match(ui.html,/ближайшее/)
  reaction(h).roll(14)
  assert.equal(reaction(reload(h)).roll,undefined)
  gaze(h,{creature:'Охранник'}).roll(1)
  press(h,'end:0')
  assert.equal(gaze(h,{creature:'Охранник'}).roll,undefined)
  assert.ok(reaction(h,{creature:'Охранник'}).roll)
  rest14(h,calculate14(h),true)
  assert.ok(reaction(h).roll)
})

test('Enemy saves ignore stale, cancelled, invalid and incapacitated submissions',()=>{
  const h=hero()
  const ui=gaze(h)
  ui.target.isConnected=false
  ui.roll(13)
  reaction(h).roll(21)
  const delayed=gaze(h)
  h.conditions.push('blinded')
  delayed.roll(2)
  assert.equal(reaction(h).roll,undefined)
  h.conditions=['stunned']
  assert.equal(gaze(h).roll,undefined)
  h.conditions=[]
  const later=gaze(h)
  h.subclasses.wizard=school('illusion')
  later.roll(3)
  assert.equal(h.enchantment,null)
})

test('Split Enchantment checks casting level, single creature eligibility and actual cross-class source',()=>{
  for(const id of ['hold-person','charm-person','animal-friendship','heroism','command','hold-monster']){
    const s=spellById14.get(id)
    assert.equal(splitEnchantment14(s,s.level),true)
    assert.equal(splitEnchantment14(s,s.level+1),false)
  }
  for(const id of ['friends','bless','bane','sleep','mass-suggestion','fireball','hypnotic-pattern']){
    const s=spellById14.get(id)
    assert.equal(splitEnchantment14(s,s.level),false)
  }
  assert.doesNotMatch(cast(hero(9),'hold-person',2),/Раздвоенное очарование/)
  const h=hero(10,['bard'])
  h.picks.bard_known=['dissonant-whispers']
  assert.match(cast(h,'dissonant-whispers',2,'bard'),/Раздвоенное очарование/)
  assert.ok(press(h,'declare',{first:'Страж',second:' стРАж '}).alert.textContent)
  const applied=press(h,'declare',{first:'Страж',second:'Артист'})
  assert.match(applied.html,/Страж · Артист/)
  assert.match(applied.html,/Бард/)
  assert.equal(press(h,'declare',{first:'Страж',second:'Артист'}).done,0)
  assert.deepEqual(h.spent,{slot2:1})
  assert.doesNotMatch(cast(h,'hold-person',3),/Раздвоенное очарование/)
})

test('Alter Memories only applies to an actually charmed target, once per cast even when split or twinned',()=>{
  const h=hero(14,Array(3).fill('sorcerer'))
  h.choices={meta0:'Удвоенное заклинание',meta1:'Продлённое заклинание'}
  assert.doesNotMatch(cast(h,'suggestion',2),/Изменение памяти/)
  assert.equal(mark(h).done,0)
  const twinned=cast(h,'charm-person',1,'wizard','twinned')
  assert.match(twinned,/Изменение памяти/)
  assert.doesNotMatch(twinned,/Раздвоенное очарование/)
  assert.ok(press(h,'declare',{first:'A',second:'B',chosen:'second'}).alert.textContent)
  assert.equal(mark(h,'Актёр').done,1)
  const menu=cast(h,'charm-person',1)
  assert.match(menu,/Раздвоенное очарование · Изменение памяти/)
  assert.equal(press(h,'declare',{first:'Страж',second:'Бард',chosen:'second'}).done,1)
  assert.equal(mark(h).done,0)
  assert.deepEqual(h.enchantment.memories.map(m=>m.name),['Актёр','Бард'])
  assert.doesNotMatch(cast(h,'charm-person',2),/Раздвоенное очарование/)
  advance14(h,1)
  assert.equal(mark(h).done,0)
})

test('Alter Memories caps forgotten time by elapsed rounds and Charisma, and uses an Intelligence save vs wizard DC',()=>{
  let h=hero(15)
  cast(h,'dominate-person',8)
  mark(h)
  assert.equal(press(h,'forget:0',{rounds:1}).roll,undefined)
  assert.equal(enchantmentTime14(h),4800)
  advance14(h,10)
  h=reload(h)
  assert.match(press(h,'memories').html,/max="10"/)
  assert.ok(press(h,'forget:0',{rounds:11}).alert.textContent)
  const ui=press(h,'forget:0',{rounds:9,bonus:1})
  assert.match(ui.group.label,/Интеллект/)
  ui.roll(14)
  assert.match(ui.html,/9 раунд/)
  assert.doesNotMatch(ui.html,/\.\./)
  advance14(h,2200)
  assert.equal(memoryLimit14(calculate14(h),h.enchantment.memories[0]),1800)
  h.scores[5]=6
  assert.ok(press(h,'forget:0',{rounds:601}).alert.textContent)
  const saved=press(h,'forget:0',{rounds:600})
  saved.roll(16)
  assert.match(saved.html,/воспоминания сохранены/)
  h.focus=null
  calculate14(h)
  assert.equal(h.enchantment,null)
})

test('Duration and early endings are separate for each casting including upcast Geas, rest and lost concentration',()=>{
  let h=hero(17)
  cast(h,'geas',7)
  mark(h,'<img onerror=alert(1)>')
  assert.equal(enchantmentTime14(h),365*14400)
  cast(h,'charm-person',1)
  mark(h)
  cast(h,'dominate-person',5)
  mark(h)
  advance14(h,9)
  assert.equal(h.enchantment.memories.length,3)
  cast(h,'dominate-person',5)
  assert.equal(h.enchantment.memories.length,2)
  mark(h)
  advance14(h,10)
  assert.equal(h.enchantment.memories.length,2)
  h=reload(h)
  rest14(h,calculate14(h),true)
  assert.equal(h.enchantment.memories.length,1)
  assert.doesNotMatch(press(h,'memories').html,/<img/)
  assert.equal(press(h,'release:0').done,1)
  assert.equal(h.enchantment,null)
  cast(h,'geas',9)
  mark(h)
  advance14(h,400*14400)
  assert.match(press(reload(h),'memories').html,/до снятия/)
})

test('Import rejects invalid durations, disconnected focus, ineligible spells, duplicate names and other schools',()=>{
  const h=hero()
  h.enchantment={gazeUsed:[' А ','а',false,''],charmUsed:[7],gazes:[{name:'А',left:1},{name:'Б',left:3}],
    memories:['hold-person','dominate-person','charm-person','invalid'].map(id=>({name:'Страж',id,elapsed:600,level:5}))}
  assert.deepEqual(reload(h).enchantment,{gazeUsed:['А'],gazes:[],charmUsed:[],memories:[]})
  h.subclasses.wizard=school('evocation')
  assert.equal(reload(h).enchantment,null)
})

test('Only an actual change of concentration ends the memory window of an existing charm',()=>{
  const h=hero()
  h.picks.wizard_book=[...h.picks.wizard_book,'major-image','bestow-curse']
  h.picks.wizard_prepared=[...h.picks.wizard_book]
  cast(h,'dominate-person',5)
  mark(h)
  advance14(h,1)
  cast(h,'major-image',6)
  cast(h,'bestow-curse',5)
  assert.equal(h.focus.id,'dominate-person')
  assert.equal(h.enchantment.memories[0].id,h.focus.id)
  const pending=press(h,'forget:0',{rounds:1})
  h.focus=null
  pending.roll(1)
  assert.equal(pending.done,0)
  assert.equal(calculate14(h).classic,true)
  assert.equal(h.enchantment,null)
})

test('Extended charm duration survives a save while extended concentration still ends on a long rest',()=>{
  const h=hero(14,Array(3).fill('sorcerer'))
  h.choices={meta0:'Продлённое заклинание'}
  cast(h,'charm-person',1,'wizard','extended')
  mark(h)
  advance14(h,601)
  assert.equal(enchantmentTime14(reload(h)),599)
  cast(h,'dominate-person',8,'wizard','extended')
  mark(h)
  assert.equal(enchantmentTime14(reload(h)),9600)
  rest14(h,calculate14(h),true)
  assert.equal(h.enchantment,null)
})
