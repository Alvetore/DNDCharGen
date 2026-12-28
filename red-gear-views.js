import {blackControls,blackArmorControls} from './red-black-actions.js'
import {markets} from './red-black-markets.js'
import {privateFleetView} from './red-fleet-views.js'
import {itemDescription} from './red-descriptions.js'
import {icon,button,ib,esc} from './views.js'
import {gunTitle,typeName} from './red-gun.js'
import {market,items,kitItem,sections,marketBooks as books} from './red-market.js'
import {titles,department,fitsSlot,deckCategory,gearFacets,filterGearRows,mountSection,weaponDistance,implantSlots} from './red-gear-filters.js'
import {availability} from './red-edgerunner.js'
import {chromeUpgrades} from './red-edgerunner-chrome-views.js'
import {zones,implantCapacity,implantProblem,issuedOnly,grantedOnly,writeOff,returnsToStorage} from './red-gear.js'
import {cyberMap,forZone,zoneSummary,zoneName} from './red-cyber-map.js'
import {weaponControls,weaponStats,supplyInfo,printMagazine} from './red-ammo-views.js'
import {combatWeapon,magazine,matchesAmmo,stock} from './red-ammo.js'
import {isGlove} from './red-exotics.js'
import {chairs,bicycleSpeed} from './red-accessories.js'
import {fbcView} from './red-fbc-views.js'
import {bodies} from './red-fbc-data.js'
import {activeAcpa} from './red-acpa.js'
import {canIssue,remaining} from './red-missions.js'
import {doseCount} from './red-street.js'
import {isRedDead} from './red.js'
import {customSlot} from './red-custom.js'
import {customInventory,customCombat} from './red-custom-views.js'

const cash=n=>n.toLocaleString('ru-RU')+' eb'
export function cashButton(h,place){
  const amount=cash(h.money)
  return `<button type="button" class="redCash" data-action="redMoney" data-value="${place}" aria-haspopup="dialog"
    aria-label="Изменить остаток · Наличные ${amount}" title="Изменить остаток">
    ${place==='extra'?'<small>Деньги '+icon('pencil',14)+'</small>':icon('pencil',15)}<strong>${amount}</strong></button>`
}
const armorCost=(penalty,ref=penalty)=>ref===penalty?'−'+penalty+' к РЕФ, ЛВК и СКО':'−'+ref+' к РЕФ, −'+penalty+' к ЛВК и СКО'
export const nameOf=item=>item.name+(item.label?' · '+item.label:'')
function sourceLine(item){
  if(!item.sources)return ''
  return `<span class="redSource">${Object.entries(item.sources).map(([id,page])=>`<span>${books[id]} · стр. ${page}</span>`).join(' ')}${item.stand?`<span>Стенд ${esc(item.stand)}</span>`:''}</span>`
}
// ПЧ в каталоге фиксирована за всю покупку. В игре броски за две
// сопряжённые опции независимы, в том числе при округлении половины к6.
const humanityRoll={2:'1к6 / 2',3:'1к6',7:'2к6',14:'4к6',28:'8к6'}
const lossPerImplant=item=>item.pair?item.loss/2:item.loss
const portNote='бесплатно при создании в 2070-х без ПЧ'
function humanityCost(item){
  const {loss,pair,id}=item
  if(!loss)return 'ПЧ 0'
  const cost=lossPerImplant(item)
  const roll=humanityRoll[cost]+(cost===2?' с округлением '+(item.section==='finger'?'вниз':'вверх'):'')
  const start='ПЧ '+loss+(id==='neuroport'?' по таблице · '+portNote:' при создании')
  return start+' · в игре '+(pair?'дважды по ':'')+roll
}
function baseSlots(h,item,label='Слотов'){
  if(item.parts?.length===2&&item.parts.some(part=>h.techSlots?.[part]===item.key)){
    return item.parts.map(part=>[zoneName(part)+' · слотов',implantCapacity(h,item,part)])
  }
  return [[label+(item.parts?.length===2?' на ногу':''),implantCapacity(h,item)]]
}
export function info(item,owned=0,compact=false,h={}){
  const line=[]
  if(owned&&item.label)line.push(item.label)
  if(item.cyber){
    if(!compact){
      if(item.base!==undefined)line.push(...baseSlots(h,item).map(([label,n])=>label+' '+n))
      else if(item.section!=='borg')line.push(item.slots?'Слотов '+item.slots+(item.pair?' на каждый':''):'Без слота')
      if(item.pair)line.push('за пару')
    }
    if(item.flesh)line.push('можно без киберконечности')
    if(item.skin)line.push((compact?'':'ОС '+item.skin+' · ')+'обе зоны')
    if(!compact)line.push(humanityCost(item))
    else if(item.id==='neuroport')line.push(portNote)
    else if(lossPerImplant(item)===2)line.push(item.pair?'каждый бросок округляется вверх':item.section==='finger'?'округление вниз':'округление вверх')
  }
  if(item.skill){
    if(item.hands){
      line.push(item.hands===1?'1 рука':'2 руки')
      if(owned)line.push(item.concealable?'без модулей можно скрыть':'нельзя скрыть')
      else line.push(item.factoryConcealable?'можно скрыть':'нельзя скрыть')
    }
    if(!compact&&item.dice)line.push(item.dice+'к6')
    if(!compact&&item.rof)line.push('СКОР '+item.rof)
    if(!compact&&item.mag)line.push((owned&&!item.exotic?'штатный магазин ':'магазин ')+(owned?item.mag:item.factoryMag??item.mag))
    if(item.round&&item.round!==item.name)line.push('боеприпасы «'+item.round+'»')
    if(item.bonus)line.push('атака +1')
    if(item.key.endsWith('.low')||item.low)line.push(item.breakOnOne?'уничтожение на 1':'клин на 1')
    if(item.mountSlots)line.push(!owned&&item.freeSlots!==undefined?'Свободно слотов '+item.freeSlots:'Слотов приспособлений '+item.mountSlots)
  }
  if(!compact&&item.pack)line.push(owned>1?item.pack*owned+' шт. всего':item.pack+' шт.')
  if(!compact&&item.sp)line.push('ОС '+item.sp)
  if(item.sp)line.push(item.penalty?armorCost(item.penalty,item.refPenalty):'без штрафа')
  if(!compact&&item.hp)line.push(item.hp+' ПЗ')
  if(item.minBody&&item.section!=='soloWeapon'&&!item.sources?.black)line.push('ТЕЛО '+item.minBody+' или крепление','перезарядка за 2 действия')
  if(item.option||item.partId)line.push('Слотов '+item.slots+' · без ПЧ')
  if(item.deviceSlots)line.push('Слотов '+item.deviceSlots)
  if(owned)line.push(esc(itemDescription(item)))
  return line.join(' · ')
}
export function balance(h,d,mission=false){
  if(mission)return `<span>Оперативный бюджет <b>${cash(remaining(h))}</b></span><span>ЧЕЛ <b>${d.humanity}</b></span>`
  return `<span>Деньги <b>${cash(h.money)}</b></span>${h.creation?'':`<span>Стиль <b>${cash(d.gear.styleLeft)}</b></span>`}
    <span>ЧЕЛ <b>${d.humanity}</b></span>
    ${d.humanity<0?'<span class="redAlert" role="alert">Крайняя форма киберпсихоза · ЧЕЛ ниже нуля</span>':''}`
}
const normalize=text=>text.toLowerCase().replaceAll('ё','е').replace(/[«»"()]/g,'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim()
// Раздел магазина не меняет тип предмета в правилах и сохранениях.
const departmentGroups=[
  ['Арсенал',['weapon','armor','ammo','mount','exotic','dlcWeapon','soloWeapon','toggle']],
  ['Снаряжение',['field','tools','medical','surveillance','protection','street','transport','electronics','upgrades']],
  ['Связь и быт',['devices','apps','pet','clothes','games','furniture']],
  ['Киберимпланты',['neural','chip','eye','audio','arm','finger','leg','limb','internal','external','fashion','borg']]
]
const symbols={upgrades:'component',weapon:'swords',armor:'shield',ammo:'target',mount:'settings-2',exotic:'flame',dlcWeapon:'layers',
  soloWeapon:'skull',toggle:'hammer',field:'backpack',tools:'key-round',medical:'heart-pulse',surveillance:'user-search',
  protection:'shield-plus',street:'bottle-wine',transport:'compass',electronics:'binary',devices:'contact',apps:'component',
  pet:'footprints',clothes:'swatch-book',games:'dices',furniture:'house',neural:'brain',chip:'binary',eye:'eye',
  audio:'orbit',arm:'hand',finger:'hand',leg:'footprints',limb:'layers',internal:'heart-pulse',external:'shield',fashion:'gem',borg:'component'}
const partOf=id=>id.startsWith('zone:')?id.slice(5):''
// Схема и выбор для ячейки используют те же варианты, что и полный рынок.
const gearSlots={
  head:'Голова',devices:'Техника',body:'Тело',shield:'Щит',weapon:'Оружие',ammo:'Боеприпасы',
  mount:'Модули',medical:'Медицина',clothes:'Одежда',gear:'Вещи'
}
const slotOf=id=>id.startsWith('kit:')&&Object.hasOwn(gearSlots,id.slice(4))?id.slice(4):''
export const gearSlotName=id=>gearSlots[slotOf(id)]||''
function ammoLabel({name,label}){
  if(!label)return name
  const kind=name.replace(/^Боеприпасы /,'').replace(/ (боеприпасы|патроны)$/,'')
  return label+' · '+(kind===name?name:kind.toLowerCase())
}
function gearMap(h,gear,selected){
  const browse=selected!==undefined
  const tiles=Object.entries(gearSlots).map(([slot,title])=>{
    const held=gear.lines.filter(({item})=>fitsSlot(item,slot))
    const names=held.map(({item,n})=>{
      if(item.zone)return item.name
      return (item.key.endsWith('.normal')?item.name:nameOf(item))+(n>1?' ×'+n:'')
    })
    const own=(h.custom||[]).filter(item=>customSlot(item)===slot)
    const ownNames=own.map(item=>item.name+(item.qty>1?' ×'+item.qty:''))
    const count=held.reduce((sum,row)=>sum+row.n,0)+own.reduce((sum,item)=>sum+(item.qty||1),0)
    const label=names.concat(ownNames).join(' · ')||(Object.hasOwn(zones,slot)?'Не надето':'')
    let caption=label
    let status=count?count+' шт.':'Добавить'
    if(Object.hasOwn(zones,slot))status=(slot==='shield'?'ПЗ ':'ОС ')+gear.sp[slot]
    if(slot==='ammo'&&count){
      const supply=held.map(({item})=>stock(h,item.key))
      const loaded=supply.reduce((sum,entry)=>sum+entry.loaded,0)
      status='Запас '+supply.reduce((sum,entry)=>sum+entry.reserve,own.reduce((sum,item)=>sum+item.qty,0))+(loaded?' · заряжено '+loaded:'')
      caption=held.map(({item},i)=>ammoLabel(item)+(held.length+own.length>1?' ×'+supply[i].reserve:'')).concat(ownNames).join(' · ')
    }
    return `<button type="button" class="redZone${count?' installed':''}" data-action="${browse?'redBrowse':'redShop'}" data-value="kit:${slot}" ${browse?'aria-pressed="'+(selected===slot)+'"':'aria-haspopup="dialog"'}
      title="${esc([title,status,label].filter(Boolean).join(' · '))}"><b>${title}</b><span>${icon(count?'check':'plus',13)}${status}</span>
      ${caption?`<small>${esc(caption)}</small>`:''}</button>`
  })
  return `<div class="redMap redGearMap" role="group" aria-label="Схема снаряжения">
    <div class="redFigure" aria-hidden="true"></div>${tiles.join('')}</div>`
}
export function marketRows(cyber,category='',query='',source='',mission=false){
  const rows=[]
  const part=partOf(category),slot=slotOf(category),term=normalize(query)
  const site=source.startsWith('market:')?source.slice(7):''
  for(const row of market){
    if(row.choices[0].cyber!==cyber||category&&!part&&!slot&&row.section!==category&&department(row)!==category)continue
    // У щепок, опций перчаток и визора разные источники внутри одной карточки.
    const available=row.choices.filter(item=>(!mission||canIssue(item))&&(!part||forZone(item,part))&&(!slot||fitsSlot(item,slot)))
    let choices=site?available.filter(item=>item.stand?.split('/').some(s=>s[0]===site)):
      source?available.filter(item=>source==='core'?!item.sources:Object.hasOwn(item.sources||{},source)):available
    if(term)choices=choices.filter(item=>normalize([item.name,item.label,item.alias,item.stand,sections[item.section]].join(' ')).includes(term))
    if(!choices.length)continue
    rows.push({...row,choices})
  }
  return rows
}
function removeButton(h,item){
  if(returnsToStorage(h,item.key))return ib('redRemove','minus','Вернуть в снятые импланты',item.key)
  if(h.fbc&&bodies[h.fbc.model].kit[item.key]===h.kit[item.key]&&h.kit[item.key])return ib('redRemove','minus','Входит в комплектацию',item.key,'disabled')
  if(writeOff(h,item))return button('redRemove','Списать','trash-2','small',item.key,'title="Убрать без возврата eb"')
  if(grantedOnly(h,item.key))return ib('redRemove','backpack','Вернуть в рюкзак · '+nameOf(item),item.key)
  return ib('redRemove','minus','Отменить покупку · '+nameOf(item),item.key,h.kit[item.key]?'':'disabled')
}
function stockControls(h,item,mission){
  const n=h.kit[item.key]||0,loan=h.missions.active?.loans[item.key]?.count||0
  if(!mission&&loan)return `<small>Выдано на миссию · ${loan} из ${n}. Для покупок и возврата сначала верните выданные экземпляры в разделе «Ещё» → «Миссии наёмника».</small>`
  if(!mission&&writeOff(h,item)&&item.unrepairable)return `<small>ОС ${item.sp-h.wear[item.zone]} из ${item.sp} · списание без возврата eb</small>${removeButton(h,item)}`
  const fbc=item.id==='integratedConductor'&&!h.fbc&&!mission
  const reason=item.cyber&&!fbc?implantProblem(h,item,mission):''
  const label=item.id==='bcMontage'?item.label:item.zone==='both'?'Тело и голова':zones[item.zone]
  const verb=mission?'Получить на миссию':item.cyber?'Установить':'Купить'
  const title=verb+' · '+nameOf(item)
  const minus=mission?ib('redRemove','minus','Вернуть · '+nameOf(item),item.key,loan?'':'disabled'):removeButton(h,item)
  const plus=label?button('redBuy',label,'plus','small',item.key,`title="${esc(title)}" aria-description="${esc(title)}" ${n?'disabled':''}`):
    ib('redBuy','plus',title,item.key,fbc||reason?'disabled':'')
  return `<div class="redStock">
    <div class="row">${minus}<strong>${mission?loan:n}</strong>${item.returnOnly?'':plus}</div>
    ${item.returnOnly?'<small>Сейчас не подходит</small>':''}
    ${!mission&&writeOff(h,item)?`<small>${issuedOnly(h,item.key)||item.id==='neuroport'?'Стартовый комплект':'Использовано'} · без возврата eb</small>`:''}
    ${!mission&&h.granted[item.key]?`<small>Из рюкзака · ${h.granted[item.key]}</small>`:''}
    ${reason&&!n?`<small class="redReason">${esc(reason)}</small>`:''}
    ${fbc&&!n?'<label class="redDeflect"><input type="checkbox" data-red-fbc>Герой прошёл полную конверсию тела</label>':''}
    </div>`
}
function packControls(h,item){
  const n=h.backpack[item.key]||0
  return `<div class="redStock"><small>В рюкзаке</small><div class="row">
    ${ib('redPackRemove','minus','Убрать из рюкзака · '+nameOf(item),item.key,n?'':'disabled')}
    <strong data-backpack-count>${n}</strong>
    ${ib('redPackAdd','plus','Добавить в рюкзак · '+nameOf(item),item.key,n>=999?'disabled':'')}
  </div></div>`
}
function offerLine(h,item,{mission,backpack},choices=[item]){
  const armor=item.section==='armor'&&!backpack
  const facts=info(item,0,true),description=itemDescription(item)
  const pair=item.cyber&&item.parts?.length===2
  return `<div class="redProductInfo">
    ${shopStats(h,item)}
    ${facts?`<small>${facts}</small>`:''}
    ${description?`<p>${esc(description)}</p>`:''}
    ${sourceLine(item)}
    ${backpack?'':`<b>${cash(item.price)}${item.style?' · стиль':pair?' за пару':armor&&choices.length>1?' за зону':''}</b>`}
  </div><div class="redPurchase${armor?' redArmorBuy':''}">${backpack?packControls(h,item):(armor?choices:[item]).map(choice=>stockControls(h,choice,mission)).join('')}</div>`
}
function shopStats(h,item){
  const stats=[]
  if(item.cyber){
    const pair=item.parts?.length===2,roll=humanityRoll[lossPerImplant(item)]
    const per=pair?(item.section==='leg'?' на ногу':' на глаз'):''
    stats.push([pair?'ПЧ за пару':h.fbc||item.id==='neuroport'?'ПЧ по таблице':'ПЧ при создании',item.loss])
    if(roll)stats.push([item.pair?'В игре дважды по':'В игре',roll])
    if(item.base!==undefined)stats.push(...baseSlots(h,item,'Всего слотов'))
    else stats.push(['Слотов'+per,implantSlots(item)])
    if(item.skin)stats.push(['ОС',item.skin])
    if(item.frame)stats.push(['ТЕЛО',item.frame])
  }
  stats.push(...[
    ['Урон',item.autoOnly?'Авто':item.dice&&item.dice+'к6'],['СКОР',item.rof],['Магазин',item.factoryMag??item.mag],
    ['До',!item.cyber&&weaponDistance(item)],
    ['ОС',item.sp],['ПЗ',item.hp],['В упаковке',item.pack&&item.pack+' шт.']
  ].filter(([,value])=>value))
  return stats.length?`<div class="redShopStats">${stats.map(([label,value])=>`<span>${label} <strong>${esc(value)}</strong></span>`).join('')}</div>`:''
}
// Черновик живёт до закрытия магазина, отдельно от купленных вещей героя.
const outfitDrafts=new WeakMap()
function garment(h,item){
  const key=item.key,n=h.kit[key],loan=h.missions.active?.loans[key]?.count
  const remove=writeOff(h,item)?removeButton(h,item)+'Без возврата eb':grantedOnly(h,key)?removeButton(h,item)+'В рюкзак':
    button('redRemove','Вернуть 1 шт.','minus','small',key,`title="Отменить покупку · ${esc(nameOf(item))}"`)
  return `<div data-garment="${esc(key)}">
    <div><b>${esc(item.label)}</b><small>${cash(item.price)}${n?' · есть ×'+n:''}</small></div>
    ${loan?`<small>Выдано на миссию ×${loan}</small>`:`<div class="row">
      ${ib('redOutfitStep','minus','Убрать из покупки · '+nameOf(item),'-1','disabled')}
      <strong>0</strong>
      ${ib('redOutfitStep','plus','Добавить в покупку · '+nameOf(item),'1',n>=999?'disabled':'')}
    </div>`}
    ${n&&!loan?`<div class="redGarmentReturn">${remove}</div>`:''}
  </div>`
}
function outfit(h,id,name,choices){
  return `<article class="redOffer redOutfit" data-product="${esc(id)}">
    <div class="redOfferTitle"><h4>${esc(name)}</h4></div>
    <p>${esc(itemDescription(choices[0]))}</p>${sourceLine(choices[0])}
    <div class="redGarments">${choices.map(item=>garment(h,item)).join('')}</div>
    <div class="redOutfitTotal"><span aria-live="polite"></span>
      ${button('redBuyOutfit','Купить выбранное','hand-coins','small',id,'disabled')}</div>
  </article>`
}
export function outfitKeys(card){
  const draft=outfitDrafts.get(card.closest('.redShop'))
  return [...(draft||[])].flatMap(([key,n])=>items.get(key).id===card.dataset.product?Array(n).fill(key):[])
}
function outfitTotal(card,d){
  const keys=outfitKeys(card)
  const price=keys.reduce((sum,key)=>sum+items.get(key).price,0)
  const total=card.closest('.redShop').querySelector('[data-red-direct]')?.checked?price*2:price
  const style=Math.min(price,d.gear.styleLeft)
  const split=style===total?' на стиль':style?' · стиль '+cash(style)+' · деньги '+cash(total-style):''
  card.querySelector('[aria-live]').textContent=price?keys.length+' шт. · '+cash(total)+split:''
  card.querySelector('[data-action=redBuyOutfit]').disabled=!price
}
function garmentCount(row,n,max){
  row.querySelector('strong').textContent=n
  row.classList.toggle('picked',n>0)
  row.querySelector('[data-value="-1"]').disabled=!n
  row.querySelector('[data-value="1"]').disabled=n>=max
}
export function stepOutfit(h,d,target){
  const row=target.closest('[data-garment]'),key=row.dataset.garment,shop=row.closest('.redShop')
  const draft=outfitDrafts.get(shop)||new Map()
  const max=999-(h.kit[key]||0)
  const n=Math.max(0,Math.min(max,(draft.get(key)||0)+Number(target.dataset.value)))
  if(n)draft.set(key,n)
  else draft.delete(key)
  outfitDrafts.set(shop,draft)
  garmentCount(row,n,max)
  outfitTotal(row.closest('.redOutfit'),d)
  shop.querySelector('.redReceipt [role=status]').textContent=''
}
function restoreOutfits(h,d,shop,completed){
  const draft=outfitDrafts.get(shop)
  if(!draft)return
  for(const [key,n] of draft){
    const item=items.get(key)
    if(item.id===completed){
      draft.delete(key)
      continue
    }
    const card=shop.querySelector(`.redOutfit[data-product="${item.id}"]`)
    if(!card)continue
    // Вещи в сумме покупки видны, даже когда фильтр переключён на другой вид.
    const selector=`[data-garment="${key}"]`
    if(!card.querySelector(selector))card.querySelector('.redGarments').insertAdjacentHTML('beforeend',garment(h,item))
    garmentCount(card.querySelector(selector),n,999-(h.kit[key]||0))
  }
  for(const card of shop.querySelectorAll('.redOutfit:has(.picked)'))outfitTotal(card,d)
}
function offers(h,d,rows,query,filters,selected){
  const {mission,backpack}=filters
  return rows.map(({id,name,section,choices})=>{
    if(section==='clothes'&&!mission&&!backpack)return outfit(h,id,name,choices)
    const chosen=choices.find(item=>item.key===selected?.get(id))||
      choices.find(item=>query&&normalize(item.label).includes(query))||
      choices.find(item=>backpack&&h.backpack[item.key])||
      choices.find(item=>item.cyber&&h.kit[item.key])||
      choices.find(item=>item.cyber&&item.base===undefined&&item.parts?.every(part=>d.gear.capacity[part]))||choices[0]
    const armor=section==='armor'&&!backpack
    const select=armor||choices.length===1?'':`<label class="select"><select data-red-variant aria-label="${esc(name)}">
      ${choices.map(item=>`<option value="${esc(item.key)}" ${item===chosen?'selected':''}>${esc(item.label)}</option>`).join('')}
      </select>${icon('chevron-down',15)}</label>`
    return `<article class="redOffer" data-product="${esc(id)}">
      <div class="redOfferTitle"><h4>${esc(select||armor?name:nameOf(chosen))}</h4>${select}</div>
      <div class="redPrice">${offerLine(h,chosen,filters,choices)}</div></article>`
  }).join('')||'<p>Совпадений нет. Измените запрос или сбросьте фильтры.</p>'
}
function departmentList(rows){
  const counts=new Map()
  for(const row of rows)counts.set(department(row),(counts.get(department(row))||0)+1)
  return departmentGroups.map(([title,keys])=>{
    const group=keys.filter(key=>counts.has(key))
    return !group.length?'':`<section class="redDeptGroup"><h4>${title}</h4><div>
      ${group.map(key=>`<button data-action="redBrowse" data-value="${key}">
        ${icon(symbols[key],21)}<span>${titles[key]}</span><b>${counts.get(key)}</b></button>`).join('')}
      </div></section>`
  }).join('')||'<p>По выбранной книге нет товаров.</p>'
}
function armorSummary(gear){
  return `<div class="redArmorNow">${['body','head','shield'].map(part=>{
    const item=gear.worn[part]
    return `<div><b>${zones[part]} · ${part==='shield'?'ПЗ':'ОС'} ${gear.sp[part]}</b><span>${item?esc(item.name):'Не надето'}</span></div>`
  }).join('')}</div>`
}
function slotCatalog(h,d,rows,slot,query,selected,mission){
  const held=[],available=[],picked=new Map(selected)
  const weapons=slot==='ammo'?d.gear.lines.filter(({item})=>item.skill)
    .map(({item})=>combatWeapon(h,item.key)).filter(weapon=>weapon?.caliber):[]
  // В одной карточке могут быть и уже купленные, и свободные варианты.
  for(const row of rows){
    if(row.section==='clothes'){
      available.push(row)
      continue
    }
    const choices=[]
    for(const item of row.choices){
      if(mission?h.missions.active?.loans[item.key]:h.kit[item.key])held.push(item)
      else choices.push(item)
    }
    if(!choices.length)continue
    const match=weapons.length&&choices.find(item=>weapons.some(weapon=>matchesAmmo(weapon,item)))
    if(match&&!choices.some(item=>item.key===picked.get(row.id)))picked.set(row.id,match.key)
    available.push({...row,choices,priority:(match?2:0)+(row.id==='basic'?1:0)})
  }
  if(slot==='ammo')available.sort((a,b)=>b.priority-a.priority)
  // Старые раздельные части Bodyweight можно вернуть, хотя в продаже теперь только костюм.
  const worn=d.gear.worn[slot]
  if(worn&&!items.has(worn.key)&&rows.some(row=>row.id===worn.id))held.push(worn)
  const current=held.length?`<section class="redSlotOwned"><h4>${mission?'Выдано на миссию':'Уже есть'}</h4>${held.map(item=>{
    const count=h.kit[item.key]
    return `<div class="redPrice">
      <div class="redProductInfo"><details><summary>${esc(nameOf(item))}${icon('chevron-down',15)}</summary>
        <small>${info(item,count,true)}</small>${sourceLine(item)}</details>${shopStats(h,item)}
        ${item.pack?`<small>Запас ${stock(h,item.key).reserve}</small>`:''}<b>${cash(item.price)}</b>
      </div>${stockControls(h,item,mission)}</div>`
  }).join('')}</section>`:''
  return current+(available.length||!held.length?offers(h,d,available,query,{mission},picked):'')
}
function gearFilter({id,label,options,multiple},selected){
  if(!multiple)return `<label class="select"><select data-red-filter="${id}" aria-label="${esc(label)}">
      <option value="">${esc(label)}</option>${options.map(([value,name])=>`<option value="${esc(value)}"${value===selected?' selected':''}>${esc(name)}</option>`).join('')}
    </select>${icon('chevron-down',15)}</label>`
  return `<button type="button" class="redFilterToggle" data-action="redToggleFilter" aria-controls="redOptions-${id}" aria-expanded="false">
      <span>${esc(label)}</span><b></b>${icon('chevron-down',15)}</button>
    <div class="redFilterOptions" id="redOptions-${id}" role="group" aria-label="${esc(label)}" hidden>
      ${options.map(([value,name])=>`<label><input type="checkbox" data-red-filter="${id}" value="${esc(value)}">${esc(name)}</label>`).join('')}
    </div>`
}
function gearFilters(category,rows,filters){
  const {mission,backpack}=filters
  const choices=rows.flatMap(row=>row.choices)
  const fields=gearFacets(slotOf(category)||category,choices)
  if(choices[0]?.cyber)fields.splice(1,0,{id:'install',label:'Все импланты',options:[
    ['compatible','Совместимые'],['installed',mission?'Выданы на миссию':'Установленные']
  ]})
  const prices=[...new Set(choices.map(item=>item.price))].sort((a,b)=>a-b)
  if(!backpack&&prices.length>1)fields.push({id:'maxPrice',label:'Цена до',options:prices.slice(0,-1).map(n=>[n,'До '+cash(n)])})
  const toggle=mountSection(category)?`<label class="redRepTick"><input type="checkbox" data-red-incompatible${backpack?' checked':''}>Показывать несовместимое</label>`:''
  return fields.map(field=>gearFilter(field,filters[field.id])).join('')+toggle
}
function readGearFilters(panel,filters){
  for(const select of panel.querySelectorAll('select[data-red-filter]'))if(select.value)filters[select.dataset.redFilter]=select.value
  for(const group of panel.querySelectorAll('.redFilterOptions')){
    const checked=[...group.querySelectorAll('input:checked')]
    const trigger=group.previousElementSibling
    const label=group.getAttribute('aria-label')
    const names=checked.map(box=>box.parentElement.textContent)
    trigger.querySelector('b').textContent=checked.length>1?checked.length:''
    trigger.querySelector('span').textContent=checked.length===1?names[0]:label
    trigger.title=checked.length?label+' · '+names.join(', '):label
    trigger.setAttribute('aria-label',trigger.title)
    trigger.classList.toggle('active',!!checked.length)
    if(checked.length)filters[checked[0].dataset.redFilter]=checked.map(box=>box.value)
  }
}
function catalog(h,d,rows,category,query,filters,selected){
  if(!category&&!query)return departmentList(rows)
  const {mission,backpack,incompatible}=filters
  if(!rows.length&&mountSection(category)&&!incompatible)return '<p>Подходящих модулей не найдено. Проверьте оружие и фильтры или включите «Показывать несовместимое».</p>'
  if(backpack)return offers(h,d,rows,query,filters,selected)
  const slot=slotOf(category)
  if(slot&&!mission||mountSection(category))return slotCatalog(h,d,rows,slot||category,query,selected,mission)
  const part=partOf(category)
  const summary=part?zoneSummary(d.gear,part):category==='armor'?armorSummary(d.gear):''
  return summary+offers(h,d,rows,query,filters,selected)
}
function breadcrumb(category,query){
  if(!category&&!query)return ''
  const name=partOf(category)?zoneName(partOf(category)):gearSlotName(category)||titles[category]||'Поиск'
  return button('redBrowse','Схема','arrow-left','small')+`<strong>${esc(name)}</strong>`+
    button('redClearFilters','Сбросить','x','small','','title="Сбросить фильтры и поиск"')
}
function shopMap(h,d,cyber,category){
  return cyber?cyberMap(d.gear,partOf(category),'redBrowse'):gearMap(h,d.gear,slotOf(category))
}
export function shop(h,d,cyber,mission=false,category=''){
  if(category==='decks')return marketWindow(h,d,false,'electronics',{mission,category:deckCategory})
  return marketWindow(h,d,cyber,category,{mission})
}
export function backpackShop(h,d,cyber){
  return marketWindow(h,d,cyber,'',{backpack:true})
}
function marketWindow(h,d,cyber,category,filters){
  const {mission,backpack}=filters
  const all=marketRows(cyber,category,'','',mission)
  const rows=filterGearRows(h,all,category,filters)
  return `<div class="redShop" data-cyber="${cyber}" data-dept="${esc(category)}" ${mission?'data-mission':backpack?'data-backpack':''}>
    ${backpack?`<p class="redPackHint">Без оплаты. ${cyber?'Установите имплант из рюкзака, когда будете готовы.':'Вещь можно экипировать позже.'}</p>`:`<div class="redBalance">${balance(h,d,mission)}</div>`}
    ${h.edge.enabled&&!mission&&!backpack?`<details class="redDirect"><summary>Доступность в 2070-х и прямая покупка</summary>
      <small>${availability(d.ranks)} С разрешения ГМ обычный товар можно заказать у производителя. При отмене наценка не возвращается.</small>
      <label class="redRepTick"><input type="checkbox" data-red-direct>Покупать напрямую за двойную цену</label></details>`:''}
    <div class="redFilters">
      <label class="redSearchBox"><input type="search" data-search="redShop" placeholder="Поиск по названию" aria-label="Поиск по названию" autocomplete="off"><span aria-live="polite" data-red-count>${rows.length}</span></label>
      <label class="select"><select data-red-source aria-label="Книга или Ночной рынок">
        <option value="">Все книги</option>${Object.entries(books).map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}
        <optgroup label="Чёрный хром · Ночные рынки">${Object.entries(markets).map(([code,name])=>`<option value="market:${code}">${code} · ${esc(name)}</option>`).join('')}</optgroup>
      </select>${icon('chevron-down',16)}</label>
    </div>
    <div class="redStore">
      <div class="redClinic">${shopMap(h,d,cyber,category)}</div>
      <div class="redCatalog">
        <div class="redCrumb">${breadcrumb(category,'')}</div>
        <div class="redGearFilters">${category?gearFilters(category,all,filters):''}</div>
        <div class="redOffers">${catalog(h,d,rows,category,'',filters)}</div>
      </div>
    </div>
    <div class="between redReceipt"><span role="status">${backpack?'«+» добавляет одну вещь в рюкзак.':mission?'Временная выдача до конца миссии.':cyber?'Выберите зону на схеме или раздел. ПЧ при создании фиксирована.':slotOf(category)?'Покупка сразу появится на схеме.':'Выберите раздел или найдите товар по названию.'}</span>
    ${button('close','Готово','check','primary')}</div>
  </div>`
}
export function refreshShop(h,d,shop,input,purchased=false){
  if(input.dataset.action==='redToggleFilter'){
    for(const toggle of shop.querySelectorAll('.redFilterToggle')){
      const open=toggle===input&&toggle.getAttribute('aria-expanded')==='false'
      toggle.setAttribute('aria-expanded',String(open))
      toggle.nextElementSibling.hidden=!open
    }
    return
  }
  const mission=shop.hasAttribute('data-mission'),cyber=shop.dataset.cyber==='true'
  const filters={mission,backpack:shop.hasAttribute('data-backpack')}
  if(input.hasAttribute('data-red-direct')){
    for(const card of shop.querySelectorAll('.redOutfit'))outfitTotal(card,d)
  }else if(input.hasAttribute('data-red-variant')){
    input.closest('.redOffer').querySelector('.redPrice').innerHTML=offerLine(h,items.get(input.value),filters)
  }else{
    const list=shop.querySelector('.redOffers'),search=shop.querySelector('[data-search=redShop]')
    const browse=input.dataset.action==='redBrowse',reset=input.dataset.action==='redClearFilters'
    if(browse)shop.dataset.dept=input.dataset.value
    if(browse||reset)search.value=''
    if(reset)shop.querySelector('[data-red-source]').value=''
    const category=shop.dataset.dept,query=normalize(search.value)
    const source=shop.querySelector('[data-red-source]').value
    const panel=shop.querySelector('.redGearFilters')
    if(browse||reset||!category&&shop.classList.contains('searching')!==!!query){
      panel.innerHTML=category||query?gearFilters(category,marketRows(cyber,category,'','',mission),filters):''
    }
    filters.incompatible=!!panel.querySelector('[data-red-incompatible]')?.checked
    readGearFilters(panel,filters)
    const all=marketRows(cyber,category,query,source,mission)
    const rows=filterGearRows(h,all,category,filters)
    const selected=new Map()
    if(purchased||!browse&&!reset){
      for(const select of list.querySelectorAll('[data-red-variant]'))selected.set(select.closest('.redOffer').dataset.product,select.value)
    }
    if(purchased&&slotOf(category)&&input.dataset.action==='redRemove'){
      const item=kitItem(input.dataset.value)
      selected.set(item.id,item.key)
    }
    if(purchased)shop.querySelector('.redClinic').innerHTML=shopMap(h,d,cyber,category)
    if(browse){
      for(const tile of shop.querySelectorAll('.redZone'))tile.setAttribute('aria-pressed',tile.dataset.value===category)
      shop.querySelector('.redStore').scrollTop=0
    }
    shop.classList.toggle('searching',!!query)
    shop.querySelector('[data-red-count]').textContent=rows.length
    const crumb=shop.querySelector('.redCrumb')
    crumb.innerHTML=breadcrumb(category,query)
    list.innerHTML=catalog(h,d,rows,category,query,filters,selected)
    restoreOutfits(h,d,shop,input.dataset.action==='redBuyOutfit'?input.dataset.value:'')
    if(!purchased){
      list.scrollTop=0
      if(!input.closest('.redFilterOptions'))shop.querySelector('.redCatalog').scrollTop=0
    }
    if(browse||reset)(crumb.querySelector('button')||shop.querySelector('.redZone')||list.querySelector('button')||search).focus({preventScroll:true})
  }
  if(!purchased)shop.querySelector('.redReceipt [role=status]').textContent=''
}
export function receipt(h,d,target,error,{discarded,outfit,stowed}={}){
  const shop=target.closest('.redShop'),item=kitItem(outfit?outfit[0]:target.dataset.value)
  const mission=shop.hasAttribute('data-mission')
  const status=shop.querySelector('.redReceipt [role=status]')
  status.classList.toggle('redAlert',!!error)
  if(shop.hasAttribute('data-backpack')){
    status.textContent=error||(target.dataset.action==='redPackAdd'?'В рюкзаке · ':'Убрано · ')+nameOf(item)
    if(!error){
      const controls=target.closest('.redStock')
      const n=h.backpack[item.key]||0
      controls.querySelector('[data-backpack-count]').textContent=n
      controls.querySelector('[data-action=redPackRemove]').disabled=!n
      controls.querySelector('[data-action=redPackAdd]').disabled=n>=999
      if(target.disabled)controls.querySelector('button:enabled').focus({preventScroll:true})
    }
    return
  }
  const buy=target.dataset.action==='redBuy'
  status.textContent=error||(outfit?'Куплено · '+item.name+' · '+outfit.length+' шт.':
    (mission?buy?'Выдано · ':'Возвращено · ':discarded?'Списано без возврата eb · ':stowed?'В рюкзаке · ':buy?item.cyber?'Установлено · ':'Куплено · ':'Отменено · ')+nameOf(item))
  if(error)return
  if(item.id==='monoVision'&&['zone:eyeR','zone:eyeL','zone:mono'].includes(shop.dataset.dept)){
    shop.dataset.dept=buy?'zone:mono':'zone:eyeR'
    shop.querySelector('.redGearFilters').innerHTML=gearFilters(shop.dataset.dept,marketRows(true,shop.dataset.dept,'','',mission),{mission})
  }
  shop.querySelector('.redBalance').innerHTML=balance(h,d,mission)
  const before=(outfit?target.closest('.redOutfit'):target).getBoundingClientRect().top
  const list=shop.querySelector('.redOffers')
  refreshShop(h,d,shop,target,true)
  if(outfit){
    const card=list.querySelector(`.redOutfit[data-product="${item.id}"]`)
    if(card){
      list.scrollTop+=card.getBoundingClientRect().top-before
      card.querySelector('[data-action=redOutfitStep]:enabled')?.focus({preventScroll:true})
    }
    return
  }
  const same=[...list.querySelectorAll('button[data-value]')].filter(el=>el.dataset.value===target.dataset.value)
  const focus=same.find(el=>el.dataset.action===target.dataset.action&&!el.disabled)||same.find(el=>!el.disabled)||same[0]||
    list.querySelector(`[data-garment="${item.key}"] [data-value="1"]`)
  if(focus){
    list.scrollTop+=focus.getBoundingClientRect().top-before
    focus.focus({preventScroll:true})
  }
}
const ammunition=({item})=>item.pack&&!item.skill&&(item.caliber||item.id==='c9')
const battleItem=row=>row.item.skill||row.item.zone||ammunition(row)
function inventoryRow(key,title,description,controls='',reserve){
  const amount=reserve===undefined?'':`<b aria-label="Запас · ${reserve}">${reserve}</b>`
  return `<div class="redItem redInventoryRow">
    <details data-red-inventory="${esc(key)}"><summary><strong>${esc(title)}</strong>${amount}${icon('chevron-down',16)}</summary>${description}</details>
    ${controls}</div>`
}
function wardrobe(h,d,rows){
  const styles=new Map()
  for(const row of rows){
    if(row.item.section!=='clothes')continue
    if(!styles.has(row.item.id))styles.set(row.item.id,[])
    styles.get(row.item.id).push(row)
  }
  return [...styles.values()].map(group=>{
    const {item}=group[0]
    const contents=group.map(({item,n})=>{
      const issued=h.creation?.issued[item.key]||0,loan=h.missions.active?.loans[item.key]?.count||0
      const granted=h.granted[item.key]
      return `<small>${esc(item.label)} ×${n}${issued?' · Стартовый комплект · '+issued:''}${loan?' · На время миссии · '+loan:''}${granted?' · Из рюкзака · '+granted:''}</small>`
    }).join('')
    return inventoryRow('clothes:'+item.id,'Одежда · '+item.name+' ×'+group.reduce((sum,row)=>sum+row.n,0),
      contents+`<small>${esc(itemDescription(item))}</small>`+sourceLine(item)+blackControls(h,d,item))
  }).join('')
}
function kitRow(h,{item,n,included,refitted},issued,loan,description){
  const granted=h.granted[item.key]||0,paid=n-included-refitted-issued-loan-granted
  const origin=(label,count)=>count>0?label+(count<n?' ×'+count:''):''
  const facts=[
    origin('Стартовый комплект',issued),origin('На время миссии',loan),
    origin('В комплекте ПКТ',included),origin('Перенесено',refitted),origin('Из рюкзака',granted),origin('Куплено',paid),
    paid&&item.style&&!h.creation&&'Стиль',
    item.dice&&`<b>${item.dice}к6</b>`,item.rof&&`<b>СКОР ${item.rof}</b>`,
    item.pack&&`<b>Запас ${stock(h,item.key).reserve}</b>`,
    item.sp&&`<b>ОС ${item.sp}</b>`,item.hp&&`<b>${item.hp} ПЗ</b>`,
    item.cyber&&!h.fbc&&`<b>ПЧ ${item.id==='neuroport'&&h.edge.freePort?0:item.loss*n}</b>`
  ].filter(Boolean).join(' · ')
  let controls=''
  if(loan)controls=button('redShop','Выдача','backpack','small',item.cyber?'loanCyber':'loanGear')
  else if(n>included){
    const cost=writeOff(h,item)?'Без возврата eb':grantedOnly(h,item.key)?'В рюкзак':returnsToStorage(h,item.key)?'Снять':cash(item.price*paid)
    controls=`<div class="row"><small>${cost}</small>${removeButton(h,item)}</div>`
  }
  return `<div class="redItem redKitRow">
    <details data-red-panel="kit-${esc(item.key)}">
      <summary><span><strong>${esc(nameOf(item))} ×${n}</strong><small>${facts}</small></span>${icon('chevron-down',16)}</summary>
      ${description}
    </details>${controls}</div>`
}
function owned(h,d,rows,mode){
  if(!rows.length)return ''
  return `<div class="redOwned">${rows.map(row=>{
    const {item,n,included,refitted}=row
    if(mode==='play'&&item.section==='clothes')return ''
    let controls=''
    const starter=item.id==='neuroport'&&h.edge.freePort
    const issued=starter?1:h.creation?.issued[item.key]||0
    const loan=h.missions.active?.loans[item.key]?.count||0
    if(item.externalFrame&&mode==='play')controls=button('redBlackFrame',h.frameOff?'Включить':'Выключить','check','small',item.key)
    if(item.plates&&mode==='play')controls=button('redFbc',h.platesOff?'Вернуть пластины':'Сбросить пластины','shield','small','plates')
    const weapon=item.skill&&combatWeapon(h,item.key)
    const models=weapon&&item.section==='weapon'?Object.entries(h.guns.names)
      .filter(([slot])=>slot.startsWith(item.key+':')).map(([slot,gun])=>
        `<small>№ ${slot.split(':')[1]} · ${esc(gunTitle(gun))}${item.id==='bow'?' · '+typeName(gun.type):''}</small>`).join(''):''
    if(mode==='play'&&['c9','miniC9'].includes(item.key))
      controls=button('redCharge','Взрывотехника · СЛ17','dices','small',item.key,stock(h,item.key).reserve?'':'disabled')
    if(isGlove(item.id)&&mode==='play'){
      const hand=item.parts[0]
      controls=button('redGlove',h.gloves.includes(hand)?'Снять':'Надеть','hand','small',hand)
    }
    if(mode==='play'&&item.option==='fingerLaser'&&h.gloves.includes(item.hand))controls=laserControl(d)
    const chair=Object.hasOwn(chairs,item.id)
    if(chair&&mode==='play')controls=button('redChair',h.chair===item.id?'Встать':'Сесть','check','small',item.id)
    const details=info(starter?{...item,loss:0}:item,n,false,h)
    const remaining=item.street?doseCount(h.street,h.kit,item.id):0
    const name=item.name+(n>1?' ×'+n:'')
    const description=`${models}${sourceLine(item)}${details?`<small>${details}</small>`:''}
      ${included?`<small>В комплекте ПКТ · ${included}</small>`:''}
      ${issued?`<small>Стартовый комплект · ${issued}</small>`:''}
      ${h.granted[item.key]?`<small>Из рюкзака · ${h.granted[item.key]}</small>`:''}
      ${loan?`<small>На время миссии · ${loan}</small>`:''}
      ${refitted?`<small>Перенесено без оплаты · ${refitted}</small>`:''}
      ${item.plates?`<small>${h.platesOff?'Пластины сняты':'Пластины закреплены · штраф −'+item.plates}</small>`:''}
      ${item.id==='camouflage'?`<small>Для маскировки оставайтесь неподвижны ${n===1?'20 раундов':n===2?'10 раундов':'3 раунда'}.</small>`:''}
      ${item.skill&&!weapon&&mode!=='combat'?'<small>Недоступно · проверьте перчатку, кресло или ACPA.</small>':''}
      ${isGlove(item.id)?`<small>Слоты ${d.gear.used['glove.'+item.parts[0]]||0}/${d.gear.capacity['glove.'+item.parts[0]]} · ${h.gloves.includes(item.parts[0])?'надета':'снята'}</small>`:''}
      ${isGlove(item.id)&&d.gear.capacity['gloveFinger.'+item.parts[0]]?`<small>Киберпальцы · ${d.gear.used['gloveFinger.'+item.parts[0]]||0}/${d.gear.capacity['gloveFinger.'+item.parts[0]]}</small>`:''}
      ${item.deviceSlots?`<small>Занято слотов · ${d.gear.lines.reduce((sum,row)=>sum+(row.item.device===item.key?row.item.slots*row.n:0),0)}/${item.deviceSlots}</small>`:''}
      ${item.id==='bicycle'?`<small>${bicycleSpeed(d.effective.ТЕЛО)}</small>`:''}
      ${chair&&h.chair===item.id?`<small>В кресле · СКО ${d.effective.СКО}</small>`:''}
      ${item.street?`<small>Осталось доз · ${remaining} из ${n}</small>`:''}
      ${mode==='play'&&!item.agentApp&&item.sources?.black?blackControls(h,d,item):''}
      ${item.pack?supplyInfo(h,item,mode):''}${mode==='print'&&item.skill?printMagazine(h,item,n):''}`
    if(mode==='edit')return kitRow(h,row,issued,loan,description)
    if(mode==='combat'){
      const mag=weapon?.caliber?magazine(h,weapon):null
      const gun=mag&&h.guns.names[mag.slot]
      const label=[gun&&gunTitle(gun),!item.key.endsWith('.normal')&&item.label].filter(Boolean).join(' · ')
      return `<div class="redItem" data-red-weapon="${esc(item.key)}">
        <details class="redWeaponInfo"><summary><span><strong>${name}</strong>${label?`<small>${esc(label)}</small>`:''}</span>${weaponStats(weapon,mag)}${icon('chevron-down',16)}</summary>
          ${weapon?weaponControls(h,d,weapon,n,mag):'<small class="redAlert">Оружие недоступно · проверьте перчатку, кресло или ACPA.</small>'}
          ${description}</details>
      </div>`
    }
    if(mode==='play'){
      const title=item.pack?nameOf(item).replace(/^(\S+) боеприпасы · /,'$1 · '):
        item.street?nameOf(item)+' · доз '+remaining:nameOf(item)+(n>1?' ×'+n:'')
      return inventoryRow(item.key,title,description,controls,item.pack?stock(h,item.key).reserve:undefined)
    }
    return `<div class="redItem"><div><strong>${name}</strong>${description}</div>${controls}</div>`
  }).join('')}${mode==='play'?wardrobe(h,d,rows):''}</div>`
}
function combatArmor(h,gear,zoneList){
  const {sp,worn,lines}=gear
  const layers=lines.filter(({item})=>item.zone||item.skin&&(!item.plates||!h.platesOff))
  for(const item of Object.values(worn))if(item.custom)layers.push({item})
  const cards=zoneList.map(id=>{
    const shield=id==='shield'
    const active=layers.filter(({item})=>item===worn[id]||!shield&&item.skin)
    const max=Math.max(0,...active.map(({item})=>item.sp||item.hp||item.skin))
    const names=active.map(({item})=>item.name).join(' · ')
    return `<span title="${esc(names)||'Нет брони'}">${zones[id]} <b>${shield?'ПЗ':'ОС'} ${sp[id]}${sp[id]<max?' из '+max:''}</b></span>`
  }).join('')
  if(!layers.length)return `<div class="redProtection redArmorCards">${cards}</div>`
  return `<details class="redDefense">
    <summary class="redProtection redArmorCards">${cards}${icon('chevron-down',16)}</summary>
    ${layers.map(({item})=>{
      const issued=h.creation?.issued[item.key]?' · стартовый комплект':h.missions.active?.loans[item.key]?' · на время миссии':''
      const description=itemDescription(item)
      return `<p><b>${esc(nameOf(item))}${issued}</b>${description?' · '+esc(description):''}${sourceLine(item)}</p>`
    }).join('')}
  </details>`
}
function protection(h,d,play,map=''){
  const {sp,armorPenalty,durability}=d.gear
  const dead=isRedDead(h)
  const parts={...zones,skinHead:'Имплант · голова',skinBody:'Имплант · тело',plateHead:'Пластины · голова',plateBody:'Пластины · тело'}
  const zoneList=Object.keys(zones).filter(id=>id!=='shield'||durability.shield)
  const restoreWeave=h.kit.fleshweave&&!h.kit.subdermal&&!h.kit.heavySkin&&(h.wear.skinHead||h.wear.skinBody)
  const repair=Object.keys(parts).filter(id=>h.wear[id]&&!d.gear.worn[id]?.unrepairable&&!(restoreWeave&&id.startsWith('skin'))).map(id=>
    button('redRepair',parts[id]+' +1 ('+(durability[id]-h.wear[id])+'/'+durability[id]+')','plus','small',id)).join('')+
    (restoreWeave?button('redRepair','FleshWeave · 10 минут отдыха','heart-pulse','small','fleshweave'):'')+
    (d.gear.worn.body?.zone==='both'&&(h.wear.head||h.wear.body)?'<small>Ремонт костюма восстанавливает обе зоны сразу.</small>':'')
  const armor=play?combatArmor(h,d.gear,zoneList):map||`<div class="redProtection">${zoneList.map(id=>`<span>${icon(id==='head'?'scan-face':'shield',16)}
    ${zones[id]} <b>${id==='shield'?'ПЗ':'ОС'} ${sp[id]}</b></span>`).join('')}</div>`
  return `${armor}
    ${play?blackArmorControls(h,d):''}
    ${armorPenalty?`<small class="redAlert">Штраф брони ${armorCost(armorPenalty,d.gear.refPenalty)} учтён</small>`:''}
    ${activeAcpa(h)?'<small>Внешний удар получает ACPA. Для боевых искусств используйте обычный урон. Прямой урон идёт пилоту.</small>':''}
    ${play?`<details class="redHitPanel"><summary>${repair?'Урон, лечение и ремонт':'Урон и лечение'} ${icon('chevron-down',16)}</summary>
      <form id="redHit"><label class="select"><select name="zone" aria-label="Зона попадания">${zoneList.map(id=>
      `<option value="${id}" ${id==='shield'&&!sp.shield?'disabled':''}>${zones[id]}</option>`).join('')}</select>${icon('chevron-down',15)}</label>
      <label class="select"><select name="kind" aria-label="Тип урона"><option value="normal">Обычный</option><option value="melee">Половина ОС</option>
      <option value="piercing">Бронебойный</option><option value="direct">Прямой по ПЗ</option></select>${icon('chevron-down',15)}</label>
      <div class="hpChange">
        <input type="number" name="amount" inputmode="numeric" min="1" max="999" required placeholder="Сумма" aria-label="Количество урона или лечения"${dead?' disabled':''}>
        <button type="submit" class="harm"${dead?' disabled':''}>${icon('minus',16)}Урон</button>
        ${button('redHealHit','Лечение','plus','heal','',!h.damage||dead?'disabled':'')}
      </div>
      ${d.training.active.deflection?`<label class="redDeflect"><input type="checkbox" name="deflect"> Первый урон за раунд · −${d.training.active.deflection} ПЗ урона</label>`:''}</form>
      ${repair?`<div class="row wrapRow redRepairs">${repair}</div>`:''}</details>`:''}`
}
export function combatLoadout(h,d,actions=''){
  const weapons=d.gear.lines.filter(({item})=>item.skill)
  const supplies=d.gear.lines.filter(ammunition)
  const custom=customCombat(h,d)
  return protection(h,d,true)+actions+
    (weapons.length||custom.weapons?'<div class="redWeaponList"><div class="redWeaponHead"><h4>Оружие</h4><span>Урон</span><span>Заряд</span><span>СКОР</span></div>'+owned(h,d,weapons,'combat')+custom.weapons+'</div>':'')+
    (supplies.length||custom.ammo?'<div class="redSupplyHead"><h4>Боеприпасы и заряды</h4><span>Запас</span></div>'+owned(h,d,supplies,'play')+custom.ammo:'')+custom.notes
}
function backpackList(h,cyber,print=false){
  const keys=Object.keys(print?h.backpack:{...h.granted,...h.backpack})
    .filter(key=>items.get(key).cyber===cyber)
  if(!keys.length)return ''
  if(print)return '<h4>В рюкзаке</h4>'+keys.map(key=>`<p>${esc(nameOf(items.get(key)))} ×${h.backpack[key]}</p>`).join('')
  return `<section class="redPack" tabindex="-1"><h4>${icon('backpack',18)} Находки и награды</h4>${keys.map(key=>{
    const item=items.get(key),stored=h.backpack[key]||0,active=h.granted[key]||0
    const reason=stored&&cyber?implantProblem(h,item):''
    const equip=cyber?'Установить':item.zone||item.section==='clothes'?'Надеть':'Экипировать'
    const status=[stored&&'В рюкзаке · '+stored,active&&(cyber?'Установлено · ':'В снаряжении · ')+active].filter(Boolean).join('  /  ')
    return `<div class="redPackRow" data-pack-key="${esc(key)}">
      <details data-red-inventory="pack:${esc(key)}">
        <summary><span>${esc(nameOf(item))}<small>${status}</small></span>${icon('chevron-down',16)}</summary>
        ${shopStats(h,item)}<small>${esc(itemDescription(item))}</small>${sourceLine(item)}
      </details>
      <div class="row wrapRow">
        ${stored?button('redEquip',equip,cyber?'component':'check','small',key,reason?'disabled':''):''}
        ${active?(writeOff(h,item)&&grantedOnly(h,key)?removeButton(h,item):button('redUnequip','В рюкзак','backpack','small',key)):''}
        ${stored?ib('redPackRemove','minus','Убрать из рюкзака · '+nameOf(item),key):''}
      </div>
      ${reason?`<small class="redPackReason">${esc(reason)}</small>`:''}
    </div>`
  }).join('')}</section>`
}
export function loadout(h,d,cyber,mode,correction=''){
  const rows=d.gear.lines.filter(({item,n,included})=>item.cyber===cyber&&(!cyber||n>included||item.skill||item.plates||item.id==='camouflage'))
  const pack=mode==='edit'?'':backpackList(h,cyber,mode==='print')
  const fleet=cyber?'':mode==='play'?button('jump','Гараж','car','small','garage'):privateFleetView(h,d,mode)
  const custom=cyber?'':customInventory(h,mode)
  if(!cyber&&mode==='play'){
    const other=rows.filter(row=>!battleItem(row)||row.item.externalFrame||isGlove(row.item.id))
    const link=other.length<rows.length||h.custom?.some(item=>item.ready||customSlot(item)==='ammo')?button('jump','Оружие и броня','swords','small','combat'):''
    return gearMap(h,d.gear)+link+custom+fleet+pack+owned(h,d,other,mode)
  }
  const intro=mode==='edit'?`<div class="redBalance">${balance(h,d)}</div>${cyber?'':correction}
    ${button('redShop',cyber?'Установить импланты':'Открыть Ночной рынок',cyber?'component':'hand-coins','primary wide',cyber?'cyber':'gear')}
    <p class="redHint">${h.creation?'Стартовый комплект выдан бесплатно. При списании деньги не возвращаются. Все новые покупки оплачиваются из кошелька.':cyber?'При создании ПЧ фиксирована. Сопряжённые опции оплачиваются сразу за пару.':'Из 800 eb на стиль сначала оплачиваются одежда и стилевые импланты. Остальное списывается из кошелька. Броня надевается сразу.'}</p>`:''
  const details=cyber?`<p>ПЧ от имплантов <b>${d.gear.loss-h.therapy.restored}</b> · предел после терапии <b>${h.stats.ЭМП*10-d.gear.limitLoss}</b></p>${mode==='edit'?correction:''}
    ${mode!=='print'&&Object.keys(d.gear.slotBases).length?'<p class="redHint">Чтобы отметить +1 слот от Техника, выберите на схеме установленную основу.</p>':''}
    ${mode==='print'?'':cyberMap(d.gear,'',mode==='play'?'redZoneInfo':'redShop')}`:protection(h,d,false,mode==='edit'?gearMap(h,d.gear):'')
  const list=cyber&&mode==='play'?rows.filter(({item})=>item.plates):rows
  return intro+details+custom+fleet+pack+(cyber&&mode!=='print'?chromeUpgrades(h):'')+(cyber?fbcView(h,d,mode):'')+owned(h,d,list,mode)
}
export function installedZone(h,d,v){
  const part=partOf(v)
  const rows=d.gear.lines.filter(({item})=>forZone(item,part))
  let actions=''
  if(part==='chip'&&h.kit.memoryBooster)
    actions+=button('redBlackCyber','Запомнить · Концентрация +2','dices','wide','memory')
  if(part==='chip'&&h.kit.budgetSocket&&d.gear.used.chip)
    actions+=button('redBlackCyber','Вылет щепки при уроне в голову · 1к10','dices','wide','eject')
  if(rows.some(({item})=>item.id==='fingerLaser'))actions+=laserControl(d)
  return zoneSummary(d.gear,part)+owned(h,d,rows,'zone')+actions+button('redShop','Установить импланты','plus','primary wide',v)
}
function laserControl(d){
  const count=d.gear.count.fingerLaser||0
  return count<4?`<small>Для ослепления нужны 4 указки · доступно ${count}</small>`:
    button('redBlackCyber','Ослепить · указок '+count,'target','small','laser')
}
export function blackCyberAction(h,d,key,{askDice,rollRedCheck,show}){
  if(key==='memory'&&h.kit.memoryBooster)
    return rollRedCheck({title:'Запоминание · Концентрация +2',base:d.bases.Концентрация+2})
  if(key==='laser'&&d.gear.count.fingerLaser>=4){
    const duration=d.gear.count.fingerLaser>=8?'до лечения':'на одну минуту'
    return show('Лазерные указки · '+d.gear.count.fingerLaser,
      '<p>Потратьте действие. Выберите цель в пределах 25 м. Бросок атаки не нужен.</p>'+
      '<p>Цель проверяет Сопротивление пыткам/наркотикам против СЛ13. При провале она получает травму «Повреждение глаза» '+duration+'.</p>')
  }
  if(key==='eject'&&h.kit.budgetSocket&&d.gear.used.chip)
    return askDice('Вылет щепки',[{count:1,sides:10}],roll=>{
      const face=roll(10)
      const result=face===1?'Щепка уничтожена.':'Щепка цела. Ищите её на расстоянии до 30 м позади себя.'
      show('Вылет щепки','<p>1к10 · '+face+'</p><p>'+result+' Измените комплект вручную.</p>')
    })
}
