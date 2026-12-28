import {skills,martialSkills,baseMartialForms,extraSkill,readSkillNames,skillGroups,skillTypes} from './red-skills.js'
import {equippedBody} from './red-market.js'
import {chairs} from './red-accessories.js'
import {readPreviousRoles,roleRanks,netLimit} from './red-role-tables.js'
import {readHousing,sleepPenalty} from './red-housing.js'
import {readHQ,luckMax,spentLimit,practiced} from './red-hq.js'
import {readGuns} from './red-gun.js'
import {readChase} from './red-chase.js'
import {readElf} from './red-elf.js'
import {readUpkeep} from './red-upkeep.js'
import {readTherapy,recoverHumanity} from './red-therapy.js'
import {emptyWear,equipment,maxHealth,readGear,readBackpack,maxMoney} from './red-gear.js'
import {roleTraining,readTraining} from './red-abilities.js'
import {readWorkshop} from './red-workshop.js'
import {readAcpa,acpaPenalty,pilotStats} from './red-acpa.js'
import {readMissions} from './red-missions.js'
import {applyTemplate,readCreation} from './red-templates.js'
import {readLife,homeLanguage} from './red-lifepath.js'
import {readTeam} from './red-team.js'
import {readFleet} from './red-fleet.js'
import {readEdge,blockerBonus} from './red-edgerunner.js'
import {readFbc} from './red-fbc.js'
import {readTrauma,traumaEffects,syncTrauma} from './red-trauma.js'
import {readNet} from './red-net.js'
import {readAmmo} from './red-ammo.js'
import {readMounts} from './red-mounts.js'
import {readPets} from './red-pets.js'
import {readAgent,devices} from './red-agents.js'
import {readCustom} from './red-custom.js'
import {readDossier,noteLimit} from './red-journal.js'
import {readBlack} from './red-black-gear.js'
import {readReputation} from './red-reputation.js'
import {readTarot} from './red-tarot.js'
import {readStreet,streetEffects} from './red-street.js'
import {readAdvancement,startingLevels,maxIP} from './red-advancement.js'
export {skills,groups} from './red-skills.js'
export {redCheck} from './red-check.js'

// Cyberpunk RED. Стартовый персонаж, метод «Идеал» (стр. 78–80, 90, 104).
export const isRed=h=>h?.system==='red'
export const roles={
  rockerboy:['Рокербой','Харизматическое влияние','zap','Заряжает толпу и собирает вокруг себя преданных фанатов.'],
  solo:['Соло','Боевое чутьё','target','Распределяет внимание между атакой, защитой и поиском угроз.'],
  netrunner:['Нетраннер','Интерфейс','binary','Взламывает архитектуры сети, обходит защиту и перехватывает управление.'],
  tech:['Техник','Создатель','settings-2','Чинит, модифицирует и изобретает технику.'],
  medtech:['Медтех','Медицина','heart-pulse','Проводит операции и работает с препаратами и криотехникой.'],
  media:['Медиа','Авторитетность','eye','Находит источники и меняет общественное мнение расследованиями.'],
  exec:['Менеджер','Командная работа','users-round','Собирает команду специалистов и пользуется ресурсами корпорации.'],
  lawman:['Законник','Подкрепление','shield','Вызывает на помощь отряд, когда ситуация выходит из-под контроля.'],
  fixer:['Фиксер','Деловая хватка','hand-coins','Добывает дефицитные товары, находит нужных людей и заключает сделки.'],
  nomad:['Кочевник','Мото','compass','Получает доступ к транспорту семьи и его тюнингу.']
}
export function roleLabel(h){
  return Object.entries(roleRanks(h)).map(([key,rank])=>roles[key][0]+' · ранг '+rank).join(' / ')
}
export const stats={
  ИНТ:'Интеллект',РЕФ:'Рефлексы',ЛВК:'Ловкость',ТЕХ:'Техника',КРУТ:'Крутость',
  ВОЛЯ:'Сила воли',УДЧ:'Удача',СКО:'Скорость',ТЕЛО:'Телосложение',ЭМП:'Эмпатия'
}
const standardStats=[2,8]
export const statRange=(h,key)=>h.freeStats?[0,key==='ТЕЛО'?20:10]:standardStats
export function toggleFreeStats(h){
  if(h.freeStats){
    const [min,max]=standardStats
    const outside=Object.keys(stats).filter(key=>h.stats[key]<min||h.stats[key]>max)
    if(outside.length)return 'Для возврата к правилам задайте от 2 до 8 · '+outside.join(', ')
  }
  h.freeStats=!h.freeStats
  return ''
}
export const notes={
  weapons:'Оружие и боеприпасы',armor:'Броня и щит',gear:'Снаряжение',
  implants:'Киберимпланты',injuries:'Критические травмы и зависимости',
  roots:'Культурные корни и язык',story:'Становление',path:'Ролевое становление',notes:'Заметки'
}
export function createRed(){
  return {system:'red',version:1,name:'',portrait:'',portraitHidden:false,role:'rockerboy',rank:4,creation:null,
    previousRoles:{},training:{},recipes:[],edge:readEdge(),netSpent:0,team:[],life:{},fleet:readFleet(),trauma:readTrauma(),net:readNet(),
    housing:readHousing(),therapy:readTherapy(),workshop:readWorkshop(),acpa:readAcpa(),missions:readMissions(),chair:'',fbc:null,platesOff:false,frameOff:false,
    hq:readHQ(),chase:readChase(),elf:readElf(),upkeep:readUpkeep(),guns:readGuns(),
    mounts:{},chromeMods:{},techSlots:{},gloves:[],street:readStreet(),advancement:readAdvancement(),pets:[],tarot:readTarot(),agent:readAgent(),black:{},custom:[],dossier:readDossier(),
    freeStats:false,stats:Object.fromEntries(Object.keys(stats).map(key=>[key,6])),
    skills:Object.fromEntries(skills.map(([name,,min=0])=>[name,min])),skillNames:{},
    damage:0,loss:0,spentLuck:0,money:2550,bank:0,ip:0,reputation:0,reputationLog:readReputation(),kit:{},backpack:{},granted:{},wear:emptyWear(),ammo:readAmmo(),
    ...Object.fromEntries(Object.keys(notes).map(key=>[key,'']))}
}
export function createFromTemplate(draft){
  const h=createRed()
  applyTemplate(h,draft)
  return readRed(h)
}
export function calculateRed(h){
  const {ЭМП}=h.stats,УДЧ=luckMax(h),gear=equipment(h),ranks=roleRanks(h),training=roleTraining(h,ranks)
  const hp=maxHealth(h,gear),threshold=Math.ceil(hp/2)
  const street=streetEffects(h)
  const blocker=blockerBonus(h,gear),ignoreWounds=h.fbc||h.edge.berserk>0
  const current=Math.max(0,hp-h.damage),humanity=ЭМП*10-h.loss-gear.loss-street.loss+h.therapy.restored+blocker
  const trauma=traumaEffects(street.delirium?{...h,trauma:{...h.trauma,wounds:{...h.trauma.wounds,...street.delirium}}}:h)
  const woundPenalty=ignoreWounds?0:(current===0||street.mortal?4:current<threshold&&!gear.count.pain&&!street.pain&&!h.workshop.stim?2:0)/(street.berserk?2:1)
  const sleep=sleepPenalty(h),starvation=h.fbc?.missed?2:0,fatigue=acpaPenalty(h)
  const penalty=Math.max(street.fear?2:0,woundPenalty+trauma.penalty+sleep+starvation+fatigue)+(h.edge.withdrawal?2:0)
  const effective={...h.stats,УДЧ,ТЕЛО:equippedBody(h),ЭМП:Math.max(0,Math.floor(humanity/10))}
  for(const key of ['РЕФ','ЛВК','СКО'])effective[key]=Math.max(effective[key],gear.hydraulics)
  if(h.chair)effective.СКО=5
  effective.ИНТ=Math.max(0,effective.ИНТ+street.int)
  effective.РЕФ+=street.ref
  effective.ЛВК=Math.max(0,effective.ЛВК+street.dex)
  if(street.frost)effective.РЕФ=Math.max(Math.min(effective.РЕФ,6),effective.РЕФ-2)
  effective.КРУТ=Math.max(0,effective.КРУТ+street.cool)
  effective.ВОЛЯ+=street.will
  if(street.six)for(const stat of ['РЕФ','СКО'])effective[stat]=Math.max(h.stats[stat]?1:0,effective[stat]-2)
  pilotStats(h,effective)
  for(const key of ['РЕФ','ЛВК','СКО'])effective[key]=Math.max(0,effective[key]-(key==='РЕФ'?gear.refPenalty:gear.armorPenalty))
  const mortal=current&&!street.mortal||ignoreWounds?0:street.berserk?3:6
  const airbag=h.black?.airRider==='inflated'?5:0
  if(effective.СКО>0)effective.СКО=Math.max(1,effective.СКО-trauma.move-mortal-airbag)
  const groups=skillGroups(h)
  const all=groups['Специализации']?[...skills,...groups['Специализации']]:skills
  const levels=Object.fromEntries(all.map(([name])=>[name,Math.max(h.skills[name],gear.chips[name]||0)]))
  const bases=Object.fromEntries(all.map(([name,key])=>[name,levels[name]+effective[key]+(gear.bonuses[name]||0)+(training.bonuses[name]||0)+(street.bonuses[name]||0)]))
  for(const key of practiced(h))bases[key]++
  const statPoints=Object.values(h.stats).reduce((a,b)=>a+b,0)
  const starting=startingLevels(h)
  const skillPoints=all.reduce((sum,[name,,min,cost=1])=>sum+(starting[name]-(min===4?4:0))*cost,0)
  return {hp,current,threshold,humanity,blocker,luck:Math.max(0,УДЧ-h.spentLuck),penalty,woundPenalty,sleep,fatigue,trauma,street,effective,levels,bases,statPoints,skillPoints,starting,gear,ranks,training,tarot:h.tarot,groups}
}
export const ranges={rank:[1,10],money:[0,maxMoney],ip:[0,maxIP],reputation:[0,10],loss:[0,999]}

export function setRedFunds(h,money,bank){
  if(![money,bank].every(n=>Number.isSafeInteger(n)&&n>=0&&n<=maxMoney))
    return 'Введите целые суммы от 0 до '+maxMoney.toLocaleString('ru-RU')+' eb.'
  h.money=money
  h.bank=bank
  return ''
}

export function adjustRedFunds(h,account,operation,amount){
  if(!['money','bank'].includes(account)||!['add','subtract'].includes(operation))return 'Выберите счёт и действие.'
  if(!Number.isSafeInteger(amount)||amount<=0)return 'Введите целое число больше нуля.'
  const next=h[account]+(operation==='add'?amount:-amount)
  if(next<0)return account==='bank'?'Недостаточно денег на счёте.':'Недостаточно наличных.'
  if(next>maxMoney)return 'Максимальный остаток — '+maxMoney.toLocaleString('ru-RU')+' eb.'
  h[account]=next
  return ''
}

export function bankTransfer(h,deposit){
  if(!Number.isSafeInteger(deposit)||!deposit||deposit>h.money||-deposit>h.bank)return 'Проверьте сумму и доступный остаток.'
  if(h.bank+deposit>maxMoney||h.money-deposit>maxMoney)return 'Превышен допустимый остаток.'
  h.money-=deposit
  h.bank+=deposit
  return ''
}

export const isRedDead=h=>h.trauma.failed||h.fbc?.missed===2

// С листа вводится итоговая потеря ПЗ. Попадания с износом брони ведёт takeHit.
export function changeRedHealth(h,d,delta){
  if(!Number.isSafeInteger(delta)||!delta||isRedDead(h))return 0
  const amount=Math.max(-d.current,Math.min(delta,h.damage))
  if(!amount)return 0
  h.damage-=amount
  syncTrauma(h,d.hp)
  return amount
}
export function changeRedHumanity(h,d,delta){
  if(!Number.isSafeInteger(delta)||!delta)return 0
  if(delta>0)return recoverHumanity(h,d.gear,delta)
  const amount=Math.max(delta,h.loss-ranges.loss[1])
  h.loss-=amount
  return amount
}
export function readRed(file){
  const invalid=()=>{throw Error('Некорректный лист Cyberpunk RED.')}
  if(!isRed(file)||file.version!==1||!Object.hasOwn(roles,file.role)||typeof file.role!=='string')invalid()
  const h=createRed()
  h.role=file.role
  if(file.portraitHidden!==undefined&&typeof file.portraitHidden!=='boolean')invalid()
  h.portraitHidden=file.portraitHidden===true
  h.previousRoles=readPreviousRoles(file.previousRoles,h.role)
  h.housing=readHousing(file.housing)
  h.hq=readHQ(file.hq,h.housing.month)
  h.chase=readChase(file.chase)
  h.elf=readElf(file.elf,h.housing.month)
  h.upkeep=readUpkeep(file.upkeep,h.housing.month)
  h.reputationLog=readReputation(file.reputationLog,h.housing.month)
  for(const key of ['name','portrait',...Object.keys(notes)]){
    const value=file[key]
    if(typeof value!=='string'||value.length>(key==='portrait'?400000:key==='name'?100:key==='notes'?noteLimit:6000))invalid()
    h[key]=value
  }
  if(h.portrait&&!/^data:image\/(?:jpeg|webp|png);base64,[A-Za-z0-9+/=]+$/.test(h.portrait))invalid()
  function number(value,min,max){
    if(!Number.isInteger(value)||value<min||value>max)invalid()
    return value
  }
  if(file.freeStats!==undefined&&typeof file.freeStats!=='boolean')invalid()
  h.freeStats=file.freeStats===true
  for(const key of Object.keys(stats))h.stats[key]=number(file.stats?.[key],...statRange(h,key))
  const base=martialSkills.slice(0,baseMartialForms.length),dlc=martialSkills.slice(base.length)
  const missing=list=>list.every(name=>file.skills?.[name]===undefined)
  const legacy=missing(dlc)?new Set(missing(base)?martialSkills:dlc):new Set()
  for(const [name,,min=0] of skills){
    if(legacy.has(name))continue
    h.skills[name]=number(file.skills?.[name],min,10)
  }
  for(const [key,range] of Object.entries(ranges))h[key]=number(file[key],...range)
  if(file.bank!==undefined)h.bank=number(file.bank,0,maxMoney)
  readTraining(h,file)
  h.workshop=readWorkshop(file.workshop)
  h.life=readLife(file.life)
  h.skillNames=readSkillNames(file.skillNames,homeLanguage(h.life))
  for(const key of Object.keys(h.skillNames))if(extraSkill(key))h.skills[key]=number(file.skills[key],0,10)
  for(const key of Object.keys(file.skills)){
    const type=key.split('.')[0]
    if(Object.hasOwn(skillTypes,type)&&!Object.hasOwn(h.skillNames,key))invalid()
  }
  h.team=readTeam(file.team)
  h.trauma=readTrauma(file.trauma)
  if(file.chair!==undefined){
    if(typeof file.chair!=='string'||file.chair&&(!Object.hasOwn(chairs,file.chair)||!file.kit?.[file.chair]))invalid()
    h.chair=file.chair
  }
  h.fbc=readFbc(file.fbc,h,file.kit)
  h.edge=readEdge(file.edge,file.kit||{},h.housing.month)
  if(file.chromeMods!==undefined)h.chromeMods=structuredClone(file.chromeMods)
  h.custom=readCustom(file.custom)
  h.dossier=readDossier(file.dossier)
  readGear(h,file)
  h.fleet=readFleet(file.fleet,h.kit)
  h.pets=readPets(file.pets,h)
  h.agent=readAgent(file.agent,h)
  h.black=readBlack(file.black,h.kit,devices)
  h.tarot=readTarot(file.tarot)
  h.mounts=readMounts(file.mounts,h.kit)
  h.guns=readGuns(file.guns,h.kit)
  for(const [slot,gun] of Object.entries(h.guns.names)){
    if(gun.type==='bow'&&h.mounts[slot]?.includes('grappleMount'))invalid()
  }
  h.ammo=readAmmo(file.ammo,h.kit,h.mounts)
  h.street=readStreet(file.street,h)
  h.therapy=readTherapy(file.therapy,equipment(h))
  h.advancement=readAdvancement(file.advancement,h.skillNames)
  h.net=readNet(file.net,h)
  if(h.netSpent>netLimit(h,10))invalid()
  h.creation=readCreation(file.creation,h)
  const hp=calculateRed(h).hp
  h.damage=number(file.damage,0,hp)
  syncTrauma(h,hp)
  h.spentLuck=number(file.spentLuck,0,spentLimit(h))
  h.acpa=readAcpa(file.acpa,h)
  h.missions=readMissions(file.missions,h)
  readBackpack(h,file)
  return h
}
