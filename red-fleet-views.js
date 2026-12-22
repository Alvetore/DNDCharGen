import {button,icon} from './views.js'
import {vehicles,upgrades,fleetVehicles,privateVehicles,fits,vehicleChecks} from './red-fleet.js'
import {blackVehicles} from './red-black-fleet.js'
import {items} from './red-market.js'

function picker(title,key,body){
  return `<label class="field"><span>${title}</span><span class="select"><select data-red-fleet="${key}">${body}</select>${icon('chevron-down',16)}</span></label>`
}
const option=(value,label,current)=>`<option value="${value}" ${value===current?'selected':''}>${label}</option>`
const displayName=v=>'№'+(v.copy||v.num)+' · '+v.name
function choice(fleet,num){
  const slot=fleet.slots[num-1],prev=fleetVehicles(fleet,num-1)
  const current=slot?.id||(slot?slot.target+':'+slot.mod:'')
  const rows=Object.entries(vehicles).filter(([,v])=>v.rank<=num).map(([id,v])=>option(id,v.name,current))
  const chrome=Object.entries(blackVehicles).filter(([,v])=>v.rank!==null&&v.rank<=num)
    .sort(([,a],[,b])=>a.rank-b.rank).map(([id,v])=>option(id,v.name+' · Мото '+v.rank,current))
  const mods=prev.map(v=>{
    const allowed=Object.entries(upgrades).filter(([id])=>fits(v,id,num))
    if(!allowed.length)return ''
    return `<optgroup label="Тюнинг · ${displayName(v)}">${allowed.map(([id,[label]])=>
      option(v.num+':'+id,'№'+v.num+' · '+label,current)).join('')}</optgroup>`
  }).join('')
  return picker('Мото · ранг '+num,num,option('','Не выбрано',current)+
    `<optgroup label="Новый транспорт">${rows.join('')}</optgroup><optgroup label="Чёрный хром">${chrome.join('')}</optgroup>`+mods)
}

function controls(v,d,h){
  const money=h.money
  const [drive,repair]=vehicleChecks[v.type]
  const command=(name,title,ico,disabled=false)=>button('redFleet',title,ico,'small',name+':'+v.num,disabled?'disabled':'')
  let special=''
  if(v.id==='bcBellhop'&&v.current)special=command('fold',v.folded?'Разложить':'Сложить в кейс','package')
  if(v.id==='bcRickshaw'&&v.current)special=command('cart',v.detached?'Прицепить повозку':'Отцепить повозку','settings-2')
  if(v.id==='bcArtemis'){
    if(v.current)special+=command('visor',v.open?'Закрыть козырёк':'Открыть козырёк','shield')
    if(v.racing)special+=command('finish',v.overloads===2?'Завершить и уничтожить байк':'Завершить перегрузку','clock')
    else{
      if(v.current&&v.overloads!==2)special+=command('race',v.overloads?'Вторая перегрузка · уничтожит байк':'Перегрузка на 10 минут','zap')
      if(v.overloads)special+=command('day','Следующий день','clock')
    }
  }
  if(v.nitro)special+=command('empty','Прошло 24 часа · снять Nitro','clock')
  else if(v.current&&!v.folded&&h.kit.bcNitro)special+=command('fuel','Залить Nitro Ultra9 · −1 канистра','zap')
  return `<div class="redFleetTools">
    <div class="row wrapRow">
      ${v.current&&!v.folded?button('redCheck',drive+' · '+d.bases[drive],'dices','small',drive):''}
      ${button('redCheck',repair+' · '+d.bases[repair],'dices','small',repair)}
    </div>
    ${special?`<div class="row wrapRow">${special}</div>`:''}
    <div class="redFleetDamage">
      <input type="number" name="fleetAmount" min="1" max="999" inputmode="numeric" placeholder="Пункты" aria-label="Урон до вычета ОС или пункты ремонта">
      <span class="select"><select name="fleetKind" aria-label="Тип попадания">
        <option value="normal">Обычный</option><option value="weak">Слабое место</option>
        <option value="piercing">Бронебойный</option><option value="melee">Половина ОС</option>
        <option value="direct">Прямой по ПСП</option></select>${icon('chevron-down',15)}</span>
      ${command('hit','Урон','target',!v.current)}${command('repair','Ремонт ПСП','plus',!v.damage)}
    </div>
    ${v.sp<v.armor?command('armor','Ремонт ОС +1','plus'):''}
    ${!v.current&&!v.copy?`<p>Восстановление семьёй займёт неделю. Денег ${money.toLocaleString('ru-RU')} eb.</p>
      ${command('restore','Восстановить за 500 eb','hand-coins',money<500)}`:''}
  </div>`
}
function vehicleCard(v,h,d,mode){
  const facts=[['ПСП',v.current+' / '+v.hp],['ОС',v.sp],['Места',v.seats],['СКО',v.speed],['км/ч',v.km]]
  if(v.rooms)facts.push(['Комнаты',v.rooms])
  if(v.mods.glass&&!v.open)facts.push(['ПЗ окна',15*v.mods.glass])
  if(v.id==='bcArtemis')facts.push(['Козырёк',v.open?'открыт':'закрыт'],['Перегрузок',v.overloads||0])
  const mods=Object.entries(v.mods).map(([key,n])=>{
    if(key==='glass'&&v.open||key==='seats'&&v.detached)return ''
    if(key==='rocket'&&v.id==='bcHarveyMerc')return '<li><b>Встроенная ракетница</b> · три ракеты, заводская установка</li>'
    if(key==='security'&&v.id==='bcMegaHauler')return '<li><b>Биометрические замки</b> · на кабине и трёх контейнерах, без камуфляжа</li>'
    const [label,,desc]=upgrades[key]
    return `<li><b>${label}${n>1?' ×'+n:''}</b> · ${desc}</li>`
  })
  const bundle=v.includes?Object.entries(v.includes).map(([id,count])=>{
    const item=items.get(id)
    return `<li><b>${item.name}${count>1?' ×'+count:''}</b> · ${item.tip}</li>`
  }).join(''):''
  return `<section class="redFleetVehicle ${v.active?'redFleetActive':''}">
    <h4>${displayName(v)}${!v.current?' · уничтожен':v.folded?' · в кейсе':v.detached?' · без повозки':v.racing?' · перегрузка':!v.copy&&v.active&&h.rank<10?' · в работе':''}</h4>
    <div class="redSlots">${facts.map(([name,value])=>`<span>${name} <b>${value}</b></span>`).join('')}</div>
    ${mods.length?`<ul>${mods.join('')}</ul>`:''}
    ${v.nitro?'<p class="redAlert">Nitro Ultra9 · 24 часа. СКО +5 уже учтена. При таране этот транспорт получает 12к6 вместо 6к6. Для погони согласуйте ступень скорости с ГМ.</p>':''}
    ${v.blocked||['bcRickshaw','bcArtemis','bcJetBoy','bcVolkov'].includes(v.id)?`<p>${v.tip}</p>`:''}
    ${bundle?`<details ${mode==='print'?'open':''}><summary>В комплекте</summary><ul>${bundle}</ul></details>`:''}
    ${v.active&&mode==='play'?controls(v,d,h):''}
  </section>`
}
export function privateFleetView(h,d,mode){
  const list=privateVehicles(h)
  return list.length?`<div class="redFleet"><h4>Личный транспорт</h4>${list.map(v=>vehicleCard(v,h,d,mode)).join('')}</div>`:''
}
export function fleetView(h,d,mode){
  if(h.role!=='nomad')return ''
  const list=fleetVehicles(h.fleet,h.rank)
  if(mode==='print'&&!list.length)return ''
  let body=''
  if(mode==='edit'){
    body=`<p>За каждый ранг выберите транспорт или тюнинг ранее полученной машины. У моделей из «Чёрного хрома» весь заводской тюнинг входит в один выбор.</p>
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
