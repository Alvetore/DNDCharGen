import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {createPF,readPF,calculatePF,editPF,castPF,undoAction} from '../pf2.js'
import {classInfo,classes,spells} from '../pf2-play.js'
import {advancement} from '../pf2-advance.js'
import {benediction} from '../pf2-innate.js'
import {elementalist,expandedElements,flexibleCaster,wellspring,philosophies} from '../pf2-magic-conditions.js'
import {universalElements,spellTraits,elementalFocus,inflexibleFeats} from '../pf2-tables.js'
import {collectionSlot,schoolSlot,spellChoices,selectSpell,magicDay} from '../pf2-magic.js'
import {spellEditor,spellPicker} from '../pf2-magic-views.js'
import {sheet} from '../pf2-views.js'
import {adjustSheet} from '../pf2-sheet.js'

const ids=new Map([...pfGuide.book.values()].filter(e=>e.en).map(e=>[e.en,e.key.slice(3)]))
const id=name=>{assert.ok(ids.has(name),name);return ids.get(name)}
const make=(profession,level,classArchetype,options={})=>readPF({...createPF(),profession,level,classArchetype,...options})
const load=h=>readPF(JSON.parse(JSON.stringify(h)))
const rows=h=>calculatePF(h).magic.rows
const at=(h,filter)=>{const index=rows(h).findIndex(filter);assert.ok(index>=0);return index}
const adjust=(h,filter,delta)=>adjustSheet(h,calculatePF(h),at(h,filter)+':'+delta)
const level=(h,n)=>editPF(h,'level',n)
const variant=(h,k)=>editPF(h,'classArchetype',k)
const paper=h=>sheet(h,calculatePF(h),true)
const path=(job,name)=>{
  const [tag,list]=classes[job].paths[0]
  return {[tag]:list.find(x=>x[2]===name)[0]}
}
const reason=(h,slot,k)=>{
  const d=calculatePF(h)
  return advancement(h,d.c,d.learned,d.folk,slot,true).find(x=>x.k===k)?.reason
}
const prepared=['wizard','cleric','druid','witch','animist','necromancer']
const spontaneous=['sorcerer','bard','oracle','psychic','summoner','animist']
const elemental=['wizard','druid','magus','summoner','sorcerer','witch']
const elementOptions=job=>({paths:job==='sorcerer'?path(job,'Bloodline: Elemental'):job==='witch'?path(job,'Mosquito Witch'):{}})

test('three class archetypes across 360 builds, levels 1–20, with independent pools and printable spells',()=>{
  let total=0
  for(const [jobs,k] of [[prepared,flexibleCaster],[spontaneous,wellspring],[elemental,elementalist]]){
    for(const job of jobs)for(let n=1;n<=20;n++){
      const opts=k===elementalist?elementOptions(job):{}
      const base=make(job,n,'',opts).magic,h=make(job,n,k,opts),m=h.magic
      const why=job+' '+n+' '+k
      assert.equal(h.classArchetype,k,why)
      assert.equal(h.picks.classFeat2,n>=2?k:undefined,why)
      assert.equal(m.book.length,m.bookRanks.length,why)
      assert.equal(m.spent.length,m.ranks.length,why)
      const byRank=(a,r)=>a.filter(rank=>rank===r).length
      for(let r=1;r<=10;r++){
        const expected=byRank(base.ranks,r)
        assert.equal(byRank(m.ranks,r),k===flexibleCaster?Math.min(expected,2):
          k===wellspring&&job!=='animist'?Math.max(0,expected-1):expected,why)
        if(job==='animist')assert.equal(byRank(m.spiritRanks,r),Math.max(0,byRank(base.spiritRanks,r)-Number(k===wellspring)),why)
      }
      if(k===flexibleCaster){
        const list=m.prepared.filter((_,i)=>collectionSlot(m,i))
        assert.ok(list.some(key=>spells[key].rank===1),why)
        assert.equal(new Set(list).size,m.ranks.filter(r=>r<10).length,why)
        assert.equal(m.cantrips.length,base.cantrips.length-Number(n===1)-Number(n<=3),why)
        assert.ok(rows(h).every(row=>!row.collection||row.levels.every(r=>r<10&&r>=spells[row.key].rank)))
      }
      if(k===wellspring){
        assert.deepEqual(m.book,base.book,why)
        assert.deepEqual(m.bookRanks,base.bookRanks,why)
        assert.equal(m.cantrips.length,({animist:2,psychic:2,sorcerer:3}[job]??4),why)
        if(job==='animist')assert.ok(m.omitted&&!rows(h).some(x=>x.source==='apparition'&&x.key===m.omitted))
      }
      if(k===elementalist)assert.equal(classInfo(h).magic,classInfo(make(job,n,'',opts)).magic)
      assert.deepEqual(load(h),h,why)
      assert.doesNotMatch(spellEditor(h,calculatePF(h))+paper(h),/NaN|undefined|\[object Object\]/,why)
      total++
    }
  }
  assert.equal(total,360)
})

test('flexible spells share rank slots, school and tenth are separate, arcane bond and undo follow the spell',()=>{
  const h=make('wizard',20,flexibleCaster,{paths:path('wizard','School of Battle Magic')})
  const m=h.magic
  assert.equal(m.ranks.length,28)
  assert.equal(m.cantrips.length,6)
  assert.equal(rows(h).filter(r=>r.collection).length,18)
  assert.equal(rows(h).filter(r=>r.source==='prepared').length,10)
  const key=m.prepared[0],match=row=>row.collection&&row.key===key
  editPF(h,'flexHeight.'+key,3)
  assert.equal(rows(h).find(match).rank,3)
  assert.ok(castPF(h,at(h,match),{cost:1}))
  const copy=load(h)
  assert.deepEqual(copy.log,h.log)
  assert.ok(rows(copy).some(r=>r.source==='bond'&&r.key===key&&r.rank===3))
  undoAction(copy)
  assert.equal(copy.magic.spent.filter(Boolean).length,0)
  assert.ok(adjust(h,match,-1))
  assert.equal(adjust(h,match,-1),false)
  const school=r=>r.source==='prepared'&&r.rank===3
  assert.ok(adjust(h,school,-1))
  assert.ok(adjust(h,match,1))
  assert.ok(rows(h).find(school).exhausted)
  assert.ok(schoolSlot(h.magic,'prepared',8))
  assert.deepEqual(spellChoices(h,'prepared',8),[])
  assert.match(paper(h),/Набор на день/)
  assert.match(spellPicker(h,'prepared.0'),/минимум одно/)
  editPF(h,'flexHeight.'+key,10)
  assert.equal(rows(h).find(match).rank,1)
  magicDay(h)
  assert.ok(h.magic.spent.every(k=>!k))
})

test('flexible collections may concentrate on one rank but always retain a first rank spell and leave font alone',()=>{
  const h=make('cleric',6,flexibleCaster)
  const n=calculatePF(h).magic.font
  for(let i=1;i<6;i++){
    const k=spellChoices(h,'prepared',i).find(k=>spells[k].rank===3)
    assert.ok(selectSpell(h,'prepared',i,k))
  }
  assert.deepEqual(h.magic.prepared.map(k=>spells[k].rank),[1,3,3,3,3,3])
  assert.ok(spellChoices(h,'prepared',0).every(k=>spells[k].rank===1))
  assert.equal(selectSpell(h,'prepared',1,h.magic.prepared[2]),false)
  assert.ok(adjust(h,r=>r.collection&&r.rank===3,-1))
  assert.equal(calculatePF(h).magic.font,n)
  assert.deepEqual(load(h),h)
  const w=make('wizard',20,flexibleCaster)
  assert.equal(inflexibleFeats.length,9)
  assert.match(reason(w,'classFeat20',id('Spell Combination')),/гибкой подготовкой/)
})

test('switching casting modes keeps spent copies, earlier school choices, high-rank spells and new-day reset',()=>{
  let h=make('wizard',6,'',{paths:path('wizard','School of Battle Magic')})
  const old=structuredClone(h.magic)
  for(const i of [2,3,8])h.magic.spent[i]=h.magic.prepared[i]
  variant(h,flexibleCaster)
  assert.equal(h.magic.spent[2],old.prepared[3])
  assert.equal(h.magic.restingSlots['1-2'],old.prepared[2])
  const high=spellChoices(h,'prepared',1).find(k=>spells[k].rank===3)
  assert.ok(selectSpell(h,'prepared',1,high))
  const previous=h.magic.prepared.slice()
  level(h,1)
  h=load(h)
  level(h,6)
  assert.ok(h.magic.prepared.includes(high))
  assert.equal(h.magic.spent[6],old.prepared[8])
  variant(h,'')
  assert.deepEqual(h.magic.prepared,old.prepared)
  assert.equal(h.magic.spent[2],old.prepared[2])
  assert.equal(h.magic.spent[3],old.prepared[3])
  variant(h,flexibleCaster)
  assert.ok(h.magic.prepared.includes(previous[1]))
  level(h,1)
  magicDay(h)
  level(h,6)
  variant(h,'')
  assert.ok(h.magic.spent.every(k=>!k))
})

test('wellspring caster can have spells known but no slot. Reload, retrain and new day keep balances honest',()=>{
  let h=make('psychic',1,wellspring)
  assert.deepEqual(h.magic.ranks,[])
  assert.ok(rows(h).some(r=>r.source==='slot'&&r.exhausted))
  h=make('bard',6,'')
  const book=h.magic.book.slice()
  h.magic.spent[2]=book[0]
  h.magic.spent[6]=book[6]
  variant(h,wellspring)
  assert.equal(h.magic.spent[4],book[6])
  h=load(h)
  level(h,1)
  level(h,6)
  variant(h,'')
  assert.deepEqual(h.magic.book,book)
  assert.equal(h.magic.spent[2],book[0])
  variant(h,wellspring)
  magicDay(h)
  variant(h,'')
  assert.ok(h.magic.spent.every(k=>!k))
})

test('elemental lists include Universal spells, reject mixed traits and switch focus and daily attunement',()=>{
  assert.equal(new Set(universalElements).size,46)
  const h=make('druid',1,elementalist,{paths:path('druid','Storm Order')})
  assert.equal(h.study.classFeat2_philosophy,'cycle')
  editPF(h,'study.classFeat2_philosophy','sea')
  editPF(h,'substitute.'+id('Updraft'),1)
  assert.ok(rows(h).some(x=>x.key===id('Updraft')))
  level(h,20)
  assert.equal(h.study.classFeat2_philosophy,'sea')
  for(const [philosophy,allowed] of Object.entries(philosophies)){
    editPF(h,'study.classFeat2_philosophy',philosophy)
    const keys=new Set(calculatePF(h).magic.extra.elementalList.flat())
    for(const [k,s] of Object.entries(spells)){
      const elements=(spellTraits[k]||[]).filter(t=>Object.hasOwn(elementalFocus,t))
      const expected=!s.owner&&(universalElements.includes(k)||!!elements.length&&elements.every(t=>allowed.includes(t)))
      assert.equal(keys.has(k),expected,s.name)
    }
    assert.equal(keys.has(id('Cataclysm')),philosophy==='sea')
    assert.ok(keys.has('detect')&&!keys.has('barrage'))
  }
  editPF(h,'attuned','air')
  assert.match(paper(h),/Сопротивление 10 только/)
  editPF(h,'study.classFeat2_philosophy','cycle')
  assert.equal(h.magic.attuned,undefined)
  assert.ok(!rows(h).some(x=>x.key===id('Updraft')))
  editPF(h,'picks.classFeat6',expandedElements)
  assert.ok(calculatePF(h).magic.extra.elements.includes('air'))
  editPF(h,'attuned','air')
  assert.equal(load(h).magic.attuned,'air')
  level(h,5)
  assert.equal(h.magic.attuned,undefined)
  level(h,6)
  assert.ok(calculatePF(h).magic.extra.elements.includes('air'))
  editPF(h,'attuned','earth')
  magicDay(h)
  assert.equal(h.magic.attuned,undefined)
})

test('each elemental school grants only its focus and permits lower spells where a rank is missing',()=>{
  for(const [element,[first]] of Object.entries(elementalFocus)){
    const h=make('wizard',20,elementalist,{study:{classFeature1_element:element,classFeat2_philosophy:element==='air'?'sea':'cycle'}})
    assert.equal(h.classFeat,'')
    assert.ok(rows(h).some(r=>r.source==='focus'&&r.key===first))
    assert.equal(h.magic.book.length,h.magic.bookRanks.length)
    for(const row of rows(h).filter(r=>r.source==='prepared'&&schoolSlot(h.magic,'prepared',r.slot))){
      assert.ok(spellTraits[row.key]?.includes(element))
      assert.ok(spellChoices(h,'prepared',row.slot).includes(row.key))
    }
    assert.deepEqual(load(h),h)
    variant(h,'')
    assert.ok(!h.magic.school&&h.classFeat)
  }
})

test('expanded philosophy, optional bloodline focus and saved choices follow the hero',()=>{
  let h=make('sorcerer',8,elementalist,{...elementOptions('sorcerer'),study:{classFeat2_philosophy:'sea'}})
  editPF(h,'picks.classFeat6',expandedElements)
  editPF(h,'study.classFeat6_element','all')
  assert.equal(calculatePF(h).magic.extra.elements.length,6)
  editPF(h,'substitute.'+id('Updraft'),1)
  assert.ok(rows(h).some(x=>x.key===id('Updraft')))
  level(h,4)
  assert.equal(calculatePF(h).magic.extra.elements.length,4)
  h=load(h)
  level(h,8)
  assert.equal(calculatePF(h).magic.extra.elements.length,6)
  editPF(h,'variant',2)
  assert.ok(!rows(h).some(x=>x.key===id('Updraft')))
  editPF(h,'substitute.'+id('Wildfire'),1)
  assert.ok(rows(h).some(x=>x.key===id('Wildfire')))
  variant(h,'')
  assert.ok(rows(h).some(x=>x.key===id('Elemental Toss')))
})

const knight=id('Knight Vigilant Dedication')
function blessed(grantor='other',profession='fighter'){
  return make(profession,20,'',{memberships:{knight:6},trained:['Религия'],legacyAlignment:'good',
    qualifications:{grantor,benediction:12},picks:{classFeat6:knight,classFeat12:benediction,classFeat14:benediction,classFeat18:benediction}})
}
test('benediction has five shared spells and only the spells of the chosen grantor. Choices are final',()=>{
  const common=['Unfettered Movement','Cleanse Affliction','Resist Energy','Spell Immunity','Status']
  for(const [god,extras] of Object.entries({other:[],Gendowyn:['Oaken Resilience'],Iomedae:['Fire Shield'],Irori:['Mountain Resilience'],
    Kazutal:['Mystic Armor','Mountain Resilience'],Milani:['Fire Shield','Mystic Armor'],Ragathiel:['Fire Shield'],Sarenrae:['Wall of Fire']})){
    const donor=god==='other'?god:id(god)
    const h=blessed(donor)
    assert.deepEqual(spellChoices(h,'gifts',0),[...common,...extras].map(id))
    const key=id(extras[0]||common[0])
    assert.ok(selectSpell(h,'gifts',0,key))
    assert.equal(selectSpell(h,'gifts',1,key),false)
    assert.deepEqual(spellChoices(h,'gifts',0),[])
    editPF(h,'qualification.grantor',god==='other'?id('Irori'):'other')
    assert.equal(h.qualifications.grantor,donor)
    assert.ok(paper(h).includes(spells[key].name))
    assert.deepEqual(load(h),h)
  }
})
test('repeat blessings require 14/18, retain individual daily uses and restore training after level loss',()=>{
  let h=blessed(id('Iomedae'))
  assert.match(reason(h,'classFeat16',benediction),/18/)
  assert.match(reason(h,'classFeat20',benediction),/три благословения/)
  const spells=['Fire Shield','Status','Resist Energy'].map(id)
  spells.forEach((k,i)=>assert.ok(selectSpell(h,'gifts',i,k)))
  const use=r=>r.key===spells[1]&&r.innate
  assert.ok(adjust(h,use,-1))
  assert.equal(adjust(h,use,-1),false)
  for(const [n,count,rank] of [[20,3,7],[17,2,6],[14,2,5],[12,1,4],[11,0,0],[5,0,0],[18,3,7]]){
    level(h,n)
    h=load(h)
    const gifts=h.magic?.gifts||[]
    assert.equal(calculatePF(h).c.ranks.spellcasting,Math.min(2,count))
    assert.deepEqual(gifts.map(g=>g.key),spells.slice(0,count))
    assert.deepEqual(gifts.map(g=>g.used),[0,1,0].slice(0,count))
    assert.ok(gifts.every(g=>g.rank===rank&&g.uses===1&&g.tradition==='divine'))
  }
  editPF(h,'picks.classFeat14','')
  assert.deepEqual(h.magic.gifts.map(g=>g.key),[spells[0],spells[2]])
  assert.ok(h.magic.gifts.every(g=>g.rank===6))
  editPF(h,'picks.classFeat14',benediction)
  assert.equal(h.magic.gifts[1].used,1)
  level(h,11)
  magicDay(h)
  level(h,18)
  assert.equal(h.magic.gifts[1].used,0)
  editPF(h,'qualification.benediction','')
  assert.ok(!h.magic)
  assert.equal(calculatePF(h).c.ranks.spellcasting,0)
  editPF(h,'qualification.benediction',12)
  assert.deepEqual(h.magic.gifts.map(g=>g.key),spells)
  assert.equal(calculatePF(blessed('other','cleric')).c.ranks.spellcasting,4)
})
test('a disputed or unconfirmed blessing grants nothing and forged duplicate spells never create uses',()=>{
  const h=blessed()
  const gifts=h.magic.gifts
  for(const g of gifts)Object.assign(g,{key:id('Status'),rank:10,used:88,uses:99})
  gifts[2].key=id('Fire Shield')
  assert.deepEqual(load(h).magic.gifts.map(g=>[g.key,g.used,g.rank]),[[id('Status'),1,7],['',0,7],['',0,7]])
  delete h.qualifications.benediction
  assert.equal(load(h).magic,null)
})

test('a removed innate source has no active benefit and cannot refresh a daily or weekly use',()=>{
  let h=make('fighter',5,'',{ancestry:'nagaji',ancestryFeat:'feat3984',picks:{ancestryFeat5:'feat3988'}})
  assert.ok(selectSpell(h,'gifts',1,'heal'))
  assert.ok(adjust(h,r=>r.key==='heal',-1))
  editPF(h,'picks.ancestryFeat5','')
  assert.ok(!rows(h).some(r=>r.key==='heal'))
  h=load(h)
  editPF(h,'picks.ancestryFeat5','feat3988')
  assert.ok(rows(h).some(r=>r.key==='heal'&&r.exhausted))
  level(h,4)
  magicDay(h)
  assert.equal(h.deferredGifts,undefined)
  const origin='db/5lcDlcXKD8eji6n3'
  h=make('fighter',9,'',{background:origin})
  assert.ok(adjust(h,r=>r.innate,-1))
  editPF(h,'background','warrior')
  magicDay(h)
  h=load(h)
  editPF(h,'background',origin)
  assert.equal(h.magic.gifts[0].used,1)
})
