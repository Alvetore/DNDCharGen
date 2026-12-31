import {skills} from './cp2020-data.js'
import {styles} from './cp2020-martial.js'

// С. 46–53. Множитель в скобках рядом с названием навыка.
const factors={
  pilotRotor:3,pilotFixed:2,pilotDirigible:2,pilotAV:3,stealth:2,
  aeroTech:2,avTech:3,basicTech:2,cyberTech:2,demolitions:2,
  electronicSecurity:2,gyroTech:3,pharmaceuticals:2,weaponsmith:2
}

export function skillFactor(id){
  if(typeof id==='string'&&Object.hasOwn(styles,id))return styles[id].factor
  if(typeof id!=='string'||!Object.hasOwn(skills,id)||id==='martialArts')throw Error('Выберите навык или школу боевых искусств.')
  return factors[id]??1
}

// С. 49, 53–54. Для языка игрок выбирает итоговый множитель своей языковой семьи.
export function trainingCost(id,rank,factor){
  const standard=skillFactor(id)
  if(!Number.isInteger(rank)||rank<0||rank>9)throw Error('Для повышения нужен текущий уровень от 0 до 9.')
  if(factor===undefined)factor=standard
  const valid=id==='language'?[1,2,3].includes(factor):factor===standard
  if(!valid)throw Error('Проверьте множитель очков улучшения.')
  return rank===0?10:rank*10*factor
}
