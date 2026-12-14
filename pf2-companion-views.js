import {animals,familiar} from './pf2-companion-data.js'
import {kinds,partnerInfo,partnerChecks,partnerActions,partnerCost,partnerAllowed,innovation,stages} from './pf2-companions.js'
import {abilities as feats} from './pf2-play.js'
import {fam,evo,patronGift,familiarSlots,skillChoices,physical,energy,extraTraits,elements,rangedTypes,damageTypes,speeds} from './pf2-bonds.js'
import {short,attributes} from './pf2-data.js'
import {esc,button,ib,link,select} from './views.js'
import {sign} from './rules.js'
import {pfGuide} from './pf2-base.js'
import {findEntries} from './book.js'

const byName=([,a],[,b])=>a.localeCompare(b,'ru')
const beasts=Object.entries(animals).map(([id,[name]])=>[id,name]).sort(byName)
const abilities=Object.entries(familiar).sort(byName)
const indexed=list=>list.map((name,i)=>[i,name])
const disabled=condition=>condition?'disabled':''
const rules=(ref,title)=>link('pf/'+ref,title)
const companionEntry=id=>pfGuide.book.get('pf/'+id)
function companionNote(id,label){
  const {name,brief,fields}=companionEntry(id)
  const title=fields.Покровитель?'Дар · '+fields.Покровитель+' · '+name:label||name
  return `<div class="pfFamiliarNote">${rules(id,title)}<small>${esc(brief)}</small></div>`
}
function animalNotes(model,stage,preview=false){
  const animal=companionEntry(model)
  const actions=animal.related.map(k=>pfGuide.book.get(k))
  const support=actions.find(x=>x.group==='Поддержка'),move=actions.find(x=>x.group==='Манёвр')
  const notes=[]
  // Gibtas has its support rule only in the species profile.
  if(preview||!support)notes.push(companionNote(model))
  if(support)notes.push(companionNote(support.key.slice(3),'Поддержка · '+support.fields.Применение))
  if(move){
    const cost=move.fields.Применение
    const label=(stage<2?'После развития · ':'')+move.name+(cost.startsWith('◆')||cost==='Реакция'?' · '+cost:'')
    notes.push(companionNote(move.key.slice(3),label))
  }
  return notes.join('')
}
function animalPreview(model,stage){
  const {detail,fields}=companionEntry(model)
  return `<small>${esc(detail)}<br>${esc(fields['Базовые атаки'])}</small>${animalNotes(model,stage,true)}`
}
export function searchAnimals(form){
  const query=form.querySelector('[data-search=pfAnimal]').value.trim()
  const list=form.querySelector('#pfAnimalResults')
  if(!query){list.replaceChildren();return}
  const hits=findEntries(17,query,{group:'Верный зверь'},undefined,pfGuide)
  list.innerHTML=`<small role="status">${hits.length?'Найдено · '+hits.length:'Ничего не найдено'}</small>`+
    hits.map(e=>button('pfAnimalPick',e.name,'','small plain',e.key.slice(3))).join('')
}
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
  const model=pet.model||'ac/eBgMfYf0PVbsGOYp'
  if(kind==='animal')body=field('model','Вид',model,beasts)
  if(kind==='construct')body=field('size','Размер',pet.size??1,indexed(['Маленький','Средний','Большой']))
  if(stages[kind])body=`<div class="fields two">${body}${field('stage','Ступень',pet.stage||0,indexed(stages[kind]))}</div>
    <p>Выберите ступень по чертам героя. Отдельные модификации, специализацию и снаряжение запишите в заметках.</p>`
  if(kind==='animal')body=`<input type="search" aria-label="Поиск верного зверя" data-search="pfAnimal" placeholder="Вид, навык, эффект или манёвр">
    <div id="pfAnimalResults"></div>${body}
    <div id="pfAnimalPreview">${animalPreview(model,pet.stage||0)}</div>`
  if(kind==='eidolon'){
    body=`<div class="fields two">${field('dex',d.c.chosen[0][1],Number(pet.dex),indexed(['Сила','Ловкость']))}
      ${field('attack','Основная атака',pet.attack,indexed(['1к8','1к6 · фехтовальное, смертельное к8','1к6 · фатальное к10']))}</div>
      ${flag('manifested','Уже воплощён вне боя',pet.manifested)}
      ${Object.entries(pet.boosts).map(([level,stats])=>`<fieldset><legend>${level} ур. · четыре повышения</legend><div class="row wrapRow">${short.map((k,i)=>flag('stat'+level,k,stats.includes(i),i)).join('')}</div></fieldset>`).join('')}`
    const has=k=>h.evolution===evo[k]||d.classFeats.includes(evo[k])
    const opts=(k,name,types)=>field(k,name,pet[k],types.map(t=>[t,damageTypes[t]]))
    const attack=(k,title)=>field(k,title,pet[k],indexed(['Основная','Вторая']))
    const pair=items=>`<div class="fields two">${items}</div>`
    body+=pair(opts('primaryType','Урон основной атаки',physical)+opts('secondaryType','Урон второй атаки',physical))
    if(has('weapon'))body+=pair(attack('weaponAttack','Улучшенное вооружение')+field('trait','Дополнительный признак',pet.trait,extraTraits))
    if(has('heart')){
      body+=pair(attack('energyAttack','Сердце энергии')+opts('energy','Энергия',energy))
      if(has('dual'))body+=opts('second','Другая энергия',energy)
    }
    if(has('ranged'))body+=opts('rangedType','Дальний удар',rangedTypes)
  }
  if(kind==='familiar'){
    const gift=patronGift(h,d.c)
    const selected=pet.abilities||[]
    const sorted=abilities.filter(([k])=>k!==gift).sort(([a],[b])=>Number(selected.includes(b))-Number(selected.includes(a)))
    const opts=elements.map(k=>[k,damageTypes[k]])
    const keys=(k,html)=>`<div data-ability="${fam[k]}" ${selected.includes(fam[k])?'':'hidden'}>${html}</div>`
    const limit=familiarSlots(h,d)
    const groups=pfGuide.filters[14].find(([name])=>name==='group')[2]
    body=`${gift?companionNote(gift):''}
      <div class="between"><span>Способности на день · <b id="pfPetCount" data-limit="${limit}"></b> / ${limit}</span>
        <small id="pfPetResults" class="muted" role="status"></small></div>
      <div class="pfPetFilters">
        <input type="search" data-search="pfFamiliar" aria-label="Поиск способностей фамильяра" placeholder="Название, эффект, покровитель">
        ${field('abilityGroup','','',[['','Все категории'],['selected','Выбранные'],...groups])}
      </div>
      <small id="pfPetWarning" class="muted" role="status"></small>
      <div class="pfPetChoices">${sorted.map(([key,name])=>{
        const {brief,fields,group}=companionEntry(key)
        const note=fields.Покровитель?'Дар · '+fields.Покровитель:group==='Особый фамильяр'?group:''
        return `<div data-familiar="${key}"><label><input type="checkbox" name="ability" value="${key}" ${selected.includes(key)?'checked':''}>
          <span>${esc(name)}${note?' · '+esc(note):''}<small>${esc(brief)}</small></span></label>
          ${ib('read','book-open',name,'pf/'+key)}</div>`
      }).join('')}</div>
      ${keys('skill',`<fieldset><legend>Умелый · одна способность за навык</legend><div class="row wrapRow">${skillChoices.map(k=>flag('trained',k,k===(pet.skill||'Медицина')||pet.extraSkills?.includes(k),k)).join('')}</div></fieldset>`)}
      ${keys('fast',field('fast','Скорость 25 → 40 фт.',pet.fast,['land','swim','fly','climb'].map(k=>[k,speeds[k]])))}
      ${keys('resist',`<div class="fields two">${field('resistance','Сопротивление',pet.resistance||'acid',opts)}${field('other','Второй тип',pet.other||'cold',opts)}</div>`)}
      ${keys('avoidance',field('save','Избегание урона',pet.save,indexed(['Стойкость','Рефлекс','Воля'])))}
      ${keys('accompany',flag('nearby','Фамильяр рядом и может помогать',pet.nearby!==false))}
      <small>Лимит учитывает класс и основные черты. Дополнительные способности и особые требования сверяйте по карточкам.</small>`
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
    const trained=data.getAll('trained')
    if(out.abilities.includes(fam.skill)&&!trained.length)return 'Выберите навык для способности «Умелый».'
    out.skill=trained[0]
    out.extraSkills=trained.slice(1)
    out.fast=data.get('fast')
    out.resistance=data.get('resistance')
    out.other=data.get('other')
    if(out.abilities.includes(fam.resist)&&out.resistance===out.other)return 'Выберите два разных типа сопротивления.'
    out.nearby=data.has('nearby')
    out.save=Number(data.get('save'))
    if(out.abilities.length>20)return 'Можно сохранить до 20 способностей.'
  }
  if(kind==='eidolon'){
    out.manifested=data.has('manifested')
    for(const k of ['attack','energyAttack','weaponAttack'])if(data.has(k))out[k]=Number(data.get(k))
    for(const k of ['primaryType','secondaryType','rangedType','energy','second','trait'])if(data.has(k))out[k]=data.get(k)
    if(out.second&&out.energy===out.second)return 'Для двойного сердца выберите две разные энергии.'
    out.dex=data.get('dex')==='1'
    out.boosts={}
    for(const level of Object.keys(h.partners.eidolon.boosts)){
      out.boosts[level]=data.getAll('stat'+level).map(Number)
      if(out.boosts[level].length!==4)return 'На уровне '+level+' выберите четыре разные характеристики.'
    }
  }
  return out
}
export function refreshPartner(form,model){
  if(form.dataset.kind==='animal'){
    if(model){
      form.elements.model.value=model
      form.querySelector('[data-search=pfAnimal]').value=''
      searchAnimals(form)
      form.elements.model.focus()
    }
    form.querySelector('#pfAnimalPreview').innerHTML=animalPreview(form.elements.model.value,Number(form.elements.stage.value))
    return
  }
  const count=form.querySelector('#pfPetCount')
  if(!count)return
  const data=new FormData(form),keys=data.getAll('ability')
  for(const field of form.querySelectorAll('[data-ability]'))field.hidden=!keys.includes(field.dataset.ability)
  const n=keys.length+(keys.includes(fam.skill)?Math.max(0,data.getAll('trained').length-1):0)
  count.textContent=n
  form.querySelector('#pfPetWarning').textContent=n>Number(count.dataset.limit)?'Выбрано больше обычного лимита. Проверьте дополнительные источники.':''
  filterFamiliar(form)
}
export function filterFamiliar(form){
  const q=form.querySelector('[data-search=pfFamiliar]').value
  const group=form.elements.abilityGroup.value,selected=group==='selected'
  const hits=new Set(findEntries(14,q,selected?{}:{group},undefined,pfGuide).map(e=>e.key))
  const list=form.querySelector('.pfPetChoices')
  let count=0
  for(const row of list.children){
    row.hidden=!hits.has('pf/'+row.dataset.familiar)||selected&&!row.querySelector('input').checked
    if(!row.hidden)count++
  }
  list.classList.toggle('single',count===1)
  form.querySelector('#pfPetResults').textContent=count?'Найдено · '+count:'Ничего не найдено'
}
export function partnerEvent(m,result){
  const roll=m.die?' · '+result(m.die,m.bonus,m.target)+(m.damage?' · <strong>'+m.damage+' урона</strong>':''):''
  const extra=[m.mode==='focus'&&'+1 фокус',m.mode==='restore'&&'Лечение '+m.amount+' ПЗ',m.dc&&m.amount+' урона · '+(m.mode==='trample'?'Рефлекс':'Стойкость')+' СЛ '+m.dc,
    m.bleed&&'Продолжительное кровотечение '+m.bleed,m.slow&&'Замедление · Стойкость СЛ '+m.slow,m.slide&&'Сместить до 10 фт.']
  return '<li>'+[kinds[m.kind],partnerActions[m.mode]+roll,...extra].filter(Boolean).join(' · ')+'</li>'
}
function card(h,d,p,paper,result,assist,hero){
  const {kind,name,current,hp}=p,pet=h.partners[kind]
  const shared=kind==='eidolon',ready=!shared||pet.manifested
  const cost=mode=>partnerCost(h,p,mode)
  const act=(mode,text=partnerActions[mode])=>button('pfPartnerAct','◆'.repeat(cost(mode))+ (cost(mode)?' ':'')+text,'','small',kind+':'+mode,disabled(!partnerAllowed(h,d,p,mode)))
  const checks=partnerChecks(p).map(([key,bonus],i)=>paper?`<span>${esc(key)} ${sign(bonus)}</span>`:
    button('pfPartnerCheck',key+' '+sign(bonus),'','small plain',kind+':'+i)).join('')
  let actions=''
  if(assist&&shared)actions+=act(ready?'dismiss':'manifest')
  else if(assist&&!p.commanded&&!p.used){
    actions+=act('command')
    if(kind==='construct'&&innovation(h,d.c))actions+=act('program')
  }
  const attacks=p.attacks.map((a,i)=>{
    const label=a.name+' '+sign(a.bonus)
    const formula=p.dice+'к'+a.die+(a.add?sign(a.add):'')+(p.boost?' + 1к6':'')
    const mode=['primary','secondary','ranged'][i]
    const traits=[damageTypes[a.type],a.ranged&&'30 фт.',...a.extra||[],a.traits.includes('agile')&&'быстрое',a.traits.includes('finesse')&&'фехтовальное'].filter(Boolean).join(' · ')
    const full=label+' · '+formula
    const controls=paper?esc(full):assist?act(mode,full):
      button('pfFree',label,'','small','petAttack:'+kind+':'+i)+button('pfFree','Урон · '+formula,'','small','petDamage:'+kind+':'+i)
    return `<div>${controls}${traits?'<small>'+esc(traits)+'</small>':''}</div>`
  }).join('')
  if(assist&&ready){
    actions+=act('move')+act('other')
    if(kind==='animal')actions+=act('support')
    if(p.together)actions+=act('pairStrike')+act('pairSecond')+(p.ranged?act('pairRanged'):'')+act('pairMove')+act('pairOther')
    if(p.guard)actions+=act('guard','Защита в пределах досягаемости +2 КБ')+(p.together?act('pairGuard'):'')
    if(p.retort)actions+=act('retort','↶ Расплата · '+sign(p.attacks[0].base))+act('retortSecond','↶ Вторая · '+sign(p.attacks[1].base))
    for(const mode of ['glide','constrict','trample'])if(p[mode])actions+=act(mode)
    if(kind==='familiar'){
      for(const mode of ['focus','restore'])if(pet.abilities.includes(fam[mode])){
        const label=mode==='focus'?'+1 фокус':'Лечение хозяина · '+Math.max(1,Math.floor(h.level/2))+'к8'
        actions+=act(mode,'◆◆ '+label+(pet.used.includes(mode)?' · 0/1':' · 1/1'))
      }
    }
  }
  const motion=[p.speed&&'Скорость '+p.speed,...Object.entries(p.speeds||{}).map(([k,v])=>speeds[k]+' '+v),p.reach&&'Досягаемость '+p.reach].filter(Boolean).map(s=>s+' фт.')
  const resistances=Object.entries(p.resistances||{})
  const effects=[...(p.senses||[]),...resistances.map(([k,v])=>'Сопротивление · '+damageTypes[k]+' '+v)]
  const types=[['','Урон без типа'],...resistances.filter(([k])=>k!=='all').map(([k])=>[k,damageTypes[k]])]
  const hpControls=`${types.length>1?select('damageType','Тип урона спутнику', '',types).replace('data-key=', 'name='):''}
    <div class="pfHealth"><input type="number" min="1" max="9999" inputmode="numeric" placeholder="ПЗ" aria-label="Количество ПЗ · ${esc(name)}">
    ${button('pfPartnerDamage','Урон','','danger',kind,disabled(!current))}${button('pfPartnerHeal','Лечение','','',kind,disabled(current===hp||shared&&h.dead))}</div>`
  const related=[]
  if(shared)for(const k of [h.evolution,...d.classFeats])if(feats[k]?.[3].includes('evolution'))related.push(rules(k))
  const notes=kind==='familiar'?[...new Set([p.gift,...pet.abilities].filter(Boolean))].map(k=>companionNote(k)).join(''):
    kind==='animal'?animalNotes(p.ref,pet.stage):''
  if(shared){
    const form=pfGuide.book.get('pf/'+d.c.chosen[0][0])
    for(const k of form?.related||[])if(pfGuide.book.get(k)?.pack==='actionspf2e')related.push(link(k))
  }
  const heading=stages[kind]?.[pet.stage]||(shared?(pet.dex?'Ловкость':'Сила'):'')
  const last=h.log.at(-1)
  const edit=locked(hero,kind)?'<small>Правка после хода в помощнике</small>':ib('pfPartnerEdit','pencil','Настроить · '+name,kind)
  const state=shared?ready?(p.free?'Первое действие бесплатно':'Общие действия · '+d.left):'Не воплощён':
    p.commanded||p.independent?'Действий · '+p.left:'Нужна команда'
  return `<article class="pfPet" data-pet="${kind}">
    <div class="between"><strong>${esc(name)}</strong>${paper?'':edit}</div>
    <div class="row wrapRow pfLinks">${rules(p.ref)}<small>${heading}${p.size?' · '+p.size:''}</small>
      ${shared?rules('db/n5vwBnLSlIXL9ptp','Воплощение')+rules('db/2KV87ponbWXgGIhZ','Действовать вместе'):rules('db/q9nbyIF0PEBqMtYe','Команда')}</div>
    <div class="between"><b>${shared?'Общие ':''}ПЗ ${current}/${hp}</b><b>КБ ${p.ac}</b><span>${motion.join(' · ')}</span></div>
    <div class="pfGauge"><i style="width:${100*current/hp}%"></i></div>
    ${effects.length?'<small>'+esc(effects.join(' · '))+'</small>':''}
    ${paper?'':shared&&!ready?button('jump','Изменить общие ПЗ','heart','small plain','resources'):hpControls}
    ${shared&&!h.evolution&&!paper?button('step','Выбрать первую эволюцию','stars','small',2):''}
    ${p.stats?`<div class="pfStats">${p.stats.map((v,i)=>`<div title="${attributes[i]}"><small>${short[i]}</small><b>${sign(v)}</b></div>`).join('')}</div>`:''}
    <div class="row wrapRow pfPetChecks">${checks}</div>
    ${assist?`<div class="between"><b>${state}</b>${button('jump','КБ цели '+h.target+' · СЛ '+h.dc,'','small plain','attacks')}</div>`:''}
    ${attacks?`<div class="pfMoves">${attacks}</div>`:''}
    ${assist?`<div class="row wrapRow">${actions}</div>`:''}
    ${assist&&last?.kind===kind?`<ol class="pfLog" aria-live="polite">${partnerEvent(last,result)}</ol>`:''}
    ${related.length?'<div class="row wrapRow pfLinks">'+related.join('')+'</div>':''}
    ${notes}
    ${pet.notes?'<p>'+esc(pet.notes)+'</p>':''}</article>`
}
export function partnerSheets(h,d,paper,result,assist=false,hero=h){
  const active=Object.keys(kinds).map(k=>partnerInfo(h,d,k)).filter(Boolean)
  if(paper&&!active.length)return ''
  return `<section data-part="partners"><div class="between"><h3>Спутники</h3>${paper?'':rules('companion-guide','Правила')}</div>
    ${active.map(p=>card(h,d,p,paper,result,assist,hero)).join('')}
    ${paper?'':partnerMenu(h,d,true)}
    ${active.length&&assist?`<div class="between">${button('pfUndo','Отменить','','plain','',disabled(!h.log.length))}${button('pfNext','Следующий ход','arrow-right','small picked')}</div>`:''}
    </section>`
}
