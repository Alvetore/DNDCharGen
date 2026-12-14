import {orders,transcend} from './pf2-discipline-data.js'
import {commandSlots,paths,attuned,runeLimit,activeRunes,disciplineMoves,grave} from './pf2-disciplines.js'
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
export function runeForm(h){
  const max=runeLimit(h)
  const field=(k,label)=>`<label class="field"><span>${label}</span><textarea rows="5" name="${k}" maxlength="650">${esc(h.battle[k].join('\n'))}</textarea></label>`
  return `<form id="pfRunes"><p>По одному названию на строку. Для каждой гравировки укажите название из репертуара. Повторять гравировки можно.</p>
    ${field('runes','Репертуар · до '+2*max)}${field('etched','Гравировки · до '+max)}
    <p>Гравировка занимает 10 минут или входит в ежедневную подготовку. Временные начертания исчезнут.</p>
    <p role="alert"></p><button class="primary wide">Сохранить</button></form>`
}
export function applyRunes(h,data){
  if(h.profession!=='runesmith'||h.log.length)return 'Завершите ход.'
  const read=k=>data.get(k).split('\n').map(s=>s.trim()).filter(Boolean)
  const runes=[...new Set(read('runes'))],etched=read('etched'),max=runeLimit(h)
  if(runes.length>2*max||etched.length>max)return 'Превышен лимит рун для уровня.'
  if(runes.some(s=>s.length>48))return 'Введите названия длиной до 48 знаков.'
  if(etched.some(s=>!runes.includes(s)))return 'Гравировать можно только руны из репертуара.'
  Object.assign(h.battle,{runes,etched,traces:[],older:0,invoke:[]})
  return ''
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
      const max=runeLimit(h)
      head=rule('db/nTI9tKJ2yriFFL3h','Руны')
      line='Репертуар '+b.runes.length+'/'+2*max+' · гравировки '+b.etched.length+'/'+max+' · СЛ '+d.dc
      controls=button('pfRunes','Записать руны','pencil','small','',blocked(h.log.length))
      if(b.runes.length)controls+=select('discipline.selected','Начертить',b.selected,b.runes)+rule('db/WcpJPssJB98lsdI5','Начертание')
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
