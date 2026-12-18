import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {createPF,readPF,calculatePF,editPF,castPF,undoAction,beginDay,recordCampaignFeat} from '../pf2.js'
import {innateRules,heritages,campaignFeats} from '../pf2-tables.js'
import {spells,abilities,backgrounds,traditionSkills} from '../pf2-play.js'
import {spellChoices,selectSpell} from '../pf2-magic.js'
import {giftRule} from '../pf2-innate.js'
import {adjustSheet,sheetRoll} from '../pf2-sheet.js'
import {spellEditor,spellPicker,magicPanel} from '../pf2-magic-views.js'
import {sheet} from '../pf2-views.js'

const hero=values=>readPF({...createPF(),...values})
const copy=h=>JSON.parse(JSON.stringify(h))
const reload=h=>readPF(copy(h))
const choices=(h,i)=>spellChoices(h,'gifts',i)
const learn=(h,i,k)=>selectSpell(h,'gifts',i,k)
const rows=h=>calculatePF(h).magic.rows
const index=(h,key)=>rows(h).findIndex(r=>r.innate&&r.key===key)
const adjust=(h,i,n)=>adjustSheet(h,calculatePF(h),i+':'+n)
const elf={ancestry:'elf',heritage:'h242',ancestryFeat:'feat4410'}
const star='db/ooMIa738pv6wY6Kb'
const nagaji={ancestry:'nagaji',level:5,ancestryFeat:'feat3984',picks:{ancestryFeat5:'feat3988'}}

test('every innate grant resolves to a local source and a legal non-focus pool',()=>{
  const origins=new Set(Object.entries(backgrounds).map(([k,b])=>b.ref||'origin/'+k))
  const counts={}
  for(const [ref,list] of Object.entries(innateRules)){
    const kind=heritages[ref]?'heritage':origins.has(ref)?'origin':campaignFeats[ref]?'award':abilities[ref]?.[2]
    counts[kind]=(counts[kind]||0)+1
    assert.ok(pfGuide.book.has('pf/'+ref),ref)
    for(const rule of list){
      assert.ok(rule.traditions.length)
      if(!rule.spells)assert.ok(Number.isInteger(rule.rank))
      for(const k of rule.spells||[]){
        assert.ok(spells[k]&&!spells[k].owner&&pfGuide.book.has('pf/'+k),ref+' '+k)
        if(Number.isInteger(rule.rank))assert.ok(spells[k].rank<=rule.rank)
      }
    }
  }
  assert.deepEqual(counts,{heritage:29,origin:13,Народ:261,Архетип:6,Посвящение:1,Навык:1,Общая:1,award:12})
})

test('old martial hero gains a fixed cantrip and a choice with no fictitious spell or slots',()=>{
  const h=hero({...elf,level:7,magic:null})
  const d=calculatePF(h)
  assert.deepEqual(h.magic.gifts.map(g=>g.key),['detect',''])
  assert.deepEqual([h.magic.ranks,d.magic.focusMax,d.magic.rows.length],[[],0,1])
  assert.equal(d.magic.rows[0].rank,4)
  assert.equal(d.magic.rows[0].dc,10+7+2+d.mods[5])
  assert.equal(d.dc,d.classDC)
  assert.match(sheet(h,d),/Выбрать заговор/)
  assert.match(spellEditor(h,d),/Эльф-провидец/)
  assert.doesNotMatch(spellEditor(h,d),/Магия архетипов/)
  assert.deepEqual(choices(h,0),[])
  assert.equal(learn(h,1,'heal'),false)
  assert.equal(learn(h,1,'guidance'),false)
  assert.match(spellPicker(h,'gifts.1'),/spell1565/)
  assert.equal(learn(h,1,'spell1565'),true)
  const r=rows(h)[1]
  assert.equal(sheetRoll(h,calculatePF(h),'spellAttack:innate:1',()=>10).total,r.dc)
  assert.equal(adjust(h,1,-1),false)
  assert.ok(castPF(h,1,{cost:2},()=>10))
  assert.equal(h.log[0].bonus,r.attack)
  assert.deepEqual(choices(h,1),[])
  assert.deepEqual(reload(h),h)
  undoAction(h)
  assert.ok(choices(h,1).length)
  assert.doesNotMatch(sheet(h,calculatePF(h),true),/data-action="pf(?:Free|PickSpell|Adjust)"|NaN|undefined/)
  editPF(h,'profession','wizard')
  assert.equal(h.magic.gifts[1].key,'spell1565')
  assert.equal(rows(h).find(r=>r.innate).dc,10+7+4+calculatePF(h).mods[5])
  assert.match(magicPanel(pfGuide.book.get('pf/spell1565'),7,calculatePF(h)),/Врождённое/)
})

test('the same spell can be cast from a gift, prepared slot and divine font independently',()=>{
  const h=hero({...nagaji,profession:'cleric'})
  assert.equal(learn(h,1,'heal'),true)
  assert.ok(selectSpell(h,'prepared',0,'heal'))
  const i=index(h,'heal')
  assert.equal(rows(h)[i].rank,1)
  assert.equal(rows(h).filter(r=>r.key==='heal'&&['font','prepared'].includes(r.source)).length>=2,true)
  assert.equal(castPF(h,i,{cost:1},()=>3),true)
  assert.equal(castPF(h,i,{cost:1},()=>3),false)
  assert.equal(adjust(h,i,1),false)
  assert.deepEqual([h.magic.gifts[1].used,h.magic.fontUsed,h.magic.focusUsed,h.magic.spent.some(Boolean)],[1,0,0,false])
  assert.deepEqual(reload(h),h)
  assert.equal(learn(h,1,'spell1463'),false)
  undoAction(h)
  assert.equal(h.magic.gifts[1].used,0)
  assert.equal(adjust(h,i,-1),true)
  assert.equal(adjust(h,i,-1),false)
  assert.equal(learn(h,1,'spell1463'),false)
  assert.equal(adjust(h,i,1),true)
  assert.ok(learn(h,1,'spell1463'))
  assert.ok(adjust(h,i,-1))
  beginDay(h)
  assert.equal(h.magic.gifts[1].used,0)
  assert.deepEqual(reload(h),h)
})

test('source IDs survive insertions, stale feats and forged ranks cannot refund a spell',()=>{
  const h=hero({...nagaji,background:star})
  assert.equal(learn(h,2,'heal'),true)
  assert.ok(castPF(h,index(h,'heal'),{cost:1},()=>4))
  const log=h.log[0]
  for(const fake of [{innate:'unknown'},{innate:'__proto__'},{slot:0},{archetype:'sorcerer'},{rank:3},{aura:0},{focus:true},{font:true},{key:'spell1463'}]){
    assert.equal(readPF({...copy(h),log:[{...log,...fake}]}).log.length,0)
  }
  assert.equal(readPF({...copy(h),log:[log,log]}).log.length,1)
  const forged=copy(h)
  forged.magic.gifts.push({id:'h242#0',key:'detect'})
  Object.assign(forged.magic.gifts[2],{rank:10,attribute:3,uses:5,used:8,tradition:'arcane'})
  assert.deepEqual(readPF(forged),h)
  editPF(h,'background','warrior')
  assert.equal(h.magic.gifts[1].used,1)
  assert.equal(h.log[0].innate,h.magic.gifts[1].id)
  editPF(h,'picks.ancestryFeat5','')
  assert.equal(h.log.length,0)
  assert.equal(h.magic.gifts.length,1)
  assert.deepEqual(reload(h),h)
})

test('one gift can replace a heritage spell or upgrade an existing cantrip',()=>{
  const h=hero({heritage:'db/pst4AuNz54K9f6mJ',ancestryFeat:'db/KbLe6M7FuHk5te6P'})
  assert.deepEqual(h.magic.gifts.map(g=>g.key),['shield'])
  editPF(h,'ancestryFeat','aid')
  assert.deepEqual(h.magic.gifts.map(g=>g.key),['light'])
  const sprite=hero({ancestry:'sprite',heritage:'h478',ancestryFeat:'feat9640'})
  assert.deepEqual(rows(sprite).map(r=>r.key),['spell1528','light','detect'])
  assert.doesNotMatch(spellEditor(sprite,calculatePF(sprite)),/Только иллюзорные звуки/)
  editPF(sprite,'heritage','h475')
  assert.equal(rows(sprite).length,3)
  assert.equal(rows(sprite).some(r=>r.key==='detect'),false)
})

test('Wellspring affects gnome feats only, preserving the original primal list',()=>{
  const h=hero({ancestry:'gnome',heritage:'h249',ancestryFeat:'feat4425',background:'blessed'})
  assert.ok(learn(h,0,'spell1565'))
  editPF(h,'giftTradition.0','occult')
  assert.deepEqual(h.magic.gifts.map(g=>g.tradition),['occult','divine','occult'])
  assert.equal(h.magic.gifts[0].key,'')
  assert.ok(!choices(h,0).includes('arc')&&choices(h,2).includes('arc'))
  assert.equal(learn(h,2,'arc'),true)
  editPF(h,'giftTradition.0','primal')
  assert.equal(h.magic.gifts[0].tradition,'occult')
  assert.deepEqual(reload(h),h)
})

test('rank filters for Spellhorn and distinct choices for Celestial Magic',()=>{
  const h=hero({ancestry:'kobold',heritage:'h336',level:9,picks:{ancestryFeat9:'feat5625'}})
  for(const i of [0,1,2]){
    assert.ok(choices(h,i).length)
    assert.ok(choices(h,i).every(k=>!spells[k].rare&&spells[k].rank===i))
    assert.ok(learn(h,i,choices(h,i)[0]))
  }
  assert.deepEqual(rows(h).map(r=>r.rank),[5,1,2])
  assert.deepEqual(reload(h),h)
  const n=hero({heritage:'nephilim',ancestryFeat:'feat4542',level:9,picks:{ancestryFeat9:'feat4558'}})
  const [a,b]=choices(n,0)
  assert.ok(learn(n,0,a))
  assert.ok(!learn(n,1,a)&&learn(n,1,b))
  assert.deepEqual(rows(n).map(r=>r.rank),[2,2])
  assert.deepEqual(reload(n),n)
})

test('a centaur’s tradition controls dependent grants and cannot reset a spent use',()=>{
  const h=hero({ancestry:'centaur',heritage:'h292',level:17,picks:{ancestryFeat5:'feat5330',ancestryFeat9:'feat5335',ancestryFeat17:'feat5341'}})
  assert.equal(choices(h,4).length,4)
  assert.deepEqual(choices(h,1),[])
  assert.equal(h.magic.gifts[1].key,'bless')
  assert.ok(adjust(h,0,-1))
  editPF(h,'giftTradition.0','primal')
  assert.equal(h.magic.gifts[1].used,1)
  assert.equal(h.magic.gifts[1].key,'bless')
  beginDay(h)
  editPF(h,'giftTradition.0','primal')
  assert.equal(h.magic.gifts[1].key,'spell1531')
  assert.equal(choices(h,4).length,2)
  assert.ok(h.magic.gifts.every(g=>g.tradition==='primal'))
  assert.deepEqual(reload(h),h)
})

test('elf acumen follows a prior elf feat and Gandharva changes sprite magic to divine',()=>{
  const h=hero({...elf,level:9,picks:{ancestryFeat9:'feat4417'}})
  const pool=choices(h,2)
  assert.ok(pool.length&&pool.every(k=>spells[k].rank===2&&!spells[k].rare))
  editPF(h,'ancestryFeat','nimble')
  assert.deepEqual(h.magic.gifts.map(g=>giftRule(g).ref),['h242'])
  const sprite=hero({ancestry:'sprite',heritage:'h380',ancestryFeat:'feat9640'})
  assert.deepEqual(sprite.magic.gifts.map(g=>g.tradition),['divine','divine','divine'])
})

test('origins honor the minimum level, auto-heightening, fixed rank and optional Intelligence',()=>{
  const h=hero({background:'db/TaIF4CqKl8ffT3Lo',level:3})
  assert.equal(h.magic,null)
  for(const n of [4,5,20]){
    editPF(h,'level',n)
    assert.equal(rows(h)[0].rank,Math.ceil(n/2))
  }
  editPF(h,'background',star)
  assert.equal(rows(h)[0].rank,2)
  editPF(h,'background','db/RPU1aNfVz3ZbymvV')
  editPF(h,'giftAttribute.0',3)
  assert.equal(rows(h)[0].dc,32+calculatePF(h).mods[3])
  assert.deepEqual(reload(h),h)
})

test('Arcane Sense uses Arcana proficiency, separately from a seer elf’s spell',()=>{
  const arcana=traditionSkills[0]
  const h=hero({...elf,profession:'wizard',level:15,picks:{skillFeat4:'talent5119'},increases:{3:arcana,7:arcana,15:arcana}})
  for(const [level,rank] of [[15,4],[7,3],[5,1]]){
    editPF(h,'level',level)
    assert.deepEqual(rows(h).filter(r=>r.innate).map(r=>[r.key,r.rank]),[['detect',Math.ceil(level/2)],['detect',rank]])
  }
})

test('weekly uses are manual, hourly and daily uses reset, invalidated campaign awards grant nothing',()=>{
  const h=hero({ancestry:'automaton',ancestryFeat:'feat3092',background:'db/5lcDlcXKD8eji6n3',level:9,
    picks:{ancestryFeat9:'feat3103'},study:{ancestryFeat9_augment:'feat3092'}})
  assert.deepEqual(h.magic.gifts.map(g=>giftRule(g).period),['week','hour'])
  assert.ok(adjust(h,0,-1)&&adjust(h,1,-1))
  beginDay(h)
  assert.deepEqual(h.magic.gifts.map(g=>g.used),[1,0])
  assert.ok(adjust(h,0,1))
  const ref='db/3omfgwa6waDNj0Eg'
  assert.ok(recordCampaignFeat(h,ref))
  assert.equal(h.magic.gifts.length,3)
  editPF(h,'level',1)
  assert.deepEqual(h.campaignFeats,[ref])
  assert.deepEqual(h.magic.gifts.map(g=>giftRule(g).period),['week'])
  assert.deepEqual(reload(h),h)
})
