import {button,ib,esc,icon} from './views.js'
import {dice} from './rules.js'
import {customAnswer,lifeAnswer,lifeTextLimit} from './red-lifepath.js'

// «Бегущие по Грани», стр. 19–24. Повторяющиеся грани объединяются
// только в списке выбора. Регион определяется суммой двух независимых к6.
function row(key,label,faces){
  const options=[...new Set(faces)]
  const rolls=faces.map(value=>options.indexOf(value))
  const draw=roll=>rolls[key==='region'?roll(6)+roll(6)-2:roll(faces.length)-1]
  return {key,label,options,draw,die:key==='region'?'2к6':'к'+faces.length}
}
const groups=[
  {title:'Происхождение и личность',rows:[
    row('region','Культурное происхождение',[
      'Южная Америка','Центральная Америка','Северная Америка','Западная Европа','Восточная Европа',
      'Ближний Восток / Северная Африка','Чёрная Африка','Южная Азия','Юго-Восточная Азия','Восточная Азия','Океания / Тихоокеанские острова'
    ]),
    row('personality','Личность',[
      'Застенчивый и скрытный','Мятежный, антисоциальный и жестокий','Высокомерный, гордый и отчуждённый',
      'Капризный, опрометчивый и упрямый','Придирчивый, суетливый и нервный','Стабильный и серьёзный',
      'Глупый и пушистый','Подлый и обманчивый','Интеллектуальный и отстранённый','Дружелюбный и общительный'
    ])
  ]},
  {title:'Личный стиль',rows:[
    row('clothes','Стиль одежды',['Энтропизм','Китч','Нео-Милитаризм','Нео-Китч','Номад Лэзерс','Высокая мода']),
    row('hair','Длина и стиль волос',['Классический ирокез','Короткие и уложенные','Короткие и неухоженные','Бритый налысо','Длинные и уложенные','Длинные и неухоженные']),
    row('color','Цвет и украшения',['Многоцветный','Один яркий цвет','Натуральный цвет','Нежные оттенки','С украшениями','Разный каждый день'])
  ]},
  {title:'Мотивация и отношения',rows:[
    row('value','Ценности',['Деньги','Честь','Твоё слово','Честность','Образование','Месть','Любовь','Сила','Семья','Дружба']),
    row('attitude','Отношение к людям',[
      'Нейтрально к большинству','Большинство нравятся','Ненавидишь большинство','Люди — инструменты, их можно использовать',
      'Люди — препятствия на твоём пути','Каждый человек уникален','Большинство — отбросы','Сложно привязываться к людям',
      'Слишком быстро влюбляешься','Дорожишь каждой жизнью'
    ])
  ]},
  {title:'Прошлое и цели',rows:[
    row('family','Семейное прошлое',[
      'Корпоративные руководители','Корпоративные менеджеры','Корпоративные рабочие','Кочевники','Бандиты',
      'Из Боевой зоны','Городские бездомные','Крысы из мегабашни','Бегущие по Грани','Кто угодно'
    ]),
    row('childhood','Окружение в детстве',[
      'На улице без присмотра взрослых','В особняке, небоскрёбе или другом безопасном месте','В кочующей стае',
      'В сквоте в центре Боевой зоны','В мегабашне корпорации или правительства','В небольшом доме или городской квартире'
    ]),
    row('crisis','Кризис',[
      'Из-за предательства твоя семья потеряла всё','Тебя или семью изгнали из родного дома','Все родные умерли или исчезли',
      'Ты унаследовал вражду','Ты в долгах из-за своих поступков или семьи','Тебя разыскивают копы'
    ]),
    row('goal','Жизненная цель',[
      'Исправить свою ошибку','Добиться власти и контроля','Всё бросить и выйти из игры',
      'Искупить постыдный поступок из прошлого','Слава и деньги, Чумба!','Защитить любимых любыми способами'
    ])
  ]}
]
const roles=['Нет','Фиксер','Медтех','Техник','Нет','Кочевник','Рокер','Соло','Нетраннер','Нет']
const circles=['Житель Боевой зоны','Взбирается по корпоративной лестнице','Бегущие по Грани',
  'Группа экстренного реагирования / медперсонал','Участник банды','Государственный служащий','Сотрудник NCPD',
  'Новости и развлечения','Член стаи кочевников','Работник розничной торговли']
for(const [key,title,singular,relations] of [
  ['friends','Друзья','Друг',[
    'Бывшая любовь, с которой вы остались в хороших отношениях','Тот, с кем ты вырос','Наставник или родительская фигура',
    'Бывший босс','Старый враг или соперник, с которым ты помирился','Тот, с кем у тебя общее хобби'
  ]],
  ['enemies','Враги','Враг',[
    'Бывший друг или любовник','Враг из детства','Старый босс, который тебя предал','Один из родственников',
    'Бывший партнёр или коллега','Загадочная фигура, о которой ты даже не подозреваешь'
  ]]
]){
  groups.push({title,rows:[row(key,title,['Нет','1','1','1','1','2'])]})
  for(let n=1;n<=2;n++){
    const id=key+n
    groups.push({title:singular+' '+n,contact:key,n,rows:[
      row(id,'Отношения',relations),row(id+'Role','Роль',roles),row(id+'Circle','Круг общения',circles)
    ]})
  }
}
groups.push({title:'Трагичный роман',rows:[row('romance','Трагичный роман',[
  'Твоя любовь погибла от несчастного случая или убийства','Твоя любовь таинственно исчезла',
  'Между вами встала личная цель или вендетта','Твою любовь заключили в тюрьму или сослали',
  'Тебя оставили ради другого человека','У тебя не было любви'
])]})

const active=(group,answers)=>!group.contact||answers[group.contact]>=group.n
export function rollEdgeLife(roll=dice,previous={},reroll){
  const answers={}
  for(const group of groups)if(active(group,answers))for(const {key,options,draw} of group.rows){
    const index=previous[key]
    answers[key]=key!==reroll&&(Number.isInteger(index)&&options[index]!==undefined||lifeTextLimit(key)&&customAnswer(index))?index:draw(roll)
  }
  return answers
}
export function edgeLifeText(answers){
  const lines=['Становление · Бегущие по Грани']
  for(const group of groups)if(active(group,answers)){
    const values=group.rows.map(({key,label,options})=>label+' · '+lifeAnswer(options,answers[key]))
    if(group.contact)lines.push(group.title+' — '+values.join(', '))
    else lines.push(...values)
  }
  return lines.join('\n')
}
export function edgeLife(h){
  if(!h.edge?.enabled)return ''
  return `<div class="row wrapRow">${button('redEdgeLife','Добавить историю 2070-х','dices','','open')}
    <small>Бегущие по Грани · стр. 19–24</small></div>`
}
function field({key,label,options,die},answers,title){
  const name=title?title+' · '+label:label
  return `<div class="redLifeRow"><label class="field"><span>${esc(label)} · ${die}</span>
    <span class="select"><select data-red-edge-life="${key}" aria-label="${esc(name)}">
      ${answers[key]===undefined?'<option value="" selected disabled hidden></option>':''}
      ${options.map((text,i)=>`<option value="${i}" ${i===answers[key]?'selected':''}>${esc(text)}</option>`).join('')}
      ${lifeTextLimit(key)?'<option value="custom">Свой вариант</option>':''}
    </select>${icon('chevron-down',15)}</span></label>
    ${ib('redEdgeLife','dices','Перебросить · '+name,key)}
    ${lifeTextLimit(key)?`<input hidden data-red-edge-text="${key}" maxlength="${lifeTextLimit(key)}" aria-label="${esc(name)} · свой вариант" placeholder="Свой вариант">`:''}</div>`
}
function preview(h,answers){
  const text=edgeLifeText(answers)
  const story=h.story?h.story+'\n\n'+text:text
  const over=story.length-6000
  return {story,html:`<label class="field"><span>Предпросмотр</span>
      <textarea readonly rows="10">${esc(text)}</textarea></label>
    <small>История добавится в конец поля «Становление». Ответы в анкете и заметки останутся без изменений.</small>
    ${over>0?`<p class="redAlert" role="alert">В поле «Становление» не хватает места. Освободите ещё ${over} зн.</p>`:''}`}
}
function dialog(h,answers){
  const {html,story}=preview(h,answers)
  return `<div data-edge-story><div data-edge-preview>${html}</div>
    <details class="redLife"><summary>Выбрать ответы или перебросить по одному ${icon('chevron-down',16)}</summary>
    ${groups.map(group=>`<section class="redLifeGroup" ${active(group,answers)?'':'hidden'}>
      <h4>${group.title}</h4><div class="redLifeGrid">
        ${group.rows.map(row=>field(row,answers,group.contact&&group.title)).join('')}
      </div></section>`).join('')}
    </details>
    <div class="modalFoot row wrapRow">${button('redEdgeLife','Перебросить всё','dices','','reroll')}
      ${button('redEdgeLife','Добавить в биографию','plus','primary','add',story.length>6000?'disabled':'')}</div></div>`
}
export function changeEdgeLife(h,target,tools){
  if(!h.edge?.enabled)return
  const action=target.dataset.value
  if(action==='open')return tools.show('Становление 2070-х',dialog(h,rollEdgeLife()))
  const panel=target.closest('[data-edge-story]')
  if(!panel)return
  const previous={}
  const fields=panel.querySelectorAll('[data-red-edge-life]')
  // Сохранённые в диалоге ответы вернутся при увеличении числа друзей или врагов.
  for(const el of fields)if(el.value!==''){
    const key=el.dataset.redEdgeLife
    if(el.value==='custom')previous[key]={text:panel.querySelector('[data-red-edge-text="'+key+'"]').value}
    else if(action!=='reroll')previous[key]=Number(el.value)
  }
  const answers=rollEdgeLife(dice,previous,action)
  const {story,html}=preview(h,answers)
  if(action==='add'&&story.length<=6000){
    h.story=story
    target.closest('dialog').close()
    return tools.done('Становление добавлено в биографию.')
  }
  for(const el of fields){
    const index=answers[el.dataset.redEdgeLife]
    el.closest('section').hidden=index===undefined
    if(index!==undefined)el.value=customAnswer(index)?'custom':String(index)
    const input=el.closest('.redLifeRow')?.querySelector?.('[data-red-edge-text]')
    if(input){
      input.hidden=!customAnswer(index)
      if(!input.hidden&&el===target)input.focus()
    }
  }
  panel.querySelector('[data-edge-preview]').innerHTML=html
  panel.querySelector('[data-value="add"]').disabled=story.length>6000
}
