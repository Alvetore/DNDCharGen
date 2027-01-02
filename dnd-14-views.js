import {abilities,skills,skillLabel} from './dnd-skills.js'
import {short,sign,points,conditions,standard,buyScores,physical} from './rules.js'
import {button,ib,esc,icon,portrait,nameOf,link,select,textField,info,levelControl,portraitChoices,art14,school14,backgroundArt14,
  stepNav as nav,steps as steps24,personalStep,attributes,skillList,counters,pinnedRules,combat} from './views.js'
import {guide14,backgroundGroups14} from './dnd-14-book.js'
import {classes14} from './dnd-14-classes.js'
import {races14,backgrounds14,feats14,racialFeatAllowed14} from './dnd-14-origins.js'
import {lineageKey14,raceIntro14} from './dnd-14-lineages.js'
import {inventoryItems14} from './dnd-14-gear.js'
import {methods14,spellById14,focusName14,rollsFor14,divinationMenu14} from './dnd-14-magic.js'
import {divineControls14} from './dnd-14-divine.js'
import {talents14,songDie14} from './dnd-14-talents.js'
import {supportControls14,kitLabel14} from './dnd-14-support.js'
import {formula} from './dnd-dice.js'
import {actions14} from './dnd-14-actions.js'
import {featControls14} from './dnd-14-feat-actions.js'
import {recoveryActions14} from './dnd-14-recovery.js'
import {rageControls14} from './dnd-14-rage.js'
import {smiteButton14} from './dnd-14-strike.js'
import {effects14,duration14,regeneration14,timeLeft14} from './dnd-14-effects.js'
import {healingOptions14,harvestOptions14} from './dnd-14-healing.js'
import {stoneControls14,stoneSpell14} from './dnd-14-stone-views.js'
import {alchemyControls14,alchemyTimer14} from './dnd-14-alchemy-views.js'
import {draconicControls14,presenceTimer14} from './dnd-14-draconic-views.js'
import {presenceTime14} from './dnd-14-draconic.js'
import {spellRange14} from './dnd-14-range.js'
import {undeadControls14} from './dnd-14-undead-views.js'
import {servantMenu14,servantControls14} from './dnd-14-servant-views.js'
import {conjurationTime14,summonSpells14} from './dnd-14-conjuration.js'
import {enchantmentTime14} from './dnd-14-enchantment.js'
import {illusionTime14} from './dnd-14-illusion.js'
import {conjurationControls14,summonResult14} from './dnd-14-conjuration-views.js'
import {enchantmentControls14,enchantmentMenu14} from './dnd-14-enchantment-views.js'
import {utility14} from './dnd-14-utility.js'
import {wordMenu14,wordSpells14} from './dnd-14-word.js'
import {controlMenu14,controlPanel14} from './dnd-14-control-views.js'
import {revivalMenu14} from './dnd-14-revival.js'
import {restorations14,restorationChoices14} from './dnd-14-effects.js'
import {investigationMenu14} from './dnd-14-investigation.js'
import {illusionControls14,illusionMenu14} from './dnd-14-illusion-views.js'
import {wildControls14,wildCastMenu14} from './dnd-14-wild-views.js'
import {wardSpell14} from './dnd-14-ward.js'
import {metaMenu14,metaNote14,silentOnly14,canSubtle14,castOutcome14,overchannelDice14,
  hasDamageDice14,canSculpt14,potent14,maximumDamage14,affinityElement14} from './dnd-14-metamagic.js'
import {shapeControls14} from './dnd-14-shape-views.js'
import {maneuverSheet14} from './dnd-14-maneuvers.js'

export {sheetNav,summary} from './views.js'
const steps=['Раса',...steps24.slice(1)]
export const stepNav=i=>nav(i,steps)
const title=(label,action='',tag='h2')=>`<div class="between"><${tag}>${esc(label)}</${tag}>${action}</div>`
const notes=lines=>lines.filter(Boolean).map(s=>`<p>${esc(s)}</p>`).join('')
const grid=body=>body?' <div class="fields two">'+body+'</div>':''
const tabs=(rows,action,value)=>'<div class="tabs">'+rows.map(([k,label])=>button(action,label,'',value===k?'picked':'',k,'aria-pressed="'+(value===k)+'"')).join('')+'</div>'
const num=(key,label,value,min,max,step=1)=>`<label class="field"><span>${esc(label)}</span><input data-key="${esc(key)}" type="number" step="${step}" value="${value}" min="${min}" max="${max}" data-number></label>`
const bookMark=x=>x.source&&x.source!=='PHB'?' · '+x.source:''
const withBook=x=>x.name+bookMark(x)
const featPick=g=>g.key.startsWith('feat.')||g.key==='invocationAdept'
const spellPick=g=>g.key.startsWith('tceSpells.')||g.key==='egwSpells.wizard'
const pairs=list=>list.map((x,i)=>[i,withBook(x)])
const picks=list=>grid(list.map(g=>`<div>${select('choice.'+g.key,g.label,g.value,g.value?g.options:[['','Выберите вариант'],...g.options])}${g.brief?'<small>'+esc(g.brief)+'</small>':''}</div>`).join(''))
const classGallery=current=>`<div class="gallery job14">${classes14.map((x,i)=>{
  return `<button type="button" class="card ${x.name.length>=10?'long':''}" aria-pressed="${current===i}" data-action="job14" data-value="${i}">${art14(i,'class')}<strong>${esc(x.name)}</strong>${current===i?'<i>'+icon('check',14)+'</i>':''}</button>`
}).join('')}</div>`
const subLink=j=>link('14/sub/'+j.id+'/'+(j.c.sub.indexOf(j.sub)+1),j.sub.name)
const byKey=(o,prefix)=>o.groups.filter(g=>g.key.startsWith(prefix))
const raceBooks=guide14.filters[4].find(([key])=>key==='bookCode')[2]
const bgBooks=backgroundGroups14.map(({code,label})=>[code,label])
const raceType=r=>guide14.book.get('14/race/'+r.id).fields['Тип существа']
const raceTypes=[...new Set(races14.map(raceType))]
const skillOptions=skills.map(s=>[s,skillLabel(s)]).sort((a,b)=>a[1].localeCompare(b[1],'ru'))
function originPicker(h,ui){
  const isRace=ui.step===0,books=isRace?raceBooks:bgBooks
  const label=isRace?'Раса или разновидность':'Предыстория или вариант'
  return `<div class="fields originFilters14">
    <input type="search" data-search="origin14" aria-label="${label}" placeholder="${label}" autocomplete="off" value="${esc(ui.query)}">
    ${select('originBook14','Источник',ui.originBook14,[['','Все книги'],...books.map(([code,name])=>[code,code+' · '+name])])}
    ${isRace?select('originType14','Тип существа',ui.originType14,[['','Все типы'],...raceTypes]):
      select('originSkill14','Навык',ui.originSkill14,[['','Все навыки'],...skillOptions])}
  </div><div id="originResults14">${originRows14(h,ui)}</div>`
}
// Keep the saved indices even when sorting, filtering or showing a matching variant directly.
function raceCards(h,ui){
  const rows=[]
  const matches=(source,name)=>(!ui.originBook14||source===ui.originBook14)&&includes(name+' '+source,ui.query||'')
  for(const [i,r] of races14.entries()){
    if(ui.originType14&&raceType(r)!==ui.originType14)continue
    const base=r.name+' '+r.en
    if(matches(r.source,base))rows.push({i,name:r.name,source:r.source})
    else for(const [line,sub] of r.sub.entries()){
      const source=sub.source||r.source
      if(matches(source,[base,sub.name,sub.en].join(' ')))rows.push({i,line,name:sub.name,source})
    }
  }
  return rows.sort((a,b)=>Number(b.source==='PHB')-Number(a.source==='PHB')||a.name.localeCompare(b.name,'ru')).map(({i,line,name,source})=>{
    const active=h.race===i&&(line==null||line===h.line)
    const label=line==null?source:source+' · '+races14[i].name
    return `<button type="button" class="raceChoice14" aria-pressed="${active}" ${line==null?'':'data-line="'+line+'"'} data-action="race14" data-value="${i}">${art14(i,h.portraitStyle,line??(active?h.line:undefined))}<small class="raceSource14">${esc(label)}</small><strong>${esc(name).replace('Драконо','Драконо<wbr>')}</strong>${active?'<i>'+icon('check',13)+'</i>':''}</button>`
  })
}
function backgroundCards(h,ui){
  const rows=[]
  for(const [i,b] of backgrounds14.entries()){
    if(ui.originBook14&&b.source!==ui.originBook14)continue
    const hasSkill=list=>!ui.originSkill14||list.includes(ui.originSkill14)||b.skillOptions?.includes(ui.originSkill14)
    const matches=includes([b.name,b.en,b.id.replaceAll('-',' '),b.source].join(' '),ui.query||'')
    const base=matches&&hasSkill(b.skills)
    const variant=b.variant&&hasSkill(b.variant.skills||b.skills)&&(matches||includes(b.variant.name,ui.query||''))
    if(!base&&!variant)continue
    const pick=!base?b.variant.name:b.variant&&!variant?b.name:''
    const selected=b.variant&&h.choices['bg.variant']===b.variant.name?b.variant.name:b.name
    const active=h.bg===i&&(!pick||selected===pick)
    rows.push(button('bg14',base?b.name:b.variant.name+' · '+b.name,active?'check':'',active?'picked':'',i,
      `aria-pressed="${active}"${pick?' data-variant="'+esc(pick)+'"':''}`))
  }
  return rows
}
export function originRows14(h,ui){
  const isRace=ui.step===0,rows=isRace?raceCards(h,ui):backgroundCards(h,ui)
  return `<div class="between originCount14"><small role="status">Найдено · ${rows.length}</small>${button('resetOrigin14','Сбросить фильтры','','small')}</div>
    <div id="results" class="${isRace?'racePicker14':'bgList'}">${rows.join('')||'<p>Совпадений нет.</p>'}</div>`
}
function raceTraits(d,paper=false,withAbilities=true){
  const {origin:o}=d
  if(!o.raceTraits)return ''
  return (o.variantStat!=null?info(o.variantLabel+' · Сл',8+d.pb+d.mods[o.variantStat]):'')+
    o.raceTraits.map(([name,brief])=>paper?info(name,withAbilities?brief:''):
      `<details class="feature14"><summary>${esc(name)}</summary>${notes([brief])}</details>`).join('')
}
function race(h,d,ui){
  const {r,origin:o}=d
  const sub=r.sub[h.line]
  return title('Выберите расу',portraitChoices(h))+originPicker(h,ui)+
    title(withBook(r),link('14/race/'+r.id,'О расе'),'h3')+notes([raceIntro14(r,sub)])+
    (sub?select('line','Разновидность',h.line,pairs(r.sub),true)+
      (sub.source?link(lineageKey14(r,sub),sub.spells?'О метке и заклинаниях':'О разновидности'):'')+notes([sub.brief]):'')+
    picks(byKey(o,'race.'))+info('Размер',o.size)+info('Скорость',o.speed+' фт.')+(o.dark?info('Тёмное зрение',o.dark+' фт.'):'')+
    (o.featSlots?button('step','Начальная черта','award','small',3):'')+raceTraits(d)
}
function career(h,d){
  const jobNames=classes14.map(c=>[c.id,c.name])
  return title('Выберите класс',levelControl(h))+classGallery(classes14.indexOf(d.c))+
    (h.level>1?`<details class="track14" ${d.jobs.length>1?'open':''}><summary>Мультикласс · уровни по порядку ${icon('chevron-down',16)}</summary>
      <p>Выберите, какой класс развивать на каждом уровне. Первый определяет начальную экипировку и спасброски.</p>
      ${grid(h.path.map((v,i)=>select('path.'+i,'Уровень '+(i+1),v,jobNames)).join(''))}</details>`:'')+
    d.jobs.map(j=>title(j.c.name+' · '+j.levels+' ур.',link('14/class/'+j.id,'О классе'),'h3')+
      info('Кость хитов','к'+j.c.die)+(j===d.jobs[0]?info('Спасброски',j.c.saves.map(i=>abilities[i]).join(', ')):'')+
      (j.infusedItems?info('Предметы с инфузиями',j.infusedItems+(j.sub?.id==='armorer'&&j.levels>=9?' + 2 для мистического доспеха':'')):'')+
      (j.sub?`<div class="between">${select('sub.'+j.id,'Подкласс',j.c.sub.indexOf(j.sub),pairs(j.c.sub),true)}${subLink(j)}</div>`+notes([j.sub.brief]):
      info('Подкласс','С '+j.c.subLevel+'-го уровня'))+features(j)).join('')+picks(d.choices.filter(g=>!featPick(g)&&!spellPick(g)))+warnings(d.warnings.filter(w=>d.magic.groups.every(g=>!w.startsWith(g.src+' · '))))
}
function features(j){
  return j.features.map(([level,name,brief])=>`<details class="feature14"><summary>${esc(name)} <small>${level} ур.</small></summary>${notes([brief])}</details>`).join('')
}
function bonusFeatLinks(b){
  if(!b.bonusFeats)return ''
  const label=b.bonusFeats.length===1?'Бонусная черта':'Одна черта на выбор'
  return '<div><small>'+label+'</small>'+b.bonusFeats.map(id=>link('14/feats/'+id)).join(' ')+
    '<small>Учитывайте эту черту вручную. Тратить повышение уровня на неё не нужно.</small></div>'
}
function background(h,d,ui){
  const {b,origin:o}=d
  const book=guide14.book.get('14/bg/'+b.id).fields.Источник
  const feature=o.variant?.name||b.feature
  return title('Предыстория')+originPicker(h,ui)+title(b.name,link('14/bg/'+b.id,'Подробнее'),'h3')+
    `<div class="bgBook14">${backgroundArt14(b.source)}<div><small>${esc(book)}</small>${feature&&feature!==b.name?'<strong>'+esc(feature)+'</strong>':''}</div></div>`+
    notes([b.brief])+picks(o.groups.filter(g=>!g.key.startsWith('race.')&&!g.key.startsWith('feat.')))+notes([o.variant?.brief])+
    info('Навыки',o.backgroundSkills.map(skillLabel).join(', '))+
    (o.backgroundTools.length?info('Владения',o.backgroundTools.join(', ')):'')+
    (o.backgroundLanguages.length?info('Языки',o.backgroundLanguages.join(', ')):'')+
    info('Стартовое имущество',o.gear.join(', '))+info('Монеты',o.gold+' ЗМ')+
    (b.spells?'<small>Предыстория расширяет списки классов с магией. Изучение и подготовка идут по обычным правилам.</small>':'')+
    bonusFeatLinks(b)
}
function scoreStep(h,d){
  const modes=[['auto','По классу'],['standard','Массив'],['buy','27 очков'],['roll','Бросок'],['manual','Вручную']]
  const rows=abilities.map((label,i)=>{
    const v=d.base[i],key='score.'+i,auto=h.mode==='auto',fixed=h.mode==='standard'
    const range=fixed?[...standard].reverse():h.mode==='buy'?buyScores:null
    const input=auto?'<b>'+v+'</b>':range?select(key,'',v,range,true).replace('aria-label="Фильтр"','aria-label="'+label+'"'):
      `<input data-key="${key}" type="number" min="1" max="30" data-number aria-label="${label}" value="${v}">`
    const step=delta=>{
      const next=range?range[range.indexOf(v)+delta]:v+delta
      const disabled=!next||next>30||h.mode==='buy'&&points(h.scores.map((n,k)=>i===k?next:n))>27
      return ib('score14',delta>0?'plus':'minus',(delta>0?'Повысить · ':'Понизить · ')+label,i+'|'+(next??v),disabled?'disabled':'')
    }
    return `<div class="stat14"><span>${short[i]}</span><div class="stepButtons">${auto?'':step(-1)}${input}${auto?'':step(1)}</div><span>${sign(d.scores[i]-v)}</span><b>${d.scores[i]}</b><b>${sign(d.mods[i])}</b></div>`
  }).join('')
  const advances=d.advancement.map(({level,choice})=>{
    const f=feats14.find(f=>f.id===choice?.feat)
    const available=feats14.filter(entry=>entry===f||((entry.level||1)<=(level||1)&&racialFeatAllowed14(entry.id,d.r.id,d.r.sub[h.line]?.id,d.origin.size)))
    const options=[['','Выберите вариант'],...level?[['asi','Увеличение характеристик']]:[],...available.map(f=>[f.id,withBook(f)])]
    const ability=abilities.map((label,i)=>[i,label])
    return select('advance.'+level,level?'Повышение · '+level+' ур.':'Начальная черта',f?.id||(choice?'asi':''),options)+
      (f?link('14/feats/'+f.id)+notes([f.brief])+(f.manualEffects?'<small>Особые условия, заклинания и эффекты черты учитывайте вручную.</small>':''):
        choice?grid(select('increase.'+level+'.a','Первый +1',choice.a,ability,true)+select('increase.'+level+'.b','Второй +1',choice.b,ability,true)):'')
  }).join('')
  return title('Характеристики',h.mode==='buy'?'<b>'+points(h.scores)+' / 27</b>':'')+tabs(modes,'mode14',h.mode)+
    (h.mode==='roll'?button('rollStats','Перебросить 4к6','dices','small'):'')+
    `<div class="stat14"><small>База</small><small>Значение</small><small>Бон.</small><small>Итог</small><small>Мод.</small></div>`+rows+
    (advances?'<h3>Развитие и черты</h3>'+advances+picks([...byKey(d.origin,'feat.'),...d.choices.filter(featPick)]):'')+
    warnings(d.warnings.filter(w=>!w.includes(' / ')))
}
function training(d){
  return info('Языки',d.prof.languages.join(', '))+info('Инструменты',d.prof.tools.join(', ')||'—')+
    info('Доспехи',d.training.map(k=>({light_armor:'Лёгкие',medium_armor:'Средние',heavy_armor:'Тяжёлые',shield:'Щиты'})[k]).join(', ')||'—')+info('Оружие',[...d.prof.arms,...d.origin.weapons].join(', ')||'—')
}
function personality(h){
  return personalStep(h)+grid(num('experience','Опыт',h.experience,0,9999999)+num('hpBonus','Поправка хитов',h.hpBonus,-999,999)+
    num('acBonus','Поправка КЗ',h.acBonus,-999,999)+num('saveBonus','К спасброскам',h.saveBonus,-999,999))+
    textField(h,'notes','Особенности и заметки мастера','Особые условия, способности и договорённости',true)
}
function proficiencies(h,d){
  return title('Владения',info('Бонус',sign(d.pb)))+training(d)+picks(d.prof.picks)+
    title('Навыки','<small>● Владение · ◉ Компетентность</small>','h3')+skillList(d)
}
const spellLevel=s=>s.level?s.level+' ур.':'Заговор'
const spellLink=s=>link('14/spells/'+s.id)
const search=(ui,label)=>`<label class="field"><span>${label}</span><input type="search" data-search="classic" autocomplete="off" placeholder="Поиск по названию" value="${esc(ui.query)}"></label>`
export const active14=(d,ui)=>d.magic.groups.find(g=>g.key===ui.group)||d.magic.groups[0]
const includes=(haystack,query)=>haystack.toLowerCase().replaceAll('ё','е').includes(query.toLowerCase().trim().replaceAll('ё','е'))
export function spellRows14(d,ui){
  const g=active14(d,ui)
  if(!g)return ''
  if(!g.pool.length)return '<p>Сначала добавьте подходящие заклинания в книгу.</p>'
  const pool=g.pool.filter(s=>(!ui.spellLevel||s.level===+ui.spellLevel)&&
    includes([withBook(s),s.en,s.school,s.alias,s.direction,s.source==='EGW'?'Дюнамантия':''].join(' '),ui.query))
  return pool.map(s=>{
    const chosen=g.selected.includes(s)
    return `<div class="list14 magicRow14">${school14(s.school)}<div>${spellLink(s)}<small>${spellLevel(s)} · ${esc(s.school)} · ${esc(s.time)}${s.ritual?' · Ритуал':''}${s.concentration?' · Концентрация':''}${bookMark(s)}</small></div>
      ${ib('spell14',chosen?'check':'plus',(chosen?'Убрать · ':'Выбрать · ')+s.name,s.id,'aria-pressed="'+chosen+'"')}</div>`
  }).join('')||'<p>Ничего не найдено.</p>'
}
function spells(h,d,ui){
  const g=active14(d,ui)
  const fixed=d.magic.sources.flatMap(src=>src.spells.filter(r=>r.fixed||r.daily&&src.id==='race').map(r=>spellLink(r.spell)))
  const head=title('Заклинания')+picks(d.choices.filter(spellPick))+d.magic.sources.map(s=>info(s.label,short[s.stat]+' · атака '+sign(s.attack)+' · Сл '+s.dc)+(s.hint?notes([s.hint]):'')).join('')+
    (fixed.length?'<h3>Получены автоматически</h3>'+fixed.join(' · '):'')
  if(!g)return head+(fixed.length?'':'<p>На этом уровне нет заклинаний для выбора.</p>')
  const levels=[...new Set(g.pool.map(s=>s.level))].sort().map(v=>[String(v),spellLevel({level:v})])
  return head+tabs(d.magic.groups.map(x=>[x.key,(d.magic.sources.length>1?x.src+' · ':'')+x.label+' '+x.selected.length+(x.optional?'':'/'+x.max)]),'group',g.key)+
    `<div class="tags">${g.selected.map(s=>button('spell14',s.name,'x','small',s.id)).join('')}</div>
    ${grid(search(ui,'Поиск заклинания')+(levels.length>1?select('levelFilter14','Уровень заклинания',ui.spellLevel,[['','Все уровни'],...levels]):''))}
    <div id="results" class="results14">${spellRows14(d,ui)}</div>`
}
const gearLink=x=>link('14/gear/'+x.id)
const magicLabel=x=>x.kind+' · '+x.rarity+(x.attune?' · настройка':'')+' · '+x.bookCodes.join(' / ')
function inventory(d,paper,manage=false){
  return d.items.map(({item,n,extra})=>`<div class="list14"><span>${gearLink(item)} × ${n}${item.group==='magic'?'<small>'+esc(magicLabel(item))+'</small>':kitLabel14(d,item.id)}</span>${manage&&!paper?
    '<div class="row">'+(extra&&item.price!=null?ib('sell14','coins','Продать за полцены · '+item.name,item.id):'')+ib('drop14','minus','Убрать · '+item.name,item.id)+'</div>':''}</div>`).join('')
}
export function shopRows14(d,ui){
  return inventoryItems14.filter(x=>{
    const group=x.group==='magic'?'magic':x.weapon?'weapons':x.base||x.group==='shield'?'armor':'other'
    return (!ui.queryFilter||ui.queryFilter===group)&&(includes(x.name,ui.query)||x.en&&includes(x.en,ui.query)||x.bookCodes?.some(code=>includes(code,ui.query)))
  }).map(x=>{
    const magic=x.group==='magic'
    const detail=magic?magicLabel(x):(x.price??'—')+' ЗМ'
    const buy=magic?'':ib('buy14','coins','Купить · '+x.name,x.id,x.price==null||x.price>d.gold?'disabled':'')
    return `<div class="list14"><div>${gearLink(x)}<small>${esc(detail)} · ${esc(x.brief)}</small></div><div class="row">${ib('take14','plus','Добавить бесплатно · '+x.name,x.id)}${buy}</div></div>`
  }).join('')||'<p>Ничего не найдено.</p>'
}
function gear(h,d,ui){
  return title('Стартовое снаряжение',info('КЗ',d.ac))+picks(d.start.groups)+
    grid(select('armor','Доспех',h.armor,[['auto','Авто · '+(d.worn?.name||'без доспеха')],['none','Без доспеха'],...d.armors.map(x=>[x.id,x.name])])+
    select('shield','Щит',h.shield,[['auto','Авто · '+(d.shield?'надет':'снят')],['on','Надеть'],['off','Снять']]))+
    (d.dualAvailable?select('choice.dual','Использование двух оружий',d.effects.dual?'on':'off',[['off','Обычный хват'],['on','Рукопашное оружие в каждой руке · +1 КЗ']]):'')+
    info('От предыстории',d.origin.gear.join(', '))+title('Инвентарь',num('gold','Золото, ЗМ',d.gold,0,1e8,0.01),'h3')+
    inventory(d,false,true)+textField(h,'inventory','Другие предметы','Добыча и расходники',true)+
    title('Лавка',info('Кошелёк',d.gold+' ЗМ'),'h3')+'<p>«+» добавляет находку. За монеты можно купить товар или продать его за полцены. Магические предметы добавляются бесплатно. Настройку, заряды и бонусы учитывайте вручную.</p>'+
    grid(search(ui,'Поиск предмета')+select('gearFilter14','Категория',ui.queryFilter,[['','Все'],['weapons','Оружие'],['armor','Доспехи и щиты'],['other','Остальное'],['magic','Магические предметы']]))+
    `<div class="results14" id="results">${shopRows14(d,ui)}</div>`
}
const warnings=list=>list.length?'<ul class="warning">'+list.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ul>':''
export function report14(d){
  return (warnings(d.warnings)||'<p>В проверенных параметрах ошибок нет.</p>')+
    '<p>Проверьте с мастером опциональные правила, ситуативные эффекты и условия применения способностей.</p>'+button('close','Закрыть','check','primary wide')
}
export function editor(h,d,ui){
  if(ui.step===8)return sheet(h,d)
  const i=ui.step
  return `<div class="classic14"><div class="kicker">D&amp;D 5e14 · ${i===0?'Расы и происхождения':'Создание персонажа'}</div>${[race,career,background,scoreStep,proficiencies,spells,gear,personality][i](h,d,ui)}
    <div class="between bottom">${i?button('step','Назад','arrow-left','',i-1):button('import','Импорт JSON','upload','plain')}${button('step','Далее · '+steps[i+1],'arrow-right','primary next',i+1)}</div></div>`
}

function timers(h,paper){
  const states=h.focus?[h.focus,...h.ongoing]:[...h.ongoing]
  if(h.theft)states.push(h.theft)
  const longest=Math.max(0,h.affinity?.left||0,...states.map(s=>s.left||0),...Object.values(h.wild?.effects||{}),
    conjurationTime14(h),enchantmentTime14(h),illusionTime14(h),presenceTime14(h),...(h.control||[]).map(g=>g.left),
    h.wild?.checked?1:0,h.undead?.current?.left?600:0,h.servants.some(t=>t.left)?600:0)
  if(!states.length&&!longest)return ''
  const controls=paper||!longest||h.rage&&!h.wild?.sheepHp?'':'<div class="tabs">'+
    [[1,'Прошёл раунд'],[10,'1 мин'],[100,'10 мин'],[600,'1 ч']].map(([n,label])=>
      n<=longest?button('time14',label,'','small',n):'').join('')+'</div>'
  const affinity=h.affinity?info('Родство со стихией','Сопротивление · '+h.affinity.type+' · '+timeLeft14(h.affinity.left)):''
  return '<div class="timers14">'+affinity+states.map(row=>{
    if(row.id==='minor-alchemy')return alchemyTimer14(row,paper)
    if(row.id==='draconic-presence')return presenceTimer14(row,paper)
    const spell=spellById14.get(row.id),effect=effects14.get(row.id),focus=row===h.focus
    const description=row.id==='regenerate'?'В начале хода +'+regeneration14(row)+' ХП'+(row.life?' · Поборник жизни':''):effect?.text
    const detail=[focus&&'Концентрация',row===h.theft&&'Похититель заклинаний · временное знание',
      row.left&&timeLeft14(row.left),row.choice,row.allies&&'Вы и союзники',
      row.self?description:row.self===false&&'Другая цель'].filter(Boolean).join(' · ')
    return `<div class="list14 magicRow14">${school14(spell.school)}<div>${spellLink(spell)}
      <small>${esc(detail)}</small>
      ${!paper&&row.id==='death-ward'?button('endEffect14','Отменить мгновенную смерть без урона','','small',row.id):''}
      ${!paper&&focus&&row.checks.length?button('focusCheck','Спасбросок · Сл '+row.checks[0],'dices','small'):''}</div>
      ${paper||row===h.theft?'':ib(focus?'endFocus':'endEffect14','x','Прекратить · '+spell.name,row.id)}</div>`
  }).join('')+controls+'</div>'
}
function sheetMagic(h,d,paper){
  if(!d.magic.sources.length)return ''
  return `<section data-part="magic">${title('Магия',paper?'':ib('step','pencil','Подготовить заклинания',5),'h3')}
    ${timers(h,paper)}${paper?'':harvestOptions14(h,d)}
    ${d.shape?'<small>'+(d.counts.druid<18?'В диком облике доступны только уже действующие заклинания.':
      'В облике можно накладывать заклинания друида '+(d.counts.druid<20?'без материальных компонентов.':'без дорогих или расходуемых компонентов.'))+'</small>':''}
    ${d.magic.sources.map((s,i)=>`<h4>${esc(s.label)} · ${short[s.stat]}</h4>
      <div class="between"><b>Сл ${s.dc}</b>${paper?info('Атака',sign(s.attack)):button('spellAttack','Атака '+sign(s.attack),'dices','small',i)}</div>
      ${s.spells.map(r=>`<div class="list14 magicRow14">${school14(r.spell.school)}<div>${spellLink(r.spell)}<small>${spellLevel(r.spell)}${esc(spellRange14(d,r).summary)}${r.fixed?' · всегда готово':''}${r.onlyRitual?' · ритуал':''}${r.spell.concentration&&!r.noConcentration?' · К':''}</small>${r.hint?'<small>'+esc(r.hint)+'</small>':''}</div>
        ${paper?'':button('cast14','Применить','sparkles','small',s.id+'|'+r.spell.id)}</div>`).join('')||'<p>Заклинания ещё не выбраны.</p>'}`).join('')}</section>`
}
function spellPower(h,d,sourceId,s,methods,warCaster){
  let html=''
  const element=affinityElement14(d,s)
  if(element){
    const enough=d.resources.some(r=>r.key==='sorcery'&&r.left>0)
    html+='<label class="attune row"><input type="checkbox" name="affinity14" '+(enough?'':'disabled')+'>'+
      'Родство со стихией · сопротивление на час · '+esc(element)+' · 1 очко чародейства</label>'+
      '<small>Отметьте, если заклинание наносит этот вид урона. Сопротивление не складывается, повторное применение обновит срок.</small>'
  }
  if(canSculpt14(h,s)){
    const cap=warCaster?1:Math.max(...methods.map(m=>m.level))+1
    html+='<label class="field">Построение заклинаний · сколько существ защитить'+
      '<input type="number" name="protect14" inputmode="numeric" min="0" max="'+cap+'" value="0"></label>'+
      (warCaster?'<small>Можно защитить только провоцирующее существо.</small>':
        '<small>Выберите других видимых существ, не больше 1 + круг применения. Они преуспевают в спасброске и избегают половинного урона.</small>')
  }
  if(potent14(h,s))html+='<small>Мощный заговор · лист покажет половину урона при успешном спасброске цели.</small>'
  if(h.wild?.effects[21]&&s.checks.includes('Спасбросок'))
    html+='<small>Дикая магия · цели совершат спасброски с помехой.</small>'
  if(h.wild?.effects[33]&&hasDamageDice14(s,s.level,d.level))
    html+='<label class="attune row"><input type="checkbox" name="waveDamage14" checked>Дикая магия · максимальный урон</label>'+
      '<small>Снимите отметку, если выбранный вариант заклинания не наносит урона.</small>'
  const cost=methods.map(m=>overchannelDice14(h,sourceId,s,m.level)).find(n=>n!==undefined)
  if(cost!==undefined){
    html+='<label class="attune row"><input type="checkbox" name="overchannel14">Перегрузка · максимальный урон</label>'+
      '<small>Только 1–5 круг. '+(cost?'Цена · '+(h.spent.overchannel+1)+'к12 некротического урона за круг сразу после применения. Сопротивление и иммунитет не действуют.':'Первое применение до долгого отдыха безопасно.')+'</small>'
    const guard=cost&&!d.effects.deathWard&&d.resources.find(r=>r.key==='endurance'&&r.left)
    if(guard)html+='<label class="attune row"><input type="checkbox" name="endurance14">'+esc(guard.name)+' · при падении до 0 хитов от Перегрузки</label>'
  }
  return html
}
function appliedPower(h,sourceId,spell,level){
  const cast=castOutcome14(h,sourceId,spell,level)
  if(!cast)return ''
  let html=''
  if(cast.protectedCount)html+=info('Построение заклинаний','Защищено существ · '+cast.protectedCount+' из '+(level+1))
  if(cast.servants)html+=info('Созданная нежить',cast.servants)+button('servant14','Слуги и приказы','','small','list')
  if(cast.restored)html+=cast.restored==='exhaustion'?info('Истощение',h.exhaustion+' · снижено на 1'):
    info('Снято состояние',conditions[cast.restored])
  if(cast.disadvantage)html+=info('Дикая магия','Спасброски целей с помехой')
  if(cast.maximum)html+=info(cast.maximum,'Максимальный урон')
  if(cast.resistance)html+=info('Родство со стихией','Сопротивление · '+cast.element+' · 1 ч · −1 очко чародейства')
  if(cast.backlash){
    html+=info('Некротический урон · '+cast.costDice+'к12',cast.backlash)
    if(cast.endured)html+=info('Непоколебимая стойкость','Остался 1 хит')
    if(cast.deathWard)html+=info('Защита от смерти','Остался 1 хит')
    if(h.focus?.checks.length)html+='<small>На листе ожидает проверки концентрация · Сл '+h.focus.checks[0]+'.</small>'
    if(!h.focus&&spell.concentration)html+='<small>Концентрация прекращена.</small>'
  }
  return html
}
function targetOptions(h,d,row,methods,warCaster){
  const s=row.spell,fx=effects14.get(s.id)
  let html=stoneSpell14(h,d,s)
  html+=servantMenu14(h,d,s.id,methods)
  if(s.time!=='Действие'&&summonSpells14.some(spell=>spell.id===s.id))
    html+='<small>Длительное сотворение требует концентрации. Прежняя концентрация прекратится. Отсчитайте время за столом и примените заклинание в конце. Ритуал добавляет 10 минут.</small>'
  if(wardSpell14(d,s)){
    const w=d.ward
    html+=w.dormant?'<label class="attune row"><input type="checkbox" name="createWard14" checked>Создать магическую защиту · '+w.max+' хитов</label>':
      '<small>Магическая защита · '+w.left+' / '+w.max+'. Восстановится 2 хита за уровень заклинания, до максимума.</small>'
  }
  if(h.focus&&s.concentration&&!row.noConcentration){
    const all=methods.every(m=>duration14(s,m.level))
    const warning=all?'Предыдущая концентрация прекратится.':s.id==='major-image'?'Ячейка 6-го уровня и выше сохранит текущую концентрацию.':'Ячейка 5-го уровня и выше сохранит текущую концентрацию.'
    html+=notes(['Концентрация на «'+focusName14(h.focus.id)+'». '+warning])
  }
  if(restorations14.has(s.id)&&!warCaster){
    const choices=restorationChoices14(h,s.id)
    if(!choices.length)return html+'<small>На листе нет подходящих состояний. Учтите результат за столом.</small>'
    return html+'<label class="field">Что восстановить<select name="choice14">'+
      '<option value="">Другая цель или ручной учёт</option>'+
      choices.map(k=>'<option value="'+k+'">'+(k==='exhaustion'?'Моё истощение · '+h.exhaustion+' → '+(h.exhaustion-1):
        'Снять с себя · '+esc(conditions[k]))+'</option>').join('')+'</select></label>'
  }
  if(!fx)return html
  if(!warCaster&&!row.selfOnly&&!s.range.startsWith('На себя')){
    const armor=s.id==='mage-armor'&&d.worn
    html+='<label class="attune row"><input type="checkbox" name="self14" '+(armor?'disabled':'checked')+'>Я среди целей</label>'
    if(s.id==='invisibility'&&methods.some(m=>m.level>=3))
      html+='<label class="attune row"><input type="checkbox" name="allies14">Также на союзников · ячейка 3-го уровня и выше</label>'
    if(armor)html+='<small>На вас доспех. Сейчас можно выбрать только другую цель.</small>'
  }
  if(fx.choices&&!row.fixedChoice){
    const label=fx.flag==='enhance'?'Характеристика':fx.flag==='size'?'Размер':'Сопротивление урону'
    html+='<label class="field">'+label+'<span class="select"><select name="choice14">'+
      fx.choices.map(name=>'<option>'+esc(name)+'</option>').join('')+'</select>'+icon('chevron-down',15)+'</span></label>'
  }
  return html+'<small>'+esc(fx.text)+'</small>'
}
export function nextBeam14(source,spell,level,beam,beams){
  if(!(beam<beams))return ''
  return button('spellAttack14','Следующий луч · '+(beam+1)+'/'+beams,'dices','small',
    [source.id,spell.id,level].join('|'),'data-beam="'+(beam+1)+'"')
}
export function spellHit14(h,d,cast,critical){
  const {source,spell,level,beam=1}=cast
  const rolls=rollsFor14(d,source,spell,level)
  const i=rolls.findIndex(r=>r.critical)
  if(i<0||!spell.attack)return ''
  const r=rolls[i],value=[source.id,spell.id,level,i].join('|')
  const count=r.count*(critical?2:1)
  const expr=maximumDamage14(h,source.id,spell,level,i)?'максимум '+(r.sides*count+r.bonus):formula({...r,count})
  const attrs=(critical?'data-critical':'')+(r.beams?' data-beam="'+beam+'"':'')
  const hex=h.focus?.id==='hex'
  return '<h4>При попадании</h4><div class="row wrapRow">'+
    button('dice14',(critical?'Крит. урон':'Урон')+' · '+expr,'dice-5','small',value,attrs)+
    (hex?button('dice14',expr+' + Сглаз · '+(critical?2:1)+'к6','dice-5','small',value,attrs+' data-hex'):'')+'</div>'
}
export function castMenu14(h,d,sourceId,id,used,meta='',self,warCaster=false){
  const src=d.magic.sources.find(s=>s.id===sourceId)
  const row=src.spells.find(r=>r.spell.id===id),s=row.spell
  const allowed=methods14(d,row,warCaster)
  const level=used??s.level
  const canRoll=!warCaster||used!=null
  const rolls=canRoll?rollsFor14(d,src,s,level):[]
  const range=spellRange14(d,row,used!=null&&meta==='distant')
  const trigger=warCaster&&used==null&&allowed.length?'<label class="attune row"><input type="checkbox" name="provoked14">Вижу врага, который движением провоцирует атаку. Реакция доступна, враг в пределах дистанции и он единственная цель.</label>':''
  const reaction=warCaster?'<small>Боевой заклинатель · реакция вместо провоцированной атаки. Только по этому существу, включая все лучи и дротики.</small>':''
  return `<div class="stack cast14"><div class="row">${school14(s.school)}${spellLink(s)}</div>${info(src.label,'Сл '+src.dc+' · атака '+sign(src.attack))}
    <small>${esc(range.info)}</small>${notes([range.hint,warCaster?'':s.brief,row.hint])}
    ${reaction}
    ${used!=null?info('Применено',spellLevel({level}))+metaNote14(d,row,level,meta)+
      appliedPower(h,sourceId,s,level)+summonResult14(h,id)+
      (wardSpell14(d,s)&&!d.ward.dormant?info('Магическая защита',d.ward.left+' / '+d.ward.max):'')+
      utility14(s,used,meta,warCaster).map(([label,value])=>info(label,value)).join('')+controlMenu14(h,src,s,used)+
      (wordSpells14.has(id)?wordMenu14(h,d,src,s,used):enchantmentMenu14(h,d,src,s,used))+
      illusionMenu14(h,d,src,s,used)+investigationMenu14(h,d,src,s,used)+revivalMenu14(h,d,src,s,used)+
      healingOptions14(h,d,src,s,used,self)+harvestOptions14(h,d,src,s,used)+wildCastMenu14(h,d,sourceId,s):!d.canCast?'<p class="warning">'+(h.rage?'Во время ярости нельзя накладывать заклинания.':d.shape&&d.counts.druid<18?'Заклинания в диком облике доступны с 18-го уровня друида.':'Нельзя накладывать заклинания в текущем состоянии или доспехе.')+'</p>':
      silentOnly14(d,row)&&!canSubtle14(d)?'<p>Пузырьки · нельзя произнести вербальный компонент. Поможет «Неуловимое заклинание» за 1 очко чародейства.</p>':
      (silentOnly14(d,row)?'<small>Пузырьки · доступно только неуловимое заклинание.</small>':'')+
      (allowed.length?targetOptions(h,d,row,allowed,warCaster)+spellPower(h,d,src.id,s,allowed,warCaster):row.selfOnly&&id==='mage-armor'&&d.worn?'<small>Сначала снимите доспех.</small>':'')+
      metaMenu14(d,row,allowed,warCaster)+divinationMenu14(d,row,allowed)+trigger+
      (allowed.map(m=>button('use14',m.name+(m.max?' · '+m.left+' / '+m.max:''),'sparkles','',sourceId+'|'+id+'|'+m.key+(warCaster?'|war-caster':''))).join('')||'<p>Нет доступных ячеек или применений.</p>')}
    ${rolls.length?'<h3>Броски · '+spellLevel({level})+'</h3>':''}
    ${rolls.map((r,i)=>r.count?button('dice14',r.label+' · '+(used!=null&&maximumDamage14(h,src.id,s,level,i)?
      'максимум '+(r.sides*r.count+r.bonus):formula(r)),'dices','small',[sourceId,id,level,i].join('|')):info(r.label,r.bonus)).join('')}
    ${canRoll&&s.attack?button('spellAttack14','Бросок атаки '+sign(src.attack),'dices','small',[sourceId,id,level].join('|')):''}
    </div>`
}
function wardPanel14(d,paper){
  const w=d.ward
  if(!w)return ''
  const hint=w.dormant?'Наложите заклинание Ограждения 1-го уровня или выше, чтобы создать барьер.':
    'Барьер поглощает урон первым. Заклинания Ограждения восстанавливают по 2 хита за уровень.'
  return `<section class="ward14">
    <div class="between"><h3>${school14('Ограждение')} Магическая защита</h3><b>${w.left} / ${w.max}</b></div>
    <progress aria-label="Хиты барьера" max="${w.max}" value="${w.left}"></progress>
    <small>${hint}</small>
    ${d.effects.spellGuard?'<small>Сопротивление урону заклинаний и преимущество на спасброски против них. При получении урона отметьте его источник.</small>':''}
    ${!paper&&d.counts.wizard>=6?button('project14','Проецируемая защита','shield','small','',w.left&&d.canAct?'':'disabled'):''}
  </section>`
}
export function projectMenu14(d){
  return `<form class="stack"><p>Реакцией защитите видимое существо в пределах 30 футов. Барьер примет до ${d.ward.left} урона. Остаток союзник отмечает на своём листе.</p>
    <label class="field">Урон до сопротивлений союзника<input type="number" inputmode="numeric" name="amount" min="1" max="9999" step="1" required></label>
    ${button('project14','Поглотить урон','shield','primary','apply')}</form>`
}
function states(h,d,paper){
  const fatigue=['Нет','Помеха на проверки характеристик','Скорость вдвое ниже','Помеха на атаки и спасброски','Максимум хитов вдвое ниже','Скорость 0','Смерть']
  return `<section data-part="states" class="conditions"><h3>Состояния</h3>
    ${d.magic.sources.length?'':timers(h,paper)}
    ${d.sheep?'':paper?(h.rage?info('Ярость','Раундов осталось · '+h.rage):''):rageControls14(h,d)}
    ${h.martial.pin&&!paper?'<div class="stack"><small>'+(d.immuneConditions.has('restrained')?'Иммунитет к опутанности.':'Вы опутаны, пока удерживаете цель. Другие причины опутанности отмечайте отдельно.')+'</small>'+
      button('feat14','Борец · прекратить удержание','','small','grappler:contestRelease')+'</div>':''}
    ${paper?info('Истощение',h.exhaustion)+info('Состояния',[...d.conditions].map(k=>conditions[k]).join(', ')||'—'):
      (d.shape?.elemental?info('Истощение','Иммунитет к состоянию'):select('exhaustion','Истощение · эффекты накапливаются',h.exhaustion,fatigue.map((n,i)=>[i,i+' · '+n]),true))+
      '<div class="tabs">'+Object.entries(conditions).map(([k,label])=>button('condition14',label,'',h.conditions.includes(k)?'small picked':'small',k,'aria-pressed="'+h.conditions.includes(k)+'"'+(d.immuneConditions.has(k)&&!h.conditions.includes(k)?' disabled title="Иммунитет к состоянию"':''))).join('')+'</div>'}
    ${d.effects.spiderClimb?info('Лазание',d.climb+' фт. · стены и потолок'):''}
    ${d.wards.resist.length?info('Сопротивления',d.wards.resist.join(', ')):''}
    ${d.wards.immune.length?info('Иммунитет к урону',d.wards.immune.join(', ')):''}
    ${d.immuneConditions.size?info('Иммунитет к состояниям',[...d.immuneConditions].map(k=>conditions[k]).join(', ')):''}
    ${paper?info('Вдохновение',h.inspiration?'Да':'Нет'):button('inspire','Вдохновение','stars',h.inspiration?'picked':'', '', 'aria-pressed="'+h.inspiration+'"')}
  </section>`
}
function hitDice14(h,d){
  if(!d.canRest||!h.damage||d.shape)return ''
  const song=songDie14(d)&&!h.spent.song&&d.canAct&&!d.conditions.has('deafened')
  return d.resources.filter(r=>r.die&&r.left).map(r=>
    button('hitDie14','Лечение · к'+r.die+' '+sign(d.mods[2]),'heart','small',r.key)+
    (song?button('song14','Песнь отдыха · к'+r.die+' '+sign(d.mods[2])+' + к'+songDie14(d),'heart','small',r.key):'')).join('')
}
function sheepSheet14(h,d,paper){
  return `<div class="sheet classic14">
    <div class="sheetTop" data-part="top"><h2>${esc(nameOf(h))} · Овца</h2>
      <p>Превращение · Маленький зверь · ${timeLeft14(h.wild.effects[77])}</p>
      ${combat(d,h,!paper)}
      ${info('Хиты героя',(d.hp-h.damage)+' / '+d.hp)}
      <small>Нельзя говорить, накладывать заклинания и использовать снаряжение. При 0 хитов вы возвращаетесь в прежний облик. Оставшийся урон переносится.</small>
    </div>
    <div class="sheetColumns">
      <div class="sheetColumn">
        <section data-part="checks"><h3>Характеристики овцы</h3>${attributes(d)}
          <h3>Спасброски</h3><div class="tabs">${short.map((k,i)=>button('saveRoll',k+' '+sign(d.saves[i]),'','small',i)).join('')}</div>
          <small>Устойчивость · преимущество на спасброски Силы и Ловкости против сбивания с ног.</small>
        </section>
        <section data-part="skills"><h3>Навыки</h3>${skillList(d,paper)}</section>
      </div>
      <div class="sheetColumn">
        ${counters(h,d,paper)}
        <section data-part="magic"><h3>Время и концентрация</h3>${timers(h,paper)}</section>
        ${wildControls14(h,d,paper)}${states(h,d,paper)}
      </div>
    </div>
  </div>`
}

export function sheet(h,d,paper=false,withAbilities=true){
  if(d.sheep)return sheepSheet14(h,d,paper)
  const lineage=d.r.sub[h.line]
  const profile=[link('14/race/'+d.r.id),lineage?.source?link(lineageKey14(d.r,lineage),withBook(lineage)):
    lineage?.id==='standard'&&d.r.id!=='human'?'':esc(lineage?.name),...d.jobs.flatMap(j=>[link('14/class/'+j.id,j.c.name+' '+j.levels),j.sub&&subLink(j)])].filter(Boolean)
  const contact=paper?'<div class="portrait">'+portrait(h)+'</div>':`<button class="portrait" data-action="edit" aria-label="Изменить портрет">${portrait(h)}</button>`
  const edit=(step,title)=>paper?'':ib('step','pencil',title,step)
  return `<div class="sheet classic14">
    <div class="sheetTop" data-part="top"><div class="profile">${contact}<div>
      <h2>${paper?esc(nameOf(h)):button('edit',nameOf(h),'pencil','plain hero-name')}</h2>
      <p>5e14 · ${profile.join(' · ')}</p>${info('Бонус владения',sign(d.pb)+' · '+h.experience+' опыта')}</div></div>
      ${combat(d,h,!paper)}
      <div class="passive">${['Пассивное Восприятие','Проницательность','Анализ'].map((s,i)=>`<div><span>${s}</span><b>${d.passive[i]}</b></div>`).join('')}</div>
    </div>
    <div class="sheetColumns">
      <div class="sheetColumn">
        <section data-part="checks">${title('Характеристики',edit(3,'Характеристики и черты'),'h3')}${attributes(d)}
          <h3>Спасброски</h3><div class="tabs">${short.map((k,i)=>button('saveRoll',k+' '+sign(d.saves[i]),'',d.saveProfs.includes(i)?'small trainedSave':'small',i)).join('')}</div>
        </section>
        <section data-part="skills">${title('Навыки',edit(4,'Владения'),'h3')}${skillList(d,paper)}</section>
        <section data-part="origin">${title('Происхождение',edit(0,'Сменить расу'),'h3')}${lineage?.source?link(lineageKey14(d.r,lineage),withBook(lineage)):link('14/race/'+d.r.id)}${notes([lineage?.brief])}
          ${d.origin.raceTraits?info('Размер',d.origin.size)+(d.dark?info('Тёмное зрение',d.dark+' фт.'):'')+
            (d.fly!=null?info('Полёт',d.fly+' фт.'):d.origin.fly&&!d.shape?info('Полёт','Мешает доспех'):'')+
            (d.swim!=null?info('Плавание',d.swim+' фт.'):'')+
            (d.climb!=null&&!d.effects.spiderClimb?info('Лазание',d.climb+' фт.'):'')+
            raceTraits(d,paper,withAbilities):''}
          ${link('14/bg/'+d.b.id,d.origin.variant?.name||d.b.name)}${notes([d.origin.variant?.brief||d.b.brief,...d.origin.details||[]])}${bonusFeatLinks(d.b)}${training(d)}</section>
      </div>
      <div class="sheetDuo">
        <div class="sheetColumn">
          <section data-part="attacks">${title('Атаки',info('За действие',d.maxAttacks),'h3')}
            ${!d.attacks.length&&d.shape?'<small>У этого облика нет собственных атак.</small>':''}
            ${d.effects.dual&&!d.shape?'<small>По оружию в каждой руке · +1 КЗ. Бонус «Дуэлянта» не применяется.</small>':''}
            ${d.attacks.map((a,i)=>`<div class="list14"><div>${a.item?gearLink(a.item):esc(a.name)}<small>${a.mode?esc(a.mode)+' · ':a.thrown?'Метание · ':a.name.endsWith('двумя руками')?'Двумя руками · ':''}${esc(a.type)} · ${a.trained?short[a.stat]:'без владения'}${a.shots&&d.maxAttacks>1?' · выстрелов за действие '+a.shots:''}</small></div>
              <div class="row">${a.web14&&a.blocked?'<small>Паутина перезаряжается</small>':a.blocked?(paper?(d.shield?'Снимите щит':'Освободите руку'):button('step',d.shield?'Снимите щит':'Освободите руку','shield','small',6)):
                button('attack',sign(a.attack),'dices','small',i,'aria-description="Бросок атаки"')+(/[кd]/.test(a.damage)?button('damageRoll',a.damage,'','small',i):esc(a.damage))}</div></div>`).join('')}
            ${d.counts.paladin>=11?'<small>Улучшенная божественная кара · к урону рукопашного оружия автоматически добавляется 1к8 излучением, в том числе при метании.</small>':''}
            ${d.sneak?button('sneak14','Скрытая атака · '+d.sneak+'к6','dice-5','small'):''}
            ${paper?maneuverSheet14(h,d,true):smiteButton14(h,d)+actions14(h,d)}
            ${featControls14(h,d,paper)}
          </section>
          ${sheetMagic(h,d,paper)}${pinnedRules(h,guide14,paper)}
          <section data-part="features">${title('Умения и черты',edit(1,'Изменить класс'),'h3')}
            ${d.feats.map(f=>link('14/feats/'+f.id)+(paper&&withAbilities?notes([f.brief]):'')).join(' ')}
            ${d.jobs.map(j=>'<h4>'+j.c.name+' · '+j.levels+' ур.</h4>'+(paper?j.features.map(([l,name,brief])=>info(name,withAbilities?brief:l+' ур.')).join(''):features(j))).join('')}
            ${d.choices.map(g=>info(g.label,g.value)).join('')}
          </section>
        </div>
        <div class="sheetColumn">
          ${wardPanel14(d,paper)}${draconicControls14(h,d,paper)}${alchemyControls14(h,d,paper)}${stoneControls14(h,d,paper)}${shapeControls14(h,d,paper)}
          ${wildControls14(h,d,paper)}
          ${controlPanel14(h,paper)}${conjurationControls14(h,d,paper)}${enchantmentControls14(h,d,paper)}${illusionControls14(h,d,paper)}
          ${divineControls14(h,d,paper)}${talents14(h,d,paper)}${undeadControls14(h,d,paper)}${supportControls14(h,d,paper)}
          ${servantControls14(h,d,paper)}
          ${counters(h,d,paper,paper?'':recoveryActions14(h,d)+hitDice14(h,d))}
          ${states(h,d,paper)}
          <section data-part="inventory">${title('Инвентарь',edit(6,'Снаряжение и лавка'),'h3')}
            ${info('Надето',(d.worn?.name||'Без доспеха')+(d.shield?', щит':''))}${info('Кошелёк',d.gold+' ЗМ')}
            ${inventory(d,paper)}${info('От предыстории',d.origin.gear.join(', '))}${notes([h.inventory])}</section>
          <section data-part="notes">${title('Заметки',edit(7,'Личность и опыт'),'h3')}
            ${notes([h.notes])}${paper?notes([h.journal]):textField(h,'journal','Дневник','События сессии…',true)}
            ${h.player?info('Игрок',h.player):''}${notes([h.alignment,h.appearance])}
            ${Object.entries(physical).map(([k,label])=>h[k]?info(label,h[k]):'').join('')}
            ${notes([h.hook,h.reason,h.past,h.weakness])}
          </section>
        </div>
      </div>
    </div>
  </div>`
}
