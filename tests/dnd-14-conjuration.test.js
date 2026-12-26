import test from 'node:test'
import assert from 'node:assert/strict'
import {classes14} from '../dnd-14-classes.js'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {cast14,spellById14} from '../dnd-14-magic.js'
import {advance14,applySpell14} from '../dnd-14-effects.js'
import {conjurationTime14,conjurationCast14,summonOptions14,summonSpells14} from '../dnd-14-conjuration.js'
import {conjurationControls14,conjurationAction14} from '../dnd-14-conjuration-views.js'
import {toLss,fromLss} from '../lss.js'
import {changeHitPoints} from '../rules.js'

const school=classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id==='conjuration')
const spells=['find-familiar','misty-step','haste','conjure-minor-elementals','conjure-elemental','fog-cloud']
const hero=(level=14,other=[])=>read14({...create14(),name:'Тест',level:level+other.length,
  path:[...Array(level).fill('wizard'),...other],subclasses:{wizard:school},
  picks:{wizard_book:spells,wizard_prepared:spells,wizard_cantrips:['mage-hand']}})
const ui=(h,paper=false)=>conjurationControls14(h,calculate14(h),paper)
const cast=(h,id,method)=>cast14(h,calculate14(h),'wizard',id,method)
const use=(h,key,elements={},attrs={},d=calculate14(h))=>{
  const alert={}
  const result=conjurationAction14(h,d,key,{form:{elements,querySelector:()=>alert},...attrs},
    {show:(title,html)=>html,done:message=>message})
  return result??alert.textContent
}
const val=value=>({value:String(value),valueAsNumber:Number(value)})
const yes={checked:true},ground={itemName:val('Ключ'),size:val(3),weight:val(10),place:val('ground'),distance:val(10),seen:yes,free:yes}
const move={place:val('empty'),distance:val(30),visible:yes}
const groups=h=>h.conjuration?.groups||[]
const first=h=>groups(h)[0]
const summon=h=>first(h)?.creatures[0]
// Exercise the post-cast hook for PHB summons available from other classes.
function granted(h,id,level,options={}){
  const d=calculate14(h),spell=spellById14.get(id)
  applySpell14(h,spell,level,options)
  conjurationCast14(h,d,'other',spell,level,options)
}

test('Conjuration actions require the right school, wizard levels and conscious actor',()=>{
  for(let n=1;n<=20;n++){
    const h=hero(n),html=ui(h)
    assert.equal(html.includes('data-value="item"'),n>=2)
    assert.equal(html.includes('data-value="transport"'),n>=6)
    assert.equal(html.includes('data-value="summons"'),n>=14)
    assert.doesNotMatch(ui(h,true),/<button|<input/)
  }
  const h=hero(5,Array(9).fill('fighter'))
  assert.match(ui(h),/Малый вызов/)
  assert.equal(use(h,'move',move),undefined)
  assert.equal(use(h,'summons'),undefined)
  h.conditions.push('stunned')
  assert.equal(use(h,'create',ground),undefined)
  h.conditions=[]
  const stale=calculate14(h)
  h.subclasses.wizard=0
  assert.equal(use(h,'create',ground,{},stale),undefined)
  assert.equal(ui(h),'')
  assert.equal(conjurationControls14({...h,system:'dnd5e24'},stale,false),'')
})

test('Minor Conjuration validates size, weight, hand or ground and replaces an object only after confirmation',()=>{
  const h=hero(2)
  assert.match(use(h,'item'),/тусклый свет/)
  assert.equal(h.conjuration,null)
  for(const bad of [{seen:null},{free:null},{place:val('air')},{size:val(0)},{size:val(3.1)},{weight:val(10.1)},
    {weight:val(Infinity)},{distance:val(-1)},{distance:val(10.1)},{itemName:val(' ')},{itemName:val('x'.repeat(61))}]){
    use(h,'create',{...ground,...bad})
    assert.equal(h.conjuration,null)
  }
  use(h,'create',ground,{disabled:true})
  use(h,'create',ground,{isConnected:false})
  assert.equal(h.conjuration,null)
  use(h,'create',ground)
  advance14(h,1)
  assert.equal(conjurationTime14(h),599)
  assert.match(use(h,'create',ground),/замену/)
  assert.equal(h.conjuration.item.left,599)
  const hand={...ground,itemName:val('<b>   Копия </b>'),size:val(0.1),weight:val(0.2),place:val('hand'),replace:yes}
  h.conditions.push('blinded')
  assert.match(use(h,'create',{...ground,replace:yes}),/видеть/)
  use(h,'create',hand)
  assert.equal(h.conjuration.item.left,600)
  assert.equal(h.conjuration.item.distance,0)
  assert.match(ui(h,true),/&lt;b&gt; Копия/)
  assert.doesNotMatch(use(h,'item'),/<b> Копия/)
  assert.deepEqual(h.bag,{})
  use(h,'break')
  assert.equal(h.conjuration,null)
})

test('Object timer persists across native and LSS saves and expires with time or a short rest',()=>{
  const h=hero(6)
  use(h,'create',ground)
  advance14(h,100)
  for(const copy of [read14(h),fromLss(toLss(h)).hero]){
    assert.equal(conjurationTime14(copy),500)
    advance14(copy,499)
    assert.equal(conjurationTime14(copy),1)
    advance14(copy,1)
    assert.equal(copy.conjuration,null)
  }
  rest14(h,calculate14(h),false)
  assert.equal(conjurationTime14(h),0)
})

test('Benign Transposition checks range, sight, swap consent and size, spends once and recharges only by qualifying casts or long rest',()=>{
  const h=hero(6)
  for(const bad of [{place:val('large'),willing:yes},{place:val('small')},{distance:val(31)},{distance:val(NaN)},{visible:null}]){
    use(h,'move',{...move,...bad})
    assert.equal(h.spent.transport,undefined)
  }
  h.conditions.push('blinded')
  assert.equal(use(h,'move',move),undefined)
  h.conditions=[]
  const d=calculate14(h)
  assert.match(use(h,'transport'),/телепортация/)
  assert.equal(h.spent.transport,undefined)
  assert.match(use(h,'move',move,{},d),/Телепортация/)
  assert.equal(use(h,'move',move,{},d),undefined)
  assert.equal(h.spent.transport,1)
  rest14(h,calculate14(h),false)
  assert.equal(h.spent.transport,1)
  assert.ok(cast(h,'mage-hand','free'))
  assert.ok(cast(h,'haste','slot3'))
  assert.equal(cast(h,'misty-step','slot1'),false)
  assert.equal(h.spent.transport,1)
  assert.ok(cast(h,'find-familiar','ritual'))
  assert.equal(h.spent.transport,0)
  for(const place of ['medium','small']){
    assert.match(use(h,'move',{...move,place:val(place),willing:yes}),/Обмен местами/)
    assert.equal(h.spent.transport,1)
    if(place==='medium')assert.ok(cast(h,'misty-step','slot2'))
  }
  rest14(h,calculate14(h),true)
  assert.equal(h.spent.transport,undefined)
})

test('Durable Summons starts at wizard 14 and limited PHB summon options scale by spell and slot',()=>{
  const low=hero(13)
  assert.ok(cast(low,'conjure-elemental','slot5'))
  assert.equal(summon(low).temp,0)
  assert.equal(first(low).durable,false)
  assert.match(ui(low),/Фокусированный вызов/)
  assert.equal(summonSpells14.length,8)
  for(const [id,level,count] of [['conjure-animals',3,8],['conjure-animals',5,16],['conjure-animals',7,24],['conjure-animals',9,32],
    ['conjure-minor-elementals',4,8],['conjure-minor-elementals',6,16],['conjure-woodland-beings',8,24]]){
    const choices=summonOptions14(id,level)
    assert.deepEqual(choices.map(v=>v.count),[count/8,count/4,count/2,count])
    assert.deepEqual(choices.map(v=>v.cr),[2,1,'1/2','1/4'])
  }
  assert.equal(summonOptions14('conjure-celestial',9)[0].cr,5)
  assert.equal(summonOptions14('conjure-fey',8)[0].cr,8)
  assert.equal(summonOptions14('conjure-elemental',7)[0].cr,7)
  assert.deepEqual(summonOptions14('unseen-servant',1),[])
  const h=hero()
  assert.match(use(h,'summons'),/wizard\|conjure-elemental/)
  assert.equal(cast(h,'conjure-minor-elementals','slot2'),false)
  assert.equal(h.conjuration,null)
  assert.ok(cast(h,'fog-cloud','slot1'))
  assert.equal(h.conjuration,null)
})

test('Each creature has a separate pool, preserves excess damage, and disappears at zero recorded HP',()=>{
  const h=hero()
  assert.ok(cast(h,'conjure-minor-elementals','slot6'))
  assert.match(use(h,'group:0'),/Существ · 16/)
  use(h,'pick:0',{choice:val(9)})
  assert.equal(first(h).creatures.length,0)
  use(h,'pick:0',{choice:val(2)})
  assert.equal(first(h).creatures.length,8)
  assert.ok(first(h).creatures.every(t=>t.temp===30))
  use(h,'save:0:0',{creature:val('Искра <1>'),hp:val(10)})
  assert.match(use(h,'group:0'),/Искра &lt;1&gt;/)
  for(const amount of [0,-5,1.1,NaN,10000])use(h,'hurt:0:0',{amount:val(amount)})
  assert.equal(summon(h).temp,30)
  use(h,'hurt:0:0',{amount:val(14)})
  assert.equal(summon(h).temp,16)
  assert.equal(first(h).creatures[1].temp,30)
  use(h,'pick:0',{choice:val(2)})
  assert.equal(summon(h).temp,16)
  use(h,'hurt:0:0',{amount:val(20)})
  assert.deepEqual(summon(h),{name:'Искра <1>',hp:6,temp:0})
  assert.match(use(h,'hurt:0:1',{amount:val(34)}),/ещё 4 урона/)
  assert.equal(h.damage,0)
  assert.equal(h.temp,0)
  for(const copy of [read14(h),fromLss(toLss(h)).hero]){
    assert.deepEqual(summon(copy),summon(h))
    assert.equal(first(copy).creatures[1].temp,0)
    assert.match(use(copy,'hurt:0:0',{amount:val(6)}),/исчезло/)
    assert.equal(first(copy).creatures.length,7)
    assert.equal(summon(copy).temp,0)
    assert.doesNotMatch(ui(copy,true),/<button|<input/)
  }
})

test('Losing concentration dismisses minor summons, animals, woodland beings and celestials, leaving permanent summons alone',()=>{
  for(const [id,level] of [['conjure-animals',3],['conjure-minor-elementals',4],['conjure-woodland-beings',4],['conjure-celestial',7]]){
    const h=hero()
    granted(h,'find-steed',2)
    granted(h,id,level)
    assert.equal(groups(h).length,2)
    if(first(h).choice===null)use(h,'pick:0',{choice:val(0)})
    changeHitPoints(h,calculate14(h),-1)
    assert.deepEqual(h.focus.checks,[])
    h.focus=null
    calculate14(h)
    assert.deepEqual(groups(h).map(g=>g.id),['find-steed'])
  }
})

test('Breaking or replacing concentration leaves hostile fey and elementals only until the original hour expires',()=>{
  for(const id of ['conjure-fey','conjure-elemental']){
    const h=hero()
    granted(h,id,6)
    use(h,'hurt:0:0',{amount:val(8)})
    advance14(h,310)
    h.focus=null
    calculate14(h)
    assert.equal(first(h).hostile,true)
    assert.equal(summon(h).temp,22)
    assert.equal(conjurationTime14(h),290)
    assert.match(use(h,'group:0'),/враждебно/)
    const copy=read14(h)
    advance14(copy,289)
    assert.equal(first(copy).left,1)
    advance14(copy,1)
    assert.equal(copy.conjuration,null)
  }
  const h=hero()
  assert.ok(cast(h,'conjure-elemental','slot5'))
  advance14(h,100)
  assert.ok(cast(h,'conjure-elemental','slot5'))
  assert.equal(first(h).left,600)
  assert.equal(groups(h)[1].hostile,true)
  assert.equal(groups(h)[1].left,500)
  assert.ok(cast(h,'haste','slot3'))
  assert.equal(groups(h).length,2)
  assert.ok(groups(h).every(g=>g.hostile))
  advance14(h,500)
  assert.equal(groups(h).length,1)
  advance14(h,100)
  assert.equal(h.conjuration,null)
})

test('Extended concentration does not extend the hostile countdown and natural expiry leaves no hostile creature',()=>{
  const h=hero()
  granted(h,'conjure-elemental',6,{meta:'extended'})
  assert.equal(first(h).left,1200)
  advance14(h,500)
  h.focus=null
  calculate14(h)
  assert.equal(first(h).left,100)
  advance14(h,100)
  granted(h,'conjure-elemental',5)
  advance14(h,600)
  assert.equal(h.focus,null)
  assert.equal(h.conjuration,null)
})

test('Upcasting Major Image or Bestow Curse without concentration preserves the existing summon and its remaining HP',()=>{
  for(const [id,key] of [['major-image','slot6'],['bestow-curse','slot5']]){
    const h=hero()
    h.picks.wizard_book.push(id)
    h.picks.wizard_prepared.push(id)
    assert.ok(cast(h,'conjure-elemental','slot5'))
    use(h,'hurt:0:0',{amount:val(11)})
    advance14(h,120)
    assert.ok(cast(h,id,key))
    assert.equal(h.focus.id,'conjure-elemental')
    assert.equal(first(h).hostile,undefined)
    assert.equal(first(h).left,480)
    assert.equal(summon(h).temp,19)
    assert.ok(cast(h,id,'slot3'))
    assert.equal(h.focus.id,id)
    assert.equal(first(h).hostile,true)
    assert.equal(first(h).left,480)
  }
})

test('A familiar changing form never stacks or restores temporary HP, and its own rest is tracked separately',()=>{
  const h=hero()
  assert.ok(cast(h,'find-familiar','ritual'))
  assert.equal(conjurationTime14(h),0)
  use(h,'hurt:0:0',{amount:val(7)})
  assert.ok(cast(h,'find-familiar','ritual'))
  assert.equal(groups(h).length,1)
  assert.equal(summon(h).temp,23)
  rest14(h,calculate14(h),true)
  assert.equal(summon(h).temp,23)
  use(h,'rest:0:0')
  assert.equal(summon(h).temp,23)
  use(h,'rest:0:0',{confirm:yes})
  assert.equal(summon(h).temp,0)
  use(h,'remove:0:0',{confirm:yes})
  assert.equal(h.conjuration,null)
})

test('Saving rejects malformed summons, removes school bonuses after a level change and preserves independent summons',()=>{
  const h=hero()
  use(h,'create',ground)
  use(h,'move',move)
  assert.ok(cast(h,'find-familiar','ritual'))
  const original=first(h)
  const invalid=[{...original,id:'haste'},{...original,level:-1},{...original,creatures:[{temp:31}]},
    {...original,creatures:[{temp:10,hp:0}]},{...original,hostile:true},null]
  h.conjuration.groups=[...invalid,original,original]
  assert.equal(groups(read14(h)).length,1)
  h.path.pop()
  h.level--
  calculate14(h)
  assert.equal(groups(h).length,1)
  assert.equal(summon(h).temp,0)
  assert.equal(h.conjuration.item.name,'Ключ')
  h.subclasses.wizard=0
  calculate14(h)
  assert.equal(h.conjuration.item,null)
  assert.equal(first(h).id,'find-familiar')
})
