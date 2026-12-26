import test from 'node:test'
import assert from 'node:assert/strict'
import {classes14} from '../dnd-14-classes.js'
import {create14,read14,calculate14} from '../dnd-14.js'
import {spellById14,cast14} from '../dnd-14-magic.js'
import {advance14} from '../dnd-14-effects.js'
import {resetMeta14} from '../dnd-14-metamagic.js'
import {harvest14,harvestOptions14} from '../dnd-14-healing.js'
import {castMenu14,sheet,spellHit14,nextBeam14} from '../dnd-14-views.js'

const necro=classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id==='necromancy')
function hero(n=17,other=[]){
  const path=[...Array(n).fill('wizard'),...other]
  const book=['ray-of-sickness','scorching-ray','cloudkill','fire-shield','power-word-kill','prismatic-spray','false-life']
  return {...create14(),level:path.length,path,subclasses:{wizard:necro},
    hpBonus:100,damage:65,temp:8,picks:{wizard_book:book,wizard_prepared:book,wizard_cantrips:['fire-bolt']}}
}
function cast(h,id,level,src='wizard',payment=level?'slot'+level:'free'){
  assert.ok(cast14(h,calculate14(h),src,id,payment),id+' · '+payment)
  return calculate14(h)
}
const roll=(h,d,id,level,index=0,src='wizard')=>harvestOptions14(h,d,{id:src},spellById14.get(id),level,index)
function dialog(h,d,key,fields={}){
  const alert={},form={dataset:{harvest14:key},elements:{victim:{value:'other'},...fields},querySelector:()=>alert}
  const target={form,isConnected:true}
  const ui={target,form,alert,messages:[],windows:[],
    press(value=key){harvest14(h,d,value,target,{
      show(title,html){ui.windows.push(html)},done(message){ui.messages.push(message)}
    })}}
  return ui
}
function later(h,d){
  const ui=dialog(h,d,'later')
  ui.press()
  return ui.windows[0]
}

test('Grim Harvest uses the actual upcast school and circle, with explicit confirmation and no further payment',()=>{
  const h=hero(),id='ray-of-sickness',d=cast(h,id,5)
  const key='cast|wizard|ray-of-sickness|5|0'
  assert.match(roll(h,d,id,5),/Мрачная жатва · 5 ур. · \+15 хитов/)
  assert.ok(roll(h,d,id,5).includes('data-value="'+key+'"'))
  assert.equal(roll(h,d,id,1),'')
  assert.equal(roll(h,d,id,5,0,'cleric'),'')
  assert.equal(roll(h,d,id,5,1),'')
  const ui=dialog(h,d,key)
  for(const victim of ['','undead','construct','unknown']){
    ui.form.elements.victim.value=victim
    ui.press()
    assert.match(ui.alert.textContent,/нежитью или конструктом/)
  }
  ui.form.elements.victim.value='other'
  ui.press('cast|wizard|ray-of-sickness|9|0')
  ui.target.isConnected=false
  ui.press()
  assert.equal(h.damage,65)
  assert.deepEqual(h.spent,{slot5:1})
  ui.target.isConnected=true
  ui.press()
  ui.press()
  assert.equal(h.damage,50)
  assert.equal(h.temp,8)
  assert.deepEqual(h.spent,{slot5:1,harvest:1})
  assert.equal(ui.messages.length,1)
  assert.deepEqual(ui.windows,[])
  assert.match(ui.form.innerHTML,/восстановлено хитов 15/)
})

test('a critical hit and multiple rays do not multiply Grim Harvest or close the next-ray dialog',()=>{
  const h=hero(),id='scorching-ray',d=cast(h,id,3)
  const source=d.magic.sources.find(s=>s.id==='wizard'),spell=spellById14.get(id)
  assert.match(spellHit14(h,d,{source,spell,level:3,beam:2},true),/4к6.*data-critical data-beam="2"/)
  assert.match(nextBeam14(source,spell,3,2,4),/data-beam="3"/)
  const key='cast|wizard|scorching-ray|3|0',first=dialog(h,d,key)
  first.press()
  assert.equal(h.damage,59)
  assert.equal(first.windows.length,0)
  assert.equal(roll(h,d,id,3),'')
  dialog(h,d,key).press()
  const next=cast(h,'ray-of-sickness',2)
  assert.equal(roll(h,next,'ray-of-sickness',2),'')
  assert.equal(h.damage,59)
  const saved=read14(h)
  assert.equal(saved.spent.harvest,1)
  advance14(saved,1)
  assert.equal(saved.spent.harvest,undefined)
  const again=cast(saved,id,2)
  assert.match(roll(saved,again,id,2),/\+4 хитов/)
})

test('requires a current qualifying cast, excludes previews, cantrips, checks, utility rolls and non-necromancers',()=>{
  const h=hero(),id='ray-of-sickness'
  assert.equal(roll(h,calculate14(h),id,1),'')
  const d=cast(h,id,1)
  resetMeta14(h)
  const ui=dialog(h,d,'cast|wizard|ray-of-sickness|1|0')
  ui.press()
  assert.equal(h.damage,65)
  for(const [name,n] of [['fire-bolt',0],['false-life',1],['prismatic-spray',7]]){
    const sheet=cast(h,name,n)
    assert.equal(roll(h,sheet,name,n),'')
    if(n===7)assert.match(roll(h,sheet,name,n,1),/\+14 хитов/)
  }
  for(const other of [hero(1),{...hero(),subclasses:{wizard:0}}]){
    const sheet=cast(other,id,1)
    assert.equal(roll(other,sheet,id,1),'')
    assert.equal(harvestOptions14(other,sheet),'')
    assert.equal(later(other,sheet),undefined)
  }
})

test('a no-dice kill works from the paid spell menu and cannot heal past the current maximum',()=>{
  const h=hero(),id='power-word-kill'
  h.damage=3
  const d=cast(h,id,9)
  assert.doesNotMatch(castMenu14(h,d,'wizard',id),/data-action="harvest14"/)
  assert.match(castMenu14(h,d,'wizard',id,9),/Мрачная жатва · 9 ур. · \+3 хитов/)
  assert.equal(roll(h,d,id,9),'')
  dialog(h,d,'cast|wizard|power-word-kill|9|').press()
  assert.equal(h.damage,0)
  assert.deepEqual(h.spent,{slot9:1,harvest:1})
  assert.equal(harvestOptions14(h,d),'')
})

test('a later turn can be marked even when there is no active spell timer',()=>{
  const h=hero()
  const d=cast(h,'ray-of-sickness',2)
  dialog(h,d,'cast|wizard|ray-of-sickness|2|0').press()
  assert.match(harvestOptions14(h,d),/data-value="turn"/)
  assert.equal(h.focus,null)
  assert.deepEqual(h.ongoing,[])
  dialog(h,d,'turn').press()
  assert.equal(h.spent.harvest,undefined)
  assert.equal(h.damage,59)
  const next=cast(h,'scorching-ray',3)
  assert.match(roll(h,next,'scorching-ray',3),/\+6 хитов/)
})

test('a multiclass necromancer can harvest a spell from another class using its Pact Magic slot level',()=>{
  const h=hero(2,['warlock','warlock','warlock'])
  h.picks.warlock_known=['arms-of-hadar']
  const d=cast(h,'arms-of-hadar',2,'warlock','pact')
  assert.match(roll(h,d,'arms-of-hadar',2,0,'warlock'),/\+4 хитов/)
  dialog(h,d,'cast|warlock|arms-of-hadar|2|0').press()
  assert.equal(h.damage,61)
  assert.deepEqual(h.spent,{pact:1,harvest:1})
})

test('active spells keep their real level across reload, expiration invalidates the form and healing stays in Wild Shape',()=>{
  const heroBefore=hero(10,['druid','druid'])
  cast(heroBefore,'cloudkill',6)
  cast(heroBefore,'fire-shield',4)
  heroBefore.shape={id:'wolf',left:100,hp:3}
  const h=read14(heroBefore),d=calculate14(h)
  assert.equal(d.canCast,false)
  assert.match(sheet(h,d),/data-action="harvest14"/)
  assert.doesNotMatch(sheet(h,d,true),/data-action="harvest14"/)
  const menu=later(h,d)
  assert.match(menu,/effect\|cloudkill\|6/)
  assert.match(menu,/effect\|fire-shield\|4/)
  assert.match(menu,/Восстановить хиты облика/)
  dialog(h,d,'effect|cloudkill|5').press()
  assert.equal(h.shape.hp,3)
  dialog(h,d,'effect|cloudkill|6').press()
  assert.equal(h.shape.hp,d.shape.hp)
  assert.equal(h.damage,65)
  assert.equal(h.temp,8)
  advance14(h,100)
  const after=calculate14(h)
  dialog(h,after,'effect|fire-shield|4').press()
  assert.equal(h.damage,65)
  assert.equal(h.spent.harvest,undefined)
})

test('delayed kills outside tracked effects require explicit DM, target, level, school and turn confirmation',()=>{
  const h=hero(2),d=calculate14(h)
  assert.match(later(h,d),/Мастер подтвердил/)
  const fields={level:{value:'3'},school:{value:'necromancy'},approved:{checked:false}}
  const ui=dialog(h,d,'manual',fields)
  ui.press()
  fields.approved.checked=true
  for(const n of ['','0','10','3.5','03','hi']){
    fields.level.value=n
    ui.press()
  }
  fields.level.value='3'
  fields.school.value='invalid'
  ui.press()
  assert.equal(h.damage,65)
  fields.school.value='necromancy'
  ui.press()
  assert.equal(h.damage,56)
  assert.deepEqual(h.spent,{harvest:1})
  const next=calculate14(h)
  assert.match(later(h,next),/name="nextTurn"/)
  fields.school.value='other'
  const other=dialog(h,next,'manual',{...fields,nextTurn:{checked:false}})
  other.press()
  assert.equal(h.damage,56)
  other.form.elements.nextTurn.checked=true
  other.press()
  other.press()
  assert.equal(h.damage,50)
  assert.deepEqual(h.spent,{harvest:1})
})

test('Grim Harvest is passive at zero HP but never revives a dead caster',()=>{
  for(const state of [{massiveDamage:true},{deathFails:3},{exhaustion:6},{}]){
    const h=hero(),d=cast(h,'ray-of-sickness',2)
    h.damage=d.hp
    Object.assign(h,state)
    const lost=calculate14(h)
    const ui=dialog(h,lost,'cast|wizard|ray-of-sickness|2|0')
    ui.press()
    if(Object.keys(state).length){
      assert.equal(h.damage,lost.hp)
      assert.equal(h.spent.harvest,undefined)
      assert.equal(harvestOptions14(h,lost),'')
    }else{
      assert.equal(h.damage,lost.hp-6)
      assert.equal(h.spent.harvest,1)
    }
  }
})
