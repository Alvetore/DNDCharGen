import {takeHit,zones} from './red-gear.js'
import {activeAcpa,suitInfo} from './red-acpa.js'
import {captureWorkshop,restoreWorkshop} from './red-workshop-views.js'
import {restoreNetItem} from './red-net-views.js'
import {filterGarage} from './red-garage-views.js'
import {changeMartial} from './red-martial-views.js'
import {changeMission} from './red-mission-views.js'

// Захватываем только незавершённый ввод на время перерисовки одного героя.
// Уровни, покупки, заполнение магазина и другие привязанные к модели поля вычисляются заново.
const panelKeys=['data-red-panel','data-red-inventory','data-red-career','data-agent-panel','data-red-hq-panel','data-red-gun-panel',
  'data-red-elf-panel','data-red-chase-panel','data-red-upkeep-panel','data-red-role-panel']
const singlePanels=['.redDefense','.redHitPanel','.redMartial','.redFocus','.redAcpa','.redMission','.redReputation','.redHustle','.redAdvancement']
const gunFields=['band','dodge','support','aim','aim-sp','previous','hot','kyudo','drug'].map(key=>'[data-red-'+key+']')
const selector=(key,value)=>'['+key+'="'+CSS.escape(value)+'"]'
const valueOf=field=>field.type==='checkbox'?field.checked:field.value
function restoreField(field,value){
  if(!field||field.disabled||value===undefined)return
  if(field.type==='checkbox')field.checked=value
  else if(!field.options||[...field.options].some(o=>o.value===value&&!o.disabled))field.value=value
}
export function changeHitZone(form){
  const {kind,zone,deflect}=form.elements
  kind.disabled=zone.value==='shield'
  if(deflect)deflect.disabled=kind.disabled
}
// У этих форм отдельная кнопка записи. Не возвращаем уже отправленные
// значения и флажки подтверждения. Строки с одинаковыми полями разделяем по панели.
const forms=[
  ['.redMission','data-mission-field'],['.redReputation','data-rep'],['.redAdvancement','name'],
  ['.redHq','data-hq'],['.redUpkeep','data-upkeep','data-red-upkeep-panel'],
  ['.redChase','data-chase-field','data-red-chase-panel'],['.redPets','data-pet-field','data-pet']
]
function otherDrafts(editor,source){
  const rows=[]
  for(const [section,attribute,group] of forms){
    if(source?.closest(section))continue
    for(const field of editor.querySelectorAll(section+' ['+attribute+']')){
      if(field.matches('[data-mission-field=confirm],[data-hq=wreck],[data-pet-field][type=checkbox],[data-red-chase=target],[data-red-chase=maneuver]'))continue
      if(!field.options&&valueOf(field)===(field.type==='checkbox'?field.defaultChecked:field.defaultValue)&&!field.hasAttribute('data-mission-field'))continue
      const scope=group&&field.closest('['+group+']')
      const root=scope?selector(group,scope.getAttribute(group)):section
      rows.push([root+' '+selector(attribute,field.getAttribute(attribute)),valueOf(field)])
    }
  }
  return rows
}
// Вкладки используют одни и те же поля. Переключение не должно сбрасывать ввод
// или создавать вторую копию навыков на широком экране.
function skillScroll(sheet){
  return sheet.dataset.tab==='top'?sheet.querySelector('[data-page=skills]').scrollTop:Number(sheet.dataset.skillScroll||0)
}
export function selectRedPage(sheet,links,tab,bag=sheet.dataset.bag,scroll=skillScroll(sheet)){
  sheet.dataset.skillScroll=scroll
  sheet.dataset.tab=tab
  sheet.dataset.bag=bag
  for(const btn of links.querySelectorAll('[data-action=jump]')){
    if(btn.dataset.value===tab)btn.setAttribute('aria-current','page')
    else btn.removeAttribute('aria-current')
  }
  for(const btn of sheet.querySelectorAll('[data-action=redInventory]'))btn.setAttribute('aria-pressed',btn.dataset.value===bag)
  if(tab==='top')sheet.querySelector('[data-page=skills]').scrollTop=scroll
}
export function captureRedView(editor,source){
  const sheet=editor.querySelector('.redSheet')
  const search=editor.querySelector('[data-search=redBuildSkills]')
  const styles=search&&editor.querySelector('.redStyles')
  const panels=panelKeys.flatMap(attr=>Array.from(editor.querySelectorAll('['+attr+'][open]'),el=>selector(attr,el.getAttribute(attr))))
  for(const name of singlePanels)if(editor.querySelector(name+'[open]'))panels.push(name)
  for(const info of editor.querySelectorAll('.redWeaponInfo[open]')){
    panels.push(selector('data-red-weapon',info.closest('[data-red-weapon]').dataset.redWeapon)+' .redWeaponInfo')
  }
  const guns=Array.from(editor.querySelectorAll('.redAmmo[data-gun]'),panel=>{
    const key=selector('data-gun',panel.dataset.gun)
    for(const name of ['.redMagazine','.redFireModes'])if(panel.querySelector(name+'[open]'))panels.push(key+' '+name)
    const fields=[]
    for(const name of gunFields){
      const field=panel.querySelector(name)
      if(field)fields.push([name,valueOf(field)])
    }
    return {key,fields,copy:panel.dataset.copy}
  })
  const hit=editor.querySelector('#redHit')?.elements
  const martial=Array.from(editor.querySelectorAll('.redMartial [data-red-martial],.redMartial input[name]'),field=>[
    field.name?selector('name',field.name):selector('data-red-martial',field.dataset.redMartial),valueOf(field)
  ])
  return {panels,guns,martial,drafts:otherDrafts(editor,source),workshop:captureWorkshop(editor),
    garage:source?.dataset?.action==='redGarage'&&/^(add:|buy:|create|purchase|save:)/.test(source.dataset.value)?null:
      sheet?.querySelector('.redGarageFilters [aria-pressed=true]')?.dataset.value,
    skillEditor:search&&{query:search.value,mode:search.dataset.mode,
      expanded:styles.dataset.beforeSearch===undefined?styles.open:styles.dataset.beforeSearch==='true'},
    focus:editor.querySelector('[data-focus-type]')?.value,
    names:Array.from(editor.querySelectorAll('[data-focus-name]')).filter(el=>el.value!==el.defaultValue)
      .map(el=>[el.dataset.focusName,el.value]),
    item:editor.querySelector('[data-red-deck=item]')?.value,
    options:Array.from(editor.querySelectorAll('[data-red-option]'),valueOf),
    page:sheet&&{tab:sheet.dataset.tab,bag:sheet.dataset.bag,scroll:skillScroll(sheet)},
    hit:hit&&{zone:hit.zone.value,kind:hit.kind.value,amount:hit.amount.value,deflect:hit.deflect?.checked}}
}
export function restoreRedView(editor,state,h,d){
  for(const query of state.panels){
    const panel=editor.querySelector(query)
    if(panel)panel.open=true
  }
  for(const {key,copy,fields} of state.guns){
    const panel=editor.querySelector(key)
    if(!panel||panel.dataset.copy!==copy)continue
    for(const [name,value] of fields)restoreField(panel.querySelector(name),value)
  }
  for(const [query,value] of state.drafts){
    const field=editor.querySelector(query)
    if(!field||valueOf(field)===value)continue
    restoreField(field,value)
    if(field.dataset.missionField==='tier')changeMission(h,field)
  }
  restoreWorkshop(editor,state.workshop)
  restoreField(editor.querySelector('[data-focus-type]'),state.focus)
  for(const [key,value] of state.names)restoreField(editor.querySelector(selector('data-focus-name',key)),value)
  if(state.item)restoreNetItem(editor,state.item)
  if(state.garage&&state.garage!=='filter:all'){
    const button=editor.querySelector('.redGarageFilters '+selector('data-value',state.garage))
    if(button)filterGarage(button)
  }
  editor.querySelectorAll('[data-red-option]').forEach((el,i)=>restoreField(el,state.options[i]))
  const form=editor.querySelector('#redHit')
  if(form&&state.hit){
    for(const [key,value] of Object.entries(state.hit))restoreField(form.elements[key],value)
    changeHitZone(form)
  }
  // Выбор стиля создаёт список приёмов, выбор приёма — его собственные параметры.
  for(const [name,value] of state.martial){
    const field=editor.querySelector('.redMartial '+name)
    if(!field||valueOf(field)===value)continue
    restoreField(field,value)
    if(field.dataset.redMartial&&valueOf(field)===value)changeMartial(h,d,field)
  }
}

// Один удар может износить несколько слоёв, уничтожить одноразовую броню
// или вывести из строя ACPA. Отмена возвращает все последствия этого удара.
export function sheetHit(h,d,zone,amount,kind,deflect){
  const suit=zone!=='shield'&&kind!=='direct'&&activeAcpa(h)
  const {damage,wear,trauma,acpa,kit,granted,creation}=h
  const before=structuredClone({damage,wear,trauma,acpa,kit,granted,creation})
  const result=takeHit(h,zone,amount,kind,deflect?d.training.active.deflection:0)
  if(!result)return
  const undo=()=>Object.assign(h,before)
  function message(next){
    const parts=[]
    if(zone==='shield')parts.push('Щит · ПЗ '+d.gear.sp.shield+' → '+next.gear.sp.shield)
    else if(suit){
      const after=suitInfo(h.acpa.suits[before.acpa.active])
      parts.push('ACPA · ПЗ '+suit.current+' → '+after.current,'ОС '+suit.protection+' → '+after.protection)
      if(result.destroyed)parts.push('Броня уничтожена')
    }else{
      parts.push('ПЗ '+d.current+' → '+next.current)
      if(kind!=='direct')parts.push(zones[zone]+' · ОС '+d.gear.sp[zone]+' → '+next.gear.sp[zone])
      if(h.trauma.pending[zone]>before.trauma.pending[zone])parts.push('Добавьте травму')
      if(zone==='head'&&result.damage&&d.gear.count.budgetSocket&&d.gear.used.chip)
        parts.push('Щепки в бюджетных разъёмах вылетают на расстояние до 30 м. Бросьте по 1к10 в разделе «Щепки». На 1 щепка уничтожена.')
    }
    if(result.absorbed&&zone!=='shield')parts.push('Поглощено '+result.absorbed)
    if(result.deflected)parts.push('Отражено '+result.deflected)
    return parts.join(' · ')
  }
  return {message,undo}
}
