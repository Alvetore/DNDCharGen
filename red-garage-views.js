import {icon,button,esc} from './views.js'
import {garageSource} from './red-garage-data.js'
import {garageModels,garageModel,privateVehicles,fleetVehicles,upgrades,fits,tuningPrice} from './red-fleet.js'
import {categories,garageTypes,garageGroup,addVehicle,removeVehicle,editVehicle,tuneVehicle,removeTuning} from './red-garage.js'
import {vehicleCard,fleetView} from './red-fleet-views.js'
import {cashButton} from './red-gear-views.js'
import {bicycleSpeed} from './red-accessories.js'

const money=n=>n.toLocaleString('ru-RU')+' eb'
const action=(key,title,symbol='',style='small',disabled=false)=>
  button('redGarage',title,symbol,style,key,disabled?'disabled':'')
const alertBox='<div class="redAlert" role="alert"></div>'
const choices=()=>`<div class="redGarageFilters" role="group" aria-label="Категория транспорта">
  ${Object.entries({all:'Все',...categories}).map(([key,title])=>
    button('redGarage',title,'','small','filter:'+key,'aria-pressed="'+(key==='all')+'"')).join('')}</div>`

export function filterGarage(el){
  const root=el.closest('.redGarageList')
  if(!root)return
  const filter=el.dataset.value?.split(':')[1]
  if(filter)for(const btn of root.querySelectorAll('.redGarageFilters button'))btn.setAttribute('aria-pressed',btn.dataset.value==='filter:'+filter)
  const group=root.querySelector('[aria-pressed=true]')?.dataset.value.split(':')[1]||'all'
  const query=root.querySelector('[data-search]')?.value.trim().toLowerCase()||''
  let count=0
  for(const card of root.querySelectorAll('[data-vehicle-group]')){
    card.hidden=(group!=='all'&&group!==card.dataset.vehicleGroup)||!!query&&!card.dataset.search.includes(query)
    if(!card.hidden)count++
  }
  root.querySelector('.redGarageNone').hidden=!!count
}

export function garageView(h,d){
  const rank=d.ranks.nomad||0,personal=privateVehicles(h),family=fleetVehicles(h.fleet,rank)
  const sum=(list,key)=>list.reduce((total,v)=>total+v[key],0)
  return `<div class="redGarage">
    <div class="redGarageHead">
      <div class="redGarageBalance">${icon('car',21)}Гараж ${cashButton(h,'garage')}</div>
      <h3>Личный транспорт${personal.length?'&nbsp;<span>· '+personal.length+'</span>':''}</h3>
      ${personal.length?`<div class="redGarageTotals"><b>ПСП ${sum(personal,'current')} / ${sum(personal,'hp')}</b>
        <span>Стоимость · ${money(sum(personal,'price'))}</span></div>`:
        '<p>Выберите модель из каталога или укажите характеристики своего транспорта.</p>'}
      <div class="row wrapRow">
        ${action('catalog','Добавить транспорт','plus','primary small')}
        ${action('custom','Свой транспорт','pencil')}
        ${button('jump','Погоня','compass','small','chase')}
      </div>
    </div>
    ${personal.length?`<div class="redGarageList">${choices()}
      <div class="redGarageCards">${personal.map(v=>vehicleCard(v,h,d,'play')).join('')}</div>
      <p class="redGarageNone" hidden>В этой категории пока нет транспорта.</p></div>`:''}
    ${rank?fleetView({...h,role:'nomad',rank},d,'play'):''}
    ${!personal.length&&!family.length?`<div class="redGarageShortcuts">
      <h3>Каталог · ${Object.keys(garageModels).length} моделей</h3>
      <div>${Object.entries(categories).map(([group,title])=>{
        const count=Object.values(garageModels).filter(v=>garageGroup(v.type)===group).length
        return button('redGarage',title+' · '+count,'chevron-down','small','catalog:'+group)
      }).join('')}</div>
      <small>Выберите «Добавить без покупки», если машина уже принадлежит герою. Сумма в кошельке останется прежней.</small>
    </div>`:''}
  </div>`
}

function catalog(h,d){
  const cards=Object.keys(garageModels).map(id=>{
    const v=garageModel(id)
    const stock=Object.entries(v.stock||{}).map(([key,n])=>upgrades[key][0]+(n>1?' ×'+n:'')).join(', ')
    const motion=v.type==='bicycle'?bicycleSpeed(d.effective.ТЕЛО):'СКО '+v.speed+' · '+v.km+' км/ч'
    const text=[v.name,v.alias,garageTypes[v.type]].join(' ').toLowerCase()
    return `<details class="redGarageOffer" data-vehicle-group="${garageGroup(v.type)}" data-search="${esc(text)}">
      <summary><span><b>${esc(v.name)}</b><small>ПСП ${v.hp} · мест ${v.seats} · ${motion}</small></span>
      <strong>${money(v.price)}</strong>${icon('chevron-down',16)}</summary>
      <div>${garageTypes[v.type]} · ${v.rank?'Мото '+v.rank+'+':'Нет доступа по Мото'}${v.perRoom?' · цена за '+v.seats/v.perRoom+' комн.':''}</div>
      ${v.lore?`<p>${esc(v.lore)}</p>`:''}<p>${esc(v.tip)}</p>
      ${stock?`<p>Заводской тюнинг · ${stock}</p>`:''}
      <div class="row wrapRow">${action('buy:'+id,'Купить · '+money(v.price),'hand-coins','primary small',h.money<v.price)}
        ${action('add:'+id,'Добавить без покупки','plus')}
        ${action('custom:'+id,'Свои параметры','pencil')}</div>
    </details>`
  }).join('')
  return `<div class="redGarageDialog redGarageList">
    <div class="redGarageSearch">
      <div class="row wrapRow"><input type="search" data-search="redGarage" aria-label="Поиск транспорта" placeholder="Поиск по названию или типу">
        <b>${money(h.money)}</b>${action('custom','Свой транспорт','pencil')}</div>${choices()}${alertBox}
    </div>${cards}<p class="redGarageNone" hidden>Нет подходящих моделей. Попробуйте другую категорию или запрос.</p>
    <p>Основная книга, Interface Kr45n1y, «Чёрный хром» и <a href="${garageSource}" target="_blank" rel="noopener noreferrer">Гараж Data Pool</a>.</p></div>`
}
const field=(key,label,value,max,min)=>`<label class="field"><span>${label}</span>
  <input data-vehicle-field="${key}" value="${esc(value)}" ${min===undefined?'maxlength="'+max+'"':'type="number" step="1" min="'+min+'" max="'+max+'" required'}></label>`
function form(v,base){
  const spec=v?v.spec:base||{},editable=!!spec
  return `<div class="redGarageDialog">
    <div class="redGarageFields">
    ${field('name','Название',v?.name||spec?.name||'',120)}
    ${editable?`${field('model','Модель',spec.model||base?.name||'',160)}
      <label class="field"><span>Тип транспорта</span><span class="select"><select data-vehicle-field="type" ${v&&v.id!=='custom'?'disabled':''}>
      ${Object.entries(garageTypes).map(([id,label])=>`<option value="${id}" ${id===spec.type?'selected':''}>${label}</option>`).join('')}</select>${icon('chevron-down',16)}</span></label>
      ${field('price','Цена, eb',spec.price??0,999999999,0)}
      ${field('hp','Максимум ПСП',spec.hp??50,9999,1)}${field('armor','Броня · ОС',spec.armor??(spec.stock?.armor?13:0),999,0)}
      ${v?.id==='bicycle'?'<small>Скорость зависит от ТЕЛО.</small>':
        field('speed','СКО в бою',spec.speed??20,9999,0)+field('km','Скорость, км/ч',spec.km??161,99999,0)}
      ${field('seats','Места',spec.seats??4,80)}${field('rank','Мото · 0 без ранга',spec.rank||0,10,0)}`:''}
    </div>
    ${editable?'<small>Укажите параметры без дополнительного тюнинга. Повреждения и износ брони сохраняются.</small>':''}
    <label class="field"><span>Заметки</span><textarea rows="3" maxlength="10000" data-vehicle-field="notes">${esc(v?.notes??base?.tip??'')}</textarea></label>
    ${alertBox}<div class="row wrapRow">${v?action('save:'+v.num,'Сохранить','check','small primary'):
      action('create','Добавить без покупки','plus')+action('purchase','Купить','hand-coins','primary small')}</div></div>`
}
function tuning(h,d,v){
  const rank=d.ranks.nomad||0
  const entries=(v.tuning||[]).map((item,i)=>`<div class="redGarageInstalled">
    <b>${esc(item.text||upgrades[item][0])}</b>${action('untune:'+v.num+':'+i,'Снять','minus')}</div>`).join('')
  const offers=Object.entries(upgrades).filter(([id])=>fits(v,id,rank||10)).map(([id,[label,min,tip]])=>{
    const price=tuningPrice(id,rank)
    return `<details class="redGarageOffer"><summary><span><b>${label}</b><small>Мото ${min}+ · ${tip}</small></span>
      <strong>${money(price)}</strong>${icon('chevron-down',16)}</summary>
      <div class="row wrapRow">${action('install:'+v.num+':'+id,'Установить без покупки','plus')}
        ${action('pay:'+v.num+':'+id,'Купить · '+money(price),'hand-coins','primary small',h.money<price)}</div></details>`
  }).join('')
  return `<div class="redGarageDialog"><strong>Наличные · ${money(h.money)}</strong>
    ${entries?`<p>Снятие тюнинга не возвращает деньги.</p>${entries}`:''}${alertBox}
    ${['bicycle','board'].includes(v.type)?'':`<div class="row wrapRow">${field('custom','Свой тюнинг · текстовая запись','',300)}
      ${action('own:'+v.num,'Добавить','plus')}</div>
    <h3>Совместимые улучшения</h3>${offers||'<p>Подходящих улучшений нет.</p>'}`}</div>`
}

function readSpec(root,v){
  const input=key=>root.querySelector('[data-vehicle-field="'+key+'"]')
  const text=key=>input(key).value.trim(),num=key=>input(key)?.valueAsNumber??0
  const label=text('name'),notes=text('notes')
  if(!input('model'))return {label,notes}
  const seats=text('seats')
  const spec={name:label,model:text('model'),type:text('type'),hp:num('hp'),armor:num('armor'),price:num('price'),
    seats:Number.isFinite(Number(seats))?Number(seats):seats,rank:num('rank'),speed:num('speed'),km:num('km')}
  if(v?.spec)for(const key of ['km','speed']){
    const field=key+'Text'
    if(v.spec[key]===spec[key]&&v.spec[field])spec[field]=v.spec[field]
  }
  return {label,notes,spec}
}
export function garageAction(h,d,target,{show,done,askDice}){
  const [key,id,param]=target.dataset.value.split(':')
  if(key==='filter')return filterGarage(target)
  if(key==='catalog'){
    show('Добавить транспорт',catalog(h,d))
    if(id)filterGarage(document.querySelector('#modal [data-value="filter:'+id+'"]'))
    return
  }
  if(key==='custom')return show('Свой транспорт',form(null,id&&garageModel(id)))
  const dialog=target.closest('dialog')
  const v=privateVehicles(h).find(item=>item.num===id)
  const finish=error=>{
    if(error){
      const alert=dialog?.querySelector('[role=alert]')
      if(!alert)return done(error)
      alert.textContent=error
      alert.scrollIntoView({block:'nearest'})
      return
    }
    dialog?.close()
    done('')
  }
  if(key==='add'||key==='buy')return finish(addVehicle(h,id,key==='buy'))
  if(key==='create'||key==='purchase'){
    const {spec,notes}=readSpec(dialog)
    return finish(addVehicle(h,'custom',key==='purchase',spec,notes))
  }
  if(key==='ram'){
    const car=v||fleetVehicles(h.fleet,d.ranks.nomad||0).find(item=>String(item.num)===id&&item.active)
    if(!car?.current||car.folded)return
    const count=car.type==='bicycle'?3:6
    return askDice('Таран · '+car.name,[{count,sides:6}],roll=>{
      const dice=Array.from({length:count},()=>roll(6))
      show('Таран · '+car.name,`<div class="diceResult row"><b>${dice.reduce((a,b)=>a+b,0)}</b><div>${count}к6 · ${dice.join(' + ')}</div></div>
        ${car.mods.ram?'<p>При лобовом таране транспорт защищён. С NOS добавьте 2к6 к урону.</p>':''}${car.nitro?'<p>Nitro Ultra9 · урон своей машине бросьте отдельно, 12к6.</p>':''}`)
    })
  }
  if(!v)return finish('Транспорт не найден.')
  if(key==='edit')return show('Изменить транспорт',form(v))
  if(key==='save')return finish(editVehicle(h,id,readSpec(dialog,v)))
  if(key==='remove')return show('Удалить транспорт?',`<p>${esc(v.name)} · тюнинг и заметки будут удалены. Деньги не вернутся.</p>
    ${action('confirm:'+id,'Удалить','trash-2','primary small')} ${button('close','Отмена')}`)
  if(key==='confirm')return finish(removeVehicle(h,id))
  if(key==='tune')return show('Тюнинг · '+v.name,tuning(h,d,v))
  if(key==='untune')return finish(removeTuning(h,id,Number(param)))
  if(key==='own')return finish(tuneVehicle(h,id,{text:dialog.querySelector('[data-vehicle-field=custom]').value.trim()}))
  if(key==='pay'||key==='install')return finish(tuneVehicle(h,id,param,key==='pay'))
}
