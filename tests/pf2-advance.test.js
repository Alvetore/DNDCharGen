import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {classes,peoples,backgrounds,versatileHeritages,abilities,spells,inventory} from '../pf2-play.js'
import {createPF,calculatePF,editPF,readPF,castPF,undoAction,packPF,takeAction} from '../pf2.js'
import {advancement} from '../pf2-advance.js'
import {selectSpell} from '../pf2-magic.js'
import {editor} from '../pf2-views.js'
import {encounterPF,readEncounter,nextCombatant} from '../dnd-table.js'

function make(job,level){
  const h=createPF()
  editPF(h,'profession',job)
  editPF(h,'level',level)
  return h
}
const roundTrip=h=>assert.deepEqual(readPF(JSON.parse(JSON.stringify(h))),h)
const options=(h,id)=>{
  const d=calculatePF(h)
  return advancement(h,d.c,d.learned,d.folk,id)
}
test('PF2e: all class levels and specializations survive saving and render their linked features',()=>{
  assert.equal(Object.keys(classes).length,29)
  for(const [job,c] of Object.entries(classes)){
    const h=make(job,1)
    for(let n=1;n<=20;n++){
      editPF(h,'level',n)
      const d=calculatePF(h)
      assert.ok([d.ac,d.hp,d.baseAttack,d.dc,...d.checks.map(x=>x.bonus)].every(Number.isFinite),job)
      assert.ok(d.c.features.every(([l,key])=>l<=n&&pfGuide.book.has('pf/'+key)))
      assert.ok(!d.magic||d.magic.rows.every(x=>spells[x.key]&&x.rank<=Math.ceil(n/2)))
      roundTrip(h)
    }
    for(const [tag,items] of c.paths)for(const [id] of items){
      editPF(h,'paths.'+tag,id)
      assert.equal(h.paths[tag],id)
      const d=calculatePF(h)
      assert.doesNotMatch(editor(h,d,{step:8}),/NaN|undefined/)
      roundTrip(h)
    }
  }
})
test('PF2e: every people, heritage and origin points to its actual entry',()=>{
  assert.equal(Object.keys(peoples).length,54)
  assert.equal(Object.values(peoples).reduce((n,p)=>n+Object.keys(p.heritages).length,0)+Object.keys(versatileHeritages).length,357)
  assert.equal(Object.keys(backgrounds).length,547)
  const h=createPF()
  for(const [key,p] of Object.entries(peoples)){
    editPF(h,'ancestry',key)
    assert.equal(pfGuide.book.get('pf/'+p.ref).name,p.name)
    for(const id of Object.keys(p.heritages)){
      editPF(h,'heritage',id)
      assert.equal(h.heritage,id)
      assert.ok(calculatePF(h).feat.name)
      roundTrip(h)
    }
  }
  for(const [key,b] of Object.entries(backgrounds)){
    editPF(h,'background',key)
    assert.equal(h.background,key)
    assert.equal(pfGuide.book.get('pf/'+(b.ref||'origin/'+key)).name,b.name)
    assert.doesNotMatch(editor(h,calculatePF(h),{step:8}),/NaN|undefined/)
    roundTrip(h)
  }
})
test('PF2e: partial boosts, proficiency gates, retroactive HP, runes and skill advancements',()=>{
  const h=make('fighter',5)
  assert.equal(calculatePF(h).mods[0],4)
  assert.equal(calculatePF(h).attackRank,3)
  editPF(h,'increases.3','Атлетика')
  editPF(h,'increases.5','Атлетика')
  assert.equal(h.increases[5],undefined)
  editPF(h,'level',10)
  assert.equal(calculatePF(h).mods[0],5)
  editPF(h,'level',20)
  editPF(h,'increases.7','Атлетика')
  editPF(h,'increases.15','Атлетика')
  editPF(h,'picks.generalFeat3','tough')
  editPF(h,'picks.generalFeat7','fleet')
  editPF(h,'potency',3)
  editPF(h,'striking',3)
  editPF(h,'defense',3)
  editPF(h,'resilient',3)
  const d=calculatePF(h)
  assert.equal(d.advanced.ranks.Атлетика,4)
  assert.deepEqual([d.hp,d.speed,d.baseAttack,d.ac,d.dmg],[328,30,37,44,14])
  assert.deepEqual(d.saves,[34,33,32])
  h.manual=20
  takeAction(h,'strike',n=>n)
  assert.equal(h.log[0].damage,92)
  roundTrip(h)
  editPF(h,'level',1)
  assert.deepEqual(h.picks,{})
  assert.deepEqual(h.increases,{})
  assert.equal(calculatePF(h).hp,20)
})
test('PF2e: dedication uses the level 2 class slot and locks unrelated paths',()=>{
  const h=make('fighter',10)
  const acrobat=options(h,'classFeat2').find(k=>abilities[k][0]==='Посвящение акробата')
  assert.ok(acrobat)
  editPF(h,'picks.classFeat2',acrobat)
  assert.ok(!calculatePF(h).classFeats.includes('vicious'))
  const later=options(h,'classFeat4')
  assert.ok(later.some(k=>abilities[k][2]==='Архетип'))
  assert.ok(!later.some(k=>abilities[k][2]==='Посвящение'))
  editPF(h,'picks.generalFeat3',acrobat)
  assert.equal(h.picks.generalFeat3,undefined)
  roundTrip(h)
})
test('PF2e: heightened spells and spontaneous slots use the right rank and refund only that slot',()=>{
  const h=make('wizard',19)
  assert.equal(h.magic.ranks.at(-1),10)
  const book=h.magic.bookRanks.indexOf(3),slot=h.magic.ranks.indexOf(5)
  if(!h.magic.book.includes('fireball'))assert.ok(selectSpell(h,'book',book,'fireball'))
  assert.ok(selectSpell(h,'prepared',slot,'fireball'))
  const d=calculatePF(h)
  assert.equal(d.magic.dc,42) // 10 + 19 levels + legendary 8 + Intelligence 5 (one partial boost).
  assert.ok(castPF(h,d.magic.rows.findIndex(x=>x.slot===slot),{},n=>n))
  assert.equal(h.log[0].amount,60)
  assert.equal(h.magic.spent[slot],'fireball')
  roundTrip(h)
  undoAction(h)
  assert.equal(h.magic.spent[slot],'')
  const bard=make('bard',7)
  const i=calculatePF(bard).magic.rows.findIndex(r=>r.source==='slot'&&r.rank===4)
  assert.ok(castPF(bard,i))
  assert.equal(bard.magic.spent.findIndex(Boolean),bard.magic.ranks.indexOf(4))
  roundTrip(bard)
  const cleric=make('cleric',15)
  assert.equal(calculatePF(cleric).magic.font,6)
  assert.deepEqual(calculatePF(make('magus',9)).magic.rows.filter(r=>r.source==='prepared').map(r=>r.rank),[1,1,2,2,3,3,4,4,5])
})
test('PF2e: inventory, untrusted imports, dictionary and encounter budgets',()=>{
  const h=createPF()
  assert.equal(Object.keys(inventory).length,6005)
  assert.ok(packPF(h,'gear/sword',1))
  assert.deepEqual([calculatePF(h).gold,calculatePF(h).bulk],[3,5])
  roundTrip(h)
  assert.ok(packPF(h,'gear/sword',-1))
  assert.equal(packPF(h,'__proto__',1),false)
  const dirty=readPF({...h,level:5,increases:{3:'__proto__'},picks:{generalFeat3:'constructor'},paths:{x:'evil'},bag:{bad:123},advances:{5:[99,0,0,'foo']}})
  assert.deepEqual([dirty.increases,dirty.picks,dirty.paths,dirty.bag],[{},{},{},{}])
  assert.equal(new Set(dirty.advances[5]).size,4)
  assert.ok(pfGuide.book.get('pf/fireball').hasText)
  const book=pfGuide.book,enemy=[...book.values()].find(e=>e.type===19&&e.level===3)
  const scene=readEncounter({level:3,players:4,rows:[{key:enemy.key,init:23,hp:3},{key:'',name:'Игрок',init:5,hp:40,max:40}]},book)
  nextCombatant(scene)
  assert.equal(scene.rows[0].max,enemy.fields.ПЗ)
  assert.equal(encounterPF(scene,book).xp,40)
  scene.players=5
  scene.level=1
  assert.deepEqual(encounterPF(scene,book).limits,[50,75,100,150,200])
  assert.equal(encounterPF(scene,book).xp,80)
  scene.level=10
  assert.equal(encounterPF(scene,book).unknown,1)
})
