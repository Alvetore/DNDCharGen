import {button,esc} from './views.js'
import {askRedCheck,checkFormula} from './red-check.js'
import {netBonus} from './red-net.js'
import {scripts,connectionProblem,connectTarget,targetProblem,targetAction} from './red-scripts.js'
const btn=(value,title,disabled=false)=>button('redScript',title,'','small',value,disabled?'disabled':'')
function targetCard(h,t,i,rank){
  const gate=4+2*t.ice
  const list=scripts.filter(s=>s.rank<=rank)
  const act=(action,title)=>btn(action+':'+i,title,!!targetProblem(h,i,action==='cast'?list[0].id:action))
  const tried=h.net.tried.some(name=>name.toLowerCase()===t.name.toLowerCase())
  return `<article class="redNetCard" data-script-target>
    <div class="redNetLine"><strong>${esc(t.name)}</strong><small>${t.direct?'Личный порт · ':''}${t.noticed?'Вас заметили':'Скрытно'}</small></div>
    ${t.left?act('gate','Взлом · осталось Заслонов '+t.left+' · СЛ '+gate):
      tried?'<small>В этом ходу Скрипт уже пробовали.</small>':
      `<div class="redNetLine"><label class="select"><select data-script-id aria-label="Скрипт для цели ${esc(t.name)}">
      ${list.map(s=>`<option value="${s.id}" ${s.id==='bait'&&t.noticed?'disabled':''}>${s.name} · СЛ ${s.dc}</option>`).join('')}
      </select></label>${act('cast','Запустить')}</div>`}
    <div class="row wrapRow">${act('leave','Отключиться')}${act('unsafe','Обрыв связи')}${!t.noticed?act('notice','Нас заметили'):''}</div>
    ${t.noticed?`<div class="redNetLine"><label class="field">ВОЛЯ + Концентрация + к10 цели
    <input type="number" aria-label="Итог вытеснения" data-script-evict min="-10" max="99"></label>${act('evict','Вытеснение')}</div>`:''}
  </article>`
}

export function scriptView(h,d,deck){
  const {targets,locked}=h.net
  return `<details class="redEra redScripts" data-red-panel="scripts" ${targets.length?'open':''}>
    <summary>Скрипты · до ${deck.targetRange} м · целей ${targets.length}</summary>
    <small>Нужен Нейропорт у цели и прямая видимость. Отмечайте Чёрный ЛЁД и эффекты на листе цели. Для повторного подключения используйте то же имя.</small>
    ${targets.map((t,i)=>targetCard(h,t,i,d.ranks.netrunner)).join('')}
    ${locked.length?`<p>Аварийный выход · ${locked.map(esc).join(', ')}</p><div class="row wrapRow">
      ${locked.map((name,i)=>btn('hour:'+i,'Прошёл час · '+name)).join('')}</div>`:''}
    <div class="redScriptForm">
      <label class="field">Цель с Нейропортом<input data-script-name maxlength="60" placeholder="Прозвище"></label>
      <label class="field">Интра-ЛЁД<select data-script-ice>${[0,1,2,3].map(n=>`<option>${n}</option>`).join('')}</select></label>
      <label class="field">Сумма ВОЛЯ + к10 цели<input data-script-will type="number" min="-10" max="99"></label>
    </div>
    <label class="redRepTick"><input type="checkbox" data-script-seen>Цель — Нетраннер или уже знает о подключении</label>
    ${h.kit.neuroport?`<label class="redRepTick"><input type="checkbox" data-script-direct>Личный порт до 2 м · цель согласна или обездвижена</label>`:''}
    <small>${d.ranks.netrunner<3?'Фаервол СЛ 6.':'Фаервол пройден автоматически.'} При прямом подключении Заслоны пропускаются, Чёрный ЛЁД остаётся. Бодрствующая цель замечает кабель.</small>
    <div class="row wrapRow">${btn('connect','Подключиться к цели')}</div>
  </details>`
}

const oppose=field=>field?.value!==''&&Number.isInteger(field?.valueAsNumber)&&field.checkValidity()?field.valueAsNumber:null
export function changeScript(h,d,target,{done,askDice,show}){
  const [action,index]=target.dataset.value.split(':'),i=Number(index)
  const root=target.closest('.redScripts'),card=target.closest('[data-script-target]')
  const rank=d.ranks.netrunner,net=h.net
  if(!rank||!root||!h.edge.enabled)return
  const report=(title,text,check,base=rank)=>{
    done()
    show(title,`${check?`<p>${checkFormula(base,d.penalty,check)} = <b>${check.total}</b></p>`:''}<p>${text}</p>`)
  }
  const test=(title,callback,base=rank)=>askRedCheck(askDice,{title,base,penalty:d.penalty},callback)
  if(action==='hour'){
    net.locked.splice(i,1)
    return done()
  }
  if(action==='connect'){
    const name=root.querySelector('[data-script-name]').value.trim(),ice=Number(root.querySelector('[data-script-ice]').value)
    const direct=!!root.querySelector('[data-script-direct]')?.checked,seen=root.querySelector('[data-script-seen]').checked||direct
    const will=oppose(root.querySelector('[data-script-will]'))
    const info={name,ice,direct},error=connectionProblem(h,info)
    if(error||!seen&&will===null)return show('Подключение','<p>'+esc(error||'Укажите итог ВОЛЯ + к10 цели.')+'</p>')
    const enter=firewall=>{
      if(firewall&&firewall.total<=6){
        connectTarget(h,info,firewall.total,false)
        return report('Фаервол · СЛ 6','Подключение не удалось. Цель не предупреждена.',firewall)
      }
      const finish=check=>{
        const hidden=!seen&&check.total>will
        const error=connectTarget(h,info,firewall?.total,hidden)
        if(error)return done(error)
        report('Нейропорт · '+name,(firewall?'Фаервол пройден ('+firewall.total+'). ':'')+
          (hidden?'Подключение незаметно.':'Подключение установлено. Цель знает о вас.'),check)
      }
      return seen?finish():test('Скрытность · против '+will,finish)
    }
    return rank<3?test('Фаервол · СЛ 6',enter):enter()
  }
  const id=action==='cast'?card.querySelector('[data-script-id]').value:action
  const error=targetProblem(h,i,id)
  if(error)return done(error)
  const t=net.targets[i]
  if(action==='evict'){
    const total=oppose(card.querySelector('[data-script-evict]'))
    if(total===null)return show('Вытеснение','<p>Введите итог проверки цели.</p>')
    return test('Вытеснение · против '+total,check=>{
      if(total>check.total)targetAction(h,i,'unsafe')
      report('Вытеснение',total>check.total?'Аварийный выход. Примените последствия Чёрного ЛЬДА. Цель недоступна на час.':'Связь сохранилась.',check)
    })
  }
  if(action!=='gate'&&action!=='cast')return done(targetAction(h,i,action))
  const script=scripts.find(s=>s.id===id),dc=script?.dc||4+2*t.ice,base=rank+(script?0:netBonus(net,'Бэкдор'))
  const title=(script?.name||'Взлом Заслона')+' · СЛ '+dc
  return test(title,check=>{
    const error=targetAction(h,i,id,check.total)
    if(error)return done(error)
    const success=check.total>dc
    const effect=success?script?.effect||'Заслон пройден. Осталось · '+t.left:'Проверка не удалась.'
    const roll=success&&script?.dice?button('redDeck','Бросить '+script.dice+'к6','dices','small','effect:'+script.dice):''
    report(title,effect+roll,check,base)
  },base)
}
