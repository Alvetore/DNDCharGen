import test from 'node:test'
import assert from 'node:assert/strict'
import {createPF,editPF,calculatePF,readPF,castPF,undoAction,beginDay} from '../pf2.js'
import {classes,spells,armor} from '../pf2-play.js'
import {spellChoices,selectSpell} from '../pf2-magic.js'
import {adjustSheet} from '../pf2-sheet.js'
import {spellEditor,magicSheet,spellPicker} from '../pf2-magic-views.js'
import {pfGuide} from '../pf2-book.js'

function hero(job,level,path){
  const h=createPF()
  editPF(h,'profession',job)
  editPF(h,'level',level)
  if(path){
    const [tag,items]=classes[job].paths[0]
    editPF(h,'paths.'+tag,items.find(x=>x[2]===path)[0])
  }
  return h
}
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))
const magic=h=>calculatePF(h).magic
const feat=en=>pfGuide.byType[8].find(e=>e.en===en).key.slice(3)
const cast=(h,filter)=>castPF(h,magic(h).rows.findIndex(filter),{},n=>n)
const count=(slots,r)=>slots.filter(v=>v===r).length

// Archives of Nethys, Spells per Day. One column per character level,
// one digit per spell rank in each column. Class feats are not included.
test('all twelve base spell tables match levels 1–20 including separate apparition slots',()=>{
  const two='1 2 21 22 221 222 2221 2222 22221 22222 222221 222222 2222221 2222222 22222221 22222222 222222221 222222222'
  const tables=[
    [['bard','cleric','druid','witch','wizard'],'2 3 32 33 332 333 3332 3333 33332 33333 333332 333333 3333332 3333333 33333332 33333333 333333332 333333333 3333333331 3333333331'],
    [['oracle','sorcerer'],'3 4 43 44 443 444 4443 4444 44443 44444 444443 444444 4444443 4444444 44444443 44444444 444444443 444444444 4444444441 4444444441'],
    [['psychic','necromancer'],two+' 2222222221 2222222221'],
    [['animist','magus','summoner'],two+' 222222222 222222222']
  ]
  const spirits='1 1 11 11 111 111 1111 1111 11111 22211 222211 222211 2222211 2222211 22222211 22222211 222222211 222222211 2222222211 2222222211'.split(' ')
  const expand=s=>[...s].flatMap((n,i)=>Array(Number(n)).fill(i+1))
  for(const [jobs,table] of tables)for(const job of jobs){
    const h=hero(job,1)
    for(const [i,column] of table.split(' ').entries()){
      editPF(h,'level',i+1)
      assert.deepEqual(h.magic.ranks,expand(column),job+' '+(i+1))
      if(job==='animist')assert.deepEqual(h.magic.spiritRanks,expand(spirits[i]))
    }
  }
})

test('Impossible Magic keeps all nine ranks and separates free book choices from studious spells',()=>{
  for(const job of ['magus','summoner']){
    const h=hero(job,1)
    for(let n=1;n<=20;n++){
      editPF(h,'level',n)
      const m=h.magic
      assert.deepEqual(m.ranks,Array.from({length:Math.min(18,n)},(_,i)=>1+Math.floor(i/2)))
      if(job==='summoner'){
        assert.deepEqual(m.bookRanks,m.ranks)
        assert.equal(m.book.length,m.ranks.length)
        assert.equal(Object.keys(magic(h).choices).length,n<3?0:m.ranks.at(-1))
      }else{
        assert.equal(m.known.length,8)
        assert.equal(m.cantrips.length,n>=2&&h.secondFeat==='expanded'?7:5)
        assert.equal(m.book.length,5+2*(n-1))
        assert.equal(new Set(m.book).size,m.book.length)
        assert.equal(m.prepared.length,m.ranks.length)
        assert.equal(magic(h).extra.studious.length,[7,11,13].filter(k=>k<=n).length*2)
      }
      assert.deepEqual(reload(h).magic,m)
    }
  }
  for(const [,,path] of classes.magus.paths[0][1]){
    const h=hero('magus',13,path),m=h.magic
    const keys=magic(h).extra.studious
    assert.equal(new Set(keys).size,6,path)
    assert.ok(keys.includes('haste'))
    for(const k of keys){
      const rank=spells[k].rank
      assert.ok(!m.book.includes(k))
      assert.ok(!spellChoices(h,'prepared',m.ranks.indexOf(rank-1)).includes(k))
      assert.ok(selectSpell(h,'prepared',m.ranks.indexOf(rank),k))
      assert.deepEqual(reload(h).magic,h.magic)
    }
  }
})

test('old summoner transfers a heightened third pick, occupied slot and undo, without mutating the source',()=>{
  const h=hero('summoner',8)
  const book=['db/F9mA2Bg27QKniIdv','db/IFuEzfmmWyNwVbhY','db/bH9cH9aDByY91l1d','db/XyVGPPhXO6ThXqAN','db/ykyKclKTCMp2SFXa']
  delete h.magic.rankedSignatures
  Object.assign(h.magic,{book,bookRanks:[3,3,3,4,4],ranks:[3,3,4,4],spent:['',book[0],book[2],''],heighten:{2:4}})
  h.log=[{id:'cast',key:book[2],cost:2,slot:2,rank:4}]
  const source=structuredClone(h)
  const saved=readPF(h)
  assert.deepEqual(h,source)
  assert.deepEqual(saved.magic.signature,{3:book[2]})
  assert.deepEqual(saved.magic.heighten,{3:4})
  assert.ok(book.every(k=>saved.magic.book.includes(k)||saved.magic.archive.includes(k)))
  assert.deepEqual(saved.magic.archive,[book[1]])
  assert.equal(saved.log[0].slot,6)
  assert.equal(saved.magic.spent[6],book[2])
  assert.deepEqual(reload(saved),saved)
  undoAction(saved)
  assert.equal(saved.magic.spent[6],'')
  assert.equal(saved.magic.spent[5],book[0])
  editPF(saved,'level',9)
  assert.equal(saved.magic.spent[5],book[0])
  beginDay(saved)
  assert.ok(!saved.magic.spent.some(Boolean))
  for(const slot of [-1,0,1.5,'2',999]){
    h.log[0].slot=slot
    assert.equal(reload(h).log.length,0)
  }
})

test('pre-2.69 magus retains prepared choices, cantrips and the right spent copy',()=>{
  const h=hero('magus',8)
  const spells1=spellChoices(h,'book',0).filter(k=>!h.magic.book.includes(k))
  const extra=spellChoices(h,'known',0).filter(k=>!h.magic.known.includes(k)).slice(0,2)
  h.magic.known.push(...extra)
  h.magic.cantrips[4]=extra[1]
  h.magic.book.splice(7,0,spells1[0])
  h.magic.bookRanks.splice(7,0,1)
  Object.assign(h.magic,{ranks:[3,3,4,4],prepared:['barrage',spells1[0],'fireball','fireball'],spent:['',spells1[0],'','']})
  const copy=reload(h)
  assert.equal(copy.magic.prepared[5],spells1[0])
  assert.equal(copy.magic.spent[5],spells1[0])
  assert.deepEqual(copy.magic.cantrips,h.magic.cantrips)
  const retained=[...copy.magic.known,...copy.magic.book,...copy.magic.archive,...magic(copy).extra.studious]
  assert.ok([...h.magic.known,...h.magic.book].every(k=>retained.includes(k)))
  assert.deepEqual(reload(copy),copy)
})

test('nineteenth-level grants and ten capstones change slots independently of repertoire and apparitions',()=>{
  const feats={animist:'True Channel Spell',bard:'Perfect Encore',cleric:'Maker of Miracles',
    druid:"Hierophant's Power",necromancer:'Mortem Ultimatum',oracle:'Oracular Providence',
    psychic:'Mind Over Matter',sorcerer:'Bloodline Perfection',witch:"Patron's Truth",wizard:"Archwizard's Might"}
  for(const [job,en] of Object.entries(feats)){
    const h=hero(job,18),base=Number(job!=='animist')
    assert.equal(count(h.magic.ranks,10),0)
    editPF(h,'level',19)
    assert.equal(count(h.magic.ranks,10),base,job)
    editPF(h,'level',20)
    const book=h.magic.book.slice()
    assert.equal(count(h.magic.ranks,10),base,job)
    editPF(h,'picks.classFeat20',feat(en))
    assert.equal(count(h.magic.ranks,10),base+1,job)
    assert.deepEqual(h.magic.book,book)
    if(job==='animist'){
      assert.equal(count(h.magic.spiritRanks,10),1)
      assert.ok(cast(h,r=>r.source==='apparition'&&r.rank===10&&r.spirit>=0))
      assert.ok(!h.magic.spent.some(Boolean))
      assert.ok(h.magic.spiritSpent.at(-1))
      undoAction(h)
    }
    if(!h.magic.prepared.length){
      assert.equal(count(h.magic.bookRanks,10),2)
      assert.ok(spellChoices(h,'book',book.length-1).every(k=>spells[k].rank===10&&!spells[k].rare))
      editPF(h,'signature.1',book[0])
      editPF(h,'heighten.1',10)
      assert.equal(h.magic.heighten[1],undefined)
    }
    assert.deepEqual(reload(h),h)
    editPF(h,'picks.classFeat20','')
    assert.equal(count(h.magic.ranks,10),base)
  }
})

test('a wizard cannot use a bond to repeat a tenth-rank slot or import an invented repeat',()=>{
  const h=hero('wizard',20),slot=h.magic.ranks.indexOf(10)
  const key=h.magic.book[0]
  assert.ok(selectSpell(h,'prepared',slot,key))
  assert.ok(cast(h,r=>r.slot===slot))
  assert.equal(magic(h).rows.some(r=>r.source==='bond'),false)
  h.magic.bondUsed=true
  for(const rank of [1,9,10]){
    h.log=[{id:'cast',key,bond:true,slot:-1,rank,cost:2}]
    assert.deepEqual(reload(h).log,[])
  }
})

test('Battle Creed progression, prepared auras, class DC, undo and daily preparation',()=>{
  const h=hero('cleric',1,'Battle Creed')
  for(let n=1;n<=20;n++){
    editPF(h,'level',n)
    const high=Math.min(9,Math.ceil(n/2))
    assert.deepEqual(h.magic.ranks,n<5?[1,1,2,2].slice(0,n):[high-1,high-1,high,high])
    assert.equal(magic(h).font,null)
    assert.equal(h.magic.auras.length,n<5?4:n<15?5:6)
    assert.equal(calculatePF(h).c.ranks.medium,n<13?1:n<19?2:3)
    assert.equal(calculatePF(h).c.ranks.unarmored,n<13?1:n<19?2:3)
    assert.ok(!magic(h).rows.some(r=>r.source==='font'))
  }
  assert.deepEqual(spellChoices(h,'auras',1),['bless','spell1447'])
  assert.ok(!selectSpell(h,'auras',1,'heal'))
  assert.ok(selectSpell(h,'auras',1,'spell1447'))
  assert.match(spellPicker(h,'auras.1'),/Боевой источник · 9 ранг/)
  assert.match(spellEditor(h,calculatePF(h)),/Боевой источник · 6/)
  const i=magic(h).rows.findIndex(r=>r.aura===1)
  assert.ok(castPF(h,i))
  assert.equal(h.log[0].rank,9)
  assert.equal(h.magic.auraSpent[1],'spell1447')
  assert.ok(!h.magic.spent.some(Boolean))
  assert.ok(!selectSpell(h,'auras',1,'bless'))
  assert.ok(!adjustSheet(h,calculatePF(h),i+':1'))
  assert.deepEqual(reload(h),h)
  undoAction(h)
  assert.ok(adjustSheet(h,calculatePF(h),i+':-1'))
  assert.match(magicSheet(h,calculatePF(h),false),new RegExp('СЛ класса '+calculatePF(h).classDC))
  beginDay(h)
  assert.ok(!h.magic.auraSpent.some(Boolean))
  assert.equal(h.magic.auras[1],'spell1447')
  assert.deepEqual(reload(h),h)
})

test('greater and advanced spells come from the selected bloodline or mystery, not just level',()=>{
  for(const [job,first,last,n] of [['oracle','Advanced Revelation','Greater Revelation',12],['sorcerer','Advanced Bloodline','Greater Bloodline',10]]){
    for(const [,,path] of classes[job].paths[0][1]){
      const h=hero(job,20,path)
      assert.equal(magic(h).focusMax,1)
      editPF(h,'picks.classFeat6',feat(first))
      assert.equal(magic(h).focusMax,2,path)
      editPF(h,'picks.classFeat'+n,feat(last))
      const focus=magic(h).rows.filter(r=>r.source==='focus')
      assert.deepEqual(focus.map(r=>spells[r.key].rank),[1,3,n/2],path)
      assert.equal(magic(h).focusMax,3)
      assert.deepEqual(reload(h),h)
    }
  }
})

test('conditional expertise and armor mastery apply only to the classes in the rule',()=>{
  for(const job of ['champion','exemplar','guardian','investigator','magus','runesmith','swashbuckler','thaumaturge']){
    const h=hero(job,4)
    for(const [level,rank] of [[4,1],[5,2],[12,2],[13,3]]){
      editPF(h,'level',level)
      const d=calculatePF(h)
      assert.equal(d.c.ranks.martial,rank,job)
      assert.equal(d.attackRank,rank,job)
    }
  }
  for(const job of ['druid','kineticist','oracle','sorcerer','psychic'])assert.ok(calculatePF(hero(job,13)).c.ranks.martial<2,job)
  const heavy=Object.keys(armor).find(k=>armor[k].category==='heavy')
  for(const [job,level] of [['champion',13],['commander',17],['fighter',17]]){
    const h=hero(job,level-1)
    editPF(h,'armor',heavy)
    const before=calculatePF(h)
    assert.equal(before.c.ranks.heavy,2)
    editPF(h,'level',level)
    const after=calculatePF(h)
    assert.equal(after.c.ranks.heavy,3)
    assert.equal(after.ac,before.ac+3)
  }
  assert.equal(calculatePF(hero('barbarian',20)).c.ranks.heavy,0)
})
