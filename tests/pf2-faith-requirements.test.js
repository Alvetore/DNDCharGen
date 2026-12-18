import test from 'node:test'
import assert from 'node:assert/strict'
import {createPF,editPF,readPF,calculatePF,strikeDamage} from '../pf2.js'
import {pfGuide} from '../pf2-book.js'
import {classInfo,kit} from '../pf2-play.js'
import {abilities,featRules,deities,philosophies,paths} from '../pf2-tables.js'
import {requirementsAt,advancement} from '../pf2-advance.js'
import {sanctity,divineFeats,favoredOptions,favoredWeapon,simpleFavored,legacyFaithStatus,soulPatron} from '../pf2-faith.js'
import {advancePicker,editor,sheet} from '../pf2-views.js'

const mortality='db/4I1aVKED08cwcC4H',atheist='db/JDbrj8aKkLzdn8BU'
const war='db/0Aocw3igLwna9cjp',creed='db/49CkgA3kj7Im6gZ5'
const worship='db/3tD1qyKmHH1XWK4G',unicorn='db/QCs1P1yEDITX0fld',warden='db/yWawboNWFoJMVl0g'
const master='db/M6cWLywN0aWnX5Gl',necromancy='db/xSYkYRKlSyLzPrH1',replenish='db/aMef2VM4mSxl0pmy'
const {simplicity}=divineFeats
const deity=name=>Object.keys(deities).find(k=>deities[k].en===name)
const patron=(h,name)=>editPF(h,'deity',name?deity(name):'')
const doctrine=(h,key)=>editPF(h,'paths.cleric-doctrine',key)
const save=h=>readPF(JSON.parse(JSON.stringify(h)))
function hero(job='fighter',level=12){
  const h=createPF()
  editPF(h,'profession',job)
  editPF(h,'level',level)
  return h
}
function reason(h,slot,k){
  const d=calculatePF(h)
  return advancement(h,d.c,d.learned,d.folk,slot,true).find(x=>x.k===k).reason
}
const check=(h,k,taken=[],ranks={'Дипломатия':3,'Религия':2})=>
  requirementsAt(h,classInfo(h),h.level,new Set(taken),ranks,[])(k)

test('faith: resolve all 508 weapon options without giving equipment or guessing between two attacks',()=>{
  let total=0,pairs=0
  const h=hero('cleric')
  doctrine(h,war)
  for(const [id,d] of Object.entries(deities)){
    const options=favoredOptions(d)
    const current={...h,deity:id}
    if(d.weapons){
      pairs++
      assert.equal(favoredWeapon(current),undefined)
      assert.match(check(current,simplicity),/Выберите любимое оружие/)
    }
    assert.equal(new Set(options.map(w=>w.ref)).size,d.weapons?2:1)
    for(const w of options){
      total++
      assert.ok(w.name&&w.category&&w.ref&&Array.isArray(w.traits),id)
      const chosen={...current,favoredWeapon:w.ref}
      assert.equal(favoredWeapon(chosen),w)
      assert.equal(classInfo(chosen).grants.some(([k])=>k===simplicity),simpleFavored(w),id)
      assert.equal(!check(chosen,simplicity),simpleFavored(w),id)
    }
  }
  assert.equal(total,508)
  assert.equal(pairs,32)
  const before=structuredClone(h.bag),equipped=h.kit
  patron(h,'Lao Shu Po')
  assert.equal(h.favoredWeapon,'')
  editPF(h,'favoredWeapon','gear/dagger')
  assert.equal(favoredWeapon(save(h)).name,'Кинжал')
  editPF(h,'favoredWeapon','attack')
  assert.equal(h.favoredWeapon,'gear/dagger')
  editPF(h,'favoredWeapon','shuriken-drone')
  assert.equal(simpleFavored(favoredWeapon(h)),false)
  assert.deepEqual(h.bag,before)
  assert.equal(h.kit,equipped)
  patron(h,'Irori')
  assert.equal(h.favoredWeapon,'')
  assert.equal(favoredWeapon(h).ref,kit.fist.ref)
})

test('faith: weapon expertise is checked at the slot even when a different weapon is equipped',()=>{
  const h=hero('cleric',20)
  patron(h,'Pharasma')
  editPF(h,'kit','fist')
  assert.match(reason(h,'classFeat10',replenish),/Кинжал.*Эксперт/)
  assert.equal(reason(h,'classFeat12',replenish),'')
  for(const [path,expert,master] of [['cloistered',11,0],[war,7,19],[creed,5,13]]){
    doctrine(h,path)
    editPF(h,'kit','dagger')
    for(const n of [1,expert-1,expert,master?master-1:19,20]){
      editPF(h,'level',n)
      assert.equal(calculatePF(h).attackRank,1+Number(n>=expert)+Number(!!master&&n>=master))
    }
    editPF(h,'kit','fist')
    assert.equal(!reason(h,'classFeat10',replenish),expert<=10)
  }
  patron(h,'Sarenrae')
  assert.match(check(h,simplicity),/простое оружие/)
  const wizard=hero('wizard')
  patron(wizard,'Sarenrae')
  assert.match(check(wizard,simplicity),/нет обучения/)
})

test('faith: simple weapon or fist damage rises once, only when granted, including actual strike rolls',()=>{
  const h=hero('cleric',2)
  patron(h,'Pharasma')
  editPF(h,'kit','dagger')
  assert.equal(calculatePF(h).w.die,4)
  editPF(h,'secondFeat',simplicity)
  const d=calculatePF(h)
  assert.equal(d.w.die,6)
  assert.equal(strikeDamage(h,d,false,n=>n).damage,d.dmg+6)
  doctrine(h,war)
  assert.equal(h.pendingFeats.secondFeat,simplicity)
  assert.equal(calculatePF(h).w.die,6)
  assert.ok(!calculatePF(h).initial.second.includes(simplicity))
  const restored=save(h)
  doctrine(restored,'cloistered')
  assert.equal(restored.secondFeat,simplicity)
  for(const path of [war,creed]){
    doctrine(h,path)
    patron(h,'Pharasma')
    assert.equal(calculatePF(h).w.die,6)
    patron(h,'Irori')
    assert.equal(calculatePF(h).w.die,4)
    editPF(h,'kit','fist')
    assert.equal(calculatePF(h).w.die,6)
    editPF(h,'kit','dagger')
  }
  const champion=hero('champion')
  patron(champion,'Pharasma')
  editPF(champion,'kit','dagger')
  assert.equal(calculatePF(champion).w.die,6)
  patron(champion,'Irori')
  assert.equal(calculatePF(champion).w.die,4)
  editPF(champion,'kit','fist')
  assert.equal(calculatePF(champion).w.die,6)
  assert.equal(kit.dagger.die,4)
  assert.equal(kit.fist.die,4)
})

test('faith: philosophy is not a divine source, a religion or a substitute for Godless Healing',()=>{
  const h=hero()
  assert.equal(Object.keys(philosophies).length,7)
  assert.match(check(h,'talent6478'),/философию/)
  for(const id of Object.keys(philosophies)){
    editPF(h,'philosophy',id)
    assert.ok(pfGuide.book.has('pf/'+id))
    assert.equal(check(h,'talent6478'),'')
    assert.match(check(h,'talent6479'),/божество/)
    assert.equal(sanctity(h).trait,'')
    assert.equal(h.font,'')
  }
  const heal='db/mEk2POFNU1Q0TQg2',required=abilities[heal][4][0][0]
  assert.match(check(h,heal,[required]),/Законы смертности/)
  editPF(h,'philosophy',mortality)
  assert.ok(check(h,heal))
  assert.equal(check(h,heal,[required]),'')
  assert.ok(check(h,'talent6478',[],{}))
  const saved=save(h)
  for(const print of [true,false])assert.match(sheet(saved,calculatePF(saved),print),/Законы смертности/)
  patron(h,'Pharasma')
  assert.equal(h.philosophy,'')
  editPF(h,'philosophy',atheist)
  assert.equal(h.philosophy,'')
  assert.equal(check(h,'talent6479'),'')
  assert.equal(check(h,'talent6496'),'')
  assert.equal(check(h,'talent6478'),'')
})

test('faith: pilgrim skill at level one returns or can be explicitly replaced',()=>{
  const h=hero('rogue'),name=abilities.talent6496[0]
  editPF(h,'trained.0','Религия')
  patron(h,'Pharasma')
  editPF(h,'skillFeat',name)
  assert.equal(h.skillFeat,name)
  patron(h,'')
  assert.notEqual(h.skillFeat,name)
  const stored=save(h)
  assert.equal(stored.pendingFeats.skillFeat,name)
  assert.match(editor(h,calculatePF(h),{step:5}),/data-action="pfFirstSkill"[^>]*aria-label="Оставить текущую"/)
  patron(stored,'Irori')
  assert.equal(stored.skillFeat,name)
  editPF(h,'skillFeat',h.skillFeat)
  patron(h,'Irori')
  assert.notEqual(h.skillFeat,name)
})

test('faith: Soul Warden needs both a listed patron and Religion or Occultism',()=>{
  const h=hero()
  let count=0
  for(const [id,d] of Object.entries(deities)){
    const ok=d.en==='Pharasma'||!!d.usher
    if(ok)count++
    assert.equal(!!soulPatron(d),ok)
    assert.equal(!check({...h,deity:id},warden,[],{'Оккультизм':1}),ok,d.name)
  }
  assert.equal(count,16)
  patron(h,'Pharasma')
  assert.match(check(h,warden,[],{}),/Оккультизм.*Религия/)
  assert.equal(check(h,warden),'')
})

test('faith: Fiend Worshipper cannot qualify itself and counts as unholy from first level',()=>{
  const h=hero()
  editPF(h,'ancestry','bugbear')
  assert.match(calculatePF(h).blocked[worship].reason,/божество/)
  patron(h,'Lao Shu Po')
  assert.match(calculatePF(h).blocked[worship].reason,/покровитель-бес/)
  patron(h,'Asmodeus')
  assert.equal(sanctity(h).trait,'')
  editPF(h,'ancestryFeat',worship)
  assert.equal(sanctity(save(h)).trait,'unholy')
  assert.match(check(h,unicorn),/нечестивом/)
  patron(h,'Pharasma')
  assert.equal(h.pendingFeats.ancestryFeat1,worship)
  assert.equal(sanctity(h).trait,'')
  assert.equal(check(h,unicorn),'')
  patron(h,'Asmodeus')
  assert.equal(h.ancestryFeat,worship)
  const holy=hero('cleric')
  editPF(holy,'ancestry','bugbear')
  patron(holy,'Pazuzu')
  editPF(holy,'sanctification','holy')
  assert.match(calculatePF(holy).blocked[worship].reason,/святом/)
  assert.equal(save({...holy,ancestryFeat:worship}).pendingFeats.ancestryFeat1,worship)
})

test('faith: Unicorn Rider excludes aberrations, skeletons and all six listed undead dedications',()=>{
  const h=hero()
  for(const [ancestry,p] of [['fleshwarp',/Аберрация/],['skeleton',/нежити/]]){
    editPF(h,'ancestry',ancestry)
    assert.match(check(h,unicorn),p)
  }
  editPF(h,'ancestry','human')
  const ids=featRules[unicorn].groups.flat().find(([t])=>t==='living')[1]
  assert.equal(ids.length,6)
  for(const id of ids)assert.match(check(h,unicorn,[id]),/нежити/)
  assert.equal(check(h,unicorn),'')
})

test('legacy faith: alignment is optional, independent of sanctification, reselect suspended dedications explicitly',()=>{
  const h=hero()
  assert.equal(Object.values(featRules).filter(r=>r.legacyFaith).length,15)
  assert.ok(legacyFaithStatus(h,classInfo(h),'evil').unknown)
  editPF(h,'picks.classFeat2',master)
  assert.equal(h.picks.classFeat2,master)
  editPF(h,'legacyAlignment','neutral')
  assert.equal(h.pendingFeats.classFeat2,master)
  assert.match(reason(h,'classFeat2',master),/злое мировоззрение/)
  assert.match(advancePicker(h,calculatePF(h),'classFeat2'),/data-key="legacyAlignment"/)
  assert.deepEqual(legacyFaithStatus(h,classInfo(h),'nonEvil'),{})
  assert.ok(legacyFaithStatus(h,classInfo(h),'good').reason)
  editPF(h,'legacyAlignment','evil')
  assert.equal(h.pendingFeats.classFeat2,master)
  assert.equal(reason(h,'classFeat2',master),'')
  editPF(h,'picks.classFeat2',master)
  assert.equal(save(h).picks.classFeat2,master)
  assert.ok(legacyFaithStatus(h,classInfo(h),'nonEvil').reason)
  const c=hero('cleric')
  patron(c,'Asmodeus')
  assert.equal(sanctity(c).trait,'unholy')
  assert.ok(legacyFaithStatus(c,classInfo(c),'evil').unknown)
  editPF(c,'legacyAlignment','good')
  assert.match(check(c,'db/xYakFeP6olBsxpZN'),/злое мировоззрение/)
  assert.equal(sanctity(c).trait,'unholy')
  assert.equal(check(c,master).includes('злое мировоззрение'),true)
})

test('legacy faith: deity and class patron are separate, marks expire with their owner',()=>{
  const h=hero('witch'),messenger='db/PiBXXCeDNQGfQVoJ'
  assert.ok(legacyFaithStatus(h,classInfo(h),'goodDeity').reason)
  assert.ok(legacyFaithStatus(h,classInfo(h),'goodPatron').unknown)
  editPF(h,'legacyPatron','no')
  assert.match(reason(h,'classFeat6',messenger),/добрый покровитель/)
  patron(h,'Irori')
  editPF(h,'deityAlignment','good')
  assert.equal(reason(h,'classFeat6',messenger),'')
  for(const print of [true,false])assert.match(sheet(h,calculatePF(h),print),/Мировоззрение божества/)
  patron(h,'Pharasma')
  assert.equal(h.deityAlignment,'')
  editPF(h,'deityAlignment','neutral')
  assert.ok(legacyFaithStatus(h,classInfo(h),'goodDeity').reason)
  editPF(h,'legacyPatron','yes')
  assert.equal(reason(h,'classFeat6',messenger),'')
  assert.equal(save(h).legacyPatron,'yes')
  editPF(h,'profession','fighter')
  assert.equal(h.legacyPatron,'')
  assert.equal(h.deityAlignment,'')
  assert.equal(featRules['db/lIpfj1JeFFS7Zn6D'].qualification,'benediction')
})

test('legacy faith: necromancy uses personal font, Bones mystery or explicit legacy wizard choice',()=>{
  const h=hero('cleric')
  patron(h,'Irori')
  editPF(h,'font','heal')
  assert.match(check(h,necromancy),/ранящим источником/)
  editPF(h,'font','harm')
  assert.equal(check(h,necromancy),'')
  doctrine(h,creed)
  assert.match(check(h,necromancy),/ранящим источником/)
  editPF(h,'profession','oracle')
  assert.ok(check(h,necromancy))
  editPF(h,'paths.oracle-mystery',paths['oracle-mystery'].find(x=>x[2]==='Bones')[0])
  assert.equal(check(h,necromancy),'')
  editPF(h,'profession','wizard')
  assert.ok(legacyFaithStatus(h,classInfo(h),'necromancy').unknown)
  editPF(h,'legacySchool','no')
  assert.match(check(h,necromancy),/школа некромантии/)
  editPF(h,'legacySchool','yes')
  assert.equal(check(save(h),necromancy),'')
  assert.equal(featRules[necromancy].qualification,'undead')
  editPF(h,'qualification.undead',0)
  assert.match(check(save(h),necromancy),/нежить/)
  editPF(h,'qualification.undead',1)
  assert.equal(check(save(h),necromancy),'')
  editPF(h,'paths.wizard-arcane-school',paths['wizard-arcane-school'].find(x=>x[0]!==h.paths['wizard-arcane-school'])[0])
  assert.equal(h.legacySchool,'')
})

test('faith: validate malformed and conflicting imports and lock edits during play',()=>{
  const h=hero('cleric')
  patron(h,'Lao Shu Po')
  const wrong=save({...h,philosophy:mortality,favoredWeapon:'attack',legacyAlignment:['good'],deityAlignment:'constructor',legacySchool:'yes',legacyPatron:'yes'})
  for(const field of ['philosophy','favoredWeapon','legacyAlignment','deityAlignment','legacySchool','legacyPatron'])assert.equal(wrong[field],'',field)
  const fallback=save({...h,deity:'__proto__',deityAlignment:'good',philosophy:'constructor'})
  assert.equal(fallback.deity,deity('Sarenrae'))
  assert.equal(fallback.deityAlignment,'')
  assert.equal(fallback.philosophy,'')
  h.log.push({id:'step'})
  editPF(h,'favoredWeapon','gear/dagger')
  assert.equal(h.favoredWeapon,'')
  editPF(h,'legacyAlignment','evil')
  assert.equal(h.legacyAlignment,'')
})
