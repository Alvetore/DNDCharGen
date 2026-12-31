import {damageRoll} from './dnd-dice.js'
import {catalog,surgeries} from './cp2020-market.js'
import {limits} from './cp2020.js'

// С. 118–119. Стоимость и формула урона те же, что в карточках имплантов.
const clinic='Больница с хирургическим отделением'
const facilities={
  Н:'Медпункт торгового центра или бодишоп',
  М:'Медицинский центр или клиника риппердока',
  ЗН:clinic,КР:clinic
}

export function surgeryPlan(h,choice){
  if(h?.system!=='cp2020'||!Array.isArray(h.inventory)||typeof choice!=='string')
    throw Error('Проверьте персонажа и код операции.')
  const item=catalog.get(choice)
  if(item&&(!item.surgery||!h.inventory.some(row=>row.id===choice)))
    throw Error('Выберите установленный имплант с известным кодом операции.')
  const code=item?item.surgery:choice
  if(!Object.hasOwn(surgeries,code))throw Error('Выберите код операции.')
  const surgery=surgeries[code]
  const dice=surgery.damage==='1'?null:damageRoll(surgery.damage)
  return {...surgery,code,facility:facilities[code],dice}
}

// Проверка медтехника уже пройдена. При других ранениях их сочетание
// с последствиями операции решает Рефери, прежний уход остаётся в силе.
export function surgeryResult(h,choice,faces=[]){
  const {dice}=surgeryPlan(h,choice)
  if(!Number.isInteger(h.wounds)||h.wounds<0||h.wounds>limits.wounds[1]||!h.wounds&&h.care!==null)
    throw Error('Проверьте ранения и текущее лечение.')
  if(!Array.isArray(faces)||faces.length!==(dice?.count??0))throw Error('Проверьте число костей урона.')
  let damage=dice?.bonus??1
  for(const face of faces){
    if(!Number.isInteger(face)||face<1||face>dice.sides)throw Error('Нужен результат 1к6.')
    damage+=face
  }
  const changes=h.wounds?null:{wounds:damage,care:{kind:'medicalTech',half:false,speed:false,nano:false}}
  return {damage,changes}
}
