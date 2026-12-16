import {casterName,firstFrost} from './pf2-archetype-magic.js'
import {sheetCounters,sheetHero} from './pf2-sheet.js'
import {spells,peoples,versatileHeritages,backgrounds,classes,kit,armor,inventory,abilities,flexible,traditions,traditionKeys,saves,archetypeTags} from './pf2-play.js'
import {advancement,modifiers,rankNames,movableArchetypes} from './pf2-advance.js'
import {benefits,archetypeRules,featRules,campaignFeats,otherCasting,deities,domains} from './pf2-tables.js'
import {faithLocked,learnedDomains} from './pf2-faith.js'
import {patrons as familyPatrons,signsFor,signFor,lineageConflict} from './pf2-lineage.js'
import {lineageLocked,giftName,giftOption,giftRule,giftLocked} from './pf2-innate.js'

import {damageNames,damageAdjustment,defenseNotes,senseLabels,scarTypes,talents as combatFeats} from './pf2-effects.js'
import {wearable,itemBonuses,limitInvested} from './pf2-wear.js'
import {canChooseInstinct,animalAttacks} from './pf2-combat.js'
import {blastInfo,boostAllowed,driveBonus,exposed,gates,guardReaction,levelDC,resist,tactics,unstableDC} from './pf2-tactics.js'
import {partnerSheets,partnerMenu,partnerEvent} from './pf2-companion-views.js'
import {firstEvolutions} from './pf2-bonds.js'
import {disciplineMoves} from './pf2-disciplines.js'
import {disciplinePanel,disciplineEvent,disciplineFields,graveEvent,runeSheet} from './pf2-discipline-views.js'
import {bagLimit,weaponGroups,campaignIssue,hasCampaignPick} from './pf2.js'
import {curseLimit,isTouch,isHealing,spiritShield,actionDamage} from './pf2-spellcasting.js'
import {magicSheet,spellEditor} from './pf2-magic-views.js'
import {orc,ogl} from './pf2-licenses.js'
import {attributes,short,skills} from './pf2-data.js'
import {senseChoices,heritageOptions,moves,canAct,check,degrees,recoveryDC,limit} from './pf2.js'
import {talentOf,originLoreFields} from './pf2-training.js'
import {pfGuide} from './pf2-base.js'
import {equipmentFacts,pinnedRules,esc,icon,button,ib,select,info,link,textField,editHero,nameOf,portrait,portraitChoices,standardPortrait,sprite,stepNav as nav} from './views.js'
import {sign} from './rules.js'

const labels=['Народ','Происхождение','Класс','Характеристики','Навыки','Черты','Снаряжение','Личность','Лист персонажа','Магия']
const order=d=>d?.magic?[0,1,2,3,4,5,9,6,7,8]:[0,1,2,3,4,5,6,7,8]
export const stepNav=(active,d)=>nav(active,labels,['scan-face','scroll-text','swords','chart-no-axes-column','award','stars','backpack','feather','file-text','stars'],order(d))
const grid=body=>`<div class="fields two">${body}</div>`
const list=map=>Object.entries(map).map(([k,x])=>[k,x.name||x[0]])
const pfLink=(id,label)=>link('pf/'+id,label)
const isTalent=e=>e?.type===8&&(e.group==='Общая'||e.group==='Навык')
const isAncestryFeat=e=>e?.type===8&&e.group==='Народ'
function featNote(e){
  if(!e||e.indexCard&&!e.playerNote)return ''
  if(e.type!==9&&e.type!==12&&!(e.type===8&&(e.group==='Класс'||e.fields.Развитие))&&!isTalent(e)&&!isAncestryFeat(e))return ''
  const cost=e.fields['Применение'],frequency=e.fields['Частота']
  const stated=/(?:раз|дважды|трижды) в (?:ход|раунд|минуту|10 минут|час|день|неделю|месяц|год)|ежечасно|каждый час|каждые 10 минут|^ежедневн/i.test(e.brief)
  const limit=frequency&&!stated&&frequency
  const action=cost!=='Пассивное'&&cost!=='Пассивная'&&cost!=='Без отдельного действия'&&cost
  return [action,limit,e.brief].filter(Boolean).join(' · ')
}
function classLink(id){
  const note=featNote(pfGuide.book.get('pf/'+id))
  return pfLink(id)+(note?` <small>${esc(note)}</small>`:'')
}
function playerNote(id,fallback=''){
  const entry=pfGuide.book.get('pf/'+id)
  if(isTalent(entry)){
    const manual=featRules[id]?.manual
    return [abilities[id]?.[5]&&'Согласуйте доступ с ведущим.',manual&&manual+'.',manual&&entry.fields['Требования'],featNote(entry)||fallback].filter(Boolean).join(' ')
  }
  if(isAncestryFeat(entry)&&!entry.indexCard)return featNote(entry)
  if(!entry?.playerNote)return fallback
  const rare=['Необычная','Редкая','Уникальная'].includes(entry.fields['Редкость'])
  return (rare?'Согласуйте доступ с ведущим. ':'')+(featNote(entry)||entry.brief)
}
const featureKeys=new Map([...pfGuide.book.values()].filter(e=>!e.indexCard&&[5,8,9].includes(e.type)).map(e=>[e.name,e.key]))
function feature(name,text,id){
  const key=typeof id==='string'?'pf/'+id:featureKeys.get(name.split(' · ')[0])
  return key?`<div class="info">${link(key,name)} ${esc(text)}</div>`:info(name,text)
}
const lines=(items,hero,d)=>items.map(row=>{
  const [name,text,id]=row
  const card=id&&pfGuide.book.get('pf/'+id)
  if(card?.type===6&&card.playerNote){
    const breathing=d?.b.aquaticChoice?(hero.waterOnly?'Дыхание только под водой. ':'Дыхание в воде и на воздухе. '):''
    return feature(name,breathing+playerNote(id,text),id)
  }
  if(card?.playerNote&&text==='От происхождения')return feature(name,card.brief,id)
  if(isTalent(card)&&(!text||text===card.brief||!d))return feature(name,featNote(card)||text,id)
  if(!d||d.c.traits.includes(row))return feature(name,text,id)
  const advanced=d.advanced.lines.includes(row)
  if(isAncestryFeat(card)&&!advanced)return feature(name,text===card.brief?playerNote(id,text):text,id)
  const note=featNote(card)
  if(note){
    if(!advanced&&[hero.classFeat,hero.bonusClass,hero.secondFeat].includes(id))return feature(name,playerNote(id,text),id)
    return feature(name,[text,note].filter(Boolean).join(' · '),id)
  }
  if(abilities[id]?.[2]==='Народ'&&advanced)
    return feature(name,[text,pfGuide.book.get('pf/'+id)?.brief].filter(Boolean).join(' · '),id)
  if(id===hero.heritage)return feature(name,playerNote(id,text),id)
  return feature(name,text,id)
}).join('')
function equipmentLinks(h,d){
  const runes=Object.entries(pfGuide.fundamentalRunes||{}).map(([field,grades])=>grades[h[field]]).filter(Boolean)
  return `<div class="row wrapRow pfLinks">${pfLink(d.w.ref)}${d.natural?pfLink(d.natural,d.a.name):pfLink(d.a.ref||'gear/none')}${h.shield?pfLink('gear/shield'):''}${runes.map(k=>link(k)).join('')}</div>`
}
const tag=text=>`<span>${esc(text)}</span>`
const tags=items=>`<div class="tags">${items.filter(Boolean).map(tag).join('')}</div>`
const choice=(h,key,map,title)=>!map[h[key]]?'':select(key,title,h[key],list(map))+feature(map[h[key]][0],playerNote(h[key],map[h[key]][1]),h[key])
const level=h=>select('level','Уровень',h.level,Array.from({length:20},(_,i)=>[i+1,(i+1)+' ур.']),true)
const rogue=h=>h.profession==='rogue'
const originKey=k=>backgrounds[k].ref||'origin/'+k
const skillLabel=key=>key.replace(/^Знание · (?=(?:.* )?знания(?: |$))/iu,'')
const stats=d=>`<div class="pfStats">${short.map((k,i)=>`<div title="${attributes[i]}"><small>${k}</small><b>${sign(d.mods[i])}</b></div>`).join('')}</div>`
function combat(h,d){
  return '<div class="combat">'+[['shield','КБ',d.ac],['heart','ПЗ',(d.hp-h.damage)+' / '+d.hp],['eye','Внимание',sign(d.perception)],['footprints','Скорость',d.speed+' фт.']].map(([ico,txt,value])=>
    `<div>${icon(ico)}<b>${value}</b><small>${txt}</small></div>`).join('')+'</div>'
}
export function summary(h,d){
  return `<div class="identity"><button class="portrait" data-action="edit" aria-label="Изменить портрет и имя">${portrait(h)}<em>${icon('image-plus',16)}</em></button>
    <button class="plain hero-name" data-action="edit"><span>${esc(nameOf(h))}</span>${icon('pencil',15)}</button>
    <p>${d.r.name}<i></i>${d.c.name}<i></i>${h.level} ур.</p></div>
    ${combat(h,d)}<div class="sideStats">${stats(d)}
    ${d.checks.slice(1,4).map(t=>`<div class="between prof"><span>${t.key}</span><b>${sign(t.bonus)}</b></div>`).join('')}
    ${button('step','Лист персонажа','scroll-text','primary wide',8)}</div>`
}
const folkOrder=Object.entries(peoples).sort(([,a],[,b])=>a.name.localeCompare(b.name,'ru'))
const fold=s=>s.toLowerCase().replaceAll('ё','е').trim()
const searchNames=e=>[e?.name,e?.en,e?.otherName,e?.alias].filter(Boolean).join(' ')
export function filterProfiles(root){
  const jobs=root.querySelector('#pfKeyStat')
  const q=fold(root.querySelector(jobs?'[data-search=pfJobs]':'[data-search=folk]').value)
  const filter=(jobs||root.querySelector('#pfRarity')).value
  let count=0,preview
  for(const card of root.querySelectorAll(jobs?'[data-action=pfClass]':'[data-action=pfFolk]')){
    const r=(jobs?classes:peoples)[card.dataset.value]
    const entry=pfGuide.book.get('pf/'+r.ref)
    const labels=jobs?[entry?.fields.Обучение]:[r.languages,...[...r.innate,...Object.keys(r.heritages)].map(id=>searchNames(pfGuide.book.get('pf/'+id)))]
    const matches=!filter||(jobs?r.keys.includes(Number(filter)):r.rarity===filter)
    card.hidden=!matches||!fold([r.name,searchNames(entry),entry?.brief,...labels].join(' ')).includes(q)
    if(!card.hidden){
      count++
      if(card.getAttribute('aria-pressed')!=='true')preview=r
    }
  }
  const result=root.querySelector('#pfCount')
  if(count===1&&preview){
    const entry=pfGuide.book.get('pf/'+preview.ref)
    result.innerHTML=feature(preview.name,entry?.brief||'',preview.ref)
  }else result.textContent=!q&&!filter?'':count?'Найдено · '+count:'Ничего не найдено'
}
export function filterFeats(input){
  const q=fold(input.value)
  const results=input.nextElementSibling
  results.hidden=!q
  if(!q)return
  let count=0
  for(const row of results.querySelectorAll('[data-feat]')){
    const f=pfGuide.book.get('pf/'+row.dataset.feat)
    row.hidden=!fold([searchNames(f),f.brief,f.fields['Требования'],f.fields['Частота']].join(' ')).includes(q)
    if(!row.hidden)count++
  }
  results.querySelector('small').textContent=count?'Найдено · '+count:'По этой фразе черт не найдено'
}
export function filterSkills(input,d){
  const q=fold(input.value)
  const results=input.nextElementSibling
  results.hidden=!q
  if(!q)return
  const key=input.dataset.slot
  const rows=[]
  for(const name of d.learned.slots[key].options){
    const t=talentOf(name)
    const card=pfGuide.book.get('pf/'+t.key)
    const hint=[t.level+' ур.',card.fields['Требования'],abilities[t.key]?.[5]&&'Ограниченный доступ',featRules[t.key]?.manual].filter(Boolean).join(' · ')
    const note=featNote(card)
    if(!fold([name,searchNames(card),hint,note,...(t.skills||[])].join(' ')).includes(q))continue
    const pick=button(key==='skillFeat'?'pfFirstSkill':'pfSecondSkill','Выбрать','','small',name)
    rows.push(`<div data-feat="${t.key}">${pfLink(t.key,name)}${pick}<small>${esc(hint)}</small><small>${esc(note)}</small></div>`)
  }
  results.innerHTML='<small role="status">'+(rows.length?'Найдено · '+rows.length:'Нет подходящих черт')+'</small>'+rows.join('')
}
function classChoice(h,d,key,title,options,blocked=[]){
  const id=h[key],all=d.c.feats
  if(!options.includes(id))return ''
  const pending=blocked.find(([k])=>k===h.pendingFeats[key])
  const manual=featRules[id]?.manual
  const action={classFeat:'pfFirstClassFeat',secondFeat:'pfSecondClassFeat',bonusClass:'pfBonusClassFeat'}[key]
  const rows=[...options.map(k=>[k,'']),...blocked].map(([k,reason])=>{
    const e=pfGuide.book.get('pf/'+k)
    const hint=[abilities[k][1]+' ур.',abilities[k][5]&&'Ограниченный доступ',reason||e.fields['Требования'],featRules[k]?.manual].filter(Boolean)
    return `<div data-feat="${k}">${pfLink(k)}${reason?'':button(action,id===k?'Выбрано':'Выбрать','','small',k)}
      <small${reason?' class="pfReason"':''}>${esc(hint.join(' · '))}</small><small>${esc(featNote(e)||all[k][1])}</small></div>`
  })
  return `<div class="pfFeatSelect">${select(key,title,id,options.map(k=>[k,all[k][0]]))}
    <div><input type="search" data-search="pfClassFeats" data-slot="${key}" aria-label="Поиск · ${title}" placeholder="Название или эффект">
    <div class="pfFeatResults" hidden><small role="status"></small>${rows.join('')}</div></div></div>
    ${pending?`<div role="status">Прежняя черта ${pfLink(pending[0])} временно заменена. ${esc(pending[1])}
      ${button(action,'Оставить текущую','','small',id)}</div>`:''}
    ${manual?info(manual,pfGuide.book.get('pf/'+id).fields.Требования||'Согласуйте выбор с ведущим.'):''}
    ${feature(all[id][0],playerNote(id,all[id][1]),id)}`
}
function ancestryChoice(h,d){
  const {feat,feats,blocked}=d
  const entry=pfGuide.book.get('pf/'+h.ancestryFeat)
  const req=entry?.playerNote?entry.fields['Требования']||feat.req:feat.req
  const sorted=list(feats).sort((a,b)=>a[1].localeCompare(b[1],'ru'))
  const unavailable=Object.entries(blocked)
  const pending=h.pendingFeats.ancestryFeat1
  const search=`<input type="search" data-search="pfFeats" aria-label="Поиск черты народа" placeholder="Поиск черты · Рус / Eng">
    <div class="pfFeatResults" hidden><small role="status"></small>
      ${[...sorted.map(([k])=>k),...Object.keys(blocked)].map(k=>{
        const f=feats[k]||blocked[k].feat
        return `<div data-feat="${k}">${pfLink(k)}${blocked[k]?'':button('pfFeat',h.ancestryFeat===k?'Выбрано':'Выбрать','','small',k)}
          <small>${esc(blocked[k]?'Требуется · '+blocked[k].reason:playerNote(k,f.brief))}</small></div>`
      }).join('')}
    </div>`
  return `<div class="pfFeatSelect">${select('ancestryFeat','Черта народа',h.ancestryFeat,sorted)}
    <div>${search}</div></div>
    ${pending&&blocked[pending]?`<div role="status">Прежняя черта ${pfLink(pending)} временно заменена. ${esc(blocked[pending].reason)}
      ${button('pfFeat','Оставить текущую','','small',h.ancestryFeat)}</div>`:''}
    ${feature(feat.name,playerNote(h.ancestryFeat,feat.brief),h.ancestryFeat)}
    ${req?info(featRules[h.ancestryFeat]?.manual||'Требования',req):''}
    ${feat.access?info('Доступ',feat.access+' · согласуйте с ведущим'):''}
    ${feat.id===5386?info('Навык магофага',h.folkSkill):feat.training?select('folkSkill','Навык от черты',h.folkSkill,feat.training):''}
    ${feat.lore?.length>1?select('folkLore','Знание от черты',h.folkLore,feat.lore):''}
    ${h.ancestryFeat==='obsession'?textField(h,'lore','Тема Знания'):''}
    ${h.elfHeritage?select('elfHeritage','Родословная предка',h.elfHeritage,list(peoples.elf.heritages))+feature(peoples.elf.heritages[h.elfHeritage].name,peoples.elf.heritages[h.elfHeritage].brief,h.elfHeritage):''}
    ${h.featChoice?select('featChoice','Выбор от черты',h.featChoice,feat.id===5302?senseChoices:['Плавание','Лазание']):''}
    ${h.bonusGeneral?choice(h,'bonusGeneral',Object.fromEntries(Object.entries(d.general).filter(([k])=>h.heritage!=='versatile'||h.general!==k)),'Дополнительная общая черта'):''}
    ${h.acumen&&d.acumenOptions.length>1?select('acumen','Острая проницательность',h.acumen,d.acumenOptions):''}
    ${h.bonusClass?classChoice(h,d,'bonusClass','Дополнительная черта класса',d.initial.first.filter(k=>k!==h.classFeat)):''}
    ${unavailable.length?`<details class="pfBlocked"><summary>Недоступны · ${unavailable.length} — требования</summary>
      ${unavailable.map(([k,x])=>feature(x.feat.name,x.reason,k)).join('')}</details>`:''}`
}
const moveLabels=d=>[d.speed+' фт.',d.swim&&'Плавание '+d.swim+' фт.',d.climb&&'Лазание '+d.climb+' фт.',d.fly&&'Полёт '+d.fly+' фт.',d.burrow&&'Копание '+d.burrow+' фт.']
function innateFeatures(r,magiphage){
  if(!r.innate.length)return r.trait?info(r.name,r.trait):''
  return r.innate.map(id=>{
    const card=pfGuide.book.get('pf/'+id)
    if(magiphage&&id==='db/oQ5478uONrGAWRgF')return feature(card.name+' · '+giftName(magiphage),card.brief,id)
    return feature(card.name,card.brief,id)
  }).join('')
}
function profileHeader(ref,count){
  const card=pfGuide.book.get('pf/'+ref)
  return `<div class="between pfFolkTitle">${pfLink(ref)} <small>Всего · ${count}</small></div>
    ${card?.playerNote||card?.type===7?`<p>${esc(card.brief)}</p>`:''}`
}
function familyChoice(h){
  if(h.heritage!=='h231')return ''
  const choice=familyPatrons.find(r=>r.patron===h.familyPatron)
  const options=familyPatrons.map(r=>[r.patron,deities[r.patron].name+(r.legacy?' (прежняя редакция)':'')+' · '+spells[r.spells[0]].name])
  const locked=lineageLocked(h,'familyPatron')
  return `<div class="pfBirthGift">
    ${locked?'<small>Покровитель семьи · применение потрачено</small>':select('familyPatron','Покровитель семьи',h.familyPatron,[['','Выберите божество семьи'],...options])}
    ${choice?'<div class="row wrapRow">'+pfLink(h.familyPatron)+pfLink(choice.spells[0])+'<small>Раз в неделю</small></div>':''}
    <small>Личная вера и источник жреца сохраняются.</small></div>`
}
function signChoice(h){
  const signs=signsFor(h)
  if(!signs.length)return ''
  const selected=signFor(h)
  const list=signs.map(r=>[r.spells[0],r.sign+' · '+short[r.attribute]+' · '+spells[r.spells[0]].name])
  const locked=lineageLocked(h,'starSign')
  return `<div class="pfBirthGift">
    ${locked?'<b>'+esc(selected.sign)+' · применение потрачено</b>':select('starSign','Знак рождения',h.starSign,[['','Выберите знак'],...list])}
    ${selected?`<div class="row wrapRow">${pfLink(h.starSign)}<small>${selected.period==='week'?'Раз в неделю':selected.period==='day'?'Раз в день':'Заговор'} · +${short[selected.attribute]}</small></div>`:'<small>Знак определяет первое повышение характеристики и заклинание.</small>'}
  </div>`
}
function folk(h,d){
  const {r,heritage}=d
  const options=heritageOptions(h.ancestry)
  const groups=[[r.name,r.heritages],['Универсальные',versatileHeritages]]
  const heritageField=`<label class="field"><span>Родословная</span><span class="select"><select data-key="heritage" aria-label="Родословная">${groups.map(([label,map])=>
    `<optgroup label="${label}">${Object.keys(map).filter(k=>Object.hasOwn(options,k)).map(k=>`<option value="${k}" ${k===h.heritage?'selected':''}>${map[k].name}</option>`).join('')}</optgroup>`).join('')}</select>${icon('chevron-down',15)}</span></label>`
  return `<div class="between speciesHeading"><h2>Выберите народ</h2>${portraitChoices(h)}</div>
    <div class="pfFind">
      <input type="search" data-search="folk" aria-label="Поиск народа, языка или родословной" placeholder="Народ, язык…">
      <span class="select"><select id="pfRarity" aria-label="Редкость народа"><option value="">Все редкости</option><option>Обычный</option><option>Необычный</option><option>Редкий</option></select>${icon('chevron-down',15)}</span>
    </div>
    <div class="pfGallery">${[[h.ancestry,r],...folkOrder.filter(([k])=>k!==h.ancestry)].map(([k,x])=>
      `<button class="pfFolk" data-action="pfFolk" data-value="${k}" aria-pressed="${h.ancestry===k}"><span class="portrait">${standardPortrait(x.art,h.portraitStyle)}</span><span>${x.name}<small>${k==='awakened-animal'?'6–10 ПЗ':x.hp+' ПЗ · '+x.speed+' фт.'}</small></span></button>`).join('')}</div>
    <div id="pfCount" class="pfProfileResult" role="status"></div>
    ${profileHeader(r.ref,folkOrder.length)}
    ${tags([r.rarity,h.size,d.folkHP+' ПЗ народа',...moveLabels(d),d.vision==='Обычное'?'Обычное зрение':d.vision,d.languages])}
    ${innateFeatures(r)}
    ${grid(textField(h,'name','Имя героя','Без имени')+heritageField)}
    ${feature(heritage.name,playerNote(h.heritage,heritage.brief),h.heritage)}
    ${familyChoice(h)}
    ${h.magiphage?(lineageLocked(h,'magiphage')?info('Магофаг',giftName(h.magiphage)+' · применение потрачено'):select('magiphage','Традиция магофага',h.magiphage,traditionKeys.map(t=>[t,giftName(t)]))):''}
    ${r.sizes.length>1?select('size','Размер',h.size,r.sizes):''}
    ${h.adaptation?select('adaptation','Приспособление',h.adaptation,h.heritage==='h372'?[['climb','Лазание'],['swim','Плавание']]:[['land','С выходом на сушу'],['aquatic','Водное']]):''}
    ${h.heritage==='h374'?select('mighty','Стандартные повышения',Number(h.mighty),[[0,'Кобольд'],[1,'Великое падение']],true):''}
    ${h.heritageSkill?select('heritageSkill','Навык родословной',h.heritageSkill,heritage.training||Object.keys(skills)):''}
    ${h.heritageResist?select('heritageResist','Сопротивление',h.heritageResist,heritage.resistOptions.map(x=>[x,damageNames[x]])):''}
    ${heritage.loreCount?textField(h,'loreOne','Знание от родословной'):''}
    ${heritage.loreCount===2?textField(h,'loreTwo','Второе Знание'):''}
    ${h.heritage==='versatile'?choice(h,'general',d.general,'Общая черта'):''}
    ${ancestryChoice(h,d)}`
}
const originOrder=Object.keys(backgrounds).sort((a,b)=>backgrounds[a].name.localeCompare(backgrounds[b].name,'ru'))
export function filterOrigins(root){
  const q=fold(root.querySelector('[data-search=pfOrigins]').value)
  const skill=root.querySelector('#pfOriginSkill').value,rare=root.querySelector('#pfOriginRarity').value
  let count=0
  for(const card of root.querySelectorAll('[data-action=pfBackground]')){
    const e=pfGuide.book.get('pf/'+originKey(card.dataset.value))
    const match=fold([searchNames(e),e.detail,e.brief,...Object.values(e.fields)].join(' ')).includes(q)
    card.hidden=!match||!!(skill&&!(e.training||backgrounds[card.dataset.value].trained).includes(skill)||rare&&rare!==e.group)
    if(!card.hidden)count++
  }
  root.querySelector('#pfCount').textContent=count?'Найдено · '+count:'Ничего не найдено'
}
function originGift(h){
  if(h.background==='blessed'){
    const choice=lineageLocked(h,'otherBlessing')?'':select('otherBlessing','Благословение',Number(h.otherBlessing),[[0,'Наставление'],[1,'Другой дар ведущего']],true)
    return '<div class="pfBirthGift">'+choice+(h.otherBlessing?textField(h,'blessingNote','Описание дара','Условие и эффект',true):pfLink('guidance'))+'</div>'
  }
  if(h.background==='db/xbyQ1RAF6x4ceXLf'){
    const options=scarTypes.map(key=>[key,damageNames[key]])
    return '<div class="pfBirthGift">'+select('energyScar','Сопротивление энергии',h.energyScar,[['','Выберите энергию'],...options])+
      (h.energyScar?'<small>Сопротивление '+Math.max(1,Math.floor(h.level/2))+' · '+esc(damageNames[h.energyScar])+'</small>':'')+'</div>'
  }
  if(h.background==='db/UU4MOe7Lozt9V8tg')return pfLink('db/3ehSrqTAm7IPqbIZ')
  const i=h.magic?.gifts?.findIndex(g=>giftRule(g).towns)
  if(!(i>=0))return ''
  const g=h.magic.gifts[i],rule=giftRule(g)
  const list=rule.spells.map(key=>[key,giftOption(rule,key)+' · '+spells[key].name])
  const choice=giftLocked(h,g)?info('Родной город',giftOption(rule,g.key)):
    select('giftSpell.'+i,'Родной город и заговор',g.key,[['','Выберите дар города'],...list])
  return '<div class="pfBirthGift">'+choice+(g.key?'<div class="row wrapRow">'+pfLink(g.key)+'<small>'+esc(giftOption(rule,g.key))+'</small></div>':'')+'</div>'
}
function background(h,d){
  const b=d.b,source=backgrounds[h.background]
  const entry=pfGuide.book.get('pf/'+originKey(h.background))
  const filter=(id,title,items)=>`<span class="select"><select id="${id}" aria-label="${title}"><option value="">${title}</option>${items.map(x=>`<option>${x}</option>`).join('')}</select>${icon('chevron-down',15)}</span>`
  return `<h2>Происхождение</h2>
    <div class="pfFind pfOriginFilters">
      <input type="search" data-search="pfOrigins" aria-label="Поиск происхождения" placeholder="Название, навык, черта или эффект">
      ${filter('pfOriginSkill','Любой навык',[...Object.keys(skills),'Без навыка'])}
      ${filter('pfOriginRarity','Любая редкость',['Обычное','Необычное','Редкое'])}
    </div>
    <div class="pfGallery">${[h.background,...originOrder.filter(k=>k!==h.background)].map(k=>{
      const e=pfGuide.book.get('pf/'+originKey(k))
      const training=e.training?.length>4?'Навык на выбор':e.fields['Обучение']||e.fields['Знание']||'Без навыка'
      return `<button class="pfFolk" data-action="pfBackground" data-value="${k}" aria-pressed="${h.background===k}"><span>${e.name}
        <small>${e.group==='Редкое'?'Редкое · ':''}${(e.stats||backgrounds[k].options.map(n=>short[n])).join(' / ')}</small><small>${training}</small></span></button>`
    }).join('')}</div>
    <div class="between pfFolkTitle">${pfLink(originKey(h.background))}<small id="pfCount" role="status">Всего · ${originOrder.length}</small></div>
    <p>${b.rare?'<strong>Согласуйте с ведущим.</strong> ':''}${entry?.playerNote?esc(entry.brief):b.text}</p>
    ${tags([...b.trained,...(b.custom?[]:b.lores.map(name=>skillLabel('Знание · '+name))),...h.origin.map(i=>'+'+short[i])])}
    ${signChoice(h)}
    ${originGift(h)}
    ${b.houses?select('originSkill','Дом Бревоя',h.originSkill,b.choice.map(skill=>[skill,b.houses[skill]+' · '+skill])):
      b.choice?select('originSkill',b.id===468?'Навык духа · выбор ведущего':b.id===438?'Навык божества':'Обучение на выбор',h.originSkill,b.choice):''}
    ${b.featOptions?select('originFeat','Черта на выбор',h.originFeat,b.featOptions):''}
    ${b.aquaticChoice?select('waterOnly','Дыхание',Number(h.waterOnly),[[0,'В воде и на воздухе'],[1,'Только под водой · ещё одно повышение']],true):''}
    ${originLoreFields.slice(0,b.loreCount||1).map((field,i)=>{
      const label=b.loreCount?'Область Знания '+(i+1):'Область Знания'
      if(b.custom)return textField(h,field,label,b.custom)
      const plane=h.magic?.gifts?.find(g=>giftRule(g).planes)
      if(plane){
        const rule=giftRule(plane)
        const options=rule.spells.map(k=>[giftOption(rule,k),giftOption(rule,k)+' · '+spells[k].name])
        return '<div class="pfBirthGift">'+(giftLocked(h,plane)?info('Стихийный план',h.originLore):
          select(field,'Стихийный план и заговор',h.originLore,options))+pfLink(plane.key)+'</div>'
      }
      return source.lore?.length>1?select(field,label,h[field],source.lore.filter(name=>!b.lores.slice(0,i).includes(name))):''
    }).join('')}
    ${b.terrains.length>1?select('originTerrain','Местность',h.originTerrain,b.terrains):''}
    ${h.craft&&b.craft.length>1?select('craft','Специализация в ремесле',h.craft,b.craft):''}
    ${lines(b.lines)}
    ${button('step','Изменить повышения','chart-no-axes-column','small',3)}`
}
function gatePicker(h,c){
  const options=Object.entries(gates).filter(([id])=>id!==c.primary).map(([id,[label]])=>[id,label])
  return select('tactic.gate','Вторые врата',h.battle.gate,[['','Одни врата'],...options])
}
const patrons=Object.entries(deities).sort(([,a],[,b])=>a.name.localeCompare(b.name,'ru'))
const fontNames=patron=>patron.fonts.map(k=>spells[k].name).join(' / ')
const domainNames=patron=>patron.primary.map(k=>domains[k][0]).join(', ')+
  (patron.alternate.length?' · Доп. '+patron.alternate.map(k=>domains[k][0]).join(', '):'')
export function deityPicker(h){
  return `<input type="search" class="pfSpellSearch" data-search="pfDeity" placeholder="Имя, домен, навык, заклинание…" aria-label="Поиск божества">
    <div class="pfSpellFilters"><select data-deity-filter aria-label="Источник божества">
      <option value="">Любой источник</option><option value="heal">Исцеление</option>
      <option value="harm">Нанесение ран</option><option value="both">Оба источника</option></select>
      <small role="status" id="deityCount">Показано · ${patrons.length}</small>
      ${h.deity&&h.profession!=='cleric'?button('pfDeity','Снять выбор','','small',''):''}</div>
    <div class="pfSpellList">${patrons.map(([k,a])=>
      `<div data-deity="${k}"><div>${pfLink(k,a.name)}<small>${esc(a.group+' · '+a.skills.join(' / ')+' · '+fontNames(a))}</small></div>
      ${button('pfDeity',k===h.deity?'Выбрано':'Выбрать','','small',k)}
      <p>${esc(domainNames(a))}</p></div>`).join('')}</div>`
}
export function filterDeities(input){
  const root=input.parentElement,filter=root.querySelector('[data-deity-filter]').value
  const terms=fold(input.value).split(/\s+/).filter(Boolean)
  let count=0
  for(const row of root.querySelectorAll('[data-deity]')){
    const a=deities[row.dataset.deity]
    const source=filter==='both'?a.fonts.length===2:!filter||a.fonts.includes(filter)
    const text=fold([a.name,a.en,a.group,...a.skills,domainNames(a),...a.grants.map(([k])=>searchNames(pfGuide.book.get('pf/'+k)))].join(' '))
    row.hidden=!source||!terms.every(term=>text.includes(term))
    if(!row.hidden)count++
  }
  root.querySelector('#deityCount').textContent=count?'Показано · '+count:'Совпадений нет'
  root.querySelector('.pfSpellList').scrollTop=0
}
function faithPanel(h,d){
  const a=deities[h.deity],locked=faithLocked(h)
  const action=button('pfChooseDeity',a?'Сменить':'Выбрать божество','book-open','small','',locked?'disabled':'')
  const domain=(field,label,value,options,used,tier=1)=>{
    const available=options.filter(k=>k===value||!used.includes(k))
    return '<div class="pfDomain">'+(locked||available.length===1?info(label,domains[value][0]):
      select(field,label,value,available.map(k=>[k,domains[k][0]])))+pfLink(domains[value][tier])+'</div>'
  }
  return `<section class="pfClassPanel pfFaith">
    <div class="between">${a?pfLink(h.deity,a.name):'<b>Покровитель</b>'}${action}</div>
    ${locked?'<small>Для смены завершите ход и восстановите потраченные дары, источник и фокус.</small>':''}
    ${!a?'<small>Можно оставить ручной выбор и сверить условия с ведущим.</small>':`
    <small>${esc([a.group,d.c.divineSkill?'Навык · '+d.c.baseSkill:'',a.sanctification].filter(Boolean).join(' · '))}</small>
    ${h.font&&a.fonts.length===2&&!locked?select('font','Божественный источник',h.font,a.fonts.map(k=>[k,spells[k].name]))+'<small>Выбор постоянный. Смену источника согласуйте с ведущим.</small>':
      h.font?info('Божественный источник',spells[h.font].name):h.profession==='champion'?info('Доступные источники',fontNames(a)):''}
    ${h.domains.map((k,i)=>domain('domains.'+i,'Домен'+(h.domains.length>1?' '+(i+1):''),k,a.primary,h.domains)).join('')}
    ${h.alternateDomain?domain('alternateDomain','Альтернативный домен',h.alternateDomain,a.alternate,[]):''}
    ${h.advancedDomains.map((k,i)=>domain('advancedDomains.'+i,'Высший домен',k,learnedDomains(h),h.advancedDomains,2)).join('')}
    ${!h.domains.length?'<small>Домены · '+esc(domainNames(a))+'</small>':''}
    ${h.profession==='cleric'&&d.magic.extra.divine.length?'<div class="row wrapRow pfLinks"><small>Заклинания божества · подготовка до '+h.magic.ranks.at(-1)+'-го ранга</small>'+
      d.magic.extra.divine.map(({key,rank})=>'<span>'+rank+' · '+link('pf/'+key,undefined,rank)+'</span>').join('')+'</div>':''}`}
    </section>`
}
function classPaths(h,d){
  const c=d.c
  let fields=c.paths.map(([tag,items],i)=>{
    const id=h.paths[tag]
    const description=c.pathLines.some(([,,key])=>key===id)?classLink(id):pfLink(id)
    return select('paths.'+tag,'Специализация '+(i+1),id,items.map(([key,n])=>[key,n]))+description
  }).join('')
  if(c.dedication)fields+='<small>На 2-м уровне ячейку черты класса займёт '+pfLink(c.dedication)+'.</small>'
  fields+=disciplineFields(h,d)
  if(c.divineSkill||h.profession==='cleric'||h.deity||Object.values(h.picks).some(k=>['cleric','champion'].includes(abilities[k]?.[7])))fields+=faithPanel(h,d)
  if(c.choice){
    const [label,choices]=c.choice
    const custom=c.primary==='Empiricism Methodology'
    const options=custom?[...choices,...(h.baseSkill.startsWith('Знание · ')?[h.baseSkill]:[]),['@lore','Своё Знание…']]:choices
    if(options.length>1)fields+=select('baseSkill',label,h.baseSkill,options)
    if(c.divineSkill&&!h.deity)fields+='<small>Выберите навык из карточки своего божества. Если он уже получен, освободится одно место в «Навыках».</small>'
  }
  if(h.profession==='magus')fields+=info('Арканные заклинания','Атаки заклинаниями и их СЛ зависят от Интеллекта. Ключевая характеристика определяет СЛ класса.')
  if(!c.fixedTradition&&flexible.includes(h.profession))fields+=select('tradition','Традиция от специализации',h.tradition,traditions)
  if(c.traditionSkill)fields+=info('Навык традиции',c.traditionSkill)
  if(h.profession==='summoner'){
    fields+=h.log.length?'<p>Завершите ход для смены эволюции.</p>':
      select('evolution','1-й уровень · Эволюция эйдолона',h.evolution,[['','Выберите эволюцию'],...firstEvolutions.map(k=>[k,abilities[k][0]])])
    if(h.evolution)fields+=classLink(h.evolution)
  }
  if(c.impulses){
    fields+=gatePicker(h,c)+grid(c.impulses.options.map((list,i)=>
      '<div>'+select('impulse.'+i,'Импульс врат '+(i+1),c.impulses.chosen[i],list.map(k=>[k,abilities[k][0]]))+classLink(c.impulses.chosen[i])+'</div>').join(''))
  }
  if(h.profession==='fighter'&&h.level>=5&&h.level<19){
    const labels={sword:'Мечи',knife:'Ножи',bow:'Луки',axe:'Топоры',brawling:'Рукопашная',club:'Дубинки',spear:'Копья',flail:'Цепы',hammer:'Молоты',polearm:'Древковое',firearm:'Огнестрельное',crossbow:'Арбалеты',sling:'Пращи',dart:'Дротики',pick:'Клевцы'}
    fields+=select('weaponGroup','Специализация воина',h.weaponGroup,weaponGroups.map(k=>[k,labels[k]||k]))
  }
  if(h.profession==='monk'){
    const options=saves.map((k,i)=>[k,['Стойкость','Рефлекс','Воля'][i]])
    if(h.level>=7)fields+=select('perfection','7 ур. · Мастер',h.perfection,options)
    if(h.level>=11)fields+=select('secondPath','11 ур. · Мастер',h.secondPath,options.filter(([k])=>k!==h.perfection))
    if(h.level>=15)fields+=select('lastPath','15 ур. · Легенда',h.lastPath,options.filter(([k])=>[h.perfection,h.secondPath].includes(k)))
  }
  return fields+`<p class="muted">Уникальные эффекты, дополнительные выборы и особые требования сверяйте по ссылкам. Их можно записать в заметки.</p>`
}
function studyField({id,key,list,label,feat,lore,path,tradition,attribute,lineage,heritage},h){
  if(lineage){
    list=list.filter(([value])=>!lineageConflict(h.study,id,value))
    if(!list.length)return '<small>Нет подходящего варианта для улучшения.</small>'
    const option=list.find(([k])=>k===key)?.[1]
    const control=lineageLocked(h,id)?'<small>'+esc(label+' · '+option)+' · применение потрачено</small>':
      select('study.'+id,label,key,[['','Выберите вариант'],...list])
    if(heritage)return control+'<small>'+pfLink(heritage)+'</small>'
    return control+(key&&id.endsWith('_augment')?'<small>'+pfLink(key)+' · '+(Object.values(h.study).includes('feat3103')?'День простоя на каждую перенастройку':'Неделя простоя на перенастройку')+'</small>':'')
  }
  if(attribute)return select('study.'+id,label,key,list)
  if(lore)return `<label class="field"><span>${label}</span><input data-key="study.${id}" maxlength="70" value="${esc(key.slice('Знание · '.length))}" placeholder="Например, Геральдика"></label>`
  const values=feat?[...list].sort((a,b)=>abilities[a][1]-abilities[b][1]||abilities[a][0].localeCompare(abilities[b][0],'ru'))
    .map(k=>[k,abilities[k][1]+' ур. · '+abilities[k][0]+(abilities[k][5]||featRules[k]?.manual?' · уточнить':'')]):list
  return select('study.'+id,label,key,[['',tradition?'Выберите традицию':path?'Выберите специализацию':feat?'Выберите черту':'Выберите навык'],...values])+((feat||path)&&key?classLink(key):'')
}
function archetypePanel(h,d){
  const {timeline,archetypes}=d.advanced
  const free=timeline.filter(t=>t.free)
  const move=h.freeArchetype?movableArchetypes(h):[]
  const progress=free.length?'Занято дополнительных ячеек · '+free.filter(t=>h.picks[t.id]).length+' из '+free.length:'Первая ячейка откроется на 2-м уровне.'
  const unlocked=archetypes.every(t=>t.count>=2)
  return `<section class="pfClassPanel pfArchetypes">
    <div class="between"><button type="button" class="pfFreeSwitch" role="switch" aria-checked="${h.freeArchetype}" data-action="pfFreeArchetype">Свободный архетип</button>
      ${pfLink('gm-variants','Правило')}</div>
    <small>${h.freeArchetype?progress:'С разрешения ведущего · по одной дополнительной черте архетипа на каждом чётном уровне.'}</small>
    ${h.bag[otherCasting[firstFrost].item]||Object.values(h.picks).includes(firstFrost)?'<small>Если герой связан с Застывшим осколком, начните с черты '+pfLink(firstFrost,'Первый мороз')+'. Для ячеек 1–3-го рангов нужен «Снежный заклинатель».</small>':''}
    ${move.length?`<div class="row">${button('pfMoveArchetypes','Перенести из класса · '+move.length,'','small')}</div><small>Освободит ячейки класса. Переносится выбор того же уровня вместе с навыками.</small>`:''}
    ${archetypes.map(({k,count})=>`<div class="pfArchetypeLine"><div>${pfLink(k,abilities[k][0])}
      <small>${unlocked?'Доступно новое посвящение':count>=2?'Условие выполнено':'Для перехода · '+count+' из 2 черт'}
      ${otherCasting[k]?.speaker&&count<2?' · Глас безмятежности доступен без двух черт служителя. Его черты тоже идут в зачёт.':''}</small></div>
      ${button('pfArchetypeList','Все черты','','small',k)}</div>`).join('')}
    </section>`
}
export function disableFree(h){
  const chosen=Object.entries(h.picks).filter(([id])=>id.startsWith('archetypeFeat'))
  if(!chosen.length)return ''
  return `<p>Из дополнительных ячеек будут сняты черты и их бонусы. Зависимые выборы могут стать недоступны.</p>
    <ul>${chosen.map(([id,k])=>`<li>${id.slice('archetypeFeat'.length)} ур. · ${esc(abilities[k][0])}</li>`).join('')}</ul>
    ${button('pfDisableFree','Создать копию без варианта','copy','primary wide','copy')}
    <div class="row wrapRow">${button('pfDisableFree','Отключить у героя','','small','off')}${button('close','Отмена','','small')}</div>`
}
function laterFeats(h,d){
  const {timeline,training,review,pending}=d.advanced
  let filled=0
  const slots=timeline.map(({level,label,id,free,fixed})=>{
    const k=h.picks[id],second=id==='classFeat2'&&!k
    const fields=training.filter(row=>row.slot===id)
    const complete=(k||second&&h.secondFeat)&&(fixed||!pending[id])&&fields.every(x=>x.key)
    if(complete)filled++
    const regular=second&&h.picks.archetypeFeat2&&h.secondFeat&&!pending[id]
    const ref=regular?h.secondFeat:k
    const title=ref?abilities[ref][0]:second?'Заменить посвящением':free&&level===2?'Выбрать посвящение':'Выбрать черту'
    if(fixed)return `<div class="pfProgression"><small>2 ур. · Обязательное посвящение от специализации</small>
      <div>${pfLink(fixed)}</div>${abilities[fixed][5]?'<small>Согласуйте доступ с ведущим.</small>':''}
      ${pending[id]?`<small class="pfReason">Отложено · ${pfLink(pending[id])}. ${esc(review[id])}</small>`:''}
      ${fields.map(field=>studyField(field,h)).join('')}</div>`
    return `<div class="pfProgression${complete?'':' pfIncomplete'}${free?' pfFreeSlot':''}"><div class="pfSpellChoice"><button data-action="${regular?'pfSecondClass':'pfChooseAdvance'}" data-value="${id}">
      <small>${level} ур. · ${second&&!regular?esc(d.c.feats[h.secondFeat]?.[0]||'Черта класса'):label}${!complete&&fields.length?' · Уточните выбор':''}</small>
      <b>${esc(title)}</b></button>${ref?ib('read','book-open','Подробнее','pf/'+ref):''}</div>
      ${pending[id]?`<small class="pfReason">Снято · ${pfLink(pending[id],abilities[pending[id]][0])}. ${esc(review[id])}</small>`:''}
      ${fields.map(field=>studyField(field,h)).join('')}</div>`
  })
  return `<div class="between"><h3>Развитие и архетипы</h3>${timeline.length?`<b>${filled} / ${timeline.length}</b>`:''}</div>
    ${archetypePanel(h,d)}
    ${timeline.length?`<small>${pfLink('archetypes','Как взять архетип')} · Черты с признаком «Навык» ищите в ячейках навыков или общих черт.</small>
      <div class="pfSpellGrid">${slots.join('')}</div>`:''}`
}
function featStatus({k,reason}){
  return reason?'blocked':featRules[k]?.manual||abilities[k][5]?'review':'ready'
}
export function advancePicker(h,d,id){
  const slot=d.advanced.timeline.find(s=>s.id===id)
  if(!slot||slot.fixed)return ''
  const rows=advancement(h,d.c,d.learned,d.folk,id,true)
  const counts={ready:0,review:0,blocked:0}
  for(const row of rows)counts[featStatus(row)]++
  const available=counts.ready+counts.review
  const kinds=[...new Set(rows.map(({k})=>abilities[k][2]))]
  const paths=[...new Set(rows.filter(({k})=>abilities[k][2]==='Архетип').flatMap(({k})=>archetypeTags(k)))]
    .filter(tag=>d.advanced.archetypes.some(({k})=>abilities[k][3]===tag))
  const filters=[...kinds,...paths]
  const priority=row=>row.reason?(abilities[row.k][1]>slot.level?2:1):0
  rows.sort((a,b)=>priority(a)-priority(b)||(priority(a)===2?1:-1)*(abilities[a.k][1]-abilities[b.k][1])||abilities[a.k][0].localeCompare(abilities[b.k][0],'ru'))
  return `<input type="search" class="pfSpellSearch" data-search="pfAdvance" placeholder="Поиск по всем чертам и требованиям" aria-label="Поиск черты">
    <div class="pfSpellFilters"><select data-advance-filter aria-label="Доступность черты">
      <option value="auto">Можно выбрать · ${available}</option><option value="ready">Без уточнений · ${counts.ready}</option>
      <option value="review">Проверить условия или доступ · ${counts.review}</option><option value="blocked">Недоступные · ${counts.blocked}</option>
      <option value="all">Все · ${rows.length}</option></select>
      ${filters.length>1?`<select aria-label="Категория или архетип" data-advance-kind><option value="">Все категории</option>
        ${filters.map(name=>`<option value="${esc(name)}">${esc(name)}</option>`).join('')}</select>`:''}
      <small role="status" id="advanceCount">Показано · ${available}</small>
      ${h.picks[id]||h.pendingFeats[id]?button('pfAdvance',h.picks[id]?'Снять выбор':'Убрать пометку','','small',id+'.'):''}</div>
    <small>${slot.level} ур. · ${slot.free?'Свободный архетип. Черта класса сохранится.':slot.level===2?'Посвящение заменит черту класса.':'Учитываются навыки и черты на этом уровне.'}</small>
    <div class="pfSpellList">${rows.map(row=>{
      const {k,reason}=row
      const [name,n,kind,tag,,rare]=abilities[k]
      const e=pfGuide.book.get('pf/'+k)
      const note=featNote(e)||(kind==='Народ'?e.brief:'')
      const rule=archetypeRules[k]
      const path=rule?.paths?.map(key=>abilities[key][0]).join(' / ')||tag
      const requirements=(!reason||n>slot.level||featRules[k]?.manual)&&e.fields['Требования']
      const hints=[n+' ур.',kind,kind==='Архетип'&&path!==requirements&&path,rule?.classFeat&&('Черта класса · '+classes[rule.classFeat].name+' до '+(rule.advanced?Math.floor(slot.level/2):2)+' ур.'),rule?.skill&&'Навык',rare&&'Ограниченный доступ',featRules[k]?.manual,requirements].filter(Boolean)
      return `<div data-advance="${k}" data-state="${featStatus(row)}"${reason?' hidden':''}><div>${pfLink(k,name)}<small>${esc(hints.join(' · '))}</small></div>
        ${reason?`<p class="pfReason">${esc(reason)}</p>`:button('pfAdvance',k===h.picks[id]?'Выбрано':'Выбрать','','small',id+'.'+k)}
        ${note?`<p>${esc(note)}</p>`:''}</div>`
    }).join('')}</div>
    <p id="advanceEmpty"${available?' hidden':''}>Подходящих черт нет. Измените фильтр или запрос.</p>`
}
export function filterAdvances(input){
  const terms=fold(input.value).split(/\s+/).filter(Boolean)
  const root=input.parentElement,filter=root.querySelector('[data-advance-filter]')
  if(terms.length&&filter.value==='auto'&&!filter.dataset.custom)filter.value='all'
  if(!terms.length&&filter.value==='all'&&!filter.dataset.custom)filter.value='auto'
  const mode=filter.value,kind=root.querySelector('[data-advance-kind]')?.value
  let count=0
  for(const row of root.querySelectorAll('[data-advance]')){
    const state=row.dataset.state,key=row.dataset.advance,type=abilities[key][2]
    const category=!kind||type===kind||type==='Архетип'&&archetypeTags(key).includes(kind)
    const match=category&&(mode==='all'||(mode==='auto'?state!=='blocked':mode===state))
    if(match&&terms.length)row.dataset.searchText??=fold(row.textContent+' '+searchNames(pfGuide.book.get('pf/'+key)))
    row.hidden=!match||!terms.every(t=>row.dataset.searchText.includes(t))
    if(!row.hidden)count++
  }
  root.querySelector('#advanceEmpty').hidden=count>0
  root.querySelector('#advanceCount').textContent='Показано · '+count
  root.querySelector('.pfSpellList').scrollTop=0
}
function profession(h,d){
  return `<div class="between"><h2>Класс</h2>${level(h)}</div>
    <div class="pfFind">
      <input type="search" data-search="pfJobs" aria-label="Поиск класса по названию, навыку или описанию" placeholder="Класс, навык…">
      <span class="select"><select id="pfKeyStat" aria-label="Ключевая характеристика"><option value="">Характеристика</option>${attributes.map((name,i)=>`<option value="${i}">${name}</option>`).join('')}</select>${icon('chevron-down',15)}</span>
    </div>
    <div class="pfOptions pfJobs">${[[h.profession,d.c],...Object.entries(classes).filter(([k])=>k!==h.profession)].map(([id,c])=>
      `<button data-action="pfClass" data-value="${id}" aria-pressed="${h.profession===id}"><span class="portrait">${sprite(c.art,'classes')}</span><b>${c.name}</b><small>${c.hp} ПЗ/ур. · ${c.keys.map(i=>short[i]).join(' / ')}</small></button>`).join('')}</div>
    <div id="pfCount" class="pfProfileResult" role="status"></div>
    <p class="muted">Смена класса сбрасывает ход и магию, подбирает повышения, черты класса и базовое снаряжение.</p>
    ${profileHeader(d.c.ref,Object.keys(classes).length)}
    ${info('Эксперт',d.checks.slice(0,4).filter(x=>x.rank===2).map(x=>x.key).join(', ')+(h.profession==='fighter'?', атаки':''))}
    ${d.magic?button('step','Выбрать заклинания','stars','picked small',9):''}
    ${classPaths(h,d)}
    ${lines(d.c.traits)}
    ${lines(d.c.featureLines,h,d)}`
}
function boosts(h,d){
  const options=attributes.map((name,i)=>[i,name])
  const group=(key,label,available=options)=>h[key].map((v,i)=>select(key+'.'+i,label+' '+(i+1),v,available.filter(([n])=>n===v||!h[key].includes(n)),true)).join('')
  const r=d.folk
  return `<h2>Повышения характеристик</h2>${stats(d)}${pfLink("boosts","Правила повышений")}
    <p>В каждой группе одна характеристика повышается только один раз. В разных группах повышения складываются.</p>
    <h3>${d.r.name}</h3>
    ${r.boosts?select('traditional','Повышения народа',Number(h.traditional),[[0,'Два свободных'],[1,r.boosts.map(i=>'+'+short[i]).join(', ')+(r.flaw==null?'':' и −'+short[r.flaw])+' · одно свободное']],true):''}
    ${grid(group('folk','Свободное',options.filter(([i])=>!h.traditional||!r.boosts.includes(i))))}
    <h3>Происхождение · ${d.b.name}</h3>
    ${signChoice(h)}
    ${grid(h.origin.map((v,i)=>{
      if(i===0&&h.starSign)return info(signFor(h).sign,attributes[v])
      const label=i===2?'Выбор ведущего':i&&!d.b.restrictedSecond||d.b.boosts===3?'Свободное':d.b.id===438?'По божеству':'На выбор'
      const allowed=i&&!d.b.restrictedSecond?options:d.b.options.map(j=>options[j])
      const choices=allowed.filter(([n])=>!h.origin.slice(0,i).includes(n))
      return select('origin.'+i,label,v,choices,true)
    }).join(''))}
    ${select('key','Ключевая характеристика · '+d.c.name,h.key,d.c.keys.map(i=>options[i]),true)}
    <h3>Четыре свободных повышения</h3>${grid(group('free','Повышение'))}
    ${Object.entries(h.advances).map(([n,values])=>`<h3>${n}-й уровень</h3>
      ${grid(values.map((v,i)=>select('advances.'+n+'.'+i,'Повышение '+(i+1),v,options.filter(([j])=>v===j||!values.includes(j)),true)).join(''))}
      ${tags(modifiers(h,r,Number(n)).map((v,i)=>short[i]+' '+sign(Math.floor(v))+(v%1?' ½':'')))}`).join('')}
    ${h.level>=5?info('Частичное повышение','Начиная с +4 для следующего полного пункта нужны два повышения. Половина пока не добавляется к броскам.'):''}`
}
const skillRef=name=>'skill/'+name.split(' · ')[0]
export function loreForm(h,i){
  const current=i==='baseSkill'?h.baseSkill:h.trained[i],value=current.startsWith('Знание · ')?current.slice('Знание · '.length):''
  return `<form id="pfLore" data-slot="${i}">
    <label class="field"><span>Область Знания</span><input required name="lore" maxlength="70" value="${esc(value)}" placeholder="Например, Геральдика"></label>
    <p>Выберите узкую область по согласованию с ведущим. Она займёт место навыка «${esc(current)}».</p>
    <p role="alert"></p><button class="primary wide">Выбрать Знание</button></form>`
}
function training(h,d){
  const {available,count}=d.trainingInfo
  return `<h2>Обучение навыкам</h2>${pfLink("rank","Как считается бонус")}
    <p>Уже получены от происхождения, класса, родословной и черт</p>
    <div class="row wrapRow pfLinks">${d.learned.trained.filter(k=>!h.trained.includes(k)).map(k=>pfLink(skillRef(k),k)).join('')}</div>
    <p>Дополнительные навыки с учётом Интеллекта и замен совпавших навыков · ${count}</p>
    ${h.deferredSkills?.length?info('Вне лимита мстителя',h.deferredSkills.join(', ')+'. Эти навыки сохранены без бонуса. Выберите нужные в списках ниже.'):''}
    ${grid(h.trained.map((v,i)=>`<div class="pfTrainingSlot">
      ${select('trained.'+i,'Навык '+(i+1)+lateLabel(d,v),v,[...available.filter(x=>x===v||!h.trained.includes(x)),['@lore','Своё Знание…']])}
      ${ib('read','book-open','Правила · '+v,'pf/'+skillRef(v),'aria-haspopup="dialog"')}</div>`).join(''))}
    ${(rogue(h)||h.profession==='investigator')&&h.level>=2?select('expert','2-й уровень · Эксперт',h.expert,d.learned.experts):''}
    ${h.skilled?select('skilled','Умелый · эксперт с 5-го уровня',h.skilled,h.trained.filter(k=>d.learned.first.trained.includes(k))):''}
    ${grid(d.advanced.steps.map(({level,choices,rank})=>select('increases.'+level,level+' ур. · '+(rank?rankNames[rank]:'Повышение'),h.increases[level]||'',[['','Выберите навык'],...choices])).join(''))}
    ${info('Языки',d.languages)}${textField(h,'languages','Дополнительные языки · '+d.extraLanguages,'Запишите выбранные языки')}`
}
function lateLabel(d,key){
  const added=d.learned.late.find(([,skill])=>skill===key)
  return added?' · с '+added[0]+' ур.':''
}
const campaignCard=id=>pfGuide.book.get('pf/'+id)
const awakeningLabel=n=>'Пробуждение '+(n==='1'?'I':'II')
function recordedFeats(h,edit=false){
  if(!h.campaignFeats.length)return ''
  return '<h3>Особые и мифические черты</h3>'+h.campaignFeats.map(value=>{
    const [id,target,n]=value.split(':')
    const card=campaignCard(id)
    const issue=campaignIssue(h,value)
    const title=target?pfLink(id)+' · '+pfLink(target)+' · '+awakeningLabel(n):pfLink(id)
    const effect=target?campaignCard(target).fields[awakeningLabel(n)]:featNote(card)
    return `<div class="info pfAward"><div class="between"><span>${title}</span>${edit?ib('pfRemoveAward','x','Убрать · '+card.name,value):''}</div>
      <small>${esc(card.progression)} · ${card.level} ур.${issue?' · '+esc(issue):''}</small>${esc(effect)}</div>`
  }).join('')
}
export function campaignPreview(h,id){
  const card=campaignCard(id),rule=campaignFeats[id]
  if(!card||!rule)return ''
  const req=card.fields.Требования
  let body=`<div class="info">${pfLink(id)} · ${esc(featNote(card))}
    ${req?'<small>Требования · '+esc(req)+'</small>':''}<small>${esc(card.fields.Получение)}</small></div>`
  const add=(value,label)=>button('pfRecordAward',label,'plus','small',value)
  if(hasCampaignPick(h,id))return body+'<small>Уже записано</small>'
  if(h.level<rule.level)return body+'<small>Нужен уровень '+rule.level+'</small>'
  if(rule.requires&&(!h.campaignFeats.includes(rule.requires)||campaignIssue(h,rule.requires)))return body+'<small>Сначала проверьте требования · '+pfLink(rule.requires)+'</small>'
  if(!rule.awakening)return body+add(id,'Записать черту')
  const targets=h.campaignFeats.filter(k=>campaignFeats[k]?.deviant&&campaignFeats[k].level<=rule.level&&!hasCampaignPick(h,id+':'+k))
  body+='<small>'+esc(card.fields['Повторный выбор'])+'</small>'
  if(!targets.length)return body+'<small>Добавьте подходящую девиантную способность без этого пробуждения.</small>'
  return body+targets.map(k=>'<div class="info">'+pfLink(k)+['1','2'].map(n=>{
    const label=awakeningLabel(n)
    return '<div>'+add(id+':'+k+':'+n,label)+' '+esc(campaignCard(k).fields[label])+'</div>'
  }).join('')+'</div>').join('')
}
export function campaignEditor(h,id=''){
  const groups=new Map()
  for(const [key,rule] of Object.entries(campaignFeats)){
    const card=campaignCard(key)
    if(!groups.has(card.progression))groups.set(card.progression,[])
    groups.get(card.progression).push(`<option value="${key}" ${key===id?'selected':''}>${rule.level} ур. · ${esc(card.name)}${hasCampaignPick(h,key)?' ✓':''}</option>`)
  }
  return `<summary>Особые и мифические черты · ${h.campaignFeats.length} <span>Добавить</span></summary>
    <p>Согласуйте награду с ведущим. Обычные ячейки черт сохраняются. Поддерживаемые заклинания появятся в «Магии». Сюжетные условия проверяйте по описанию.</p>
    <label class="field"><span class="select"><select id="pfAward" aria-label="Особая или мифическая черта">
      <option value="">Выберите черту по пути развития</option>
      ${[...groups].map(([group,options])=>`<optgroup label="${esc(group)}">${options.join('')}</optgroup>`).join('')}
    </select>${icon('chevron-down',15)}</span></label>
    <div id="pfAwardChoice" aria-live="polite">${campaignPreview(h,id)}</div>${recordedFeats(h,true)}`
}
function feats(h,d){
  const all=d.c.feats
  const skill=(key,title)=>{
    const {options,focusKey,focuses,extraLore,t,duplicate}=d.learned.slots[key]
    const focus=extraLore?textField(h,focusKey,'Новая область Знания','Укажите отдельную область'):
      focuses.length?select(focusKey,t.id===5214?'Новый навык':'Специализация',h[focusKey],focuses):''
    const note=[duplicate&&'Эта область уже изучена. Укажите другое Знание.',t.condition,playerNote(t.key,t.text)].filter(Boolean).join(' ')
    const items=options.map(name=>[name,talentOf(name).level+' ур. · '+name])
    return `<div class="pfFeatSelect">${select(key,title,h[key],items)}
      <div><input type="search" data-search="pfSkills" data-slot="${key}" aria-label="Поиск · ${title}" placeholder="Навык, черта или эффект">
      <div class="pfFeatResults" hidden></div></div></div>${focus}${feature(h[key],note,t.key)}`
  }
  return `<div class="between"><h2>Черты</h2>${level(h)}</div>
    <p>Учитываются обучение и уровень. При смене навыков недоступную черту заменяет первая подходящая.</p>
    ${ancestryChoice(h,d)}${d.b.lines.length?'<h3>От происхождения</h3>'+lines(d.b.lines):''}
    ${d.c.fixedFeat?feature(all[h.classFeat][0],playerNote(h.classFeat,all[h.classFeat][1]),h.classFeat):h.classFeat?classChoice(h,d,'classFeat','1-й уровень · Черта класса',d.initial.first):''}
    ${rogue(h)?skill('skillFeat','1-й уровень · Черта навыка'):''}
    ${h.level>=2?(h.picks.classFeat2?'':classChoice(h,d,'secondFeat','2-й уровень · Черта класса',d.initial.second,d.initial.blocked))+
      (!h.picks.classFeat2&&d.initial.blocked.length?`<details class="pfBlocked"><summary>Недоступные черты класса · ${d.initial.blocked.length}</summary>${d.initial.blocked.map(([k,reason])=>feature(abilities[k][0],reason,k)).join('')}</details>`:'')+
      skill('secondSkill','2-й уровень · Черта навыка')+
      (rogue(h)?button('step','Выбрать навык эксперта','award','small',4):''):'<p>На 2-м уровне откроются ещё одна черта класса и черта навыка.</p>'}
    <details class="pfAwards">${campaignEditor(h)}</details>${laterFeats(h,d)}`
}
const trainingGear=(h,d)=>tags([d.gold.toLocaleString('ru')+' зм осталось','Нагрузка '+d.bulk+' / '+d.bulkLimit,d.speed+' фт.','КБ '+d.ac])
const sneak=d=>d.sneakDice+'к'+d.sneakDie
const weapon=(h,d)=>d.w.name+' · '+damageFormula(h,d)
const damageFormula=(h,d)=>(1+h.striking)+'к'+d.w.die+(d.dmg?sign(d.dmg):'')+(h.battle.boost&&boostAllowed(h,d.c,d.w)?' + 1к6':'')+(h.sneak?' + '+sneak(d):'')+(d.combat.precision?' + '+d.combat.precision+'к'+d.combat.precisionDie:'')
function backpack(h,d,paper=false){
  const value=d.treasure?`<div class="pfInvest">${pfLink('money','Ценности')} · ${d.treasure.toLocaleString('ru')} зм${d.coins?`<small>Монет · ${d.coins.toLocaleString('ru')} · Нагрузка монет · ${d.coinBulk}</small>`:''}</div>`:''
  const rows=Object.entries(h.bag).map(([k,n])=>{
    const [price,bulk,per,category]=inventory[k]
    const coin=category==='coin'
    const load=bulk*n,units=Math.floor(load/10),light=load%10
    const weight=[units,light&&light+'Л'].filter(Boolean).join(' + ')||'—'
    const qty=per>1?n+' × '+per:n
    const item=pfGuide.book.get('pf/'+k)
    const name=item?.name||k,healing=item?.fields.Лечение,capacity=item?.fields.Вместимость
    const facts=equipmentFacts(item)
    const worn=h.worn.includes(k)
    const choice=benefits[k]?.choice,energy=choice?.[0]==='energy'
    const picker=choice&&!paper?select('itemChoices.'+k,energy?'Сопротивление · тип энергии':'Бонус предмета · навык',h.itemChoices[k]||'',
      [['','Уточните вариант'],...choice[2].map(v=>[v,energy?damageNames[v]:v])]):''
    const equip=wearable(k)?(paper?worn?' · Надето':'':button('pfWear',worn?'Снять':'Надеть','','small',k,`aria-pressed="${worn}" ${unavailable(!worn&&h.invested>=limitInvested(h))}`)):''
    const amount=coin&&!paper?`<input type="number" inputmode="numeric" min="1" max="${bagLimit(k)}" data-number data-key="bag.${esc(k)}" value="${n}" aria-label="Количество · ${esc(name)}">`:''
    return `<div class="pfBagLine"><div class="between"><div>${pfLink(k)} <small>× ${qty} · ${price?(price*n/100).toLocaleString('ru')+' зм':'без цены'}${coin?'':' · Нагрузка '+weight}</small>
      ${healing?`<small class="pfDose">${item.group==='Боеприпасы'?'Лечение при попадании':item.group==='Расходники'?'Лечение':'За дозу'} · ${esc(healing)}</small>`:''}
      ${facts?`<small>${esc(facts)}</small>`:''}
      ${capacity?`<small>Вместимость · ${esc(capacity)}</small>`:''}</div>
      ${paper?equip:`<div class="row">${equip}${ib('pfUnpack','minus','Убрать · '+name,k)}${amount}${ib('pfPack','plus','Добавить · '+name,k)}</div>`}</div>
      ${wearable(k)?`<small class="${worn?'pfActiveBonus':''}">${esc(itemBonuses(k,h.itemChoices[k])||'Особый эффект · по описанию')}</small>`:''}${picker}</div>`
  }).join('')
  const status=Object.keys(h.bag).some(wearable)||h.invested?`<div class="pfInvest">${pfLink('invest','Инвестирование')} · ${h.invested} / ${limitInvested(h)}
    ${paper?'':'<small>Снятие не возвращает дневной лимит. Одинаковые бонусы учитываются по наибольшему значению.</small>'}</div>`:''
  return value+status+rows+(paper?'':button('pfShop','Добавить из справочника','backpack','small'))
}
function gear(h,d){
  const options=map=>Object.entries(map).filter(([k,x])=>map===kit||d.protection[x.category]).map(([k,x])=>[k,x.name+' · '+(x.price/100).toLocaleString('ru')+' зм'])
  const rune=(key,label)=>select(key,label,h[key],[0,1,2,3,4].map(grade=>{
    const value=key==='striking'?['Нет · 1 кость','2 кости','3 кости','4 кости','5 костей'][grade]:grade?'+'+grade:'Нет'
    return [grade,value+(grade===4?' · Мифическая':'')]
  }),true)
  return `<h2>Снаряжение</h2><p>Стартовый бюджет ${d.learned.budget} зм. Авторасчёт учитывает оружие, доспех, щит и рюкзак. Руну в рюкзаке нужно выбрать вручную. Выбор меняет показатели без списания денег. Особые эффекты и уменьшение нагрузки внутри контейнеров применяйте вручную.</p>
    ${trainingGear(h,d)}
    ${grid(select('kit','Основная атака',h.kit,options(kit))+(d.natural?info('Врождённая защита',d.a.name+(!d.mediumTrained?' · нет обучения':'') ):select('armor','Доспех',h.armor,options(armor))))}
    ${tags([rankNames[d.attackRank]==='—'?'Нет владения':rankNames[d.attackRank],d.w.range&&'Дистанция '+d.w.range+' фт.',d.w.finesse&&'Фехтовальное',d.w.agile&&'Быстрое'])}
    ${grid(rune('potency','Мощь оружия · атака')+rune('striking','Разящая · урон')+rune('defense','Мощь доспеха · КБ')+rune('resilient','Стойкость · спасброски'))}
    ${select('shield','Щит',Number(h.shield),[[0,'Без щита'],[1,'Стальной щит · 2 зм']],true)}
    ${equipmentLinks(h,d)}${info('Удар '+sign(d.baseAttack),weapon(h,d))}${info(d.a.name,'Бонус +'+d.a.bonus+(d.a.cap<99?' · Предел ЛОВ +'+d.a.cap:'')+(d.penalty?' · Штраф проверок −'+d.penalty:''))}
    <h3>Рюкзак</h3>${backpack(h,d)}
    ${textField(h,'equipment','Остальные предметы и монеты','Ручная запись вне авторасчёта',true)}`
}
const personal=(h,d)=>`<h2>Личность героя</h2>${editHero(h)}${textField(h,'player','Игрок')}${faithPanel(h,d)}${textField(h,'appearance','Внешность','',true)}${textField(h,'past','История','',true)}<h3>Спутники</h3>${partnerMenu(h,d)}${textField(h,'notes','Заметки','',true)}`
export function editor(h,d,{step,pfAssist}){
  if(step===8)return sheet(h,d,false,pfAssist)
  const steps=order(d),i=steps.indexOf(step)
  const body=step===9?(['cleric','champion'].includes(h.profession)?faithPanel(h,d):'')+spellEditor(h,d):[folk,background,profession,boosts,training,feats,gear,personal][step](h,d)
  return `<div class="pfBuilder">${body}<div class="bottom between">
    ${step?button('step','Назад','chevron-left','plain',steps[i-1]):button('library','Мои герои','users-round','plain')}
    ${button('step',labels[steps[i+1]],'arrow-right','primary',steps[i+1])}</div></div>`
}
export function sheetNav(h,d,{pfAssist}={}){
  const targets=[['top','Обзор','user'],['attacks',pfAssist?'Ход':'Атаки','swords'],['resources','Здоровье','heart'],['skills','Навыки','award'],['features','Черты','stars'],['inventory','Снаряжение','backpack'],['notes','Заметки','feather']]
  targets.splice(3,0,['partners','Спутники','users-round'])
  if(d.magic)targets.splice(2,0,['magic','Магия','stars'])
  if(h.refs?.length)targets.push(['refs','Памятки','book-open'])
  const hp=d.hp-h.damage
  return `<div class="quickHp">
    ${ib('pfHP','minus','Потерять 1 ПЗ',-1,h.dead?'disabled':'')}
    ${button('jump',hp+'/'+d.hp+(h.temp?' +'+h.temp:''),'heart','plain','resources')}
    ${ib('pfHP','plus','Восстановить 1 ПЗ',1,h.dead||!h.damage?'disabled':'')}
    </div><div id="jumpLinks">${targets.map(([key,label,ico])=>button('jump',label,ico,'plain',key)).join('')}</div>`
}
const num=(h,k,name,max=99)=>`<label class="field"><span>${name}</span><input type="number" inputmode="numeric" min="${k==='manual'?0:1}" max="${max}" placeholder="Авто" data-pf-number="${k}" value="${h[k]||''}"></label>`
const unavailable=when=>when?'disabled':''
export function result(die,bonus,dc){
  const {grade,total,shift}=check(die,bonus,dc)
  return `<b class="degree${grade}">${degrees[grade]}</b> · ${die} ${sign(bonus)} = ${total} против ${dc}${shift?' · '+sign(shift)+' ступ.':''}`
}
function event(m){
  if(disciplineMoves[m.id])return disciplineEvent(m)
  if(m.id==='cast'){
    const s=spells[m.key]
    const variant=actionDamage[m.key]?.(m.rank||1)[(m.castCost??m.cost)-1]
    const save=variant===null||typeof variant==='number'?null:s.save
    const parts=[s.name+(m.melee?' · вблизи':''),m.cost?'◆'.repeat(m.cost):s.time,m.bond&&'Магическая связь']
    if(m.archetype)parts.push('Архетип · '+casterName(m.archetype))
    if(m.amp)parts.push('Пси-усиление')
    if(m.spirit>=0)parts.push('Ячейка явления')
    if(m.thralls||m.key==='db/NWDTNTpfPEc821pu')parts.push(graveEvent(m))
    if(m.rank)parts.push(m.rank+' ранг')
    if(m.flat)parts.push('Простая проверка '+m.flat+' против 6')
    if(m.spellBonus)parts.push('Бонус +'+m.spellBonus+' учтён')
    if(m.die)parts.push(m.target?result(m.die,m.bonus,m.target):'Исполнение '+(m.die+m.bonus))
    if(m.spellstrike)parts.push('Зачарованный удар · '+m.damage+' физ. урона')
    if(m.disrupted)parts.push('Заклинание сорвано')
    if(m.recharged)parts.push('Удар перезаряжен')
    if(m.font||m.aura>=0&&['heal','harm'].includes(m.key))parts.push('Божественный источник')
    if(isTouch(m.key))parts.push('<strong>'+6*(m.rank||1)+' ПЗ лечения</strong> или')
    if(m.key===spiritShield)parts.push('Щит поднят · союзникам в ауре +1 КБ · урон атакующему')
    if(m.amp&&m.key==='spell1565')parts.push('Дополнительно '+(m.rank||1)+' урона брызг при попадании или обычном промахе')
    if((m.key==='heal'||m.key==='harm')&&m.amount!=null)parts.push('<strong>'+(m.amount+(m.cost===2?8*(m.rank||1):0))+' ПЗ лечения</strong> или')
    if(m.amount!=null)parts.push('<strong>'+m.amount+(isHealing(m.key)?' ПЗ лечения':save||isTouch(m.key)?' урона до спасброска':' урона')+'</strong>')
    if(isTouch(m.key))parts.push('Стойкость')
    if(save&&!m.disrupted)parts.push(save)
    if((save&&s.basic||isTouch(m.key))&&m.amount!=null&&!m.disrupted)parts.push(`крит. успех 0, успех ${Math.floor(m.amount/2)}, провал ${m.amount}, крит. провал ${m.amount*2}`)
    if(s.composition&&!s.rank)parts.push(m.rounds+' раунд.')
    return '<li>'+parts.filter(Boolean).join(' · ')+'</li>'
  }
  if(m.id==='partner')return partnerEvent(m,result)
  if(m.id==='taunt')return '<li>Провокация · если действие врага задевает только союзников, враг застигнут врасплох и получает −1 к атаке и СЛ этого действия.</li>'
  if(tactics[m.id]){
    const label=moves[m.id].name
    const parts=[label,m.gate&&gates[m.gate][0],m.die&&result(m.die,m.bonus,m.target)]
    if(m.damage)parts.push('<strong>'+m.damage+' урона</strong>')
    if(m.junction)parts.push(gates[m.gate][3])
    if(m.amount)parts.push('<strong>'+m.amount+' урона</strong> · базовый Рефлекс 0 / '+Math.floor(m.amount/2)+' / '+m.amount+' / '+2*m.amount)
    if(m.cooldown)parts.push('Пауза '+m.cooldown+' раунд.')
    if(m.backlash)parts.push('Получено '+m.backlash+' урона огнём')
    if((m.id==='exploit'||m.id==='swiftExploit')&&!check(m.die,m.bonus,m.target).grade)parts.push('Застигнут врасплох · КБ −2')
    return '<li>'+parts.filter(Boolean).join(' · ')+'</li>'
  }
  if(m.id==='nimble')return '<li>'+pfLink(combatFeats.nimble)+' · КБ '+m.ac+' только против этой атаки</li>'
  if(m.id==='shieldStride')return '<li>'+pfLink(combatFeats.shieldStride)+' · до '+m.distance+' фт. по земле без провокации</li>'
  if(m.id==='reactiveShield')return '<li>'+pfLink(combatFeats.reactiveShield)+' · щит поднят против удара в ближнем бою</li>'
  if(moves[m.id].curse){
    const type=moves[m.id].curse
    const effect=type==='oracular-warning'?' · союзникам +'+Math.max(2,m.previous+1)+' к инициативе':
      type==='nudge-the-scales'?' · '+m.amount+' ПЗ лечения':type==='foretell-harm'?' · '+m.amount+' урона в начале хода цели':
      type==='whispers-of-weakness'?' · примените +2 к следующей атаке по цели':''
    return '<li>'+pfLink(m.id)+effect+'</li>'
  }
  if(m.id==='devise'||m.id==='lead')return '<li>'+moves[m.id].name+' · '+(m.skill?'Навык':'к20 → '+m.die)+'</li>'
  if(m.second)return `<li>${moves[m.id].name} · <strong>${m.damage+m.second.damage} урона</strong>${[m,m.second].map(x=>'<br>'+result(x.die,x.bonus,x.target)+' · '+x.damage).join('')}</li>`
  const roll=m.die?' · '+result(m.die,m.bonus,m.target)+(m.keen?' → критический успех':''):m.granted?' · +'+m.granted+' временных ПЗ':''
  const effect=m.id==='intimidating'&&m.damage?' · Испуг '+(check(m.die,m.bonus,m.target).grade===3?2:1):''
  return `<li>${moves[m.id].name}${roll}${m.damage?' · <strong>'+m.damage+' урона</strong>':''}${effect}${m.weakness?' · из них '+m.weakness+' за уязвимость':''}</li>`
}
function classPanel(h,d){
  const b=h.battle,c=d.combat
  const toggle=(id,text,on)=>button('pfMode',text,'','small',id,`aria-pressed="${!!on}"`)
  const rest=button('pfBreak','Перерыв · 10 мин','','plain small','',unavailable(h.log.length||b.rage||h.dead||h.dying))
  const special=disciplinePanel(h,d,toggle,rest)
  if(special)return special
  let title='',line='',controls=''
  switch(h.profession){
    case 'kineticist':{
      const a=blastInfo(h,d,false),two=blastInfo(h,d,true)
      const damage=t=>t.dice+'к'+t.die+(t.add?sign(t.add):'')
      title=pfLink('db/6lbr0Jnv0zMB5uGb',a.name+' '+sign(a.bonus))
      line=(b.melee?'Вблизи':a.range+' фт.')+' · '+a.type+' · ◆ '+damage(a)+' · ◆◆ '+damage(two)+(two.effect?' · '+two.effect:'')
      controls=toggle('melee',b.melee?'Ближняя атака':'Дальняя атака',b.melee)+
        (b.gate?toggle('second','К стихии «'+gates[b.second?d.c.primary:b.gate][0]+'»',b.second):'')+
        (b.aura?button('pfMode','Снять ауру','','plain small','aura'):pfLink('db/g8QrV39TmZfkbXgE','Аура неактивна'))+
        grid(gatePicker(h,d.c)+select('tactic.attenuator','Аттенюатор',b.attenuator,[0,1,2],true))+
        b.impulses.map(k=>pfLink(k)).join('')
      break
    }
    case 'inventor':{
      title=pfLink('db/3D9kGfwg4LUZBR9A','Перегрузка')
      line='Ремесло '+sign(d.checks.find(t=>t.key==='Ремесло').bonus)+' · СЛ '+levelDC[h.level]+(b.lock?' · пауза '+b.lock+' раунд.':
        b.drive?' · урон '+sign(driveBonus(h,d.mods[3]))+' на '+b.drive+' раунд.':'')
      controls=pfLink('db/naKVqd8POxcnGclz','Взорвать')+`<small>${Math.max(2,h.level)}к6 · ${h.level>=15?'5/10/15':h.level>=7?'5/10':'5'} фт. · Рефлекс СЛ ${d.dc} · ${b.unstable?'нужна перенастройка':'нестабильность СЛ '+unstableDC(h.level)}</small>`
      if(boostAllowed(h,d.c,d.w))controls+=toggle('boost','Усиление удара +1к6',b.boost)
      if(b.drive||b.lock||b.unstable)controls+=rest
      break
    }
    case 'thaumaturge':{
      title=pfLink('db/fodJ3zuwQsYnBbtk','Уязвимость')
      line='СЛ '+(b.enemy===-1?13:levelDC[b.enemy])+(b.exposed?' · '+(b.other?'другая цель':(b.weakness&&b.exposed>1?'слабость':'личная антипатия')+' +'+exposed(h)):'')
      controls=grid(select('tactic.enemy','Уровень цели',b.enemy,Array.from({length:27},(_,i)=>i-1),true)+
        (b.exposed>=2?select('tactic.weakness','Слабость',b.weakness,Array.from({length:100},(_,i)=>[i,i||'Личная']),true):''))+
        (b.exposed?toggle('other','Другая цель',b.other):'')+toggle('empower','Сила орудия +'+2*(1+h.striking),b.empower)+
        '<small>Включите бонус, если в руках только орудия, эзотерика и не более одного одноручного оружия.</small>'
      break
    }
    case 'guardian':
      title=pfLink('db/vhO1f7oTD2s3Ncg9','Перехват')
      line='10 фт. · от спровоцированного врага 15 фт. · сопротивление физ. урону '+resist(h,d.a)
      controls=pfLink('db/4DYFJ4TUsNkgFBDb','Провокация')+'<small>30 фт. · '+(h.log.some(x=>x.id==='taunt')?'активна до начала хода':'одна цель')+'</small>'
      if(h.level>=7)controls+=toggle('spent','Реакция защитника '+Number(!b.spent)+'/1',!b.spent)
      if(h.level>=3)controls+=pfLink('db/U9t3cmF4eXFiF7oI','Неумирающий '+Number(!b.saved)+'/1')
      break
    case 'barbarian':
      title=pfLink('db/Ah5g9pDwWF9b9VW9','Ярость')
      line=b.rage?'Ещё '+b.rage+' раунд. · урон +'+c.extra:b.fatigued?'Усталость · нужен отдых':b.lock?'Без временных ПЗ ещё '+b.lock+' раунд.':'До +'+(h.level+d.mods[2])+' временных ПЗ'
      if(d.c.primary==='Animal Instinct')controls=select('animal','Атака зверя',b.animal,animalAttacks.map(([name,die],i)=>[i,name+' · 1к'+(die+(h.level>=7?2:0))]),true)
      if(!b.rage&&canChooseInstinct(d.c.primary))controls=toggle('instinct',b.instinct?'Ярость инстинкта':'Обычная ярость',b.instinct)
      if(!b.rage&&(b.lock||b.fatigued))controls+=rest
      if(b.rage&&b.instinct&&d.c.primary==='Decay Instinct')line+=' · урон себе в конце хода'
      if(b.instinct&&d.c.primary==='Giant Instinct')line+=' · нужно увеличенное оружие'
      break
    case 'monk':
      title=pfLink('db/nbfNETdpee8CVM17','Шквал ударов')
      line=c.usedFlourish?'Приём уже использован':c.actions.includes('flurry')?'Два Удара за одно действие':'Выберите безоружную атаку или монашеское оружие с чертой'
      if(h.kit!=='fist')controls=button('pfFist','Сражаться кулаками','','small')
      break
    case 'ranger':
      title=pfLink('hunt')
      line=!b.prey?'Выберите цель действием ниже':b.other?'Сейчас другая цель':d.c.primary==='Precision'?'Точный урон · '+(c.precision?c.precision+'к8':'уже нанесён'):d.c.primary==='Flurry'?'Штраф −'+c.penalty+' / −'+2*c.penalty:d.c.primary==='Outwit'?'Бонус КБ против добычи учтён':'Добыча отмечена'
      if(b.prey)controls=toggle('other',b.other?'Вернуться к добыче':'Атаковать другую цель',!b.other)
      break
    case 'swashbuckler':
      title=pfLink('db/LzYi0OuOoypNb6jd','Кураж')
      line=(b.panache===1?'До конца хода':b.panache?'Активен':'Нет')+(c.finished?' · атаки завершены':c.finisher?' · финишер '+c.finisher+'к6':' · нужен быстрый или фехтовальный Удар')
      controls=toggle('panache',b.panache?'Снять кураж':'Получен по стилю',b.panache)
      break
    case 'investigator':{
      const {plan}=c
      title=pfLink('db/m0f2B7G9eaaTmhFL','Стратагема')
      line=!plan?'Один раз за раунд':h.log.some(x=>x.strategic)?'Бросок использован':plan.other?'Другая цель':'к20 → '+plan.die+(c.strategy?.intelligence?' · ИНТ · +'+c.precision+'к6':' · обычная характеристика')
      if(plan&&!h.log.some(x=>x.strategic)){
        controls=toggle('other',plan.other?'К цели плана':'Другая цель',!plan.other)
        if(!plan.other){
          if(plan.skill)line='Удар по цели недоступен · '+(plan.checked?'бонус использован':'+'+(plan.clue?2:1)+' к следующей проверке Внимания или навыка ИНТ, МДР, ХАР по цели')
          if(!plan.checked){
            controls+=toggle('skill',plan.skill?'Вернуться к Удару':'Стратагема навыка',plan.skill)
            controls+=plan.skill?toggle('clue','Проверка по делу',plan.clue):toggle('physical','Заменить на ИНТ',c.strategy?.intelligence)
          }
        }
      }
      break
    }
    case 'oracle':
      title=pfLink('db/ibX2EhKkyUtbOHLj','Проклятие')
      line=b.curse+' / '+curseLimit(h)+(b.trance?' · скорость +'+5*b.curse+' фт. ещё '+b.trance+' раунд.':'')
      controls=c.actions.filter(k=>moves[k].curse).map(k=>pfLink(k)).join('')
      if(b.curse)controls+=button('pfRefocus','Перерыв · 10 мин','','plain small','',unavailable(h.log.length||h.dead||h.dying))
      break
    case 'psychic':
      title=pfLink('db/HwUps0waR29bwlTI','Психика')
      line=b.psyche?'Раскрыта · ещё '+b.psyche+' раунд. · урон +2 за ранг':
        b.strain?'Одурманен 1 · ещё '+b.strain+' раунд. · проверка СЛ 6':
        c.actions.includes('unleash')?'Можно раскрыть сейчас':'Сотворите заклинание и раскройте в начале следующего хода'
      break
    case 'magus':
      title=pfLink('db/QDW9H8XLIjuW2fE4','Зачарованный удар')
      line=b.discharged?'Нужна перезарядка':d.w.range&&d.c.primary!=='Starlit Span'?'Нужна ближняя атака':'Готов · выберите заклинание'
      controls=button('jump','К заклинаниям','stars','small','magic')
      break
    case 'alchemist':{
      const {vials,prepared}=d.resources
      title=pfLink('db/yzNJgwzV9XqEhKc6','Быстрая алхимия')
      line='Склянки '+(vials-b.vials)+' / '+vials
      controls=`<div class="between"><span>Заготовки · ${prepared-b.prepared} / ${prepared}</span><div class="row">
        ${ib('pfPrep','minus','Потратить заготовку',1,unavailable(b.prepared>=prepared))}
        ${ib('pfPrep','plus','Вернуть заготовку',-1,unavailable(!b.prepared))}</div></div>${rest}`
      break
    }
  }
  return title?`<div class="pfClassPanel"><div>${title} <small>${esc(line)}</small></div>${controls?`<div class="row wrapRow">${controls}</div>`:''}</div>`:''
}
const sneakToggle=(h,d)=>d.sneakDie&&(d.w.finesse||d.w.agile||d.w.range)?button('pfSneak','Скрытая атака · '+sneak(d),'','small','',`aria-pressed="${h.sneak}"`):''
function sheetModes(h,assist){
  const paused=!assist&&(h.log.length||h.turn>1||!h.reaction)
  return `<div class="pfModes" role="group" aria-label="Режим листа">
    ${button('pfAssist','Лист','file-text','small','off',`aria-pressed="${!assist}"`)}
    ${button('pfAssist','Помощник в бою','swords','small','on',`aria-pressed="${assist}"`)}
    ${paused?`<small>Ход ${h.turn} сохранён · боевые эффекты на паузе</small>`:''}</div>`
}
export function rollDialog(value,{total,formula,rolled,note},adjustment){
  return `<div class="pfFreeResult">
    <strong id="pfRollTotal" aria-live="polite">${total+adjustment}</strong>
    <div>${formula?'<b>'+esc(formula)+'</b>':''}<p>${esc(rolled.join(' · '))}</p>${note?'<p>'+esc(note)+'</p>':''}</div>
    </div><label class="field pfAdjustment"><span>Поправка к итогу</span>
      <input id="pfAdjustment" type="number" min="-999" max="999" value="${adjustment||''}" placeholder="±0"></label>
    ${button('pfFree','Бросить ещё','dices','primary wide',value)}`
}
function counterControls(h,d){
  return sheetCounters(h,d).map(({field,label,value,max})=>`<div class="pfCounter">
    <span>${label}</span>${ib('pfAdjust','minus','Уменьшить · '+label,field+':-1',unavailable(!value))}
    <b>${value}${field==='thralls'?'':'/'+max}</b>${ib('pfAdjust','plus','Увеличить · '+label,field+':1',unavailable(value===max))}</div>`).join('')
}
function freeAttacks(h,d){
  const initiative=d.checks.findIndex(t=>t.key==='Инициатива · Внимание')
  const index=Math.max(0,initiative)
  return `<section data-part="attacks" class="pfFreeAttacks">
    <div class="between"><h3>Атаки</h3>${button('pfCheck','Инициатива '+sign(d.checks[index].bonus),'dices','small plain',index)}</div>
    <div class="between pfWeapon">${pfLink(d.w.ref,d.w.name)}${pfLink('map','Штраф −'+d.combat.penalty)}</div>
    <div class="pfAttackOrder">${['1-я','2-я','3-я и далее'].map((label,i)=>button('pfFree',label+' '+sign(d.baseAttack-i*d.combat.penalty),'',i?'small':'primary small','attack:'+i)).join('')}</div>
    <div class="pfDamageRolls">${button('pfFree','Урон · '+damageFormula(h,d),'dices','small','damage:normal')}${button('pfFree','Крит. урон','','small','damage:crit')}</div>
    ${sneakToggle(h,d)}
    ${d.magic?'':counterControls(h,d)}
    </section>`
}
function turn(h,d){
  const left=d.left,down=h.damage===d.hp
  const action=id=>{
    const {name,cost,reaction}=moves[id]
    const shield=id==='raise',strike=id==='strike'
    const text=shield?(d.raised?'Щит поднят':'Поднять щит +2'):name+(strike?' '+sign(d.attack):reaction&&!moves[id].defense?' '+sign(d.baseAttack):'')
    return button('pfAct',(reaction?'↶':cost?'◆'.repeat(cost):'◇')+' '+text,'',strike?'primary':'',id,unavailable(!canAct(h,d,id)))
  }
  return `<section data-part="attacks"><div class="between"><h3>Ход ${h.turn}</h3>
    <div class="pfPips" aria-label="Осталось действий — ${left}">${'◆'.repeat(left)}<span>${'◇'.repeat(3-left)}</span></div>
    ${button('pfReaction','Реакция '+Number(h.reaction)+'/1','','small','',`aria-pressed="${h.reaction}" ${unavailable(down)}`)}</div>
    <div class="pfNumbers">${num(h,'manual','Ваш к20',20)}${num(h,'target','КБ цели')}${num(h,'dc','СЛ проверки')}</div>
    <div class="between pfWeapon"><strong>${weapon(h,d)}</strong>${pfLink('map','Штраф '+(d.map?'−'+d.map:'0'))}</div>
    ${sneakToggle(h,d)}
    ${classPanel(h,d)}
    <div class="pfMoves">${['strike',...(h.shield?['raise']:[]),'move','other',...d.combat.actions,...d.classFeats.filter(k=>moves[k]?.feat),'combat'].map(action).join('')}</div>
    <ol class="pfLog" aria-live="polite">${h.log.map(event).join('')}</ol>
    <div class="between">${button('pfUndo','Отменить','','plain','',unavailable(!h.log.length))}${button('pfNext','Следующий ход','arrow-right','small picked')}</div></section>`
}
const condition=(h,d)=>h.dead?'Погиб':h.dying?'При смерти '+h.dying+' / '+limit(h):h.damage===d.hp?'Без сознания':''
function damageField(d){
  const kinds=new Set([...Object.keys(d.passive.resistances),...Object.keys(d.passive.weak)])
  if(!kinds.size)return ''
  kinds.delete('all-damage')
  const baseline=damageAdjustment(d,'')
  const label=(title,v)=>title+(v?' '+sign(v):'')
  const rows=[['',label('Прочий урон',baseline)],...[...kinds].map(k=>[k,label(damageNames[k],damageAdjustment(d,k))])]
  return `<label class="field pfDamageChoice"><span>Тип урона · один источник</span><select id="pfDamageType">${rows.map(([key,text])=>`<option value="${key}">${esc(text)}</option>`).join('')}</select></label>`
}
function health(h,d,assist){
  const canBlock=assist&&d.canBlock&&d.raised&&(h.reaction||guardReaction(h)||d.quickBlock)&&h.damage<d.hp
  return `<section data-part="resources">
    <div class="between"><h3>Здоровье · ${d.hp-h.damage}/${d.hp}</h3>${ib('pfState','pencil','Изменить здоровье и состояния')}</div>
    <div class="pfGauge"><i style="width:${100*(1-h.damage/d.hp)}%"></i></div>
    ${tags([condition(h,d),h.wounded&&'Ранение '+h.wounded,h.fear&&'Испуг '+h.fear,h.temp&&'Временные ПЗ '+h.temp])}
    ${h.dead?'':`${damageField(d)}<div class="pfHealth"><input id="hpAmount" type="number" inputmode="numeric" min="1" max="9999" aria-label="Количество ПЗ" placeholder="ПЗ">
      ${button('pfDamage','Урон','','danger') }${button('pfHeal','Лечение','','','',unavailable(!h.damage))}</div>
      <div class="row wrapRow pfFlags"><label><input id="pfCritical" type="checkbox"> Критический</label>
        ${assist&&d.quickBlock&&h.shield?'<small class="pfActiveBonus">Блок · есть отдельная реакция</small>':''}
        ${canBlock?'<label><input type="checkbox" id="pfBlock"> Блок щитом</label>':''}
        ${assist&&d.ward&&h.reaction&&h.damage<d.hp?'<label><input type="checkbox" id="pfWard"> Блок магией</label>':''}</div>
      ${assist&&h.profession==='guardian'?button('pfIntercept','Перехватить физический урон','','wide small','',unavailable(h.damage>=d.hp||!h.reaction&&!guardReaction(h))):''}
      ${h.dying?button('pfRecovery','Восстановление · СЛ '+recoveryDC(h),'dices','wide picked'):''}`}
    ${h.dying&&h.heroPoints&&!h.dead?button('pfHeroRecovery','Героическое восстановление · все очки','','wide small'):''}
    <div class="row wrapRow">${!d.magic?button('pfDay','Новый день','','plain small'):''}${assist?button('pfEnd','Завершить бой','','plain small'):''}</div>
    <div id="hpResult" role="status"></div>
    ${h.dying?pfLink("dying","Правила восстановления"):""}${h.shield?info('Стальной щит',h.shieldHP+'/20 ПЗ · '+(!h.shieldHP?'уничтожен':h.shieldHP<=10?'сломан':d.raised?'поднят · КБ +2':'твёрдость 5')):''}
    ${d.passive.poisonSave?info('Спасброски против яда'+(d.passive.poisonSave===2?' и болезней':''),'+'+d.passive.poisonSave+' статуса · вручную'):''}
    ${info('Очки героя',h.heroPoints+'/3 · Опыт '+h.xp)}
    ${button('pfState','Состояния и опыт','','small wide')}</section>`
}
export function stateForm(h,d){
  const field=(k,label,v,max)=>`<label class="field"><span>${label}</span><input type="number" inputmode="numeric" name="${k}" min="0" max="${max}" value="${v}" required></label>`
  return `<form id="pfState">${grid(field('hp','Текущие ПЗ',d.hp-h.damage,d.hp)+field('temp','Временные ПЗ',h.temp,9999)+
    field('wounded','Ранение',h.wounded,9)+field('dying','При смерти',h.dead?limit(h):h.dying,limit(h))+
    field('fear','Испуг',h.fear,9)+field('heroPoints','Очки героя',h.heroPoints,3)+field('xp','Опыт',h.xp,99999)+
    (h.shield?field('shieldHP','ПЗ щита',h.shieldHP,20):''))}
    <p>Ручная правка. Положительные ПЗ снимут состояние «При смерти». При 0 ПЗ и значении ${limit(h)} герой погибает.</p>
    <button class="primary wide">Сохранить</button></form>`
}
function checks(h,d,paper,assist){
  return `<section data-part="skills"><div class="between"><h3>Проверки</h3>${paper?'':ib('step','pencil','Выбрать навыки',4)}</div>
    ${stats(d)}${!assist?'':`<p class="muted">Нажмите для броска · СЛ <span id="pfDC">${h.dc}</span></p>`}
    <div class="pfChecks">${d.checks.map(({key,rank,bonus,attr,assurance,ref},i)=>
      `<div class="pfCheckLine"><button class="plain" data-action="pfCheck" data-value="${i}"><span>${esc(skillLabel(key))} ${attr!==undefined?'<small>'+short[attr]+'</small>':''}</span><small>${rankNames[rank]}</small><b>${sign(bonus)}</b></button>${paper?'':ib('read','book-open','Правила · '+skillLabel(key),'pf/'+(ref||(i===0||key.startsWith('Инициатива')?'perception':i<4?'save':'skill/'+key.split(' · ')[0])))}</div>${assurance?paper?info("Уверенность",assurance):button("pfAssurance","Уверенность · "+assurance,"","small pfAssurance",i):""}`).join('')}</div></section>`
}
export function sheet(hero,d,paper=false,assist=false){
  const h=assist?hero:sheetHero(hero)
  const profileNote=ref=>{
    const card=pfGuide.book.get('pf/'+ref)
    if(!card?.playerNote||paper&&h.refs?.includes(card.key))return ''
    return feature(card.name,card.brief,ref)
  }
  const edit=(title,n)=>`<div class="between"><h3>${title}</h3>${paper?'':ib('step','pencil','Изменить · '+title,n)}</div>`
  const profile=`<div class="sheetTop" data-part="top"><div class="profile"><div class="portrait">${portrait(h)}</div><div>
    <button class="plain hero-name" data-action="edit"><span>${esc(nameOf(h))}</span>${icon('pencil',15)}</button>
    <p>${pfLink(d.r.ref)} · ${pfLink(d.c.ref)}${d.c.path?' · '+d.c.path:''} · ${h.level} ур.</p><small>${pfLink(h.heritage)} · Происхождение — ${pfLink(originKey(h.background))}</small></div></div>
    ${combat(h,d)}<div class="passive${d.magic?' pfCasterStats':''}"><div class="between"><span>СЛ класса</span><b>${d.classDC}</b></div>
    ${d.magic&&(d.c.magic||h.profession==='champion')?`<div class="between"><span>СЛ заклинаний · ${short[d.c.spellAttribute]}</span><b>${d.magic.dc}</b></div>`:''}
    ${Object.entries(d.magic?.sources||{}).map(([job,stats])=>`<div class="between"><span>СЛ · ${casterName(job)} · ${short[h.magic.archetypes[job].attribute]}</span><b>${stats.dc}</b></div>`).join('')}
    <div class="between"><span>Очки героя</span><b>${h.heroPoints}/3</b></div><div class="between"><span>Опыт</span><b>${h.xp}</b></div></div></div>`
  const inventory=`<section data-part="inventory">${edit('Снаряжение',6)}
    ${equipmentLinks(h,d)}${info('Удар '+sign(d.baseAttack),weapon(h,d))}${h.shield?info('ПЗ щита',h.shieldHP+'/20'):''}
    ${trainingGear(h,d)}${backpack(h,d,paper)}${h.equipment?info('Прочее',h.equipment):''}</section>`
  const notes=`<section data-part="notes">${edit('Личность',7)}
    ${lines([['Игрок',h.player],['Размер',h.size],['Движение',moveLabels(d).filter(Boolean).join(' · ')],['Чувства',[d.vision,...senseLabels(d.passive.senses)].join(' · ')],['Сопротивления и слабости',defenseNotes(d.passive)],['Языки',[d.languages,h.languages].filter(Boolean).join(', ')],['Внешность',h.appearance],['История',h.past]].filter(([,v])=>v))}
    ${paper?info('Заметки',h.notes):textField(h,'notes','Заметки','',true)}</section>`
  const features=pinnedRules(h,pfGuide,paper)+`<section data-part="features">${edit('Черты и умения',5)}${profileNote(d.r.ref)}${innateFeatures(d.r,h.magiphage)}${profileNote(d.c.ref)}${runeSheet(hero,paper)}${lines(d.features,h,d)}${recordedFeats(h)}</section>`
  const magic=magicSheet(h,d,paper,{
    assist,last:assist&&h.log.at(-1)?.id==='cast'?event(h.log.at(-1)):'',
    counters:d.magic&&!assist&&!paper?counterControls(h,d):''
  })
  if(paper)return `<div class="sheet pfPaper"><h3>Pathfinder 2e · Remaster</h3>${profile}${info('Состояния',[condition(h,d),'Ранение '+h.wounded,'Испуг '+h.fear,'Временные ПЗ '+h.temp].filter(Boolean).join(' · '))}${inventory}${magic}${partnerSheets(h,d,true)}${checks(h,d,true)}${features}${notes}</div>`
  return `<div class="sheet pfSheet">${sheetModes(hero,assist)}${profile}<div class="sheetColumns">${checks(h,d,false,assist)}
    <div class="sheetColumn"><div class="sheetDuo">${assist?turn(h,d):freeAttacks(h,d)}${health(h,d,assist)}</div>${partnerSheets(h,d,false,result,assist,hero)}${magic}<div class="sheetDuo">${features}<div class="sheetColumn">${inventory}${notes}</div></div></div></div></div>`
}
export const notice=[orc,ogl].map(body=>{
  const [title,...paragraphs]=body.split('\n\n')
  return `<details><summary>Pathfinder · ${esc(title.slice(2))} ${icon('chevron-down')}</summary>${paragraphs.map(p=>`<p>${esc(p)}</p>`).join('')}</details>`
}).join('')
export const systems=()=>`<div class="pfSystems">
  <button data-action="createDnd">${icon('swords',26)}<span><b>D&amp;D 5e24</b><small>Уровни 1–20 · 14 классов · Long Story Short</small></span>${icon('chevron-right')}</button>
  <button data-action="createPF">${icon('stars',26)}<span><b>Pathfinder 2e · Remaster</b><small>Уровни 1–20 · ${folkOrder.length} народов · ${Object.keys(classes).length} классов</small></span>${icon('chevron-right')}</button>
  <button data-action="createWow">${icon('sparkles',26)}<span><b>World of Warcraft</b><small>D&amp;D 5e24 · Азерот · 9 классов и 16 видов</small></span>${icon('chevron-right')}</button>
  </div><p>Система закрепляется за новым героем. Все герои доступны в общей библиотеке.</p>`
