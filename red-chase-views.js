import {button,esc,icon} from './views.js'
import {neckProtection} from './red-black-actions.js'
import {askRedCheck,checkFormula} from './red-check.js'
import {initiative} from './red-abilities.js'
import {readChase,chaseSources,newDriver,chaseBase,speeds,driving,maneuvers,distance,positioning,
  beginChase,beginPositioning,decidePosition,nextRound,planManeuver,performManeuver,resolveManeuver,checkEnd,endChase} from './red-chase.js'

const op=(id,text,ic='',disabled=false)=>button('redChase',text,ic,'small',id,disabled?'disabled':'')
const line=(...html)=>'<div class="redChaseLine">'+html.join('')+'</div>'
const field=(label,html)=>'<label class="field"><span>'+label+'</span>'+html+'</label>'
const num=(key,label,value,min=0,max=99)=>field(label,`<input type="number" inputmode="numeric" min="${min}" max="${max}" data-chase-field="${key}" value="${value??''}">`)
const text=(key,label,value='')=>field(label,`<input data-chase-field="${key}" maxlength="60" value="${esc(value)}">`)
const tick=(key,label,checked=false)=>`<label class="redChaseTick"><input type="checkbox" data-chase-field="${key}" ${checked?'checked':''}>${label}</label>`
const select=(key,label,options,selected='',change=false)=>field(label,`<span class="select"><select data-chase-field="${key}" ${change?'data-red-chase="'+key+'"':''}>
  ${options.map(([value,name])=>`<option value="${esc(String(value))}" ${value===selected?'selected':''}>${esc(name)}</option>`).join('')}
  </select>${icon('chevron-down',16)}</span>`)
const section=(id,title,body,open=false)=>`<details data-red-chase-panel="${id}" ${open?'open':''}>
  <summary>${title} ${icon('chevron-down',16)}</summary>${body}</details>`
const alive=v=>v.hp>0&&!v.out
const order=s=>s.rows.flatMap((v,i)=>!alive(v)?[]:[v,...v.crew].map(actor=>({i,name:actor.name,init:actor.init})))
  .sort((a,b)=>b.init-a.init)
const sign=n=>n>0?'+'+n:String(n)
const stage={setup:'Подготовка',action:'Действия',position:'Позиционирование',end:'Завершена'}
const phase=s=>(s.round?'Раунд '+s.round+' · ':'')+stage[s.phase]

function grid(s){
  const live=s.rows.filter(alive)
  if(!live.length)return ''
  const rear=Math.min(...live.map(v=>v.pos)),front=Math.max(...live.map(v=>v.pos))
  const cells=Array.from({length:9},(_,i)=>rear+i)
  return `<div class="redChaseGrid" role="group" aria-label="Сетка погони">
    ${cells.map(x=>`<div><small>${x}</small>${s.rows.map((v,i)=>alive(v)&&v.pos===x?
      `<b title="${esc(v.name)}" class="${v.hero?'isHero':''}">${i+1}</b>`:'').join('')}</div>`).join('')}
    </div><small>Позиция вверху, номер ТС в клетке. Вперёд →${front-rear>8?' · За сеткой есть ТС.':''}</small>`
}
function range(s,i,j,d){
  if(!s.rows[j]||i===j)return ''
  const {gap,band,jump,melee}=distance(s,i,j)
  if(!band)return 'Отрыв больше 8 клеток'
  const max=d.effective.СКО*(d.gear.count.jump||d.gear.count.skydivers?2:1)
  return (gap?'Клеток '+gap:'Одна клетка на двоих')+' · '+band+' м · прыжок '+jump+' м'+
    ' · с разбега у героя до '+max+' м · ближний бой '+(melee?'доступен':'недоступен')
}
function settings(h,d,v,i,setup){
  const from=chaseSources(h,d).map(({name},k)=>[k,name])
  const controls=select('source','Заполнить по образцу',[['','Свой транспорт'],...from],'',true)+
    line(text('name','Название ТС',v.name),select('skill','Управление',driving.map(x=>[x,x]),v.skill))+
    line(num('pos','Клетка',v.pos,-9999,9999),select('speed','Боевая СКО',speeds.map(x=>[x,x+' СКО']),v.speed),
      num('hp','ПСП',v.hp,0,9999),num('max','Макс. ПСП',v.max,1,9999),num('nos','Осталось NOS',v.nos,0,999))+
    tick('hero','Герой за рулём · брать основу и инициативу с листа',v.hero)+
    line(num('base','Основа другого водителя',v.base),num('ref','РЕФ с бонусами',v.ref),
      num('init','Итог инициативы',v.init,-99,199))+
    line(op('save:'+i,'Применить','check'),setup?op('remove:'+i,'Убрать ТС','minus'):op('out:'+i,v.out?'Вернуть в погоню':'Выбыть','flag'))+
    '<small>Смена водителя сохраняет позицию. ПСП и NOS меняются только в погоне. Для нестандартной СКО проверьте начальную ступень скорости.</small>'+
    (setup?line(text('crew','Пассажир'),num('passRef','РЕФ с бонусами',6),num('passInit','Итог инициативы',null,-99,199),op('crew:'+i,'Добавить пассажира','plus')):'')+
    v.crew.map((p,j)=>line(`<span>${esc(p.name)} · ${p.init??'РЕФ '+p.ref}</span>`,setup?op('drop:'+i+':'+j,'Убрать','minus'):'')).join('')
  return section('settings-'+i,'Транспорт и экипаж',controls)
}
function rollFields(){
  return line(num('bonus','Поправка',0,-99,99),num('total','Готовый итог',null,-999,999))+
    '<small>Оставьте итог пустым для броска. В готовый итог уже входят все поправки. Помощь пассажира учитывайте в поправке.</small>'
}
function controls(h,d,v,i){
  const s=h.chase
  if(!alive(v))return ''
  if(v.pending){
    const ram=v.pending==='ram',failed=v.pending==='failure'
    return `<p class="redAlert">${ram?'Таран · внесите урон обеим машинам выше. Если цель ещё на ходу, таранившее ТС останавливается.':
      failed?'Манёвр не удался. Рефери выбирает последствие.':'Потеря контроля. Рефери определяет перемещение и столкновение.'}</p>
      ${ram?line(op('impact:'+i,'Урон 6к6','dices'),op('impactNOS:'+i,'Боевой таран с NOS · 8к6','dices'))+
        '<small>Проверьте травмы участников аварии. При лобовом ударе боевой таран защищает свою машину и экипаж. Основная книга, стр. 164, 192.</small>':''}
      ${v.hero&&!failed?neckProtection(h):''}
      ${failed?line(op('back:'+i,'Назад на клетку'),op('control:'+i,'Потеря контроля')):
        line(op('continue:'+i,'Остаётся в погоне'),op('out:'+i,'Остановить ТС'))}`
  }
  if(s.phase==='position'){
    if(v.move!==null)return line('<strong>Выбрано · '+sign(v.move)+'</strong>',op('undo:'+i,'Изменить'))
    return rollFields()+line(op('forward:'+i,'Вперёд · СЛ '+positioning(v).dc,'dices'),
      op('hold:'+i,'Держать скорость'),op('slow:'+i,'Замедлиться −1'))
  }
  if(v.spent)return '<p>Стандартное действие использовано.</p>'
  if(chaseBase(v,d)<9)return '<p>Основа ниже 9. Стандартное действие занято удержанием контроля.</p>'
  return line(select('maneuver','Манёвр',Object.entries(maneuvers).map(([key,[name,dc]])=>[key,name+(dc?' · СЛ '+dc:'')]),'close',true),
    `<div data-chase-obstacle hidden>${num('dc','СЛ препятствия',13,1,99)}</div>`)+rollFields()+
    line(op('maneuver:'+i,'Выполнить манёвр','dices'),op('spent:'+i,'Другое действие','check'))
}
function driver(h,d,i,print){
  const s=h.chase,v=s.rows[i],setup=s.phase==='setup',done=s.phase==='end',p=positioning(v)
  const title='№'+(i+1)+' · '+esc(v.name)+(v.hero?' · герой':'')+' · клетка '+v.pos+
    (!v.hp?' · уничтожено':v.out?' · выбыло':v.pending?' · решение рефери':v.move!==null?' · '+sign(v.move):v.spent?' · действие ✓':'')
  const others=s.rows.flatMap((other,j)=>j===i||!alive(other)?[]:[[j,'№'+(j+1)+' · '+other.name]])
  const stats=`<small>ПСП ${v.hp}/${v.max} · СКО ${v.speed}${p.damaged?' · ниже половины ПСП':''}${v.pit?' · PIT':''}
    ${v.speed!==p.speed?' → '+p.speed:''} · ${p.dc?'СЛ '+p.dc:'авария при позиционировании'} · NOS ${v.nos}</small>
    <small>${v.skill} · основа ${chaseBase(v,d)}${v.hero&&d.penalty?' · штраф −'+d.penalty:''}
    · инициатива ${v.init??(v.hero?initiative(d):v.ref)+' + к10'}</small>`
  if(print||done)return `<div class="redChaseItem"><b>${title}</b>${stats}
    ${others.map(([j,label])=>`<small>${esc(label)} · ${range(s,i,j,d)}</small>`).join('')}</div>`
  const targets=others.length&&alive(v)?select('target','Цель',others,others[0][0],true)+
    `<small data-chase-distance>${range(s,i,others[0][0],d)}</small>`:''
  return section('row-'+i,title,`<div data-chase-row="${i}">${stats}${settings(h,d,v,i,setup)}${targets}
    ${setup?'':controls(h,d,v,i)}</div>`)
}
export function chaseView(h,d,print=false){
  const s=h.chase
  if(!s?.rows.length)return print?'':`<details class="redChase" data-red-chase-panel="main">
    <summary>Погоня · Hot Pursuit ${icon('chevron-down',16)}</summary>
    <p>Поставьте транспорт на сетку, бросьте инициативу и меняйте дистанцию по раундам.</p>
    ${op('prepare','Подготовить погоню','plus')}</details>`
  const setup=s.phase==='setup',done=s.phase==='end'
  const sorted=order(s)
  const queue=setup?'':'<p>Инициатива · '+sorted.map(v=>esc(v.name)+' '+v.init).join(' → ')+'</p>'
  const instructions=setup?'Задайте клетки и водителей в разделе «Транспорт и экипаж». Пустые итоги инициативы будут брошены вместе.':
    s.phase==='action'?'По инициативе у каждого есть движение и действие. Пассажир может задержать движение до манёвра. Препятствие требует проверки каждого водителя.':
    'Выберите движение каждого ТС. Оно не тратит действие. Изменения произойдут вместе в конце раунда.'
  const history=s.log.length?'<ol>'+s.log.slice().reverse().map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol>':''
  const body=(print||done?'':'<p>'+instructions+'</p>')+grid(s)+queue+s.rows.map((_,i)=>driver(h,d,i,print)).join('')
  if(print)return `<section class="redChase"><h4>Погоня · ${phase(s)}</h4>${body}${history}</section>`
  const main=setup?line(op('add','Ещё ТС','plus'),d.gear.count.sandevistan?tick('boost','Сандевистан активен'):'',
    op('start','Начать погоню','dices')):done?'':s.phase==='action'?op('position','К позиционированию','chevron-down'):
      op('next','Следующий раунд','check')
  return `<details class="redChase" data-red-chase-panel="main"><summary>Погоня · ${phase(s)} ${icon('chevron-down',16)}</summary>
    ${body}${main}${history?'<p role="status">'+esc(s.log.at(-1))+'</p>'+section('log','Журнал · '+s.log.length,history):''}
    ${section('end',done?'Новая погоня':'Завершение и сброс',
      '<p>При развороте навстречу преследователям переходите к обычному бою. Сброс очищает всю сетку и журнал.</p>'+
      line(!setup&&!done?op('end','Завершить погоню','flag'):'',op('reset','Очистить погоню','trash-2')))}
    <small>Hot Pursuit · Interface, стр. 27–32. Основная книга, стр. 169, 192.</small></details>`
}

const get=(panel,key)=>panel.querySelector('[data-chase-field="'+key+'"]')
const value=(panel,key)=>get(panel,key).value
function number(panel,key,optional=false){
  const field=get(panel,key)
  return optional&&field.value===''?null:field.valueAsNumber
}
function readSettings(panel,s,i){
  const v=s.rows[i]
  v.name=value(panel,'name').trim()
  v.skill=value(panel,'skill')
  v.speed=Number(value(panel,'speed'))
  for(const key of ['hp','max','nos','pos','base','ref'])v[key]=number(panel,key)
  v.init=number(panel,'init',true)
  if(get(panel,'hero').checked)for(const other of s.rows)other.hero=false
  v.hero=get(panel,'hero').checked
  if(!v.hp){v.pending='';v.move=null}
  if(!v.name||v.hp>v.max||Math.abs(v.pos)>9999)return 'Проверьте название, клетку и ПСП машины.'
  return ''
}
function pickerChanged(h,d,panel,target){
  const key=target.dataset.redChase
  if(key==='source'&&target.value!==''){
    const source=chaseSources(h,d)[Number(target.value)]
    if(source)for(const k of Object.keys(source))get(panel,k).value=source[k]
  }
  if(key==='target')panel.querySelector('[data-chase-distance]').textContent=range(h.chase,Number(panel.dataset.chaseRow),Number(target.value),d)
  if(key==='maneuver')panel.querySelector('[data-chase-obstacle]').hidden=target.value!=='danger'
}

// Пока не подтверждены все броски, не меняем ни положение, ни баллоны NOS.
export function changeChase(h,d,target,tools){
  const panel=target.closest('[data-chase-row]')
  if(target.dataset.redChase)return pickerChanged(h,d,panel,target)
  const root=target.closest('.redChase')
  const [action,index,passenger]=target.dataset.value.split(':'),i=Number(index)
  const s=readChase(h.chase),v=s.rows[i],setup=s.phase==='setup'
  const error=message=>tools.show('Погоня',`<p>${esc(message)}</p>`)
  function finish(problem,message){
    if(problem)return error(problem)
    try{h.chase=readChase(s)}
    catch{return error('Проверьте поля и границы значений. Нужны целые числа, ПСП в пределах максимума и непустые имена.')}
    tools.done(message)
  }
  if(action==='reset'){h.chase=readChase();return tools.done()}
  if(action==='prepare'&&!s.rows.length){
    const sources=chaseSources(h,d)
    s.rows.push(newDriver(sources[0],0,true),newDriver({...sources.find(x=>x.name==='Автомобиль'),name:'Цель'},3))
    return finish()
  }
  if(action==='add'&&setup){
    if(s.rows.length>=40)return error('Достигнут предел в 40 ТС.')
    const source=chaseSources(h,d).find(x=>x.name==='Автомобиль')
    s.rows.push(newDriver({...source,name:'ТС '+(s.rows.length+1)}))
    return finish()
  }
  if(action==='start'&&setup){
    if(s.rows.filter(alive).length<2)return error('Нужны два исправных транспортных средства.')
    const pending=s.rows.flatMap(row=>[row,...row.crew]).filter(p=>p.init===null)
    const start=roll=>finish(beginChase(s,d,roll,get(root,'boost')?.checked))
    if(!pending.length)return start()
    return tools.askDice('Инициатива · по порядку ТС, водитель перед пассажирами',[{count:pending.length,sides:10}],start)
  }
  if(action==='end'&&!setup){endChase(s);return finish()}
  if(action==='position')return finish(beginPositioning(s))
  if(action==='next')return finish(nextRound(s))
  if(!v||s.phase==='end')return
  if(action==='remove'&&setup){s.rows.splice(i,1);return finish()}
  if(action==='drop'&&setup){v.crew.splice(Number(passenger),1);return finish()}
  if(action==='crew'&&setup){
    const name=value(panel,'crew').trim()
    if(!name||v.crew.length>=40)return error('Введите имя пассажира. В одном ТС может быть до 40 участников помимо водителя.')
    v.crew.push({name,ref:number(panel,'passRef'),init:number(panel,'passInit',true)})
    return finish()
  }
  if(action==='save'){
    const problem=readSettings(panel,s,i)
    if(problem)return error(problem)
    checkEnd(s)
    return finish('','Транспорт обновлён.')
  }
  if(action==='out'&&!setup){
    v.out=!v.out
    v.move=null
    v.pending=''
    checkEnd(s)
    return finish()
  }
  if(!alive(v))return
  if(action==='spent'&&s.phase==='action'&&!v.spent){v.spent=true;return finish()}
  if(action==='undo'&&s.phase==='position'){v.move=null;return finish()}
  if(action==='hold'||action==='slow')return finish(decidePosition(s,i,action==='hold'?0:-1))
  if(['back','control','continue'].includes(action))return finish(resolveManeuver(s,i,action))
  if(['impact','impactNOS'].includes(action)&&v.pending==='ram'){
    const count=action==='impact'?6:8
    return tools.askDice('Таран · урон одной цели',[{count,sides:6}],roll=>{
      const dice=Array.from({length:count},()=>roll(6))
      const result='Таран · '+dice.reduce((a,b)=>a+b,0)+' урона ('+dice.join(' + ')+')'
      s.log=[...s.log,result].slice(-32)
      finish('',result)
    })
  }
  if(action!=='maneuver'&&action!=='forward')return
  const forward=action==='forward'
  if(forward&&(s.phase!=='position'||v.move!==null))return
  const plan=forward?{name:'Позиционирование',base:chaseBase(v,d),dc:positioning(v).dc}:
    planManeuver(s,d,i,value(panel,'maneuver'),Number(get(panel,'target')?.value),number(panel,'dc'))
  if(plan.error)return error(plan.error)
  const title=plan.name+' · '+v.skill+' · СЛ '+plan.dc
  const manual=number(panel,'total',true),bonus=number(panel,'bonus')
  const apply=(total,formula)=>{
    const problem=forward?decidePosition(s,i,1,total):performManeuver(s,d,plan,total)
    if(problem)return error(problem)
    finish('',(total>plan.dc?'Успех':'Провал')+' · '+total+' против СЛ '+plan.dc)
    if(formula)tools.show(title,`<div class="diceResult row"><b>${total}</b><div>${esc(formula)}</div></div>
      <p>${total>plan.dc?'Успех':'Провал'} · ${esc(s.log.at(-1))}</p>`)
  }
  if(manual!==null){
    if(!Number.isInteger(manual)||Math.abs(manual)>999)return error('Итог должен быть целым числом от −999 до 999.')
    return apply(manual)
  }
  if(!Number.isInteger(bonus)||Math.abs(bonus)>99)return error('Укажите целую поправку от −99 до 99.')
  const base=plan.base+bonus
  const onResult=(roll,penalty=0)=>apply(roll.total,checkFormula(base,penalty,roll))
  if(v.hero)return tools.rollRedCheck({base,title,dc:plan.dc,onResult})
  return askRedCheck(tools.askDice,{base,title,penalty:0,allowLuck:false},roll=>onResult(roll))
}
