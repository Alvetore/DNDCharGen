import {button,esc,icon} from './views.js'
import {attackBase} from './red-abilities.js'
import {checkFormula} from './red-check.js'
import {targetTrauma} from './red-trauma-views.js'
import {tarotPrompt} from './red-tarot-views.js'
import {zones,maxMoney} from './red-gear.js'
import {attackSkills,customDamage,customSlot,customSlots,currentWear,damageTypes,qualities,saveCustom,storage,weaponDetails} from './red-custom.js'

const kinds={weapon:'Оружие',armor:'Броня или щит',gear:'Снаряжение'}
const tool=(op,id,text,ico='plus',cls='small',disabled=false)=>button('redCustom',text,ico,cls,op+':'+id,disabled?'disabled':'')
const line=(...parts)=>parts.filter(Boolean).join(' · ')
const charge=item=>item.mag?item.ammo+'/'+item.mag:'—'
const protection=(h,item)=>(item.zone==='shield'?'ПЗ ':'ОС ')+(item.sp-currentWear(h,item))+'/'+item.sp
const damageButton=item=>customDamage(item.damage)?tool('damage',item.id,'Урон '+item.damage,'dices'):''
function description(item){
  return (item.kind==='weapon'?'<small>'+esc(weaponDetails(item))+'</small>':'')+
    (item.cost?'<small>'+item.cost.toLocaleString('ru-RU')+' eb</small>':'')+
    (item.note?'<small class="redCustomNote">'+esc(item.note)+'</small>':'')
}
function inventoryRow(h,item,mode){
  const {id,kind,ready,name}=item
  const place=kind==='gear'?line(customSlots[item.slot],storage[item.storage]):
    kind==='armor'?line(zones[item.zone],item.penalty&&'штраф −'+item.penalty,ready?'Надето':'В рюкзаке'):
    line(ready?'Экипировано':'В рюкзаке','СКОР '+item.rof,item.mag&&charge(item))
  const stat=kind==='gear'?'×'+item.qty:kind==='armor'?protection(h,item):item.damage
  if(mode==='print')return `<p><b>${esc(name)}</b> · ${esc(line(place,stat))}${description(item)}</p>`
  const actions=kind==='gear'?
    tool('less',id,'−1','minus','small',item.qty===0)+tool('more',id,'+1','plus','small',item.qty===999999):
    tool('toggle',id,ready?'Убрать в рюкзак':kind==='armor'?'Надеть':'Экипировать',ready?'backpack':'check')
  return `<div class="redItem redInventoryRow redCustomRow">
    <details data-red-inventory="custom:${mode}:${id}">
      <summary><span>${esc(name)}<small>${esc(place)}</small></span><b>${esc(stat)}</b>${icon('chevron-down',16)}</summary>
      ${description(item)}
      <div class="redCustomActions">${actions}${tool('edit',id,'Изменить','pencil')}${tool('confirm',id,'Удалить','trash-2')}</div>
    </details></div>`
}
function notes(h,keys){
  return keys.some(key=>h[key].trim())?button('jump','Ручные записи','file-text','small','notes'):''
}
export function customInventory(h,mode){
  const items=h.custom||[]
  const actions=mode==='print'?'':`<div class="redCustomActions">
    ${tool('new','weapon','Оружие')}${tool('new','armor','Броня или щит')}${tool('new','gear','Вещь')}
    </div>`
  const rows=Object.keys(kinds).map(kind=>{
    const list=items.filter(item=>item.kind===kind)
    if(!list.length)return ''
    return `<h4>${kinds[kind]}</h4><div class="redOwned">${list.map(item=>inventoryRow(h,item,mode)).join('')}</div>`
  }).join('')
  if(!actions&&!rows)return ''
  return `<section class="redCustom"><h4>${actions?'Добавить вручную':'Свои предметы'}</h4>
    ${actions}${rows}${mode==='play'?notes(h,['gear','weapons','armor']):''}</section>`
}
function attackScore(d,item){
  return attackBase(d,item.skill,{bonus:item.quality==='excellent'?1:0})
}
export function customCombat(h,d){
  const items=h.custom||[]
  const weapons=items.filter(item=>customSlot(item)==='weapon').map(item=>{
    const {id,damage,mag,ammo}=item
    const attack=tool('attack',id,item.noRoll?'Применить':'Атака '+(attackScore(d,item)-d.penalty),'target','small primary',mag&&!ammo)
    const reload=!item.single&&mag&&ammo<mag?tool('reload',id,'Заполнить магазин','plus'):''
    return `<div class="redItem redCustomRow" data-red-weapon="custom:${id}">
      <details class="redWeaponInfo"><summary><span><strong>${esc(item.name)}</strong></span>
        <b title="${esc(damage)}">${esc(damage)}</b><b>${charge(item)}</b><b aria-label="СКОР · ${item.rof}">${item.rof}</b>${icon('chevron-down',16)}</summary>
        <div class="redCustomActions">${attack}${damageButton(item)}${reload}${tool('edit',id,'Изменить','pencil')}</div>
        ${item.single?'<small>'+(ammo?'Одно применение.':'Израсходовано.')+'</small>':
          mag?'<small>Одна атака расходует патрон. Запас вне магазина учитывайте вручную.</small>':''}
        ${description(item)}</details></div>`
  }).join('')
  const ammo=items.filter(item=>customSlot(item)==='ammo').map(item=>inventoryRow(h,item,'ammo')).join('')
  const wrap=html=>html?'<div class="redOwned">'+html+'</div>':''
  return {weapons:wrap(weapons),ammo:wrap(ammo),notes:notes(h,['weapons','armor'])}
}

function editor(h,kind,item={}){
  const field=(title,html,wide=false)=>`<label class="${wide?'full':''}">${title}${html}</label>`
  const input=(key,title,max,required=false,hint='')=>field(title,
    `<input name="${key}" maxlength="${max}" value="${esc(item[key]||'')}" placeholder="${hint}" ${required?'required':''}>`,true)
  const number=(key,title,min,max,value=item[key]??min)=>field(title,
    `<input name="${key}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${value}" required>`)
  const select=(key,title,list,wide=false)=>field(title,`<span class="select"><select name="${key}">${Object.entries(list).map(([v,label])=>
    `<option value="${esc(v)}" ${item[key]===v?'selected':''}>${esc(label)}</option>`).join('')}</select>${icon('chevron-down',15)}</span>`,wide)
  const check=(key,title,initial=false)=>`<label class="redCustomCheck full"><input name="${key}" type="checkbox"
    ${(item[key]??initial)?'checked':''}>${title}</label>`
  let fields=''
  if(kind==='weapon'){
    fields=select('skill','Навык',Object.fromEntries(attackSkills.map(name=>[name,name])),true)+
      input('damage','Урон',80,true,'Например, 3к6 или 2к6+1')+
      '<small class="full">Для броска укажите от 1 до 30 к6. Особый эффект можно вписать словами.</small>'+
      select('type','Тип урона',damageTypes)+number('rof','СКА (СКОР)',1,99)+
      select('quality','Качество',qualities,true)+input('round','Боеприпасы',160,false,'Название или калибр')+
      number('mag','Ёмкость магазина',0,99999)+number('ammo','Заряжено',0,99999)+
      '<small class="full">Для оружия без магазина оставьте оба значения равными нулю.</small>'+
      check('concealable','Можно скрыть')+check('ready','Экипировать',true)+
      `<details class="full"><summary>Особые правила атаки ${icon('chevron-down',16)}</summary>
        ${check('noCrit','Без критических травм')}${check('area','По площади')}
        ${check('noRoll','Без проверки атаки')}${check('single','Одноразовое (магазин на 1 заряд)')}</details>`
  }else if(kind==='armor'){
    fields=select('zone','Зона',zones)+number('penalty','Штраф',-99,99,item.penalty?-item.penalty:0)+
      number('sp','Максимум ОС / ПЗ',1,999,item.sp??11)+number('current','Сейчас ОС / ПЗ',0,999,item.sp?item.sp-currentWear(h,item):11)+
      '<small class="full">Для щита укажите ПЗ без штрафа. Снятая защита хранится в рюкзаке с текущим износом.</small>'+
      check('ready','Надеть',true)
  }else{
    fields=select('slot','Раздел',customSlots)+select('storage','Где хранится',storage)+number('qty','Количество',0,999999,item.qty??1)
  }
  return `<div class="redCustomForm" data-kind="${kind}">
    ${input('name','Название',180,true)}${fields}${number('cost','Цена, eb',0,maxMoney)}
    <small class="full">Цена для справки. Деньги не списываются.</small>
    ${field('Описание и заметки',`<textarea name="note" rows="3" maxlength="6000">${esc(item.note||'')}</textarea>`,true)}
    <small class="redAlert full" role="alert"></small>
    ${tool('save',item.id||0,item.id?'Сохранить':'Добавить','check','primary full')}
  </div>`
}
function submit(h,target,id,done){
  const form=target.closest('.redCustomForm')
  if(!form)return
  const error=form.querySelector('[role=alert]')
  const item={kind:form.dataset.kind}
  for(const field of form.querySelectorAll('input,select,textarea')){
    if(!field.reportValidity())return
    item[field.name]=field.type==='checkbox'?field.checked:field.type==='number'?field.valueAsNumber:field.value.trim()
  }
  if(!item.name)return error.textContent='Укажите название.'
  if(item.kind==='armor'){
    if(item.current>item.sp)return error.textContent='Текущее значение не может превышать максимум.'
    if(item.zone==='shield'&&item.penalty)return error.textContent='Укажите для щита нулевой штраф.'
    item.wear=item.sp-item.current
    item.penalty=Math.abs(item.penalty)
  }
  if(item.kind==='weapon'&&item.ammo>item.mag)return error.textContent='Заряжено больше патронов, чем вмещает магазин.'
  if(item.single&&item.mag!==1)return error.textContent='Для одноразового оружия укажите ёмкость 1 и остаток 0 или 1.'
  const message=saveCustom(h,item,id)
  if(message)return error.textContent=message
  target.closest('dialog')?.close()
  done()
}
function attack(d,item,{rollRedCheck,show,done}){
  if(item.mag&&!item.ammo)return done('Магазин пуст.')
  if(item.noRoll){
    if(item.mag)item.ammo--
    done()
    return show(item.name,description(item)+damageButton(item))
  }
  const base=attackScore(d,item),title=item.name+' · '+item.skill
  rollRedCheck({base,title,attack:true,onResult:(roll,penalty,recovery)=>{
    if(item.mag)item.ammo--
    done()
    const jam=item.quality==='poor'&&roll.face===1
    show(title,`<div class="diceResult row" role="status"><b>${roll.total}</b><div>${checkFormula(base,penalty,roll)}</div></div>
      ${roll.face===1&&recovery?'<p>Соло · провал отменён.</p>':''}
      ${jam?'<p class="redAlert">Низкое качество · перед следующей атакой устраните клин действием.</p>':''}
      ${item.mag?'<p>Магазин · '+charge(item)+'</p>':''}${damageButton(item)}${description(item)}`)
  }})
}
function damageRoll(d,item,{askDice,show}){
  const parsed=customDamage(item.damage)
  if(!parsed)return
  const {count,bonus}=parsed,title=item.name+' · урон'
  askDice(title,[{count,sides:6,bonus}],roll=>{
    const values=Array.from({length:count},()=>roll(6))
    const total=Math.max(0,values.reduce((sum,n)=>sum+n,bonus))
    const fives=d.street.redLace&&item.skill==='Холодное оружие'
    const crit=!item.noCrit&&item.type!=='rubber'&&values.filter(n=>n>=(fives?5:6)).length>=2
    const extra=item.type!=='direct'&&d.training.active.weakness
    show(title,`<div class="diceResult row" role="status"><b>${total}</b><div>${esc(item.damage)} · (${values.join(' + ')})</div></div>
      <p>${damageTypes[item.type]}</p>
      ${extra?'<p>Выявление слабости · при первом попадании за раунд до брони '+(total+extra)+'.</p>':''}
      ${crit?tarotPrompt(d.tarot,values,'<p class="redAlert">Критическая травма · 5 дополнительного урона напрямую по ПЗ цели.</p>'+targetTrauma(),item.area,total):''}
      ${damageButton(item)}`)
  })
}
export function changeCustom(h,d,target,tools){
  const [op,key]=target.dataset.value.split(':'),id=Number(key)
  const {show,done}=tools
  if(op==='new'&&Object.hasOwn(kinds,key))return show(kinds[key],editor(h,key))
  if(op==='save')return submit(h,target,id,done)
  const item=h.custom.find(row=>row.id===id)
  if(!item)return
  if(op==='edit')return show(kinds[item.kind],editor(h,item.kind,item))
  if(op==='confirm')return show('Удалить предмет?',`<p>${esc(item.name)}</p>${tool('remove',id,'Удалить','trash-2','wide harm')}`)
  if(op==='remove'){
    target.closest('dialog')?.close()
    return done(saveCustom(h,null,id))
  }
  if(item.kind==='gear'){
    if(op==='more'||op==='less')return done(saveCustom(h,{...item,qty:item.qty+(op==='more'?1:-1)},id))
    return
  }
  if(op==='toggle')return done(saveCustom(h,{...item,wear:currentWear(h,item),ready:!item.ready},id))
  if(item.kind!=='weapon'||!item.ready)return
  if(op==='attack')return attack(d,item,tools)
  if(op==='damage')return damageRoll(d,item,tools)
  if(op==='reload'&&!item.single)return done(saveCustom(h,{...item,ammo:item.mag},id))
}
