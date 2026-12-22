import {icon,ib,button,esc} from './views.js'
import {askRedCheck,checkFormula} from './red-check.js'
import {netActions,netLimit} from './red-role-tables.js'
import {scriptView} from './red-script-views.js'
import {classes,programs,programInfo,deckInfo,presets} from './red-net-data.js'
import {decks} from './red-net-market.js'
import {netSkills} from './red-abilities.js'
import {netButton as btn,personalAction,storageControls,reserveView} from './red-net-personal-views.js'
import {changeProgram,deckProblem,deckAction,netHit,netBonus,interfaceProblem,destroyProgram,restorePrograms,selectDeck,toggleDeckPort,installed,extraNetAction} from './red-net.js'

const select=(key,label,options)=>`<label class="field"><span>${label}</span>
  <span class="select"><select data-red-deck="${key}">${options}</select>${icon('chevron-down',16)}</span></label>`
function info(item,showRez=true){
  const stats=[]
  if(item.target)stats.push('Цель · '+item.target)
  if(item.kind==='ice')stats.push('ВСП '+item.per,'РЕА '+item.speed)
  if(item.kind==='ice'||item.kind==='attack')stats.push('АТК '+item.atk)
  if(item.rez)stats.push('ЗАЩ '+item.def)
  if(item.rez&&showRez)stats.push('ЦЕЛ '+item.rez)
  if(item.page)stats.push('Interface · стр. '+item.page)
  return `<small>${stats.length?stats.join(' · ')+'<br>':''}${esc(item.tip)}</small>`
}
function shop(h){
  const groups=Object.entries(classes).map(([kind,title])=>
    `<optgroup label="${title}">${[...programs.values()].filter(item=>item.kind===kind).map(item=>
      `<option value="${item.id}">${item.name} · ${item.price} eb</option>`).join('')}</optgroup>`).join('')
  const remove=h.net.loadout.map((row,i)=>{
    const item=programInfo(row)
    return `<div class="redNetLine"><b>${i+1} · ${esc(item.name)}</b>
      ${row.manual?btn('discard:loadout:'+i,'Удалить','minus'):btn('refund:'+i,row.issued?'Убрать без возврата eb':'Отменить · '+item.price+' eb','minus')}</div>`
  }).join('')
  return `<details class="redNetShop" data-red-role-panel="netShop">
    <summary>Купить программы и железо ${icon('chevron-down',15)}</summary>
    ${select('item','Программы и железо',groups)}
    <div class="redNetPreview">${preview(programs.values().next().value)}</div>
    <div class="redNetLine">${btn('buy','Установить','plus',false,'primary small')}${btn('buy:reserve','Купить в запас')}<span>${h.money.toLocaleString('ru-RU')} eb</span></div>
    <small>Установка или снятие · 1 час. Отмена покупки возвращает полную цену.</small>
  </details>${remove?`<details class="redNetRemoval">
    <summary>Снять программы и железо ${icon('chevron-down',15)}</summary>
    ${remove}</details>`:''}`
}
function preview(item){
  return `<strong>${item.name} · ${item.price} eb · ${item.slots===1?'1 слот':'2 слота'}</strong>${info(item)}`
}
export function restoreNetItem(root,id){
  const field=root.querySelector('[data-red-deck=item]')
  if(!field||!programs.has(id))return
  field.value=id
  root.querySelector('.redNetPreview').innerHTML=preview(programs.get(id))
}
const programIcons={boost:'zap',defense:'shield',attack:'sword',ice:'skull',hardware:'component'}
function card(h,row,i,print,rank){
  const item=programInfo(row)
  const isIce=item.kind==='ice',trackRez=item.rez&&(row.active||row.manual)
  const controls=[]
  const action=(key,title,symbol)=>controls.push(btn(key+':'+i,title,symbol,!!deckProblem(h,key,i)))
  let status=''
  if(row.id==='snakeTrap'&&h.net.trapUsed||row.id==='quickWash'&&h.net.washUsed)status='Использовано за нетран'
  if(!h.net.online&&!h.net.factory&&!print)controls.push(storageControls(h,row,i,'loadout',rank))
  if(!print&&h.net.online&&item.kind!=='hardware'&&rank){
    if(row.active){
      status=row.rez?'В работе':'Нецелостна'
      if(row.rez){
        if(isIce)action('attack','Атака','target')
        controls.push(btn('defend:'+i,'Защита','shield'))
      }
      action('stop','Отключить')
    }else{
      status=row.used?(item.once?'Использовано за нетран':'Использовано за ход'):'Готово'
      if(item.kind==='attack')action('attack','Атака','target')
      else action('activate','Запустить','zap')
    }
  }
  return `<div class="redNetCard ${row.active&&row.rez?'running':''}" data-kind="${item.kind}">
    <div class="redNetLine"><b>${print?'':icon(programIcons[item.kind],17)}${i+1} · ${esc(item.name)}</b>${trackRez?`<strong>ЦЕЛ ${row.rez}/${item.rez}</strong>`:''}</div>
    <small>${classes[item.kind]} · ${item.slots===1?'1 слот':'2 слота'}${status?' · '+status:row.active?' · В работе':''}</small>
    ${!print&&trackRez?`<meter min="0" max="${item.rez}" value="${row.rez}" aria-label="ЦЕЛ"></meter>`:''}
    ${info(item,!trackRez)}
    ${!print&&controls.length?`<div class="row wrapRow">${controls.join('')}</div>`:''}</div>`
}
function damageControls(net){
  const targets=net.loadout.map((row,i)=>row.active&&row.rez?
    `<option value="${i}">${i+1} · ${esc(programInfo(row).name)} (ЦЕЛ)</option>`:'').join('')
  const removable=net.loadout.map((row,i)=>programInfo(row).kind!=='hardware'?
    `<option value="${i}">${i+1} · ${esc(programInfo(row).name)}</option>`:'').join('')
  return `<div class="redNetHit">${select('target','Входящий урон',
    '<option value="program">По мозгу · программа</option><option value="ice">По мозгу · чёрный лёд</option>'+
    '<option value="other">По мозгу · прочее</option>'+targets)}
    <div class="row"><input type="number" inputmode="numeric" min="1" max="999" aria-label="Сетевой урон" placeholder="Урон">
    ${btn('hit','Применить','heart-pulse')}</div>
    <small>Урон по мозгу идёт напрямую по ПЗ с учётом Доспехов и Щита. Для восстановления ЦЕЛ отключите программу и запустите её снова, если лимит позволяет.</small>
    ${removable?`<details><summary>Уничтожение программы ${icon('chevron-down',15)}</summary>
      ${select('destroy','Программа',removable)}
      <div class="row wrapRow">
      ${installed(net,'snakeTrap')&&!net.trapUsed?btn('trap','Случайная цель · Змееловка','shield'):''}
      ${btn('destroy','Отметить уничтожение')}</div></details>`:''}</div>`
}
function deckChoice(h,deck){
  if(deck.choices.length<2&&!h.net.deck&&h.fbc?.model!=='wiseman')return ''
  const active=h.net.factory||h.net.deck
  const option=(value,title)=>`<option value="${value}" ${active===value?'selected':''}>${title}</option>`
  const normal=option('','Автовыбор по вместимости')+
    deck.choices.map(key=>option(key,key==='personal'?esc(h.net.personal.name):decks[key].name)).join('')
  const factory=h.fbc?.model==='wiseman'?`<optgroup label="Мудрец · штатные наборы">
    ${Object.entries(presets).map(([key,p])=>option(key,p.name)).join('')}</optgroup>`:''
  return select('deck','Активная кибердека','<optgroup label="Личный набор">'+normal+'</optgroup>'+factory)
}
function bootChoice(deck){
  if(!deck.starts)return ''
  const title=programs.get(deck.model.start).name
  const options=Array.from({length:deck.starts+1},(_,n)=>
    `<option value="${n}" ${n===deck.starts?'selected':''}>${n?title+' × '+n:'Не запускать'}</option>`).join('')
  return select('starts','Запуск при входе · бесплатно',options)
}
const reaction=(h,d)=>d.ranks.netrunner+netBonus(h.net,'Реакция')+(d.street.netSpeed||0)
const skillTitle=(h,skill)=>h.edge.enabled&&skill==='Бэкдор'?'Взлом':skill
const tips={
  'Сканер':'Поиск точек доступа · СЛ 8','Бэкдор':'Обход пароля','Следопыт':'Карта архитектуры',
  'Контроль':'Управление узлом','Идентификация':'Анализ файлов','Вирус':'Изменения в ядре',
  'Подкат':'Уход от чёрного льда','Плащ':'Скрытие следов','Разряд':'Атака · 1к6'
}
const skillIcons={
  'Сканер':'scan-face','Бэкдор':'key-round','Следопыт':'map','Контроль':'component','Идентификация':'search',
  'Вирус':'dna','Подкат':'orbit','Плащ':'hat-glasses','Разряд':'zap'
}
function segments(value,max){
  return `<div class="redNetMeter" aria-hidden="true">${Array.from({length:max},(_,i)=>i<value?'<i class="lit"></i>':'<i></i>').join('')}</div>`
}
function interfacePanel(h,d){
  const max=netLimit(h),left=Math.max(0,max-h.netSpent),net=h.net
  const rows=Object.entries(tips).map(([skill,tip])=>{
    const error=net.online?interfaceProblem(h,skill):'',bonus=netBonus(net,skill)
    const name=skillTitle(h,skill)+(bonus?' +'+bonus:'')
    return `<button type="button" class="small" data-action="redDeck" data-value="quick:${skill}"${error?' disabled':''}>
      ${icon(skillIcons[skill],19)}<b>${name}</b><small>${error||tip}</small></button>`
  })
  return `<section class="redNetPanel redConsole" data-part="netInterface">
    <div class="redNetBar">
      <h3>${icon('binary',21)}Интерфейс <span>Ранг ${d.ranks.netrunner}</span></h3>
      ${button('jump','Программы','chevron-down','plain redNetJump','netPrograms')}
    </div>
    <div class="redNetTurn">
      <div><b>Действия · ${left} / ${max}</b>${segments(left,max)}</div>
      ${ib('redNet','minus','Потратить действие','spend',left?'':'disabled')}
      ${ib('redNet','plus','Вернуть действие','refund',h.netSpent?'':'disabled')}
      ${button('redNet','Новый ход','rotate-ccw','small','reset',h.netSpent||net.online?'':'disabled')}
    </div>
    <small>${net.online?'Расход действий учитывается автоматически.':'Вне сети отмечайте расход действий вручную.'}</small>
    <div class="redNetQuick">${rows.join('')}</div>
    ${net.online?damageControls(net):''}
  </section>`
}
function connection(h,d,deck,entryProblem){
  const net=h.net
  if(!deck.base)return button('redShop','Купить кибердеку','hand-coins','primary small','decks')
  if(!d.ranks.netrunner)return ''
  if(!net.online)return bootChoice(deck)+btn('enter','Войти в сеть','zap',!!entryProblem,'primary small')+
    (h.kit.deckPort&&!net.factory?btn('port',net.port?'Отсоединить от Нейропорта':'Подключить к Нейропорту','component'):'')
  return (net.targets.length?'<small>Выход у каждой цели</small>':btn('leave','Выйти из сети','globe',!!deckProblem(h,'leave'),'primary small'))+
    btn('react','Реакция · '+reaction(h,d),'dices')+btn('defense','Защита · '+d.ranks.netrunner,'shield')+
    (d.street.six?btn('six',net.sixUsed?'Шестистволка использована':'Шестистволка · +1 действие за 1 ЧЕЛ','zap',net.sixUsed||net.meat||!h.netSpent||h.loss>=999):'')
}
function deckHeader(h,d,deck,name,specs){
  const net=h.net,labels=[]
  const entryProblem=d.ranks.netrunner&&deck.base&&!net.online?deckProblem(h,'enter'):''
  if(!d.ranks.netrunner)labels.push('Для входа в сеть и проверок Интерфейса нужна роль Нетраннер.')
  if(deck.base){
    if(net.factory)labels.push('Штатный набор «Мудреца» · Interface, стр. 152. Чтобы изменять программы, выберите личный набор вне сети.')
    else if(deck.choices.length>1)labels.push('У личных дек общий набор программ и железа.')
    if(deck.model.tip)labels.push(deck.model.tip)
    if(deck.suit)labels.push('В костюм помещается один однослотовый модуль железа.')
    if(d.ranks.netrunner){
      if(entryProblem)labels.push(entryProblem)
      if(!deck.virtual)labels.push('Без очков виртуальности или импланта «Виртуальность» в сети вы не воспринимаете физический мир.')
      if(net.online&&d.street.netSpeed)labels.push('Шестистволка · Реакция в сети '+(d.street.netSpeed>0?'+':'')+d.street.netSpeed+'.')
    }
  }
  return `<div class="redDeckHeader${net.online?' online':''}">
    <div class="redDeckDisplay">
      <div class="redDeckStatus">Кибердека <span>${net.online?'В сети':'Вне сети'}</span></div>
      <h3>${deck.base?esc(name):'Нет кибердеки'}</h3>
      ${deck.base?`<div class="redDeckMetrics">
        <div><b>Слоты ${deck.used} / ${deck.slots}</b>${segments(deck.used,deck.slots)}</div>
        <span>${icon('orbit',17)}до ${deck.range} м</span></div>`:
        '<p>Выберите готовую модель на Ночном рынке или укажите параметры своей деки.</p>'}
      ${specs?`<small>${specs}</small>`:''}
      <div class="redDeckControls">${net.online?'':deckChoice(h,deck)}${connection(h,d,deck,entryProblem)}
        ${!net.online&&!net.factory?btn('personalDeck',net.personal?'Настроить свою деку':'Своя кибердека','component'):''}</div>
    </div>
    ${labels.length?`<p class="redDeckNotes">${icon('circle-alert',16)}${labels.join(' ')}</p>`:''}
    ${net.online?`<details class="redEmergency"><summary>Аварийный выход ${icon('chevron-down',15)}</summary>
      <p>${d.street.six?'С Шестистволкой выход безопасен, если его не вызвала программа. В остальных случаях учитывайте эффекты льда.':'Примените эффекты всего встреченного целостного вражеского чёрного льда. Запишите урон по мозгу до отключения.'}</p>
      ${net.targets.length?'Для нужной цели выберите «Обрыв связи».':btn('unsafe','Прервать соединение')}</details>`:''}
  </div>`
}
export function netView(h,d,print=false){
  const net=h.net,deck=deckInfo(net,h.kit,h.gloves,h.chair),rank=d.ranks.netrunner
  const reserve=reserveView(h,print,info)
  if(print&&!deck.base)return reserve
  const name=net.factory?'Мудрец · '+presets[net.factory].name:deck.model?.name
  const specs=[
    deck.arm&&'Киберрука и улучшения +'+deck.extra,
    deck.suit&&(h.kit.bcLotos?'Lotos':'Bodyweight')+' '+Number(deck.suitUsed)+'/1',
    deck.fbcSlots&&'Бодивейт ПКТ '+deck.fromSuit+'/'+deck.fbcSlots,
    deck.base&&h.kit.megaDisk&&'Мегадиски '+deck.disks+'/'+h.kit.megaDisk,
    net.port?'В Нейропорте':deck.integrated?'Без разъёма':''
  ].filter(Boolean).join(' · ')
  const hardware=deck.key==='personal'&&(net.personal.used||net.personal.hardware.length)?
    `<small>Своё железо · занято слотов ${net.personal.used}${net.personal.hardware.length?' · '+esc(net.personal.hardware.join(', ')):''}</small>`:''
  const backup=net.backup.length?`<div class="redNetCard"><b>Резервный диск</b>
    <small>Зарезервировано слотов · ${net.backup.length}. ${esc(net.backup.map(p=>programInfo(p).name).join(', '))}</small>
    ${print?'':btn('restore','Восстановить · мясное действие')}</div>`:''
  const cards=net.loadout.map((row,i)=>card(h,row,i,print,rank)).join('')
  if(print)return `<section class="redNet"><div class="redNetLine"><h4>Кибердека</h4><strong>Слоты ${deck.used} / ${deck.slots}</strong></div>
    <small>${esc(name)} · до ${deck.range} м${specs?' · '+specs:''}</small>${hardware}${backup}${cards}${reserve}</section>`
  const editable=!net.online&&!net.factory
  return `<section class="redNet">
    ${deckHeader(h,d,deck,name,specs)}
    ${rank&&deck.base&&h.edge.enabled?scriptView(h,d,deck):''}
    <div class="redNetLayout">
      ${rank?interfacePanel(h,d):''}
      <section class="redNetPanel redNetPrograms" data-part="netPrograms">
        <div class="redNetBar"><h3>${icon('layers',20)}Программы и железо</h3>
          ${rank?button('jump','Проверки','chevron-up','plain redNetJump','netInterface'):''}
          ${editable?btn('personalProgram:'+(deck.base?'loadout':'reserve'),'Своя программа','plus'):''}</div>
        ${hardware}${backup}
        ${editable&&net.loadout.some(p=>p.manual)?'<small>Вне сети ЦЕЛ меняется вручную. При входе программы начнут новый нетран с полной ЦЕЛ.</small>':''}
        ${cards?`<div class="redNetGrid">${cards}</div>`:
          `<p class="redNetEmpty">${deck.base?'На деке пока нет программ. Добавьте свою или купите готовую ниже.':'Свои программы можно создать по шаблону и хранить в запасе, пока нет деки.'}</p>`}
        ${reserve}${editable&&deck.base?shop(h):''}
      </section>
    </div>
  </section>`
}

// Отменённый бросок (включая дополнительный к10) не должен расходовать действие.
function check(tools,title,base,penalty,{commit,tip='',rolls=[],twice=false,allowLuck=true}={}){
  const {askDice,show,done}=tools
  askRedCheck(askDice,{title,base,penalty,twice,allowLuck},(result,results)=>{
    const {total}=result
    if(commit){
      const error=commit()
      done(error)
      if(error)return
    }
    const effects=rolls.map((n,i)=>btn('effect:'+n,(rolls.length===2?(i?'Лёд · ':'Программа · '):'Эффект · ')+n+'к6','dices'))
    show(title,`<div class="diceResult row" role="status"><b>${total}</b><div>${checkFormula(base,penalty,result)}</div></div>
      ${twice?`<p>Быстрая мойка · результаты ${results[0].total} и ${results[1].total}. Выбран лучший.</p>`:''}
      ${tip?`<p>${esc(tip)}</p>`:''}
      ${effects.length?`<div class="row wrapRow">${effects.join('')}</div>`:''}`)
  })
}
export function rollInterface(h,d,skill,tools){
  const error=interfaceProblem(h,skill)
  if(error)return tools.done(error)
  const scanner=skill==='Сканер'&&!h.edge.enabled
  const tips={'Вирус':'Отметьте дополнительные сетевые действия вручную по решению рефери.',
    'Разряд':'При попадании нанесите 1к6 по ЦЕЛ программы или по мозгу нетраннера.',
    'Сканер':scanner?'Мясное действие заменяет сетевые действия этого хода.':'Потрачено одно сетевое действие.'}
  const wash=skill==='Плащ'&&installed(h.net,'quickWash')
  const name=skillTitle(h,skill)
  return check(tools,'Интерфейс · '+name,d.ranks.netrunner+netBonus(h.net,skill),d.penalty,{commit:()=>{
    if(skill==='Подкат')h.net.slide=true
    if(scanner)h.net.meat=true
    if(wash)h.net.washUsed=true
    h.netSpent=scanner?netActions(d.ranks.netrunner):h.netSpent+1
    return ''
  },tip:tips[skill],rolls:skill==='Разряд'?[1]:[],twice:wash})
}

export function changeNet(h,d,el,tools){
  if(personalAction(h,el,tools))return
  const {done,askDice,show}=tools,root=el.closest('.redNet')
  if(el.dataset.redDeck){
    if(el.dataset.redDeck==='deck')return done(selectDeck(h,el.value))
    if(el.dataset.redDeck==='item')restoreNetItem(root,el.value)
    return
  }
  const [action,param,index]=el.dataset.value.split(':'),i=Number(param)
  if(action==='buy')return done(changeProgram(h,root.querySelector('[data-red-deck=item]').value,undefined,param))
  if(action==='refund')return done(changeProgram(h,null,i))
  if(['discard','discardConfirmed'].includes(action)&&['reserve','loadout'].includes(param)){
    const row=h.net[param][Number(index)]
    if(!row)return
    if(action==='discardConfirmed'){
      el.closest('dialog')?.close()
      return done(changeProgram(h,null,Number(index),param))
    }
    const item=programInfo(row)
    return show('Удалить запись?',`<p>${esc(item.name)} · ${row.issued||row.manual?'без возврата eb':'вернётся '+item.price+' eb'}</p>
      <div class="row wrapRow">${btn('discardConfirmed:'+param+':'+index,'Удалить')}${button('close','Отмена')}</div>`)
  }
  if(!d.ranks.netrunner)return
  if(action==='quick'&&netSkills.includes(param)){
    if(h.net.online)return rollInterface(h,d,param,tools)
    return check(tools,'Интерфейс · '+skillTitle(h,param),d.ranks.netrunner+netBonus(h.net,param),d.penalty,
      {tip:tips[param]+' · ручной учёт действий',rolls:param==='Разряд'?[1]:[]})
  }
  if(action==='port')return done(toggleDeckPort(h))
  if(action==='enter')return done(deckAction(h,'enter',Number(root?.querySelector('[data-red-deck=starts]')?.value||0)))
  if(action==='six')return done(extraNetAction(h))
  if(action==='trap')return done(destroyProgram(h,Number(root.querySelector('[data-red-deck=destroy]').value),true))
  if(action==='destroy'){
    const index=Number(root.querySelector('[data-red-deck=destroy]').value),item=programInfo(h.net.loadout[index])
    const backed=item.kind!=='ice'&&h.net.loadout.some(row=>row.id==='backup')
    return show('Программа уничтожена?',`<p>${esc(item.name)} · ${backed?'Копия сохранится на резервном диске.':'Программа исчезнет без возврата денег.'}</p>
      <div class="row wrapRow">${btn('erase:'+index,'Подтвердить')}${button('close','Отмена')}</div>`)
  }
  if(action==='erase'){
    el.closest('dialog')?.close()
    return done(destroyProgram(h,i))
  }
  if(action==='restore')return done(restorePrograms(h))
  if(action==='hit'){
    const target=root.querySelector('[data-red-deck=target]').value
    return done(netHit(h,/^\d+$/.test(target)?Number(target):target,Number(root.querySelector('input[aria-label="Сетевой урон"]').value)))
  }
  if(action==='effect'&&[1,2,3,4,6].includes(i))return askDice('Эффект программы',[{count:i,sides:6}],roll=>{
    const values=Array.from({length:i},()=>roll(6))
    show('Эффект программы',`<div class="diceResult row" role="status"><b>${values.reduce((sum,n)=>sum+n,0)}</b><div>${i}к6 · ${values.join(' + ')}</div></div>`)
  })
  if(action==='react'&&h.net.online)return check(tools,'Встреча с чёрным льдом',reaction(h,d),d.penalty)
  if(action==='defense'&&h.net.online)return check(tools,'Защита нетраннера',d.ranks.netrunner,d.penalty)
  const row=h.net.loadout[i],item=row&&programInfo(row)
  if(action==='defend'&&row?.active&&row.rez)return check(tools,item.name+' · защита',item.def,0,{allowLuck:false})
  if(action==='attack'||action==='manualAttack'){
    const manual=action==='manualAttack'
    if(manual&&(h.net.online||!row?.manual||!(item.kind==='attack'||item.kind==='ice'&&row.active&&row.rez)))return
    const error=!manual&&deckProblem(h,action,i)
    if(error)return done(error)
    const ice=item.kind==='ice'
    return check(tools,item.name+' · атака',item.atk+(ice?0:d.ranks.netrunner),ice?0:d.penalty,{
      commit:manual?null:()=>deckAction(h,action,i),tip:item.tip,rolls:item.rolls,allowLuck:!ice})
  }
  return done(deckAction(h,action,i))
}
