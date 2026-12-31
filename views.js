import {skillKey} from './dnd-skills.js'
import {classSurvival,interventionSpells,portents} from './dnd-class-actions.js'
import {tempGrant} from './dnd-feats.js'
import {craftedPanel} from './dnd-crafted-views.js'
import {containerRule} from './dnd-item-containers.js'
import {replicaPanel,planTables} from './dnd-replica-views.js'
import {wildExchanges} from './dnd-forms.js'
import {strikeTools} from './dnd-strikes.js'
import {focusItems,canSnare} from './dnd-item-reactions.js'
import {crafts} from './dnd-item-details.js'
import {refillOptions,psiPowers,hitDieOption,featOptions} from './rules.js'
import {potionChoices,potionDurations,potionActions} from './dnd-potions.js'
import {sharpnessOptions} from './dnd-sharpness.js'
import {carriedSupply} from './dnd-charges.js'
import {carriedSummon,summonRule,summonFamily,transformed,waitTime} from './dnd-item-summons.js'
import {cubeOptions} from './dnd-summon-cube.js'
import {inscriptionList,spellTitle,stockLimit,isAmmunition,protectionTypes} from './dnd-inscriptions.js'
import {itemChoices,deviceExpert,availableUses} from './dnd-gear-casting.js'
import {livingStrike,adderImmune} from './dnd-living-weapons.js'
import {gemNames,prayers,staffModes} from './dnd-relic-spells.js'
import {powerKey,resetTime,elementalRings,runeTypes,studyAbility} from './dnd-item-powers.js'
import {armorModels} from './dnd-armorer.js'
import {formula} from './dnd-dice.js'
import {spellFields,spellChecks,spellResults,schools,spellRolls,hasSpellRolls,isRitual} from './dnd-spells.js'
import {rankNames} from './pf2-advance.js'
import {classes, backgrounds, equipment, feats, spells} from './catalog.js'
import {backgroundTools,origins,rewardTargets,rewardDetails,spellModes,spellResource,spellLimit,outsideBard,sorceryOptions,restOptions,phbArray,commonLanguages,languageName,relentlessDC14,soulStrike,thirdEyeModes} from './rules.js'
import {adjustmentLabels,adjustmentValue,gearNotes,inspectHero,readiness} from './dnd-check.js'
export {missing} from './dnd-check.js'
import {buffNames,buffScopes,buffValues,choiceLists,spellEffects,targetEffects,timedSpell,needsFocus,extraDamage,focusSource} from './dnd-session.js'
import {summonForms,summonSpells,summonStats,summoner,summonPreset,spiritPreset,splitSpell,familiarEnergy,familiarPower} from './dnd-summons.js'
import {spirits} from './dnd-spirits.js'
import {book, classFeatureKey, dndGuide, redGuide, guideFor, entryFor, categories, gearCategory, ALL, SAVED, speciesKey, featKey, featLabel, spellSearch, isDivineAid, divineAidEntries} from './book.js'
import {species,originalPortraitStyle} from './species.js'
import {capacity,facilities,budget,xpTotal,encounterPF,pfEnemy} from './dnd-table.js'
import {damageTypes,wardLabels,durations,shotWithAmmo,attackDamage} from './dnd-effects.js'
import {classRequirement,wowFolk,wowJobs,wowFeats,wowSpells,jobFor,jobKey,levelChoices,raceFor,raceCatalog,jobCatalog} from './dnd-career.js'
import {beasts,hunterFamilies,petMastery,shamanTotems} from './dnd-azeroth.js'
import {hasAzeroth,azerothActions} from './dnd-azeroth-feats.js'
import {healerKit} from './dnd-healer.js'
import {backgroundFeats,abilities, short, skills, skillStat, skillLabel, sign, armors, standard, buyScores, scoreChoices, points, shopPrice, passiveSkills, coinLabels, conditions, physical, damageRoll, packContents, codes, proficiencyOptions, isDead, needsDeathSave, deathCritical, magicItemState} from './rules.js'
import {proficiencyText} from './lss.js'
import {peoples,classes as pfClasses,inventory as pfInventory} from './pf2-play.js'
import {isPF} from './pf2.js'
import {isRed,roles,roleLabel} from './red.js'
import {isCP} from './cp2020.js'
import {roles as cpRoles} from './cp2020-data.js'
import {cpGuide} from './cp2020-book.js'
import {cpCover,cpArticleArt} from './cp2020-guide-art.js'
import {magicPanel} from './pf2-magic-views.js'

import {guide14} from './dnd-14-book.js'
import {monsterKinds14} from './dnd-14-mm.js'
import {backgroundBooks14} from './dnd-14-backgrounds.js'
import {itemKinds14} from './dnd-14-dmg.js'
import {races14,multiverseStart14} from './dnd-14-origins.js'
import {classes14} from './dnd-14-classes.js'
import {is14} from './dnd-14.js'
import {focusName14} from './dnd-14-magic.js'


export const steps=['Вид','Класс','Предыстория','Характеристики','Владения','Заклинания','Снаряжение','Личность','Лист персонажа']
const icons=['scan-face','swords','scroll-text','chart-no-axes-column','award','sparkles','backpack','feather','file-text']
export const esc=v=>String(v??'').replace(/[&<>"']/g,ch=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[ch]))
export const icon=(name,size=18)=>name?`<svg class="icon" width="${size}" height="${size}" aria-hidden="true"><use href="./assets/icons.svg#${name}"/></svg>`:''
export const button=(action,label,ico='',cls='',value='',attrs='')=>`<button type="button" class="${cls}" data-action="${action}" ${label?`aria-label="${esc(label)}"`:''} data-value="${esc(value)}" ${attrs}>${icon(ico)}${label?`<span>${esc(label)}</span>`:''}</button>`
export const ib=(action,ico,label,value='',attrs='')=>button(action,'',ico,'square',value,`title="${esc(label)}" aria-label="${esc(label)}" ${attrs}`)
function stepButtons(action,label,center,less,more){
  return `<span class="stepButtons">${ib(action,'minus','Уменьшить · '+label,-1,less?'':'disabled')}${center}${ib(action,'plus','Увеличить · '+label,1,more?'':'disabled')}</span>`
}
export function transferButtons(moves,name,label,value){
  const control=stepButtons('transferPoint',label,`<b>${value}</b>`,moves.some(m=>m.from===name),moves.some(m=>m.to===name))
  return `<span data-point="${esc(name)}" data-label="${esc(label)}">${control}</span>`
}
export const option=(key,label,cur,disabled=false)=>`<option value="${esc(key)}" ${String(key)===String(cur)?'selected':''} ${disabled?'disabled':''}>${esc(label)}</option>`
export const select=(key,label,cur,items,numeric=false)=>`<label class="field">${label?`<span>${esc(label)}</span>`:''}<span class="select"><select data-key="${key}" ${numeric?'data-number':''} aria-label="${esc(label||'Фильтр')}">${items.map(item=>Array.isArray(item)?option(item[0],item[1],cur,item[2]):option(item,item,cur)).join('')}</select>${icon('chevron-down',15)}</span></label>`
export const textField=(h,key,title,placeholder='',area=false,limit=6000)=>`<label class="field"><span>${title}</span>${area?`<textarea data-text="${key}" rows="3" maxlength="${limit}" placeholder="${esc(placeholder)}">${esc(h[key])}</textarea>`:`<input data-text="${key}" maxlength="70" value="${esc(h[key])}" placeholder="${esc(placeholder)}">`}</label>`
const byIndex=arr=>arr.map((x,i)=>[i,x])
const fieldset=(body,cls='')=>`<div class="fields ${cls}">${body}</div>`
const fact=(ico,value)=>`<span class="fact">${icon(ico,16)}${esc(value)}</span>`
export const info=(label,value)=>`<div class="info"><strong>${esc(label)}</strong> ${esc(value)}</div>`
const warn=msg=>`<p class="warning">${icon('circle-alert')}${esc(msg)}</p>`
const details=(title,body,open=false)=>`<details ${open?'open':''}><summary>${esc(title)}${icon('chevron-down')}</summary>${body}</details>`
export function link(key,label,rank){
  const entry=entryFor(key)
  label??=entry.name
  const title=Number.isInteger(rank)?label+' · '+rank+' ранг':
    (entry.pf&&entry.type===22&&entry.group==='Общая'||entry.cp2020&&entry.nameHint)?label:entry.name
  return `<button type="button" class="plain readLink" data-action="read" data-value="${esc(key)}" ${Number.isInteger(rank)?'data-magic-rank="'+rank+'" ':''}aria-haspopup="dialog" aria-label="Открыть описание — ${esc(title)}">${esc(label)} ${icon('book-open',14)}</button>`
}
const itemKeys=new Map(equipment.map(e=>[e.name.toLowerCase(),'equipment/'+e.id]))
const equipmentLink=name=>{
  const key=itemKeys.get(name.toLowerCase())
  return key?link(key,name):esc(name)
}
const packInfo=(label,items)=>`<div class="info"><strong>${label}</strong> ${items.split(/(, | и |; |\n)/).map(equipmentLink).join('')}</div>`
const specialKey=(j,g)=>g.article||j.special.path&&'class/'+j.c.id+'/'+j.special.path+'@'+g.value
const specialLinks=j=>j.special.choices.map(g=>{
  const key=specialKey(j,g)
  const detail=g.origin?.value?featLink(g.origin.value):g.cantrip?.spell?link('spells/'+g.cantrip.spell.id):''
  return (key?link(key,g.article?g.value:undefined):esc(g.value))+(detail?' — '+detail:'')
}).join(', ')
const title=(name,right='',tag='h2')=>`<div class="between"><${tag}>${esc(name)}</${tag}>${right}</div>`
const line='<div class="divider"><i></i></div>'
const badges=list=>`<div class="tags">${list.map(s=>`<span>${esc(s)}</span>`).join('')}</div>`
const lore=(d,h)=>`<ul>${[d.r.details?.[h.line],...d.r.traits].filter(Boolean).map(s=>`<li>${esc(s)}</li>`).join('')}</ul>`
export const topNav=()=>button('builder','Конструктор','hammer','','','title="Конструктор"')+button('step','Лист','scroll-text','',8,'title="Лист персонажа"')+button('library','Мои герои','users-round','','','title="Мои герои"')+button('reference','Справочник','book-open','','','title="Справочник (/)" aria-keyshortcuts="/"')
export const topActions=()=>ib('dice','dices','Бросить кости')+'<i></i>'+ `
  <a class="support" href="https://boosty.to/alvetor" target="_blank" rel="noopener noreferrer"
     aria-label="Поддержать проект на Boosty" title="Поддержать проект на Boosty · откроется в новой вкладке">
    <img src="./assets/support.svg" alt="" width="22" height="22"><span>Поддержать</span>
  </a>`+button('new','Новый герой','plus','primary')
export const introActions=(playing,pf)=>(playing?button('print','Печать / PDF','printer','glass'):
  button('random','Случайный герой','shuffle','glass')+button('import','Импорт JSON','upload','glass'))+
  (pf?'':button('checkHero','Проверить персонажа','badge-check','glass','','title="Проверить персонажа" aria-haspopup="dialog"'))+button('export','Экспорт','download','glass')
function activeHp(h,d){
  if(d.classic&&h.wild?.sheepHp)return {hp:h.wild.sheepHp,max:3,label:'Хиты овцы'}
  return d.classic&&d.shape?{hp:h.shape.hp,max:d.shape.hp,label:'Хиты облика'}:
    {hp:d.hp-h.damage,max:d.hp,label:'Хиты'}
}
export function sheetNav(h,d){
  const targets=[['top','Обзор','user'],['attacks','Атаки','swords'],['states','Состояния','shield'],['checks','Спасброски','dices'],['skills','Навыки','award'],
    ...(d.magic.sources.length?[['magic','Заклинания','sparkles']]:[]),['inventory','Снаряжение','backpack'],['features','Умения','stars'],
    ...(h.refs.some(k=>(d.classic?guide14.book:book).has(k))?[['refs','Памятки','bookmark']]:[]),['origin',d.classic?'Раса':'Вид','scan-face'],['notes','Заметки','feather']]
  const {hp,max}=activeHp(h,d),dead=isDead(h,d)
  const health=`<div class="quickHp">
    ${ib('spend','minus','Потратить хит','hp',!dead&&(hp||h.temp)?'':'disabled')}
    ${button('jump',hp+'/'+max+(h.temp?' +'+h.temp:''),'heart','plain','resources','title="Урон, лечение и ресурсы" aria-description="Ввести урон или лечение"')}
    ${ib('restore','plus','Восстановить хит','hp',dead||hp===max?'disabled':'')}
  </div>`
  const links=d.sheep?targets.filter(([key])=>['top','states','checks','skills','magic'].includes(key)):targets
  return health+'<div id="jumpLinks">'+links.map(([key,label,ico])=>button('jump',label,ico,'plain',key)).join('')+'</div>'
}
export const stepNav=(active,labels=steps,symbols=icons,order=Object.keys(labels).map(Number))=>`<div class="kicker">Этапы создания</div>${order.map(i=>`${i===8?'<hr>':''}<button data-action="step" data-value="${i}" ${i===active?'aria-current="step"':''}>${icon(symbols[i],20)}${labels[i]}${i===active?icon('chevron-right',17):''}</button>`).join('')}`

export function sprite(i,atlas=''){
  if(atlas==='classes'&&typeof i==='string'&&i.startsWith('job')){
    atlas='classes pfJob'
    i=Number(i.slice(3))
  }
  if(atlas!=='classes'&&i>=20){
    const tile=(i-20)*2+Number(atlas==='alternate')
    return `<span class="art speciesArt expansion ${atlas}" style="--x:${tile%6*20}%;--y:${Math.floor(tile/6)*100/3}%" aria-hidden="true"></span>`
  }
  if(atlas==='classes'&&i===13)i=7
  const cols=atlas.startsWith('classes')?4:5
  return `<span class="art ${cols===5?'speciesArt ':''}${atlas}" style="--x:${i%cols*100/(cols-1)}%;--y:${Math.floor(i/cols)*100/3}%" aria-hidden="true"></span>`
}
// Tiles follow the 2014 catalogue order, independent of the 2024 books.
const lineagePortraits14=['draconblood','ravenite','metallic','gem','chromatic','pallid','ghostwise','lotusden','winged','aquatic']
export function art14(i,atlas,line){
  if(['male','female'].includes(atlas)){
    const r=races14[i],sub=r?.sub[line]
    const portrait=sub?.source?lineagePortraits14.indexOf(sub.id):-1
    const tile=portrait<0?r?.portraitTile:portrait%5+(portrait>=5?10:0)+(atlas==='female'?5:0)
    if(tile!=null)return `<span class="art art14 art14-${portrait<0?'settings-'+atlas:'lineages'}" style="--x:${tile%5*25}%;--y:${Math.floor(tile/5)*100/3}%" aria-hidden="true"></span>`
    const original=r?.id==='gith'?(sub||r.sub[0]).id:sub?.source&&['duergar','deep-gnome','sea-elf','eladrin','shadar-kai'].includes(sub.id)?sub.id:r?.legacyOf
    if(original)i=races14.findIndex(x=>x.id===original)
  }
  if(races14[i]?.source==='MPMM'&&['male','female'].includes(atlas)){
    const r=races14[i],tile=i-multiverseStart14
    if(r.id==='genasi'&&r.sub[line]&&r.sub[line].id!=='fire'){
      const column=['air','earth','water'].indexOf(r.sub[line]?.id)
      return `<span class="art art14 art14-genasi" style="--x:${column*50}%;--y:${atlas==='male'?100:0}%" aria-hidden="true"></span>`
    }
    return `<span class="art art14 art14-mpmm-${atlas}" style="--x:${tile%6*20}%;--y:${Math.floor(tile/6)*25}%" aria-hidden="true"></span>`
  }
  if(atlas==='class'&&i===12||i===9&&['male','female'].includes(atlas)){
    const tile=atlas==='class'?0:atlas==='male'?1:2
    return `<span class="art art14 art14-tce" style="--x:${tile*50}%;--y:0%" aria-hidden="true"></span>`
  }
  const cover=atlas==='reference'||atlas==='mm'||atlas==='backgrounds'||atlas==='feats'
  const cols=atlas==='backgrounds'?5:cover||atlas==='class'?4:3,rows=atlas==='reference'?2:atlas==='mm'||atlas==='backgrounds'?4:3
  const x=i%cols*100/(cols-1),y=Math.floor(i/cols)*100/(rows-1)
  return `<span class="${cover||atlas==='dmg'?'cover':'art'} art14 art14-${atlas}" style="--x:${x}%;--y:${y}%" aria-hidden="true"></span>`
}
export function backgroundArt14(source){
  const tile=backgroundBooks14.findIndex(([code])=>code===source)
  return tile<0?art14(5,'reference'):art14(tile,'backgrounds')
}
const portraitAtlas=(race,style)=>style===originalPortraitStyle(race)?'':'alternate'
const portraitMode=h=>h.portrait&&!h.portraitHidden?'custom':h.portraitStyle
export function standardPortrait(i,style){
  if(i==='leshy')return `<span class="art leshy" style="--x:${style==='female'?100:0}%" aria-hidden="true"></span>`
  if(typeof i==='string'&&i.startsWith('folk')){
    const tile=Number(i.slice(4))*2+Number(style==='female')
    return `<span class="art pfArt" style="background-image:url(assets/pf2-folk-5.webp);--cols:6;--rows:6;--x:${tile%6*20}%;--y:${Math.floor(tile/6)*20}%" aria-hidden="true"></span>`
  }
  if(typeof i==='string'&&i.startsWith('pf')){
    const tile=Number(i.slice(2)),atlas=1+Math.floor(tile/8),rows=atlas===4?2:4
    const col=tile%2*2+Number(style==='female'),row=Math.floor(tile%8/2)
    return `<span class="art pfArt" style="background-image:url(assets/pf2-folk-${atlas}.webp);--rows:${rows};--x:${col*100/3}%;--y:${row*100/(rows-1)}%" aria-hidden="true"></span>`
  }
  return sprite(i,portraitAtlas(i,style))
}
export const portrait=(h,style=portraitMode(h))=>style==='custom'?`<img src="${esc(h.portrait)}" alt="">`:
  isCP(h)?icon('scan-face',30):
  isRed(h)?icon(roles[h.role][2],28):is14(h)?art14(h.race,style,h.line):standardPortrait(isPF(h)?peoples[h.ancestry].art:raceCatalog(h)[h.race].art??h.race,style)
export function portraitChoices(h){
  const options=[['male','Мужской'],['female','Женский']]
  if(h.portrait)options.push(['custom','Свой'])
  return `<div class="portraitChoices" role="group" aria-label="Портрет героя">${options.map(([style,name])=>
    `<button type="button" data-action="portraitStyle" data-value="${style}" aria-pressed="${portraitMode(h)===style}" aria-label="${name} портрет"><span class="portraitSample">${portrait(h,style)}</span>${name}</button>`
  ).join('')}</div>`
}
export const nameOf=h=>h.name.trim()||'Без имени'
export const levelControl=h=>`<div class="level">${ib('level','minus','Понизить уровень',-1,h.level===1?'disabled':'')}<label><span>${h.level} уровень</span><select data-key="level" data-number aria-label="Уровень">${Array.from({length:20},(_,i)=>option(i+1,i+1,h.level)).join('')}</select></label>${ib('level','plus','Повысить уровень',1,h.level===20?'disabled':'')}</div>`
export function combat(d,h,interactive=false){
  const {hp,max,label}=activeHp(h,d)
  const stats=[['shield','КЗ',d.ac],['heart',label,hp+' / '+max],['zap','Инициатива',sign(d.initiative)],['footprints','Скорость',d.speed+' фт.']]
  const slots=d.magic.slotPools
  const count=key=>slots.reduce((total,p)=>total+p[key],0)
  if(slots.length)stats.push(['sparkles','Ячейки',count('left')+'/'+count('max')])
  return '<div class="combat">'+stats.map(([ico,txt,value],i)=>{
    const body=icon(ico,18)+'<b>'+value+'</b><small>'+(i===2&&!interactive?'Иниц.':txt)+'</small>'
    if(interactive&&i===2)return '<button class="plain" data-action="initiative" aria-label="Бросить инициативу">'+body+'</button>'
    if(interactive&&i===1)return '<button class="plain" data-action="jump" data-value="resources" aria-label="Перейти к хитам">'+body+'</button>'
    if(interactive&&i===4)return '<button class="plain" data-action="slotDetails" aria-label="Ячейки по уровням · '+value+'">'+body+'</button>'
    return '<div>'+body+'</div>'
  }).join('')+'</div>'
}
export const attributes=d=>`<div class="attributes">${short.map((k,i)=>`<button data-action="test" data-value="${i}" title="Проверка — ${abilities[i]}"><small>${k}</small><b>${d.scores[i]}</b><span>${sign(d.mods[i])}</span></button>`).join('')}</div>`
export function summary(h,d){
  return `<div class="identity"><button class="portrait" data-action="edit" aria-label="Изменить портрет и имя">${portrait(h)}<em>${icon('image-plus',16)}</em></button>
    <button class="plain hero-name" data-action="edit"><span>${esc(nameOf(h))}</span>${icon('pencil',15)}</button>
    <p>${d.r.name}<i></i>${d.c.name}</p>${levelControl(h)}</div>
    ${line}${combat(d,h)}<div class="sideStats">${attributes(d)}
    <div class="between prof"><span>${icon('eye',16)} Пассивное Восприятие</span><b>${d.passive[0]}</b></div>
    <div class="between prof"><span>Бонус владения</span><b>${sign(d.pb)}</b></div>
    ${button('step','Лист персонажа','scroll-text','primary wide',8)}</div>`
}
function gallery(h,job,filter=1){
  const base=job?classes:species,extra=job?wowJobs:wowFolk
  const catalog=job?jobCatalog(h):raceCatalog(h),index=job?h.job:h.race
  function cards(list,action){
    return '<div class="gallery">'+list.map((x,i)=>{
      const active=list===catalog&&index===i
      if(list===extra&&!h.wow&&!active)return ''
      if(list===species&&(filter===0&&i>=10||filter===2&&i<10))return ''
      const art=x.art??i
      return `<button type="button" class="card ${x.name.length>12?'long':''}" aria-pressed="${active}" data-action="${action}" data-value="${i}">${sprite(art,job?'classes':portraitAtlas(art,h.portraitStyle))}<strong>${x.name.replace("Драконо","Драконо<wbr>")}</strong>${active?`<i>${icon('check',14)}</i>`:''}</button>`
    }).join('')+'</div>'
  }
  const normal=cards(base,job?'job':'race')
  if(!h.wow&&catalog!==extra)return normal
  return `<section class="wowChoices"><h3>${h.wow?'Азерот':'Выбрано из Азерота'}</h3>${cards(extra,job?'wowJob':'wowRace')}</section>
    <section class="wowChoices"><h3>D&amp;D 5e24</h3>${normal}</section>`
}
function raceStep(h,d,ui){
  const r=d.r
  const filter=select('filter','',ui.filter,[[0,'Книга игрока'],[1,'Все виды'],[2,'Дополнения']],true)
  return `<div class="between speciesHeading"><h2>Выберите вид</h2>${filter}${portraitChoices(h)}</div>`+
    gallery(h,false,ui.filter)+
    line+title(r.name,link(speciesKey(r),'О виде'),'h3')+
    `<div class="facts">${fact('ruler',d.size)}${fact('footprints',d.speed+' фт.') }${d.dark?fact('moon','Тёмное зрение '+d.dark+' фт.'):''}</div><p>${r.story}</p>`+
    fieldset((r.options?select('line',r.lineage,h.line,byIndex(r.options),true):'')+
      (r.sizes?select('size','Размер',d.size,['Средний','Маленький']):'')+
      (r.id==='reborn'?select('choices.rebornWard','Сопротивление',h.choices.rebornWard||'Некротический',['Некротический','Холод','Яд']):'')+
      (r.id==='human'?select('origin','Черта происхождения',h.origin,d.humanOrigins):'')+
      (r.spells?select('choices.innate','Характеристика магии',d.magic.sources.find(s=>s.key==='innate').stat,[3,4,5].map(i=>[i,abilities[i]]),true):''))+
    (r.id==='human'?featLink(h.origin):'')+details('Особенности вида',lore(d,h),true)
}
const classFeatures=d=>`<div class="features">${d.features.map(([l,name,id])=>`<div><small>${l} ур.</small>${link(classFeatureKey(d.c,id),name)}</div>`).join('')}</div>`
const orderNames={cleric:['Защитник','Чудотворец'],druid:['Страж','Ведун']}
const rows=d=>Object.entries(d.row).map(([k,v])=>info(k,v)).join('')
function specialFields(j){
  return fieldset(j.special.choices.map(g=>{
    const field=select('choices.'+g.key,g.label,g.value,g.options)
    const choice=g.origin||g.cantrip
    if(!choice)return field
    const {key,value,options}=choice
    const label=g.origin?'Черта происхождения':choice.label
    const prompt=g.origin?'Выберите черту':options.length?'Выберите заговор':'Нет подходящих заговоров'
    return '<div class="fields two lesson">'+field+
      select('choices.'+key,label+' · '+g.label,value,[['',prompt],...options])+
      (!options.length&&g.cantrip?button('warlockCantrips','Выбрать заговоры колдуна','book-open','small'):'')+'</div>'
  }).join(''),'two')
}
function careerPanel(h,d){
  const label=c=>c.name+(c.path?' (WoW)':'')
  const summary=d.jobs.map(j=>label(j.c)+' '+j.levels).join(' · ')
  const choices=level=>levelChoices(h,d,level).map(c=>{
    const reason=classRequirement(c,d.scores)
    return [jobKey(c),label(c)+(reason?' · '+reason:'')]
  })
  const slots=Array.from({length:h.level-1},(_,i)=>select('track.'+(i+2),(i+2)+' уровень',h.path[i]||jobKey(d.c),choices(i+2))).join('')
  const extra=d.jobs.slice(1).map(j=>`<div class="source">${title(label(j.c)+' · '+j.levels+' ур.',link(j.c.path||'class/'+j.id,'О классе'),'h3')}
    ${fieldset((j.sub?select('choices.sub_'+j.id,j.c.heroic?'Специализация':'Подкласс',j.subclass,byIndex(j.c.sub.map(s=>s.name)),true):'')+
      (j.styles?select('choices.style_'+j.id,'Боевой стиль',j.style,j.styles):'')+
      (orderNames[j.id]?select('choices.order_'+j.id,'Орден',h.choices['order_'+j.id]||0,byIndex(orderNames[j.id]),true):''))}
    ${azerothPanel(d,'builder',j)}${specialFields(j)}${specialLinks(j)}
    ${classFeatures(j)}</div>`).join('')
  return `<div class="career"><div class="between"><strong>${esc(summary)}</strong>${link('mechanics/character-advancement-and-multiclassing','Правила')}</div>
    ${d.warnings.map(warn).join('')}
    <details${h.path.length?' open':''}><summary>Мультиклассирование</summary>
      <p>Первый уровень определяет стартовые владения, спасброски и комплект. Выберите класс для каждого следующего уровня. Требования проверяются в порядке получения уровней.</p>
      ${h.wow||d.jobs.some(j=>j.c.path)?'<p>У классов с одной базовой таблицей выбирается один вариант. Например, можно взять Паладина или Рыцаря смерти.</p>':''}
      ${slots?fieldset(slots,'two'):''}
      ${h.level<20?fieldset(select('track.'+(h.level+1),'Добавить уровень','',[['','Выберите класс'],...choices(h.level+1)])):''}
    </details>${extra}</div>`
}
const shamanPaths={'Путь стихий':'Стихии','Путь духовного хранителя':'Совершенствование','Путь Мирового древа':'Исцеление'}
function heroicPanel(d,mode){
  const {c,sub,level}=d
  const origin=c.evoker?'Драктир':'Ночной эльф, эльф крови или Бездны'
  const hint=mode==='builder'?`<small>Обычно начинают с 3-го уровня. ${origin}. Другой вид согласуйте с Мастером.</small>`:''
  const style=d.style==='Воин Бездны'?info('Воин Бездны','2 заговора Колдуна на Мудрость. При повышении уровня можно заменить один.'):''
  const benefits=c.evoker?(sub?info('Драконья устойчивость','+'+level+' к максимуму хитов · без доспехов КЗ 10 + Лов + Хар'):''):
    (mode==='builder'?info('Фокусировка','Магическая'):'')+style+
    (sub?info('Зрение','Слепое 10 фт.'+(level>=18?' · Истинное 30 фт.':'')):'')+
    (level>=7?info('Пытка','Отмеченная цель атакует остальных с Помехой. Раз за ход при попадании по ней оружием или заклинанием Следопыта дайте −1к4 к следующему спасброску или нанесите ещё 1к8 Огнём.'):'')
  const spells=sub?.gifts.filter(([l])=>l<=level).map(([,id])=>link('spells/'+id)).join(', ')
  const gifts=spells?`<div class="info"><strong>Всегда подготовлены · ${esc(sub.name)}</strong> ${spells}</div>`:''
  return hint||benefits||gifts?`<div class="wowPanel">${hint}${benefits}${gifts}</div>`:''
}
function azerothPanel(d,mode,job=d.jobs[0]){
  const {c,sub}=job
  const pet=job.pet&&d.pet
  if(c.heroic)return heroicPanel({c,sub,level:job.levels,style:job.style||d.style},mode)
  if(c.shaman&&sub){
    const spec=shamanPaths[sub.name]
    return `<div class="wowPanel">${spec?info('Специализация',spec):''}
      <div class="between wrapRow">${link(c.path+'#feature.totems','Тотемы шамана')}<small>Бонусное действие · 10 фт.</small></div>
      <small>КЗ 10 · 1 хит · 1 мин. В конце вашего хода · эманация 30 фт.</small>
      ${shamanTotems.map(([name,text])=>mode==='paper'?info(name,text):details(name,'<p>'+esc(text)+'</p>')).join('')}</div>`
  }
  if(!pet)return c.hunter&&sub?.name==='Охотник'?info('Специализация','Стрельба'):''
  const {family,form,beast,benefit,speedBonus,level}=pet
  const spec=pet.bond?'Чувство зверя':'Выживание'
  const familyField=mode==='builder'?select('choices.classPet','Семейство',family.name,hunterFamilies.map(f=>f.name)):''
  const formField=mode==='builder'&&family.forms.length>1?select('choices.classPetForm','Облик',form,family.forms.map(k=>[k,beasts[k].name])):''
  const range=benefit&&mode!=='paper'?select('choices.classPetRange','Расстояние до спутника',pet.nearby?'near':'far',[['near','В пределах 60 фт.'],['far','Дальше 60 фт. или отсутствует']]):''
  return `<div class="wowPanel">
    <div class="between wrapRow">${link(c.path+'/pets','Первичный спутник')}${link(beast.key)}</div>
    ${mode==='builder'?fieldset(select('choices.classHunter','Специализация',spec,['Чувство зверя','Выживание'])+familyField,'two')+formField:info(spec,family.name)}
    ${mode==='builder'&&family.name.includes('*')?warn('Необычное семейство. Нужно особое обучение для приручения.'):''}
    <div class="facts">${fact('shield','КЗ '+pet.ac)}${fact('heart',pet.hp+' хитов')}${fact('footprints',(beast.walk+speedBonus)+' фт. · '+beast.move+' '+(beast.speed+speedBonus)+' фт.')}</div>
    ${info('Удар зверя',sign(pet.attack)+' · '+pet.damage+(form==='sea'?' · Сл '+pet.dc:'')+(level>=11?' · два удара':''))}
    ${mode==='paper'?info('Мастерство',pet.mastered?family.mastery:'Не выбрано'):details((pet.mastered?'Мастерство активно':'Мастерство не выбрано')+' · '+family.mastery,'<p>'+esc(petMastery[family.slug])+'</p>')}
    ${mode==='builder'?'<small>В разделе «Владения» можно заменить одно оружейное мастерство на «'+esc(family.training)+'».</small>':''}
    ${range}
    ${benefit?info(family.spec,pet.nearby?benefit.text:'Специализация приостановлена.')+
      (pet.nearby?'<div class="info">'+link(benefit.key)+' · раз за долгий отдых</div>':''):pet.bond?'<small>С 6-го уровня вместо Вездеходности · '+esc(family.spec)+'</small>':''}
  </div>`
}
function classStep(h,d){
  const c=d.c
  const branch=d.sub&&'class/'+c.id+'@'+d.sub.name
  const domain=d.sub&&'class/'+c.id+'#'+d.sub.features[0][2]
  const subclass=book.has(branch)?branch:book.get(domain)?.wow?domain:c.path
  return title('Выберите класс',levelControl(h))+gallery(h,true)+
    line+(c.path?'<p>Азерот · используется таблица класса «'+esc(c.baseName)+'». Особенности специализации сверяйте по карточке класса.</p>':'')+careerPanel(h,d)+line+title(c.name,link(c.path||'class/'+c.id,'О классе'),'h3')+
    `<div class="facts">${fact('heart','Кость хитов к'+c.die)}${fact('stars',c.primary)}</div>`+
    info('Владение спасбросками',d.saveProfs.map(i=>abilities[i]).join(', ')||'—')+info('Доспехи',d.armor)+info('Оружие',d.arms)+
    fieldset((d.sub?select('subclass',c.heroic?'Специализация':'Подкласс',h.subclass,byIndex(c.sub.map(s=>s.name)),true):'')+
    (d.style?select('style','Боевой стиль',d.style,d.combatStyles):'')+
    (d.extraStyle?select('choices.extraStyle','Дополнительный боевой стиль',d.extraStyle,d.extraStyles):'')+
    d.saveChoices.map(g=>select('choices.'+g.key,g.label,g.value,g.options.map(i=>[i,abilities[i]]),true)).join('')+
    (orderNames[c.id]?select('order',c.id==='cleric'?'Божественный орден':'Природный орден',h.order,byIndex(orderNames[c.id]),true):''))+
    azerothPanel(d,'builder')+specialFields(d)+
    (d.sub?link(subclass,c.heroic?'Все специализации и заклинания':'О подклассе'):'')+
    (d.activeStyles.length?`<div class="info"><strong>Боевой стиль</strong> ${d.activeStyles.map(featLink).join(', ')}</div>`:'')+
    (d.special.choices.length?`<div class="info">${d.special.path?link('class/'+c.id+'/'+d.special.path,'Правила выбора')+' · ':''}${specialLinks(d)}</div>`:'')+
    (d.sub?'':'<p class="muted">'+(c.heroic?'Специализация станет доступна':'Подкласс станет доступен')+' на 3-м уровне.</p>')+
    replicaPanel(d)+(d.wildShape?details('Известные облики · '+d.wildShape.known.length,formChoices(d.wildShape)):'')+
    details('Умения на текущем уровне',rows(d)+classFeatures(d),true)+
    textField(h,'notes','Дополнительные классовые выборы','Дополнительные умения и заметки для игры',true)
}
const featLink=name=>{
  const key=featKey(name)
  return key?link(key,name):esc(name)
}
const featInfo=name=>`<div class="info"><strong>${featLabel(name)}</strong> ${featLink(name)}</div>`
export const formSelect=(name,label,cur,items)=>`<label class="field"><span>${label}</span><span class="select"><select name="${name}">${items.map(row=>Array.isArray(row)?option(row[0],row[1],cur):option(row,row,cur)).join('')}</select>${icon('chevron-down',15)}</span></label>`
const formDescription=value=>`<label class="field"><span>Описание</span><textarea rows="3" name="description" maxlength="3000">${esc(value)}</textarea></label>`
const formSave=label=>`<div role="alert" class="formError"></div><div class="modalFoot"><button class="primary wide">${label}</button></div>`
export function backgroundForm(h,d){
  const b=h.customBg||d.b
  return `<form id="customBackground">
    <label class="field"><span>Название</span><input name="name" maxlength="80" required value="${esc(h.customBg?.name)}" placeholder="Например, Хранитель маяка"></label>
    ${formDescription(b.description)}
    <h3>Характеристики</h3><p>Выберите три разные характеристики. Бонусы +2 и +1 или три раза по +1 распределяются на шаге «Характеристики».</p>
    <div class="statChoices">${abilities.map((name,i)=>`<label><input type="checkbox" name="stat" value="${i}" ${b.stats.includes(i)?'checked':''}>${name}</label>`).join('')}</div>
    ${fieldset(b.skills.map((s,i)=>formSelect('skill','Навык '+(i+1),s,skills.map(k=>[k,skillLabel(k)]))).join(''))}
    ${formSelect('tool','Инструмент',backgroundTools.includes(b.tool)?b.tool:'Ремесленные инструменты',backgroundTools)}
    ${formSelect('feat','Черта происхождения',b.feat.split(' (')[0],origins)}
    <label class="field"><span>Снаряжение и золото</span><textarea name="gear" rows="2" maxlength="600" placeholder="50 ЗМ">${esc(h.customBg?.gear)}</textarea></label>
    <small>Укажите предметы через запятую, а сумму в конце, например «Фонарь, 20 ЗМ». По умолчанию герой получает 50 ЗМ.</small>
    ${formSave('Сохранить и выбрать')}</form>`
}
const backgroundLink=b=>b.id?link('backgrounds/'+b.id):esc(b.name)
function bgStep(h,d,ui){
  const b=d.b
  const filter=ui.world||''
  const books={PH24:'Книга игрока',EFA:'Эберрон',AU:'Arcana Unleashed',FRHoF:'Герои Фаэруна',RTW:'Равенлофт',ABH:'Книга голода Астариона',LFL:'Лорвин'}
  const all=backgrounds.map((b,i)=>[b,i])
  if(h.customBg)all.unshift([h.customBg,-1])
  const available=all.filter(([x])=>(!filter||x.source===filter)&&
    (!ui.bgStat||x.stats.includes(Number(ui.bgStat)))&&(!ui.bgSkill||x.skills.includes(ui.bgSkill))&&
    (!ui.bgFeat||backgroundFeats(x).includes(ui.bgFeat)))
  const featNames=[...new Set(all.flatMap(([b])=>backgroundFeats(b)))].sort((a,b)=>a.localeCompare(b,'ru'))
  return title('Предыстория',button('customBg','Своя предыстория','plus','small'))+
    fieldset(select('world','Источник',filter,[['','Все предыстории'],...Object.entries(books)])+
      select('bgStat','Характеристика',ui.bgStat||'',[['','Все характеристики'],...byIndex(abilities)])+
      select('bgSkill','Навык',ui.bgSkill||'',[['','Все навыки'],...skills.map(s=>[s,skillLabel(s)])])+
      select('bgFeat','Черта',ui.bgFeat||'',[['','Все черты'],...featNames]),'two')+
    `<div class="between"><small>Найдено · ${available.length} из ${all.length}</small>${button('resetBg','Сбросить фильтры','','small')}</div>
    <div class="bgList">${available.map(([x,i])=>button('bg',x.name,h.bg===i?'check':'',h.bg===i?'picked':'',i,`aria-pressed="${h.bg===i}"`)).join('')||'<p>Совпадений нет.</p>'}</div>`+
    line+title(b.name,b.id?link('backgrounds/'+b.id,'Подробнее'):button('customBg','Изменить','pencil','small'),'h3')+(b.description?info('Описание',b.description):'')+info('Характеристики',b.stats.map(i=>abilities[i]).join(', '))+
    info('Навыки',b.skills.map(skillLabel).join(', '))+info('Инструменты',b.tool)+
    (d.r.id==='wow/human'?select('choices.wowOrigin','Черта Азерота',h.choices.wowOrigin||'', [['','Из предыстории'],...wowFeats.filter(f=>f.kind==='origin').map(f=>f.name)]):'')+
    (b.darkGift?select('choices.darkGift','Стартовая черта или Тёмный дар',d.traits[0],backgroundFeats(b)):'')+featInfo(d.traits[0])+
    info('Снаряжение',b.gear+(b.gear==='50 ЗМ'?'':' или 50 ЗМ'))
}
const rewardChecks=(key,labels,selected=[])=>'<div class="statChoices">'+labels.map(([value,name])=>
  `<label><input type="checkbox" name="${key}" value="${esc(value)}" ${selected.includes(value)?'checked':''}>${esc(name)}</label>`).join('')+'</div>'
const spellMatches=(s,cls,level)=>(!cls||s.classes.includes(cls))&&(level==null||level===''||s.level===Number(level))
function spellFilters(pool,ui){
  const cls=[['','Все классы'],...[...new Set(pool.flatMap(s=>s.classes))].sort((a,b)=>a.localeCompare(b,'ru'))]
  const levels=[['','Все уровни'],...[...new Set(pool.map(s=>s.level))].sort((a,b)=>a-b).map(n=>[n,n?n+' ур.':'Заговоры'])]
  const field=(k,label,options)=>ui?select(k,label,ui[k]??'',options):formSelect(k,label,'',options)
  return fieldset(field('spellClass','Класс',cls)+field('spellLevel','Уровень заклинания',levels),'two')
}
export function rewardSpellOptions(query='',picked=[],cls,level,wow=false){
  const matches=spellSearch(query)
  return (wow?[...spells,...wowSpells]:spells).filter(s=>!picked.includes(s.id)&&spellMatches(s,cls,level)&&matches(s))
    .map(s=>option(s.id,(s.level?s.level+' ур.':'Заговор')+' · '+spellResultTitle(s,query)+(s.wow?' · WoW':''))).join('')
}
export function rewardSpellRow(id,mode='daily'){
  const s=book.get('spells/'+id)?.spell
  if(!s)return ''
  return `<div class="giftSpell"><input type="hidden" name="spell" value="${esc(id)}">
    <div class="between"><strong>${esc(s.name)} · ${s.level?s.level+' ур.':'Заговор'}</strong>${ib('dropGiftSpell','trash-2','Убрать · '+s.name)}</div>
    ${s.level?formSelect('mode','Сотворение',mode,Object.entries(spellModes)):'<input type="hidden" name="mode" value="will">'}</div>`
}
export function rewardForm(r,wow=false){
  const list=[...feats,...wowFeats.filter(f=>wow||r?.feat===f.name)].sort((a,b)=>a.name.localeCompare(b.name,'ru')).map(f=>[f.name,f.name+' · '+featLabel(f.name)+(wowFeats.includes(f)?' · WoW':'')])
  return `<form id="campaignReward" data-id="${esc(r?.id)}">
    ${formSelect('feat','Черта',r?.feat||'',[['','Своя черта или бонус'],...list])}
    <label class="field customOnly" ${r?.feat?'hidden':''}><span>Название</span><input name="name" maxlength="100" placeholder="Например, Дар хранителя" value="${esc(r&&!r.feat?r.name:'')}"></label>
    ${formDescription(r?.description)}
    <div class="customOnly" ${r?.feat?'hidden':''}>
      ${fieldset(formSelect('ability','Характеристика',r?.ability??-1,[[-1,'Без повышения'],...byIndex(abilities)])+
        `<label class="field"><span>Повышение</span><input name="increase" type="number" min="1" max="30" value="${r?.increase||1}" ${r?.increase?'':'disabled'}></label>`)}
      <h3>Владение навыками</h3>${rewardChecks('trained',skills.map(k=>[k,skillLabel(k)]),r?.trained)}
      <h3>Владение спасбросками</h3>${rewardChecks('saves',byIndex(abilities),r?.saves)}
      <h3>Заклинания</h3>
      ${formSelect('stat','Характеристика магии',r?.stat??3,byIndex(abilities))}
      <div id="giftSpells">${(r?.spells||[]).map(s=>rewardSpellRow(s.id,s.mode)).join('')}</div>
      ${spellFilters(wow?[...spells,...wowSpells]:spells)}
      <label class="field"><span>Найти заклинание</span><input type="search" name="spellSearch" placeholder="Название на русском или английском"></label>
      <div id="giftSpellHint" role="status" hidden></div>
      <div class="row giftPick"><select name="spellChoice" aria-label="Заклинание">${rewardSpellOptions('',r?.spells?.map(s=>s.id),'','',wow)}</select>${button('addGiftSpell','Добавить заклинание','plus','small')}</div>
    </div>
    <p>Дополнительный бонус суммируется с остальными эффектами черты.</p>
    ${formSelect('target','Дополнительный бонус',r?.target||'',[['','Без бонуса'],...Object.entries(rewardTargets)])}
    <label class="field" ${r?.target?'':'hidden'}><span>Величина бонуса или штрафа</span><input name="value" type="number" min="-999" max="999" value="${r?.value||1}"></label>
    ${formSave(r?.id?'Сохранить':'Добавить награду')}</form>`
}
function featOption(f,a){
  const reason=a.blocked.get(f.name)
  return [f.name,[f.name,wowFeats.includes(f)&&'WoW',reason].filter(Boolean).join(' · '),!!reason&&f!==a.feat]
}
const advanceFields=(a,label)=>a.changes.map(x=>select('choices.'+x.key,'Бонус +1',x.value,x.available.map(i=>[i,abilities[i]]),true)).join('')+
  [a.variant,a.secondary].filter(Boolean).map(v=>select('choices.'+v.key,v.label+' · '+label,v.value,[['','Выберите вариант'],...v.options])).join('')
function rewards(h,d,paper=false){
  if(paper&&!h.rewards.length)return ''
  return '<h4>Награды мастера</h4>'+h.rewards.map(r=>{
    const advance=d.advances.find(a=>a.reward===r)
    const effects=rewardDetails(r)
    return `<div class="campaignGift"><div class="between"><strong>${r.feat?featLink(r.feat):esc(r.name)}</strong>
      ${paper?'':`<div class="row">${ib('reward','pencil','Изменить · '+r.name,r.id)}${ib('removeReward','trash-2','Убрать · '+r.name,r.id)}</div>`}</div>
      ${effects.map(x=>info('',x)).join('')}
      ${paper?[advance?.variant,advance?.secondary].filter(v=>v?.value).map(v=>info(v.label,v.value)).join(''):''}
      ${r.spells?.length?`<div class="info"><strong>Заклинания · ${short[r.stat]}</strong> ${r.spells.map(s=>link('spells/'+s.id)).join(', ')}</div>`:''}
      ${advance&&!paper?fieldset(advanceFields(advance,'награда')):''}</div>`
  }).join('')+(paper?'':button('reward','Добавить черту или бонус','plus','small wide'))
}
function scoreInput(h,i,name,v){
  const key='scores.'+i
  if(h.mode==='manual'){
    const input=`<input type="number" inputmode="numeric" aria-label="${name}" min="1" max="30" value="${v}" data-key="${key}" data-number>`
    return stepButtons('scorePoint',name,input,v>1,v<30)
  }
  const choices=scoreChoices(h,i)
  const options=h.mode==='buy'?buyScores:[...choices].reverse()
  const picker=`<span class="select"><select data-key="${key}" data-number aria-label="${name}">${options.map(n=>option(n,n,v,!choices.includes(n))).join('')}</select>${icon('chevron-down',14)}</span>`
  return stepButtons('scorePoint',name,picker,v>choices[0],v<choices.at(-1))
}
function statsStep(h,d){
  const buy=h.mode==='buy', manual=h.mode==='manual', phb=h.mode==='phb', fixed=h.mode==='auto'||phb, roll=h.mode==='roll'
  const recommendation=phbArray(d.c)?[['phb','По рекомендации PHB 2024']]:[]
  return title('Характеристики')+fieldset(select('mode','Способ распределения',h.mode,[['auto','Автоматически · Кузница'],...recommendation,['standard','Стандартный набор'],['buy','Покупка за 27 очков'],['roll','Броски 4к6'],['manual','Вручную']])+
    (buy?`<b>Осталось очков — ${27-points(h.scores)}</b>`:roll?button('rollStats','Перебросить','dices'):''))+
    `<p>${phb?'Стандартный набор для класса «'+esc(d.c.name)+'» из '+link('newbie/character-creation','главы 2 PHB 2024')+'. Бонусы предыстории выбираются отдельно.':fixed?'Кузница распределяет стандартный набор по приоритетам класса.':buy?'Значения от 8 до 15. Повышение до 14 или 15 стоит два очка.':manual?'Введите базовые значения до применения бонусов.':(roll?'Для каждого значения берём три лучших кубика из четырёх. ':'')+'«−» и «+» меняют число местами с ближайшим в наборе. Можно выбрать число из списка.'}</p>
    <div class="scoreTable${fixed?'':' editableScores'}"><div><span>Параметр</span><span>База</span><span>Бонус</span><span>Итог</span><span>Мод.</span></div>${abilities.map((name,i)=>{
      const v=d.base[i], inc=d.scores[i]-v
      const input=fixed?v:scoreInput(h,i,name,v)
      return `<div><strong>${name}</strong><span>${input}</span><span>${sign(inc)}</span><b>${d.scores[i]}</b><b>${sign(d.mods[i])}</b></div>`
    }).join('')}</div><div id="scoreExtras">${scoreExtras(h,d)}</div>`
}
export function scoreExtras(h,d){
  return line+title('Бонусы предыстории','','h3')+
    fieldset(select('scheme','Схема',h.scheme,[['pair','+2 и +1'],['triple','+1, +1 и +1']])+
    (h.scheme==='pair'?[2,1].map(n=>select('plus'+n,'Бонус +'+n,h['plus'+n],d.b.stats.map(i=>[i,abilities[i]]),true)).join(''):''))+
    (d.advances.some(a=>!a.reward)?line+title('Черты по уровням','','h3')+'<p>Для недоступных черт указаны требования на момент повышения. Особые условия кампании уточните у ведущего.</p>':'')+
    d.advances.filter(a=>!a.reward).map(a=>fieldset(select('choices.feat'+a.level,a.level+' уровень'+(h.path.length?' · '+a.job+' '+a.classLevel:''),a.feat.name,a.options.map(f=>featOption(f,a)))+
    advanceFields(a,a.level+' ур.'))+
    featLink(a.feat.name)+(a.blocked.has(a.feat.name)?warn(a.blocked.get(a.feat.name)):'')).join('')+line+rewards(h,d)
}
function adjustmentPanel(h){
  const entries=Object.entries(h.adjustments)
  if(!entries.length)return ''
  return details('Поправки LongStoryShort',entries.map(([key,value])=>`<div class="between">${info(adjustmentLabels[key],adjustmentValue(key,value))}
    ${button('resetAdjustment','По правилам','rotate-ccw','small',key,'aria-description="Убрать поправку для поля '+adjustmentLabels[key]+'"')}</div>`).join('')+
    '<p>Перечисленные владения взяты из файла и заменяют выбор Кузницы. Числа прибавлены к расчёту.</p>'+
    button('resetAdjustments','Вернуть авторасчёт','rotate-ccw','small'))
}
function importedList(h,key,label){
  const values=h.adjustments[key]
  if(!values)return ''
  const taken=key==='known'?values.map(languageName):values
  const available=proficiencyOptions[key].filter(name=>!taken.includes(name))
  const choice=s=>key==='known'&&s!=='Общий'&&proficiencyOptions.known.includes(s)?[s,s+(commonLanguages.includes(s)?' · обычный':' · редкий')]:s
  const fields=values.map((name,i)=>select(key+'.'+i,label+' '+(i+1),name,[[name,name],...available.map(choice),['','Убрать из списка']]))
  if(available.length&&values.length<100)fields.push(select(key+'.'+values.length,'Добавить '+label.toLowerCase(),'',[
    ['','Выберите из списка',true],...available.map(choice)]))
  return fields.join('')
}
export function pointMoves(h,d){
  const {groups,trained,expert,fixed}=d.prof
  const moves=[]
  for(const {key,label,value:from,options,skillGroup} of groups){
    if(!skillGroup||!skills.includes(from)||h.adjustments[skillGroup])continue
    const mastery=skillGroup==='expert'
    if(!mastery&&(fixed.includes(from)||expert.includes(from)))continue
    for(const to of options){
      if(!skills.includes(to)||expert.includes(to)||trained.includes(to)!==mastery)continue
      moves.push({key:'choices.'+key,from,to,source:label})
    }
  }
  return moves
}
function profStep(h,d){
  const p=d.prof
  const languages=`<h3>Языки</h3><p>${link('mechanics/languages','Два обычных языка')} на выбор. Дополнительные языки могут быть редкими.</p>
    ${[...p.fixedLanguages].map(([name,source])=>info(source,name+(p.known.some(s=>languageName(s)===name)?'':' · нет в листе'))).join('')}
    ${h.adjustments.known&&p.languageSources.length>2?info('Дополнительный выбор',p.languageSources.slice(2).join(', ')):''}`
  const replace=p.duplicateTool?`<p>«${esc(d.b.tool)}» встречается дважды. Владение учитывается один раз. Количество предметов в инвентаре не меняется.</p>
    ${h.adjustments.toolList?'<p>Инструменты взяты из файла. Для выбора замены верните их расчёт по правилам.</p>':
      `<div class="between wowBar"><button class="plain" data-action="swapTools" role="switch" aria-checked="${h.swapTools}"><span aria-hidden="true"></span>Домашнее правило · разрешить замену</button>
      ${link('newbie/character-creation','Правила создания')}</div>`}`:''
  const field=g=>select('choices.'+g.key,g.label,g.value,g.options.map(s=>[s,skillLabel(s)+(g.key.startsWith('lang')&&!commonLanguages.includes(s)?' · редкий':'')]))
  return title('Владения')+adjustmentPanel(h)+'<p>Предыстория, вид и награды мастера могут дать постоянные навыки. Остальные владения можно заменить в списках ниже.</p>'+
    badges(p.fixed.map(skillLabel))+fieldset(p.groups.filter(g=>!/^(lang|swap)/.test(g.key)).map(field).join(''),'two')+
    replace+fieldset(p.groups.filter(g=>g.key.startsWith('swap')).map(field).join('')+importedList(h,'toolList','Инструмент'),'two')+
    languages+fieldset(p.groups.filter(g=>g.key.startsWith('lang')).map(field).join('')+importedList(h,'known','Язык'),'two')+
    details('Все навыки',skillList(d,false,pointMoves(h,d)),true)
}
export function skillList(d,paper=false,moves){
  const edit=moves?.length>0
  return (edit?'<p>«+» и «−» переносят владение или экспертность между навыками. Нажмите на название для проверки.</p>':'')+
    `<div class="skills${edit?' skillPoints':''}">${skills.map(s=>`<div class="skillLine"><button class="plain" data-action="skill" data-value="${s}"><span class="dot ${d.prof.expert.includes(s)?'double':d.prof.trained.includes(s)?'trained':''}"></span>${skillLabel(s)}<small>${short[skillStat[s]]}</small>${edit?'':`<b>${sign(d.skillBonus[s])}</b>`}</button>
    ${edit?transferButtons(moves,s,skillLabel(s),sign(d.skillBonus[s])):''}
    ${paper||d.classic?'':ib('read','book-open','Правила · '+skillLabel(s),skillKey(s),'aria-haspopup="dialog"')}</div>`).join('')}</div>`
}
export function searchBar(placeholder,options=[],value='',filter='',key='query'){
  return `<div class="fields search"><label>${icon('search')}<input type="search" data-search="${key}" placeholder="${placeholder}" aria-label="${placeholder}" value="${esc(value)}"></label>${options.length?select(key+'Filter','',filter,options):''}</div>`
}
export const spellInfo=s=>`<small>${s.wow?'WoW · ':''}${s.level?s.level+' ур.':'Заговор'} · ${s.school} · ${esc(s.info)}</small>`
export const contains=(s,q)=>s.toLowerCase().replaceAll('ё','е').includes(q.trim().toLowerCase().replaceAll('ё','е'))
const spellResultTitle=(s,q)=>q&&s.en&&!contains(s.name,q)?s.name+' ('+(book.get('spells/'+s.id)?.indexName||s.en)+')':s.name
export function spellSearchHint(query){
  if(!query?.trim())return ''
  if(isDivineAid(query)){
    const creatures=divineAidEntries.map(e=>link(e.key)).join(', ')
    const similar=['spells/10242-aid','spells/10485-divine-favor'].map(k=>link(k,spellResultTitle(book.get(k).spell,query))).join(', ')
    return `<div class="wide"><p><strong>Божественная помощь (Divine Aid)</strong> — бонусное действие существ. В списках заклинаний персонажа его нет.</p>
      <p>Открыть в бестиарии · ${creatures}.</p><p>Похожие названия заклинаний · ${similar}.</p></div>`
  }
  const found=spells.filter(spellSearch(query))
  if(found.length!==1)return ''
  const s=found[0]
  return `<div class="wide"><p>В этом списке совпадений нет. В справочнике есть ${link('spells/'+s.id,spellResultTitle(s,query))} · ${s.level?s.level+' ур.':'Заговор'} · ${esc(s.classes.join(', '))}.</p></div>`
}
const bookStatus=(g,s)=>[g.book?.prepared.has(s)&&'Подготовлено',g.book?.familiar===s&&'Немёртвый фамильяр'].filter(Boolean).join(' · ')
export function spellRows(g,ui){
  const selected=g.selected
  const matches=spellSearch(ui.query)
  const available=g.pool.filter(s=>spellMatches(s,ui.spellClass,ui.spellLevel)&&(!ui.queryFilter||s.school===ui.queryFilter)&&matches(s))
  return available.map(s=>{
    const checked=selected.includes(s)
    const locked=bookStatus(g,s)||!checked&&spellLimit(g,s)
    const note=locked||(g.inBook?.has(s)?'В книге':g.bard&&outsideBard(s)?'Другой список':'')
    return `<div class="pickRow"><button class="plain" data-action="spell" data-value="${s.id}" aria-pressed="${checked}" ${locked||!checked&&selected.length>=g.max?'disabled':''}><span class="tick">${checked?icon('check',14):''}</span><span>${esc(spellResultTitle(s,ui.query))}${note?' · '+note:''}${spellInfo(s)}</span></button>${spellLink(s,'Описание')}</div>`
  }).join('')||spellSearchHint(ui.query)||'<p>Совпадений нет.</p>'
}
const magicTitle=src=>`<div class="between wrapRow"><h4>${esc(src.label)}</h4><small>${short[src.stat]} · Сл ${src.dc} · Атака ${sign(src.attack)}</small></div>`
const spellLink=(s,label=s.name)=>s.custom?button('ownSpell',label,'pencil','plain readLink',s.id):link('spells/'+s.id,label)
const gifts=src=>(src.notice?warn(src.notice):'')+(src.fixed.length?`<div class="info"><strong>Дарованные</strong> ${src.fixed.map(g=>spellLink(g.spell)).join(', ')}</div>`:'')+
  (src.school?info('Книга заклинаний','Дополнительные заклинания школы «'+src.school.name+'» · '+src.school.count)+
    (src.school.missing?warn('В книге не хватает заклинаний этой школы · '+src.school.missing):''):'')
function spellSelection(g){
  const {book,label,key,selected,target}=g
  const auto=book&&!book.suggestions.length?'':button('autoSpells',book?'Дополнить':'Подобрать','sparkles','small',key)
  const hint=book?'Добавляйте заклинания из свитков и других книг без ограничения по числу записей. Чтобы удалить подготовленное заклинание, сначала снимите подготовку.':
    g.inBook?'Выбирайте из книги заклинаний. Чтобы подготовить новое заклинание, сначала запишите его в книгу.':'Чтобы заменить заклинание, сначала снимите его из выбранных.'
  const tags=selected.map(s=>{
    const status=bookStatus(g,s)
    return status?`<span>${esc(s.name)} · ${status}</span>`:button('spell',s.name,'x','small picked',s.id)
  }).join('')
  const secrets=g.bard&&(g.bard.discoveries?
    info('Коллегия знаний · '+selected.length+'/2','Всегда подготовлены отдельно. Можно выбрать и заговоры. С каждым новым уровнем барда можно заменить одно открытие.'):
    info('Тайны магии · '+selected.filter(outsideBard).length+'/'+g.bard.limits[0].max,'С 10-го уровня барда доступны списки волшебника, друида и жреца. Максимум учитывает новые заклинания и одну замену за уровень. Общие с бардом заклинания лимит не расходуют.'))
  return title(label,auto,'h3')+(secrets||'')+(g.rejected?warn('Вне лимита или уже выбраны — '+g.rejected.join(', ')):'')+
    (book?info('Всего записей · '+selected.length,'За уровни и умения · '+target)+(book.familiar?info('Немёртвый фамильяр','«'+book.familiar.name+'» уже в книге. Его можно сотворить ритуалом без подготовки.'):''):'')+
    `<p>${hint}</p>${g.inBook?button('group','Открыть книгу заклинаний','book-open','small',key.startsWith('wizard_')?'wizard_book':'book'):''}<div class="tags${book?' bookTags':''}">${tags}</div>`
}
function spellStep(h,d,ui){
  const {slots,groups,sources}=d.magic
  const active=groups.find(g=>g.key===ui.group)||groups[0]
  return title('Заклинания',button('ownSpell','Своё заклинание','plus','small'))+
    (h.customSpells.length?details('Свои заклинания · '+h.customSpells.length,'<div class="tags">'+h.customSpells.map(s=>spellLink(s)).join('')+'</div>'):'')+
    (d.magic.pact?info('Магия договора',d.magic.pact.length+' ур. × '+d.magic.pact.at(-1)):'')+
    (slots.length?badges(slots.flatMap((n,i)=>n?[`${i+1} ур. × ${n}`]:[])):'')+
    (sources.length?'':'<p>На этом уровне выбранные класс, вид и предыстория не дают заклинаний.</p>'+button('reference','Открыть справочник','book-open'))+
    sources.map(src=>`<div class="source">${magicTitle(src)}${src.options||src.chooseList?fieldset((src.options?select('choices.'+src.key,'Характеристика магии',src.stat,[3,4,5].map(i=>[i,abilities[i]]),true):'')+(src.chooseList?select('choices.'+src.chooseList.key,'Список',src.chooseList.value,src.chooseList.options):'')):''}${gifts(src)}
      <div class="tabs">${src.groups.map(g=>button('group',g.label+' · '+g.selected.length+(g.book?'':'/'+g.max),'',active===g?'picked':'',g.key)).join('')}</div></div>`).join('')+
    (active?line+spellSelection(active)+
      spellFilters(active.pool,ui)+
      searchBar('Название на русском или английском',[['','Все школы'],...new Set(active.pool.map(s=>s.school))],ui.query,ui.queryFilter)+
      `<div id="results" class="scrollList">${spellRows(active,ui)}</div>`:'')
}

export function shopRows(d,ui){
  return equipment.map((item,i)=>{
    const price=shopPrice(item,d.discount)
    if(!contains(item.name,ui.query)||ui.queryFilter&&gearCategory(item.group)!==ui.queryFilter) return ''
    const buy=price==null?'<small>Цена у мастера</small>':
      `<button type="button" class="small" data-action="buy" data-value="${i}" aria-label="Купить ${esc(item.name)} за ${price} ЗМ" ${price>d.gold?'disabled':''}>${icon('coins',15)}${price} ЗМ</button>`
    return `<div class="pickRow">${link('equipment/'+item.id,item.name)}<span>
      <button type="button" class="small" data-action="takeGear" data-value="${i}" aria-label="Взять ${esc(item.name)} бесплатно">${icon('plus',15)}Взять</button>${buy}</span></div>`
  }).join('')||'<p>Совпадений нет.</p>'
}
const walletButton=d=>button('purse','Кошелёк · '+d.gold+' ЗМ','coins','small','','aria-haspopup="dialog"')
function itemCounts(list){
  const counts=new Map()
  for(const i of list)counts.set(i,(counts.get(i)||0)+1)
  return [...counts].map(([i,n])=>({item:equipment[i],i,count:n>1?' × '+n:''}))
}
export function shopContents(h,d){
  const group=(list,label,action,hint)=>list.length?`<div class="tags"><strong>${label}</strong>${itemCounts(list).map(({item,i,count})=>
    `<button type="button" class="small" data-action="${action}" data-value="${i}" title="${hint}" aria-label="${hint} · ${esc(item.name)}">${esc(item.name+count)}${icon('x',14)}</button>`).join('')}</div>`:''
  return `<div class="between wrapRow"><strong>Взять бесплатно или купить</strong><span id="shopBalance">${fact('coins',d.gold+' ЗМ')}</span></div>`+
    (d.gold<0?warn('Не хватает золота. Уберите лишние покупки или измените стартовый набор.'):'')+
    classGearRows(d,'shop')+group(h.loot,'Получено','dropGear','Убрать один предмет')+group(h.cart,'Куплено','removeItem','Отменить одну покупку и вернуть монеты')
}
export function itemShop(h,d,ui){
  return `<div class="dndShop">
    <div id="shopContents" aria-live="polite">${shopContents(h,d)}</div>
    ${d.discount?info('Мастеровой','Цены в лавке уже учитывают скидку 20%.'):''}
    ${searchBar('Поиск',[['','Все категории'],...Object.entries(categories)],ui.query,ui.queryFilter)}
    <div id="shopError" role="alert"></div>
    <div class="scrollList" id="results">${shopRows(d,ui)}</div></div>`
}
const gearWarnings=d=>gearNotes(d).map(warn).join('')
function gearStep(h,d,ui){
  return `<div class="between wrapRow"><h2>Снаряжение</h2>${walletButton(d)}</div>`+
    fieldset(select('gear','Снаряжение класса',h.gear,[...d.c.gear.map((name,i)=>[i,/^\d+\s*ЗМ$/.test(name)?'Золото · '+name:'Набор '+('АБ'[i])]),[-1,'Свой набор']],true)+
    select('goldBg','От предыстории',h.noBgPack?'none':String(h.goldBg),[['false','Стартовый набор'],['true','Золото · 50 ЗМ'],['none','Уже учтено в наборе']]))+
    (h.gear===-1?textField(h,'custom','Свой набор','Согласуйте набор с мастером',true):packInfo('Класс',d.pack))+(d.bgPack?packInfo('Предыстория',d.bgPack):'')+
    fieldset(select('armor','Надетый доспех',h.armor,[['auto','Авто · '+(d.worn?.name||'без доспеха')],['none','Без доспеха'],...armors.map(a=>a.name)])+
    select('shield','Щит',h.shield,[['auto','Авто · '+(d.shield?'со щитом':'без щита')],['yes','Со щитом'],['no','Без щита']]))+
    armorPanel(h,d,false,true)+
    '<div id="armorResult">'+armorResult(d)+'</div>'+
    line+magicInventory(d,false)+line+itemShop(h,d,ui)+
    textField(h,'extra','Личные вещи и покупки вне лавки','Семейная реликвия, карта…',true)
}
export function portraitCrop(){
  return `<div class="between modalBar"><h2 id="cropTitle">Область портрета</h2>${ib('cancelCrop','x','Закрыть без сохранения')}</div>
    <div class="cropLayout">
      <div class="cropStage" tabindex="0" role="group" aria-label="Область портрета. Перемещайте круг стрелками" aria-describedby="cropHint">
        <div class="cropImage"><canvas aria-hidden="true"></canvas><div class="cropRing"></div></div>
      </div>
      <div class="cropOptions">
        <p id="cropHint">Нажмите на фото или перетащите круг.</p>
        <div class="cropAdjust">
          <canvas class="portrait" width="360" height="360" role="img" aria-label="Портрет на листе"></canvas>
          <div><div class="between"><label for="cropZoom">Масштаб</label><output for="cropZoom"></output></div>
            <input id="cropZoom" type="range" min="100" max="600" value="100">
          </div>
        </div>
        <div class="row cropActions">${button('resetCrop','Сбросить','','plain')}${button('cancelCrop','Отмена')}${button('saveCrop','Сохранить','check','primary')}</div>
      </div>
    </div>`
}
export function editHero(h){
  return `<div class="editHero"><div class="portrait">${portrait(h)}</div>${portraitChoices(h)}
    <div class="row wrapRow">${button('portrait','Загрузить портрет','image-plus','small')}${h.portrait?button('resetPortrait','Удалить фото','','plain'):''}</div></div>`+
    fieldset(textField(h,'name','Имя персонажа','Без имени')+ib('rename','dices','Случайное имя'),'nameField')+ (isPF(h)?'':levelControl(h))
}
const bio={player:'Имя игрока',alignment:'Мировоззрение',hook:'Яркая черта',reason:'Мотивация',past:'Прошлое',weakness:'Слабость',appearance:'Внешность'}
export function personalStep(h){
  return title('Личность героя')+editHero(h)+line+fieldset(textField(h,'player',bio.player)+textField(h,'alignment',bio.alignment,'Нейтральное доброе'))+
    fieldset(Object.entries(physical).map(([k,n])=>textField(h,k,n,'')).join(''),'two')+
    Object.entries(bio).slice(2).map(([k,label],i)=>textField(h,k,label,['Что сразу замечают спутники?','Ради чего вы отправились в путь?','Где вы выросли? Кого оставили дома?','Что может сбить вас с пути?','Рост, одежда, особые приметы'][i],true)).join('')
}
export const armorResult=d=>info('Класс Защиты',d.ac)+gearWarnings(d)
const notices=(h,d)=>readiness(h,d).map(row=>warn(row.text)).join('')
const resets={short:'Короткий отдых',long:'Долгий отдых',one:'+1 за Короткий отдых',manual:'Вручную'}
function deathControls(h,d){
  const mark=(key,name,n)=>`<button type="button" data-action="deathSave" data-value="${key}" aria-label="Добавить ${name.toLowerCase()} · ${n} из 3">
    <span>${icon('plus',15)}${name}</span><span class="saveDots" aria-hidden="true">${[1,2,3].map(i=>'<i'+(n>=i?' class="filled"':'')+'></i>').join('')}</span></button>`
  return `<div class="deathTrack">
    <div class="between">${d.classic?'Спасброски от смерти':link('glossary/death-saving-throw','Спасброски от смерти')}<small>Сл 10</small></div>
    <div class="deathActions">${mark('success','Успех',h.deathSuccesses)}${mark('failure','Провал',h.deathFails)}
      ${button('deathSave','к20','dices','small','roll','title="Бросить спасбросок от смерти или ввести свой к20"')}</div>
    <small>1 — два провала · ${deathCritical(d)===18?'18–20':'20'} — восстановить 1 хит</small>
    ${!d.classic&&d.magicGear.woundClosure?select('choices.woundClosure','Медальон затягивающихся ран',h.choices.woundClosure==='off'?'off':'on',
      [['on','Заменить провал на 10, включая единицу'],['off','Оставить результат броска']]):''}</div>`
}
export function hpChange(full,empty=false,damageLabel='Урон'){
  return `<div class="hpChange">
    <input id="hpAmount" inputmode="numeric" autocomplete="off" placeholder="Сумма" aria-label="Количество урона или лечения" required>
    ${button('applyHp',damageLabel,'minus','harm','damage',empty?'disabled':'')}
    ${button('applyHp','Лечение','plus','heal','healing',full?'disabled':'')}
  </div>`
}
function lastHit24(h,d){
  if(d.classic)return ''
  const choices=['rage','grave'].map(key=>classSurvival(h,d,key)).filter(Boolean)
  if(!choices.length)return ''
  return '<label class="field">Если урон снизит хиты до нуля<select id="lastHit24">'+
    option('','Без защиты')+choices.map(r=>option(r.key,r.name+' · '+abilities[r.stat]+' Сл '+(r.key==='rage'?r.dc:'5 + урон')+' · '+r.hp+' хитов')).join('')+'</select></label>'
}
function lastHit14(h,d){
  if(!d.classic||!d.canRest)return ''
  if(d.effects.deathWard)return '<small>Защита от смерти · при падении до 0 хитов от урона автоматически останется 1 хит.</small>'
  const choices=d.resources.filter(r=>r.left&&['sentinel','endurance'].includes(r.key))
  const dc=relentlessDC14(h,d)
  if(dc)choices.push({key:'relentless',name:'Непреклонная ярость · Телосложение Сл '+dc})
  if(!choices.length)return ''
  return '<label class="field">Если урон снизит хиты до нуля<select id="lastHit14">'+
    option('','Без защиты')+choices.map(r=>option(r.key,r.name+' · оставить 1 хит')).join('')+'</select></label>'
}
function physicalDamage14(d){
  if(!d.classic)return ''
  const {bladeWard,stoneskin,heavyMaster,avatarBattle}=d.effects
  const resistant=d.shape?.conditionalResist||avatarBattle
  const reduction=heavyMaster?' · −3 урона от оружия':''
  if(bladeWard||stoneskin)return '<label class="field damageType">Источник физического урона<select id="physical14">'+
    option('','Без дополнительной защиты')+option('mundane','Немагическая атака оружием'+reduction)+
    (bladeWard?option('magicWeapon','Магическая атака оружием'):'')+
    (stoneskin?option('nonmagical','Другой немагический урон'):'')+'</select></label>'
  if(!resistant&&!heavyMaster)return ''
  return '<label class="hpCritical"><input id="mundane14" type="checkbox">Немагическая атака'+reduction+
    (resistant?' · сопротивление физическому урону':'')+'</label>'
}
function hitProtection(h,d){
  if(d.classic)return ''
  const {thimble,displacement}=d.magicGear
  const gloves=canSnare(h,d)
  let html=''
  if(displacement)html=h.effects.cloakHit?button('cloakTurn','Начало моего хода · вернуть иллюзию','','small'):
    '<small>Плащ ускользания · '+(d.speed?'атаки по вам с Помехой':'подавлен при Скорости 0')+'</small>'
  if(!gloves&&!thimble)return html
  return html+'<label class="field damageType">Защита предметом<select id="intercept24">'+
    option('','Без перехвата')+(gloves?option('missile','Перчатки · 1к10 '+sign(d.mods[1])):'')+
    (thimble?option('trap','Ловушка · напёрсток '+thimble.trapHp+'/30'):'')+'</select></label>'+
    (gloves?'<small>Перчатки · Реакция со свободной рукой при попадании дальнобойным или метательным оружием.</small>':'')
}
function hitPoints(h,d,paper){
  const {hp,max,label}=activeHp(h,d),dead=isDead(h,d)
  const state=dead?(h.massiveDamage?'Мгновенная смерть от урона':'Смерть'):
    hp?'':h.deathSuccesses===3?'Стабилизирован · 0 хитов':
    'Без сознания · Успехи '+h.deathSuccesses+'/3 · Провалы '+h.deathFails+'/3'
  if(paper)return info(label,hp+' / '+max)+info('Временные хиты',h.temp)+(state?info('Состояние',state):'')
  return fieldset(`<label class="field"><span>${label} из ${max}</span><input type="number" data-key="hp" data-number value="${hp}" min="0" max="${max}"></label>
    <label class="field"><span>Временные хиты</span><input type="number" data-key="temp" data-number value="${h.temp}" min="0" max="9999"></label>`)+
    (needsDeathSave(h,d)?deathControls(h,d):state?`<div class="hpState">${state}${dead?' · Лечение недоступно':''}</div>`:'')+
    '<div id="hpResult" role="status"></div>'+lastHit14(h,d)+lastHit24(h,d)+
    (dead?'':hpChange(hp===max)+`<label class="field damageType"><span>Тип урона</span><select id="damageType" aria-label="Тип урона"><option value="">Итоговый урон</option>${damageTypes.map(t=>option(t,t+(d.wards.immune.includes(t)?' · иммунитет':(d.wards.resist.includes(t)?' · ½':'')+(d.wards.weak.includes(t)?' · ×2':'')))).join('')}</select></label>`+
      physicalDamage14(d)+hitProtection(h,d)+
      (!d.classic&&d.magicGear.missileShield?'<label class="hpCritical"><input id="missileHit24" type="checkbox">Атака дальнобойным оружием · ½ урона</label>':'')+
      (!d.classic&&d.effects.armorReduction?'<label class="hpCritical"><input id="armorHit24" type="checkbox">Попадание атакой · −'+d.pb+' дробящего, колющего или рубящего урона</label>':'')+
      (d.classic&&(d.effects.spellGuard||d.effects.ancients)?'<label class="hpCritical"><input id="spellDamage14" type="checkbox">Урон от заклинания · сопротивление</label>':'')+
      (d.classic&&d.feats?.some(f=>f.id==='dungeon-delver')?'<label class="hpCritical"><input id="trap14" type="checkbox">Урон от ловушки · сопротивление</label>':'')+
      (hp?'':!d.classic&&d.magicGear.adamantine?'<small>Адамантиновый доспех · критическое попадание считается обычным.</small>':'<label class="hpCritical"><input id="hpCritical" type="checkbox">Критическое попадание · 2 провала</label>'))
}
const resourceStepper=(r,paper)=>`<div class="counter">${paper?'':ib('spend','minus','Потратить',r.key,!r.left?'disabled':'')}<b>${r.left} / ${r.max}</b>${paper?'':ib('restore','plus','Вернуть',r.key,r.left===r.max?'disabled':'')}</div>`
function kitButton(h,d,paper){
  const kit=healerKit(h,d)
  if(!kit)return ''
  if(!kit.max)return paper?'':button('step','Лекарь · нужен комплект целителя','backpack','small',6)
  const label='Комплект целителя · '+kit.left+' / '+kit.max
  return !paper&&kit.options.length?button('healerKit',label,'heart-pulse','small'):info(label,'Применения')
}
export function healerMenu(h,d){
  const kit=healerKit(h,d)
  if(!kit?.options.length)return ''
  const controls=self=>kit.options.filter(o=>o.sides&&!!o.self===self).map(o=>{
    const sum=(o.maximum?o.sides:'1к'+o.sides)+'+'+o.bonus
    return button('useHealerKit',(o.double?'('+sum+') × 2':sum)+(self?' · осталось '+o.pool.left:''),'dices','small',o.key)
  }).join('')
  const own=controls(true)
  return '<div class="stack">'+info('Использование',kit.left+' / '+kit.max+' · действие'+(kit.fast?' или бонусное действие':'')+' · расход 1 применение')+
    (own?'<h4>Себе · потратить Кость хитов</h4><div class="row wrapRow">'+own+'</div>':'')+
    (kit.healer?'<h4>Союзнику в 5 фт.</h4><p>Цель тратит свою Кость хитов. Выберите её размер. Единицу можно перебросить один раз.</p><div class="row wrapRow">'+controls(false)+'</div>':'')+
    button('useHealerKit','Стабилизировать существо без сознания с 0 хитов','heart','small','stabilize')+'</div>'
}
export function counters(h,d,paper,restActions=''){
  const {sorcery:recover,options,memorize}=restOptions(d)
  function healing(r){
    if(paper||!r.hitDie)return ''
    const option=hitDieOption(h,d,r)
    if(!option)return ''
    const base=option.maximum?String(option.sides):'1к'+option.sides
    const sum=base+(option.bonus?sign(option.bonus):'')
    return '<div class="row wrapRow">'+button('hitDie24','На отдыхе · '+(option.double?'('+sum+') × 2':sum),'heart-pulse','small',r.key,
      'title="Потратить одну кость хитов на лечение во время короткого отдыха"')+
      (hitDieOption(h,d,r,true)?button('durable24','Стойкий · '+base+(option.double?' × 2':''),'heart-pulse','small',r.key,
        'title="Бонусным действием потратить кость хитов без модификатора Телосложения"'):'')+'</div>'
  }
  return `<section data-part="resources">${title('Хиты и ресурсы',paper?'':ib('resource','plus','Добавить ресурс'),'h3')}
    ${hitPoints(h,d,paper)}
    ${kitButton(h,d,paper)}
    ${d.resources.map(r=>`<div class="between resource"><div>${esc(r.name)}<small>${r.recovery||resets[r.reset]}${r.created?' · создано '+r.created:''}</small>${healing(r)}</div>${r.dormant?'<small>Не создана</small>':resourceStepper(r,paper)}${!paper&&r.key.startsWith('custom')?ib('dropResource','trash-2','Удалить ресурс',r.key.slice(6)):''}</div>`).join('')}
    ${paper||isDead(h,d)?'':d.classic&&!d.canRest?'<small>Чтобы начать отдых, восстановите хотя бы 1 хит.</small>':`<div class="row wrapRow">${button('rest','Короткий отдых','sun','small','short')}${button('rest','Долгий отдых','moon','small','long')}
      ${!d.classic&&h.effects.potionTireless>=2400?button('rest','Неустанность · долгий отдых за 4 часа','moon','small','tireless'):''}
      ${options.length||memorize?button('restSlots','Короткий отдых · '+(memorize?(options.length?'ячейки и подготовка':'запомнить заклинание'):'вернуть ячейки'),'sparkles','small'):''}
      ${recover?button('rest','Короткий отдых с Чародейским восстановлением','sparkles','small','recover'):''}${restActions}</div>`}
  </section>`
}
function armorPanel(h,d,paper,building=false){
  const a=d.armorer
  if(!a)return ''
  if(!d.worn)return paper?'':info('Арканный доспех','Наденьте доспех в снаряжении, чтобы выбрать модель.')
  const toggle=select('choices.arcaneArmor','Арканный доспех',a.active?'yes':'no',[['no','Нет'],['yes',d.worn.name+' · без требования Силы']])
  if(!a.active)return paper?'':toggle
  const fields=toggle+select('choices.armorModel','Модель доспеха',a.model,armorModels)+
    select('choices.armorStat','Особое оружие',a.stat===3?'int':'base',[['int','Интеллект'],['base',a.stealth?'Ловкость':'Сила']])+
    (a.model==='Дредноут'?select('choices.armorSize','Размер при Гигантском стане',a.size,['Большой',...a.perfect?['Огромный']:[],'Нет места']):'')
  const details=['Фокусировка Артефактора']
  if(a.levels>=5)details.push('Дополнительная атака')
  if(a.levels>=9)details.push('+1 к атаке и урону уже учтён')
  if(a.stealth)details.push('+5 фт.',d.noisy?'Скрытность без Помехи от доспеха':'Преимущество на Скрытность')
  if(a.enlarged)details.push('Досягаемость +'+a.reach+' фт.',a.perfect?'Преимущество на проверки и спасброски Силы':'')
  const actions=[]
  const ready=!paper&&!building&&h.damage<d.hp&&!d.conditions.has('incapacitated')&&!isDead(h,d)
  if(a.model==='Страж'){
    details.push('Защитное поле · '+a.levels+' врем. хитов бонусным действием, пока Окровавлены')
    if(ready)actions.push(button('armorPower','Защитное поле','shield','small','armorField',2*h.damage<d.hp||h.temp>=tempGrant(d,a.levels)?'disabled':''))
    if(a.perfect)details.push('Реакция в конце хода видимой цели до Огромного размера в 30 фт. · спасбросок Силы Сл '+a.dc+
      '. При провале притяните до 25 фт. Если цель оказалась в пределах 5 фт., можно сразу атаковать рукопашным оружием.')
  }
  if(a.model==='Дредноут')details.push('Гигантский стан · бонусное действие, 1 минута')
  if(a.stealth&&a.perfect)details.push('Полёт · бонусное действие, '+(2*d.speed)+' фт. до конца хода')
  if(ready&&a.power){
    const {key,name}=a.power,pool=d.resources.find(r=>r.key===key)
    const label=h.effects[key]?'Завершить · '+name:name+' · '+pool.left+'/'+pool.max
    actions.push(button('armorPower',label,'sparkles','small',key,!h.effects[key]&&!pool.left?'disabled':''))
  }
  if(a.stealth&&ready)actions.push(button('armorLightning','Раз в свой ход · +1к6','dice-5','small'))
  const key='class/artificer#feature.armorer.'
  return (paper?info('Арканный доспех',a.model):fieldset(fields))+
    (paper?'':'<small>'+link(key+'arcane-armor','Действие Магия')+' · '+link(key+'armor-model','Смена модели')+
      ' после короткого или долгого отдыха. Нужны Инструменты кузнеца.</small>')+
    info('',details.filter(Boolean).join(' · '))+
    (building?info('Встроенное оружие',d.attacks.find(row=>row.armorer)?.name||'См. атаки на листе'):'')+
    (actions.length?'<div class="row wrapRow">'+actions.join('')+'</div>':'')
}
function attacks(h,d,paper){
  const ammo=paper||d.classic?[]:d.magicGear.items.filter(m=>m.ammunition&&!m.away)
  function ammoOptions(a){
    if(!ammo.length||!a.properties?.includes('Боеприпас'))return ''
    const choices=ammo.map(m=>shotWithAmmo(a,m)?.ammo).filter(Boolean)
    if(!choices.length)return ''
    return '<select data-ammo aria-label="Боеприпас на выстрел · '+esc(a.name)+'">'+option('','Обычный боеприпас','')+
      choices.map(o=>option(o.id,o.label+(o.copy?' · реплика №'+o.copy:' × '+o.quantity))).join('')+'</select>'
  }
  function magicOptions(a){
    if(!a.weaponKey)return ''
    const item=book.get(a.weaponKey)
    const props=[link(a.weaponKey,item.name),a.weaponBonus?'+'+a.weaponBonus+' к атаке и урону':'',
      a.hitNote,a.onTwenty?.label,a.criticalOnHit&&'Любое попадание критическое',
      a.maxWeaponDice&&'Максимум на костях оружия',a.silverCritical&&'При крите ещё одна кость оружия']
    if(a.weaponModes){
      const current=a.weaponModes.find(([value])=>value===a.weaponMode)
      props.push(paper?current[1]:'<select data-magic-choice="weaponMode" data-item-key="'+esc(a.weaponId)+'" aria-label="Режим атаки · '+esc(item.name)+'">'+
        a.weaponModes.map(([value,label])=>option(value,label,a.weaponMode)).join('')+'</select>')
    }
    if(a.flame!==undefined&&!paper)props.push(button(a.flame?'stopItemEffect':'itemEffect',a.flame?'Погасить пламя':'Зажечь пламя','','small',a.weaponId))
    return props.filter(Boolean).join(' · ')
  }
  function unarmedOptions(a){
    const u=a.unarmed
    if(!u)return ''
    if(u.complex)return '<small>Сложная формула · учтите бонус к Безоружному удару вручную.</small>'
    const note=u.bonus?'<small>Экипировка · +'+u.bonus+' к атаке и урону</small>':''
    if(paper)return note
    const manual=u.manual?select('choices.unarmedApply','Безоружный удар · ручная формула',u.apply?'apply':'keep',
      [['keep','Оставить указанные значения'],['apply','Прибавить бонус экипировки']]):''
    return note+manual+(u.bonus&&d.magicGear.wraps&&u.normal!=='Силовой'?select('choices.unarmedType','Обмотки · тип урона',a.type==='Силовой'?'force':'normal',
      [['normal',u.normal],['force','Силовой']]):'')+
      (u.style?select('choices.unarmedHand','Сражение без оружия',h.choices.unarmedHand==='held'?'held':'free',
        [['free','В руках нет оружия · к8'],['held','В руке оружие · к6']]):'')
  }
  function row(a,i){
    const spell=a.spell||a.linkedSpell
    const key=spell?'spells/'+spell.id:a.item?'equipment/'+a.item.id:a.armorer?'class/artificer#feature.armorer.armor-model':a.unarmed?'glossary/unarmed-strike':null
    const label=key?link(key,a.name):esc(a.name)
    const stat=a.stat<0?'':short[a.stat]
    const bonus=sign(a.attack-2*d.exhaustion)
    const hit=a.save?'Сл '+a.dc:paper?bonus:button(a.spell?'cantrip':'attack',bonus,'dices','rollValue',i,`aria-description="Бросок атаки — ${esc(a.name)}"`)
    const damage=!paper&&attackDamage(a,d.classic)?button(a.spell?'spellDamage':'damageRoll',a.damage,'dice-5','rollValue',i,`aria-description="Бросок урона — ${esc(a.name)}"`):esc(a.damage||'—')
    const subtitle=[stat,a.spell?a.source:a.trained?'Владение':'Без владения',a.innate&&'Преимущество',
      ...extraDamage(d,a).map(([name,n,k,num=1])=>name+' '+sign(k*num)+'к'+n)].filter(Boolean).join(' · ')
    const mastery=a.mastery?`<span class="${a.mastered?'mastered':''}">${a.mastered?icon('badge-check',14)+' Мастерство · ':'Мастерство не выбрано · '}${esc(a.mastery)}</span>`:''
    const hands=d.magicGear?.animatedShield&&a.properties?.includes('Двуручное')?'Живой щит парит · обе руки доступны':''
    const notes=[magicOptions(a),ammoOptions(a),esc(a.properties),mastery,hands,a.heavy&&'<span>Помеха · не хватает характеристики для тяжёлого оружия</span>']
      .filter(Boolean).join(' · ')+(a.notes?info('',a.notes):'')+unarmedOptions(a)
    const smith=a.battleReadyItem&&d.magicGear.items.find(m=>m.id===a.battleReadyItem)
    return `<div class="attackRow">
      <div class="attackName">${label}<small>${esc(subtitle)}</small></div>
      <div>${hit}${a.save?'<small>'+esc(a.save)+'</small>':''}</div>
      <div>${damage}<small>${esc(a.type)}</small></div>
      ${notes?`<div class="attackNotes">${notes}</div>`:''}
      ${smith&&!paper?'<div class="attackNotes">'+battleReadyChoice(smith)+'</div>':''}
    </div>`
  }
  const tools=strikeTools(d)
  const shortcuts=tools.filter(o=>o.sides).map(o=>{
    const text=o.label+' · 1к'+o.sides+(o.bonus?sign(o.bonus):'')
    return paper?esc(text):button('strikeReaction',text,'dice-5','small',o.key,'title="'+esc(o.text)+'"')
  }).join(' ')
  const tips=tools.map(o=>'<small><b>'+esc(o.label)+'</b> · '+esc(o.text)+'</small>').join('')
  const header='<div class="attackHead"><span>Название</span><span>Атака / Сл</span><span>Урон и вид</span></div>'
  return `<section class="attackList" data-part="attacks">
    <div class="between"><h3>Оружие и атаки</h3>${paper?'':ib('step','backpack','Изменить снаряжение',6)}</div>
    ${armorPanel(h,d,paper)}
    ${shortcuts?'<div class="row wrapRow">'+shortcuts+'</div>':''}
    ${!tips||paper?tips:'<details><summary>Условия и реакции · '+tools.length+'</summary><div class="stack">'+tips+'</div></details>'}
    ${!paper&&d.attacks.some(a=>a.serpentGrip)?select('choices.serpentGrip','Стиль змеи · хват посоха, копья и трезубца',
      h.choices.serpentGrip==='two'?'two':'one',[['one','Одной рукой'],['two','Двумя руками · Досягаемость и мастерство']]):''}
    ${d.attacks.length?header+d.attacks.map(row).join(''):'<p>В снаряжении нет записанных атак.</p>'}
    ${d.classic?'':d.magicGear.items.filter(m=>m.active&&(m.activation?.adder||m.activation?.tentacle)).map(m=>
      '<div class="stack"><strong>'+link(m.entry.key,m.label)+'</strong><small>'+esc(m.activation.note)+'</small>'+effectControls(m,d,paper)+'</div>').join('')}
    ${d.cantrips.length?'<h4>Боевые заговоры</h4>'+header+d.cantrips.map(row).join(''):''}
  </section>`
}
const conditionName=k=>Object.hasOwn(conditions,k)?conditions[k]:k
export function stateTracker(rows,settings,hint){
  const active=rows.filter(r=>r.value)
  const chips=active.map(({key,name,ref,value,max,turns})=>{
    const level=max>1
    const label=name+(turns?' · '+turns+' р.':'')
    return `<div class="stateChip" data-level="${Number(value)}">${ref?link(ref,label):`<span>${esc(label)}</span>`}
      ${level?ib('stateLess','minus','Уменьшить · '+name,key)+`<b>${value}</b>`+ib('stateMore','plus','Увеличить · '+name,key,value>=max?'disabled':''):''}
      ${ib('stateOff','x','Снять · '+name,key)}</div>`
  }).join('')
  const groups=new Map()
  for(const {key,name,group='',value} of rows){
    if(!groups.has(group))groups.set(group,[])
    groups.get(group).push(button('stateToggle',name,value?'check':'plus','small',key,`aria-pressed="${!!value}"`))
  }
  return `<div class="stateTracker" data-part="states">
    <details class="statePicker"><summary>${icon('plus',16)} Состояния${active.length?' · '+active.length:''}${icon('chevron-down',15)}</summary>
    <div class="statePanel">${[...groups].map(([group,buttons])=>`<div>${group?`<b>${esc(group)}</b>`:''}${buttons.join('')}</div>`).join('')}
      <small>${hint}</small></div>
    </details>${chips}${settings}
  </div>`
}
function heroConditions(h,d){
  const rows=[{key:'exhaustion',name:d.timeless?'Истощение · иммунитет':'Истощение',ref:'glossary/exhaustion',max:6,value:h.exhaustion}]
  for(const key of new Set([...Object.keys(conditions),...h.conditions])){
    const ref='glossary/'+key
    const note=d.conditionImmunity.has(key)?' · иммунитет':key==='deafened'&&d.magicGear.hearing?' · подавлено рогом':''
    rows.push({key,name:conditionName(key)+note,ref:book.has(ref)?ref:null,value:h.conditions.includes(key),turns:h.conditionRounds[key]})
  }
  return stateTracker(rows,button('playState','Раунды и опыт','settings-2','plain small'),
    'Нажмите на состояние, чтобы добавить или снять его. Срок в раундах можно указать в настройках.')
}
export function diceChoice(label,groups,options=''){
  if(!groups.length)return `<div class="between modalBar"><h2 id="diceTitle">${esc(label)}</h2><button type="button" class="square" aria-label="Отмена" data-cancel>${icon('x')}</button></div>
    <div class="modalBody"><form class="stack">${options}<button type="button" class="primary" data-auto>Рассчитать урон</button></form></div>`
  return `<div class="between modalBar"><h2 id="diceTitle">${esc(label)}</h2><button type="button" class="square" aria-label="Отмена" data-cancel>${icon('x')}</button></div>
    <div class="modalBody"><form class="stack">
    ${options}<div class="between wrapRow"><b>${groups.map(g=>esc(formula(g))).join(' · ')}</b><button type="button" class="primary" data-auto>${icon('dices')} Бросить в приложении</button></div>
    <h3>Реальные кубики</h3>
    <small>Введите выпавшие числа без модификаторов.${groups.some(g=>g.count>1)?' Несколько значений разделите пробелом или запятой.':''}</small>
    ${groups.map((g,i)=>playInput('die'+i,[g.label,formula(g)].filter(Boolean).map(esc).join(' · '),'',`required autocomplete="off" maxlength="${g.count*5}" ${g.count===1?'inputmode="numeric"':''} placeholder="От 1 до ${g.sides}"`)).join('')}
    <div class="modalFoot"><button class="wide">Применить мой бросок</button></div>
    </form></div>`
}
export function diceControls(count=1,modifier=0){
  return `<div class="fields">
    <label class="field">Количество<input id="count" type="number" min="1" max="50" value="${count}"></label>
    <label class="field">Модификатор<input id="mod" type="number" min="-99" max="99" value="${modifier}"></label>
    </div><div class="diceTypes">${[4,6,8,10,12,20,100].map(n=>button('roll','к'+n,'',n===20?'primary':'',n)).join('')}</div>`
}
export function statusEditor(h){
  const marks=(key,title)=>`<div class="between"><strong>${title}</strong><div class="row">${[0,1,2,3].map(n=>button('death',String(n),'','small',key+'.'+n,`aria-pressed="${h[key]===n}"`)).join('')}</div></div>`
  return `<div class="statusGrid"><div class="stack">
    ${button('inspire','Героическое вдохновение','sparkles','','',`aria-pressed="${h.inspiration}"`)}
    <div class="fields">
    <label class="field">Опыт<input type="number" data-number data-key="experience" min="0" max="999999999" value="${h.experience}"></label>
    ${select('exhaustion','Истощение',h.exhaustion,[[0,'Нет'],1,2,3,4,5,[6,'6 · смерть']],true)}</div>
    <h4>Спасброски от смерти</h4>${marks('deathSuccesses','Успехи')}${marks('deathFails','Провалы')}
    </div><div class="stack"><h4>Состояния</h4>
    <div class="conditionGrid">${[...new Set([...Object.keys(conditions),...h.conditions])].map(k=>button('condition',conditionName(k),'','small',k,`aria-pressed="${h.conditions.includes(k)}"`)).join('')}</div>
    ${h.conditions.length?'<p>Срок в раундах. Оставьте пустым до ручного снятия.</p>'+h.conditions.map(k=>`<label class="between">${book.has('glossary/'+k)?link('glossary/'+k):esc(conditionName(k))}<input class="turns" aria-label="Раунды · ${esc(conditionName(k))}" type="number" min="1" max="14400" data-condition="${esc(k)}" placeholder="∞" value="${Number(h.conditionRounds?.[k])||''}"></label>`).join(''):''}
    </div></div><div class="modalFoot row"><small>Скорость, штрафы и безусловные эффекты на броски учитываются на листе. Влияние видимости и конкретной цели проверьте отдельно.</small>
    ${button('close','Готово','check','primary')}</div>`
}
export function bastionView(h){
  const b=h.bastion,n=capacity(h.level),slots=Array.from({length:Math.max(n,b.rooms.length)},(_,i)=>i)
  const choices=[[-1,'Свободно'],...facilities.map(([name,level],id)=>[id,name+' · '+level+' ур.',level>h.level])]
  return `<div class="stack"><div class="between"><b>День ${b.day} · мест ${n}</b>${link('bastion/','Правила')}</div>
    <label class="field">Название<input data-fort="name" maxlength="90" value="${esc(b.name)}" placeholder="Усадьба, башня, крепость…"></label>
    ${!n?'<p>Особые помещения станут доступны с 5-го уровня.</p>':''}
    ${slots.map(i=>{
      const id=b.rooms[i]??-1,f=facilities[id],locked=i>=n||f&&f[1]>h.level
      return `<div class="fortSpace">${select('room.'+i,'Помещение '+(i+1),id,choices,true)}
        ${f?'<small>Наймиты · '+f[3]+(f[4]?' · Требуется '+esc(f[4]):'')+'</small>':''}
        ${f&&!locked?button('order',f[2],b.orders[i]?'check':'plus','small',i,`aria-pressed="${!!b.orders[i]}"`):''}
        ${locked?'<small>Пока недоступно по уровню</small>':''}</div>`
    }).join('')}
    <label class="field">Казна, защитники и ход работ<textarea data-fort="notes" maxlength="5000">${esc(b.notes)}</textarea></label>
    ${n?button('week','Завершить ход · 7 дней','clock','primary wide'):''}
    <small>Без приказов выполняется содержание и бросок события. Сроки, затраты и результаты приказов запишите сами. Сохраняются последние 30 ходов.</small>
    ${b.log.map(s=>'<div class="info">'+esc(s)+'</div>').join('')}</div>`
}
export function encounterView(scene,pfBook){
  const pf=pfBook&&encounterPF(scene,pfBook)
  const {players,level,rows,round,turn}=scene
  const limits=budget[level-1].map(n=>n*players),xp=xpTotal(scene,book)
  const label=['Низкая','Средняя','Высокая','Сверх бюджета'][limits.filter(n=>xp>n).length]
  return `<div class="stack">
    ${fieldset(select('encounter.players','Героев',players,Array.from({length:12},(_,i)=>i+1),true)+select('encounter.level','Уровень группы',level,Array.from({length:20},(_,i)=>i+1),true),'two')}
    ${pf?`<div class="facts">${fact('stars',pf.xp+' опыта · '+pf.label)}${fact('user','СЛ по уровню · '+[0,15,16,18,19,20,22,23,24,26,27,28,30,31,32,34,35,36,38,39,40][level])}</div>
    <small>Незначительная / низкая / умеренная / высокая / экстремальная · ${pf.limits.join(' / ')} опыта. Это бюджет сцены.${pf.unknown?' Вне диапазона ±4 уровня, не учтено существ · '+pf.unknown:''}</small>`:`<div class="facts">${fact('stars',xp+' опыта · '+label)}${fact('user',Math.floor(xp/players)+' на героя')}</div>
    <small>Низкая / средняя / высокая · ${limits.join(' / ')} опыта</small>`}
    <div class="row wrapRow">${button('pickEnemy','Бестиарий','plus','small')}${button('guest','Участник','user','small')}
      ${rows.length?button('nextActor',round?'Далее · раунд '+round:'По инициативе','chevron-right','small primary'):''}
    </div>
    ${rows.map((r,i)=>{
      const e=(pfBook||book).get(r.key)
      const title=esc(r.name)
      return `<div class="actor" ${round&&turn===i?'aria-current="true"':''}>
        <div class="between">${e?link(e.key,r.name):'<b>'+title+'</b>'}${pfEnemy(e)?'<small>КБ '+e.fields.КБ+' · Ур. '+e.level+'</small>':e?'<small>КЗ '+e.ac+' · ПО '+e.cr+'</small>':''}
        ${ib('dropActor','trash-2','Убрать · '+r.name,i)}</div>
        <div class="actorStats">
          <label>Иниц.<input type="number" data-actor="${i}" data-stat="init" min="-50" max="100" value="${r.init}"></label>
          <label>${pf?'ПЗ':'Хиты'} / ${r.max}<input type="number" data-actor="${i}" data-stat="hp" min="0" max="${r.max}" value="${r.hp}"></label>
          <label>Сумма<input type="number" id="amount${i}" min="1" value="1"></label>
          ${ib('hurtActor','minus','Урон · '+r.name,i)}${ib('healActor','plus','Лечение · '+r.name,i)}
        </div></div>`
    }).join('')}
    ${rows.length?button('endEncounter','Завершить и очистить','','plain wide'):'<p>Откройте карточку существа и нажмите «В бой». Инициатива бросается при добавлении, результат можно изменить.</p>'}
    <small>Сцена сохраняется на этом устройстве отдельно от листов персонажей.</small></div>`
}
export function effectEditor(h,d){
  return `<div class="stack"><h4>Каждый эффект действует до отмены или конца срока</h4>
    <div class="effectChoices">${Object.entries(durations).filter(([k])=>!['innate','dragonWings','armorGiant','armorFlight','seaWrath','oceanGift','horsemen','cloakHit','perfume','willToSurvive'].includes(k)&&(!(potionDurations[k]||k.startsWith('scrollWard'))||k==='resistance'||h.effects[k])).map(([k,[name,max,note]])=>button('effect',name+(h.effects[k]?' · '+h.effects[k]+' р.':''),h.effects[k]?'check':'plus','small',k,`aria-pressed="${!!h.effects[k]}"`)+
      '<small>'+esc(note)+' · '+max+' р.</small>').join('')}</div>
    <h4>Дополнительная защита и уязвимости</h4>
    ${h.vulnerabilityCurse?'<p>Проклятие доспеха остаётся после снятия. Магическое снятие проклятия завершит и настройку.</p>'+button('endArmorCurse','Проклятие доспеха снято','','small'):''}
    ${h.choices.ogreCurse===1?'<p>Проклятие короны сохраняется после снятия. Снятие проклятия магией завершит и настройку.</p>'+button('endOgreCurse','Проклятие короны снято','','small'):''}
    <p>Постоянные свойства вида и экипировки учитываются отдельно. Здесь отмечайте только дополнительные эффекты.</p>
    ${damageTypes.map(t=>`<div class="wardLine"><b>${t}</b>${Object.keys(wardLabels).map((k,i)=>button('ward',['½','0','×2'][i],'','small',k+'_'+t,`aria-label="${t} · ${wardLabels[k]}" aria-pressed="${h.wards[k].includes(t)}"`)).join('')}</div>`).join('')}
    ${button('close','Готово','check','primary wide')}</div>`
}
function activeItems(d){
  return (d.magicGear?.items||[]).filter(m=>m.activation?.left&&(m.active||m.activation.adder||m.activation.tentacle))
}
function cloudLabel(clouds){
  return 'Дым на месте · '+clouds.map(c=>c.radius+' фт. ещё '+waitTime(c.left)).join(', ')
}
function rideLabel(ride){
  return (ride.size?ride.size+' фт. · ':'')+ride.weight+' фунт. · полёт транспорта '+ride.flight+' фт.'
}
function battleSummary(h,d,paper){
  const active=Object.entries(h.effects).map(([k,n])=>durations[k][0]+' · '+n+' р.')
    .concat(activeItems(d).map(m=>(m.label||m.entry.name)+(m.activation.status?' · '+m.activation.status:'')+(m.activation.ride?' · '+rideLabel(m.activation.ride):'')+
      (m.activation.rounds?roundLabel(m.activation.left):'')))
    .concat((d.magicGear?.items||[]).filter(m=>m.activation?.clouds).map(m=>cloudLabel(m.activation.clouds))).join(', ')
  return `<div class="battleSummary">
    ${azerothActions(h,d).map(r=>info(r.name,r.note)+(paper||!r.buttons.length?'':'<div class="row wrapRow">'+
      r.buttons.map(([id,label,sides])=>button('azerothFeat',label,sides?'dices':'check','small',id)).join('')+'</div>')).join('')}
    ${Object.keys(h.effects).filter(k=>k.startsWith('scrollWard')).map(k=>info(durations[k][0],durations[k][2])+
      (paper?'':button('endWard','Завершить · '+durations[k][0],'x','small',k))).join('')}
    ${(d.magicGear.items||[]).filter(m=>m.retreat?.left).map(m=>info('Демиплан · существ '+m.retreat.guests,waitTime(m.retreat.left)+' · каждый час восстановление по Кости хитов')).join('')}
    ${h.vulnerabilityCurse?info('Проклятие доспеха','До снятия проклятия · «Эффекты и защита»'):''}
    ${h.choices.ogreCurse===1?info('Проклятие короны','Пищи нужно втрое больше · за столом забываете о манерах'):''}
    ${d.magicGear.judgment?info('Доспех правосудия','Без концентрации'+(d.auraBonus?' · защита распространяется на выбранных существ в Ауре защиты':''))+
      link('spells/10478-detect-evil-and-good','Обнаружение добра и зла')+link('spells/10226-protection-from-evil-and-good','Защита от добра и зла'):''}
    ${Object.entries(d.wards).map(([k,arr])=>arr.length?info(wardLabels[k],arr.join(', ')):'').join('')}
    ${d.conditionImmunity.size?info('Иммунитет к состояниям',[...d.conditionImmunity].map(k=>k==='exhaustion'?'Истощение':conditionName(k)).join(', ')):''}
    ${d.swim!==undefined?info('Плавание',d.swim+' фт.'):''}
    ${d.climb!==undefined?info('Лазание',d.climb+' фт.'):''}
    ${d.flight!==undefined?info('Полёт',d.flight+' фт.'+(d.magicGear.hover?' · парение':'')):''}
    ${d.magicGear.noBreath?info('Дыхание','Не требуется'):d.magicGear.adaptation||d.magicGear.waterBreathing?info('Дыхание',d.magicGear.adaptation?'В любой среде':'Под водой'):''}
    ${d.magicGear.rangedAC?info('КЗ против дальнобойных атак',d.ac+d.magicGear.rangedAC):''}
    ${d.magicGear.featherFall?info('Падение','60 фт. за раунд · без урона от падения'):''}
    ${d.magicGear.sustenance?info('Питание','Еда и питьё не требуются'):''}
    ${d.magicGear.nondetection?info('Прорицание','Без согласия вы недоступны для выбора целью и для магических сенсоров'):''}
    ${d.magicGear.mindShield?info('Защита разума','Магия не читает мысли и не определяет ложь, мировоззрение и тип. Телепатия с вашего согласия. Душа в кольце может говорить с владельцем.'):''}
    ${d.magicGear.xray?info('Проникающее зрение','30 фт. · свинец блокирует'):''}
    ${d.magicGear.eye?info('Зрение','Запасной глаз заменяет утраченный. Другие причины слепоты действуют.'):''}
    ${d.magicGear.sobriety?info('Кружка трезвости','Обычный алкоголь не пьянит. От яда не защищает.'):''}
    ${d.magicGear.detectDivination?info('Прорицание','Сфера светится зелёным, пока вы цель заклинания этой школы'):''}
    ${d.magicGear.winding?info('Телепортация','Бонусным действием в видимую свободную точку в 15 фт., где вы уже были в этот ход'):''}
    ${d.magicGear.direction||d.magicGear.timeOrb?info('Ориентирование',[d.magicGear.direction&&'магнитный север',d.magicGear.timeOrb&&'часть суток на Материальном плане'].filter(Boolean).join(' · ')+' · действие Магия'):''}
    ${d.effects.perfume&&!paper?'<div class="row wrapRow">'+['Обман','Убеждение'].map(s=>button('influencePerfume',s+' в 5 фт.','dices','small',s)).join('')+'</div>':''}
    ${d.magicGear.spellguardShield&&d.shield?info('Атаки заклинаниями по вам','С Помехой'):''}
    ${active?info('Эффекты',active):''}
    ${paper?'':'<div class="row wrapRow">'+button('effects','Эффекты и защита','shield','small')+(active?button('tick','Раунд прошёл','clock','small'):'')+'</div>'}
  </div>`
}
function session(h,d,paper){
  const state=[h.inspiration?'Есть вдохновение':'Без вдохновения','Истощение '+d.exhaustion,...h.conditions.filter(k=>d.conditions.has(k)).map(conditionName)]
  return `<div class="playState between wrapRow">
    ${paper?'':button('inspire','Вдохновение','sparkles','small','',`aria-pressed="${h.inspiration}"`)+button('playState','Состояния','settings-2','small')}
    ${paper?'<div>'+esc(state.join(' · '))+'</div>':''}
  </div>`
}
export const coinModes={receive:'Получить',spend:'Потратить',set:'Задать остаток'}
const coinNames={pp:'Платина',gp:'Золото',ep:'Электрум',sp:'Серебро',cp:'Медь'}
export function purseEditor(d){
  return `<form id="purse" data-mode="receive">
    <div class="tabs">${Object.entries(coinModes).map(([mode,label])=>button('purseMode',label,'','',mode,'aria-pressed="'+(mode==='receive')+'"')).join('')}</div>
    <div class="coinGrid"><small>Монета</small><small>Сейчас</small><small id="coinOperation">Получить</small><small>Будет</small>
      ${Object.entries(coinLabels).map(([k,label])=>`<label for="coin-${k}"><b>${label}</b> ${coinNames[k]}</label><span>${d.coins[k]}</span>
        <input id="coin-${k}" name="${k}" type="number" inputmode="numeric" min="0" max="99999999" step="1" placeholder="0">
        <strong data-after="${k}">${d.coins[k]}</strong>`).join('')}
    </div>
    <small>1 ПМ = 10 ЗМ · 1 ЗМ = 2 ЭМ = 10 СМ = 100 ММ</small>
    <div class="modalFoot">
      <div id="coinResult" role="status"></div><div id="purseError" role="alert"></div>
      <button class="wide primary" type="submit" disabled>Получить</button>
    </div></form>`
}
export function attunementEditor(h,d){
  return `<form id="attunements">
    ${Array.from({length:Math.max(d.magicGear.limit,h.attunements.length)},(_,i)=>`<div class="row attune"><input type="checkbox" name="active${i}" aria-label="Настроен · ${i+1}" ${h.attunements[i]?.checked?'checked':''}><input aria-label="Предмет ${i+1}" name="item" maxlength="250" placeholder="Предмет ${i+1}" value="${esc(h.attunements[i]?.name)}"></div>`).join('')}
    <div class="modalFoot"><div role="alert"></div><button class="wide primary" type="submit">${icon('check')} Сохранить</button></div></form>`
}
export const coinSummary=d=>Object.entries(coinLabels).map(([k,n])=>d.coins[k]+' '+n).join(' · ')
const gearList=(label,items)=>items.length?`<div class="info"><strong>${label}</strong> ${itemCounts(items).map(({item,count})=>link('equipment/'+item.id,item.name+count)).join(', ')}</div>`:''
function classGearRows(d,mode){
  const shop=mode==='shop'
  return d.classGear.filter(g=>shop||!g.hidden).map(g=>{
    const item=link(g.key,g.pool?.name||g.name)
    const control=g.pool?resourceStepper(g.pool,mode!=='sheet'):shop?
      button('toggleClassGear',g.hidden?'Вернуть':'Убрать',g.hidden?'plus':'x','small',g.id):''
    return `<div class="between wrapRow"><div class="info"><strong>${esc(g.source)}</strong> ${item}${g.hidden?' · убрано':''}</div>${control}</div>`
  }).join('')
}
const packing=(h,d,paper)=>(h.gear===-1?(d.pack?packInfo('Свой набор',d.pack):''):packContents(d.pack)?packInfo('Класс',packContents(d.pack)):'')+
  (packContents(d.bgPack)?packInfo('Предыстория',packContents(d.bgPack)):'')+
  classGearRows(d,paper?'paper':'sheet')+
  gearList('Получено',h.loot)+gearList('Покупки',h.cart)+
  (h.extra?info('Личные вещи',h.extra):'')
export function ruleReport(h,d,preview=false){
  const rows=inspectHero(h,d)
  const count=rows.filter(row=>!row.allowed).length
  if(!rows.length)return preview?'':'<p class="ruleClear">'+icon('badge-check')+' По проверенным правилам замечаний нет.</p><p>Проверены владения, языки, выборы, снаряжение и поправки листа. Условия кампании согласуйте с мастером.</p>'
  const header=count?'Требуют внимания · '+count:'Все исключения согласованы'
  return `<section class="ruleReport"><h3>${header}</h3>
    ${preview?'':'<p>Проверка не меняет лист. Отметьте только те исключения, которые разрешил мастер.</p>'}
    ${rows.map(row=>{
      const rule=book.has(row.rule)?row.rule:'newbie/character-creation'
      const action=row.id&&!preview?button('allowRule',row.allowed?'Отменить разрешение':'Мастер разрешил','check','small',row.id,'aria-pressed="'+!!row.allowed+'"'):''
      return `<article class="${row.allowed?'approved':''}"><p>${icon(row.allowed?'badge-check':'circle-alert',16)}${row.allowed?'Согласовано · ':''}${esc(row.text)}</p>
        <div class="row">${link(rule,book.get(rule).name)}${preview?'':button('step',steps[row.step],'arrow-right','plain small',row.step)}${action}</div></article>`
    }).join('')}</section>`
}
export function importSummary(h,d){
  return `<div class="importSummary"><div class="previewScores">${short.map((k,i)=>`<span>${k}<b>${d.scores[i]}</b></span>`).join('')}</div>
    ${info('Атаки',d.attacks.map(a=>a.name+' '+sign(a.attack-2*d.exhaustion)+' · '+a.damage).join(', ')||'—')}
    ${d.prof.mastery.length?info('Оружейное мастерство',d.prof.mastery.join(', ')):''}
    ${info('Языки',d.prof.known.join(', ')||'—')}${info('Инструменты',d.prof.toolList.join(', ')||'—')}
    ${info('Снаряжение',[h.gear===-1?d.pack:packContents(d.pack),packContents(d.bgPack),...d.addedItems,h.extra].filter(Boolean).join(', ')||'—')}
    ${d.exhaustion?info('Истощение',d.exhaustion+' · учтён штраф −'+2*d.exhaustion+' к броскам атаки'):''}</div>${ruleReport(h,d,true)}`
}
const focusBase='После урона сделайте спасбросок Телосложения. Сл равна половине урона с округлением вниз, минимум 10'
const focusReminder=focusBase+', максимум 30.'
const countLeft=r=>r.left+' / '+r.max
const roundLabel=n=>n?' · '+n+' р.':''
const choiceLabel=b=>choiceLists[b.kind]?.find(([id])=>id===b.choice)?.[1]
function buffLabel(b){
  const value=b.mode==='flat'?sign(b.value):b.mode==='die'?'+1к'+b.value:buffValues[b.mode]
  return [b.name||buffNames[b.kind],choiceLabel(b),b.skill||buffScopes[b.scope],value,b.source].filter(Boolean).join(' · ')+roundLabel(b.left)
}
function playTools(h,d,paper){
  const f=h.focus,points=sorceryOptions(d)?.points
  const target=f?.kind==='minor'?'Цель в пределах 15 фт.':targetEffects.includes(f?.kind)?'Отмеченная цель':'Действует на меня'
  const active=h.buffs.map(buffLabel)
  const day=d.magicGear?.items?.some(m=>m.summonWait?.some(n=>n>=14400)||m.container?.clone&&m.container.left||m.retreat?.wait||m.retreat?.left)
  const hour=d.magicGear?.items?.some(m=>m.summonWait||m.activation?.cooldown||m.activation?.left&&m.activation.rounds>=600||m.retreat?.wait||m.retreat?.left)||
    h.summons.some(s=>s.left&&(s.fromItem||s.cube))||
    !d.classic&&Object.keys(h.effects).some(k=>potionDurations[k]?.[1]>=600)
  const minute=d.magicGear?.items?.some(m=>m.activation?.smoke&&(m.activation.left||m.activation.clouds)||m.container?.elapsed!=null)||Object.keys(h.effects).some(k=>k.startsWith('scrollWard'))
  const timed=minute||day||hour||f||h.beastForm||h.crafted?.active||Object.keys(h.effects).length||h.buffs.some(b=>b.left)||Object.keys(h.conditionRounds).length||h.summons.some(s=>s.left||s.battle)||activeItems(d).some(m=>m.activation.rounds)
  if(paper)return ''
  return `<div class="playTools">
    <div class="playButtons">
      ${button('powers',d.resources.some(r=>r.featId)?'Умения и черты':'Умения класса','sparkles','small')}
      ${points?button('sorcery','Очки чародейства · '+points.left+'/'+points.max,'','small'):''}
      ${button('summons','Призыв · '+h.summons.length,'','small')}
      ${button('buffs','Бафы · '+h.buffs.length,'','small')}
      ${potionActions(h,d).map(o=>button('potionAction',o.label,'sparkles','small primary',o.key,'title="'+esc(o.note)+'"')).join('')}
      ${timed?button('tick','Раунд прошёл','clock','small'):''}
      ${minute?button('tickMinute','Минута прошла','clock','small'):''}
      ${hour?button('tickHour','Час прошёл','clock','small'):''}
      ${day?button('tickDay','Сутки прошли','clock','small'):''}
    </div>
    ${heroConditions(h,d)}
    ${active.length?'<small>'+esc(active.join(' • '))+'</small>':''}
    ${h.effects.innate?info('Врождённое чародейство',h.effects.innate+' р. · +1 Сл, Преимущество на атаки заклинаниями Чародея'):''}
    ${f?`<div class="focusCard">
      <div class="between wrapRow"><b>Концентрация · ${f.item?link(f.id):spellLink(focusSource(h))}${roundLabel(f.left)}</b>
      ${button('endFocus','Завершить','x','small')}</div>
      <small>${focusReminder}</small>
      <div class="row wrapRow">
      ${f.item?button('summons','Открыть призыв','','small'):f.kind||f.bonus?button('focusTarget',[target,f.weapon,choiceLabel(f),f.self?'да':'нет'].filter(Boolean).join(' · '),'','small','',`aria-pressed="${f.self}"`):'<small>Особые эффекты заклинания отслеживайте вручную.</small>'}
      ${f.item?'':f.bonus?button('clearFocusBonus','Снять · '+buffLabel(f.bonus),'x','small'):button('focusBonus','Свой бонус к броскам','plus','small')}
      ${f.checks.length?button('focusCheck',f.failedCheck?'Провал · выбрать действие':'Спасбросок Тел · Сл '+f.checks[0],'dices','primary small'):''}</div>
    </div>`:''}
  </div>`
}
export function focusCheck(h,result,d){
  const failed=h.focus?.failedCheck
  if(failed){
    const choices=focusItems(h,d),ring=choices.filter(o=>o.dice)
    const bonus=failed.ring
    const controls=ring.map(o=>[o.key,o.dice.map(formula).join(' + ')])
    return '<div class="stack">'+info('Сл '+failed.dc,failed.rolls?
      'к20 ['+failed.rolls.join(', ')+'] · итог '+failed.total:'Провал за столом')+
      (bonus?info('Кольцо совершенной концентрации',[bonus.base,...bonus.rolls].join(' + ')+' = '+
        bonus.rolls.reduce((sum,n)=>sum+n,bonus.base)+' · провал'):'')+
      (ring.length?'<strong>Кольцо совершенной концентрации</strong><small>Добавьте к спасброску одну или две кости хитов. Они тратятся при любом исходе. Реакция не требуется.</small>'+
        (failed.total===undefined?playNumber('focusTotal','Итог спасброска до кольца','',-999,failed.dc-1,true):'')+
        (controls.length>2?formSelect('focusDice','Кости хитов',controls[0][0],controls)+button('focusItem','Бросить кости хитов','dices'):
          '<div class="row wrapRow">'+controls.map(([key,label])=>button('focusItem','Добавить '+label,'dices','',key)).join('')+'</div>'):'')+
      (choices.some(o=>o.key==='bangle')?button('focusItem','Браслет учёного · Реакция до рассвета','sparkles','primary','bangle'):'')+
      (choices.some(o=>o.key==='sharpener')?button('sharpenerReaction','Усилитель разума · Реакция, −1 заряд','sparkles','primary'):'')+
      button('acceptFailure','Принять провал и завершить концентрацию')+'</div>'
  }
  const test=result?.test
  return `<div class="stack">
    ${result?info(result.success?'Концентрация сохранена':'Концентрация потеряна','Сл '+result.dc+(test?' · итог '+test.total+' · к20 '+test.rolls.join(' / ')+' '+sign(test.modifier)+' '+test.notes.join(' · '):'')):''}
    ${result?.message?'<small role="status">'+esc(result.message)+'</small>':''}
    ${h.focus?.checks.length?`<h3>${esc(is14(h)?focusName14(h.focus.id):focusSource(h).name)} · Сл ${h.focus.checks[0]}</h3>
      <small>${is14(h)?focusBase+'.':focusReminder} Осталось проверок — ${h.focus.checks.length}.</small>
      ${button('resolveFocus','Спасбросок Телосложения','dices','primary','roll')}
      <div class="row wrapRow">${button('resolveFocus','Успех за столом','','','keep')}${button('resolveFocus','Провал за столом','','','fail')}</div>`:button('close','Готово','check','primary')}
  </div>`
}
const poolName=p=>(p.pact?'Договор':'Ячейка')+' · '+p.level+' ур. · '+countLeft(p)
const canAct=(h,d)=>!d.conditions.has('incapacitated')&&h.damage<d.hp&&!isDead(h,d)
function formChoices(wild){
  return '<small>После долгого отдыха можно заменить один облик. Дополнительные варианты из бестиария согласуйте с Мастером.</small>'+
    fieldset(wild.known.map((f,i)=>select('choices.beast'+i,'Облик '+(i+1),f.key,
      wild.options.filter(t=>t===f||!wild.known.includes(t)).map(t=>[t.key,t.entry.name+' · ПО '+t.entry.cr]))).join(''),'two')
}
const wildPlacements=[['merge','Слить'],['wear','Оставить'],['drop','На землю']]
function wildEquipment(d){
  const rows=d.formGear.filter(row=>row.away!=='drop')
  if(!rows.length)return ''
  const active=d.wildShape.active
  const options=rows.map(({id,label,away})=>`<label class="formGearRow">
    <span>${esc(label)}</span><select data-form-item="${esc(id)}">${wildPlacements.map(([key,title])=>
      option(key,title,active&&!away?'wear':'merge')).join('')}</select></label>`).join('')
  return details('Снаряжение · '+rows.length+' · выбрать для каждой вещи',
    '<small>Мастер решает, что можно оставить на звере. Слитые вещи вернутся при отмене облика. Упавшие нужно подобрать отдельно.</small>'+
    '<div class="row wrapRow">'+button('setFormGear','Слить всё','','small','merge')+button('setFormGear','Оставить всё','','small','wear')+'</div>'+
    '<div class="formGearList">'+options+'</div>')
}
export function wildMenu(h,d){
  const wild=d.wildShape,pool=d.resources.find(r=>r.action==='shape')
  const blocked=!canAct(h,d)||!pool?.left
  const trades=wildExchanges(h,d)
  const tradeText=pool?.left?'Создать ячейку · каждая способность раз за долгий отдых':'Вернуть 1 применение за ячейку · раз в свой ход'
  return `<div class="stack"><div class="between wrapRow"><b>Осталось ${pool?.left||0} / ${pool?.max||0}</b><span>+${tempGrant(d,wild.temp)} врем. хитов · ${wild.duration/600} ч.</span></div>
    ${wild.active?button('leaveForm','Вернуть свой облик','undo-2','small'):''}
    ${trades.length?details(tradeText,'<div class="row wrapRow">'+trades.map(t=>button('exchangeWild',t.slot?poolName(t.slot):
      (t.slotLevel===1?'Дикое восстановление':'Архидруид')+' · −'+t.cost+' → ячейка '+t.slotLevel+' ур.','','small',t.key)).join('')+'</div>',!pool.left):''}
    ${wildEquipment(d)}
    <small>${wild.active?'Выбор вещей сохранится до следующего превращения.':'По умолчанию снаряжение сливается с обликом.'} Сохраняются хиты, концентрация и больший запас временных хитов.</small>
    ${wild.known.map(f=>`<div class="between wrapRow"><div>${link(f.key)} · ПО ${esc(f.entry.cr)}<small>КЗ ${Math.max(f.entry.ac,wild.moon?13+d.mods[4]:0)} · ${esc(f.entry.fields.Скорость)}</small></div>
      ${button('takeForm','Принять','paw-print','small',f.key,blocked?'disabled':'')}</div>`).join('')}
    ${details('Заменить известные облики',formChoices(wild))}</div>`
}
function wildPanel(h,d,paper){
  const wild=d.wildShape,ground=d.formGear?.filter(r=>r.away==='drop')||[]
  const dropped=ground.length?details('На земле · '+ground.length,
    '<small>Возвращайте вещи на место с разрешения Мастера. Сохранится прежняя экипировка.</small>'+
    ground.map(r=>`<div class="between wrapRow"><span>${esc(r.label)}</span>
      ${paper?'':button('recoverFormGear','Подобрать','','small',r.id,canAct(h,d)?'':'disabled')}</div>`).join(''),paper||!wild?.active):''
  if(!wild)return dropped
  const f=wild.active,open=paper?'':button('wildMenu',f?'Сменить':'Дикий облик','paw-print','small')
  if(!f)return dropped+(paper?info('Известные облики',wild.known.map(x=>x.entry.name).join(', ')):open)
  const kept=d.formGear.filter(r=>!r.away),merged=d.formGear.filter(r=>r.away==='merge')
  const gear=kept.length?'При себе · '+kept.map(r=>r.label).join(', '):merged.length?'Снаряжение слилось с обликом':''
  return `<div class="source"><div class="between wrapRow"><b>${link(f.key)} · ${h.beastForm.left} раундов</b>${open}
    ${paper?'':button('leaveForm','Вернуться','undo-2','small')}</div>
    <small>${esc(f.entry.fields.Скорость)}${gear?' · '+esc(gear):''}</small>
    ${dropped}
    ${wild.moon&&wild.level>=6?'<small>Можно наносить урон излучением. Бонус Мудрости к спасброскам Телосложения учтён.</small>':''}
    ${wild.moon&&wild.level>=14?'<small>Раз за ход при попадании можно добавить 2к10 излучением.</small>':''}
    ${details('Все действия и особенности',paragraphs(f.entry.full.split('\n').slice(2).join('\n'),undefined,monsterLine))}</div>`
}
function companionCard(c,d,paper){
  const active=c.current>0
  const die=(label,expr)=>paper||!active?esc(label):button('monsterRoll',label,'dices','small',expr)
  const strike=c.steel?'Силовой разрыв':'Удар зверя'
  return `<section data-companion="${c.id}"><div class="between wrapRow"><b>${link(c.key,c.name||c.title)}</b>
    <strong>${c.current} / ${c.hp} ХП · КЗ ${c.ac}</strong></div>
    <small>${esc(c.name?c.title+' · ':'')}${esc(c.speed)} · Сл ${c.dc}</small>
    <ul class="companionDice"><li>${strike} ${die(sign(c.attack),'1к20'+sign(c.attack))} ${die(c.damage,c.damage)}
    ${!c.steel&&c.level>=11?' · две атаки':''}<output class="monsterResult" aria-live="polite"></output></li></ul>
    ${paper?'':`<div class="row wrapRow"><input type="number" min="1" max="999" value="1" aria-label="Количество хитов спутника" name="amount" class="companionAmount">
      ${button('companion','Урон','minus','small','damage',active?'':'disabled')}${button('companion','Лечение','plus','small','heal',active&&c.current<c.hp?'':'disabled')}
      ${c.steel?button('companion','Ремонт · '+c.repairs+'/3','wrench','small','repair',c.repairs&&active&&c.current<c.hp?'':'disabled'):''}</div>`}
    ${!paper&&!active?`<small>Если прошло не больше часа, коснитесь спутника и потратьте ячейку. Отметьте восстановление через минуту.</small>
      <div class="row wrapRow">${d.magic.slotPools.filter(p=>p.left).map(p=>button('companion',poolName(p),'','small','revive:'+p.key)).join('')}
      ${button('companion','Новый после долгого отдыха','','small','replace')}</div>`:''}
    ${details('Способности и параметры',`<p>${esc(c.note)}</p><p>Тёмное зрение ${c.dark} фт. · Проверки и спасброски с учётом бонуса владения ${sign(d.pb)}</p>
      <ul class="companionDice"><li>${['Сил','Лов','Тел','Инт','Мдр','Хар'].map((key,i)=>die(key+' '+sign(c.checks[i]),'1к20'+sign(c.checks[i]))).join(' ')}
        <output class="monsterResult" aria-live="polite"></output></li></ul>
      ${c.steel?'<p>Ремонт · 2к8 '+sign(c.mod)+' хитов. Отражение атаки'+(c.level>=15?' также наносит 1к4 '+sign(c.mod)+' силового урона.':'.')+'</p>':
        (c.level>=7?'<p>Можно заменить тип урона на силовой.</p>':'')+(c.level>=11?'<p>По отмеченной цели раз в ход добавьте урон «Метки охотника».</p>':'')}
      ${paper?'':`<label class="field"><span>Имя спутника</span><input name="petName" maxlength="60" value="${esc(c.name)}"></label>
        ${!c.steel&&!c.warcraft?formSelect('beast','Облик после долгого отдыха',c.form,Object.entries(beasts).map(([k,b])=>[k,b.name])):''}
        ${button('companion','Сохранить','check','small','name')}`}`,paper)}</section>`
}
function quickClassChoices(j,ready,raging){
  const timing={rage:'При входе в ярость',short:'После короткого или долгого отдыха',long:'После долгого отдыха',turn:'В начале своего хода'}
  return j.special.choices.filter(g=>g.quick).map(g=>{
    const disabled=!ready||g.quick==='rage'&&raging
    return '<div class="playEntry">'+link(g.article,g.label)+'<small>'+timing[g.quick]+'</small><div class="row wrapRow">'+
      g.options.map(v=>button('usePower',v,v===g.value?'check':'','small','classOption:'+g.key+':'+v,
        `aria-pressed="${v===g.value}"`+(disabled?' disabled':''))).join('')+'</div></div>'
  }).join('')
}
function wrathOfSea(h,d,uses,ready){
  if(!d.jobs.some(j=>j.sub?.name==='Круг моря'))return ''
  const l=d.counts.druid,active=h.effects.seaWrath||h.effects.oceanGift
  const activate=(target,label,cost)=>button('usePower',label+' · −'+cost,'','small','seaWrath:'+target,ready&&uses.left>=cost?'':'disabled')
  return `<div>${link('class/druid#feature.sea.wrath-of-the-sea','Гнев морей')}
    <small>Бонусное действие · ${l>=6?10:5} фт. · ${Math.max(1,d.mods[4])}к6 холодом · ${active?active+' р. осталось':'10 мин.'}</small>
    ${l>=10?'<small>Внутри своей эманации вы можете летать и получаете сопротивление звуку, холоду и электричеству.</small>':''}
    <div class="row wrapRow">${activate('self','На себя',1)}
    ${l>=14?activate('ally','На союзника',1)+activate('both','На обоих',2):''}
    ${active?button('usePower','Завершить','','small','seaWrath:end'):''}</div></div>`
}
function powerRefillMenu(d,target,ready){
  const options=refillOptions(d,target)
  if(!options.length)return ''
  const controls=options.map(({source,key,cost,gain})=>{
    const label=source.level?poolName(source)+(target.refill.perLevel?' → +'+gain:''):
      source.name+' −'+cost+' · '+countLeft(source)
    return button('usePower',(options.length===1?'Вернуть · ':'')+label,'','small',key,ready&&source.left>=cost?'':'disabled')
  }).join('')
  return options.length===1?controls:details('Восстановить за ячейку','<div class="row wrapRow">'+controls+'</div>')
}
function psiPowerMenu(r,powers,ready){
  if(r.action!=='psi'&&r.action!=='psiWhispers')return ''
  const actions=powers.filter(p=>(p.free||p.pool)===r)
  return actions.map(p=>{
    const cost=p.free?.left?'без траты кости':p.conditional?'при успехе':'−1 кость'
    return '<div><small>'+esc(p.hint)+'</small>'+button('usePower',p.label+' · '+cost,'','small',p.key,
      ready&&(p.free?.left||p.pool.left)?'':'disabled')+'</div>'
  }).join('')
}
function classActionMenu(h,d,r,ready,pact){
  const disabled=ready&&r.left?'':'disabled'
  if(r.action==='zealotHeal')return '<small>Бонусное действие · кости самоисцеления</small><div class="row wrapRow">'+
    Array.from({length:r.left},(_,i)=>button('usePower',i+1+'к12','','small','zealotHeal:'+(i+1),h.damage?disabled:'disabled')).join('')+'</div>'
  if(r.action==='portent'){
    const faces=portents(h,r)
    if(!faces.length)return button('recordPortents','Записать '+r.max+'к20','','small',r.key,disabled)
    return '<small>Раз за ход до броска к20. Свои предсказания можно выбрать прямо в окне броска. Для другого существа</small>'+
      faces.slice(0,r.left).map((v,i)=>button('usePower','Взять '+v,'','small','portent:'+i,disabled)).join('')
  }
  if(r.action==='intervention'&&r.left){
    const list=interventionSpells(h,d)
    return formSelect('intervention','Заклинание Жреца',list[0]?.id,list.map(s=>[s.id,(s.level?s.level+' ур.':'Заговор')+' · '+s.name]))+
      button('intervention','Выбрать заклинание','','small',r.key,disabled)
  }
  if(r.action==='orbit'&&r.left<r.max)return button('usePower','+1 за промах Мистическим зарядом · раз в ход','','small','orbitMiss',ready?'':'disabled')+
    button('usePower','Все за ячейку Магии договора','','small','orbitPact',ready&&pact?.left?'':'disabled')
  if(r.action==='cunning'&&d.counts.warlock>=10&&d.jobs.some(j=>j.sub?.name==='Небожитель'))return '<small>Небесная стойкость · после ритуала или отдыха вы получаете временные хиты ('+tempGrant(d,d.counts.warlock+d.mods[5])+'), до 5 видимых существ по '+(Math.floor(d.counts.warlock/2)+d.mods[5])+'.</small>'
  return ''
}
export function classMenu(h,d,message='',confirmPsi){
  const ready=canAct(h,d)
  const powers=d.resources.filter(r=>r.featId)
  const {options}=restOptions(d)
  const pact=d.magic.slotPools.find(p=>p.pact)
  const psionics=psiPowers(d)
  const power=(r)=>{
    const fallback=r.action==='innate'&&!r.left&&d.counts.sorcerer>=7&&sorceryOptions(d)?.points.left>=2
    const blocked=!ready||!r.left&&!fallback||r.action==='wind'&&!h.damage||r.action==='innate'&&h.effects.innate||r.action==='rage'&&(h.effects.rage||d.heavy)||r.action==='cunning'&&pact?.left===pact?.max||r.key==='petSpell'&&!d.pet.nearby
    const recovery=r.key.endsWith('sorceryRecovery')
    const strike=r.action==='soulFragments'&&soulStrike(d)
    const action=strike?'Скалывание душ · 1':recovery?'При коротком отдыхе':fallback?'За 2 очка':['points','psi','focus','trinkets'].includes(r.action)?'Потратить 1':'Применить'
    const initiative=['persistentRage','metabolism'].includes(r.action)
    return `<div class="playEntry"><div class="between wrapRow"><div><b>${r.article?link(r.article,r.name):esc(r.name)} · ${countLeft(r)}</b><small>${r.recovery||resets[r.reset]}</small></div>
      ${r.featId?featOptions(h,d,r).map((o,i)=>button('featPower',o.label,'','small',r.key+':'+i)).join(''):
        r.cast?button('cast','Кастовать','','small',r.cast,ready?'':'disabled'):initiative||r.action==='psiWhispers'?'':
        r.action==='horsemen'&&h.effects.horsemen?button('usePower','Завершить','','small','endHorsemen',ready?'':'disabled'):
        r.action==='dragonWings'&&h.effects.dragonWings?button('usePower','Развеять','','small','dismissWings',ready?'':'disabled'):
        r.action==='slotRecovery'?button('restSlots','Выбрать ячейки','','small','',options.some(o=>o.r===r)&&!isDead(h,d)?'':'disabled'):recovery||['split','landSpell','spiritAdvice','thirdEye','intervention','portent','grave','tides','overchannel','zealotHeal'].includes(r.action)?'':button('usePower',action,'','small',r.key,blocked?'disabled':'')}
      ${r.action==='points'?button('sorcery','Обменять','','small'):''}</div>
      ${r.hint?'<small>'+esc(r.hint)+'</small>':''}
      ${r.action==='horsemen'?'<small>Бонусное действие · любой эффект рун'+(h.effects.horsemen?roundLabel(h.effects.horsemen):' · 10 минут')+'</small>':''}
      ${initiative?'<small>Восстановление можно выбрать в результате броска Инициативы.</small>':''}
      ${psiPowerMenu(r,psionics,ready)}
      ${powerRefillMenu(d,r,ready)}
      ${classActionMenu(h,d,r,ready,pact)}
      ${r.action==='psiMove'?'<small>Действие Магия · в пределах 30 фт. · перемещение до 30 фт.</small>':''}
      ${r.action==='psiLeap'?'<small>Бонусное действие · полёт '+2*d.speed+' фт. до конца хода</small>':''}
      ${r.action==='soulKeeper'?'<small>При гибели врага в 60 фт. · вы или союзник в 60 фт. восстанавливаете '+2*d.counts.cleric+' хитов. Отметьте лечение на листе.</small>':''}
      ${r.action==='undyingRage'?'<small>При Ярости дикой природы вместо 0 хитов отметьте '+2*d.counts.ranger+' хитов, если вы не убиты мгновенно.</small>':''}
      ${r.action==='shape'?wrathOfSea(h,d,r,ready):''}
      ${recovery?'<small>Выберите короткий отдых с восстановлением в разделе ресурсов.</small>':''}
      ${r.key==='soulTrinkets'?'<small>Реакцией при смерти видимого существа в пределах 30 фт. можно получить 1 сувенир. Отметьте его в снаряжении или ресурсах.</small>':''}
      ${strike?`<small>Раз в свой ход вместо одной атаки · эманация 10 фт. · Ловкость Сл ${strike.dc}. При провале ${strike.count}к12 ${sign(strike.bonus)} Психического урона${strike.bonus>0?' и +'+strike.bonus+' к вашим хитам':''}.</small>
        <small>Реакция, когда видимый враг погиб в пределах 30 фт.${d.counts.ranger>=15?' При броске Инициативы с пустым запасом вернётся 1 фрагмент.':''}</small>
        ${button('usePower','Вернуть 1 за гибель врага','','small','restoreFragment',ready&&r.left<r.max?'':'disabled')}`:''}
      ${r.action==='arcaneShot'?'<small>Раз в ход · оружие со свойством Боеприпас.'+(d.counts.fighter>=10?' В результате броска Инициативы можно вернуть одно применение.':'')+'</small>'+specialLinks(d.jobs.find(j=>j.id==='fighter')):''}
      ${r.action==='magicAmmo'?link('class/fighter#feature.arcane.magical-ammunition','Свойства боеприпаса')+
        (r.left?'':button('usePower','Вернуть за Второе дыхание','','small','restoreAmmo',ready&&d.resources.some(p=>p.action==='wind'&&p.left)?'':'disabled')):''}
      ${r.action==='totemKnowledge'&&!r.left?button('usePower','Восстановить за 1 Ярость','','small','restoreTotem',ready&&d.resources.some(p=>p.action==='rage'&&p.left)?'':'disabled'):''}
      ${r.key==='petSpell'?'<small>'+(d.pet.nearby?'Зверь тратит действие. Проверьте дистанцию заклинания до охотника.':'Нужен спутник в пределах 60 фт.')+'</small>':''}
      ${r.action==='slotRecovery'?'<small>После короткого отдыха · до '+Math.ceil(d.counts[r.job]/2)+' уровней ячеек суммарно, каждая до 5-го уровня.</small>':''}
      ${r.action==='landSpell'?'<small>Один общий заряд. Нажмите «Кастовать» у заклинания круга.</small>':''}
      ${r.action==='spiritAdvice'?'<small>Одно применение на оба заклинания. Нажмите «Кастовать» у «Гадания» или «Подсматривания».</small>':''}
      ${r.action==='thirdEye'?(r.left?'<small>Бонусное действие · до начала отдыха</small><div class="row wrapRow">'+thirdEyeModes.map(mode=>button('usePower',mode,'','small','thirdEye:'+mode,ready?'':'disabled')).join('')+'</div>':
        '<small>'+esc(d.jobs.find(j=>j.id==='wizard').special.eye||'Применение потрачено')+' · до начала отдыха</small>'):''}
      ${r.action==='cunning'&&pact?'<small>Ритуал 1 мин. · вернуть до '+(d.counts.warlock===20?pact.max:Math.ceil(pact.max/2))+' ячеек Магии договора. Сейчас '+countLeft(pact)+'.</small>':''}
      ${r.action==='split'?(r.left?'<small>Выберите при добавлении призванного духа.</small>':details('Вернуть за ячейку 5-го уровня или выше','<div class="stack">'+d.magic.slotPools.filter(p=>p.level>=5).map(p=>button('usePower',poolName(p),'','small','split:'+p.key,p.left&&ready?'':'disabled')).join('')+'</div>')):''}
      ${r.action==='wind'?'<small>Лечение 1к10 + '+d.counts.fighter+' · нужно потерять хиты.</small>':''}
      ${r.action==='innate'?'<small>'+durations.innate[2]+(h.effects.innate?roundLabel(h.effects.innate):'')+'</small>':''}
      ${r.action==='dragonWings'?'<small>Бонусное действие · полёт 60 фт.'+(h.effects.dragonWings?roundLabel(h.effects.dragonWings):' · 1 час')+'</small>'+
        (r.left?'':button('usePower','Вернуть за 3 очка чародейства','','small','restoreWings',ready&&sorceryOptions(d)?.points.left>=3?'':'disabled')):''}
      ${r.action==='inspire'&&d.counts.bard>=5&&r.left<r.max?details('Вернуть вдохновение за ячейку','<div class="stack">'+d.magic.slotPools.map(p=>button('usePower',poolName(p),'','small','bard:'+p.key,p.left&&ready?'':'disabled')).join('')+'</div>'):''}
    </div>`
  }
  return `<div class="stack"><div role="status">${esc(message)}</div>
    ${confirmPsi?button('usePower','Успех · потратить кость Плута','','primary',confirmPsi):''}
    ${ready?'':warn('Сейчас герой не может действовать.')}
    ${powers.length?'<h3>Черты</h3>'+powers.map(power).join(''):''}
    ${d.jobs.map(j=>`<h3>${esc(j.c.name)} · ${j.levels} ур.</h3>
      ${quickClassChoices(j,ready,h.effects.rage)}
      ${d.resources.filter(r=>r.job===j.id).map(power).join('')}
      ${details('Все умения · '+j.c.name,classFeatures(j))}`).join('')}
    <small>Для остальных ресурсов кнопка списывает одно применение. Цели и затраты действий определяйте за столом.</small></div>`
}
export function sorceryMenu(h,d,message=''){
  const {points,convert,create}=sorceryOptions(d),ready=canAct(h,d)
  return `<div class="stack">
    <div class="between"><strong>Осталось · ${countLeft(points)}</strong>${button('powers','Умения класса','','small')}</div>
    <div role="status">${esc(message)}</div>
    ${ready?'':warn('Сейчас герой не может действовать.')}
    <h4>Ячейка → очки</h4>
    ${points.left===points.max?'<small>Очки уже на максимуме.</small>':''}
    ${convert.map(({pool:p,gain})=>button('convert',poolName(p)+' → +'+gain+(gain&&gain<p.level?' · сгорит '+(p.level-gain):''),'','',p.key,ready&&gain&&p.left?'':'disabled')).join('')}
    <h4>Очки → ячейка</h4>
    <small>Бонусное действие. Созданные ячейки исчезнут после долгого отдыха.</small>
    ${create.map(({cost,level,min})=>button('convert',cost+' очк. → '+level+' ур.'+(d.counts.sorcerer<min?' · с '+min+' ур. чародея':''),'','','create'+level,ready&&d.counts.sorcerer>=min&&points.left>=cost?'':'disabled')).join('')}
  </div>`
}
const playInput=(name,label,value='',attrs='maxlength="60"')=>`<label class="field"><span>${label}</span><input name="${name}" value="${esc(value)}" ${attrs}></label>`
const playNumber=(name,label,value,min,max,required=false)=>playInput(name,label,value,`type="number" min="${min}" max="${max}" ${required?'required':''}`)
const playCheck=(name,label,checked)=>`<label class="hpCritical"><input name="${name}" type="checkbox" ${checked?'checked':''}> ${label}</label>`
export function recoveryMenu(d){
  const {options,sorcery,grimoire,memorize}=restOptions(d)
  const rows=list=>[['','Без замены'],...list.map(s=>[s.id,s.level+' ур. · '+spellTitle(s)])]
  return `<form id="restSlots">
    ${options.length?'<p>Выберите, сколько ячеек каждого уровня вернуть. Магия договора восстанавливается отдельно.</p>':''}
    ${options.map(({r,limit,pools,focus,prices})=>focus?`<div class="playEntry">
      <strong>Мистическая сосредоточенность · одна ячейка</strong>
      <small>Доступно очков до отдыха · ${countLeft(r)}. После обмена короткий отдых вернёт все очки.</small>
      ${fieldset(pools.map(p=>playNumber(r.key+':'+p.key,p.level+' ур. · за '+prices[p.level-1]+' очк.',0,0,1)).join(''))}
    </div>`:`<div class="playEntry">
      <strong>${esc(r.name)} · до ${limit} уровней</strong>
      ${r.job==='wizard'&&d.magicGear.scarlet?'<small>Алая книга заклинаний · при восстановлении ячеек лечение на '+formula(d.magicGear.scarlet)+'</small>':''}
      ${fieldset(pools.map(p=>playNumber(r.key+':'+p.key,p.level+' ур. · осталось '+countLeft(p),0,0,Math.min(p.max-p.left,Math.floor(limit/p.level)))).join(''))}
      ${r.job==='wizard'&&grimoire?playCheck('grimoire','Книга в руке · Сила могил, снять один уровень истощения',false):''}
    </div>`).join('')}
    ${memorize?`<div class="playEntry"><strong>Запомнить заклинание${d.magicGear.scarlet?' · Алая книга заклинаний':''}</strong>
      <small>Замените подготовленное заклинание другим из книги. Оба останутся в книге.</small>
      ${Array.from({length:memorize.limit},(_,i)=>fieldset(formSelect('forget'+i,'Снять подготовку','',rows(memorize.group.selected))+
        formSelect('remember'+i,'Подготовить','',rows(memorize.pool)))).join('')}</div>`:''}
    ${sorcery?playCheck('sorcery','Также использовать Чародейское восстановление',false):''}
    ${formSave('Завершить короткий отдых')}</form>`
}
const choicesFor=kind=>choiceLists[kind]?formSelect('choice',({enhance:'Характеристика',size:'Размер',guidance:'Навык'})[kind]||'Тип урона','',choiceLists[kind]):''
export function saveContext(d,i){
  const magic=d.effects.circle||d.classic&&d.r.id==='gnome'&&i>=3
  const poison=!d.classic&&d.magicGear.poisonGuard&&!d.conditionImmunity.has('poisoned')&&!d.effects.purity
  const arathi=hasAzeroth(d,'Наследие арати')&&!d.conditionImmunity.has('charmed')&&!d.effects.purity
  if(!magic&&!d.effects.purity&&!d.effects.spellGuard&&!poison&&!arathi)return ''
  const choice=(kind,label)=>button('saveContext',label,'dices','',i,`data-kind="${kind}"`)
  return '<div class="stack">'+choice('saveRoll','Обычный спасбросок')+
    (magic?choice('magicSave','Против заклинания или магического эффекта'):d.effects.spellGuard?choice('spellSave','Против заклинания'):'')+
    (poison?choice('poisonSave','Избежать или прекратить Отравление'):'')+
    (arathi?choice('charmSave','Наследие арати · избежать или прекратить Очарование'):'')+
    (d.effects.purity?choice('conditionSave','Против испуга, глухоты, слепоты, отравления, очарования, ошеломления или паралича'):'')+'</div>'
}
export function buffFields(kind,scope='attack',mode='flat'){
  if(kind!=='custom')return choicesFor(kind)
  if(scope==='ac')mode='flat'
  return fieldset(formSelect('scope','На что влияет',scope,Object.entries(buffScopes))+
    formSelect('mode','Бонус или штраф',mode,Object.entries(buffValues).filter(([id])=>scope!=='ac'||id==='flat'))+
    (scope==='skill'?formSelect('skill','Навык','',choiceLists.guidance):'')+
    (mode==='flat'?playNumber('value','Величина',1,-99,99,true):mode==='die'?formSelect('value','Кость',4,[4,6,8,10,12].map(n=>[n,'1к'+n])):''),'two')
}
export function buffMenu(h){
  return `<div class="stack">
    ${h.buffs.map((b,i)=>`<div class="between playEntry"><span>${esc(buffLabel(b))}</span>${button('dropBuff','Снять','','small',i)}</div>`).join('')}
    <small>Эффекты союзников сохраняются при смене вашей концентрации. Одинаковые бонусы от одного заклинания не суммируются.</small>
    </div><form id="allyBuff">
    ${formSelect('kind','Эффект','bless',Object.entries(buffNames))}
    <div id="buffName" hidden>${playInput('name','Название')}</div>
    <div id="buffFields"></div>
    ${fieldset(playInput('source','Кто наложил')+playNumber('left','Раундов',10,0,14400))}
    <small>10 раундов = 1 минута. Оставьте 0 до ручного снятия.</small>
    ${formSave('Добавить эффект')}</form>`
}
export function focusBonusForm(){
  return `<form id="focusBuff">
    <p>Дополнительный эффект для вашего героя. Применяется вместе со встроенными бонусами до окончания концентрации.</p>
    <div id="buffFields">${buffFields('custom')}</div>
    ${formSave('Применить')}</form>`
}
export function summonMenu(h,d){
  return `<div class="stack">
    ${button('editSummon','Добавить существо','plus','primary',-1,h.summons.length>=20?'disabled':'')}
    ${!h.summons.length?'<p>Добавьте фамильяра или другое существо из бестиария. Можно вписать параметры вручную.</p>':''}
    ${h.summons.map((row,i)=>{
      const s=summonStats(d,row)
      const damage=s.damage+(s.extra?' + '+s.extra:'')
      return `<div class="playEntry stack">
        <div class="between wrapRow"><h3>${esc(s.name)}</h3><div class="row">
        ${row.fromItem||row.cube?'':ib('editSummon','pencil','Изменить',i)}${button('dropSummon',row.battle?'Снять боевую форму':row.hostile||row.defiant||row.itemChoice==='construct'?'Убрать с листа':!row.bound&&transformed(row)?'Вернуть предмет':'Отпустить','','small',i)}</div></div>
        <div>${s.fromItem?(s.itemCopy?'Реплика №'+s.itemCopy+' · ':'')+link(s.fromItem)+' ':''}${s.spell?link('spells/'+s.spell)+' · '+s.level+' ур. ':''}${s.key?link(s.key):''}${s.bound?' · Концентрация':''}</div>
        <b>КЗ ${s.ac} · Хиты ${s.current}/${s.hp}${s.temp?' + '+s.temp+' врем.':''}${s.dc?' · Сл '+s.dc:''}</b>
        <small>${esc([s.type,s.speed].filter(Boolean).join(' · '))}</small>
        ${s.traits.map(t=>'<small>'+esc(t)+'</small>').join('')}
        ${s.canAttack?`<div class="row wrapRow">${button('summonAttack','Атака '+sign(s.attack),'dices','small',i)}
          ${s.damage?button('summonDamage','Урон · '+damage,'','small',i,damageRoll(s.damage)||/^\d{1,4}$/.test(s.damage)?'':'disabled'):''}</div>`:''}
        ${s.rolls.map((r,j)=>button('summonEffect',r.label+' · '+formula(r),'dices','small',i,`data-roll="${j}"`)).join('')}
        ${s.notes?info('Заметки',s.notes):''}
        <form class="summonHp" data-index="${i}">
          ${fieldset(playNumber('amount','Сумма','',1,9999,true)+formSelect('type','Тип урона','',[['','Итоговый'],...damageTypes]))}
          ${s.reaction?playCheck('reaction','Сопротивление реакцией · ½ урона',false):''}
          ${row.fromItem&&row.key==='bestiary/29384-domestic-wonder'?playCheck('holdOn','Не критическое попадание · спасбросок Телосложения успешен, оставить 1 хит',false):''}
          <div class="row"><button class="harm" value="-1">Урон</button><button class="heal" value="1">Лечение</button></div>
        </form></div>`
    }).join('')}</div>`
}
export function formOptions(d,id,key,query=''){
  const forms=summonForms(d,id).filter(e=>[e.name,e.en].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const custom=summonSpells.find(s=>s.id===id)?.en!=='Find Familiar'
  return (custom?option('','Свои параметры',key):'')+forms.map(e=>option(e.key,e.name+' · '+e.cr,key)).join('')
}
export function summonEditor(h,d,index,prefill={}){
  const saved=h.summons[index],old=saved?.battle||saved,id=prefill.spell??old?.spell??''
  const spell=summonSpells.find(s=>s.id===id),familiar=spell?.en==='Find Familiar'
  const {necro,master}=summoner(d)
  const base=familiar?'Owl':{'Animate Dead':'Skeleton','Create Undead':'Ghoul','Phantom Steed':'Riding Horse'}[spell?.en]
  const same=old?.spell===id&&!prefill.recast
  const card=spirits.get(id),form=same?old.spiritForm:card?.forms[0].label
  const key=same?old.key:base?summonForms(d,id).find(e=>e.en===base)?.key:card?.key||''
  const preset=card?spiritPreset(d,id,form,prefill.level||card.base,prefill.sourceKey):summonPreset(key)
  const row=same?old:{...prefill,...preset,notes:old?.notes}
  if(!same&&spell?.en==='Phantom Steed')row.speed='100 фт.'
  const type=row.wildCompanion?'Фея':familiar&&row.type==='Зверь'?'Небожитель':row.type||(spell?.en==='Summon Undead'?'Нежить':'')
  return `<form id="summonForm" data-index="${index}">
    ${row.recast?'<input type="hidden" name="recast" value="1">':''}
    ${spell?.en==='Battle Familiar'&&summonSpells.find(s=>s.id===saved?.spell)?.en==='Find Familiar'?
      '<p>Фамильяр сохраняет свой тип и хиты. Хиты боевой формы станут временными.</p>':
      row.recast?warn('При сохранении существо «'+old.name+'» будет заменено новым.'):''}
    ${row.wildCompanion?'<input type="hidden" name="wildCompanion" value="1"><p>Дикий спутник · Фея до долгого отдыха.</p>':''}
    ${row.shadowBeast?'<input type="hidden" name="shadowBeast" value="1"><small>Звери дурных знамений · враги в пределах 5 фт. от зверя совершают с Помехой спасброски против ваших заклинаний.</small>':''}
    ${row.phantom?'<input type="hidden" name="phantom" value="1"><p>Призрачные существа · укажите полные хиты, они будут уменьшены вдвое.</p>':''}
    ${formSelect('spell','Источник',id,[['','Свой призыв'],...summonSpells.filter(s=>!s.wow||h.wow||s.id===id).map(s=>[s.id,s.name+(s.wow?' · WoW':'')])])}
    ${spell?fieldset(playNumber('level','Уровень заклинания',row.level||spell.level,spell.level,9,true)+playCheck('slotted','Сотворено ячейкой',row.slotted)):''}
    ${!old&&splitSpell(id)&&d.resources.some(r=>r.action==='split'&&r.left)?playCheck('split','Разделённый вызов · два духа с половиной хитов, нужна ячейка',false):''}
    ${row.minuteDragon?'<input type="hidden" name="minuteDragon" value="1"><small>Дракон-спутник · без концентрации · осталось раундов '+(row.left||10)+'</small>':
      row.minuteBeast?'<input type="hidden" name="minuteBeast" value="1"><small>Вызов зверя · без концентрации · осталось раундов '+(row.left||10)+'</small>':
      id&&h.focus?.id===id?playCheck('bound','Исчезает при потере концентрации',row.bound!==false):''}
    ${card?`<input type="hidden" name="key" value="${esc(key)}">
      ${formSelect('spiritForm','Облик',form||'',[...card.forms.map(f=>f.label),['','Свои параметры']])}
      ${d.magic.sources.length?formSelect('sourceKey','Атака и Сл заклинаний',row.sourceKey,d.magic.sources.map(s=>[s.key,s.label])):''}
      <small>${link(card.key,'Блок характеристик')} · При смене уровня, источника или облика параметры пересчитаются.</small>`:
    `${playInput('search','Поиск в бестиарии','','type="search" autocomplete="off"')}
    <label class="field">Облик<select name="key">${formOptions(d,id,key)}</select></label>
    <small>Проверьте параметры с учётом уровня заклинания. Из бестиария подставляется первая распознанная атака.</small>`}
    ${fieldset(playInput('name','Имя',row.name,'required maxlength="60"')+playInput('type','Тип существа',type,'maxlength="40"')+
      playNumber('ac','КЗ',row.ac,1,99,true)+playNumber('hp','Макс. хитов',row.hp,1,9999,true)+
      playNumber('attack','Бонус атаки',row.attack,-30,99)+playInput('damage','Урон, напр. 1к6+2',row.damage,'maxlength="80"')+
      playNumber('dc','Сл',row.dc,1,99)+playInput('speed','Скорость',row.speed,'maxlength="160"'),'two')}
    ${familiar&&d.traits.includes('Друг-фамильяр')?'<p>Укажите базовые хиты. Друг-фамильяр добавляет '+2*(row.friendLevel||d.level)+' хитов.</p>'+
      (d.traits.includes('Стихийный фамильяр')?formSelect('energy','Стихийный фамильяр · сопротивление',row.energy,familiarEnergy):'')+
      (d.traits.includes('Потусторонний фамильяр')?formSelect('power','Потусторонний фамильяр · сопротивление',row.power,[['','Без усиления'],...familiarPower]):''):''}
    ${familiar&&master?formSelect('move','Облачение хозяина цепи',row.move,[['fly','Полёт'],['swim','Плавание']]):''}
    ${necro>=6?playCheck('book','Книга заклинаний в руке',row.book!==false):''}
    ${necro?playCheck('near','Существо в пределах 60 футов',row.near!==false):''}
    <label class="field">Заметки<textarea name="notes" maxlength="1000">${esc(row.notes)}</textarea></label>
    ${formSave(old?'Сохранить':'Добавить')}</form>`
}
export function slotDetails(d){
  return d.magic.slotPools.map(p=>info((p.pact?'Магия договора':'Ячейки')+' · '+p.level+' ур.',p.left+' / '+p.max+' · '+resets[p.reset])).join('')+
    rodAction(d.magic.rodRecovery)+(sorceryOptions(d)?button('sorcery','Обменять очки и ячейки','sparkles','wide'):'')
}
export function ownSpellForm(d,s){
  const wizard=d.magic.groups.some(g=>g.book)
  const lvl=s?.level??1
  const toBook=s?.inBook??wizard
  return `<form id="ownSpell" class="stack" data-id="${s?.id||''}">
    ${playInput('name','Название',s?.name,'required maxlength="80"')}
    ${fieldset(formSelect('level','Уровень',lvl,Array.from({length:10},(_,i)=>[i,i||'Заговор']))+
      formSelect('school','Школа',s?.school||'Воплощение',schools))}
    ${wizard||toBook?playCheck('inBook','Записать в книгу волшебника · требует подготовки',toBook):''}
    <small data-book-note>В книге используются Интеллект и обычные ячейки. Заклинание станет доступно, когда волшебник сможет изучать этот уровень.</small>
    <div data-own-fields>${fieldset(formSelect('stat','Характеристика',s?.stat??d.magic.sources[0]?.stat??3,byIndex(abilities))+
      formSelect('mode','Сотворение',s?.mode||'slots',Object.entries(spellModes)))}</div>
    ${fieldset(playInput('time','Время сотворения',s?.time||'Действие','maxlength="80"')+playInput('range','Дистанция',s?.range,'maxlength="100"')+
      playInput('duration','Длительность',s?.duration||'Мгновенная','maxlength="100"')+playInput('components','Компоненты',s?.components,'maxlength="180"'))}
    <div class="row wrapRow">${playCheck('ritual','Ритуал',s?.ritual)}${playCheck('concentration','Концентрация',s?.concentration)}</div>
    <h3>Броски</h3>
    ${formSelect('check','Попадание',s?.check||'none',Object.entries(spellChecks))}
    ${fieldset(formSelect('result','Эффект',s?.result||'damage',Object.entries(spellResults))+
      playInput('damageType','Тип урона',s?.damageType,'maxlength="50"')+
      playNumber('count','Число костей',s?.count??0,0,50,true)+formSelect('sides','Кость',s?.sides||6,[4,6,8,10,12,20,100].map(n=>[n,'к'+n]))+
      playNumber('bonus','Постоянный бонус',s?.bonus??0,-999,999,true)+playNumber('scale','Доп. костей',s?.scale??0,0,10,true))}
    ${playCheck('addMod','Добавлять модификатор характеристики',s?.addMod)}
    <small>Дополнительные кости добавляются за каждый уровень ячейки выше базового. У заговоров — на 5-м, 11-м и 17-м уровнях героя. Для заклинания без броска оставьте нули.</small>
    <label class="field">Описание<textarea name="description" rows="4" maxlength="5000">${esc(s?.description)}</textarea></label>
    ${s?button('deleteOwnSpell','Удалить заклинание','x','small',s.id):''}
    ${formSave(s?'Сохранить':'Добавить заклинание')}</form>`
}
export function spellRollMenu(src,s,plan,cast,levelPicker=false,feedback=''){
  const {attack,rolls,saves,dc,level,notes}=plan
  const bonus=plan.strike?.attack??src.attack
  return `<div class="stack spellRollMenu">
    ${info(src.label,(level?level+' ур.':'Заговор')+' · '+(cast?'Сотворено. Повторные броски без расхода ресурсов.':'Предпросмотр · без расхода ресурсов'))}
    ${levelPicker&&s.level&&s.level<9?formSelect('rollLevel','Уровень ячейки',level,Array.from({length:10-s.level},(_,i)=>s.level+i)):''}
    ${saves.length?info('Спасбросок цели · Сл '+dc,saves.join(' / ')):''}
    ${notes.map(n=>'<small>'+esc(n)+'</small>').join('')}
    ${plan.weapons?formSelect('rollWeapon','Оружие',plan.weaponIndex,byIndex(plan.weapons)):''}
    ${plan.strikeDice?'<small>К урону добавится '+plan.strikeDice[3]+'к6 Излучением.</small>':''}
    ${feedback?'<b role="status">'+esc(feedback)+'</b>':''}
    ${plan.test?button('castTest',plan.test.label,'dices','primary'):''}
    ${attack?button('castAttack','Атака · 1к20 '+sign(bonus),'dices','primary'):''}
    ${rolls.map((r,i)=>'<div class="row wrapRow">'+button('castDie',r.label+' · '+formula(r),'dice-5',attack?'':'primary',i)+
      (r.hit&&r.count?button('castCrit','Крит · '+formula({...r,count:r.count*2}),'','small',i):'')+'</div>').join('')}
    ${s.custom?info(s.name,s.description):link('spells/'+s.id,'Описание заклинания')}
    </div>`
}
export function castMenu(cast,focus,attacks=[],currentSpell){
  const kind=spellEffects[cast.spell.en],timed=timedSpell(cast.spell)&&cast.caster?.itemVariant!=='appearance'
  const noFocus=o=>o.noFocus||timed&&!needsFocus(cast.spell,o.pool?.level||o.level||cast.spell.level)
  const flexible=cast.options.some(noFocus)
  const target=targetEffects.includes(kind)
  const item=cast.item
  const source=item&&cast.sources.length>1?formSelect('deviceSource','Заклинательная характеристика',cast.sourceKey,
    cast.sources.map(s=>[s.key,s.label+' · '+abilities[s.stat]])):''
  const checks=cast.check?warn(cast.check.label+' · Сл '+cast.check.dc+(cast.check.failure?'. '+cast.check.failure+' Таблица к100 определяется автоматически.':item?.cantripSource?
    '. При провале действие и попытка тратятся, заговор не срабатывает.':'. При провале свиток исчезнет.')):''
  const method=o=>{
    const label=o.label+(flexible?(noFocus(o)?' · без концентрации':' · концентрация'):'')+
      (o.staff?' · '+o.staff:'')+
      (o.overchannel?' · Перегрузка '+(o.overchannel.count?o.overchannel.count+'к12 себе':'без вреда'):'')+
      (o.wish?' · восстановление через 2к4 долгих отдыхов':'')+(o.surge?' · Всплеск '+o.surge+'к100':'')+
      (!item&&o.pool?' · '+o.pool.left+'/'+o.pool.max:'')
    return (item&&o.note?'<small>'+esc(o.note)+'</small>':'')+button(item?'castItemWith':'castWith',label,'sparkles','',cast.token,
      'data-method="'+esc(o.method)+'" '+(o.unavailable?'disabled':''))
  }
  return info(cast.source,cast.spell.level?cast.spell.level+' ур.':'Заговор')+
    (cast.ringMaterial?info('Компонент в кольце',cast.ringMaterial+' · свободная рука для доступа к нему не нужна. Соматический компонент учитывайте отдельно.'):'')+
    (cast.reason?warn(cast.reason):
      source+(item?info('Сл '+cast.caster.dc,'Атака '+sign(cast.caster.attack)+(cast.options.some(o=>o.slot)?'':' · без ячейки'))+checks+
        (cast.options.some(o=>o.saveCharge)?'<small>Вор · на 6 на к6 заряды сохранятся.</small>':''):'')+
      (cast.dragonCompanion||cast.beastDuration?formSelect(cast.beastDuration?'beastDuration':'dragonDuration',
        cast.beastDuration?'Звери дурных знамений'+(cast.shadowBeast?' · без материального компонента':''):'Дракон-спутник · без материального компонента',focus?'minute':'focus',
        [['focus','До 1 часа · концентрация'],['minute','1 минута · без концентрации']])+
        (cast.beastDuration?'<small>Повторный «Вызов зверя» завершает минутный призыв.</small>':'')+
        (focus?info('Сейчас',currentSpell?.name||book.get('spells/'+focus.id)?.name||'Концентрация')+'<small>Только часовой вариант прервёт текущую концентрацию и связанный с ней призыв.</small>':''):
        flexible?info('Концентрация','Варианты без концентрации отмечены ниже. Они сохранят текущую концентрацию.') :
        timed?info('Концентрация',focusReminder)+(focus?warn('Новая концентрация завершит «'+(currentSpell?.name||book.get('spells/'+focus.id)?.name||'заклинание')+'» и связанный призыв.'):''):'')+
      (kind&&kind!=='shield'?(cast.options[0]?.selfOnly?'':formSelect('self',target?'Учитывать для бросков':'Цель эффекта','on',
        target?[['on',kind==='minor'?'Цель в пределах 15 фт.':'Атакую отмеченную цель'],['off','Другая цель']]:[['on','На себя'],['off','Только на других']]))+
        (cast.options[0]?.overrideChoice?'':choicesFor(kind)):'')+
      (kind==='elemental'?formSelect('weapon','Немагическое оружие',null,attacks.filter(a=>a.item&&!a.weaponKey).map(a=>a.name)):'')+
      (cast.undead?.length&&cast.options.some(o=>o.pool?.level)?formSelect('heal','Оздоровление нежити · только при трате ячейки',-1,[[-1,'Не применять'],...cast.undead.map(s=>[s.index,s.name+' · потеряно '+s.lost])]):'')+
      (cast.aberrant?formSelect('markDice',cast.aberrant.name,'',[['','Не тратить Кости хитов'],...cast.aberrant.choices.map(c=>[c.key,'Потратить '+c.label])]):'')+
      (cast.overchannel?playCheck('overchannel','Перегрузка · максимальный урон в этот ход за ячейку 1–5 ур.',false):'')+
      (cast.staff?playCheck('staff',cast.staff==='Анафема'?'Анафема · к6 выше уровня сохранит ячейку (1–5 ур.)':'Благодарение · рассчитать эффект на уровень выше',true):'')+
      '<p>Выберите способ сотворения.</p><div class="stack">'+cast.options.map(method).join('')+'</div>')
}
function spellLine(s,src,g,paper,d){
  const f=spellFields(s)
  const free=spellResource(d,src,g,s)
  const ritual=isRitual(s)&&!g.wildCompanion&&(!g.featureOnly||g.ritualOnly)
  const time=g.castTime||(g.ritualOnly?'Только ритуал':g.wildCompanion?'Действие Магия':f['Сотворение'].split(',')[0])
  const flags=[s.level?s.level+' ур.':'Заговор',time,ritual&&!g.ritualOnly&&!time.includes('Ритуал')&&'Ритуал',
    timedSpell(s)&&'Концентрация · при уроне спасбросок Тел',g.components||(g.wildCompanion?'В, С · без материальных компонентов':f['Компоненты']),src.cantripEffects?.get(s)?.range||f['Дистанция'],
    d.magicGear?.componentRing?.component?.id===s.id&&'М в кольце · доступ без свободной руки',
    g.mode&&s.level&&spellModes[g.mode],g.invocation,g.shared==='soulFragments'&&(g.fragmentOnly?(g.cost===2?'За 2 фрагмента':'За 1 фрагмент'):'Бонусным действием за 1 фрагмент'),
    free&&(g.shared?free.name:'Без ячейки')+' '+free.left+'/'+free.max].filter(Boolean)
  const cast=paper?'':g.book&&!ritual?'<small>Не подготовлено</small>':
    button('cast','Кастовать','','small',src.key+'|'+(g.key||'')+'|'+s.id,`aria-description="${esc(s.name+' · '+src.label)}"`)
  const plan=!paper&&spellRolls(d,src,s)
  const rolls=plan&&hasSpellRolls(plan)?
    button('spellRolls',plan.attack||plan.test||plan.rolls.length||plan.saves.length?'Броски':'Эффект','dices','small',src.key+'|'+s.id,'aria-description="Без расхода ячеек"'):''
  const custom=s.custom?'<small>'+esc([s.school,f.Длительность,s.description].filter(Boolean).join(' · '))+'</small>':''
  return `<div class="spellLine"><div>${s.custom&&paper?esc(s.name):spellLink(s)} <small>${esc(flags.join(' · '))}</small>${custom}</div>${paper?'':'<div class="spellActions">'+cast+rolls+'</div>'}</div>`
}
function sheetMagic(d,paper){
  const protectedBook=d.magicGear?.enduring&&d.counts.wizard?info('Книга заклинаний','Записи защищены от огня, воды и старения'):''
  return protectedBook+d.magic.sources.map((src,i)=>`<div class="source">${magicTitle(src)}
    ${paper?'':button('spellAttack','Бросок атаки заклинанием','dices','small',i)}
    ${info('Заклинательный модификатор',abilities[src.stat]+' '+sign(d.mods[src.stat]))}
    ${src.notice?warn(src.notice):''}
    ${src.school?info('Книга заклинаний','Дополнительные заклинания школы «'+src.school.name+'» · '+src.school.count):''}
    ${src.fixed.length?'<h4>Дарованные</h4>'+src.fixed.map(g=>spellLine(g.spell,src,g,paper,d)).join(''):''}
    ${src.groups.map(g=>`<h4>${esc(g.label)}${g.book?' · без подготовки':''}</h4>${g.selected.filter(s=>!g.book?.prepared.has(s)).map(s=>spellLine(s,src,g,paper,d)).join('')||'—'}`).join('')}
  </div>`).join('')
}
function magicActions({entry:e,id=e.key,equipped,attuned,reason,quantity,broken,away},{limit,count}){
  if(away)return ''
  if(studyAbility(e)!=null||containerRule(e)&&containerRule(e).kind!=='robe')return ''
  if(broken)return attuned?button('attune','Снять настройку','','small',id):''
  if(quantity||carriedSupply(e)||carriedSummon(e)||e.kind==='Зелье'||isAmmunition(e)||e.en.startsWith('Spell Scroll'))return ''
  const atLimit=!attuned&&e.en!=='Hearthstone'&&count>=limit
  return (e.en==="Aviana's Feather"?'':button('equip',equipped?'Снять':'Надеть','','small',id,`aria-pressed="${equipped}"`))+
    (e.attune?button('attune',attuned?'Снять настройку':atLimit?'Лимит настройки':e.en==="Philosopher's Stone"?'Я создатель · настроиться':'Настроиться','','small',id,
      `aria-pressed="${attuned}" ${atLimit||!attuned&&reason?'disabled':''}`):'')
}
const pinButton=(key,pinned)=>button('pfPin',pinned?'На листе':'На лист',pinned?'check':'plus','small',key,`aria-pressed="${pinned}" title="Закрепить памятку у текущего героя"`)
function rodAction(recovery){
  if(!recovery)return ''
  const {key,reason,uses}=recovery
  return `<div class="rodRecovery">${button('recoverPact','Вернуть ячейку жезлом','sparkles','small',key,reason?'disabled':'')}
    <small>${esc(reason||'Действие Магия · раз за долгий отдых')} · жезл ${uses.left}/${uses.max}</small></div>`
}
function battleReadyChoice(item){
  const stat=item.battleReady?'int':'base'
  return `<label class="field">Боевая готовность<select data-magic-choice="battleReady" data-item-key="${esc(item.id)}" aria-label="Боевая готовность · ${esc(item.label||item.entry.name)}">
    ${option('base','Сила или Ловкость',stat)}${option('int','Интеллект',stat)}</select></label>`
}
function chargeControls(item,paper=false,d){
  return item.pools.map(p=>{
    const name=item.label||item.entry.name
    const title=p.label+' · '+name
    const total=p.label+' '+(p.max?p.left+'/'+p.max:'· '+formula(p.initial))
    const restore=p.dismissAnimals?'На рассвете · убрать зверей'+(p.left<p.max?' и пополнить запас':''):
      p.max?(p.when?p.when+' +'+p.restore:''):'Определить запас · '+formula(p.initial)
    const min=!p.max&&p.initial.count+p.initial.bonus,max=!p.max&&p.initial.count*p.initial.sides+p.initial.bonus
    if(paper)return '<small>'+esc(total+(p.when?' · '+restore:''))+'</small>'
    const act=(op,label,disabled=false)=>button('chargeItem',label,'','small',item.id,
      'data-charge-op="'+op+'" '+(disabled?'disabled':''))
    return `<div class="itemCharges row wrapRow" data-charge-pool="${p.key}" role="group" aria-label="${esc(title)}">
      ${p.max?`<strong aria-live="polite">${esc(total)}</strong>
        ${act('spend','Потратить',!p.left)}
        ${d&&item.active&&!p.uses&&deviceExpert(d)?act('thief','Применить · к6 Вора',!p.left):''}
        <input type="number" inputmode="numeric" min="1" max="${p.max}" value="1" aria-label="Количество · ${esc(title)}">
        ${act('add','Вернуть',p.left===p.max)}`:
        `<input type="number" inputmode="numeric" min="${min}" max="${max}" placeholder="${min}–${max}" aria-label="Начальный запас · ${esc(title)}">${act('initial','Задать')}`}
      ${!p.max||p.when?act('recover',restore,!!p.max&&!p.ready):''}
    </div>${p.warning?'<small role="status">'+(p.supply?'': 'Последний заряд · ')+esc(p.warning)+'</small>':''}`
  }).join('')
}
function potionControls(item,d){
  if(item.entry.en==='Oil of Sharpness'){
    const choices=sharpnessOptions(d)
    const options=choices.flatMap(o=>o.key==='ammo'?Array.from({length:o.max},(_,i)=>option('ammo:'+ (i+1),'Боеприпасы +3 × '+(i+1))):[option(o.key,o.label)])
    const owned=d.magicGear.items.some(m=>m.entry.en==='Weapon, +3')
    return details('Масло остроты · 1 минута','<div class="stack"><small>Только немагическое рукопашное оружие или боеприпасы с колющим или рубящим уроном. Бонус постоянный.'+
      (owned?' На листе уже есть Оружие +3. Его привязка сохранится.':'')+
      ' Выбирая боеприпасы, подтвердите их наличие и вычтите их из обычной пачки вручную.</small>'+
      (options.length?'<select data-sharpness aria-label="Цель масла остроты">'+option('','Выберите цель','')+options.join('')+'</select>'+
        button('sharpness','Нанести · −1','','small primary',item.id):'<small>Нет доступной цели. Проверьте состояние героя и место в рюкзаке.</small>')+
      '<small role="status"></small></div>')
  }
  const choices=potionChoices(item,d)
  if(!choices.length)return '<small>Разрешите эффект по описанию и спишите флакон вручную.</small>'
  const {dead,assisted,missing}=d.potionState
  if(dead)return '<small>Зелья не возвращают к жизни.</small>'
  const first=choices[0],multiple=choices.length>1,blocked=choices.every(o=>o.blocked)
  const choice=multiple?
    '<select data-potion-choice aria-label="Вариант · '+esc(item.entry.name)+'"><option value="">Выберите вариант</option>'+
    choices.map(o=>'<option value="'+esc(o.key)+'" '+(o.blocked?'disabled':'')+'>'+esc(o.label+(o.blocked?' · '+o.blocked:''))+'</option>').join('')+'</select>':
    '<small>'+esc(first.label+(first.blocked?' · '+first.blocked:''))+'</small>'
  const oil=item.entry.en.startsWith('Oil of ')
  const self=oil?'Нанести':assisted?'Вливает союзник':'Выпить'
  const price=multiple&&choices.some(o=>o.cost!==first.cost)?'':' · −'+(first.cost||1)
  return details(oil?'Применить масло':'Применить зелье'+(!multiple&&first.ally?' · '+first.label:''),`<div class="stack" data-potion="${esc(first.key)}">
    ${choice}
    ${first.ally&&!missing?'<small>У героя полные хиты.</small>':''}
    ${!oil&&d.magicGear.mixology?(first.ally||first.hours||first.poison||first.random||first.risk!=null?
      playCheck('mixology','Миксология · бросать каждую кость дважды и выбирать',true):
      first.effect||first.invisible?'<small>Миксология · при употреблении длительность ×2</small>':''):''}
    <div class="row wrapRow">
    ${button('usePotion',self+price,'','small primary',item.id,blocked||first.ally&&!missing?'disabled':'')}
    ${first.ally&&!assisted?button('usePotion','Влить другому · −1','','small',item.id,'data-ally '+(blocked?'disabled':'')):''}
    </div><small role="status">${assisted?'Союзник использует флакон из вашего рюкзака.':''}</small></div>`)
}
export function inscriptionOptions(item,wow,from,query=''){
  const spells=inscriptionList(item.rule,wow).filter(spellSearch(query))
  if(!wow&&!query&&from){
    const current=item.scrolls?.find(s=>s.id===from)?.spell||item.inscribed
    if(current?.wow)spells.unshift(current)
  }
  const rows=spells.map(s=>option(s.id,(s.level?s.level+' ур.':'Заговор')+' · '+spellTitle(s),from))
  if(!rows.length&&query)return option('','Нет совпадений','',true)
  return (query?'':option('','Без заклинания',from))+rows.join('')
}
export function inscriptionMenu(item,wow,from){
  return '<div class="stack">'+info(item.entry.name,item.scrolls?'Выбор для одного свитка':'Укажите заклинание, вплетённое при создании')+
    '<label class="field">Поиск по названию<input type="search" data-inscription-search placeholder="На русском или английском"></label>'+
    '<label class="field">Заклинание<select data-inscription>'+inscriptionOptions(item,wow,from)+'</select></label>'+
    button('writeSpell','Сохранить','check','primary',item.id,'data-from="'+esc(from)+'"')+'</div>'
}
function powerControls(item,paper=false){
  if(!item.powers.length)return ''
  const rows=[]
  for(const reset of new Set(item.powers.map(p=>p.reset))){
    const powers=item.powers.filter(p=>p.reset===reset).slice(0,item.beads?.length)
    const used=powers.filter(p=>item.usedPowers.includes(p.key))
    if(!used.length&&!paper)continue
    const note=used.length?'Использовано · '+used.map(p=>p.label).join(', '):'Доступно · '+powers.length
    const label=resetTime[reset]
    rows.push(paper||reset==='long'||reset==='short'?'<small>'+esc(note+' · восстановление '+label.toLowerCase())+'</small>':
      '<div class="row wrapRow itemUse"><small>'+esc(note)+'</small>'+
      button('resetPowers',label+' · вернуть','','small',item.id,'data-reset="'+reset+'" aria-description="'+esc(item.label||item.entry.name)+'"')+'</div>')
  }
  return rows.join('')
}
export function storedSpellMenu(item,hasOwn){
  const free=item.storageLimit-item.storedLevels
  const found=item.storageLimit===5?'1к6 − 1':'1к4 − 1'
  return `<form id="storedSpellForm" class="stack" data-id="${esc(item.id)}">
    ${info('Свободно уровней · '+free+' из '+item.storageLimit,'Коснитесь предмета. Запись не запускает эффект заклинания.')}
    ${formSelect('source','Источник',hasOwn?'own':'other',[...(hasOwn?[['own','Моя ячейка']]:[]),['other','Другой заклинатель или находка']])}
    ${playInput('query','Поиск по названию','','type="search" placeholder="На русском или английском"')}
    ${formSelect('spell','Заклинание',null,[])}
    ${formSelect('level','Ячейка при записи',null,[])}
    <small data-caster></small>
    <div data-external>
      <small>При находке Мастер выбирает заклинания на ${found} уровней. Укажите показатели исходного заклинателя.</small>
      ${fieldset(formSelect('stat','Характеристика',3,byIndex(abilities))+playNumber('mod','Модификатор','',-5,10,true)+
        playNumber('attack','Бонус атаки','',-30,99,true)+playNumber('dc','Сл спасброска','',1,99,true),'two')}
    </div>
    <small>Показаны только подходящие ячейки. Если вы уже сотворили заклинание сверх вместимости, спишите ячейку вручную. Эффекта не будет.</small>
    ${formSave('Записать заклинание')}</form>`
}
export function storageSpellOptions(rows,query){
  const match=spellSearch(query)
  return rows.filter(o=>match(o.spell)).map(o=>option(o.key,o.spell.level+' ур. · '+spellTitle(o.spell)+
    (o.src?' · '+o.src.label:''))).join('')||option('','Нет совпадений','',true)
}
export function storageLevelOptions(choice){
  return choice?.levels.map(([key,label])=>option(key,label)).join('')||option('','Нет подходящих ячеек','',true)
}
const casterStats=(stat,mod,attack,dc)=>short[stat]+' '+sign(mod)+' · атака '+sign(attack)+' · Сл '+dc
export function storageCaster(src,d){
  return src?casterStats(src.stat,d.mods[src.stat],src.attack,src.dc):''
}
function itemTools(item,paper=false){
  const {id,quantity,scrolls,inscribed,rule}=item
  const qty=(spell,count)=>{
    const data='data-spell="'+esc(spell)+'"'
    return '<strong>× '+count+'</strong>'+button('addCopy','+1','','small',id,data+(quantity>=stockLimit?' disabled':''))+
      button('consume','Списать 1','','small',id,data)
  }
  const edit=s=>button('inscribe',s?'Изменить':'Указать заклинание','pencil','small',id,'data-from="'+esc(s?.id)+'"')
  const cast=s=>button('itemCast',scrolls?'Прочесть':'Сотворить','sparkles','small',id,'data-spell="'+esc(s.id)+'"')
  const row=body=>'<div class="row wrapRow itemUse">'+body+'</div>'
  if(item.storageLimit){
    const stored=itemChoices(item).map(({spell,level,stat,mod,attack,dc,sourceKey})=>{
      const attrs='data-spell="'+esc(spell.id)+'" data-source="'+esc(sourceKey)+'"'
      const label=spellTitle(spell)+' · '+level+' ур.'
      return row(spellLink(spell,label)+'<small>'+esc(casterStats(stat,mod,attack,dc))+'</small>'+
        (paper?'':button('itemCast','Сотворить','sparkles','small',id,attrs+(!item.active?' disabled':''))+
        ib('forgetStoredSpell','trash-2','Убрать запись · '+label,id,attrs)))
    }).join('')
    const footer=paper?'':item.storedLevels<item.storageLimit?
      button('storeSpell','Записать заклинание','plus','small',id):'<small>Свободных уровней нет</small>'
    const hint=!paper&&stored&&!item.active?'<small>Для сотворения наденьте предмет и настройтесь на него.</small>':''
    return stored+hint+footer
  }
  if(item.wardScrolls){
    const types=[...new Set(item.wardScrolls)]
    const rows=types.map(type=>{
      const count=item.wardScrolls.filter(t=>t===type).length
      const attr='data-type="'+esc(type)+'"'
      const choose='<select data-ward aria-label="Тип существ">'+protectionTypes.slice(1).map(t=>option(t,t,type)).join('')+'</select>'
      return row(paper?esc(type||'Не определён')+' × '+count:
        (type?'<b>'+esc(type)+'</b>'+button('readWard','Прочесть','sparkles','small',id,attr)+button('clearWard','Изменить','','small',id,attr):
          choose+button('chooseWard','Назначить','','small',id,attr)+button('rollWard','Определить тип · к100','dices','small',id,attr))+qty(type,count))
    }).join('')
    return rows+(paper||types.includes('')||quantity>=stockLimit?'':button('addCopy','Другой свиток','plus','small',id))
  }
  if(scrolls){
    const rows=scrolls.map(({spell,count,id})=>row((spell?spellLink(spell,spellTitle(spell)):'Без записи')+
      (paper?' × '+count:(spell?cast(spell):'')+edit(spell)+qty(id,count)))).join('')
    return rows+(paper||scrolls.some(s=>!s.id)||quantity>=stockLimit?'':button('addCopy','Другой свиток','plus','small',id))
  }
  if(quantity)return paper||item.copy?'<small>Количество · '+quantity+'</small>':row(qty('',quantity))
  if(rule)return row((inscribed?spellLink(inscribed,spellTitle(inscribed)):'')+(paper?'':(inscribed?cast(inscribed):'')+edit(inscribed)))
  if(item.cantripSource&&item.usedPowers.includes('cantrip'))return ''
  const choices=itemChoices(item)
  const spells=[...new Set(choices.map(o=>o.spell))]
  const used=s=>choices.filter(o=>o.spell===s).every(o=>o.reset&&item.usedPowers.includes(powerKey(o)))
  if(!spells.length)return ''
  if(paper)return item.classSources&&spells.length>12?'<small>Доступно заклинаний · '+spells.length+'</small>':'<small>'+esc(spells.map(spellTitle).join(', '))+'</small>'
  if(spells.length===1)return used(spells[0])?'':row(spellLink(spells[0])+cast(spells[0]))
  if(spells.every(used))return ''
  return row('<select data-device-spell aria-label="Заклинание · '+esc(item.label||item.entry.name)+'">'+
    spells.map(s=>option(s.id,spellTitle(s)+(used(s)?' · использовано':''),undefined,used(s))).join('')+'</select>'+button('itemCast','Сотворить','sparkles','small',id))
}
function effectControls(item,d,paper){
  const p=item.activation
  if(!p||p.animatedShield&&!d.shield)return ''
  const clouds=p.clouds?'<small>'+esc(cloudLabel(p.clouds))+'</small>':''
  const delay=p.cooldown?(p.flight?'До повторного полёта':'До повторного применения')+' · '+(p.cooldown%600===0?p.cooldown/600+' ч.':p.cooldown+' р.'):''
  if(!item.active&&!(p.left&&(p.adder||p.tentacle)))return delay&&!p.left?'<small>'+esc(delay)+'</small>':clouds
  const time=p.left?(p.rounds?'Осталось · '+waitTime(p.left):'Действует'):p.fuel||p.candle?'Запас · '+waitTime(p.remaining):p.split?
    (p.remaining?'Доступно · '+p.remaining+' р.':'Нужен долгий отдых'):delay
  const needArmor=p.plate&&d.worn?.id!=='54-plate-armor'
  const label=p.left?p.end||'Завершить':needArmor?'Сначала наденьте латы':p.label+(p.cost?' · −1 заряд':p.repeatSave?' · Тел Сл 15':'')
  const blocked=!p.left&&(needArmor||p.remaining===0||p.cost&&!item.pools[0].left||d.conditions.has('incapacitated'))||
    p.adder&&(!item.active||d.conditions.has('incapacitated')||d.effects.potionGas)
  const control=paper?'':button(p.left?'stopItemEffect':'itemEffect',label,'','small',item.id,blocked?'disabled':'')
  const switches=paper?'':(p.switches||[]).map(([mode,title])=>button('itemEffect',title,'','small',item.id,
    'data-effect-mode="'+mode+'"'+(d.conditions.has('incapacitated')||d.effects.potionGas?' disabled':''))).join('')
  let ride=p.ride?'<strong>'+esc(rideLabel(p.ride))+'</strong>':''
  if(!p.left&&!paper&&(p.carpets||p.vehicle)){
    if(p.carpets)ride='<select data-ride-size aria-label="Размер ковра и предел нагрузки">'+
      option('','Размер ковра','')+p.carpets.map(c=>option(c.size,c.size+' фт. · норма '+c.capacity+' фунт.')).join('')+'</select>'
    const weight='Пассажиры и груз, фунты'
    ride+='<input data-ride-weight type="number" min="0" step="any" inputmode="decimal" aria-label="'+weight+'" placeholder="'+weight+'">'
  }
  const status=p.left&&p.status?p.status+' · ':''
  const strike=livingStrike(d,item)
  let attacks=''
  if(strike){
    const name=strike.name+(strike.attacks>1?' ×3':'')+' · '+sign(strike.key.attack)+' · '+strike.reach+' фт.'
    const disabled=d.conditions.has('incapacitated')||d.effects.potionGas?'disabled':''
    attacks=paper?'<small>'+esc(name+' · '+strike.damage)+'</small>':
      button('livingAttack',name,'dices','small',item.id,disabled)+button('livingDamage',strike.damage,'dice-5','small',item.id,disabled)
  }
  if(!paper&&p.left){
    if(p.tentacle)attacks+=button('holdDamage','Начало хода цели · 3к6','dice-5','small',item.id)
    if(p.adder)attacks+='<input data-adder-damage type="number" min="1" inputmode="numeric" placeholder="Урон" aria-label="Урон навершию">'+
      '<select data-adder-type aria-label="Тип урона навершию"><option value="">Итоговый урон</option>'+
      damageTypes.map(t=>option(t,t+(adderImmune.includes(t)?' · иммунитет':''))).join('')+'</select>'+
      button('hurtAdder','Нанести навершию','','small',item.id)
  }
  return '<div class="row wrapRow itemUse">'+attacks+ride+control+switches+(time?'<small>'+esc(status+time)+'</small>':'')+clouds+'</div>'
}
function actionControls(item,d){
  const {id,entry,actions}=item
  const select=(title,body)=>'<select data-item-option aria-label="'+esc(title+' · '+(item.label||entry.name))+'">'+body+'</select>'
  const row=body=>'<div class="row wrapRow itemUse">'+body+'</div>'
  const rings=elementalRings(entry)
  if(item.variants)return row(select('Разновидность',option('','Выберите разновидность','')+
    item.variants.map(e=>{
      const summon=summonRule(e)?.choices[0]
      const name=summon?.manual?'к20 · '+summon.manual.range+' · '+book.get(summon.creature).name:e.name.match(/\((.+)\)$/)?.[1]||e.name
      return option(e.key,name,undefined,d.magicGear.items.some(m=>m.id===e.key))
    }).join(''))+
    button(summonFamily(entry)?'specifySummon':'specifyVariant','Уточнить предмет','','small',id))
  if(entry.en==='Spell Component Ring'&&item.active){
    if(!d.ringOptions.length&&!item.component)return '<small>Нет подготовленных заклинаний с нерасходуемым компонентом без указанной цены.</small>'
    const selected=item.component?.id||''
    return row(select('Компонент заклинания',option('','Пустое кольцо',selected)+
      d.ringOptions.map(s=>option(s.id,spellTitle(s),selected)).join(''))+button('component',selected?'Заменить компонент':'Вставить компонент','','small',id))
  }
  if(entry.en==='Cube of Summoning'&&!item.usedPowers.includes('summon')){
    const forms=cubeOptions(item.cubeFace)
    return row((forms.length?'<strong>к6 · '+item.cubeFace+'</strong>'+select('Облик',forms.map(f=>option(f.key,f.label)).join('')):'')+
      button('cubeSummon',forms.length?'Призвать':'Определить существо · к6','sparkles','small',id,
        !item.carriedUse||d.conditions.has('incapacitated')||d.effects.potionGas||!d.summonSpace?'disabled':''))
  }
  if(rings.length&&!item.copy)return row(select('Стихия',option('','Выберите стихию','')+
    rings.map(e=>option(e.key,e.name.match(/\((.+)\)$/)?.[1]||e.name)).join(''))+
    button('specifyRing','Уточнить кольцо','','small',id,'title="Заменить общую карточку кольцом выбранной стихии"'))
  if(entry.en==='Prismatic Rune'&&item.bonded&&!item.runeType)
    return row(select('Тип урона',option('','После долгого отдыха','')+runeTypes.map(t=>option(t,t)).join(''))+
      button('runeType','Выбрать до отдыха','','small',id))
  if(!actions?.length)return ''
  const disabled=o=>o.blocked||o.concentration&&d.effects.rage||o.summon&&(o.count||o.pair?.length||1)>d.summonSpace||
    o.cost>availableUses(item)||o.key!=='regenerate'&&(d.effects.potionGas||o.key!=='heal'&&d.conditions.has('incapacitated'))||o.reaction&&d.effects.slow
  const title=o=>o.label+(o.conditional||!o.cost?'':' · −'+o.cost)+(o.blocked?' · '+o.blocked:'')
  const single=actions.length===1
  const options=single?'':select(item.absorbLimit?'Уровень заклинания':item.called?'Выбор призыва':item.loose||item.pools[0]?.supply?'Применение и расход':'Свойство и расход зарядов',
    actions.map(o=>option(o.key,title(o),undefined,disabled(o))).join(''))
  const first=actions[0]
  const danger=first.key==='readManual'?warn('Чтение без двух ячеек 5-го уровня нанесёт вам 6к6 Психического урона.'):
    first.training&&!d.training[first.training]?warn('Духи нападут на вас. Требуется владение · '+first.requirement):
    first.concentration&&!first.blocked?(d.effects.rage?warn('В Ярости нельзя поддерживать концентрацию.'):
      '<small>Концентрация до 1 часа. Заменит текущую концентрацию и завершит связанные с ней призывы.</small>'):''
  const confirm=first.check?.tinker?playCheck('haveTools','Использую Инструменты ремонтника · при провале 2к6 урона Электричеством',false):
    first.consumePot?playCheck('golemReady','Куст рос 30 дней. Горшок разобьётся.',false):
    first.manual?playCheck('golemReady','Работа завершена ('+first.manual.days+' дн.), материалы оплачены ('+first.manual.gold+' зм). Справочник сгорит.',false):''
  return danger+row(options+confirm+button('itemAction',single?title(first):'Применить','sparkles','small',id,
    (single?'data-property="'+esc(actions[0].key)+'" ':'')+(actions.every(disabled)?'disabled':'')))
}
export function relicForm(item){
  let html
  if(item.setup==='gems')html='<p>Укажите оставшиеся камни. У нового шлема от 1к10 алмазов до 4к10 опалов.</p>'+
    fieldset(gemNames.map((name,i)=>playNumber('gem',name+' · '+(i+1)+'к10','',0,10*(i+1),true)).join(''))
  if(item.setup==='beads')html='<p>Выберите 1к4 + 2 бусины по данным Мастера. Бусины могут повторяться.</p>'+
    Array.from({length:6},(_,i)=>formSelect('bead','Бусина '+(i+1),'',[['','Нет'],...prayers.map((s,i)=>[i+1,['1–6','7–12','13–16','17–18','19','20'][i]+' · '+s.name+(i===1?' · 2 ур.':'')])])).join('')
  if(item.setup==='tattoo')html=formSelect('tattoo','Заклинание мастера','',item.tattooOptions.map(s=>[s.id,s.level+' ур. · '+spellTitle(s)]))
  return '<form id="relicForm" data-item="'+esc(item.id)+'">'+html+'<small>Проверьте значения перед сохранением. Начальный состав задаётся один раз.</small>'+formSave('Сохранить')+'</form>'
}
function relicControls(item,d){
  const act=(action,label)=>button('relicAction',label,'','small',item.id,'data-property="'+action+'"')
  if(item.setup==='rubyWeapon'){
    if(item.rubyWeapon)return act('detach','Отсоединить · Магия')
    if(!item.weapons.length)return '<small>Сначала добавьте оружие на лист.</small>'
    return '<div class="row wrapRow itemUse"><select data-ruby aria-label="Оружие для рубина">'+
      item.weapons.map(w=>option(w.id,w.name)).join('')+'</select>'+act('attach','Прикрепить · 10 мин')+'</div>'
  }
  if(item.setup&&item.setup!=='tattoo'||item.setup==='tattoo'&&item.active)
    return button('relicSetup',({gems:'Указать камни',beads:'Выбрать бусины',tattoo:'Указать заклинание'})[item.setup],'','small',item.id)
  if(item.gems&&item.active)return '<small>Провалили спасбросок от заклинания и получили урон Огнём? На 1 шлем будет уничтожен.</small>'+act('fireSave','Проверить шлем · к20')
  if(item.cauldron)return '<div class="row wrapRow itemUse">'+(item.brewLeft?
    '<small>Зелье большого лечения · осталось '+waitTime(item.brewLeft)+'</small>'+act('drink','Выпить · 4к4+4')+act('give','Дать союзнику'):
    item.usedPowers.includes('brew')?'':act('brew','После отдыха · сварить зелье'))+
    (item.rebirthLeft?'':act('rebirth','Соль и 8 ч. · отметить оживление'))+'</div>'
  return ''
}
function rodControls(m,d,paper){
  const {en}=m.entry
  const act=(action,label,attr='')=>button(action,label,'','small',m.id,attr)
  const row=body=>'<div class="row wrapRow itemUse">'+body+'</div>'
  if(en==='Rod of Absorption'&&m.active&&!paper){
    if(!m.energy)return row(act('rodFound','Находка · 1к10')+act('rodSetup','Указать энергию'))
    const room=50-m.energy.total
    const levels=Array.from({length:Math.min(room,9)+1},(_,i)=>option(i,i?i+' ур.':'Заговор',1)).join('')
    return row((room?'<small>Реакция · заклинание только по вам, без области. Выберите уровень сотворения.</small>'+
      '<select data-energy aria-label="Уровень заклинания">'+levels+'</select>'+act('absorbSpell','Поглотить',d.effects.slow?'disabled':''):
      '<small>Предел поглощения достигнут.</small>')+
      (m.energy.left?'<small>В окне заклинания можно потратить энергию вместо ячейки, до 5-го уровня.</small>':''))
  }
  if(en==='Immovable Rod'&&m.active&&m.activation.left&&!paper)return row(
    '<label class="field">Нагрузка, фунты<input data-load type="number" step="any" min="0" placeholder="До 8 000"></label>'+
    act('rodLoad','Проверить вес')+act('moveRod','Сдвинуть · Атлетика Сл 30'))
  if(en!=='Rod of Security')return ''
  const r=m.retreat
  if(!r)return m.active&&!paper?row('<label class="field">Вместе с вами<input data-guests type="number" inputmode="numeric" min="1" max="200" value="1"></label>'+
    act('enterPlane','На демиплан')+'<small>Суток · 200 ÷ число вошедших, округляя вниз.</small>'):''
  let html=r.left?'<small>Осталось · '+waitTime(r.left)+'</small>'+(paper?'':act('exitPlane','Вернуться всем')):''
  if(r.wait)html+='<small>До нового входа · '+waitTime(r.wait)+'</small>'
  if(r.heals&&!paper){
    html+='<small>Часов лечения · '+r.heals+' · без траты Костей хитов</small>'
    const dice=new Set(d.resources.filter(p=>p.hitDie).map(p=>p.hitDie))
    for(const n of dice)html+=act('planeDie','Лечение · к'+n+' + Тел','data-sides="'+n+'"')
    html+=act('skipPlaneDice','Пропустить лечение')
  }
  return row(html)
}
export const rodSetup=id=>`<form id="rodSetup" data-id="${esc(id)}"><p>При настройке узнайте оба значения у Мастера. Начальный запас задаётся один раз.</p>
  <label class="field">Поглощено за всё время<input type="number" name="total" min="0" max="50" required></label>
  <label class="field">Энергии осталось<input type="number" name="left" min="0" max="50" required></label>
  ${formSave('Сохранить')}</form>`
function deviceControls(item,d,paper=false){
  if(item.containerRule)return paper?'':button('containerMenu',item.containerRule.label,'','small',item.id)
  const use=item.recovery&&!item.usedPowers.includes('recovery')&&!paper?
    button('itemRecovery',item.recovery.label,'sparkles','small',item.id):''
  let summons=rodControls(item,d,paper)
  if(item.called){
    const rule=summonRule(item.entry)
    const waits=rule.choices.filter(o=>!o.pair&&item.summonWait?.[o.slot||0]).map(o=>
      o.label+' · через '+waitTime(item.summonWait[o.slot||0]))
    if(waits.length)summons+='<small>'+esc(waits.join(' • '))+'</small>'
    const called=item.called.map(s=>s.name+(s.left?' · '+waitTime(s.left):'')).join(' • ')
    if(called)summons+=paper?'<small>'+esc(called)+'</small>':button('itemSummons',called,'','small')
    if(!paper&&item.actions?.[0]?.key!=='readManual'&&(!d.summonSpace||rule.choices[0]?.count>d.summonSpace))summons+=warn('Не хватает места в «Призыве». Лимит — 20 существ.')
  }
  return itemTools(item,paper)+use+summons+(paper?'':relicControls(item,d)+actionControls(item,d))+effectControls(item,d,paper)+powerControls(item,paper)+chargeControls(item,paper,d)
}
export function itemRecoveryMenu(item,plan){
  const {options,reason,note}=plan
  const label=item.entry.en==='Orb of Sorcery'?'Очки чародейства':item.recovery.reset?'Ячейки':'Предмет'
  const select=options.length?formSelect('recoverItemTarget',label,null,options.map(o=>[o.key,o.label])):''
  return '<div class="stack">'+(note?'<small>'+esc(note)+'</small>':'')+(reason?warn(reason):
    select+button('applyItemRecovery',item.recovery.reset?'Восстановить':'Зарядить и израсходовать накопитель','sparkles','primary',item.id))+'</div>'
}
export function settingsMenu(item){
  const {note,labels,values}=item.details,en=item.entry.en
  const fields=labels.map((label,i)=>{
    const value=values[i]||''
    if(en==='Charlatan’s Die')return formSelect('setting',label,value,[1,2,3,4,5,6])
    if(en==='Shield of Expression')return `<label class="field">${label}<input name="setting" list="shieldFaces" maxlength="180" value="${esc(value)}" placeholder="Например, улыбка"></label>
      <datalist id="shieldFaces">${['Улыбка','Гнев','Удивление','Недоверие','Испуг','Спокойствие'].map(s=>option(s,s)).join('')}</datalist>`
    if(en==="Magewright's Gloves"&&!i)return formSelect('setting',label,value,crafts)
    const numeric=en==="Magewright's Gloves"?'type="number" inputmode="numeric" min="1" max="9999999" required':'maxlength="180"'
    return `<label class="field">${label}<input name="setting" ${numeric} value="${esc(value)}"></label>`
  })
  return `<form id="itemSettings" data-id="${esc(item.id)}"><p>${esc(note)}</p>${fieldset(fields.join(''))}${formSave(item.details.title)}</form>`
}
function utilityButtons(m,d){
  if(!m.active)return ''
  const en=m.entry.en
  const act=(action,title)=>button(action,title,'','small',m.id)
  let html=m.details?act('settingsItem',m.details.title):''
  if(!d.shield&&(en==='Animated Shield'||en==='Shield of Expression'))html+=act('holdShield','Взять щит')
  if(d.worn&&en==='Cast-Off Armor')html+=act('castOffArmor','Сбросить доспех · Магия')
  if(en==='Perfume of Bewitching')html+=act('perfume','Нанести · израсходовать флакон')
  if(en==='Dream Weaver'&&!m.usedPowers.includes('dream')&&!m.dream)html+=act('recordDream','После часа изучения на долгом отдыхе · к20')
  if(en==='Lock of Trickery')html+=act('pickLock','Взлом · проверка Ловкости')
  if(en==='Sphere of Annihilation'||en==='Talisman of the Sphere'){
    const control=Math.max(5,d.mods[3]*5),move=Math.max(0,10+10*d.mods[3])
    html+='<small>Бонусным действием · по прямой до '+control+' фт.'+(d.magicGear.talisman?' Талисман в начале хода · до '+move+' фт. по любой траектории.':'')+'</small>'+
      act('sphereControl','Контроль · Магия Сл 25')+act('sphereHit','Касание · 8к10 Силового')
  }
  return html?'<div class="row wrapRow itemUse">'+html+'</div>':''
}
export function studyMenu(item){
  const {hours,stat,score,gain,blocked}=item.study
  return `<form id="studyBookForm" data-id="${esc(item.id)}">
    <p>Посвятите книге 48 часов за срок до шести дней. Если срок истёк, оставьте только часы за последние шесть дней. Общее время на листе не изменится.</p>
    <label class="field">Всего часов изучения<input type="number" inputmode="numeric" name="hours" min="0" max="47" value="${hours}" required></label>
    ${formSave('Сохранить часы')}</form>
    <h4>${abilities[stat]} · ${score} → ${score+gain}</h4>
    <p>Расчёт без предметов и зелий. Постоянная прибавка появится в наградах мастера. Книга утратит магию на 100 лет.</p>
    ${blocked?warn(blocked):button('finishBook','Завершить изучение · 48 часов за 6 дней','check','wide',item.id)}`
}
function magicItemOptions(item,d){
  if(!item||item.away)return ''
  const {enhancement,weaponOptions,resistances,entry}=item
  if(item.study)return item.study.hours===48?'':button('studyBook','Изучать · '+item.study.hours+'/48 ч.','','small',item.id)
  if(entry.en==='Hearthstone'&&item.active)return `<div class="row wrapRow itemUse">
    <label class="field">Место возврата<input maxlength="100" data-return-point value="${esc(item.returnPoint)}" placeholder="Таверна"></label>
    ${button('returnPoint','Привязать','','small',item.id)}
    <small>Действие Магия в таверне или месте, одобренном Мастером. Телепортация за минуту в свободную точку в 30 фт. от места возврата.</small></div>`
  const select=(label,action,options)=>`<label class="field">${label}<select data-magic-choice="${action}" data-item-key="${esc(item.id)}" aria-label="${label} · ${esc(item.label||entry.name)}">${options}</select></label>`
  let html=''
  if(enhancement?.variable){
    const label=['Weapon','Unarmed','Ammunition'].includes(enhancement.kind)?'Атака и урон':'Бонус к КЗ'
    html+=`<div class="row wrapRow" role="group" aria-label="${label}">${label}
      ${[1,2,3].map(n=>button('itemBonus','+'+n,'','small'+(n===enhancement.bonus?' picked':''),entry.key,`data-bonus="${n}" aria-pressed="${n===enhancement.bonus}"`)).join('')}</div>`
  }
  if(weaponOptions){
    const group=(name,rows)=>rows.length?'<optgroup label="'+name+'">'+rows.map(o=>option(o.value,o.label,item.weaponTarget)).join('')+'</optgroup>':''
    html+=select('Атака оружием','weaponTarget',option('','Без привязки',item.weaponTarget)+group('На листе',weaponOptions.filter(o=>!o.create))+group('Добавить атаку',weaponOptions.filter(o=>o.create)))
    if(weaponOptions.some(o=>o.custom))html+='<small>Выбирайте атаку из листа, только если в ней ещё нет этого бонуса.</small>'
    if(item.canUseBattleReady)html+=battleReadyChoice(item)
  }
  if(resistances)html+=select('Сопротивление','itemResistance',option('','Выберите тип',item.resistance)+resistances.map(t=>option(t,t,item.resistance)).join(''))
  if(entry.en==='Staff of Light and Shadow'&&item.bonded)
    html+=select('Состояние на рассвете','staffMode',(item.staffMode?'':option('','Выберите состояние',''))+
      staffModes.map(t=>option(t,t,item.staffMode)).join(''))
  if(entry.en==='Armor of Vulnerability')html+='<small>Тип определяет Мастер. После настройки два остальных типа дают уязвимость до снятия проклятия в разделе «Эффекты и защита».</small>'
  if(item.toolOptions)html+=select('Форма инструмента','tool',option('','Без превращения',item.tool)+item.toolOptions.map(t=>option(t,t,item.tool)).join(''))
  if(entry.kind==='Зелье')html+=potionControls(item,d)
  return deviceControls(item,d)+utilityButtons(item,d)+html+focusOptions(item,d)
}
function focusOptions(item,d){
  if(!item?.focus)return ''
  const {kind,bonus,variable}=item.focus
  const label=kind==='rod'?'Бонус жезла':'Бонус палочки'
  const options=variable?`<div class="row wrapRow" role="group" aria-label="${label}">${label}
    ${[1,2,3].map(n=>button(kind+'Bonus','+'+n,'','small'+(n===bonus?' picked':''),item.entry.key,`data-bonus="${n}" aria-pressed="${n===bonus}"`)).join('')}</div>`:''
  return options+(d.magicGear.rod===item?rodAction(d.magic.rodRecovery):'')
}
export function magicReaderTools(e,pinned,d,carried=false){
  const gear=d?.magicGear
  const item=gear?.items.find(m=>m.entry===e&&!m.copy)
  const replicas=gear?.items.filter(m=>m.entry===e&&m.copy&&!m.away&&(m.containerRule||m.called||m.pools.length||m.recovery||m.activation||m.storageLimit||itemChoices(m).length))||[]
  const inBag=!!item||carried
  const full=!inBag&&gear?.full
  const state=item||(pinned&&gear&&magicItemState(e,false,gear,d.jobs))
  const take=button('take',inBag?'В рюкзаке':'В рюкзак',inBag?'check':'backpack','small',e.key,inBag||full?'disabled':'')
  const carriedUse=e.en==='Pearl of Power'||e.en==='Arcane Battery'||carriedSupply(e)||carriedSummon(e)
  let note='«На лист» закрепляет памятку. '+(carriedUse?(e.attune?'Для применения носите при себе и настройтесь.':'Для применения возьмите в руку.'):
    e.attune?'Для применения наденьте предмет и настройтесь на него.':'Для применения наденьте предмет.')
  if(item?.away)note=item.effect
  else if(full)note='В рюкзаке уже 100 магических предметов.'
  else if(studyAbility(e)!=null)note=item?.effect||'Добавьте книгу в рюкзак, чтобы отмечать часы изучения.'
  else if(containerRule(e))note=item?.effect||'Добавьте предмет в рюкзак для учёта на листе.'
  else if(item?.quantity)note=item.effect
  else if(!item&&carriedSummon(e))note='Добавьте предмет в рюкзак для призыва.'
  else if(e.kind==='Зелье'||e.en.startsWith('Spell Scroll')||carriedSupply(e)&&!item)note='Добавьте в рюкзак, чтобы указать количество и использовать.'
  else if(state){
    const status=item?(item.equipped?'Надето · '+item.effect:item.reason||(carriedUse?'В рюкзаке':'Не надето')):
      state.reason||(e.attune&&!state.attuned?'При надевании или настройке предмет попадёт в рюкзак':'При надевании предмет попадёт в рюкзак')
    note=[status,state.attuned&&'Настроено',e.attune&&'Места настройки '+gear.count+'/'+gear.limit].filter(Boolean).join(' · ')
  }
  return `<div class="pfReaderTools row">${take}${pinButton(e.key,pinned)}${state&&!full?magicActions(state,gear):''}</div>
    ${magicItemOptions(item,d)}<small role="status">${esc(note)}</small>
    ${replicas.map(m=>'<strong>Реплика №'+m.copy+'</strong>'+deviceControls(m,d)+utilityButtons(m,d)).join('')}`
}
function magicInventory(d,paper){
  const {items,limit,count}=d.magicGear
  return `<div class="between wrapRow"><h4>Магические предметы</h4>${paper?'':button('refType','Добавить','plus','small',8)}</div>
    <div class="info">${link('glossary/attunement','Настройка')} · ${count}/${limit}${count>limit?' · Сверх лимита':''}</div>
    ${replicaPanel(d,paper)}
    ${items.map(item=>`<div class="magicItem">
      <div>${link(item.entry.key,item.label)} <small>${esc(item.effect)}${item.attuned?' · настроено':''}</small></div>
      ${item.away?'':paper?deviceControls(item,d,true):magicItemOptions(item,d)+`<div class="row wrapRow">
        ${magicActions(item,d.magicGear)}
        ${item.attuned||item.copy||item.quantity||item.retreat?.left||item.called?.some(transformed)?'':ib('removeMagic','trash-2','Убрать из рюкзака · '+item.entry.name,item.entry.key)}
      </div>`}
    </div>`).join('')}`
}
export function pinnedRules(h,guide,paper){
  const refs=h.refs?.map(k=>guide.book.get(k)).filter(Boolean)||[]
  return refs.length?`<section data-part="refs" class="pfPinned"><h3>Памятки героя</h3>${refs.map(e=>
    `<div>${link(e.key)}<small>${esc(e.detail)}</small>${paper||!e.pf?`<p>${esc(e.brief)}</p>`:''}</div>`).join('')}</section>`:''
}
function paperAbilities(h,d){
  const seen=new Set()
  function describe(key,level,name){
    const entry=book.get(key)
    if(!entry||name&&entry.name!==name)return ''
    const text=entry.full||entry.brief
    const id=entry.name+'\n'+text
    if(!text||seen.has(id))return ''
    seen.add(id)
    return `<div class="ability"><h4>${esc(entry.name)}${level?' <small>· '+level+' ур.</small>':''}</h4>${paragraphs(text)}</div>`
  }
  const group=(title,body)=>body?'<h3>'+esc(title)+'</h3>'+body:''
  const classes=d.jobs.map(j=>{
    const features=j.features.map(([level,name,id])=>describe(classFeatureKey(j.c,id),level,name)).join('')
    const choices=j.special.choices.map(g=>describe(specialKey(j,g))).join('')
    return group([j.c.name,j.sub?.name].filter(Boolean).join(' · '),features+choices)
  }).join('')
  const feats=group('Черты и боевые стили',[...d.traits,...d.activeStyles].map(name=>describe(featKey(name))).join(''))
  return classes||feats?`<section class="paperAbilities"><h2>Способности · ${esc(nameOf(h))}</h2>${classes}${feats}</section>`:''
}
export function sheet(h,d,paper=false,withAbilities=true){
  const prof=d.prof
  const warnings=notices(h,d)
  const sections=`${h.blocks.length?'<section><h3>Записи из Long Story Short</h3>'+h.blocks.map(b=>info(b.title,b.key==='prof'?proficiencyText(b.text,prof):b.text)).join('')+'</section>':''}
    ${Object.keys({...bio,...physical}).some(k=>h[k])?'<section><h3>Личность</h3>'+Object.entries({...bio,...physical}).filter(([k])=>h[k]).map(([k,v])=>info(v,h[k])).join('')+'</section>':''}`.trim()
  return `<div class="sheet">
    <div class="sheetTop" data-part="top">
      <div class="profile">
        ${paper?'<div class="portrait">'+portrait(h)+'</div>':'<button class="portrait" data-action="edit" aria-label="Изменить портрет и имя">'+portrait(h)+'</button>'}
        <div><h2>${paper?esc(nameOf(h)):`<button class="plain hero-name" data-action="edit" title="Изменить имя, портрет и уровень"><span>${esc(nameOf(h))}</span>${icon('pencil',15)}</button>`}</h2>
          <p>${[link(speciesKey(d.r)),esc(d.r.options?.[h.line]),...d.jobs.flatMap(j=>[link(j.c.path||'class/'+j.id,j.c.name+' '+j.levels+' ур.'),j.sub&&link(j.c.path||'class/'+j.id+'@'+j.sub.name,j.sub.name)]),backgroundLink(d.b)].filter(Boolean).join(' · ')}</p>
          ${info('Бонус владения',sign(d.pb)+' · '+h.experience+' опыта')}
        </div>
      </div>
      ${combat(d,h,!paper)}
      <div class="passive">${passiveSkills.map((s,i)=>`<div>${icon(['eye','brain','search'][i],19)}<span>${i?skillLabel(s):'Пассивное Восприятие'}</span><b>${d.passive[i]}</b></div>`).join('')}</div>
      ${playTools(h,d,paper)}
      ${wildPanel(h,d,paper)}
    </div>
    <div class="sheetColumns">
      <div class="sheetColumn">
        <section data-part="checks">
          <h3>Характеристики</h3>${attributes(d)}
          <div class="between"><h3>Спасброски</h3><small class="saveKey">Владение</small></div>
          ${d.aura?(paper?info('Аура защиты',sign(d.auraBonus)):
            select('choices.aura','Аура защиты',d.auraBonus?'on':'off',[['on','Активна · +'+d.aura+' ко всем спасброскам'],['off','Неактивна · Недееспособный']])):''}
          <div class="tabs">${abilities.map((n,i)=>{
            const trained=d.saveProfs.includes(i)
            const description='Спасбросок · '+n+(trained?' · Владение':'')
            return button('saveRoll',short[i]+' '+sign(d.saves[i]),'',trained?'small trainedSave':'small',i,`title="${description}" aria-description="${description}"`)
          }).join('')}</div>
        </section>
        <section data-part="skills">
          <div class="between"><h3>Навыки</h3><small>● Владение · ◉ Экспертность</small></div>
          ${skillList(d,paper)}
        </section>
        <section><h3>Владения</h3>${info('Языки',prof.known.join(', '))}${info('Инструменты',prof.toolList.join(', '))}${info('Доспехи',d.armor)}${info('Оружие',d.arms)}
    ${prof.mastery.length?`<div class="info"><strong>Оружейное мастерство</strong> ${prof.mastery.map(equipmentLink).join(', ')}</div>`:''}${d.activeStyles.length?`<div class="info"><strong>Боевой стиль</strong> ${d.activeStyles.map(featLink).join(', ')}</div>`:''}${d.jobs.map((j,i)=>orderNames[j.id]?info('Орден · '+j.c.name,orderNames[j.id][i?h.choices['order_'+j.id]||0:h.order]):'').join('')}</section>
        <section data-part="origin"><h3>Вид и происхождение</h3>
    <div class="info"><strong>Предыстория</strong> ${backgroundLink(d.b)}</div>${d.b.description?info('Описание',d.b.description):''}${d.traitLabels.map(featInfo).join('')}
    ${rewards(h,d,paper)}
    ${info('Размер',d.size)}${d.dark?info('Тёмное зрение',d.dark+' фт.'):''}
    ${d.blindsight?info('Слепое зрение',d.blindsight+' фт.'):''}
    ${d.truesight?info('Истинное зрение',d.truesight+' фт.'):''}
    ${d.magicGear.dreadHelm?info('Шлем ужаса','Красное свечение глаз, лицо скрыто в тени'):''}
    ${d.magicGear.mending?info('Самочинящаяся одежда','Следы износа исчезают сами. Уничтоженные части не восстанавливаются.'):''}
    ${d.mindLink?info('Телепатия','60 фт. · максимум целей '+d.mindLink):''}
    ${info('Грузоподъёмность',d.carry+' фнт.')}${info('Прыжки с разбега','В высоту '+d.jumpHigh+' фт. · в длину '+d.jumpLong+' фт.')}
    ${lore(d,h)}</section>
      </div>
      <div class="sheetDuo">
        <div class="sheetColumn">
          ${attacks(h,d,paper)}
          ${d.companions.map(c=>companionCard(c,d,paper)).join('')}
          ${d.magic.sources.length?'<section data-part="magic">'+title('Заклинания',paper?'':ib('step','pencil','Изменить заклинания',5),'h3')+sheetMagic(d,paper)+'</section>':''}
          ${pinnedRules(h,dndGuide,paper)}
          <section data-part="features">${title('Классовые умения',paper?'':ib('step','pencil','Изменить класс',1),'h3')}${d.jobs.map((j,i)=>(i?'<h4>'+esc(j.c.name)+' · '+j.levels+' ур.</h4>':'')+azerothPanel(d,paper?'paper':'sheet',j)+rows(j)+specialLinks(j)+classFeatures(j)).join('')}${h.notes?info('Особенности',h.notes):''}</section>
        </div>
        <div class="sheetColumn">
          ${counters(h,d,paper)}
          <section class="conditions">${session(h,d,paper)}${battleSummary(h,d,paper)}</section>
          ${warnings?'<section class="notices">'+warnings+'</section>':''}
          ${paper?'':adjustmentPanel(h)}
          <section data-part="inventory"><div class="between wrapRow"><h3>Снаряжение</h3>${paper?d.gold+' ЗМ':button('itemShop','Предмет','plus','small','','aria-haspopup="dialog"')+walletButton(d)}</div><div class="info"><strong>Надето</strong> ${d.worn?equipmentLink(d.worn.name):'Без доспеха'}${d.shield?', '+equipmentLink('Щит'):''}</div>
            ${packing(h,d,paper)}
            ${craftedPanel(h,d,paper)}
            ${info('Монеты',coinSummary(d))}
            ${magicInventory(d,paper)}
            ${paper?'':button('editAttunements','Записи настройки','pencil','small')}
            ${h.attunements.some(a=>a.name)?info('Записи настройки',h.attunements.filter(a=>a.name).map(a=>(a.checked?'✓ ':'○ ')+a.name).join(', ')):''}
          </section>
          ${!paper&&(h.level>=5||h.bastion.name)?button('bastion',h.bastion.name||'Мой бастион','home','wide'):''}
          ${paper&&!h.journal?'':`<section data-part="notes"><h3>Заметки</h3>${paper?`<p>${esc(h.journal)}</p>`:
            `<textarea data-text="journal" aria-label="Заметки" rows="6" maxlength="6000" placeholder="События сессии, имена, зацепки…">${esc(h.journal)}</textarea>`}</section>`}
          ${sections}
          ${paper?'':button('step','Изменить личность','feather','small',7)}
        </div>
      </div>
    </div>
  </div>${paper&&withAbilities?paperAbilities(h,d):''}`
}
export function editor(h,d,ui){
  const i=ui.step
  if(i===8)return sheet(h,d)
  const group=['Виды','Классы','Черты','Черты','','Заклинания','Магические предметы'][i]
  const pack=`<div class="between wowBar">
    <button class="plain" data-action="toggleWarcraft" role="switch" aria-checked="${h.wow}"><span aria-hidden="true"></span>World of Warcraft</button>
    ${h.wow?button('wowGuide',group||'Азерот','book-open','plain',group||'','title="Открыть в справочнике World of Warcraft"'):''}
  </div>`
  return pack+[raceStep,classStep,bgStep,statsStep,profStep,spellStep,gearStep,personalStep][i](h,d,ui)+
    `<div class="between bottom">${i?button('step','Назад','arrow-left','',i-1):button('import','Импорт JSON','upload','plain')}${button('step','Далее · '+steps[i+1],'arrow-right','primary next',i+1)}</div>`
}
export const systemNames={dnd5e24:'D&D 5e24',dnd5e14:'D&D 5e14',pf2e:'Pathfinder 2e · Remaster',red:'Cyberpunk RED',cp2020:'Cyberpunk 2020'}
export function library(heroes,current,android=false,filter='',ordering=false){
  const system=h=>isCP(h)?systemNames.cp2020:isRed(h)?systemNames.red:isPF(h)?'PF2e':is14(h)?systemNames.dnd5e14:systemNames.dnd5e24
  const systems=new Set(heroes.map(([,h])=>system(h)))
  const selected=systems.has(filter)?filter:''
  const list=heroes.filter(([,h])=>!selected||selected===system(h))
  const describe=h=>is14(h)?races14[h.race].name+' · '+classes14.find(c=>c.id===h.path[0]).name:isPF(h)?peoples[h.ancestry].name+' · '+pfClasses[h.profession].name:raceFor(h).name+' · '+jobFor(h).name+(h.wow||h.wowJob||h.wowRace?' · WoW':'')
  const actions=ordering?`<div class="row libraryActions">
    <span class="libraryOrderStatus" role="status">${list.length>1?'Меняйте порядок стрелками. Изменения сохраняются сразу.':'В этом разделе один герой. Выберите «Все», чтобы переместить его.'}</span>
    ${button('library','Готово','check','primary',selected)}</div>`:
    `<div class="row libraryActions">${button('import','Импорт JSON','upload')}${button('new','Новый герой','plus','primary')}</div>
    <div class="between libraryInfo"><p>${android?'На устройстве':'В этом браузере'} · ${heroes.length}. Имя открывает лист, карандаш — конструктор.</p>
    ${list.length>1?button('library','Порядок','move-vertical','small',selected,'data-ordering'):''}</div>`
  const tabs=systems.size>1?'<div class="tabs">'+['',...systems].sort().map(s=>button('library',s||'Все','',s===selected?'picked':'',s,
    'aria-pressed="'+(s===selected)+'"'+(ordering?' data-ordering':''))).join('')+'</div>':''
  return actions+tabs+`<div class="libraryList">${list.map(([id,h],i)=>{
    const name=nameOf(h)
    const hero=`<div class="portrait">${portrait(h)}</div><span>${esc(name)} ${id===current?icon('check'):''}<small>${esc(system(h))} · ${isCP(h)?cpRoles[h.role].name:isRed(h)?roleLabel(h):describe(h)+' · '+h.level+' ур.'}</small></span>`
    if(ordering)return `<div class="libraryItem" data-hero-id="${esc(id)}">
      <div class="libraryHero">${hero}</div>
      ${ib('moveHero','chevron-up','Переместить выше · '+name,-1,i===0?'disabled':'')}
      ${ib('moveHero','chevron-down','Переместить ниже · '+name,1,i===list.length-1?'disabled':'')}</div>`
    return `<div class="libraryItem">
      <button class="plain libraryHero" data-action="load" data-value="${esc(id)}">${hero}</button>
      ${ib('buildHero','pencil','Открыть в конструкторе',id)}${ib('copy','copy','Создать копию',id)}${ib('delete','trash-2','Удалить',id)}</div>`
  }).join('')}</div>`
}
export const systemSwitch=(key,inGuide=false)=>{
  const pf=key==='pf2e'
  const label=pf?'PF2e':key==='cp2020'?(inGuide?'CP 2020':'<span class="cpBrand">Cyberpunk</span> 2020'):key==='red'?(inGuide?'RED':'<span class="redLong">Cyberpunk </span>RED'):key==='dnd5e14'?'D&amp;D 14':'D&amp;D 24'
  const body=`<span>${label}</span>${icon('chevrons-up-down',16)}`
  if(inGuide)return `<label class="systemSwitch row ${pf?'pfActive':''}">${body}
    <select id="refSystem" data-action="refSystem" aria-label="Система справочника">
      ${Object.entries(systemNames).map(([id,name])=>option(id,name,key)).join('')}
    </select></label>`
  return `<button type="button" class="systemSwitch ${pf?'pfActive':''}" data-action="switchSystem" title="Переключить систему" aria-label="${esc(systemNames[key])} · Переключить систему" aria-haspopup="dialog">${body}</button>`
}
export const resumeHero=hero=>hero?button('resumeHero','Вернуться к герою','arrow-left','','','title="'+esc(nameOf(hero))+'"'):''
export function emptySystem(pf,catalog,hero){
  return `<div class="systemHome"><div><h1>${catalog===cpGuide?'Cyberpunk 2020':pf?'Pathfinder 2e · Remaster':catalog===guide14?'D&amp;D 5e14':'D&amp;D 5e24'}</h1>
    ${hero?'':'<p>У вас пока нет героев этой системы. Справочник уже доступен.</p>'}</div>
    <div class="row wrapRow">${resumeHero(hero)}${button(catalog===cpGuide?'createCP':pf?'createPF':catalog===guide14?'create14':'createDnd','Создать героя','plus','primary')}${button('import','Импорт JSON','upload')}</div></div>
    <div class="between"><h2>Справочник</h2>${button('reference','Поиск','search','small')}</div>${guideCovers(catalog)}`
}
export function reference(system='dnd5e24'){
  return `<div class="row guideBar">
      <div id="guideTitle" class="row" tabindex="-1" autofocus></div>
      ${systemSwitch(system,true)}
      <div class="guideSearch row">${icon('search',19)}
        <input id="refQuery" type="search" data-search="ref" enterkeyhint="search" autocomplete="off" spellcheck="false">
        <small id="refCount" role="status"></small>
        ${ib('clearRef','x','Очистить поиск')}
      </div>
      ${button('refSaved','Закладки','bookmark')}
      ${ib('closeGuide','x','Закрыть справочник')}
    </div>
    <div id="refFilters"></div>
    <div id="refResults"></div>`
}
export function guideTitle(type,home,{sections,sectionOrder}=dndGuide){
  if(home)return icon('book-open',26)+'<h2>Справочник</h2>'
  const label=type===SAVED?'Закладки':sections[type]||'Все разделы'
  return ib('refHome','arrow-left','К оглавлению')+`<h2 class="guideScope">${label}${icon('chevron-down')}
    <select aria-label="Раздел справочника" id="refSection">
      ${option(ALL,'Все разделы',type)}${sectionOrder.map(i=>option(i,sections[i],type)).join('')}${option(SAVED,'Закладки',type)}
    </select></h2>`
}
export function referenceFilters(type,catalog=dndGuide,group=''){
  const fields=type===10&&catalog.equipmentFilters?catalog.equipmentFilters(group):catalog.filters[type]||[]
  return fields.map(([key,title,values])=>`<span class="select">
    <select data-ref-filter="${key}" aria-label="${title}">
      ${option('',title,'')}${values.map(v=>Array.isArray(v)?option(...v):option(v,v)).join('')}
    </select>${icon('chevron-down',15)}</span>`).join('')
}
const plurals=new Intl.PluralRules('ru')
export const articleCount=n=>n.toLocaleString('ru')+' '+({one:'статья',few:'статьи',many:'статей'})[plurals.select(n)]
function cover(type,guide=dndGuide){
  if(guide===cpGuide)return cpCover(type)
  if(guide===guide14)return type===9?art14(0,'mm'):type===8?art14(0,'dmg'):type===1?art14(0,'feats'):art14(type,'reference')
  if(guide===redGuide&&type===12)return '<span class="cover redBookArt" aria-hidden="true" data-edge-cover></span>'
  if(guide===redGuide)return `<span class="cover redBookArt" aria-hidden="true" style="--x:${type%4*100/3}%;--y:${Math.floor(type/4)*100/3}%"></span>`
  if(guide===dndGuide&&type>=8){
    const pos=[8,6,9,10,11,7][type-8]
    return `<span class="cover pfCover" aria-hidden="true" style="--x:${pos%4*100/3}%;--y:${Math.floor(pos/4)*50}%"></span>`
  }
  if(guide.player&&type>=12&&type<=17){
    const pos=[6,0,2,4,7,3][type-12]
    return `<span class="cover pfCover" aria-hidden="true" style="background-image:url(assets/reference.webp);background-size:400% 200%;--x:${pos%4*100/3}%;--y:${pos<4?0:100}%"></span>`
  }
  const pos=guide.player?(type<12?type:[0,4,7,2,9,6,3][type-18]):guide.sectionOrder.indexOf(type)
  if(guide!==dndGuide)return `<span class="cover pfCover" aria-hidden="true" style="--x:${pos%4*100/3}%;--y:${Math.floor(pos/4)*50}%"></span>`
  return `<span class="cover" aria-hidden="true" style="--x:${pos%4*100/3}%;--y:${pos<4?0:100}%"></span>`
}
export function guideCovers(guide,scope){
  const {sections,sectionOrder,sectionCounts}=guide
  const grid=order=>`<div class="sectionGrid ${guide===cpGuide?'cpSections':guide===redGuide?'redSections':'pfSections'}">${order.map(i=>`<button data-action="refType" data-value="${i}">
    ${cover(i,guide)}<span>${sections[i]}<small>${articleCount(sectionCounts[i])}</small></span>${icon('chevron-right')}
  </button>`).join('')}</div>`
  if(guide===cpGuide||guide===redGuide||guide===guide14)return grid(sectionOrder)
  if(!guide.player)return grid(sectionOrder.slice(0,11))+'<h3>Ведущему и дополнения</h3>'+grid(sectionOrder.slice(11))
  if(!scope)return grid(guide.player)+`<h3>Ведущему</h3>`+grid(guide.gm)
  return scopeButtons(scope)+(scope==='gm'?button('pfEncounter','Боевая сцена','swords','small'):'')+grid(guide[scope])
}
export function scopeButtons(scope){
  return `<div class="pfScopes row">
    ${[['player','Игрокам'],['gm','Ведущему']].map(([value,label])=>button('pfScope',label,'','small',value,`aria-pressed="${scope===value}"`)).join('')}
    ${button('pfDictionary','Словарь','book-open','small plain')}
  </div>`
}
export function referenceHome(recent,saved=new Set(),guide=dndGuide,scope,wow=false){
  const pack=guide===dndGuide?button('wowPack','World of Warcraft в общем поиске',wow?'check':'plus','small', '',`aria-pressed="${wow}"`):''
  return guideCovers(guide,scope)+(guide===dndGuide?'<div class="row wrapRow">'+button('encounter','Боевые сцены','swords','small')+pack+'</div>':'')+`<div id="favorites">${favoriteArticles(saved)}</div><div id="recent">${recentArticles(recent)}</div>`
}
const schoolIcons={
  Воплощение:['flame','#ffa379'],Призыв:['orbit','#bda2ff'],Очарование:['heart','#ff99b8'],
  Ограждение:['shield','#8ac3ff'],Преобразование:['refresh-cw','#8fdbb5'],
  Некромантия:['skull','#c0d98a'],Иллюзия:['moon-star','#9bafff'],Прорицание:['eye','#ffda8b']
}
const gearIcons={weapon:'swords',armor:'shield',tool:'hammer',item_pack:'backpack',equipment:'package-open',spellcasting_focus:'wand-sparkles',ammunition:'bow-arrow'}
const schools14=['Воплощение','Вызов','Очарование','Ограждение','Преобразование','Некромантия','Иллюзия','Прорицание']
export function school14(school){
  const i=schools14.indexOf(school)
  return `<span class="thumb school14" style="--x:${i*100/7}%" aria-hidden="true"></span>`
}
const featArt14=['PHB','XGE','TCE','BPGG','BMT','RLW','PAM','SCAG','SDQ','SCC','FTD']
function thumb(e){
  if(e.cp2020)return `<span class="thumb cpThumb">${cpArticleArt(e)}</span>`
  if(e.classic){
    if(e.spell)return school14(e.spell.school)
    const tile=e.type===1?art14(featArt14.indexOf(e.bookCode)+1,'feats'):
      e.bgType?backgroundArt14(e.bookCode):
      e.monster14?art14(monsterKinds14.indexOf(e.kind==='Транспорт'?'Конструкт':e.kind)+1,'mm'):
      e.item14?art14(itemKinds14.indexOf(e.kind),'dmg'):
      e.raceName?art14(races14.findIndex(r=>r.id===e.raceId),'female',e.line):
      e.job?art14(classes14.findIndex(c=>c.name===e.job),'class'):cover(e.type,guide14)
    return `<span class="thumb">${tile}</span>`
  }
  if(e.red)return `<span class="thumb">${cover(e.type,redGuide)}</span>`
  if(e.pf){
    const art=e.art!=null?standardPortrait(e.art,'male'):e.classArt!=null?sprite(e.classArt,'classes'):cover(e.type,guideFor(e.key))
    return `<span class="thumb">${art}</span>`
  }
  if(e.spell||e.category){
    const [name,color]=e.spell?schoolIcons[e.spell.school]||schoolIcons.Призыв:[gearIcons[e.category],'#edc382']
    return `<span class="thumb glyph" style="color:${color};background:${color}15">${icon(name,21)}</span>`
  }
  const art=e.type===3||e.job?sprite(classes.findIndex(c=>e.job?c.name===e.job:'class/'+c.id===e.key),'classes'):
    e.type===4?sprite(species.findIndex(r=>speciesKey(r)===e.key)):cover(e.type)
  return `<span class="thumb">${art}</span>`
}
export const favoriteArticles=saved=>recentArticles([...saved].reverse().slice(0,3),'Закладки','bookmark')
export function recentArticles(keys,title='Недавно открывали',ico='clock'){
  if(!keys.length)return ''
  return `<h3>${icon(ico,16)} ${esc(title)}</h3><div>${keys.map(key=>{
    const e=entryFor(key)
    return `<button class="plain" data-action="read" data-value="${esc(key)}" aria-haspopup="dialog">
      ${thumb(e)}<span>${esc(e.name)}<small>${guideFor(key).sections[e.type]}</small></span></button>`
  }).join('')}</div>`
}
export const bookmarkTitle=(e,saved)=>(saved?'Убрать из закладок':'Добавить в закладки')+' — '+e.name
function bookmark(e,saved){
  return ib('bookmark','bookmark',bookmarkTitle(e,saved),e.key,`aria-pressed="${saved}"`)
}
const shortCasting=e=>e.fields['Сотворение'].length>26?e.spell.info.split(' · ')[0]:e.fields['Сотворение']
const supply=e=>e?.type===10&&(e.group==='Гаджеты'||e.group==='Расходники')
function supplyUses(n){
  return n+' '+({one:'применение',few:'применения',many:'применений'})[plurals.select(n)]
}
export function equipmentFacts(e){
  if(e?.type!==10)return ''
  const f=e.fields
  if(e.weaponCategory)return [f.Урон,f['Бонус атаки']&&'Бонус к атаке '+f['Бонус атаки'],
    f.Категория,f.Группа,f['Второй профиль']&&'Второй профиль · '+f['Второй профиль']].filter(Boolean).join(' · ')
  if(e.itemEffect)return [f.Урон,f.Брызги&&'Брызги '+f.Брызги,
    f['Продолжительный урон']&&'Продолжительный урон '+f['Продолжительный урон'],
    f['Бонус атаки']&&'Бонус к атаке '+f['Бонус атаки'],
    f.Спасбросок,f.Спасбросок&&e.itemEffect.includes('Базовый спасбросок')&&'Базовый',
    e.itemEffect.includes('Вирулентные')&&'Вирулентный',f.Отсрочка&&'Отсрочка '+f.Отсрочка,
    f.Интервал&&'Интервал '+f.Интервал,f['Предел длительности']&&'Предел '+f['Предел длительности'],f.Применение].filter(Boolean).join(' · ')
  if(e.group==='Предметы')return [f.Размещение,f.Применение,f.Частота,f.Аура&&'Аура '+f.Аура].filter(Boolean).join(' · ')
  if(e.group==='Руны')return [f.Нанесение,f.Применение].filter(Boolean).join(' · ')
  if(e.group==='Сердца заклинаний')return [f.Крепление,f['Атака заклинанием']&&'Атака '+f['Атака заклинанием'],
    f['СЛ заклинаний']&&'СЛ '+f['СЛ заклинаний']].filter(Boolean).join(' · ')
  if(e.group==='Жезлы')return e.itemRanks[0]+' ранг · '+f.Применение
  if(e.apex)return 'Повышение '+e.apex+' · '+f.Размещение
  if(e.group==='Фокусирующие предметы')return 'Фокус · '+f['Получить фокус']+' · раз в день'
  if(e.group==='Приращения')return 'После приживления · 1 место инвестирования'
  if(supply(e)&&f.Заряды>1)return supplyUses(f.Заряды)+' на предмет'
  if(e.group==='Щиты'||e.group==='Артефакты'&&f['Порог поломки']!=null)return `КБ ${f['Бонус КБ']} · Твёрдость ${f.Твёрдость} · ${f.ПЗ} ПЗ · Поломка при ${f['Порог поломки']} ПЗ`
  if(e.group==='Броня'||e.group==='Артефакты'&&f['Предел ЛОВ']!=null)return [f.Категория,'КБ '+f['Бонус КБ'],'Предел ЛОВ +'+f['Предел ЛОВ'],
    f.СИЛ!=null&&'СИЛ +'+f.СИЛ,f.Спасброски&&'Спасброски '+f.Спасброски].filter(Boolean).join(' · ')
  return ''
}
function rowFacts(e,mount,query){
  if(e.hazardSkills){
    const detection=e.fields.Обнаружение
    const preview=[detection,e.fields.Отключение||e.fields.Предвестники||e.brief].filter(Boolean).join(' · ')
    return {value:e.detail,preview}
  }
  if(e.casting){
    const dc=[...new Set(e.casting.map(b=>b.dc).filter(Boolean))]
    const title=dc.length?'Магия СЛ '+dc.join('/'):[...new Set(e.casting.map(b=>b.kind))].join(', ')
    return {value:e.detail,preview:title+' · '+e.brief}
  }
  if(e.pf&&e.skillActions)return {value:e.stat+' · '+e.skillActions.length+' действ.',preview:e.skillActions.map(k=>entryFor(k).name).join(' · ')}
  if(e.pf&&e.time)return {value:e.time,preview:[e.skillNames.join(' / '),e.trained&&'Нужно обучение',e.target,e.brief].filter(Boolean).join(' · ')}
  if(e.pf&&e.type===1)return {value:e.detail,preview:[e.fields.Частота,e.brief].filter(Boolean).join(' · ')}
  if(e.pf&&e.type===6){
    const f=e.fields
    const preview=[e.group==='Редкое'&&e.group,f['Обучение'],f['Знание']&&'Знание · '+f['Знание'],f['Черты']].filter(Boolean).join(' — ')
    return {value:e.detail,preview:preview&&preview!==e.group?preview:e.brief}
  }
  if(e.pf&&e.type===8&&e.group==='Навык'){
    const req=e.fields['Требования']
    return {value:e.detail,preview:req?req+' — '+e.brief:e.brief}
  }
  if(e.pf&&e.type===10){
    const f=e.fields
    const stats=equipmentFacts(e)
    if(e.weaponCategory)return {value:e.detail,preview:[stats,f.Признаки||e.brief].filter(Boolean).join(' · ')}
    if(e.itemEffect)return {value:e.detail,preview:[stats,e.brief].filter(Boolean).join(' · ')}
    if(e.group==='Предметы'){
      const spells=e.itemSpells?.map(([rank,ks])=>
        (rank?'Ранг '+rank+' · ':'')+ks.map(k=>entryFor(k).name).join(', ')).join(' · ')
      const summary=e.playerNote?e.brief:[f.Параметры,f['Модификаторы при выполнении условий'],f.Признаки].filter(Boolean).join(' · ')
      const where=f.Аура?'Аура '+f.Аура:e.wayfinder?'':f.Размещение
      const effect=e.wayfinder||!e.playerNote?spells||summary:summary
      const frequency=f.Частота&&!effect?.startsWith(f.Частота)?f.Частота:''
      return {value:e.detail,preview:[where,f.Применение,frequency,effect].filter(Boolean).join(' · ')}
    }
    if(e.group==='Руны')return {value:e.detail,preview:stats+' · '+e.brief}
    if(supply(e))return {value:e.detail,preview:[stats,f.Применение,f.Размещение,e.brief].filter(Boolean).join(' · ')}
    if(e.group==='Артефакты')return {value:e.detail,preview:[stats,f.Масть,f.Применение,f.Частота,e.brief].filter(Boolean).join(' · ')}
    if(e.group==='Ценности')return {value:f.Цена,preview:f.Категория+' · '+e.brief}
    if(e.heartEffects){
      if(mount)return {value:e.detail,preview:e.heartEffects[mount==='Оружие'?1:0]}
      const spells=e.itemSpells.flatMap(([,ks])=>ks.map(k=>entryFor(k).name))
      return {value:e.detail,preview:[f['СЛ заклинаний']&&'СЛ '+f['СЛ заклинаний'],...spells].filter(Boolean).join(' · ')}
    }
    if(e.group==='Жезлы')return {value:e.detail,preview:e.itemRanks[0]+' ранг · '+e.brief}
    if(e.group==='Приращения'||e.group==='Фокусирующие предметы')return {value:e.detail,preview:e.brief}
    if(e.apex)return {value:e.detail,preview:e.apex+' · '+e.brief}
    if(stats||f.Крепление||f.Удержание||e.group==='Татуировки')
      return {value:e.detail,preview:[stats||f.Крепление||f.Удержание,f.Применение,e.brief].filter(Boolean).join(' · ')}
  }
  if(e.pf&&e.type===15){
    const f=e.fields
    const preview=[f.Навык,f.Домены,e.brief].filter(Boolean).join(' · ')
    return {value:e.group,preview}
  }
  if(e.pf&&e.type===16){
    const f=e.fields
    const places=e.passengers===null?f.Экипаж:e.passengers?'Пасс. '+e.passengers:'Без пассажиров'
    return {value:[e.level+' ур.',f.Цена].filter(Boolean).join(' · '),
      preview:[places,f.Тяга&&'Тяга — '+f.Тяга,f.Скорость,e.group,e.brief].filter(Boolean).join(' · ')}
  }
  if(e.bgType)return {value:e.bookCode,preview:e.fields.Умение||e.fields.Навыки||e.brief}
  if(e.monster14){
    const value=e.challengeLabel+(e.challenge==='По уровню'?'':' · КЗ '+parseInt(e.monster14.ac)+' · Хиты '+e.monster14.hp)
    return {value,detail:[e.kind,e.size,e.bookCode].join(' · '),end:e.en}
  }
  if(e.cr&&divineAidEntries.includes(e)&&isDivineAid(query))
    return {value:'ПО '+e.cr,detail:'Бонусное действие · Божественная помощь',end:e.full.match(/Божественная помощь \(([^)]+)\)/)?.[1]}
  if(e.cr)return {value:'ПО '+e.cr+' · КЗ '+e.ac+' · '+e.hp+' хитов',detail:e.group+' · '+e.en,end:e.fields['Скорость']}
  if(e.magicItem||e.item14)return {value:e.rarity,detail:e.kind+(e.attune?' · настройка':'')+(e.item14?' · '+e.bookCodes.join(' / '):''),end:e.en}
  if(e.pf)return {value:e.detail,preview:e.brief}
  const {spell,fields:f,background,characterClass,category}=e
  if(spell){
    const duration=f['Длительность'].replace(/^Концентрация, /,'Конц. ').replace(/вплоть до/i,'до')
      .replace(/минут[ыа]?/,'мин.').replace(/час(?:ов|а)?/,'ч.')
    return {
      value:f['Дистанция'].replace(/фут(?:ов|а)?$/,'фт.'),
      detail:[spell.level?spell.level+' ур.':'Заговор',spell.school,shortCasting(e),e.classic&&e.bookCode!=='PHB'?e.bookCodes?.join(' / ')||e.bookCode:''].filter(Boolean).join(' · '),
      extra:f['Компоненты'].split(' (')[0],end:duration,concentration:duration.startsWith('Конц.')
    }
  }
  if(category){
    const ac=f['Класс защиты']?.replace('модификатор Ловкости','Лов').replace('не более 2','макс. 2')
    const facts=f['Урон']?[f['Урон'],f['Мастерство']]:
      ac?['КЗ '+ac,f['Свойства']?.split(',')[0]]:[categories[category],f['Характеристика']]
    return {value:f['Цена']||e.detail,detail:facts.filter(Boolean).join(' · '),end:f['Вес']}
  }
  if(background)return {value:'Черта · '+background.feat,detail:background.skills.map(skillLabel).join(', '),end:background.stats.map(i=>short[i]).join(', ')}
  if(characterClass)return {value:'Кость хитов к'+characterClass.die,detail:characterClass.primary+' · Спасброски '+characterClass.saves.map(i=>short[i]).join(', ')}
  if(e.species)return {value:e.detail,preview:e.species.traits.map(t=>t.split(' — ')[0]).join(' · ')}
  return {value:e.detail,preview:e.brief}
}
export function referenceRows(entries,saved,mount,query=''){
  return entries.map(e=>{
    const {value,detail,preview,end,extra,concentration}=rowFacts(e,mount,query)
    const name=e.spell&&e.key.startsWith('spells/')?spellResultTitle(e.spell,query):e.name
    const hint=e.nameHint||(query&&e.otherName&&e.en)
    const original=hint?hint+' · ':''
    const edition=e.edition==='Требует сверки'?'Редакция?':e.edition==='Legacy'&&!e.name.includes('[Legacy]')?'Legacy':''
    const badge=edition?` <span class="pfEdition">${edition}</span>`:''
    const expanded=mount&&e.heartEffects||e.itemKind&&e.playerNote||e.itemEffect||e.weaponCategory||e.pf&&[21,22].includes(e.type)
    const subtitle=preview?`<small class="refPreview${expanded?' pfMountPreview':''}">${esc(original+preview)}</small>`:
      `<small class="refFacts"><span>${esc(detail)}${extra?`<span class="components"> · ${esc(extra)}</span>`:''}</span>
        ${end?`<span${concentration?' class="concentration"':''}>${esc(end)}</span>`:''}</small>`
    return `<div class="refRow row">
      <button class="plain" data-action="read" data-value="${esc(e.key)}" aria-haspopup="dialog">
        ${thumb(e)}<span class="refInfo">
          <span class="refHeadline"><span>${esc(name)}${badge}</span><small>${esc(value)}</small></span>
          ${subtitle}
        </span>
      </button>${bookmark(e,saved.has(e.key))}
    </div>`
  }).join('')
}
export function noResults(type,query,emptySaved,guide=dndGuide){
  if(guide===dndGuide&&type===0&&isDivineAid(query))return spellSearchHint(query)
  if(emptySaved)return `<div class="noResults">${icon('bookmark',30)}<h3>Здесь появятся закладки</h3>
    <p>Нажмите на значок закладки в списке или в описании статьи.</p>${button('refHome','К разделам','arrow-left')}</div>`
  return `<div class="noResults">${icon('search',30)}<h3>Ничего не найдено</h3>
    <p>Попробуйте другое название${type===ALL?'':' или измените фильтры'}.</p>
    ${type!==ALL&&query?button('refType','Искать во всех разделах','search','',ALL):button('refReset','Сбросить поиск','rotate-ccw')}</div>`
}
// Retain the wording from the offline book. Add structure only at existing
// line or sentence boundaries, never inside a measurement or dice expression.
const ruleMeasure=/(^|[^\p{L}\d])(\d*к(?:100|20|12|10|8|6|4|3|2)(?: ?[+−-] ?\d+)?|Сл \d+|\d+(?:[-–]\d+)? (?:фут(?:а|ах|ов)?|минут(?:а|у|ы)?|час(?:а|ов)?|раунд(?:а|ов)?))(?![\p{L}\d])/gu
const ruleTrigger=/(^|[^\p{L}])((?:один )?раз (?:за|в) ход|бонусным действием|реакцией|при (?:успехе|провале)|спасбросок (?:Силы|Ловкости|Телосложения|Интеллекта|Мудрости|Харизмы))(?!\p{L})/giu
const inlineRule=text=>esc(text).replace(ruleMeasure,'$1<b>$2</b>').replace(ruleTrigger,'$1<strong>$2</strong>')
const labeledRule=text=>inlineRule(text).replace(/^([А-ЯЁ][А-Яа-яЁё -]{1,30}:) /,'<strong>$1</strong> ')
const sentences=typeof Intl.Segmenter==='function'?new Intl.Segmenter('ru',{granularity:'sentence'}):null
function ruleProse(text){
  if(text.length<210)return '<p>'+labeledRule(text)+'</p>'
  const parts=sentences?Array.from(sentences.segment(text),s=>s.segment.trim()):text.split(/(?<=[.!?])\s+(?=[А-ЯЁ])/u)
  const blocks=[]
  let block=''
  for(const sentence of parts){
    const transition=/^(Если|Когда|При (?:успехе|провале)|Вместо этого|Например|Один раз|Каждый раз|На \d+|После этого) /.test(sentence)
    if(block&&(block.length+sentence.length>245||transition&&block.length>65)){
      blocks.push(block)
      block=''
    }
    block+=(block?' ':'')+sentence
  }
  blocks.push(block)
  return blocks.map(s=>'<p>'+labeledRule(s)+'</p>').join('')
}
const statTitles=new Set(['Основная характеристика','Кость хитов','Хиты за уровень','Владение спасбросками',
  'Владение навыками','Владение оружием','Владение инструментами','Тренированность с доспехами'])
function ruleLine(line){
  if(/^Уровень \d+:|^Ключевые атрибуты |^Получая первый уровень |^как мультиклассовый персонаж$/.test(line))
    return '<h3>'+esc(line)+'</h3>'
  if(/^(?:Черта |Универсальная черта)/.test(line)&&!line.endsWith('.'))
    return '<p class="ruleKind">'+esc(line)+'</p>'
  if(/^[А-ЯЁ][^:.!?;]{1,63}$/.test(line))return '<h4>'+inlineRule(line)+'</h4>'
  const lead=line.match(/^([А-ЯЁ][^.!?;,]{1,51}\.) (.+)$/)
  if(lead&&!/^(?:Вы|Выберите|Ваш[аиое]?|Это|У|К|Когда|Если|Этот|Цель|Оно|Она|Он|Существо|Заклинание) /.test(lead[1])&&
     (lead[1].split(' ').length<=4||lead[1].startsWith('Используя ячейку')))
    return '<h4>'+inlineRule(lead[1])+'</h4>'+ruleProse(lead[2])
  return ruleProse(line)
}
const listItem=/^(?:[•-] |(?:или )?\([АБВ]\) )/
function monsterLine(s){
  const [name,stats]=s.split(' — ')
  if(!stats)return labeledRule(s)
  const dice=/((?:Ближняя или дальняя|Ближняя|Дальняя) [+-]\d+|\d+к\d+(?:[+-]\d+)?)/g
  const body=stats.split(dice).map((part,i)=>{
    if(i%2===0)return inlineRule(part)
    const expression=/^\d/.test(part)?part:'1к20'+part.split(' ').at(-1)
    return button('monsterRoll',part,'dices','small',expression)
  }).join('')
  return '<strong>'+esc(name)+'</strong> · '+body+'<output class="monsterResult" aria-live="polite"></output>'
}
function creatureLine(text,rule){
  if(!rule)return labeledRule(text)
  const [name,...facts]=text.split(' · ')
  return link(rule,name)+(facts.length?' · '+inlineRule(facts.join(' · ')):'')
}
function paragraphs(text,level,listHtml=labeledRule,cellHtml=esc){
  const lines=text.replace(/^(Снаряжение: Выберите А или Б:) (\(А\) .*?) (или \(Б\) )/gm,'$1\n$2\n$3').split('\n')
  let result=''
  for(let i=0;i<lines.length;i++){
    const line=lines[i]
    if(line.includes('\t')){
      const headings=line.split('\t')
      const progression=headings[0]==='Ур.'
      const slots=headings.indexOf('Ячейки 1')
      const labels=slots<0?headings:headings.slice(0,slots)
      const head=labels.map(s=>`<th scope="col"${slots<0?'':' rowspan="2"'}>${esc(s)}</th>`).join('')
      const spellSlots=slots<0?'':`<th colspan="${headings.length-slots}" scope="colgroup">Ячейки заклинаний</th></tr><tr>${headings.slice(slots).map(s=>'<th scope="col">'+esc(s.slice(7))+'</th>').join('')}`
      let rows=`<thead><tr>${head}${spellSlots}</tr></thead>`
      i++
      for(;i<lines.length&&lines[i].includes('\t');i++){
        const cells=lines[i].split('\t')
        const current=progression&&Number(cells[0])===level
        rows+=`<tr${current?' aria-current="true"':''}>`+cells.map(s=>`<td>${cellHtml(s)}</td>`).join('')+'</tr>'
      }
      i--
      result+=`<div class="tableScroll" tabindex="0" role="region" aria-label="Таблица правил"><table${progression?' class="progression"':''}>${rows}</table></div>`
    }else if(statTitles.has(line)&&lines[i+1]){
      let facts=''
      while(statTitles.has(lines[i])&&lines[i+1]){
        facts+=`<div><dt>${esc(lines[i])}</dt><dd>${inlineRule(lines[i+1])}</dd></div>`
        i+=2
      }
      result+='<dl class="ruleFacts">'+facts+'</dl>'
      i--
    }else if(listItem.test(line)){
      const list=[line]
      while(listItem.test(lines[i+1]))list.push(lines[++i])
      result+='<ul>'+list.map((s,i)=>'<li>'+listHtml(s.replace(/^[•-] /,''),i)+'</li>').join('')+'</ul>'
    }else result+=ruleLine(line)
  }
  return result
}
export function previewArticle(key){
  const e=entryFor(key)
  const quick=e.spell?[shortCasting(e),e.fields['Дистанция'],e.fields['Длительность']]:
    [e.fields['Урон'],e.fields['Мастерство'],e.fields['Класс защиты']].filter(Boolean)
  return `${e.cp2020?thumb(e):''}<strong>${esc(e.name)}</strong><small>${esc(e.detail)}</small>${quick.length?' <div>'+esc(quick.join(' · '))+'</div>':''}<p>${esc(e.brief)}</p>`
}
function relatedLinks(keys){
  let group=''
  return keys.map(key=>{
    const item=entryFor(key)
    const title=guideFor(key).sections[item.type]
    const heading=title===group?'':`<h4>${title}</h4>`
    group=title
    const source=item.cp2020&&item.nameHint?`<small>${esc(item.nameHint)}</small>`:''
    const note=item.monster14?item.bookCodes.join(' / '):item.spell?(item.spell.level?item.spell.level+' ур.':'Заговор'):item.detail.match(/\d+ ур\.$/)?.[0]
    return heading+`<button class="plain" data-action="read" data-value="${esc(key)}" aria-haspopup="dialog"><span>${esc(item.name)}${source}</span>${note?' <small>'+esc(note)+'</small>':icon('chevron-right',15)}</button>`
  }).join('')
}
function skillPanel(e,d){
  if(e.skill&&d?.skillBonus){
    const s=e.skill,passive=passiveSkills.indexOf(s)
    const training=d.prof.expert.includes(s)?'Экспертность':d.prof.trained.includes(s)?'Владение':'Без владения'
    return `<div class="skillSummary">${abilities[skillStat[s]]} <strong>${sign(d.skillBonus[s])}</strong> · ${training}${passive<0?'':' · Пассивно '+d.passive[passive]}</div>`
  }
  if(!e.pf||!e.skillActions&&!e.time)return ''
  const names=e.skillActions?[e.name]:e.skillNames
  const checks=d?.checks?.filter(t=>names.includes(t.key.split(' · ')[0]))||[]
  const summary=checks.map(t=>`<div class="skillSummary">${esc(t.key)} <strong>${sign(t.bonus)}</strong> · СЛ ${10+t.bonus} · ${t.rank?rankNames[t.rank]:'Без обучения'}</div>`).join('')
  if(!e.skillActions)return summary
  const trained=checks.some(t=>t.rank)
  return summary+`<div class="skillActions"><h4>Действия навыка</h4>${e.skillActions.map(key=>{
    const a=entryFor(key)
    return `<button type="button" class="plain" data-action="read" data-value="${esc(key)}" aria-haspopup="dialog">
      <span>${esc(a.name)}<small>${esc(a.target)}${a.trained?` · <b class="${d&&!trained?'needsTraining':''}">Требуется обучение</b>`:''}</small></span>
      <span>${esc(a.time)}</span>${icon('chevron-right',14)}</button>`
  }).join('')}</div>`
}
function linkedFieldLink(k){
  const e=entryFor(k)
  if(e.replicaName)return link(k,e.replicaName)
  if(e.group==='Руны'){
    const rank=e.fields['Предел ранга']
    if(rank)return link(k,rank+' ранг')
    return link(k,e.detail)
  }
  return link(k,e.name.replace(/^Карта харро \((.+)\)$/,'$1'))
}
// A roll table names the spell first, followed by any exceptions to its usual effect.
function rollSpellLinks(e,body){
  const cells=new Map(body.map(row=>row.split('\t')[1]).filter(Boolean).map(s=>[s.split(' · ',1)[0],s]))
  const links=new Map()
  for(const [rank,keys] of e.itemSpells){
    for(const k of keys){
      const name=entryFor(k).name,cell=cells.get(name)
      if(!cell||!rank||links.has(cell))return null
      links.set(cell,link(k,name+' · '+rank+' ранг',rank)+esc(cell.slice(name.length)))
    }
  }
  return links
}
function itemSpellList(e){
  if(!e.itemSpells)return ''
  const rows=e.itemSpells.map(([rank,keys])=>{
    const label=rank===null?(e.itemRanks==='none'||e.group==='Предметы'?'В описании':'Уточнить'):rank===0?'Заговоры':rank+' ранг'
    if(e.spellChoices)return keys.map((k,i)=>
      `<div><dt>${esc(e.spellChoices[i])}</dt><dd>${link(k,undefined,rank||undefined)}<small>${rank?label:'Заговор'}</small></dd></div>`).join('')
    const spells=keys.length?keys.map(k=>link(k,undefined,rank||undefined)).join(''):
      e.itemSpells.length===1?'Заклинание на выбор при создании':'Заклинание требует уточнения'
    return `<div><dt>${label}</dt><dd>${spells}</dd></div>`
  })
  return `<dl class="pfItemSpells${e.spellChoices?' pfSpellChoices':''}" aria-label="Заклинания предмета">${rows.join('')}</dl>`
}
function castingStats(block){
  return [block.title,block.tradition,block.kind,block.dc&&'СЛ '+block.dc,block.attack&&'Атака '+sign(block.attack)].filter(Boolean).join(' · ')
}
function spellLabel(s){
  return [(s.key?entryFor(s.key).name:s.name)+(s.count?' ×'+s.count:''),s.note].filter(Boolean).join(' · ')
}
function creatureCasting(e,inlineLinks){
  if(!e.casting)return ''
  const blocks=e.casting.map(block=>{
    const rows=block.rows.map(row=>{
      const slots=row.slots?'Ячейки '+(row.left==null?'':row.left+'/')+row.slots:''
      const spells=row.spells.map(s=>{
        const label=spellLabel(s)
        if(s.variant){
          const [facts,...rules]=s.variant.split('\n')
          return `<details class="pfCastVariant"><summary><span>${esc(label)}</span>${icon('chevron-down',15)}</summary>
            <div><strong>${row.rank} ранг · ${esc(facts)}</strong>${rules.map(ruleProse).join('')}
            <small>${esc(s.reason)}<br>${esc(s.origin)}</small></div></details>`
        }
        if(!s.key)return '<span>'+esc(label)+'</span>'
        inlineLinks.add(s.key)
        return link(s.key,label,row.rank)
      })
      return `<div><dt>${row.cantrip?'Заговоры<br>':''}${row.rank} ранг
        ${row.reserve?'<small>Вне ячеек</small>':''}${slots?'<small>'+esc(slots)+'</small>':''}</dt><dd>${spells.join('')}</dd></div>`
    })
    return `<div class="pfCastBlock"><h4>${esc(castingStats(block))}</h4>
      <dl class="pfItemSpells">${rows.join('')}</dl></div>`
  })
  return `<section class="pfCreatureCasting" aria-labelledby="pfCastingTitle">
    <h3 id="pfCastingTitle" tabindex="-1">Магия</h3>${blocks.join('')}</section>`
}
function creatureSpellSource(e,back){
  if(!back?.key||!e.pf||![11,13].includes(e.type))return ''
  const actor=entryFor(back.key)
  let occurrence=0
  for(const block of actor.casting||[])for(const row of block.rows){
    if(String(row.rank)!==back.childRank)continue
    for(const spell of row.spells){
      if(spell.key!==e.key)continue
      if(occurrence++!==back.occurrence)continue
      return [actor.name,castingStats(block),row.rank+' ранг',row.reserve&&'Вне ячеек',spell.count&&'×'+spell.count,
        spell.note,spell.alias&&'В профиле — '+spell.alias].filter(Boolean).join(' · ')
    }
  }
  return ''
}
function ruleLinks(e){
  if(e.grantLinks){
    const mixed=e.grantLinks.some(row=>!row.spells.length)
    const dragons=!!e.grantLinks[0].groups
    const rows=e.grantLinks.map(({title,spells,note,patron,groups})=>{
      const hint=note?'<small>'+esc(note)+'</small>':''
      if(groups){
        const ranks=groups.map(([rank,keys])=>`<div><b>${rank} ранг</b>${keys.map(k=>link(k,undefined,rank)).join('')}</div>`)
        return `<div><dt>${link(patron,title)}${hint}</dt><dd>${ranks.join('')}</dd></div>`
      }
      return `<div><dt>${patron?link(patron):esc(title)}${mixed?'':hint}</dt><dd>${spells.map(k=>link(k)).join('')}${mixed?hint:''}</dd></div>`
    })
    const search=dragons?`<input type="search" data-search="pfDragons" aria-label="Поиск по драконам и заклинаниям" placeholder="Дракон, традиция, заклинание…"><small role="status">Драконов · ${rows.length}</small>`:''
    return search+`<dl class="pfItemSpells pfSpellChoices pfGrantLinks${dragons?' pfDragons':''}" aria-label="${mixed?'Дары по облику':'Врождённые заклинания'}">${rows.join('')}</dl>`
  }
  if(!e.gearLinks)return ''
  const tiers=['Посвящённый','Адепт','Парагон']
  const rows=Object.entries(e.gearLinks).map(([label,keys])=>{
    const links=keys.map((k,i)=>link(k,label==='Ступени'?tiers[i]:undefined))
    return `<div><dt>${esc(label)}</dt><dd>${links.join('')}</dd></div>`
  })
  return `<dl class="pfItemSpells pfClassGear" aria-label="Связанные правила">${rows.join('')}</dl>`
}
function placementLinks(e){
  const held=e.itemKind.includes('В руках')
  const places=[e.placement].flat()
  let label=held?'Подобрать по размещению':'Подобрать по месту ношения'
  if(held&&places.length>1)label='Размещение · '+places.shift()
  return `<div class="pfLinkedField"><dt>${esc(label)}</dt><dd>${
    places.map(place=>button('pfPlacement',place,'search','plain readLink',place)).join('')
  }</dd></div>`
}
const hazardSteps=['Отключение','Предвестники','Подготовка','Эффект','Цикл','План (1к20)','Повтор','Противодействие']
function hazardLine(line){
  const result=line.match(/^(Крит\. успех|Успех|Провал|Крит\. провал|Стадия \d+) — (.+)$/)
  return result?'<p><strong>'+esc(result[1])+'</strong> — '+inlineRule(result[2])+'</p>':ruleProse(line)
}
function hazardBrief(e){
  const f=e.fields
  const stats=[f.Обнаружение&&'Обнаружение '+f.Обнаружение,
    f.Инициатива&&'Инициатива '+f.Инициатива].filter(Boolean)
  const intro=inlineRule(e.brief)
  const steps=hazardSteps.filter(k=>f[k]).map(k=>{
    const count=k==='Цикл'&&f['Действий за ход']
    const cost=count?' <span class="pfHazardCost">'+esc(count)+' '+({one:'действие',few:'действия',many:'действий'})[plurals.select(count)]+'</span>':''
    return '<div><dt>'+k+cost+'</dt><dd>'+f[k].split('\n').map(hazardLine).join('')+'</dd></div>'
  })
  return (stats.length||intro?`<p class="brief">${stats.length?'<strong class="pfEffectFacts">'+esc(stats.join(' · '))+'</strong>':''}${intro}</p>`:'')+
    (steps.length?`<dl class="pfHazard" aria-label="Как действует опасность">${steps.join('')}</dl>`:'')
}
// Narrative paragraphs are prose. Short lines in them can be dialogue, not rule headings.
function redDescription(e){
  if(!e.lore)return ''
  const tarot=e.type===2&&e.key.includes(' · ')
  const title=e.loreExample?'Пример в игре':tarot?'Аркан':e.type===0?'О роли':e.type===4?'Владение навыком':'Описание'
  const lines=e.lore.split('\n'),parts=[]
  for(let i=0;i<lines.length;i++){
    const line=lines[i].trim()
    if(!line)continue
    if(line.startsWith('«')&&line.endsWith('»')&&lines[i+1]?.startsWith('— ')){
      parts.push(`<blockquote><p>${esc(line)}</p><span>${esc(lines[++i])}</span></blockquote>`)
      continue
    }
    const rank=e.type===4&&/^При основе (10|14|18)\b/.exec(line)
    if(rank)parts.push(`<p class="redSkillBase"><strong>${esc(rank[0])}</strong>${esc(line.slice(rank[0].length))}</p>`)
    else if(tarot)parts.push(`<blockquote><p>${esc(line)}</p></blockquote>`)
    else parts.push(`<p>${esc(line)}</p>`)
  }
  return `<details class="expanded redLore" open><summary><span>${title}</span>${icon('chevron-down')}</summary>${parts.join('')}</details>`
}

function articleBrief(e,back,spellSource){
  if(e.hazardSkills)return hazardBrief(e)
  const brief=inlineRule(e.brief)
  if(e.cp2020)return `<div class="cpBrief"><span class="cpIllustration">${cpArticleArt(e)}</span><p class="brief">${brief}</p></div>`
  if(spellSource)return `<p class="brief"><strong class="pfEffectFacts">${esc(spellSource)}</strong>${brief}</p>`
  if(e.pf&&e.type===22&&e.group==='Семейство'&&back?.key){
    const actor=entryFor(back.key)
    const action=Object.keys(actor.actionLinks||{}).filter(i=>actor.actionLinks[i]===e.key)[back.occurrence]
    if(action!==undefined){
      const line=actor.full.split('\n')[Number(action)+1].slice(2)
      const [name,cost,...facts]=line.split(' · ')
      const stats=[actor.name,...(e.name.endsWith(name)?[]:[name]),...facts].join(' · ')
      return `<p class="brief"><strong class="pfEffectFacts">${esc(stats)}</strong>${brief}</p>`
    }
  }
  if(e.itemEffect||e.weaponCategory){
    const stats=equipmentFacts(e)
    return `<p class="brief">${stats?`<strong class="pfEffectFacts">${esc(stats)}</strong>`:''}${brief}</p>`
  }
  if(e.wayfinder){
    const [main,resonance]=e.brief.split(' Резонанс — ')
    return `<div class="brief pfSpellheart"><p><strong>Эффект</strong> · ${inlineRule(main)}</p>
      <p><strong>Резонанс</strong> · ${inlineRule(resonance)} ${link(e.wayfinder)}</p></div>`
  }
  if(e.heartEffects){
    const [armor,weapon]=e.heartEffects
    const label=e.heartMount.length===2?e.heartMount[1]:'Броня'
    return `<div class="brief pfSpellheart"><p><strong>${esc(label)}</strong> · ${inlineRule(armor)}</p>
      <p><strong>Оружие</strong> · ${inlineRule(weapon)}</p></div>`
  }
  if(e.pf&&e.group==='Мутагены')return `<p class="brief">${brief}</p>
    <p class="brief pfDrawback"><strong>Недостаток</strong> · ${inlineRule(e.fields.Недостаток)}</p>`
  if(e.pack!=='deities')return '<p class="brief">'+brief+'</p>'
  const faith=brief.replace('Анафема','<br><strong>Анафема</strong>')
  const links=e.interventions?.map(key=>{
    const gift=entryFor(key)
    return button('read',gift.name.split(' — ').at(-1),'','small',key,'aria-haspopup="dialog"')
  }).join('')
  return `<p class="brief"><small>Кратко о вере</small><br>${faith}</p>${links?'<div class="pfIntercessions">'+links+'</div>':''}`
}
export function article(key,back=false,saved=false,level,pinned,carried=false,d,rank,allowWowReward=false){
  const e=entryFor(key)
  const spellSource=creatureSpellSource(e,back)
  const skip=e.pf&&e.type===13?['Основная проверка','Доп. проверки','Помощники']:[]
  const creature=e.pf&&(e.type===19||e.type===20)
  if(e.hazardSkills)skip.push('Обнаружение','Инициатива','Уровень',...hazardSteps)
  if(e.hazardSkills&&e.fields.Цикл)skip.push('Действий за ход')
  if(creature)skip.push('КБ','ПЗ','Внимание','Спасброски','Уровень')
  if(e.pf&&e.type===22)skip.push('Применение')
  if(e.weaponCategory){
    skip.push('Урон','Бонус атаки','Категория','Группа','Второй профиль')
    if(e.brief===e.fields.Признаки)skip.push('Признаки')
  }
  if(e.itemEffect)skip.push('Спасбросок','Отсрочка','Интервал','Предел длительности','Применение')
  if(e.group==='Бомбы')skip.push('Урон','Брызги','Продолжительный урон','Бонус атаки')
  if(e.group==='Боеприпасы')skip.push('Лечение')
  if(e.pf&&e.group==='Мутагены')skip.push('Недостаток')
  const fields=Object.entries(e.fields).filter(([k])=>!skip.includes(k))
  const proseField=(name,value)=>{
    if(e.cp2020)return value.length>60
    if(e.classic&&e.spell)return value.length>40||e.spell.fields?.[name]
    return e.pf&&(name==='Цель'&&value.length>40||
      (e.type===23||e.group==='Руны рунотворца')&&/^(Критический |Провал|Успех|Завершение|Длительность|Активация|Усиление|Особенности)/.test(name))
  }
  if(e.local&&e.background)fields.push(['Навыки',e.background.skills.map(skillLabel).join(', ')])
  const source=e.pf||e.classic?e.source:e.source&&('https://next.dnd.su/'+e.source+(/^(spells|feats|equipment|backgrounds|items|bestiary)\//.test(e.source)?'/':''))
  const lines=e.full.split('\n')
  const fold=e.foldHeading?lines.indexOf(e.foldHeading):-1
  const extra=fold<0?'':lines.splice(fold).slice(1).join('\n')
  if(e.grantLinks&&lines[0]==='Упоминаются в правиле'){
    lines.shift()
    while(lines[0]?.startsWith('• '))lines.shift()
  }
  const actionTitle=creature&&lines[0]==='Действия и способности'?lines.shift():''
  const local=e.pack?'<div id="pfLocal" aria-live="polite"></div>':''
  const rulesFirst=creature||e.pf&&[21,22].includes(e.type)
  // Keep the lookup table ahead of long spell lists on small screens.
  let table='',tableLinks
  if((e.itemKind||e.itemEffect||e.weaponCategory)&&lines.some(line=>line.includes('\t'))){
    const sourceLine=lines.indexOf('Источник')
    const body=lines.splice(0,sourceLine<0?lines.length:sourceLine)
    const roll=/^1к\d+\t/.test(body[0])
    if(roll&&e.weaponCategory&&e.itemSpells)tableLinks=rollSpellLinks(e,body)
    const cell=s=>tableLinks?.get(s)??esc(s)
    table='<div class="pfItemTable'+(roll?' pfRollTable':'')+'">'+paragraphs(body.join('\n'),level,undefined,cell)+'</div>'
  }
  const spells=tableLinks?'':itemSpellList(e)
  const gear=ruleLinks(e)
  const itemLinks=e.weaponCategory&&e.spellChoices?spells+gear:gear+spells
  const pfDetail=spellSource?e.detail.replace(/^(\d+) ранг/,'Базовый ранг $1'):e.detail
  const conflict=e.edition==='Требует сверки'
  const edition=conflict?'Редакция требует сверки':e.edition==='Без отметки'||e.name.includes('[Legacy]')?'':e.edition
  const detail=e.red||e.cp2020?e.detail:e.pf?['PF2e',edition,pfDetail,e.en,e.otherName&&'PF2R · '+e.otherName].filter(Boolean).join(' · '):e.type===5?'Предыстория':e.category&&lines.length>1&&lines[0].length<70?lines.shift():e.detail
  if(e.indexName)fields.push(['В указателе DnD.su',e.indexName])
  // Only fold exact duplicates into the summary. Keep different units and qualifiers.
  if(lines[0]===e.brief)lines.shift()
  const repeated=new Set(fields.map(([k,v])=>(k==='Цена'?'Стоимость':k)+': '+v))
  const text=lines.filter(line=>!repeated.has(line)).join('\n')
  const feat=!e.pf&&e.type===5&&e.fields['Черта']
  const cellHtml=e.cellLinks?s=>e.cellLinks.has(s)?link(e.cellLinks.get(s),s):esc(s):esc
  const listHtml=e.actionLinks?(text,i)=>creatureLine(text,e.actionLinks[i]):!e.pf&&e.cr?monsterLine:labeledRule
  const inlineLinks=new Set([e.wayfinder,...(e.skillActions||[]),...(e.interventions||[]),...Object.values(e.linkedFields||{}).flat(),
    ...Object.values(e.senseLinks||{}),...Object.values(e.actionLinks||{}),
    ...Object.values(e.gearLinks||{}).flat(),
    ...(e.grantLinks||[]).flatMap(r=>r.patron?[r.patron,...r.spells]:r.spells),
    ...(e.itemSpells||[]).flatMap(([,keys])=>keys)])
  const casting=creatureCasting(e,inlineLinks)
  const magic=e.pf&&[11,13].includes(e.type)?magicPanel(e,spellSource?undefined:level,spellSource?undefined:d,rank):''
  const keys=[...new Set(e.related)].filter(k=>(!feat||k!==featKey(feat))&&!inlineLinks.has(k))
  const sidebar=keys.length>1
  const related=keys.length?`<div class="related" tabindex="-1">${relatedLinks(keys)}</div>`:''
  const pack14=pinned!==undefined&&d?.classic&&e.item14
  const quantity14=pack14&&d.items.find(row=>row.item.id===e.item14.id)?.n
  return `<div class="readerBar row">
    ${back?ib('readBack','arrow-left','Назад'):e.cp2020?'':thumb(e)}
    <div class="articleTitle"><h2 id="articleName" tabindex="-1">${esc(e.name)}</h2><small>${esc(detail)}</small></div>
    ${bookmark(e,saved)}${ib('closeReader','x','Закрыть описание')}</div>
    <div class="readerPages${sidebar?' withLinks':''}">
      <div class="readerBody">
        ${e.magicItem&&pinned!==undefined?`<div class="magicReader">${magicReaderTools(e,pinned,d,carried)}</div>`:
          pinned!==undefined||creature||e.pf&&(e.type===7||e.type===12&&e.group==='Посвящение')?`<div class="pfReaderTools row">${pinned===undefined?'':pinButton(key,pinned)}
          ${pinned!==undefined&&d?.addedItems&&key.startsWith('equipment/')?button('takeGear','Взять бесплатно','backpack','small',equipment.findIndex(item=>'equipment/'+item.id===key)):''}
          ${pack14?button('take14','В рюкзак','backpack','small',e.item14.id)+`<small id="packCount14" role="status">${quantity14?'В рюкзаке · '+quantity14:''}</small>`:''}
          ${allowWowReward&&e.wow&&(e.spell||e.group==='Черты')?button('wowReward','Награда мастера','award','small',key):''}
          ${pfEnemy(e)?button('enemy','В бой','swords','small',key)+button('pfEncounter','Сцена','','small'):''}
          ${actionTitle?button('toActions','Действия','chevron-down','small'):''}
          ${casting?button('toCasting','Магия','sparkles','small'):''}
          ${e.pf&&e.type===12&&e.group==='Посвящение'?button('pfArchetypeList','Все черты архетипа','','small',key.slice(3)):''}
          ${e.pf&&e.type===10&&pinned!==undefined&&Object.hasOwn(pfInventory,key.slice(3))?button('pfPack','В рюкзак','backpack','small',key.slice(3)):''}
          ${e.pf&&e.type===7?button('pfClassList','Черты','','small',8)+button('pfClassList','Умения','','small',9):''}</div>`:''}
        ${!e.pf&&e.cr?'<div class="pfReaderTools row">'+button('enemy','В бой','swords','small',key)+button('encounter','Сцена','','small')+button('toActions','Действия','chevron-down','small')+'</div>':''}
        ${key==='gm/encounter'?button('encounter','Составить сцену','swords','small'):''}
        ${key==='class/artificer#feature.replicate-magic-item'?planTables():''}
        ${key==='bastion/'&&pinned!==undefined?button('bastion','Мой бастион','home','small'):''}
        ${articleBrief(e,back,spellSource)}${conflict?'<p class="pfEditionNote">В данных указана прежняя редакция, а книга «'+esc(e.publication)+'» вышла для Remaster. Сверьте правило с книгой перед игрой.</p>':''}${table}${itemLinks}${skillPanel(e,d)}${magic}
        ${e.pf&&e.en==='Wayfinder'?button('pfStones','Все камни эонов','','small'):''}
        ${rulesFirst?'':local}
        ${e.monster14?.scores.length?`<dl class="mmScores14">${e.monster14.scores.map((n,i)=>
          `<div><dt title="${abilities[i]}">${short[i]}</dt><dd>${n} (${sign(Math.floor((n-10)/2))})</dd></div>`).join('')}</dl>`:''}
        ${fields.length?`<dl>${fields.map(([name,value])=>feat&&name==='Черта'?
          `<div><dt>${featLabel(value)}</dt><dd>${featLink(value)}</dd></div>`:
          name==='Заряды'&&supply(e)?`<div><dt>Запас</dt><dd>${esc(supplyUses(value))}</dd></div>`:
          name==='Размещение'&&(e.itemKind?.includes('С местом ношения')||e.itemKind?.includes('В руках'))?placementLinks(e):
          name==='Чувства'&&e.senseLinks?`<div class="pfLinkedField"><dt>Чувства</dt><dd>${value.split(' · ').map((s,i)=>e.senseLinks[i]?link(e.senseLinks[i],s):'<span>'+esc(s)+'</span>').join('')}</dd></div>`:
          e.linkedFields?.[name]?`<div class="pfLinkedField"><dt>${esc(name)}</dt><dd>${e.linkedFields[name].map(linkedFieldLink).join('')}</dd></div>`:
          proseField(name,value)?`<div class="pfProseField"><dt>${esc(name)}</dt><dd>${esc(value)}</dd></div>`:
          `<div><dt>${spellSource&&name==='Ранг'?'Базовый ранг':esc(name)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>`:''}
        ${sidebar?'':related}
        ${e.red?redDescription(e):''}
        ${text&&!e.loreOnly?`<details class="expanded" open><summary><span>${actionTitle||(e.red?'Правила и параметры':e.monster14?'Атаки':!e.pf&&e.cr?'Характеристики и действия':e.shortText?'Подробнее':e.pf&&e.type===8&&e.group==='Народ'||e.indexCard?'Подробности и источник':'Полное описание')}</span>${icon('chevron-down')}</summary>
          ${paragraphs(text,level,listHtml,cellHtml)}
          ${e.spell?info('Классы',e.spell.classes.join(', ')):''}
        </details>`:''}
        ${extra?details(e.foldHeading,paragraphs(extra,level)):''}
        ${casting}
        ${rulesFirst?local:''}
        ${e.srdText?`<details class="expanded"><summary><span>Описание · SRD 5.2 (EN)</span>${icon('chevron-down')}</summary>${paragraphs(e.srdText,level)}</details>`:''}
      </div>
      ${sidebar?related:''}
    </div>
    <div class="readerFoot">
      ${sidebar?button('readRelated',e.red||e.cp2020?'Связанные статьи':!e.pf&&(e.type===3||e.type===6)?'Умения':'К списку','list-checks','plain'):''}
      ${e.cp2020?`<small>Cyberpunk 2020 · ${esc(e.publication)}</small>`:
      e.classic?`<small>Кузница героев · D&amp;D 5e14</small>${source?`<a href="${esc(source)}" target="_blank" rel="noopener noreferrer">На dnd.su ${icon('external-link',15)}</a>`:''}`:e.red?`<small>Cyberpunk RED · ${esc(e.publication)}</small>`:
      e.pf?`<small>${esc(e.publication||'Кузница · Pathfinder 2e')}</small><div class="row"><a target="_blank" rel="noopener noreferrer" href="${esc(e.original)}" title="Archives of Nethys">${e.original.includes('Search.aspx')?'Поиск AoN':'Оригинал'} ${icon('external-link',14)}</a><a target="_blank" rel="noopener noreferrer" href="${esc(source)}" title="Открыть на PF2.ru">PF2.ru ${icon('external-link',14)}</a></div>`:source?`<small>${e.local?(e.srd?'Кузница · DnD.su · SRD 5.2 (CC BY 4.0)':'Кузница · данные DnD.su'):'Перевод — команда DnD.su'}</small><a target="_blank" rel="noopener noreferrer" href="${esc(source)}"><span>На next.dnd.su</span>${icon('external-link',15)}</a>`:'<small>Кузница героев · адаптация 5e14</small>'}
    </div>`
}
