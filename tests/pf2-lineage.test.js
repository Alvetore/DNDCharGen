import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {readPF,createPF,calculatePF,editPF,beginDay,castPF,undoAction} from '../pf2.js'
import {deities} from '../pf2-tables.js'
import {spells,traditionKeys,traditionSkills} from '../pf2-play.js'
import {patrons,signsFor} from '../pf2-lineage.js'
import {giftRule,giftNote} from '../pf2-innate.js'
import {selectSpell,spellChoices} from '../pf2-magic.js'
import {adjustSheet} from '../pf2-sheet.js'
import {editor,sheet} from '../pf2-views.js'
import {article} from '../views.js'

const hero=values=>readPF({...createPF(),...values})
const copy=h=>JSON.parse(JSON.stringify(h))
const roundtrip=h=>assert.deepEqual(readPF(copy(h)),h)
const spend=(h,k,n=-1)=>{
  const d=calculatePF(h)
  const i=d.magic.rows.findIndex(r=>r.innate&&r.key===k)
  assert.ok(i>=0,k)
  assert.ok(adjustSheet(h,d,i+':'+n),k)
}
const caravan='db/5Bfzt3sZyiaKrBO0',zodiac='db/Sq3jh7PnlRT6Jt5S'
const surki={ancestry:'surki',heritage:'h310',ancestryFeat:'feat5384',level:17}
const machine={ancestry:'automaton',ancestryFeat:'feat3092',heritage:'h184',level:17}
const feyPicks={ancestryFeat5:'feat1239',ancestryFeat9:'feat4048'}
const fey=(form,options={})=>hero({level:9,heritage:'versatile',trained:[],picks:feyPicks,study:{ancestryFeat5_fey:form},...options})
const triple='db/c8R2fpk88fBwJ1ie'
const fly='db/A2JfEKe6BZcTG1S8',silence='db/gIdDLrbswTV3OBJy'

test('all family patrons use their own first-rank spell without changing a cleric’s personal faith',()=>{
  const h=hero({ancestry:'dwarf',heritage:'h231',profession:'cleric'})
  const {deity,font}=h
  assert.ok(deity)
  assert.equal(h.familyPatron,'')
  assert.equal(new Set(patrons.map(x=>x.patron)).size,10)
  const ids=new Set()
  for(const {patron} of patrons){
    editPF(h,'familyPatron',patron)
    const [g]=h.magic.gifts
    const [key]=deities[patron].grants.find(([,rank])=>rank===1)
    assert.deepEqual([h.deity,h.font,g.key,g.tradition,g.rank,g.uses,giftRule(g).period],[deity,font,key,'divine',1,1,'week'])
    ids.add(g.id)
    roundtrip(h)
  }
  assert.equal(ids.size,10)
  const bolka='db/HD7g8T8ioy1EH3M8'
  editPF(h,'familyPatron',bolka)
  spend(h,'spell1678')
  beginDay(h)
  editPF(h,'familyPatron',patrons[0].patron)
  assert.deepEqual([h.familyPatron,h.magic.gifts[0].used],[bolka,1])
  roundtrip(h)
  spend(h,'spell1678',1)
  editPF(h,'heritage','h232')
  assert.equal(h.familyPatron,'')
  assert.equal(h.magic.gifts,undefined)
})

test('all 25 signs fix one boost and supply the correct tradition, frequency and rank',()=>{
  for(const [background,count,tradition] of [[caravan,13,'occult'],[zodiac,12,'divine']]){
    const h=hero({background,level:13})
    assert.equal(h.starSign,'')
    assert.equal(h.magic,null)
    assert.equal(new Set(signsFor(h).map(r=>r.sign)).size,count)
    for(const rule of signsFor(h)){
      const [key]=rule.spells
      editPF(h,'starSign',key)
      assert.equal(h.origin[0],rule.attribute)
      assert.notEqual(h.origin[0],h.origin[1])
      const [g]=h.magic.gifts
      assert.equal(giftRule(g).sign,rule.sign)
      assert.deepEqual([g.key,g.tradition,g.uses,g.rank],[key,tradition,Number(!!rule.period),spells[key].rank||7])
      roundtrip(h)
    }
  }
})

test('switching a sign preserves a matching free boost and cannot reset a spent spell',()=>{
  const h=hero({background:caravan,origin:[3,5]})
  editPF(h,'starSign','spell1463')
  assert.deepEqual(h.origin,[5,3])
  editPF(h,'origin.0',2)
  assert.deepEqual(h.origin,[5,3])
  spend(h,'spell1463')
  editPF(h,'starSign','fleetspell')
  assert.equal(h.starSign,'spell1463')
  beginDay(h)
  editPF(h,'starSign','fleetspell')
  assert.deepEqual(h.origin,[2,3])
  spend(h,'fleetspell')
  beginDay(h)
  assert.equal(h.magic.gifts[0].used,1)
  spend(h,'fleetspell',1)
  editPF(h,'starSign','spell1709')
  assert.equal(giftRule(h.magic.gifts[0]).period,'week')
  editPF(h,'background',zodiac)
  assert.equal(h.starSign,'')
  editPF(h,'starSign','spell1709')
  assert.equal(giftRule(h.magic.gifts[0]).period,'day')
  const invalid=readPF({...copy(h),starSign:'__proto__',familyPatron:'__proto__',magiphage:'divine'})
  assert.deepEqual([invalid.starSign,invalid.familyPatron,invalid.magiphage,invalid.magic],['','','',null])
})

test('secondary adaptation offers only new evolutions and grants natural armor in either order',()=>{
  const byHeritage={h309:['wedge','spikes'],h310:['wings','song'],h311:['shell','harmonics'],h312:['beam','strobe']}
  for(const [heritage,ids] of Object.entries(byHeritage)){
    const single=hero({...surki,heritage,picks:{ancestryFeat9:'feat5393',ancestryFeat13:'feat5393'}})
    assert.deepEqual(calculatePF(single).advanced.training[0].list.map(([id])=>id),ids)
    editPF(single,'study.ancestryFeat9_evolve',ids[0])
    editPF(single,'study.ancestryFeat13_evolve',ids[1])
    assert.equal(single.magic.gifts.some(g=>g.key===fly),heritage==='h310')
    assert.deepEqual(Object.values(single.study),ids)
    for(const [, ,ref] of calculatePF(single).advanced.lines)if(ref)assert.ok(pfGuide.book.has('pf/'+ref),ref)
    roundtrip(single)
  }
  const h=hero({...surki,picks:{ancestryFeat5:'feat5390',ancestryFeat9:'feat5393',ancestryFeat13:'feat5393',ancestryFeat17:'feat5393'},
    study:{ancestryFeat5_adapt:'h311',ancestryFeat9_evolve:'wings',ancestryFeat13_evolve:'song',ancestryFeat17_evolve:'shell'}})
  const d=calculatePF(h)
  assert.deepEqual(d.advanced.training.map(x=>x.list.length),[3,4,3,2])
  assert.equal(d.natural,'h311')
  assert.equal(d.ac,calculatePF(hero({...surki,heritage:'h311'})).ac)
  assert.deepEqual(h.magic.gifts.map(g=>g.key),['',fly])
  assert.equal((sheet(h,d).match(/>Магофаг/g)||[]).length,1)
  for(const [, ,ref] of d.advanced.lines)if(ref)assert.ok(pfGuide.book.has('pf/'+ref),ref)
  roundtrip(h)
  editPF(h,'study.ancestryFeat9_evolve','song')
  assert.equal(h.study.ancestryFeat9_evolve,'wings')
  editPF(h,'study.ancestryFeat5_adapt','h312')
  assert.equal(h.study.ancestryFeat17_evolve,undefined)
  assert.notEqual(calculatePF(h).natural,'h311')
  editPF(h,'picks.ancestryFeat5','')
  assert.equal(h.picks.ancestryFeat17,undefined)
  roundtrip(h)
})

test('only eligible earlier heritages can give wings and a spent flight locks its source',()=>{
  const base={...surki,heritage:'h309',picks:{ancestryFeat9:'feat5393',ancestryFeat13:'feat5390',ancestryFeat17:'feat5393'}}
  const h=hero({...base,study:{ancestryFeat9_evolve:'wings',ancestryFeat13_adapt:'h310',ancestryFeat17_evolve:'wings'}})
  assert.equal(h.study.ancestryFeat9_evolve,undefined)
  assert.equal(h.study.ancestryFeat17_evolve,'wings')
  spend(h,fly)
  for(const [id,value] of [['ancestryFeat13_adapt','h311'],['ancestryFeat17_evolve','song']])editPF(h,'study.'+id,value)
  assert.equal(h.study.ancestryFeat13_adapt,'h310')
  assert.equal(h.study.ancestryFeat17_evolve,'wings')
  assert.equal(h.magic.gifts[1].used,1)
  roundtrip(h)
  const stale=hero({...base,study:{ancestryFeat5_adapt:'h310',ancestryFeat9_evolve:'wings',ancestryFeat13_adapt:'h309'}})
  assert.deepEqual(stale.study,{})
  assert.deepEqual(stale.magic.gifts.map(g=>g.key),[''])
})

test('Surki Lore retains a legacy skill, follows Magiphage and advances when learned later',()=>{
  for(const [i,t] of traditionKeys.entries()){
    const h=hero({...surki,ancestryFeat:'feat5386',folkSkill:traditionSkills[i]})
    assert.equal(h.magiphage,t)
    for(const [level,rank] of [[1,1],[3,2],[7,3],[15,4]]){
      editPF(h,'level',level)
      const {ranks}=calculatePF(h).advanced
      assert.equal(ranks['Знание · Сурки'],rank)
      assert.ok(ranks[traditionSkills[i]])
    }
    editPF(h,'magiphage','divine')
    assert.equal(h.folkSkill,'Религия')
    roundtrip(h)
  }
  const later=hero({...surki,level:5,magiphage:'primal',trained:['Выживание','Природа','Медицина'],picks:{ancestryFeat5:'feat5386'}})
  const {training,ranks}=calculatePF(later).advanced
  assert.equal(ranks['Знание · Сурки'],2)
  assert.equal(training.length,2)
  for(const field of training){
    const [skill]=calculatePF(later).advanced.training.find(x=>x.id===field.id).list
    editPF(later,'study.'+field.id,skill)
    assert.equal(calculatePF(later).advanced.ranks[skill],1)
  }
  editPF(later,'level',7)
  assert.equal(calculatePF(later).advanced.ranks['Знание · Сурки'],3)
  roundtrip(later)
})

test('Magiphage governs every surki gift, separately from class magic',()=>{
  const h=hero({...surki,profession:'wizard',picks:{ancestryFeat9:'feat5394',ancestryFeat13:'feat5393',ancestryFeat17:'feat5398'},
    study:{ancestryFeat13_evolve:'wings'}})
  for(const t of traditionKeys){
    editPF(h,'magiphage',t)
    assert.deepEqual(h.magic.gifts.map(g=>g.tradition),[t,t,t])
    assert.equal(h.profession,'wizard')
    const pool=spellChoices(h,'gifts',0)
    assert.ok(pool.length&&pool.every(k=>!spells[k].rank))
    assert.ok(selectSpell(h,'gifts',0,pool[0]))
    roundtrip(h)
  }
  const last=h.magiphage
  assert.deepEqual(h.magic.gifts.map(g=>g.rank),[9,4,7])
  spend(h,'db/2Vkd1IxylPceUAAF')
  editPF(h,'magiphage',traditionKeys[0])
  assert.equal(h.magiphage,last)
  roundtrip(h)
})

test('enhancements cannot be gained early, duplicated, forged or moved over another spent choice',()=>{
  const h=hero({...machine,ancestryFeat:'feat9399',heritage:'h439',
    picks:{ancestryFeat5:'feat9401',ancestryFeat9:'feat3103',ancestryFeat17:'feat3111'},
    study:{ancestryFeat9_augment:'feat9401',ancestryFeat17_augment:'feat3103',ancestryFeat17_extra_augment:'feat9399'}})
  const keys=()=>h.magic.gifts.map(g=>g.key)
  assert.deepEqual(keys(),['spell1744','spell1574',silence])
  assert.equal(h.magic.gifts[1].rank,3)
  spend(h,'spell1574')
  editPF(h,'study.ancestryFeat9_augment','feat9399')
  editPF(h,'study.ancestryFeat17_augment','')
  editPF(h,'study.ancestryFeat17_extra_augment','')
  assert.equal(h.study.ancestryFeat9_augment,'feat9401')
  assert.equal(h.magic.gifts[1].used,1)
  roundtrip(h)
  beginDay(h)
  editPF(h,'study.ancestryFeat17_augment','')
  assert.deepEqual(keys(),['spell1744',silence])
  assert.equal(h.study.ancestryFeat17_extra_augment,undefined)
  const forged=hero({...machine,picks:{ancestryFeat9:'feat3103',ancestryFeat13:'feat9401',ancestryFeat17:'feat3111'},
    study:{ancestryFeat9_augment:'feat9401',ancestryFeat17_augment:'feat9401',ancestryFeat17_extra_augment:'feat3092'}})
  assert.deepEqual(forged.study,{ancestryFeat17_augment:'feat9401'})
  assert.deepEqual(forged.magic.gifts.map(g=>g.key),[silence])
  editPF(forged,'study.ancestryFeat9_augment','feat3092')
  assert.equal(giftRule(forged.magic.gifts[0]).period,'hour')
  assert.equal(hero({...machine,study:{ancestryFeat9_augment:'feat3092'}}).magic,null)
})

test('two available ranks share uses, retaining the actual rank in the journal through reload and undo',()=>{
  const h=hero({...machine,picks:{ancestryFeat5:'feat9401',ancestryFeat9:'feat3103',ancestryFeat13:'feat3099',ancestryFeat17:'feat3111'},
    study:{ancestryFeat9_augment:'feat9401',ancestryFeat17_augment:'feat3099'}})
  assert.deepEqual(h.magic.gifts.map(g=>[g.key,g.uses,g.ranks]),[[silence,2,[2,4]],['blur',2,undefined],['invisibility',2,[2,4]]])
  assert.match(giftNote(h.magic.gifts[1]),/10 минут/)
  editPF(h,'giftRank.0',4)
  assert.ok(castPF(h,0,{cost:2},()=>10))
  editPF(h,'giftRank.0',2)
  editPF(h,'giftRank.0',3)
  assert.deepEqual([h.log[0].rank,h.magic.gifts[0].rank,h.magic.gifts[0].used],[4,2,1])
  const forged=copy(h)
  forged.log[0].rank=3
  forged.magic.gifts[0].ranks.push(3)
  assert.equal(readPF(forged).log.length,0)
  const restored=readPF(copy(h))
  assert.deepEqual(restored,h)
  undoAction(restored)
  assert.equal(restored.magic.gifts[0].used,0)
  spend(h,silence)
  editPF(h,'giftRank.0',4)
  assert.equal(calculatePF(h).magic.rows[0].exhausted,true)
  assert.deepEqual(h.magic.gifts.map(g=>g.used),[2,0,0])
  roundtrip(h)
})

test('enhanced Core Attunement gives two extra spells at base rank and Overburn upgrades to rank seven',()=>{
  const h=hero({...machine,heritage:'h185',picks:{ancestryFeat9:'feat3102',ancestryFeat17:'feat3111'}})
  assert.equal(h.magic.gifts.length,3)
  editPF(h,'study.ancestryFeat17_augment','feat3102')
  for(const [i,max] of [[1,1],[2,2],[3,5],[4,6]]){
    const pool=spellChoices(h,'gifts',i)
    assert.deepEqual([...new Set(pool.map(k=>spells[k].rank))],Array.from({length:max},(_,j)=>j+1))
    assert.ok(selectSpell(h,'gifts',i,pool.find(k=>spells[k].rank===1)))
    assert.equal(h.magic.gifts[i].rank,1)
  }
  roundtrip(h)
  editPF(h,'study.ancestryFeat17_augment','')
  assert.equal(h.magic.gifts.length,3)
  const hot=hero({...machine,picks:{ancestryFeat9:'feat9405',ancestryFeat17:'feat3111'}})
  assert.equal(hot.magic.gifts[0].rank,3)
  editPF(hot,'study.ancestryFeat17_augment','feat9405')
  assert.equal(hot.magic.gifts[0].rank,7)
  roundtrip(hot)
})

test('all eight Fey Influence choices agree with Ascension, offline tables, the sheet and print',()=>{
  const base=pfGuide.book.get('pf/feat1239'),upgrade=pfGuide.book.get('pf/feat4048')
  const forms=[
    ['anteater','Муравьед','spell1548',['slow'],/Эксперт в атаках/],
    ['cat-sith','Кот-сит','spell1626',[],/СЛ 13/],
    ['cursed-bluebird','Проклятая синяя птица','spell1566',['spell1626'],/4-й ранг.*синяя птица/],
    ['dryad','Дриада','spell1705',[],/1к6 рубящего/],
    ['faun','Фавн','spell1531',['spell1463','spell1675',triple],/Шаг или Перемещение/],
    ['gremlin','Гремлин','spell1447',['db\/tFKJCPvOQZxKq6ON'],/Эксперт в атаках/],
    ['monarch','Монарх','spell1684',[],/10 минут/],
    ['unicorn','Единорог','heal',[],/\+2 к спасброскам против ядов и очарования/]
  ]
  for(const entry of [base,upgrade]){
    const html=article(entry.key)
    assert.equal(entry.grantLinks.length,8)
    assert.doesNotMatch(html,/undefined|NaN|<dd><\/dd>/)
    for(const k of entry.grantLinks.flatMap(t=>t.spells))assert.equal(html.split('data-value="'+k+'"').length,2)
  }
  for(const [id,name,key,extra,note] of forms){
    const h=fey(id),d=calculatePF(h)
    assert.deepEqual(h.study,{ancestryFeat5_fey:id})
    assert.deepEqual(d.advanced.training.filter(t=>t.lineage).map(t=>t.id),['ancestryFeat5_fey'])
    assert.deepEqual(h.magic.gifts.map(g=>g.key),[key,...extra])
    assert.ok(h.magic.gifts.every(g=>g.tradition==='primal'&&g.uses===1))
    assert.equal(d.advanced.ranks.Медицина,id==='unicorn'?1:undefined)
    assert.deepEqual(base.grantLinks.find(r=>r.title===name).spells,['pf/'+key])
    assert.deepEqual(upgrade.grantLinks.find(r=>r.title===name).spells,extra.map(k=>'pf/'+k))
    if(id==='cat-sith')assert.match(giftNote(h.magic.gifts[0]),/кошки/)
    if(id==='cursed-bluebird')assert.equal(h.magic.gifts[1].rank,4)
    for(const paper of [false,true]){
      const html=sheet(h,d,paper)
      assert.ok(html.includes('Вознесение феи · '+name))
      assert.match(html,note)
    }
    roundtrip(h)
  }
})

test('no default fey form, forged future study or orphaned gift can supply an earlier benefit',()=>{
  const h=fey('constructor',{study:{ancestryFeat5_fey:'constructor',ancestryFeat9_fey:'unicorn'},magic:fey('unicorn').magic})
  assert.deepEqual(h.study,{})
  assert.deepEqual(h.picks,feyPicks)
  assert.ok(!h.magic)
  assert.equal(calculatePF(h).advanced.ranks.Медицина,undefined)
  assert.match(editor(h,calculatePF(h),{step:5}),/Выберите облик/)
  editPF(h,'study.ancestryFeat5_fey','unicorn')
  assert.equal(h.magic.gifts[0].key,'heal')
  editPF(h,'level',8)
  assert.equal(calculatePF(h).advanced.ranks.Медицина,undefined)
  assert.equal(h.magic.gifts[0].key,'heal')
  editPF(h,'picks.ancestryFeat5','')
  assert.deepEqual(h.study,{})
  assert.ok(!h.magic)
  const later=fey('unicorn',{level:13,picks:{ancestryFeat9:'feat1239',ancestryFeat13:'feat4048'},study:{ancestryFeat9_fey:'gremlin',ancestryFeat13_fey:'unicorn'}})
  assert.deepEqual(later.study,{ancestryFeat9_fey:'gremlin'})
  assert.equal(later.magic.gifts[0].key,'spell1447')
  editPF(later,'picks.ancestryFeat9','')
  assert.ok(!later.picks.ancestryFeat13&&!later.magic)
  roundtrip(later)
})

test('Unicorn advances Medicine only from Ascension onward, never lowers it and rechecks dependent feats',()=>{
  const h=fey('unicorn',{level:10,trained:['Медицина'],picks:{...feyPicks,skillFeat8:'talent5237',skillFeat10:'talent5137'}})
  assert.equal(calculatePF(h).advanced.ranks.Медицина,2)
  assert.ok(!h.picks.skillFeat8)
  assert.equal(h.picks.skillFeat10,'talent5137')
  editPF(h,'study.ancestryFeat5_fey','monarch')
  assert.equal(calculatePF(h).advanced.ranks.Медицина,1)
  assert.equal(h.pendingFeats.skillFeat10,'talent5137')
  const master=fey('unicorn',{trained:['Медицина'],increases:{3:'Медицина',7:'Медицина'}})
  assert.equal(calculatePF(master).advanced.ranks.Медицина,3)
})

test('Anteater and Gremlin improve primal innate DC and attacks without changing other traditions or higher ranks',()=>{
  for(const form of ['anteater','gremlin']){
    const h=fey(form,{ancestry:'elf',heritage:'h242',ancestryFeat:'feat4410',fear:1})
    const d=calculatePF(h)
    const dc=10+h.level+2+d.mods[5]-1
    assert.deepEqual(d.magic.rows.map(r=>[r.dc,r.attack]),[[dc,dc-10],[dc+2,dc-8],[dc+2,dc-8]])
    editPF(h,'level',8)
    assert.equal(calculatePF(h).magic.rows.at(-1).dc,dc-1)
    const mage=calculatePF(fey(form,{profession:'wizard',level:19}))
    assert.ok(mage.magic.rows.filter(r=>r.innate).every(r=>r.dc===10+19+8+mage.mods[5]))
  }
})

test('Faun daily cantrip spends no focus, other gifts stay independent and both feats lock the shared choice',()=>{
  const h=fey('faun')
  const change=()=>editPF(h,'study.ancestryFeat5_fey','dryad')
  const cast=()=>castPF(h,3,{cost:1},()=>10)
  assert.equal(h.magic.gifts[3].rank,5)
  assert.ok(cast())
  assert.ok(!cast())
  assert.ok(!h.log.at(-1).focus&&!h.magic.focusUsed)
  assert.deepEqual(h.magic.gifts.map(g=>g.used),[0,0,0,1])
  change()
  assert.equal(h.study.ancestryFeat5_fey,'faun')
  roundtrip(h)
  undoAction(h)
  assert.deepEqual(h.magic.gifts.map(g=>g.used),[0,0,0,0])
  spend(h,'spell1531')
  spend(h,'spell1463')
  spend(h,'spell1675')
  assert.deepEqual(h.magic.gifts.map(g=>g.used),[1,1,1,0])
  spend(h,'spell1463',1)
  spend(h,'spell1675',1)
  change()
  assert.equal(h.study.ancestryFeat5_fey,'faun')
  beginDay(h)
  change()
  assert.deepEqual(h.magic.gifts.map(g=>g.key),['spell1705'])
  roundtrip(h)
})
