import {animals,familiar} from './pf2-companion-data.js'
import {kinds,partnerInfo,partnerActions,partnerCost,partnerAllowed,innovation,stages} from './pf2-companions.js'
import {skills,short,attributes} from './pf2-data.js'
import {esc,button,ib,link,select} from './views.js'
import {sign} from './rules.js'
import {pfGuide} from './pf2-base.js'

const byName=([,a],[,b])=>a.localeCompare(b,'ru')
const beasts=Object.entries(animals).map(([id,[name]])=>[id,name]).sort(byName)
const abilities=Object.entries(familiar).sort(byName)
const indexed=list=>list.map((name,i)=>[i,name])
const disabled=condition=>condition?'disabled':''
const rules=(ref,title)=>link('pf/'+ref,title)
const locked=(h,kind)=>h.log.some(x=>x.kind===kind)
export function partnerMenu(h,d,addOnly=false){
  return '<div class="row wrapRow pfPartnerMenu">'+Object.entries(kinds).map(([k,label])=>{
    if(k==='eidolon'&&h.profession!=='summoner')return ''
    const partner=partnerInfo(h,d,k)
    if(partner&&addOnly)return ''
    return button('pfPartnerEdit',partner?.name||label,partner?'pencil':'plus','small plain',k,disabled(locked(h,k)))
  }).join('')+'</div>'
}
export function partnerForm(h,d,kind){
  const pet=h.partners[kind]||{}
  const field=(k,title,value,options)=>select(k,title,value,options).replace('data-key=','name=')
  const flag=(k,label,checked,value='on')=>`<label><input name="${k}" type="checkbox" value="${esc(value)}" ${checked?'checked':''}> ${esc(label)}</label>`
  let body=''
  if(kind==='animal')body=field('model','Вид',pet.model||'ac/eBgMfYf0PVbsGOYp',beasts)
  if(kind==='construct')body=field('size','Размер',pet.size??1,indexed(['Маленький','Средний','Большой']))
  if(stages[kind])body=`<div class="fields two">${body}${field('stage','Ступень',pet.stage||0,indexed(stages[kind]))}</div>
    <p>Выберите ступень по чертам героя. Отдельные модификации, специализацию и снаряжение запишите в заметках.</p>`
  if(kind==='eidolon'){
    body=`<div class="fields two">${field('dex',d.c.chosen[0][1],Number(pet.dex),indexed(['Сила','Ловкость']))}
      ${field('attack','Основная атака',pet.attack,indexed(['1к8','1к6 · фехтовальное, смертельное к8','1к6 · фатальное к10']))}</div>
      ${flag('manifested','Уже воплощён вне боя',pet.manifested)}
      ${Object.entries(pet.boosts).map(([level,stats])=>`<fieldset><legend>${level} ур. · четыре повышения</legend><div class="row wrapRow">${short.map((k,i)=>flag('stat'+level,k,stats.includes(i),i)).join('')}</div></fieldset>`).join('')}`
  }
  if(kind==='familiar'){
    const selected=pet.abilities||[]
    const sorted=abilities.slice().sort(([a],[b])=>Number(selected.includes(b))-Number(selected.includes(a)))
    body=`${field('skill','Навык способности «Умелый»',pet.skill||'Медицина',Object.keys(skills))}
      <p>Выберите способности на день с учётом черт хозяина. Учитываются Крепкий, Умелый, Независимый, Летун и Быстрое движение. Остальные эффекты применяйте вручную.</p>
      <label class="field"><span>Способности · выбрано <b id="pfPetCount">${selected.length}</b></span>
        <input type="search" data-search="pfFamiliar" placeholder="Найти по названию"></label>
      <div class="pfPetChoices">${sorted.map(([key,name])=>`<div>${flag('ability',name,selected.includes(key),key)}${ib('read','book-open',name,'pf/'+key)}</div>`).join('')}</div>`
  }
  return `<form id="pfPartnerEdit" data-kind="${kind}">
    <label class="field"><span>Имя спутника</span><input name="name" maxlength="54" placeholder="${kinds[kind]}" value="${esc(pet.name)}"></label>
    ${body}
    <label class="field"><span>Особенности и заметки</span><textarea rows="2" name="notes" maxlength="1800">${esc(pet.notes)}</textarea></label>
    ${flag('enabled','Показывать на листе',true)}
    <div role="alert" id="pfPetError"></div><button class="primary wide">Сохранить</button>
    </form>`
}
export function partnerInputs(h,kind,data){
  const out={name:data.get('name').trim(),notes:data.get('notes'),enabled:data.has('enabled')}
  if(stages[kind])out.stage=Number(data.get('stage'))
  if(kind==='animal')out.model=data.get('model')
  if(kind==='construct')out.size=Number(data.get('size'))
  if(kind==='familiar'){
    out.abilities=data.getAll('ability')
    out.skill=data.get('skill')
    if(out.abilities.length>20)return 'Можно сохранить до 20 способностей.'
  }
  if(kind==='eidolon'){
    out.manifested=data.has('manifested')
    out.attack=Number(data.get('attack'))
    out.dex=data.get('dex')==='1'
    out.boosts={}
    for(const level of Object.keys(h.partners.eidolon.boosts)){
      out.boosts[level]=data.getAll('stat'+level).map(Number)
      if(out.boosts[level].length!==4)return 'На уровне '+level+' выберите четыре разные характеристики.'
    }
  }
  return out
}
export function filterFamiliar(input){
  const q=input.value.toLowerCase().replaceAll('ё','е').trim()
  for(const row of input.form.querySelectorAll('.pfPetChoices>div'))row.hidden=!row.textContent.toLowerCase().replaceAll('ё','е').includes(q)
}
export function partnerEvent(m,result){
  const roll=m.die?' · '+result(m.die,m.bonus,m.target)+(m.damage?' · <strong>'+m.damage+' урона</strong>':''):''
  return '<li>'+kinds[m.kind]+' · '+partnerActions[m.mode]+roll+'</li>'
}
export const partnerChecks=p=>[['Внимание',p.perception],...['Стойкость','Рефлекс','Воля'].map((k,i)=>[k,p.saves[i]]),...p.checks]
const speedNames={swim:'Плавание',fly:'Полёт',climb:'Лазание',burrow:'Копание'}
const types={piercing:'колющий',slashing:'рубящий',bludgeoning:'дробящий',negative:'негативный',void:'пустота',fire:'огонь'}
function card(h,d,p,paper,result){
  const {kind,name,current,hp}=p,pet=h.partners[kind]
  const shared=kind==='eidolon',ready=!shared||pet.manifested
  const cost=mode=>partnerCost(h,p,mode)
  const act=(mode,text=partnerActions[mode])=>button('pfPartnerAct','◆'.repeat(cost(mode))+ (cost(mode)?' ':'')+text,'','small',kind+':'+mode,disabled(!partnerAllowed(h,d,p,mode)))
  const checks=partnerChecks(p).map(([key,bonus],i)=>paper?`<span>${esc(key)} ${sign(bonus)}</span>`:
    button('pfPartnerCheck',key+' '+sign(bonus),'','small plain',kind+':'+i)).join('')
  let actions=''
  if(shared)actions+=act(ready?'dismiss':'manifest')
  else if(!p.commanded&&!p.used){
    actions+=act('command')
    if(kind==='construct'&&innovation(h,d.c))actions+=act('program')
  }
  const attacks=p.attacks.map((a,i)=>{
    const label=a.name+' '+sign(a.bonus)+' · '+p.dice+'к'+a.die+(a.add?sign(a.add):'')+(p.boost?' + 1к6':'')
    const mode=i?'secondary':'primary'
    const traits=[types[a.type],a.traits.includes('agile')&&'быстрое',a.traits.includes('finesse')&&'фехтовальное'].filter(Boolean).join(' · ')
    return `<div>${paper?esc(label):act(mode,label)}${traits?'<small>'+esc(traits)+'</small>':''}</div>`
  }).join('')
  if(ready){
    actions+=act('move')+act('other')
    if(kind==='animal')actions+=act('support')
    if(p.together)actions+=act('pairStrike')+act('pairSecond')+act('pairMove')+act('pairOther')
  }
  const speeds=[p.speed&&'Скорость '+p.speed,...Object.entries(p.speeds||{}).map(([k,v])=>speedNames[k]+' '+v),p.fly&&'Полёт '+p.speed].filter(Boolean).map(s=>s+' фт.')
  const abilities=(pet.abilities||[]).map(k=>rules(k,familiar[k]))
  const related=(pfGuide.book.get('pf/'+p.ref)?.related||[]).filter(k=>k.startsWith('pf/ac/')).map(k=>link(k))
  if(shared){
    const form=pfGuide.book.get('pf/'+d.c.chosen[0][0])
    for(const k of form?.related||[])if(pfGuide.book.get(k)?.pack==='actionspf2e')related.push(link(k))
  }
  const heading=stages[kind]?.[pet.stage]||(shared?(pet.dex?'Ловкость':'Сила'):'')
  const last=h.log.at(-1)
  const edit=locked(h,kind)?'<small>Правка после хода</small>':ib('pfPartnerEdit','pencil','Настроить · '+name,kind)
  const state=shared?ready?(p.free?'Первое действие бесплатно':'Общие действия · '+d.left):'Не воплощён':
    p.commanded||p.independent?'Действий · '+p.left:'Нужна команда'
  return `<article class="pfPet" data-pet="${kind}">
    <div class="between"><strong>${esc(name)}</strong>${paper?'':edit}</div>
    <div class="row wrapRow pfLinks">${rules(p.ref)}<small>${heading}${p.size?' · '+p.size:''}</small>
      ${shared?rules('db/n5vwBnLSlIXL9ptp','Воплощение')+rules('db/2KV87ponbWXgGIhZ','Действовать вместе'):rules('db/q9nbyIF0PEBqMtYe','Команда')}</div>
    <div class="between"><b>${shared?'Общие ':''}ПЗ ${current}/${hp}</b><b>КБ ${p.ac}</b><span>${speeds.join(' · ')}</span></div>
    <div class="pfGauge"><i style="width:${100*current/hp}%"></i></div>
    ${paper?'':shared?button('jump','Изменить общие ПЗ','heart','small plain','resources'):
      `<div class="pfHealth"><input type="number" min="1" max="9999" inputmode="numeric" placeholder="ПЗ" aria-label="Количество ПЗ · ${esc(name)}">
      ${button('pfPartnerDamage','Урон','','danger',kind,disabled(!current))}${button('pfPartnerHeal','Лечение','','',kind,disabled(current===hp))}</div>`}
    ${p.stats?`<div class="pfStats">${p.stats.map((v,i)=>`<div title="${attributes[i]}"><small>${short[i]}</small><b>${sign(v)}</b></div>`).join('')}</div>`:''}
    <div class="row wrapRow pfPetChecks">${checks}</div>
    ${paper?'':`<div class="between"><b>${state}</b>${button('jump','КБ цели '+h.target+' · СЛ '+h.dc,'','small plain','attacks')}</div>`}
    ${attacks?`<div class="pfMoves">${attacks}</div>`:''}
    ${paper?'':`<div class="row wrapRow">${actions}</div>`}
    ${!paper&&last?.kind===kind?`<ol class="pfLog" aria-live="polite">${partnerEvent(last,result)}</ol>`:''}
    <div class="row wrapRow pfLinks">${related.join('')}${abilities.join('')}</div>
    ${p.reinforce?'<small>Укрепление · +1 к КБ и спасброскам, сопротивление урону '+Math.max(1,Math.floor(Math.ceil(h.level/2)/2))+'</small>':''}
    ${pet.notes?'<p>'+esc(pet.notes)+'</p>':''}</article>`
}
export function partnerSheets(h,d,paper,result){
  const active=Object.keys(kinds).map(k=>partnerInfo(h,d,k)).filter(Boolean)
  if(paper&&!active.length)return ''
  return `<section data-part="partners"><div class="between"><h3>Спутники</h3>${paper?'':rules('companion-guide','Правила')}</div>
    ${active.map(p=>card(h,d,p,paper,result)).join('')}
    ${paper?'':partnerMenu(h,d,true)}
    ${active.length&&!paper?`<div class="between">${button('pfUndo','Отменить','','plain','',disabled(!h.log.length))}${button('pfNext','Следующий ход','arrow-right','small picked')}</div>`:''}
    </section>`
}
