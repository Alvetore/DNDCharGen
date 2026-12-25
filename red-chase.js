// Interface Kr45n1y v2.0, Hot Pursuit, стр. 28–31. У каждой машины своя
// координата. Решения о перемещении применяются одновременно в конце раунда.
import {vehicles,allVehicles,vehicleChecks} from './red-fleet.js'
import {initiative} from './red-abilities.js'
import {rangeBands} from './red-ammo.js'

export const speeds=[60,40,20,15,10,8]
const difficulties=[13,15,17,21,24,29]
export const driving=[...new Set(Object.values(vehicleChecks).map(([skill])=>skill))]
export const maneuvers={
  nos:['NOS',13],pit:['Полицейский манёвр PIT',15],pass:['Выход вперёд',17],
  close:['Подтянуться ближе',13],ram:['Таран',17],
  sharp:['Резкий манёвр',13],turn:['Крутой поворот',13],stop:['Экстренная остановка',13],
  drift:['Дрифт',17],jump:['Прыжок',17],land:['Посадка',13],air:['Фигурный манёвр',17],
  danger:['Препятствие',null]
}
const within=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const record=v=>v&&typeof v==='object'&&!Array.isArray(v)
const named=(s,max=60)=>typeof s==='string'&&s.trim()&&s.length<=max&&!/[\x00-\x1f]/.test(s)
const live=v=>!!v&&v.hp>0&&!v.out
const active=s=>s.rows.filter(live)
const invalid=()=>{throw Error('Некорректная погоня Cyberpunk RED.')}
export function readChase(raw={rows:[],round:0,phase:'setup',log:[]}){
  if(!record(raw))invalid()
  const {rows,round,phase,log}=raw
  if(!Array.isArray(rows)||rows.length>40||!Array.isArray(log)||log.length>32||
    !Array.from(log).every(line=>named(line,400))||!['setup','action','position','end'].includes(phase)||
    !within(round,0,99999)||(phase==='setup')!==(round===0))invalid()
  const initOk=n=>n===null&&phase==='setup'||within(n,-99,199)
  const result={round,phase,log:[...log],rows:Array.from(rows,(v,index)=>{
    if(!record(v))invalid()
    const {name,skill,base,ref,hero,hp,max,speed,nos,pos,init,spent,pit,near,move,out,pending,crew}=v
    if(!named(name)||!driving.includes(skill)||!within(base,0,99)||!within(ref,0,99)||
      ![hero,spent,pit,out].every(x=>typeof x==='boolean')||!within(max,1,9999)||!within(hp,0,max)||
      !speeds.includes(speed)||!within(nos,0,999)||!within(pos,-999999,999999)||!initOk(init)||
      near!==null&&(!within(near,0,rows.length-1)||near===index||!spent)||
      move!==null&&(![-1,0,1].includes(move)||phase!=='position'||!live(v))||
      !['','failure','control','ram'].includes(pending)||pending&&(!spent||phase!=='action'||!live(v))||
      phase==='setup'&&(spent||pit||near!==null||out)||!Array.isArray(crew)||crew.length>40)invalid()
    return {name,skill,base,ref,hero,hp,max,speed,nos,pos,init,spent,pit,near,move,out,pending,
      crew:Array.from(crew,p=>{
        if(!record(p)||!named(p.name)||!within(p.ref,0,99)||!initOk(p.init))invalid()
        return {name:p.name,ref:p.ref,init:p.init}
      })}
  })}
  if(result.rows.filter(v=>v.hero).length>1||phase!=='setup'&&result.rows.length<2||
    ['action','position'].includes(phase)&&(active(result).length<2||
      Math.max(...active(result).map(v=>v.pos))-Math.min(...active(result).map(v=>v.pos))>8)||
    phase==='position'&&active(result).some(v=>!positioning(v).speed))invalid()
  return result
}

export function chaseSources(h,d){
  const list=[]
  const add=(name,v)=>{
    // У Hot Pursuit нет строк 25, 45 и 65. Начальную ступень можно выбрать при подготовке погони.
    if(!v.speed)return
    const move=v.nitro&&!speeds.includes(v.speed)?v.speed-5:v.speed
    const speed=speeds.find(n=>n<=move)??speeds.at(-1)
    if(v.nitro)name=name.slice(0,45)+' · Nitro СКО '+v.speed
    list.push({name:name.slice(0,60).trim(),skill:vehicleChecks[v.type][0],
      hp:v.current??v.hp,max:v.hp,speed,nos:v.mods?.nos||0})
  }
  for(const v of allVehicles(h,d.ranks.nomad||0)){
    if(v.active&&v.current&&!v.folded)add((v.copy?'Личный №'+v.ordinal:'Семья №'+v.num)+' · '+v.name,v)
  }
  if(h.hq?.access&&h.hq.rooms.garage)add('ШК · Компактный автомобиль',vehicles.car)
  for(const v of Object.values(vehicles))add(v.name,v)
  return list
}
export function newDriver(source,pos=0,hero=false){
  return {...source,pos,hero,base:10,ref:6,init:null,out:false,crew:[],...freshTurn()}
}
function freshTurn(){
  return {spent:false,pit:false,near:null,move:null,pending:''}
}
export function chaseBase(v,d){
  return v.hero?d.bases[v.skill]:v.base
}
export function positioning(v){
  const damaged=v.hp*2<v.max
  const level=speeds.indexOf(v.speed)+Number(damaged)+Number(v.pit)
  return {damaged,speed:speeds[level]||0,dc:difficulties[level]??null}
}
export function distance(s,i,j){
  const a=s.rows[i],b=s.rows[j],gap=Math.abs(a.pos-b.pos)
  const band=rangeBands[Math.max(0,gap-1)]
  if(!band)return {gap}
  const near=a.near===j||b.near===i
  return {gap,band,jump:Number(band.split('–')[Number(!near)]),melee:near&&gap<=1}
}
function note(s,text){
  s.log.push((s.round?'Р'+s.round+' · ':'')+text)
  if(s.log.length>32)s.log.shift()
}
export function endChase(s,reason='Погоня завершена'){
  s.phase='end'
  for(const v of s.rows){v.pending='';v.move=null}
  note(s,reason)
}
export function checkEnd(s){
  if(s.phase==='setup'||s.phase==='end')return
  if(s.phase==='position')for(const v of active(s))if(!positioning(v).speed){
    v.out=true
    v.move=null
    note(s,v.name+' · СКО ниже 8. Потеря контроля и авария.')
  }
  const positions=active(s).map(v=>v.pos)
  if(positions.length<2)return endChase(s,'Осталось меньше двух ТС в движении.')
  if(Math.max(...positions)-Math.min(...positions)>8)endChase(s,'Отрыв больше 8 клеток. Лидер скрылся.')
}
export function beginChase(s,d,roll,boost=false){
  if(s.phase!=='setup'||active(s).length<2)return 'Нужны два исправных транспортных средства.'
  for(const v of s.rows){
    v.init??=(v.hero?initiative(d,boost):v.ref)+roll(10)
    for(const p of v.crew)p.init??=p.ref+roll(10)
  }
  s.phase='action'
  s.round=1
  note(s,'Погоня началась. Ничьи инициативы разрешает рефери.')
  checkEnd(s)
  return ''
}
export function beginPositioning(s){
  if(s.phase!=='action')return 'Сейчас другая фаза.'
  if(active(s).some(v=>v.pending))return 'Сначала определите последствия манёвра.'
  s.phase='position'
  checkEnd(s)
  return ''
}
export function decidePosition(s,i,move,total){
  const v=s.rows[i]
  if(s.phase!=='position'||!live(v)||v.move!==null||![-1,0,1].includes(move))return 'Перемещение недоступно.'
  const {dc}=positioning(v)
  if(move===1&&(!dc||!Number.isInteger(total)))return 'Нужна проверка позиционирования.'
  v.move=move===1&&total<=dc?0:move
  note(s,v.name+' · '+(move===1?'позиционирование '+total+' против СЛ '+dc+' · ':'')+
    (v.move===1?'вперёд на 1':v.move===-1?'назад на 1':'на месте'))
  return ''
}
export function nextRound(s){
  if(s.phase!=='position'||active(s).some(v=>v.move===null))return 'Выберите перемещение для всех ТС.'
  if(s.round>=99999)return 'Достигнут предел раундов.'
  for(const v of s.rows){
    if(live(v))v.pos+=v.move
    Object.assign(v,freshTurn())
  }
  // Сетка относительная. При продолжительной погоне важен только разрыв.
  const start=Math.min(...active(s).map(v=>v.pos))
  for(const v of active(s))v.pos-=start
  checkEnd(s)
  if(s.phase!=='end'){s.round++;s.phase='action'}
  return ''
}
export function planManeuver(s,d,i,key,j,difficulty){
  const v=s.rows[i],target=s.rows[j]
  if(s.phase!=='action'||!live(v)||v.spent||!Object.hasOwn(maneuvers,key))return {error:'Манёвр недоступен.'}
  const base=chaseBase(v,d)
  if(base<9)return {error:'Основа управления ниже 9. Действие уходит на удержание контроля.'}
  const [name,fixed]=maneuvers[key],dc=fixed??difficulty
  if(!within(dc,1,99))return {error:'Укажите СЛ препятствия.'}
  if(key==='nos'&&!v.nos)return {error:'Нет доступных баллонов NOS.'}
  if(['pit','pass','ram','close'].includes(key)){
    if(!live(target)||v===target)return {error:'Выберите другое ТС в погоне.'}
    const gap=target.pos-v.pos
    if(key==='ram'&&gap!==0)return {error:'Для тарана займите одну клетку с целью.'}
    if(key==='pit'&&Math.abs(gap)>1||key==='pass'&&(gap<0||gap>1))return {error:'Нужна соседняя цель.'}
  }
  return {i,j,key,dc,name,base,round:s.round}
}
export function performManeuver(s,d,plan,total){
  const {i,j,key,dc}=plan
  const check=planManeuver(s,d,i,key,j,dc)
  if(check.error||s.round!==plan.round||!Number.isInteger(total))return check.error||'Проверьте результат.'
  const v=s.rows[i],target=s.rows[j],success=total>check.dc
  v.spent=true
  // NOS даёт клетку даже при провале проверки контроля.
  if(key==='nos'){v.nos--;v.pos++}
  if(!success)v.pending=['pass','nos'].includes(key)?'control':'failure'
  else if(key==='pit')target.pit=true
  else if(key==='pass')v.pos=target.pos+1
  else if(key==='close')v.near=j
  else if(key==='ram')v.pending='ram'
  note(s,v.name+' · '+check.name+(['pit','pass','ram','close'].includes(key)?' → '+target.name:'')+
    ' · '+total+' против СЛ '+check.dc+' · '+(success?'успех':'провал'))
  if(key==='ram'&&success)note(s,'Таран · урон и травмы определяются по основной книге, стр. 192. Внесите ПСП обеих машин.')
  checkEnd(s)
  return ''
}
export function resolveManeuver(s,i,outcome){
  const v=s.rows[i]
  if(!v?.pending||!['back','control','out','continue'].includes(outcome)||
    outcome==='back'&&v.pending!=='failure'||outcome==='control'&&v.pending!=='failure')return 'Проверьте решение рефери.'
  if(outcome==='back')v.pos--
  if(outcome==='out')v.out=true
  v.pending=outcome==='control'?'control':''
  note(s,v.name+' · '+({back:'назад на 1',control:'потеря контроля',out:'выходит из погони',continue:'продолжает движение'})[outcome])
  checkEnd(s)
  return ''
}
