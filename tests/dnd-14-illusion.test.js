import test from 'node:test'
import assert from 'node:assert/strict'
import {classes14} from '../dnd-14-classes.js'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {cast14,spellById14} from '../dnd-14-magic.js'
import {advance14,breakInvisibility14} from '../dnd-14-effects.js'
import {illusionTime14} from '../dnd-14-illusion.js'
import {illusionAction14,illusionControls14} from '../dnd-14-illusion-views.js'
import {sheet,castMenu14} from '../dnd-14-views.js'
import {importFile,toLss} from '../lss.js'

const school=id=>classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id===id)
function hero(n=14,ids=[],other=[]){
  return {...create14(),name:'Трикс',path:[...Array(n).fill('wizard'),...other],level:n+other.length,
    subclasses:{wizard:school('illusion')},picks:{wizard_book:ids,wizard_prepared:ids}}
}
const cast=(h,id,key='free',opts={},src='wizard')=>cast14(h,calculate14(h),src,id,key,opts)
const controls=(h,paper=false)=>illusionControls14(h,calculate14(h),paper)
const copy=h=>read14(JSON.parse(JSON.stringify(h)))
const last=h=>h.illusion?.casts.at(-1)
const item={object:true,turn:true,detail:'Мост через ущелье'}
const change={visible:true,legal:true,detail:'Вместо вазы — кресло'}
function ui(h,action){
  const alert={},messages=[],d=calculate14(h)
  const tools={show(title,html){view.html=html},done(message){messages.push(message)}}
  const form={dataset:{illusion14:action},querySelector:()=>alert}
  const view={alert,messages,apply(values={},attrs={}){
    form.elements=Object.fromEntries(Object.entries(values).map(([k,v])=>[k,typeof v==='boolean'?{checked:v}:{value:v}]))
    illusionAction14(h,d,action+':apply',{form,...attrs},tools)
  }}
  illusionAction14(h,d,action,{},tools)
  return view
}

test('Improved Minor Illusion uses one free cantrip for both effects and recasting ends the old image',()=>{
  const h=hero(2)
  assert.ok(cast(h,'minor-illusion'))
  assert.equal(illusionTime14(h),10)
  assert.deepEqual(h.spent,{})
  const html=castMenu14(h,calculate14(h),'wizard','minor-illusion',0)
  assert.match(html,/звук и образ одновременно/)
  assert.match(html,/data-value="minor:1"/)
  assert.doesNotMatch(html,/data-value="(?:real|change):/)
  const choice=ui(h,'minor:1')
  assert.match(choice.html,/Звук и образ/)
  assert.ok(!last(h).mode)
  choice.apply({mode:'both'})
  assert.equal(last(h).mode,'both')
  assert.equal(last(copy(h)).mode,'both')
  choice.apply({mode:'image'})
  assert.equal(last(h).mode,'both')
  advance14(h,5)
  assert.ok(cast(h,'minor-illusion'))
  assert.equal(h.illusion.casts.length,1)
  assert.equal(last(h).left,10)
  assert.equal(last(h).mode,undefined)
  assert.equal(ui(h,'minor:1').html,undefined)
})

test('Malleable Illusions checks original duration, visibility and spell limits, preserving the clock',()=>{
  const h=hero(6,['color-spray'])
  assert.ok(cast(h,'minor-illusion'))
  advance14(h,9)
  const form=ui(h,'change:1')
  assert.match(form.html,/Я вижу эту иллюзию/)
  for(const detail of ['', ' ', 'x'.repeat(241)])form.apply({...change,detail})
  form.apply({...change,visible:false})
  form.apply({...change,legal:false})
  form.apply(change,{isConnected:false})
  assert.equal(last(h).change,undefined)
  form.apply(change)
  assert.equal(last(h).change,change.detail)
  assert.equal(last(h).left,1)
  ui(h,'change:1').apply({...change,detail:'<img onerror=alert()>'})
  assert.match(controls(h,true),/&lt;img/)
  assert.doesNotMatch(controls(h,true),/data-action=|<img/)
  const delayed=ui(h,'change:1')
  advance14(h,1)
  delayed.apply(change)
  assert.equal(delayed.messages.length,0)
  assert.equal(h.illusion,null)
  assert.ok(cast(h,'color-spray','slot1'))
  assert.equal(illusionTime14(h),1)
  assert.doesNotMatch(controls(h),/change:1|real:1/)
  advance14(h,1)
  assert.equal(h.illusion,null)
  assert.ok(cast(h,'minor-illusion'))
  ui(h,'minor:1').apply({mode:'sound'})
  assert.doesNotMatch(controls(h),/data-value="change:/)
})

test('An illusion from another class qualifies, but class levels, blindness and incapacity still matter',()=>{
  const h=hero(6,[],Array(8).fill('bard'))
  h.picks.bard_known=['silent-image']
  assert.ok(cast(h,'silent-image','slot1',{},'bard'))
  assert.match(controls(h),/change:1/)
  assert.doesNotMatch(controls(h),/real:1|Подставить двойника/)
  const visible=ui(h,'change:1')
  h.conditions.push('blinded')
  visible.apply(change)
  assert.equal(last(h).change,undefined)
  assert.doesNotMatch(controls(h),/change:1/)
  h.conditions=[]
  h.subclasses.wizard=school('abjuration')
  assert.equal(controls(h),'')
  assert.equal(h.illusion,null)
  assert.equal(h.focus.id,'silent-image')
})

test('Illusory Self spends only the shared short-rest use after confirming an incoming attack',()=>{
  for(const n of [1,2,9])assert.equal(ui(hero(n),'self').html,undefined)
  const h=hero(10)
  const self=ui(h,'self')
  assert.match(self.html,/автоматически промахивается/)
  assert.deepEqual(h.spent,{})
  self.apply({trigger:false})
  self.apply({trigger:true},{disabled:true})
  h.conditions=['stunned']
  self.apply({trigger:true})
  assert.deepEqual(h.spent,{})
  h.conditions=['blinded']
  self.apply({trigger:true})
  self.apply({trigger:true})
  assert.equal(h.damage,0)
  assert.deepEqual(h.spent,{illusorySelf:1})
  assert.equal(self.messages.length,1)
  assert.match(self.messages[0],/Автоматический промах/)
  assert.equal(ui(copy(h),'self').html,undefined)
  for(const long of [false,true]){
    rest14(h,calculate14(h),long)
    assert.equal(h.spent.illusorySelf,undefined)
    self.apply({trigger:true})
    assert.equal(h.spent.illusorySelf,undefined)
    ui(h,'self').apply({trigger:true})
    assert.equal(h.spent.illusorySelf,1)
  }
})

test('Illusory Reality requires a leveled spell, one eligible object and a bonus action on your turn',()=>{
  const h=hero(14,['disguise-self'])
  assert.ok(cast(h,'minor-illusion'))
  assert.equal(ui(h,'real:1').html,undefined)
  assert.ok(cast(h,'disguise-self','slot1'))
  const real=ui(h,'real:2')
  assert.match(real.html,/не может наносить урон/)
  for(const bad of [{object:false},{turn:false},{detail:'   '},{detail:'X'.repeat(121)}])real.apply({...item,...bad})
  assert.equal(last(h).object,undefined)
  real.apply(item)
  assert.deepEqual(last(h).object,{name:item.detail,left:10})
  assert.deepEqual(h.spent,{slot1:1})
  advance14(h,10)
  assert.equal(last(h).left,590)
  assert.equal(last(h).object.left,0)
  assert.equal(ui(copy(h),'real:2').html,undefined)
  assert.ok(cast(h,'disguise-self','slot1'))
  assert.equal(h.illusion.casts.length,2)
  assert.match(controls(h),/real:3/)
})

test('A real object lasts one minute independent of the source spell and survives JSON and LSS',()=>{
  const h=hero(14,['silent-image'])
  assert.ok(cast(h,'silent-image','slot1'))
  advance14(h,97)
  ui(h,'real:1').apply(item)
  advance14(h,3)
  assert.equal(h.focus,null)
  assert.equal(last(h).left,0)
  assert.equal(illusionTime14(h),7)
  assert.match(sheet(h,calculate14(h)),/data-action="time14"/)
  for(const saved of [copy(h),importFile(JSON.stringify(toLss(h))).hero]){
    assert.deepEqual(saved.illusion,h.illusion)
    assert.match(controls(saved),/Мост через ущелье/)
    assert.doesNotMatch(controls(saved),/change:1|real:1/)
    advance14(saved,7)
    assert.equal(saved.illusion,null)
  }
})

test('Replacing or losing concentration ends the correct casting, including a recast of the same spell',()=>{
  const h=hero(14,['silent-image','invisibility','haste'])
  assert.ok(cast(h,'silent-image','slot1'))
  const stale=ui(h,'real:1')
  assert.ok(cast(h,'silent-image','slot1'))
  stale.apply(item)
  assert.equal(h.illusion.casts.length,1)
  assert.equal(last(h).key,2)
  assert.equal(last(h).object,undefined)
  assert.ok(cast(h,'haste','slot3'))
  assert.equal(h.illusion,null)
  assert.equal(h.focus.id,'haste')
  assert.ok(cast(h,'invisibility','slot2'))
  breakInvisibility14(h)
  assert.equal(copy(h).illusion,null)
  assert.doesNotMatch(controls(h),/Невидимость/)
  assert.ok(cast(h,'silent-image','slot1'))
  ui(h,'real:1').apply(item)
  ui(h,'end:1').apply()
  assert.equal(h.focus,null)
  assert.equal(illusionTime14(h),10)
  assert.match(controls(h),/заклинание завершено/)
})

test('A sixth-level Major Image lasts until dispelled without disturbing another concentration spell',()=>{
  const h=hero(14,['major-image','silent-image','magic-mouth'])
  assert.ok(cast(h,'silent-image','slot1'))
  const before=structuredClone(h.focus)
  assert.ok(cast(h,'major-image','slot6'))
  assert.deepEqual(h.focus,before)
  assert.equal(last(h).level,6)
  assert.equal(last(h).left,null)
  assert.match(controls(h),/до рассеивания/)
  assert.ok(cast(h,'magic-mouth','ritual'))
  assert.equal(last(h).level,2)
  rest14(h,calculate14(h),true)
  assert.equal(h.focus,null)
  assert.deepEqual(h.illusion.casts.map(r=>r.id),['major-image','magic-mouth'])
  const saved=copy(h)
  ui(saved,'change:2').apply(change)
  ui(saved,'real:2').apply(item)
  assert.equal(illusionTime14(saved),10)
  assert.equal(saved.illusion.casts[0].change,change.detail)
  ui(saved,'end:3').apply()
  assert.equal(saved.illusion.casts.length,1)
})

test('Upcasting Bestow Curse to fifth level preserves an illusion, fourth level replaces it',()=>{
  const h=hero(10,['silent-image','bestow-curse'])
  assert.ok(cast(h,'silent-image','slot1'))
  assert.ok(cast(h,'bestow-curse','slot5'))
  assert.equal(h.focus.id,'silent-image')
  assert.equal(last(h).id,'silent-image')
  assert.ok(cast(h,'bestow-curse','slot4'))
  assert.equal(h.focus.id,'bestow-curse')
  assert.equal(h.illusion,null)
})

test('A one-round spell cannot be reshaped and Creation uses the shortest material duration',()=>{
  const h=hero(14,['color-spray','creation'])
  assert.ok(cast(h,'color-spray','slot1'))
  assert.equal(ui(h,'change:1').html,undefined)
  assert.ok(cast(h,'creation','slot5'))
  advance14(h,2)
  const made=ui(h,'material:2')
  assert.match(made.html,/Адамантин или мифрил/)
  made.apply({material:'rare'})
  assert.equal(last(copy(h)).left,8)
  advance14(h,8)
  assert.equal(h.illusion,null)
})

test('Import rejects fabricated spells, impossible durations, invalid levels and duplicate cast keys',()=>{
  const h=hero()
  h.illusion={casts:[
    {key:1,id:'fireball',level:3,left:1},
    {key:1,id:'missing',level:2,left:50},
    {key:1,id:'minor-illusion',level:1,left:10},
    {key:1,id:'major-image',level:5,left:null},
    {key:1,id:'major-image',level:9,left:15},
    {key:1,id:'silent-image',level:1,left:100},
    {key:1,id:'minor-illusion',level:0,left:50,mode:'unknown',object:{name:'bad',left:4}},
    {key:1,id:'disguise-self',level:1,left:300}
  ]}
  assert.deepEqual(copy(h).illusion,{casts:[{key:1,id:'minor-illusion',level:0,left:10}]})
  h.subclasses.wizard=school('divination')
  assert.equal(copy(h).illusion,null)
})

test('A legacy focus and Extended Spell retain the correct remaining duration, even after reloading',()=>{
  const h=hero(6,['silent-image','disguise-self'],Array(3).fill('sorcerer'))
  h.choices.meta0='Продлённое заклинание'
  assert.ok(cast(h,'silent-image','slot1',{meta:'extended'}))
  assert.equal(h.focus.left,200)
  advance14(h,120)
  delete h.illusion
  const saved=copy(h)
  assert.equal(last(saved).left,80)
  assert.equal(last(saved).extended,true)
  assert.match(controls(saved),/change:1/)
  assert.ok(cast(saved,'disguise-self','slot1',{meta:'extended'}))
  assert.equal(last(copy(saved)).left,1200)
  assert.equal(saved.spent.sorcery,2)
  advance14(saved,80)
  assert.equal(saved.focus,null)
  assert.equal(saved.illusion.casts.length,1)
  assert.equal(illusionTime14(saved),1120)
})

test('Every 2014 illusion spell records the actual casting and survives a save round-trip',()=>{
  for(const s of spellById14.values()){
    if(s.school!=='Иллюзия')continue
    const wizard=s.classes.includes('wizard')
    const h=hero(17,[s.id],wizard?[]:Array(3).fill('bard'))
    if(!wizard)h.picks.bard_known=[s.id]
    assert.ok(cast(h,s.id,s.level?'slot'+s.level:'free',{},wizard?'wizard':'bard'),s.id)
    assert.equal(last(h)?.id,s.id)
    assert.equal(last(h).level,s.level)
    assert.deepEqual(copy(h).illusion,h.illusion,s.id)
  }
})
