import {calculate14,incapacitated} from './dnd-14.js'
import {button,info} from './views.js'

const action=(key,label,style='',disabled=false)=>button('recovery14',label,'sparkles',style,key,disabled?'disabled':'')
const usable=(h,d)=>d.classic&&d.canRest&&!incapacitated(h)
const classFor={recovery:'wizard',naturalRecovery:'druid'}

// Each class pays from its own level budget. Pact slots refresh as part of
// the short rest itself, so they never appear among the selectable slots.
function recoverySources(d){
  return d.resources.flatMap(r=>{
    if(!Object.hasOwn(classFor,r.key)||!r.left)return []
    const limit=Math.ceil(d.counts[classFor[r.key]]/2)
    const pools=d.magic.slotPools.filter(p=>!p.pact&&p.level<=5&&p.level<=limit&&p.left<p.max)
    return pools.length?[{source:r,limit,pools}]:[]
  })
}

export function recoveryActions14(h,d){
  if(!usable(h,d))return ''
  const points=d.resources.find(r=>r.key==='sorcery')
  return recoverySources(d).map(({source:r})=>action(r.key,'Короткий отдых · '+r.name,'small')).join('')+
    (points?action('sorcery','Источник магии · '+points.left+' / '+points.max,'small'):'')
}

const inputName=(i,source,pool)=>i?source.key+'.'+pool.key:pool.key
function recoveryFields({source,limit,pools},i,options){
  const fields=pools.map(p=>{
    const max=Math.min(p.max-p.left,Math.floor(limit/p.level))
    return `<label class="field"><span>${p.level} ур. · вернуть до ${max}</span>
      <input type="number" name="${inputName(i,source,p)}" inputmode="numeric" min="0" max="${max}" step="1" value="0"></label>`
  }).join('')
  const body=info('Сумма уровней ячеек','До '+limit)+'<div class="fields two">'+fields+'</div>'
  return options.length>1?`<fieldset class="stack"><legend>${source.name}</legend>${body}</fieldset>`:body
}

function recoveryMenu(options){
  const multiple=options.length>1
  const hint=multiple?'Можно применить оба умения за один отдых. У каждого свой предел. Оставьте нули у умения, которое хотите сохранить.':
    'Укажите количество ячеек каждого уровня.'
  return `<div class="stack" data-recovery="${options[0].source.key}">
    <p>${hint} Ячейки договора вернутся отдельно.</p>
    ${options.map(recoveryFields).join('')}
    <div class="warning" role="alert" hidden></div>
    ${action('rest:'+options[0].source.key,'Завершить короткий отдых','primary wide')}
  </div>`
}

function recover(h,options,target,{rest,done}){
  const panel=target?.closest('[data-recovery]')
  if(!panel||panel.dataset.recovery!==options[0].source.key)return
  const error=message=>{
    const alert=panel.querySelector('[role=alert]')
    alert.hidden=false
    alert.textContent=message
  }
  // Limits belong to the classes, but both restore the same shared slot pools.
  const fields=new Map(),costs=new Map(),chosen=new Map()
  for(const [i,option] of options.entries())for(const pool of option.pools)
    fields.set(inputName(i,option.source,pool),{option,pool})
  for(const field of panel.querySelectorAll('input')){
    const entry=fields.get(field.name)
    const count=Number(field.value)
    if(!entry||field.value.trim()===''||!Number.isSafeInteger(count)||count<0)
      return error('Укажите целое число в пределах потраченных ячеек каждого уровня.')
    fields.delete(field.name)
    if(!count)continue
    const {option:{source,limit},pool}=entry
    const total=(chosen.get(pool)||0)+count
    if(total>pool.max-pool.left)
      return error('Ячейки '+pool.level+'-го уровня · всего можно вернуть '+(pool.max-pool.left)+'.')
    const cost=(costs.get(source)||0)+pool.level*count
    if(cost>limit)return error(source.name+' · сумма уровней ячеек '+cost+' превышает предел '+limit+'.')
    costs.set(source,cost)
    chosen.set(pool,total)
  }
  if(!chosen.size)return error('Выберите хотя бы одну ячейку.')
  rest()
  for(const source of costs.keys())h.spent[source.key]=1
  for(const [pool,count] of chosen)h.spent[pool.key]=pool.max-pool.left-count
  done('Короткий отдых завершён. Ячейки восстановлены.')
}

// PHB 2014, Flexible Casting. The point cost and the fifth-level ceiling
// govern creation. No separate sorcerer-level gate applies in this edition.
const costs=[2,3,5,6,7]
function exchanges(h,d,points){
  const create=costs.map((cost,i)=>({
    key:'create:'+(i+1),level:i+1,cost,enabled:cost<=points.left&&h.createdSlots[i]<99
  }))
  const convert=d.magic.slotPools.map(pool=>{
    const gain=Math.min(pool.level,points.max-points.left)
    return {key:'convert:'+pool.key,pool,gain,enabled:!!(pool.left&&gain)}
  })
  return {create,convert}
}

function sorceryMenu(h,d,message=''){
  const points=d.resources.find(r=>r.key==='sorcery')
  const {create,convert}=exchanges(h,d,points)
  return `<div class="stack">
    ${info(points.name,points.left+' / '+points.max)}
    ${message?`<p role="status">${message}</p>`:''}
    <small>Каждый обмен требует бонусного действия в ваш ход. Созданные ячейки исчезнут после долгого отдыха.</small>
    <h3>Создать ячейку</h3>
    ${create.map(o=>action(o.key,o.level+' ур. · за '+o.cost+' очк.','',!o.enabled)).join('')}
    <h3>Обменять ячейку на очки</h3>
    ${points.left===points.max?'<small>Очки уже на максимуме.</small>':convert.map(({key,pool:p,gain,enabled})=>{
      const loss=gain<p.level?' · сгорит '+(p.level-gain):''
      return action(key,(p.pact?'Договор · ':'')+p.level+' ур. · '+p.left+'/'+p.max+' → +'+gain+' очк.'+loss,'',!enabled)
    }).join('')}
  </div>`
}

function exchange(h,d,points,key){
  const {create,convert}=exchanges(h,d,points)
  const to=create.find(x=>x.key===key&&x.enabled)
  if(to){
    const slot='slot'+to.level
    const max=d.magic.slotPools.find(p=>p.key===slot)?.max||0
    // A previous class/level configuration can leave a larger spent count.
    if(h.spent[slot]>max)h.spent[slot]=max
    h.createdSlots[to.level-1]++
    h.spent.sorcery=points.max-points.left+to.cost
    return 'Создана ячейка '+to.level+'-го уровня.'
  }
  const from=convert.find(x=>x.key===key&&x.enabled)
  if(from){
    const {pool,gain}=from
    h.spent[pool.key]=pool.max-pool.left+1
    h.spent.sorcery=points.max-points.left-gain
    return 'Получено очков чародейства · '+gain+'.'
  }
}

export function recovery14(h,d,key,target,ui){
  if(!d.classic||typeof key!=='string')return
  // Recheck the current resources before a modal can spend them.
  if(key.includes(':'))d=calculate14(h)
  if(!usable(h,d))return
  if(key==='sorcery'||key.startsWith('convert:')||key.startsWith('create:')){
    const points=d.resources.find(r=>r.key==='sorcery')
    if(!points)return
    const result=key==='sorcery'?'':exchange(h,d,points,key)
    if(result)d=ui.render()
    return ui.show('Источник магии',sorceryMenu(h,d,result??'Обмен недоступен.'))
  }
  const sources=recoverySources(d)
  const first=sources.find(o=>key===o.source.key||key==='rest:'+o.source.key)
  if(!first)return
  // Keep the selected ability first and preserve its original input names.
  const options=[first,...sources.filter(o=>o!==first)]
  if(key===first.source.key)return ui.show(options.length>1?'Короткий отдых':first.source.name,recoveryMenu(options))
  return recover(h,options,target,ui)
}
