import {button,esc,option} from './views.js'
import {calculateCP,isCP} from './cp2020.js'
import {fortressStats} from './cp2020-fortress.js'
import {realism,virtualNames,virtualLimits,virtualStats,maxHelpers,maxCrowd,creationPlan,checkCreation} from './cp2020-virtual.js'

const qty=n=>n.toLocaleString('ru-RU')
const mu=n=>qty(n)+' MU'
const field=(key,label,html)=>`<label class="field"><span>${label}</span><select data-fort-field="${key}">${html}</select></label>`
const number=(key,label,min,max,value)=>`<label class="field"><span>${label}</span>
  <input data-fort-field="${key}" type="number" inputmode="numeric" min="${min}" max="${max}" step="1" value="${value}"></label>`
const person=(key,index)=>`<div class="cpPair">
  ${number(key+'Int'+index,'ИНТ',1,10,7)}
  ${number(key+'Rank'+index,'Интерфейс',0,10,0)}</div>`
const time=seconds=>{
  if(seconds===null)return 'Время определяет Рефери'
  return [Math.floor(seconds/3600)+' ч',Math.floor(seconds%3600/60)+' мин',seconds%60+' с']
    .filter(part=>!part.startsWith('0 ')).join(' ')
}
const usage=({parts,overflow})=>parts.map(p=>'№ '+p.slot+' · '+mu(p.mu))
  .concat(overflow?'Не помещается · '+mu(overflow):[]).join(', ')

export function virtualPanel(f,s){
  const rows=f.virtuals.map((v,i)=>{
    const stats=virtualStats(v)
    const name=virtualNames[v.type]+(v.type===8?' · '+qty(v.count)+' чел.':'')
    return `<div class="cpVirtualRow">
      <div class="cpFortRow"><span>${esc(v.title||name)} · ${mu(stats.mu)}</span>
        <button type="button" class="small" data-fort="virtualEdit" data-id="${i}">Изменить</button>
        <button type="button" class="small plain" data-fort="erase" data-id="virtuals.${i}">Убрать</button></div>
      <small>${v.title?name+' · ':''}${realism[v.quality-1]} · ${usage(s.placements[i])}</small></div>`
  }).join('')
  return `<div class="between wrapRow"><b>Виртуальности · ${f.virtuals.length} / 28</b>
      ${button('read','Правила','book-open','small plain','cp2020/rule/virtual')}</div>
    <small>Части виртуальности занимают соседние по стороне модули. В смете учтены только пространства с известной ценой.</small>
    ${rows}
    <div class="cpVirtual cpFields" data-virtual-editor>
      <b data-virtual-heading></b>
      ${field('virtual','Размер или вид',virtualNames.map((name,i)=>option(i,name+(i<6?' · до '+qty(virtualLimits[i])+' объектов':''))).join(''))}
      ${field('quality','Реалистичность',realism.map((name,i)=>option(i,name+' · ×'+(i+1))).join(''))}
      ${number('crowdSize','Участников Толпы',1,maxCrowd,100)}
      <label class="field"><span>Название или пометка</span><input type="text" maxlength="100" data-fort-field="virtualTitle"></label>
      <div class="cpTotal" data-virtual-preview role="status"></div>
      <div class="cpFields" data-virtual-team>
        ${field('virtualLead','Ведущий Нетраннер','')}
        ${person('lead','')}
        ${field('helpers','Помощники',Array.from({length:maxHelpers+1},(_,i)=>option(i,i||'Без помощников')).join(''))}
        <div class="cpFields" data-virtual-helpers>${Array.from({length:maxHelpers},(_,i)=>
          '<div hidden><small>Помощник '+(i+1)+'</small>'+person('helper',i)+'</div>').join('')}</div>
        <small data-virtual-formula></small>
        <button type="button" class="small" data-fort="virtualRoll">Проверить создание</button>
        <div data-virtual-result role="status"></div>
      </div>
      <small>Проверка не меняет персонажа и крепость. В черновик можно добавить и незавершённый проект.</small>
      <div class="cpActions">
        <button type="button" data-fort="addVirtual" class="small">Добавить виртуальность</button>
        <button type="button" class="small" data-fort="virtualCancel" hidden>Отменить правку</button>
      </div>
    </div>`
}

export function heroCreator(h){
  if(!isCP(h)||h.role!=='netrunner')return null
  const d=calculateCP(h)
  return {int:d.current.int,rank:d.rank}
}

export function virtualEditor(h,root,f,slot,askDice){
  const box=root.querySelector('[data-virtual-editor]')
  const get=key=>box.querySelector('[data-virtual-'+key+']')
  const input=key=>box.querySelector('[data-fort-field="'+key+'"]')
  const cmd=key=>box.querySelector('[data-fort="'+key+'"]')
  const value=key=>input(key).value
  const read=(key,index)=>({int:input(key+'Int'+index).valueAsNumber,rank:input(key+'Rank'+index).valueAsNumber})
  const hero=heroCreator(h)
  input('virtualLead').innerHTML=(hero?option('hero','С листа · ИНТ '+hero.int+' + Интерфейс '+hero.rank):'')+
    option('manual','Ручной ввод Рефери')
  let editing=null
  function draft(){
    const type=Number(value('virtual')),quality=Number(value('quality'))+1
    const v={slot:editing===null?slot:f.virtuals[editing].slot,type,quality}
    const title=value('virtualTitle').trim()
    if(title||type>=6)v.title=title
    if(type===8){
      v.count=input('crowdSize').valueAsNumber
      if(!input('crowdSize').checkValidity()||!v.count)throw Error('Размер Толпы · от 1 до '+qty(maxCrowd)+'.')
    }
    return v
  }
  function next(){
    const v=draft()
    if(editing!==null)return f.virtuals.map((old,i)=>i===editing?v:old)
    if(f.virtuals.length>=28)throw Error('В проекте уже 28 виртуальностей. Измените одну из них.')
    return [...f.virtuals,v]
  }
  function plan(){
    const fromSheet=value('virtualLead')==='hero'
    if(!fromSheet&&!input('leadInt').checkValidity())throw Error('Укажите ИНТ от 1 до 10.')
    const lead=fromSheet?hero:read('lead','')
    const helpers=Array.from({length:Number(value('helpers'))},(_,i)=>read('helper',i))
    return creationPlan(draft(),lead,helpers)
  }
  function update(){
    const type=Number(value('virtual')),helpers=Number(value('helpers'))
    const auto=type===6||type===7
    get('team').hidden=auto
    input('crowdSize').parentElement.hidden=type!==8
    input('leadInt').closest('.cpPair').hidden=value('virtualLead')==='hero'
    get('helpers').hidden=!helpers
    Array.from(get('helpers').children).forEach((el,i)=>{el.hidden=i>=helpers})
    get('result').textContent=''
    get('formula').textContent=''
    cmd('virtualRoll').disabled=true
    cmd('addVirtual').disabled=true
    const preview=get('preview')
    try{
      const v=draft(),stats=virtualStats(v)
      const virtuals=next()
      const placement=fortressStats({...f,virtuals}).placements[editing??virtuals.length-1]
      const price=stats.price===null?'Цена не указана':qty(stats.price)+' eb'
      const check=auto?'Без броска':'Сложность '+stats.difficulty
      preview.innerHTML=`<strong>${mu(stats.mu)} · ${price}</strong>
        <div>${check} · ${time(stats.seconds)}</div>
        <small class="${placement.overflow?'cpAlert':''}">${usage(placement)}</small>`
      cmd('addVirtual').disabled=false
    }catch(error){preview.textContent=error.message;return}
    if(auto)return
    try{
      const p=plan()
      const duration=helpers&&p.seconds!==null?' · Время команды '+time(p.seconds):''
      get('formula').textContent='ИНТ + Интерфейс · '+p.base+' + 1к10 > '+p.difficulty+duration
      cmd('virtualRoll').disabled=false
    }catch(error){get('formula').textContent=error.message}
  }
  function edit(index){
    editing=index
    const v=editing===null?{slot,type:0,quality:1}:f.virtuals[index]
    input('virtual').value=v.type
    input('quality').value=v.quality-1
    input('virtualTitle').value=v.title??''
    input('crowdSize').value=v.count??100
    get('heading').textContent=(editing===null?'Новая запись':'Изменение записи '+(index+1))+' · модуль '+v.slot
    cmd('virtualCancel').hidden=editing===null
    cmd('addVirtual').textContent=editing===null?'Добавить виртуальность':'Применить изменения'
    update()
  }
  function roll(){
    const p=plan()
    if(p.difficulty===null)return
    askDice('Создание · выше '+p.difficulty,[{count:1,sides:10}],next=>{
      const face=next(10),result=checkCreation(p,face)
      get('result').textContent=(result.success?'Успех':'Неудача')+' · '+p.base+' + '+face+' = '+result.total+' · СЛ '+p.difficulty
    })
  }
  box.oninput=update
  edit(null)
  return {next,roll,edit:index=>{edit(index);box.scrollIntoView({block:'start'})}}
}
