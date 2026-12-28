import {button,esc,info,link,school14} from './views.js'
import {short} from './rules.js'
import {is14,incapacitated} from './dnd-14.js'
import {wizardLevel14} from './dnd-14-tradition.js'
import {timeLeft14 as time} from './dnd-14-effects.js'
import {assignSummon14,chainPact14,chooseSummons14,conjuredName14,damageSummon14,groupForms14,minorItem14,restSummon14,summonOptions14,summonSpells14} from './dnd-14-conjuration.js'
import {summonProfiles14} from './dnd-14-summon-data.js'
import {summonRollMenu14,summonRoll14} from './dnd-14-summon-actions.js'
import {summonPowers14,summonPower14,summonStatus14} from './dnd-14-summon-powers.js'
import {deathBurst14,zoneAction14} from './dnd-14-summon-area.js'
import {targetMenu14} from './dnd-14-summon-target-views.js'

const minor='Малый вызов',transport='Безопасное перемещение',durable='Надёжный призыв'
const go=(key,label,disabled=false)=>button('conjuration14',label,'','small',key,disabled?'disabled':'')
const number=(key,label,min,max,value='',step=1)=>'<label class="field">'+label+'<input type="number" step="'+step+'" min="'+min+'" max="'+max+
  '" name="'+key+'" value="'+value+'" inputmode="'+(step===1?'numeric':'decimal')+'"></label>'
const check=(key,label)=>'<label class="attune row"><input type="checkbox" name="'+key+'">'+label+'</label>'
const error=(form,text)=>{form.querySelector('[role=alert]').textContent=text}
const levelOf=(h,d)=>d.classic&&d.jobs.some(j=>j.sub?.id==='conjuration')?wizardLevel14(h,'conjuration'):0
const ready=(h,d)=>d.canAct&&h.damage<d.hp&&!incapacitated(h)
const canMove=(h,d)=>ready(h,d)&&!h.conditions.includes('blinded')&&
  d.resources.some(r=>r.key==='transport'&&r.left>0&&r.left===r.max-(h.spent.transport||0))
const spell=g=>summonSpells14.find(s=>s.id===g.id)
const stats=t=>{
  const p=summonProfiles14.get(t.form)
  return [p&&'КЗ '+p.ac,t.hp!=null?'Хиты '+t.hp:'Хиты на другом листе',t.temp&&'Временные хиты '+t.temp,
    summonStatus14(t),t.targets?.length&&'Эффекты · '+t.targets.length,
    t.targets?.some(r=>r.due)&&'Нужно бросить урон'].filter(Boolean).join(' · ')
}
const creatureName=(t,i)=>t.name||(summonProfiles14.get(t.form)?.name||'Существо')+' '+(i+1)
const groupName=g=>spell(g).name+(g.hostile?' · враждебное существо':'')
const groupStatus=g=>[g.dismissed?'В карманном измерении':g.left?time(g.left):'Без концентрации',
  g.choice===null?'Выберите число существ':'Существ · '+g.creatures.length].join(' · ')
const summary=item=>item.name+' · '+item.size+' фт. · '+item.weight+' фн. · '+time(item.left)

const openGroup=(g,i)=>g.creatures.length===1?go('edit:'+i+':0','Открыть существо'):
  go('group:'+i,g.choice===null?'Выбрать число существ':'Открыть группу')
export function summonResult14(h,id){
  const i=h.conjuration?.groups.findIndex(g=>g.id===id&&!g.hostile)
  if(!(i>=0))return ''
  const g=h.conjuration.groups[i]
  return '<div class="stack summon14">'+info('Призыв',groupStatus(g))+openGroup(g,i)+'</div>'
}

export function conjurationControls14(h,d,paper){
  if(!is14(h)||!d.classic)return ''
  const level=levelOf(h,d)
  const {item,groups=[]}=h.conjuration||{}
  if(!level&&!groups.length)return ''
  const controls=(level?go('item',item?'Заменить предмет':minor,!ready(h,d)):'')+
    (item?go('break','Предмет нанёс или получил урон'):'')+
    (level>=6?go('transport',transport,!canMove(h,d)):'')+
    (level>=14?go('summons',durable+(groups.length?' · '+groups.length:'')):'')
  const rows=groups.map((g,i)=>'<div class="stack">'+info(groupName(g),groupStatus(g))+
    (g.order?info('Приказ',g.order):'')+
    (paper||g.creatures.length===1?g.creatures.map((t,j)=>info(creatureName(t,j),stats(t))+
      (paper?targetMenu14(t,i,j,true):'')).join(''):'')+
    (paper?'':openGroup(g,i))+'</div>').join('')
  const focus=level>=10&&d.magic.focusedConjuration?'<small>Фокусированный вызов · урон не требует проверки концентрации на этом заклинании.</small>':''
  const details=(item?info(minor,summary(item))+'<small>Тусклый свет в пределах 5 футов.</small>':'')+rows+focus
  if(paper)return details
  return '<section class="stack summon14"><h3>'+school14('Вызов')+(level?' Школа вызова':' Призванные существа')+'</h3>'+
    (controls?'<div class="row wrapRow">'+controls+'</div>':'')+details+'</section>'
}

function itemMenu(h){
  const old=h.conjuration?.item
  return `<form class="stack featMenu14">
    <small>Действие · один неодушевлённый предмет на час. Он выглядит магическим и даёт тусклый свет на 5 футов. Любой нанесённый или полученный им урон уничтожает предмет.</small>
    <label class="field">Предмет<input name="itemName" maxlength="60" placeholder="Например, железный ключ"></label>
    ${number('size','Наибольший размер, до 3 футов',0,3,'','any')}
    ${number('weight','Вес, до 10 фунтов',0,10,'','any')}
    ${check('seen','Я видел такой немагический предмет, он неодушевлённый')}
    <label class="field">Где создать<select name="place"><option value="hand">В свободной руке</option><option value="ground">На земле</option></select></label>
    ${number('distance','Расстояние до места на земле, до 10 футов',0,10,0,'any')}
    ${check('free','У меня свободна рука либо я вижу свободное место на земле')}
    ${old?check('replace','Прежний предмет исчезнет · '+esc(old.name)):''}
    <div role="alert"></div>${go('create','Вызвать предмет')}</form>`
}

function createItem(h,form){
  const f=form.elements
  if(!f.seen?.checked||!f.free?.checked)return 'Подтвердите свойства предмета и свободное место.'
  if(h.conjuration?.item&&!f.replace?.checked)return 'Подтвердите замену прежнего предмета.'
  if(f.place?.value==='ground'&&h.conditions.includes('blinded'))return 'Нужно видеть свободное место на земле.'
  const item=minorItem14({name:f.itemName?.value,size:f.size?.valueAsNumber,weight:f.weight?.valueAsNumber,
    place:f.place?.value,distance:f.distance?.valueAsNumber,left:600})
  if(!item)return 'Введите название, положительные размер и вес в указанных пределах. Для земли нужна дистанция от 0 до 10 футов.'
  h.conjuration={item,groups:h.conjuration?.groups||[]}
}

function moveMenu(){
  return `<form class="stack featMenu14">
    <small>Действие · телепортация в свободное место или обмен местами с согласным существом. Применение возвращается после продолжительного отдыха или заклинания Вызова 1-го уровня и выше.</small>
    ${number('distance','Расстояние до места, до 30 футов',0,30,'','any')}
    <label class="field">Назначение<select name="place"><option value="empty">Свободное пространство</option>
      <option value="small">Обмен · Маленькое существо</option><option value="medium">Обмен · Среднее существо</option></select></label>
    ${check('visible','Вижу место назначения')}
    ${check('willing','При обмене существо согласно поменяться местами')}
    <small>Позиции на карте измените за столом.</small><div role="alert"></div>${go('move','Телепортироваться')}</form>`
}

function summonMenu(h,d){
  const groups=h.conjuration?.groups||[]
  const list=d.magic.sources.flatMap(src=>src.spells.filter(r=>summonSpells14.some(s=>s.id===r.spell.id))
    .map(r=>button('cast14',r.spell.name+' · '+src.label,'','small',src.id+'|'+r.spell.id)))
  return '<div class="stack featMenu14"><p>При успешном призыве каждое существо получает 30 временных хитов. Сначала урон снимает их.</p>'+
    groups.map((g,i)=>go('group:'+i,groupName(g)+' · '+groupStatus(g))).join('')+
    (list.length?'<h4>Наложить заклинание</h4><div class="row wrapRow">'+list.join('')+'</div>':'')+
    '<small>Автоматический учёт доступен для следующих заклинаний · '+summonSpells14.map(s=>s.name).join(', ')+'.</small>'+
    '<small>Вид существ определяет мастер. Для своих существ можно вести хиты вручную.</small></div>'
}

const crLabel=n=>({0.125:'1/8',0.25:'1/4',0.5:'1/2'})[n]??n
function profilePicker(forms,key,current){
  const bulk=key.startsWith('fill:')
  const label=bulk?'Вид для всех без карточки':'Вид существа'
  return '<form class="stack"><label class="field">'+label+'<select name="species">'+
    '<option value="">Выберите вместе с мастером</option>'+
    forms.map(p=>'<option value="'+esc(p.id)+'"'+(p.id===current?' selected':'')+'>'+esc(p.name)+' · ПО '+crLabel(p.cr)+'</option>').join('')+
    '</select></label><small>Если хиты уже записаны, они сохранятся. Пустое поле заполнится по карточке.</small>'+
    '<div role="alert"></div>'+go(key,bulk?'Назначить группе':'Применить карточку')+'</form>'
}

function groupMenu(h,d,g,i){
  const options=summonOptions14(g.id,g.level)
  const risk=g.hostile?'Существо враждебно, им управляет мастер. Отпустить его нельзя.':
    ['conjure-elemental','conjure-fey'].includes(g.id)?'При потере концентрации существо станет враждебным до конца первого часа с момента призыва.':
    g.left?'При окончании концентрации существа исчезнут.':'Окончание отдыха этого существа отметьте отдельно от отдыха героя.'
  const forms=groupForms14(h,g)
  const bulk=g.creatures.length>1&&g.creatures.some(t=>!t.form)&&forms.length?profilePicker(forms,'fill:'+i):''
  const order=g.left&&!g.hostile&&g.creatures.length?'<details><summary>Устный приказ</summary><form class="stack">'+
    '<label class="field">Приказ группе<input name="order" maxlength="160" value="'+esc(g.order)+'"></label>'+
    '<small>Действие не требуется. Без приказа существа защищаются. Чтобы снять приказ, оставьте поле пустым.</small>'+
    '<div role="alert"></div>'+go('order:'+i,'Записать приказ',!ready(h,d))+'</form></details>':''
  const body=g.choice===null?`<form class="stack"><label class="field">Выбранный вариант призыва<select name="choice">
    ${options.map((op,j)=>'<option value="'+j+'">Существ · '+op.count+' · ПО до '+op.cr+'</option>').join('')}</select></label>
    <small>Выбор действует до конца этого призыва.</small><div role="alert"></div>${go('pick:'+i,'Учесть существ')}</form>`:
    (options[g.choice].cr?info('Предел ПО',options[g.choice].cr):'')+
    bulk+order+g.creatures.map((t,j)=>'<div class="between wrapRow summonUnit14">'+go('edit:'+i+':'+j,creatureName(t,j))+
      '<small>'+stats(t)+'</small></div>').join('')
  return '<div class="stack featMenu14 summon14">'+info('Круг '+g.level,groupStatus(g))+'<small>'+risk+'</small>'+
    (g.choice===null&&g.durable?'<small>Надёжный призыв · по 30 временных хитов каждому.</small>':'')+body+'</div>'
}

function profileStats(p){
  const speed=[['speed','Ходьба'],['fly','Полёт'],['swim','Плавание'],['climb','Лазание'],['burrow','Копание']]
    .filter(([k])=>p[k]).map(([k,label])=>label+' '+p[k]+' фт.').join(' · ')
  const senses=[['dark','Тёмное зрение'],['blind','Слепое зрение'],['tremor','Чувство вибрации'],['trueSight','Истинное зрение']]
    .filter(([k])=>p[k]).map(([k,label])=>label+' '+p[k]+' фт.').join(' · ')
  const id=p.id==='giant-rat-diseased'?'diseased-giant-rat':p.id
  return '<div class="info">'+link('14/bestiary/'+id,p.name)+' '+esc(p.size)+' · ПО '+crLabel(p.cr)+' · базовые хиты '+p.hp+'</div>'+
    '<div class="summonStats14">'+p.scores.map((n,k)=>'<span>'+short[k]+'<b>'+n+'</b></span>').join('')+'</div>'+
    [speed,senses,p.notes].filter(Boolean).map(s=>'<small>'+esc(s)+'</small>').join('')
}

// A standard short rest takes an hour. Only permanent or extended summons
// can outlast it. The table advances the shared clock separately.
const canRestShort=(g,t)=>!g.hostile&&(!g.left||g.extended)&&(t.ink||t.recharge)

function manage(h,d,g,i,j){
  const t=g.creatures[j],key=':'+i+':'+j
  const forms=groupForms14(h,g),p=forms.find(p=>p.id===t.form)
  const picker=profilePicker(forms,'profile'+key,t.form)
  const actions=p&&!g.hostile&&!g.dismissed?summonPowers14(t,i,j)+summonRollMenu14(g,i,j,p,chainPact14(h)):''
  const pocket=g.id!=='find-familiar'?'':g.dismissed?
    '<form class="stack">'+check('free','Свободное пространство в 30 футах от меня')+'<div role="alert"></div>'+
    go('recall'+key,'Вернуть фамильяра · действие',!ready(h,d))+'</form>':
    go('dismiss'+key,'В карманное измерение · действие',!ready(h,d))
  const heal=p&&t.hp!=null&&t.hp<p.hp?'<form class="stack">'+number('amount','Лечение до '+p.hp+' хитов',1,9999)+
    '<div role="alert"></div>'+go('heal'+key,'Восстановить хиты')+'</form>':''
  return `<div class="stack featMenu14 summon14">${info(groupName(g),stats(t))}
    ${g.dismissed?'<small>Фамильяр в карманном измерении.</small>':''}
    ${g.hostile?'<small>Существо враждебно, им управляет мастер.</small>':''}
    ${p?profileStats(p):picker}
    ${targetMenu14(t,i,j,g.hostile||g.dismissed)}${actions}${pocket}
    ${g.dismissed?'':`<details><summary>Урон и лечение</summary><form class="stack">
      ${number('amount','Урон после сопротивлений и уязвимостей',1,9999)}
      <small>Если обычные хиты не внесены, остаток урона примените на листе существа.</small>
      <div role="alert"></div>${go('hurt'+key,'Применить урон')}</form>${heal}</details>`}
    ${p?'<details><summary>Изменить вид</summary><small>При смене вида записи целей и расход особых действий сбрасываются.</small>'+picker+'</details>':''}
    <details><summary>Имя и обычные хиты</summary><form class="stack">
      <label class="field">Имя<input name="creature" maxlength="60" value="${esc(t.name)}"></label>
      ${number('hp','Текущие обычные хиты, если известны',1,9999,t.hp??'')}
      <div role="alert"></div>${go('save'+key,'Сохранить')}</form></details>
    <details><summary>Отдых и окончание учёта</summary><form class="stack">
      ${check('confirm','Подтверждаю событие за столом')}<div role="alert"></div>
      ${canRestShort(g,t)?'<small>Сначала учтите на листе час отдыха. Эта кнопка не переводит время.</small>'+go('short'+key,'Короткий отдых существа · восстановить действие'):''}
      ${!g.left&&(t.temp||t.ink||t.scare)?go('rest'+key,'Продолжительный отдых существа · снять временные хиты и восстановить действия'):''}
      ${go('remove'+key,g.left?'Существо исчезло или погибло':'Призыв окончательно завершён')}</form></details>
    ${go('group:'+i,'К группе')}</div>`
}

function tidy(h){
  const state=h.conjuration
  state.groups=state.groups.filter(g=>g.choice===null||g.creatures.length)
  if(!state.groups.length&&!state.item)h.conjuration=null
}

export function conjurationAction14(h,d,key,target,tools){
  if(!is14(h)||!d.classic||d.sheep||!target||target.disabled||target.isConnected===false||typeof key!=='string')return
  const {show,done}=tools
  const level=levelOf(h,d)
  const form=target.form,f=form?.elements
  const fail=text=>{if(f)error(form,text)}
  const finish=text=>{target.disabled=true;return done(text)}
  if(level&&key==='item'&&ready(h,d))return show(minor,itemMenu(h))
  if(level&&key==='create'&&ready(h,d)&&f){
    const reason=createItem(h,form)
    if(reason)return fail(reason)
    return finish('Предмет создан на 1 час')
  }
  if(level&&key==='break'&&h.conjuration?.item){
    h.conjuration.item=null
    tidy(h)
    return finish('Предмет исчез из-за урона')
  }
  if(level>=6&&canMove(h,d)){
    if(key==='transport')return show(transport,moveMenu())
    if(key==='move'&&f){
      const distance=f.distance?.valueAsNumber,place=f.place?.value
      if(!Number.isFinite(distance)||distance<0||distance>30||!f.visible?.checked)return fail('Нужно видимое место в пределах 30 футов.')
      if(!['empty','small','medium'].includes(place))return fail('Для обмена подходит только Маленькое или Среднее существо.')
      if(place!=='empty'&&!f.willing?.checked)return fail('Для обмена нужно согласие существа.')
      h.spent.transport=(h.spent.transport||0)+1
      return finish((place==='empty'?'Телепортация':'Обмен местами')+' · '+distance+' фт.')
    }
  }
  if(key==='summons'&&level>=14)return show(durable,summonMenu(h,d))
  if(key.startsWith('zone:'))return zoneAction14(h,d,key,target,tools)
  const match=/^([a-z]+):(\d{1,2})(?::(\d{1,2})(?::([a-z]+(?::\d{1,2})?))?)?$/.exec(key)
  if(!match)return
  const [,op,index,position,roll]=match,i=Number(index),j=Number(position),g=h.conjuration?.groups[i]
  if(!g||!!roll!==['roll','fey','target'].includes(op)||g.left&&!g.hostile&&(h.focus?.id!==g.id||h.focus.level!==g.level||!h.focus.left))return
  const groupView=()=>show(groupName(g),groupMenu(h,d,g,i))
  if(op==='group'&&!position)return groupView()
  if(op==='pick'&&!position&&f){
    const choice=f.choice?.value
    if(!/^[0-3]$/.test(choice)||!chooseSummons14(g,Number(choice)))return fail('Выберите доступный вариант призыва.')
    finish('')
    return groupView()
  }
  const t=g.creatures[j]
  if(op==='order'&&!position&&f?.order&&g.left&&!g.hostile&&g.creatures.length&&ready(h,d)){
    const text=conjuredName14(f.order.value)
    if(text.length>160)return fail('Сократите приказ до 160 знаков.')
    if(text)g.order=text
    else delete g.order
    return finish(text?'Приказ записан':'Приказ снят')
  }
  const edit=()=>show(creatureName(t,j),manage(h,d,g,i,j))
  if(f&&(op==='profile'&&t||op==='fill'&&!position)){
    const p=groupForms14(h,g).find(p=>p.id===f.species?.value)
    if(!p)return fail('Выберите доступный вид существа.')
    const rows=t?[t]:g.creatures.filter(row=>!row.form)
    if(!rows.length)return
    for(const row of rows)assignSummon14(row,p)
    finish('')
    return t?edit():groupView()
  }
  if(!t)return
  if(op==='edit')return edit()
  if(op==='dismiss'&&g.id==='find-familiar'&&!g.dismissed&&ready(h,d)){
    g.dismissed=true
    return finish('Фамильяр в карманном измерении')
  }
  if(['roll','fey','target','swallow','ink','clearink','touch','teleport','area','recharge'].includes(op)&&!g.dismissed&&!g.hostile){
    const p=groupForms14(h,g).find(p=>p.id===t.form)
    if(!p)return
    if(op==='roll')return summonRoll14(h,d,g,i,j,p,roll,target,tools,chainPact14(h))
    return summonPower14(h,d,g,i,j,op,roll,target,tools)
  }
  if(!f)return
  if(op==='recall'&&g.id==='find-familiar'&&g.dismissed&&ready(h,d)){
    if(!f.free?.checked)return fail('Подтвердите свободное место в пределах 30 футов.')
    delete g.dismissed
    return finish('Фамильяр вернулся')
  }
  if(op==='heal'&&!g.dismissed&&t.hp!=null){
    const max=summonProfiles14.get(t.form)?.hp
    if(!(t.hp<max))return
    const n=f.amount?.valueAsNumber
    if(!Number.isInteger(n)||n<1||n>9999)return fail('Укажите целое число от 1 до 9999.')
    const gain=Math.min(n,max-t.hp)
    t.hp+=gain
    return finish('Восстановлено хитов · '+gain)
  }
  if(op==='save'){
    const name=conjuredName14(f.creature?.value),hp=f.hp?.value===''?null:f.hp?.valueAsNumber
    if(name.length>60||f.hp?.validity?.badInput||hp!==null&&(!Number.isInteger(hp)||hp<1||hp>9999))
      return fail('Укажите имя до 60 знаков и целое число хитов от 1 до 9999 или оставьте поле пустым.')
    t.name=name
    if(hp==null)delete t.hp
    else t.hp=hp
    return finish('Данные существа сохранены')
  }
  if(op==='hurt'&&!g.dismissed){
    const result=damageSummon14(g,j,f.amount?.valueAsNumber)
    if(!result)return fail('Укажите целый урон от 1 до 9999.')
    tidy(h)
    const details=result.hp===0?'Существо исчезло при 0 хитов.':
      result.hp==null&&result.rest?'Примените ещё '+result.rest+' урона к обычным хитам на листе существа.':stats(t)
    finish('')
    return show(creatureName(t,j),'<div class="stack">'+info('Поглощено временными хитами',result.absorbed)+
      '<p>'+details+'</p>'+(result.hp===0?deathBurst14(h,t):'')+(g.creatures.length?go('group:'+i,'К группе'):'')+'</div>')
  }
  if(op!=='remove'&&op!=='rest'&&op!=='short')return
  if(!f.confirm?.checked)return fail('Подтвердите событие.')
  if(op==='short'&&canRestShort(g,t)||op==='rest'&&!g.left){
    restSummon14(t,op==='rest')
    return finish('Отдых существа завершён')
  }
  if(op==='remove'){
    g.creatures.splice(j,1)
    tidy(h)
    const message=finish('Существо снято с учёта')
    const burst=deathBurst14(h,t)
    return burst?show(creatureName(t,j),burst):message
  }
}
