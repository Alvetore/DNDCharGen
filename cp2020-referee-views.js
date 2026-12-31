import {esc,icon} from './views.js'

export const fold=(label,content)=>`<details><summary>${esc(label)}${icon('chevron-down')}</summary>${content}</details>`
export function npcRolls(npc,index){
  if(npc.initiative==null)return '<small>В книге недостаточно данных для боевых бросков.</small>'
  const roll=(key,label)=>`<button type="button" class="small" data-npc="${index}" data-roll="${key}">${icon('dices',16)}${label}</button>`
  return `<div class="cpActions">
    ${roll('initiative','Инициатива +'+npc.initiative)}
    ${npc.accelerated?roll('accelerated',esc(npc.speedware||'Сандевистан')+' +'+npc.accelerated):''}
    ${roll('save','Спасбросок ≤ '+npc.save)}
    <b>МТЕЛ ${npc.btm>0?npc.btm+'*':npc.btm}</b>
  </div><div class="cpTotal" role="status"></div>
  ${npc.accelerated?'<small>В первый ход используйте «Инициативу». Ускорение действует 5 ходов, затем 2 хода без ускорения. На обеих кнопках указаны готовые бонусы.</small>':''}`
}

export function tabbedWindow({show,modal},prefix,title,sections){
  show(title,`<div class="cpReferee ${prefix}Ref">
    <div class="cpRefNav" role="group" aria-label="${esc(title)}">${sections.map(([key,title],i)=>
      `<button type="button" class="small" data-${prefix}-tab="${key}" aria-pressed="${i===0}">${title}</button>`).join('')}</div>
    <small>Результаты сохраняются до закрытия окна.</small>
    ${sections.map(([key,,body],i)=>`<section data-${prefix}-panel="${key}"${i?' hidden':''}>${body}</section>`).join('')}
  </div>`)
  const root=modal.querySelector('.cpReferee')
  modal.addEventListener('close',()=>root.remove(),{once:true})
  const tabs=root.querySelectorAll(`[data-${prefix}-tab]`)
  for(const button of tabs)button.onclick=()=>{
    for(const tab of tabs)tab.setAttribute('aria-pressed',String(tab===button))
    for(const panel of root.querySelectorAll(`[data-${prefix}-panel]`))panel.hidden=panel.dataset[prefix+'Panel']!==button.dataset[prefix+'Tab']
  }
  return root
}

// Сцены, НИП и результаты живут только внутри диалога, без доступа к листу.
export function refereeWindow(tools,prefix,title,sections,cast){
  const root=tabbedWindow(tools,prefix,title+' · Рефери',sections)
  for(const b of root.querySelectorAll('[data-character]'))b.onclick=()=>{
    root.querySelector('[data-'+prefix+'-tab=cast]').click()
    const card=root.querySelector('[data-character-id="'+b.dataset.character+'"]').closest('details')
    card.open=true
    const back=card.querySelector('[data-return-scene]')
    back.hidden=false
    back.onclick=()=>{
      root.querySelector('[data-'+prefix+'-tab=scenes]').click()
      const scene=b.closest('details')
      scene.open=true
      b.focus({preventScroll:true})
      scene.scrollIntoView({block:'start'})
    }
    card.querySelector('summary').focus()
    card.scrollIntoView({block:'start'})
  }
  const {askDice}=tools
  const die=[{count:1,sides:10}]
  for(const button of root.querySelectorAll('[data-npc]')){
    const npc=cast[button.dataset.npc],kind=button.dataset.roll
    const result=button.closest('details').querySelector('[role=status]')
    button.onclick=()=>askDice(npc.name+' · '+button.textContent,die,roll=>{
      const face=roll(10)
      if(kind==='save')result.textContent='1к10 · '+face+' · '+(face<=npc.save?'Успех':'Неудача')
      else result.textContent='Инициатива · '+face+' + '+npc[kind]+' = '+(face+npc[kind])
    })
  }
  return root
}
