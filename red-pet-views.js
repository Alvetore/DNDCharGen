import {button,icon,esc} from './views.js'
import {redCheck} from './red.js'
import {armorHit,consumeGear} from './red-gear.js'
import {lifestyles} from './red-housing.js'
import {pets,petCost,petStats,petBill,payPets,petStatus,petSave} from './red-pets.js'
import {targetTrauma} from './red-trauma-views.js'
import {tarotPrompt} from './red-tarot-views.js'

const handling='Обращение с животными'
const eb=n=>n.toLocaleString('ru-RU')+' eb'
const action=(op,title,symbol='',disabled=false)=>button('redPet',title,symbol,'small',op,disabled?'disabled':'')
const row=(...values)=>'<div class="redPetRow">'+values.join('')+'</div>'
const field=(label,control)=>`<label class="field"><span>${label}</span>${control}</label>`
const text=(name,title,n,value='')=>field(title,`<input data-pet-field="${name}" maxlength="${n}" value="${esc(value)}">`)
const number=(name,title,max,value,min=0)=>field(title,`<input type="number" step="1" inputmode="numeric" min="${min}" max="${max}" data-pet-field="${name}" value="${value}">`)
const tick=(name,title,active=false)=>`<label><input type="checkbox" data-pet-field="${name}" ${active?'checked':''}> ${title}</label>`
const select=(key,title,options)=>field(title,`<span class="select"><select data-pet-field="${key}">
  ${options.map(([id,label])=>`<option value="${id}">${label}</option>`).join('')}
  </select>${icon('chevron-down',15)}</span>`)
const section=(label,body)=>`<details><summary>${label}${icon('chevron-down',15)}</summary>${body}</details>`
const stats=m=>m.stats.map((value,i)=>petStats[i]+' '+value).join(' · ')
const modTitle=mod=>esc(mod.name)+' · '+mod.slots+' сл. · СЛ '+mod.dc+' · '+(mod.ready?'освоен':'нужна тренировка')

function customization(p,m,act){
  const used=p.mods.reduce((sum,mod)=>sum+mod.slots,0),free=m.slots-used
  const canUpgrade=!p.mods.some(mod=>!mod.slots)
  return section('Киберимпланты · '+used+' / '+m.slots,`
    <p>${m.gear}</p>
    <small>Для установки нужны совместимость с видом, Медтехник с Наукой (Биология) 4+ и спецлаборатория. СЛ как у человека. Штатные импланты не освобождают слоты. Только один ТАп позволяет занять 0 слотов.</small>
    ${p.mods.map((mod,j)=>`<b>${modTitle(mod)}</b>${row(
      mod.ready?'':act('train','День тренировки','dices',p.dead,j),act('detach','Снять','trash-2',false,j))}`).join('')}
    ${p.mods.some(mod=>!mod.ready)?'<small>Пока имплант не освоен, питомец только ест и спит. Повторите проверку после ещё одного дня тренировок.</small>':''}
    ${!p.dead&&(free||canUpgrade)?`<small>Запишите уже установленный имплант. Оплату и саму операцию проводите за столом.</small>
      ${text('mod','Название',80)}
      ${row(number('slots','Слоты',free,free?1:0,canUpgrade?0:1),number('dc','СЛ установки',99,13,1),act('install','Записать','plus'))}`:''}`)
}

function care(p,m,act){
  return section('Карточка и уход',`
    ${text('name','Кличка',70,p.name)}
    ${row(number('hp','ПЗ / '+m.hp,m.hp,p.hp),number('head','Голова / '+m.head,m.head,p.head),number('body','Тело / '+m.body,m.body,p.body))}
    ${row(tick('rested','Высыпается',p.rested),tick('trusted','Доверяет',p.trusted))}
    ${p.id==='petBoa'?row(text('load','Заряд Аэрогиппо',80,p.load),number('doses','Дозы',5,p.doses)):''}
    ${field('Травмы и заметки',`<textarea maxlength="1000" data-pet-field="notes" rows="2">${esc(p.notes)}</textarea>`)}
    ${row(act('edit','Сохранить','check'))}
    <small>Укажите положительные ПЗ после стабилизации или для исправления ошибочного спасброска. Изменения вступят в силу при сохранении.</small>`)
}
function combat(p,m,s,act){
  const blocked=p.dead||s.training
  const attack=m.attacks.map(([title,base,rof,dice],j)=>{
    const cooling=!j&&p.cooling
    return `<strong>${title}</strong> · С# ${base} · СКА ${rof}${row(
      act('attack','Атака','dices',blocked||cooling,j),
      dice?act('damage','Урон · '+dice+'к6','dice-5',blocked,j):'',
      !j&&p.id==='petWolf'?act('grapple','В захвате · 5к6','dice-5',blocked):'',
      !j&&p.id==='petRat'?act('venom','Яд · 1к6','dice-5',blocked):'',
      !j&&p.id==='petBoa'?act('inject','Попадание · −1 доза','minus',blocked||!p.doses):'',
      cooling?act('cooled','Ход пропущен','check',blocked):''
    )}`
  }).join('')
  return `${m.ability?`<p>${m.ability}</p>`:''}
    ${p.id==='petBoa'?`<small>Аэрогиппо · ${esc(p.load)||'пусто'} · ${p.doses}/5</small>`:''}
    ${p.id==='petTurtle'?row(act('shell',p.hidden?'Выйти из панциря':'Спрятаться','shield',blocked),
      act('matrix',p.used?'Новый день':'Вернуть ОС','heart',blocked||!p.used&&p.body===m.body)):''}
    ${attack}
    ${p.id==='petBear'?row(act('rise','Восстановление','dices',blocked),act('strike','Трёхрукий удар','dices',blocked)):''}
    ${row(select('skill','Основы навыков',m.skills.map(([name,base],j)=>[j,name+' · '+base])),act('roll','Проверка','dices',blocked))}
    ${row(act('init','Инициатива','dices',blocked),p.hp||p.dead?'':act('save','Спасбросок +'+p.saves,'dices'))}
    ${!p.dead?section('Получить урон',row(
      number('amount','Урон',999,1,1),
      select('zone','Зона',p.hidden?[['body','Панцирь']]:[['body','Тело'],['head','Голова ×2']]),
      select('kind','Тип',[['normal','Обычный'],['melee','Половина ОС'],['piercing','Бронебойный'],['direct','Прямо в ПЗ']]),
      act('hit','Применить','minus'))):''}`
}
function card(h,d,p,i,print){
  const m=pets[p.id],s=petStatus(h,d,p),paid=p.paid===h.housing.month
  const name=p.name?esc(p.name)+' · '+m.name:m.name+' №'+(i+1)
  const state=p.dead?'Погиб':!p.hp?'Смертельное ранение':s.serious?'Тяжёлое ранение':''
  const control=s.training?'Только ест и спит':s.reasons.length?'Решает рефери · '+s.reasons.join(', '):'Слушается команд'
  const info=`<small>${m.level} · Interface, стр. ${m.page} · ${lifestyles[m.food][0]}${m.double?' ×2':''} · ${eb(petCost(m))}/мес. · Мест для сна ${m.beds}</small>
    <p>ОС головы ${s.head} · ОС тела ${p.body} · Тяжёлое ранение &lt; ${m.threshold} · Спасбросок ${m.save}${p.saves?' (штраф +'+p.saves+')':''}</p>
    ${state?`<b class="redAlert">${state}${!p.dead&&s.penalty?' · −'+s.penalty:''}</b>`:''}
    ${p.dead?'':`<p class="${s.training||s.reasons.length?'redAlert':''}">${control}</p>`}
    <small>${stats(m)}</small>`
  const title=name+' · '+p.hp+'/'+m.hp+' ПЗ · '+(p.dead?'погиб':paid?'оплачено':'к оплате '+eb(petCost(m)))
  if(print)return `<div class="redPetCard"><h4>${title}</h4>${info}<p>${m.gear} ${m.ability||''}</p>
    ${m.attacks.map(([weapon,base,rof,dice])=>weapon+' · С# '+base+' · СКА '+rof+(dice?' · '+dice+'к6':'')).join('<br>')}
    <small>${m.skills.map(([label,base])=>label+' '+base).join(' · ')}</small>
    ${p.hidden?'В панцире. ':''}${p.used?'Наноматрица использована. ':''}${p.cooling?'Дыхание на перезарядке. ':''}
    ${p.load?esc(p.load)+' · '+p.doses+'/5':''}
    ${p.mods.map(mod=>'<small>'+modTitle(mod)+'</small>').join('')}
    ${p.notes?'<p>'+esc(p.notes)+'</p>':''}</div>`
  const act=(op,label,symbol,off,j)=>action(op+':'+i+(j===undefined?'':':'+j),label,symbol,off)
  return `<details class="redPetCard" data-pet="${i}"><summary><span>${title}</span>${icon('chevron-down',15)}</summary>
    ${info}
    ${row(paid||p.dead?'':act('pay','Оплатить · '+eb(petCost(m)),'hand-coins',h.money<petCost(m)),
      !p.dead&&!s.training&&s.reasons.length?act('handle','Вернуть контроль','dices'):'')}
    ${care(p,m,act)}
    ${combat(p,m,s,act)}
    ${customization(p,m,act)}
    ${section('Убрать питомца',row(tick('confirm','Удалить без возврата денег'),act('remove','Удалить','trash-2')))}
    </details>`
}
export function petView(h,d,print=false){
  const matrix=h.kit.traumaMatrix
  if(!h.pets.length&&!matrix)return ''
  const {total,due,beds}=petBill(h)
  return `<div class="redPets">
    ${matrix?`<p>Наноматрица владельца ×${matrix} · действие раз в день за каждую. Отмечайте расход вручную.</p>
      ${print?'':row(action('restore','Восстановить ОС кожи','shield',!h.wear.skinHead&&!h.wear.skinBody))}`:''}
    ${h.pets.length?`<h4>Cyberpet® · ${h.pets.length}</h4>
      <p>Месяц ${h.housing.month} · ${eb(total)}/мес. · Мест для сна ${beds}</p>
      ${print?'':`<small>Оплата за полный месяц с момента покупки. ${handling} · ${d.bases[handling]} / 10. Временный контроль возможен с разрешения рефери.</small>
      ${due?row(action('all','Оплатить всех · '+eb(due),'hand-coins',due>h.money)):''}`}
      ${h.pets.map((p,i)=>card(h,d,p,i,print)).join('')}`:''}</div>`
}

function petRoll(tools,title,base,penalty,resolve){
  tools.askDice(title,[{count:1,sides:10,bonus:base-penalty}],(roll,manual)=>{
    const face=roll(10)
    const finish=next=>{
      const {extra,total}=redCheck(base,penalty,face,next)
      const effect=resolve?.(total)||''
      tools.show(title,`<div class="diceResult row"><b>${total}</b><div>Основа ${base} + к10 (${face})${extra?' '+(extra<0?'−':'+')+' '+Math.abs(extra):''}${penalty?' − '+penalty:''}</div></div>${effect}`)
    }
    if(manual&&(face===1||face===10))return tools.askDice(face===1?'Критический провал':'Критический успех',[{count:1,sides:10}],finish)
    finish(roll)
  })
}
function damage(h,tools,title,count,area){
  tools.askDice(title,[{count,sides:6}],roll=>{
    const dice=Array.from({length:count},()=>roll(6))
    const total=dice.reduce((a,b)=>a+b,0)
    const critical=dice.filter(n=>n===6).length>=2
    const ordinary='<p>Критическая травма · 5 ПЗ напрямую.</p>'+targetTrauma()
    tools.show(title,`<div class="diceResult row"><b>${total}</b><div>${dice.join(' + ')}</div></div>`+
      (critical?tarotPrompt(h.tarot,dice,ordinary,area,total):''))
  })
}
function editedPet(p,m,input){
  const next={...p,name:input('name').value.trim(),notes:input('notes').value,
    trusted:input('trusted').checked,rested:input('rested').checked}
  for(const key of ['hp','head','body']){
    const n=input(key).valueAsNumber
    if(!Number.isInteger(n)||n<0||n>m[key])return
    next[key]=n
  }
  if(next.hp){next.dead=false;next.saves=0}
  if(p.id==='petBoa'){
    next.load=input('load').value.trim()
    next.doses=input('doses').valueAsNumber
    if(!Number.isInteger(next.doses)||next.doses<0||next.doses>5||next.doses&&!next.load)return
  }
  return next
}
export function changePet(h,d,target,tools){
  const [op,index,arg]=target.dataset.value.split(':')
  const i=Number(index),j=Number(arg),p=h.pets[i]
  const panel=target.closest?.('[data-pet]')
  const input=key=>panel.querySelector('[data-pet-field="'+key+'"]')
  const done=message=>{
    const expanded=panel&&Array.from(panel.querySelectorAll('details'),el=>el.open)
    tools.done(message)
    if(!expanded||typeof document==='undefined'||op==='remove')return
    const current=document.querySelector('[data-pet="'+i+'"]')
    if(!current)return
    current.open=true
    current.querySelectorAll('details').forEach((el,k)=>el.open=!!expanded[k])
    current.querySelector('[data-value="'+target.dataset.value+'"]')?.focus({preventScroll:true})
  }
  if(op==='restore'&&h.kit.traumaMatrix){
    h.wear.skinHead=h.wear.skinBody=0
    return done('ОС Бронеткани или Подкожной брони восстановлена.')
  }
  if(op==='all')return done(payPets(h)||'Содержание оплачено.')
  if(!p)return
  const m=pets[p.id],s=petStatus(h,d,p)
  const title=label=>(p.name||m.name)+' · '+label
  if(op==='pay')return done(payPets(h,i)||'Содержание оплачено.')
  if(op==='remove'){
    if(!input('confirm').checked)return tools.show('Удаление питомца','<p>Сначала подтвердите удаление без возврата денег.</p>')
    const error=consumeGear(h,p.id)
    if(error)return done(error)
    h.pets.splice(i,1)
    return done('Питомец убран с листа.')
  }
  if(op==='edit'){
    const next=editedPet(p,m,input)
    if(!next)return tools.show('Проверьте карточку','<p>ПЗ и ОС должны быть целыми от нуля до предела. Для Аэрогиппо укажите вещество и от 0 до 5 доз.</p>')
    Object.assign(p,next)
    return done('Карточка сохранена.')
  }
  if(op==='detach'&&p.mods[j]){
    p.mods.splice(j,1)
    return done('Имплант снят.')
  }
  if(p.dead)return
  if(op==='install'){
    const name=input('mod').value.trim(),dc=input('dc').valueAsNumber,slots=input('slots').valueAsNumber
    const free=m.slots-p.mods.reduce((n,mod)=>n+mod.slots,0)
    if(!name||!Number.isInteger(dc)||dc<1||dc>99||!Number.isInteger(slots)||slots<0||slots>free||
      !slots&&p.mods.some(mod=>!mod.slots))return tools.show('Проверьте имплант','<p>Нужны название, СЛ от 1 до 99 и свободные слоты. Только один имплант может занимать 0 слотов.</p>')
    p.mods.push({name,dc,slots,ready:false})
    return done('Нужен день тренировки.')
  }
  if(op==='train'&&p.mods[j]&&!p.mods[j].ready){
    const mod=p.mods[j]
    return tools.rollRedCheck({base:d.bases[handling],dc:mod.dc,title:title(handling+' · СЛ '+mod.dc),
      onResult:({total})=>{
        mod.ready=total>mod.dc
        done(handling+' · '+total+' против СЛ '+mod.dc+' · '+(mod.ready?'имплант освоен':'попробуйте ещё раз после тренировки'))
      }})
  }
  if(op==='save'&&!p.hp)return tools.askDice(title('Спасбросок от смерти'),[{count:1,sides:10,bonus:p.saves}],roll=>{
    const {total,dead}=petSave(p,roll(10))
    done('Спасбросок · '+total+' против '+m.save+' · '+(dead?'питомец погиб':'питомец жив'))
  })
  if(op==='hit'){
    const amount=input('amount').valueAsNumber,zone=input('zone').value,kind=input('kind').value
    if(!Number.isInteger(amount)||amount<1||amount>999||!['body','head'].includes(zone)||zone==='head'&&p.hidden||
      !['normal','melee','piercing','direct'].includes(kind))return tools.show('Проверьте урон','<p>Нужно целое число от 1 до 999.</p>')
    const hit=armorHit(p[zone],amount,kind,zone==='head')
    const mortal=!p.hp&&hit.damage>0
    if(mortal)p.saves=Math.min(999,p.saves+1)
    p.hp=Math.max(0,p.hp-hit.damage)
    p[zone]-=hit.wear
    return done('Потеряно ПЗ · '+hit.damage+' · Износ ОС · '+hit.wear+(mortal?' · Запишите критическую травму.':''))
  }
  if(s.training)return
  if(op==='handle'&&s.reasons.length)return tools.rollRedCheck({base:d.bases[handling],title:title(handling)})
  if(op==='init')return tools.askDice(title('Инициатива'),[{count:1,sides:10,bonus:m.stats[1]}],roll=>{
    const face=roll(10)
    tools.show(title('Инициатива'),`<div class="diceResult row"><b>${m.stats[1]+face}</b><div>РЕФ ${m.stats[1]} + к10 (${face})</div></div>`)
  })
  if(op==='roll'){
    const skill=m.skills[Number(input('skill').value)]
    if(skill)return petRoll(tools,title(skill[0]),skill[1],s.penalty)
  }
  if(op==='attack'&&m.attacks[j]&&!(p.cooling&&!j)){
    const [label,base]=m.attacks[j]
    return petRoll(tools,title(label),base,s.penalty,()=>{
      if(p.id==='petNewt'&&!j){p.cooling=true;done()}
      return ''
    })
  }
  if(op==='damage'&&m.attacks[j]?.[3])return damage(h,tools,title(m.attacks[j][0]),m.attacks[j][3],p.id==='petNewt')
  if(op==='venom'&&p.id==='petRat')return damage(h,tools,title('Яд · прямо в ПЗ'),1,false)
  if(op==='grapple'&&p.id==='petWolf')return damage(h,tools,title('Челюсть · цель в захвате'),5,false)
  if(op==='inject'&&p.doses){--p.doses;return done('Осталось доз · '+p.doses)}
  if(op==='cooled'&&p.cooling){p.cooling=false;return done('Огненное дыхание доступно.')}
  if(p.id==='petTurtle'){
    if(op==='shell'){p.hidden=!p.hidden;return done()}
    if(op==='matrix'){
      if(p.used)p.used=false
      else if(p.body<m.body){p.body=m.body;p.used=true}
      return done()
    }
  }
  if(p.id==='petBear'&&(op==='rise'||op==='strike')){
    const rise=op==='rise'
    return petRoll(tools,title(rise?'Восстановление · СЛ 13':'Трёхрукий удар · СЛ 15'),10,s.penalty,total=>{
      if(rise)return total>13?'<p>Подъём без затрат действия.</p>':'<p>Подъём требует действия.</p>'
      if(total>15)return '<p>Выберите захват или его завершение, ещё одну атаку, случайную травму тела или −4 ОС всех доспехов последней цели.</p>'+targetTrauma()
      p.hp=Math.max(0,p.hp-5)
      done()
      return '<p>Провал. Медведь потерял 5 ПЗ.</p>'
    })
  }
}
