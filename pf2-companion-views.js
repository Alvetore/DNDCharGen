import {animals,familiar,undeadModels} from './pf2-companion-data.js'
import {kinds,partnerInfo,partnerChecks,partnerActions,partnerCost,partnerAllowed,innovation,stages,
  family,packMembers,packGrowth,activeMembers,specialization,specialties,leadPack,masterCall,companionCry} from './pf2-companions.js'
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
    const limit=move.fields.Частота&&!move.brief.startsWith('Раз в ')?' · '+move.fields.Частота:''
    const label=(stage<2?'После развития · ':'')+move.name+(cost.startsWith('◆')||cost==='Реакция'?' · '+cost:'')+limit
    notes.push(companionNote(move.key.slice(3),label))
  }
  return notes.join('')
}
const specialtyLabel=(index,count)=>'Специализация '+(index+1)+(index>=count?' · резерв':'')
function specialtyPreview(selected){
  return [...new Set(selected)].filter(k=>Object.hasOwn(specialties,k)).map(k=>companionNote(specialties[k])).join('')
}
function animalPreview(model,stage){
  const {detail,fields}=companionEntry(model)
  const title=undeadModels.includes(model)?detail.replace('Верный зверь','Спутник-нежить'):detail
  return `<small>${esc(title)}<br>${esc(fields['Базовые атаки'])}</small>${animalNotes(model,stage,true)}`
}
export function searchAnimals(form){
  const query=form.querySelector('[data-search=pfAnimal]').value.trim()
  const list=form.querySelector('#pfAnimalResults')
  if(!query){list.replaceChildren();return}
  const hits=findEntries(17,query,{group:'Верный зверь'},undefined,pfGuide).filter(e=>[...form.elements.model.options].some(o=>o.value===e.key.slice(3)))
  list.innerHTML=`<small role="status">${hits.length?'Найдено · '+hits.length:'Ничего не найдено'}</small>`+
    hits.map(e=>button('pfAnimalPick',e.name,'','small plain',e.key.slice(3))).join('')
}
const locked=(h,kind)=>h.log.some(x=>x.kind===kind)
export function partnerMenu(h,d,addOnly=false){
  const list=packMembers(h,d)
  return '<div class="row wrapRow pfPartnerMenu">'+Object.entries(kinds).map(([k,label])=>{
    if(family(k)&&!list.includes(k))return ''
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
  const undead=family(kind)==='undead'
  const model=pet.model||(undead?'ac/xiSoZz2JHX095nHo':'ac/eBgMfYf0PVbsGOYp')
  if(family(kind)){
    const options=beasts.filter(([k])=>k===model||kind==='animal'&&!d.advanced.pack||undeadModels.includes(k)===undead)
    const growth=packGrowth(h,d,kind,pet)
    const pack=undead||d.advanced.pack&&!(kind==='animal'&&pet.externalAt)
    const tier=pack?[[2,'Ловкий'],[3,'Свирепый']]:indexed(stages.animal)
    body=field('model','Вид',model,options)+field('stage',pack?'Развитие на ступени «Невероятный»':'Ступень',pack?[3,5].includes(pet.stage)?3:2:pet.stage||0,tier)
    if(pack)body+='<small>Сейчас · <span id="pfAnimalStage">'+stages.animal[growth.stage]+'</span>. Ступень определяется чертами стаи.</small>'
    const slots=Math.max(growth.choices,pet.specialties?.length||0,pack?0:1)
    if(slots){
      const selected=pet.specialties||[]
      const choices=[['','Уточнить'],...Object.entries(specialties).map(([k,ref])=>[k,companionEntry(ref).name])]
      body+='<div class="fields two pfSpecialties">'+Array.from({length:slots},(_,i)=>field('spec'+i,specialtyLabel(i,growth.choices),selected[i]||'',choices)).join('')+
        '<div id="pfRaceSpeed"'+(selected.includes('racer')?'':' hidden')+'>'+field('raceSpeed',companionEntry(specialties.racer).name+' · +10 фт.',pet.raceSpeed||'land',['land','swim','fly'].map(k=>[k,speeds[k]]))+'</div></div>'+
        rules(specialization,'Правила специализации')+'<div id="pfSpecPreview" aria-live="polite">'+specialtyPreview(selected)+'</div>'
    }
    body=`<input type="search" aria-label="Поиск верного зверя" data-search="pfAnimal" placeholder="Вид, навык, эффект или манёвр">
      <div id="pfAnimalResults"></div>${body}
      <div id="pfAnimalPreview">${animalPreview(model,growth.stage)}</div>`
  }
  if(kind==='construct')body=field('size','Размер',pet.size??1,indexed(['Маленький','Средний','Большой']))
  if(kind==='construct')body=`<div class="fields two">${body}${field('stage','Ступень',pet.stage||0,indexed(stages[kind]))}</div>
    <p>Выберите ступень по чертам героя. Отдельные модификации, специализацию и снаряжение запишите в заметках.</p>`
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
    ${kind==='eidolon'||family(kind)&&kind!=='animal'?'':field('externalAt','Источник для проверки черт',pet.externalAt||0,
      [[0,'По классу и чертам'],...Array.from({length:20},(_,i)=>[i+1,'Другой источник · с '+(i+1)+' ур.'])])+
      '<small>Для спутника от ведущего укажите уровень получения. Ступень из этой карточки будет учитываться с указанного уровня.</small>'}
    <label class="field"><span>Особенности и заметки</span><textarea rows="2" name="notes" maxlength="1800">${esc(pet.notes)}</textarea></label>
    ${flag('enabled','Показывать на листе',true)}
    <div role="alert" id="pfPetError"></div><button class="primary wide">Сохранить</button>
    </form>`
}
export function partnerInputs(h,kind,data){
  const out={name:data.get('name').trim(),notes:data.get('notes'),enabled:data.has('enabled')}
  if(kind!=='eidolon')out.externalAt=Number(data.get('externalAt'))
  if(stages[kind]||family(kind))out.stage=Number(data.get('stage'))
  if(family(kind)){
    out.model=data.get('model')
    out.specialties=[0,1,2].map(i=>data.get('spec'+i)).filter(Boolean)
    if(new Set(out.specialties).size!==out.specialties.length)return 'Для каждой специализации выберите разный вариант.'
    out.raceSpeed=data.get('raceSpeed')
    if(out.specialties.includes('racer')&&out.raceSpeed!=='land'&&!animals[out.model][7][out.raceSpeed])return 'Выберите скорость, которая есть у этого спутника.'
  }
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
export function refreshPartner(form,h,d,model){
  const {kind}=form.dataset
  if(family(kind)){
    if(model){
      form.elements.model.value=model
      form.querySelector('[data-search=pfAnimal]').value=''
      searchAnimals(form)
      form.elements.model.focus()
    }
    const growth=packGrowth(h,d,kind,{stage:Number(form.elements.stage.value),externalAt:Number(form.elements.externalAt?.value)||undefined})
    const stage=form.querySelector('#pfAnimalStage')
    if(stage)stage.textContent=stages.animal[growth.stage]
    form.querySelector('#pfAnimalPreview').innerHTML=animalPreview(form.elements.model.value,growth.stage)
    const preview=form.querySelector('#pfSpecPreview')
    if(preview){
      const selected=Array.from(form.querySelectorAll('select[name^=spec]'),(select,i)=>{
        const label=specialtyLabel(i,growth.choices)
        select.setAttribute('aria-label',label)
        select.closest('label').firstElementChild.textContent=label
        return select.value
      })
      preview.innerHTML=specialtyPreview(selected)
      form.querySelector('#pfRaceSpeed').hidden=!selected.includes('racer')
    }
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
  const label=family(m.kind)&&m.mode==='program'?'Крик компаньону':partnerActions[m.mode]
  return '<li>'+[kinds[m.kind],label+roll,...extra].filter(Boolean).join(' · ')+'</li>'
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
    if(p.cry)actions+=act('program','Крик компаньону')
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
    if(family(kind))actions+=act('support')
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
  if(p.weak)types.push([p.weak,p.weak==='silver'?'Серебро +10':'Холодное железо +10'])
  if(p.immune)types.push([p.immune,damageTypes[p.immune]+' · иммунитет'])
  const hpControls=`${types.length>1?select('damageType','Тип урона спутнику', '',types).replace('data-key=', 'name='):''}
    <div class="pfHealth"><input type="number" min="1" max="9999" inputmode="numeric" placeholder="ПЗ" aria-label="Количество ПЗ · ${esc(name)}">
    ${button('pfPartnerDamage','Урон','','danger',kind,disabled(!current))}${button('pfPartnerHeal','Лечение','','',kind,disabled(current===hp||shared&&h.dead))}</div>`
  const related=[]
  if(shared)for(const k of [h.evolution,...d.classFeats])if(feats[k]?.[3].includes('evolution'))related.push(rules(k))
  const notes=kind==='familiar'?[...new Set([p.gift,...pet.abilities].filter(Boolean))].map(k=>companionNote(k)).join(''):
    family(kind)&&!p.inactive?animalNotes(p.ref,p.growth.stage):''
  if(shared){
    const form=pfGuide.book.get('pf/'+d.c.chosen[0][0])
    for(const k of form?.related||[])if(pfGuide.book.get(k)?.pack==='actionspf2e')related.push(link(k))
  }
  const heading=family(kind)?stages.animal[p.growth.stage]:stages[kind]?.[pet.stage]||(shared?(pet.dex?'Ловкость':'Сила'):'')
  const hints={ambush:'В родной среде можно Красться под наблюдением.',dare:'Скрытые, необнаруженные и берущие в тиски враги не выше вашего уровня не застают врасплох.',tracker:'Выслеживание с полной Скоростью.',wrecker:'Игнорирует половину Твёрдости предмета.'}
  const picked=p.growth?.selected.map(k=>[rules(specialties[k]),hints[k]].filter(Boolean).join(' — ')).join(' · ')
  const growth=p.growth?.choices?'<small>'+rules(specialization,'Специализации')+' · '+p.growth.selected.length+'/'+p.growth.choices+' · '+(picked||'уточните в карточке')+'</small>':''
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
    ${growth}
    ${p.notes.map(([k,text])=>'<small>'+rules(k)+' · '+esc(text)+'</small>').join('')}
    ${p.cry?'<small>'+rules(companionCry)+' · ◆◆ даёт спутнику три действия.</small>':''}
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
  const pets=Object.keys(kinds).map(k=>partnerInfo(h,d,k)).filter(Boolean)
  const active=pets.filter(p=>!p.inactive)
  const reserve=pets.filter(p=>p.inactive)
  const lockedPack=hero.log.some(x=>family(x.kind))
  const team=activeMembers(h,d)
  const choose=(k,text,second=false)=>button(second?'pfPackSecond':'pfPackActive',text,'','small plain',k,disabled(lockedPack))
  const inactive=reserve.map(p=>{
    const call=family(p.kind)==='undead'&&d.classFeats.includes(masterCall)
    const controls=choose(p.kind,'Сделать активным')+(activeMembers({...h,secondCompanion:p.kind},d)[1]===p.kind?choose(p.kind,'Вторым',true):'')
    const title=esc(p.name)+' · ПЗ '+p.current+'/'+p.hp+' · КБ '+p.ac
    const support=call?'<small>'+rules(masterCall)+' · При вас останки или якорь. Свободная клетка в 30 фт. Поддержка до вашего следующего хода или первого урона фрагменту.</small>':''
    const notes=support+animalNotes(p.ref,p.growth.stage)
    if(paper)return notes+card(h,d,p,true,result,false,hero)
    return '<details class="pfPet"><summary>'+title+(call?' · Зов их повелителя':'')+'</summary><div class="row wrapRow">'+controls+'</div>'+notes+
      card(h,d,p,false,result,false,hero)+'</details>'
  }).join('')
  if(paper&&!active.length)return ''
  return `<section data-part="partners"><div class="between"><h3>Спутники</h3>${paper?'':rules('companion-guide','Правила')}</div>
    ${team.length===2?'<small>'+rules(leadPack)+' · Одна команда даёт двоим по Перемещению или Удару либо одному обычные действия. Без команды действует только один. Разделённую команду отметьте за столом.</small>'+(paper?'':choose(team[1],'Убрать второго',true)):''}
    ${active.map(p=>card(h,d,p,paper,result,assist,hero)).join('')}
    ${inactive?'<h4>В резерве</h4>'+inactive:''}
    ${paper?'':partnerMenu(h,d,true)}
    ${active.length&&assist?`<div class="between">${button('pfUndo','Отменить','','plain','',disabled(!h.log.length))}${button('pfNext','Следующий ход','arrow-right','small picked')}</div>`:''}
    </section>`
}
