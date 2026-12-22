import {blackControls} from './red-black-actions.js'
import {icon,button,esc} from './views.js'
import {devices,apps,qualities,profileFields,assignApp,renewInspirer,courseDays,accessDC,agentCheck} from './red-agents.js'
import {installed} from './red-net.js'
import {checkFormula} from './red-check.js'
import {maxMoney} from './red-gear.js'

const action=(op,title,symbol='dices',blocked=false)=>button('redAgent',title,symbol,'small',op,blocked?'disabled':'')
const shop=(key,title)=>button('redShop',title,'plus','small',key)
const option=(id,title,selected=false)=>`<option value="${id}" ${selected?'selected':''}>${title}</option>`
const select=(key,title,options)=>`<label class="field"><span>${title}</span>
  <span class="select"><select data-red-agent="${key}">${options}</select>${icon('chevron-down',16)}</span></label>`
const check=(key,title,checked=false)=>`<label class="redAgentCheck"><input type="checkbox" data-red-agent="${key}" ${checked?'checked':''}>${title}</label>`
const connection='AltLink связывает устройства в пределах 20 м при прямой видимости. Для городских сервисов нужен доступ к CitiNet.'
const reset='При перезагрузке Агент недоступен 5 минут. Она прерывает чужое воздействие. Без перезагрузки эффект длится до 24 часов.'
const modelName=m=>m.name+' · '+qualities[m.quality].toLowerCase()+' качество'
const caption=title=>`<summary>${title}${icon('chevron-down',15)}</summary>`
const electronics='Электроника/безопасность'
const bonusLine=a=>'Поиск информации +'+a.search+(a.style?' · Гардероб и стиль +'+a.style:'')
const course=h=>'Вдохновитель · к10 ('+h.agent.therapyRoll+') · курс '+courseDays(h)+' дн.'

export function agentReference(subject){
  return subject('Агент и САИИ',`<p>${connection} У внутренних моделей звук доступен сразу, для видео подключите Хирон или внешний экран. У Neuron есть своя проекция.</p>
    <p>Шаблон личности САИИ стоит 10–100 eb. Имя, голос и характер можно записать в разделе «Ещё» → «Агент». Interface · стр. 131–133.</p>`,
    {group:'Правила',related:['red/3/Проверки Агента','red/4/Поиск информации','red/10/agent','red/11/internalAgent']})+
    subject('Проверки Агента',`<p>${electronics} · проверка занимает минуту. С подходящими сведениями +2. Для удалённой проверки нужен Взломщик и видимый внешний Агент в пределах 20 м. Interface · стр. 134–135.</p>`,{
      group:'Правила',related:['red/4/'+electronics,'red/10/agentTool','red/3/Агент и САИИ'],
      full:['Качество\tПрямая СЛ\tУдалённая СЛ',...qualities.map((q,i)=>[q,accessDC.direct[i],accessDC.remote[i]].join('\t')),
        'Успех позволяет выполнить одну функцию. Базовая занимает ещё 3 секунды, основная — 1 минуту, защитная — 5 минут.',reset].join('\n')
    })+
    Object.entries(devices).filter(([,m])=>m.price).map(([id,m])=>subject(m.name,
      `<p>Поиск информации +2. ${m.tip||(m.internal?'Для видео нужен Хирон или внешний экран.':'')} Interface · стр. 137.</p>`,{
        group:'Модели',fields:{'Тип':m.internal?'Кибераудио · ПЧ 3':'Внешний Агент','Качество':qualities[m.quality],'Цена':m.price+' eb'},
        related:['red/3/Агент и САИИ','red/3/Проверки Агента','red/'+(m.internal?11:10)+'/'+id]
      })).join('')+
    Object.entries(apps).map(([id,a])=>subject(a.name,`<p>${a.tip} Interface · стр. ${a.page}.</p>`,{
      ...(a.sources?{source:['Interface Kr45n1y','Чёрный хром'],publication:`Interface Kr45n1y · стр. ${a.page} / Чёрный хром · стр. ${a.sources.black}`,lore:a.lore,alias:a.alias}:{}),
      group:'Приложения',fields:{'Цена':a.price?a.price+' eb':'Бесплатно'},
      related:['red/3/Агент и САИИ',...a.price?['red/10/'+id]:[]]
    })).join('')
}
function profileForm(p){
  const field=(id,title)=>`<label class="field"><span>${title}</span><input data-red-agent-note="${id}" value="${esc(p[id]||'')}" maxlength="${profileFields[id]}"></label>`
  return `<details data-agent-panel="profile">${caption('Личность САИИ')}
    <div class="redAgentRow redAgentProfile">${field('name','Имя')}${field('voice','Голос')}</div>
    <label class="field"><span>Характер и привычки</span><textarea rows="2" data-red-agent-note="traits" maxlength="${profileFields.traits}">${esc(p.traits||'')}</textarea></label>
    <small>Профиль сохраняется для этой модели. Шаблон за 10–100 eb учитывайте вручную.</small></details>`
}
function applications(h,a,d){
  const s=h.agent
  const paid=Object.entries(s.apps).map(([id,model])=>{
    const app=apps[id]
    if(model!==a.key)return `<div class="redAgentApp"><b>${app.name}</b><small>На устройстве · ${devices[model].name}</small>
      ${id==='alarmBox'&&a.device.internal?'<small>Нужен внешний Агент.</small>':action('move:'+id,'Перенести сюда','arrow-right')}</div>`
    let controls=app.sources?.black?blackControls(h,d,{id,key:id,agentApp:true}):''
    if(id==='inspirer'){
      const active=a.active.includes(id)
      controls=`<small>Месяц ${h.housing.month} · ${active?'оплачено':'подписка истекла'}</small>`+
        (!active?action('renew','Продлить · '+app.price+' eb','hand-coins',h.money<app.price):
          s.therapyRoll?'':action('therapy','Занимался час · 1к10'))
    }
    if(id==='husTool')controls=action('job','Заплати мне · 1к10','hand-coins')
    if(id==='alarmBox')controls=action('alarm',s.armed?'Снять с охраны':'Поставить на охрану · 5 мин','shield')+
      (s.armed?'<small>Охрана включена. Снимите при перемещении Агента.</small>':'')
    return `<div class="redAgentApp"><b>${app.name}</b><small>${app.tip}</small>${controls}</div>`
  }).join('')
  return `<div class="redAgentRow"><strong>Приложения</strong>${shop('apps','Установить')}</div>
    ${paid}${s.therapyRoll?`<p>${course(h)}</p>`:''}
    <details>${caption('Бесплатные приложения · 4')}${Object.values(apps).filter(a=>!a.price).map(a=>`<p><b>${a.name}</b> · ${a.tip}</p>`).join('')}</details>`
}
export function agentView(h,d,print=false){
  const a=d.gear.agent,s=h.agent,p=s.profiles[a.key]||{}
  if(print){
    if(!a.key&&!s.therapyRoll)return ''
    return `<div class="redAgent">${a.key?`<h4>${modelName(a.device)}</h4><p>${bonusLine(a)}</p>
      ${Object.keys(profileFields).filter(k=>p[k]).map(k=>`<p>${esc(p[k])}</p>`).join('')}
      ${a.active.map(id=>apps[id].name).join(' · ')}${s.armed?' · Охрана включена':''}`:''}
      ${s.therapyRoll?`<p>${course(h)}</p>`:''}</div>`
  }
  return `<details class="redAgent" data-agent-panel="main"><summary>${icon('binary',21)}<span>Агент<small>${a.device?.name||'Связь и приложения'}</small></span>${icon('chevron-down',16)}</summary>
    ${a.key?`<div class="redAgentStatus">
      ${a.available.length>1?select('selected','Активная модель',a.available.map(id=>option(id,devices[id].name,id===a.key)).join('')):''}
      <small>${a.device.internal?'Внутренний':'Внешний'} · ${qualities[a.device.quality].toLowerCase()} качество</small>
      <strong>${bonusLine(a)}</strong>
      ${!a.video?'<small>Только звук. Для видео нужен Хирон или внешний экран.</small>':''}
      ${check('outfit','Одежда по совету Агента · +2 к стилю',s.outfit)}
      ${d.gear.count.merlyn?check('watch','Merlyn на запястье · +1 к стилю',s.watch):''}
      </div>${profileForm(p)}${applications(h,a,d)}`:
      '<p>Купите Агент на Ночном рынке или подключите внутреннюю модель. Приложения и настройки сохраняются при смене устройства.</p>'}
    <div class="redAgentRow">${shop('devices','Агенты')}${action('scene','Проверки Агента','dices')}</div>
    <small>${connection}</small></details>`
}
export function saveProfile(h,d,el){
  const {key}=d.gear.agent,field=el.dataset.redAgentNote
  if(!key||!Object.hasOwn(profileFields,field))return
  const p=h.agent.profiles[key]??={}
  p[field]=el.value.slice(0,profileFields[field])
}

function scene(h,d){
  const tool=d.gear.count.agentTool
  const rank=installed(h.net,'whistle')&&d.ranks.netrunner
  return `<div class="redAgentScene">
    <p>${electronics} · основа ${d.bases[electronics]}${d.penalty?' · штраф −'+d.penalty:''}</p>
    ${select('quality','Качество чужого Агента',qualities.map((q,i)=>option(i,q+' · СЛ'+accessDC.direct[i]+' / '+accessDC.remote[i],i===1)).join(''))}
    ${check('intel','Есть подходящие сведения · +2')}
    ${tool?`${check('tool','При прямом доступе тоже использую Взломщик')}
      ${rank?`<small>Свисток для Обработки · Интерфейс +${rank} при использовании Взломщика.</small>`:''}
      ${check('visible','Внешний Агент в поле зрения, до 20 м')}`:'<small>Для удалённой проверки нужен Взломщик.</small>'}
    ${select('task','Одна функция при успехе',option(0,'Базовая · 3 секунды')+option(1,'Основная · 1 минута')+option(2,'Защитная · 5 минут'))}
    <div class="redAgentRow">${action('direct','Прямой доступ')}${action('remote','Удалённо','dices',!tool)}</div>
    <small>Проверка длится минуту. При прямом доступе с Взломщиком дополнительное снижение СЛ определяет рефери.</small>
    <h4>Обнаружение</h4>
    <div class="redAgentRow"><label class="field"><span>Итог чужой проверки</span><input type="number" min="1" data-red-agent="dc" inputmode="numeric"></label>
      ${action('detect','Обнаружить')}</div><small>${reset}</small>
    <p role="alert" class="redAlert"></p>
  </div>`
}
function rollScene(h,d,el,tools,mode){
  const panel=el.closest('.redAgentScene')
  const field=key=>panel.querySelector('[data-red-agent="'+key+'"]')
  const spec=agentCheck(d,{mode,quality:+field('quality').value,task:+field('task').value,dc:field('dc').valueAsNumber,
    intel:field('intel').checked,tool:field('tool')?.checked,visible:field('visible')?.checked,whistle:installed(h.net,'whistle')})
  if(spec.error){
    panel.querySelector('[role=alert]').textContent=spec.error
    return
  }
  const {base,dc,time}=spec
  tools.rollRedCheck({title:electronics+' · СЛ'+dc,base,dc,onResult:(roll,penalty)=>{
    const {total}=roll
    const success=total>dc
    const effect=mode==='detect'?success?'Вмешательство обнаружено. Личность и местонахождение остаются неизвестны.':'Следов вмешательства не найдено.':
      success?'Одна функция выполнена. Всего '+time+'. СЛ обнаружения '+total+'.':'Через 30 секунд САИИ предупреждает владельца.'
    tools.show('Проверка Агента',`<div class="diceResult row" role="status"><b>${total}</b><div>${checkFormula(base,penalty,roll)}</div></div>
      <p>СЛ${dc} · ${success?'Успех':'Провал'}. ${effect}</p>
      ${mode==='direct'&&field('tool')?.checked?'<p>Показана базовая СЛ. Учтите поправку рефери.</p>':''}
      <p>${reset}</p>${action('scene','К проверкам','arrow-left')}`)
  }})
}
export function changeAgent(h,d,el,tools){
  const s=h.agent,a=d.gear.agent
  const [op,id]=(el.dataset.redAgent||el.dataset.value).split(':')
  if(op==='scene')return tools.show('Проверки Агента',scene(h,d))
  if(['direct','remote','detect'].includes(op))return rollScene(h,d,el,tools,op)
  if(!a.key)return
  if(op==='selected'&&a.available.includes(el.value))s.selected=el.value
  else if(op==='outfit'||op==='watch'&&d.gear.count.merlyn)s[op]=el.checked
  else if(op==='move')return tools.done(assignApp(h,a,id,'move'))
  else if(op==='renew')return tools.done(renewInspirer(h,a)||'Подписка продлена · −50 eb')
  else if(op==='alarm'&&a.active.includes('alarmBox'))s.armed=!s.armed
  else if(op==='therapy'&&a.active.includes('inspirer')&&!s.therapyRoll){
    return tools.askDice('Вдохновитель · перед терапией',[{count:1,sides:10}],roll=>{
      s.therapyRoll=roll(10)
      s.usedInspirer=true
      tools.done(course(h))
    })
  }else if(op==='job'&&a.active.includes('husTool')){
    if(h.money>maxMoney-10)return tools.done('Недостаточно места в кошельке.')
    return tools.askDice('HusTool · поручение',[{count:1,sides:10}],roll=>{
      const face=roll(10)
      if(face>1)h.money+=10
      tools.done()
      tools.show('HusTool',`<div class="diceResult row" role="status"><b>${face}</b><div>${face===1?'Поручение сорвалось · 0 eb':'Выполнено · +10 eb'}</div></div>
        <p>Потрачено 30 минут плюс дорога.</p>${face===10?'<p class="redAlert">Неприятности · «Встречи в Найт-Сити», основная книга, стр. 417.</p>':''}`)
    })
  }else return
  tools.done()
}
