import {endAcpaDay} from './red-acpa.js'
import {recoveryBoost} from './red-hq.js'
// Основная книга, стр. 186–188 и 220–223. Для потери уха берём полную запись со стр. 221.
export const traumaZones={body:'Тело',head:'Голова'}
const walking='После движения пешком дальше 4 м за ход снова потеряйте 5 ПЗ.'
const eye='−4 к дальнобойным атакам и Восприятию на зрение.'
const basic='Первая помощь или Парамедицина СЛ13'
const fracture='Парамедицина СЛ15 или Хирургия СЛ17'
const minor='Парамедицина или Хирургия СЛ13'
const surgery='Хирургия СЛ'
const rows={
  // Название, эффект, СЛ Парамедицины для быстрой помощи, лечение, числовые эффекты.
  // Если лечение не указано, быстрая помощь лечит навсегда и доступна также по Первой помощи.
  body:[
    ['Оторванная рука','Выпустите предметы из этой руки.',0,surgery+17,{death:1}],
    ['Оторванная кисть','Выпустите предметы из этой руки.',0,surgery+17,{death:1}],
    ['Разрыв лёгкого','СКО −2, минимум 1.',15,surgery+15,{move:2,death:1}],
    ['Перелом рёбер',walking,13,fracture,{walking:5}],
    ['Перелом руки','Рука недоступна. Выпустите всё, что держали в ней.',13,fracture],
    ['Инородное тело',walking,13,null,{walking:5}],
    ['Перелом ноги','СКО −4, минимум 1.',13,fracture,{move:4}],
    ['Разрыв мышц','−2 к рукопашным атакам.',13,null,{melee:2}],
    ['Травма позвоночника','В следующий ход доступно только перемещение.',15,surgery+15,{death:1}],
    ['Раздробленные пальцы','−4 к действиям этой рукой.',13,surgery+15],
    ['Оторванная нога','СКО −6, минимум 1. Уклоняться нельзя.',0,surgery+15,{move:6,death:1,evade:false}]
  ],
  head:[
    ['Потеря глаза',eye,0,surgery+17,{ranged:4,death:1}],
    ['Травма мозга','−2 ко всем действиям.',0,surgery+17,{penalty:2,death:1}],
    ['Повреждение глаза',eye,15,surgery+13,{ranged:4,death:1}],
    ['Сотрясение','−2 ко всем действиям.',13,null,{penalty:2}],
    ['Перелом челюсти','−4 к действиям, связанным с речью.',13,minor],
    ['Инородное тело',walking,13,null,{walking:5}],
    ['Хлыстовая травма шеи','',13,minor,{death:1}],
    ['Трещина черепа','Попадание в голову наносит тройной урон после брони.',15,'Парамедицина или Хирургия СЛ15',{headMultiplier:3,death:1}],
    ['Повреждение уха',walking,13,surgery+13,{walking:5}],
    ['Раздавленная трахея','Говорить нельзя.',0,surgery+15,{death:1}],
    ['Потеря уха',walking+' −4 к Восприятию на слух.',0,surgery+17,{walking:5,death:1}]
  ]
}
export const injuries=new Map()
for(const [zone,list] of Object.entries(rows)){
  list.forEach(([name,text,dc,cure,effects={}],i)=>{
    const key=zone+'.'+(i+2)
    const effect=[text,effects.death?'Штраф к спасброску от смерти +1.':''].filter(Boolean).join(' ')
    const aid=dc?cure?'Парамедицина СЛ'+dc:basic:''
    injuries.set(key,{key,zone,total:i+2,name,effect,dc,aid,cure,effects})
  })
}

// wounds[key] = true означает временную помощь до конца дня. Такие травмы остаются занятыми.
export function readTrauma(raw){
  const state={wounds:{},penalty:0,failed:false,stable:false,pending:{head:0,body:0}}
  if(raw===undefined)return state
  const invalid=()=>{throw Error('Некорректные травмы Cyberpunk RED.')}
  const record=obj=>obj&&typeof obj==='object'&&!Array.isArray(obj)
  const count=n=>Number.isSafeInteger(n)&&n>=0&&n<=999999
  if(!record(raw)||!record(raw.wounds)||!record(raw.pending)||!count(raw.penalty)||
    typeof raw.failed!=='boolean'||typeof raw.stable!=='boolean'||raw.failed&&raw.stable)invalid()
  for(const [key,patched] of Object.entries(raw.wounds)){
    const info=injuries.get(key)
    if(!info||typeof patched!=='boolean'||patched&&!(info.dc&&info.cure))invalid()
    state.wounds[key]=patched
  }
  for(const zone of Object.keys(traumaZones)){
    if(!count(raw.pending[zone]))invalid()
    state.pending[zone]=raw.pending[zone]
  }
  return {...state,penalty:raw.penalty,failed:raw.failed,stable:raw.stable}
}
import {hasMaintenance} from './red-housing.js'
// Особые последствия критических травм. Interface, стр. 91, 107, 120, 143, 154 и 158.
const immune=new Set(['body.4','body.9','body.10','head.5','head.6','head.8','head.9','head.11','head.12'])
export function injuryScale(h,key){
  if(h.fbc&&immune.has(key))return 0
  if(h.kit?.cyberSkull&&['head.6','head.9'].includes(key))return 0
  if(key==='body.6'||key==='body.8'){
    const arms=key==='body.6',parts=arms?['armL','armR']:['legL','legR']
    if(arms&&h.kit?.shoulder)parts.push('arm3','arm4')
    if(parts.every(part=>h.kit?.['reinforced.'+part]))return 0
  }
  if(key==='body.10'&&h.kit?.cyberSpine)return 0
  if(key==='head.8'&&h.kit?.racerBracer)return 0
  if(key==='head.2'&&h.kit?.monoVision&&!Object.keys(h.kit).some(k=>k.startsWith('eye.')||k.startsWith('bugEye.')||k.startsWith('sponsoredEye.')))return 2
  return 1
}
export function traumaEffects(h){
  const state=h.trauma
  const result={move:0,penalty:0,death:state?.penalty||0,melee:0,ranged:0,headMultiplier:2,walking:0,evade:true}
  if(h.street?.addicted.includes('berserker'))result.death++
  for(const [key,patched] of Object.entries(state?.wounds||{})){
    if(patched||!injuryScale(h,key))continue
    for(const [stat,n] of Object.entries(injuries.get(key).effects)){
      if(stat==='evade'||stat==='headMultiplier')result[stat]=n
      else result[stat]+=n*injuryScale(h,key)
    }
  }
  if(h.kit?.cyberSkull)result.headMultiplier=1
  return result
}
export function mortalHit(h,zone){
  if(!Object.hasOwn(traumaZones,zone))return
  const state=h.trauma??=readTrauma()
  state.stable=false
  state.penalty=Math.min(999999,state.penalty+1)
  state.pending[zone]=Math.min(999999,state.pending[zone]+1)
}
// Состояние зависит и от урона, и от максимума ПЗ. Уже полученные травмы
// и ещё не определённые броски по зоне не исчезают при восстановлении ПЗ.
// true означает, что требуется обновить рассчитанный штраф к спасброску.
export function syncTrauma(h,hp){
  const state=h.trauma
  if(!state)return false
  if(!h.damage||h.damage>=hp)state.stable=false
  if(h.damage>=hp||(!state.penalty&&!state.failed))return false
  state.penalty=0
  state.failed=false
  return true
}
export function deathSave(h,d,face){
  const state=h.trauma
  if(d.current!==0||state.failed||!Number.isInteger(face)||face<1||face>10)return
  const penalty=traumaEffects(h).death
  state.failed=face===10||face+penalty>=(d.gear?.body??d.effective.ТЕЛО)
  state.penalty=Math.min(999999,state.penalty+1)
  state.stable=false
  return {penalty,failed:state.failed}
}
export function canInflate(h){
  return !!h.kit?.bcAirRider&&!h.black.airRider&&!!injuryScale(h,'head.8')
}
export function addInjury(h,d,key,applyDamage=true,cause=''){
  const row=injuries.get(key),state=h.trauma
  if(!row)return 'Выберите травму.'
  if(Object.hasOwn(state.wounds,key))return 'Эта травма уже есть. Перебросьте 2к6.'
  if(state.pending[row.zone]>0)state.pending[row.zone]--
  if(!injuryScale(h,key))return ''
  if(key==='head.8'&&cause==='crash'&&canInflate(h)){
    h.black.airRider='inflated'
    return ''
  }
  state.wounds[key]=false
  if(applyDamage&&!h.street?.doses.berserker){
    h.damage=Math.min(d.hp,h.damage+5)
    syncTrauma(h,d.hp)
  }
  return ''
}
export function treatInjury(h,key,quick){
  const row=injuries.get(key),list=h.trauma.wounds
  if(!row||!Object.hasOwn(list,key))return 'Травмы нет в листе.'
  if(quick&&(!row.dc||list[key]))return 'Быстрая помощь недоступна.'
  if(quick&&row.cure)list[key]=true
  else delete list[key]
  return ''
}
export function stabilizationDC(d){
  return !d.current?15:d.current<d.threshold?13:10
}
export function stabilize(h,d){
  if(h.trauma.failed||!h.damage)return
  if(!d.current)h.damage=d.hp-1
  h.trauma.stable=true
  syncTrauma(h,d.hp)
}
export const dailyRecovery=(h,d)=>d.gear.body+(!h.fbc&&h.workshop?.antibiotics?2:0)+recoveryBoost(h)
export function endDay(h,d,rest){
  endAcpaDay(h,rest)
  const state=h.trauma
  for(const key of Object.keys(state.wounds))state.wounds[key]=false
  const healed=rest&&state.stable&&d.current>0&&hasMaintenance(h)?Math.min(h.damage,dailyRecovery(h,d)):0
  const w=h.workshop
  if(w){
    if(w.antibiotics)w.antibiotics--
    if(w.surge)w.surge--
    w.stim=w.stimUsed=w.speedhealUsed=false
  }
  h.damage-=healed
  if(!rest)state.stable=false
  syncTrauma(h,d.hp)
  return healed
}
