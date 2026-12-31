import {button,esc,icon,option} from './views.js'
import {calculateCP} from './cp2020.js'
import {discardProject} from './cp2020-market.js'
import {functions,parameters,icons,softwarePlan,softwareTeam,softwareCheck,saveProject} from './cp2020-software.js'

const number=n=>n.toLocaleString('ru-RU',{maximumFractionDigits:2})
const action=(key,label,cls='small',id='')=>`<button type="button" class="${cls}" data-soft="${key}" data-id="${id}">${label}</button>`
const field=(key,label,value,min,max)=>`<label class="field"><span>${label}</span>
  <input type="number" min="${min}" max="${max}" value="${value}" data-soft-field="${key}"></label>`
const title=(key,label,name)=>`<label class="field"><span>${label}</span>
  <input type="text" maxlength="80" data-soft-field="${key}" value="${esc(name)}"></label>`
const choices=(key,label,table,values)=>`<details><summary><span>${label} · <b data-soft-count="${key}"></b>
    <small data-soft-selected="${key}"></small></span>${icon('chevron-down')}</summary>
  <small>Числа справа прибавляются к Сложности.</small>
  ${Object.entries(table).map(([k,[name,cost]])=>`<label class="euCheck">
    <input type="checkbox" data-soft-field="${key}" value="${k}" ${values.includes(k)?'checked':''}>
    <span>${name}</span><b>+${cost}</b></label>`).join('')}</details>`

function totals(d,p){
  const values=[...d.functions.map(k=>functions[k][1]),...d.params.map(k=>parameters[k][1]),d.icon,d.power]
  const formula=values.join(' + ')+(d.adjust<0?' − '+Math.abs(d.adjust):d.adjust?' + '+d.adjust:'')
  const parts=d.parts.length?`<div>${p.base} + (${d.parts.map(x=>x.complexity).join(' + ')}) / 2 = ${number(p.complexity)}</div>
    <div>Сила ${d.power} − ${d.parts.length} = ${p.power} · скорость деки −${d.parts.length}</div>`:''
  const price=p.rate?`Оценка · ${number(p.complexity)} × 10 × ${p.rate} = ${number(p.price)} eb`:'Цену определяет Рефери'
  return `<div class="cpTotal"><strong>Сложность ${number(p.complexity)} · ${p.mu} MU · Сила ${p.power}</strong>
    <div>${formula} = ${p.base}</div>${parts}
    <div>${number(p.hours)} ч работы · ${price}</div></div>`
}

function description({design:d,ready},p){
  return `<strong>${esc(d.name)}</strong> · ${ready?'Готова':'Черновик'}
    <div>${p.kind}${p.traits?' · '+p.traits:''} · ${icons[d.icon]}</div>
    ${d.note?'<div>'+esc(d.note)+'</div>':''}
    ${d.parts.length?'<div>Подпрограммы · '+d.parts.map(x=>esc(x.name)+' ('+x.complexity+')').join(', ')+'</div>':''}
    ${totals(d,p)}`
}
export function softwareSummary(h){
  if(!h.software?.length)return ''
  return '<h4>Свои программы</h4>'+h.software.map(row=>`<div class="cpSoftware">${description(row,softwarePlan(row.design))}</div>`).join('')
}

export function softwareDialog(h,{modal,show,askDice,render,toast}){
  let before
  const get=key=>modal.querySelector('[data-soft="'+key+'"]')
  const input=key=>modal.querySelector('[data-soft-field="'+key+'"]')
  function open(heading,body){
    show(heading,`<div class="cpSoftware cpShot cpFields">${body}</div>`)
    return modal.querySelector('.cpSoftware')
  }
  function commit(changes,message){
    before={software:h.software,inventory:h.inventory}
    Object.assign(h,changes)
    render()
    list(message)
  }
  function list(message=''){
    const root=open('Создание программ',`<div class="between wrapRow">
      ${button('cpDeck','Кибердека','binary','small plain')}
      ${button('read','Правила','book-open','small plain','cp2020/rule/software')}</div>
      ${message?`<div class="cpFortRow" role="status"><span>${message}</span>${action('undo','Отменить')}</div>`:''}
      ${action('new','Новая программа','primary')}
      <small>Готовые программы доступны в кибердеке. При активной деке в проверках участвуют только загруженные программы.</small>
      ${h.software.map(({id,design,ready})=>{
        const p=softwarePlan(design)
        return `<div class="cpFortRow"><span><strong>${esc(design.name)}</strong><br>
          ${ready?'Готова':'Черновик'} · ${p.mu} MU · Сила ${p.power}</span>
          ${action('open',ready?'Открыть':'Изменить','small',id)}
          ${action('copy','Копировать','small plain',id)}
          ${action('delete','Удалить','small danger',id)}</div>`
      }).join('')}
      ${button('close','Закрыть','','plain')}`)
    root.onclick=e=>{
      const btn=e.target.closest('[data-soft]')
      if(!btn)return
      const {soft,id}=btn.dataset
      if(soft==='undo'){
        Object.assign(h,before)
        before=null
        render()
        return list()
      }
      if(soft==='new')return editor({name:'',functions:['utility'],params:[],icon:0,power:3,adjust:0,note:'',parts:[]})
      const row=h.software.find(r=>r.id===id)
      if(soft==='delete'){
        open('Удалить проект?',`<strong>${esc(row.design.name)}</strong>
          ${row.ready?'Программа будет выгружена из всех дек и Демонов в них. В журнале и крепости сохранятся копии.':''}
          <div class="modalFoot row">${action('confirm','Удалить','danger')}${action('back','Назад')}</div>`)
        get('back').onclick=()=>list()
        get('confirm').onclick=()=>commit(discardProject(h,id),'Проект удалён')
      }else if(soft==='copy')copy(row.design)
      else if(row.ready)details(row)
      else editor(row.design,id)
    }
  }
  function copy(d){
    editor({...d,name:('Копия · '+d.name).slice(0,80)})
  }
  function details(row){
    const rebuild=row.design.params.includes('rebuild')
    open('Готовая программа',`${description(row,softwarePlan(row.design))}
      ${rebuild?action('rebuild','Авто-пересборка · 1к6')+'<div role="status" data-soft="rebuilt"></div>':''}
      <div class="modalFoot row">${button('cpDeck','Кибердека','binary','primary')}
        ${action('copy','Копировать')}${action('back','К списку')}</div>`)
    get('copy').onclick=()=>copy(row.design)
    get('back').onclick=()=>list()
    if(rebuild)get('rebuild').onclick=()=>askDice('Авто-пересборка',[{count:1,sides:6}],roll=>{
      const face=roll(6)
      get('rebuilt').textContent='1к6 ('+face+') · '+(face>=5?'Программа восстановлена':'Программа не восстановилась')
    })
  }
  function editor(d,id=''){
    const hero=calculateCP(h),intelligence=hero.current.int,rank=hero.ranks.programming||0
    const sources=h.software.filter(r=>r.id!==id&&!r.design.functions.includes('compiler'))
    const form=open(id?'Проект программы':'Новая программа',`
      ${title('name','Название',d.name)}
      <label class="field"><span>Действие в игре</span><textarea rows="2" data-soft-field="note" maxlength="1000">${esc(d.note)}</textarea></label>
      ${choices('functions','Функции',functions,d.functions)}
      ${choices('params','Параметры',parameters,d.params)}
      <label class="field"><span>Ярлык</span><select data-soft-field="icon">
        ${icons.map((name,i)=>option(i,name+' · +'+i,d.icon)).join('')}</select></label>
      <div class="cpPair">${field('power','Сила',d.power,1,10)}${field('adjust','Поправка Рефери',d.adjust,-99,99)}</div>
      <section class="cpFields" data-soft="compiler">
        <b>Подпрограммы Демона</b>
        <small>В проект попадут копии названий и Сложностей. Каждая подпрограмма снижает Силу и скорость на 1.</small>
        <div class="cpFields" data-soft="parts"></div>
        ${sources.length?`<label class="field"><span>Взять за основу</span><select data-soft-field="source">
          ${option('','Ввести вручную')}${sources.map(r=>option(r.id,r.design.name+' · '+softwarePlan(r.design).complexity)).join('')}
        </select></label>`:''}
        ${action('add','Добавить подпрограмму')}
      </section>
      <div data-soft="preview" role="status"></div>
      <div class="between wrapRow"><span>ИНТ ${intelligence} · Программирование ${rank}</span>${action('help','Добавить помощника')}</div>
      <div class="cpFields" data-soft="team"></div>
      <div data-soft="target" role="status"></div>
      <div class="modalFoot row">${action('roll','Проверить','primary')}${action('save','Сохранить проект')}
        ${action('back','К списку','plain')}</div>
      <div data-soft="result" role="status"></div>
      ${action('finish','Завершить','primary')}
      ${action('approve','Готова с согласия Рефери','plain small')}`)
    const parts=get('parts'),team=get('team'),result=get('result'),preview=get('preview'),target=get('target')
    const selected=key=>[...form.querySelectorAll('[data-soft-field="'+key+'"]:checked')].map(el=>el.value)
    const values=el=>[...el.querySelectorAll('input')].map(i=>i.type==='number'?i.valueAsNumber:i.value.trim())
    function design(){
      return {name:input('name').value.trim(),note:input('note').value,functions:selected('functions'),params:selected('params'),
        icon:Number(input('icon').value),power:input('power').valueAsNumber,adjust:input('adjust').valueAsNumber,
        parts:Array.from(parts.children,el=>{
          const [name,complexity]=values(el)
          return {name,complexity}
        })}
    }
    function addPart(name='',complexity=10){
      parts.insertAdjacentHTML('beforeend',`<div class="cpSoftRow">
        ${title('part','Подпрограмма',name)}${field('complexity','Сложность',complexity,10,999)}
        ${action('remove','Убрать','small plain')}</div>`)
    }
    for(const part of d.parts)addPart(part.name,part.complexity)
    get('add').onclick=()=>{
      const source=sources.find(r=>r.id===input('source')?.value)?.design
      if(source)addPart(source.name,softwarePlan(source).complexity)
      else addPart()
      update()
    }
    get('help').onclick=()=>{
      team.insertAdjacentHTML('beforeend',`<div class="cpSoftRow">
        ${field('int','ИНТ',7,1,10)}${field('rank','Программирование',0,0,10)}
        ${action('remove','Убрать','small plain')}</div>`)
      update()
    }
    form.onclick=e=>{
      const remove=e.target.closest('[data-soft="remove"]')
      if(!remove)return
      remove.parentElement.remove()
      update()
    }
    function update(){
      result.replaceChildren()
      target.replaceChildren()
      get('finish').hidden=true
      get('roll').disabled=get('save').disabled=get('approve').disabled=true
      const draft=design()
      for(const [key,table] of [['functions',functions],['params',parameters]]){
        form.querySelector('[data-soft-count="'+key+'"]').textContent=draft[key].length
        form.querySelector('[data-soft-selected="'+key+'"]').textContent=draft[key].map(k=>table[k][0]).join(', ')
      }
      get('compiler').hidden=!draft.functions.includes('compiler')&&!draft.parts.length
      get('add').disabled=draft.parts.length>=9||!draft.functions.includes('compiler')
      get('help').disabled=team.children.length>=49
      let plan
      try{
        plan=softwarePlan(draft)
        preview.innerHTML=totals(draft,plan)
        get('save').disabled=get('approve').disabled=false
      }catch(error){preview.textContent=error.message;return}
      const members=Array.from(team.children,el=>{
        const [int,rank]=values(el)
        return {int,rank}
      })
      let group
      try{group=softwareTeam(plan,intelligence,rank,members)}
      catch(error){target.textContent=error.message;return}
      const goal=group.needed>10?'нужны помощники':'нужно '+Math.max(1,group.needed)+' или больше'
      target.textContent='1к10 + '+group.base+' ≥ '+number(plan.complexity)+' · '+goal+
        (members.length?' · по '+number(group.hours)+' ч на каждого':'')
      get('roll').disabled=group.needed>10
      get('roll').onclick=()=>askDice('Создание программы',[{count:1,sides:10}],roll=>{
        const face=roll(10),{total,success}=softwareCheck(plan,group,face)
        result.innerHTML=`<div class="cpTotal"><strong>${success?'Успех':'Неудача'}</strong>
          · ${face} + ${group.base} = ${total} против ${number(plan.complexity)}</div>`
        const finish=get('finish')
        finish.hidden=!success
        const focus=success?finish:result
        focus.scrollIntoView({block:'nearest'})
      })
    }
    function save(ready){
      let software
      try{software=saveProject(h,id,design(),ready)}catch(error){return toast(error.message)}
      commit({software},ready?'Программа готова':'Проект сохранён')
    }
    get('save').onclick=()=>save(false)
    get('finish').onclick=get('approve').onclick=()=>save(true)
    get('back').onclick=()=>list()
    form.oninput=update
    update()
  }
  list()
}
