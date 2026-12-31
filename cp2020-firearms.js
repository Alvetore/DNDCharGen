import {damageRoll} from './dnd-dice.js'

// Стрельба по профилям каталога. Неизвестные параметры остаются на усмотрение Рефери.
const ranged=new Set(['handgun','smg','rifle','heavyWeapons','archery'])
const reliability=new Map([['Очень надёжное',3],['Обычное',5],['Ненадёжное',8]])

// Дробовики из таблиц других групп. У британского CAWS навык остаётся «ПП».
const otherShotguns=new Set(['w-caws','uk-caws-11','uk-double-barrel','uk-sawed-off'])
// Бронебойные пули для совместимых моделей 10-го и 12-го калибра (с. 109).
const slugDamage=new Map([
  ['w-sternmeyer-stakeout-10','5D6+3'],['cb-military-10','5D6+3'],
  ['w-arasaka-rapid-12','4D6+2'],['cb-military-12','4D6+2'],['uk-caws-11','4D6+2']
])
// У Crusher расходятся таблица и описание. У лазера заряд зависит от мощности,
// у Power Squirt на выстрел уходят две капсулы. Составные магазины отсекаются по типу.
const manualCapacity=new Set(['cb-crusher','w-militech-laser','w-enertex-akm'])
// Урон огнемёта в двух таблицах разный. Dragon поражает несколько зон по раундам,
// у M-9 разные формулы для двух боеприпасов.
const manualDamage=new Set(['w-ka-f253','cb-dragon','cb-darra-m9'])

function automaticRate(rof){
  // В одиночной числовой записи 3–5 выстрелов ещё не подтверждают автоматический режим.
  if(Number.isSafeInteger(rof))return rof>=10?rof:0
  const modes=/^1\s*\/\s*3\s*\/\s*(\d+)$/.exec(rof)||/^[23] \((\d+)\)$/.exec(rof)
  return modes?Number(modes[1]):0
}

export function firearm(item){
  if(item?.kind!=='weapon'||!ranged.has(item.skill)||!Number.isInteger(item.accuracy))return null
  const {id,mag}=item
  const meters=/^(\d+) м$/.exec(item.range)
  const range=meters?Number(meters[1]):null
  const capacity=Number.isSafeInteger(mag)&&mag>0&&!manualCapacity.has(id)?mag:null
  const shotgun=(item.group==='Дробовики'&&id!=='cb-crusher')||otherShotguns.has(id)
  const auto=automaticRate(item.rof)
  const burstOnly=id==='uk-browning'
  const burst=burstOnly||auto>0&&!shotgun
  const jam=reliability.get(item.reliability)??null
  return {range,capacity,auto,burst,burstOnly,jam,shotgun}
}

// Общий парсер допускает любой комментарий в скобках. В оружии признаём только пометку ББ.
function weaponDamage(item){
  if(manualDamage.has(item.id)||!item.damage)return null
  const text=item.damage.replace(/ (?:ББ|\(ББ\))$/,'')
  if(text.includes('('))return null
  return damageRoll(text)??null
}

export function shotStats(item,{mode,band,meters,ammoId}){
  const profile=firearm(item)
  if(!profile)return null
  // У Crusher собственные значения по обе стороны отметки 12 м (Chromebook № 1).
  if(item.id==='cb-crusher'){
    const far=meters==null?band>2:meters>12
    return {accuracy:far?-3:-1,damage:{count:far?1:3,sides:6,bonus:2},spread:0}
  }
  const fa15=item.id==='cb-fa-15'||item.id==='cb-fa-15-smart'
  const accuracy=item.accuracy+(fa15&&mode==='burst'?1:0)
  if(profile.shotgun){
    if(ammoId==='w-ammo-ap-shotgun'){
      const formula=slugDamage.get(item.id)
      return {accuracy,damage:formula?damageRoll(formula):null,spread:0}
    }
    // В упор берём ближний шаблон. Для экстремальной дистанции есть ширина (с. 99), но нет урона (с. 109).
    if(band===4)return {accuracy,damage:null,spread:3}
    const spread=Math.max(1,band)
    const bonus=item.id==='cb-military-10'?3:0
    return {accuracy,damage:{count:5-spread,sides:6,bonus},spread}
  }
  return {accuracy,damage:weaponDamage(item),spread:0}
}
