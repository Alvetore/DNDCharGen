import {spells} from './pf2-play.js'
import {pfGuide} from './pf2-base.js'
import {canSpellstrike,canCast,castingTime,spellChoices,variableActions} from './pf2-magic.js'
import {button,ib,link,esc,info} from './views.js'
import {sign} from './rules.js'

function details(s){
  const check=s.attack?'Атака':s.save?s.save+(s.basic?' · баз.':''):''
  return [s.range,s.area,check,s.duration].filter(Boolean).join(' · ')
}
const name=k=>link('pf/'+k)
const summary=(h,d)=>`<div class="tags pfPool">
  <span>СЛ ${d.magic.dc}</span><span>Атака ${sign(d.magic.currentAttack)}</span>
  <span>Ячейки ${d.magic.left}/${h.magic.spent.length}</span><span>Фокус ${d.magic.focus}/${d.magic.focusMax}</span>
  ${d.magic.font!==null?`<span>Источник ${d.magic.font}/${d.magic.fontMax}</span>`:''}
  ${d.magic.anthem?`<span>Гимн +1 · ${d.magic.anthem} раунд.</span>`:''}</div>`

export function spellEditor(h,d){
  const m=h.magic,w=d.magic.wizard
  const grid=(field,label)=>`<h3>${label} · ${m[field].length}</h3>
    <div class="pfSpellGrid">${m[field].map((k,i)=>{
      const spent=field==='prepared'&&m.spent[i]
      const spell=spells[spent||k]
      return `<div class="pfSpellChoice">
        <button data-action="pfPickSpell" data-value="${field}.${i}" ${spent?'disabled':''}>
          <small>${field==='book'?m.bookRanks[i]+' ранг':field==='prepared'?m.ranks[i]+' ранг':i+1} · ${spent?'Потрачено':castingTime(spell)}</small><b>${spell.name}</b>
        </button>${ib('read','book-open','Описание · '+spell.name,'pf/'+(spent||k))}</div>`
    }).join('')}</div>`
  return `<div class="between"><h2>${h.profession==='witch'?'Заклинания фамильяра':w?'Книга заклинаний':d.c.daily?'Ежедневная подготовка':'Репертуар'}</h2>${link('pf/magic','Правила')}</div>
    ${summary(h,d)}
    <p>${d.c.magic} магия · ${d.c.path||d.c.name}. Особые ячейки и уникальные эффекты отслеживайте в заметках. Для замены нажмите на название, для чтения — на книгу.</p>
    ${d.c.daily?`${grid('known','Подготовленные заговоры')}${grid('prepared','Подготовленные ячейки')}
      <p class="muted">Заклинания выбираются при ежедневной подготовке. Можно подготовить несколько копий. Потраченные ячейки восстановятся в новый день.</p>
      ${h.profession==='cleric'?'<p>Источник даёт отдельные применения «Исцеления». От Саренрэй доступно «Огненное дыхание».</p>':''}`:
      w?`${grid('cantrips','Подготовленные заговоры')}
      ${grid('prepared','Подготовленные ячейки')}
      <p class="muted">Одно заклинание можно подготовить несколько раз. Замена в свободной ячейке в течение дня занимает 10 минут.</p>
      <h3>Содержимое книги</h3><p class="muted">Замена записи меняет и её подготовленные копии. Потраченные ячейки восстановятся при ежедневной подготовке.</p>
      ${grid('known','Заговоры в книге')}${grid('book','Заклинания в книге')}`:
      `${grid('known','Заговоры')}${grid('book','Заклинания')}
      <p>${d.c.primary==='Maestro'?'От музы · '+name('spell1678')+'. ':''} Заклинания репертуара расходуют общие ячейки. Меняйте репертуар при создании, повышении уровня или переобучении.</p>`}
    <h3>Особая магия</h3>
    <div class="row wrapRow pfLinks">${d.magic.rows.filter(r=>['composition','focus'].includes(r.source)).map(r=>name(r.key)).join('')}${d.c.primary==='Maestro'?name('spell1769'):''}</div>`
}
export function spellPicker(h,value){
  const [field,n]=value.split('.')
  const keys=spellChoices(h,field,Number(n))
  if(!keys.length)return ''
  return `<input type="search" class="pfSpellSearch" data-search="pfSpells" placeholder="Название, эффект, дальность…" aria-label="Поиск заклинания">
    <small role="status" id="pfSpellCount">Вариантов · ${keys.length}</small>
    <div class="pfSpellList">${keys.map(k=>{
      const s=spells[k],chosen=h.magic[field][n]===k
      return `<div data-spell="${k}"><div>${name(k)}<small>${[(s.rank||0)+' ранг',castingTime(s),details(s),s.rare&&'Согласуйте доступ'].filter(Boolean).join(' · ')}</small></div>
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
const groups={font:'Божественный источник',cantrip:'Заговоры',prepared:'Подготовлено',slot:'Репертуар',bond:'Повторить через связь',composition:'Заговоры-композиции',focus:'Фокусировка'}
export function magicSheet(h,d,paper,last){
  if(!d.magic)return ''
  const m=d.magic
  let group=''
  const rows=m.rows.map((r,i)=>{
    const s=spells[r.key]
    const title=r.source!==group?`<h4>${groups[r.source]}</h4>`:''
    group=r.source
    const action=(cost,label,mode='')=>{
      const title=esc(s.name+' · '+(label.startsWith('◆')?'Сотворить за '+(typeof s.time==='number'?s.time:cost)+' д.':label))
      return `<button type="button" class="small" data-action="pfCast" data-value="${i}.${cost}.${mode}" title="${title}" aria-label="${title}" ${canCast(h,d,r,cost,mode==='linger')?'':'disabled'}>${label}</button>`
    }
    const time=castingTime(s)
    let buttons=paper?time:r.exhausted?(r.source==='prepared'?'Потрачено':r.source==='slot'||r.source==='font'?'Нет ячеек':'Нет очков'):
      variableActions(s)?variableActions(s).map(n=>action(n,'◆'.repeat(n))).join(''):action(1,time)
    if(!paper&&canSpellstrike(h,d,r,2))buttons+=action(2,'◆◆ Зачарованный удар','strike')
    if(!paper&&r.key==='spell1565')buttons+=action(1,'Вблизи','melee')
    if(!paper&&r.source==='composition'&&d.c.primary==='Maestro')buttons+=action(1,'Продлить','linger')
    return title+`<div class="pfCastRow"><div>${name(r.key)}<small>${r.rank} ранг · ${details(s)}${r.key==='shield'&&h.magic.shieldCooldown?' · Недоступно ещё '+h.magic.shieldCooldown+' раунд.':''}</small></div>
      <div class="pfCastBtns">${buttons}</div></div>`
  }).join('')
  const controls=`<div class="between pfMagicTurn"><span>Ход ${h.turn} · ${d.left} из 3</span>
    ${button('pfUndo','Отмена','','plain','',h.log.length?'':'disabled') }
    ${button('pfNext','Новый ход','arrow-right','small')}</div>`
  return `<section data-part="magic" class="pfMagic">
    <div class="between"><h3>${d.c.magic} магия</h3>${paper?'':ib('step','pencil','Изменить заклинания',9)}</div>
    ${summary(h,d)}
    ${h.profession==='magus'?info('Зачарованный удар',h.battle.discharged?'Нужна перезарядка действием или заклинанием слияния.':'Выберите «◆◆ Зачарованный удар» рядом с заклинанием. Штраф применяется после общей атаки.'):''}
    ${paper?'':controls+`<p class="muted">Название открывает правила. ◆ тратит действия. Заклинания за минуты доступны вне хода при пустом журнале.</p>`}
    ${!paper&&last?`<ol class="pfLog" role="status">${last}</ol>`:''}
    ${rows}
    ${h.profession!=='wizard'&&d.c.primary!=='Maestro'?'':m.wizard?info('Магическая связь',h.magic.bondUsed?'Использована':'Раз за день повторите потраченное заклинание со связанным предметом.'):
      `<p>${name('spell1769')} · «Продлить» проверяет Исполнение против СЛ ${h.dc} и тратит очко только при успехе.</p>`}
    ${paper?'':`<div class="row wrapRow pfRest">${button('pfRefocus','Перерыв · 10 мин','','small','',h.log.length||!(h.magic.focusUsed||h.magic.shieldCooldown)?'disabled':'')}
      ${button('pfDay','Новый день','','small')}</div>
      <p class="muted">После завершения хода перерыв восстанавливает 1 очко фокусировки и доступ к «Щиту». Спасброски целей, лечение и длительные эффекты отслеживайте вручную.</p>`}
  </section>`
}
