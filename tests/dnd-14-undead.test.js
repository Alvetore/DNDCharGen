import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {advance14} from '../dnd-14-effects.js'
import {thralls14} from '../dnd-14-undead.js'
import {undeadControls14,undeadAction14} from '../dnd-14-undead-views.js'
import {sheet} from '../dnd-14-views.js'

const wizard=classes14.find(c=>c.id==='wizard')
const school=id=>wizard.sub.findIndex(s=>s.id===id)
function hero(level=14,other=[]){
  const path=[...Array(level).fill('wizard'),...other]
  return {...create14(),level:path.length,path,subclasses:{wizard:school('necromancy')},
    mode:'manual',scores:[10,13,12,16,14,10]}
}
function press(h,key,values={},overrides={}){
  const error={},ui={error,done:0}
  const elements=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,
    typeof v==='boolean'?{checked:v}:typeof v==='number'?{valueAsNumber:v}:{value:v}]))
  ui.target={form:{elements,querySelector:()=>error},...overrides}
  undeadAction14(h,calculate14(h),key,ui.target,{
    show(title,html){ui.html=html},done(){ui.done++},
    askDice(label,groups,finish){
      assert.equal(groups.length,1)
      ui.group=groups[0]
      ui.roll=(...faces)=>finish(()=>faces.shift())
    }
  })
  return ui
}
const attempt=(h,extra={})=>press(h,'attempt',{creature:'Страж',int:12,bonus:1,visible:true,distance:60,...extra})
const controls=(h,paper=false)=>undeadControls14(h,calculate14(h),paper)
const reload=h=>read14(JSON.parse(JSON.stringify(h)))

test('PHB14 Undead Thralls creates one more corpse, not an extra renewal, with wizard levels and total proficiency',()=>{
  const h=hero(6,Array(11).fill('cleric')),d=calculate14(h)
  assert.equal(thralls14(d,2),undefined)
  assert.equal(thralls14(d,10),undefined)
  for(let n=3;n<=9;n++)assert.deepEqual(thralls14(d,n),{create:2+2*(n-3),renew:4+2*(n-3),hp:6,damage:6})
  assert.equal(thralls14(calculate14(hero(6)),4),undefined)
  assert.match(controls(h),/Неживые слуги/)
  assert.doesNotMatch(controls(h),/Управление нежитью/)
  assert.doesNotMatch(controls(h,true),/<button/)
  const menu=press(h,'thralls').html
  assert.match(menu,/Создать до 14 или продлить контроль над 16/)
  assert.match(menu,/подготовьте заклинание/)
  assert.doesNotMatch(menu,/data-action="cast14"/)
  const before=structuredClone(h)
  const result=press(h,'calculate',{hp:22,damage:7})
  assert.match(result.html,/22 \+ 6 = 28/)
  assert.match(result.html,/7 \+ 6 = 13/)
  assert.deepEqual(h,before)
  assert.ok(press(h,'calculate',{hp:0,damage:0}).error.textContent)
  h.picks.wizard_prepared=['animate-dead']
  assert.match(press(h,'thralls').html,/data-value="wizard\|animate-dead"/)
})

test('Command Undead checks visibility, 60-foot range and target inputs before opening dice',()=>{
  const h=hero()
  assert.match(controls(h),/Управление нежитью · Сл 16/)
  assert.match(sheet(h,calculate14(h)),/data-action="undead14"/)
  assert.doesNotMatch(sheet(h,calculate14(h),true),/data-action="undead14"/)
  for(const extra of [{distance:61},{distance:-1},{distance:NaN},{visible:false},{creature:'  '},
    {creature:'a'.repeat(61)},{int:0},{int:31},{int:3.5},{bonus:NaN},{bonus:100}]){
    const ui=attempt(h,extra)
    assert.ok(ui.error.textContent)
    assert.equal(ui.roll,undefined)
  }
  for(const state of ['blinded','incapacitated','unconscious']){
    h.conditions=[state]
    assert.equal(attempt(h).roll,undefined)
  }
  h.conditions=[]
  assert.ok(attempt(h,{distance:60}).roll)
  assert.equal(h.undead,null)
})

test('Command Undead uses wizard DC, grants advantage at Int 8, and never auto-passes on a natural 20',()=>{
  for(const int of [7,8,11,12]){
    const h=hero(),ui=attempt(h,{int,bonus:-5})
    assert.equal(ui.group.bonus,-5)
    assert.equal(ui.group.count,int<8?1:2)
    ui.roll(20,1)
    assert.equal(h.undead.current.name,'Страж')
    assert.equal(h.undead.current.left,int>=12?600:undefined)
    assert.equal(h.undead.current.dc,16)
    assert.match(ui.html,/20.*−5|20.*-5/)
    if(int<12){
      advance14(h,6000)
      assert.equal(press(h,'repeat').roll,undefined)
      assert.equal(h.undead.current.name,'Страж')
    }
  }
  const h=hero()
  attempt(h,{int:8}).roll(2,15)
  assert.deepEqual(h.undead,{current:null,immune:['Страж']})
  assert.match(attempt(reload(h),{creature:'  сТРаж '}).error.textContent,/нельзя/)
})

test('A replacement ends prior command even on success, but not on cancel, malformed dice or stale submissions',()=>{
  const h=hero()
  attempt(h).roll(8,3)
  const before=structuredClone(h.undead)
  const other={creature:'Второй',replace:true}
  assert.ok(attempt(h,{creature:'Второй'}).error.textContent)
  const cancelled=attempt(h,other)
  cancelled.target.isConnected=false
  cancelled.roll(2,1)
  attempt(h,other).roll(1,21)
  const stunned=attempt(h,other)
  h.conditions.push('stunned')
  stunned.roll(8,15)
  h.conditions=[]
  assert.deepEqual(h.undead,before)
  const stale=attempt(h,other),active=attempt(h,other)
  active.roll(20,17)
  active.roll(2,9)
  stale.roll(8,3)
  assert.equal(active.done,1)
  assert.equal(stale.done,0)
  assert.deepEqual(h.undead,{current:null,immune:['Второй']})
  attempt(h).roll(5,1)
  attempt(h,{creature:'Третий',replace:true}).roll(2,1)
  assert.equal(h.undead.current.name,'Третий')
  assert.deepEqual(h.undead.immune,['Второй'])
})

test('Int 12+ repeats at exact hourly boundaries, carrying partial hours and all rest opportunities across saves',()=>{
  let h=hero()
  attempt(h).roll(2,3)
  advance14(h,599)
  assert.equal(h.undead.current.left,1)
  assert.equal(press(h,'repeat').roll,undefined)
  advance14(h,1)
  assert.equal(h.undead.current.due,1)
  assert.match(controls(h),/data-value="repeat"/)
  advance14(h,25)
  rest14(h,calculate14(h),false)
  rest14(h,calculate14(h),true)
  h=reload(h)
  assert.equal(h.undead.current.due,10)
  assert.equal(h.undead.current.left,575)
  const declined=reload(h)
  press(declined,'skipAll')
  assert.equal(declined.undead.current.due,0)
  assert.equal(declined.undead.current.left,575)
  assert.match(attempt(h,{creature:'Другой',replace:true}).error.textContent,/повторные/)
  press(h,'skip')
  assert.equal(h.undead.current.due,9)
  h.conditions=['blinded','incapacitated']
  const ui=press(h,'repeat')
  assert.equal(ui.group.count,2)
  ui.roll(12,9)
  assert.equal(h.undead.current.due,8)
  assert.equal(h.undead.current.left,575)
  press(h,'repeat').roll(4,15)
  assert.deepEqual(h.undead,{current:null,immune:['Страж']})
  h.conditions=[]
  rest14(h,calculate14(h),true)
  assert.match(attempt(reload(h)).error.textContent,/нельзя/)
})

test('Command state is class-specific, escaped and sanitised on import; ordinary thralls do not replace it',()=>{
  const h=hero()
  attempt(h,{creature:'<img onerror=alert(1)>'}).roll(2,3)
  assert.doesNotMatch(controls(h,true),/<img|<button/)
  assert.match(press(h,'command').html,/&lt;img/)
  const state=structuredClone(h.undead)
  press(h,'calculate',{hp:13,damage:6})
  assert.deepEqual(reload(h).undead,state)
  for(const bad of [{left:0},{left:601},{due:-1},{int:31},{dc:100},{bonus:1.5}]){
    const corrupted=structuredClone(h)
    Object.assign(corrupted.undead.current,bad)
    assert.equal(reload(corrupted).undead,null)
  }
  h.undead.immune=[null,' ',17,' Костяк ','костяк','<img onerror=alert(1)>']
  assert.deepEqual(reload(h).undead,{current:null,immune:['Костяк','<img onerror=alert(1)>']})
  h.subclasses.wizard=school('divination')
  assert.equal(reload(h).undead,null)
  assert.equal(controls(h),'')
  assert.equal(h.undead,null)
  assert.equal(attempt(hero(13)).roll,undefined)
  assert.equal(controls(hero(5)),'')
  const other=hero(),d=calculate14(other)
  other.system='dnd5e24'
  assert.equal(undeadControls14(other,d,false),'')
})
