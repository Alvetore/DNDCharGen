import {psiReaction,psiCost,curseLimit} from './pf2-spellcasting.js'
import {spells} from './pf2-play.js'
import {pfGuide} from './pf2-base.js'
import {canSpellstrike,canCast,castingTime,spellChoices,variableActions} from './pf2-magic.js'
import {button,ib,link,esc,info,select} from './views.js'
import {sign} from './rules.js'

function details(s){
  const check=s.attack?'Атака':s.save?s.save+(s.basic?' · баз.':''):''
  return [s.range,s.area,check,s.duration].filter(Boolean).join(' · ')
}
const name=k=>link('pf/'+k)
const summary=(h,d)=>`<div class="tags pfPool">
  <span>СЛ ${d.magic.dc}</span><span>Атака ${sign(d.magic.currentAttack)}</span>
  ${h.magic.spent.length?'<span>Ячейки '+d.magic.left+'/'+h.magic.spent.length+'</span>':''}<span>Фокус ${d.magic.focus}/${d.magic.focusMax}</span>
  ${h.magic.spiritRanks?'<span>Явления '+h.magic.spiritSpent.filter(k=>!k).length+'/'+h.magic.spiritRanks.length+'</span>':''}
  ${h.profession==='necromancer'?'<span>Трэллы '+h.battle.thralls+'</span>':''}
  ${d.magic.font!==null?`<span>Источник ${d.magic.font}/${d.magic.fontMax}</span>`:''}
  ${h.profession==='oracle'?`<span>Проклятие ${h.battle.curse}/${curseLimit(h)}</span>`:''}
  ${h.battle.psyche?`<span>Психика · ${h.battle.psyche} раунд.</span>`:h.battle.strain?`<span>Одурманен 1 · ${h.battle.strain} раунд.</span>`:''}
  ${d.magic.anthem?`<span>Гимн +1 · ${d.magic.anthem} раунд.</span>`:''}</div>`

function spellOptions(h,d){
  const m=h.magic,{extra,choices,unlimited}=d.magic
  const {options,labels,lesson,psi,granted}=extra
  const locked=h.log.length||m.focusUsed
  const list=(key,label,value,items,numeric=false)=>locked?info(label,items.find(([k])=>k===value)?.[1]||''):select(key,label,value,items,numeric)
  const fixed=granted.map(({key,rank})=>`<span>${rank||'Заговор'} · ${name(key)}</span>`)
  return `${options.length?list('special',h.profession==='champion'?'Заклинание преданности':'Начальный сглаз',m.special,options.map(k=>[k,spells[k].name])):''}
    ${labels.length>1?list('variant',lesson?'Первый урок':'Вариант наследия',m.variant,labels.map((v,i)=>[i,v]),true):''}
    ${locked&&(options.length||labels.length>1)?'<p class="muted">Заменить выбор можно при пустом журнале и полном запасе фокуса.</p>':''}
    ${psi.length?'<h3>Пси-заговоры</h3><div class="row wrapRow pfLinks">'+psi.map(name).join('')+'</div>':''}
    ${fixed.length?'<h3>От специализации</h3><div class="row wrapRow pfLinks">'+fixed.join('')+'</div>':''}
    ${unlimited?'<p>Все заклинания репертуара коронные. Выбирайте доступную ячейку на листе.</p>':''}
    ${Object.keys(choices).length?`<h3>Коронные заклинания</h3>
      <p class="muted">По одному на ранг. Ранг ячейки можно менять прямо на листе.</p>
      <div class="pfSpellGrid">${Object.entries(choices).map(([rank,keys])=>select('signature.'+rank,rank+' ранг',m.signature[rank]||'',[['','Выберите'],...keys.map(k=>[k,spells[k].name])])).join('')}</div>`:''}`
}
export function spellEditor(h,d){
  const m=h.magic,w=d.magic.wizard
  if(h.profession==='champion')return `<h2>Заклинания преданности</h2>${summary(h,d)}${spellOptions(h,d)}
    <p>Проверьте источник божества. Исцеление даёт «Наложение рук», нанесение вреда даёт «Касание пустоты». Вместо них можно взять «Духовные щиты».</p>
    <div class="row wrapRow pfLinks">${d.magic.extra.options.map(name).join('')}</div>`
  const grid=(field,label)=>`<h3>${label} · ${m[field].length}</h3>
    <div class="pfSpellGrid">${m[field].map((k,i)=>{
      const spent=field==='prepared'&&m.spent[i]
      const spell=spells[spent||k],lesson=field==='book'&&k===d.magic.extra.lesson
      return `<div class="pfSpellChoice">
        <button data-action="pfPickSpell" data-value="${field}.${i}" ${spent||lesson?'disabled':''}>
          <small>${field==='book'?m.bookRanks[i]+' ранг':field==='prepared'?m.ranks[i]+' ранг':i+1} · ${spent?'Потрачено':lesson?'Первый урок':castingTime(spell)}</small><b>${spell.name}</b>
        </button>${ib('read','book-open','Описание · '+spell.name,'pf/'+(spent||k))}</div>`
    }).join('')}</div>`
  return `<div class="between"><h2>${h.profession==='witch'?'Заклинания фамильяра':w?'Книга заклинаний':d.c.daily?'Ежедневная подготовка':'Репертуар'}</h2>${link('pf/magic','Правила')}</div>
    ${summary(h,d)}
    <p>${d.c.magic} магия · ${d.c.path||d.c.name}. Особые ячейки и уникальные эффекты отслеживайте в заметках. Для замены нажмите на название, для чтения — на книгу.</p>
    ${spellOptions(h,d)}
    ${m.archive.length?'<p class="muted">Из прежнего выбора после обновления. При необходимости верните заклинания через замену в списке.</p><div class="row wrapRow pfLinks">'+m.archive.map(name).join('')+'</div>':''}
    ${d.c.daily?`${grid('known','Подготовленные заговоры')}${grid('prepared','Подготовленные ячейки')}
      <p class="muted">Заклинания выбираются при ежедневной подготовке. Можно подготовить несколько копий. Потраченные ячейки восстановятся в новый день.</p>
      ${h.profession==='cleric'?'<p>Источник даёт отдельные применения «Исцеления». От Саренрэй доступно «Огненное дыхание».</p>':''}`:
      w?`${grid('cantrips','Подготовленные заговоры')}
      ${grid('prepared','Подготовленные ячейки')}
      <p class="muted">Одно заклинание можно подготовить несколько раз. Замена в свободной ячейке в течение дня занимает 10 минут.</p>
      <h3>Содержимое книги</h3><p class="muted">Замена записи меняет и её подготовленные копии. Потраченные ячейки восстановятся при ежедневной подготовке.</p>
      ${grid('known','Заговоры в книге')}${grid('book','Заклинания в книге')}`:
      `${grid('known','Заговоры')}${grid('book','Заклинания')}
      <p>Заклинания репертуара расходуют общие ячейки. Меняйте репертуар при создании, повышении уровня или переобучении.</p>`}
    <h3>Особая магия</h3>
    <div class="row wrapRow pfLinks">${d.magic.rows.filter(r=>['composition','focus','link','hex','grave','apparition'].includes(r.source)).map(r=>name(r.key)).join('')}${d.c.primary==='Maestro'?name('spell1769'):''}</div>`
}
export function spellPicker(h,value){
  const [field,n]=value.split('.')
  const keys=spellChoices(h,field,Number(n))
  if(!keys.length)return ''
  return `<input type="search" class="pfSpellSearch" data-search="pfSpells" placeholder="Название, эффект, дальность…" aria-label="Поиск заклинания">
    <small role="status" id="pfSpellCount">Вариантов · ${keys.length}</small>
    <div class="pfSpellList">${keys.map(k=>{
      const s=spells[k],chosen=h.magic[field][n]===k
      return `<div data-spell="${k}"><div>${name(k)}<small>${[h.magic.archive.includes(k)&&'Прежний выбор',(s.rank||0)+' ранг',castingTime(s),details(s),s.rare&&'Согласуйте доступ'].filter(Boolean).join(' · ')}</small></div>
        ${button('pfLearn',chosen?'Выбрано':'Выбрать','','small',value+'.'+k,chosen?'disabled':'')}
        <p>${esc(s.brief||pfGuide.book.get('pf/'+k)?.brief||'')}</p></div>`
    }).join('')}</div>`
}
export function filterSpells(input){
  const fold=s=>s.toLowerCase().replaceAll('ё','е')
  const terms=fold(input.value).trim().split(/\s+/)
  let count=0
  for(const row of input.parentElement.querySelectorAll('[data-spell]')){
    const s=spells[row.dataset.spell],text=fold([s.name,s.en,pfGuide.book.get('pf/'+row.dataset.spell)?.en,details(s),s.brief,s.full].join(' '))
    row.hidden=!terms.every(t=>text.includes(t))
    if(!row.hidden)count++
  }
  input.parentElement.querySelector('#pfSpellCount').textContent=count?'Найдено · '+count:'Ничего не найдено'
}
const groups={apparition:'Магия явлений',grave:'Могильные заговоры',psi:'Пси-заговоры',link:'Связь с эйдолоном',hex:'Заговоры-сглазы',font:'Божественный источник',cantrip:'Заговоры',prepared:'Подготовлено',slot:'Репертуар',bond:'Повторить через связь',composition:'Заговоры-композиции',focus:'Фокусировка'}
export function magicSheet(h,d,paper,last){
  if(!d.magic)return ''
  const m=d.magic
  let group=''
  const rows=m.rows.map((r,i)=>{
    const s=spells[r.key]
    const title=r.source!==group?`<h4>${groups[r.source]}</h4>`:''
    group=r.source
    const action=(cost,label,mode='')=>{
      const amp=mode.startsWith('amp')
      const title=esc(s.name+' · '+(!amp&&label.startsWith('◆')?'Сотворить за '+(typeof s.time==='number'?s.time:cost)+' д.':label))
      return `<button type="button" class="small" data-action="pfCast" data-value="${i}.${cost}.${mode}" title="${title}" aria-label="${title}" ${canCast(h,d,r,cost,mode==='linger',amp)?'':'disabled'}>${label}</button>`
    }
    const time=castingTime(s)
    let buttons=paper?time:r.exhausted?(r.source==='prepared'?'Потрачено':r.source==='slot'||r.source==='font'||r.source==='apparition'?'Нет ячеек':'Нет очков'):
      variableActions(s)?variableActions(s).map(n=>action(n,'◆'.repeat(n))).join(''):action(1,time)
    if(!paper&&r.source==='psi'){
      const cost=psiCost(r.key)
      buttons+=action(cost,(psiReaction(r.key)?'↶':'◆'.repeat(cost))+' Усилить','amp')
      if(r.key==='spell1565')buttons+=action(cost,'Усилить вблизи','ampMelee')
    }
    const spirit=r.source==='apparition'
    const ranks=spirit?h.magic.spiritRanks:h.magic.ranks,spent=spirit?h.magic.spiritSpent:h.magic.spent
    const rankPicker=r.levels?.length>1&&!paper?select((spirit?'spiritHeight.':'heighten.')+r.field,'Ранг ячейки',r.rank,r.levels.map(n=>[n,n+' · '+ranks.filter((rank,i)=>rank===n&&!spent[i]).length+' своб.']),true):''
    if(!paper&&canSpellstrike(h,d,r,2))buttons+=action(2,'◆◆ Зачарованный удар','strike')
    if(!paper&&!r.exhausted&&r.key==='spell1565')buttons+=action(1,'Вблизи','melee')
    if(!paper&&r.source==='composition'&&d.c.primary==='Maestro')buttons+=action(1,'Продлить','linger')
    return title+`<div class="pfCastRow"><div>${name(r.key)}<small>${r.levels?'Коронное · ':''}${r.rank} ранг · ${details(s)}${r.key==='shield'&&h.magic.shieldCooldown?' · Недоступно ещё '+h.magic.shieldCooldown+' раунд.':''}</small>${rankPicker}</div>
      <div class="pfCastBtns">${buttons}</div></div>`
  }).join('')
  const controls=`<div class="between pfMagicTurn"><span>Ход ${h.turn} · ${d.left} из 3</span>
    ${button('pfUndo','Отмена','','plain','',h.log.length?'':'disabled') }
    ${button('pfNext','Новый ход','arrow-right','small')}</div>`
  return `<section data-part="magic" class="pfMagic">
    <div class="between"><h3>${d.c.magic?d.c.magic+' магия':'Заклинания преданности'}</h3>${paper?'':ib('step','pencil','Изменить заклинания',9)}</div>
    ${summary(h,d)}
    ${h.profession==='psychic'?info('Пси-усиление','1 очко фокуса. Особые эффекты и вторую цель проверьте по статье «'+d.c.chosen[0][1]+'».')+name(d.c.chosen[0][0]):''}
    ${h.profession==='sorcerer'?info('Мощь чародея','Первичный урон или лечение из ячейки получают бонус, равный её рангу.') :''}
    ${h.profession==='witch'?info('Сглазы','Один за ход, включая заговор покровителя.'):''}
    ${h.profession==='magus'?info('Зачарованный удар',h.battle.discharged?'Нужна перезарядка действием или заклинанием слияния.':'Выберите «◆◆ Зачарованный удар» рядом с заклинанием. Штраф применяется после общей атаки.'):''}
    ${paper?'':controls+`<p class="muted">Название открывает правила. ◆ тратит действия. Заклинания за минуты доступны вне хода при пустом журнале.</p>`}
    ${!paper&&last?`<ol class="pfLog" role="status">${last}</ol>`:''}
    ${rows}
    ${h.profession!=='wizard'&&d.c.primary!=='Maestro'?'':m.wizard?info('Магическая связь',h.magic.bondUsed?'Использована':'Раз за день повторите потраченное заклинание со связанным предметом.'):
      `<p>${name('spell1769')} · «Продлить» проверяет Исполнение против СЛ ${h.dc} и тратит очко только при успехе.</p>`}
    ${paper?'':`<div class="row wrapRow pfRest">${button('pfRefocus','Перерыв · 10 мин','','small','',h.dead||h.dying||h.log.length||!(h.magic.focusUsed||h.magic.shieldCooldown||h.battle.curse)?'disabled':'')}
      ${button('pfDay','Новый день','','small')}</div>
      <p class="muted">После завершения хода перерыв восстанавливает ${h.profession==='psychic'?'до 2 очков':'1 очко'} фокусировки${h.profession==='oracle'?', снижает проклятие на 1':''} и доступ к «Щиту». Спасброски целей, лечение и длительные эффекты отслеживайте вручную.</p>`}
  </section>`
}
