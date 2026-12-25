// JSON из CyberpunkREDCharSheet. Импортирует в новый лист, исходный id в библиотеку не попадает.
import {createRed,readRed,roles,calculateRed,changeRedHumanity,ranges} from './red.js'
import {skills,martialSkills,legacyMartial} from './red-skills.js'
import {lifeTextLimit} from './red-lifepath.js'
import {specialties,roleTraining} from './red-abilities.js'
import {injuries} from './red-trauma.js'
import {jobs} from './red-team.js'
import {teammates} from './red-role-tables.js'
import {maxDoses} from './red-workshop.js'
import {homes,lifestyles} from './red-housing.js'
import {items} from './red-market.js'
import {changeBackpack,equipBackpack} from './red-gear.js'
import {importCustom} from './red-custom.js'
import {importVehicle} from './red-garage.js'
import {importLegacyNet} from './red-net.js'
import {importDossier,noteLimit} from './red-journal.js'

const stats={INT:'ИНТ',REF:'РЕФ',DEX:'ЛВК',TECH:'ТЕХ',COOL:'КРУТ',WILL:'ВОЛЯ',LUCK:'УДЧ',MOVE:'СКО',BODY:'ТЕЛО',EMP:'ЭМП'}
const text=v=>typeof v==='string'?v.trim():''
const norm=v=>text(v).toLowerCase().replaceAll('ё','е').replace(/[^a-zа-я0-9]/g,'')
const roleOf=row=>text(row?.role).toLowerCase()
const nameOf=row=>[text(row.name),text(row.handle)&&text(row.handle)!==text(row.name)?'«'+text(row.handle)+'»':''].filter(Boolean).join(' ')||'Без имени'
const record=v=>!!v&&typeof v==='object'&&!Array.isArray(v)
function candidate(v){
  return record(v)&&!Object.hasOwn(v,'system')&&typeof v.name==='string'&&Object.hasOwn(roles,roleOf(v))&&
    record(v.stats)&&Object.keys(stats).every(key=>Number.isInteger(v.stats[key]))&&
    ['cashEb','hpCurrent','humanityCurrent','luckCurrent'].every(k=>Number.isFinite(v[k]))&&
    ['skills','gear','weapons','cyberware'].every(k=>Array.isArray(v[k]))
}
export function legacyRed(file,index){
  if(!Array.isArray(file))return candidate(file)?convert(file):null
  if(!file.some(candidate))return null
  if(index===undefined)return {legacyRed:true,choices:file.flatMap((row,i)=>candidate(row)?
    [{index:i,name:nameOf(row).slice(0,100),role:roles[roleOf(row)][0]}]:[]),total:file.length}
  if(!Number.isInteger(index)||!candidate(file[index]))throw Error('Выберите персонажа из резервной копии.')
  return {...convert(file[index]),backup:true}
}

const questions={culturalOrigin:'region',languages:'languageOther',personality:'personality',clothingStyle:'style',
  hairstyle:'hair',affectation:'feature',valueMost:'value',feelingsAboutPeople:'attitude',valuedPerson:'person',
  valuedPossession:'item',familyBackground:'family',childhoodEnv:'childhood',familyCrisis:'crisis',lifeGoals:'goal'}
function biography(h,life,append){
  const put=(key,value)=>{
    const line=text(value).replace(/[\x00-\x1f]+/g,' ')
    if(!line)return
    if(line.length>lifeTextLimit(key))append('story',text(value))
    h.life[key]={text:line.slice(0,lifeTextLimit(key))}
  }
  for(const [field,key] of Object.entries(questions))put(key,life[field])
  if(h.life.languageOther&&!h.life.region)h.life.region={text:''}
  append('path',text(life.roleLifepathNotes))
  for(const [key,field,raw,label] of [['friends','friendEntries','friends','Друзья'],['romances','loveAffairEntries','tragicLoveAffairs','Любовные истории'],['enemies','enemyEntries','enemies','Враги']]){
    const summary=text(life[raw]),rows=Array.isArray(life[field])?[...life[field]]:[]
    if(!rows.length&&summary)rows.push(key==='enemies'?{who:summary}:summary)
    else if(summary&&!rows.includes(summary))append('story',label+' · '+summary)
    if(rows.length||Array.isArray(life[field]))h.life[key]=Math.min(3,rows.length)
    rows.forEach((v,i)=>{
      if(i>=3)return append('story',label+' · '+(record(v)?Object.values(v).map(text).filter(Boolean).join(' · '):text(v)))
      if(key==='enemies'){
        for(const [k,suffix] of Object.entries({who:'Who',why:'Why',resources:'Resources',response:'Revenge'}))put('enemy'+(i+1)+suffix,v?.[k])
      }else put((key==='friends'?'friend':'romance')+(i+1),v)
    })
  }
}

const skillNames=new Map(skills.map(([k])=>[norm(k),k]))
const aliases={language_cultural:'Язык (культурные корни)',language_streetslang:'Язык (уличный сленг)',paint_draw_sculpt:'Живопись/рисование/скульптура',electronics_security:'Электроника/безопасность'}
const forms='Aikido Karate Judo Taekwondo ArasakaTe Escrima Boxing Capoeira ChoyLiFut DrunkenBoxing GunFu JiuJitsu Kendo KravMaga KungFu Kyudo MilitechKnife MuayThai YukonMultiArmed FpaBorg PencakSilat SovietSystema Sumo TaiChi PoliceDefensiveTactics StrikeBoxing Wrestling'.split(' ')
function abilities(h,old,keep,amount){
  for(const skill of old.skills){
    const key=Object.hasOwn(aliases,skill.id)?aliases[skill.id]:skillNames.get(norm(skill.nameRu))
    if(key)h.skills[key]=amount(skill.level,h.skills[key],10,key)
    else keep([text(skill.nameRu)||text(skill.id),stats[skill.stat],'ур. '+skill.level,skill.multiplier===2&&'×2'].filter(Boolean).join(' · '))
  }
  const styles=Object.entries(old.martialArtsLevels||{}).filter(([,n])=>n)
  const style=old.legacyMartialArtsStyle||old.martialArtsStyle
  if(!styles.length&&style&&h.skills[legacyMartial])styles.push([style,h.skills[legacyMartial]])
  for(const [name,n] of styles){
    const key=martialSkills[forms.indexOf(name)]
    if(key){
      h.skills[key]=amount(n,0,10,key)
      h.skills[legacyMartial]=0
    }else keep('Боевые искусства · '+name+' · '+n)
  }
  const a=old.roleAbilities||{},points=a[h.role]||{}
  const fields={
    solo:{deflection:'damageAbsorb',recovery:'fumbleRecovery',initiative:'initiativeReaction',precision:'precisionAttack',weakness:'spotWeakness',threat:'threatDetection'},
    tech:{field:'fieldExpertise',upgrade:'upgrade',fabrication:'fabrication',invention:'invention'},
    medtech:{surgery:'surgery',pharma:'pharmaceuticals',cryo:'medicalTech'}
  }
  for(const [key,field] of Object.entries(fields[h.role]||{})){
    const [label,cost,,max=10]=specialties[h.role][key],n=points[field]??0
    const levels=Math.floor(amount(n,0,max*cost,label)/cost)
    if(n%cost)keep(label+' · выделено очков '+n+', полных уровней '+levels)
    if(levels)(h.training[h.role]??={})[key]=levels
  }
  if(roleTraining(h).over){
    keep(roles[h.role][1]+' · превышен бюджет ранга. '+Object.entries(h.training[h.role]).map(([k,n])=>specialties[h.role][k][0]+' '+n).join(', '))
    h.training={}
  }
  if(h.role==='medtech'){
    const drugs={Antibiotic:'antibiotics',Rapidetox:'detox',Speedheal:'speedheal',Stim:'stim',Surge:'surge'}
    for(const k of a.medtechKnownPharmaceuticals||[]){
      if(Object.hasOwn(drugs,k)&&h.recipes.length<h.training.medtech?.pharma&&!h.recipes.includes(drugs[k]))h.recipes.push(drugs[k])
      else keep('Препарат · '+k)
    }
    const doses=amount(points.speedhealDoses??0,0,maxDoses,'Спидхил')
    if(doses)h.workshop.stock.speedheal=doses
    if(points.cryopumpDoses)keep('Криопомпа · '+points.cryopumpDoses+' доз.')
  }
  if(h.role==='exec')for(const v of a.exec?.members||[]){
    const title=norm(v.specialty)
    const job=Object.keys(jobs).find(k=>norm(jobs[k].name)===title||k===title||
      (k==='guard'&&title==='bodyguard')||(k==='agent'&&title==='covertoperative'))
    if(job&&h.team.length<teammates(h.rank)&&text(v.name).length<=70&&Number.isSafeInteger(v.loyalty)){
      h.team.push({job,name:text(v.name),loyalty:v.loyalty,line:0,damage:0})
    }else keep([v.name,v.specialty,'лояльность '+v.loyalty].join(' · '))
  }
}

// Сверенные номера cat-cyber в каталоге старого листа. Для остальных требуется
// совпадение названия. Не подбираем имплант по части строки или похожей цене.
const chrome={
  1:'monitor',2:'skinColor',4:'tattoo',5:'lenses',6:'watch',7:'hair',8:'healthTracker',10:'leadNails',12:'link',13:'bdRecorder',14:'reflexCoProcessor',15:'deathTrance',
  16:'plugs',17:'kerenzikov',18:'sandevistan',20:'budgetSocket',21:'socket',22:'dataChip',24:'smell',25:'pain',27:'touch',
  28:'poserChip',30:'translationChip',31:'eye',32:'dazzle',35:'dart',36:'image',37:'night',38:'micro',41:'target',43:'virtuality',
  44:'reinforcedEye',45:'sponsoredEye',46:'chipCache',47:'sparkleIze',48:'audio',49:'hearing',50:'audioRecorder',52:'audioTracker',53:'internalAgent',
  55:'comm',56:'audioMusic',59:'stress',60:'budgetAudio',61:'autoInjector',66:'muscle',67:'contraceptive',68:'snake',71:'nose',
  72:'traumaMatrix',74:'air',76:'midnight',77:'stud',78:'binders',79:'sonar',82:'internalShield',83:'faceplateMount',
  84:'cyberSpine',87:'battleJaw',88:'optiShield',90:'pocket',91:'subdermal',92:'fleshweave',93:'holster',94:'weaving',95:'heavySkin',96:'arm',
  97:'neoArm',98:'blitzkrieg',99:'hand',100:'modularHand',101:'enthusiastHand',102:'dynalarPro',104:'armDeck',
  105:'deckUpgrade',106:'grappleHand',108:'popupGrenade',109:'popupBlade',110:'popupShield',111:'popupGun',
  115:'shoulderCam',116:'slice',117:'grip',119:'toolHand',120:'claws',121:'strobeLamp',122:'popupNet',123:'popupShotgun',
  124:'chainRipp',132:'gasSprayer',136:'leg',137:'romanova',138:'skydivers',139:'foot',140:'climb',141:'jump',142:'skate',
  143:'talon',144:'web',145:'perfectFit',146:'zeroG',147:'transformFoot',148:'shielding',149:'plastic',150:'real',
  151:'chrome',153:'reinforced',154:'extraJoint',155:'berserkEdge',156:'intraIce',157:'mantis',158:'megaDisk',
  159:'monowire',160:'neuroport',161:'gorilla',162:'projectileSystem',163:'deckPort',164:'davidSandy'
}
const wizardChrome=new Map([['Neural Link','link'],['Interface Plugs','plugs'],['Sandevistan','sandevistan'],
  ['Cybereye','eye'],['Targeting Scope','target'],['Subdermal Armor','subdermal'],['Cyberarm','arm']])
function implants(h,rows,append,warnings){
  if(!rows.length)return []
  const byId=new Map(rows.map(row=>[row.id,row]))
  function parts(row,depth=0){
    if(depth>4||!Array.isArray(row?.installedIn))return []
    return row.installedIn.slice(0,2).flatMap(host=>{
      const match=/^body:(left|right)-(arm|eye|leg)$/.exec(host)
      if(match)return match[2]+(match[1]==='left'?'L':'R')
      return parts(byId.get(text(host).split(':')[0]),depth+1)
    })
  }
  const catalog=[...items.values()].filter(item=>item.cyber&&item.id!=='skillChip')
  const waiting=[],manual=[]
  for(const row of rows){
    const number=/^cat-cyber-(\d+)$/.exec(row.catalogId)?.[1]
    const id=chrome[number]||wizardChrome.get(text(row.name).split(' (')[0])
    const label=norm(row.name)
    const options=catalog.filter(item=>id?item.id===id:norm(item.name)===label)
    const hosts=parts(row)
    let matching=options.filter(item=>!item.parts||!hosts.length||item.parts.every(k=>hosts.includes(k)))
    // Старый конструктор выдавал глаз и оптику без стороны. Выбираем обычную
    // конечность или глаз, оставляя дополнительные гнёзда свободными.
    if(!hosts.length&&matching.length>1&&['arm','eye','micro','target','toolHand'].includes(id)){
      matching=matching.filter(x=>/^(arm|eye)[LR]$/.test(x.parts?.[0])&&!h.backpack[x.key]).slice(0,1)
      if(matching.length)warnings.push('Сторона не указана · '+row.name+' → '+matching[0].label+'.')
    }
    if(matching.length!==1){
      manual.push(text(row.name)||'Неизвестный имплант')
      append('implants',[row.name,row.isInstalled===false?'в запасе':'установлен',hosts.join(' + '),'ПЧ '+(row.humanityCost??'?'),row.description].filter(Boolean).join(' · '))
      continue
    }
    const key=matching[0].key,error=changeBackpack(h,key,1)
    if(error)throw Error(error)
    if(row.isInstalled!==false)waiting.push({row,key})
  }
  // Опции могут идти в JSON раньше основы. Установка через рюкзак не тратит
  // евробаксы и не позволяет получить за перенесённые вещи возврат из магазина.
  let pending=waiting
  while(pending.length){
    const next=pending.filter(({key})=>equipBackpack(h,key))
    if(next.length===pending.length)break
    pending=next
  }
  if(pending.length)warnings.push('Проверьте требования к установке. В рюкзаке остались импланты · '+pending.map(({row})=>row.name).join(', '))
  if(manual.length)warnings.push('В ручных записях об имплантах без автоматических эффектов · '+manual.join(', '))
  const installed=waiting.filter(w=>!pending.includes(w))
  for(const {row,key} of installed){
    if(!row.armorSpCurrent||!['subdermal','heavySkin','weaving'].includes(key))continue
    const {durability}=calculateRed(h).gear
    for(const [zone,wear] of [['head','skinHead'],['body','skinBody']]){
      const sp=row.armorSpCurrent[zone]
      if(Number.isInteger(sp))h.wear[wear]=Math.max(0,Math.min(durability[wear],durability[wear]-sp))
    }
  }
  return installed.filter(w=>items.get(w.key).skill&&w.row.id).map(w=>w.row.id)
}

const housing={'жизнь на улице в автомобиле':'vehicle','living on the street in a vehicle':'vehicle','living on the street':'street',
  'кубический отель':'cube','контейнер':'container','двухкомнатная квартира':'apartment','высококлассный конапт':'upscale',
  'corporate conapt':'corporate','corporate beaverville house':'house','corporate beaverville mcmansion':'mansion','cube hotel':'cube','cargo container':'container','studio apartment':'studio','two-bedroom apartment':'apartment','upscale conapt':'upscale','luxury penthouse':'penthouse','street':'street'}
const food={'kibble':'kibble','generic prepak':'prepack','good prepak':'good','fresh food':'fresh'}
function extras(h,old,keep,append,warnings){
  const key=s=>text(s).split('(')[0].trim().toLowerCase()
  const match=(s,table,aliases)=>Object.hasOwn(aliases,key(s))?aliases[key(s)]:
    Object.keys(table).find(k=>key(table[k][0])===key(s))||''
  h.housing.home=match(old.housing,homes,housing)
  h.housing.lifestyle=match(old.lifestyle,lifestyles,food)
  const rent=homes[h.housing.home]?.[1]??0
  if(old.housing&&(!h.housing.home||old.rentDueEb!==rent)){
    keep('Жильё · '+old.housing+' · к оплате '+(old.rentDueEb??'—')+' eb')
    if(h.housing.home&&Number.isFinite(old.rentDueEb))warnings.push('Аренда в Кузнице · '+rent+' eb. В прежнем листе к оплате · '+old.rentDueEb+' eb.')
  }
  if(old.lifestyle&&!h.housing.lifestyle)keep('Образ жизни · '+old.lifestyle)
  for(const v of old.vehicles||[]){
    if(!importVehicle(h,v))continue
    keep(['Транспорт'+(v.name?' «'+v.name+'»':''),v.model,'ПСП '+(v.sdpCurrent??'—')+'/'+(v.sdpMax??'—'),'ОС '+(v.armorSp??0),v.speedCombat,v.speedNarrative,
      v.seats&&'мест '+v.seats,v.costEb&&v.costEb+' eb',...(Array.isArray(v.upgrades)?v.upgrades:[]),v.notes].filter(Boolean).join(' · '))
  }
  if(old.wishlist?.length)keep('Список желаний · '+old.wishlist.join(', '))
  if(old.favorites?.length)keep('Избранное · '+old.favorites.join(', '))
  for(const row of old.shortcuts||[])keep('Быстрый бросок · '+row.name+(row.base===undefined?'':' · основа '+row.base))
  if(old.hpMaxManual!=null)keep('Ручной максимум ПЗ · '+old.hpMaxManual)
  if(old.humanityMaxManual!=null)keep('Ручной максимум ЧЕЛ · '+old.humanityMaxManual)
  append('path',text(old.roleAbilities?.generic?.details))
}

function carryGear(h,old,append){
  const manual=[]
  // Стартовый комплект нетраннера перечисляет одну деку сразу в двух местах.
  let deck=old.cyberdeck?.isOwned
  for(const g of old.gear){
    const name=text(g.name)
    if(!g.storage&&g.quantity===1&&g.isActive!==false){
      if(deck&&g.category==='Cyberdeck'&&(name===old.cyberdeck.name||
         name==='Cyberdeck (7 slots)'&&old.cyberdeck.slotsMax===7&&text(g.id).startsWith('gear-wiz-'))){
        deck=false
        continue
      }
      const key=['Virtuality Goggles','Очки виртуальности'].includes(name)?'vr':
        ['Agent','Agent (Смартфон/ИИ-ассистент)','Агент'].includes(name)?'agent':''
      if(key&&!changeBackpack(h,key,1)){
        if(!equipBackpack(h,key)){
          if(text(g.notes)&&!text(g.notes).startsWith('Core p. 103:'))append('gear',name+' · '+g.notes)
          continue
        }
        changeBackpack(h,key,-1)
      }
    }
    manual.push(g)
  }
  return manual
}

function convert(old){
  const h=createRed(),warnings=[],others=[]
  const keep=line=>others.push(line)
  function append(key,line){
    if(!line)return
    const next=[h[key],line].filter(Boolean).join('\n')
    if(next.length>6000)keep(line)
    else h[key]=next
  }
  function amount(v,min,max,label){
    if(!Number.isFinite(v))throw Error('Проверьте числовое значение «'+label+'» в исходном файле.')
    const result=Math.max(min,Math.min(max,Math.trunc(v)))
    if(result!==v){
      const message=label+' · '+v+' → '+result
      warnings.push(message)
      keep(message)
    }
    return result
  }
  for(const key of ['skills','gear','weapons','cyberware','spareArmor','criticalInjuries','vehicles','shortcuts','programs']){
    const list=old[key]??[]
    if(!Array.isArray(list)||list.length>1000||!list.every(record))throw Error('Проверьте список «'+key+'» в исходном файле.')
  }
  h.name=nameOf(old).slice(0,100)
  if(h.name!==nameOf(old))keep(nameOf(old))
  h.role=roleOf(old)
  h.rank=amount(old.roleRank??4,...ranges.rank,'Ранг')
  h.money=amount(old.cashEb,...ranges.money,'Наличные')
  h.bank=amount(old.bankEb??0,...ranges.money,'Банк')
  h.ip=amount(old.ip??0,...ranges.ip,'Очки улучшений')
  h.reputation=amount(old.reputation??0,...ranges.reputation,'Репутация')
  if(old.avatarUrl){
    const url=text(old.avatarUrl)
    if(url.length<=400000&&/^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(url))h.portrait=url
    else warnings.push('Портрет не перенесён. Загрузите его на листе из файла PNG, JPEG или WebP.')
  }
  for(const [k,key] of Object.entries(stats)){
    h.stats[key]=amount(old.stats[k],2,8,key)
    if(old.statMods?.[k])keep('Временная поправка · '+key+' '+old.statMods[k])
  }
  if(old.notes!==undefined&&typeof old.notes!=='string')throw Error('Проверьте формат заметок в старом листе.')
  h.notes=old.notes??''
  h.dossier=importDossier(old)
  const life={...old.lifepath}
  const native=old.skills.find(s=>s.id==='language_cultural')
  const language=text(native?.nameRu).replace(/^Язык:\s*/i,'')
  if(language){
    if(text(life.languages)&&text(life.languages)!==language)append('roots','Языки · '+text(life.languages))
    life.languages=language
  }
  biography(h,life,append)
  abilities(h,old,keep,amount)
  extras(h,old,keep,append,warnings)
  const builtIn=new Set(implants(h,old.cyberware,append,warnings))
  const weapons=old.weapons.filter(w=>!builtIn.has(w.sourceCyberwareId))
  const gear=carryGear(h,old,append)
  warnings.push(...importCustom(h,{...old,weapons,gear}),...importLegacyNet(h,old))
  for(const row of old.criticalInjuries||[]){
    if(!row.isActive)continue
    const key=row.location+'.'+row.rollNumber
    if(injuries.has(key))h.trauma.wounds[key]=false
    else append('injuries',[row.nameRu,row.effectRu].filter(Boolean).join(' · '))
  }
  const d=calculateRed(h)
  h.damage=d.hp-amount(old.hpCurrent,0,d.hp,'ПЗ')
  if(old.deathSavePenalties){
    if(h.damage===d.hp)h.trauma.penalty=amount(old.deathSavePenalties,0,999999,'Штраф к спасброску от смерти')
    else keep('Штраф к спасброску от смерти · '+old.deathSavePenalties)
  }
  h.spentLuck=d.luck-amount(old.luckCurrent,0,d.luck,'Удача')
  // Старый лист хранит итоговую ЧЕЛ с уже применёнными потерями от киберимплантов.
  const humanity=amount(old.humanityCurrent,d.humanity-ranges.loss[1],h.stats.ЭМП*10-d.gear.limitLoss,'Человечность')
  changeRedHumanity(h,d,humanity-d.humanity)
  if(others.length){
    const supplement='Из старого чарника\n'+others.join('\n')
    if(h.notes.length+supplement.length+2<=noteLimit)h.notes=[h.notes,supplement].filter(Boolean).join('\n\n')
    else throw Error('Слишком много текста для заметок одного героя. Разделите записи в копии файла и повторите импорт.')
    warnings.push('Сохранено в заметках без автоматического применения · '+others.map(line=>line.split(' · ')[0]).filter((s,i,a)=>a.indexOf(s)===i).join(', '))
  }
  return {legacyRed:true,hero:readRed(h),warnings:[...new Set(warnings)]}
}
