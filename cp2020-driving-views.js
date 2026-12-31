import {button,esc,icon,option} from './views.js'
import {calculateCP,checkCP} from './cp2020.js'
import {linkField} from './cp2020-neural-views.js'
import {skills} from './cp2020-data.js'
import {catalog,changeStructure} from './cp2020-market.js'
import {vehicleProfile,vehicleSections} from './cp2020-transport.js'
import {vehicleTypes,vehicleExamples,controls,drivePlan,lossDice,controlLoss,weights,collisionPlan,collisionDamage,vehicleHits} from './cp2020-driving.js'

const signed=n=>n>0?'+'+n:String(n).replace('-','−')
const one=sides=>[{count:1,sides}]
const choose=(key,label,options)=>`<label class="field"><span>${label}</span><select data-drive-${key}>${options}</select></label>`
const number=(key,label,max,initial='',min=0)=>`<label class="field"><span>${label}</span>
  <input type="number" data-drive-${key} min="${min}" max="${max}" value="${initial}" ${min>=0?'inputmode="numeric"':''}></label>`
const read=(key,label)=>button('read',label,'book-open','plain small','cp2020/rule/'+key)
const total=(title,body)=>`<div class="cpTotal"><strong>${title}</strong><div>${body}</div></div>`

function form(h,initial,shot){
  const owned=h.inventory.map((row,i)=>{
    const item=catalog.get(row.id)
    return vehicleProfile(item)?option(i,(i+1)+' · '+item.name+(row.qty>1?' ×'+row.qty:''),initial):''
  }).join('')
  const sources=(owned?'<optgroup label="Инвентарь">'+owned+'</optgroup>':'')+
    '<optgroup label="Только расчёт">'+option('manual','Свои значения',initial)+
    Object.entries(vehicleExamples).map(([id,[name]])=>option(id,name,initial)).join('')+'</optgroup>'
  return `<div class="cpDrive cpShot cpFields">
    <div class="between wrapRow">${read('vehicle','Управление')}${read('collision','Урон и таран')}</div>
    <div class="cpFields" data-drive-form>
      ${choose('source','Транспорт',sources)}
      <details data-drive-notes><summary>Характеристики модели ${icon('chevron-down')}</summary><small data-drive-note></small></details>
      ${choose('mode','Действие',option('maneuver','Манёвр')+option('damage','Повреждения',shot?'damage':'')+option('crash','Столкновение'))}
      <div class="cpFields" data-drive-maneuver>
        ${choose('type','Тип транспорта',Object.entries(vehicleTypes).map(([id,[name,n]])=>option(id,name+' · '+signed(n))).join(''))}
        ${choose('skill','Навык',option('','Выберите навык')+controls.map(id=>option(id,skills[id].name)).join(''))}
        <div class="cpPair">
          ${choose('difficulty','Манёвр',option(15,'Простой · 15')+option(20,'Сложный · 20')+option(25,'Очень сложный · 25'))}
          ${choose('speed','Скорость',[1,2,3,4].map(n=>option(n,n===1?'Безопасная':'×'+n+' · −'+(n-1)*2)).join(''))}
        </div>
        <div class="cpPair">
          ${number('handling','Манёвренность',99,0,-99)}
          ${number('mod','Поправки, ±',99,0,-99)}
        </div>
        ${linkField(h,'vehicle')}
        ${choose('luck','Потратить Удачу','')}
      </div>
      <div class="cpFields" data-drive-crash>
        ${number('velocity','Скорость при столкновении',9999)}
        <small>Введите скорость в единицах, принятых за столом. Кузница не пересчитывает мили в километры.</small>
        ${choose('weight','Объект столкновения',Object.entries(weights).map(([id,[name,factor]])=>option(id,name+' · ×'+String(factor).replace('.',','),'heavy')).join(''))}
      </div>
      <div class="cpFields" data-drive-damage>
        ${choose('kind','Тип попадания',option('normal','Обычное',shot?.kind)+option('ap','Бронебойная пуля',shot?.kind)+option('piercing','ББ ракета / ББ пуля дробовика по жёсткой броне',shot?.kind))}
        <label class="field"><span>Урон до брони · попадания через пробел</span>
          <input type="text" data-drive-hits maxlength="500" placeholder="Например, 8 14" value="${esc(shot?.values.join(' ')||'')}"></label>
      </div>
      <div class="cpFields" data-drive-structure>
        ${choose('part','Узел для урона','')}
        <div class="cpPair">
          ${number('sp','Броня · SP',999)}
          ${number('sdp','Полная прочность · SDP',9999,'',1)}
        </div>
        <small data-drive-status></small>
        <button type="button" class="small" data-drive-repair>Восстановить SDP</button>
      </div>
      <div role="status" data-drive-preview></div>
      <div class="modalFoot row"><button type="button" class="primary" data-drive-go></button>${button('close','Закрыть','','plain')}</div>
    </div>
    <div class="cpFields" data-drive-result hidden>
      <div role="status" class="cpFields" data-drive-report></div>
      <button type="button" class="primary" data-drive-apply>Применить урон</button>
      <div class="modalFoot row"><button type="button" data-drive-next>Ещё расчёт</button>
        <button type="button" data-drive-undo>Отменить</button>${button('close','Готово','','plain')}</div>
    </div>
  </div>`
}

// Запрашиваем только нужные кости. До завершения всей цепочки лист не меняется.
export function rollDrive(plan,askDice,done){
  askDice('Манёвр · СЛ '+plan.difficulty,one(10),(roll,manual)=>{
    const face=roll(10)
    const next=(label,groups,finish)=>manual&&groups.length?askDice(label,groups,finish):finish(roll)
    const check=extra=>{
      const result={...checkCP(plan.base,plan.difficulty,face,extra),face,extra}
      if(result.success)return done(result)
      next('Потеря управления',one(6),loss=>{
        const n=loss(6)
        next(plan.air?'Потеря высоты':'Занос',lossDice(n,plan.air),dice=>done(result,controlLoss(n,plan.air,dice)))
      })
    }
    if(face===1||face===10)next(face===1?'Сбой':'Критический успех',one(10),dice=>check(dice(10)))
    else check()
  })
}

function driveReport(plan,result,failure){
  const sum=plan.base+' + '+result.face+(result.face===10?' + '+result.extra:'')+' = '+result.total+' · СЛ '+plan.difficulty
  const label=result.success?'Манёвр выполнен':'Потеря управления'
  let html=total(label,sum+(plan.luck?' · Удача −'+plan.luck:''))
  if(result.fumble)html+='<div>Сбой · 1к10 ('+result.fumble+'). Последствия уточните у Рефери.</div>'+read('fumble','Таблица сбоев')
  if(!failure)return html
  const {face,meters,faces}=failure
  const effect=!meters?'Скольжение без других последствий.':plan.air?
    (face>=5?'Штопор':'Сваливание')+' · потеря высоты '+meters+' м':
    'Занос на '+meters+' м.'+(faces.length?' Опрокидывание · 5к6 ('+faces.join(' + ')+').':'')
  return html+'<div>1к6 ('+face+') · '+effect+'</div>'
}

function previewDrive(p){
  const details=[skills[p.skill].name+' с РЕФ '+p.skillTotal,'тип '+signed(p.typeBonus),
    p.connection&&p.connection.name+' +'+p.connection.bonus,
    p.handling&&'модель '+signed(p.handling),p.penalty&&'скорость −'+p.penalty,
    p.mod&&'прочее '+signed(p.mod),p.luck&&'Удача +'+p.luck]
  return total('1к10 '+signed(p.base)+' · СЛ '+p.difficulty,details.filter(Boolean).join(' · '))
}

function vehicleOptions(h,key){
  if(Object.hasOwn(vehicleExamples,key)){
    const [,type,sp,sdp]=vehicleExamples[key]
    return {type,sp,sdp,skill:vehicleTypes[type][2]}
  }
  if(key==='manual')return {type:'other',skill:null,sp:null,sdp:null}
  const row=h.inventory[Number(key)]
  return {...vehicleProfile(catalog.get(row.id)),row}
}

export function vehicleDialog(h,initial,tools,shot){
  const {show,modal,askDice,render,toast}=tools
  show('Транспорт',form(h,initial===''?'car':initial,shot))
  const root=modal.querySelector('.cpDrive')
  const get=key=>root.querySelector('[data-drive-'+key+']')
  const val=key=>get(key).value
  const num=key=>get(key).valueAsNumber
  const selected=key=>Number(val(key))
  const go=get('go'),info=get('preview'),apply=get('apply'),undo=get('undo'),report=get('report')
  let profile,part,state
  const saved=()=>profile.row?.qty===1
  const hull=()=>state?.left??num('sdp')
  const label=()=>get('source').selectedOptions[0].textContent+(profile.parts?.length?' · '+part.name:'')
  function choosePart(keep=false){
    part=vehicleSections(profile).find(p=>p.id===val('part'))
    state=profile.row?.structure?.[part.id]
    if(!keep)get('sp').value=part.sp??''
    if(!keep||state)get('sdp').value=state?.max??part.sdp??''
    get('sdp').disabled=saved()&&(!!state||part.sdp!==null)
    get('repair').hidden=!state
    get('status').textContent=state?'Осталось '+state.left+' / '+state.max+' SDP. Ремонт согласуйте с Рефери.':
      saved()?'Урон запишется только после подтверждения.':
      profile.row?'В записи несколько машин. Доступен только расчёт.':'Только расчёт. Для учёта повреждений выберите машину из инвентаря.'
  }
  function showParts(keep=false){
    const key=keep?part.id:''
    get('part').innerHTML=vehicleSections(profile).map(p=>option(p.id,p.name+' · '+(profile.row?.structure?.[p.id]?.left??p.sdp??'?')+' SDP',key)).join('')
    get('part').parentElement.hidden=!profile.parts?.length
    choosePart(keep)
  }
  function chooseSource(){
    profile=vehicleOptions(h,val('source'))
    const link=root.querySelector('[data-link]')
    if(link)link.value=''
    get('type').value=profile.type
    get('skill').value=profile.skill||''
    get('handling').value=profile.handling??0
    get('note').textContent=[profile.speed,profile.note].filter(Boolean).join(' · ')
    get('notes').hidden=!get('note').textContent
    showParts()
  }
  function plan(){
    if(!get('structure').hidden&&!get('sdp').validity.valid)throw Error('Укажите прочность от 1 до 9999 SDP.')
    if(val('mode')==='maneuver'){
      if(state?.left===0&&part.id==='hull')throw Error('Машина выведена из строя. Сначала восстановите SDP.')
      return drivePlan(h,{type:val('type'),skill:val('skill'),difficulty:selected('difficulty'),
        speed:selected('speed'),handling:num('handling'),mod:num('mod'),luck:selected('luck'),link:root.querySelector('[data-link]')?.value})
    }
    if(val('mode')==='crash')return collisionPlan(num('velocity'),val('weight'))
    const text=val('hits').trim()
    if(!/^\d{1,4}(?:[\s,]+\d{1,4})*$/.test(text))throw Error('Укажите урон каждого попадания целым числом.')
    return vehicleHits(text.split(/[\s,]+/).map(Number),num('sp'),val('kind'))
  }
  function damageLine(loss){
    const left=hull()
    if(!Number.isFinite(left))return 'Урон · '+loss+' SDP. Прочность не указана.'
    const after=Math.max(0,left-loss)
    return 'Урон · '+loss+' SDP. Остаток · '+left+' → '+after+(after?'':' · выход из строя')
  }
  function update(){
    const mode=val('mode')
    for(const key of ['maneuver','crash','damage'])get(key).hidden=key!==mode
    get('structure').hidden=mode==='maneuver'&&!(saved()&&(profile.parts.length||part.sdp===null||state))
    get('sp').parentElement.hidden=mode!=='damage'
    go.disabled=true
    go.textContent=mode==='maneuver'?'Бросить манёвр':mode==='crash'?'Бросить урон':'Рассчитать'
    try{
      const p=plan()
      if(mode==='maneuver')info.innerHTML=previewDrive(p)
      else if(mode==='crash'){
        const dice=[p.whole&&p.whole+'к6',p.half&&'1к6 / 2'].filter(Boolean).join(' + ')
        info.innerHTML=total(dice||'Без урона','Полных отрезков по 20 · '+Math.floor(p.speed/20)+' · масса ×'+String(p.factor).replace('.',',')+'. Броня не вычитается.')
        if(!dice)go.textContent='Рассчитать'
      }else info.innerHTML=total('После '+p.protection+' SP · '+p.hits.join(' + '),damageLine(p.loss))
      go.disabled=false
    }catch(error){info.textContent=error.message}
  }
  function reset(){
    get('result').hidden=true
    get('form').hidden=false
    const luck=calculateCP(h).luck
    get('luck').innerHTML=Array.from({length:luck+1},(_,i)=>option(i,i+' из '+luck,0)).join('')
    if(profile.row&&profile.row!==h.inventory[selected('source')]){
      profile.row=h.inventory[selected('source')]
      showParts(true)
    }
    update()
  }
  function finish(html,loss=0,luck=0,repair=false){
    if(!root.isConnected||!modal.open)return
    const before={inventory:h.inventory,luckSpent:h.luckSpent}
    const canApply=saved()&&hull()>0&&loss>0
    apply.hidden=!canApply
    undo.hidden=!luck
    report.innerHTML='<b>'+esc(label())+'</b>'+html+(loss?'<div>'+damageLine(loss)+'</div>':'')
    if(loss&&!canApply)report.insertAdjacentHTML('beforeend','<small>Только расчёт. Прочность в инвентаре не изменилась.</small>')
    function commit(){
      if(h.inventory[selected('source')]!==profile.row)return toast('Машина изменилась. Откройте расчёт снова.')
      try{h.inventory=changeStructure(h,selected('source'),part.id,num('sdp'),repair?null:loss)}
      catch(e){return toast(e.message)}
      apply.hidden=true
      undo.hidden=false
      report.insertAdjacentHTML('beforeend','<b>'+(repair?'Прочность восстановлена.':'Урон записан.')+'</b>')
      render()
    }
    apply.onclick=commit
    if(repair)commit()
    if(luck){h.luckSpent+=luck;render()}
    undo.onclick=()=>{
      Object.assign(h,before)
      render()
      reset()
    }
    get('form').hidden=true
    get('result').hidden=false
    get('result').scrollIntoView({block:'nearest'})
  }
  get('next').onclick=reset
  get('repair').onclick=()=>finish('Ремонт · '+state.left+' → '+state.max+' SDP. Стоимость учтите отдельно.',0,0,true)
  go.onclick=()=>{
    const p=plan()
    if(val('mode')==='damage')return finish(total('Защита · '+p.protection+' SP','После брони · '+p.hits.join(' + ')),p.loss)
    if(val('mode')==='crash'){
      const count=p.whole+Number(p.half)
      const weight=val('weight')
      return askDice('Столкновение',count?[{count,sides:6}]:[],roll=>{
        const r=collisionDamage(p.speed,weight,roll)
        const sum=[...r.faces,r.last&&r.last+' / 2'].filter(Boolean).join(' + ')||'0'
        finish(total('Урон каждому пассажиру · '+r.passenger,'Бросок · '+sum)+
          '<small>Урон пассажиров учтите отдельно. Ранения героя не меняются.</small>',r.loss)
      })
    }
    rollDrive(p,askDice,(result,failure)=>finish(driveReport(p,result,failure),failure?.loss,p.luck))
  }
  root.oninput=({target})=>{
    if(target===get('source'))chooseSource()
    if(target===get('type'))get('skill').value=vehicleTypes[val('type')][2]||''
    if(target===get('part'))choosePart()
    update()
  }
  chooseSource()
  reset()
}
