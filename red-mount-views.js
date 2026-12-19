import {button,esc,icon} from './views.js'
import {capacity,mountOptions,changeMount,mountCheck} from './red-mounts.js'

// СЛ проверяется до изменения списка: закрытое окно кубиков ничего не ставит.
export function changeMountRoll(h,d,target,kitItem,tools){
  const row=target.closest('.redLoad')
  const id=row?.querySelector('[data-red-mount]')?.value
  const apply=()=>changeMount(h,target,kitItem)
  if(!mountCheck(id))return tools.done(apply())
  const skill=id==='bowString'&&row.querySelector('[data-red-bow-tech]:checked')?'Луки и арбалеты':'Оружейная техника'
  const title=skill+' · установка · СЛ17'
  tools.rollRedCheck({title,base:d.bases[skill],dc:17,onResult:({total})=>{
    const message=total>17?apply()||'Приспособление установлено.':'Не удалось установить приспособление.'
    tools.done()
    tools.show(title,`<p>Итог · ${total}</p><p>${esc(message)}</p>`)
  }})
}

export function mountView(h,weapon,slot,print=false){
  const options=mountOptions(h,weapon,slot,print)
  if(!options)return ''
  const {attached,used,choices}=options
  const limit=capacity(weapon,h.mounts,slot)
  const magazine=limit!==weapon.mag?' · ёмкость '+limit:''
  const conceal=weapon.concealable?(options.concealable?' · можно скрыть':' · нельзя скрыть'):''
  if(print){
    if(!attached.length)return ''
    const copy=h.kit[weapon.key]>1?'№'+slot.split(':')[1]+' · ':''
    return `<small>${copy}${attached.map(p=>p.name).join(', ')}${magazine}${conceal}</small>`
  }
  const fitted=attached.map(part=>`<div class="between"><b>${part.name}</b>
    ${part.locked?'<small>Несъёмное</small>':button('redMount','Снять','minus','small',slot+':'+part.id,`title="Снять · ${esc(part.name)}"`)}
    </div><small>${part.tip}</small>`).join('')
  const free=choices.filter(p=>!p.blocked)
  const install=free.length?`<div class="redLoad">
    <label class="field"><span class="select"><select data-red-mount aria-label="Установить приспособление">
      ${free.map(p=>`<option value="${p.id}">${esc(p.label)}</option>`).join('')}
    </select>${icon('chevron-down',16)}</span></label>
    ${button('redMount','Установить','plus','small',slot)}
    ${free.some(p=>p.id==='bowString')?'<label class="redDeflect"><input type="checkbox" data-red-bow-tech>Для тетивы использовать Луки и арбалеты вместо Оружейной техники</label>':''}</div>`:''
  const blocked=choices.filter(p=>p.blocked).map(p=>`<small>${p.label} · ${p.blocked}</small>`).join('')
  const hint=!attached.length&&!choices.length?' · выберите на Ночном рынке':''
  return `<small>Приспособления · ${used}/${options.limit}${magazine}${conceal}${hint}</small>${fitted}${install}${blocked}`
}
