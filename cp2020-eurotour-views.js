import {button,esc,icon,option} from './views.js'
import {skills,roles} from './cp2020-data.js'
import {skillBase} from './cp2020.js'
import {euPlaces} from './cp2020-europe.js'
import {catalog} from './cp2020-market.js'
import {tourCrew} from './cp2020-eurotour-crew.js'
import {tourLength,tourText,tourNumbers,tourTravel,tourShows,applyShow,createTour,audienceLimit,fareCents,tourSummary} from './cp2020-eurotour.js'

const read=(key,label)=>button('read',label,'book-open','plain cpRead','cp2020/'+key)
const places=[...euPlaces].sort((a,b)=>a[1].name.localeCompare(b[1].name,'ru'))
const location=e=>[euPlaces.get(e.place)?.name,e.venue].filter(Boolean).join(' · ')
const fare=e=>e.travel&&e.km?catalog.get(e.travel).name+' · '+e.km+' км · '+fareCents(e)/100+' eb':''
function summary(tour){
  const {done,km,cost}=tourSummary(tour)
  return `Завершено ${done} из ${tourLength} · В пути ${km} км · Смета ${cost} eb`
}
function audience(h,count){
  const limit=audienceLimit(h)
  const size=count?'Зрителей · '+count:''
  if(!limit)return size
  const range='Харизматическое лидерство · от 10 до '+limit+' человек'
  if(!count)return range
  return size+' · '+range+(count<10?' · Слишком мало слушателей':count>limit?' · Выберите часть зала':' · В пределах способности')
}
function paper(tour){
  if(!tour)return ''
  const entries=tour.episodes.map((e,i)=>{
    const text=[location(e),e.task,fare(e),e.audience?'Зрителей · '+e.audience:'',e.notes].filter(Boolean)
    if(!e.done&&!text.length)return ''
    return `<p class="cpText"><strong>${i+1}${e.done?' · Завершён':''}</strong>${text.length?' · '+esc(text.join('\n')):''}</p>`
  }).join('')
  return entries?`<h4>Евротур · эпизод ${tour.current}</h4><p class="etSummary">${summary(tour)}</p>${entries}`:''
}

export function eurotour(h,print,d){
  const tour=h.eurotour
  if(print)return paper(tour)
  const e=tour?.episodes[tour.current-1],place=euPlaces.get(e?.place)
  const crew=tourCrew[h.role],crowd=audience(h,e?.audience)
  const checks=d?crew.skills.filter(k=>k!=='charismaticLeadership'||audienceLimit(h)).map(k=>
    button('cpRoll',skills[k].name+' · '+skillBase(h,d,k),'dices','small',k)).join(''):''
  return `<details data-cp-group="eurotour" class="cpTour"${tour?' open':''}>
    <summary>Евротур · ${e?'Эпизод '+tour.current+' из '+tourLength:'Джек Энтропия'}${icon('chevron-down')}</summary>
    <div class="cpFields">
      ${e?`<div class="cpInset"><strong>${esc(location(e)||'Эпизод '+tour.current)}${e.done?' · Завершён':''}</strong>
        ${e.task?'<p class="cpText">'+esc(e.task)+'</p>':''}
        ${e.notes?'<p class="cpText">'+esc(e.notes)+'</p>':''}
        <small>${summary(tour)}</small></div>`:'<p>Запишите, куда едет команда Джека, кто встречает группу и за что отвечает герой.</p>'}
      ${button('cpTour','Журнал и маршрут','notebook-pen')}
      ${e?.travel&&e.km?button('cpMarket','К билету · '+fare(e),'coins','small',e.travel,'data-qty="'+e.km+'"'):''}
      <div class="row wrapRow">
        ${place?read('europe/'+place.id,place.name):''}
        ${read('eurotour/start','О туре')}${read('eurotour/programme','Афиша 2021')}${read('eurotour/contract','Контракт')}
        ${read('eurotour/staff','Команда')}${read('eurotour/travel','Проезд и документы')}
        ${read('eurotour/crew-'+h.role,roles[h.role].name+' в команде')}
      </div>
      ${d?.salary?`<small>Оклад за месяц · ${d.salary} eb · Проживание за счёт тура${d.rank>=7?' · Люкс':''}</small>`:''}
      ${crowd?`<div class="cpInset">${esc(crowd)}</div>`:''}
      ${checks?`<div class="cpActions">${checks}</div><small>Сложность и расход удачи задаются в разделе «Проверки».</small>`:''}
      ${button('cpTourReferee','Рефери · спойлеры','book-marked')}
    </div>
  </details>`
}

function episodeForm(h,tour){
  const e=tour.episodes[tour.current-1]
  const number=(key,label)=>`<label class="field"><span>${label}</span>
    <input data-et="${key}" type="number" inputmode="numeric" min="0" max="${tourNumbers[key]}" step="1" value="${e[key]||''}" placeholder="0"></label>`
  const text=(key,label,rows)=>`<label class="field"><span>${label}</span>
    <textarea data-et="${key}" maxlength="${tourText[key]}" rows="${rows}">\n${esc(e[key])}</textarea></label>`
  return `<label class="field"><span>Афиша 2021 · заполнить место и площадку</span>
    <select data-show-date>
      <option value=""></option>
      ${tourShows.map(({date,city,venue},i)=>option(i,date+' · '+city+' · '+venue,'')).join('')}
    </select></label>
  <div class="cpPair">
    <label class="field"><span>Страна или город</span><select data-et="place">
      ${option('','Выберите место',e.place)}${places.map(([id,p])=>option(id,p.name,e.place)).join('')}</select></label>
    <label class="field"><span>Площадка или точка встречи</span>
      <input data-et="venue" maxlength="${tourText.venue}" value="${esc(e.venue)}"></label>
  </div>
  ${text('task','Задача героя',2)}
  <button type="button" class="small" data-propose>Подставить идею Кузницы · ${roles[h.role].name}</button>
  <div class="etTravel">
    <label class="field"><span>Проезд к месту</span><select data-et="travel">
      ${option('','Без расчёта',e.travel)}${tourTravel.map(id=>option(id,catalog.get(id).name,e.travel)).join('')}</select></label>
    ${number('km','Путь, км')}${number('audience','Зрители')}
  </div>
  <div class="cpTotal" data-estimate role="status"></div>
  ${text('notes','Контакты и итоги эпизода',3)}
  <label class="euCheck"><input data-et="done" type="checkbox"${e.done?' checked':''}>Эпизод завершён</label>`
}

// Записи и выбранный эпизод сохраняются у героя. Открытие окна само по себе ничего не создаёт.
export function tourJournal(h,{show,modal,save,render}){
  const tour=h.eurotour||createTour()
  show('Евротур · журнал героя',`<div class="cpFields etJournal">
    <div class="etEpisodes" role="group" aria-label="Эпизоды тура">
      ${tour.episodes.map((_,i)=>`<button type="button" data-episode="${i+1}"></button>`).join('')}
    </div>
    <div class="cpFields" data-episode-form></div>
    <div class="cpInset" data-tour-summary></div>
    <small>Записи сохраняются автоматически. Смета рассчитана на одного человека по тарифам Европы. Для покупки билета откройте его на листе.</small>
    ${button('close','Готово','check','primary')}
  </div>`)
  const root=modal.querySelector('.etJournal'),form=root.querySelector('[data-episode-form]')
  const buttons=root.querySelectorAll('[data-episode]')
  let changed=false
  function persist(){
    changed=true
    h.eurotour=tour
    save()
  }
  function update(){
    const e=tour.episodes[tour.current-1]
    for(const [i,b] of buttons.entries()){
      const row=tour.episodes[i]
      b.setAttribute('aria-pressed',String(i+1===tour.current))
      b.setAttribute('aria-label','Эпизод '+(i+1)+(row.done?' · завершён':'')+' · '+(location(row)||'без места'))
      b.textContent=(row.done?'✓ ':'')+(i+1)
    }
    form.querySelector('[data-propose]').hidden=!!e.task
    const showDate=form.querySelector('[data-show-date]')
    showDate.disabled=!!(e.place||e.venue)
    showDate.options[0].textContent=showDate.disabled?'Очистите оба поля для выбора':'Выберите концерт или введите вручную'
    form.querySelector('[data-et=km]').disabled=!e.travel
    form.querySelector('[data-estimate]').textContent=[fare(e)||(e.travel?'Укажите расстояние':'Без расчёта проезда'),audience(h,e.audience)].filter(Boolean).join(' · ')
    root.querySelector('[data-tour-summary]').textContent=summary(tour)
  }
  function edit(){
    form.innerHTML=episodeForm(h,tour)
    form.querySelector('[data-propose]').onclick=()=>{
      const task=form.querySelector('[data-et=task]')
      if(task.value)return
      task.value=tourCrew[h.role].task
      task.dispatchEvent(new Event('input',{bubbles:true}))
      task.focus()
    }
    update()
  }
  form.oninput=event=>{
    const input=event.target,key=input.dataset.et
    if(!key)return
    if(!input.validity.valid){
      form.querySelector('[data-estimate]').textContent='Введите целое число от 0 до '+input.max+'. Сохранено предыдущее значение.'
      return
    }
    const e=tour.episodes[tour.current-1]
    e[key]=input.type==='checkbox'?input.checked:input.type==='number'?Number(input.value):input.value
    persist()
    update()
  }
  form.onchange=event=>{
    const input=event.target
    if(input.hasAttribute('data-show-date')){
      const e=tour.episodes[tour.current-1]
      if(input.value!==''&&applyShow(e,Number(input.value))){
        form.querySelector('[data-et=place]').value=e.place
        form.querySelector('[data-et=venue]').value=e.venue
        input.value=''
        persist()
        update()
        form.querySelector('[data-et=venue]').focus()
      }
      return
    }
    if(input.validity.valid)return
    input.value=tour.episodes[tour.current-1][input.dataset.et]||''
    update()
  }
  for(const button of buttons)button.onclick=()=>{
    if(tour.current===Number(button.dataset.episode))return
    tour.current=Number(button.dataset.episode)
    persist()
    edit()
  }
  modal.addEventListener('close',()=>{
    root.remove()
    if(changed)render()
  },{once:true})
  edit()
}
