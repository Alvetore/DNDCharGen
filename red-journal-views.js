import {button,esc,icon} from './views.js'
import {contactKinds,describeEvent,logKinds,noteLimit,noteTemplates,recordLimit,removeRecord} from './red-journal.js'

const sections={notes:'Заметки',contacts:'Связи',missions:'Задания',timeline:'Хроника',journal:'Сессии'}
const singular={contacts:'контакт',entries:'заметку',missions:'задание',timeline:'событие'}
const controls=(...html)=>'<div class="redJournalTools">'+html.join('')+'</div>'
const action=(op,title,symbol='',key='',attrs='')=>
  `<button type="button" class="small" data-j="${op}" data-id="${esc(key)}" ${attrs}>${icon(symbol,16)}${esc(title)}</button>`
const option=(id,title,selected=false)=>`<option value="${esc(id)}" ${selected?'selected':''}>${esc(title)}</option>`
const select=(name,title,options)=>`<label class="select"><select name="${name}" aria-label="${title}">${options}</select>${icon('chevron-down',16)}</label>`
const peopleLabel=c=>c.name+' · '+contactKinds[c.kind]
const date=at=>new Date(at).toLocaleString('ru-RU')
const tabFor=key=>key==='entries'?'notes':key
const rowsFor=tab=>tab==='notes'?'entries':tab
const formats=[
  ['H1','# '],['H2','## '],['H3','### '],['Жирный','**','**'],['Курсив','*','*'],['Код','`','`'],
  ['Список','- '],['Чеклист','- [ ] '],['Цитата','> '],['Черта','---\n']
]

export function journalLinks(h){
  const d=h.dossier
  return controls(button('redJournal','Связи · '+d.contacts.length,'users','small','contacts','aria-haspopup="dialog"'),
    button('redJournal','Заметки · '+(d.entries.length+Number(!!h.notes)),'notebook-pen','small','notes','aria-haspopup="dialog"'),
    button('redJournal','Задания · '+d.missions.filter(m=>!m.done).length,'list-checks','small','missions','aria-haspopup="dialog"'))
}

// Содержимое Markdown никогда не интерпретируется как HTML.
function inline(text){
  return esc(text).replace(/\*\*([^*]+)\*\*|\*([^*]+)\*|`([^`]+)`/g,(_,strong,em,code)=>
    strong?'<strong>'+strong+'</strong>':em?'<em>'+em+'</em>':'<code>'+code+'</code>')
}
export function notePreview(text,key=''){
  return text.split('\n').map((line,i)=>{
    const task=line.match(/^\s*[-*] \[([ xX])\]\s*(.*)$/)
    if(task)return `<label><input type="checkbox" data-task="${i}" data-id="${esc(key)}" ${task[1]===' '?'':'checked'}><span>${inline(task[2])}</span></label>`
    if(/^---\s*$/.test(line))return '<hr>'
    const heading=line.match(/^(#{1,3}) (.*)$/)
    if(heading)return '<b class="redJournalHeading size'+heading[1].length+'">'+inline(heading[2])+'</b>'
    if(line.startsWith('> '))return '<blockquote>'+inline(line.slice(2))+'</blockquote>'
    return '<div>'+inline(line.replace(/^(\s*)[-*] /,'$1• '))+'</div>'
  }).join('')
}

function picker(d,links,main=false){
  if(!d.contacts.length)return main?'':'<small>Сначала добавьте контакт в разделе «Связи».</small>'
  return `<details class="redJournalPicker">
    <summary>Связанные контакты · <span data-n>${links.length}</span>${icon('chevron-down',16)}</summary>
    <div>${d.contacts.map((c,i)=>`<label><input type="checkbox" name="person" value="${i}" ${links.includes(c.id)?'checked':''}>${esc(peopleLabel(c))}</label>`).join('')}</div>
  </details>`
}

function editor(d,text,links,main=false){
  return `<div class="redJournalEditor">
    ${controls(action('templates','Шаблоны','plus','','aria-expanded="false"'),action('format','Формат','','','aria-expanded="false"'),
      action('preview','Просмотр','','','aria-pressed="false"'))}
    <div data-tools="templates" hidden>${controls(...Object.entries(noteTemplates()).map(([id,[label]])=>action('insert',label,'',id)))}</div>
    <div data-tools="format" hidden>${controls(...formats.map(([label],i)=>action('wrap',label,'',i)))}</div>
    <textarea name="body" aria-label="${main?'Заметки персонажа':'Текст заметки'}" maxlength="${noteLimit}" rows="6"
      placeholder="Контакты, зацепки, планы…" ${main?'data-text="notes"':''}>${esc(text)}</textarea>
    <div class="redJournalText" data-preview hidden></div>
    ${picker(d,links,main)}
    ${main&&d.contacts.length?`<div data-people class="redJournalTools">${personLinks(d,links)}</div>`:''}
    ${main?controls(action('copy','Копировать','copy'),action('clear','Очистить','trash-2')):''}
  </div>`
}
function errorBox(){return '<small class="redAlert" role="alert"></small>'}
function field(name,title,value,limit=300,required=false){
  const attrs='name="'+name+'" maxlength="'+limit+'" '+(required?'required':'')
  return `<label class="field"><span>${title}</span>${limit>300?`<textarea rows="4" ${attrs}>${esc(value)}</textarea>`:`<input ${attrs} value="${esc(value)}">`}</label>`
}
function formView(d,kind,row,links){
  let fields=''
  if(kind==='contacts')fields=field('title','Имя или организация',row.name,300,true)+
    select('kind','Отношения',Object.entries(contactKinds).map(([k,name])=>option(k,name,k===row.kind)).join(''))+
    field('body','Подробности',row.details,noteLimit)
  if(kind==='missions')fields=field('title','Название задания',row.title,300,true)+
    select('contact','Связанный контакт',option('','Без контакта')+d.contacts.map((c,i)=>option(i,peopleLabel(c),c.id===row.contact)).join(''))+
    field('body','Подробности',row.details,noteLimit)
  if(kind==='timeline')fields=field('title','Дата в мире игры',row.date,100)+field('body','Событие',row.text,noteLimit,true)
  if(kind==='entries')fields=field('title','Заголовок',row.title)+editor(d,row.text||'',row.contacts||links)
  return `<form class="redJournalForm"><h3>${row.id?'Изменить':'Добавить'} ${singular[kind]}</h3>
    ${fields}${errorBox()}<div class="redJournalTools"><button type="submit" class="primary">${icon('save')}Сохранить</button>
    ${action('cancel','Отмена')}</div></form>`
}

const personLinks=(d,ids)=>ids.map(id=>{
  const i=d.contacts.findIndex(c=>c.id===id)
  return action('contacts',d.contacts[i].name,'user-round',i)
}).join('')
function related(h,id){
  const d=h.dossier,links=[]
  if(d.links.includes(id))links.push(action('notes','Личные записи','notebook-pen'))
  d.entries.forEach((e,i)=>{if(e.contacts.includes(id))links.push(action('entries',e.title,'notebook-pen',i))})
  d.missions.forEach((m,i)=>{if(m.contact===id)links.push(action('missions',m.title,'list-checks',i))})
  return links.length?'<h4>Связанные записи</h4>'+controls(...links):''
}
function card(h,tab,row,i){
  const d=h.dossier,kind=rowsFor(tab)
  let title,detail='',type='',actions=''
  const plain=text=>text?'<p>'+esc(text)+'</p>':''
  switch(tab){
    case 'contacts':
      title=row.name
      type=contactKinds[row.kind]
      detail=plain(row.details)+related(h,row.id)
      actions=action('link','Создать заметку','notebook-pen',i)
      break
    case 'notes':
      title=row.title
      detail=(row.contacts.length?controls(personLinks(d,row.contacts)):'')+'<div class="redJournalText">'+notePreview(row.text,i)+'</div>'
      break
    case 'missions':
      title=row.title
      type=row.done?'Выполнено':'В работе'
      detail=plain(row.details)+(row.contact?controls(personLinks(d,[row.contact])):'')
      actions=action('done',row.done?'Вернуть в работу':'Завершить','check',i)
      break
    case 'timeline':
      type=row.date
      title=row.text.split('\n')[0].slice(0,90)
      detail=plain(row.text)
      break
  }
  if(tab!=='notes')actions+=action('toNotes','В личные записи','copy',i)
  return `<details class="redJournalCard" data-row="${i}" data-kind="${tab==='missions'?row.done?'done':'active':row.kind||''}">
    <summary><span>${type?'<small>'+esc(type)+'</small>':''}${esc(title)}</span>${icon('chevron-down',16)}</summary>
    ${detail}${controls(actions,action('edit','Изменить','pencil',i),action('delete','Удалить','trash-2',i))}
    <div class="redJournalConfirm" hidden>${kind==='contacts'?'Заметки и задания сохранятся без этой привязки. ':''}Удалить ${singular[kind]}?
    ${controls(action('confirm','Да, удалить','trash-2',i),action('keep','Отмена'))}</div>
  </details>`
}

function sessionLog(d){
  const sessions=Array.from(new Set([d.session,...d.journal.map(e=>e.session)].filter(Boolean)))
  return `<p>Архив сессий из старого чарника. Изменения ресурсов уже учтены в листе.</p>
    ${select('session','Сессия',option('','Все сессии')+sessions.map((s,i)=>option(i,s)).join(''))}
    ${select('filter','Вид события',option('','Все события')+Object.entries(logKinds).map(([k,n])=>option(k,n)).join(''))}
    ${d.journal.map((e,i)=>`<article data-row="${i}" data-kind="${e.kind}" data-session="${sessions.indexOf(e.session)}">
      <small>${logKinds[e.kind]} · ${esc(date(e.at))}</small><p>${esc(describeEvent(e))}</p></article>`).join('')}`
}
export function journalContent(h,tab){
  const d=h.dossier,kind=rowsFor(tab)
  const tabs=Object.entries(sections).filter(([key])=>key!=='journal'||d.journal.length||d.session)
  const bar=`<nav aria-label="Разделы записей">${tabs.map(([key,title])=>action('tab',title,'',key,'aria-pressed="'+(key===tab)+'"')).join('')}</nav>`
  const tools=tab==='journal'?'':controls('<h3>'+sections[tab]+' · '+d[kind].length+'</h3>',action('add','Добавить '+singular[kind],'plus'))
  const search=tab==='journal'||d[kind].length?`<input type="search" name="query" placeholder="Поиск по записям" aria-label="Поиск по записям">`:''
  const personal=tab==='notes'?`<details class="redPersonal" ${d.entries.length&&!h.notes&&!d.links.length?'':'open'}>
    <summary>Личные записи${icon('chevron-down',16)}</summary>${editor(d,h.notes,d.links,true)}</details>`:''
  const progress=tab==='timeline'&&d.progress.length?`<details class="redJournalCard"><summary>История IP · ${d.progress.length}</summary>
    ${d.progress.map(p=>`<p><small>${esc(date(p.at))}</small>${p.delta>0?'+':''}${p.delta} IP · ${esc(p.reason)}</p>`).join('')}</details>`:''
  let filter=''
  if(tab==='contacts'&&d.contacts.length)filter=select('filter','Отношения',option('','Все отношения')+
    Object.entries(contactKinds).map(([k,n])=>option(k,n)).join(''))
  if(tab==='missions'&&d.missions.length)filter=select('filter','Статус',option('','Все задания')+
    option('active','В работе')+option('done','Выполнено'))
  const rows=Array.from(d[kind].entries())
  if(tab==='missions')rows.sort((a,b)=>Number(a[1].done)-Number(b[1].done))
  const list=tab==='journal'?sessionLog(d):rows.map(([i,row])=>card(h,tab,row,i)).join('')
  return bar+tools+personal+errorBox()+search+filter+list+'<small data-empty hidden>Нет совпадений</small>'+progress+
    button('close','Готово','check','primary wide')
}


export function openJournal(h,start,{modal,show,save,render}){
  const d=h.dossier
  let tab,edit,changed=false
  show('Заметки и связи','<div class="redJournal"></div>')
  const root=modal.querySelector('.redJournal')
  const get=selector=>root.querySelector(selector)
  const input=name=>get('[name="'+name+'"]')
  const resetScroll=()=>{root.closest('.modalBody').scrollTop=0}
  const signal=new AbortController()
  modal.addEventListener('close',()=>{
    signal.abort()
    if(changed)render()
  },{once:true})
  const persist=()=>{changed=true;save()}
  const tell=message=>{
    const box=get('[role=alert]')
    box.textContent=message
    box.scrollIntoView({block:'nearest'})
  }
  function display(next=tab,index){
    tab=Object.hasOwn(sections,next)?next:'notes'
    edit=null
    root.innerHTML=journalContent(h,tab)
    resetScroll()
    if(index!==undefined){
      const row=get('[data-row="'+index+'"]')
      if(row){
        row.open=true
        row.querySelector('summary')?.focus({preventScroll:true})
        row.scrollIntoView({block:'nearest'})
      }
    }
  }
  function form(key,index,links=[]){
    const row=d[key][index]
    if(!row&&d[key].length>=recordLimit)return tell('Достигнут предел записей · '+recordLimit)
    edit={key,index,row,dirty:false}
    root.innerHTML=formView(d,key,row||{},links)
    resetScroll()
    input('title').focus({preventScroll:true})
  }
  function confirmDiscard(e){
    if(!edit?.dirty)return
    e.preventDefault()
    e.stopPropagation()
    const box=get('[role=alert]')
    box.innerHTML='Закрыть без сохранения изменений?'+controls(action('discard','Не сохранять','',e.type==='cancel'?'close':'back'),action('keep','Вернуться'))
    box.scrollIntoView({block:'nearest'})
    box.querySelector('[data-j=keep]').focus({preventScroll:true})
  }
  modal.addEventListener('cancel',confirmDiscard,{signal:signal.signal})
  const selected=()=>Array.from(root.querySelectorAll('[name=person]:checked'),el=>d.contacts[Number(el.value)].id)
  function filter(){
    const fold=s=>s.toLowerCase().replaceAll('ё','е')
    const q=fold(input('query').value.trim()),kind=input('filter')?.value,session=input('session')?.value
    const matches=row=>Array.from(row.querySelectorAll('summary,p,.redJournalText,[data-j=contacts],[data-j=entries],[data-j=missions]'))
      .some(el=>fold(el.textContent).includes(q))
    let any=false
    for(const row of root.querySelectorAll('[data-row]')){
      row.hidden=!!(kind&&kind!==row.dataset.kind||session&&session!==row.dataset.session||q&&!matches(row))
      if(!row.hidden)any=true
    }
    get('[data-empty]').hidden=any
  }
  root.oninput=e=>{
    const el=e.target
    if(el.name==='query')return filter()
    if(el.name==='body'||el.name==='title'||el.name==='kind'||el.name==='contact'||el.name==='person'){
      if(edit)edit.dirty=true
      if(el.name==='person'){
        const ids=selected()
        get('[data-n]').textContent=ids.length
        if(!edit){
          d.links=ids
          get('[data-people]').innerHTML=personLinks(d,ids)
          persist()
        }
      }
      if(!edit&&el.name==='body'){
        h.notes=el.value
        e.stopPropagation()
        persist()
      }
    }
  }
  root.onchange=e=>{
    const el=e.target
    if(el.name==='filter'||el.name==='session')return filter()
    if(!el.hasAttribute('data-task'))return
    const saved=el.dataset.id!==''
    const note=saved?d.entries[Number(el.dataset.id)]:null
    const lines=(saved?note.text:input('body').value).split('\n')
    const i=Number(el.dataset.task)
    lines[i]=lines[i].replace(/^(\s*[-*] \[)[ xX]\]/,(_,prefix)=>prefix+(el.checked?'x':' ')+']')
    if(saved){note.text=lines.join('\n');persist()}
    else{
      input('body').value=lines.join('\n')
      input('body').dispatchEvent(new Event('input',{bubbles:true}))
    }
  }
  root.onsubmit=e=>{
    e.preventDefault()
    e.stopPropagation()
    const {key,index,row}=edit
    const id=row?.id||crypto.randomUUID(),title=input('title').value.trim(),body=input('body').value
    let item
    if((key==='contacts'||key==='missions')&&!title)return tell('Заполните название или имя.')
    if(key==='contacts')item={id,kind:input('kind').value,name:title,details:body}
    if(key==='missions'){
      item={id,title,done:row?.done||false,details:body}
      if(input('contact').value!=='')item.contact=d.contacts[Number(input('contact').value)].id
    }
    if(key==='timeline'){
      if(!body.trim())return tell('Запишите событие.')
      item={id,date:title||new Date().toLocaleDateString('ru-RU'),text:body}
    }
    if(key==='entries'){
      if(!body.trim()&&!title)return tell('Добавьте заголовок или текст.')
      item={id,title:title||body.trim().split('\n')[0].replace(/^#*\s*/,'').slice(0,90)||'Заметка',text:body,contacts:selected()}
    }
    if(row)d[key][index]=item
    else d[key].unshift(item)
    persist()
    display(tabFor(key),row?index:0)
  }
  root.onclick=async e=>{
    const el=e.target.closest('button[data-j]')
    if(!el)return
    const {j:op,id}=el.dataset,i=Number(id),key=rowsFor(tab),row=d[key][i]
    const area=input('body')
    switch(op){
      case 'tab':return display(id)
      case 'contacts':case 'missions':case 'entries':return display(tabFor(op),i)
      case 'notes':display('notes');get('.redPersonal').open=true;return
      case 'add':return form(key)
      case 'edit':return form(key,i)
      case 'link':return form('entries',undefined,[row.id])
      case 'toNotes':{
        const contact=tab==='contacts'?row:d.contacts.find(c=>c.id===row.contact)
        const parts=tab==='contacts'?[contactKinds[row.kind],row.name,row.details]:
          tab==='missions'?[(row.done?'[x] ':'[ ] ')+row.title,contact?.name,row.details]:[row.date,row.text]
        const notes=[h.notes,'- '+parts.filter(Boolean).join(' · ')].filter(Boolean).join('\n\n')
        if(notes.length>noteLimit)return tell('В личных записях не хватает места. Создайте отдельную заметку.')
        if(contact&&!d.links.includes(contact.id))d.links.push(contact.id)
        h.notes=notes
        persist()
        display('notes')
        input('body').focus()
        input('body').setSelectionRange(notes.length,notes.length)
        input('body').scrollTop=input('body').scrollHeight
        return
      }
      case 'cancel':if(edit.dirty)return confirmDiscard(e)
        return display(tab,edit.index)
      case 'discard':return id==='close'?modal.close():display(tab,edit.index)
      case 'keep':if(edit)get('[role=alert]').textContent=''
        else el.closest('.redJournalConfirm').hidden=true
        return
      case 'done':row.done=!row.done;persist();return display(tab,i)
      case 'delete':el.closest('.redJournalCard').querySelector('.redJournalConfirm').hidden=false;return
      case 'confirm':removeRecord(d,key,i);persist();return display()
      case 'copy':
        try{await navigator.clipboard.writeText(area.value);tell('Скопировано.')}
        catch{area.focus();area.select();tell('Скопируйте выделенный текст.')}
        return
      case 'clear':
        get('[role=alert]').innerHTML='<span class="redJournalConfirm">Очистить личные записи и их привязки?'+controls(action('erase','Очистить'),action('keep','Отмена'))+'</span>'
        get('[data-j=erase]').scrollIntoView({block:'nearest'})
        return
      case 'erase':h.notes='';d.links=[];persist();return display()
      case 'templates':case 'format':{
        const panel=get('[data-tools="'+op+'"]')
        panel.hidden=!panel.hidden
        el.setAttribute('aria-expanded',String(!panel.hidden))
        return
      }
      case 'preview':{
        const preview=get('[data-preview]')
        area.hidden=!area.hidden
        preview.hidden=!area.hidden
        el.setAttribute('aria-pressed',String(area.hidden))
        el.textContent=area.hidden?'К тексту':'Просмотр'
        if(area.hidden)preview.innerHTML=notePreview(area.value)||'Заметка пока пуста.'
        return
      }
      case 'wrap':case 'insert':{
        let a=area.selectionStart,b=area.selectionEnd
        let text,end
        if(op==='insert'){
          let sample=noteTemplates()[id][1]
          const ids=selected()
          if(id==='contact'&&ids.length===1)sample=sample.replace('[Имя]',()=>d.contacts.find(c=>c.id===ids[0]).name)
          a=b
          text=(a?'\n\n':'')+sample+(b<area.value.length?'\n\n':'')
        }else{
          const [,prefix,tail]=formats[i]
          if(!tail)a=area.value.slice(0,a).lastIndexOf('\n')+1
          const part=area.value.slice(a,b)
          text=tail?prefix+part+tail:prefix+part.replaceAll('\n','\n'+prefix)
          if(tail)end=a+prefix.length+part.length
        }
        if(area.value.length+text.length-b+a>noteLimit)return tell('В заметке не хватает места. Создайте ещё одну.')
        area.setRangeText(text,a,b,'end')
        if(end)area.setSelectionRange(end,end)
        if(area.hidden)get('[data-j=preview]').click()
        area.focus()
        area.dispatchEvent(new Event('input',{bubbles:true}))
      }
    }
  }
  display(start)
}
