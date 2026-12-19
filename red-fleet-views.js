import {button,icon} from './views.js'
import {vehicles,upgrades,fleetVehicles,fits} from './red-fleet.js'

function picker(title,key,body){
  return `<label class="field"><span>${title}</span><span class="select"><select data-red-fleet="${key}">${body}</select>${icon('chevron-down',16)}</span></label>`
}
const option=(value,label,current)=>`<option value="${value}" ${value===current?'selected':''}>${label}</option>`
const displayName=v=>'№'+v.num+' · '+v.name
function choice(fleet,num){
  const slot=fleet.slots[num-1],prev=fleetVehicles(fleet,num-1)
  const current=slot?.id||(slot?slot.target+':'+slot.mod:'')
  const rows=Object.entries(vehicles).filter(([,v])=>v.rank<=num).map(([id,v])=>option(id,v.name,current))
  const mods=prev.map(v=>{
    const allowed=Object.entries(upgrades).filter(([id])=>fits(v,id,num))
    if(!allowed.length)return ''
    return `<optgroup label="Тюнинг · ${displayName(v)}">${allowed.map(([id,[label]])=>
      option(v.num+':'+id,'№'+v.num+' · '+label,current)).join('')}</optgroup>`
  }).join('')
  return picker('Мото · ранг '+num,num,option('','Не выбрано',current)+
    `<optgroup label="Новый транспорт">${rows.join('')}</optgroup>`+mods)
}

const skills={
  auto:['Вождение','Автомеханика'],bike:['Вождение','Автомеханика'],
  sea:['Судовождение','Судоремонт'],air:['Пилотирование','Авиатехника']
}
function controls(v,d,money){
  const [drive,repair]=skills[v.type]
  const command=(name,title,ico,disabled=false)=>button('redFleet',title,ico,'small',name+':'+v.num,disabled?'disabled':'')
  return `<div class="redFleetTools">
    <div class="row wrapRow">
      ${v.current?button('redCheck',drive+' · '+d.bases[drive],'dices','small',drive):''}
      ${button('redCheck',repair+' · '+d.bases[repair],'dices','small',repair)}
    </div>
    <div class="redFleetDamage">
      <input type="number" name="fleetAmount" min="1" max="999" inputmode="numeric" placeholder="Пункты" aria-label="Урон до вычета ОС или пункты ремонта">
      <span class="select"><select name="fleetKind" aria-label="Тип попадания">
        <option value="normal">Обычный</option><option value="weak">Слабое место</option>
        <option value="piercing">Бронебойный</option><option value="melee">Половина ОС</option>
        <option value="direct">Прямой по ПСП</option></select>${icon('chevron-down',15)}</span>
      ${command('hit','Урон','target',!v.current)}${command('repair','Ремонт ПСП','plus',!v.damage)}
    </div>
    ${v.sp<v.armor?command('armor','Ремонт ОС +1','plus'):''}
    ${!v.current?`<p>Восстановление семьёй займёт неделю. Денег ${money.toLocaleString('ru-RU')} eb.</p>
      ${command('restore','Восстановить за 500 eb','hand-coins',money<500)}`:''}
  </div>`
}
function vehicleCard(v,h,d,mode){
  const facts=[['ПСП',v.current+' / '+v.hp],['ОС',v.sp],['Места',v.seats],['СКО',v.speed],['км/ч',v.km]]
  if(v.rooms)facts.push(['Комнаты',v.rooms])
  if(v.mods.glass)facts.push(['ПЗ окна',15*v.mods.glass])
  const mods=Object.entries(v.mods).map(([key,n])=>{
    const [label,,desc]=upgrades[key]
    return `<li><b>${label}${n>1?' ×'+n:''}</b> · ${desc}</li>`
  })
  return `<section class="redFleetVehicle ${v.active?'redFleetActive':''}">
    <h4>${displayName(v)}${!v.current?' · уничтожен':v.active&&h.rank<10?' · в работе':''}</h4>
    <div class="redSlots">${facts.map(([name,value])=>`<span>${name} <b>${value}</b></span>`).join('')}</div>
    ${mods.length?`<ul>${mods.join('')}</ul>`:''}
    ${v.active&&mode==='play'?controls(v,d,h.money):''}
  </section>`
}
export function fleetView(h,d,mode){
  if(h.role!=='nomad')return ''
  const list=fleetVehicles(h.fleet,h.rank)
  if(mode==='print'&&!list.length)return ''
  let body=''
  if(mode==='edit'){
    body=`<p>За каждый ранг выберите транспорт или тюнинг ранее полученной машины. В списке только совместимые варианты.</p>
      <div class="redFleetRanks">${Array.from({length:h.rank},(_,i)=>choice(h.fleet,i+1)).join('')}</div>`
  }else if(mode==='play'&&!list.length)body=button('step','Настроить автопарк','settings-2','small',0)
  if(mode!=='print'){
    if(h.fleet.slots.length>h.rank)body+='<p class="redAlert">Выборы выше текущего ранга сохранены и временно недоступны.</p>'
    if(list.length>1&&h.rank<10){
      const active=list.find(v=>v.active).num
      body+=picker('Текущий транспорт','active',list.map(v=>option(v.num,displayName(v),active)).join(''))
    }
  }
  return `<div class="redFleet"><h4>Семейный автопарк</h4>${body}${list.map(v=>vehicleCard(v,h,d,mode)).join('')}</div>`
}
