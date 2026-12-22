import {icon,button,ib,esc} from './views.js'
import {roles} from './red.js'
import {backup,netLimit,roleFacts,rolePages,credibility,roleRank,teammates} from './red-role-tables.js'
import {martialSkills} from './red-skills.js'
import {specialties,drugs,attackSkills,techSkills,initiative,medicineLevel} from './red-abilities.js'
import {workshopView,pharmacyView,medicineEffects} from './red-workshop-views.js'
import {completed} from './red-workshop.js'
import {teamView} from './red-team-views.js'
import {fleetView} from './red-fleet-views.js'
import {fleetVehicles} from './red-fleet.js'
import {netView,interfaceButtons} from './red-net-views.js'

function facts(h,print){
  const entries=roleFacts(h.role,h.rank)
  const rows=list=>list.map(([name,desc])=>`<p><b>${name}</b> · ${desc}</p>`).join('')
  return `<div class="redFacts">${print||entries.length<=2?rows(entries):
    rows(entries.slice(0,2))+`<details><summary>Подробнее ${icon('chevron-down',16)}</summary>${rows(entries.slice(2))}</details>`}</div>`
}
const cryoKit=['','Крионасос','Крионасос и доступ к криокамере','Крионасос и своя криокамера',
  'Крионасос на двоих, 2 заряда, 3 криокамеры','Крионасос на троих, 3 заряда, 6 криокамер']
function medical(h,d,print){
  const a=d.training.active,medicine=medicineLevel(a)
  const pharma=d.training.values.pharma
  return `<div class="redMedical">
    <strong>Хирургия ${(a.surgery||0)*2}${d.gear.count.microWaldo&&a.surgery?' + 1 от МикроВальдо':''} · Медицинские технологии ${medicine}</strong>
    ${a.cryo?`<p>${cryoKit[a.cryo]}</p>`:''}
    ${pharma?`<p>Препараты · ${h.recipes.length} / ${pharma}</p>${print?h.recipes.map(k=>drugs[k]).join(', '):
      `<div class="row wrapRow">${Object.entries(drugs).map(([key,title])=>{
        const chosen=h.recipes.includes(key)
        return button('redDrug',title,chosen?'check':'plus','small',key,`aria-pressed="${chosen}" ${!chosen&&(!a.pharma||h.recipes.length>=pharma)?'disabled':''}`)
      }).join('')}</div>`}`:''}
    ${h.recipes.filter(k=>!h.workshop.stock[k]).map(k=>`<p><b>${drugs[k]}</b> · ${['sedative','veritas'].includes(k)?'Interface, стр. 123. ':''}${medicineEffects[k]}</p>`).join('')}
  </div>`
}
function training(h,d,print){
  const t=d.training,spec=specialties[h.role]
  if(!spec)return ''
  return `<div class="redTraining">
    <div class="between"><b>Распределено</b><strong>${t.spent} / ${t.budget}</strong></div>
    ${t.over?'<p role="alert" class="redAlert">Ранг слишком низкий для этого распределения. Бонусы отключены. Уберите лишние очки или верните ранг.</p>':''}
    ${Object.entries(spec).map(([key,[name,cost,desc]])=>{
      const n=t.values[key]||0
      if(print)return n?`<p>${name} · ${n}</p>`:''
      const disabled=t.over||n>=t.limits[key]||cost+t.spent>t.budget
      return `<div class="redAllocation">
        <div><b>${name}</b><small>${cost>1?cost+' очк. · ':''}${desc}</small></div>
        <div class="row">${ib('redLess','minus','Снизить · '+name,key,n?'':'disabled')}
          <strong>${n}</strong>${ib('redMore','plus','Повысить · '+name,key,disabled?'disabled':'')}</div></div>`
    }).join('')}
    ${h.role==='medtech'?medical(h,d,print):''}
    ${t.active.field?`<p>Аварийный ремонт · ${10*t.active.field} мин.</p>`:''}
  </div>`
}
function options(title,list){
  return `<label class="field"><span>${title}</span><span class="select"><select data-red-option>
    ${list.map(entry=>{
      const [key,name]=Array.isArray(entry)?entry:[entry,entry]
      return `<option value="${esc(key)}">${esc(name)}</option>`
    }).join('')}</select>${icon('chevron-down',16)}</span></label>`
}
const trigger=(key,label)=>button('redAbility',label,'dices','small',key)
const controls=(...content)=>`<div class="redAbilityControls">${content.join('')}</div>`
const netRemaining=h=>Math.max(0,netLimit(h)-h.netSpent)+' / '+netLimit(h)
function actions(h,d){
  const a=d.training.active
  switch(h.role){
    case 'rockerboy':return controls(options('Цель',[[8,'Один человек · СЛ8'],[10,'До шести человек · СЛ10'],[12,'Большая группа · СЛ12']]),trigger('fans','Повлиять'))
    case 'solo':return controls(options('Атака по навыку',attackSkills.filter(k=>!martialSkills.includes(k)||d.levels[k])),trigger('attack','Атаковать'))
    case 'tech':return Object.keys(a).length?'<small>Быстрая проверка без записи проекта и расхода материалов</small>'+controls(options('Технический навык',techSkills),
      h.kit.masterMechanic?'<label class="redDeflect"><input type="checkbox" data-red-toolkit> Мастер-механик · +4</label>':'',
      ...Object.keys(specialties.tech).filter(k=>a[k]).map(k=>trigger(k,specialties.tech[k][0]))):''
    case 'medtech':return controls(a.surgery?trigger('surgery','Хирургия'):'',
      a.surgery?trigger('surgerySedated','Седатив · Хирургия +2'):'',
      a.cryo||a.pharma?trigger('medicine','Медицинские технологии'):'')+
      (a.pharma&&h.recipes.length?controls(options('Известный препарат',h.recipes.map(k=>[k,drugs[k]])),trigger('synthesis','Синтез · СЛ13 · 200 eb')):'')
    case 'fixer':return controls(trigger('deal','Торг · '+(d.bases['Торговля']+h.rank)))
    case 'nomad':return controls(...['Вождение','Пилотирование','Судовождение'].map(name=>button('redCheck',name,'dices','small',name)))
    case 'lawman':return controls(options('Группа подкрепления',[1,3,5,8,9,10].filter(r=>r<=h.rank).reverse().map(r=>[r,backup(r).unit])),trigger('backup','Вызвать'))
    case 'netrunner':{
      const max=netLimit(h)
      return `<div class="redAllocation"><div><b>Осталось действий · ${netRemaining(h)}</b>
        <small>${h.net.online?'Расход учтён. Кнопки для поправок.':'Отмечайте расход вручную'}</small></div>
        <div class="row">${ib('redNet','minus','Потратить действие','spend',h.netSpent>=max?'disabled':'')}
        ${ib('redNet','plus','Вернуть действие','refund',h.netSpent?'':'disabled')}</div></div>`+
        controls(button('redNet','Новый ход','rotate-ccw','small','reset',h.netSpent||h.net.online?'':'disabled'))+
        interfaceButtons(h)
    }
    case 'media':return controls(options('Доказательства',[[0,'Нет'],[1,'Понятное публике · +1'],[2,'Больше четырёх веских · +2'],[3,'Оба условия · +3']]),
      h.kit.ex1?'<label class="redDeflect"><input type="checkbox" data-red-live> Прямой эфир EX-1 · +1</label>':'',trigger('publish','Опубликовать'))+
      controls(options('Активный поиск слухов',['Поиск информации','Общение','Допрос']),trigger('rumor','Искать'))
    default:return ''
  }
}
function abilityCard(h,d,mode){
  const print=mode==='print',play=mode==='play'
  const work=mode==='edit'?'':h.role==='tech'?workshopView(h,d,print):h.role==='medtech'?pharmacyView(h,print):''
  const fleet=fleetView(h,d,mode)
  const team=play||print?teamView(h,print)+(h.role==='netrunner'?netView(h,d,print):''):''
  if(play){
    const trainingBlock=training(h,d,false),buttons=actions(h,d)
    const body=h.role==='solo'?trainingBlock+buttons:buttons+trainingBlock
    return `<div class="redAbility">
      ${work}${body}
      ${fleet}${team}${facts(h,false)}<small class="redRolePage">Стр. ${rolePages[h.role]}</small>
    </div>`
  }
  return `<div class="redAbility">
    <div class="redAbilityTitle"><b>${roles[h.role][1]} · ${h.rank}</b><small>стр. ${rolePages[h.role]}</small></div>
    ${training(h,d,print)}${work}
    ${facts(h,print)}${fleet}${team}
  </div>`
}
function roleStatus(h,d){
  const t=d.training
  if(t.over)return 'Бонусы отключены'
  switch(h.role){
    case 'rockerboy':return 'СЛ 8 / 10 / 12'
    case 'solo':{
      const entries=Object.entries(t.active)
      const points='Очки '+t.spent+' / '+t.budget
      if(entries.length!==1)return points
      const [[key,n]]=entries
      return points+' · '+specialties.solo[key][0]+' '+n
    }
    case 'netrunner':return (h.net.online?'В сети · ':'Действия ')+netRemaining(h)
    case 'tech':{
      const last=h.workshop.projects.at(-1)
      return last?last.name+' · '+(completed(last)?'готово':'повторить'):'Очки '+t.spent+' / '+t.budget
    }
    case 'medtech':return 'Доз · '+Object.values(h.workshop.stock).reduce((a,b)=>a+b,0)
    case 'media':return 'Шанс '+credibility(h.rank)+' / 10'
    case 'exec':{
      const max=teammates(h.rank)
      return max?'Команда '+h.team.slice(0,max).filter(Boolean).length+' / '+max:'Команда с ранга 3'
    }
    case 'lawman':return 'Вызов · к10 ≤ '+h.rank
    case 'fixer':return 'Торг · '+(d.bases['Торговля']+h.rank)
    case 'nomad':{
      const active=fleetVehicles(h.fleet,h.rank).filter(v=>v.active)
      if(!active.length)return 'Автопарк пуст'
      if(active.length>1)return 'Автопарк · '+active.length
      return active[0].name+' · ПСП '+active[0].current+'/'+active[0].hp
    }
  }
}
export function ability(h,d,mode){
  const cards=Object.entries(d.ranks).map(([role,rank])=>{
    const hero={...h,role,rank},data={...d,training:d.training.byRole[role]}
    const card=abilityCard(hero,data,mode)
    if(mode==='play'){
      const online=role==='netrunner'&&h.net.online
      const name=(role===h.role?'':roles[role][0]+' · ')+roles[role][1]+' · '+rank
      return `<details data-red-career="${role}" class="redRoleSummary"${online?' open':''}>
        <summary><b>${name}</b><span${data.training.over?' class="redAlert"':''}>${esc(roleStatus(hero,data))}</span>${icon('chevron-down',16)}</summary>
        ${card}</details>`
    }
    if(role===h.role)return card
    const label=roles[role][0]+' · ранг '+rank
    if(mode==='print')return `<h4>${label}</h4>`+card
    return `<details data-red-career="${role}"><summary>${icon(roles[role][2])} ${label} ${icon('chevron-down',16)}</summary>${card}</details>`
  }).join('')
  if(d.ranks.netrunner||mode==='edit')return cards
  const deck=netView(h,d,mode==='print')
  if(mode==='print')return cards+deck
  return cards+`<details data-red-role-panel="network" class="redRoleSummary">
    <summary><b>Кибердека</b><span>Программы и железо</span>${icon('chevron-down',16)}</summary>${deck}</details>`
}
export function initiativeTools(d){
  return controls(button('redInitiative','Инициатива · '+initiative(d),'dices','small'),
    d.gear.count.sandevistan?button('redInitiative','Сандевистан · '+initiative(d,true),'zap','small','boost'):'')
}
const rawResult=(total,label)=>`<div class="diceResult row" role="status"><b>${total}</b><div>${label}</div></div>`
export function rollInitiative(d,boost,askDice,show){
  const base=initiative(d,boost)
  askDice('Инициатива',[{count:1,sides:10,bonus:base}],roll=>{
    const face=roll(10)
    show('Инициатива',rawResult(base+face,'Основа '+base+' + к10 ('+face+')')+
      (boost?'<p>Сандевистан · после активации действует одну минуту.</p>':''))
  })
}
export function callBackup(h,rank,askDice,show){
  const law=roleRank(h,'lawman')
  if(![1,3,5,8,9,10].includes(rank)||rank>law)return
  askDice('Подкрепление · к10 ≤ '+law,[{count:1,sides:10}],roll=>{
    const face=roll(10)
    if(face>law)return show('Подкрепление',rawResult(face,'Вызов без ответа. Повторите в следующий ход.'))
    askDice('Вызов принят · через сколько раундов',[{count:1,sides:6}],die=>{
      const turns=die(6),group=backup(rank,turns===6)
      show('Подкрепление',rawResult(turns,'Раундов до прибытия · вызов принят на '+face)+
        `<h3>${group.unit}${rank===10&&turns===6?' · две группы':''}</h3>
        <p>${group.gear}</p><p>Боевой показатель ${group.combat} · ОС ${group.sp} · ПЗ ${group.hp} · СКО и ТЕЛО ${group.move}</p>`)
    })
  })
}
export function publishStory(h,bonus,askDice,show,live=false){
  const rank=roleRank(h,'media')
  if(!rank||![0,1,2,3].includes(bonus))return
  const broadcast=live&&h.kit.ex1?1:0,chance=credibility(rank)+bonus+broadcast
  askDice('Убедительность · к10 ≤ '+chance,[{count:1,sides:10}],roll=>{
    const face=roll(10)
    show('Убедительность',rawResult(face,face<=chance?'Аудитория поверила истории':'Аудитория не поверила истории')+
      `<p>Шанс · ${chance} из 10. Бонус за доказательства +${bonus}.${broadcast?' Прямой эфир +1.':''}</p>`)
  })
}
