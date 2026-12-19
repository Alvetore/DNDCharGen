import {icon,button,ib,esc} from './views.js'
import {gunTitle,typeName} from './red-gun.js'
import {market,items,sections,locations} from './red-market.js'
import {zones,issuedOnly,writeOff,returnsToStorage} from './red-gear.js'
import {weaponControls,supplyInfo,printMagazine} from './red-ammo-views.js'
import {combatWeapon,stock} from './red-ammo.js'
import {isGlove} from './red-exotics.js'
import {chairs,bicycleSpeed} from './red-accessories.js'
import {fbcView} from './red-fbc-views.js'
import {bodies} from './red-fbc-data.js'
import {activeAcpa} from './red-acpa.js'
import {canIssue,remaining} from './red-missions.js'
import {doseCount} from './red-street.js'

const cash=n=>n.toLocaleString('ru-RU')+' eb'
const armorCost=(penalty,ref=penalty)=>ref===penalty?'−'+penalty+' к РЕФ, ЛВК и СКО':'−'+ref+' к РЕФ, −'+penalty+' к ЛВК и СКО'
export const nameOf=item=>item.name+(item.label?' · '+item.label:'')
const books={core:'Основная книга',interface:'Interface Kr45n1y',danger:'Досье Danger Gal'}
function sourceLine(item){
  if(!item.sources)return ''
  return `<span class="redSource">${Object.entries(item.sources).map(([id,page])=>`<span>${books[id]} · стр. ${page}</span>`).join(' ')}</span>`
}
const effects={
  scanner:'Первая помощь и парамедицина +2',techScanner:'Семь технических навыков +2',
  armScanner:'Семь технических навыков +2',agent:'Поиск информации +2. Ещё +2 к Гардеробу и стилю в рекомендованной одежде.',
  internalAgent:'Поиск информации +2',tele:'Одиночная атака с 51 м +1. Не складывается со снайперским прицелом.',
  muscle:'ТЕЛО +2 до 10',sigma:'ТЕЛО 12 · нужны мышцы и ТЕЛО 6',beta:'ТЕЛО 14 · нужны два комплекта мышц и ТЕЛО 8',
  pain:'Отменяет штраф тяжёлого ранения',stress:'Проницательность и допрос +2',
  binders:'Сопротивление пыткам/наркотикам +2',medScanner:'Первая помощь и парамедицина +2',
  tattoo:'Три татуировки дают +2 к гардеробу и стилю',hair:'Вместе с химкожей +2 к уходу за собой',
  skinColor:'Вместе с техноволосами +2 к уходу за собой',chrome:'Гардероб и стиль +2',
  kerenzikov:'Инициатива +2',sandevistan:'При активации инициатива +3 на минуту',
  shoulder:'Две дополнительные руки',face:'До пяти дополнительных глаз',array:'Ещё пять слотов кибераудио',
  socket:'Для одной щепки',skillChip:'Даёт уровень 3, если навык ниже',grip:'Нужен слот нейролинка',
  hearing:'Восприятие на слух +2',image:'Зрительное восприятие, чтение по губам и поиск скрытого +2'
}
function info(item,owned=0){
  const line=[]
  if(owned&&item.label)line.push(item.label)
  if(item.cyber){
    if(item.base!==undefined)line.push('Слотов '+item.base+(item.parts?.length===2?' на каждую':''))
    else if(item.section!=='borg')line.push(item.slots?'Слотов '+item.slots+(item.pair?' на каждый':''):'Без слота')
    if(item.pair)line.push('за пару')
    if(item.flesh)line.push('можно без киберконечности')
    if(item.skin)line.push('ОС '+item.skin+' · обе зоны')
    line.push('ПЧ '+item.loss)
  }
  const effect=effects[item.option||item.partId||item.id]
  if(effect)line.push(effect)
  if(item.skill){
    if(item.hands){
      line.push(item.hands===1?'1 рука':'2 руки')
      if(owned)line.push(item.concealable?'без модулей можно скрыть':'нельзя скрыть')
      else line.push(item.factoryConcealable?'можно скрыть':'нельзя скрыть')
    }
    if(item.dice)line.push(item.dice+'к6')
    if(item.rof)line.push('СКОР '+item.rof)
    if(item.mag)line.push((owned&&!item.exotic?'штатный магазин ':'магазин ')+(owned?item.mag:item.factoryMag??item.mag))
    if(item.round&&item.round!==item.name)line.push('боеприпасы «'+item.round+'»')
    if(item.bonus)line.push('атака +1')
    if(item.key.endsWith('.low')||item.low)line.push('клин на 1')
    if(item.mountSlots)line.push(!owned&&item.freeSlots!==undefined?'Свободно слотов '+item.freeSlots:'Слотов '+item.mountSlots)
  }
  if(item.pack)line.push(owned>1?item.pack*owned+' шт. всего':item.pack+' шт.')
  if(item.sp)line.push('ОС '+item.sp,item.penalty?armorCost(item.penalty,item.refPenalty):'без штрафа')
  if(item.hp)line.push(item.hp+' ПЗ')
  if(item.minBody&&item.section!=='soloWeapon')line.push('ТЕЛО '+item.minBody+' или крепление','перезарядка за 2 действия')
  if(item.option||item.partId)line.push('Слотов '+item.slots+' · без ПЧ')
  if(item.deviceSlots)line.push('Слотов '+item.deviceSlots)
  if(item.tip)line.push(item.tip)
  return line.join(' · ')
}
export function balance(h,d,mission=false){
  if(mission)return `<span>Оперативный бюджет <b>${cash(remaining(h))}</b></span><span>ЧЕЛ <b>${d.humanity}</b></span>`
  return `<span>Деньги <b>${cash(h.money)}</b></span>${h.creation?'':`<span>Стиль <b>${cash(d.gear.styleLeft)}</b></span>`}
    <span>ЧЕЛ <b>${d.humanity}</b></span>
    ${d.humanity<0?'<span class="redAlert" role="alert">Крайняя форма киберпсихоза · ЧЕЛ ниже нуля</span>':''}`
}
const normalize=text=>text.toLowerCase().replaceAll('ё','е').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
export function marketRows(cyber,category='',query='',source='',mission=false){
  const rows=[]
  for(const row of market){
    if(row.choices[0].cyber!==cyber||category&&row.section!==category)continue
    // У щепок, опций перчаток и визора разные источники внутри одной карточки.
    const available=mission?row.choices.filter(canIssue):row.choices
    const choices=source?available.filter(item=>source==='core'?!item.sources:Object.hasOwn(item.sources||{},source)):available
    if(!choices.length)continue
    if(query&&!normalize([row.name,sections[row.section],...choices.map(item=>item.label)].join(' ')).includes(normalize(query)))continue
    rows.push({...row,choices})
  }
  return rows
}
function removeButton(h,item){
  if(returnsToStorage(h,item.key))return ib('redRemove','minus','Вернуть в снятые импланты',item.key)
  if(h.fbc&&bodies[h.fbc.model].kit[item.key]===h.kit[item.key]&&h.kit[item.key])return ib('redRemove','minus','Входит в комплектацию',item.key,'disabled')
  if(writeOff(h,item))return button('redRemove','Списать','trash-2','small',item.key,'title="Убрать без возврата eb"')
  return ib('redRemove','minus','Отменить покупку · '+nameOf(item),item.key,h.kit[item.key]?'':'disabled')
}
function offerLine(h,item,mission){
  if(mission){
    const count=h.missions.active.loans[item.key]?.count||0
    return `<div class="redProductInfo">${sourceLine(item)}<small>${info(item)}</small><b>${cash(item.price)}</b></div>
      <div class="row">${ib('redRemove','minus','Вернуть · '+nameOf(item),item.key,count?'':'disabled')}
      <strong>${count}</strong>${ib('redBuy','plus','Получить на миссию · '+nameOf(item),item.key)}</div>`
  }
  const n=h.kit[item.key]||0
  const loan=h.missions.active?.loans[item.key]?.count
  if(loan)return `<div class="redProductInfo">${sourceLine(item)}<small>${info(item)}</small><b>${cash(item.price)}</b>
    <small>Выдано на миссию · ${loan} из ${n}. Для покупок и возврата сначала верните выданные экземпляры в «Обзоре».</small></div>`
  if(writeOff(h,item)&&item.unrepairable)return `<div class="redProductInfo">${sourceLine(item)}<small>ОС ${item.sp-h.wear[item.zone]} из ${item.sp} · списание без возврата eb</small></div>${removeButton(h,item)}`
  const fbc=item.id==='integratedConductor'&&!h.fbc
  return `<div class="redProductInfo">${sourceLine(item)}<small>${info(item)}${issuedOnly(h,item.key)?' · стартовый комплект, без возврата eb':writeOff(h,item)?' · использовано, списание без возврата eb':''}</small><b>${cash(item.price)}${item.style?' · стиль':''}</b></div>
    <div class="row">${removeButton(h,item)}
    <strong>${n}</strong>${ib('redBuy','plus','Купить · '+nameOf(item),item.key,fbc?'disabled':'')}</div>
    ${fbc&&!n?'<label class="redDeflect"><input type="checkbox" data-red-fbc>Герой прошёл полную конверсию тела</label>':''}`
}
function offers(h,rows,query='',mission=false){
  return rows.map(({id,name,section,choices})=>{
    const chosen=choices.find(item=>query&&normalize(item.label).includes(query))||choices[0]
    const select=choices.length===1?'':`<label class="select"><select data-red-variant aria-label="${esc(name)}">
      ${choices.map(item=>`<option value="${esc(item.key)}" ${item===chosen?'selected':''}>${esc(item.label)}</option>`).join('')}
      </select>${icon('chevron-down',15)}</label>`
    return `<div class="redOffer" data-product="${id}"><div><small>${sections[section]}</small>
      <h4>${select?name:nameOf(chosen)}</h4>${select}</div><div class="redPrice">${offerLine(h,chosen,mission)}</div></div>`
  }).join('')||'<p>Совпадений нет. Измените запрос или раздел.</p>'
}
export function shop(h,d,cyber,mission=false){
  const rows=marketRows(cyber,'','','',mission)
  const categories=new Set(rows.map(row=>row.section))
  return `<div class="redShop" data-cyber="${cyber}" ${mission?'data-mission':''}>
    <div class="redBalance">${balance(h,d,mission)}</div>
    <div class="redFilters">
      <label class="redSearchBox"><input type="search" data-search="redShop" placeholder="Поиск по названию" aria-label="Поиск по названию" autocomplete="off"><span aria-live="polite" data-red-count>${rows.length}</span></label>
      <label class="select"><select data-red-source aria-label="Книга">
        <option value="">Все книги</option>${Object.entries(books).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}
      </select>${icon('chevron-down',16)}</label>
      <label class="select"><select data-red-section aria-label="Раздел рынка">
        <option value="">Все разделы</option>${[...categories].map(id=>`<option value="${id}">${sections[id]}</option>`).join('')}
      </select>${icon('chevron-down',16)}</label>
    </div>
    <div class="redOffers">${offers(h,rows,'',mission)}</div>
    <div class="between redReceipt"><span role="status">${mission?'Временная выдача до конца миссии.':cyber?'Установка при создании · фиксированная ПЧ':'Нажмите + для покупки и − для отмены.'}</span>
    ${button('close','Готово','check','primary')}</div>
  </div>`
}
export function refreshShop(h,shop,input){
  const mission=shop.hasAttribute('data-mission')
  if(input.hasAttribute('data-red-variant')){
    input.closest('.redOffer').querySelector('.redPrice').innerHTML=offerLine(h,items.get(input.value),mission)
  }else{
    const list=shop.querySelector('.redOffers')
    const query=normalize(shop.querySelector('[data-search=redShop]').value)
    const rows=marketRows(shop.dataset.cyber==='true',shop.querySelector('[data-red-section]').value,query,shop.querySelector('[data-red-source]').value,mission)
    shop.querySelector('[data-red-count]').textContent=rows.length
    list.innerHTML=offers(h,rows,query,mission)
    list.scrollTop=0
  }
  shop.querySelector('[role=status]').textContent=''
}
export function receipt(h,d,target,error,discarded){
  const shop=target.closest('.redShop'),item=items.get(target.dataset.value)
  const mission=shop.hasAttribute('data-mission')
  const status=shop.querySelector('[role=status]')
  status.classList.toggle('redAlert',!!error)
  const buy=target.dataset.action==='redBuy'
  status.textContent=error||(mission?buy?'Выдано · ':'Возвращено · ':discarded?'Списано без возврата eb · ':buy?'Куплено · ':'Отменено · ')+nameOf(item)
  if(error)return
  shop.querySelector('.redBalance').innerHTML=balance(h,d,mission)
  const price=target.closest('.redPrice')
  price.innerHTML=offerLine(h,item,mission)
  const focus=price.querySelector('[data-action='+target.dataset.action+']:enabled')||price.querySelector('input,button:enabled')
  focus.focus({preventScroll:true})
}
function slots(d){
  return `<div class="redSlots">${Object.entries(d.gear.capacity).map(([id,max])=>
    `<span>${locations[id]||sections[id]} <b>${d.gear.used[id]||0}/${max}</b></span>`).join('')}</div>`
}
function owned(h,d,cyber,mode){
  const rows=d.gear.lines.filter(({item,n,included})=>item.cyber===cyber&&(!cyber||n>included||item.skill||item.plates||item.id==='camouflage'))
  if(!rows.length)return ''
  return `<div class="redOwned">${rows.map(({item,n,included,refitted})=>{
    let controls=''
    const issued=h.creation?.issued[item.key]||0
    const loan=h.missions.active?.loans[item.key]?.count||0
    if(mode==='edit'&&n>included)controls=`<div class="row"><small>${writeOff(h,item)?'Без возврата eb':returnsToStorage(h,item.key)?'Снять':cash(item.price*(n-included-refitted-issued))}</small>${removeButton(h,item)}</div>`
    if(mode==='edit'&&loan)controls=button('redShop','Выдача','backpack','small',cyber?'loanCyber':'loanGear')
    if(item.plates&&mode==='play')controls=button('redFbc',h.platesOff?'Вернуть пластины':'Сбросить пластины','shield','small','plates')
    const weapon=item.skill&&combatWeapon(h,item.key)
    const models=weapon&&item.section==='weapon'?Object.entries(h.guns.names)
      .filter(([slot])=>slot.startsWith(item.key+':')).map(([slot,gun])=>
        `<small>№ ${slot.split(':')[1]} · ${esc(gunTitle(gun))}${item.id==='bow'?' · '+typeName(gun.type):''}</small>`).join(''):''
    if(mode==='play'&&weapon)controls=weaponControls(h,d,weapon,n)
    if(mode==='play'&&['c9','miniC9'].includes(item.key))
      controls=button('redCharge','Взрывотехника · СЛ17','dices','small',item.key,stock(h,item.key).reserve?'':'disabled')
    if(isGlove(item.id)&&mode==='play'){
      const hand=item.parts[0]
      controls=button('redGlove',h.gloves.includes(hand)?'Снять':'Надеть','hand','small',hand)
    }
    const chair=Object.hasOwn(chairs,item.id)
    if(chair&&mode==='play')controls=button('redChair',h.chair===item.id?'Встать':'Сесть','check','small',item.id)
    const details=info(item,n)
    const remaining=item.street?doseCount(h.street,h.kit,item.id):0
    return `<div class="redItem"><div><strong>${item.name}${n>1?' ×'+n:''}</strong>
      ${models}${sourceLine(item)}${details?`<small>${details}</small>`:''}
      ${included?`<small>В комплекте ПКТ · ${included}</small>`:''}
      ${issued?`<small>Стартовый комплект · ${issued}</small>`:''}
      ${loan?`<small>На время миссии · ${loan}</small>`:''}
      ${refitted?`<small>Перенесено без оплаты · ${refitted}</small>`:''}
      ${item.plates?`<small>${h.platesOff?'Пластины сняты':'Пластины закреплены · штраф −'+item.plates}</small>`:''}
      ${item.id==='camouflage'?`<small>Для маскировки оставайтесь неподвижны ${n===1?'20 раундов':n===2?'10 раундов':'3 раунда'}.</small>`:''}
      ${item.skill&&!weapon?'<small>Недоступно · проверьте перчатку или кресло.</small>':''}
      ${isGlove(item.id)?`<small>Слоты ${d.gear.used['glove.'+item.parts[0]]||0}/${item.id==='glove'?3:2} · ${h.gloves.includes(item.parts[0])?'надета':'снята'}</small>`:''}
      ${item.deviceSlots?`<small>Занято слотов · ${rows.reduce((sum,row)=>sum+(row.item.device===item.key?row.item.slots*row.n:0),0)}/${item.deviceSlots}</small>`:''}
      ${item.id==='bicycle'?`<small>${bicycleSpeed(d.effective.ТЕЛО)}</small>`:''}
      ${chair&&h.chair===item.id?`<small>В кресле · СКО ${d.effective.СКО}</small>`:''}
      ${item.street?`<small>Осталось доз · ${remaining} из ${n}</small>`:''}
      ${item.pack?supplyInfo(h,item,mode):''}${mode==='print'&&item.skill?printMagazine(h,item,n):''}</div>${controls}</div>`
  }).join('')}</div>`
}
function protection(h,d,play){
  const {sp,armorPenalty,durability}=d.gear
  const parts={...zones,skinHead:'Имплант · голова',skinBody:'Имплант · тело',plateHead:'Пластины · голова',plateBody:'Пластины · тело'}
  const zoneList=Object.keys(zones).filter(id=>id!=='shield'||durability.shield)
  const restoreWeave=h.kit.fleshweave&&!h.kit.subdermal&&!h.kit.heavySkin&&(h.wear.skinHead||h.wear.skinBody)
  const repair=Object.keys(parts).filter(id=>h.wear[id]&&!d.gear.worn[id]?.unrepairable&&!(restoreWeave&&id.startsWith('skin'))).map(id=>
    button('redRepair',parts[id]+' +1 ('+(durability[id]-h.wear[id])+'/'+durability[id]+')','plus','small',id)).join('')+
    (restoreWeave?button('redRepair','FleshWeave · 10 минут отдыха','heart-pulse','small','fleshweave'):'')+
    ((h.kit.bodyweight||h.kit.esporma)&&(h.wear.head||h.wear.body)?'<small>Ремонт костюма восстанавливает обе зоны сразу.</small>':'')
  return `<div class="redProtection">${zoneList.map(id=>`<span>${icon(id==='head'?'scan-face':'shield',16)}
    ${zones[id]} <b>${id==='shield'?'ПЗ':'ОС'} ${sp[id]}</b></span>`).join('')}</div>
    ${armorPenalty?`<small class="redAlert">Штраф брони ${armorCost(armorPenalty,d.gear.refPenalty)} учтён</small>`:''}
    ${activeAcpa(h)?'<small>Внешний удар получает ACPA. Для боевых искусств используйте обычный урон. Прямой урон идёт пилоту.</small>':''}
    ${play?`<form id="redHit"><label class="select"><select name="zone" aria-label="Зона попадания">${zoneList.map(id=>
      `<option value="${id}" ${id==='shield'&&!sp.shield?'disabled':''}>${zones[id]}</option>`).join('')}</select>${icon('chevron-down',15)}</label>
      <label class="select"><select name="kind" aria-label="Тип урона"><option value="normal">Обычный</option><option value="melee">Половина ОС</option>
      <option value="piercing">Бронебойный</option><option value="direct">Прямой по ПЗ</option></select>${icon('chevron-down',15)}</label>
      <input type="number" name="amount" inputmode="numeric" min="1" max="999" required placeholder="Урон" aria-label="Входящий урон">
      <button>${icon('heart-pulse')}Применить</button>
      ${d.training.active.deflection?`<label class="redDeflect"><input type="checkbox" name="deflect"> Первый урон за раунд · −${d.training.active.deflection} ПЗ урона</label>`:''}</form>
      ${repair?`<details class="redRepairs"><summary>Ремонт и восстановление ${icon('chevron-down')}</summary><div class="row wrapRow">${repair}</div></details>`:''}`:''}`
}
export function loadout(h,d,cyber,mode){
  const intro=mode==='edit'?`<div class="redBalance">${balance(h,d)}</div>
    ${button('redShop',cyber?'Установить импланты':'Открыть Ночной рынок',cyber?'component':'hand-coins','primary wide',cyber?'cyber':'gear')}
    <p class="redHint">${h.creation?'Стартовый комплект выдан бесплатно. При списании деньги не возвращаются. Все новые покупки оплачиваются из кошелька.':cyber?'При создании ПЧ фиксирована. Сопряжённые опции оплачиваются сразу за пару.':'Из 800 eb на стиль сначала оплачиваются одежда и стилевые импланты. Остальное списывается из кошелька. Броня надевается сразу.'}</p>`:''
  const details=cyber?`<p>ПЧ от имплантов <b>${d.gear.loss-h.therapy.restored}</b> · предел после терапии <b>${h.stats.ЭМП*10-d.gear.limitLoss}</b></p>
    ${mode==='edit'?slots(d):''}`:protection(h,d,mode==='play')
  return intro+(cyber?fbcView(h,d,mode):'')+details+owned(h,d,cyber,mode)
}
