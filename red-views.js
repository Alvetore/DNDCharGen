import {roles,roleLabel,stats,notes,ranges,isRedDead} from './red.js'
import {recoverable} from './red-therapy.js'
import {legacyMartial,martialForms,martialSkills,dlcGroup,skillTypes,skillLabel,extraSkill,nameSkill,removeSkillName} from './red-skills.js'
import {prepareRedGuide} from './red-guide.js'
import {therapyView} from './red-therapy-views.js'
import {housingView} from './red-housing-views.js'
import {gunView} from './red-gun-views.js'
import {hqView} from './red-hq-views.js'
import {chaseView} from './red-chase-views.js'
import {upkeepView} from './red-upkeep-views.js'
import {elfView} from './red-elf-views.js'
import {martialView} from './red-martial-views.js'
import {icon,button,ib,esc,nameOf,portrait,textField,stepNav as nav,hpChange,guideCovers,searchBar,contains} from './views.js'
import {balance,loadout,combatLoadout} from './red-gear-views.js'
import {lifeEditor,lifeSheet} from './red-lifepath-views.js'
import {ability,initiativeTools} from './red-ability-views.js'
import {homeLanguage} from './red-lifepath.js'
import {traumaView} from './red-trauma-views.js'
import {tarotView} from './red-tarot-views.js'
import {petView} from './red-pet-views.js'
import {agentView} from './red-agent-views.js'
import {checkFormula} from './red-check.js'
import {methods,templateChanges} from './red-templates.js'
import {activeAcpa} from './red-acpa.js'
import {acpaView} from './red-acpa-views.js'
import {missionView} from './red-mission-views.js'
import {reputationView} from './red-reputation-views.js'
import {shotResult} from './red-ammo-views.js'
import {streetView} from './red-street-views.js'
import {advancementView} from './red-advancement-views.js'

const labels=['Роль','Характеристики','Навыки','Снаряжение','Киберимпланты','Становление']
const symbols=['scan-face','chart-no-axes-column','list-checks','backpack','component','book-user']
const sections={
  top:['Обзор','contact'],combat:['Бой','swords'],skills:['Навыки','dices'],role:['Роль','scan-face'],
  trauma:['Травмы','heart-pulse'],gear:['Снаряжение','backpack'],implants:['Киберимпланты','component'],story:['Становление','book-user']
}
const sheetLinks=()=>Object.entries(sections).map(([key,[label,symbol]])=>button('jump',label,symbol,'plain',key)).join('')+
  button('redNotes','Заметки','notebook-pen','plain','','aria-haspopup="dialog"')
export const shortcuts={
  deck:['.redNet','Кибердека','binary'],projects:['.redWorkshop','Проекты Техника','hammer'],
  medicine:['.redPharmacy','Запас препаратов','heart-plus'],martial:['.redMartial','Рукопашный бой','biceps-flexed'],
  acpa:['.redAcpa','Силовая броня','shield']
}
export function sectionMenu(editor){
  const tools=Object.entries(shortcuts).filter(([, [selector]])=>editor.querySelector(selector))
  return `<div class="redSectionMenu">${sheetLinks()}</div>
    <h3>Быстрый доступ</h3><div class="redSectionMenu">
    ${tools.map(([key,[,label,symbol]])=>button('redShortcut',label,symbol,'plain',key)).join('')}
    ${button('reference','Справочник','book-open','plain')}</div>`
}
const fields=[['weapons','armor','gear'],['implants','injuries'],['roots','story','path','notes']]
export function emptySystem(){
  return `<div class="redCover">
    <div class="redTag">Найт-Сити &nbsp; // &nbsp; 2045</div>
    <h1>Cyberpunk <em>RED</em></h1>
    <p>Выбери роль и создай своего персонажа<br> или загрузи готовый лист.</p>
    <div class="row wrapRow">${button('createRed','Идеал · с нуля','plus','primary')}${button('redTemplate','Герой по шаблону','dices')}${button('import','Импорт JSON','upload')}</div>
    </div><div class="redIndex"><div class="between"><h2>Справочник</h2>${button('reference','Поиск','search','plain')}</div>
    ${guideCovers(prepareRedGuide())}</div>`
}
export const introActions=playing=>(playing?button('print','Печать / PDF','printer','glass'):button('import','Импорт JSON','upload','glass'))+button('export','Экспорт','download','glass')
export const stepNav=active=>nav(active,{...labels,8:'Лист персонажа'},{...symbols,8:'file-text'})
export function sheetNav(h,d){
  const dead=isRedDead(h)
  return `<div class="quickHp">
    ${ib('redQuickHp','minus','Потерять 1 ПЗ','-1',dead||!d.current?'disabled':'')}
    ${button('jump',d.current+'/'+d.hp,'heart','plain','top','title="Пункты здоровья · урон и лечение" aria-description="Пункты здоровья, перейти к урону и лечению"')}
    ${ib('redQuickHp','plus','Восстановить 1 ПЗ','+1',dead||!h.damage?'disabled':'')}
    ${button('redSpendLuck',luckLabel(d),'clover','plain redQuickLuck','','title="Потратить 1 очко удачи" aria-description="Потратить 1 очко удачи" '+(d.luck?'':'disabled'))}
  </div><div id="jumpLinks">${sheetLinks()}</div>
    ${button('redSections','Все разделы','menu','plain','','aria-haspopup="dialog"')}`
}
const luckLabel=d=>'УДЧ '+d.luck+' −1'
const number=(h,key,label,range=ranges[key],group='')=>`<input type="number" inputmode="numeric" min="${range[0]}" max="${range[1]}" aria-label="${esc(label)}" data-red-number="${key}" data-group="${group}" value="${group?h[group][key]:h[key]}">`
const field=(h,key,label,range)=>`<label class="field"><span>${label}</span>${number(h,key,label,range)}</label>`
const points=(title,used,max)=>`<div class="redPoints ${used>max?'over':''}"><div class="between">${title}<b>${used} / ${max}</b></div><progress aria-label="${title}" value="${used}" max="${max}"></progress></div>`
function budget(h,d,step){
  const changes=h.creation&&templateChanges(h,d)
  const scores=changes?`<small>ХАР · ${h.creation.rolls.join(' / ')} на к10${changes.stats?' · изменены вручную':''}</small>`:points('Характеристики',d.statPoints,62)
  return (step===2?'':scores)+(step===1?'':points('Навыки',d.skillPoints,86))+
    (changes?.skills?'<small>Стартовые уровни отличаются от условий шаблона.</small>':
      Object.values(d.starting).some(v=>v>6)?'<small>Есть навыки выше стартового предела 6.</small>':'')
}
const fact=(label,value)=>`<div><small>${label}</small><strong>${value}</strong></div>`
export function humanityDialog(h,d){
  const available=recoverable(h,d.gear),temporary=d.street.loss-h.street.loss
  return `<div class="redHumanity">
    <div class="between"><strong>${d.humanity} / ${h.stats.ЭМП*10} ЧЕЛ</strong><span>ЭМП ${d.effective.ЭМП}</span></div>
    <p>Можно вернуть ${available} ЧЕЛ.${d.gear.limitLoss?' Импланты снижают предел на '+d.gear.limitLoss+'.':''}${temporary?' Временная потеря ЧЕЛ · '+temporary+'. До конца действия препарата вернуть её нельзя.':''}</p>
    <label class="field" for="redHumanityAmount">Сколько ЧЕЛ изменить</label>
    <div class="hpChange">
      <input id="redHumanityAmount" inputmode="numeric" autocomplete="off" value="1" required>
      ${button('redChangeHumanity','Снизить','minus','harm','loss',h.loss===ranges.loss[1]?'disabled':'')}
      ${button('redChangeHumanity','Повысить','plus','heal','gain',available?'':'disabled')}
    </div>
    <small>Ручная запись не расходует деньги. Для курса терапии откройте «Киберимпланты».</small>
  </div>`
}
function vitals(h,d,play=false){
  const humanity=d.humanity+' / '+h.stats.ЭМП*10,luck=d.luck+' / '+d.effective.УДЧ
  return `<div class="redVitals">
    ${fact('Пункты здоровья',d.current+' / '+d.hp)}
    ${play?`<button class="plain redVital" data-action="redHumanity" aria-haspopup="dialog" title="Изменить человечность">
      <small>Человечность</small><strong>${humanity}</strong><span aria-hidden="true">±</span>
    </button>`:fact('Человечность',humanity)}
    ${fact('Тяжёлое ранение','&lt; '+d.threshold)}${fact('Спасбросок от смерти',d.gear.body+(d.trauma.death?' − '+d.trauma.death:''))}
    ${play?`<button class="plain redVital" data-action="redSpendLuck" title="Потратить 1 очко удачи" ${d.luck?'':'disabled'}>
      <small>Удача</small><strong>${luck}</strong><span>−1</span>
    </button>`:fact('Удача',luck)}
    ${fact('Эмпатия',d.effective.ЭМП)}
  </div>${h.trauma.failed?'<p class="redAlert">Спасбросок провален · персонаж погиб</p>':
    d.woundPenalty?`<p class="redAlert">${d.street.mortal&&d.current?'Смертный · эффект смертельного ранения':(d.current?'Тяжёлое':'Смертельное')+' ранение'} · −${d.woundPenalty} ко всем действиям</p>`:d.current<d.threshold?`<p>${d.current?'Тяжёлое':'Смертельное'} ранение · ${h.fbc?'ПКТ без штрафов':d.street.pain?(h.street.doses.blackLace?'Чёрное кружево':'Белое кружево'):h.workshop.stim?'Стим':'подавитель боли'}</p>`:''}
    ${h.fbc?.missed?`<p class="redAlert">${h.fbc.missed===2?'Биосистема разрушена · персонаж погиб':'Нужен раствор для мозга · −2 ко всем действиям'}</p>`:''}
    ${d.trauma.penalty?`<p class="redAlert">Травмы · −${d.trauma.penalty} ко всем действиям</p>`:''}
    ${d.sleep?`<p class="redAlert">Недосып и измотанность · −${d.sleep} ко всем действиям</p>`:''}
    ${d.fatigue?`<p class="redAlert">Усталость пилота · −${d.fatigue} ко всем проверкам</p>`:''}
    ${d.street.fear?'<p class="redAlert">Страх · общий штраф не меньше −2</p>':''}
    ${!activeAcpa(h)&&d.gear.count.reflexCoProcessor&&d.trauma.evade?'<small>Со-процессор рефлексов · Уклонение от пуль при любом РЕФ.</small>':''}
    ${d.humanity<0?'<p class="redAlert">Киберпсихоз</p>':''}`
}
const identity=h=>`<div class="redID"><div class="portrait">${portrait(h)}</div><div>
  <h2>${esc(nameOf(h))}</h2><b>${roleLabel(h)}</b><small>${roles[h.role][1]}${h.creation?' · '+methods[h.creation.method]:''}</small>
  </div></div>`
export function summary(h,d){
  return `<div class="redSide"><div class="redTag">Досье</div>${identity(h)}${vitals(h,d)}
    <div class="redBudget">${budget(h,d)}</div>
    ${button('step','Открыть лист','file-text','wide',8)}</div>`
}
function roleEditor(h,d){
  const multi=Object.keys(h.previousRoles).length>0
  return `<div class="redTemplateBar"><small>Метод · ${h.creation?methods[h.creation.method]:'Идеал'}</small>
      ${button('redTemplate','Герой по шаблону','dices','small')}</div>
    <div class="redName">${textField(h,'name','Прозвище','Без имени')}
    ${button('portrait',h.portrait?'Заменить фото':'Портрет','image-plus')}${h.portrait?ib('resetPortrait','trash-2','Удалить фото'):''}</div>
    ${multi||h.creation?`<h3>${roleLabel(h)}</h3>
      ${h.creation?`<p class="redHint">Стартовый комплект · ${roles[h.creation.role][0]}. Для другой стартовой роли создайте нового героя по шаблону.</p>`:''}
      <p class="redHint">Роли и ранги меняются на листе в разделе «Обзор → Развитие».</p>`:`
    <div class="between"><h3>Роль</h3><label class="row">Ранг ${number(h,'rank','Ранг ролевого навыка')}</label></div>
    <div class="redRoles">${Object.entries(roles).map(([id,[role,ability,symbol]])=>
      `<button data-action="redRole" data-value="${id}" aria-pressed="${h.role===id}">
      ${icon(symbol,22)}<span>${role}<small>${ability}</small></span>${h.role===id?icon('check'):''}</button>`).join('')}</div>`}
    <p class="redHint">${roles[h.role][3]}</p><div id="redRoleEditor">${ability(h,d,'edit')}</div>`
}
function statList(h,d,edit){
  return `<div class="redStats ${edit?'redEdit':''}">${Object.entries(stats).map(([key,title])=>edit?
    `<label><b>${key}</b><small>${title}</small>${number(h,key,title,[2,8],'stats')}</label>`:
    fact(key,d.effective[key])).join('')}</div>`
}
export const skillTitle=(h,key)=>skillLabel(h,key,homeLanguage(h.life))
function skillFilters(){
  return `<div class="redSkillFilters">
    ${searchBar('Навык или специализация',[],'','','redSkills')}
    <div role="group" aria-label="Показать навыки">
      <button data-skill-mode="all" aria-pressed="true">Все</button>
      <button data-skill-mode="trained" aria-pressed="false">Изученные</button>
      <button data-skill-mode="saved" aria-pressed="false">${icon('bookmark',15)}Избранные</button>
    </div>
    <small role="status"></small>
  </div>`
}
// Запрос живёт до выхода из листа. Закладки принадлежат конкретному герою на этом устройстве.
let skillView
export function initSkillList(editor,key,keepView){
  const panel=editor.querySelector('[data-part=skills]')
  const search=panel.querySelector('[data-search=redSkills]')
  const modes=panel.querySelectorAll('[data-skill-mode]')
  const status=panel.querySelector('.redSkillFilters [role=status]')
  const groups=panel.querySelectorAll('.redSkills section')
  if(!keepView||skillView?.key!==key){
    skillView={key,query:'',mode:'all',saved:new Set()}
    try{
      const saved=JSON.parse(localStorage.getItem(key))
      if(Array.isArray(saved))skillView.saved=new Set(saved)
    }catch{}
  }
  const state=skillView
  const rows=[...panel.querySelectorAll('.redSkill')].map(row=>({
    row,pin:row.querySelector('[data-skill-pin]'),label:row.querySelector('span').textContent
  }))
  const save=()=>{
    try{
      if(state.saved.size)localStorage.setItem(key,JSON.stringify([...state.saved]))
      else localStorage.removeItem(key)
    }catch{status.textContent='Не удалось сохранить избранные навыки на устройстве.'}
  }
  // После удаления специализации её ключ может получить другая специализация.
  const pinned=state.saved.size
  if(pinned){
    const keys=new Set(rows.map(({pin})=>pin.dataset.skillPin))
    for(const name of state.saved)if(!keys.has(name))state.saved.delete(name)
    if(state.saved.size!==pinned)save()
  }
  function filter(){
    state.query=search.value
    const terms=state.query.trim().split(/\s+/)
    let count=0
    for(const mode of modes)mode.setAttribute('aria-pressed',mode.dataset.skillMode===state.mode)
    for(const {row,pin,label} of rows){
      const saved=state.saved.has(pin.dataset.skillPin)
      pin.setAttribute('aria-pressed',saved)
      pin.title=saved?'Убрать из избранного':'Добавить в избранное'
      row.hidden=state.mode==='saved'&&!saved||state.mode==='trained'&&!row.hasAttribute('data-trained')||
        !terms.every(term=>contains(label,term))
      if(!row.hidden)count++
    }
    for(const group of groups)group.hidden=!group.querySelector('.redSkill:not([hidden])')
    status.textContent=count?(state.query.trim()?'Найдено · '+count:''):
      state.mode==='saved'&&!state.saved.size?'Нажмите на закладку слева от навыка, чтобы добавить его в избранное.':'Нет подходящих навыков.'
  }
  search.value=state.query
  search.oninput=filter
  panel.onclick=e=>{
    const button=e.target.closest('[data-skill-mode],[data-skill-pin]')
    if(!button)return
    const {skillMode,skillPin}=button.dataset
    if(skillMode)state.mode=skillMode
    else if(!state.saved.delete(skillPin))state.saved.add(skillPin)
    filter()
    if(skillPin){
      save()
      if(state.mode==='saved')panel.querySelector('[data-skill-mode=saved]').focus({preventScroll:true})
    }
  }
  filter()
}
function skillNames(h,edit){
  return `<details class="redFocus"><summary>Специализации навыков ${icon('chevron-down',16)}</summary>
    <small>Первое название уточняет уже записанную науку, инструмент или домашний район. Дополнительные навыки начинают с нуля. ${edit?'Уровень укажите в списке навыков.':'Повысить уровень можно в «Обзоре» через «Развитие».'}</small>
    <div class="redFocusRow">
      <label class="select"><select data-focus-type aria-label="Вид навыка">
        ${Object.entries(skillTypes).map(([id,t])=>`<option value="${id}">${t.title}</option>`).join('')}
      </select>${icon('chevron-down',16)}</label>
      <input maxlength="60" data-focus-name="add" placeholder="Например, биология" aria-label="Название специализации">
      ${button('redFocus','Добавить','plus','small','add')}
    </div>
    ${Object.entries(h.skillNames).map(([key,name])=>`<div class="redFocusRow">
      <label class="field"><span>${esc(skillTitle(h,key))}</span>
        <input data-focus-name="${esc(key)}" maxlength="60" value="${esc(name)}"></label>
      ${ib('redFocus','check','Сохранить название',key)}
      ${ib('redFocusRemove','minus',extraSkill(key)?'Удалить специализацию':'Вернуть общее название',key)}
    </div>`).join('')}
    <small role="alert" class="redAlert"></small></details>`
}
export function changeSkillName(h,target,tools){
  const panel=target.closest('.redFocus'),type=panel.querySelector('[data-focus-type]').value
  const {value,action}=target.dataset
  const input=target.closest('.redFocusRow').querySelector('[data-focus-name]')
  const error=action==='redFocusRemove'?removeSkillName(h,value):
    nameSkill(h,value==='add'?type:value,input.value,homeLanguage(h.life))
  if(error){
    panel.querySelector('[role=alert]').textContent=error
    input.focus({preventScroll:true})
    return
  }
  if(value==='add')input.value=''
  tools.done()
  const next=document.querySelector('#editor .redFocus')
  next.open=true
  next.querySelector('[data-focus-type]').value=type
  if(value==='add')next.querySelector('[data-focus-name]').focus({preventScroll:true})
}
function skillList(h,d,edit,print=false){
  const play=!edit&&!print
  const language=homeLanguage(h.life)
  const legacy=d.levels[legacyMartial]
  const transfer=legacy?`<div class="redForm">
    <p>Боевые искусства · уровень ${h.skills[legacyMartial]}${d.gear.chips[legacyMartial]?' · щепка 3':''}. Форма не указана.</p>
    ${print?'':`<div class="redAdvanceRow">
      <label class="field"><span>Перенести навык, щепку и покупки</span><span class="select"><select>
        ${martialForms.map((form,i)=>`<option value="${martialSkills[i]}">${form}</option>`).join('')}
      </select>${icon('chevron-down',16)}</span></label>
      ${button('redForm','Перенести','check','small')}
    </div>`}</div>`:''
  const row=([name,key,min=0,cost])=>{
    const label=skillLabel(h,name,language)
    const blocked=name==='Уклонение'&&!d.trauma.evade||martialSkills.includes(name)&&!d.levels[name]
    return `<div class="redSkill"${play&&d.levels[name]?' data-trained':''}>
      ${play?`<button class="plain" data-skill-pin="${esc(name)}" aria-pressed="false" aria-label="В избранном · ${esc(label)}">${icon('bookmark',16)}</button>`:''}
      <span>${esc(label)}${cost?' ×2':''}</span><small>${key}</small>
      ${edit?number(h,name,label,[min,10],'skills'):`<span>${d.levels[name]}</span>`}
      ${!edit&&blocked?'<b title="Навык недоступен">—</b>':edit||print?`<b>${d.bases[name]}</b>`:`<button data-action="redCheck" class="small" data-value="${name}" aria-label="Проверка · ${esc(label)} · ${d.bases[name]}">${icon('dices')}<span>${d.bases[name]}</span></button>`}
    </div>`
  }
  const grouped=Object.entries(d.groups)
  // Раскрываемая группа занимает всю ширину после двух колонок базовых навыков.
  if(edit)grouped.sort(([a],[b])=>Number(a===dlcGroup)-Number(b===dlcGroup))
  return transfer+(play?skillFilters():'')+(print?'':skillNames(h,edit))+`<div class="redSkills${edit?' redSkillEditor':''}">${grouped.map(([group,list])=>{
    if(group===dlcGroup){
      const studied=list.filter(([name])=>d.levels[name])
      if(edit)return `<details class="redStyles" ${studied.length?'open':''}>
        <summary>${group} · Interface ${icon('chevron-down',16)}</summary>
        <small>${list.length} стиля из дополнения. Приёмы и условия есть в справочнике. На листе видны изученные формы и щепки.</small>
        <div class="redStyleRanks">${list.map(row).join('')}</div></details>`
      if(!studied.length)return ''
      list=studied
    }
    return `<section><h4>${group}</h4>${list.map(row).join('')}</section>`
  }).join('')}</div>`
}
export function editor(h,d,{step}){
  if(step===8)return sheet(h,d)
  const next=step===labels.length-1?8:step+1
  let body
  if(step===0)body=roleEditor(h,d)
  else if(step<3)body=`<div id="redBudget">${budget(h,d,step)}</div>`+(step===1?
    (h.creation?'<p>Характеристики уже взяты из таблицы роли. Ручные правки согласуйте с рефери.</p>':'<p>Распредели 62 очка. Каждая характеристика от 2 до 8.</p>')+statList(h,d,true):
    '<p>На старте до 6 уровней в каждом навыке. ×2 означает двойную стоимость. Четыре уровня языка культурных корней бесплатны.</p><small>Навык · ХАР · уровень · основа</small>'+skillList(h,d,true))
  else body=(step===3?gunView(h)+loadout(h,d,false,'edit')+field(h,'money','Остаток денег, eb'):
    step===4?loadout(h,d,true,'edit')+field(h,'loss','Дополнительная потеря человечности'):`<div class="fields">${field(h,'ip','Очки улучшений')}${field(h,'reputation','Репутация')}</div>`)+
    (step===5?housingView(h,d)+lifeEditor(h):'<p class="redHint">Ручные записи не меняют расчёты. Не учитывайте одну покупку или потерю человечности дважды.</p>')+
    fields[step-3].map(key=>textField(h,key,notes[key],'',true)).join('')
  return `<div class="redStep"><span>0${step+1} / 06</span><h2>${step===0?'Создание персонажа':labels[step]}</h2></div>
    ${body}<div class="between bottom">${step?button('step','Назад','arrow-left','',step-1):button('reference','Создание','book-open','plain',1)}
    ${button('step',next===8?'Открыть лист':'Далее · '+labels[next],'arrow-right','primary',next)}</div>`
}
export function refreshLuck(h,d){
  const control=document.querySelector('#redReadouts [data-action=redSpendLuck]')
  control.disabled=!d.luck
  control.querySelector('strong').textContent=d.luck+' / '+d.effective.УДЧ
  const quick=document.querySelector('#steps .redQuickLuck')
  quick.disabled=!d.luck
  quick.querySelector('span').textContent=luckLabel(d)
  quick.setAttribute('aria-label',luckLabel(d))
  document.querySelector('#editor [data-action=redResetLuck]').disabled=!h.spentLuck
  document.getElementById('hpResult').replaceChildren()
}
export function refresh(h,d,input){
  const points=document.getElementById('redBudget')
  if(input.dataset.redNumber==='rank')document.getElementById('redRoleEditor').innerHTML=ability(h,d,'edit')
  if(points)points.innerHTML=budget(h,d,input.dataset.group==='stats'?1:2)
  const funds=document.querySelector('#editor .redBalance')
  if(funds)funds.innerHTML=balance(h,d)
  const wallet=document.querySelector('#editor [data-gun-wallet]')
  if(wallet)wallet.textContent=h.money
  if(input.dataset.group==='skills')input.nextElementSibling.textContent=d.bases[input.dataset.redNumber]
}
function traumaLink(h,d){
  const pending=h.trauma.pending.body+h.trauma.pending.head
  const label=!d.current?'Травмы и спасбросок':'Травмы'
  return button('jump',label+(pending?' · добавить '+pending:''),'heart-pulse','small'+(pending||!d.current?' redUrgent':''),'trauma')
}
function combat(h,d){
  return `<div class="redBattleHeader"><strong>ПЗ ${d.current} / ${d.hp}</strong>
    ${d.penalty?`<b class="redAlert">Штраф к проверкам −${d.penalty}</b>`:''}
    ${traumaLink(h,d)}</div>
    <div class="redQuickActions">${initiativeTools(d)}
    ${d.trauma.evade?button('redCheck','Уклонение · '+d.bases.Уклонение,'shield','small','Уклонение'):''}</div>
    ${combatLoadout(h,d)}`
}
export function sheet(h,d,print=false){
  const part=(key,body)=>`<section class="redPart" data-part="${key}"><h3>${sections[key][0]}</h3>${body}</section>`
  const role=part('role',ability(h,d,print?'print':'play'))
  const notesFor=keys=>keys.filter(key=>!print||h[key]).map(key=>print?`<h4>${notes[key]}</h4><p>${esc(h[key])}</p>`:textField(h,key,notes[key],'',true)).join('')
  const overview=part('top',identity(h)+(print?vitals(h,d):`<div id="redReadouts">${vitals(h,d,true)}
      <div id="hpResult" role="status"></div>
      ${isRedDead(h)?'':hpChange(!h.damage,!d.current,'Прямой урон')+
        button('redArmorHit','Урон с учётом брони','shield','wide redArmorHit')}
      ${!d.current||h.trauma.pending.body||h.trauma.pending.head?traumaLink(h,d):''}
      <div class="redQuickActions">${initiativeTools(d)}
        ${button('redResetLuck','Восстановить удачу','rotate-ccw','small','',h.spentLuck?'':'disabled')}
      </div></div>`)+statList(h,d,false)+
      `<div class="redWallet">${fact('Деньги',h.money+' eb')}${fact('Очки улучшений',h.ip)}${fact('Репутация',h.reputation)}</div>`+
      reputationView(h,d,print)+missionView(h,print)+advancementView(h,d,print))
  const abilities=part('skills',`<p>Навык · ХАР · уровень · основа. ${print?'':'Нажми на основу для проверки. Общие штрафы учитываются при броске.'}</p>`+skillList(h,d,false,print))
  const martial=print?martialView(h,d,true):`<div id="redMartial">${martialView(h,d)}</div>`
  const gear=part('gear',(print?acpaView(h,d,true):'')+loadout(h,d,false,print?'print':'play')+(print?'':gunView(h))+
    upkeepView(h,d,print)+chaseView(h,d,print)+agentView(h,d,print)+elfView(h,d,print)+(print?martial:'')+notesFor(fields[0]))
  const trauma=part('trauma',(print?traumaView(h,d,true):`<div id="redCare">${traumaView(h,d)}</div>`)+tarotView(h,print)+streetView(h,d,print)+notesFor(['injuries']))
  const chrome=part('implants',loadout(h,d,true,print?'print':'play')+therapyView(h,d,print)+notesFor(['implants']))
  const history=part('story',hqView(h,d,print)+housingView(h,d,print)+petView(h,d,print)+lifeSheet(h)+notesFor(fields[2]))
  if(print)return `<div class="redSheet">${overview+abilities+role+gear+trauma+chrome+history}</div>`
  const battle=part('combat',combat(h,d)+martial+acpaView(h,d))
  return `<div class="redSheet">
    <div class="redColumn">${overview+battle+trauma+gear}</div>
    <div class="redColumn">${abilities+role+chrome+history}</div>
  </div>`
}
export function luckChoice(remaining){
  return `<label class="field"><span>Удача перед броском · осталось ${remaining}</span>
    <span class="select"><select data-red-luck aria-label="Потратить удачу">
      <option value="0">Не тратить</option>
      ${Array.from({length:remaining},(_,i)=>`<option value="${i+1}">+${i+1} к проверке · останется ${remaining-i-1}</option>`).join('')}
    </select>${icon('chevron-down',16)}</span></label>`
}
export function result(check,roll,penalty,recovery){
  const {total,face,extra}=roll
  const {name,base,weapon,dc}=check
  const rumor=check.rumor&&[13,15,17,21].filter(dc=>total>dc).length
  return `<div class="diceResult row" role="status"><b>${total}</b><div>${checkFormula(base,penalty,roll)}
    ${extra?`<small>${extra>0?'Критический успех':'Критический провал'}</small>`:''}</div></div>
    ${Number.isInteger(dc)?`<p>${check.shot?.opposed?'Уклонение ':'СЛ'}${dc} · ${total>dc?check.success||'Успех':'Провал'}</p>`:''}
    ${check.rumor?`<p>${['Слухов нет','Туманный слух','Обычный слух','Существенный слух','Детализированный слух'][rumor]}</p>`:''}
    ${face===1&&recovery?'<p>Восстановление после осечки · второй кубик не вычитается.</p>':''}
    ${face===1&&!check.shot?.broken&&(weapon?.key.endsWith('.low')||weapon?.low)?`<p class="redAlert">Оружие заклинило. ${weapon.id==='stolbovoy'?'Следующая попытка снимет клин с шансом выстрела 50%.':'Потрать действие на устранение неисправности.'}</p>`:''}
    ${check.shot?shotResult(check.shot,total):resultActions(name,weapon)}`
}
function resultActions(name,weapon){
  if(!name)return button('close','Готово','check','wide primary')
  return (weapon?.id==='hypoBayonet'?`<p>${weapon.tip}</p>`:weapon?button('redDamage','Урон · '+weapon.dice+'к6','dice-5','wide primary',weapon.key):'')+
    button(weapon?'redAttack':'redCheck','Бросить ещё','dices',weapon?'wide':'wide primary',weapon?.key??name)
}
