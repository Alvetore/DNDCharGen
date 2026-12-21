import {roles,stats,createFromTemplate} from './red.js'
import {setEra} from './red-edgerunner.js'
import {templateSkills,templateStats} from './red-template-skills.js'
import {templateChoices,templateKit} from './red-template-gear.js'
import {methods,templateBudget,templateFocus} from './red-templates.js'
import {items} from './red-market.js'
import {nameOf} from './red-gear-views.js'
import {programs} from './red-net-data.js'
import {button,icon,esc} from './views.js'
import {pointControl,syncPointButtons} from './red-views.js'

const select=(key,label,options,selected)=>`<label class="field"><span>${label}</span>
  <span class="select"><select data-red-template="${key}">${Object.entries(options).map(([id,name])=>
    `<option value="${id}" ${id===selected?'selected':''}>${esc(name)}</option>`).join('')}</select>${icon('chevron-down',16)}</span></label>`

function skillRows(role,edge){
  return templateSkills(role).map(({name,stat,level,cost,min,max},index)=>{
    const title=esc(name)+(cost===2?' ×2':''),id='redTemplateSkill-'+index
    return `<div>
      ${edge?`<label for="${id}">${title}</label>`:`<span>${title}</span>`}<small>${stat}</small>
      ${edge?pointControl(name,level,min,max,`data-template-skill="${esc(name)}" id="${id}"`):`<b>${level}</b>`}
    </div>`
  }).join('')
}
function inventory(role,choices,starter){
  const {kit,programs:ids}=templateKit(role,choices)
  if(starter){
    delete kit.link
    kit.neuroport=1
  }
  const list=Object.entries(kit).map(([key,n])=>{
    const item=items.get(key),quantity=n*(item.pack||1)
    return esc(nameOf(item))+(quantity>1?' ×'+quantity:'')
  })
  return `<ul>${[...list,...ids.map(id=>'Программа · '+programs.get(id).name)].map(s=>`<li>${s}</li>`).join('')}</ul>`
}

// Черновик живёт только в диалоге. Ни отмена броска, ни смена роли
// не меняют открытого героя. Сохраняем один раз после проверки всех полей.
export function openTemplate(role,show,askDice,create,edgeEra=false){
  show('Герой по шаблону',`<div class="redTemplate">
    <div class="redTemplateGrid">
      ${select('method','Метод создания',methods,'street')}
      ${select('role','Роль · ранг 4',Object.fromEntries(Object.entries(roles).map(([key,[title]])=>[key,title])),role)}
    </div>
    <label class="redRepTick"><input type="checkbox" data-red-template="starter" ${edgeEra?'checked':''}>Бегущие по Грани · 2070-е с бесплатным Нейропортом вместо Нейролинка</label>
    <label class="field"><span>Прозвище</span><input data-red-template="name" maxlength="100" placeholder="Без имени"></label>
    <div data-template-body></div>
    <p role="alert" class="redAlert"></p>
    <small>Герой сохранится отдельной записью. После создания выберите культурные корни и заполните становление.</small>
    ${button('redTemplateSave','Создать героя','plus','primary wide')}
  </div>`)
  const root=document.querySelector('#modal .redTemplate')
  const field=key=>root.querySelector('[data-red-template="'+key+'"]')
  const body=root.querySelector('[data-template-body]'),error=root.querySelector('[role=alert]')
  const save=root.querySelector('[data-action=redTemplateSave]')
  let rolls=[],method='street'
  const choices=()=>Object.fromEntries(templateChoices(role).map(({id})=>[id,Number(field(id).value)]))
  const levels=()=>Object.fromEntries([...root.querySelectorAll('[data-template-skill]')].map(el=>[el.dataset.templateSkill,el.valueAsNumber]))
  function updateBudget(){
    if(method==='street')return
    const {spent,error:problem}=templateBudget(role,levels())
    const counter=root.querySelector('[data-template-budget]')
    counter.textContent=(spent===undefined?'':spent+' / 86')+(problem?(spent===undefined?'':' · ')+problem:'')
    counter.classList.toggle('redAlert',!!problem)
    save.disabled=!!problem||!rolls.length
  }
  function displayStats(){
    const values=rolls.length?templateStats(role,rolls):{}
    root.querySelector('[data-template-results]').innerHTML=Object.entries(stats).map(([key,title])=>
      `<div title="${title}"><small>${key}</small><b>${values[key]??'–'}</b></div>`).join('')
    root.querySelector('[data-template-rolls]').textContent=rolls.length?'к10 · '+rolls.join(' / '):'Сначала бросьте кости или введите свои результаты.'
    save.disabled=!rolls.length
    updateBudget()
  }
  function render(){
    const edge=method==='edge',count=edge?10:1,focus=templateFocus(role)
    error.textContent=''
    body.innerHTML=`<div class="redTemplateHead">
      <b>Характеристики</b>${button('redTemplateRoll','Бросить '+count+'к10','dices','small')}
    </div>
    <small>${edge?'По к10 на каждую ХАР слева направо. Уровни навыков можно менять.':'Один к10 на весь ряд ХАР. Уровни навыков заданы ролью.'}</small>
    <div data-template-results aria-live="polite"></div><small data-template-rolls></small>
    <h3>Стартовый комплект + 500 eb</h3>
    <div class="redTemplateGrid">${templateChoices(role).map(({id,label,options})=>select(id,label,options)).join('')}</div>
    ${role==='medtech'?'<small>По таблице на стр. 117 потеря ЧЕЛ равна 12. К 9 за импланты добавлено ещё 3 в поле прочих потерь.</small>':''}
    ${role==='fixer'||role==='nomad'?'<small>100 патронов подходят к первому пистолету.</small>':''}
    <details><summary>Весь комплект ${icon('chevron-down',16)}</summary><div data-template-kit></div></details>
    ${focus?`<label class="field"><span>${focus} · специализация</span>
      <input maxlength="60" data-red-template="focus" placeholder="${role==='rockerboy'?'Например, гитара':'Например, биология'}"></label>`:''}
    <details ${edge?'open':''}><summary>20 навыков · ${edge?'распределение':'86 очков'} ${icon('chevron-down',16)}</summary>
      <small>Язык культурных корней получает ещё 4 уровня бесплатно.</small>
      ${edge?`<small>Предложены уровни «Уличной крысы». Распределите 86 очков, по 2–6 уровней на навык. ×2 стоит вдвое дороже.</small>
        <div class="redTemplateHead"><b data-template-budget aria-live="polite"></b>${button('redTemplateReset','Вернуть уровни','rotate-ccw','small')}</div>`:''}
      <div class="redTemplateSkills">${skillRows(role,edge)}</div>
    </details>`
    root.querySelector('[data-template-kit]').innerHTML=inventory(role,choices(),field('starter').checked)
    root.querySelector('[data-action=redTemplateRoll]').onclick=()=>{
      askDice(edge?'ХАР · '+Object.keys(stats).join(' / '):'ХАР · '+roles[role][0],[{count,sides:10}],next=>{
        rolls=Array.from({length:count},()=>next(10))
        displayStats()
      })
    }
    if(edge)root.querySelector('[data-action=redTemplateReset]').onclick=()=>{
      root.querySelector('.redTemplateSkills').innerHTML=skillRows(role,true)
      updateBudget()
    }
    displayStats()
  }
  root.onchange=({target})=>{
    if(target===field('method')||target===field('role')){
      const keepRole=role===field('role').value
      const focus=field('focus')?.value
      const previous=keepRole?choices():{}
      role=field('role').value
      method=field('method').value
      rolls=[]
      render()
      if(keepRole){
        if(focus)field('focus').value=focus
        for(const [id,index] of Object.entries(previous))field(id).value=String(index)
      }
    }
    if(target.tagName==='SELECT'||target===field('starter'))root.querySelector('[data-template-kit]').innerHTML=inventory(role,choices(),field('starter').checked)
  }
  root.oninput=({target})=>{
    if(target.hasAttribute('data-template-skill')){
      syncPointButtons(target)
      updateBudget()
    }
    error.textContent=''
  }
  save.onclick=()=>{
    let hero
    try{
      hero=createFromTemplate({name:field('name').value.trim(),method,role,rolls,choices:choices(),skills:levels(),focus:field('focus')?.value.trim()})
    }catch(e){error.textContent=e.message;return}
    if(field('starter').checked){
      const problem=setEra(hero,'starter')
      if(problem){error.textContent=problem;return}
    }
    create(hero)
  }
  render()
}
