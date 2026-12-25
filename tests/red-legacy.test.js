import test from 'node:test'
import assert from 'node:assert/strict'
import {importFile} from '../lss.js'
import {bankTransfer,calculateRed,createRed,readRed,roles} from '../red.js'
import {legacyRed} from '../red-legacy.js'
import {pdfValues} from '../red-pdf-values.js'

function character(){
  return {
    id:'char-1',name:'Джун',handle:'Тень',role:'Netrunner',roleRank:4,
    stats:{INT:6,REF:7,DEX:6,TECH:5,COOL:6,WILL:6,LUCK:6,MOVE:6,BODY:6,EMP:6},
    hpCurrent:30,humanityCurrent:46,luckCurrent:3,cashEb:500,bankEb:1200,ip:30,reputation:2,
    armor:{body:{name:'Куртка',location:'body',spMax:11,spCurrent:8,penalty:0}},
    weapons:[{name:'Пистолет',category:'Heavy Pistol',damage:'3d6',standardRof:2,magCapacity:8,currentAmmo:5,skillId:'handgun'}],
    gear:[{name:'Запас',quantity:7,storage:'home'}],
    cyberware:[{id:'p',catalogId:'cat-cyber-16',name:'Interface Plugs',installedIn:['n:neural'],isInstalled:true},
      {id:'n',catalogId:'cat-cyber-12',name:'Neural Link',installedIn:['body:neural'],isInstalled:true}],
    cyberdeck:{name:'Кирама',isOwned:true,slotsMax:7,hardwareSlotsUsed:1,installedHardware:['Диск']},
    programs:[{name:'Кот',category:'Booster',rezMax:7,rezCurrent:3,isInstalled:true}],
    criticalInjuries:[{rollNumber:5,location:'head',isActive:true},{rollNumber:2,location:'body',isActive:false}],
    skills:[{id:'handgun',nameRu:'Короткоствольное оружие',level:5},{id:'language_streetslang',nameRu:'Язык: Уличный слэнг',level:4}],
    lifepath:{culturalOrigin:'Европа',languages:'Русский',personality:'Спокоен',friendEntries:['Ким'],
      enemyEntries:[{who:'Рой',why:'Долг',resources:'Банда',response:'Месть'}],tragicLoveAffairs:'Уехал',roleLifepathNotes:'Сеть'},
    dossier:{contacts:[{id:'npc',kind:'ally',name:'Ким',details:'Соло'}],missions:[{id:'a',contact:'npc',title:'Рейд',done:false,details:''}]},
    notes:'Кодовое слово',session:'Крыши',journal:[{at:123,kind:'note',title:'Запись'}]
  }
}

test('RED previous single-character export survives native JSON and transfers resources only once',()=>{
  const old=character(),result=importFile('\uFEFF'+JSON.stringify(old))
  assert.equal(result.legacyRed,true)
  const h=result.hero,d=calculateRed(h)
  assert.deepEqual(result.warnings,[])
  assert.equal(h.name,'Джун «Тень»')
  assert.deepEqual([h.money,h.bank,h.ip,h.reputation,d.humanity,d.current,d.luck],[500,1200,30,2,46,30,3])
  assert.deepEqual(h.kit,{link:1,plugs:1})
  assert.deepEqual(h.granted,h.kit)
  assert.deepEqual(h.trauma.wounds,{'head.5':false})
  assert.equal(h.skills['Короткоствольное оружие'],5)
  assert.equal(h.skills['Язык (уличный сленг)'],4)
  assert.equal(h.custom[0].ammo,5)
  assert.equal(h.custom[1].storage,'home')
  assert.equal(h.wear.body,3)
  assert.equal(h.net.loadout[0].rez,3)
  assert.equal(h.dossier.missions[0].contact,h.dossier.contacts[0].id)
  assert.equal(h.dossier.journal[0].title,'Запись')
  assert.equal(h.notes,old.notes)
  assert.deepEqual(importFile(JSON.stringify(h)),{native:true,hero:h})
  const {values,extra}=pdfValues(h)
  assert.equal(values['Враг_1'],'Рой')
  assert.equal(values['Друг_1'],'Ким')
  assert.equal(values['Роман_1'],'Уехал')
  assert.match(values['Культурные_корни'],/Русский/)
  assert.match(extra.join(' '),/1200 eb/)
})

test('RED previous export opens each vehicle in the garage and reports unparseable records',()=>{
  const old=character()
  old.vehicles=[
    {catalogId:'veh-ground-15',name:'Кавказ',model:'Волков',sdpCurrent:38,sdpMax:55,armorSp:0,
      speedCombat:'20 СКО',speedNarrative:'161 км/ч',seats:4,costEb:41000,upgrades:['NOS'],notes:'Под мостом'},
    {name:'Аэрозеп',category:'Air',sdpMax:96,seats:'2 на комнату',speedCombat:'20 СКО',upgrades:['Лебёдка']},
    {name:'Фургон',sdpMax:0,notes:'Параметры у рефери'}
  ]
  const {hero:h,warnings}=importFile(JSON.stringify(old))
  assert.equal(warnings.length,1)
  assert.match(warnings[0],/заметках.*Транспорт «Фургон»/)
  assert.match(h.notes,/Фургон.*Параметры у рефери/)
  assert.equal(h.money,old.cashEb)
  const [a,b]=h.fleet.garage
  assert.deepEqual([a.id,a.notes,a.damage,a.spec.hp,a.tuning],['bcVolkov','Под мостом',17,55,['nos']])
  assert.deepEqual([b.spec.seats,b.spec.type,b.tuning],['2 на комнату','air',[{text:'Лебёдка'}]])
  assert.equal(pdfValues(h).pages.transport,2)
  assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
})

test('RED backup selection uses original indices, every role and separate copies',()=>{
  const list=[null,...Object.keys(roles).map(role=>({...character(),role:role[0].toUpperCase()+role.slice(1)}))]
  const data=JSON.stringify(list),result=importFile(data)
  assert.equal(result.choices.length,10)
  assert.equal(result.choices[0].index,1)
  for(const {index} of result.choices){
    const imported=importFile(data,{legacyIndex:index})
    assert.equal(imported.hero.role,list[index].role.toLowerCase())
    assert.equal(imported.backup,true)
    assert.deepEqual(readRed(imported.hero),imported.hero)
  }
  assert.throws(()=>importFile(data,{legacyIndex:0}))
  assert.throws(()=>importFile(data,{legacyIndex:20}))
  assert.equal(legacyRed({...character(),system:'red'}),null)
  assert.throws(()=>importFile(JSON.stringify({...character(),system:'red'})))
  assert.equal(legacyRed({role:'Solo',name:'x'}),null)
  assert.throws(()=>legacyRed({...character(),cyberware:[null]}))
})

test('RED imported chrome honors sided hosts and does not duplicate its built-in weapon',()=>{
  const old=character()
  old.cyberware.push({id:'arm',name:'Киберрука',installedIn:['body:right-arm']},
    {id:'r',name:'Потрошители',installedIn:['arm:arm']},
    {id:'u',name:'Прототип',description:'Скрытый',installedIn:['body:internal']})
  old.weapons.push({...old.weapons[0],sourceCyberwareId:'r',name:'Потрошители'})
  const {hero:h,warnings}=legacyRed(old)
  assert.equal(h.kit['arm.armR'],1)
  assert.equal(h.kit['rippers.armR'],1)
  assert.equal(h.custom.filter(v=>v.kind==='weapon').length,1)
  assert.match(h.implants,/Прототип.*Скрытый/)
  assert.match(warnings.join(' '),/Прототип/)
  assert.equal(calculateRed(h).humanity,46)
})

test('RED role allocation, displaced values and external portraits are handled explicitly',()=>{
  const old=character()
  old.stats.REF=9
  old.role='Solo'
  old.roleAbilities={solo:{precisionAttack:3,initiativeReaction:1},generic:{details:'Агент 8'}}
  old.martialArtsLevels={Judo:4}
  old.statMods={DEX:-1}
  old.avatarUrl='https://invalid.example/photo.png'
  old.hpCurrent=0
  old.deathSavePenalties=2
  const {hero:h,warnings}=legacyRed(old)
  assert.equal(h.stats.РЕФ,8)
  assert.equal(h.portrait,'')
  assert.match(warnings.join(' '),/Портрет/)
  assert.match(h.notes,/РЕФ.*9/)
  assert.match(h.notes,/ЛВК -1/)
  assert.equal(h.skills['Боевые искусства (Дзюдо)'],4)
  assert.match(h.path,/Агент 8/)
  assert.deepEqual(h.training.solo,{initiative:1,precision:1})
  assert.equal(h.trauma.penalty,2)
  assert.equal(calculateRed(h).current,0)
})

test('RED banking cannot mint cash and older native heroes start without a balance',()=>{
  const h=createRed()
  delete h.bank
  assert.equal(readRed(h).bank,0)
  assert.throws(()=>readRed({...h,bank:-1}))
  const hero=legacyRed(character()).hero
  assert.ok(bankTransfer(hero,-1201))
  assert.ok(bankTransfer(hero,501))
  assert.ok(bankTransfer(hero,1.5))
  assert.equal(bankTransfer(hero,-1200),'')
  assert.deepEqual([hero.money,hero.bank],[1700,0])
  assert.equal(bankTransfer(hero,900),'')
  assert.deepEqual([hero.money,hero.bank],[800,900])
  assert.deepEqual(readRed(hero),hero)
})

test('RED previous wizard keeps its native language, shared deck, glasses and subdermal wear',()=>{
  const old=character()
  old.lifepath.languages='Streetslang, Кри'
  old.skills.push({id:'language_cultural',nameRu:'Язык: Кри',level:6})
  old.housing='Контейнер (1 000 eb/мес)'
  old.rentDueEb=1000
  old.lifestyle='На хороших полуфабрикатах (600 eb/мес)'
  old.cyberware.push({name:'Subdermal Armor (Подкожная броня)',armorSpCurrent:{head:9,body:7}},
    {catalogId:'cat-cyber-31',name:'Cybereye'},{catalogId:'cat-cyber-38',name:'MicroOptics'})
  old.gear.push({id:'gear-wiz-2',name:'Cyberdeck (7 slots)',category:'Cyberdeck',quantity:1},
    {name:'Virtuality Goggles',quantity:1},{name:'Agent',quantity:1})
  const {hero:h,warnings}=legacyRed(old)
  assert.ok(warnings.some(w=>w.includes('Левый глаз')))
  assert.equal(h.kit['micro.eyeL'],1)
  assert.equal(h.kit.vr,1)
  assert.equal(h.kit.agent,1)
  assert.equal(h.custom.length,3)
  assert.equal(h.housing.home,'container')
  assert.equal(h.housing.lifestyle,'good')
  assert.equal(h.life.languageOther.text,'Кри')
  assert.match(h.roots,/Streetslang/)
  assert.equal(h.skills['Язык (культурные корни)'],6)
  assert.deepEqual([h.wear.skinHead,h.wear.skinBody],[2,4])
})

test('RED carries over the Medtech stock and the Exec team without assigning invented abilities',()=>{
  const old=character()
  old.role='Medtech'
  old.roleAbilities={medtech:{pharmaceuticals:1,speedhealDoses:3,cryopumpDoses:1},medtechKnownPharmaceuticals:['Speedheal']}
  const med=legacyRed(old).hero
  assert.deepEqual(med.recipes,['speedheal'])
  assert.deepEqual(med.workshop.stock,{speedheal:3})
  assert.match(med.notes,/Криопомпа/)
  old.role='Exec'
  old.roleAbilities={exec:{members:[{name:'Ян',specialty:'Водитель',loyalty:6},{name:'Ли',specialty:'Аналитик',loyalty:7}]}}
  const exec=legacyRed(old).hero
  assert.deepEqual(exec.team,[{name:'Ян',job:'driver',line:0,damage:0,loyalty:6}])
  assert.match(exec.notes,/Ли · Аналитик · лояльность 7/)
})
