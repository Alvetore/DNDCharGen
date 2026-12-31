import {calculateCP,checkCP,skillBase} from './cp2020.js'
import {catalog} from './cp2020-market.js'
import {firearm} from './cp2020-firearms.js'
import {distance} from './cp2020-shooting.js'
import {rivalPenalty} from './cp2020-reputation.js'

const die=(count,sides=10,divisor=1)=>({count,sides,divisor})
const gas=(name,note,damage=[])=>({name,note,damage,size:3,gas:true})
// С. 63, 99, 110. Для газа вместо общей зоны гранаты задан радиус облака.
const grenades={
  frag:{name:'Осколочная',damage:[die(7,6)]},
  fire:{name:'Зажигательная',damage:[die(4,6),die(4,6),die(4,6)]},
  stun:{name:'Оглушающая',note:'Спасбросок от оглушения со штрафом −5.'},
  blind:{name:'Ослепляющая',note:'Слепота на 4 хода.'},
  sound:{name:'Звуковая',note:'Потеря слуха на 4 хода.'},
  flash:{name:'Светошумовая',note:'В основной книге отдельная длительность не указана. Эффект определяет Рефери.'},
  nausea:gas('Газ · тошнотворный','Болезнь, РЕФ −4. При успехе РЕФ −2.'),
  tear:gas('Газ · слезоточивый','Раздражение, РЕФ −2. При успехе РЕФ −1.'),
  sleep:gas('Газ · транквилизатор','Сон. При успехе только сонливость.'),
  toxin1:gas('Газ · био-токсин I','При успешном спасброске только 2к6.',[die(4,6)]),
  toxin2:gas('Газ · био-токсин II','При успешном спасброске только 4к6.',[die(8,6)]),
  nerve:gas('Газ · нервно-паралитический','При успешном спасброске только 4к10.',[die(8)])
}
const grenade={size:5,payloads:grenades}
const thrown={thrown:true,skill:'athletics'}
const heavy={skill:'heavyWeapons'}
const rocket='Если боеголовка бронебойная, разделите SP пополам. Прошедший урон сохраняется.'
const flame='Определите обе границы полосы огня. Мягкая броня защищает только при SP выше 15 и теряет 2 SP за ход горения.'

// С. 61–63, 91–92, 99, 110–111. Один снаряд за расчёт. Снаряжение и броню не списываем.
export const areaWeapons={
  'w-grenade':{name:'Ручная граната',...thrown,...grenade},
  'w-grenade-launcher':{name:'Гранатомёт',...heavy,...grenade},
  'w-ka-f253':{name:'Огнемёт K-A F-253',...heavy,size:2,damage:[die(2),die(1),die(1,6)],note:flame},
  'w-militech-rpg-a':{name:'Militech Arms RPG-A',...heavy,size:4,damage:[die(6)],note:rocket},
  'w-scorpion-16':{name:'Ракета Scorpion 16',...heavy,size:6,damage:[die(7)],note:rocket},
  'w-mine':{name:'Мина',damage:[die(4)],payloads:{
    mine:{name:'Наземная',size:2},
    claymore:{name:'Клеймор',shape:'Два конуса и центральный круг',note:'Передний конус 6 × 75 м, задний 6 × 6 м. Ширина центрального круга 6 м. На с. 99 дан упрощённый вариант с линией 5 м.'}
  }},
  'w-c6':{name:'C-6 «Flatfire»',scalable:true,size:5,damage:[die(8)]},
  'c-grenade-launcher':{name:'Кибергранатомёт',...heavy,...grenade,range:225},
  'c-micro-missile':{name:'Кибероружие · микроракета',...heavy,range:200,accuracy:2,size:2,damage:[die(4,6)],note:'Каждую микроракету считайте отдельно. До двух за ход.'},
  'c-flamethrower':{name:'Кибероружие · огнемёт',skill:'handgun',range:1,size:1,damage:[die(2,6),die(1,6,2),die(1,6,2)],note:flame},
  molotov:{name:'Коктейль Молотова',...thrown,scalable:true,size:2,damage:[die(2)]},
  plastic:{name:'Пластид',scalable:true,size:4,damage:[die(7)]},
  tnt:{name:'TNT',scalable:true,size:3,damage:[die(4)]}
}

export function areaWeapon(item){
  return typeof item?.id==='string'&&Object.hasOwn(areaWeapons,item.id)&&catalog.has(item.id)
}

const valid=(value,min,max)=>Number.isInteger(value)&&value>=min&&value<=max

export function areaPlan(h,id,{mode,payload,units=1,extraKg=0,band=1,meters=null,mod=0,aim=0,luck=0,rival=''}={}){
  if(h.system!=='cp2020'||typeof id!=='string'||!Object.hasOwn(areaWeapons,id))throw Error('Выберите оружие Cyberpunk 2020.')
  const weapon=areaWeapons[id]
  const {skill,thrown,payloads,scalable}=weapon
  if(mode===undefined)mode=skill?'attack':'effect'
  const fear=rivalPenalty(h,rival,mode==='attack')
  if(!['attack','effect','scatter'].includes(mode)||mode==='attack'&&!skill)throw Error('Проверьте режим расчёта.')
  if(mode!=='attack'&&(luck!==0||mod!==0||aim!==0||extraKg!==0))throw Error('Поправки применяются только к атаке.')
  if(mode==='scatter')return {mode,luck,damage:[]}
  if(!valid(units,1,scalable?999:1))throw Error('Проверьте количество игровых единиц.')
  if(payload===undefined)payload=payloads?Object.keys(payloads)[0]:''
  if(typeof payload!=='string'||(payloads?!Object.hasOwn(payloads,payload):payload!==''))throw Error('Выберите доступный тип.')
  const type=payloads?.[payload]
  const {size,shape,damage=[],note,gas=false}={...weapon,...type}
  const name=weapon.name+(type?' · '+type.name:'')
  const zone=shape||(gas?'Радиус облака ':'Зона ')+size*units+' м'
  const plan={id,name,mode,payload,zone,damage,note,gas,luck}
  if(mode==='effect')return plan
  const d=calculateCP(h),item=catalog.get(id)
  if(!valid(luck,0,d.luck))throw Error('Доступная Удача · '+d.luck+'.')
  if(!valid(aim,0,3))throw Error('Прицеливание · до трёх раундов.')
  if(!valid(mod,-99,99))throw Error('Укажите целую поправку от −99 до +99.')
  if(!valid(extraKg,0,thrown?99:0))throw Error('Проверьте вес сверх первого килограмма.')
  const range=thrown?10*(d.current.body-extraKg):weapon.range??firearm(item).range
  if(thrown&&(range<=0||meters!==null&&meters>range||meters===null&&band===4))
    throw Error('Предельная дальность броска · '+Math.max(range,0)+' м.')
  band=distance(range,meters,band)
  const skillTotal=skillBase(h,d,skill),accuracy=weapon.accuracy??item?.accuracy??0
  const base=skillTotal+accuracy+mod+aim+luck+fear
  return {...plan,skill,skillTotal,range,band,accuracy,mod,aim,base,rival,difficulty:10+5*band}
}

// Первую кость проверяем отдельно. При промахе бросок урона относится к новому центру.
export function areaAttack(plan,face,extra){
  const check=plan.mode==='attack'?checkCP(plan.base,plan.difficulty,face,extra):null
  const scatter=plan.mode==='scatter'||check?.success===false
  const maximum=!!check?.success&&plan.band===0&&!plan.gas
  return {...plan,check,face,extra,scatter,maximum}
}

// Гранатная таблица на с. 99, вид со стороны атакующего. Клетки 1/3 и 8/10
// лежат на одной оси. Расстояние всегда определяет вторая кость.
const directions=['↓ назад','↙ назад и влево','↓ назад','↘ назад и вправо','← влево',
  '→ вправо','↖ вперёд и влево','↑ вперёд','↗ вперёд и вправо','↑ вперёд']
function read(roll,sides){
  const n=roll(sides)
  if(!valid(n,1,sides))throw Error('Нужен результат 1к'+sides+'.')
  return n
}
function offset(roll){
  const face=read(roll,10)
  return {face,direction:directions[face-1],meters:read(roll,10)}
}
export function areaDice({scatter,gas,maximum,damage}){
  const groups=[]
  if(scatter)groups.push({label:'Рассеивание · направление, метры',count:2,sides:10})
  if(gas)groups.push({label:'Ветер на втором ходу · направление, метры',count:2,sides:10})
  damage.forEach(({count,sides},i)=>{
    if(!maximum||i)groups.push({label:damage.length>1?'Ход '+(i+1):'Урон',count,sides})
  })
  return groups
}
export function areaResult(attack,roll){
  const scatter=attack.scatter?offset(roll):null
  const wind=attack.gas?offset(roll):null
  const turns=attack.damage.map(({count,sides,divisor},i)=>{
    const maximum=attack.maximum&&i===0
    const faces=Array.from({length:count},()=>maximum?sides:read(roll,sides))
    const total=Math.max(1,Math.floor(faces.reduce((sum,n)=>sum+n,0)/divisor))
    return {faces,divisor,total,maximum}
  })
  return {scatter,wind,turns}
}
