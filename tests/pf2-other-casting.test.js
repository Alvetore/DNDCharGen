import test from 'node:test'
import assert from 'node:assert/strict'
import {createPF,readPF,calculatePF,editPF,castPF,undoAction,beginDay,moveArchetypes} from '../pf2.js'
import {otherCasting,deities} from '../pf2-tables.js'
import {pfGuide} from '../pf2-book.js'
import {abilities,spells,traditions,traditionKeys,traditionSkills} from '../pf2-play.js'
import {selectSpell,spellChoices} from '../pf2-magic.js'
import {spellPicker,spellEditor,magicSheet} from '../pf2-magic-views.js'
import {sheet} from '../pf2-views.js'
import {adjustSheet} from '../pf2-sheet.js'
import {limitInvested} from '../pf2-wear.js'
import {advancement} from '../pf2-advance.js'

const reload=h=>readPF(JSON.parse(JSON.stringify(h)))
function build(job,level=20,profession='fighter'){
  const [id,rule]=Object.entries(otherCasting).find(([,v])=>v.job===job)
  assert.ok(pfGuide.book.has('pf/'+id))
  const h=readPF({...createPF(),level,folk:[3,5],free:[0,3,4,5],origin:[0,4],
    trained:['Религия','Природа','Дипломатия','Общество'],...(job==='prophet'?{background:'merchant'}:{})})
  if(profession!=='fighter')editPF(h,'profession',profession)
  if(job==='mantis')editPF(h,'deity',Object.keys(deities).find(k=>deities[k].en==='Achaekek'))
  editPF(h,'picks.classFeat2',id)
  assert.equal(h.picks.classFeat2,id)
  if(job==='hedge')editPF(h,'study.classFeat2_tradition','divine')
  if(job==='captivator')editPF(h,'study.classFeat2_0','Дипломатия')
  for(const n of [3,7,15])if(n<=level)editPF(h,'increases.'+n,job==='prophet'?'Общество':'Религия')
  for(const key of [rule.basic,rule.breadth,rule.expert,rule.master]){
    const n=abilities[key]?.[1]
    if(n<=level){
      editPF(h,'picks.classFeat'+n,key)
      assert.equal(h.picks['classFeat'+n],key,abilities[key][0])
    }
  }
  return h
}

test('six independent archetypes grant only their own ranks, stats and daily resources across levels 2–20',()=>{
  const stats={captivator:5,hedge:3,pactbreaker:3,prophet:5,rivethun:4,mantis:5}
  for(const [job,stat] of Object.entries(stats))for(let level=2;level<=20;level++){
    const h=build(job,level)
    if(job==='mantis'&&level<4){assert.equal(h.magic,null);continue}
    const m=h.magic.archetypes[job],d=calculatePF(h)
    const innate=job==='captivator'
    const top=(innate?[4,6,8,10,12,14,16,18,20]:[4,6,8,12,14,16,18,20]).filter(n=>level>=n).length
    const ranks=Array.from({length:top},(_,i)=>i+1).flatMap(n=>['prophet','captivator'].includes(job)&&n<=top-2?[n,n]:[n])
    assert.deepEqual(m.ranks,ranks,job+' '+level)
    assert.equal(m.proficiency,top>=7?3:top>=4?2:1)
    assert.equal(m.attribute,stat)
    assert.equal(d.magic.sources[job].dc,10+level+2*m.proficiency+d.mods[stat])
    assert.equal(m.signatureCount,['prophet','rivethun'].includes(job)&&level>=6?m.proficiency:0)
    assert.ok(d.magic.rows.every(r=>r.archetype===job&&r.rank>=spells[r.key].rank))
    assert.deepEqual(reload(h),h)
    if(level===20){
      const html=spellEditor(h,d)+sheet(h,d)+sheet(h,d,true)
      assert.ok(html.includes(otherCasting[m.id].name))
      assert.doesNotMatch(html,/NaN|undefined|\[object Object\]/)
    }
  }
})

test('captivator selects one skill and only occult mental or illusion spells, with daily uses per spell',()=>{
  const h=build('captivator')
  assert.equal(calculatePF(h).advanced.ranks.Дипломатия,2)
  assert.ok(!calculatePF(h).advanced.ranks.Обман)
  editPF(h,'study.classFeat2_0','Обман')
  assert.equal(calculatePF(h).advanced.ranks.Обман,1)
  assert.equal(calculatePF(h).advanced.ranks.Дипломатия,1)
  assert.ok(selectSpell(h,'captivator:known',0,'spell1528')||h.magic.archetypes.captivator.known.includes('spell1528'))
  assert.ok(!selectSpell(h,'captivator:known',0,'shield'))
  assert.ok(!selectSpell(h,'captivator:book',0,'barrage'))
  assert.ok(selectSpell(h,'captivator:book',0,'fright'))
  assert.ok(spellChoices(h,'captivator:book',8).every(k=>spells[k].rank===9))
  assert.match(magicSheet(h,calculatePF(h),false),/Врождённые заклинания/)
  const idx=calculatePF(h).magic.rows.findIndex(r=>r.key==='fright')
  assert.ok(castPF(h,idx))
  assert.deepEqual(spellChoices(h,'captivator:book',0),[])
  const saved=reload(h)
  assert.deepEqual(saved,h)
  assert.ok(adjustSheet(saved,calculatePF(saved),idx+':-1'))
  assert.ok(calculatePF(saved).magic.rows[idx].exhausted)
  assert.ok(!adjustSheet(saved,calculatePF(saved),idx+':-1'))
  undoAction(saved)
  assert.deepEqual(saved.magic.archetypes.captivator.spent.slice(0,2),['','fright'])
  beginDay(saved)
  assert.ok(!saved.magic.archetypes.captivator.spent.some(Boolean))
  assert.ok(spellChoices(saved,'captivator:book',0).length)
  saved.magic.archetypes.captivator.book[0]='barrage'
  saved.magic.archetypes.captivator.spent[0]='barrage'
  assert.notEqual(reload(saved).magic.archetypes.captivator.book[0],'barrage')
  assert.equal(reload(saved).magic.archetypes.captivator.spent[0],'')
})

test('hedge mage skill selects tradition and the keepsake has three low-rank choices per rank',()=>{
  const h=build('hedge')
  for(const [i,t] of traditionKeys.entries()){
    editPF(h,'study.classFeat2_tradition',t)
    const m=h.magic.archetypes.hedge
    assert.equal(m.tradition,traditions[i])
    assert.ok(calculatePF(h).advanced.ranks[traditionSkills[i]]>=1)
    assert.equal(m.book.length,24)
    assert.equal(new Set(m.book).size,24)
    assert.ok(m.book.every((k,j)=>spells[k].tradition.includes(m.tradition)&&!spells[k].rare&&spells[k].rank<=1+Math.floor(j/9)))
    assert.deepEqual(reload(h),h)
  }
  editPF(h,'study.classFeat2_tradition','divine')
  editPF(h,'study.classFeat2_attribute','4')
  assert.equal(h.magic.archetypes.hedge.attribute,4)
  const peer='db/h0d4RFPCZXnMA71w',d=calculatePF(h)
  assert.ok(advancement(h,d.c,d.learned,d.folk,'skillFeat6').includes(peer))
  assert.ok(!advancement(h,d.c,d.learned,d.folk,'classFeat6').includes(peer))
  editPF(h,'picks.skillFeat6',peer)
  editPF(h,'picks.classFeat8','db/vQHnEkyBjcuER8Kf')
  editPF(h,'picks.classFeat10','db/K55m23rd9QlKEQsK')
  assert.equal(limitInvested(h),12)
  editPF(h,'picks.generalFeat11','talent5161')
  assert.equal(limitInvested(h),14)
  const m=h.magic.archetypes.hedge
  assert.equal(m.known.length,15)
  assert.equal(m.known.at(-1),'detect')
  assert.equal(m.cantrips.length,12)
  assert.deepEqual(spellChoices(h,'hedge:known',14),[])
  assert.ok(selectSpell(h,'hedge:prepared',7,m.book[0]))
  const last=spellChoices(h,'hedge:book',23).at(-1)
  assert.ok(selectSpell(h,'hedge:book',23,last))
  assert.equal(reload(h).magic.archetypes.hedge.book[23],last)
  const before=structuredClone(h.magic)
  assert.ok(moveArchetypes(h))
  assert.deepEqual(h.magic,before)
  assert.deepEqual(reload(h),h)
})

test('prophet only receives dedication cantrips if previously without slots',()=>{
  const h=build('prophet',2)
  assert.equal(calculatePF(h).advanced.ranks.Общество,2)
  assert.equal(h.magic.archetypes.prophet.known.length,3)
  assert.deepEqual(spellChoices(h,'prophet:known',2),['spell1639','spell1646'])
  assert.ok(selectSpell(h,'prophet:known',2,'spell1646'))
  assert.equal(reload(h).magic.archetypes.prophet.known[2],'spell1646')
  assert.equal(build('prophet',2,'bard').magic.archetypes,undefined)
  const bard=build('prophet',4,'bard')
  assert.deepEqual(bard.magic.archetypes.prophet.known,[])
  assert.deepEqual(bard.magic.archetypes.prophet.ranks,[1])
})

test('divine casters have different collections and preparation rules',()=>{
  const h=build('mantis',4),p=build('pactbreaker'),r=build('rivethun',6)
  assert.equal(calculatePF(h).advanced.ranks['Знание · Убийцы'],1)
  assert.ok(calculatePF(h).advanced.ranks.Скрытность>=1)
  assert.ok(spellChoices(h,'mantis:known',0).includes('spell1528'))
  assert.ok(!spellChoices(p,'pactbreaker:known',0).includes('spell1528'))
  assert.equal(p.magic.archetypes.pactbreaker.book.length,16)
  assert.equal(p.magic.archetypes.pactbreaker.cantrips.length,2)
  assert.ok(spellChoices(p,'pactbreaker:book',10).every(k=>spells[k].rank===6&&!spells[k].rare))
  assert.match(spellPicker(p,'pactbreaker:book.10'),/Нарушитель договоров/)
  assert.equal(r.magic.archetypes.rivethun.signatureCount,1)
  assert.equal(calculatePF(r).advanced.ranks.Природа,2)
  assert.equal(calculatePF(r).advanced.ranks.Религия,2)
})
