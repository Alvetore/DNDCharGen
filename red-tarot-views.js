import {button,icon} from './views.js'
import {arcana,drawTarot,nextTarotSession,tarotTrigger} from './red-tarot.js'

const rules='Вместо обычной критической травмы вытяните карту при трёх или более шестёрках на кубах урона. Нужна атака по одной цели. Оба участника должны быть способны получить критическую травму. Атаки по области и бой с дронами не подходят.'
const cycle='На всю группу доступна одна карта за сессию. Ведите общую колоду на одном листе. Тасуйте её заново только после всех 22 карт.'
const wounds='За каждую травму карты цель теряет 5 ПЗ напрямую, если в эффекте не указано иное.'
const injuryDamage=card=>{
  if(card.id===0)return 'Без имплантов цель теряет ещё 5 ПЗ за травму.'
  if(card.id===2)return 'Сразу снимите 5 ПЗ за травму.'
  if(card.id===3)return 'Каждая следующая критическая травма отнимает 5 ПЗ напрямую.'
  if(card.id===17)return 'В контактном бою цель теряет ещё 10 ПЗ за две травмы.'
  if([4,9,12,14,15,18,20].includes(card.id))return 'Две травмы · ещё 10 ПЗ напрямую.'
  return ''
}
const action=(op,title,symbol,style='small')=>button('redTarot',title,symbol,style,op)
const label=card=>card.number+' · '+card.name

export function tarotReference(subject){
  return subject('Таро Найт-Сити',`<p>${rules}</p><p>${cycle}</p><p>${wounds}</p>
    <p>Если в вашей колоде Сила и Справедливость поменялись номерами, выбирайте их по названию. Interface · стр. 13–16.</p>`,
    {related:['red/5/Критическая травма']})+
    arcana.map(card=>subject(label(card),`<p>${card.effect}</p><small>Interface · стр. ${card.page}</small>`,{
      fields:{'Колода':'Старшие арканы','Условие':'Три и более шестёрки урона по одной цели'},
      full:[injuryDamage(card),card.roll&&card.roll+' · 3к6.',cycle].filter(Boolean).join('\n'),
      related:['red/2/Таро Найт-Сити','red/5/Критическая травма']
    })).join('')
}

// Знак аркана внутри линз и печатных дорожек терминала.
function glyph(card){
  return `<svg class="redArcanaArt" viewBox="0 0 96 128" fill="none" stroke="currentColor" aria-hidden="true">
    <path d="M8 1H80L95 16V120L88 127H16L1 112V8Z M8 28V12L12 8H34 M62 120H84L88 116V100"/>
    <path class="redArcanaAccent" d="M35 2H65L60 7H30Z M61 126H31L36 121H66Z M6 35V54L12 60V41Z M90 93V74L84 68V87Z"/>
    <path d="M48 13L84 64L48 115L12 64Z M7 92H15L27 80 M89 36H81L69 48 M48 13V34 M48 115V94"/>
    <circle cx="48" cy="64" r="31" stroke-dasharray="1 3" stroke-width="4"/>
    <circle cx="48" cy="64" r="24"/>
    <use href="./assets/icons.svg#${card.icon}" x="33" y="49" width="30" height="30" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>
    <path class="redArcanaAccent" d="M48 14L53 24H43Z M48 114L43 104H53Z"/>
  </svg>`
}
function reveal(card,total){
  const strength=card.id===8&&Number.isSafeInteger(total)&&total>0
  return `<article class="redArcana" aria-live="polite">
    <div class="redArcanaTop">${glyph(card)}<div>
      <small>Таро Найт-Сити</small><h4>${label(card)}</h4><small>Interface · стр. ${card.page}</small>
    </div></div>
    <p>${card.effect}</p>
    ${strength?`<strong>До брони · ${total} + 25 = ${total+25}</strong>`:''}
    ${card.roll?`<div class="redTarotRoll">${action('roll',card.roll+' · 3к6','dices')}<output aria-live="polite"></output></div>`:''}
    <small>${injuryDamage(card)} Учтите последствия на листах участников.</small>
  </article>`
}

function picker(state,manual,total){
  const seen=new Set(state.order.slice(0,state.seen))
  return `<div class="redTarotPrompt" data-total="${Number.isSafeInteger(total)?total:''}">
    <label class="redDeflect"><input type="checkbox" required data-red-tarot="eligible">
      ${manual?'Выпало 3+ шестёрки урона. ':''}Одна цель, оба участника могут получить критическую травму</label>
    <label class="select"><select data-red-tarot="card" aria-label="Как вытянуть аркан">
      <option value="">Верхняя карта</option>
      <optgroup label="Карта из своей колоды">${arcana.filter(card=>!seen.has(card.id)).map(card=>
        `<option value="${card.id}">${label(card)}</option>`).join('')}</optgroup>
    </select>${icon('chevron-down',16)}</label>
    ${action('draw','Вытянуть карту','layers','primary small')}
  </div>`
}
export function tarotPrompt(state,values,ordinary,area=false,total){
  if(!tarotTrigger(state,values,area))return ordinary
  return `<section class="redTarot redTarotHit">
    <strong>Таро Найт-Сити · ${values.filter(n=>n===6).length} × 6</strong>
    <p>Карта заменит обычную критическую травму. Только одна за сессию.</p>
    ${picker(state,false,total)}
    <details><summary>Если Таро не подходит ${icon('chevron-down',16)}</summary>${ordinary}</details>
  </section>`
}

export function tarotView(h,print=false){
  const s=h.tarot
  const card=s?.used&&arcana[s.order[s.seen-1]]
  const remaining=arcana.length-(s?.seen||0)
  if(print)return s?.enabled?`<div class="redTarot"><h4>Таро Найт-Сити</h4>
    ${card?`<b>${label(card)}</b> · ${card.effect} ${injuryDamage(card)}`:'Карта ещё не вытянута.'}
    <small>В колоде осталось ${remaining} из ${arcana.length}.</small></div>`:''
  return `<section class="redTarot">
    <div class="redTarotLine"><h4>Таро Найт-Сити</h4>${action('toggle',s?.enabled?'Отключить':'Включить','layers')}</div>
    ${s?.enabled?`<div class="redTarotLine"><b>${card?'Аркан сессии':'Карта доступна'}</b><span>Осталось ${remaining} / ${arcana.length}</span></div>
      ${card?reveal(card)+action('session','Новая сессия','rotate-cw','small wide'):
        `<details><summary>Вытянуть после броска за столом ${icon('chevron-down',16)}</summary>${picker(s,true)}</details>`}
      <small>${cycle}</small>`:'<small>Опциональное правило · Interface, стр. 13–16.</small>'}
    <details><summary>Когда тянуть карту ${icon('chevron-down',16)}</summary>
      <p>${rules}</p><p>${wounds}</p>${s?.enabled?'':`<p>${cycle}</p>`}
    </details>
  </section>`
}

export function changeTarot(h,target,tools){
  const state=h.tarot,op=target.dataset.value
  if(op==='toggle'){
    state.enabled=!state.enabled
    return tools.done()
  }
  if(!state.enabled)return
  if(op==='session'&&state.used){
    nextTarotSession(state)
    return tools.done(state.seen?'Новая сессия · порядок колоды сохранён':'Все арканы сыграны · новая колода')
  }
  if(op==='roll'&&state.used){
    const card=arcana[state.order[state.seen-1]]
    const output=target.closest('.redTarotRoll')?.querySelector('output')
    if(!card.roll||!output)return
    return tools.askDice(card.roll,[{count:3,sides:6}],roll=>{
      const dice=[roll(6),roll(6),roll(6)]
      output.textContent=dice.join(' + ')+' = '+dice.reduce((a,b)=>a+b)
    })
  }
  if(op!=='draw'||state.used)return
  const panel=target.closest('.redTarotPrompt')
  const confirmed=panel?.querySelector('[data-red-tarot=eligible]')
  if(!confirmed?.reportValidity())return
  const choice=panel.querySelector('[data-red-tarot=card]').value
  const card=drawTarot(state,confirmed.checked,choice===''?undefined:Number(choice))
  if(!card)return
  const hit=panel.closest('.redTarotHit')
  // Оставляем рядом с арканом исходный урон и убираем альтернативный бросок травмы.
  if(hit)hit.innerHTML=reveal(card,Number(panel.dataset.total))
  tools.done()
}
