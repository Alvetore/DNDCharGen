import {button,esc,icon,option} from './views.js'
import {formula} from './dnd-dice.js'
import {calculateCP,checkCP,zones} from './cp2020.js'
import {skills} from './cp2020-data.js'
import {ammoOptions,ammoStock,catalog,loadAmmo} from './cp2020-market.js'
import {firearm} from './cp2020-firearms.js'
import {distances,fireModes,shotPlan,resolveShot,hitDice,shotHits} from './cp2020-shooting.js'
import {vehicleDialog} from './cp2020-driving-views.js'
import {rivalField,selectRival,rivalText} from './cp2020-reputation-views.js'

const options=(values,current)=>Object.entries(values).map(([id,name])=>option(id,name,current)).join('')
const range=(max,label)=>Array.from({length:max+1},(_,i)=>option(i,label(i),0)).join('')
const signed=n=>n>0?'+'+n:String(n).replace('-','−')
const die=sides=>[{sides,count:1}]
const rolled=(name,label,cls='')=>`<button type="button" class="${cls}" data-${name}>${icon('dices')} ${label}</button>`
const field=(root,name)=>root.querySelector('[data-'+name+']')

function magazine(h,index,gun,ids,root,tools,update){
  const row=h.inventory[index]
  const get=name=>field(root,name)
  if(!ids.length){
    root.innerHTML='<small>Для этой модели ведите боезапас вручную.</small>'
    return
  }
  root.innerHTML=`<summary><span data-stock></span>${icon('chevron-down')}</summary>
    <div class="cpFields">
      <label class="field"><span>Боеприпасы</span><select data-pack></select></label>
      <small data-free></small>
      <div class="cpHitRow"><label class="field"><span>В магазине после зарядки</span>
        <input type="number" min="1" inputmode="numeric" data-load-count required></label>
        <button type="button" data-load>Зарядить</button></div>
      <div class="row wrapRow"><button type="button" class="small" data-unload>Разрядить</button>
        <button type="button" class="small" data-untrack>Без учёта</button>
        ${button('cpMarket','Купить','backpack','small','','data-qty="1"')}</div>
      <small>При смене патронов остаток вернётся в запас. «Разрядить» оставит пустой магазин, «Без учёта» отключит списание.</small>
      <div class="cpAlert" role="alert"></div>
    </div>`
  const pack=get('pack'),count=get('load-count'),error=root.querySelector('[role=alert]')
  function refresh(){
    error.textContent=''
    const {free,loaded}=ammoStock(h.inventory,pack.value)
    const here=row.load?.id===pack.value?row.load.count:0
    const available=Math.min(gun.capacity,free+here)
    get('free').textContent='Свободно · '+free+'   /   В других магазинах · '+(loaded-here)+'   /   Вместимость · '+gun.capacity
    count.max=available
    count.value=available||''
    count.disabled=get('load').disabled=!available
    get('unload').hidden=!row.load?.count
    get('untrack').hidden=!row.load
    root.querySelector('[data-action=cpMarket]').dataset.value=pack.value
    get('stock').textContent=row.load?'Магазин · '+row.load.count+' / '+gun.capacity+' · '+catalog.get(row.load.id).name:'Магазин · без учёта патронов'
  }
  function change(id,n){
    try{loadAmmo(h,index,id,n)}
    catch(e){error.textContent=e.message;return}
    tools.render()
    refresh()
    root.open=false
    update()
  }
  const initial=row.load?.id??ids.find(id=>ammoStock(h.inventory,id).free)??ids[0]
  pack.innerHTML=ids.map(id=>option(id,catalog.get(id).name,initial)).join('')
  pack.oninput=refresh
  get('load').onclick=()=>{if(count.reportValidity())change(pack.value,count.valueAsNumber)}
  get('unload').onclick=()=>change(row.load.id,0)
  get('untrack').onclick=()=>change('',0)
  refresh()
}

function controls(h,gun,ids,luck,series){
  const modes=fireModes(gun)
  const slug=gun.shotgun&&ids.includes('w-ammo-ap-shotgun')
  const maxRounds=Math.min(gun.auto,gun.capacity??Infinity)
  return `${ids.length?'<details data-magazine></details>':'<div data-magazine></div>'}
    <div class="cpPair">
      <label class="field"><span>Режим огня</span><select data-mode ${Object.keys(modes).length===1?'disabled':''}>${options(modes,'single')}</select></label>
      <label class="field"><span>Дистанция</span><select data-band>${options(distances,1)}${gun.range?option('meters','Ввести метры'):''}</select></label>
    </div>
    <div class="cpPair" data-numbers>
      <label class="field"><span>До цели, м</span><input data-meters type="number" min="0" max="${gun.range*2}" step="any" inputmode="decimal"></label>
      <label class="field"><span>Выстрелы · до ${maxRounds}</span><input data-rounds type="number" inputmode="numeric" min="1" max="${maxRounds}"></label>
      <label class="field"><span>Ширина зоны, м</span><input data-width type="number" inputmode="decimal" min="2" step="any" value="2"></label>
      ${gun.shotgun&&gun.auto?`<label class="field"><span>Выстрелов в серии</span><select data-series>${Array.from({length:gun.auto},(_,i)=>option(i+1,(i+1)+' · '+signed(-2*i),series)).join('')}</select></label>`:''}
      ${slug?`<label class="field"><span>Заряд вручную</span><select data-slug>${option('','Дробь','')}${option('w-ammo-ap-shotgun','ББ пуля','')}</select></label>`:''}
    </div>
    <div class="cpFields" data-target>
      ${rivalField(h)}
      <div class="cpPair">
        <label class="field"><span>Место попадания</span><select data-zone>${option('','Случайное','')}${options(zones,'')}${option('vehicle','Транспорт')}</select></label>
        <label class="field"><span>Прицеливание</span><select data-aim>${range(3,n=>n?n+(n===1?' раунд':' раунда'):'Нет')}</select></label>
      </div>
      <label class="field"><span>Крепление</span><select data-mount>
        <option value="0">Без поправки</option><option value="2">Стационарное · +2</option><option value="-4">Из транспорта без крепления · −4</option>
      </select></label>
      <div class="cpPair">
        <label class="field"><span>Потратить Удачу</span><select data-luck>${range(luck,n=>n+' из '+luck)}</select></label>
        <label class="field"><span>Прочие поправки, ±</span><input data-mod type="number" min="-99" max="99" value="0"></label>
      </div>
    </div>
    <div role="status" data-preview></div>
    <div class="modalFoot row wrapRow"><button type="button" class="primary" data-fire disabled></button>${button('close','Отмена','','plain')}</div>`
}

function damageLabel({damage,band,spread},item){
  if(!damage)return 'вручную · '+(spread?'уточните у Рефери':item.damage||'по решению Рефери')
  return formula(damage)+(band===0?' · максимум '+(damage.count*damage.sides+damage.bonus):'')
}

function preview(plan,item){
  const {mode,band,skill,base,accuracy,rate,zone,aim,luck,mod,width,count,difficulty,spread}=plan
  const suppression=mode==='suppress'
  const modifiers=[skills[item.skill].name+' с РЕФ '+skill,'точность '+signed(accuracy),
    rate&&'режим '+signed(rate),zone==='vehicle'?'транспорт без выбора зоны':zone&&'зона −4',
    plan.mount&&'крепление '+signed(plan.mount),aim&&'прицеливание +'+aim,rivalText(plan.rival),luck&&'Удача +'+luck,mod&&'прочее '+signed(mod)]
  const title=suppression?'Атлетика + РЕФ + 1к10 у цели':'1к10'+(base?' '+signed(base):'')
  const detail=suppression?count+' выстр. / '+width+' м · при провале 1к6 попаданий':modifiers.filter(Boolean).join(' · ')
  return `<div class="cpTotal"><strong>${title} · СЛ ${difficulty}</strong>
    <div>${distances[band]} · расход ${count} · урон ${esc(damageLabel(plan,item))}${spread?' · зона '+spread+' м':''}</div></div>
    <small>${esc(detail)}${mode==='auto'?' · без бонуса прицела, по попаданию за пункт сверх СЛ':''}
      ${plan.series>1?' · бросайте каждый выстрел отдельно с этим штрафом':''}</small>`
}

function attack(plan,askDice,finish){
  if(plan.mode==='suppress')return finish({})
  askDice('Атака · СЛ '+plan.difficulty,die(10),(roll,manual)=>{
    const face=roll(10)
    const resolve=extra=>{
      const check=checkCP(plan.base,plan.difficulty,face,extra)
      if(!check.success||plan.mode!=='burst')return finish({face,extra})
      if(!manual)return finish({face,extra,burst:roll(6)})
      askDice('Очередь · количество попаданий',die(6),next=>finish({face,extra,burst:next(6)}))
    }
    if(face!==1&&face!==10)return resolve()
    if(!manual)return resolve(roll(10))
    const label=face===10?'Критический успех':plan.automatic?'Сбой · надёжность':'Сбой · последствия'
    askDice(label,die(10),next=>resolve(next(10)))
  })
}

function breakdown(result){
  const {check,face,extra,base,difficulty,burst,mode,width,count,hits,automatic,jam,jammed}=result
  if(!check)return `<div class="cpTotal"><strong>Подавление · СЛ ${difficulty}</strong>
    <div>${count} выстр. / ${width} м · цель проверяет Атлетику + РЕФ + 1к10. При провале бросьте 1к6 попаданий.</div></div>`
  let detail=''
  if(check.fumble){
    const failure=extra<=4?'Только промах.':extra===5?'Вы уронили оружие.':
      extra===6?'Непроизвольный выстрел или вред. Проверьте надёжность.':
      extra===7?'Оружие заклинило или вы сбиты с ног на раунд. Проверьте надёжность.':
      extra===8?'Вы ранили себя. Определите зону попадания.':'Ранен участник вашей группы.'
    const reliability=jam===null?'Надёжность неизвестна. Решение за Рефери.':
      'Порог '+jam+' · '+(jammed?'оружие заклинило.':'оружие исправно.')
    detail='Сбой · 1к10 ('+extra+') · '+(automatic?reliability:failure)
  }else if(burst)detail='Очередь · 1к6 ('+burst+') / 2 · округление вниз, минимум 1.'
  else if(mode==='auto')detail='По одному попаданию за пункт сверх СЛ, максимум '+count+'.'
  return `<div class="cpTotal"><strong>${hits?'Попаданий · '+hits:'Промах'}</strong>
    <div>${base} + 1к10 (${face})${face===10?' + 1к10 ('+extra+')':''} = ${check.total} · СЛ ${difficulty}</div>
    ${detail?'<div class="'+(check.fumble?'cpAlert':'')+'">'+detail+'</div>':''}</div>`
}

function damageReport(plan,results){
  const lines=results.map(({zone,face,faces,total},i)=>{
    const location=zone==='vehicle'?'Транспорт':zones[zone]+(face?' ('+face+')':'')
    const bonus=plan.damage?.bonus
    const sum=faces?plan.band===0?'максимум':faces.join(' + ')+(bonus?' '+signed(bonus):''):''
    return `<div><b>${i+1}. ${location} · ${faces?'урон '+total:'эффект вручную'}</b>
      ${sum?'<small>'+sum+'</small>':''}</div>`
  })
  return '<small>До защиты цели · отдельно за каждое попадание</small>'+lines.join('')
}

function receipt(h,index,result,before,tools){
  const {modal,show,askDice,render}=tools
  const row=h.inventory[index],item=catalog.get(row.id)
  const {count,luck,ammoId,check,hits,spread}=result
  const unknown=check?.fumble&&result.automatic&&result.jam===null
  const spent=row.load?'Списано · '+count+' / в магазине · '+row.load.count:'Без учёта · '+count+' выстр.'
  const ammo=catalog.get(ammoId)
  const ammoNote=ammo?.note?.replace(/^\d+ шт\.\s*/,'')
  show(item.name,`<div class="cpShot cpFields">
    ${breakdown(result)}
    ${result.rival?'<small>'+esc(rivalText(result.rival))+'</small>':''}
    <small>${spent}${luck?' / Удача −'+luck:''}${ammo?' · '+esc(ammo.name):''}</small>
    ${unknown?'<button type="button" data-jam>Отметить заклинивание</button>':''}
    ${hits||!check?`<div>Урон · ${esc(damageLabel(result,item))}${spread?' · зона '+spread+' м':''}</div>
      ${ammoNote?'<small>'+esc(ammoNote)+'</small>':''}
      ${item.note&&!firearm(item).shotgun?'<small>'+esc(item.note)+'</small>':''}
      ${!check?rolled('suppression','При провале · 1к6 попаданий'):''}
      <div role="status" data-hits></div>
      ${rolled('damage',result.zone==='vehicle'?'Урон по транспорту':'Зоны и урон','primary')}
      <div role="status" class="cpImpacts" data-results></div>`:''}
    <div class="modalFoot row wrapRow">${button('close','Готово')}
      <button type="button" data-again>${row.jammed?'Устранить сбой':'Ещё выстрел'}</button>
      <button type="button" class="plain" data-undo>Отменить выстрел</button></div></div>`)
  const root=modal.querySelector('.cpShot'),get=name=>field(root,name)
  if(unknown)get('jam').onclick=()=>{
    h.inventory=h.inventory.map((r,i)=>i===index?{...r,jammed:true}:r)
    render()
    get('jam').disabled=true
    get('again').textContent='Устранить сбой'
  }
  if(hits||!check){
    const hitPlan={...result}
    let target=0
    const control=get('damage')
    if(!check){
      control.hidden=true
      get('suppression').onclick=()=>askDice('Подавление · попадания по одной цели',die(6),roll=>{
        hitPlan.hits=roll(6)
        get('hits').textContent='Цель '+(++target)+' · попаданий · '+hitPlan.hits
        get('results').replaceChildren()
        get('suppression').hidden=true
        control.hidden=false
      })
    }
    const vehicle=hitPlan.zone==='vehicle'
    control.onclick=()=>askDice(vehicle?'Урон по транспорту':'Зоны и урон до защиты',hitDice(hitPlan),roll=>{
      const results=shotHits(hitPlan,roll)
      get('results').innerHTML=damageReport(hitPlan,results)
      if(vehicle){
        const values=results.map(hit=>hit.total).filter(n=>n>0)
        const kind=ammoId==='w-ammo-ap-shotgun'?'piercing':ammoId.startsWith('w-ammo-ap-')||row.id==='w-barrett-arasaka'?'ap':'normal'
        get('results').insertAdjacentHTML('beforeend','<button type="button" data-vehicle>К повреждениям транспорта</button>')
        get('vehicle').onclick=()=>vehicleDialog(h,'',tools,{values,kind})
      }
      control.hidden=true
      if(!check){
        get('suppression').textContent='Следующая цель · 1к6 без расхода патронов'
        get('suppression').hidden=false
      }
    })
  }
  get('again').onclick=()=>shooting(h,index,tools,result.series)
  get('undo').onclick=()=>{
    Object.assign(h,before)
    render()
    modal.close()
  }
}

function clearJam(h,index,tools){
  const {show,modal,askDice,render}=tools
  const row=h.inventory[index]
  show(catalog.get(row.id).name,`<div class="cpShot cpFields">
    <strong class="cpAlert">Оружие заклинило</strong>
    <div>Бросьте 1к6, чтобы узнать, сколько ходов уйдёт на устранение сбоя. Когда пройдёт это время, снимите отметку.</div>
    ${rolled('duration','Устранение · 1к6')}<div role="status"></div>
    <div class="modalFoot row wrapRow"><button class="primary" type="button" data-clear>Сбой устранён</button>
      ${button('close','Закрыть','','plain')}</div></div>`)
  const root=modal.querySelector('.cpShot')
  field(root,'duration').onclick=()=>askDice('Устранение сбоя',die(6),roll=>{
    root.querySelector('[role=status]').textContent='Ходов на устранение · '+roll(6)
    field(root,'duration').disabled=true
  })
  field(root,'clear').onclick=()=>{
    delete row.jammed
    render()
    shooting(h,index,tools)
  }
}

export function shooting(h,index,tools,series=1){
  const {show,modal,askDice,render,toast}=tools
  const row=h.inventory[index],item=catalog.get(row?.id),gun=firearm(item)
  if(!gun)return
  if(row.jammed)return clearJam(h,index,tools)
  const ids=ammoOptions(item)
  show(item.name,`<div class="cpShot cpFields">
    <div class="between wrapRow"><small>${esc(skills[item.skill].name)} · ${gun.range?gun.range+' м':'дистанция по категории'}</small>
      ${button('read','Правила стрельбы','book-open','plain small','cp2020/rule/shooting')}</div>
    ${item.note?'<small>'+esc(item.note)+'</small>':''}
    ${controls(h,gun,ids,calculateCP(h).luck,series)}
    </div>`)
  const root=modal.querySelector('.cpShot'),get=name=>field(root,name)
  const fire=get('fire'),info=get('preview'),band=get('band'),mode=get('mode')
  const byMeters=()=>band.value==='meters'
  const multiple=()=>mode.value==='auto'||mode.value==='suppress'
  const maxRounds=Number(get('rounds').max)
  get('rounds').value=Math.min(maxRounds,row.load?.count||maxRounds)
  function choices(){
    const settings={mode:mode.value,band:Number(band.value),meters:byMeters()?get('meters').valueAsNumber:null}
    if(multiple())settings.rounds=get('rounds').valueAsNumber
    settings.rival=selectRival(root,mode.value!=='suppress'&&get('zone').value!=='vehicle')
    if(mode.value==='suppress')return {...settings,width:get('width').valueAsNumber}
    return {...settings,zone:get('zone').value,mount:Number(get('mount').value),aim:Number(get('aim').value),luck:Number(get('luck').value),
      mod:get('mod').valueAsNumber,series:Number(get('series')?.value??1),ammoId:row.load?'':get('slug')?.value}
  }
  function update(){
    const suppress=mode.value==='suppress'
    get('meters').parentElement.hidden=!byMeters()
    get('rounds').parentElement.hidden=!multiple()
    get('width').parentElement.hidden=!suppress
    if(get('slug'))get('slug').parentElement.hidden=!!row.load
    get('numbers').hidden=!get('numbers').querySelector('label:not([hidden])')
    get('target').hidden=suppress
    fire.textContent=suppress?'Открыть огонь':'Бросить атаку'
    fire.disabled=true
    try{
      info.innerHTML=preview(shotPlan(h,index,choices()),item)
      fire.disabled=false
    }catch(error){info.textContent=error.message}
  }
  magazine(h,index,gun,ids,get('magazine'),tools,update)
  root.oninput=update
  fire.onclick=()=>{
    const options=choices()
    const plan=shotPlan(h,index,options)
    attack(plan,askDice,dice=>{
      if(!root.isConnected||!modal.open||h.inventory[index]!==row)return
      const before={inventory:h.inventory,luckSpent:h.luckSpent}
      let result
      try{result=resolveShot(h,index,options,dice)}
      catch(e){toast(e.message);update();return}
      Object.assign(h,result.changes)
      render()
      receipt(h,index,result,before,tools)
    })
  }
  update()
}
