// Interface Kr45n1y v2.0, стр. 306–309. Эльф хранит только стартовые
// значения и последовательность повышений. Титул и основы считаются заново.
import {healthFor} from './red-gear.js'
import {housingBill} from './red-housing.js'

export const elfTitles={
  ИНТ:'Мудрец',РЕФ:'Лучник-Мастер',ЛВК:'Танцор Смерти',ТЕХ:'Быстрая Рука',КРУТ:'Горячее Сердце',
  ВОЛЯ:'Дикая Кровь',СКО:'Ветророждённый',ТЕЛО:'Дубощит',ЭМП:'Друид'
}
// Медицинский навык включён в явный список ×2 на стр. 308.
export const elfSkills={
  athletics:['Атлетика/Акробатика','ЛВК'],craft:['Базовая техника/Оружейник','ТЕХ'],
  ride:['Верховая езда','ЭМП'],pick:['Взлом замков/Карманник','ТЕХ'],notice:['Восприятие','ИНТ'],
  wild:['Выживание в дикой природе','ИНТ'],resist:['Выносливость/Сопр. пыткам/наркотикам','ВОЛЯ'],
  track:['Выслеживание','ИНТ'],brawl:['Драка','ЛВК'],animals:['Дрессировка','ЭМП'],
  music:['Игра на инструменте','ТЕХ'],study:['Композиция/Образование','ИНТ'],
  focus:['Концентрация','ВОЛЯ'],melee:['Холодное оружие','ЛВК',2],
  aid:['Первая помощь/Парамедик/Хирургия','ТЕХ',2],hide:['Скрытие/Раскрытие объекта','ИНТ'],
  sneak:['Скрытность','ЛВК'],bow:['Стрельба из лука','РЕФ',2],sail:['Судоходство','РЕФ'],
  barter:['Убеждение/Торговля','КРУТ'],dodge:['Уклонение/Танцы','ЛВК',2],elvish:['Язык (Эльфийский)','ИНТ']
}
export const elfItems={
  leather:{name:'Кожаный доспех',price:20,sp:4},
  studded:{name:'Клёпаный кожаный доспех',price:50,sp:7},
  mail:{name:'Кольчужный доспех',price:100,sp:12,penalty:2},
  plate:{name:'Полные латные доспехи',price:500,sp:15,penalty:4},
  dagger:{name:'Кинжал',price:50,dice:1,rof:2},
  sword:{name:'Полуторный меч',price:50,dice:2,rof:2},
  long:{name:'Длинный меч',price:100,dice:3,rof:1,tip:'СКА 2 с двумя длинными мечами.'},
  axe:{name:'Отличный топор',price:500,dice:4,rof:1,tip:'Всегда двуручный.'},
  shield:{name:'Щит',price:100,tip:'10 ПЗ. Износ отмечайте в заметках.'},
  bow:{name:'Лук',price:100,dice:4,rof:1,tip:'Для атаки нужна стрела.'},
  arrow:{name:'Стрелы',price:1,tip:'Цена за одну стрелу.'},
  poisoned:{name:'Ядовитые стрелы',price:10,tip:'Вместо обычного урона проверка сопротивления СЛ13. При провале 2к6 прямо по ПЗ.'},
  vial:{name:'Склянка с ядом',price:100,tip:'Сопротивление СЛ13. При провале 2к6 прямо по ПЗ.'},
  herbs:{name:'Священные травы',price:50,tip:'ТЕЛО + ВОЛЯ ПЗ, без перезарядки.'}
}
export const elfText={name:60,guild:80,camp:120,notes:1600}
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const integer=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max
const has=(obj,key)=>typeof key==='string'&&Object.hasOwn(obj,key)
const sum=values=>values.reduce((n,x)=>n+x,0)
const table=(obj,fn)=>Object.fromEntries(Object.keys(obj).map(k=>[k,fn(k)]))
const minimum=key=>key==='elvish'?4:0
const cost=key=>elfSkills[key][2]||1
const maxGold=999999999
const start=()=>({
  name:'',guild:'',camp:'',notes:'',ready:false,
  stats:table(elfTitles,()=>3),skills:table(elfSkills,minimum),steps:[],
  gp:200,kit:{},armor:'',damage:0,sick:false,miasma:false,paidMonth:0
})
function points(e){
  return {statPoints:sum(Object.values(e.stats)),
    skillPoints:sum(Object.keys(elfSkills).map(key=>(e.skills[key]-minimum(key))*cost(key)))}
}
function validStep(rank,step,stats,levels){
  if(!Array.isArray(step)||!step.length||rank>=10)return false
  if(rank<3)return step.length===1&&has(stats,step[0])&&stats[step[0]]<10
  if(step.length>2||new Set(step).size!==step.length)return false
  return [...step].every(key=>has(levels,key)&&levels[key]<=8&&cost(key)*step.length===2)
}
export function elfInfo(e){
  const stats={...e.stats},levels={...e.skills},rank=e.steps.length
  for(const [index,step] of e.steps.entries()){
    if(!validStep(index,step,stats,levels))throw Error('Некорректное повышение Elflines Online.')
    if(index<3)stats[step[0]]++
    else for(const key of step)levels[key]+=2
  }
  const main=Object.keys(stats).find(k=>stats[k]-e.stats[k]>=2)
  const title=rank<3?'':main?elfTitles[main]:'Путник'
  const hp=healthFor(stats.ТЕЛО,stats.ВОЛЯ),current=hp-e.damage
  const armor=elfItems[e.armor],effective={...stats}
  for(const key of ['ЛВК','РЕФ','СКО'])effective[key]=Math.max(0,stats[key]-(armor?.penalty||0))
  if(e.sick)effective.СКО=1
  const penalty=current<Math.ceil(hp/2)?2:0
  const bases=table(elfSkills,k=>effective[elfSkills[k][1]]+levels[k])
  return {...points(e),stats,effective,levels,bases,hp,current,rank,title,penalty,armor}
}
export function readElf(raw,month=Number.MAX_SAFE_INTEGER){
  const e=start()
  if(raw===undefined)return e
  const invalid=()=>{throw Error('Некорректный лист Elflines Online.')}
  if(!record(raw)||!record(raw.stats)||!record(raw.skills)||!record(raw.kit)||
    !Array.isArray(raw.steps)||raw.steps.length>10||!integer(raw.gp,0,maxGold)||
    !integer(raw.paidMonth,0,month)||Object.keys(raw).some(k=>!has(e,k)))invalid()
  for(const key of ['ready','miasma','sick'])if(typeof raw[key]!=='boolean')invalid()
  for(const [key,limit] of Object.entries(elfText))if(typeof raw[key]!=='string'||raw[key].length>limit)invalid()
  for(const [field,source] of [['stats',elfTitles],['skills',elfSkills]]){
    const row=raw[field]
    if(Object.keys(row).length!==Object.keys(source).length)invalid()
    for(const k of Object.keys(source))if(!has(row,k)||!(field==='stats'?
      integer(row[k],3,8):integer(row[k],minimum(k),6)))invalid()
  }
  for(const [key,n] of Object.entries(raw.kit))if(!has(elfItems,key)||!integer(n,1,9999))invalid()
  if(raw.armor!==''&&(!has(elfItems,raw.armor)||!elfItems[raw.armor].sp||!raw.kit[raw.armor]))invalid()
  const {statPoints,skillPoints,hp}=elfInfo(raw)
  if(statPoints>50||skillPoints>60||!integer(raw.damage,0,hp))invalid()
  if(raw.ready){
    if(!raw.name.trim()||statPoints!==50||skillPoints!==60)invalid()
  }else if(raw.gp!==200||raw.steps.length||raw.sick||raw.miasma||raw.damage||raw.paidMonth||Object.keys(raw.kit).length)invalid()
  if(raw.damage===hp&&raw.miasma)invalid()
  return structuredClone(raw)
}
export function elfAccess(h,d){
  const {paidLife}=housingBill(h,d)
  const included=['prepack','good','fresh'].includes(paidLife)
  return {included,paid:included||h.elf.paidMonth===h.housing.month}
}
function removeItem(e,key,n){
  if(e.kit[key]===n){
    delete e.kit[key]
    if(e.armor===key)e.armor=''
  }else e.kit[key]-=n
}

// Покупки за gp и два явных платежа в eb не меняют расходы RED на жильё.
export function elfAction(h,d,op,key='',value){
  const e=h.elf,r=elfInfo(e)
  const invalid='Проверьте данные эльфа.'
  if(op==='text'){
    if(!has(elfText,key)||typeof value!=='string'||value.length>elfText[key]||e.ready&&key==='name'&&!value.trim())return invalid
    e[key]=value
    return ''
  }
  if(!e.ready){
    if(op==='example'){
      if(r.statPoints!==27||r.skillPoints)return 'Пример доступен до распределения очков.'
      e.stats={ИНТ:6,РЕФ:7,ЛВК:7,ТЕХ:5,КРУТ:4,ВОЛЯ:6,СКО:6,ТЕЛО:5,ЭМП:4}
      Object.assign(e.skills,{bow:6,dodge:6,aid:3,melee:4,athletics:4,notice:5,sneak:5,wild:4,resist:4})
    }else if(op==='stat'&&has(e.stats,key)&&integer(value,3,8)){
      if(r.statPoints-e.stats[key]+value>50)return 'Лимит ХАР · 50. Сначала уменьшите другую характеристику.'
      e.stats[key]=value
    }else if(op==='skill'&&has(e.skills,key)&&integer(value,minimum(key),6)){
      if(r.skillPoints+(value-e.skills[key])*cost(key)>60)return 'Лимит навыков · 60. Сначала уменьшите другой навык.'
      e.skills[key]=value
    }else if(op==='start'){
      if(!e.name.trim()||r.statPoints!==50||r.skillPoints!==60)return 'Введите имя и распределите 50 очков ХАР и 60 очков навыков.'
      e.ready=true
    }else return invalid
    return ''
  }
  switch(op){
    case 'rank':
      if(!r.current||!validStep(r.rank,key,r.stats,r.levels))return 'Проверьте выбор улучшений. Максимальный уровень 10.'
      e.steps.push([...key])
      break
    case 'undo':
      if(!e.steps.length||!r.current)return invalid
      if(e.damage>=elfInfo({...e,steps:e.steps.slice(0,-1)}).hp)return 'Сначала восстановите ПЗ эльфа.'
      e.steps.pop()
      break
    case 'subscribe':
      if(elfAccess(h,d).paid)return 'Подписка на этот месяц уже оплачена или включена в питание.'
      if(h.money<20)return 'Нужно 20 eb для оплаты подписки.'
      h.money-=20
      e.paidMonth=h.housing.month
      break
    case 'exchange':
      if(!integer(value,1,h.money)||e.gp+value*100>maxGold)return 'Проверьте сумму в eb и баланс.'
      h.money-=value
      e.gp+=value*100
      break
    case 'gain':
    case 'pay':
      if(!integer(value,1,op==='gain'?maxGold-e.gp:e.gp))return 'Проверьте сумму в gp и баланс.'
      e.gp+=op==='gain'?value:-value
      break
    case 'buy':
    case 'loot':
    case 'discard':{
      if(!has(elfItems,key)||!integer(value,1,9999))return invalid
      const n=e.kit[key]||0,price=op==='buy'?elfItems[key].price*value:0
      if(op==='discard'){
        if(n<value)return 'Столько предметов нет.'
        removeItem(e,key,value)
        break
      }
      if(n+value>9999||e.gp<price)return 'Не хватает gp или места.'
      e.gp-=price
      e.kit[key]=n+value
      break
    }
    case 'armor':
      if(key!==''&&(!has(elfItems,key)||!elfItems[key].sp||!e.kit[key]))return invalid
      e.armor=key
      break
    case 'zone':
      if(!r.current||typeof value!=='boolean')return invalid
      e.miasma=value
      break
    case 'hit':
      if(!r.current||!integer(value,1,99999))return invalid
      e.damage=Math.min(r.hp,e.damage+value)
      if(e.damage===r.hp){
        e.miasma=false
        if(e.gp>=2000)e.gp-=2000
        else e.sick=true
      }
      break
    case 'revive':
      if(r.current||!integer(value,1,r.hp))return 'Укажите ПЗ после возрождения от 1 до '+r.hp+'.'
      e.damage=r.hp-value
      break
    case 'cure':
      if(!e.sick||e.gp<2000)return 'Для снятия Болезни Возрождения нужно 2 000 gp.'
      e.gp-=2000
      e.sick=false
      break
    case 'rest':
    case 'herbs':
      if(!r.current||!e.damage||e.miasma)return 'Проверьте ПЗ и выйдите из Миазм.'
      if(op==='herbs'){
        if(!e.kit.herbs)return 'Нет Священных трав.'
        removeItem(e,'herbs',1)
        e.damage=Math.max(0,e.damage-r.stats.ТЕЛО-r.stats.ВОЛЯ)
      }else e.damage=0
      break
    default:return invalid
  }
  return ''
}
