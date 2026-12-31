import {calculateCP,skillBase,isCP} from './cp2020.js'
import {divided} from './cp2020-hit.js'

// Поправки за тип транспорта, а не за конкретную модель (с. 113).
export const vehicleTypes={
  car:['Автомобиль',0,'driving'],limo:['Лимузин',-3,'driving'],sport:['Спорткар',2,'driving'],
  motorcycle:['Мотоцикл',1,'motorcycle'],truck:['Грузовик',-4,'driving'],boat:['Лодка',-1,null],
  av4:['AV-4',-2,'pilotAV'],av6:['AV-6',2,'pilotAV'],av7:['AV-7',1,'pilotAV'],
  rotor:['Винтокрыл',0,'pilotRotor'],tilt:['Конвертоплан',0,'pilotRotor'],other:['Другой тип',0,null]
}
export const controls=['driving','motorcycle','heavyMachinery','pilotRotor','pilotFixed','pilotDirigible','pilotAV']

// С. 181–182. Эти примеры для ручного расчёта не создают записей в инвентаре.
export const vehicleExamples={
  car:['Автомобиль','car',0,50],osprey:['Bell Boeing V-22B Osprey','tilt',0,200],
  train:['МагЛев · вагон','other',null,80],bell:['Bell F-152 Aerogyro','rotor',null,40],
  av4:['AV-4','av4',40,100],av6:['AV-6','av6',40,100],av7:['AV-7','av7',null,50]
}
const integer=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
function die(roll,sides){
  const n=roll(sides)
  if(!integer(n,1,sides))throw Error('Нужен результат 1к'+sides+'.')
  return n
}

export function drivePlan(h,{type,skill,difficulty,speed=1,handling=0,luck=0,mod=0}){
  if(!isCP(h)||typeof type!=='string'||!Object.hasOwn(vehicleTypes,type))throw Error('Выберите тип транспорта.')
  if(!controls.includes(skill))throw Error('Уточните навык управления у Рефери.')
  if(![15,20,25].includes(difficulty)||!integer(speed,1,4))throw Error('Укажите сложность и превышение скорости.')
  if(!integer(handling,-99,99)||!integer(mod,-99,99))throw Error('Поправки должны быть целыми от −99 до +99.')
  const d=calculateCP(h)
  if(!integer(luck,0,d.luck))throw Error('Доступная Удача · '+d.luck+'.')
  const skillTotal=skillBase(h,d,skill)
  const typeBonus=vehicleTypes[type][1],penalty=2*(speed-1)
  const base=skillTotal+typeBonus+handling-penalty+luck+mod
  return {base,skill,skillTotal,typeBonus,handling,penalty,mod,difficulty,luck,air:skill.startsWith('pilot')}
}

// После неудачного манёвра отдельный бросок определяет, нужны ли кости заноса и урона.
export function lossDice(face,air){
  if(!integer(face,1,6)||typeof air!=='boolean')throw Error('Проверьте бросок потери управления.')
  if(face<=2)return []
  const groups=[{count:1,sides:10,label:air?'Потеря высоты':'Занос'}]
  if(face>=5&&!air)groups.push({count:5,sides:6,label:'Урон машине'})
  return groups
}
export function controlLoss(face,air,roll){
  const groups=lossDice(face,air)
  const distance=groups.length?die(roll,10):0
  const meters=distance*(air?(face>=5?30:15):3)
  const faces=groups.length===2?Array.from({length:5},()=>die(roll,6)):[]
  return {face,distance,meters,faces,loss:faces.reduce((sum,n)=>sum+n,0)}
}

export const weights={tiny:['Маленький ящик',0.5],light:['Человек',1],medium:['Мотоцикл',2],heavy:['Автомобиль',3],huge:['Грузовик',4]}
export function collisionPlan(speed,weight){
  if(!integer(speed,0,9999))throw Error('Укажите целую скорость от 0 до 9999 в единицах вашей игры.')
  if(typeof weight!=='string'||!Object.hasOwn(weights,weight))throw Error('Выберите объект столкновения.')
  const factor=weights[weight][1],dice=Math.floor(speed/20)*factor
  const whole=Math.floor(dice),half=whole!==dice
  return {speed,factor,whole,half}
}
// Дробная кость для очень лёгкого объекта — последняя 1к6 пополам.
// Урон при столкновении сразу снимается с SDP, броня не вычитается.
export function collisionDamage(speed,weight,roll){
  const {whole,half}=collisionPlan(speed,weight)
  const faces=Array.from({length:whole},()=>die(roll,6))
  const last=half?die(roll,6):0
  const loss=faces.reduce((sum,n)=>sum+n,0)+Math.floor(last/2)
  return {faces,last,loss,passenger:Math.floor(loss/2)}
}

// Против каждого попадания SP действует отдельно. С. 102, 109, 111 и 113.
export function vehicleHits(damages,sp,kind){
  if(!Array.isArray(damages)||!damages.length||damages.length>100||
    !Array.from(damages).every(n=>integer(n,1,9999)))throw Error('Введите от 1 до 100 попаданий, каждое от 1 до 9999.')
  if(!integer(sp,0,999))throw Error('Укажите броню от 0 до 999 SP. Для машины без брони укажите 0.')
  if(!['normal','ap','piercing'].includes(kind))throw Error('Выберите тип попадания.')
  const protection=kind==='normal'?sp:divided(sp,2)
  const hits=damages.map(n=>{
    const through=Math.max(0,n-protection)
    return kind==='ap'?divided(through,2):through
  })
  return {protection,hits,loss:hits.reduce((sum,n)=>sum+n,0)}
}
