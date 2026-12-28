import {roles,roleLabel,stats,statRange,notes,ranges,isRedDead} from './red.js'
import {recoverable} from './red-therapy.js'
import {legacyMartial,martialForms,martialSkills,dlcGroup,skillTypes,skillType,skillLabel,extraSkill,nextSkillKey,nameSkill,removeSkillName} from './red-skills.js'
import {prepareRedGuide} from './red-guide.js'
import {therapyView} from './red-therapy-views.js'
import {housingSummary,housingView} from './red-housing-views.js'
import {gunView} from './red-gun-views.js'
import {hqView} from './red-hq-views.js'
import {chaseView} from './red-chase-views.js'
import {upkeepView} from './red-upkeep-views.js'
import {elfView} from './red-elf-views.js'
import {martialView} from './red-martial-views.js'
import {icon,button,ib,esc,nameOf,portrait,textField,stepNav as nav,guideCovers,searchBar,contains,resumeHero} from './views.js'
import {balance,cashButton,loadout,combatLoadout} from './red-gear-views.js'
import {edgeLife} from './red-edgerunner-life.js'
import {eraPicker,edgePanel,edgeStatus,humanityRolls} from './red-edgerunner-views.js'
import {journalLinks} from './red-journal-views.js'
import {dossierNotes,noteLimit} from './red-journal.js'
import {lifeEditor,lifeSheet} from './red-lifepath-views.js'
import {ability,initiativeTools} from './red-ability-views.js'
import {netView} from './red-net-views.js'
import {garageView} from './red-garage-views.js'
import {homeLanguage} from './red-lifepath.js'
import {traumaView,traumaSummary} from './red-trauma-views.js'
import {tarotView} from './red-tarot-views.js'
import {petView} from './red-pet-views.js'
import {agentView} from './red-agent-views.js'
import {checkFormula} from './red-check.js'
import {methods,templateChanges} from './red-templates.js'
import {activeAcpa} from './red-acpa.js'
import {acpaView} from './red-acpa-views.js'
import {missionView} from './red-mission-views.js'
import {reputationView,hustle} from './red-reputation-views.js'
import {shotResult} from './red-ammo-views.js'
import {streetView} from './red-street-views.js'
import {advancementView} from './red-advancement-views.js'

const labels=['Роль','Характеристики','Навыки','Снаряжение','Киберимпланты','Становление']
const symbols=['scan-face','chart-no-axes-column','list-checks','backpack','component','book-user']
const tabs={top:['Лист','contact'],skills:['Навыки','dices'],gear:['Вещи','backpack'],garage:['Гараж','car'],net:['Нетраннинг','binary'],extra:['Ещё','layers']}
const fields=[['weapons','armor','gear'],['implants','injuries'],['roots','story','path','notes']]
export const credit='Русский перевод Cyberpunk RED — <a href="https://cyberpunkred.online/" target="_blank" rel="noopener noreferrer">Kr45n1y (Красный)</a>.'
export function emptySystem(hero){
  return `<div class="redCover">
    <div class="redTag">Найт-Сити &nbsp; // &nbsp; 2045 · 2070-е</div>
    <h1>Cyberpunk <em>RED</em></h1>
    <p>Выбери роль и создай своего персонажа<br> или загрузи JSON из Кузницы или старого чарника, включая резервную копию.</p>
    <div class="row wrapRow">${resumeHero(hero)}${button('createRed','Идеал · с нуля','plus','primary')}${button('redTemplate','Герой по шаблону','dices')}${button('import','Импорт JSON','upload')}</div>
    </div><div class="redIndex"><div class="between"><h2>Справочник</h2>${button('reference','Поиск','search','plain')}</div>
    ${guideCovers(prepareRedGuide())}<p class="redCredit">${credit}</p></div>`
}
export const introActions=playing=>(playing?
  button('redNotes','Заметки','notebook-pen','glass','','aria-haspopup="dialog"')+button('print','Печать','printer','glass'):
  button('import','Импорт JSON','upload','glass'))+button('export','Экспорт','download','glass')
export const stepNav=active=>nav(active,{...labels,8:'Лист персонажа'},{...symbols,8:'file-text'})
export function sheetTitle(h){
  return `<span class="portrait">${portrait(h)}</span><span>${esc(nameOf(h))}<small>${roleLabel(h)}</small></span>`
}
const luckLabel=d=>'УДЧ '+d.luck+'/'+d.effective.УДЧ+' −1'
export function sheetNav(h,d){
  const dead=isRedDead(h)
  return `<div class="quickHp" id="redReadouts">
    ${ib('redQuickHp','minus','Потерять 1 ПЗ','-1',dead||!d.current?'disabled':'')}
    ${button('redHealth','ПЗ '+d.current+'/'+d.hp,'heart','plain','','title="Урон и лечение" aria-description="Урон и лечение"')}
    ${ib('redQuickHp','plus','Восстановить 1 ПЗ','+1',dead||!h.damage?'disabled':'')}
    ${button('redSpendLuck',luckLabel(d),'clover','plain redQuickLuck','','title="Потратить 1 очко удачи" aria-description="Потратить 1 очко удачи" '+(d.luck?'':'disabled'))}
    ${button('redHumanity','ЧЕЛ '+d.humanity+'/'+h.stats.ЭМП*10,'brain','plain','','title="Изменить человечность" aria-description="Изменить человечность" aria-haspopup="dialog"')}
  </div><div id="jumpLinks">${Object.entries(tabs).map(([id,[label,symbol]])=>button('jump',label,symbol,'plain',id)).join('')}</div>`
}
const numericInput=(label,value,[min,max],attrs)=>`<input type="number" inputmode="numeric" min="${min}" max="${max}" aria-label="${esc(label)}" ${attrs} value="${value}">`
const number=(h,key,label,range=ranges[key])=>numericInput(label,h[key],range,`data-red-number="${key}"`)
const pointLabel=(delta,label)=>(delta>0?'Увеличить · ':'Уменьшить · ')+label
export function pointControl(label,value,min,max,attrs){
  return `<div class="redStepper" tabindex="-1">
    ${ib('redPoint','minus',pointLabel(-1,label),-1,value<=min?'disabled':'')}
    ${numericInput(label,value,[min,max],attrs)}
    ${ib('redPoint','plus',pointLabel(1,label),1,value>=max?'disabled':'')}
  </div>`
}
export function syncPointButtons(input){
  // При отключении минуса браузер сбрасывает фокус. В «Выбранных» это
  // убрало бы строку из-под пальца до следующего нажатия.
  if(input.valueAsNumber===0&&document.activeElement===input.previousElementSibling)
    input.parentElement.focus({preventScroll:true})
  input.previousElementSibling.disabled=input.valueAsNumber<=Number(input.min)
  input.nextElementSibling.disabled=input.valueAsNumber>=Number(input.max)
}
const field=(h,key,label,range)=>`<label class="field"><span>${label}</span>${number(h,key,label,range)}</label>`
const skillLimit='На старте до 6 уровней в каждом навыке.'
const points=(title,used,max)=>`<div class="redPoints ${used>max?'over':''}"><div class="between">${title}<b>${used} / ${max}</b></div><progress aria-label="${title}" value="${used}" max="${max}"></progress></div>`
function budget(h,d,step){
  const changes=h.creation&&templateChanges(h,d)
  const scores=h.freeStats?`<small>Характеристики · ${d.statPoints} · свободный режим</small>`:
    changes?`<small>ХАР · ${h.creation.rolls.join(' / ')} на к10${changes.stats?' · изменены вручную':''}</small>`:points('Характеристики',d.statPoints,62)
  if(step===1)return scores
  const warning=changes?.skills?'Начальные навыки отличаются от шаблона.':
    Object.values(d.starting).some(v=>v>6)?'Есть навыки выше стартового предела 6.':''
  return (step===2?'':scores)+points('Навыки',d.skillPoints,86)+
    (warning?`<small class="redAlert">${warning}</small>`:step===2?`<small>${skillLimit}</small>`:'')
}
const fact=(label,value)=>`<div><small>${label}</small><strong>${value}</strong></div>`
export function humanityDialog(h,d){
  const available=recoverable(h,d.gear),temporary=d.street.loss-h.street.loss
  return `<div class="redHumanity">
    <div class="between"><strong>${d.humanity} / ${h.stats.ЭМП*10} ЧЕЛ</strong><span>ЭМП ${d.effective.ЭМП}</span></div>
    <p>Можно вернуть ${available} ЧЕЛ.${d.gear.limitLoss?' Импланты снижают предел на '+d.gear.limitLoss+'.':''}${temporary?' Временная потеря ЧЕЛ · '+temporary+'. До конца действия препарата вернуть её нельзя.':''}</p>
    ${edgeStatus(h,d)}
    <label class="field" for="redHumanityAmount">Сколько ЧЕЛ изменить</label>
    <div class="hpChange">
      <input id="redHumanityAmount" inputmode="numeric" autocomplete="off" value="1" required>
      ${button('redChangeHumanity','Снизить','minus','harm','loss',h.loss===ranges.loss[1]?'disabled':'')}
      ${button('redChangeHumanity','Повысить','plus','heal','gain',available?'':'disabled')}
    </div>
    ${h.edge.enabled?humanityRolls():''}
    <small>Ручная запись не расходует деньги. Курс терапии доступен в разделе «Ещё» → «Терапия и человечность».</small>
  </div>`
}
function vitals(h,d){
  return `<div class="redVitals">
    ${fact('Пункты здоровья',d.current+' / '+d.hp)}
    ${fact('Человечность',d.humanity+' / '+h.stats.ЭМП*10)}
    ${fact('Тяжёлое ранение','&lt; '+d.threshold)}${fact('Спасбросок от смерти',d.gear.body+(d.trauma.death?' − '+d.trauma.death:''))}
    ${fact('Удача',d.luck+' / '+d.effective.УДЧ)}${fact('Эмпатия',d.effective.ЭМП)}
  </div>${alerts(h,d)}`
}
function alerts(h,d){
  return `${h.trauma.failed?'<p class="redAlert">Спасбросок провален · персонаж погиб</p>':
    d.woundPenalty?`<p class="redAlert">${d.street.mortal&&d.current?'Смертный · эффект смертельного ранения':(d.current?'Тяжёлое':'Смертельное')+' ранение'} · −${d.woundPenalty} ко всем действиям</p>`:d.current<d.threshold?`<p>${d.current?'Тяжёлое':'Смертельное'} ранение · ${h.edge.berserk>0?'Берсерк':h.fbc?'ПКТ без штрафов':d.street.pain?(h.street.doses.blackLace?'Чёрное кружево':'Белое кружево'):h.workshop.stim?'Стим':'подавитель боли'}</p>`:''}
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
function adjustment(key,title,body){
  return `<details class="redAdjustment" data-red-panel="${key}">
    <summary>${title}${icon('chevron-down',16)}</summary>${body}</details>`
}
function roleEditor(h,d){
  const multi=Object.keys(h.previousRoles).length>0
  return `<div class="redTemplateBar"><small>Метод · ${h.creation?methods[h.creation.method]:'Идеал'}</small>
      ${button('redTemplate','Новый герой по шаблону','dices','small')}</div>
    ${eraPicker(h)}
    <div class="redName">${textField(h,'name','Прозвище','Без имени')}
    ${button('portrait',h.portrait?'Заменить фото':'Портрет','image-plus')}${h.portrait?ib('resetPortrait','trash-2','Удалить фото'):''}</div>
    ${multi||h.creation?`<h3>${roleLabel(h)}</h3>
      ${h.creation?`<p class="redHint">Стартовый комплект · ${roles[h.creation.role][0]}. Для другой стартовой роли создайте нового героя по шаблону.</p>`:''}
      <p class="redHint">Роли и ранги меняются на листе в разделе «Ещё» → «Развитие».</p>`:`
    <div class="between"><h3>Роль</h3>
      ${adjustment('rank',`Ранг <b data-red-current="rank">${h.rank}</b> · Изменить`,number(h,'rank','Ранг ролевого навыка'))}</div>
    <div class="redRoles">${Object.entries(roles).map(([id,[role,ability,symbol]])=>
      `<button data-action="redRole" data-value="${id}" aria-pressed="${h.role===id}">
      ${icon(symbol,22)}<span>${role}<small>${ability}</small></span>${h.role===id?icon('check'):''}</button>`).join('')}</div>`}
    <p class="redHint">${roles[h.role][3]}</p><div id="redRoleEditor">${ability(h,d,'edit')}</div>`
}
function statList(values){
  return `<div class="redStats">${Object.keys(stats).map(key=>fact(key,values[key])).join('')}</div>`
}
function statEditor(h){
  const toggle=`<button type="button" class="plain redStatSwitch" role="switch" aria-checked="${h.freeStats}" data-action="redFreeStats" aria-describedby="redStatRules">Снять ограничения по правилам</button>`
  const form=`<div class="redStats redEdit">${Object.entries(stats).map(([key,title])=>
    `<div><label for="redStat-${key}"><b>${key}</b><small>${title}</small></label>
      ${pointControl(title,h.stats[key],...statRange(h,key),`data-red-number="${key}" data-group="stats" id="redStat-${key}"`)}</div>`).join('')}</div>`
  if(h.freeStats)return toggle+'<p class="redHint" id="redStatRules">От 0 до 10, для ТЕЛО до 20. Общего лимита очков нет.</p>'+form
  if(!h.creation)return toggle+'<p id="redStatRules">Распредели 62 очка. Каждая характеристика от 2 до 8.</p>'+form
  return toggle+`<div class="redTemplateStats">
    <p class="redHint" id="redStatRules">Изменения характеристик шаблона согласуйте с рефери.</p>
    ${adjustment('base-stats','Изменить вручную',form)}
    <div data-red-base-stats>${statList(h.stats)}</div>
  </div>`
}
export const skillTitle=(h,key)=>skillLabel(h,key,homeLanguage(h.life))
const skillMatches=(label,terms)=>terms.every(term=>contains(label,term))
function editorFilters(template){
  return `<div class="redSkillFilters redBuildFilters">
    ${searchBar('Поиск по всем навыкам',[],'','','redBuildSkills')}
    <div role="group" aria-label="Показать навыки">
      <button type="button" data-build-mode="all" aria-pressed="${!template}">Все навыки</button>
      <button type="button" data-build-mode="trained" aria-pressed="${template}">Выбранные</button>
    </div>
    <div class="redSkillLegend"><small role="status"></small><small>ХАР · ур. · основа</small></div>
  </div>`
}
export function initSkillEditor(editor,h,d,draft,tools){
  const search=editor.querySelector('[data-search=redBuildSkills]')
  const modes=editor.querySelectorAll('[data-build-mode]')
  const status=editor.querySelector('.redBuildFilters [role=status]')
  const list=editor.querySelector('.redSkillEditor')
  const groups=list.querySelectorAll('section,details')
  const styles=list.querySelector('.redStyles')
  const rows=Array.from(list.querySelectorAll('.redSkill'),row=>{
    const input=row.querySelector('[data-group=skills]')
    return {row,input,chip:d.gear.chips[input.dataset.redNumber]}
  })
  search.value=draft?.query||''
  search.dataset.mode=draft?.mode||editor.querySelector('[data-build-mode][aria-pressed=true]').dataset.buildMode
  if(draft)styles.open=draft.expanded
  function filter(){
    const query=search.value.trim()
    const terms=query.split(/\s+/)
    const mode=query?'search':search.dataset.mode
    for(const btn of modes)btn.setAttribute('aria-pressed',btn.dataset.buildMode===mode)
    let count=0
    for(const {row,input,chip} of rows){
      row.hidden=query?!skillMatches(input.getAttribute('aria-label'),terms):mode==='trained'&&!chip&&!input.valueAsNumber&&!row.hasAttribute('data-named')
      if(!row.hidden)count++
    }
    for(const group of groups)group.hidden=!group.querySelector('.redSkill:not([hidden])')
    list.classList.toggle('redOneGroup',!!query&&list.querySelectorAll('section:not([hidden])').length===1)
    if(query){
      styles.dataset.beforeSearch??=String(styles.open)
      styles.open=!styles.hidden
    }else if(styles.dataset.beforeSearch!==undefined){
      styles.open=styles.dataset.beforeSearch==='true'
      delete styles.dataset.beforeSearch
    }
    if(mode==='trained'&&!styles.hidden)styles.open=true
    status.textContent=count?(query?'Найдено ':mode==='trained'?'Выбрано ':'Всего ')+count:'Нет подходящих навыков.'
  }
  search.oninput=filter
  for(const btn of modes)btn.onclick=()=>{
    search.dataset.mode=btn.dataset.buildMode
    search.value=''
    filter()
  }
  // Пока игрок распределяет очки, строки не должны сдвигаться между
  // нажатием и отпусканием кнопки, в том числе в соседнем навыке.
  list.addEventListener('focusout',event=>{
    if(list.contains(event.relatedTarget)||event.relatedTarget?.closest('button'))return
    if(!search.value.trim()&&search.dataset.mode==='trained')filter()
  })
  initSpecializations(editor,h,list,search,tools)
  filter()
}
function skillFilters(d){
  return `<div class="redSkillFilters">
    ${searchBar('Поиск по всем навыкам',[],'','','redSkills')}
    <div role="group" aria-label="Показать навыки">
      <button data-skill-mode="trained" aria-pressed="true">Изученные</button>
      <button data-skill-mode="all" aria-pressed="false">Все</button>
      <button data-skill-mode="saved" aria-pressed="false">${icon('bookmark',15)}Избранные</button>
    </div>
    <div class="redSkillLegend"><small role="status"></small><small>ХАР · ур. · основа</small></div>
    ${d.penalty?`<small class="redAlert">При броске будет учтён штраф −${d.penalty}</small>`:''}
  </div>`
}
// Запрос живёт до выхода из листа. Закладки принадлежат конкретному герою на этом устройстве.
let skillView
function skillPins(key){
  try{
    const saved=JSON.parse(localStorage.getItem(key))
    if(Array.isArray(saved))return new Set(saved)
  }catch{}
  return new Set()
}
function savePins(key,saved,status){
  try{
    if(saved.size)localStorage.setItem(key,JSON.stringify([...saved]))
    else localStorage.removeItem(key)
  }catch{status.textContent='Не удалось сохранить избранные навыки на устройстве.'}
}
export function initSkillList(editor,key,keepView){
  const panel=editor.querySelector('[data-part=skills]')
  const search=panel.querySelector('[data-search=redSkills]')
  const modes=panel.querySelectorAll('[data-skill-mode]')
  const status=panel.querySelector('.redSkillFilters [role=status]')
  const list=panel.querySelector('.redSkills')
  const favorites=list.querySelector('.redSkillSaved')
  const groups=panel.querySelectorAll('.redSkills section')
  if(!keepView||skillView?.key!==key){
    skillView={key,query:'',mode:'trained',saved:skillPins(key)}
  }
  const state=skillView
  const rows=[...panel.querySelectorAll('.redSkill')].map(row=>({
    row,group:row.parentElement,pin:row.querySelector('[data-skill-pin]'),label:row.querySelector('[data-skill-label]').textContent
  }))
  const save=()=>savePins(key,state.saved,status)
  // После удаления специализации её ключ может получить другая специализация.
  const pinned=state.saved.size
  if(pinned){
    const keys=new Set(rows.map(({pin})=>pin.dataset.skillPin))
    for(const name of state.saved)if(!keys.has(name))state.saved.delete(name)
    if(state.saved.size!==pinned)save()
  }
  // Перемещаем сами строки, чтобы у навыка всегда был один бросок и одна закладка.
  function order(){
    const next=new Map()
    for(let i=rows.length-1;i>=0;i--){
      const {row,pin,group}=rows[i]
      const target=state.saved.has(pin.dataset.skillPin)?favorites:group
      if(row.parentElement!==target)target.insertBefore(row,next.get(target)||null)
      next.set(target,row)
    }
  }
  function filter(){
    state.query=search.value
    const query=state.query.trim()
    const terms=query?query.split(/\s+/):[]
    const mode=query?'search':state.mode
    list.dataset.mode=mode
    let count=0
    for(const btn of modes)btn.setAttribute('aria-pressed',btn.dataset.skillMode===mode)
    for(const {row,pin,label} of rows){
      const saved=state.saved.has(pin.dataset.skillPin)
      pin.setAttribute('aria-pressed',saved)
      pin.title=saved?'Убрать из избранного':'Добавить в избранное'
      row.hidden=mode==='search'?!skillMatches(label,terms):
        !saved&&(mode==='saved'||mode==='trained'&&!row.hasAttribute('data-trained')&&!row.hasAttribute('data-named'))
      if(!row.hidden)count++
    }
    for(const group of groups)group.hidden=!group.querySelector('.redSkill:not([hidden])')
    status.textContent=count?(query?'Найдено ':'Навыки · ')+count+' из '+rows.length:
      mode==='saved'?'Нажмите на закладку слева от навыка, чтобы добавить его в избранное.':'Нет подходящих навыков.'
  }
  search.value=state.query
  const resetList=()=>{
    panel.scrollTop=0
    filter()
    if(panel.getBoundingClientRect().top<parseFloat(getComputedStyle(panel).scrollMarginTop)){
      panel.scrollIntoView({block:'start',behavior:'instant'})
    }
  }
  search.oninput=resetList
  panel.onclick=e=>{
    const button=e.target.closest('[data-skill-mode],[data-skill-pin]')
    if(!button)return
    const {skillMode,skillPin}=button.dataset
    if(skillMode){
      state.mode=skillMode
      search.value=''
      return resetList()
    }
    if(!state.saved.delete(skillPin))state.saved.add(skillPin)
    order()
    filter()
    save()
    const focus=button.closest('.redSkill').hidden?panel.querySelector('[aria-pressed=true][data-skill-mode]'):button
    focus.focus({preventScroll:true})
  }
  order()
  filter()
}
export function skillNames(h){
  return `<details class="redFocus"><summary>Специализации навыков ${icon('chevron-down',16)}</summary>
    <small>Первое название уточняет уже записанную науку, инструмент или домашний район. Дополнительные навыки начинают с нуля. Изменить уровень можно в «Развитии». Свои специализации видны в списке «Изученные» даже с нулевым уровнем.</small>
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
  if(value==='add'){
    input.value=''
    if(skillView&&panel.closest('.redSheet')){
      skillView.query=''
      if(skillView.mode==='saved')skillView.mode='trained'
    }
  }
  tools.done()
  const next=document.querySelector('#editor .redFocus')
  next.open=true
  next.querySelector('[data-focus-type]').value=type
  if(value==='add')next.querySelector('[data-focus-name]').focus({preventScroll:true})
}
const specialtyFields={
  science:{example:'Биология',add:'Ещё наука'},
  area:{example:'Кабуки',add:'Ещё район'},
  music:{example:'Гитара',add:'Инструмент'},
  language:{add:'Новый язык'}
}
function specialtyInput(h,key,type){
  const extra=extraSkill(key)
  const label=extra?skillTitle(h,key):key
  return `<div class="redSpecialty">
    <input data-focus-name="${esc(key)}" maxlength="60" aria-label="${esc(label)} · название"
      placeholder="${extra?'Название':specialtyFields[type].example}" value="${esc(h.skillNames[key]||'')}" autocomplete="off">
    ${extra?`<button type="button" class="plain" data-remove-skill aria-label="Удалить · ${esc(skillTitle(h,key))}">${icon('trash-2',16)}</button>`:''}
    <small role="alert"></small>
  </div>`
}
function skillFamily(type,content){
  const label=specialtyFields[type].add
  return `<div class="redSkillFamily">${content}
    <form class="redSpecialty" data-add-skill="${type}">
      <input data-focus-name="new-${type}" maxlength="60" placeholder="${label}" aria-label="${label}" autocomplete="off">
      <button type="submit" class="plain" aria-label="Добавить · ${skillTypes[type].title}">${icon('plus',18)}</button>
      <small role="alert"></small>
    </form></div>`
}
function initSpecializations(editor,h,list,search,{save,render,key}){
  const language=homeLanguage(h.life)
  function report(input,error){
    input.parentElement.querySelector('[role=alert]').textContent=error
    input.setAttribute('aria-invalid',String(!!error))
  }
  list.addEventListener('input',e=>{
    if(e.target.matches('[data-focus-name][aria-invalid=true]'))report(e.target,'')
  })
  // Переименование не заменяет DOM между нажатием и кликом по соседнему уровню.
  for(const input of list.querySelectorAll('.redSkill [data-focus-name]')){
    const id=input.dataset.focusName
    const row=input.closest('.redSkill'),level=row.querySelector('[data-group=skills]')
    const remove=row.querySelector('[data-remove-skill]')
    function commit(){
      const value=input.value.trim()
      if(value===input.defaultValue){
        input.value=value
        report(input,'')
        return true
      }
      const error=!value&&!remove?removeSkillName(h,id):nameSkill(h,h.skillNames[id]?id:skillType(id),value,language)
      report(input,error)
      if(error)return false
      input.defaultValue=input.value=value
      row.toggleAttribute('data-named',!!value)
      const title=skillTitle(h,id)
      level.setAttribute('aria-label',title)
      for(const btn of row.querySelectorAll('[data-action=redPoint]')){
        btn.title=pointLabel(btn.dataset.value,title)
        btn.setAttribute('aria-label',btn.title)
      }
      if(remove){
        input.setAttribute('aria-label',title+' · название')
        remove.setAttribute('aria-label','Удалить · '+title)
      }
      save()
      return true
    }
    input.onchange=commit
    input.onkeydown=e=>{
      if(e.isComposing)return
      if(e.key==='Escape'){
        input.value=input.defaultValue
        report(input,'')
      }
      if(e.key==='Enter'&&commit())level.focus()
    }
    if(remove)remove.onclick=()=>{
      const error=removeSkillName(h,id)
      if(error)return report(input,error)
      const pins=skillPins(key)
      render()
      if(pins.delete(id))savePins(key,pins,editor.querySelector('.redBuildFilters [role=status]'))
    }
  }
  for(const form of list.querySelectorAll('[data-add-skill]')){
    const type=form.dataset.addSkill,input=form.querySelector('input')
    form.onsubmit=e=>{
      e.preventDefault()
      e.stopPropagation()
      const id=nextSkillKey(h,type)
      const error=nameSkill(h,type,input.value,language)
      if(error){
        report(input,error)
        input.focus()
        return
      }
      input.value=''
      if(search.value&&!skillMatches(skillTitle(h,id),search.value.trim().split(/\s+/)))search.value=''
      render()
      editor.querySelector('[data-red-number="'+CSS.escape(id)+'"]').focus()
    }
  }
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
    if(play){
      const info=`<span data-skill-label>${esc(label)}</span><small>${key}</small><small>${d.levels[name]}</small>`
      return `<div class="redSkill"${d.levels[name]?' data-trained':h.skillNames[name]?' data-named':''}>
        <button class="plain" data-skill-pin="${esc(name)}" aria-pressed="false" aria-label="В избранном · ${esc(label)}">${icon('bookmark',16)}</button>
        ${blocked?`<div class="redSkillRoll" title="Навык недоступен">${info}<b aria-label="Навык недоступен">—</b></div>`:
          `<button data-action="redCheck" class="plain redSkillRoll" data-value="${esc(name)}" aria-label="Проверка · ${esc(label)} · ${d.bases[name]} · ${key} · уровень ${d.levels[name]}">
            ${info}<b>${icon('dices',15)}${d.bases[name]}</b></button>`}
      </div>`
    }
    const type=edit&&skillType(name)
    const title=type?skillTypes[type].first===name?name:skillTypes[type].title:label
    return `<div class="redSkill"${edit&&h.skillNames[name]?' data-named':''}>
      <span>${esc(title)}${cost?' ×2':''}</span><small>${key}</small>
      ${edit?pointControl(label,h.skills[name],min,10,`data-red-number="${esc(name)}" data-group="skills"`):`<span>${d.levels[name]}</span>`}
      ${!edit&&blocked?'<b title="Навык недоступен">—</b>':`<b>${d.bases[name]}</b>`}
      ${type?specialtyInput(h,name,type):''}
    </div>`
  }
  const extras=d.groups['Специализации']||[]
  function editRow(skill){
    const type=skill[0]==='Язык (культурные корни)'?'language':skillType(skill[0])
    if(!type)return row(skill)
    return skillFamily(type,row(skill)+extras.filter(([key])=>skillType(key)===type).map(row).join(''))
  }
  const grouped=Object.entries(d.groups).filter(([group])=>!edit||group!=='Специализации')
  // Раскрываемая группа занимает всю ширину после двух колонок базовых навыков.
  if(edit)grouped.sort(([a],[b])=>Number(a===dlcGroup)-Number(b===dlcGroup))
  return transfer+(play?skillFilters(d):edit?editorFilters(!!h.creation):'')+`<div class="redSkills${edit?' redSkillEditor':''}">
    ${play?'<section class="redSkillSaved" hidden><h4>Избранные</h4></section>':''}
    ${grouped.map(([group,list])=>{
    if(group===dlcGroup){
      const studied=list.filter(([name])=>d.levels[name])
      if(edit)return `<details class="redStyles" ${studied.length?'open':''}>
        <summary>${group} · Interface ${icon('chevron-down',16)}</summary>
        <small>${list.length} стиля из дополнения. Приёмы и условия есть в справочнике. На листе видны изученные формы и щепки.</small>
        <div class="redStyleRanks">${list.map(row).join('')}</div></details>`
      if(!studied.length)return ''
      list=studied
    }
    return `<section><h4>${group}</h4>${list.map(edit?editRow:row).join('')}</section>`
  }).join('')}</div>`
}
function excerpt(key,value){
  const text=value.trim().replace(/\s+/g,' ')
  return text?notes[key]+' · '+(text.length>90?text.slice(0,89)+'…':text):''
}
export function refreshRecord(input){
  const key=input.dataset.text
  const preview=input.closest('.redRecords')?.querySelector(`[data-preview="${key}"]`)
  if(preview)preview.textContent=excerpt(key,input.value)
}
function recordsEditor(h,step){
  const keys=fields[step-3]
  return `<details class="redRecords" data-red-panel="records-${step}">
    <summary><span>${step===5?'Свои дополнения':'Ручные записи'}
      ${keys.map(key=>`<small data-preview="${key}">${esc(excerpt(key,h[key]))}</small>`).join('')}
      </span>${icon('chevron-down',16)}</summary>
    ${step===3?'<p class="redHint">Это текстовые заметки. Для бросков атаки и учёта защиты создайте предмет через «Добавить вручную» в разделе снаряжения.</p>':
      step===5?'':'<p class="redHint">Эти записи не меняют расчёты. Не учитывайте одну покупку или потерю человечности дважды.</p>'}
    ${keys.map(key=>textField(h,key,notes[key],'',true,key==='notes'?noteLimit:undefined)).join('')}
    ${step===5?journalLinks(h):''}
  </details>`
}
function moneyFields(h,dialog=false){
  // В конструкторе ввод сохраняется сразу, в диалоге обе суммы подтверждаются вместе.
  const amount=(key,label)=>`<label class="field"><span>${label}</span>${numericInput(label,h[key],ranges.money,
    dialog?`name="${key}" required`:`data-red-number="${key}"`)}</label>`
  return amount('money','Наличные, eb')+amount('bank','Банковский счёт, eb')
}
function gearEditor(h,d,cyber){
  const correction=cyber?
    adjustment('loss',`Другие потери ЧЕЛ <b data-red-current="loss">${h.loss||''}</b>`,field(h,'loss','Дополнительная потеря человечности')):
    adjustment('money','Изменить остаток',moneyFields(h))
  return loadout(h,d,cyber,'edit',correction)+(cyber?'':gunView(h))
}
function storyEditor(h,d){
  const progress=`<span>Очки улучшений <b data-red-current="ip">${h.ip}</b> · Репутация <b data-red-current="reputation">${h.reputation}</b></span>`
  return `${edgeLife(h)}${lifeEditor(h)}${recordsEditor(h,5)}
    <div class="redHousingSummary">${icon('house')}<small>${esc(housingSummary(h,d))}</small>
      ${button('jump','Жильё на листе','file-text','small','housing')}</div>
    ${adjustment('progress',progress,`<div class="fields">${field(h,'ip','Очки улучшений')}${field(h,'reputation','Репутация')}</div>`)}`
}
export function editor(h,d,{step}){
  if(step===8)return sheet(h,d)
  const next=step===labels.length-1?8:step+1
  let body
  if(step===0)body=roleEditor(h,d)
  else if(step<3)body=`<div id="redBudget">${budget(h,d,step)}</div>`+(step===1?statEditor(h):
    `<p><span class="redSkillLimit">${skillLimit} </span>×2 означает двойную стоимость. Четыре уровня языка культурных корней бесплатны.</p>`+skillList(h,d,true))
  else if(step===5)body=storyEditor(h,d)
  else body=gearEditor(h,d,step===4)+recordsEditor(h,step)
  return `<div class="redStep"><span>0${step+1} / 06</span><h2>${step===0?'Создание персонажа':labels[step]}</h2></div>
    ${body}<div class="between bottom">${step?button('step','Назад','arrow-left','',step-1):button('reference','Создание','book-open','plain',1)}
    ${button('step',next===8?'Открыть лист':'Далее · '+labels[next],'arrow-right','primary',next)}</div>`
}
export function refreshLuck(h,d){
  const quick=document.querySelector('#steps .redQuickLuck')
  quick.disabled=!d.luck
  quick.querySelector('span').textContent=luckLabel(d)
  quick.setAttribute('aria-label',luckLabel(d))
  document.querySelector('#editor [data-action=redResetLuck]').disabled=!h.spentLuck
  document.getElementById('hpResult').replaceChildren()
}
export function refresh(h,d,input){
  const points=document.getElementById('redBudget')
  const key=input.dataset.redNumber
  const current=input.closest('.redAdjustment')?.querySelector(`[data-red-current="${key}"]`)
  if(current)current.textContent=key==='loss'&&!h.loss?'':h[key]
  if(input.dataset.group==='stats'&&h.creation&&!h.freeStats)document.querySelector('[data-red-base-stats]').innerHTML=statList(h.stats)
  if(input.dataset.redNumber==='rank')document.getElementById('redRoleEditor').innerHTML=ability(h,d,'edit')
  if(points)points.innerHTML=budget(h,d,input.dataset.group==='stats'?1:2)
  const funds=document.querySelector('#editor .redBalance')
  if(funds)funds.innerHTML=balance(h,d)
  const wallet=document.querySelector('#editor [data-gun-wallet]')
  if(wallet)wallet.textContent=h.money
  if(input.dataset.group)syncPointButtons(input)
  if(input.dataset.group==='skills')input.closest('.redSkill').querySelector('b').textContent=d.bases[key]
}
export function moneyDialog(h,selected='money'){
  const account=(key,title)=>`<label><input type="radio" name="account" value="${key}" ${key===selected?'checked':''}>
    <span>${title}</span><strong>${h[key].toLocaleString('ru-RU')} eb</strong></label>`
  return `<div id="redFunds">
    <form id="redMoneyChange" class="stack">
      <div class="redAccounts" role="radiogroup" aria-label="Где изменить сумму">
        ${account('money','Наличные')}${account('bank','Банк')}
      </div>
      <label class="field"><span>Сумма, eb</span>${numericInput('Сумма, eb','',[1,ranges.money[1]],'name="amount" required placeholder="0"')}</label>
      <div role="alert" class="redAlert"></div>
      <div class="redMoneyActions">${button('redAdjustFunds','Добавить','plus','primary','add')}${button('redAdjustFunds','Вычесть','minus','','subtract')}</div>
    </form>
    <details>
      <summary>Указать точный остаток ${icon('chevron-down',16)}</summary>
      <form id="redMoneyForm" class="stack">
        <div class="fields">${moneyFields(h,true)}</div>
        <div role="alert" class="redAlert"></div>
        <div class="row wrapRow"><button type="submit" class="primary">${icon('check')}Сохранить</button>${button('close','Отмена')}</div>
      </form>
    </details>
  </div>`
}
export const bankDialog=h=>`<p>Наличные · ${h.money} eb<br>На счёте · ${h.bank} eb</p>
  <label class="field"><span>Сумма перевода, eb</span><input id="redAmount" type="number" inputmode="numeric" min="1" max="${ranges.money[1]}" value="1" required></label>
  <div class="row wrapRow">${button('redTransfer','Внести','plus','primary','in',h.money?'':'disabled')}${button('redTransfer','Снять','minus','','out',h.bank?'':'disabled')}
    ${button('redMoney','Изменить остаток','pencil','small','bank')}</div>`
const wallet=(h,print=false)=>`<div class="redWallet">${print?fact('Деньги',h.money+' eb'):cashButton(h,'extra')}${fact('Очки улучшений',h.ip)}${fact('Репутация',h.reputation)}</div>`
function printSheet(h,d){
  const part=(key,title,body)=>`<section class="redPart" data-part="${key}"><h3>${title}</h3>${body}</section>`
  const records=keys=>keys.filter(key=>h[key]).map(key=>`<h4>${notes[key]}</h4><p>${esc(h[key])}</p>`).join('')
  return `<div class="redSheet">
    ${part('top','Обзор',identity(h)+vitals(h,d)+statList(d.effective)+wallet(h,true)+
      reputationView(h,d,true)+missionView(h,true)+advancementView(h,d,true))}
    ${part('skills','Навыки','<p>Навык · ХАР · уровень · основа.</p>'+skillList(h,d,false,true))}
    ${part('role','Роль',ability(h,d,'print'))}
    ${part('gear','Снаряжение',acpaView(h,d,true)+loadout(h,d,false,'print')+upkeepView(h,d,true)+
      chaseView(h,d,true)+agentView(h,d,true)+elfView(h,d,true)+martialView(h,d,true)+records(fields[0]))}
    ${part('trauma','Травмы',traumaView(h,d,true)+tarotView(h,true)+streetView(h,d,true)+records(['injuries']))}
    ${part('implants','Киберимпланты',loadout(h,d,true,'print')+therapyView(h,d,true)+records(['implants']))}
    ${part('story','Становление',hqView(h,d,true)+housingView(h,d,true)+petView(h,d,true)+lifeSheet(h)+records(fields[2])+
      dossierNotes(h).map(line=>'<p>'+esc(line)+'</p>').join(''))}
  </div>`
}
function activeTools(h,d){
  const suit=activeAcpa(h),street=h.street
  const link=(key,label,symbol)=>button('jump',label,symbol,'small',key)
  const links=[
    (h.edge.enabled||h.edge.withdrawal||h.edge.doseMonth||h.kit.berserkEdge||h.kit.davidSandy)&&link('edge','Бегущие по Грани','zap'),
    suit&&link('acpa',suit.name+' · ПЗ '+suit.current+' · ОС '+suit.protection,'shield'),
    h.chase?.rows.length&&h.chase.phase!=='end'&&link('chase',h.chase.phase==='setup'?'Подготовка погони':'Погоня · раунд '+h.chase.round,'compass'),
    h.tarot?.enabled&&link('tarot','Таро Найт-Сити','layers'),
    d.sleep&&link('housing','Сон и отдых','house'),
    h.missions.active&&link('mission','Миссия наёмника','target'),
    (Object.keys(street.doses).length||street.addicted.length||street.risk.length||Object.keys(street.pending).length)&&
      link('street','Препараты и зависимости','bottle-wine')
  ].filter(Boolean)
  return links.length?`<div class="row wrapRow redActiveTools">${links.join('')}</div>`:''
}
function playSheet(h,d){
  const actions=`<div class="redQuickActions">${initiativeTools(d)}
    ${d.trauma.evade?button('redCheck','Уклонение · '+d.bases.Уклонение,'shield','small','Уклонение'):''}</div>`
  return `${statList(d.effective)}${alerts(h,d)}${edgeStatus(h,d)}${activeTools(h,d)}
    <div data-part="role">${ability(h,d,'play')}</div>
    <div data-part="combat">${combatLoadout(h,d,traumaSummary(h,d)+actions)}
      <div id="redMartial">${martialView(h,d)}</div>
    </div>`
}
function inventory(h,d){
  const market=(title,symbol,key)=>`<div class="redMarketBar">${cashButton(h,key)}
    ${button('redBackpack','В рюкзак','plus','small',key==='cyber'?'implants':'gear','aria-haspopup="dialog" title="Добавить находку или награду без покупки"')}
    ${button('redShop',title,symbol,'small primary',key,'aria-haspopup="dialog"')}</div>`
  return `<div class="redBagTabs" role="group" aria-label="Вещи">
      ${button('redInventory','Снаряжение','backpack','plain','gear','aria-pressed="true"')}
      ${button('redInventory','Киберимпланты','component','plain','implants','aria-pressed="false"')}
    </div>
    <div data-bag-page="gear">${market('Ночной рынок','hand-coins','gear')}${loadout(h,d,false,'play')}</div>
    <div data-bag-page="implants" data-part="implants">${market('Установить импланты','component','cyber')}${loadout(h,d,true,'play')}</div>`
}
function dossier(h,fold){
  const records=keys=>keys.filter(key=>h[key].trim()).map(key=>
    `<div class="redEntry"><h4>${notes[key]}</h4><p>${esc(h[key])}</p></div>`).join('')
  const edit=(label,step)=>button('step',label,'arrow-right','small',step)
  const bio=lifeSheet(h)+records(['roots','story','path'])
  const story=bio?fold('story','Становление и биография',bio+edit('Изменить биографию',5)):
    button('step','Заполнить биографию','arrow-right','plain redBioLink',5,'data-part="story"')
  const manual=fields.slice(0,2).map((keys,i)=>{
    const body=records(keys)
    return body?body+edit('Изменить · '+labels[i+3],i+3):''
  }).join('')
  return story+fold('notes','Ручные записи',manual)
}
function extra(h,d){
  const fold=(key,title,body)=>body?`<details class="redFold" data-part="${key}" data-red-panel="${key}">
    <summary>${title}${icon('chevron-down',16)}</summary>${body}</details>`:''
  const group=(title,symbol,body)=>`<section class="redGroup"><h3>${icon(symbol,20)}${title}</h3>${body}</section>`
  return `<div class="redExtras">
    <div class="redExtraBar">${wallet(h)}
      ${button('redBank','Банк · '+h.bank+' eb','landmark','small')}
      ${button('redResetLuck','Восстановить удачу','rotate-ccw','small','',h.spentLuck?'':'disabled')}</div>
    <div class="redExtraColumn">
      ${group('Досье и развитие','book-user',journalLinks(h)+advancementView(h,d)+skillNames(h)+reputationView(h,d)+dossier(h,fold))}
      ${group('Команда и миссии','target','<div data-part="mission">'+missionView(h)+'</div>'+hqView(h,d)+
        '<div data-part="chase">'+chaseView(h,d)+'</div><div data-part="acpa">'+acpaView(h,d)+'</div>')}
    </div>
    <div class="redExtraColumn">
      ${group('Между играми','house',fold('housing','Образ жизни и жильё',housingView(h,d))+hustle(h,d)+
        fold('therapy','Терапия и человечность',therapyView(h,d))+upkeepView(h,d)+
        fold('pets','Питомцы и наноматрица',petView(h,d)))}
      ${group('Дополнительные правила','layers',agentView(h,d)+
        fold('street','Уличные наркотики и зависимости',streetView(h,d))+
        fold('edge','Бегущие по Грани · 2070-е',edgePanel(h,d))+
        fold('tarot','Таро Найт-Сити',tarotView(h))+elfView(h,d))}
    </div>
  </div>`
}
export function sheet(h,d,print=false){
  if(print)return printSheet(h,d)
  const page=(key,body)=>`<section class="redPart" data-page="${key}" data-part="${key}" aria-label="${tabs[key][0]}">${body}</section>`
  return `<div class="redSheet" data-tab="top" data-bag="gear">
    <div id="hpResult" role="status"></div>
    ${page('top',playSheet(h,d))}
    ${page('skills',skillList(h,d,false))}
    ${page('gear',inventory(h,d))}
    ${page('garage',garageView(h,d))}
    ${page('net',netView(h,d))}
    ${page('extra',extra(h,d))}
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
