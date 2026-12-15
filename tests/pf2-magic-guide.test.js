import test from 'node:test'
import assert from 'node:assert/strict'
import {createPF,editPF,calculatePF,readPF,spellDice} from '../pf2.js'
import {classes,spells} from '../pf2-play.js'
import {pfGuide} from '../pf2-book.js'
import {rankEffects} from '../pf2-magic-data.js'
import {spellChoices,selectSpell,schoolSlot,spellCost} from '../pf2-magic.js'
import {spellEditor,spellPicker,rankPreview,magicSheet} from '../pf2-magic-views.js'
import {article} from '../views.js'

const [schoolTag,schools]=classes.wizard.paths[0]
const idOf=en=>pfGuide.byType[11].find(e=>e.en===en).key.slice(3)
const ritual=en=>pfGuide.byType[13].find(e=>e.en===en)
function caster(job,level,school){
  const h=createPF()
  editPF(h,'profession',job)
  editPF(h,'level',level)
  if(school)editPF(h,'paths.'+schoolTag,schools.find(x=>x[2]===school)[0])
  return h
}
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))

test('all supported wizard curricula and branches supply the right slots on reload',()=>{
  let programs=0
  for(const [,,school] of schools){
    const h=caster('wizard',20,school)
    if(['Runelord','School of Unified Magical Theory'].includes(school)){
      assert.equal(h.magic.known.length,10)
      assert.equal(h.magic.ranks.length,28)
      continue
    }
    programs++
    for(let i=0;i<(school==='School of Rooted Wisdom'?5:1);i++){
      editPF(h,'variant',i)
      const {curriculum}=calculatePF(h).magic.extra,m=h.magic
      assert.equal(m.variant,i)
      assert.deepEqual([m.known.length,m.cantrips.length,m.book.length,m.prepared.length],[11,6,53,37],school)
      assert.equal(new Set(m.book).size,53)
      for(const field of ['known','cantrips','book','prepared']){
        for(const [j,k] of m[field].entries()){
          if(!schoolSlot(m,field,j))continue
          assert.ok(curriculum.includes(k),school+' '+k)
          const options=spellChoices(h,field,j)
          assert.ok(options.includes(k)&&options.every(id=>curriculum.includes(id)))
          if(field==='book')assert.equal(spells[k].rank,m.bookRanks[j])
          if(field==='prepared')assert.ok(m.book.includes(k)&&spells[k].rank<=m.ranks[j])
        }
      }
      assert.deepEqual(reload(h).magic,m)
    }
  }
  assert.equal(programs,17)
})

test('school slots accept heightened curriculum spells but never an unrelated spell from the book',()=>{
  const h=caster('wizard',7,'School of Battle Magic')
  const third=h.magic.bookRanks.indexOf(3),fourth=h.magic.ranks.lastIndexOf(4)
  if(!h.magic.book.includes('fireball'))assert.ok(selectSpell(h,'book',h.magic.bookRanks.lastIndexOf(3),'fireball'))
  const bolt=idOf('Lightning Bolt')
  if(!h.magic.book.includes(bolt))assert.ok(selectSpell(h,'book',third,bolt))
  assert.ok(selectSpell(h,'prepared',fourth,'fireball'))
  assert.equal(selectSpell(h,'prepared',fourth,bolt),false)
  assert.ok(selectSpell(h,'prepared',fourth-1,bolt))
  assert.match(spellEditor(h,calculatePF(h)),/Школа/)
  const picker=spellPicker(h,'prepared.'+fourth)
  assert.match(picker,/Только программа школы/)
  assert.doesNotMatch(picker,/Удар молнии/)
  const sheet=magicSheet(h,calculatePF(h),false,{counters:''})
  assert.match(sheet,/data-value="pf\/fireball" data-magic-rank="4"/)
  assert.match(sheet,/Линия 120 фт./)
  assert.deepEqual(reload(h).magic,h.magic)
})

test('older wizard books retain displaced choices, used slots and free lower-rank study',()=>{
  const h=caster('wizard',1,'School of Battle Magic')
  const {curriculum}=calculatePF(h).magic.extra
  const old=Object.keys(spells).filter(k=>!spells[k].owner&&spells[k].tradition.includes('Арканная')&&spells[k].rank===1&&!curriculum.includes(k)).slice(0,6)
  delete h.magic.school
  Object.assign(h.magic,{book:old,bookRanks:Array(6).fill(1),prepared:old.slice(0,3),spent:['','',old[2]]})
  const copy=reload(h)
  assert.ok(old.every(k=>copy.magic.book.includes(k)||copy.magic.archive.includes(k)))
  assert.equal(copy.magic.spent[2],old[2])
  assert.deepEqual(spellChoices(copy,'prepared',2),[])
  editPF(copy,'level',5)
  const third=copy.magic.bookRanks.indexOf(3)
  const key=spellChoices(copy,'book',third).find(k=>spells[k].rank===1)
  assert.ok(key&&selectSpell(copy,'book',third,key))
  assert.equal(copy.magic.book[third],key)
  assert.deepEqual(reload(copy).magic,copy.magic)
})

test('a spontaneous caster can learn a grant at a different rank without duplicating that rank',()=>{
  const h=caster('bard',5)
  const grant=calculatePF(h).magic.extra.granted.find(x=>x.rank===1)
  assert.equal(selectSpell(h,'book',0,grant.key),false)
  const second=h.magic.bookRanks.indexOf(2)
  assert.ok(selectSpell(h,'book',second,grant.key))
  assert.equal(selectSpell(h,'book',second+1,grant.key),false)
  assert.deepEqual(calculatePF(h).magic.rows.filter(r=>r.key===grant.key).map(r=>r.rank).sort(),[1,2])
  assert.deepEqual(reload(h).magic,h.magic)
})

test('rank previews match spell dice, preserve state and keep base and fixed upgrades distinct',()=>{
  const h=caster('cleric',9),d=calculatePF(h),before=structuredClone(h)
  const preview=(k,n)=>rankPreview(pfGuide.book.get('pf/'+k),n)
  assert.match(preview('fireball',5),/10к6/)
  assert.match(preview('spell1721',4),/4к12\+4к4/)
  assert.match(preview('heal',5),/5к8\+40/)
  assert.match(preview('shield',5),/Твёрдость 15/)
  assert.match(preview('barrage',4),/2 × \(1к4\+1\)/)
  assert.doesNotMatch(preview('fright',2),/pfRankChange active/)
  assert.match(preview('fright',3),/pfRankChange active.*Целей до 5/)
  assert.equal(preview('fireball',2),'')
  assert.equal(preview('arc',11),'')
  assert.match(article('pf/heal',false,false,h.level,false,false,d,4),/value="4" selected/)
  assert.deepEqual(h,before)
  assert.deepEqual(spellDice(d,{key:'spell1979',rank:4},{cost:1}),['4d4'])
  assert.match(preview(idOf('Breath of Life'),6),/5к8/)
  assert.match(preview(idOf('Breath of Life'),7),/6к8/)
  assert.equal(spells[idOf('Defensive Prescience')].time,'Реакция')
  for(const [k,rows] of Object.entries(rankEffects)){
    const e=pfGuide.book.get('pf/'+k)
    assert.ok(e&&[11,13].includes(e.type))
    for(const [n,text] of rows){
      assert.ok(n!==0&&n<=10&&text)
      assert.doesNotMatch(text,/[<>{}]|@UUID|@item|\bNaN\b|undefined/)
    }
    for(let i=e.rank||1;i<=10;i++)assert.doesNotMatch(rankPreview(e,i),/undefined|\bNaN\b|\[object Object\]/,k)
  }
})

test('Channel Arrogance offers one or three actions in the picker and on the sheet',()=>{
  const h=caster('bard',9),key=idOf('Channel Arrogance')
  const slot=h.magic.bookRanks.indexOf(4)
  const card=pfGuide.book.get('pf/'+key)
  assert.equal(card.fields.Сотворение,'◆ / ◆◆◆')
  assert.deepEqual([1,2,3].map(n=>spellCost(spells[key],n)),[1,null,3])
  assert.ok(spellPicker(h,'book.'+slot).includes(card.brief))
  assert.ok(selectSpell(h,'book',slot,key))
  const saved=reload(h)
  const sheet=magicSheet(saved,calculatePF(saved),false,{assist:true,counters:''})
  const label=card.name+' · Сотворить за '
  assert.ok(sheet.includes(label+'1 д.')&&sheet.includes(label+'3 д.'))
  assert.ok(!sheet.includes(label+'2 д.'))
  assert.ok(sheet.includes('data-value="'+card.key+'"'))
})

test('ritual requirements, skill and DC references work for non-casters too',()=>{
  const h=caster('fighter',9),d=calculatePF(h)
  for(const e of pfGuide.byType[13]){
    assert.doesNotMatch(e.brief,/Сотворение ·/)
    assert.match(e.brief,/[а-яё]/i)
    for(const k of ['Основная проверка','Доп. проверки'])assert.doesNotMatch(e.fields[k]||'',/[a-z]/i,e.en)
  }
  const e=ritual('Resurrect')
  const html=article(e.key,false,false,h.level,false,false,d)
  assert.match(html,/Религия [+−-]\d/)
  assert.match(html,/Религия \(эксперт\)/)
  assert.match(html,/СЛ 32.*СЛ 27/s)
  assert.match(rankPreview(e,7),/СЛ 37.*Помощники × 4.*СЛ 32.*4 помощника/s)
  assert.match(rankPreview(e,10),/Помощники × 16/)
  assert.doesNotMatch(rankPreview(ritual('Rite of Cleansing Flame'),2),/СЛ 24/)
  assert.match(rankPreview(ritual('Rite of Cleansing Flame'),2),/СЛ 20.*СЛ 18/s)
  assert.equal(ritual('Atone').helpers,'Особые условия')
})
