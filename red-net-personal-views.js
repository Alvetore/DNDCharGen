import {button,esc,icon} from './views.js'
import {classes,programs,programInfo} from './red-net-data.js'
import {savePersonalDeck,saveProgram,moveProgram,trackProgram,personalSlots} from './red-net-personal.js'

export const netButton=(value,label,symbol='',disabled=false,style='small')=>
  button('redDeck',label,symbol,style,value,disabled?'disabled':'')
const btn=netButton
const input=(key,title,value,min,max)=>`<label class="field"><span>${title}</span>
  <input data-net-field="${key}" value="${esc(value)}" ${min==null?'maxlength="120"':'type="number" step="1" min="'+min+'" max="'+max+'"'} required></label>`
const area=(key,title,value,max)=>`<label class="field"><span>${title}</span>
  <textarea data-net-field="${key}" maxlength="${max}" rows="3">${esc(value)}</textarea></label>`
const option=(key,label,selected)=>`<option value="${key}"${selected?' selected':''}>${esc(label)}</option>`
function form(fields,value,label){
  return `<section class="redNet redNetForm">${fields}
    <div role="alert" class="redAlert"></div>
    <div class="row wrapRow">${btn(value,label,'',false,'primary small')}${button('close','Отмена','','small')}</div>
  </section>`
}
function deckForm(p={name:'Моя кибердека',slots:7,used:0,hardware:[],owned:true}){
  return form(`<label class="redDeflect"><input type="checkbox" data-net-field="owned"${p.owned?' checked':''}> Есть кибердека</label>
    ${input('name','Название',p.name)}
    <div class="redNetPair">${input('slots','Всего слотов',p.slots,1,personalSlots)}${input('used','Занято железом',p.used,0,personalSlots)}</div>
    ${area('hardware','Своё железо · по одному в строке',p.hardware.join('\n'),25100)}
    <small>Укажите слоты только для железа из этого списка. Железо с рынка учитывается отдельно.
    После сохранения дека станет активной. Если убрать отметку с активной деки, её содержимое переместится в запас.</small>`,'saveDeck','Сохранить')
}
function programForm(row,to,i,model=''){
  const p=row?.manual||programs.get(model)||{name:'',kind:'boost',tip:'',rez:7,atk:0,def:0}
  const preset=row?'':`<label class="field"><span>Взять за основу</span><span class="select"><select data-red-deck="template">
    ${option('','Своя программа',!model)}${[...programs.values()].filter(item=>item.kind!=='hardware')
      .map(item=>option(item.id,item.name,model===item.id)).join('')}</select>${icon('chevron-down',16)}</span></label>`
  return form(`${preset}${input('name','Название',p.name)}
    <label class="field"><span>Класс программы</span><span class="select"><select data-net-field="kind" data-red-deck="kind">
    ${Object.entries(classes).filter(([id])=>id!=='hardware').map(([id,title])=>option(id,title,id===p.kind)).join('')}</select>${icon('chevron-down',16)}</span></label>
    <div class="redNetPair">
      ${input('atk','Атака',p.atk,-99,99)}${input('def','Защита',p.def,-99,99)}
      ${input('rez','Максимум ЦЕЛ',p.rez,0,999)}
    </div>
    <div class="redNetPair" data-net-ice${p.kind==='ice'?'':' hidden'}>
      ${input('per','Восприятие',p.per??0,0,99)}${input('speed','Реакция',p.speed??0,0,99)}
    </div>
    ${area('tip','Эффект',p.tip,4000)}
    ${row?'':`<label class="field"><span>Размещение</span><span class="select"><select data-net-field="to">
      ${option('loadout','Установить на деку',to==='loadout')}${option('reserve','В запас',to==='reserve')}</select>${icon('chevron-down',16)}</span></label>`}
    <small>Чёрный лёд занимает два слота, остальные программы по одному. Ручная запись не меняет баланс.</small>`,
    row?'saveProgram:'+to+':'+i:'saveProgram','Сохранить')
}
export function netSetup(h,deck,print){
  const net=h.net
  const hardware=deck.key==='personal'&&(net.personal.used||net.personal.hardware.length)?
    `<small>Своё железо · занято слотов ${net.personal.used}${net.personal.hardware.length?' · '+esc(net.personal.hardware.join(', ')):''}</small>`:''
  if(print||net.online||net.factory)return hardware
  return hardware+`<div class="row wrapRow">${btn('personalDeck',net.personal?'Настроить свою деку':'Своя кибердека','component')}
    ${btn('personalProgram:'+(deck.base?'loadout':'reserve'),'Своя программа','plus')}</div>`+
    (net.loadout.some(p=>p.manual)&&!net.factory?
      '<small>Ручной учёт вне сети сохраняет текущую ЦЕЛ. При входе программы начнут новый нетран с полной ЦЕЛ.</small>':'')
}
export function storageControls(h,row,i,to,rank){
  const item=programInfo(row),out=to==='loadout',controls=[]
  if(row.manual&&out&&rank){
    if(item.rez){
      controls.push(btn('minus:'+i,'−1 ЦЕЛ','',!row.rez),btn('plus:'+i,'+1 ЦЕЛ','',row.rez>=item.rez))
      if(item.kind!=='attack')controls.push(btn('toggle:'+i,row.active?'Отключить':'Запустить','zap',!row.rez))
    }
    if(item.kind==='attack'||row.active&&item.kind==='ice')controls.push(btn('manualAttack:'+i,'Атака','target'))
    if(row.active)controls.push(btn('defend:'+i,'Защита','shield'))
  }
  if(row.manual)controls.push(btn('personalProgram:'+to+':'+i,'Изменить'))
  controls.push(btn('move:'+to+':'+i,out?'В запас':'Установить'))
  if(!out)controls.push(btn('discard:'+to+':'+i,row.manual?'Удалить':row.issued?'Убрать без возврата eb':'Отменить · '+item.price+' eb'))
  return controls.join('')
}
export function reserveView(h,print,info){
  const net=h.net
  if(!net.reserve.length||net.factory||net.online)return ''
  const title='В запасе · '+net.reserve.length
  const cards=net.reserve.map((row,i)=>{
    const item=programInfo(row)
    return `<div class="redNetCard"><b>${esc(item.name)}</b> · ${classes[item.kind]} · ${item.slots===1?'1 слот':'2 слота'}
      ${item.rez?' · ЦЕЛ '+row.rez+'/'+item.rez:''}${info(item)}
      ${print?'':`<div class="row wrapRow">${storageControls(h,row,i,'reserve')}</div>`}</div>`
  }).join('')
  if(print)return '<h4>'+title+'</h4>'+cards
  return `<details class="redNetShop" data-red-role-panel="netReserve"><summary>${title}${icon('chevron-down',15)}</summary>
    <small>Снятые программы и железо не занимают слоты. Установка из запаса бесплатна.</small>${cards}</details>`
}

export function personalAction(h,el,tools){
  const {done,show}=tools,root=el.closest('.redNet')
  const [action,to,index]=(el.dataset.value||'').split(':'),i=index===undefined?undefined:Number(index)
  const field=key=>root.querySelector('[data-net-field="'+key+'"]')
  const value=key=>field(key).value.trim(),num=key=>field(key).valueAsNumber
  const save=error=>{
    if(error){root.querySelector('[role=alert]').textContent=error;return}
    el.closest('dialog')?.close()
    done('')
  }
  if(el.dataset.redDeck==='template'){
    show('Своя программа',programForm(null,value('to'),undefined,el.value))
  }else if(el.dataset.redDeck==='kind'){
    root.querySelector('[data-net-ice]').hidden=el.value!=='ice'
  }else if(action==='personalDeck')show('Своя кибердека',deckForm(h.net.personal||undefined))
  else if(action==='personalProgram'){
    const row=h.net[to]?.[i]
    show(row?'Изменить программу':'Своя программа',programForm(row,to,i))
  }else if(action==='saveDeck'){
    save(savePersonalDeck(h,{name:value('name'),owned:field('owned').checked,slots:num('slots'),used:num('used'),
      hardware:value('hardware').split('\n').map(s=>s.trim()).filter(Boolean)}))
  }else if(action==='saveProgram'){
    const kind=value('kind')
    if(kind!=='attack'&&!(num('rez')>0))save('Для запуска программы укажите ЦЕЛ больше нуля.')
    else save(saveProgram(h,{name:value('name'),kind,tip:value('tip'),atk:num('atk'),def:num('def'),rez:num('rez'),
      per:kind==='ice'?num('per'):0,speed:kind==='ice'?num('speed'):0},to||value('to'),i))
  }else if(action==='move')done(moveProgram(h,to,i))
  else if(['minus','plus','toggle'].includes(action))done(trackProgram(h,Number(to),action))
  else return false
  return true
}
