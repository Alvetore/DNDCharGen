import {button,esc,info,link,formSelect} from './views.js'
import {replicaLabel,replicaPlans} from './dnd-replicas.js'

const act=(value,label,disabled=false)=>button('replica',label,'','small',value,disabled?'disabled':'')
const check=(name,label,value='yes')=>`<label class="row"><input type="checkbox" name="${name}" value="${value}">${esc(label)}</label>`
const form=(copy,body)=>`<form class="stack"><input type="hidden" name="copy" value="${copy}">${body}</form>`
const feature=id=>link('class/artificer#feature.'+id)

export function planTables(){
  return '<h3>Схемы по уровню Артефактора</h3>'+[2,6,10,14].map(min=>{
    const options=replicaPlans.filter(p=>p.min===min)
    return `<details class="expanded"><summary>С ${min}-го уровня · ${options.length}</summary>
      ${options.map(x=>'<div>'+link(x.key)+(x.attune?' · настройка':'')+'</div>').join('')}</details>`
  }).join('')
}
function storage(h,d){
  const p=d.replicas.storage
  if(!p)return ''
  const pool=d.resources.find(x=>x.action==='storing')
  const current=p.spell?info(p.name,p.spell.name+' · '+pool.left+'/'+pool.max)+link('spells/'+p.spell.id):''
  const choose=h.replicas.canStore?`<form class="stack">
    <label class="field">Оружие или фокусировка<input name="name" maxlength="80" placeholder="Например, кинжал" value="${esc(p.name)}"></label>
    ${formSelect('spell','Заклинание',p.spell?.id,p.options.map(s=>[s.id,s.level+' ур. · '+s.name]))}
    ${act('store',p.spell?'Заменить заклинание и пополнить запас':'Сохранить заклинание')}</form>`:''
  return feature('spell-storing-item')+current+choose+'<small>Выберите предмет после долгого отдыха. Отмечайте применения в ресурсах. Концентрацию поддерживает держатель.</small>'
}

export function replicaPanel(d,paper=false){
  const p=d.replicas
  if(!p)return ''
  const title='Схемы '+p.known.length+'/'+p.slots.length+' · Реплики '+p.items.length+'/'+p.limit
  if(paper)return info(title,p.known.map(x=>x.name).join(', ')||'—')+(p.storage?.spell?info(p.storage.name,p.storage.spell.name):'')
  return `<div class="between wrapRow">${feature('replicate-magic-item')}${button('replicaMenu',title,'hammer','small')}</div>`
}

export function replicaMenu(h,d,message=''){
  const p=d.replicas,r=h.replicas
  const fields=p.slots.map(({plan,index})=>{
    const options=p.options.filter(x=>(index!==8||x.armor)&&(plan===x||!r.plans.includes(x.key)))
    const label=index===8?'Бронник · доспех':'Схема '+(index+1)
    const rows=[['','Выберите схему'],...options.map(x=>[x.key,x.min+' ур. · '+x.name])]
    return `<div>${formSelect('plan'+index,label,plan?.key||'',rows)}${plan?link(plan.key,plan.name):''}</div>`
  }).join('')
  const can=p.known.filter(x=>p.canMake(x.key))
  const make=can.length?`<form class="stack">${formSelect('key','Новая реплика','',can.map(x=>[x.key,x.name]))}
    ${check('tools','В руках Инструменты ремонтника')}${can.some(x=>x.attune)?check('attune','Сразу настроиться, если требуется'):''}
    ${act('make','Создать реплику')}</form>`:''
  const places=p.ready?'Создано за отдых · '+p.used+'/'+p.limit:'Создание доступно после долгого отдыха.'
  const pools=d.magic.slotPools.filter(s=>s.left).map(s=>[s.key,s.name+' · осталось '+s.left])
  const items=p.items.map(item=>{
    const plan=p.known.find(x=>x.key===item.key)
    const alternatives=p.known.filter(x=>x!==plan&&p.fits(p.items.map(m=>m===item?x.key:m.key)))
    const charges=plan.charges?`<div class="row wrapRow">${act('less','−1 заряд',!item.charges)}<strong>${item.charges}/${plan.charges}</strong>${act('more','+1 заряд',item.charges===plan.charges)}</div>`:''
    const refill=p.level>=6&&item.charges<plan.charges&&pools.length?
      form(item.copy,formSelect('slot','Зарядка за ячейку','',pools)+act('refill','Зарядить')):''
    const convert=p.level>=6&&!r.converted&&alternatives.length?
      form(item.copy,formSelect('key','Другая схема','',alternatives.map(x=>[x.key,x.name]))+act('convert','Преобразовать')):''
    const drain=p.level>=6&&!r.slot&&plan.slot?act('drain','В ячейку '+plan.slot+'-го уровня'):''
    return `<div class="magicItem">${link(item.key,replicaLabel(item))}
      ${form(item.copy,charges+'<div class="row wrapRow">'+drain+act('remove','Убрать реплику')+'</div>')}${refill}${convert}</div>`
  }).join('')
  const save=p.level===20&&h.damage===d.hp&&!h.massiveDamage&&h.deathFails<3&&h.exhaustion<6?
    p.items.filter(m=>p.known.some(x=>x.key===m.key&&x.slot===2)).map(m=>check('copies',replicaLabel(m),m.copy)).join(''):''
  return `<div class="stack" data-replicas>
    ${message?`<p role="status">${esc(message)}</p>`:''}
    ${save?`<form class="stack"><strong>Обман смерти · по 20 хитов за реплику</strong>${save}${act('save','Развоплотить и спастись')}</form>`:''}
    <div class="between wrapRow">${feature('replicate-magic-item')}${p.suggest?act('suggest','Взять рекомендованные'):''}</div>
    <p class="muted">При получении уровня Артефактора можно заменить одну схему. Все её реплики исчезнут.</p>
    <div class="fields two">${fields}</div>
    ${p.warning?'<p class="warning">'+esc(p.warning)+'</p>':''}
    <strong>${places}</strong>
    ${p.extra?info('Бронник','Дополнительная схема и дополнительная реплика только для доспеха.'):''}
    ${make}
    ${storage(h,d)}
    <h3>Реплики · ${p.items.length}/${p.limit}</h3>
    ${p.level>=6?feature('magic-item-tinker')+info('До долгого отдыха',[r.slot?'Вытягивание использовано · ячейка '+r.slot+'-го уровня':'Вытягивание доступно',r.converted?'преобразование использовано':'преобразование доступно'].join(' · ')):''}
    ${items}
    <small>Надеть предмет и выбрать атаку можно в снаряжении. Реплики оружия и волшебных палочек подходят как фокусировка. После смерти создателя реплики исчезнут через 1к4 дней.</small>
  </div>`
}
