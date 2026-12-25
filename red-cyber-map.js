import {locations,sections} from './red-market.js'
import {button,esc,icon} from './views.js'

const labels={neural:'Нейролинк',audio:'Кибераудио',...locations}
export const zoneName=part=>labels[part]||sections[part]
function bodyParts({count}){
  const parts=['audio','neural',...(count.monoVision?['mono','chip']:['eyeR','eyeL']),
    'armR','armL','internal','external','legR','legL','fashion','borg']
  if(!count.monoVision)parts.push('chip')
  parts.push('limb')
  if(count.shoulder)parts.push('arm3','arm4')
  if(count.face)parts.push('eye1','eye2','eye3','eye4','eye5')
  return parts
}

// Опции пары видны в обеих зонах. Особые основы и покрытия доступны и в своём разделе.
export function forZone(item,part){
  if(!item.cyber)return false
  if(item.section===part||item.parts?.includes(part))return true
  if(part==='audio')return item.id==='array'
  return (part==='eyeR'||part==='eyeL')&&item.id==='monoVision'
}
export function zoneInfo(gear,part){
  const members=gear.lines.filter(({item})=>forZone(item,part))
  const used=gear.used[part]||0
  const capacity=gear.capacity[part]??(members.some(({item})=>item.flesh)?1:null)
  const names=members.sort((a,b)=>Number(b.item.base!==undefined)-Number(a.item.base!==undefined))
    .map(({item,n})=>item.name+(gear.techSlots[part]===item.key?' · Техник +1':'')+(item.protects?' · '+item.label:'')+(n>1?' ×'+n:''))
  const fingers='finger.'+part
  if(gear.capacity[fingers])names.push('Киберпальцы · '+(gear.used[fingers]||0)+'/'+gear.capacity[fingers])
  const status=capacity!==null?capacity?used+'/'+capacity:'Без слотов':
    part==='chip'?'Нет разъёма':part==='borg'||part==='limb'?(names.length?'Установлено':'Нет имплантов'):'Нет основы'
  return {names,status,capacity,used}
}
function zoneTile(gear,part,selected,action){
  const {names,status,capacity,used}=zoneInfo(gear,part)
  if(action==='redZoneInfo'&&!names.length)action='redShop'
  const title=part==='neural'&&gear.count.neuroport?'Нейропорт':zoneName(part)
  const text=names.join(' · ')
  const state=action==='redBrowse'?`aria-pressed="${selected===part}"`:
    `aria-haspopup="dialog" aria-description="${action==='redZoneInfo'?'Посмотреть установленные импланты':'Установить импланты'}"`
  const meter=capacity?`<span class="redCapacity" aria-hidden="true">${Array.from({length:capacity},(_,i)=>`<i${i<used?' class="used"':''}></i>`).join('')}</span>`:''
  return `<button type="button" class="redZone${names.length?' installed':''}" data-action="${action}" data-value="zone:${part}"
    ${state} title="${esc([title,status,text].filter(Boolean).join(' · '))}">
    <b>${title}</b><span>${names.length?icon('check',13):icon('plus',13)}${status}</span>
    ${meter}${text?`<small>${esc(text)}</small>`:''}
  </button>`
}
export function cyberMap(gear,selected='',action='redShop'){
  return `<div class="redMap" role="group" aria-label="Схема киберимплантов">
    <div class="redFigure" aria-hidden="true"></div>
    ${bodyParts(gear).map(part=>zoneTile(gear,part,selected,action)).join('')}
  </div>`
}
export function zoneSummary(gear,part){
  const {names,status,capacity,used}=zoneInfo(gear,part)
  const upgraded=!!gear.techSlots[part],locked=upgraded&&used>=capacity
  const change=gear.slotBases[part]?`<div class="redTechSlot">
    ${button('redTechSlot',upgraded?'Отменить +1 слот':'Техник · +1 слот',upgraded?'minus':'plus','small','zone:'+part,locked?'disabled':'')}
    <small>${locked?'Для отмены освободите один слот.':upgraded?'Модификация Техника установлена.':'Отметьте готовую модификацию. Проверка и материалы учитываются отдельно.'}</small>
  </div>`:''
  return `<div class="redZoneSummary"><b>${zoneName(part)}</b> · ${capacity?'Занято слотов ':''}${status}
    ${names.length?`<small>${names.map(esc).join(' · ')}</small>`:''}${change}</div>`
}
