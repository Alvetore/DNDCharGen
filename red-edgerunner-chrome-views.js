import {items} from './red-market.js'
import {button,esc,icon} from './views.js'

export function chromeControls(h,weapon){
  return Array.from({length:h.kit[weapon.key]},(_,i)=>{
    const slot=weapon.key+':'+(i+1),upgrade=items.get(h.chromeMods?.[slot])
    if(!upgrade)return ''
    const mode=upgrade.id==='tungsten'?'Урон 4к6 · СКОР 1':upgrade.id==='gorillaLever'?'По укрытию · 6к6':''
    const number=h.kit[weapon.key]>1?'№ '+(i+1)+' · ':''
    return `<div class="redAccessory"><strong>${number}${esc(upgrade.name)}</strong>
      <div><small>${esc(upgrade.effect)}</small></div>
      ${mode?button('redDamage',mode,'dices','small',slot):''}</div>`
  }).join('')
}

export function chromeUpgrades(h){
  const owned=Object.keys(h.kit).map(key=>items.get(key))
  const targets=owned.filter(item=>item?.chromeTarget)
  const parts=owned.filter(item=>item?.upgradeFor)
  if(!targets.length)return parts.length?'<p class="redHint">Для установки улучшения нужен подходящий имплант в киберруке.</p>':''
  const shop=button('redShop','Улучшения имплантов','hand-coins','small','upgrades')
  if(!parts.length)return shop
  const installed=Object.values(h.chromeMods||{})
  const spare=parts.filter(item=>h.kit[item.key]>installed.filter(id=>id===item.id).length)
  const slots=targets.flatMap(item=>Array.from({length:h.kit[item.key]},(_,i)=>{
    const slot=item.key+':'+(i+1),current=items.get(h.chromeMods?.[slot])
    const number=h.kit[item.key]>1?' № '+(i+1):''
    const title=esc(item.name+number+' · '+item.label)
    const choices=spare.filter(part=>part.upgradeFor===item.id)
    const controls=current?
      `<small><b>${esc(current.name)}</b> · ${esc(current.effect)}</small>
       ${button('redChrome','Снять','minus','small',slot+'|')}`:
      choices.length?choices.map(part=>`<div class="redAccessory">
        ${button('redChrome','Установить · '+part.name,'plus','small',slot+'|'+part.id)}
        <div><small>${esc(part.effect)}</small></div></div>`).join(''):
        '<small>Нет свободных совместимых улучшений.</small>'
    return `<div class="redItem"><div><strong>${title}</strong>${controls}</div></div>`
  }))
  return `<details class="redFold" open>
    <summary>Улучшения имплантов · ${installed.length} из ${slots.length}${icon('chevron-down',16)}</summary>
    <small>Одно улучшение на имплант. Техник устанавливает или снимает его за час без проверки. Снятое улучшение остаётся в снаряжении.</small>
    <div class="redOwned">${slots.join('')}</div>
    ${shop}</details>`
}
