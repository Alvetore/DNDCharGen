import {calculateCP,skillBase,checkCP,zones} from './cp2020.js'
import {catalog,ammoOptions,spendAmmo} from './cp2020-market.js'
import {firearm,shotStats} from './cp2020-firearms.js'
import {hitZone} from './cp2020-hit.js'
import {rivalPenalty} from './cp2020-reputation.js'
import {directLink} from './cp2020-neural.js'

export const distances=['В упор','Близко','Средне','Далеко','Экстремально']
export function fireModes(gun){
  const modes=gun.burstOnly?{}:{single:'Одиночный'}
  if(gun.burst)modes.burst='Очередь из трёх'
  if(gun.auto&&!gun.shotgun)Object.assign(modes,{auto:'Автоматический',suppress:'Подавление'})
  return modes
}
function integer(n,min,max,message){
  if(!Number.isInteger(n)||n<min||n>max)throw Error(message)
}
export function distance(range,meters,band){
  if(meters===null){
    integer(band,0,4,'Выберите дистанцию.')
    return band
  }
  if(!range)throw Error('Дальность неизвестна. Выберите категорию дистанции.')
  if(!Number.isFinite(meters)||meters<0||meters>range*2)throw Error('Допустимая дистанция · от 0 до '+range*2+' м.')
  return meters<1?0:meters<=range/4?1:meters<=range/2?2:meters<=range?3:4
}

// С. 99, 105–109. Одна цель или одна зона подавления. Состояние листа не меняется.
export function shotPlan(h,index,{mode='single',band=1,meters=null,rounds,width,zone='',mount=0,aim=0,luck=0,mod=0,series=1,ammoId='',rival='',link=''}={}){
  integer(index,0,h.inventory.length-1,'Выберите оружие.')
  const row=h.inventory[index],item=catalog.get(row.id),gun=firearm(item)
  if(!gun||typeof mode!=='string'||!Object.hasOwn(fireModes(gun),mode))throw Error('Недоступный режим стрельбы.')
  if(row.jammed)throw Error('Сначала устраните заклинивание.')
  if(ammoId&&(row.load||!ammoOptions(item).includes(ammoId)))throw Error('Проверьте тип боеприпасов.')
  ammoId=row.load?.id??ammoId
  band=distance(gun.range,meters,band)
  const count=mode==='single'?1:mode==='burst'?3:rounds
  const max=Math.min(gun.auto||3,gun.capacity??Infinity)
  integer(count,1,max,'Укажите от 1 до '+max+' выстрелов.')
  if(row.load&&row.load.count<count)throw Error('В магазине '+row.load.count+'. Зарядите оружие или измените режим.')
  const plan={mode,band,count,ammoId,zone,luck,...shotStats(item,{mode,band,meters,ammoId})}
  const fear=rivalPenalty(h,rival,mode!=='suppress'&&zone!=='vehicle')
  if(mode==='suppress'){
    if(!Number.isFinite(width)||width<2)throw Error('Минимальная ширина зоны огня · 2 м.')
    if(zone!==''||aim!==0||luck!==0||mod!==0||mount!==0||link!=='')throw Error('При подавлении проверку делает цель.')
    return {...plan,width,difficulty:Math.max(1,Math.floor(count/width))}
  }
  if(typeof zone!=='string'||zone!==''&&zone!=='vehicle'&&!Object.hasOwn(zones,zone))throw Error('Проверьте место попадания.')
  if(![0,2,-4].includes(mount))throw Error('Проверьте крепление оружия.')
  const d=calculateCP(h)
  integer(luck,0,d.luck,'Доступная Удача · '+d.luck+'.')
  integer(aim,0,3,'Прицеливание · до трёх раундов.')
  integer(mod,-99,99,'Поправка должна быть целым числом от −99 до +99.')
  integer(series,1,gun.shotgun&&gun.auto||1,'Проверьте число выстрелов в серии.')
  let rate=0
  if(mode==='burst'&&(band===1||band===2))rate=3
  if(mode==='auto'&&band!==0)rate=Math.floor(count/10)*(band===1?1:-1)
  // С. 109. Штраф одинаков для каждой атаки в объявленной серии дробовика.
  if(series>1)rate=-2*(series-1)
  const skill=skillBase(h,d,item.skill)
  const connection=directLink(h.inventory,d.neural,'gun',link)
  if(connection)plan.connection=connection
  const base=skill+plan.accuracy+rate+aim-(Object.hasOwn(zones,zone)?4:0)+mount+luck+mod+fear+(connection?.bonus||0)
  return {...plan,skill,aim,mod,mount,rate,series,base,rival,difficulty:10+5*band,automatic:!!(gun.auto||gun.burst),jam:gun.jam}
}

// Подтверждение после последней обязательной кости. Оригиналы строк сохраняются для отмены.
export function resolveShot(h,index,options,{face,extra,burst}={}){
  const plan=shotPlan(h,index,options)
  const {mode,base,difficulty,count,luck,automatic,jam}=plan
  const check=mode==='suppress'?null:checkCP(base,difficulty,face,extra)
  let hits=0
  if(check?.success){
    if(mode==='burst'){
      integer(burst,1,6,'Нужен результат 1к6 для очереди.')
      hits=Math.max(1,Math.floor(burst/2))
    }else if(mode==='auto')hits=Math.min(count,check.total-difficulty)
    else hits=1
  }
  const jammed=!!(check?.fumble&&automatic&&jam!==null&&check.fumble<=jam)
  const changes={luckSpent:h.luckSpent+luck}
  if(h.inventory[index].load||jammed){
    changes.inventory=h.inventory.map((row,i)=>i===index||row.id===plan.ammoId?{...row}:row)
    spendAmmo(changes,index,count)
    if(jammed)changes.inventory[index].jammed=true
  }
  return {...plan,check,face,extra,burst,hits,jammed,changes}
}

// В ручном режиме сначала вводятся все зоны, затем кости урона в порядке попаданий.
export function hitDice({zone,band,damage,hits}){
  const groups=[]
  if(!hits)return groups
  if(!zone)groups.push({label:'Зоны попаданий',count:hits,sides:10})
  if(damage&&band!==0)groups.push({label:'Урон · по '+damage.count+'к'+damage.sides+' на попадание',count:hits*damage.count,sides:damage.sides})
  return groups
}
export function shotHits({zone,band,damage,hits},roll){
  const results=Array.from({length:hits},()=>{
    if(zone)return {zone}
    const face=roll(10)
    return {zone:hitZone(face),face}
  })
  if(damage)for(const hit of results){
    const {count,sides,bonus}=damage
    hit.faces=Array.from({length:count},()=>{
      const n=band===0?sides:roll(sides)
      integer(n,1,sides,'Нужен результат 1к'+sides+'.')
      return n
    })
    hit.total=hit.faces.reduce((sum,n)=>sum+n,bonus)
  }
  return results
}
