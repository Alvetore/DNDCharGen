import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,change14,rest14} from '../dnd-14.js'
import {action14} from '../dnd-14-actions.js'
import {races14} from '../dnd-14-origins.js'
import {damageTypes} from '../dnd-effects.js'

const race=races14.findIndex(r=>r.id==='dragonborn')
const lines=races14[race].sub
function hero(id,level=1,choices={}){
  const line=lines.findIndex(s=>s.id===id)
  assert.ok(line>=0,id)
  return read14({...create14(),race,line,level,path:Array(level).fill('fighter'),choices})
}
function breath(h){
  const d=calculate14(h)
  const ui={d,pool:d.resources.find(r=>r.key==='breath'),spent:0}
  const api={
    show(title,html){ui.html=html},
    done(){ui.spent++},
    askDice(label,groups,finish){ui.groups=groups;ui.roll=finish}
  }
  action14(h,d,'breath',null,api)
  action14(h,d,'breath:roll',null,api)
  return ui
}

test('Wildemount keeps all ten PHB breaths without inheriting their resistances or ability increases',()=>{
  assert.deepEqual(lines.slice(10).map(s=>s.id),['draconblood','ravenite','metallic','gem','chromatic'])
  for(const [id,bonuses] of [['draconblood',[0,0,0,2,0,1]],['ravenite',[2,0,1,0,0,0]]]){
    for(const a of lines.slice(0,10)){
      const h=hero(id,6,{'race.ancestor':a.name})
      const {d,html,groups,pool,roll}=breath(h)
      assert.equal(d.dark,60)
      assert.deepEqual(d.origin.bonuses,bonuses)
      assert.deepEqual(d.origin.languages,['Общий','Драконий'])
      assert.deepEqual(d.wards.resist,[])
      assert.equal(d.origin.ancestor.id,a.id)
      for(const token of [a.name,a.resist[0],a.area,'спасбросок '+a.save,'3к6'])assert.ok(html.includes(token),token)
      assert.deepEqual(groups,[{count:3,sides:6}])
      assert.deepEqual([pool.max,pool.reset],[1,'short'])
      roll(()=>4)
      assert.equal(h.spent.breath,1)
      rest14(h,calculate14(h),false)
      assert.equal(h.spent.breath,undefined)
    }
  }
})

test('Fizban choices cover fifteen ancestors, each with matching resistance, area and Dexterity save',()=>{
  const families={
    metallic:{brass:'огонь',bronze:'электричество',gold:'огонь',copper:'кислота',silver:'холод'},
    gem:{amethyst:'силовой',emerald:'психический',crystal:'излучение',sapphire:'звук',topaz:'некротический'},
    chromatic:{white:'холод',green:'яд',red:'огонь',blue:'электричество',black:'кислота'}
  }
  for(const [id,elements] of Object.entries(families)){
    const h=hero(id,1,{'race.stat.0':'Мудрость','race.stat.1':'Ловкость','race.language.0':'Эльфийский'})
    const base=calculate14(h)
    assert.deepEqual(base.origin.bonuses,[0,1,0,0,2,0])
    assert.deepEqual(base.origin.languages,['Общий','Эльфийский'])
    const options=base.origin.groups.find(g=>g.key==='race.ancestor').options
    assert.equal(new Set(options).size,5)
    const selected={}
    h.choices['race.bonuses']='Три по +1'
    h.choices['race.stat.2']='Телосложение'
    for(const name of options){
      h.choices['race.ancestor']=name
      const {d,html}=breath(read14(JSON.parse(JSON.stringify(h))))
      const a=d.origin.ancestor
      assert.equal(a.name,name)
      assert.deepEqual(d.origin.bonuses,[0,1,1,0,1,0])
      assert.equal(d.dark,0)
      assert.deepEqual(d.origin.resist,[elements[a.id]])
      assert.deepEqual(d.wards.resist,[damageTypes.find(type=>type.toLowerCase()===elements[a.id])])
      for(const token of [name,elements[a.id],id==='chromatic'?'линия 5 × 30 футов':'конус 15 футов',
        'спасбросок Ловкости Сл '+(8+d.pb+d.mods[2])])assert.ok(html.includes(token),token)
      selected[a.id]=a.resist[0]
    }
    assert.deepEqual(selected,elements)
  }
})

test('Fizban breath replaces one attack, scales at 5/11/17 and recharges only after a long rest',()=>{
  for(const [level,count] of [[1,1],[4,1],[5,2],[10,2],[11,3],[16,3],[17,4],[20,4]]){
    const h=hero('gem',level)
    const ui=breath(h)
    assert.deepEqual(ui.groups,[{count,sides:10}])
    assert.match(ui.html,/вместо одной атаки/)
    assert.deepEqual([ui.pool.max,ui.pool.reset],[ui.d.pb,'long'])
    ui.roll(()=>11)
    assert.equal(h.spent.breath,undefined)
    let first=true
    ui.roll(sides=>{assert.equal(sides,10);if(first){first=false;return 9}return 10})
    assert.ok(ui.html.includes('При успехе · <b>'+(5*count-1)+'</b>'))
    ui.roll(()=>5)
    assert.equal(ui.spent,1)
    rest14(h,calculate14(h),false)
    assert.equal(breath(h).pool.left,ui.d.pb-1)
    for(let i=1;i<ui.d.pb;i++)breath(h).roll(()=>5)
    assert.equal(breath(h).roll,undefined)
    rest14(h,calculate14(h),true)
    assert.equal(breath(h).pool.left,ui.d.pb)
  }
})

test('A saved ancestor survives level-up and keeps spent uses while the die count and limit change',()=>{
  const h=hero('chromatic',4,{'race.ancestor':'Зелёный дракон'})
  breath(h).roll(()=>10)
  const pending=breath(h)
  assert.deepEqual(pending.groups,[{count:1,sides:10}])
  change14(h,pending.d,'level',5)
  pending.roll(()=>10)
  assert.equal(h.spent.breath,1)
  const next=breath(read14(JSON.parse(JSON.stringify(h))))
  assert.equal(next.d.origin.ancestor.id,'green')
  assert.deepEqual(next.groups,[{count:2,sides:10}])
  assert.deepEqual([next.pool.left,next.pool.max],[2,3])
  assert.match(next.html,/Зелёный дракон.*яд.*линия 5 × 30 футов/)
})

test('Switching ancestry invalidates a delayed roll and changing family clears incompatible defenses',()=>{
  const h=hero('gem',5,{'race.ancestor':'Сапфировый дракон'})
  const ui=breath(h)
  h.choices['race.ancestor']='Топазный дракон'
  ui.roll(()=>6)
  action14(h,ui.d,'breath:roll',null,{askDice:()=>assert.fail('stale breath prompt')})
  assert.equal(h.spent.breath,undefined)
  h.line=lines.findIndex(s=>s.id==='ravenite')
  const {d:egw,groups}=breath(h)
  assert.deepEqual(groups,[{count:2,sides:6}])
  assert.equal(egw.origin.ancestor.id,lines[0].id)
  assert.deepEqual(egw.wards.resist,[])
  h.line=7
  const phb=calculate14(h)
  assert.equal(phb.origin.ancestor,undefined)
  assert.deepEqual(phb.wards.resist,['Огонь'])
})
