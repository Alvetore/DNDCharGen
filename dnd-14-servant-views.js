import {button,esc,info} from './views.js'
import {timeLeft14} from './dnd-14-effects.js'
import {animate14,createUndead14,servants14,servantRange14,servantSpell14,servantLimits14,selectedServants14,
  servantName14 as name,setServantHp14} from './dnd-14-servants.js'
import {servantCombat14,closeServantCombat14,servantWeapons14 as weapon} from './dnd-14-servant-actions.js'

const title='Созданная нежить'
const go=(key,label)=>button('servant14',label,'','small',key)
const max=t=>servants14.get(t.type).hp+t.bonusHp
const left=n=>[n>=600&&Math.floor(n/600)+' ч',n%600>=10&&Math.floor(n%600/10)+' мин',n%10&&timeLeft14(n%10)].filter(Boolean).join(' ')
const status=t=>t.hp?t.hp+'/'+max(t)+' ХП · '+(t.left?left(t.left):'контроль утрачен'):'уничтожен'
const pick=(t,field)=>'<label class="attune row"><input type="checkbox" name="'+field+'" value="'+t.id+'"><span>'+esc(name(t))+' · '+status(t)+'</span></label>'
const selected=(scope,field)=>Array.from(scope.querySelectorAll('[name='+field+']:checked'),el=>Number(el.value))

export function servantMenu14(h,d,id,methods){
  if(id!==animate14&&id!==createUndead14)return ''
  const animate=id===animate14
  const levels=[...new Set(methods.map(m=>m.level))]
  const groups=servantLimits14(d,id,Math.max(...levels))
  const active=h.servants.filter(t=>t.left&&servantSpell14(t)===id)
  const limits=levels.map(level=>{
    const options=servantLimits14(d,id,level)
    const limit=animate?'создать до '+options[0].create+' или продлить до '+options[0].renew:
      options.map(g=>g.create+' × '+g.types.map(k=>servants14.get(k).name).join(' / ')).join(' или ')
    return info(level+' круг',limit)
  }).join('')
  const fields=groups.flatMap(g=>g.types.map(kind=>'<label class="field">'+servants14.get(kind).name+
    '<input type="number" inputmode="numeric" data-servant="'+kind+'" min="0" max="'+g.create+'" value="0"></label>')).join('')
  return `<div class="stack featMenu14 servants14" data-servant-cast>
    <h4>Создать слуг · контроль на 24 ч</h4>
    <small>Для каждого нужны отдельные останки Маленького или Среднего гуманоида. ${animate?
      'Из костей получится скелет, из трупа — зомби. Их можно сочетать.':
      'За каждый труп нужен чёрный оникс ценой от 150 зм. Выберите один вариант для своего круга.'}</small>
    ${groups[0].hp?info('Неживые слуги','+'+groups[0].hp+' к максимуму хитов · +'+groups[0].damage+' к урону оружием'):''}
    <div class="servantCounts14">${fields}</div>
    ${active.length?'<details><summary>Вместо создания продлить контроль · '+active.length+'</summary><div class="stack"><small>Оставьте число новых слуг равным нулю. Отметьте тех, кто в пределах дистанции. Новый срок составит 24 ч, хиты не изменятся.</small>'+active.map(t=>pick(t,'renew14')).join('')+'</div></details>':''}
    ${animate?'':'<label class="attune row"><input type="checkbox" name="night14">Сейчас ночь</label>'}
    <details><summary>Сколько целей доступно</summary>${limits}</details>
    <small>Применяйте после минуты сотворения. Время, материалы и дистанцию проверяйте за столом.</small>
    <label class="attune row"><input type="checkbox" name="manualServants14">Вести слуг вручную вне листа</label>
  </div>`
}
export function servantInput14(modal){
  const box=modal.querySelector('[data-servant-cast]')
  if(!box)return
  const counts=Object.fromEntries(Array.from(box.querySelectorAll('[data-servant]'),el=>[el.dataset.servant,el.valueAsNumber]))
  return {counts,renew:selected(box,'renew14'),night:!!box.querySelector('[name=night14]')?.checked,
    manual:box.querySelector('[name=manualServants14]').checked}
}

export function servantControls14(h,d,paper){
  if(!d.classic||!h.servants.length)return ''
  const active=h.servants.filter(t=>t.left)
  const first=active.reduce((a,t)=>a&&a.left<=t.left?a:t,null)
  return '<section class="stack servants14"><h3>'+title+'</h3>'+
    info('Под контролем',active.length+' / '+h.servants.length)+
    (paper?h.servants.map(t=>info(name(t),[status(t),'КЗ '+servants14.get(t.type).ac,weapon(t),t.order].filter(Boolean).join(' · '))).join(''):
      (first?info('Ближайшее окончание',name(first)+' · '+left(first.left)):'')+go('list','Слуги и приказы'))+'</section>'
}

function roster(h,d){
  const groups=[animate14,createUndead14].map(id=>{
    const group=h.servants.filter(t=>servantSpell14(t)===id)
    if(!group.length)return ''
    const live=group.filter(t=>t.left)
    const source=d.magic.sources.find(s=>s.spells.some(r=>r.spell.id===id))
    const range=servantRange14(id)
    return `<h4>${id===animate14?'Восставший труп':'Сотворение нежити'} · ${live.length} / ${group.length}</h4>
      ${live.length&&d.canAct?`<details><summary>Общий приказ · до ${range} футов</summary>
        <form class="stack">
          <small>Отметьте слуг в пределах ${range} футов. Приказ требует бонусного действия и действует до выполнения задачи или потери контроля.</small>
          ${live.map(t=>pick(t,'member14')).join('')}
          <label class="field">Приказ<input name="order14" maxlength="160" placeholder="Охранять ворота"></label>
          <div role="alert"></div>${go('order:'+id,'Отдать приказ')}
        </form></details>`:''}
      ${group.map(t=>`<details><summary>${esc(name(t))} · ${status(t)}${t.order?'<small>'+esc(t.order)+'</small>':''}</summary>
        <form class="stack">
          ${info('КЗ '+servants14.get(t.type).ac,weapon(t))}
          ${t.damage?info('Уже учтено','+'+t.bonusHp+' к хитам · +'+t.damage+' к урону оружием'):''}
          ${t.hp&&t.left?go('combat:'+t.id,'Действия слуги и входящий урон'):''}
          ${t.hp?`<label class="field">Имя<input name="alias14" maxlength="50" value="${esc(t.name)}"></label>
          <label class="field">Текущие хиты · до ${max(t)}<input type="number" name="hp14" inputmode="numeric" min="0" max="${max(t)}" value="${t.hp}"></label>
          <small>При 0 хитов слуга будет отмечен как уничтоженный.${t.type==='zombie'&&t.left?' Для проверки Стойкости нежити внесите урон через действия слуги.':''}</small>
          ${t.order?'<label class="attune row"><input type="checkbox" name="complete14">Приказ выполнен</label>':''}
          ${go('save:'+t.id,'Сохранить')}`:''}
          <label class="attune row"><input type="checkbox" name="forget14">Подтверждаю удаление из списка</label>
          <div role="alert"></div>${go('remove:'+t.id,'Убрать слугу')}
        </form></details>`).join('')}
      ${source&&live.length?button('cast14','Продлить контроль заклинанием','sparkles','small',source.id+'|'+id):''}`
  })
  return '<div class="stack featMenu14 servants14">'+groups.join('')+'</div>'
}

export function servantAction14(h,d,key,target,tools){
  if(h.system!=='dnd5e14'||!d.classic||!h.servants.length||!target||target.disabled||target.isConnected===false||typeof key!=='string')return
  if(key.startsWith('combat:'))return servantCombat14(h,key,target,tools)
  closeServantCombat14(h)
  const {show,done}=tools
  if(key==='list')return show(title,roster(h,d))
  const [action,value]=key.split(':'),form=target.form
  if(!form)return
  const fields=form.elements
  const fail=message=>{form.querySelector('[role=alert]').textContent=message}
  if(action==='order'){
    const group=selectedServants14(h,value,selected(form,'member14'))
    const order=fields.order14.value.trim()
    if(!d.canAct||!group)return fail('Выберите слуг под вашим контролем в пределах дистанции.')
    if(!order||order.length>160)return fail('Запишите приказ длиной до 160 символов.')
    for(const t of group)t.order=order
    return done('Приказ получили · '+group.length)
  }
  const t=h.servants.find(row=>row.id===Number(value))
  if(!t)return
  if(action==='remove'){
    if(!fields.forget14.checked)return fail('Подтвердите удаление слуги.')
    h.servants=h.servants.filter(row=>row!==t)
    return done('Слуга убран из списка')
  }
  if(action==='save'&&t.hp){
    const hp=fields.hp14.valueAsNumber,alias=fields.alias14.value.trim()
    if(!Number.isInteger(hp)||hp<0||hp>max(t))return fail('Укажите хиты от 0 до '+max(t)+'.')
    if(alias.length>50)return fail('Сократите имя до 50 символов.')
    t.name=alias
    setServantHp14(t,hp)
    if(fields.complete14?.checked)t.order=''
    done('Сведения о слуге сохранены')
  }
}
