import test from 'node:test'
import assert from 'node:assert/strict'
import {roles,skills} from '../cp2020-data.js'
import {stats,zones,budgets,limits,textLimits,isCP,createCP,readCP,changeCP,choiceOptions,careerSkills,calculateCP,skillBase,checkCP,quickStats,lifeThemes} from '../cp2020.js'
import {cpGuide} from '../cp2020-book.js'
import {ukLocations,ukRestrictions,ukRecordNote} from '../cp2020-uk.js'
import {catalog,acquire,toggleArmor,removeItem,loadAmmo,deckChange} from '../cp2020-market.js'
import {resolveShot} from '../cp2020-shooting.js'
import {trainingChange} from '../cp2020-training.js'
import {findEntries,guideFor,entryFor,ALL,SAVED} from '../book.js'
import {article,emptySystem,library,systemSwitch} from '../views.js'
import {systems} from '../pf2-views.js'
import * as cpView from '../cp2020-views.js'
import {createRed,isRed} from '../red.js'
import {importFile,readNative} from '../lss.js'

test('CP2020 native transfer keeps IP, care and style ranks in the sheet and print view',()=>{
  const h=createCP()
  h.wounds=7
  h.care={kind:'firstAid',half:true}
  h.ip=34
  h.extraStyles.judo=3
  Object.assign(h,trainingChange(h,'judo','transfer',33))
  Object.assign(h,trainingChange(h,'judo','raise'))
  const copy=readNative(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(copy,h)
  const d=calculateCP(copy)
  const live=cpView.sheet(copy,d),print=cpView.sheet(copy,d,true)
  assert.match(live,/data-action="cpTrain"/)
  assert.doesNotMatch(live,/data-action="cpNet"/)
  assert.match(live,/data-action="cpCare"/)
  assert.match(live,/data-action="cpMelee" data-value="judo"/)
  assert.match(print,/Дзюдо · 3 ОУ · \+1 за ОУ/)
  assert.match(print,/Дзюдо <small>\+4/)
  assert.doesNotMatch(print,/data-action=/)
  changeCP(copy,'role','netrunner')
  assert.match(cpView.sheet(copy,calculateCP(copy)),/data-action="cpNet"/)
})

test('CP2020 native transfer keeps the active deck, installed programs and actual spending in print',()=>{
  const h=createCP()
  changeCP(h,'role','netrunner')
  h.money=2000
  for(const id of ['deck-elysia','net-flak','net-shield','cb-wolf'])acquire(h,id,{free:true})
  const deck={active:true,mu:20,speed:4,wall:5,programs:['net-flak','net-shield']}
  Object.assign(h,deckChange(h,0,deck).changes)
  const copy=readNative(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(copy,h)
  const d=calculateCP(copy)
  const live=cpView.sheet(copy,d),print=cpView.sheet(copy,d,true)
  for(const html of [live,print]){
    assert.match(html,/Активная дека · 20 MU · Скорость \+4 · Стена 5 · Загружено · Зенитка, Щит · 2000 eb · из них за улучшения 2000 eb/)
  }
  assert.match(live,/data-action="cpDeck"[^>]+data-value="0"/)
  assert.doesNotMatch(print,/data-action=/)
})

test('CP2020 vehicle and area actions only appear on matching items and structure survives print',()=>{
  const h=createCP()
  for(const id of ['nw-wolverine','w-grenade','cb-pedicab-ride','cb-thundergod-control'])acquire(h,id,{free:true})
  h.inventory[0].structure={tracks:{max:25,left:0},engine:{max:20,left:13}}
  const copy=readNative(JSON.parse(JSON.stringify(h)))
  const d=calculateCP(copy)
  const live=cpView.sheet(copy,d),print=cpView.sheet(copy,d,true)
  assert.match(live,/data-action="cpVehicle"[^>]+data-value="0"/)
  assert.match(live,/data-action="cpArea"[^>]+data-value="w-grenade"/)
  assert.doesNotMatch(live,/data-action="cpVehicle"[^>]+data-value="[23]"/)
  for(const html of [live,print]){
    assert.match(html,/Гусеницы · 0 \/ 25 SDP/)
    assert.match(html,/двигатель · 13 \/ 20 SDP/)
  }
  assert.doesNotMatch(print,/data-action=/)
})

test('CP2020 quick rolls require nine values after rerolls, life events start at 17',()=>{
  const h=createCP(),original=structuredClone(h)
  for(const faces of [[1,2,3],Array(9).fill(2),Array(9).fill(11)]){
    assert.equal(quickStats(h,faces),false)
    assert.deepEqual(h,original)
  }
  h.luckSpent=5
  const faces=[8,10,7,5,4,3,6,9,10]
  assert.equal(quickStats(h,faces),true)
  assert.deepEqual(Object.values(h.stats),faces)
  assert.deepEqual(calculateCP(h).budgets.stats,[62,62])
  assert.equal(h.luckSpent,3)
  assert.deepEqual(readCP(h),h)
  assert.match(lifeThemes([3,4,6,7,8,9]),/^17 · Риск.*\n18 · Друзья.*\n19 · Друзья.*\n20 · Романтическая.*\n21 · Романтическая.*\n22 · Спокойный/)
})

test('CP2020 has its own searchable offline catalog, linked articles and bookmarks',()=>{
  const {book}=cpGuide
  assert.deepEqual(cpGuide.sectionCounts,[10,93,71,catalog.size,77,10,21,130,14,542,18,30])
  assert.equal(cpGuide.sectionCounts.reduce((n,x)=>n+x),book.size)
  assert.equal(findEntries(3,'',{edition:'Chromebook № 1'},new Set(),cpGuide).length,330)
  assert.equal(findEntries(3,'',{kind:'Оружие'},new Set(),cpGuide).length,144)
  assert.equal(findEntries(3,'BudgetArms C-13',{group:'Лёгкие пистолеты'},new Set(),cpGuide)[0].itemId,'w-budgetarms-c13')
  for(const [key,e] of book){
    assert.equal(guideFor(key),cpGuide)
    assert.equal(entryFor(key),e)
    for(const link of e.related)assert.ok(book.has(link),link)
    const html=article(key)
    assert.match(html,/Cyberpunk 2020 · (Основная книга|Chromebook № 1|Грубое руководство по Великобритании|Зелёная война|Все рушится|Путеводитель по Европе|Северо-Западный проход|Путеводитель по Найт-Сити|Евротур), с\./)
    if(e.itemId)assert.equal(e.publication,catalog.get(e.itemId).edition+', с. '+catalog.get(e.itemId).page)
    assert.doesNotMatch(html,/dnd\.su|Cyberpunk RED|адаптация 5e14|undefined/)
  }
  assert.equal(findEntries(ALL,'чувство боя',{},new Set(),cpGuide)[0].key,'cp2020/skill/combatSense')
  assert.equal(findEntries(1,'',{group:'Особая способность'},new Set(),cpGuide).length,10)
  assert.deepEqual(findEntries(SAVED,'',{},new Set(['cp2020/role/solo','red/role/solo']),cpGuide),[book.get('cp2020/role/solo')])
})

test('CP2020 firearm links, separate magazines and jam state survive export and print without controls',()=>{
  const h=createCP()
  for(const id of ['w-sword','w-militech-ronin','w-militech-ronin','w-ammo-rifle'])acquire(h,id,{free:true})
  loadAmmo(h,1,'w-ammo-rifle',12)
  loadAmmo(h,2,'w-ammo-rifle',35)
  Object.assign(h,resolveShot(h,1,{mode:'auto',rounds:10},{face:1,extra:3}).changes)
  const restored=readCP(JSON.parse(JSON.stringify(h)))
  const d=calculateCP(restored),screen=cpView.sheet(restored,d),paper=cpView.sheet(restored,d,true)
  assert.deepEqual(restored,h)
  assert.equal((screen.match(/data-action="cpShoot"/g)||[]).length,2)
  assert.doesNotMatch(paper,/data-action="cpShoot"/)
  for(const page of [screen,paper]){
    assert.match(page,/Заклинило · Магазин 2 \/ 35 · Патроны для штурмовой винтовки/)
    assert.match(page,/Магазин 35 \/ 35/)
    assert.match(page,/Осталось с учётом заряженных · 90/)
  }
  const links=id=>cpGuide.book.get('cp2020/'+id).related
  for(const id of ['skill/rifle','item/w-militech-ronin','item/w-sternmeyer-stakeout-10'])
    assert.ok(links(id).includes('cp2020/rule/shooting'))
  assert.ok(links('item/w-militech-ronin').includes('cp2020/rule/automatic'))
  assert.ok(links('item/w-sternmeyer-stakeout-10').includes('cp2020/rule/shotgun'))
  assert.ok(!links('item/w-sword').includes('cp2020/rule/shooting'))
})

test('Britain search covers places inside regions, local press, factions and the tribes',()=>{
  const search=(q,group)=>findEntries(4,q,{group},new Set(),cpGuide)
  assert.equal(findEntries(3,'',{edition:'Грубое руководство по Великобритании'},new Set(),cpGuide).length,71)
  assert.equal(search('','Номады').length,14)
  assert.equal(search('','Регионы').length,18)
  assert.equal(search('','Организации').length,16)
  assert.equal(search('Труро','Регионы')[0].key,'cp2020/uk/devon')
  assert.equal(search('Уайтчепел','Районы Лондона')[0].key,'cp2020/uk/east-end')
  assert.match(article('cp2020/uk/devon'),/Труро.*5-3-4/s)
  assert.match(article('cp2020/uk/press'),/Гардиан/)
  assert.match(article('cp2020/uk/central-london'),/Оружие и броня запрещены/)
  assert.ok(cpGuide.book.get('cp2020/role/nomad').related.includes('cp2020/uk/nomads'))
})

test('UK location codes resolve to their own articles and preserve local variations',()=>{
  assert.equal(ukLocations.size,86)
  for(const {article:id,name,code} of ukLocations.values()){
    const e=cpGuide.book.get('cp2020/uk/'+id)
    assert.ok(e.related.includes('cp2020/uk/code'),name)
    assert.ok(e.full.includes(code)||e.fields['Код преступлений']===code,name)
    assert.match(code,/^[0-5]-[1-5]-([1-5]|\(3\)4)$/)
    assert.ok(Object.values(ukRestrictions(code)).every(Boolean))
  }
  assert.equal(ukLocations.get('belfast').code,'0-5-1')
  assert.equal(ukLocations.get('northern-ireland').code,'0-5-5')
  assert.match(ukRestrictions(ukLocations.get('bristol').code).Полиция,/\(3\)4/)
  assert.match(ukRestrictions('0-5-1').Закон,/свободного огня/)
  assert.match(ukRestrictions('3-4-2').Закон,/группы III\./)
  assert.match(ukRecordNote(3),/группа III/)
  assert.doesNotMatch(ukRecordNote(10),/казнь/)
  assert.match(ukRecordNote(11),/казнь/)
})

test('UK campaign state is optional, validated, printed and independent of core rules',()=>{
  const h=createCP(),normal=calculateCP(h)
  const legacy={...h}
  delete legacy.ukPlace
  delete legacy.ukRecord
  assert.deepEqual(readNative(legacy),h)
  assert.doesNotMatch(cpView.sheet(h,normal,true),/СУС/)
  changeCP(h,'ukPlace','truro')
  changeCP(h,'ukRecord',4)
  assert.deepEqual(calculateCP(h),normal)
  assert.match(cpView.sheet(h,normal,true),/Труро · 5-3-4.*СУС · 4/s)
  assert.match(cpView.sheet(h,normal),/cp2020\/uk\/devon/)
  assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
  for(const ukPlace of [null,1,{},'constructor','unknown','<script>']){
    changeCP(h,'ukPlace',ukPlace)
    assert.equal(h.ukPlace,'truro')
    assert.throws(()=>readCP({...h,ukPlace}))
  }
  for(const ukRecord of [null,-1,0.5,'1',10000])assert.throws(()=>readCP({...h,ukRecord}))
  changeCP(h,'ukPlace','')
  assert.equal(h.ukRecord,4)
  assert.match(cpView.sheet(h,normal,true),/Великобритания.*СУС · 4/s)
})

test('CP2020 opens and prints all roles and keeps the library separate from RED',()=>{
  assert.match(systems(),/data-action="createCP" data-value="cp2020"/)
  assert.match(systemSwitch('cp2020'),/Cyberpunk 2020 · Переключить систему/)
  assert.match(emptySystem(false,cpGuide),/Cyberpunk 2020.*createCP.*refType/s)
  const h=createCP(),red=createRed()
  h.name='<Имя>'
  h.notes='</textarea><script>alert()</script>'
  red.name='Другая система'
  const html=library([['a',h],['b',red]],'a',false,'Cyberpunk 2020')
  assert.match(html,/&lt;Имя&gt;.*Cyberpunk 2020 · Соло/s)
  assert.doesNotMatch(html,/Другая система|undefined|<Имя>/)
  for(const role of Object.keys(roles)){
    h.role=role
    const d=calculateCP(h)
    for(const step of [0,1,2,3,4,5,8]){
      const body=cpView.editor(h,d,{step})
      assert.doesNotMatch(body,/undefined|NaN|<script>|<Имя>|data-action="red/)
      if(step===8)assert.match(body,/&lt;script&gt;/)
    }
    const print=cpView.sheet(h,d,true)
    assert.match(print,/&lt;Имя&gt;.*&lt;script&gt;/s)
    assert.doesNotMatch(print,/<button|<select|<textarea|<script>/)
  }
})

test('CP2020 has nine stats, ten role abilities, 82 core skills and Culture from Chromebook',()=>{
  assert.deepEqual(Object.keys(stats).sort(),['attr','body','cool','emp','int','luck','ma','ref','tech'])
  assert.equal(Object.keys(roles).length,10)
  const special=Object.keys(skills).filter(k=>skills[k].special)
  assert.equal(special.length,10)
  assert.equal(Object.keys(skills).length-special.length,83)
  assert.equal(skills.culture.stat,'emp')
  assert.equal(cpGuide.book.get('cp2020/skill/culture').publication,'Chromebook № 1, с. 74')
  assert.deepEqual(new Set(Object.values(roles).map(r=>r.skills[0])),new Set(special))
  for(const [id,s] of Object.entries(skills)){
    assert.ok(s.name&&s.text,id)
    if(id!=='combatSense')assert.ok(Object.hasOwn(stats,s.stat),id)
  }
  for(const role of Object.keys(roles)){
    const h=createCP()
    changeCP(h,'role',role)
    if(role==='media')changeCP(h,'choice.0','interview')
    const {career,pickup}=calculateCP(h)
    assert.equal(career.length,10,role)
    assert.equal(new Set(career).size,10,role)
    assert.ok(career.slice(1).every(k=>!skills[k].special),role)
    assert.ok(pickup.every(k=>!skills[k].special&&!career.includes(k)),role)
    assert.equal(pickup.length,74,role)
    assert.deepEqual(readCP(h),h)
  }
})

test('Chromebook groups include searchable fields and links without applying vehicle SP or chip bonuses to the hero',()=>{
  const search=(group,q='')=>findEntries(3,q,{group,edition:'Chromebook № 1'},new Set(),cpGuide)
  for(const [group,count] of Object.entries({'Транспорт':18,'Услуги':39,'Киберчипы':37,'Жильё':23,'Программы':9})){
    assert.equal(search(group).length,count,group)
  }
  assert.equal(search('Транспорт','210 миль')[0].itemId,'cb-bmw-9018s')
  assert.equal(search('Программы','11 MU')[0].itemId,'cb-psychodrome')
  assert.match(article('cp2020/item/cb-chip-visual-police'),/TimesSquare Plus/)
  const h=createCP()
  h.money=110000
  for(const id of ['cb-bmw-9018s','cb-chip-business','cb-chip-tourist','cb-security-apartments'])acquire(h,id)
  const d=calculateCP(h)
  assert.equal(d.protection.torso,0)
  assert.equal(d.loss,0)
  assert.equal(skillBase(h,d,'culture'),h.stats.emp)
  changeCP(h,'ranks.culture',3)
  assert.equal(skillBase(h,calculateCP(h),'culture'),h.stats.emp+3)
  assert.deepEqual(readCP(h),h)
  assert.match(cpView.sheet(h,calculateCP(h),true),/Культура.*BMW 9018s.*SP 24.*SDP 90/s)
})

test('Chromebook programs record the MU ruling per copy and keep ambiguous sizes outside the known total',()=>{
  const h=createCP()
  h.money=10000
  acquire(h,'cb-wolf',{qty:2})
  acquire(h,'cb-fatal-attractor',{mu:10})
  acquire(h,'cb-fatal-attractor',{qty:2})
  acquire(h,'cb-bunnies')
  assert.equal(h.money,4310)
  const restored=importFile(JSON.stringify(h)).hero
  assert.deepEqual(restored,h)
  assert.equal(restored.inventory[1].mu,10)
  for(const print of [true,false]){
    const body=cpView.sheet(restored,calculateCP(restored),print)
    assert.match(body,/25 MU · без указанного объёма ещё 2/)
    assert.doesNotMatch(body,/undefined|NaN/)
  }
  removeItem(restored,1,true)
  assert.equal(restored.money,5060)
  assert.match(cpView.sheet(restored,calculateCP(restored)),/15 MU/)
})

test('CP2020 keeps the 40 career points separate from INT + REF when choices change',()=>{
  const h=createCP()
  h.ranks={combatSense:7,awareness:5,brawling:4,martialArts:2,handgun:9}
  assert.deepEqual(calculateCP(h).budgets,{stats:[60,60],career:[25,40],pickup:[2,15]})
  assert.deepEqual(choiceOptions('solo'),['brawling','martialArts'])
  changeCP(h,'choice.0','martialArts')
  changeCP(h,'stats.int',9)
  assert.deepEqual(calculateCP(h).budgets,{stats:[62,60],career:[23,40],pickup:[4,17]})
  changeCP(h,'role','cop')
  assert.deepEqual(calculateCP(h).budgets.career,[18,40])
  assert.deepEqual(calculateCP(h).budgets.pickup,[2,17])
  changeCP(h,'role','solo')
  assert.equal(careerSkills(h)[3],'martialArts')
  assert.equal(h.ranks.combatSense,7)
})

test('CP2020 Techies choose three distinct TECH skills and Media supply a missing tenth skill',()=>{
  const h=createCP()
  changeCP(h,'role','techie')
  const options=choiceOptions(h.role)
  assert.ok(options.every(k=>skills[k].stat==='tech'&&!skills[k].special&&!roles.techie.skills.includes(k)))
  changeCP(h,'choice.0','firstAid')
  for(const value of ['firstAid','awareness','medicalTech','basicTech','rifle',''])changeCP(h,'choice.1',value)
  assert.equal(h.choices.techie[0],'firstAid')
  assert.equal(new Set(careerSkills(h)).size,10)
  assert.ok(h.choices.techie.every(k=>options.includes(k)))
  changeCP(h,'role','media')
  assert.equal(careerSkills(h).length,9)
  assert.match(calculateCP(h).issues.join(' '),/десятый/)
  changeCP(h,'choice.0','interview')
  assert.equal(careerSkills(h).length,10)
  assert.ok(!calculateCP(h).pickup.includes('interview'))
  changeCP(h,'choice.0','')
  assert.ok(calculateCP(h).pickup.includes('interview'))
})

test('CP2020 movement, load, damage reduction and Humanity apply the core table thresholds',()=>{
  const h=createCP()
  for(const [body,btm] of [[2,0],[3,1],[4,1],[5,2],[7,2],[8,3],[9,3],[10,4]]){
    changeCP(h,'stats.body',body)
    const d=calculateCP(h)
    assert.deepEqual([d.carry,d.lift,d.btm],[body*10,body*40,btm])
  }
  changeCP(h,'stats.ma',9)
  assert.deepEqual([calculateCP(h).run,calculateCP(h).jump],[27,6])
  h.ranks.interview=3
  for(const [loss,emp] of [[9,6],[10,5],[19,5],[20,4],[60,0],[61,0]]){
    changeCP(h,'loss',loss)
    const d=calculateCP(h)
    assert.equal(d.humanity,60-loss)
    assert.equal(d.current.emp,emp)
    assert.equal(skillBase(h,d,'interview'),emp+3)
    assert.equal(h.stats.emp,6)
  }
  assert.match(calculateCP(h).issues.join(' '),/киберпсихоз/)
})

test('CP2020 wound boxes adjust REF, INT, COOL and save targets without changing creation points',()=>{
  const h=createCP()
  Object.assign(h.stats,{body:10,ref:9,int:7,cool:5})
  h.ranks={combatSense:4,awareness:3,handgun:2}
  const before=structuredClone(h.stats)
  for(const [boxes,label,ref,int,cool,stun,death] of [
    [0,'Без ранений',9,7,5,10,null],[4,'Лёгкое',9,7,5,10,null],
    [5,'Серьёзное',7,7,5,9,null],[8,'Серьёзное',7,7,5,9,null],
    [9,'Критическое',5,4,3,8,null],[12,'Критическое',5,4,3,8,null],
    [13,'Смертельное 0',3,3,2,7,10],[17,'Смертельное 1',3,3,2,6,9],
    [40,'Смертельное 6',3,3,2,1,4]
  ]){
    changeCP(h,'wounds',boxes)
    const d=calculateCP(h)
    assert.deepEqual([d.wound,d.current.ref,d.current.int,d.current.cool,d.stun,d.death],[label,ref,int,cool,stun,death])
    assert.equal(d.initiative,ref+4)
    assert.equal(skillBase(h,d,'awareness'),int+3+4)
    assert.equal(skillBase(h,d,'handgun'),ref+2)
    assert.deepEqual(d.budgets.pickup,[0,16])
    assert.deepEqual(h.stats,before)
  }
  changeCP(h,'role','nomad')
  assert.equal(skillBase(h,calculateCP(h),'awareness'),6)
  assert.equal(calculateCP(h).initiative,3)
  Object.assign(h.stats,{body:2,ref:2})
  changeCP(h,'wounds',5)
  assert.equal(calculateCP(h).current.ref,1)
  changeCP(h,'wounds',40)
  assert.equal(calculateCP(h).stun,1)
  assert.equal(calculateCP(h).death,1)
})

test('CP2020 skill synergies and prerequisites use the trained ranks at their exact thresholds',()=>{
  const h=createCP()
  h.role='rockerboy'
  h.ranks={charismaticLeadership:4,survival:1,oratory:5,zoology:7}
  const base=k=>skillBase(h,calculateCP(h),k)
  assert.equal(base('charismaticLeadership'),11)
  assert.equal(base('survival'),8)
  changeCP(h,'ranks.oratory',6)
  changeCP(h,'ranks.zoology',8)
  assert.equal(base('charismaticLeadership'),12)
  assert.equal(base('survival'),9)
  assert.equal(base('awareness'),7)
  Object.assign(h.ranks,{physics:1,math:3,pharmaceuticals:1,chemistry:3})
  const issues=()=>calculateCP(h).issues.join(' ')
  assert.match(issues(),/математика/)
  assert.match(issues(),/химия/)
  changeCP(h,'ranks.math',4)
  changeCP(h,'ranks.chemistry',4)
  assert.doesNotMatch(issues(),/математика|химия/)
})

test('CP2020 salary follows the active special ability and never credits the wallet automatically',()=>{
  const h=createCP()
  assert.equal(calculateCP(h).salary,0)
  for(const [rank,salary] of [[1,2000],[5,2000],[6,3000],[7,4500],[8,7000],[9,9000],[10,12000]]){
    changeCP(h,'ranks.combatSense',rank)
    assert.equal(calculateCP(h).salary,salary)
  }
  changeCP(h,'role','medtech')
  assert.equal(calculateCP(h).salary,0)
  changeCP(h,'ranks.medicalTech',10)
  assert.equal(calculateCP(h).salary,15000)
  assert.equal(h.money,0)
})

test('CP2020 checks meet the target on a tie, add a second d10 on ten and fumble on one',()=>{
  assert.deepEqual(checkCP(6,15,9),{total:15,success:true,fumble:null})
  assert.equal(checkCP(6,15,8).success,false)
  assert.deepEqual(checkCP(6,25,10,10),{total:26,success:true,fumble:null})
  assert.deepEqual(checkCP(20,15,1,9),{total:21,success:false,fumble:9})
  for(const args of [[0],[11],[2.5],[1],[10],[10,11],[1,0],[10,'6']])assert.throws(()=>checkCP(6,15,...args))
})

test('CP2020 edits respect field precision and lowering Luck caps the amount already spent',()=>{
  const h=createCP()
  assert.deepEqual(budgets,[50,60,70,75,80])
  assert.equal(Object.keys(zones).length,6)
  for(const [field,[min,max]] of Object.entries({...limits,'stats.body':[2,10],'armor.head':[0,999],'ranks.rifle':[0,10]})){
    const get=()=>field.split('.').reduce((value,k)=>value[k],h)??0
    changeCP(h,field,min)
    assert.equal(get(),min,field)
    changeCP(h,field,max)
    const invalidStep=field==='money'?0.001:field==='loss'?0.25:0.5
    for(const n of [min-1,max+1,min+invalidStep,NaN,String(min)])changeCP(h,field,n)
    assert.equal(get(),max,field)
  }
  changeCP(h,'ranks.rifle',0)
  assert.ok(!Object.hasOwn(h.ranks,'rifle'))
  h.luckSpent=5
  changeCP(h,'stats.luck',3)
  assert.equal(h.luckSpent,3)
  assert.equal(calculateCP(h).luck,0)
  assert.deepEqual(readCP(h),h)
})

test('CP2020 legacy equipment notes, manual SP and humanity survive catalog purchases and JSON export',()=>{
  const file=createCP()
  delete file.inventory
  for(const k in file.armor)file.armor[k]=0
  Object.assign(file,{money:2000,loss:9,gear:'Старая винтовка',chrome:'Прицел'})
  file.armor.torso=13
  const h=readNative(file)
  assert.deepEqual(h.inventory,[])
  changeCP(h,'money',2000.25)
  changeCP(h,'loss',9.5)
  acquire(h,'g-maglev',{qty:3})
  acquire(h,'a-medium-jacket')
  toggleArmor(h,1)
  acquire(h,'c-chemskin',{},()=>3)
  const restored=importFile(JSON.stringify(h)).hero
  assert.deepEqual(restored,h)
  assert.equal(h.money,1599.5)
  const d=calculateCP(restored)
  assert.deepEqual([d.loss,d.humanity,d.current.emp,d.current.ref],[11,49,5,7])
  assert.deepEqual([d.protection.torso,d.protection.leftArm,d.armor.sp.torso],[13,18,18])
  assert.equal(restored.gear,file.gear)
  assert.equal(restored.chrome,file.chrome)
  changeCP(restored,'armor.torso',0)
  assert.equal(calculateCP(readCP(restored)).protection.torso,0)
  changeCP(restored,'armor.torso',null)
  assert.equal(calculateCP(restored).protection.torso,18)
  removeItem(restored,2)
  assert.equal(restored.loss,11)
  assert.equal(calculateCP(restored).humanity,49)
  assert.throws(()=>readNative({...h,inventory:[{id:'unknown',paid:0}]}),/Cyberpunk 2020/)
  assert.throws(()=>readNative({...h,inventory:null}),/Cyberpunk 2020/)
  const print=cpView.sheet(h,d,true)
  assert.match(print,/Средняя броне-куртка.*Хим-кожа.*Старая винтовка/s)
  assert.doesNotMatch(print,/undefined|NaN|<button|<input|<textarea/)
})

test('CP2020 permanent implants, layers and wounds update checks without changing creation points',()=>{
  const h=createCP()
  h.ranks.combatSense=4
  h.stats.body=10
  const before=calculateCP(h)
  for(const id of ['a-light-jacket','a-medium-jacket']){
    acquire(h,id,{free:true})
    toggleArmor(h,h.inventory.length-1)
  }
  for(const id of ['c-neural-processor','c-kerenzikov','c-grafted-muscle','c-biomonitor','cb-forked-tongue'])acquire(h,id,{free:true,level:2},()=>2)
  h.wounds=9
  const d=calculateCP(h)
  assert.deepEqual(d.budgets,before.budgets)
  assert.deepEqual([d.armor.ev,d.current.ref,d.initiative,skillBase(h,d,'handgun')],[2,3,9,3])
  assert.deepEqual([d.current.body,d.btm,d.lift,d.stun],[12,5,480,10])
  assert.equal(skillBase(h,d,'resist'),d.current.cool+2)
  assert.equal(skillBase(h,d,'persuasion'),d.current.emp+1)
  assert.deepEqual(calculateCP(readCP(h)),d)
  assert.match(cpView.sheet(h,d),/Керезников/)
})

test('CP2020 RealSkinn can offset one limb per covering and a frame affects loads without changing saves',()=>{
  const h=createCP()
  h.loss=4
  const add=(id,face)=>acquire(h,id,{free:true},()=>face)
  add('c-neural-processor',6)
  add('c-realskinn',6)
  add('c-realskinn',6)
  assert.equal(calculateCP(h).loss,10)
  add('c-cyberarm',1)
  assert.equal(calculateCP(h).loss,10)
  add('c-cyberleg',4)
  assert.equal(calculateCP(readCP(h)).loss,15)
  removeItem(h,4)
  assert.equal(calculateCP(h).loss,15)
  add('c-frame-omega',3)
  assert.throws(()=>add('c-frame-beta',2))
  const d=calculateCP(readCP(h))
  assert.deepEqual([d.carry,d.lift,d.stun,d.current.body,d.current.ref],[160,800,8,8,7])
})

test('CP2020 native JSON round-trips independently of RED, including draft choices and play state',()=>{
  const h=createCP(),red=createRed()
  assert.ok(isCP(h)&&!isRed(h)&&isRed(red)&&!isCP(red))
  Object.assign(h,{name:'Чайка',role:'media',notes:'<текст>\nвторая строка',wounds:9,loss:12,luckSpent:3})
  h.armor.leftLeg=13
  h.ranks.credibility=5
  h.choices.solo[0]='martialArts'
  for(const file of [h,red]){
    assert.deepEqual(importFile('\uFEFF'+JSON.stringify(file)),{native:true,hero:file})
    assert.deepEqual(readNative(file),file)
  }
  const restored=readNative({...h,job:0,skills:red.skills,rank:4})
  assert.deepEqual(restored,h)
  restored.choices.solo[0]='brawling'
  restored.stats.body=10
  assert.equal(h.choices.solo[0],'martialArts')
  assert.equal(h.stats.body,8)
  assert.throws(()=>readCP(red),/Cyberpunk 2020/)
  assert.throws(()=>readNative({...red,system:'cp2020'}),/Cyberpunk 2020/)
  assert.throws(()=>readNative({...h,system:'red'}),/Cyberpunk RED/)
})

test('CP2020 rejects malformed saves before fallback to foreign character formats',()=>{
  const h=createCP()
  for(const patch of [
    {version:2},{role:'__proto__'},{notes:{}},{name:'a'.repeat(textLimits.name+1)},
    {portraitHidden:1},{portrait:'https://example.org/a.png'},{portrait:'data:image/svg+xml;base64,QQ=='},
    {budget:91},{luckSpent:7},{wounds:-1},{wounds:41},{loss:0.1},{money:'8'},
    {stats:{}},{stats:{...h.stats,ref:1}},{armor:[]},{armor:{...h.armor,head:1000}},
    {ranks:null},{ranks:{constructor:1}},{ranks:{rifle:11}},{ranks:{combatSense:1.5}},
    {choices:{}},{choices:{...h.choices,solo:['rifle']}},{choices:{...h.choices,media:['authority']}},
    {choices:{...h.choices,techie:['weaponsmith','weaponsmith','firstAid']}}
  ]){
    const file={...h,...patch,job:0}
    assert.throws(()=>readNative(file),/Cyberpunk 2020/)
    assert.throws(()=>importFile(JSON.stringify(file)),/Cyberpunk 2020/)
  }
})
