import {orders,transcend} from './pf2-discipline-data.js'
import {commandSlots,paths,attuned,runeCapacity,activeRunes,disciplineMoves,grave} from './pf2-disciplines.js'
import {runes as catalog,runeByName} from './pf2-runes.js'
import {castingFeats} from './pf2-magic.js'
import {button,link,esc,select} from './views.js'
import {sign} from './rules.js'

const rule=(k,label)=>link('pf/'+k,label)
const grid=body=>'<div class="fields two pfDiscipline">'+body+'</div>'
const blocked=value=>value?'disabled':''
const names=c=>c.paths[0][1].map(([key,name])=>[key,name])
const title=(c,k)=>names(c).find(x=>x[0]===k)?.[1]||'В душе'
const setup=label=>button('step',label,'pencil','small',2)
export function disciplineFields(h,d){
  const b=h.battle,c=d.c
  const pause='<p class="muted">Перед сменой выбора завершите ход.</p>'
  if(h.profession==='commander'){
    if(h.log.length)return pause
    const {levels}=commandSlots(h,d.classFeats)
    const pick=(key,values,pool,label)=>grid(values.map((k,i)=>{
      const list=pool.filter(x=>(k===x||!values.includes(x))&&(key==='ready'||orders[x][2]<=levels[i]))
      const options=list.map(x=>[x,orders[x][0]+' · '+'◆'.repeat(orders[x][1])])
      return '<div>'+select('discipline.'+key+'.'+i,label+' '+(i+1),k,options)+rule(k,'Правила')+'</div>'
    }).join(''))
    return '<h3>Тактики в фолианте · '+b.folio.length+'</h3>'+pick('folio',b.folio,Object.keys(orders),'Тактика')+
      '<h3>Подготовленные тактики · '+b.ready.length+'</h3><p class="muted">Чтобы заменить подготовленные тактики, потратьте 10 минут на тренировку отряда.</p>'+pick('ready',b.ready,b.folio,'Подготовка')
  }
  if(h.profession==='necromancer'){
    return (h.log.length?pause:select('discipline.method','Смертельный метод',b.method,[['puppeteer','Кукловод'],['reaper','Жнец']]))+rule(paths[b.method])
  }
  if(h.profession==='exemplar'||h.profession==='animist'){
    const animist=h.profession==='animist'
    const options=names(c).filter(([k])=>k!==c.chosen[0][0])
    if(h.log.length)return pause
    return grid(b.others.map((key,i)=>{
      const label=animist?(i===0&&c.chosen[1][2]==='Medium'&&h.level>=9?'Второе основное':'Явление '+(i+2)):'Ипостась '+(i+2)
      return '<div>'+select('discipline.others.'+i,label,key,options.filter(([k])=>k===key||!b.others.includes(k)))+rule(key,'Правила')+'</div>'
    }).join(''))
  }
  if(h.profession==='runesmith')return button('pfRunes','Репертуар и гравировка','pencil','small','',blocked(h.log.length))
  return ''
}
function runePreview(h,r){
  return `<div class="info">${rule(r.id,r.name)}<small>${r.level} ур. · ${esc(r.usage)}</small>
    ${esc(r.effect)}<p><b>Активация</b> · ${esc(r.invoke)}</p>${r.upgrade?'<small>'+esc(r.upgrade)+'</small>':''}
    ${r.diacritic?'<small>Нанесите знак на основную руну. При призвании они считаются одной руной.</small>':''}
    ${r.level>h.level?'<small>Доступно с '+r.level+'-го уровня</small>':'<div class="row wrapRow">'+
      button('pfRuneAdd','В репертуар','plus','small','learn')+button('pfRuneAdd','Выгравировать','plus','small','etch')+'</div>'}</div>`
}
export function runeForm(h){
  const feats=castingFeats(h)
  const {etched,known,total,any}=runeCapacity(h,feats)
  const first=runeByName.get(h.battle.selected)||catalog[0]
  const field=(k,label)=>`<label class="field"><span>${label}</span><textarea rows="3" name="${k}" maxlength="800">${esc(h.battle[k].join('\n'))}</textarea></label>`
  return `<form id="pfRunes">
    <label class="field"><span>Руны и диакритические знаки</span><select id="pfRunePicker">
      ${[1,5,9,13,17].map(level=>'<optgroup label="'+level+' ур.">'+catalog.filter(r=>r.level===level).map(r=>
        '<option '+(r===first?'selected ':'')+'value="'+esc(r.name)+'">'+level+' ур. · '+esc(r.name)+'</option>').join('')+'</optgroup>').join('')}
    </select></label>
    <div id="pfRunePreview" aria-live="polite">${runePreview(h,first)}</div>
    <p role="status" aria-live="polite"></p>
    ${field('runes','Репертуар · до '+total)}${field('etched','Гравировки · до '+etched)}
    <small>По одному названию на строку. Можно вписать свои руны. «Выгравировать» добавит руну и в репертуар. Гравировки можно повторять.</small>
    ${known>any?'<small>Две дополнительные руны из глоссария могут быть не выше 9-го уровня.</small>':''}
    ${total>known?'<small>Одно место для собственной руны «Создания нового слова».</small>':''}
    ${feats.includes('db/r3fOPLERrcog5X6J')?'<small>«Руническую татуировку» учитывайте отдельно. Эта гравировка сверх лимита действует только на вас и восстанавливается при ежедневной подготовке.</small>':''}
    <small>В разделе «Ход» знаки отмечаются отдельно. Сами выбирайте основную руну для знака и учитывайте их как одну при призвании.</small>
    <small>Изменение рун очищает временные начертания. Гравировка занимает 10 минут или входит в ежедневную подготовку.</small>
    <div class="modalFoot"><p role="alert"></p><button class="primary wide">Сохранить</button></div></form>`
}
function readRunes(data){
  const read=k=>String(data.get(k)??'').split('\n').map(s=>s.trim()).filter(Boolean)
  return {runes:[...new Set(read('runes'))],etched:read('etched')}
}
function runeError(h,{runes,etched}){
  const cap=runeCapacity(h,castingFeats(h))
  if(runes.length>cap.total||etched.length>cap.etched)return 'Превышен лимит рун для уровня.'
  if(runes.some(s=>s.length>48))return 'Введите названия длиной до 48 знаков.'
  const known=runes.map(name=>runeByName.get(name)).filter(Boolean)
  const later=known.find(r=>r.level>h.level)
  if(later)return later.name+' доступна с '+later.level+'-го уровня.'
  if(known.length>cap.known)return 'Последнее место предназначено для собственной руны.'
  if(known.filter(r=>r.level>9).length>cap.any)return 'Дополнительные руны глоссария должны быть не выше 9-го уровня.'
  if(etched.some(s=>!runes.includes(s)))return 'Гравировать можно только руны из репертуара.'
  return ''
}
export function editRuneForm(h,form,action){
  const r=runeByName.get(form.querySelector('#pfRunePicker').value)
  if(!r)return
  const status=form.querySelector('[role=status]')
  form.querySelector('[role=alert]').textContent=''
  status.textContent=''
  if(!action){
    form.querySelector('#pfRunePreview').innerHTML=runePreview(h,r)
    return
  }
  const draft=readRunes(new FormData(form))
  if(!draft.runes.includes(r.name))draft.runes.push(r.name)
  else if(action==='learn'){status.textContent='Уже в репертуаре';return}
  if(action==='etch')draft.etched.push(r.name)
  const error=runeError(h,draft)
  if(error){status.textContent=error;return}
  for(const key of ['runes','etched'])form.elements.namedItem(key).value=draft[key].join('\n')
  status.textContent='В репертуаре '+draft.runes.length+' · Гравировок '+draft.etched.length
}
export function applyRunes(h,data){
  if(h.profession!=='runesmith'||h.log.length)return 'Завершите ход.'
  const {runes,etched}=readRunes(data)
  const error=runeError(h,{runes,etched})
  if(error)return error
  const same=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i])
  if(same(runes,h.battle.runes)&&same(etched,h.battle.etched))return ''
  Object.assign(h.battle,{runes,etched,traces:[],older:0,invoke:[]})
  return ''
}
export function runeSheet(h,paper){
  if(h.profession!=='runesmith')return ''
  const {runes,etched}=h.battle
  const entries=runes.map(name=>{
    const r=runeByName.get(name)
    const n=etched.filter(x=>x===name).length
    const title=r&&!paper?rule(r.id,name):esc(name)
    const note=paper&&r?[r.usage,r.effect,'Активация · '+r.invoke,r.upgrade].filter(Boolean).join(' '):''
    return '<div class="info">'+title+(n?' · гравировок '+n:'')+(r?.level>h.level?' · нужен уровень '+r.level:'')+(note?'<br>'+esc(note):'')+'</div>'
  }).join('')
  if(!entries&&paper)return ''
  return '<div class="between"><h3>Рунный репертуар</h3>'+(paper?'':button('pfRunes','Записать руны','pencil','small','',blocked(h.log.length)))+'</div>'+entries
}
export function disciplinePanel(h,d,toggle,rest){
  const c=d.c,b=h.battle
  let head='',line='',controls=''
  switch(h.profession){
    case 'commander':
      head=rule('db/2IysodKQuf62jmd7','Тактики')
      line='Союзников до '+(2+d.mods[3])+' · '+b.ready.length+' из '+b.folio.length+(b.banner?' · знамя 30 фт., Воля +1 против страха':'')
      controls=toggle('banner','Знамя',b.banner)+setup('Подготовка')+rule('db/A5nOG2HuM8ZhMJ5p','Реакция союзника')+
        b.ready.map(k=>rule(k,orders[k][0]+(b.used.includes(k)?orders[k][3]==='day'?' · до завтра':' · 10 мин':''))).join('')
      if(b.used.some(k=>orders[k][3]==='PT10M'))controls+=rest
      break
    case 'exemplar':{
      head=rule('db/GtxSH6TudkQoKToW','Искра')
      line=title(c,b.spark)
      const held=[c.chosen[0][0],...b.others]
      controls=select('discipline.to','Куда перенести искру',b.to,[['','В душу'],...held.map(k=>[k,title(c,k)])])+
        held.map(k=>rule(k)).join('')
      if(b.spark)controls+=rule(transcend[b.spark][0],'Превосхождение')+'<small>Выберите другую ипостась или душу. Особый эффект примените по карточке.</small>'
      else controls+='<small>Выберите ипостась для переноса.</small>'
      break
    }
    case 'animist':{
      head=rule('db/AHMjKkIx21AoMc9W','Явления')
      line='Основное · '+c.chosen[0][1]
      controls=attuned(h).map(k=>rule(k)).join('')
      if(!h.log.length)controls+=select('discipline.primary','При восстановлении фокуса',c.chosen[0][0],attuned(h).map(k=>[k,title(c,k)]))
      controls+=setup('Настроить')
      break
    }
    case 'necromancer':
      head=rule(paths[b.method])
      line='Трэллы · '+b.thralls+' · Фокус '+d.magic.focus+'/'+d.magic.focusMax
      controls=toggle('immediate',b.immediate?'1 + команда':'Создать двух',b.immediate)+toggle('sacrifice','Жертва при рывке',b.sacrifice)
      if(!h.log.length)controls+=select('discipline.thralls','Трэллов на поле',b.thralls,Array.from({length:100},(_,i)=>i),true)
      controls+=rule('db/Gja1hFvwLUVkcQC9','Команда')+button('jump','К заклинаниям','stars','small','magic')
      if(b.thralls&&h.magic.focusUsed)controls+=button('pfGraveFocus','10 мин · −1 трэлл, +2 фокуса','','small','',blocked(h.log.length))
      break
    case 'runesmith':{
      const {etched,total}=runeCapacity(h,d.classFeats)
      head=rule('db/nTI9tKJ2yriFFL3h','Руны')
      line='Репертуар '+b.runes.length+'/'+total+' · гравировки '+b.etched.length+'/'+etched+' · СЛ '+d.dc
      controls=button('pfRunes','Записать руны','pencil','small','',blocked(h.log.length))
      if(b.runes.length)controls+=select('discipline.selected','Начертить',b.selected,b.runes)+rule('db/WcpJPssJB98lsdI5','Начертание')
      const selected=runeByName.get(b.selected)
      if(selected)controls+=rule(selected.id,selected.name)
      if(activeRunes(b).length)controls+=rule('db/gP5oTU1Mh6GkuseX','Призвать одну или две')+activeRunes(b).map((k,i)=>
        button('pfInvoke',k+' · '+(i<b.etched.length?'гравировка':i<b.etched.length+b.older?'этот ход':'до конца след. хода'),'','small',String(i),'aria-pressed="'+b.invoke.includes(String(i))+'"')).join('')
      break
    }
    default:return ''
  }
  return `<div class="pfClassPanel"><div>${head} <small>${esc(line)}</small></div><div class="row wrapRow">${controls}</div></div>`
}
export function disciplineEvent(m){
  const label=m.id.startsWith('db/')?rule(m.id):esc(disciplineMoves[m.id].name)
  const extra=m.names?' · '+esc(m.names.join(' + ')):m.to!==undefined?' → '+(m.to?rule(m.to):'В душу'):''
  return '<li>'+label+extra+'</li>'
}
export function graveEvent(m){
  if(m.key===grave.create)return '+'+(m.thralls||0)+' трэлл.'+(m.immediate?' · один сразу выполняет команду':'')
  if(m.key===grave.charge){
    const rank=m.rank||1
    return 'Удар трэлла · дополнительно '+(1+Number(rank>=2)+Number(rank>=6)+Number(rank>=10))+'к6'+(m.thralls?' + '+rank+' · трэлл уничтожен':'')
  }
  return m.thralls?sign(m.thralls)+' трэлл.':''
}
