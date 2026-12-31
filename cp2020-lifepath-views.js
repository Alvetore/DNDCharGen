import {button,esc,icon,option} from './views.js'
import {euOrigins} from './cp2020-europe.js'
import {lifeParts,lifeYears,lifeEntry,lifeNotes} from './cp2020-lifepath.js'

function controls(entry){
  return entry.rolls.map(({label,sides,face,options},i)=>`<label class="field">
    <span>${esc(label)} · 1к${sides}</span><select data-die="${i}">
      ${Array.from({length:sides},(_,j)=>option(j+1,options?(j+1)+' · '+options[j]:j+1,face)).join('')}
    </select></label>`).join('')
}
function result(entry){
  const language=entry.languages?`<label class="field"><span>Родной язык · +8</span>
    <select data-language>${entry.languages.map(name=>option(name,name,entry.language)).join('')}</select></label>`:''
  const portrait=entry.portrait===undefined?'':`<label class="euCheck">
    <input type="checkbox" data-portrait ${entry.portrait?'checked':''}>Портрет · облик и характер</label>`
  return `<p class="cpText" aria-live="polite">${esc(entry.text)}</p>${language}${portrait}`
}
function group(title,ids){
  return `<section class="cpFields">
    <label class="euCheck"><input data-group type="checkbox" checked><span>${title}</span></label>
    ${ids.map(id=>{
      const label=lifeParts[id]||'Возраст · '+id
      return `<article class="cpInset" data-life="${id}">
        <div class="between"><label class="euCheck"><input type="checkbox" data-include checked><span>${label}</span></label>
          <button type="button" class="small plain" data-reroll aria-label="Перебросить · ${label}" title="Перебросить">${icon('dices')}<span>Перебросить</span></button>
        </div><div data-result></div>
        <details><summary aria-label="Броски · ${label}">Броски ${icon('chevron-down')}</summary><div class="cpPair"></div></details>
      </article>`
    }).join('')}
  </section>`
}

export function lifePath(h,{show,modal,render,toast,dice}){
  const years=lifeYears(h.age)
  show('Жизненный путь',`<div class="cpLife cpFields">
    <small>Основная книга · с. 33–39${h.euOrigin?' · '+esc(euOrigins.get(h.euOrigin))+' · с. 178':''}</small>
    <div>Отметьте, что добавить к записям героя. В «Бросках» можно ввести свои результаты. Деньги, характеристики и навыки меняйте вручную вместе с Рефери.</div>
    ${years.length?'':'<small>Чтобы разыграть события по годам, укажите в конструкторе возраст от 17 лет.</small>'}
    ${group('Герой',Object.keys(lifeParts))}
    ${years.length?group('События по годам · '+years.length,years):''}
    <div class="modalFoot">
      <small role="status"></small>
      <div class="row wrapRow"><button type="button" class="primary" data-apply>Добавить выбранное</button>${button('close','Отмена','','plain')}</div>
    </div>
  </div>`)
  const root=modal.querySelector('.cpLife')
  modal.addEventListener('close',()=>root.remove(),{once:true})
  const apply=root.querySelector('[data-apply]')
  const status=root.querySelector('[role=status]')
  const entries=new Map()
  function selection(){
    return lifeNotes(h,[...root.querySelectorAll('[data-include]:checked')].map(box=>entries.get(box.closest('article'))))
  }
  function update(){
    for(const section of root.querySelectorAll('section')){
      const all=section.querySelector('[data-group]')
      const checked=section.querySelectorAll('[data-include]:checked').length
      all.checked=checked===section.querySelectorAll('[data-include]').length
      all.indeterminate=checked>0&&!all.checked
    }
    const {count,error}=selection()
    status.classList.toggle('cpAlert',!!error)
    status.textContent=error||(count?'Новых записей · '+count:'Нет новых записей для добавления.')
    apply.disabled=!count
  }
  for(const card of root.querySelectorAll('article')){
    const key=card.dataset.life
    const id=Object.hasOwn(lifeParts,key)?key:Number(key)
    const details=card.querySelector('details')
    const grid=details.querySelector('.cpPair')
    function draw(previous){
      const entry=lifeEntry(h,id,dice,previous)
      entries.set(card,entry)
      card.querySelector('[data-result]').innerHTML=result(entry)
      if(details.open)grid.innerHTML=controls(entry)
    }
    // Не создаём сотни скрытых списков для героев с длинной биографией.
    details.ontoggle=()=>{grid.innerHTML=details.open?controls(entries.get(card)):''}
    card.querySelector('[data-reroll]').onclick=()=>{
      draw()
      update()
    }
    card.onchange=({target})=>{
      const entry=entries.get(card)
      let focus
      if(target.hasAttribute('data-die')){
        const i=Number(target.dataset.die)
        entry.rolls[i].face=Number(target.value)
        focus='[data-die="'+i+'"]'
      }else if(target.hasAttribute('data-language')){
        entry.language=target.value
        focus='[data-language]'
      }else if(target.hasAttribute('data-portrait')){
        entry.portrait=target.checked
        focus='[data-portrait]'
      }else return
      draw(entry)
      card.querySelector(focus)?.focus()
    }
    draw()
  }
  root.onchange=({target})=>{
    if(target.hasAttribute('data-group')){
      for(const box of target.closest('section').querySelectorAll('[data-include]'))box.checked=target.checked
    }
    update()
  }
  apply.onclick=()=>{
    const {changes,count}=selection()
    if(!count)return update()
    Object.assign(h,changes)
    modal.close()
    render()
    toast('Жизненный путь дополнен. Новых записей · '+count)
  }
  update()
}
