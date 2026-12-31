import {roles,skills} from './cp2020-data.js'
import {askCPCheck} from './cp2020-check-views.js'
import {fumbleHint} from './cp2020-fumbles.js'
import {stats,zones,budgets,limits,textLimits,choiceOptions,skillBase,checkCP,quickStats,lifeThemes} from './cp2020.js'
import {esc,button,ib,option,select,icon,portrait,nameOf,textField,stepNav as steps} from './views.js'
import {inventory} from './cp2020-market-views.js'
import {neuralSummary} from './cp2020-neural-views.js'
import {styles} from './cp2020-martial.js'
import {careSummary} from './cp2020-care-views.js'
import {drugSummary} from './cp2020-drug-views.js'
import {permanentDamage} from './cp2020-conditions.js'
import {ldlSummary} from './cp2020-ldl-views.js'
import {netSummary} from './cp2020-net-effect-views.js'
import {softwareSummary} from './cp2020-software-views.js'
import {earnedLevels} from './cp2020-training.js'
import {trainingSummary} from './cp2020-training-views.js'
import {incomeSummary} from './cp2020-income-views.js'
import {reputationSummary} from './cp2020-reputation-views.js'
import {ukLocations,ukRestrictions,ukRecordNote} from './cp2020-uk.js'
import {gwLink} from './cp2020-greenwar-views.js'
import {vegasPlaces,vegasStarts} from './cp2020-vegas-guide.js'
import {europe} from './cp2020-europe-views.js'
import {northwest} from './cp2020-northwest-views.js'
import {nightcity} from './cp2020-nightcity-views.js'
import {eurotour} from './cp2020-eurotour-views.js'
export {lifePath} from './cp2020-lifepath-views.js'
export {hitDialog} from './cp2020-hit-views.js'
export {meleeDialog} from './cp2020-melee-views.js'
export {careDialog,traumaDialog} from './cp2020-care-views.js'
export {surgeryDialog} from './cp2020-surgery-views.js'
export {medicalBillDialog} from './cp2020-medical-bill-views.js'
export {drugsDialog} from './cp2020-drug-views.js'
export {pharmacyDialog} from './cp2020-pharmacy-views.js'
export {netDialog} from './cp2020-net-views.js'
export {softwareDialog} from './cp2020-software-views.js'
export {fortressDialog} from './cp2020-fortress-views.js'
export {ldlDialog} from './cp2020-ldl-views.js'
export {effectsDialog} from './cp2020-net-effect-views.js'
export {deckDialog} from './cp2020-deck-views.js'
export {trainingDialog} from './cp2020-training-views.js'
export {neuralDialog} from './cp2020-neural-views.js'
export {incomeDialog,livingDialog} from './cp2020-income-views.js'
export {reputationDialog} from './cp2020-reputation-views.js'
export {vehicleDialog} from './cp2020-driving-views.js'
export {areaDialog} from './cp2020-area-views.js'
export {shooting} from './cp2020-shooting-views.js'
export {tourJournal} from './cp2020-eurotour-views.js'
export {tourReferee} from './cp2020-eurotour-referee-views.js'
export {dataTerm} from './cp2020-nightcity-terminal-views.js'
export {cityReferee} from './cp2020-nightcity-referee-views.js'
import {coldEffects} from './cp2020-northwest.js'
export {snowmobile} from './cp2020-northwest-views.js'
export {northReferee} from './cp2020-northwest-referee-views.js'
export {europeTools,europeLife} from './cp2020-europe-views.js'
export {vegasReferee} from './cp2020-vegas-views.js'
export {greenwar} from './cp2020-greenwar-views.js'
export {marketAction} from './cp2020-market-views.js'

const labels={0:'Роль',1:'Характеристики',2:'Профессия',3:'Другие навыки',4:'Жизненный путь',5:'Снаряжение',8:'Лист персонажа'}
const symbols={0:'scan-face',1:'chart-column',2:'target',3:'graduation-cap',4:'map',5:'backpack',8:'scroll-text'}
const roleIcons={solo:'target',rockerboy:'zap',medtech:'heart-pulse',techie:'hammer',netrunner:'binary',cop:'shield',media:'eye',corporate:'landmark',fixer:'hand-coins',nomad:'car'}
const pools={stats:'Очки персонажа',career:'Очки профессии',pickup:'Приобретаемые навыки'}
const range=(min,max)=>Array.from({length:max-min+1},(_,i)=>min+i)
const read=(key,label)=>button('read',label,'book-open','plain cpRead','cp2020/'+key)
const info=(id,label)=>ib('read','info',label,'cp2020/skill/'+id)
const parts=[['top','Профиль','scan-face'],['checks','Проверки','dices'],['wounds','Ранения','heart-pulse'],['equipment','Снаряжение','backpack'],['history','История','notebook-pen']]
export const sheetNav=()=>'<div id="jumpLinks">'+parts.map(([key,label,ic])=>button('jump',label,ic,'plain',key)).join('')+'</div>'
export const stepNav=active=>steps(active,labels,symbols)
export const introActions=playing=>(playing?button('print','Печать / PDF','printer','glass'):button('import','Импорт JSON','upload','glass'))+
  button('cpReport','Проверить персонажа','badge-check','glass')+button('export','Экспорт','download','glass')

function meter(d,key){
  const [used,max]=d.budgets[key],delta=max-used
  return `<div class="cpMeter ${delta<0?'cpOver':''}"><div class="between"><span>${pools[key]}</span><b>${used} / ${max}</b></div>
    <progress max="${max}" value="${Math.min(max,used)}" aria-label="${pools[key]}"></progress>
    <small>${delta<0?'Перерасход · '+(-delta):delta?'Осталось · '+delta:'Распределено'}</small></div>`
}
const meters=d=>Object.keys(pools).map(key=>meter(d,key)).join('')
const warnings=d=>d.issues.map(t=>`<p class="cpAlert">${esc(t)}</p>`).join('')
const derived=(h,d)=>`<div class="cpMetrics">${[
  ['Бег',d.run+' м'],['Прыжок',d.jump+' м'],['Нести',d.carry+' кг'],['Поднять',d.lift+' кг'],['СПАС',d.current.body],['МТЕЛ',d.btm?'−'+d.btm:0],
  ['Инициатива','+'+d.initiative],['Человечность',d.humanity],['Эмпатия',d.current.emp+' / '+h.stats.emp]
].map(([label,v])=>`<div><small>${label}</small><b>${v}</b></div>`).join('')}</div>`
const profile=(h,d)=>`<div class="cpIdentity"><div class="portrait">${portrait(h)}</div>
  <div><div class="hero-name"><span>${esc(nameOf(h))}</span></div><div>${d.role.name} · ${skills[d.special].name} +${d.rank}</div></div></div>`
export function summary(h,d){
  return `<div class="cpSummary">${profile(h,d)}${meters(d)}${derived(h,d)}${button('step','Открыть лист','scroll-text','wide',8)}</div>`
}
function roleStep(h,d){
  return `<div class="cpPersonal">${textField(h,'name','Прозвище','Имя на улице')}
    ${button('portrait',h.portrait?'Сменить фото':'Портрет','image-plus')}
    ${h.portrait?ib('resetPortrait','trash-2','Удалить фото'):''}</div>
    <div class="cpRoles">${Object.entries(roles).map(([id,r])=>`<button data-action="cpRole" data-value="${id}" aria-pressed="${id===h.role}">
      ${icon(roleIcons[id],23)}<span><b>${r.name}</b><small>${skills[r.skills[0]].name}</small></span>${id===h.role?icon('check'):''}</button>`).join('')}</div>
    <div class="cpInset"><div class="between wrapRow"><h3>${d.role.name}</h3>${read('role/'+h.role,'Подробнее о роли')}</div>
      <p>${d.role.brief}</p><strong>${skills[d.special].name}</strong><p>${skills[d.special].text}</p></div>`
}
function number(h,key,label){
  const [min,max]=limits[key]
  const step=key==='money'?0.01:key==='loss'?0.5:1
  return `<label class="field"><span>${label}</span><input type="number" inputmode="${step===1?'numeric':'decimal'}" step="${step}" min="${min}" max="${max}" data-cp-number="${key}" value="${key==='age'&&!h.age?'':h[key]}"></label>`
}
function statStep(h,d){
  return `<div class="between wrapRow">${select('budget','Бюджет',h.budget,range(...limits.budget).map(n=>[n,n+' очков'+(budgets.includes(n)?' ★':'')]),true)}
    ${button('cpBudget','Бросить 9к10','dices')}${button('cpQuick','Быстрый способ','shuffle')}${read('rule/budget','Способы создания')}</div>
    ${meter(d,'stats')}
    <div class="cpStats">${Object.entries(stats).map(([id,s])=>select('stats.'+id,s.name+' · '+s.short,h.stats[id],range(2,10),true)).join('')}</div>
    <p>★ Бюджеты из книги. Каждая характеристика от 2 до 10. ИНТ и РЕФ дают ${d.budgets.pickup[1]} очк. на приобретаемые навыки.</p>
    ${derived(h,d)}`
}
function choices(h){
  const list=h.choices[h.role]
  if(!list)return ''
  const options=choiceOptions(h.role)
  const media=h.role==='media'
  return `<div class="cpChoices">${media?'<p>В переводе на с. 44 у Медиа девять навыков. Согласуйте десятый с Рефери.</p>':''}
    ${list.map((key,i)=>select('choice.'+i,media?'Десятый навык':h.role==='solo'?'Рукопашный бой':'ТЕХ · выбор '+(i+1),key,
      [...(media?[['','Не выбран']]:[]),...options.map(k=>[k,skills[k].name,k!==key&&list.includes(k)])])).join('')}</div>`
}
function skillRow(h,d,id){
  const s=skills[id],rank=h.ranks[id]||0
  const earned=earnedLevels(h,id)
  const row=`<div class="cpRank ${s.special?'cpSpecial':''}">${info(id,s.name)}
    <label><span>${s.name}<small>${s.stat?stats[s.stat].short+' · база '+skillBase(h,d,id):'Пассивная способность'}${d.neural.applied[id==='martialArts'?h.school:id]?' · чип +'+d.ranks[id]:''}${earned?' · +'+earned+' за ОУ':''}</small></span>
    <select data-key="ranks.${id}" data-number aria-label="${s.name}">${range(earned,10).map(i=>option(i,'+'+i,rank)).join('')}</select></label></div>`
  if(id!=='martialArts')return row
  if(earned)return `<div class="cpSchool">${row}<small>Основная школа · ${styles[h.school].name}. После повышения за ОУ школа закреплена.</small></div>`
  const schools=Object.entries(styles).map(([key,s])=>[key,s.name+' · ОУ ×'+s.factor,!!h.extraStyles[key]])
  return `<div class="cpSchool">${row}${select('school','Основная школа',h.school,[['','Не выбрана'],...schools])}</div>`
}
function extraSchools(h){
  const count=Object.keys(h.extraStyles).length
  return `<details data-cp-group="schools"><summary>Другие школы · ${count}${icon('chevron-down')}</summary>
    <p>Стартовые уровни каждой школы расходуют очки приобретаемых навыков. Повышения за ОУ учитываются отдельно.</p>
    <div class="cpRanks">${Object.entries(styles).filter(([id])=>id!==h.school).map(([id,s])=>{
      const earned=earnedLevels(h,id)
      return select('extraStyles.'+id,s.name+' · ОУ ×'+s.factor+(earned?' · +'+earned+' за ОУ':''),h.extraStyles[id]||0,range(earned,10).map(n=>[n,'+'+n]),true)
    }).join('')}</div>${read('rule/martialArts','Бонусы школ')}</details>`
}
function skillStep(h,d,pickup){
  const key=pickup?'pickup':'career'
  const list=ids=>`<div class="cpRanks">${ids.map(id=>skillRow(h,d,id)).join('')}</div>`
  return `<div class="between wrapRow">${read('rule/'+key,pickup?'ИНТ + РЕФ':'Профессиональные навыки')}
    <span>${d.role.name} · ${pickup?'Приобретаемые навыки':'Профессия'}</span></div>
    ${meter(d,key)}
    ${pickup?`<p>Здесь только навыки вне профессии. Выберите характеристику, чтобы увидеть список.</p>
      ${Object.entries(stats).map(([id,s])=>{
        const group=d.pickup.filter(k=>skills[k].stat===id)
        if(!group.length)return ''
        return `<details data-cp-group="${id}"><summary>${s.name} · ${group.filter(k=>h.ranks[k]).length} из ${group.length}${icon('chevron-down')}</summary>${list(group)}${id==='ref'?extraSchools(h):''}</details>`
      }).join('')}`:choices(h)+list(d.career)+`<p>При смене роли уровни сохраняются. Очки перераспределяются между двумя списками. Учитывается особая способность только текущей роли.</p>`}
    ${warnings(d)}`
}
const areas={style:['Стиль','Одежда, причёска, приметы и родной язык'],background:['Происхождение и характер','Семья, ценности, кого вы защищаете'],events:['Жизненные события','Друзья, враги, любовь, удачи и потери по годам'],
  gear:['Оружие и снаряжение · записи','Патроны, расходники и другое имущество'],chrome:['Кибернетика · записи','Слоты, требования и особые эффекты'],notes:['Заметки','Контакты, цели, долги и специализации навыков']}
const area=(h,key)=>textField(h,key,...areas[key],true,textLimits[key])
const ukOptions=[['','Место не выбрано'],...[...ukLocations].map(([id,p])=>[id,p.name]).sort((a,b)=>a[1].localeCompare(b[1],'ru'))]
function britain(h,print=false){
  const place=ukLocations.get(h.ukPlace)
  const summary=place?place.name+' · '+place.code:'Великобритания'
  const rules=place?Object.values(ukRestrictions(place.code)).join(' '):''
  if(print)return place||h.ukRecord?`<h4>${esc(summary)}</h4><p>СУС · ${h.ukRecord}. ${esc(rules)}</p>`:''
  return `<details data-cp-group="uk" class="cpUK"${place?' open':''}>
    <summary>${esc(place?'Великобритания · '+summary:'Великобритания · местные правила')}${icon('chevron-down')}</summary>
    <div class="cpFields">
      ${select('ukPlace','Место действия',h.ukPlace,ukOptions)}
      ${place?`<div class="cpInset"><strong>Код преступлений · ${esc(place.code)}</strong><p>${esc(rules)}</p>${read('uk/'+place.article,'О месте')}</div>`:''}
      <div class="row wrapRow">${read('uk/entry','Въезд и валюта')}${read('uk/code','Как читать код')}</div>
      ${number(h,'ukRecord','Счёт уголовных судимостей (СУС)')}
      <small id="cpUKRecord" role="status">${ukRecordNote(h.ukRecord)}</small>
      ${read('uk/convictions','Группы преступлений')}
    </div></details>`
}
const vegasOptions=[['','Место не выбрано'],...[...vegasPlaces].map(([key,p])=>[key,p.name])]
function vegas(h,print=false){
  const place=vegasPlaces.get(h.vegasPlace)
  if(print)return place?`<h4>Лас-Вегас · ${esc(place.name)}</h4><p>${esc(place.brief)}</p>`:''
  const [title,brief]=vegasStarts[h.role]
  return `<details data-cp-group="vegas" class="cpVegas"${place?' open':''}>
    <summary>Лас-Вегас · ${place?esc(place.name):'«Все рушится»'}${icon('chevron-down')}</summary>
    <div class="cpFields">
      ${select('vegasPlace','Район или номер на карте',h.vegasPlace,vegasOptions)}
      ${place?`<p>${esc(place.brief)}</p>`:''}
      <div class="row wrapRow">${place&&place.article!=='map'?read('vegas/'+place.article,'О месте'):read('vegas/city','О городе')}${read('vegas/map','Указатель к карте')}</div>
      <div class="cpInset"><strong>${roles[h.role].name} · ${esc(title)}</strong><p>${esc(brief)}</p>
        <div class="row wrapRow">${read('vegas/start-'+h.role,'Зацепка для роли')}
        ${h.background.includes(brief)?'<small>Уже в предыстории</small>':button('cpVegasStart','Добавить в предысторию','plus','small')}</div></div>
      ${button('cpVegasReferee','Рефери · спойлеры','book-marked')}
    </div></details>`
}
const campaigns=(h,print=false,d)=>europe(h,print)+britain(h,print)+gwLink(h,print)+vegas(h,print)+northwest(h,print)+nightcity(h,print)+eurotour(h,print,d)
const lifeButton=()=>button('cpLife','Составить жизненный путь','map')
const repButton=()=>button('cpReputation','Репутация','award')
const walletButtons=()=>'<div class="cpPair">'+button('cpIncome','Доходы','hand-coins')+button('cpLiving','Расходы','coins')+'</div>'
function history(h){
  return `<div class="cpFields"><div class="cpStats">${number(h,'age','Возраст')}${number(h,'reputation','Репутация')}${number(h,'ip','Очки улучшения')}</div>
    <div class="row wrapRow">${button('cpAge','Возраст · 2к6 + 16','dices')}${read('rule/lifepath','Как составить жизненный путь')}</div>
    <div class="row wrapRow">${lifeButton()}${repButton()}</div>
    ${campaigns(h)}${area(h,'style')}${area(h,'background')}${area(h,'events')}
    ${button('cpEvents','Добавить темы по годам','dices')}
    <small>Только темы без подробностей · по 1к10 за каждый год после 16 лет. Они добавятся в конец записи.</small></div>`
}
function armorEditor(h,d){
  return `<div id="cpProtection">${protection(h,d)}</div>
    <details><summary>Изменить SP вручную ${icon('chevron-down')}</summary>
    <small>Число заменяет расчёт для одной зоны. Для пробитой брони укажите 0. Очистите поле, чтобы вернуть автоматический расчёт.</small>
    <div class="cpStats">${Object.entries(zones).map(([k,label])=>`<label class="field"><span>${label}</span><input type="number" min="0" max="999" inputmode="numeric" data-cp-number="armor.${k}" placeholder="Авто · ${d.armor.sp[k]}" value="${h.armor[k]??''}"></label>`).join('')}</div></details>`
}
function equipment(h,d){
  return `<div class="cpFields"><div class="between wrapRow"><b>${d.salary?'Заработок · '+d.salary+' eb/мес.':'Выберите уровень особой способности для расчёта дохода'}</b>${read('rule/income','Начальный фонд')}</div>
    ${walletButtons()}
    <div class="cpPair">${number(h,'money','Наличные, eb')}${number(h,'loss','Потери вручную')}</div>
    <small>Потеря Человечности · <b id="cpLoss">${d.loss}</b>. Вручную укажите только потери вне каталога.</small>
    <div class="row wrapRow">${read('rule/humanity','Эмпатия и импланты')}${read('rule/sponsor','Закончились деньги?')}</div>
    ${inventory(h,false,d.neural)}
    <div class="between wrapRow"><h3>Броня · SP</h3>${read('rule/armor','Слои и утяжеление')}</div>
    ${armorEditor(h,d)}
    ${area(h,'gear')}${area(h,'chrome')}</div>`
}
export function editor(h,d,{step}){
  if(step===8)return sheet(h,d)
  const content=[roleStep,statStep,skillStep,(h,d)=>skillStep(h,d,true),history,equipment][step](h,d)
  const next=step===5?8:step+1
  return `<div class="cpBuilder"><div class="between"><h2>${labels[step]}</h2><small>${step+1} / 6</small></div>${content}
    <div class="between bottom">${step?button('step','Назад','arrow-left','',step-1):button('reference','Справочник','book-open','plain')}
    ${button('step',labels[next],'arrow-right','primary next',next)}</div></div>`
}
function attributes(h,d,print){
  return `<div class="cpAttributes">${Object.entries(stats).map(([id,s])=>{
    const v=d.current[id],label=s.name+' · '+v+(h.stats[id]===v?'':' · при создании '+h.stats[id])
    const cell=`<small>${s.short}</small><b>${v}${h.stats[id]===v?'':' / '+h.stats[id]}</b>`
    return print?'<div>'+cell+'</div>':`<button data-action="cpRoll" data-value="${id}" aria-label="${label}" title="${label}">${cell}</button>`
  }).join('')}</div>`
}
function checks(h,d,print){
  const list=[...d.career,...d.pickup.filter(id=>d.ranks[id]||d.bonuses[id])]
  const extras=Object.keys(d.schools).filter(id=>id!==h.school)
  return `<div class="cpChecks">${[...list,...extras].map(id=>{
    const extra=Object.hasOwn(d.schools,id)
    const school=extra?id:id==='martialArts'?h.school:''
    const s=skills[extra?'martialArts':id],base=extra?d.current.ref+d.schools[id]:skillBase(h,d,id)
    const rank=extra?d.schools[id]:d.ranks[id]||0,chip=d.neural.applied[school||id]
    const own=(extra?h.extraStyles[id]:h.ranks[id])||0
    const name=school?styles[school].name:s.name+(chip?.topic?' · '+esc(chip.topic):'')
    const row=`<span>${name} <small>${chip?'чип +'+rank+' · свой +'+own:'+'+rank}</small></span><b>${s.stat?stats[s.stat].short+' · '+base:'Пассивно'}</b>`
    return print?'<div>'+row+'</div>':`<button data-action="${school?'cpMelee':s.stat?'cpRoll':'read'}" data-value="${school||(s.stat?id:'cp2020/skill/'+id)}">${row}</button>`
  }).join('')}</div>`
}
const printed=(h,key)=>h[key]?`<h4>${areas[key][0]}</h4><p class="cpText">${esc(h[key])}</p>`:''
export function protection(h,d){
  return `<div class="cpMetrics">${Object.entries(zones).map(([id,label])=>`<div><small>${label}</small><b>${d.protection[id]}</b>${h.armor[id]!=null?'<small>Вручную</small>':''}</div>`).join('')}</div>
    <small>ЗУ · ${d.armor.ev}${d.armor.penalty?' (за слои '+d.armor.penalty+')':''} · Текущие РЕФ ${d.current.ref} · при создании ${h.stats.ref}</small>`
}
function section(id,title,content,edit){
  return `<section data-part="${id}"><div class="between"><h3>${title}</h3>${edit==null?'':ib('step','pencil','Изменить · '+title,edit)}</div>${content}</section>`
}
export function sheet(h,d,print=false){
  const resources=`<p>Удача ${d.luck} / ${h.stats.luck} · Репутация ${h.reputation} · ОУ ${h.ip} · <span ${print?'':'id="cpBalance"'}>${h.money.toLocaleString('ru-RU')}</span> eb</p>`
  const head=profile(h,d)+resources
  const ability=`<p><b>${skills[d.special].name}.</b> ${skills[d.special].text}</p>`
  const care=careSummary(h)
  const injury=`<p>${d.wound} · ${h.wounds} / 40${care?'<br>'+esc(care):''}</p>`+drugSummary(h.drugs)
  const stun=d.stun===null?'Иммунитет к оглушению и шоку':'Оглушение ≤ '+d.stun
  if(print)return `<div class="sheet cpPrint"><h2>Cyberpunk 2020</h2>${head}${reputationSummary(h)}${incomeSummary(h)}${attributes(h,d,true)}${derived(h,d)}${ability}
    <h3>Профессиональные и приобретённые навыки</h3>${checks(h,d,true)}${neuralSummary(d.neural,true)}${trainingSummary(h)}
    <h3>Ранения и броня</h3>${injury}<p>${stun}${d.death===null?'':' · Смерть ≤ '+d.death} · Потеря человечности ${d.loss}</p>
    ${protection(h,d)}${ldlSummary(h.ldl)}${softwareSummary(h)}${netSummary(h.netLog,true)}<h3>Снаряжение и жизненный путь</h3>${inventory(h,true)}
    <div class="cpPrintedNotes">${h.age?'Возраст · '+h.age:''}${campaigns(h,true)}${Object.keys(areas).map(k=>printed(h,k)).join('')}</div></div>`
  const config=`<div class="cpPair">
    <label class="field"><span>Сложность</span><select id="cpDifficulty">${[10,15,20,25,30].map((n,i)=>option(n,n+' · '+['Легко','Средне','Сложно','Очень сложно','Почти невозможно'][i],15)).join('')}</select></label>
    <label class="field"><span>Потратить удачу</span><select id="cpSpend">${range(0,d.luck).map(n=>option(n,n+' из '+d.luck,0)).join('')}</select></label>
    <label class="field"><span>Добавить к сложности</span><input id="cpDifficultyMod" type="number" min="0" step="1" inputmode="numeric" value="0"></label>
    ${read('rule/difficulties','Модификаторы сложности')}</div>`
  const roll=(key,label)=>button('cpRoll',label,'dices','',key)
  const status=`<div class="cpActions">${roll('initiative','Инициатива +'+d.initiative)}${button('cpLuck','Восстановить удачу','clover','','',h.luckSpent?'':'disabled')}
    ${neuralSummary(d.neural)}
    ${button('cpTrain','Развитие навыков','graduation-cap')}${repButton()}
    ${h.role==='netrunner'?button('cpDeck','Кибердека','binary')+button('cpSoftware','Создание программ','binary')+button('cpNet','Нетраннинг','dices')+button('cpLDL','Карта Сети','map'):''}
    ${h.role==='netrunner'&&h.netLog?button('cpNetEffects','Эффекты · раунд '+h.netLog.round,'binary'):''}
    ${button('cpFortress','Рефери · крепость данных','book-marked','small plain')}</div>`
  const saves=`<div class="cpActions">${d.stun===null?stun:roll('stun',stun)}${d.death!==null?roll('death','Смерть ≤ '+d.death):''}</div>`
  const damage=`<div class="cpActions">${button('cpMelee','Ближний бой','dices')}${button('cpArea','Урон по площади','dices')}
    ${button('cpVehicle','Транспорт','compass')}${button('cpHit','Рассчитать попадание','dices')}
    ${read('rule/round','Действия в раунде')}${read('rule/hit','Правила урона')}</div>`+
    select('wounds','Полученный урон после брони и МТЕЛ',h.wounds,range(permanentDamage(h),40),true)+injury+saves+
    `<div class="cpActions">${h.wounds>permanentDamage(h)?button('cpCare','Лечение','heart-pulse'):''}${button('cpTrauma','Trauma Team','heart-pulse')}
    ${button('cpSurgery','Плановая операция','dices')}${button('cpMedicalBill','Медицинский счёт','hand-coins')}
    ${button('cpDrugs','Препараты','heart-pulse')}</div>`+
    `<p>Штрафы от ранений уже учтены в характеристиках и проверках.</p>${read('rule/wounds','Последствия ранений')}
    ${h.nwCold?'<p class="cpAlert">Холод · '+esc(coldEffects(h.nwCold).text)+'</p>':''}
    <h4>Броня · SP</h4>${armorEditor(h,d)}${read('rule/armor','Слои и утяжеление')}`
  const gear=`${number(h,'money','Наличные, eb')}${walletButtons()}
    <p>Потеря Человечности · ${d.loss} (вручную ${h.loss})</p>${read('rule/humanity','Эмпатия и импланты')}`+inventory(h,false,d.neural)+area(h,'gear')+area(h,'chrome')
  const historyText=`<div class="cpActions">${h.age?'Возраст · '+h.age:''}${lifeButton()}</div>`+campaigns(h,false,d)+['style','background','events'].map(k=>printed(h,k)).join('')+area(h,'notes')
  return `<div class="sheet cpSheet"><div data-part="top" class="cpTop">${profile(h,d)}<div>${resources}${status}</div>${ib('step','pencil','Изменить профиль',0)}</div>
    <div class="cpColumns"><div>${section('checks','Проверки',config+attributes(h,d)+read('rule/check','Правила проверок')+ability+checks(h,d),2)}
      ${section('history','Жизненный путь',historyText,4)}</div>
      <div>${section('wounds','Состояние',derived(h,d)+damage)}${section('equipment','Снаряжение',gear,5)}</div></div></div>`
}

export function action(h,d,target,{askDice,show,render,toast}){
  const {action,value:id}=target.dataset
  if(action==='cpReport'){
    const complete=!d.issues.length&&Object.values(d.budgets).every(([used,max])=>used===max)
    return show('Проверка · Cyberpunk 2020',meters(d)+warnings(d)+
      (complete?'<p>Все три запаса очков распределены.</p>':'<p>Черновик сохранится и с незавершённым распределением.</p>'))
  }
  if(action==='cpLuck'){h.luckSpent=0;return render()}
  if(action==='cpVegasStart'){
    const brief=vegasStarts[h.role][1]
    if(h.background.includes(brief))return
    const next=[h.background,brief].filter(Boolean).join('\n')
    if(next.length>textLimits.background)return toast('Не хватает места в предыстории. Запись сохранена без изменений.')
    h.background=next
    render()
    document.querySelector('#editor [data-cp-group="vegas"]')?.setAttribute('open','')
    return toast('Зацепка добавлена в поле «Происхождение и характер».')
  }
  if(action==='cpAge')return askDice('Возраст',[{sides:6,count:2,bonus:16}],roll=>{
    h.age=16+roll(6)+roll(6)
    render()
  })
  if(action==='cpEvents'){
    if(h.age<=16)return toast('Укажите возраст от 17 лет для первого события.')
    return askDice('Темы жизненных событий',[{sides:10,count:h.age-16}],roll=>{
      const themes=lifeThemes(Array.from({length:h.age-16},()=>roll(10)))
      const events=[h.events,themes].filter(Boolean).join('\n')
      if(events.length>textLimits.events)return toast('Не хватает места для всех событий. Запись сохранена без изменений.')
      h.events=events
      render()
    })
  }
  if(action==='cpQuick')return askDice('Быстрый способ',[{sides:10,count:9}],(roll,manual)=>{
    const faces=Array.from({length:9},()=>roll(10))
    if(!manual)for(let i=0;i<faces.length;i++)while(faces[i]<3)faces[i]=roll(10)
    if(!quickStats(h,faces))return toast('Перебросьте все единицы и двойки и введите девять итоговых значений.')
    render()
    toast('Выпало · '+faces.join(', '))
  },false,{html:'<p>Бросок заменит девять характеристик и бюджет. Перебросьте единицы и двойки. Полученные значения можно поменять местами вручную.</p>'})
  if(action==='cpBudget')return askDice('Очки персонажа',[{sides:10,count:9}],roll=>{
    const faces=Array.from({length:9},()=>roll(10)),sum=faces.reduce((a,b)=>a+b)
    if(sum<18)return toast('Выпало '+sum+'. Для девяти характеристик нужно хотя бы 18. Бюджет не изменён.')
    h.budget=sum
    render()
    toast(faces.join(' + ')+' = '+sum)
  })
  const die=[{sides:10,count:1}]
  if(id==='initiative'||id==='stun'||id==='death'){
    if(d[id]===null)return
    const title={initiative:'Инициатива',stun:'Оглушение / шок',death:'Спасбросок против смерти'}[id]
    return askDice(title,die,roll=>{
      const face=roll(10)
      if(id==='initiative')return show(title,`<h3>${face+d.initiative}</h3><p>1к10 (${face}) + РЕФ ${d.current.ref}${d.sense?' + Чувство боя '+d.sense:''}${d.neural.accelerated?' + Сандевистан 3':d.boost?' + Керезников '+d.boost:''}</p>
        ${read('rule/initiative','Порядок хода')}${read('rule/round','Действия в раунде')}`)
      const help=id==='death'&&d.death!==null&&face>d.death?
        '<p>В конце раунда наступает клиническая смерть.</p>'+button('cpTrauma','Trauma Team','heart-pulse'):''
      show(title,`<h3>${face<=d[id]?'Успех':'Неудача'}</h3><p>1к10 (${face}) · нужно ${d[id]} или меньше</p>${help}`)
    })
  }
  const stat=stats[id],skill=skills[id]
  const label=(stat||skill).name
  const luck=Number(document.getElementById('cpSpend').value)
  const targetDC=Number(document.getElementById('cpDifficulty').value)
  const modifier=document.getElementById('cpDifficultyMod').valueAsNumber
  const difficulty=targetDC+modifier
  if(!Number.isSafeInteger(modifier)||modifier<0||!Number.isSafeInteger(difficulty)){
    return toast('Добавка к сложности должна быть целым числом от 0.')
  }
  const base=stat?d.current[id]:skillBase(h,d,id)
  if(!Number.isInteger(luck)||luck<0||luck>d.luck)return
  askCPCheck(askDice,label+' · база '+base+(luck?' + удача '+luck:'')+' · СЛ '+difficulty,(face,extra)=>{
    const {total,success,fumble}=checkCP(base+luck,difficulty,face,extra)
    if(luck){h.luckSpent+=luck;render()}
    const result=fumble?'Автоматическая неудача':success?'Успех':'Неудача'
    const chip=d.neural.applied[id]
    show(label,`<h3>${result} · ${total}</h3><p>База ${base}${luck?' + удача '+luck:''} + 1к10 (${face})${face===10?' + 1к10 ('+extra+')':''} · сложность ${difficulty}${modifier?' ('+targetDC+' + '+modifier+')':''}</p>
      ${chip?'<p>Чип +'+chip.rank+(chip.topic?' · '+esc(chip.topic):'')+' · свой ранг +'+(h.ranks[id]||0)+'</p>':''}
      ${fumble?'<p>Бросок по таблице сбоев · '+fumble+'</p><p>'+fumbleHint(id,fumble)+'</p>'+read('rule/fumble','Разобрать сбой'):''}`)
  })
}
