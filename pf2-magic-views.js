import {spellDice} from './pf2.js'
import {psiReaction,psiCost,curseLimit,spellBonus,spellRank,isTouch,actionDamage} from './pf2-spellcasting.js'
import {rankEffects} from './pf2-magic-data.js'
import {rankNames} from './pf2-advance.js'
import {levelDC} from './pf2-tactics.js'
import {spells} from './pf2-play.js'
import {dailyDice,fixedGift,giftFor,giftLocked,giftName,giftNote,giftOption,giftRank,giftRule,giftTraditions,traditionLocked} from './pf2-innate.js'
import {otherCasting} from './pf2-tables.js'
import {short} from './pf2-data.js'
import {apparitionOnly,casterName,hasClassMagic,signatureKey,spellPool,fixedCantrip,lockedSpell} from './pf2-archetype-magic.js'
import {pfGuide} from './pf2-base.js'
import {canRefocus,canSpellstrike,canCast,castingTime,spellChoices,variableActions,schoolSlot} from './pf2-magic.js'
import {button,ib,link,esc,info,select} from './views.js'
import {sign} from './rules.js'

function details(k){
  const s=spells[k],f=pfGuide.book.get('pf/'+k)?.fields||{}
  return [s.range||f['Дальность'],s.area||f['Область'],s.attack&&'Атака',s.save&&s.save+(s.basic?' · баз.':''),s.duration||f['Длительность']].filter(Boolean).join(' · ')
}
function diceLabel(dice,add=0){
  if(typeof dice[0]==='number')return String(dice[0]+add)
  const sums=new Map()
  for(const formula of dice){
    const [count,sides,bonus=0]=formula.split(/[d+]/).map(Number)
    sums.set(sides,(sums.get(sides)||0)+count)
    add+=bonus
  }
  return [...sums].map(([sides,count])=>count+'к'+sides).join('+')+(add?sign(add):'')
}
function baseFormula(key,rank){
  const s=spells[key]
  if(key==='shield')return 'Твёрдость '+5*Math.ceil(rank/2)
  if(key==='heal'||key==='harm')return '◆ / ◆◆◆ '+rank+'к8 · ◆◆ лечение '+rank+'к8+'+rank*8
  if(key==='barrage')return Math.ceil(rank/2)+' × (1к4+1) за действие'
  if(actionDamage[key]){
    const variants=actionDamage[key](rank)
    return [...new Set(variants)].filter(Boolean).map(value=>{
      const costs=variants.flatMap((v,i)=>v===value?['◆'.repeat(i+1)]:[])
      return costs.join(' / ')+' '+diceLabel([value])+(typeof value==='number'?' без спасброска':'')
    }).join(' · ')
  }
  if(isTouch(key))return 'Лечение '+6*rank+' ПЗ · урон '+rank+'к6'
  if(key==='spell1565')return 'Дальняя атака '+(rank+1)+'к4 · вблизи '+(rank+1)+'к6'
  if(s?.dice&&s.interval&&s.heighten)return diceLabel(spellDice(null,{key,rank},{}))
  return ''
}
export function rankPreview(e,rank){
  const key=e.key.slice(3),base=e.rank||1
  if(!Number.isInteger(rank)||rank<base||rank>10)return ''
  const f=e.fields,changes=rankEffects[key]||[]
  const parts=[]
  if(e.type===13){
    const dc=levelDC[rank*2]
    const custom=k=>/СЛ |по условиям/.test(f[k])
    const primary=custom('Основная проверка')?'':' · СЛ '+(dc+5)
    const helpers=e.en==='Resurrect'?[2,2,4,4,8,16][rank-5]:f['Помощники']
    const secondary=f['Доп. проверки']
    const checks=secondary&&!custom('Доп. проверки')?' · СЛ '+dc:''
    parts.push(`<strong>Основная${primary}</strong>${esc(f['Основная проверка'])}
      <strong>${helpers===0?'Без помощников':'Помощники'+(helpers?' × '+helpers:' · по условиям обряда')+checks}</strong>${esc(secondary)}
      <small>${primary||checks?'Ориентир для '+rank*2+'-го уровня задачи. ':''}Итоговую СЛ определяет ведущий.</small>`)
  }else if(key==='dispel'){
    parts.push(`<strong>Максимальный ранг эффекта</strong>
      Критический успех · ${rank+3} · Успех · ${rank+1}<br>Провал · ${rank-1} · Критический провал · нет`)
  }else{
    const formula=baseFormula(key,rank)
    if(formula)parts.push('<strong>Без бонусов героя · '+esc(formula)+'</strong>')
  }
  // An interval can coexist with a fixed change (Zenith Star).
  for(const [n,text] of changes){
    if(n>=0)continue
    const step=-n,steps=Math.floor((rank-base)/step),next=base+(steps+1)*step
    const badge='Шаг +'+step+(steps?'<small>× '+steps+'</small>':'')
    parts.push(`<div class="pfRankChange${steps?' active':''}"><b>${badge}</b><span>${esc(text)}${next<=10?' <small>Следующее усиление · '+next+' ранг</small>':''}</span></div>`)
  }
  // Keep the selected effect above long lists of earlier ranks. Earlier
  // rules remain visible because a later rank can refer back to them.
  const earlier=changes.filter(([n])=>n>0&&n<=rank)
  const current=earlier.pop(),upcoming=changes.find(([n])=>n>rank)
  for(const row of [current,upcoming,...earlier.reverse()]){
    if(!row)continue
    const [n,text]=row
    const label=row===current?'Сейчас':row===upcoming?'Далее':'Ранее'
    const badge=row===current&&n<rank?'С '+n+'-го':n+' ранг'
    parts.push(`<div class="pfRankChange${row===current?' active':''}"><b>${badge}<small>${label}</small></b><span>${esc(text)}</span></div>`)
  }
  return parts.join('')
}
export function magicPanel(e,level,d,selected){
  const key=e.key.slice(3),base=e.rank||1,ritual=e.type===13
  const rows=d?.magic?.rows.filter(r=>r.key===key)||[]
  const ranks=[...new Set(rows.map(r=>r.rank))]
  const auto=!ritual&&(!e.rank||spells[key]?.owner)&&level?Math.ceil(level/2):base
  const rank=Number.isInteger(selected)&&selected>=base&&selected<=10?selected:Math.max(base,ranks[0]||auto)
  const tags=[]
  if(ritual){
    const primary=e.fields['Основная проверка']
    if(level)tags.push('Герой '+level+' ур. · обычно до '+Math.ceil(level/2)+' ранга')
    for(const c of d?.checks||[])if(primary.toLowerCase().includes(c.key.toLowerCase()))tags.push(c.key+' '+sign(c.bonus)+' · '+(c.rank?rankNames[c.rank]:'без обучения'))
  }else if(rows.length){
    tags.push('На листе · '+ranks.join(', ')+' ранг')
    for(const r of rows.filter(r=>r.innate)){
      const stat=spells[key].attack?'Атака '+sign(r.attack):spells[key].save?'СЛ '+r.dc:''
      if(stat)tags.push('Врождённое · '+stat)
    }
    for(const job of new Set(rows.filter(r=>!r.innate).map(r=>r.archetype))){
      const source=job?d.magic.sources[job]:d.magic
      const aura=!job&&d.magic.extra.battleFont&&['bless','spell1447'].includes(key)
      const stat=spells[key].attack?'Атака '+sign(source.attack):aura?'СЛ класса '+d.classDC:spells[key].save?'СЛ '+source.dc:''
      if(stat)tags.push((job?casterName(job)+' · ':'')+stat)
    }
  }
  const preview=rankPreview(e,rank)
  if(!preview&&rank===selected&&rank!==base)tags.push('По ссылке · '+rank+' ранг')
  const summary=tags.length?'<div class="skillSummary">'+esc([...new Set(tags.filter(Boolean))].join(' · '))+'</div>':''
  if(!preview)return summary
  return summary+`<div class="pfRankPanel">
    <div class="between"><b>${ritual?'Проверки ритуала':key==='dispel'?'Противодействие':'Усиление'}</b>
    ${base===10?'10 ранг':`<select aria-label="Просмотр ранга" id="pfRankPreview">${Array.from({length:11-base},(_,i)=>`<option value="${i+base}" ${rank===i+base?'selected':''}>${i+base} ранг</option>`).join('')}</select>`}</div>
    <div id="pfRankResult" aria-live="polite">${preview}</div>
    <small>Просмотр не меняет лист. Ниже указаны базовые параметры.</small></div>`
}
const name=k=>link('pf/'+k)
function rankSummary(m){
  if(!m.ranks.length||m.ranks.length<3&&!m.auras&&!m.job)return ''
  const slots=(label,ranks,spent)=>`<div class="pfRankCounts"><span>${label}</span>${[...new Set(ranks)].map(r=>{
    const used=spent.filter((k,i)=>k&&ranks[i]===r).length,total=ranks.filter(n=>n===r).length
    return `<span class="${used===total?'muted':''}" aria-label="${r} ранг, свободно ${total-used} из ${total}"><b>${r}</b> ${total-used}/${total}</span>`
  }).join('')}</div>`
  return slots(m.innate?'Применения':'По рангам',m.ranks,m.spent)+(m.spiritRanks?slots('Явления',m.spiritRanks,m.spiritSpent):'')+
    (m.auras?slots(['heal','harm'].includes(m.auras[0])?'Божественный источник':'Боевые ауры',m.auras.map(()=>m.ranks.at(-1)),m.auraSpent):'')
}
const summary=(h,d)=>`<div class="tags pfPool">
  ${hasClassMagic(h)?'<span>СЛ '+d.magic.dc+'</span><span>Атака '+sign(d.magic.currentAttack)+'</span>':''}
  ${h.magic.spent.length?'<span>Ячейки '+d.magic.left+'/'+h.magic.spent.length+'</span>':''}
  ${d.magic.focusMax?'<span>Фокус '+d.magic.focus+'/'+d.magic.focusMax+'</span>':''}
  ${h.magic.spiritRanks?'<span>Явления '+h.magic.spiritSpent.filter(k=>!k).length+'/'+h.magic.spiritRanks.length+'</span>':''}
  ${h.profession==='necromancer'?'<span>Трэллы '+h.battle.thralls+'</span>':''}
  ${d.magic.font!==null?`<span>Источник ${d.magic.font}/${d.magic.fontMax}</span>`:''}
  ${h.profession==='oracle'?`<span>Проклятие ${h.battle.curse}/${curseLimit(h)}</span>`:''}
  ${h.battle.psyche?`<span>Психика · ${h.battle.psyche} раунд.</span>`:h.battle.strain?`<span>Одурманен 1 · ${h.battle.strain} раунд.</span>`:''}
  ${d.magic.anthem?`<span>Гимн +1 · ${d.magic.anthem} раунд.</span>`:''}</div>`

function spellOptions(h,d){
  const m=h.magic,{extra,choices}=d.magic
  const {options,labels,lesson,psi,granted}=extra
  const locked=h.log.length||m.focusUsed
  const list=(key,label,value,items,numeric=false)=>locked?info(label,items.find(([k])=>k===value)?.[1]||''):select(key,label,value,items,numeric)
  const fixed=granted.map(({key,rank})=>`<span>${rank||'Заговор'} · ${link('pf/'+key,undefined,rank||spellRank(h))}</span>`)
  return `${options.length?list('special',h.profession==='champion'?'Заклинание преданности':'Начальный сглаз',m.special,options.map(k=>[k,spells[k].name])):''}
    ${labels.length>1?list('variant',lesson?'Первый урок':m.school?'Ветвь школы':'Вариант наследия',m.variant,labels.map((v,i)=>[i,v]),true):''}
    ${locked&&(options.length||labels.length>1)?'<p class="muted">Заменить выбор можно при пустом журнале и полном запасе фокуса.</p>':''}
    ${psi.length?'<h3>Пси-заговоры</h3><div class="row wrapRow pfLinks">'+psi.map(name).join('')+'</div>':''}
    ${fixed.length?'<h3>От специализации</h3><div class="row wrapRow pfLinks">'+fixed.join('')+'</div>':''}
    ${extra.studious.length?'<h3>Заклинания учения</h3><div class="row wrapRow pfLinks">'+extra.studious.map(name).join('')+'</div><p class="muted">Уже в книге. Можно подготовить в ячейках подходящего ранга.</p>':''}
    ${Object.keys(choices).length?`<h3>Коронные заклинания</h3>
      <p class="muted">По одному на ранг. Ранг ячейки можно менять прямо на листе.</p>
      <div class="pfSpellGrid">${Object.entries(choices).map(([rank,keys])=>select('signature.'+rank,rank+' ранг',m.signature[rank]||'',[['','Выберите'],...keys.map(k=>[k,spells[k].name])])).join('')}</div>`:''}`
}
function previewRank(h,field,i,key,m=h.magic){
  if(field==='prepared')return m.ranks[i]
  if(field==='auras')return m.ranks.at(-1)
  if(field==='book')return (m.bookCaster||!m.job&&['wizard','magus','necromancer'].includes(h.profession))?spells[key].rank:m.bookRanks[i]
  return spellRank(h)
}
function spellGrid(h,d,m,field,label){
  if(!m[field].length)return ''
  const target=m.job?m.job+':'+field:field
  return `<h3>${label} · ${m[field].length}</h3>
    <div class="pfSpellGrid">${m[field].map((k,i)=>{
      const spent=field==='auras'?m.auraSpent[i]:field==='prepared'&&m.spent[i]
      const locked=lockedSpell(h.magic,m,field,i)
      const fixed=fixedCantrip(m,field,i)
      const spell=spells[spent||k],lesson=!m.job&&field==='book'&&k===d.magic.extra.lesson
      const school=schoolSlot(m,field,i),rank=previewRank(h,field,i,spent||k,m)
      const restricted=m.job&&field==='prepared'&&apparitionOnly(m,i)
      return `<div class="pfSpellChoice">
        <button data-action="pfPickSpell" data-value="${target}.${i}" ${spent||locked||fixed||lesson?'disabled':''}>
          <small>${restricted?'<b>Явление</b> · ':school?'<b>Школа</b> · ':''}${field==='book'||field==='prepared'||field==='auras'?rank+' ранг':i+1} · ${spent?'Потрачено':locked?'Уже применено':fixed?'От черты':lesson?'Первый урок':castingTime(spell)}</small><b>${esc(spell.name)}</b>
        </button>${ib('read','book-open','Описание · '+spell.name,'pf/'+(spent||k),'data-magic-rank="'+rank+'"')}</div>`
    }).join('')}</div>`
}
function archetypeHeader(h,m,d,free,paper=false){
  const stats=d.magic.sources[m.job]
  const attack='Атака '+sign(free?stats.attack:stats.currentAttack)
  const field=m.halcyon&&!paper&&Object.keys(h.picks).find(k=>h.picks[k]===m.id)+'_tradition'
  const tradition=field?select('study.'+field,'Традиция при сотворении',h.study[field],[['arcane','Арканная · Инт'],['primal','Природная · Мдр']]):'<span>'+m.tradition+' · '+short[m.attribute]+'</span>'
  return `<div class="pfSourceHead" data-part="magic-${m.job}"><div class="row wrapRow">${name(m.id)}${tradition}
    ${free?button('pfFree',attack,'dices','small','spellAttack:'+m.job):'<span>'+attack+'</span>'}<b>СЛ ${stats.dc}</b></div>
    ${rankSummary(m)}</div>`
}
function dedicationNotes(h){
  return Object.entries(h.picks).map(([slot,id])=>{
    const rule=otherCasting[id],source=h.study[slot+'_source']
    if(!rule?.emotions&&!source)return ''
    const emotion=h.study[slot+'_emotion']
    const spell=rule.emotions?.[emotion]?.[0]
    return '<p class="muted">'+(spell?'Катарсис · '+emotion+' · '+name(spell)+' только при эмоциональном подъёме. ':'')+
      (source?rule.name+' даёт дополнительный заговор · '+casterName(source)+'.':'')+'</p>'
  }).join('')
}
function sourceLinks(h){
  const jobs=Object.keys(h.magic.archetypes||{})
  const gifts=h.magic.gifts
  if(jobs.length+Number(hasClassMagic(h))+Number(!!gifts)<2)return ''
  return '<div class="row wrapRow pfSourceLinks">'+
    (gifts?button('jump','Врождённая магия','arrow-right','small','magic-gifts'):'')+
    (jobs.length?'<span>К магии архетипа</span>':'')+
    jobs.map(job=>button('jump',casterName(job),'arrow-right','small','magic-'+job)).join('')+'</div>'
}
function archetypeEditor(h,d,m){
  const grid=(field,label)=>spellGrid(h,d,m,field,label)
  const book={witch:'Знания фамильяра',necromancer:'Погребальная песнь',hedge:'Памятный предмет',pactbreaker:'Сборник договоров'}[m.job]||'Книга заклинаний'
  const note={
    captivator:'Выбирайте оккультные иллюзии или ментальные заклинания. У каждого своё число применений в день.',
    hedge:'В памятный предмет запишите заклинания младших рангов. При подготовке можно усилить их до ранга ячейки.',
    mantis:'Для подготовки доступны божественные заклинания и программа школы Красного Богомола.',
    prophet:m.known.length?'Третий заговор на выбор — «Фокусы» или «Чтение ауры».':'',
    archer:m.attackCantrip?'Выберите заговор с броском атаки.':'Заговоры уже даёт прежняя традиция.',
    gunner:'Первый заговор требует броска атаки. Традицию и характеристику можно изменить в чертах.',
    cathartic:m.focusSpell?'Только при эмоциональном подъёме · '+name(m.focusSpell)+'. Расходует общий фокус.':'',
    attendant:'Традиция заговора и навык Магаамбии выбираются независимо в чертах.',
    halcyon:(m.cascade?'Доступны все четыре списка. ':'Доступны арканный и природный списки. ')+
      (m.ranks.length?'Эти заклинания нельзя сделать коронными.':'Для заклинания 1-го ранга нужна арканная или природная ячейка класса.'),
    gelid:'Два заговора даёт осколок. В репертуар можно добавить арканные заклинания холода, в том числе усиленные.'
  }[m.job]
  const grants=m.job==='sorcerer'?m.additional.filter(k=>spells[k].rank<=(m.ranks.at(-1)||0)):[]
  const options=m.book.map((k,i)=>[signatureKey(m,i),m.bookRanks[i]+' · '+spells[k].name])
  return `<section class="pfSource">${archetypeHeader(h,m,d,false)}${note?'<p class="muted">'+note+'</p>':''}
    ${grants.length?'<div class="row wrapRow pfLinks"><span>От наследия · можно выбрать в репертуар</span>'+grants.map(name).join('')+'</div>':''}
    ${grid('psi','Пси-заговоры')}${grid('known',m.bookCaster?'Известные заговоры':'Заговоры')}
    ${m.bookCaster?grid('cantrips','Подготовленные заговоры'):''}
    ${grid('book',m.innate?'Врождённые заклинания':m.spontaneous?'Репертуар':book)}
    ${grid('prepared','Подготовленные ячейки')}
    ${m.signatureCount?`<h3>Коронные заклинания</h3><div class="pfSpellGrid">${m.signature.map((key,i)=>
      select('signature.'+i+'.'+m.job,'Выбор '+(i+1),key,[['','Выберите'],...options.filter(([k])=>k===key||!m.signature.includes(k))])).join('')}</div>`:''}
  </section>`
}
function giftFrequency(gift){
  if(!gift.uses)return 'Без ограничений'
  const unit={tenMinutes:'10 минут',hour:'час',week:'неделю'}[giftRule(gift).period]||'день'
  return gift.uses+' '+(gift.uses===1?'раз':'раза')+' в '+unit
}
const giftsOnly=h=>h.magic.gifts&&!hasClassMagic(h)&&!h.magic.archetypes
function giftRankChoice(g,i){
  return g.ranks?select('giftRank.'+i,'Ранг',g.rank,g.ranks.map(n=>[n,n+' ранг']),true):''
}
function giftSource(g){
  const rule=giftRule(g)
  return name(rule.ref)+(g.enhanced?' · Улучшено':'')+(rule.patron?' · '+name(rule.patron):'')
}
function rollGiftButton(h){
  if(!dailyDice(h))return ''
  return '<div class="row wrapRow pfSourceHead">'+button('pfRollGifts','Бросить 2к12','dices','small')+
    '<small>Анархическая магия · можно указать оба результата вручную.</small></div>'
}
function giftPrompt(g){
  if(giftRule(g).die)return 'Указать бросок '+(Number(g.id.split('#')[1])+1)
  return g.uses?'Выбрать заклинание':'Выбрать заговор'
}
function giftEditor(h){
  if(!h.magic.gifts)return ''
  return `<section class="pfSource pfGifts" data-part="magic-gifts">
    ${giftsOnly(h)?'':'<h3>Врождённая магия</h3>'}
    ${rollGiftButton(h)}
    <div class="pfGiftGrid">${h.magic.gifts.map((g,i)=>{
      const rule=giftRule(g),allowed=giftTraditions(h,rule),locked=giftLocked(h,g)
      const spell=spells[g.key],pick=!fixedGift(rule)&&!locked
      const title=spell?esc(spell.name):rule.die?giftPrompt(g):g.uses?'Выберите заклинание':'Выберите заговор'
      const label=[giftName(g.tradition),short[g.attribute],spell&&g.rank+' ранг',giftFrequency(g)].filter(Boolean).join(' · ')
      return `<div class="pfGift">
        <div>${giftSource(g)}</div>
        ${giftRankChoice(g,i)}
        ${allowed.length>1&&!traditionLocked(h,g)?select('giftTradition.'+i,'Традиция',g.tradition,allowed.map(t=>[t,giftName(t)])):''}
        ${rule.intelligence&&!locked?select('giftAttribute.'+i,'Характеристика',g.attribute,[[5,'Харизма'],[3,'Интеллект']],true):''}
        <div class="pfSpellChoice">${pick?`<button data-action="pfPickSpell" data-value="gifts.${i}"><small>${label}</small><b>${title}</b></button>`:
          `<span><small>${label}</small><b>${title}</b></span>`}
          ${spell?ib('read','book-open','Описание · '+spell.name,'pf/'+g.key,'data-magic-rank="'+g.rank+'"'):''}</div>
        ${giftNote(g)?'<small>'+esc(giftNote(g))+'</small>':''}
      </div>`
    }).join('')}</div>
  </section>`
}
export function spellEditor(h,d){
  const extra=dedicationNotes(h)+Object.values(h.magic.archetypes||{}).map(m=>archetypeEditor(h,d,m)).join('')
  const main=hasClassMagic(h)?classEditor(h,d):'<div class="between"><h2>'+(giftsOnly(h)?'Врождённая магия':'Магия архетипов')+'</h2>'+link('pf/magic','Правила')+'</div>'
  return sourceLinks(h)+main+giftEditor(h)+extra
}
function classEditor(h,d){
  const m=h.magic,w=d.magic.wizard
  if(h.profession==='champion')return `<h2>Заклинания преданности</h2>${summary(h,d)}${spellOptions(h,d)}
    <p>${h.deity?'Доступные заклинания зависят от источников божества.':'Проверьте источник божества. Исцеление даёт «Наложение рук», нанесение ран даёт «Касание пустоты».'} Вместо них можно взять «Духовные щиты».</p>
    <div class="row wrapRow pfLinks">${d.magic.extra.options.map(name).join('')}</div>`
  const grid=(field,label)=>spellGrid(h,d,m,field,label)
  return `<div class="between"><h2>${h.profession==='witch'?'Заклинания фамильяра':w?'Книга заклинаний':d.c.daily?'Ежедневная подготовка':'Репертуар'}</h2>${link('pf/magic','Правила')}</div>
    ${summary(h,d)}${rankSummary(m)}
    <p>${d.c.magic} магия · ${d.c.path||d.c.name}. Для замены нажмите на название, для чтения — на книгу.</p>
    ${m.school?'<p class="muted">Школа даёт дополнительный заговор и ячейки с 1-го по 9-й ранг. Для ячейки «Школа» подготовьте заклинание программы из книги. Можно усилить заклинание младшего ранга.</p>':''}
    ${spellOptions(h,d)}
    ${m.archive.length?'<p class="muted">Из прежнего выбора после обновления. При необходимости верните заклинания через замену в списке.</p><div class="row wrapRow pfLinks">'+m.archive.map(name).join('')+'</div>':''}
    ${d.c.daily?`${grid('known','Подготовленные заговоры')}${grid('prepared','Подготовленные ячейки')}
      <p class="muted">Заклинания выбираются при ежедневной подготовке. Можно подготовить несколько копий. Потраченные ячейки восстановятся в новый день.</p>
      ${d.magic.extra.battleFont?grid('auras','Боевой источник')+'<p>Для «Благословения» и «Пагубы» используется СЛ класса '+d.classDC+'.</p>':
        m.auras?grid('auras','Божественный источник')+'<p>Подготовьте «Исцеление» или «Нанесение ран» отдельно в каждой ячейке источника.</p>':
        h.font?'<p>Отдельные применения источника · '+name(h.font)+'</p>':''}`:
      w?`${grid('cantrips','Подготовленные заговоры')}
      ${grid('prepared','Подготовленные ячейки')}
      <p class="muted">Одно заклинание можно подготовить несколько раз.${d.c.chosen.some(x=>x[2]==='Spell Substitution')?' Замена в свободной ячейке в течение дня занимает 10 минут.':' Меняйте подготовку в начале дня.'}</p>
      <h3>Содержимое книги</h3><p class="muted">Замена записи меняет и её подготовленные копии. Потраченные ячейки восстановятся при ежедневной подготовке.</p>
      ${grid('known','Заговоры в книге')}${grid('book','Заклинания в книге')}`:
      `${grid('known','Заговоры')}${grid('book','Заклинания')}
      <p>Заклинания репертуара расходуют общие ячейки. Меняйте репертуар при создании, повышении уровня или переобучении.</p>`}
    <h3>Особая магия</h3>
    <div class="row wrapRow pfLinks">${d.magic.rows.filter(r=>['composition','focus','link','hex','grave','apparition'].includes(r.source)).map(r=>name(r.key)).join('')}${d.c.maestro?name('spell1769'):''}</div>`
}
export function spellPicker(h,value){
  const [target,n]=value.split('.')
  const [job,field]=target.includes(':')?target.split(':'):[undefined,target]
  const i=Number(n),keys=spellChoices(h,target,i)
  if(!keys.length)return ''
  const m=spellPool(h.magic,job),gift=field==='gifts'&&m.gifts[i],school=!gift&&schoolSlot(m,field,i)
  const limit=field==='book'?m.bookRanks[i]:field==='prepared'?m.ranks[i]:field==='auras'?m.ranks.at(-1):0
  const title=!limit?'Заговоры':field==='auras'?(h.font?'Божественный':'Боевой')+' источник · '+limit+' ранг':field==='prepared'?'Подготовка · '+limit+' ранг':m.innate?'Врождённое · '+limit+' ранг':(job?['hedge','magus','necromancer'].includes(job):['wizard','magus','necromancer'].includes(h.profession))?'В книгу · до '+limit+' ранга':'Изучение · '+limit+' ранг'
  const ranks=[...new Set(keys.map(k=>spells[k].rank))].sort((a,b)=>a-b)
  return `<input type="search" class="pfSpellSearch" data-search="pfSpells" placeholder="Название, эффект, дальность…" aria-label="Поиск заклинания">
    <div class="pfSpellFilters">
      ${ranks.length>1?`<select aria-label="Базовый ранг" data-spell-filter="rank"><option value="">Все ранги</option>${ranks.map(r=>`<option value="${r}">${r} ранг</option>`).join('')}</select>`:''}
      <select aria-label="Тип проверки" data-spell-filter="check"><option value="">Все проверки</option>${['Атака','Рефлекс','Стойкость','Воля','Другое'].map(t=>`<option>${t}</option>`).join('')}</select>
      ${keys.some(k=>spells[k].rare)?'<label><input type="checkbox" data-spell-filter="common"> Только обычные</label>':''}
    </div>
    <small>${job?casterName(job)+' · ':''}${gift?name(giftRule(gift).ref)+' · '+giftName(gift.tradition)+' · '+giftFrequency(gift):title}${school?' · Только программа школы':job&&field==='prepared'&&apparitionOnly(m,i)?' · Только заклинания явления':m.attackCantrip&&field==='known'&&i===0?' · Только с броском атаки':''}</small>
    <small role="status" id="pfSpellCount">Вариантов · ${keys.length}</small>
    <div class="pfSpellList">${keys.map(k=>{
      const s=spells[k],chosen=(gift?gift.key:m[field][i])===k
      const rank=gift?giftRank(h,giftRule(gift),k):previewRank(h,field,i,k,m)
      const label=s.rank?s.rank<rank?s.rank+' → '+rank+' ранг':s.rank+' ранг':'Заговор'
      const option=gift&&giftOption(giftRule(gift),k)
      return `<div data-spell="${k}"><div>${option?'<b>'+esc(option)+'</b> · ':''}${link('pf/'+k,undefined,rank)}<small>${esc([h.magic.archive.includes(k)&&'Прежний выбор',label,castingTime(s),details(k),s.rare&&'Согласуйте доступ'].filter(Boolean).join(' · '))}</small></div>
        ${button('pfLearn',chosen?'Выбрано':'Выбрать','','small',value+'.'+k,chosen?'disabled':'')}
        <p>${esc(s.brief||pfGuide.book.get('pf/'+k)?.brief||'')}</p></div>`
    }).join('')}</div>`
}
export function filterSpells(input){
  const fold=s=>s.toLowerCase().replaceAll('ё','е')
  const terms=fold(input.value).trim().split(/\s+/)
  const root=input.parentElement,filter=key=>root.querySelector('[data-spell-filter="'+key+'"]')
  const rank=filter('rank')?.value,check=filter('check').value,common=filter('common')?.checked
  let count=0
  for(const row of root.querySelectorAll('[data-spell]')){
    const key=row.dataset.spell,s=spells[key],e=pfGuide.book.get('pf/'+key)
    const text=fold([row.querySelector('b')?.textContent,s.name,e?.en,e?.otherName,e?.brief,s.full,...Object.values(e?.fields||{})].join(' '))
    const matches=!check||(check==='Атака'?s.attack:check==='Другое'?!s.attack&&!s.save:s.save===check)
    row.hidden=!matches||!!common&&!!s.rare||!!rank&&s.rank!==Number(rank)||!terms.every(t=>text.includes(t))
    if(!row.hidden)count++
  }
  root.querySelector('#pfSpellCount').textContent=count?'Найдено · '+count:'Ничего не найдено'
  root.querySelector('.pfSpellList').scrollTop=0
}
const groups={aura:'Боевой источник',apparition:'Магия явлений',grave:'Могильные заговоры',psi:'Пси-заговоры',link:'Связь с эйдолоном',hex:'Заговоры-сглазы',font:'Божественный источник',cantrip:'Заговоры',prepared:'Подготовлено',slot:'Репертуар',bond:'Повторить через связь',composition:'Заговоры-композиции',focus:'Фокусировка'}
function freeSpell(h,d,r,i){
  const s=spells[r.key],m=spellPool(h.magic,r.archetype)
  let controls=''
  const costs=variableActions(s)||[1]
  const choices=r.key==='barrage'||actionDamage[r.key]?costs:[costs.includes(2)?2:costs[0]]
  for(const cost of choices){
    const dice=spellDice(d,r,{cost})
    if(!dice?.length)continue
    const label=diceLabel(dice,spellBonus(h,r)+(r.key==='spell1906'?d.mods[d.c.spellAttribute]:0))
    const caption=(choices.length>1?'◆'.repeat(cost)+' ':'')+label
    controls+=typeof dice[0]==='number'?'<span>'+caption+' без спасброска</span>':button('pfFree',caption,'dices','small','spell:'+i+':'+cost)
  }
  if(r.innate){
    const gift=giftFor(h,r.innate)
    if(gift.uses){
      const locked=h.log.filter(x=>x.innate===gift.id).length
      controls+=`<div class="pfCounter">${ib('pfAdjust','minus','Потратить применение · '+s.name,i+':-1',r.exhausted?'disabled':'')}
      <b>${gift.uses-gift.used}/${gift.uses}</b>${ib('pfAdjust','plus','Вернуть применение · '+s.name,i+':1',gift.used<=locked?'disabled':'')}</div>`
    }
  }else if(r.source==='prepared'||r.source==='aura'){
    controls+=button('pfAdjust',r.exhausted?'Вернуть':'Потратить','','small',i+(r.exhausted?':1':':-1'))
  }else if(r.source==='slot'||r.spirit!=null){
    const spirit=r.spirit!=null
    const ranks=spirit?m.spiritRanks:m.ranks,spent=spirit?m.spiritSpent:m.spent
    const slots=ranks.filter(n=>n===r.rank).length
    const left=ranks.filter((n,j)=>n===r.rank&&!spent[j]).length
    controls+=`<div class="pfCounter">${ib('pfAdjust','minus',(m.innate?'Потратить применение · ':'Потратить ячейку · ')+s.name,i+':-1',!left?'disabled':'')}
      <b>${left}/${slots}</b>${ib('pfAdjust','plus',(m.innate?'Вернуть применение · ':'Вернуть ячейку · ')+r.rank+' ранг',i+':1',left===slots?'disabled':'')}</div>`
  }
  return controls
}
export function magicSheet(h,d,paper,{last,assist,counters}={}){
  if(!d.magic)return ''
  const m=d.magic
  const free=!assist&&!paper
  const only=giftsOnly(h)
  const pending=(paper?'':rollGiftButton(h))+(h.magic.gifts||[]).map((g,i)=>g.key?'':`<div class="row wrapRow pfSourceHead">${name(giftRule(g).ref)}
    ${paper?'Заклинание не выбрано':button('pfPickSpell',giftPrompt(g),'stars','small','gifts.'+i)}</div>`).join('')
  let group='',job
  const rows=m.rows.map((r,i)=>{
    if(free&&r.source==='bond')return ''
    const s=spells[r.key]
    const source=spellPool(h.magic,r.archetype)
    const header=r.archetype!==job?archetypeHeader(h,source,d,free,paper):''
    const gift=r.innate&&giftFor(h,r.innate)
    const title=gift&&group!=='innate'?(only?'':'<h4 data-part="magic-gifts" class="pfSourceHead">Врождённая магия</h4>')+pending:
      header+(header||r.source!==group?`<h4>${source.innate&&r.source==='slot'?'Врождённые заклинания':r.source==='aura'&&h.font?groups.font:groups[r.source]}</h4>`:'')
    job=r.archetype
    group=r.source
    const action=(cost,label,mode='')=>{
      const amp=mode.startsWith('amp')
      const title=esc(s.name+' · '+(!amp&&label.startsWith('◆')?'Сотворить за '+(typeof s.time==='number'?s.time:cost)+' д.':label))
      return `<button type="button" class="small" data-action="pfCast" data-value="${i}.${cost}.${mode}" title="${title}" aria-label="${title}" ${canCast(h,d,r,cost,mode==='linger',amp)?'':'disabled'}>${label}</button>`
    }
    const time=castingTime(s)
    const prepared=r.source==='prepared'||r.source==='aura'
    let buttons=free?freeSpell(h,d,r,i):paper?time:r.exhausted?(gift||source.innate?'Нет применений':prepared?'Потрачено':r.source==='slot'||r.source==='font'||r.source==='apparition'?'Нет ячеек':'Нет очков'):
      variableActions(s)?variableActions(s).map(n=>action(n,'◆'.repeat(n))).join(''):action(1,time)
    if(assist&&r.source==='psi'&&(!r.archetype||source.amp)){
      const cost=psiCost(r.key)
      buttons+=action(cost,(psiReaction(r.key)?'↶':'◆'.repeat(cost))+' Усилить','amp')
      if(r.key==='spell1565')buttons+=action(cost,'Усилить вблизи','ampMelee')
    }
    const spirit=r.source==='apparition'
    const ranks=spirit?source.spiritRanks:source.ranks,spent=spirit?source.spiritSpent:source.spent
    const field=(spirit?'spiritHeight.':'heighten.')+r.field+(job?'.'+job:'')
    const rankPicker=r.levels?.length>1&&!paper?select(field,'Ранг ячейки',r.rank,r.levels.map(n=>[n,n+' · '+ranks.filter((rank,i)=>rank===n&&!spent[i]).length+' своб.']),true):''
    if(assist&&canSpellstrike(h,d,r,2))buttons+=action(2,'◆◆ Зачарованный удар','strike')
    if(assist&&!r.exhausted&&r.key==='spell1565')buttons+=action(1,'Вблизи','melee')
    if(assist&&r.source==='composition'&&d.c.maestro)buttons+=action(1,'Продлить','linger')
    const meta=[r.source==='prepared'&&schoolSlot(source,'prepared',r.slot)&&'Школа',r.levels&&'Коронное',r.rank+' ранг',details(r.key),free&&time,
      job&&prepared&&apparitionOnly(source,r.slot)&&'Явление',
      job==='cathartic'&&r.source==='focus'&&'Только при эмоциональном подъёме',
      r.halcyon&&'Магия безмятежности',
      free&&prepared&&r.exhausted&&'Потрачено',
      !job&&!gift&&m.extra.battleFont&&['bless','spell1447'].includes(r.key)&&'СЛ класса '+d.classDC,
      !job&&!gift&&m.extra.studious.includes(r.key)&&'Заклинание учения',
      gift&&giftName(gift.tradition),gift&&short[gift.attribute],gift&&'СЛ '+r.dc,gift&&giftFrequency(gift),
      gift&&!free&&gift.uses>0&&(gift.uses-gift.used)+'/'+gift.uses,
      gift&&giftNote(gift),
      !free&&r.key==='shield'&&h.magic.shieldCooldown&&'Недоступно ещё '+h.magic.shieldCooldown+' раунд.'].filter(Boolean)
    if(gift&&s.attack){
      const label='Атака '+sign(assist?r.currentAttack:r.attack)
      buttons=(free?button('pfFree',label,'dices','small','spellAttack:innate:'+i):'<span>'+label+'</span>')+buttons
    }
    const replace=gift&&!paper&&!fixedGift(giftRule(gift))&&!giftLocked(h,gift)?
      ib('pfPickSpell','pencil','Заменить · '+s.name,'gifts.'+h.magic.gifts.indexOf(gift)):''
    const giftRankPicker=gift&&!paper?giftRankChoice(gift,h.magic.gifts.indexOf(gift)):''
    return title+`<div class="pfCastRow"><div>${link('pf/'+r.key,undefined,r.rank)}${replace}<small>${gift?giftSource(gift)+' · ':''}${esc(meta.join(' · '))}</small>${rankPicker}${giftRankPicker}</div>
      <div class="pfCastBtns">${buttons}</div></div>`
  }).join('')
  const controls=`<div class="between pfMagicTurn"><span>Ход ${h.turn} · ${d.left} из 3</span>
    ${button('pfUndo','Отмена','','plain','',h.log.length?'':'disabled') }
    ${button('pfNext','Новый ход','arrow-right','small')}</div>`
  return `<section data-part="magic" class="pfMagic">
    <div class="between" ${only?'data-part="magic-gifts"':''}><h3>${d.c.magic?d.c.magic+' магия':hasClassMagic(h)?'Заклинания преданности':only?'Врождённая магия':'Магия архетипов'}</h3>${paper?'':ib('step','pencil','Изменить заклинания',9)}</div>
    ${free?`<div class="row wrapRow pfSpellAttack">
      ${hasClassMagic(h)?button('pfFree','Атака '+sign(m.attack),'dices','small','spellAttack')+'<b>СЛ '+m.dc+'</b>':''}
      ${h.magic.spent.length?'<span>Ячейки '+m.left+'/'+h.magic.spent.length+'</span>':''}
      ${h.magic.spiritRanks?'<span>Явления '+h.magic.spiritSpent.filter(k=>!k).length+'/'+h.magic.spiritRanks.length+'</span>':''}
      ${button('pfDay','Новый день','','plain small')}</div>
      <div class="pfMagicCounters">${counters}</div>`:summary(h,d)}
    ${rankSummary(h.magic)}
    ${paper?'':sourceLinks(h)}
    ${h.deity&&['cleric','champion'].includes(h.profession)?'<div class="row wrapRow pfLinks">'+name(h.deity)+
      (h.font?' · '+esc(spells[h.font].name):'')+' · '+esc(h.baseSkill)+'</div>':''}
    ${dedicationNotes(h)}
    ${h.profession==='psychic'?info('Пси-усиление','1 очко фокуса. Особые эффекты и вторую цель проверьте по статье «'+d.c.chosen[0][1]+'».')+name(d.c.chosen[0][0]):''}
    ${h.profession==='sorcerer'?info('Мощь чародея','Первичный урон или лечение из ячейки получают бонус, равный её рангу.') :''}
    ${h.profession==='witch'?info('Сглазы','Один за ход, включая заговор покровителя.'):''}
    ${assist&&h.profession==='magus'?info('Зачарованный удар',h.battle.discharged?'Нужна перезарядка действием или заклинанием слияния.':'Выберите «◆◆ Зачарованный удар» рядом с заклинанием. Штраф применяется после общей атаки.'):''}
    ${paper?'':free?'<p class="muted">Название открывает правила. Броски не расходуют ячейки.</p>':controls+`<p class="muted">Название открывает правила. ◆ тратит действия. Заклинания за минуты доступны вне хода при пустом журнале.</p>`}
    ${!paper&&last?`<ol class="pfLog" role="status">${last}</ol>`:''}
    ${pending&&!m.rows.some(r=>r.innate)?(only?'':'<h4 data-part="magic-gifts" class="pfSourceHead">Врождённая магия</h4>')+pending:''}
    ${rows}
    ${!assist||h.profession!=='wizard'&&!d.c.maestro?'':m.wizard?info('Магическая связь',h.magic.bondUsed?'Использована':'Раз за день повторите заклинание из потраченной ячейки 1–9-го ранга.'):
      `<p>${name('spell1769')} · «Продлить» проверяет Исполнение против СЛ ${h.dc} и тратит очко только при успехе.</p>`}
    ${!assist?'':`<div class="row wrapRow pfRest">${button('pfRefocus','Перерыв · 10 мин','','small','',canRefocus(h)?'':'disabled')}
      ${button('pfDay','Новый день','','small')}</div>
      <p class="muted">После завершения хода перерыв восстанавливает ${h.profession==='psychic'?'до 2 очков':'1 очко'} фокусировки${h.profession==='oracle'?', снижает проклятие на 1':''} и доступ к «Щиту». Спасброски целей, лечение и длительные эффекты отслеживайте вручную.</p>`}
  </section>`
}
