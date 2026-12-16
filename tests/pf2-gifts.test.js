import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {article} from '../views.js'
import {sheet,editor} from '../pf2-views.js'
import {spellPicker} from '../pf2-magic-views.js'
import {readPF,createPF,calculatePF,editPF,beginDay,castPF,undoAction,recordCampaignFeat,campaignIssue,healthPF} from '../pf2.js'
import {giftNote,rollDailyGifts} from '../pf2-innate.js'
import {canRefocus,refocus,selectSpell,spellChoices} from '../pf2-magic.js'
import {adjustSheet} from '../pf2-sheet.js'
import {innateRules} from '../pf2-tables.js'
import {spells} from '../pf2-play.js'

const hero=values=>readPF({...createPF(),...values})
const copy=h=>JSON.parse(JSON.stringify(h))
const reload=h=>readPF(copy(h))
const roundtrip=h=>assert.deepEqual(reload(h),h)
const spend=(h,i)=>adjustSheet(h,calculatePF(h),i+':-1')
const local='db/p6ABkjwqe6gMi5BW',element='db/YGJzgmHNqw9C72Kb',scar='db/xbyQ1RAF6x4ceXLf'
const chill='db/douVMHDuQQv8U8aq',glass='db/VF5XFpzBlqUFd8Mw',fey='db/jSu9h6UvZtUJ7InD'
const anarchic={level:9,heritage:'nephilim',ancestryFeat:'feat7198',picks:{ancestryFeat9:'feat7209'}}

test('six offline grant tables use the same local spells as the builder, retaining duplicate patron grants',()=>{
  const sizes={[local]:5,[element]:6,feat7209:12,h231:10,'db/5Bfzt3sZyiaKrBO0':13,'db/Sq3jh7PnlRT6Jt5S':12}
  for(const [id,n] of Object.entries(sizes)){
    const card=pfGuide.book.get('pf/'+id),html=article(card.key)
    assert.equal(card.grantLinks.length,n)
    assert.match(html,/pfGrantLinks/)
    assert.doesNotMatch(html,/Упоминаются в правиле|undefined|NaN/)
    const refs=card.grantLinks.flatMap(t=>t.spells)
    const rules=innateRules[id]
    assert.deepEqual(refs,(id==='feat7209'?rules.slice(0,1):rules).flatMap(r=>r.spells.map(k=>'pf/'+k)))
    for(const k of new Set(refs)){
      assert.ok(card.related.includes(k))
      assert.equal(html.split('data-value="'+k+'"').length-1,refs.filter(x=>x===k).length)
    }
  }
})

test('Local Savior keeps all ten choices paired with their towns, including earlier saves',()=>{
  const h=hero({background:local})
  const keys=['shield','stabilize','spell1598','spell1646','spell1535','guidance','spell1999','spell1703','spell1482','spell1639']
  assert.deepEqual(spellChoices(h,'gifts',0),keys)
  for(const [i,k] of keys.entries()){
    editPF(h,'giftSpell.0',k)
    const g=h.magic.gifts[0]
    assert.deepEqual([g.key,g.tradition,g.uses],[k,'divine',0])
    assert.equal(giftNote(g),['Илсуриан','Бухта Скопы','Бухта Родерика','Сэндпойнт','Черепашья Переправа'][i>>1])
    assert.ok(sheet(h,calculatePF(h),true).includes(giftNote(g)))
    roundtrip(h)
  }
  editPF(h,'giftSpell.0','heal')
  assert.equal(h.magic.gifts[0].key,'spell1639')
  editPF(h,'giftSpell.0','')
  assert.equal(h.magic.gifts[0].key,'')
  assert.ok(selectSpell(h,'gifts',0,'shield'))
  assert.ok(castPF(h,0,{cost:1},()=>10))
  editPF(h,'giftSpell.0','guidance')
  assert.equal(h.magic.gifts[0].key,'shield')
  undoAction(h)
  editPF(h,'giftSpell.0','guidance')
  assert.equal(h.magic.gifts[0].key,'guidance')
})

test('each elemental plane supplies its matching Lore and fixed cantrip, replacing a mismatched older choice',()=>{
  const h=hero({background:element,level:7})
  for(const [plane,key] of Object.entries({Воздуха:'spell1994',Земли:'spell2021',Огня:'spell1565',Металла:'db/iYRDFxeVpJ5KIjmr',Воды:'spell2031',Дерева:'db/BX5UIAUarWG43Fg2'})){
    editPF(h,'originLore','План '+plane)
    assert.equal(calculatePF(h).advanced.ranks['Знание · План '+plane],1)
    const [g]=h.magic.gifts
    assert.deepEqual([g.key,g.rank,g.tradition],[key,4,'primal'])
    assert.deepEqual(spellChoices(h,'gifts',0),[])
    assert.ok(!selectSpell(h,'gifts',0,'shield'))
    roundtrip(h)
  }
  const old=copy(h)
  old.magic.gifts[0].key='spell1565'
  assert.deepEqual(readPF(old),h)
  editPF(h,'originLore','План Огня')
  assert.ok(castPF(h,0,{cost:2},()=>10))
  editPF(h,'originLore','План Воды')
  assert.equal(h.originLore,'План Огня')
  assert.equal(h.log[0].key,'spell1565')
})

test('alternate Blessing replaces only its own cantrip and custom notes are escaped; Seer grants a permanent effect',()=>{
  const h=hero({background:'blessed'})
  assert.equal(h.magic.gifts[0].key,'guidance')
  editPF(h,'otherBlessing',1)
  h.blessingNote='<b>Дар храма</b>'
  assert.equal(h.magic,null)
  for(const paper of [true,false]){
    const html=sheet(h,calculatePF(h),paper)
    assert.match(html,/&lt;b&gt;Дар храма/)
    assert.doesNotMatch(html,/data-value="pf\/guidance"/)
  }
  roundtrip(h)
  editPF(h,'otherBlessing',0)
  assert.equal(h.magic.gifts[0].key,'guidance')
  editPF(h,'background','db/UU4MOe7Lozt9V8tg')
  assert.equal(h.blessingNote,'')
  assert.equal(h.magic,null)
  assert.match(sheet(h,calculatePF(h)),/pf\/db\/3ehSrqTAm7IPqbIZ/)
})

test('Energy Scarred grants only a chosen resistance, keeps custom Lore and does not stack with Lingering Chill',()=>{
  const h=createPF()
  editPF(h,'background',scar)
  for(const type of ['acid','cold','electricity','fire','force','sonic','vitality','void']){
    editPF(h,'energyScar',type)
    assert.deepEqual(calculatePF(h).passive.resistances,{[type]:1})
    roundtrip(h)
  }
  editPF(h,'level',9)
  editPF(h,'energyScar','cold')
  assert.equal(h.originLore,'Холод')
  assert.ok(recordCampaignFeat(h,chill))
  assert.equal(calculatePF(h).passive.resistances.cold,4)
  healthPF(h,-10,false,false,'cold')
  assert.equal(h.damage,6)
  editPF(h,'originLore','Зимние бури')
  editPF(h,'energyScar','force')
  assert.equal(h.originLore,'Зимние бури')
  assert.deepEqual(calculatePF(h).passive.resistances,{force:4,cold:4})
  editPF(h,'energyScar','__proto__')
  assert.equal(h.energyScar,'force')
  assert.equal(readPF({...copy(h),energyScar:'all-damage'}).energyScar,'')
  editPF(h,'background','warrior')
  assert.deepEqual(calculatePF(h).passive.resistances,{cold:4})
  editPF(h,'level',3)
  assert.deepEqual(calculatePF(h).passive.resistances,{})
  assert.equal(h.magic,null)
  roundtrip(h)
})

test('aftermath grants follow level, daily limits and rank increases without new uses on level-up',()=>{
  const h=hero({level:16})
  for(const award of [chill,glass,fey])assert.ok(recordCampaignFeat(h,award))
  assert.ok(spend(h,1)&&spend(h,2))
  for(const [n,ranks] of [[16,[8,4,7]],[17,[9,4,7]],[18,[9,6,8]],[19,[10,6,8]],[20,[10,6,9]]]){
    editPF(h,'level',n)
    assert.deepEqual(h.magic.gifts.map(g=>g.rank),ranks)
    assert.deepEqual(h.magic.gifts.map(g=>g.used),[0,1,1])
    roundtrip(h)
  }
  beginDay(h)
  assert.ok(h.magic.gifts.every(g=>!g.used))
  editPF(h,'level',9)
  assert.deepEqual(h.magic.gifts.map(g=>g.key),['frost'])
  assert.deepEqual(h.campaignFeats,[chill,glass,fey])
  assert.match(editor(h,calculatePF(h),{step:5}),/Нужен уровень 16/)
  assert.ok(recordCampaignFeat(h,chill,true))
  assert.equal(h.magic,null)
})

test('loss of a prerequisite blocks every dependent award while preserving unrelated grants',()=>{
  const h=hero({level:15})
  const a='db/3omfgwa6waDNj0Eg',b='db/mlFDIQuh84VLj5IC',c='db/NPVi1iPfY1GpiC8A',echoes='db/ZTIM5YyCiNxIO3Mp'
  for(const k of [a,b,c,echoes])assert.ok(recordCampaignFeat(h,k))
  assert.equal(h.magic.gifts.length,4)
  assert.ok(recordCampaignFeat(h,a,true))
  assert.ok(campaignIssue(h,c))
  assert.deepEqual(h.campaignFeats,[b,c,echoes])
  assert.deepEqual(h.magic.gifts.map(g=>g.id),[echoes+'#0'])
  const d=calculatePF(h)
  assert.equal(d.magic.rows[0].dc,d.classDC)
  roundtrip(h)
  assert.ok(recordCampaignFeat(h,a))
  assert.equal(h.magic.gifts.length,4)
})

test('two rolls map to twelve divine rank-two options and a double keeps two independent uses',()=>{
  const h=hero(anarchic)
  assert.ok(!rollDailyGifts(h,()=>0))
  assert.match(spellPicker(h,'gifts.1'),/к12 · 12/)
  for(let n=1;n<=12;n++){
    assert.ok(rollDailyGifts(h,sides=>{assert.equal(sides,12);return n}))
    const [a,b]=h.magic.gifts
    assert.equal(a.key,b.key)
    assert.equal(giftNote(a),'к12 · '+n)
    assert.deepEqual([a.rank,a.uses,a.tradition],[2,1,'divine'])
    assert.ok(!rollDailyGifts(h,()=>1))
    assert.ok(spend(h,0)&&!spend(h,0))
    assert.deepEqual([a.used,b.used],[1,0])
    assert.ok(spend(h,1))
    roundtrip(h)
    beginDay(h)
    assert.deepEqual(h.magic.gifts.map(g=>[g.key,g.used]),[['',0],['',0]])
  }
  assert.ok(selectSpell(h,'gifts',0,'blur'))
  assert.ok(!rollDailyGifts(h,()=>1))
  assert.ok(selectSpell(h,'gifts',1,'blur'))
  assert.ok(castPF(h,1,{cost:2},()=>10))
  const restored=reload(h)
  assert.deepEqual(restored.magic.gifts.map(g=>g.used),[0,1])
  undoAction(restored)
  assert.deepEqual(restored.magic.gifts.map(g=>g.used),[0,0])
})

test('a spell chosen on casting shares its counter across ranks, including the two leshy upgrades',()=>{
  for(const [ancestry,key,ranks] of [['skeleton','feat3541',[3,4,5]],['leshy','feat4508',[5,6]],['leshy','feat6859',[5,7]]]){
    const h=hero({ancestry,level:13,picks:{ancestryFeat13:key}})
    if(ancestry==='leshy')assert.equal(h.magic.gifts[0].ranks,undefined)
    editPF(h,'level',17)
    assert.deepEqual(h.magic.gifts[0].ranks,ranks)
    assert.ok(spend(h,0))
    for(const rank of ranks){
      editPF(h,'giftRank.0',rank)
      assert.equal(h.magic.gifts[0].rank,rank)
      assert.ok(calculatePF(h).magic.rows[0].exhausted)
      roundtrip(h)
    }
    editPF(h,'level',13)
    if(ancestry==='leshy')assert.equal(h.magic.gifts[0].rank,5)
  }
})

test('ten-minute purification, Songbird Strix, Shadow Pact, kaiju and nagaji use their own frequencies',()=>{
  const h=hero({ancestry:'azarketi',level:9,picks:{ancestryFeat9:'db/u94fcPT5Oukqzql5'}})
  assert.ok(!canRefocus(h)&&spend(h,0)&&canRefocus(h))
  assert.match(sheet(h,calculatePF(h)),/1 раз в 10 минут/)
  assert.ok(refocus(h))
  assert.ok(!canRefocus(h))
  assert.equal(h.magic.gifts[0].used,0)
  for(const [ancestry,heritage,n,k,rank,uses] of [
    ['strix','db/fWT7Mo2vFC10H4Wq',5,'db/oEvcWFvBnsZ03OGW',1,2],['strix','',5,'db/oEvcWFvBnsZ03OGW',1,1],
    ['human','',13,'feat958',5,0],['kobold','h374',13,'feat6852',2,2],['nagaji','',17,'feat6893',5,1]
  ]){
    const t=hero({ancestry,heritage,level:n,picks:{['ancestryFeat'+n]:k}})
    const g=t.magic.gifts.find(g=>g.id===k+'#0')
    assert.deepEqual([g.rank,g.uses],[rank,uses])
    roundtrip(t)
  }
})

test('Axuma grants two distinct arcane cantrips and two independent spells at ranks one and two',()=>{
  const h=hero({level:11,picks:{generalFeat11:'db/CxTtzIPni048jK3U'}})
  assert.ok(selectSpell(h,'gifts',0,'detect'))
  assert.ok(!selectSpell(h,'gifts',1,'detect'))
  for(let i=1;i<=3;i++){
    const choices=spellChoices(h,'gifts',i)
    assert.ok(choices.length&&choices.every(k=>spells[k].rank===i-1))
    assert.ok(selectSpell(h,'gifts',i,choices[0]))
  }
  assert.deepEqual(h.magic.gifts.map(g=>g.rank),[6,6,1,2])
  const forged=copy(h)
  forged.magic.gifts[1].key='detect'
  assert.equal(readPF(forged).magic.gifts[1].key,'')
  roundtrip(h)
})
