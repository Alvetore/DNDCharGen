import {button,ib,esc,icon,option} from './views.js'
import {findEntries} from './book.js'
import {cpGuide,itemKey} from './cp2020-book.js'
import {catalog,inventoryItem,quote,acquire,removeItem,toggleArmor,repairArmor,zones,implantLosses,maxMoney,maxLoss,ammoSize,drugStock,refund,programStock} from './cp2020-market.js'
import {deckProfile} from './cp2020-decks.js'
import {softwareCards} from './cp2020-software.js'
import {deckMemory,demonPrograms,muLabel,speedLabel} from './cp2020-demons.js'
import {firearm} from './cp2020-firearms.js'
import {meleeWeapons} from './cp2020-melee-weapons.js'
import {vehicleProfile,vehicleSections} from './cp2020-transport.js'
import {areaWeapon} from './cp2020-area.js'
import {euRegions,euAreas,euZones} from './cp2020-europe-gear.js'
import {bodyRollResult,livingCosts,rentZones} from './cp2020-gear.js'
import {bodyOrder,detectionDialog} from './cp2020-body-views.js'
import {chipDetails} from './cp2020-neural-views.js'

const facts=item=>cpGuide.book.get(itemKey(item.id))
const label=(item,row)=>[item.name,item.unit?item.unit+' ×'+row.qty:row.qty>1?'×'+row.qty:'',row.level?'ур. '+row.level:'',item.variants?.[row.variant][0]].filter(Boolean).join(' · ')
const brief=(item,row,loss,stock,custom,print=false)=>{
  const data=[]
  if(row.bodyRoll)data.push(bodyRollResult(item,row.variant,row.bodyRoll).text)
  if(item.id==='g-sculpt-attr')data.push('ПРВЛ +'+row.qty)
  if(item.id==='g-sculpt-limbs')data.push('РЕФ −2')
  if(item.id==='g-sculpt-tail')data.push('Поднимает около 230 г')
  if(item.detect)data.push('Проверка Осведомлённости наблюдателя')
  if(row.formula)data.push(print?item.note+' · '+item.price+' eb за дозу':'Своя формула · Сила +'+item.drug.strength+' · СЛ '+item.drug.dc)
  if(item.rates)data.push(euRegions[row.region],euAreas[row.area])
  if(item.zoned)data.push(euZones[row.zone][0]+' зона')
  if(row.citizen)data.push('По удостоверению')
  if(row.north)data.push('Скандинавия')
  if(row.urgent)data.push('Срочно')
  if(row.double)data.push('Цена ×2')
  if(row.worn)data.push('Надето')
  if(item.damage)data.push('Урон '+item.damage)
  if(item.accuracy!=null)data.push('Точность '+item.accuracy)
  if(row.jammed)data.push('Заклинило')
  if(row.load)data.push('Магазин '+row.load.count+' / '+item.mag,catalog.get(row.load.id).name)
  else if(item.mag!=null)data.push('Магазин '+item.mag)
  if(ammoSize(row.id))data.push('Осталось с учётом заряженных · '+(row.qty*ammoSize(row.id)-(row.spent||0)))
  if(item.drug)data.push('Осталось '+(item.drug.pack>1?'банок':'доз')+' · '+drugStock(row)+' / '+row.qty*item.drug.pack)
  if(item.range)data.push(item.range)
  if(item.zones)data.push('SP '+item.sp,'ЗУ '+(item.ev??row.ev))
  if(row.wear)for(const [zone,n] of Object.entries(row.wear))data.push(zones[zone]+' · осталось '+(item.sp-n)+' SP')
  if(item.group==='Транспорт'){
    for(const key of ['SP','SDP'])if(item.fields?.[key])data.push(key+' '+item.fields[key])
    if(row.structure)for(const {id,name} of vehicleSections(vehicleProfile(item))){
      const state=row.structure[id]
      if(state)data.push(name+' · '+state.left+' / '+state.max+' SDP'+(state.left?'':' · выведен из строя'))
    }
  }
  if(item.group==='Программы'){
    if(item.fields.Сила)data.push('Сила '+item.fields.Сила)
    data.push((item.mu??row.mu??'?')+' MU')
  }
  if(row.deck){
    const {active,mu,wall,programs,demons}=row.deck
    const program=id=>custom?.get(id)??catalog.get(id)
    data.push(active?'Активная дека':'Кибердека',mu+' MU',speedLabel(row.deck,custom),'Стена '+wall)
    if(stock&&(demons||programs.some(id=>custom.has(id))))data.push('Занято '+muLabel(deckMemory(row.deck,stock))+' MU')
    if(programs.length)data.push('Загружено · '+programs.map(id=>{
      const {name,fields}=program(id)
      const children=demons?.[id]
      return children?name+' (Сила '+fields.Сила+' · '+children.map(key=>program(key).name).join(', ')+')':name
    }).join(', '))
  }
  if(row.base)data.push((row.rate??item.percent)+'% от '+row.base+' eb')
  if(row.loss!=null&&!item.chip)data.push('ПЧ '+loss+(loss===row.loss?'':' (бросок '+row.loss+')'))
  const paid=refund(row)
  data.push(paid?paid+' eb':'Без оплаты')
  if(paid>row.paid)data.push('из них за улучшения '+(paid-row.paid)+' eb')
  return data.join(' · ')
}

export function inventory(h,print=false,neural){
  const losses=implantLosses(h.inventory)
  const chips=new Map(neural?.chips.map(c=>[c.index,c]))
  const custom=softwareCards(h.software)
  const stock=custom.size||h.inventory.some(r=>r.deck?.demons)?programStock(h.inventory,custom):null
  let memory=0,unknown=0
  const list=h.inventory.map((row,i)=>{
    const item=inventoryItem(row),name=label(item,row)
    if(item.group==='Программы'){
      const mu=item.mu??row.mu
      if(mu)memory+=row.qty*mu
      else unknown+=row.qty
    }
    const state=chips.has(i)?chipDetails(chips.get(i))+' · ':''
    const details=`<small>${esc(state+brief(item,row,losses[i],stock,custom,print))}</small>`
    if(print)return `<div><b>${esc(name)}</b> ${details}</div>`
    const action=row.formula?'cpPharmacy':'read',value=row.formula?i:itemKey(row.id)
    return `<div class="cpOwned">
      <button type="button" class="plain" data-action="${action}" data-value="${value}"><span>${esc(name)}${details}</span></button>
      ${item.kind==='armor'?button('cpWear',row.worn?'Снять':'Надеть','','small',i):''}
      ${item.drug&&drugStock(row)>0?button('cpDrugs','Применить','','small',i):''}
      ${item.chip?button('cpNeural','Чипсет','','small',i):''}
      ${item.id==='c-sandevistan'?button('cpNeural','Ускорение','','small','speed'):''}
      ${item.detect?button('cpDetect','Заметить','dices','small',i):''}
      ${firearm(item)?button('cpShoot','Стрельба','','small',i):''}
      ${meleeWeapons(item).length?button('cpMelee','Ближний бой','','small',i+'/0'):''}
      ${vehicleProfile(item)?button('cpVehicle','Транспорт','','small',i):''}
      ${ib('cpRemove','trash-2','Убрать · '+name,i)}
      ${h.role==='netrunner'&&deckProfile(item)?button('cpDeck','Кибердека','','small cpAreaAction',i):''}
      ${areaWeapon(item)?button('cpArea','Урон по площади','','small cpAreaAction',row.id):''}
      ${row.wear?button('cpRepair','Восстановить SP','','small cpRepair',i):''}</div>`
  }).join('')
  const usage=memory||unknown?`<small>Объём программ в инвентаре · ${memory} MU${unknown?' · без указанного объёма ещё '+unknown:''}</small>`:''
  if(print)return list?'<div class="cpPrintedItems">'+usage+list+'</div>':''
  return `<div class="cpBag">${button('cpMarket','Каталог снаряжения','backpack','wide primary')}${usage}${list}</div>`
}

function repairDialog(h,i,{modal,show,render,toast}){
  const row=h.inventory[i]
  if(!row?.wear)return
  const item=catalog.get(row.id)
  show(label(item,row),`<p>${esc(brief(item,row,implantLosses(h.inventory)[i],null,softwareCards(h.software)))}</p>
    <p>Восстановить все зоны этой вещи до SP ${item.sp}? Согласуйте ремонт с Рефери. Деньги и ручные значения SP останутся без изменений.</p>
    <div class="cpActions"><button type="button" class="primary" data-cp-repair>Восстановить SP</button>${button('close','Отмена')}</div>`)
  modal.querySelector('[data-cp-repair]').onclick=()=>{
    if(h.inventory[i]!==row||!row.wear)return modal.close()
    repairArmor(h,i)
    modal.close()
    render()
    toast('Защита восстановлена · '+item.name)
  }
}

function removeDialog(h,i,{modal,show,render}){
  const row=h.inventory[i],item=inventoryItem(row)
  show(label(item,row),`<p>${esc(brief(item,row,implantLosses(h.inventory)[i],null,softwareCards(h.software)))}</p>
    ${row.formula?'<p>Формула хранится в этой записи. Если убрать её, уже принятые дозы продолжат действовать.</p>':''}
    ${row.chip?'<p>Вместе с чипом удалятся его настройки и практика. Чтобы сохранить их, выберите «Извлечён» в чипсете.</p>'+button('cpNeural','Открыть чипсет','binary','small',i):''}
    <p>Если убрать предмет, деньги останутся без изменений.${row.loss>0?' Потеря Человечности перейдёт в ручной учёт до терапии.':''}</p>
    ${row.load?.count?'<p>Остаток из магазина вернётся в запас · '+row.load.count+'.</p>':''}
    ${h.inventory.some(r=>r.deck?.programs.includes(row.id)||demonPrograms(r.deck).has(row.id))?'<p>Если другой подходящей копии не останется, программа выгрузится из дек.</p>':''}
    ${h.inventory.some(r=>r.deck?.demons?.[row.id])?'<p>Вместе с Демоном выгрузятся его подпрограммы. Их копии останутся в инвентаре.</p>':''}
    ${row.spent?'<p>'+(item.drug?'Препарат уже использовали.':'Часть боеприпасов уже использована.')+' Отменить покупку нельзя.</p>':
      `<p>Если запись сделана по ошибке, отмените её.${refund(row)?' Вернётся '+refund(row)+' eb.':''}${row.loss?' Изменение Человечности отменится.':''}</p>`}
    <div role="alert"></div><div class="cpActions">
      <button type="button" data-cp-remove class="danger">Убрать</button>
      <button type="button" data-cp-undo ${row.spent?'disabled':''}>Отменить запись</button>
      ${button('close','Назад')}</div>`)
  const finish=undo=>{
    if(h.inventory[i]!==row)return modal.close()
    try{removeItem(h,i,undo)}
    catch(e){modal.querySelector('[role=alert]').textContent=e.message;return}
    modal.close()
    render()
  }
  modal.querySelector('[data-cp-remove]').onclick=()=>finish(false)
  modal.querySelector('[data-cp-undo]').onclick=()=>finish(true)
}

function formFields(item,qty){
  const number=(key,title,max,step=1,value='',min=0)=>`<label class="field"><span>${esc(title)}</span>
    <input type="number" data-option="${key}" min="${min}" max="${max}" step="${step}" value="${value}" inputmode="${step===1?'numeric':'decimal'}"></label>`
  const choice=(key,title,values)=>`<label class="field"><span>${title}</span><select data-option="${key}">${values}</select></label>`
  const list=(key,title,values)=>choice(key,title,values.map((s,i)=>option(i,s,0)).join(''))
  return [
    item.variants&&choice('variant',item.reward?'Состояние или источник':item.variants===rentZones?'Зона аренды':'Вариант',item.variants.map(([s,m],i)=>option(i,s+' ×'+String(m).replace('.',','),0)).join('')),
    item.levels&&choice('level','Уровень',Array.from({length:item.levels},(_,i)=>option(i+1,i+1,1)).join('')),
    item.kind==='gear'&&(item.limit??item.maxQty)!==1&&number('qty',item.visa?'Срок в неделях · до '+item.maxQty:
      item.drug?.pack>1?'Упаковок по '+item.drug.pack+' банок':item.drug?'Количество доз':
      item.unit?'Количество · '+item.unit:'Количество',item.limit??item.maxQty??9999,1,qty,1),
    item.rates&&list('region','Регион',euRegions),
    item.rates&&list('area','Местность',euAreas),
    item.zoned&&list('zone','Зона аренды',euZones.map(([name,m])=>name+' ×'+m)),
    item.rates?.includes(0)&&list('citizen','Право на бесплатный тариф',['Нет','Гражданин с удостоверением']),
    item.scandinavian&&list('north','Оформление',['ЕС','Скандинавия · +20%']),
    item.visa&&list('urgent','Заявление',['Обычное · 150 eb','Срочное · 400 eb']),
    item.bio&&list('double','Потери от кибернетики без нанотеха',['До 10 включительно','Больше 10 · цена ×2']),
    item.price==null&&!item.percent&&number('price',item.reward?'Обычная цена, eb':'Цена за единицу, eb',item.maxPrice??maxMoney,0.01,'',item.minPrice),
    item.percent&&number('base',item.maxPercent?'Обычная цена чипа, eb':'Стоимость покупки, eb',maxMoney,0.01,'',0.01),
    item.maxPercent&&number('rate','Доля цены, %',item.maxPercent,0.01,'',item.percent),
    item.mu===null&&choice('mu','Объём по решению Рефери',option(0,'Не указан',0)+option(7,'7 MU')+option(10,'10 MU')),
    item.kind==='armor'&&item.ev==null&&number('ev','ЗУ по решению Рефери',99),
    item.kind==='cyber'&&item.loss==null&&number('loss','Потеря Человечности',maxLoss,0.5)
  ].filter(Boolean).join('')
}
function order(h,item,root,{askDice,render},back,qty=1){
  const entry=facts(item),cyber=item.kind==='cyber'&&!item.chip
  const payment=item.group==='Услуги'||item.group==='Жильё'&&item.unit||item.rates||item.group==='Еврокарты'||item.group==='Бодискульптинг'||livingCosts.some(v=>v.id===item.id)
  // В Банке Тел состояние и вознаграждение показаны ниже для текущего выбора.
  const details=item.reward?{'Обычная цена':entry.fields.Цена}:entry.fields
  const fields=Object.entries(details).map(([k,v])=>`<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')
  root.innerHTML=`<button type="button" class="plain" data-cp-back>${icon('arrow-left')}К списку</button>
    <small>${esc(entry.publication)} · ${esc(item.group)}</small><h3>${esc(item.name)}</h3>
    <dl>${fields}</dl>${item.note?'<p>'+esc(item.note)+'</p>':''}
    ${cyber?'<small>Потеря Человечности учитывается при добавлении. Слоты и требования проверьте с Рефери.</small>':''}
    ${item.chip?'<small>После покупки откройте «Чипсет» в инвентаре. Чип можно подключить и извлечь без операции.</small>':''}
    ${item.surgery?'<small>Для расчёта урона на листе откройте «Состояние» → «Плановая операция».</small>':''}
    ${item.reward?'<small>Покупка не меняет ранения. Пересадку согласуйте с Рефери.</small>':''}
    ${item.bio?'<small>Перед применением нужна картография ДНК. Её оплата учитывается отдельно. Временные эффекты отмечайте вручную.</small>':''}
    ${item.id==='c-realskinn'?'<small>Снижение действует только на кибер-руки и кибер-ноги из каталога, по одному покрытию в порядке установки.</small>':''}
    <div class="cpPair">${formFields(item,qty)}</div>
    <div class="cpTotal" role="status"></div>
    <div class="cpActions"><button type="button" class="primary" data-cp-buy>${cyber?'Установить':payment?'Оплатить':'Купить'}</button>
      <button type="button" data-cp-free>${cyber?'Установить без оплаты':payment?'Записать без оплаты':'Взять без оплаты'}</button></div>`
  const total=root.querySelector('.cpTotal')
  const buy=root.querySelector('[data-cp-buy]'),take=root.querySelector('[data-cp-free]')
  const options=(free,body)=>{
    const values={free}
    if(body?.roll)values.bodyRoll=body.roll
    for(const input of root.querySelectorAll('[data-option]'))values[input.dataset.option]=input.value===''?NaN:Number(input.value)
    return values
  }
  const preview=()=>{
    const body=procedure?.()
    try{
      const {row,balance}=quote(h,item.id,options(false,body))
      buy.disabled=balance<0||body?.ready===false
      const tariff=item.bulk||item.percent||item.rates?row.qty+' × '+Number((row.paid/row.qty).toFixed(2))+' eb · ':''
      total.textContent=tariff+'К оплате '+row.paid+' eb · '+(balance<0?'не хватает '+(-balance):'останется '+balance)+' eb'
    }catch(e){buy.disabled=true;total.textContent=e.message}
    try{quote(h,item.id,options(true,body));take.disabled=body?.ready===false}catch(e){take.disabled=true;total.textContent=e.message}
  }
  const procedure=bodyOrder(root,item,askDice,preview)
  const submit=free=>{
    const body=procedure?.()
    if(body?.ready===false)return
    const data=options(free,body)
    const finish=roll=>{
      let row
      try{row=acquire(h,item.id,data,roll)}
      catch(e){total.textContent=e.message;return}
      render()
      back(label(item,row)+' · '+brief(item,row,implantLosses(h.inventory).at(-1)))
    }
    try{
      const {rule}=quote(h,item.id,data)
      if(rule?.count)return askDice('Потеря Человечности · '+item.name,[{count:rule.count,sides:6}],finish)
    }catch(e){total.textContent=e.message;return}
    finish()
  }
  root.querySelector('[data-cp-back]').onclick=()=>back()
  buy.onclick=()=>submit(false)
  take.onclick=()=>submit(true)
  root.oninput=preview
  preview()
}

function market(h,tools,initial,qty){
  const {modal,show}=tools
  const filters=cpGuide.filters[3].map(([key,title,values])=>`<select aria-label="${title}" data-cp-filter="${key}">
    ${option('',title,'')}${values.map(v=>Array.isArray(v)?option(...v):option(v,v)).join('')}</select>`).join('')
  show('Каталог снаряжения',`<div class="cpMarket"><div class="cpBrowse">
    <div class="between"><b data-cp-wallet></b><small data-cp-count></small></div>
    <div class="cpFilters"><input type="search" aria-label="Найти предмет" placeholder="Название, навык, боеприпасы…">${filters}</div>
    <div class="cpReceipt" role="status"></div>
    <div class="cpStock"></div></div><div class="cpOrder" hidden></div></div>`)
  const main=modal.querySelector('.cpBrowse'),detail=modal.querySelector('.cpOrder')
  const wallet=main.querySelector('[data-cp-wallet]'),receipt=main.querySelector('.cpReceipt')
  const stock=main.querySelector('.cpStock'),search=main.querySelector('input')
  const balance=()=>{wallet.textContent='Наличные · '+h.money+' eb'}
  const refresh=()=>{
    const filter=Object.fromEntries([...main.querySelectorAll('select')].map(el=>[el.dataset.cpFilter,el.value]))
    const items=findEntries(3,search.value,filter,undefined,cpGuide)
    main.querySelector('[data-cp-count]').textContent='Найдено · '+items.length
    stock.innerHTML=items.map(e=>`<button type="button" data-cp-pick="${e.itemId}">
      <span>${esc(e.name)}<small>${esc(e.group)} · ${esc(e.publication)}</small></span>
      <strong>${esc(e.fields['Цена'])}</strong>${icon('chevron-right',15)}</button>`).join('')||'<p>Измените запрос или сбросьте один из фильтров.</p>'
    stock.scrollTop=0
  }
  const openOrder=(button,quantity)=>{
    if(!button)return
    const scroll=stock.scrollTop
    main.hidden=true
    detail.hidden=false
    order(h,catalog.get(button.dataset.cpPick),detail,tools,message=>{
      balance()
      receipt.textContent=message||''
      detail.hidden=true
      main.hidden=false
      stock.scrollTop=scroll
      button.focus({preventScroll:true})
    },quantity)
    detail.querySelector('button').focus()
  }
  stock.onclick=e=>openOrder(e.target.closest('[data-cp-pick]'))
  main.oninput=()=>{receipt.textContent='';refresh()}
  if(['Программы','Системы данных','Препараты','Банк Тел','Бодискульптинг'].includes(initial))main.querySelector('[data-cp-filter=group]').value=initial
  balance()
  refresh()
  if(initial&&catalog.has(initial)&&Number.isInteger(qty)&&qty>0)openOrder(stock.querySelector('[data-cp-pick="'+initial+'"]'),qty)
}

export function marketAction(h,target,tools){
  const {action,value}=target.dataset
  if(action==='cpMarket')return market(h,tools,value,Number(target.dataset.qty))
  if(action==='cpDetect')return detectionDialog(catalog.get(h.inventory[Number(value)]?.id),tools)
  if(action==='cpRemove')return removeDialog(h,Number(value),tools)
  if(action==='cpRepair')return repairDialog(h,Number(value),tools)
  try{toggleArmor(h,Number(value))}
  catch(e){return tools.toast(e.message)}
  tools.render()
}
