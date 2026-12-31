import {validMoney} from './cp2020-market.js'

// С. 58–59. Условия одного часа, в том числе взаимоисключающие варианты.
export const coldOptions={
  jack:['Датаджеки',['Закрыты или нет','Открыты · +10','На голове открыты · +25']],
  travel:['Передвижение',['Пешком или в кабине','Водитель снегохода · +5','Пассажир или на буксире · +10','На буксире под куполом']]
}
export const coldFlags={
  storm:'Метель',warm:'Подходящая одежда',rest:'Отдых снаружи',dome:'Купол на стоянке',
  wet:'Мокрая одежда',wind:'Встречный ветер',razors:'Бритвы без перчаток',limb:'Открытая киберконечность'
}
export function coldMeter({jack=0,travel=0,...flags}={}){
  const valid=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length
  if(!valid(jack,coldOptions.jack[1])||!valid(travel,coldOptions.travel[1])||
    !Object.entries(flags).every(([k,v])=>Object.hasOwn(coldFlags,k)&&typeof v==='boolean'))throw Error('Проверьте условия перехода.')
  const {storm,warm,rest,dome,wet,wind,razors,limb}=flags
  const parts={
    jack:[0,10,25][jack],travel:[0,5,10,0][travel],
    storm:storm?(warm?10:20):0,rest:rest?(warm||dome?5:10):0,
    wet:wet?15:0,wind:wind?10:0,razors:razors?5:0,limb:limb?10:0
  }
  return {parts,total:Object.values(parts).reduce((a,b)=>a+b,0)}
}
export function coldHour(stage,conditions,face){
  if(!Number.isInteger(stage)||stage<0||stage>=7||!Number.isInteger(face)||face<1||face>100)
    throw Error('Для стадий 0–6 нужен результат 1к100.')
  const {total}=coldMeter(conditions)
  return {total,stage:stage+Number(face<total)}
}

// Карта 9. У точки 6 начинается расчищенный участок.
export const roadChecks=[
  ['1 · Гололёд',15,5],['2 · Снежный занос',20,5],['3 · Крутой поворот',10,5],
  ['5 · Объезд блокпоста',15,5],['10 · Обгон снегоочистителя',20,2],
  ['Другой манёвр до точки 6',0,5],['Другой манёвр с точки 6',0,2]
]
export function roadModifier(index,speed,safe){
  if(!Number.isInteger(index)||!roadChecks[index]||![speed,safe].every(n=>Number.isSafeInteger(n)&&n>=0))return null
  const [,base,step]=roadChecks[index]
  const excess=Math.floor(Math.max(0,speed-safe)/5)*step
  return {base,excess,total:base+excess}
}

// С. 50, 52–53, 60. Минута передачи утром во вторник. null — файлы не переданы.
export function nwOutcome(time,count,received,harm){
  if(time!==null&&(!Number.isInteger(time)||time<0||time>=1440))return null
  if(!Number.isInteger(count)||count<3||count>6||!validMoney(received)||typeof harm!=='boolean')return null
  const onTime=time!==null&&time<=510
  const cents=time===null?0:Math.max(0,1000000-Math.round(received*100))
  return {onTime,handouts:[...(onTime?[2,3]:[1,4]),...(harm?[5]:[])],
    total:cents/100,share:Math.floor(cents/count)/100,remainder:cents%count/100}
}
