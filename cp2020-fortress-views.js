import {button,icon,esc,option} from './views.js'
import {softwareCards} from './cp2020-software.js'
import {virtualPanel,virtualEditor} from './cp2020-virtual-views.js'
import {side,address,devices,tileLabel,aiOptions,files,skillNames,software,
  guardProgram,copyGuard,readFortress,newFortress,quickFortress,editCell,fortressStats} from './cp2020-fortress.js'

const fmt=n=>n.toLocaleString('ru-RU')+' eb'
const action=(key,title,id='',cls='small')=>`<button type="button" class="${cls}" data-fort="${key}" data-id="${id}">${title}</button>`
const field=(key,label,html)=>`<label class="field"><span>${label}</span><select data-fort-field="${key}">${html}</select></label>`
const choice=(key,label,rows,selected)=>field(key,label,rows.map((n,i)=>option(i,n,selected)).join(''))
const values=(low,high,current)=>Array.from({length:high-low+1},(_,i)=>option(low+i,low+i,current)).join('')
const named=(key,label,max,initial='')=>`<label class="field"><span>${label}</span><input type="text" maxlength="${max}" data-fort-field="${key}" value="${esc(initial)}"></label>`
const row=(text,buttons)=>`<div class="cpFortRow"><span>${esc(text)}</span>${buttons}</div>`
const erase=(kind,i)=>action('erase','Убрать',kind+'.'+i,'small plain')
const tabs={system:'Система',map:'Карта',memory:'Память',guards:'Защита'}
const programs=[...software.values()].sort((a,b)=>a.name.localeCompare(b.name,'ru'))

function systemPanel(f,s,runner){
  return `${named('name','Название крепости',80,f.name)}
    <div class="cpPair">
      ${field('wall','Сила Стены данных',values(f.cpu,10,f.wall))}
      <div class="cpFields"><small>Действий за раунд · ${Math.ceil(f.cpu/2)} · ${s.ai?'ИИ':'без ИИ'}</small>
        ${runner?action('initiative','Инициатива'):''}</div>
    </div>
    ${s.ai?aiOptions.map(([label,rows],i)=>choice('ai'+i,label+' ИИ',rows,f.ai[i])).join(''):''}
    <details><summary>Смета · ${fmt(s.price)}${icon('chevron-down')}</summary>
      ${Object.entries(s.costs).map(([k,n])=>row(k,'<b>'+fmt(n)+'</b>')).join('')}
      <small>Без стоимости дополнительных устройств, кроме терминалов. Деньги персонажа не меняются.</small>
    </details>
    <details><summary>Навыки · ${f.skills.length}${icon('chevron-down')}</summary><div class="cpFields">
      <small>Ручной подбор · пять навыков за каждые два ЦП. Быстрое создание даёт пять. Уровень от 4 до 10.</small>
      ${f.skills.map(({name,level},i)=>row(name+' +'+level+' · ИНТ '+s.int,action('skillRoll','Бросок',i)+erase('skills',i))).join('')}
      <div role="status" data-fort-roll></div>
      ${field('skill','Навык',skillNames.map(n=>option(n,n)).join('')+option('','Свой навык'))}
      ${named('skillName','Свой вариант вместо выбранного',60)}
      ${field('rank','Уровень',values(4,10,4))}
      ${action('skill','Добавить навык')}
    </div></details>
    <label class="field"><span>Заметки Рефери</span><textarea rows="3" maxlength="3000" data-fort-field="notes">${esc(f.notes)}</textarea></label>
    <details><summary>Создать другую крепость ${icon('chevron-down')}</summary>
      <div class="cpFields">
        <small>Новый проект заменит черновик. До сохранения можно отменить замену.</small>
        ${field('cpu','Число ЦП при ручном создании',values(1,7,f.cpu))}
        <div class="cpActions">${action('new','Новая с нуля')+action('quick','Быстрое создание')}</div>
        <small>Для быстрого создания Кузница бросит кости по таблицам на с. 164–165 и предложит свою планировку.</small>
      </div>
    </details>`
}

function mapPanel(f,s,{pos,tool,zoom,swap,gateLevel},runner){
  const n=f.cells[pos]
  const guards=new Set(f.guards.map(g=>g.pos))
  const tile=(code,i)=>{
    const gate=code.startsWith('g'),mem=code.startsWith('m')&&/^m\d/.test(code)
    const type=!code?'empty':gate?'gate':mem?'memory':code==='wall'||code==='cpu'?code:'device'
    const mark=gate?'В'+code.slice(1):mem?code.slice(1):code==='wall'?'':code==='cpu'?'Ц':code==='terminal'?'Т':code?'◇':''
    const label=address(i)+' · '+tileLabel(code)+(guards.has(i)?' · защита':'')
    return `<button type="button" data-cell="${i}" class="${type}${guards.has(i)?' guarded':''}" tabindex="${pos===i?0:-1}"
      aria-label="${esc(label)}" aria-pressed="${i===pos}" title="${esc(label)}">${mark}</button>`
  }
  const tools={pick:'Осмотр',wall:'Стена',gate:'Кодовые врата',swap:'Обмен',clear:'Стереть',...devices}
  const occupants=f.guards.filter(g=>g.pos===pos).map(g=>guardProgram(g).name)
  const axis=text=>`<span aria-hidden="true">${text}</span>`
  const columns=axis('')+Array.from({length:side},(_,i)=>axis(String.fromCharCode(65+i))).join('')
  const grid=f.cells.map((code,i)=>(i%side===0?axis(i/side+1):'')+tile(code,i)).join('')
  return `<div class="between wrapRow"><b>${address(pos)} · ${tileLabel(n)}</b>
      ${action('zoom',zoom?'Обзор':'Крупнее')}</div>
    <div class="cpPair">${field('tool','Инструмент',Object.entries(tools).map(([key,title])=>option(key,title,tool)).join(''))}
      ${tool==='gate'?field('gate','Сила врат',values(2,10,gateLevel)):tool==='pick'?action('center','К центру'):
        action('place',tool==='swap'?(swap===null?'Взять '+address(pos):'Обменять с '+address(swap)):'Применить к '+address(pos))}
    </div>
    ${tool==='gate'?action('place','Поставить врата · '+address(pos)):''}
    <div class="cpFortScroll"><div class="cpFortGrid ${zoom?'large':''}" role="group" aria-label="Подсеть A1 – T20">${columns}${grid}</div></div>
    <small>Нажмите клетку, затем примените инструмент. Стрелки перемещают выбор. Ц — процессор, число — память, В — врата, Т — терминал, ◇ — устройство, точка — программа.</small>
    ${occupants.length?'<b>Защита · '+esc(occupants.join(', '))+'</b>':''}
    <div class="cpActions">${runner&&(n==='wall'||s.gates.includes(pos))?action('barrier','Проверка преграды'):''}
      ${/^m\d/.test(n)?action('openMemory','Открыть модуль'):''}${action('openGuards','Разместить программу')}</div>
    <small>Врата · ${s.gates.length} · терминалы · ${s.terminals.length}. «Обмен» переносит содержимое между двумя клетками. Программы остаются на своих координатах.</small>
    <details><summary>Координаты устройств и врат ${icon('chevron-down')}</summary>
      ${f.cells.map((code,i)=>Object.hasOwn(devices,code)||s.gates.includes(i)?row(tileLabel(code),action('locate',address(i),i)):'' ).join('')}
    </details>`
}

function memoryChoice(s,slot){
  return field('slot','Модуль памяти',s.used.map((n,i)=>option(i+1,'№ '+(i+1)+' · '+n+' из 10 MU',slot)).join(''))
}
function memoryPanel(f,s,slot){
  const p=f.cells.indexOf('m'+slot)
  return `${memoryChoice(s,slot)}
    <div class="between wrapRow"><b>Модуль ${slot} · ${s.used[slot-1]} / 10 MU</b>${action('locate','На карту · '+address(p),p)}</div>
    ${f.files.map((file,i)=>file.slot===slot?row(files[file.type]+(file.title?' · '+file.title:'')+' · 1 MU',erase('files',i)):'').join('')}
    ${f.guards.map((g,i)=>{
      if(g.slot!==slot)return ''
      const p=guardProgram(g)
      return row(p.name+' · '+p.mu+' MU',action('locate',address(g.pos),g.pos)+erase('guards',i))
    }).join('')}
    ${choice('file','Тип файла',files,0)}
    ${named('title','Пометка к файлу',100)}
    ${action('addFile','Добавить файл · 1 MU')}
    ${virtualPanel(f,s)}`
}

export function guardsPanel(f,s,{pos,slot},h){
  const custom=[...softwareCards(h.software).values()]
  const choices=items=>items.map(p=>option(p.id,p.name+' · '+p.mu+' MU · '+(p.price===null?'цена неизвестна':fmt(p.price)))).join('')
  const sources='<optgroup label="Основная книга">'+choices(programs)+'</optgroup>'+
    (custom.length?'<optgroup label="Свои программы">'+choices(custom)+'</optgroup>':'')
  return `<div class="between wrapRow"><b>Позиция · ${address(pos)}</b>${action('locate','Выбрать на карте',pos)}</div>
    ${memoryChoice(s,slot)}
    ${field('guard','Программа',sources)}
    ${custom.length?'<small>Крепость получит копию готовой программы. Она сохранится даже после удаления проекта у героя.</small>':''}
    ${action('addGuard','Разместить в '+address(pos))}
    <small>Координаты программы и модуль, в котором она хранится, выбираются независимо. Для переноса выберите новую клетку на карте и нажмите «Сюда».</small>
    <b>Защита · ${f.guards.length}</b>
    ${f.guards.map((g,i)=>{
      const p=guardProgram(g),name=g.power===null?p.name:'Убийца'
      return row(name+' · Сила '+(g.power??p.fields.Сила)+' · № '+g.slot+' · '+p.mu+' MU',
        action('locate',address(g.pos),g.pos)+(g.pos!==pos?action('move','Сюда',i):'')+erase('guards',i))+
        (g.design?`<details><summary>Копия · ${esc(p.name)} ${icon('chevron-down')}</summary>
          <div>${esc(p.fields.Класс)} · Сложность ${p.complexity} · ${p.price===null?'цена неизвестна':fmt(p.price)}</div>
          <small>${esc(p.note)}</small></details>`:'')
    }).join('')}`
}

export function fortressDialog(h,{modal,show,toast,askDice,roll,key,check}){
  let saved=null,f
  try{
    saved=localStorage.getItem(key)
    if(saved!==null)f=readFortress(JSON.parse(saved))
  }catch{return toast('Не удалось открыть сохранение крепости. Данные не изменены.')}
  const history=[],ui={tab:'system',pos:209,slot:1,tool:'pick',swap:null,zoom:false,gateLevel:2}
  const runner=h.role==='netrunner'
  function open(){
    show('Крепость данных',`<div class="cpFort cpReferee cpShot">
      <div class="between wrapRow"><small>Рефери · отдельно от героев</small>${button('read','Правила','book-open','small plain','cp2020/rule/fortress')}</div>
      <div data-fort-content></div>
      <div role="alert"></div>
      <div class="modalFoot row">${action('save','Сохранить','','primary')+action('undo','Отменить')+button('close','Закрыть','','plain')}</div>
    </div>`)
    const root=modal.querySelector('.cpFort'),body=root.closest('.modalBody'),content=root.querySelector('[data-fort-content]')
    const error=root.querySelector('[role=alert]')
    const input=k=>root.querySelector('[data-fort-field="'+k+'"]')
    const value=k=>input(k).value,num=k=>Number(value(k))
    const cmd=k=>root.querySelector('[data-fort="'+k+'"]')
    let stats,virtual
    function buttons(){
      cmd('undo').disabled=!history.length
      cmd('save').disabled=!f||JSON.stringify(f)===saved
      cmd('save').textContent=f&&cmd('save').disabled?'Сохранено':'Сохранить'
    }
    function draw(reset=false){
      const top=reset?0:body.scrollTop
      const old=root.querySelector('.cpFortScroll')
      const offset=old&&[old.scrollLeft,old.scrollTop]
      error.textContent=''
      if(!f){
        content.innerHTML=`<div class="cpFields"><p>Соберите подсеть на поле 20 × 20 или бросьте кости для быстрой крепости. Сохраните проект на устройстве. Он будет доступен из любого листа Cyberpunk 2020 и не попадёт в JSON и печать героя.</p>
          ${field('cpu','Число ЦП при ручном создании',values(1,7,2))}
          ${action('new','Новая с нуля')+action('quick','Быстрое создание','','primary')}</div>`
      }else{
        stats=fortressStats(f)
        const panel=ui.tab==='map'?mapPanel(f,stats,ui,runner):ui.tab==='memory'?memoryPanel(f,stats,ui.slot):
          ui.tab==='guards'?guardsPanel(f,stats,ui,h):systemPanel(f,stats,runner)
        content.innerHTML=`<div class="cpTotal"><strong>ИНТ ${stats.int} · Стена ${f.wall} · ${stats.mu} / ${stats.capacity} MU</strong>
          <div>Смета · ${fmt(stats.price)} · ${f.cpu} ЦП</div></div>
          ${stats.warnings.map(x=>'<small class="cpAlert">'+esc(x)+'</small>').join('')}
          <div class="cpRefNav">${Object.entries(tabs).map(([k,label])=>`<button class="small" type="button" data-fort="tab" data-id="${k}" aria-pressed="${k===ui.tab}">${label}</button>`).join('')}</div>
          <div class="cpFields">${panel}</div>
          <small>Один проект на устройстве. Сохраните изменения перед закрытием. Черновики с предупреждениями можно доработать позже.</small>`
      }
      virtual=f&&ui.tab==='memory'?virtualEditor(h,root,f,ui.slot,askDice):null
      buttons()
      body.scrollTop=top
      const grid=root.querySelector('.cpFortScroll')
      if(grid&&ui.zoom){
        if(!reset&&offset)grid.scrollTo(...offset)
        else root.querySelector('[data-cell="'+ui.pos+'"]').scrollIntoView({block:'nearest',inline:'center'})
      }
    }
    const remember=()=>{history.push({f,ui:{...ui}});if(history.length>40)history.shift()}
    function change(next){
      const valid=readFortress(next)
      remember()
      f=valid
    }
    function selectCell(pos,focus){
      const selected=root.querySelector('[data-cell="'+pos+'"]')
      if(!selected)return
      ui.pos=pos
      draw()
      const current=root.querySelector('[data-cell="'+pos+'"]')
      if(focus){current.focus({preventScroll:true});current.scrollIntoView({block:'nearest',inline:'nearest'})}
    }
    root.onkeydown=e=>{
      if(!e.target.hasAttribute('data-cell'))return
      const delta={ArrowUp:-side,ArrowDown:side,ArrowLeft:-1,ArrowRight:1}[e.key]
      if(!delta)return
      e.preventDefault()
      if(Math.abs(delta)===1&&Math.floor(ui.pos/side)!==Math.floor((ui.pos+delta)/side))return
      selectCell(ui.pos+delta,true)
    }
    root.oninput=e=>{
      const k=e.target.dataset.fortField
      if(k==='name'||k==='notes'){
        if(!e.target.dataset.edited){remember();e.target.dataset.edited='1'}
        f={...f,[k]:value(k)}
        buttons()
      }
    }
    root.onchange=e=>{
      const k=e.target.dataset.fortField
      if(k==='slot')ui.slot=num(k)
      else if(k==='tool'){
        ui.tool=value(k)
        ui.swap=null
        if(ui.tool==='gate'&&stats.gates.includes(ui.pos))ui.gateLevel=Math.max(2,Number(f.cells[ui.pos].slice(1)))
      }
      else if(k==='gate'){ui.gateLevel=num(k);return}
      else if(k==='wall')change({...f,wall:num(k)})
      else if(k?.startsWith('ai'))change({...f,ai:f.ai.map((n,i)=>k==='ai'+i?num(k):n)})
      else return
      draw()
    }
    root.onclick=e=>{
      const b=e.target.closest('button')
      if(!b)return
      if(b.hasAttribute('data-cell'))return selectCell(Number(b.dataset.cell),e.detail===0)
      const {fort:k,id}=b.dataset
      if(!k)return
      const index=Number(id)
      let reset=false
      try{
        const {pos,slot,tool}=ui
        if(k==='save'){
          if(localStorage.getItem(key)!==saved)throw Error('Крепость изменена в другом окне. Откройте её заново.')
          const data=JSON.stringify(readFortress(f))
          localStorage.setItem(key,data)
          saved=data
          error.textContent=''
          buttons()
          return toast('Крепость сохранена на устройстве')
        }
        if(k==='undo'){
          const previous=history.pop()
          f=previous.f
          Object.assign(ui,previous.ui,{swap:null})
          reset=true
        }else if(k==='new'||k==='quick'){
          change(k==='quick'?quickFortress(roll):newFortress(num('cpu')))
          Object.assign(ui,{tab:'system',slot:1,pos:209,tool:'pick',swap:null,zoom:false,gateLevel:2})
          reset=true
        }else if(k==='tab'){ui.tab=id;reset=true}
        else if(k==='skill'){
          const name=value('skillName').trim()||value('skill')
          if(!name||f.skills.some(s=>s.name===name))throw Error('Укажите отдельное название навыка.')
          if(f.skills.length>=15)throw Error('Не более 15 навыков.')
          change({...f,skills:[...f.skills,{name,level:num('rank')}]})
        }else if(k==='skillRoll'){
          const skill=f.skills[index]
          return askDice(skill.name,[{count:1,sides:10}],next=>{
            const n=next(10)
            root.querySelector('[data-fort-roll]').textContent=skill.name+' · '+stats.int+' + '+skill.level+' + '+n+' = '+(stats.int+skill.level+n)
          })
        }else if(k==='locate'||k==='center'){
          ui.tab='map';ui.pos=k==='center'?209:index;reset=true
        }else if(k==='zoom'){ui.zoom=!ui.zoom;reset=true}
        else if(k==='place'){
          if(tool==='swap'&&ui.swap===null)ui.swap=pos
          else{
            const tile=tool==='swap'?ui.swap:tool==='clear'?'':tool==='gate'?'g'+value('gate'):tool
            change(editCell(f,pos,tile))
            ui.swap=null
          }
        }else if(k==='openMemory'){ui.slot=Number(f.cells[pos].slice(1));ui.tab='memory';reset=true}
        else if(k==='openGuards'){ui.tab='guards';reset=true}
        else if(k==='addFile')change({...f,files:[...f.files,{slot,type:num('file'),title:value('title').trim()}]})
        else if(k==='virtualRoll')return virtual.roll()
        else if(k==='virtualEdit'||k==='virtualCancel')return virtual.edit(k==='virtualEdit'?index:null)
        else if(k==='addVirtual')change({...f,virtuals:virtual.next()})
        else if(k==='addGuard')change({...f,guards:[...f.guards,copyGuard(h,value('guard'),slot,pos)]})
        else if(k==='move')change({...f,guards:f.guards.map((g,i)=>i===index?{...g,pos}:g)})
        else if(k==='erase'){
          const [key,i]=id.split('.')
          change({...f,[key]:f[key].filter((_,j)=>j!==Number(i))})
        }else if(k==='initiative'||k==='barrier'){
          const foe=k==='initiative'?stats.int:f.cells[pos]==='wall'?f.wall:Number(f.cells[pos].slice(1))
          return check({mode:k==='initiative'?'initiative':'wall',foe,back:open})
        }
        draw(reset)
        if(k==='skill'||k==='erase'&&id.startsWith('skills.'))root.querySelector('details:has([data-fort-field="skill"])').open=true
      }catch(err){
        error.textContent=err.name==='QuotaExceededError'?'Недостаточно места для сохранения.':err.message
        error.scrollIntoView({block:'nearest'})
      }
    }
    draw(true)
  }
  open()
}
