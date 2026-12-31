import {button,esc,icon,option} from './views.js'
import {catalog,programStock,deckChange} from './cp2020-market.js'
import {deckProfile} from './cp2020-decks.js'
import {softwareCards} from './cp2020-software.js'
import {demonSlots,canNest,deckSpeed,deckMemory,muLabel,speedLabel} from './cp2020-demons.js'

const shop=(group,label)=>button('cpMarket',label,'backpack','small plain',group)
const field=(key,label,values)=>`<label class="field"><span>${label}</span>
  <select data-deck-${key} ${values.length===1?'disabled':''}>${values.map(n=>option(n,n,values[0])).join('')}</select></label>`
const range=(min,max)=>Array.from({length:max-min+1},(_,i)=>min+i)

function subroutines(parent,programs,deck,custom){
  const slots=demonSlots.get(parent)
  if(!slots)return ''
  const loaded=deck.demons?.[parent]??[]
  const choices=programs.filter(([id,mu])=>mu&&canNest(id,custom))
  const item=catalog.get(parent)
  return `<div class="cpDemon cpFields" data-deck-demon="${parent}" ${deck.programs?.includes(parent)?'':'hidden'}>
    <b>Подпрограммы Демона · ${esc(item.name)} · Сила ${item.fields.Сила}</b>
    <small>При выборе подпрограммы прямая загрузка снимется. В бою действует Сила Демона.</small>
    ${choices.length?range(0,slots-1).map(i=>`<label class="field"><span>Подпрограмма ${i+1}</span>
      <select data-deck-child="${parent}" data-slot="${i}">${option('','Свободно',loaded[i]??'')}
        ${choices.map(([id,mu])=>option(id,(custom.get(id)??catalog.get(id)).name+' · '+muLabel(mu/2)+' MU',loaded[i])).join('')}
      </select></label>`).join(''):'<small>Добавьте обычные программы с известным объёмом MU.</small>'}
    <small>Для готовых программ берём половину MU вместо половины Сложности при разработке. Каждая подпрограмма даёт −1 к скорости деки.</small>
    ${button('read','Правила Демонов','book-open','small plain','cp2020/rule/demons')}
  </div>`
}

export function deckForm(stock,base,deck,custom=new Map()){
  const program=id=>custom.get(id)??catalog.get(id)
  const programs=[...stock].sort(([a],[b])=>program(a).name.localeCompare(program(b).name,'ru'))
  return `<details><summary>Модель и цены улучшений ${icon('chevron-down')}</summary>
      ${base.note?'<small>'+esc(base.note)+'</small><br>':''}
      <small>С 10 до 20 MU за 5 000 eb, +1 к скорости за 2 000 eb, +1 к Стене за 1 000 eb. Установленные улучшения сохраняются.</small>
    </details>
    <label class="euCheck"><input data-deck-active type="checkbox" ${deck.active===false?'':'checked'}><span>Активная дека для проверок</span></label>
    <div class="cpStats cpDeckStats">
      ${field('mu','Память, MU',deck.mu===10?[10,20]:[deck.mu])}
      ${field('speed','Скорость',range(deck.speed,5))}
      ${field('wall','Стена данных',range(deck.wall,10))}
    </div>
    <div class="between wrapRow"><b>Загрузка программ</b>${shop('Программы','В каталог')}</div>
    ${programs.length?`<div class="cpDeckPrograms">${programs.map(([id,mu])=>{
      const item=program(id)
      return `<label class="euCheck"><input type="checkbox" data-deck-program="${id}" ${deck.programs?.includes(id)?'checked':''} ${mu?'':'disabled'}>
        <span>${esc(item.name)}<small>${item.design?'Своя · ':''}${esc(item.fields.Класс)}</small></span><b>${mu??'?'} MU</b></label>
        ${subroutines(id,programs,deck,custom)}`
    }).join('')}</div>`:'<small>Добавьте программы из каталога снаряжения.</small>'}
    ${programs.some(([,mu])=>!mu)?'<small>Если MU неизвестны, уточните их у Рефери и добавьте копию с этим объёмом.</small>':''}
    <div role="status" data-deck-preview></div>
    <div class="modalFoot row">
      <button type="button" class="primary" data-deck-save>Сохранить</button>${button('close','Закрыть','','plain')}
    </div>`
}

export function deckDialog(h,initial,{show,modal,render,toast}){
  const devices=h.inventory.flatMap((row,index)=>{
    const item=catalog.get(row.id)
    return deckProfile(item)?[{row,index,item}]:[]
  })
  const single=devices.filter(({row})=>!(row.qty>1))
  const current=single.find(({row})=>row.deck?.active)
  const selected=single.find(d=>String(d.index)===initial)??current??single[0]
  const choices=devices.map(({row,index,item})=>option(index,
    (index+1)+' · '+item.name+(row.qty>1?' ×'+row.qty:row.deck?.active?' · активна':''),selected?.index,row.qty>1)).join('')
  show('Кибердека',`<div class="cpDeck cpShot cpFields">
    <div class="between wrapRow">${shop('Системы данных','Выбрать деку')}${button('read','Правила','book-open','small plain','cp2020/rule/net')}</div>
    ${button('cpSoftware','Создание программ','binary','small plain')}
    ${choices?`<label class="field"><span>Устройство в инвентаре</span><select data-deck-device>${choices}</select></label>`:''}
    ${devices.length!==single.length?'<small>Для настройки добавьте каждую деку отдельной строкой.</small>':''}
    <div class="cpFields" data-deck-editor></div></div>`)
  const get=key=>modal.querySelector('[data-deck-'+key+']')
  const editor=get('editor'),device=get('device')
  if(!selected){
    editor.innerHTML='<small>Добавьте кибермодем или кибердеку в «Снаряжении». Без активной деки в проверках доступны готовые разработки и все программы из инвентаря.</small>'+button('close','Закрыть')
    return
  }
  const custom=softwareCards(h.software)
  const stock=programStock(h.inventory,custom)
  function edit(){
    const index=Number(device.value),row=h.inventory[index]
    const base=deckProfile(catalog.get(row.id))
    editor.innerHTML=deckForm(stock,base,row.deck??base,custom)
    const preview=get('preview'),save=get('save')
    const direct=new Map([...editor.querySelectorAll('[data-deck-program]')].map(el=>[el.dataset.deckProgram,el]))
    const sections=[...editor.querySelectorAll('[data-deck-demon]')]
    const slots=[...editor.querySelectorAll('[data-deck-child]')]
    function options(){
      const programs=[...direct].filter(([,el])=>el.checked).map(([id])=>id)
      const demons={}
      for(const slot of slots){
        const id=slot.dataset.deckChild
        if(slot.value&&direct.get(id).checked)(demons[id]??=[]).push(slot.value)
      }
      return {programs,demons,active:get('active').checked,mu:Number(get('mu').value),speed:Number(get('speed').value),wall:Number(get('wall').value)}
    }
    function update(){
      for(const section of sections)section.hidden=!direct.get(section.dataset.deckDemon).checked
      const assigned=new Set()
      for(const slot of slots){
        if(!direct.get(slot.dataset.deckChild).checked)slot.value=''
        if(slot.value)assigned.add(slot.value)
      }
      for(const [id,el] of direct){
        if(assigned.has(id))el.checked=false
        el.disabled=!stock.get(id)||assigned.has(id)
      }
      for(const slot of slots)for(const opt of slot.options){
        opt.disabled=opt.value!==slot.value&&assigned.has(opt.value)
      }
      const draft=options()
      const used=deckMemory(draft,stock),nested=draft.speed-deckSpeed(draft,custom)
      let details=''
      save.disabled=true
      save.textContent='Сохранить'
      try{
        const {cost,changes}=deckChange(h,index,draft)
        details=cost?'Останется '+changes.money+' eb':'Без доплаты'
        if(cost)save.textContent='Улучшить за '+cost+' eb'
        if(draft.active&&current&&current.index!==index)details+=' · сменится активная дека'
        save.disabled=false
      }catch(error){details=error.message}
      preview.innerHTML=`<div class="cpTotal"><strong>Память · ${muLabel(used)} / ${draft.mu} MU</strong>
        ${nested?'<div>'+speedLabel(draft,custom)+' · подпрограмм '+nested+'</div>':''}
        <div>Наличные · ${h.money} eb</div><div>${esc(details)}</div></div>`
    }
    editor.oninput=update
    save.onclick=()=>{
      if(h.inventory[index]!==row)return toast('Инвентарь изменился. Откройте настройки снова.')
      const before={inventory:h.inventory,money:h.money}
      let purchase
      try{purchase=deckChange(h,index,options())}catch(error){return toast(error.message)}
      Object.assign(h,purchase.changes)
      render()
      const d=h.inventory[index].deck,nested=d.speed-deckSpeed(d,custom)
      const summary=`<div class="cpTotal"><strong>${esc(catalog.get(row.id).name)}</strong>
        <div>${d.active?'Активная дека':'Параметры сохранены'} · ${speedLabel(d,custom)} · Стена ${d.wall}</div>
        <div>Загружено программ · ${d.programs.length}${nested?' · подпрограмм '+nested:''} · память ${muLabel(deckMemory(d,stock))} / ${d.mu} MU</div>
        ${purchase.cost?'<div>Списано '+purchase.cost+' eb · остаток '+h.money+' eb</div>':''}</div>`
      show('Кибердека',`<div class="cpDeck cpShot cpFields">${summary}
        <div class="modalFoot row">${button('cpNet','Нетраннинг','dices','primary')}
          <button type="button" data-deck-undo>Отменить</button>${button('close','Готово','','plain')}</div></div>`)
      get('undo').onclick=()=>{
        Object.assign(h,before)
        render()
        modal.close()
      }
    }
    update()
  }
  device.oninput=edit
  edit()
}
