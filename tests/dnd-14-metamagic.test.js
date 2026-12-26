import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {cast14,methods14,spellById14} from '../dnd-14-magic.js'
import {advance14,breakInvisibility14} from '../dnd-14-effects.js'
import {metaMenu14,metaNote14,empowerMenu14,resetMeta14} from '../dnd-14-metamagic.js'

const sorcerer=(options,known,level=10)=>({...create14(),level,path:Array(level).fill('sorcerer'),
  choices:Object.fromEntries(options.map((v,i)=>['meta'+i,v+' заклинание'])),
  picks:{sorcerer_known:known,sorcerer_cantrips:['fire-bolt','minor-illusion']}})
const find=(d,id)=>d.magic.sources[0].spells.find(r=>r.spell.id===id)
const use=(h,id,meta,key='slot'+spellById14.get(id).level,options={})=>
  cast14(h,calculate14(h),'sorcerer',id,key,{meta,...options})

test('2014 sorcery points are spent only with an eligible cast and cannot be overspent through stale menus',()=>{
  const h=sorcerer(['Аккуратное','Непреодолимое','Ускоренное'],['fireball','shield','haste'])
  const d=calculate14(h),row=find(d,'fireball')
  const menu=metaMenu14(d,row,methods14(d,row))
  assert.match(menu,/Непреодолимое заклинание · 3 очк/)
  assert.match(menu,/Ускоренное заклинание · 2 очк/)
  assert.match(menu,new RegExp('до '+d.mods[5]))
  assert.doesNotMatch(menu,/Удвоенное/)
  for(const [id,key] of [['shield','quickened'],['haste','careful'],['haste','heightened'],
    ['fireball','subtle'],['fireball','careful+quickened'],['fireball',['quickened']]]){
    assert.equal(use(h,id,key),false)
  }
  assert.equal(use(h,'fireball','quickened','slot2'),false)
  assert.deepEqual(h.spent,{})
  assert.ok(use(h,'fireball','heightened'))
  assert.ok(use(h,'fireball','careful'))
  assert.ok(use(h,'fireball','quickened'))
  assert.deepEqual(h.spent,{sorcery:6,slot3:3})
  assert.equal(cast14(h,d,'sorcerer','fireball','slot3',{meta:'careful'}),false)
  h.spent.sorcery=9
  assert.equal(cast14(h,d,'sorcerer','fireball','slot4',{meta:'quickened'}),false)
  assert.deepEqual(h.spent,{sorcery:9,slot3:3})
  assert.ok(use(h,'fireball','careful','slot4'))
  assert.ok(use(h,'fireball','','slot4'))
  assert.deepEqual(h.spent,{sorcery:10,slot3:3,slot4:2})
})

test('Distant, Subtle and Quickened Spell use PHB ranges, components and casting times',()=>{
  const h=sorcerer(['Далёкое','Неуловимое','Ускоренное'],['fireball','invisibility','shield'])
  const d=calculate14(h)
  assert.match(metaNote14(d,find(d,'fireball'),3,'distant'),/300 фт/)
  assert.match(metaNote14(d,find(d,'invisibility'),2,'distant'),/30 фт/)
  assert.match(metaNote14(d,find(d,'invisibility'),2,'subtle'),/Материальный компонент/)
  assert.match(metaNote14(d,find(d,'fireball'),3,'quickened'),/Бонусное действие/)
  assert.equal(use(h,'shield','distant'),false)
  assert.ok(use(h,'shield','subtle'))
  assert.ok(use(h,'invisibility','distant'))
  assert.ok(use(h,'fire-bolt','quickened','free'))
  assert.deepEqual(h.spent,{sorcery:4,slot1:1,slot2:1})
})

test('Extended Spell persists for concentration and non-concentration effects through save and time passage',()=>{
  const h=sorcerer(['Продлённое','Удвоенное'],['haste','shield','mage-armor','fireball'])
  assert.equal(use(h,'shield','extended'),false)
  assert.equal(use(h,'fireball','extended'),false)
  assert.ok(use(h,'mage-armor','extended'))
  assert.ok(use(h,'haste','extended'))
  assert.equal(h.focus.left,20)
  assert.equal(h.ongoing[0].left,9600)
  const saved=read14(h)
  assert.equal(saved.focus.left,20)
  advance14(saved,19)
  assert.equal(read14(saved).ongoing[0].left,9581)
  assert.equal(saved.focus.left,1)
  advance14(saved,1)
  assert.equal(saved.focus,null)
  assert.equal(h.spent.sorcery,2)
})

test('Twinned Spell uses actual casting level, rejects multi-target options and preserves the second invisible target',()=>{
  const h=sorcerer(['Удвоенное','Усиленное'],['hold-person','invisibility','chromatic-orb','magic-missile','scorching-ray'])
  assert.equal(use(h,'hold-person','twinned','slot3'),false)
  assert.equal(use(h,'invisibility','twinned','slot3'),false)
  assert.equal(use(h,'magic-missile','twinned'),false)
  assert.equal(use(h,'scorching-ray','twinned'),false)
  assert.ok(use(h,'fire-bolt','twinned','free'))
  assert.ok(use(h,'chromatic-orb','twinned','slot4'))
  assert.ok(use(h,'invisibility','twinned'))
  assert.deepEqual(h.spent,{sorcery:7,slot4:1,slot2:1})
  const saved=read14(h)
  assert.ok(saved.focus.self&&saved.focus.allies)
  breakInvisibility14(saved)
  assert.equal(saved.focus.self,false)
  assert.equal(saved.focus.left,600)
  const d=calculate14(h)
  const blast={spell:spellById14.get('eldritch-blast')}
  assert.match(metaNote14({...d,level:4},blast,0,'twinned'),/1 очк/)
  assert.equal(metaNote14({...d,level:5},blast,0,'twinned'),'')
})

test('Empowered Spell rerolls only selected damage once, after a real cast and even alongside another metamagic',()=>{
  const h=sorcerer(['Усиленное','Ускоренное'],['scorching-ray','false-life'])
  const button={},inputs=[{checked:true},{checked:false}],total={},faces={}
  const box={querySelector:()=>button,querySelectorAll:()=>inputs,isConnected:true}
  const actions={previousElementSibling:box,insertAdjacentHTML(){}}
  let submit
  const api={modal:{querySelector:s=>s==='.rollActions'?actions:s==='.rolledFaces14'?faces:total},done(){},
    askDice(label,groups,finish){assert.deepEqual(groups,[{count:1,sides:6}]);submit=finish}}
  function display(id='scorching-ray',values=[1,4]){
    const d=calculate14(h),spell=spellById14.get(id)
    delete button.onclick
    empowerMenu14(h,d,d.magic.sources[0],spell,spell.level,0,values,5,api)
    return button.onclick
  }
  assert.equal(display(),undefined)
  assert.ok(use(h,'scorching-ray','quickened'))
  display()()
  assert.equal(h.spent.sorcery,2)
  submit(()=>7)
  assert.equal(h.spent.sorcery,2)
  display()()
  submit(()=>6)
  assert.equal(total.textContent,'10')
  assert.equal(faces.textContent,'6 + 4')
  assert.equal(h.spent.sorcery,3)
  submit(()=>3)
  assert.equal(h.spent.sorcery,3)
  assert.equal(display(),undefined)
  assert.ok(use(h,'false-life',''))
  assert.equal(display('false-life',[1]),undefined)
  assert.ok(use(h,'scorching-ray',''))
  assert.equal(typeof display(),'function')
  resetMeta14(h)
  assert.equal(display(),undefined)
})

test('Moon druid Alter Self is free outside Wild Shape, Beast Spells and Archdruid respect material components',()=>{
  const druid=level=>({...create14(),path:Array(level).fill('druid'),level,subclasses:{druid:1},
    picks:{druid_prepared:['cure-wounds','barkskin','stoneskin','scrying']}})
  assert.equal(find(calculate14(druid(13)),'alter-self'),undefined)
  for(const level of [14,18,19,20]){
    const h=druid(level),normal=calculate14(h)
    assert.deepEqual(methods14(normal,find(normal,'alter-self')).map(m=>m.key),['free'])
    assert.ok(cast14(h,normal,'druid','alter-self','free'))
    assert.deepEqual(h.spent,{})
    h.shape={id:'wolf',hp:11,left:100}
    const d=calculate14(h)
    assert.ok(d.shape)
    assert.equal(cast14(h,d,'druid','alter-self','free'),false)
    assert.equal(cast14(h,d,'druid','cure-wounds','slot1'),level>=18)
    assert.equal(cast14(h,d,'druid','barkskin','slot2'),level===20)
    for(const id of ['scrying','stoneskin'])assert.deepEqual(methods14(d,find(d,id)),[])
    assert.deepEqual(methods14(d,{spell:spellById14.get('fire-bolt')}),[])
  }
})
