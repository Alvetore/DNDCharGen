import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {createPF,readPF,calculatePF,editPF,beginDay} from '../pf2.js'
import {peoples} from '../pf2-play.js'
import {featRules,languageNames} from '../pf2-tables.js'
import {advancement} from '../pf2-advance.js'
import {selectSpell} from '../pf2-magic.js'
import {advancePicker,editor,sheet} from '../pf2-views.js'
import {profileStatus,nativeLanguages,spokenAt,languageNotes} from '../pf2-origins.js'

const lion='db/rJ1XxUEACaQA9Lyo',linguist='db/u6SDVWbzHnBBPNMo',pact='db/BVxcuJ5TWfN1px4L'
const monolith='db/c4ao7b2T92fiM8jR',twilight='db/uBr7wHtOS6KIhHnd',wyld='db/pwiUuuUtifbAkaHl'
const hero=(p={})=>readPF({...createPF(),level:20,...p})
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))
const pick=(h,n,k)=>editPF(h,'picks.classFeat'+n,k)
const learn=(h,k,n)=>editPF(h,'spoken.'+k,n)
const check=(h,k,n=2)=>profileStatus(h,featRules[k].profile,n)
function reason(h,k,slot='classFeat2'){
  const d=calculatePF(h)
  return advancement(h,d.c,d.learned,d.folk,slot,true).find(row=>row.k===k).reason
}
const state=(h,k)=>advancePicker(h,calculatePF(h),'classFeat2').split('data-advance="'+k+'"')[1]?.match(/data-state="(\w+)"/)?.[1]

test('all 19 origin clauses link to the guide and keep unknown answers distinct from explicit refusals',()=>{
  const keys=Object.keys(featRules).filter(k=>featRules[k].profile)
  assert.equal(keys.length,19)
  const blank=hero({ancestry:'elf'}),denied=hero({ancestry:'elf',century:'0',ethnicity:'other',homeland:'other',brightAccess:'no',speechComplete:'yes'})
  for(const key of keys){
    assert.ok(pfGuide.book.get('pf/'+key)?.fields.Требования,key)
    assert.ok(check(blank,key).unknown,key)
    assert.ok(check(denied,key).reason,key)
  }
  assert.equal(Object.keys(languageNames).length,119)
  assert.equal(Object.keys(peoples).length,54)
  for(const [id,p] of Object.entries(peoples)){
    assert.ok(p.tongues.length,id)
    for(const k of p.tongues)assert.ok(languageNames[k],id+' '+k)
    assert.deepEqual(languageNotes(hero({ancestry:id,languages:p.languages})).suggested,[],id)
  }
})

test('old elves, aiuvarin and dhampirs use age at the first slot and recover their original skills',()=>{
  for(const [ancestry,heritage,ancestryFeat] of [['elf','cavern','feat1407'],['human','aiuvarin','longevity'],['elf','dhampir','feat2345']]){
    let h=hero({ancestry,heritage,ancestryFeat,trained:['Медицина','Скрытность','Выживание','Общество','Знание · Сады']})
    const before=h.trained.slice()
    assert.equal(h.ancestryFeat,ancestryFeat)
    editPF(h,'century','2')
    assert.equal(h.pendingFeats.ancestryFeat1,ancestryFeat)
    assert.notEqual(h.ancestryFeat,ancestryFeat)
    assert.match(calculatePF(h).blocked[ancestryFeat].reason,/на 2 ур/)
    if(ancestryFeat==='feat2345'){
      assert.deepEqual(h.deferredSkills,before.slice(-2))
      assert.deepEqual(h.trained,before.slice(0,-2))
    }
    h=reload(h)
    editPF(h,'century','1')
    assert.equal(h.ancestryFeat,ancestryFeat)
    assert.deepEqual(h.trained,before)
    assert.equal(h.deferredSkills,undefined)
  }
})

test('Tian Xia or the relevant heritage suffices. Temporary replacements preserve earlier training',()=>{
  for(const [ancestry,heritage,ancestryFeat] of [['goblin','h370','feat6826'],['lizardfolk','h377','feat6862']]){
    const local=hero({ancestry,heritage,homeland:'other',ancestryFeat})
    assert.equal(local.ancestryFeat,ancestryFeat)
    const h=hero({ancestry,homeland:'tianXia',ancestryFeat})
    const trained=h.trained.slice()
    assert.notEqual(h.heritage,heritage)
    editPF(h,'homeland','other')
    assert.equal(h.pendingFeats.ancestryFeat1,ancestryFeat)
    const restored=reload(h)
    editPF(restored,'homeland','tianXia')
    assert.equal(restored.ancestryFeat,ancestryFeat)
    assert.deepEqual(restored.trained,trained)
  }
})

test('Tian-Dan cantrip survives a suspended origin and disappears after an intentional replacement',()=>{
  const h=hero({ethnicity:'tianDan',ancestryFeat:'feat941'})
  assert.ok(selectSpell(h,'gifts',0,'arc'))
  editPF(h,'ethnicity','nidalese')
  assert.ok(!h.magic?.gifts.length)
  assert.equal(h.deferredGifts[0].key,'arc')
  const restored=reload(h)
  editPF(restored,'ethnicity','tianDan')
  assert.equal(restored.magic.gifts[0].key,'arc')
  editPF(h,'ancestryFeat','feat942')
  editPF(h,'ethnicity','tianDan')
  assert.equal(h.pendingFeats.ancestryFeat1,'feat942')
  assert.equal(h.deferredGifts,undefined)
})

test('later human feats combine ethnicity, magic, and winter heritage, retaining daily uses on confirmation',()=>{
  const shory=hero({ethnicity:'garundi',picks:{ancestryFeat9:'feat955',ancestryFeat13:'feat959'}})
  assert.equal(shory.picks.ancestryFeat13,'feat959')
  editPF(shory,'ethnicity','mauxi')
  assert.equal(shory.picks.ancestryFeat13,'feat959')
  editPF(shory,'ethnicity','tianUae')
  assert.equal(shory.picks.ancestryFeat9,'feat955')
  assert.equal(shory.pendingFeats.ancestryFeat13,'feat959')
  editPF(shory,'ethnicity','tianYae')
  assert.equal(shory.pendingFeats.ancestryFeat9,'feat955')
  assert.match(reason(shory,'feat959','ancestryFeat13'),/Полёт/)
  assert.match(reason(hero({ethnicity:'jadwiga'}),'feat957','ancestryFeat13'),/Отмеченный зимой/)
  for(const [level,k,ethnicity] of [[5,'feat952','bonuwat'],[9,'feat955','garundi'],[13,'feat957','jadwiga'],[13,'feat958','nidalese']]){
    const slot='ancestryFeat'+level
    const h=hero({ethnicity,heritage:'h30',picks:{[slot]:k}})
    assert.equal(h.picks[slot],k)
    const daily=h.magic?.gifts[0]?.uses
    if(daily)h.magic.gifts[0].used=1
    editPF(h,'ethnicity','other')
    assert.equal(h.pendingFeats[slot],k)
    assert.ok(!h.magic?.gifts.length)
    const restored=reload(h)
    editPF(restored,'ethnicity',ethnicity)
    assert.equal(restored.picks[slot],undefined)
    editPF(restored,'picks.'+slot,k)
    assert.equal(restored.picks[slot],k)
    if(daily){
      assert.equal(restored.magic.gifts[0].used,1)
      beginDay(h)
      assert.equal(h.deferredGifts[0].used,0)
    }
  }
})

test('native languages follow ancestry, heritage, class and angelkin, without sticking after changes',()=>{
  const h=hero({ancestry:'kobold',heritage:'h373',speechComplete:'yes'})
  assert.deepEqual(nativeLanguages(h),new Set(['common','sakvroth','draconic']))
  assert.equal(reason(h,linguist),'')
  learn(h,'draconic',0)
  assert.deepEqual(h.spoken,{})
  editPF(h,'ancestry','human')
  assert.deepEqual(spokenAt(h,1),new Set(['common']))
  assert.match(reason(h,linguist),/указано 1/)
  assert.ok(nativeLanguages(hero({profession:'druid'})).has('wildsong'))
  assert.ok(nativeLanguages(hero({heritage:'nephilim',ancestryFeat:'feat4542'})).has('empyrean'))
  assert.ok(nativeLanguages(hero({ancestry:'dragonet',heritage:'h422'})).has('fey'))
  learn(h,'elven',2)
  editPF(h,'ancestry','elf')
  assert.equal(spokenAt(h,1).size,2)
  assert.equal((calculatePF(h).languages.match(/эльфийский/gi)||[]).length,1)
  editPF(h,'ancestry','human')
  assert.deepEqual(h.spoken,{elven:2})
  assert.equal(spokenAt(h,1).size,1)
})

test('Linguist checks three actual languages at selection, and grants two Multilingual feats with Society',()=>{
  const h=hero({level:8,languages:'Эльфийский, Муанский'})
  assert.equal(state(h,linguist),'review')
  pick(h,2,linguist)
  assert.equal(h.picks.classFeat2,linguist)
  editPF(h,'speechComplete','yes')
  assert.equal(h.pendingFeats.classFeat2,linguist)
  assert.equal(state(h,linguist),'blocked')
  learn(h,'elven',1)
  learn(h,'muan',3)
  assert.match(reason(h,linguist),/указано 2/)
  assert.equal(reason(h,linguist,'classFeat4'),'')
  learn(h,'muan',2)
  assert.equal(state(h,linguist),'ready')
  const base=calculatePF(h).extraLanguages
  pick(h,2,linguist)
  assert.equal(calculatePF(h).extraLanguages,base+4)
  assert.equal(calculatePF(h).advanced.ranks.Общество,1)
  const gnome=hero({ancestry:'gnome',speechComplete:'yes',trained:['Общество'],picks:{classFeat2:linguist}})
  assert.equal(calculatePF(gnome).advanced.ranks.Общество,2)
  for(const [n,bonus] of [[7,6],[15,8]]){
    editPF(gnome,'increases.'+n,'Общество')
    assert.equal(calculatePF(gnome).extraLanguages,bonus)
  }
  const android=hero({ancestry:'android',heritage:'db/BjuZKA7lzFSjKbif',spoken:{sphinx:1},speechComplete:'yes'})
  const start=calculatePF(android).extraLanguages
  pick(android,2,linguist)
  assert.equal(calculatePF(android).extraLanguages,start+6)
})

test('Living Monolith needs both languages and Crafting. Muan and Mwangi are distinct',()=>{
  const h=hero({spoken:{osiriani:1,sphinx:1},speechComplete:'yes'})
  assert.match(reason(h,monolith),/Древний Осирийский.*Ремесло/)
  editPF(h,'trained.0','Ремесло')
  learn(h,'ancient-osiriani',2)
  learn(h,'sphinx',3)
  assert.match(reason(h,monolith),/Сфинкский \(с 3 ур\.\)/)
  learn(h,'sphinx',2)
  assert.equal(reason(h,monolith),'')
  const speaker=hero({ancestry:'anadi',heritage:'ardande',speechComplete:'yes'})
  assert.ok(nativeLanguages(speaker).has('mwangi'))
  assert.match(reason(speaker,'feat4318','ancestryFeat5'),/Муанский/)
  learn(speaker,'muan',5)
  assert.equal(reason(speaker,'feat4318','ancestryFeat5'),'')
})

test('Pactbound accepts either language but still needs Nature and the saumen kar event',()=>{
  const h=hero({spoken:{jotun:0},events:{saumen:3}})
  assert.ok(check(h,pact).unknown)
  learn(h,'erutaki',4)
  assert.match(reason(h,pact),/Эрутакский.*или.*Ётунский.*Саумен.*Природа/)
  learn(h,'erutaki',2)
  assert.deepEqual(check(h,pact),{})
  assert.match(reason(h,pact),/Саумен.*Природа/)
  for(const ancestry of ['minotaur','jotunborn']){
    const native=hero({ancestry,trained:['Природа'],events:{saumen:2},speechComplete:'yes'})
    assert.equal(reason(native,pact),'')
  }
})

test('ethnicity, kinship and homeland are independent of Society and membership',()=>{
  for(const [ancestry,heritage] of [['human','aiuvarin'],['elf','cavern']]){
    const h=hero({ancestry,heritage,ethnicity:'other'})
    assert.match(reason(h,twilight),/Илверани.*Общество/)
    editPF(h,'ethnicity','ilverani')
    editPF(h,'trained.0','Общество')
    assert.equal(reason(h,twilight),'')
  }
  const h=hero({ethnicity:'ilverani',trained:['Общество'],homeland:'other',memberships:{wylderhearts:0}})
  assert.match(reason(h,twilight),/эльф илверани/)
  assert.match(reason(h,wyld),/Кионин.*Дикие Сердца/)
  editPF(h,'homeland','kyonin')
  assert.match(reason(h,wyld),/Дикие Сердца/)
  editPF(h,'membership.wylderhearts',2)
  assert.equal(reason(h,wyld),'')
})

test('Bright Lion access from background or GM never overrides the deity, membership or Stealth',()=>{
  const h=hero({memberships:{lions:2},brightAccess:'no'})
  assert.match(reason(h,lion),/предыстория/)
  editPF(h,'brightAccess','yes')
  assert.equal(reason(h,lion),'')
  editPF(h,'brightAccess','no')
  editPF(h,'background','db/JfGVkZkaoz2lnmov')
  assert.equal(reason(h,lion),'')
  editPF(h,'deity','db/g1AVEGi8QibhS007')
  assert.match(reason(h,lion),/Уокен/)
  editPF(h,'membership.lions',0)
  assert.match(reason(h,lion),/Светлые Львы/)
  assert.match(reason(hero({trained:['Медицина'],brightAccess:'yes'}),lion),/Скрытность/)
})

test('invalid inputs grant nothing. Common and Taldane are one language. Future dates survive level changes',()=>{
  const h=hero({ancestry:'anadi',ethnicity:'__proto__',homeland:4,century:'21',brightAccess:true,speechComplete:'false',
    spoken:{taldane:5,common:7,prototype:1,constructor:1,sphinx:'2',elven:1.2,muan:21,erutaki:-1,jotun:0}})
  assert.deepEqual(h.spoken,{common:5,jotun:0})
  assert.equal(spokenAt(h,5).size,3)
  for(const k of ['ethnicity','homeland','brightAccess','century','speechComplete'])assert.equal(h[k],'')
  learn(h,'taldane',2)
  learn(h,'muan',true)
  learn(h,'elven.xyz',4)
  editPF(h,'century','10')
  editPF(h,'level',1)
  const saved=reload(h)
  assert.deepEqual(saved.spoken,{common:2,jotun:0})
  assert.equal(saved.century,'10')
  assert.equal(spokenAt(saved,1).size,2)
  learn(saved,'common','')
  assert.deepEqual(saved.spoken,{jotun:0})
  assert.deepEqual(hero({spoken:[1,2]}).spoken,{})
})

test('legacy notes are suggestions only. The sheet and print show known languages without duplicating notes',()=>{
  const languages='Всеобщий; Эльфийский, sphinx\nМуанский (позже); <img src=x>'
  const h=hero({languages,ethnicity:'nidalese',homeland:'kyonin',century:'1',level:5})
  assert.deepEqual(languageNotes(h).suggested,['elven','sphinx'])
  assert.deepEqual(spokenAt(h,5),new Set(['common']))
  assert.match(editor(h,calculatePF(h),{step:4}),/Из записей/)
  learn(h,'elven',2)
  learn(h,'sphinx',4)
  const saved=reload(h),d=calculatePF(saved)
  assert.equal(saved.languages,languages)
  assert.match(editor(saved,d,{step:4}),/Сверьте дополнительные источники/)
  assert.match(advancePicker(saved,d,'classFeat2'),/data-language-level="2"/)
  for(const paper of [false,true]){
    const body=sheet(saved,d,paper)
    assert.equal((body.match(/Эльфийский/g)||[]).length,1)
    for(const text of ['Нидалец','Кионин','Сфинкский','Муанский (позже)','&lt;img'])assert.ok(body.includes(text),text)
    assert.ok(!body.includes('<img src=x>'))
  }
})
