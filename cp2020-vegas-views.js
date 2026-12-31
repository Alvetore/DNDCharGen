import {esc,icon} from './views.js'
import {vegasScenes} from './cp2020-vegas-scenes.js'
import {vegasCast} from './cp2020-vegas-cast.js'
import {fold,npcRolls,refereeWindow} from './cp2020-referee-views.js'
import {crises,encounters,dailyProfit,schedule,deadline,clockTime,vegasClock} from './cp2020-vegas-referee.js'

const die=[{count:1,sides:10}]
const amount=value=>value.toLocaleString('ru-RU')+' eb'
function cards(entries,characters=false){
  return entries.map((entry,i)=>{
    const header=entries[i-1]?.group===entry.group?'':'<h3>'+esc(entry.group)+'</h3>'
    const fields=Object.entries(entry.fields).map(([k,v])=>`<p><b>${esc(k)}</b> · ${esc(v)}</p>`).join('')
    return header+fold((characters?'':(i+1)+' · ')+entry.name,
      `<small>С. ${entry.pages}</small><p>${esc(entry.brief)}</p>${characters?npcRolls(entry,i):''}<p>${esc(entry.full)}</p>${fields}`)
  }).join('')
}
function table(key,title,items){
  return `<div class="cpInset"><button type="button" data-random="${key}">${icon('dices')}${title} · 1к10</button>
    <div class="cpTotal" role="status"></div>
    ${fold('Все результаты','<ol>'+items.map(text=>'<li>'+esc(text)+'</li>').join('')+'</ol>')}</div>`
}
function eventsPanel(){
  return `<h3>Сцена 5 · с. 15</h3>
    <p>Раз в день Фиксер проверяет Удачу со сложностью 15. При неудаче погибает один распространитель.</p>
    <div class="cpPair">
      <label class="field"><span>Герои</span><input type="number" inputmode="numeric" min="1" data-heroes></label>
      <label class="field"><span>Распространители</span><input type="number" inputmode="numeric" min="0" data-dealers></label>
    </div>
    <div class="cpTotal" data-income role="status"></div>
    <small>Фиксера учитывайте среди героев один раз. Доля компании уже вычтена. Кризисы и залог учитывайте отдельно. Кошелёк героя не меняется.</small>
    ${table('crisis','Кризис дня',crises)}
    <h3>Сцена 8 · с. 21</h3>
    ${table('encounter','Встреча в здании',encounters)}`
}
function bindEvents(root,askDice){
  const heroes=root.querySelector('[data-heroes]'),dealers=root.querySelector('[data-dealers]')
  const calculate=()=>{
    const profit=dailyProfit(heroes.valueAsNumber,dealers.valueAsNumber)
    root.querySelector('[data-income]').textContent=profit===null?'Укажите число героев от 1 и распространителей от 0. Нужны целые числа.':
      'За день · ('+heroes.valueAsNumber+' + '+dealers.valueAsNumber+') × 30 − 300 = '+amount(profit)
  }
  heroes.oninput=dealers.oninput=calculate
  calculate()
  for(const button of root.querySelectorAll('[data-random]')){
    const crisis=button.dataset.random==='crisis'
    const result=button.nextElementSibling
    button.onclick=()=>askDice(crisis?'Кризис дня':'Встреча в здании',die,(roll,manual)=>{
      const face=roll(10),text=face+' · '+(crisis?crises:encounters)[face-1]
      if(!crisis||face!==2){result.textContent=text;return}
      const finish=roll=>{
        const n=roll(6)
        result.textContent=text+' Выпало '+n+'. Общий залог · '+amount(n*500)+'.'
      }
      if(manual)askDice('Сколько человек арестовано',[{count:1,sides:6}],finish)
      else finish(roll)
    })
  }
}
function clockPanel(){
  return `<h3>Сцена 7 · с. 19</h3>
    <div class="lvClock">
      <div class="between"><strong data-time></strong><span data-left></span></div>
      <input type="range" min="0" max="${deadline}" step="5" value="0" aria-label="Игровое время">
      <div class="between"><small>13:00</small><small>19:00</small><small>01:00</small></div>
      <div data-current role="status"></div>
      <div class="between wrapRow">
        <button type="button" class="small" data-prev>${icon('arrow-left')}Назад</button>
        <button type="button" class="small" data-next>Дальше${icon('arrow-right')}</button>
      </div>
    </div>
    <button type="button" data-signal></button>
    <div class="cpTotal" data-reinforcements role="status"></div>
    ${fold('Всё расписание',schedule.map(([at,title,detail])=>`<p><b>${clockTime(at)} · ${esc(title)}</b><br>${esc(detail)}</p>`).join(''))}`
}
function bindClock(root){
  const range=root.querySelector('[type=range]')
  const prev=root.querySelector('[data-prev]'),next=root.querySelector('[data-next]'),call=root.querySelector('[data-signal]')
  let signal=null
  function draw(){
    const t=range.valueAsNumber
    const {at,title,detail,previous,next:after,arrival}=vegasClock(t,signal)
    const time=clockTime(t),left=deadline-t
    range.setAttribute('aria-valuetext',time)
    root.querySelector('[data-time]').textContent=time
    root.querySelector('[data-left]').textContent=left?'Осталось '+Math.floor(left/60)+' ч '+left%60+' мин':'Время вышло'
    root.querySelector('[data-current]').innerHTML=`<b>${clockTime(at)} · ${esc(title)}</b><p>${esc(detail)}</p>`
    prev.disabled=previous===undefined
    next.disabled=after===undefined
    prev.onclick=()=>{range.value=previous;draw()}
    next.onclick=()=>{range.value=after;draw()}
    call.textContent=signal===null?'Дать сигнал в '+time:'Отменить сигнал в '+clockTime(signal)
    root.querySelector('[data-reinforcements]').textContent=signal===null?'Нео Отбросы прибудут через 30 минут после сигнала.':
      'Нео Отбросы · прибытие в '+clockTime(arrival)+'. '+(t<signal?'Сигнал ещё впереди.':t>=arrival?'Уже на месте.':'В пути ещё '+(arrival-t)+' мин.')
  }
  range.oninput=draw
  call.onclick=()=>{signal=signal===null?range.valueAsNumber:null;draw()}
  draw()
}

// Состояние Рефери принадлежит только этому диалогу. У панели нет доступа к герою.
export function vegasReferee({show,modal,askDice}){
  const sections=[
    ['scenes','Сцены',cards(vegasScenes)],
    ['cast','Персонажи','<small>Бонусы оружия уже включают навыки и оснащение. У пропущенных зон SP 0.</small>'+cards(vegasCast,true)],
    ['events','События',eventsPanel()],
    ['clock','Часы',clockPanel()]
  ]
  const root=refereeWindow({show,modal,askDice},'lv','Все рушится',sections,vegasCast)
  bindEvents(root,askDice)
  bindClock(root)
}
