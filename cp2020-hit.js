import {calculateCP,limits,zones} from './cp2020.js'
import {armorLayers,layeredSP} from './cp2020-market.js'

// Одна строка на зону, первая и последняя грань 1к10 (с. 102).
export const hitZones=[
  ['head',1,1],['torso',2,4],['rightArm',5,5],['leftArm',6,6],['rightLeg',7,8],['leftLeg',9,10]
]
export function hitZone(face){
  if(!Number.isInteger(face)||face<1||face>10)throw Error('Нужен результат 1к10.')
  return hitZones.find(([,min,max])=>face>=min&&face<=max)[0]
}
export const hitKinds={
  normal:'Обычное',ap:'Бронебойная пуля',slug:'Бронебойная пуля дробовика',blade:'Клинок',mono:'Моноклинок'
}
export const covers=[
  ['Гипсокартонная стена',5],['Каменная стена',30],['Дерево или телефонный столб',30],
  ['Кирпичная стена',25],['Шлакоблочная стена',10],['Деревянная дверь',5],
  ['Тяжёлая деревянная дверь',15],['Стальная дверь',20],['Бетонный столб',35],
  ['Дата Терм',25],['Кузов или дверь автомобиля',10],['Кузов бронеавтомобиля',40],
  ['Корпус AV-4',40],['Блок цилиндров',35],['Почтовый ящик',25],['Гидрант',35],['Бордюр',25]
]
const materials={soft:'Мягкая',hard:'Жёсткая'}
const bladeTypes={full:'Полный SP',half:'Половина SP'}
export const divided=(value,divisor)=>value?Math.max(1,Math.floor(value/divisor)):0

// У ручного SP нет материала. У смешанного комплекта против пули дробовика
// выбор правила остаётся за Рефери (с. 109).
export function hitArmor(h,zone,kind){
  if(typeof zone!=='string'||!Object.hasOwn(zones,zone)||typeof kind!=='string'||!Object.hasOwn(hitKinds,kind))throw Error('Проверьте зону и тип попадания.')
  const manual=h.armor[zone]!==null
  const layers=manual?[]:armorLayers(h.inventory)[zone].filter(layer=>layer.sp>0)
  const base=h.armor[zone]??layers.reduce((sum,layer)=>layeredSP(sum,layer.sp),0)
  const hard=layers.some(layer=>layer.item.hard)
  const mixed=hard&&layers.some(layer=>!layer.item.hard)
  let choices=null
  if(base&&manual&&kind==='blade')choices=bladeTypes
  if(base&&(kind==='mono'&&manual||kind==='slug'&&(manual||mixed)))choices=materials
  return {manual,layers,base,hard,choices}
}

function bladeSP(sp,kind,hard,half){
  if(kind==='mono')return divided(sp*(hard?2:1),3)
  return half?divided(sp,2):sp
}

// Урон задаётся за одно попадание, с учётом всех бонусов атакующего.
// До подтверждения меняются лишь копии пробитых вещей в changes.
export function incomingHit(h,{zone,kind,damage,cover=0,wear=true,material}){
  const {manual,layers,base,hard,choices}=hitArmor(h,zone,kind)
  if(choices&&(typeof material!=='string'||!Object.hasOwn(choices,material)))throw Error('Уточните тип защиты для этого попадания.')
  if(!Number.isSafeInteger(damage)||damage<1||damage>9999)throw Error('Введите целый урон от 1 до 9999.')
  if(!Number.isInteger(cover)||cover<0||cover>999)throw Error('Укажите SP укрытия от 0 до 999.')
  if(typeof wear!=='boolean')throw Error('Проверьте настройку износа.')
  const blade=kind==='blade'||kind==='mono'
  const piercing=kind==='ap'||kind==='slug'
  if(blade&&cover)throw Error('Для клинка выберите попадание без укрытия.')
  let sp=layeredSP(base,cover)
  if(blade){
    sp=manual?bladeSP(base,kind,material==='hard',material==='half'):
      layers.reduce((sum,{item,sp})=>layeredSP(sum,bladeSP(sp,kind,item.hard,item.bladeHalf)),0)
  }
  if(piercing)sp=divided(sp,2)
  const halfDamage=kind==='ap'||kind==='slug'&&!(choices?material==='hard':hard)
  const through=Math.max(0,damage-sp)
  const afterAmmo=halfDamage?divided(through,2):through
  const btm=calculateCP(h).btm
  const afterBody=afterAmmo?Math.max(1,afterAmmo-btm):0
  const injury=zone==='head'?afterBody*2:afterBody
  const fatal=zone==='head'&&injury>8
  const lostLimb=zone!=='torso'&&zone!=='head'&&injury>8
  const total=h.wounds+injury
  const changes={wounds:Math.min(limits.wounds[1],total)}
  if(injury&&h.care)changes.care=null
  if(through&&wear&&base){
    if(manual)changes.armor={...h.armor,[zone]:base-1}
    else{
      const pierced=new Set(layers.map(layer=>layer.row))
      changes.inventory=h.inventory.map(row=>pierced.has(row)
        ?{...row,wear:{...row.wear,[zone]:(row.wear?.[zone]??0)+1}}:row)
    }
  }
  const next=calculateCP({...h,...changes})
  const saves=[]
  if(injury&&!fatal){
    if(lostLimb)saves.push(['Смерть · потеря конечности',Math.max(1,next.current.body)])
    if(next.stun!==null)saves.push(['Оглушение',next.stun])
    if(next.death!==null)saves.push(['Смерть · в конце раунда',next.death])
  }
  return {zone,kind,damage,cover,base,manual,sp,through,halfDamage,afterAmmo,btm,afterBody,injury,
    fatal,lostLimb,overflow:total-changes.wounds,saves,stunImmune:next.stun===null,wound:next.wound,nextSP:next.protection[zone],changes}
}
