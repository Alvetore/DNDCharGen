import {roles,roleLabel,stats,groups,notes,ranges} from './red.js'
import {legacyMartial,martialForms,martialSkills,dlcGroup,dlcStyles,skillTypes,skillLabel,extraSkill,nameSkill,removeSkillName} from './red-skills.js'
import {dlcMoves} from './red-martial-dlc.js'
import {therapyView} from './red-therapy-views.js'
import {housingView} from './red-housing-views.js'
import {gunView} from './red-gun-views.js'
import {hqView,refreshHQ} from './red-hq-views.js'
import {chaseView} from './red-chase-views.js'
import {upkeepView} from './red-upkeep-views.js'
import {elfView} from './red-elf-views.js'
import {martialView} from './red-martial-views.js'
import {icon,button,ib,esc,nameOf,portrait,textField,stepNav as nav} from './views.js'
import {balance,loadout} from './red-gear-views.js'
import {lifeEditor,lifeSheet} from './red-lifepath-views.js'
import {ability,initiativeTools} from './red-ability-views.js'
import {homeLanguage} from './red-lifepath.js'
import {traumaView} from './red-trauma-views.js'
import {tarotView,tarotReference} from './red-tarot-views.js'
import {petView} from './red-pet-views.js'
import {agentView,agentReference} from './red-agent-views.js'
import {checkFormula} from './red-check.js'
import {methods,templateChanges} from './red-templates.js'
import {activeAcpa} from './red-acpa.js'
import {acpaView} from './red-acpa-views.js'
import {missionView} from './red-mission-views.js'
import {reputationView} from './red-reputation-views.js'
import {shotResult} from './red-ammo-views.js'
import {streetView} from './red-street-views.js'
import {advancementView} from './red-advancement-views.js'

const labels=['Роль','Характеристики','Навыки','Снаряжение','Киберимпланты','Становление']
const symbols=['scan-face','chart-no-axes-column','list-checks','backpack','component','book-user']
const sections=[
  ['top','Обзор','contact'],['role','Роль','scan-face'],['skills','Навыки','dices'],['gear','Снаряжение','backpack'],
  ['trauma','Травмы','heart-pulse'],['implants','Киберимпланты','component'],['story','Становление','book-user']
]
const fields=[['weapons','armor','gear'],['implants','injuries'],['roots','story','path','notes']]
const subject=(name,body)=>`<div class="redSubject"><h3>${name}</h3>${body}</div>`
const topics=[
  ['Роли','scan-face','10 ролевых навыков',()=>Object.values(roles).map(([name,ability,,text])=>
    subject(name,`<b>${ability}</b><p>${text}</p>`)).join('')],
  ['Создание','chart-column','Три способа создания',()=>[
    ['Уличная крыса','Выбери «Герой по шаблону». Один к10 задаёт все десять ХАР. Роль определяет навыки и экипировку. Выбери варианты комплекта и сохрани оставшиеся 500 eb. Стр. 73–76, 86–87, 98–99, 103, 117.'],
    ['Бегущий по грани','Брось по к10 на каждую ХАР. Распредели 86 очков между 20 навыками роли, от 2 до 6 уровней на каждый. Стартовый комплект такой же, как у «Уличной крысы». Стр. 77, 88–89.'],
    ['Роль и становление','Выбери роль и запиши её навык с рангом 4. Определи культурные корни, личные цели, друзей и врагов.'],
    ['Идеал · характеристики','Распредели 62 очка между десятью ХАР. Стартовые значения от 2 до 8.'],
    ['Навыки','Распредели 86 очков. На старте предел навыка равен 6. Обязательные навыки уже получили по 2 уровня. Язык культурных корней получает 4 уровня бесплатно.'],
    ['Идеал · экипировка','На оружие, броню, снаряжение и киберимпланты выделено 2 550 eb. На одежду и стилевые киберимпланты есть ещё 800 eb. В конструкторе открой Ночной рынок. Покупки сразу меняют остаток денег.'],
    ['Пункты здоровья','Сложи ТЕЛО и ВОЛЮ, раздели пополам и округли вверх. Умножь результат на 5 и прибавь 10.'],
    ['Человечность','Начальная ЧЕЛ равна ЭМП × 10. Вычти потери человечности. Десятки оставшейся ЧЕЛ определяют текущую ЭМП.'],
    ['Развитие после сессии','В обзоре открой «Развитие» и начисли награду рефери. Умножь новый уровень навыка на 20 для обычного навыка или на 40 для сложного. Для ролевого навыка умножь новый ранг на 60. Повышай на один шаг за раз.'],
    ['Мультикласс','С 4-го ранга текущей роли можно освоить ещё одну за 60 О.Р. Новая роль начинает с ранга 1. В «Развитии» можно повышать любую из освоенных ролей. Стр. 143.'],
    ['Образ жизни и жильё','Первый месяц уже оплачен. Планы и оплату следующего месяца, жильё и сон можно вести в «Становлении». Стр. 380–383.']
  ].map(([title,text])=>subject(title,`<p>${text}</p>`)).join('')],
  ['Таро Найт-Сити','layers','Interface · 22 аркана',()=>tarotReference(subject)],
  ['Всё об Агентах','binary','Связь и приложения',()=>agentReference(subject)],
  ['Навыки','list-checks','ХАР и стоимость',()=>Object.entries(groups).map(([group,list])=>subject(group,list.map(([name,key,min,cost])=>
    `<div class="between"><span>${name}${cost?' ×2':''}</span><b>${key}</b></div>`).join(''))).join('')],
  ['Проверки и бой','target','Броски и ранения',()=>[
    ['Проверка навыка','Основа равна ХАР плюс уровень навыка. Прибавь 1к10 и модификаторы. Итог должен превысить СЛ. При равенстве во встречной проверке выигрывает защищающийся.'],
    ['Удача','Перед проверкой выберите, сколько УДЧ потратить. Каждое очко добавляет +1 к итогу. В начале сессии восстановите запас в «Обзоре». Стр. 130.'],
    ['Критический успех и провал','На 10 прибавь ещё 1к10, на 1 вычти ещё 1к10. Дополнительный кубик бросается один раз.'],
    ['Инициатива','Брось 1к10 и прибавь РЕФ. Первым действует участник с наибольшим результатом.'],
    ['Дистанция и Уклонение','Раскрой магазин оружия и выбери дистанцию. Цель с РЕФ 8 или выше либо с со-процессором рефлексов может уклониться. Введи итог её проверки вместо СЛ дистанции. При равенстве цель выигрывает.'],
    ['Автоогонь','Очередь расходует 10 патронов. При попадании умножь 2к6 на разницу результата и СЛ. Предел множителя для ПП равен 3, для штурмовой винтовки — 4.'],
    ['Прицельный выстрел','В магазине оружия выбери голову, ногу, предмет или слабое место транспорта. Штраф −8. Если известна ОС цели, укажи её для расчёта урона. Стр. 170, 191.'],
    ['Репутация','В обзоре можно записать событие, проверить узнавание и провести разборку. При первой встрече узнают, если к10 меньше репутации. Стр. 193–194.'],
    ['Подработка','После семи свободных дней подряд выбери освоенную роль в разделе «Обзор» и брось к6. Заработок поступит в кошелёк. Стр. 384–388.'],
    ['Приспособления','Обычное дальнобойное оружие имеет 3 слота. На рынке выбери тип оружия, на листе раскрой магазин и установи приспособление на нужный экземпляр. У подствольного оружия свой магазин.'],
    ['Экзотическое оружие','Особые правила боеприпасов и режимов огня указаны на карточках. Для Helix из основной книги требуется 20 патронов за очередь, множитель достигает ×5.'],
    ['Броня','Вычти ОС брони в зоне попадания из обычного урона. Если урон прошёл, уменьши ОС в этой зоне на 1.'],
    ['Боевые искусства','Каждая форма изучается отдельно за двойную стоимость. Удары используют половину ОС с округлением вверх. Спецприёмы доступны в разделе «Снаряжение» на листе. Стр. 178–180.'],
    ['Терапия человечности','В «Киберимплантах» можно пройти недельный курс и вернуть 2к6 или 4к6 ЧЕЛ. Установленные импланты ограничивают восстановление. Стр. 229–232.'],
    ['Критическая травма','Если при броске урона выпало как минимум две шестёрки, брось 2к6 по таблице головы или тела. Цель теряет ещё 5 ПЗ даже при непробитой броне. Повторную травму перебрось.'],
    ['Стабилизация','Для остановки кровотечения нужна Первая помощь или Парамедицина. СЛ при лёгком ранении равна 10, при тяжёлом — 13, при смертельном — 15. После стабилизации за сутки отдыха восстанови ПЗ в размере ТЕЛО.'],
    ['Зависимости','В разделе «Травмы» можно записать прежнюю зависимость или отметить приём уличного наркотика. Когда закончится его действие, нажми «Завершить» для проверки побочного эффекта. После терапии год сохраняется риск срыва.'],
    ['Тяжёлое ранение','Если ПЗ ниже половины максимума с округлением вверх, получаешь −2 ко всем действиям.'],
    ['Смертельное ранение','При 0 ПЗ штраф к действиям равен −4, СКО падает на 6 до минимума 1. В начале хода нужен спасбросок от смерти.']
  ].map(([title,text])=>subject(title,`<p>${text}</p>`)).join('')],
  ['Соло удачи 2045','shield','Миссии, оружие и ACPA',()=>[
    ['Соло удачи 2045 · миссии наёмника','В «Обзоре» укажи бюджет и гонорар на одного человека. Получай снаряжение и импланты через контракт. На выезде работодатель оплачивает жильё, образ жизни остаётся за тобой. Стр. 188–189.'],
    ['Закрытие контракта','Сними личные приспособления с выданного оружия. Укажи выплату и подтверди возврат. Работодатель заберёт выданные вещи и остаток бюджета. Очки развития за миссию добавь в «Развитии». Стр. 188–189.'],
    ['Оружие и приспособления','На Ночном рынке выбери «Соло удачи · оружие». Для установки открой магазин нужного экземпляра на листе. Усиленная тетива, перекалибровка и модуль совместимости боеприпасов остаются на оружии навсегда. Стр. 192–196.'],
    ['Автоогонь и особые режимы','Victoria тратит 20 патронов на автоогонь или подавление. Helix (Citrus Edition) стреляет только очередями, по 10 патронов. Перед броском отметь перегрев Deathwind или прошлый режим огня Scatter Ratter. Стр. 197–200.'],
    ['Мультигипо и боевая химия','Загрузи препараты в разделе «Травмы». В каждом из четырёх отсеков помещается до четырёх доз одного вида. За действие вводится по одной дозе из каждого заполненного отсека. Действие на другого персонажа отметь на его листе. Стр. 207–210.'],
    ['Силовая броня ACPA','В «Снаряжении» выбери готовый костюм или собери свой. Для пилотирования нужны нейролинк и два свободных интерфейсных разъёма. Отключись от сети и встань с киберкресла. Стр. 214–223.'],
    ['ACPA в бою','Внешний удар принимает костюм. При критической травме поставь отметку в «Ударе по корпусу» для расчёта обратной связи. Боезапас бортового оружия учитывай вручную. Отмечай время пилотирования для расчёта усталости и расхода кислорода. Стр. 214–216.']
  ].map(([title,text])=>subject(title,`<p>${text}</p>`)).join('')],
  ['Штаб и снаряжение','settings-2','Погони, поломки и Elflines',()=>[
    ['Штаб-квартира','В «Становлении» внесите групповые очки один раз за миссию. Улучшение или модернизация стоит 40 ОУ ШК. Тренировка завершается при следующей групповой награде. Стр. 34–40.'],
    ['Храм Тоггла · генератор','В «Снаряжении» создайте модель или выберите строки таблиц вручную. В цену входят оружие и установленный модуль. До покупки черновик можно переименовать. Стр. 174–179.'],
    ['Обслуживание и поломки','Откройте «Снаряжение» и добавьте экземпляр из покупок или вручную. Обслуживание учитывает оплаченный образ жизни. Состояние вещи, её опций и износ брони ведутся отдельно. Стр. 17–26.'],
    ['Погоня · Hot Pursuit','В «Снаряжении» расставьте транспорт, укажите инициативу и выберите манёвры. При позиционировании все машины двигаются одновременно. ПСП и баллоны NOS отслеживаются в сцене. Стр. 27–32.'],
    ['Elflines Online','В «Снаряжении» создайте эльфа за 50 очков ХАР и 60 очков навыков. Для старта можно взять пример лучника. У эльфа свои ПЗ и золото. Стр. 305–310.']
  ].map(([title,text])=>subject(title,`<p>${text}</p>`)).join('')],
  [dlcGroup,'target','Interface · '+dlcStyles.size+' стиля',()=>Object.entries(dlcMoves).map(([name,moves])=>
    subject(name,moves.map(move=>`<p><b>${move.title}</b> · стр. ${move.page}<br>${move.condition} ${move.effect}</p>`).join(''))).join('')]
]
export function emptySystem(){
  return `<div class="redCover">
    <div class="redTag">Найт-Сити &nbsp; // &nbsp; 2045</div>
    <h1>Cyberpunk <em>RED</em></h1>
    <p>Выбери роль и создай своего персонажа<br> или загрузи готовый лист.</p>
    <div class="row wrapRow">${button('createRed','Идеал · с нуля','plus','primary')}${button('redTemplate','Герой по шаблону','dices')}${button('import','Импорт JSON','upload')}</div>
    </div><div class="redIndex"><div class="between"><h2>Справочник</h2>${button('reference','Поиск','search','plain')}</div>
    <div class="redTopics">${topics.map(([title,symbol,sub],i)=>
      `<button data-action="reference" data-value="${i}">${icon(symbol,28)}<span>${title}<small>${sub}</small></span>${icon('chevron-right')}</button>`).join('')}</div></div>`
}
export function reference(value){
  const first=Number(value)||0
  return `<input type="search" id="redSearch" data-search="red" placeholder="Поиск по справочнику" aria-label="Поиск по справочнику">
    <div class="redGuide">${topics.map(([title,symbol,,body],i)=>`<details ${i===first?'open':''}>
      <summary>${icon(symbol)}${title}${icon('chevron-down')}</summary>${body()}</details>`).join('')}</div>
    <p id="redEmpty" hidden>Ничего не найдено</p>`
}
export function filter(input){
  const query=input.value.toLowerCase().replaceAll('ё','е').trim()
  const guide=input.nextElementSibling
  for(const section of guide.children){
    for(const entry of section.querySelectorAll('.redSubject')){
      entry.hidden=!entry.textContent.toLowerCase().replaceAll('ё','е').includes(query)
    }
    section.hidden=!section.querySelector('.redSubject:not([hidden])')
    section.open=query?!section.hidden:section===guide.firstElementChild
  }
  guide.nextElementSibling.hidden=!!guide.querySelector('details:not([hidden])')
}
export const introActions=playing=>(playing?button('print','Печать / PDF','printer','glass'):button('import','Импорт JSON','upload','glass'))+button('export','Экспорт','download','glass')
export const stepNav=active=>nav(active,{...labels,8:'Лист персонажа'},{...symbols,8:'file-text'})
export const sheetNav=()=>`<div id="jumpLinks">${sections.map(([key,label,symbol])=>button('jump',label,symbol,'plain',key)).join('')}</div>`
const number=(h,key,label,range=ranges[key],group='')=>`<input type="number" inputmode="numeric" min="${range[0]}" max="${range[1]}" aria-label="${esc(label)}" data-red-number="${key}" data-group="${group}" value="${group?h[group][key]:h[key]}">`
const field=(h,key,label,range)=>`<label class="field"><span>${label}</span>${number(h,key,label,range)}</label>`
const points=(title,used,max)=>`<div class="redPoints ${used>max?'over':''}"><div class="between">${title}<b>${used} / ${max}</b></div><progress aria-label="${title}" value="${used}" max="${max}"></progress></div>`
function budget(h,d,step){
  const changes=h.creation&&templateChanges(h,d)
  const scores=changes?`<small>ХАР · ${h.creation.rolls.join(' / ')} на к10${changes.stats?' · изменены вручную':''}</small>`:points('Характеристики',d.statPoints,62)
  return (step===2?'':scores)+(step===1?'':points('Навыки',d.skillPoints,86))+
    (changes?.skills?'<small>Стартовые уровни отличаются от условий шаблона.</small>':
      Object.values(d.starting).some(v=>v>6)?'<small>Есть навыки выше стартового предела 6.</small>':'')
}
const fact=(label,value)=>`<div><small>${label}</small><strong>${value}</strong></div>`
function vitals(h,d){
  return `<div class="redVitals">
    ${fact('Пункты здоровья',d.current+' / '+d.hp)}${fact('Человечность',d.humanity+' / '+h.stats.ЭМП*10)}
    ${fact('Тяжёлое ранение','&lt; '+d.threshold)}${fact('Спасбросок от смерти',d.gear.body+(d.trauma.death?' − '+d.trauma.death:''))}
    ${fact('Удача',d.luck+' / '+d.effective.УДЧ)}${fact('Эмпатия',d.effective.ЭМП)}
  </div>${h.trauma.failed?'<p class="redAlert">Спасбросок провален · персонаж погиб</p>':
    d.woundPenalty?`<p class="redAlert">${d.street.mortal&&d.current?'Смертный · эффект смертельного ранения':(d.current?'Тяжёлое':'Смертельное')+' ранение'} · −${d.woundPenalty} ко всем действиям</p>`:d.current<d.threshold?`<p>${d.current?'Тяжёлое':'Смертельное'} ранение · ${h.fbc?'ПКТ без штрафов':d.street.pain?(h.street.doses.blackLace?'Чёрное кружево':'Белое кружево'):h.workshop.stim?'Стим':'подавитель боли'}</p>`:''}
    ${h.fbc?.missed?`<p class="redAlert">${h.fbc.missed===2?'Биосистема разрушена · персонаж погиб':'Нужен раствор для мозга · −2 ко всем действиям'}</p>`:''}
    ${d.trauma.penalty?`<p class="redAlert">Травмы · −${d.trauma.penalty} ко всем действиям</p>`:''}
    ${d.sleep?`<p class="redAlert">Недосып и измотанность · −${d.sleep} ко всем действиям</p>`:''}
    ${d.fatigue?`<p class="redAlert">Усталость пилота · −${d.fatigue} ко всем проверкам</p>`:''}
    ${d.street.fear?'<p class="redAlert">Страх · общий штраф не меньше −2</p>':''}
    ${!activeAcpa(h)&&d.gear.count.reflexCoProcessor&&d.trauma.evade?'<small>Со-процессор рефлексов · Уклонение от пуль при любом РЕФ.</small>':''}
    ${d.humanity<0?'<p class="redAlert">Киберпсихоз</p>':''}`
}
const identity=h=>`<div class="redID"><div class="portrait">${portrait(h)}</div><div>
  <h2>${esc(nameOf(h))}</h2><b>${roleLabel(h)}</b><small>${roles[h.role][1]}${h.creation?' · '+methods[h.creation.method]:''}</small>
  </div></div>`
export function summary(h,d){
  return `<div class="redSide"><div class="redTag">Досье</div>${identity(h)}${vitals(h,d)}
    <div class="redBudget">${budget(h,d)}</div>
    ${button('step','Открыть лист','file-text','wide',8)}</div>`
}
function roleEditor(h,d){
  const multi=Object.keys(h.previousRoles).length>0
  return `<div class="redTemplateBar"><small>Метод · ${h.creation?methods[h.creation.method]:'Идеал'}</small>
      ${button('redTemplate','Герой по шаблону','dices','small')}</div>
    <div class="redName">${textField(h,'name','Прозвище','Без имени')}
    ${button('portrait',h.portrait?'Заменить фото':'Портрет','image-plus')}${h.portrait?ib('resetPortrait','trash-2','Удалить фото'):''}</div>
    ${multi||h.creation?`<h3>${roleLabel(h)}</h3>
      ${h.creation?`<p class="redHint">Стартовый комплект · ${roles[h.creation.role][0]}. Для другой стартовой роли создайте нового героя по шаблону.</p>`:''}
      <p class="redHint">Роли и ранги меняются на листе в разделе «Обзор → Развитие».</p>`:`
    <div class="between"><h3>Роль</h3><label class="row">Ранг ${number(h,'rank','Ранг ролевого навыка')}</label></div>
    <div class="redRoles">${Object.entries(roles).map(([id,[role,ability,symbol]])=>
      `<button data-action="redRole" data-value="${id}" aria-pressed="${h.role===id}">
      ${icon(symbol,22)}<span>${role}<small>${ability}</small></span>${h.role===id?icon('check'):''}</button>`).join('')}</div>`}
    <p class="redHint">${roles[h.role][3]}</p><div id="redRoleEditor">${ability(h,d,'edit')}</div>`
}
function statList(h,d,edit){
  return `<div class="redStats ${edit?'redEdit':''}">${Object.entries(stats).map(([key,title])=>edit?
    `<label><b>${key}</b><small>${title}</small>${number(h,key,title,[2,8],'stats')}</label>`:
    fact(key,d.effective[key])).join('')}</div>`
}
export const skillTitle=(h,key)=>skillLabel(h,key,homeLanguage(h.life))
function skillNames(h,edit){
  return `<details class="redFocus"><summary>Специализации навыков ${icon('chevron-down',16)}</summary>
    <small>Первое название уточняет уже записанную науку, инструмент или домашний район. Дополнительные навыки начинают с нуля. ${edit?'Уровень укажите в списке навыков.':'Повысить уровень можно в «Обзоре» через «Развитие».'}</small>
    <div class="redFocusRow">
      <label class="select"><select data-focus-type aria-label="Вид навыка">
        ${Object.entries(skillTypes).map(([id,t])=>`<option value="${id}">${t.title}</option>`).join('')}
      </select>${icon('chevron-down',16)}</label>
      <input maxlength="60" data-focus-name placeholder="Например, биология" aria-label="Название специализации">
      ${button('redFocus','Добавить','plus','small','add')}
    </div>
    ${Object.entries(h.skillNames).map(([key,name])=>`<div class="redFocusRow">
      <label class="field"><span>${esc(skillTitle(h,key))}</span>
        <input data-focus-name maxlength="60" value="${esc(name)}"></label>
      ${ib('redFocus','check','Сохранить название',key)}
      ${ib('redFocusRemove','minus',extraSkill(key)?'Удалить специализацию':'Вернуть общее название',key)}
    </div>`).join('')}
    <small role="alert" class="redAlert"></small></details>`
}
export function changeSkillName(h,target,tools){
  const panel=target.closest('.redFocus'),type=panel.querySelector('[data-focus-type]').value
  const {value,action}=target.dataset
  const input=target.closest('.redFocusRow').querySelector('[data-focus-name]')
  const error=action==='redFocusRemove'?removeSkillName(h,value):
    nameSkill(h,value==='add'?type:value,input.value,homeLanguage(h.life))
  if(error){
    panel.querySelector('[role=alert]').textContent=error
    input.focus({preventScroll:true})
    return
  }
  tools.done()
  const next=document.querySelector('#editor .redFocus')
  next.open=true
  next.querySelector('[data-focus-type]').value=type
  if(value==='add')next.querySelector('[data-focus-name]').focus({preventScroll:true})
}
function skillList(h,d,edit,print=false){
  const language=homeLanguage(h.life)
  const legacy=d.levels[legacyMartial]
  const transfer=legacy?`<div class="redForm">
    <p>Боевые искусства · уровень ${h.skills[legacyMartial]}${d.gear.chips[legacyMartial]?' · щепка 3':''}. Форма не указана.</p>
    ${print?'':`<div class="redAdvanceRow">
      <label class="field"><span>Перенести навык, щепку и покупки</span><span class="select"><select>
        ${martialForms.map((form,i)=>`<option value="${martialSkills[i]}">${form}</option>`).join('')}
      </select>${icon('chevron-down',16)}</span></label>
      ${button('redForm','Перенести','check','small')}
    </div>`}</div>`:''
  const row=([name,key,min=0,cost])=>{
    const label=skillLabel(h,name,language)
    const blocked=name==='Уклонение'&&!d.trauma.evade||martialSkills.includes(name)&&!d.levels[name]
    return `<div class="redSkill">
      <span>${esc(label)}${cost?' ×2':''}</span><small>${key}</small>
      ${edit?number(h,name,label,[min,10],'skills'):`<span>${d.levels[name]}</span>`}
      ${!edit&&blocked?'<b title="Навык недоступен">—</b>':edit||print?`<b>${d.bases[name]}</b>`:`<button data-action="redCheck" class="small" data-value="${name}" aria-label="Проверка · ${esc(label)} · ${d.bases[name]}">${icon('dices')}<span>${d.bases[name]}</span></button>`}
    </div>`
  }
  return transfer+(print?'':skillNames(h,edit))+`<div class="redSkills">${Object.entries(d.groups).map(([group,list])=>{
    if(group===dlcGroup){
      const studied=list.filter(([name])=>d.levels[name])
      if(edit)return `<details class="redStyles" ${studied.length?'open':''}>
        <summary>${group} · Interface ${icon('chevron-down',16)}</summary>
        <small>${list.length} стиля из дополнения. Приёмы и условия есть в справочнике. На листе видны изученные формы и щепки.</small>
        ${list.map(row).join('')}</details>`
      if(!studied.length)return ''
      list=studied
    }
    return `<section><h4>${group}</h4>${list.map(row).join('')}</section>`
  }).join('')}</div>`
}
export function editor(h,d,{step}){
  if(step===8)return sheet(h,d)
  const next=step===labels.length-1?8:step+1
  let body
  if(step===0)body=roleEditor(h,d)
  else if(step<3)body=`<div id="redBudget">${budget(h,d,step)}</div>`+(step===1?
    (h.creation?'<p>Характеристики уже взяты из таблицы роли. Ручные правки согласуйте с рефери.</p>':'<p>Распредели 62 очка. Каждая характеристика от 2 до 8.</p>')+statList(h,d,true):
    '<p>На старте до 6 уровней в каждом навыке. ×2 означает двойную стоимость. Четыре уровня языка культурных корней бесплатны.</p><small>Навык · ХАР · уровень · основа</small>'+skillList(h,d,true))
  else body=(step===3?gunView(h)+loadout(h,d,false,'edit')+field(h,'money','Остаток денег, eb'):
    step===4?loadout(h,d,true,'edit')+field(h,'loss','Дополнительная потеря человечности'):`<div class="fields">${field(h,'ip','Очки улучшений')}${field(h,'reputation','Репутация')}</div>`)+
    (step===5?housingView(h,d)+lifeEditor(h):'<p class="redHint">Ручные записи не меняют расчёты. Не учитывайте одну покупку или потерю человечности дважды.</p>')+
    fields[step-3].map(key=>textField(h,key,notes[key],'',true)).join('')
  return `<div class="redStep"><span>0${step+1} / 06</span><h2>${step===0?'Создание персонажа':labels[step]}</h2></div>
    ${body}<div class="between bottom">${step?button('step','Назад','arrow-left','',step-1):button('reference','Создание','book-open','plain',1)}
    ${button('step',next===8?'Открыть лист':'Далее · '+labels[next],'arrow-right','primary',next)}</div>`
}
function readouts(h,d){
  return vitals(h,d)+statList(h,d,false)
}
export function refresh(h,d,input){
  const status=document.getElementById('redReadouts'),points=document.getElementById('redBudget')
  if(input.dataset.redNumber==='rank')document.getElementById('redRoleEditor').innerHTML=ability(h,d,'edit')
  if(status)status.innerHTML=readouts(h,d)
  if(status&&input.dataset.redNumber==='spentLuck')document.querySelector('#editor [data-action=redResetLuck]').disabled=!h.spentLuck
  if(status&&input.dataset.redNumber==='damage'){
    document.getElementById('redCare').innerHTML=traumaView(h,d)
    document.getElementById('redMartial').innerHTML=martialView(h,d)
  }
  if(points)points.innerHTML=budget(h,d,input.dataset.group==='stats'?1:2)
  const funds=document.querySelector('#editor .redBalance')
  if(funds)funds.innerHTML=balance(h,d)
  const wallet=document.querySelector('#editor [data-gun-wallet]')
  if(wallet)wallet.textContent=h.money
  if(input.dataset.group==='skills')input.nextElementSibling.textContent=d.bases[input.dataset.redNumber]
  if(status&&input.dataset.redNumber==='loss'){
    refreshHQ(h,d,document.querySelector('#editor .redHq'))
    document.querySelector('#editor [data-red-therapy-panel]').outerHTML=therapyView(h,d)
    for(const btn of document.querySelectorAll('.redSkill [data-action=redCheck]')){
      const base=d.bases[btn.dataset.value]
      btn.querySelector('span').textContent=base
      btn.setAttribute('aria-label','Проверка · '+skillTitle(h,btn.dataset.value)+' · '+base)
    }
  }
}
export function sheet(h,d,print=false){
  const part=(i,body)=>`<section class="redPart" data-part="${sections[i][0]}"><h3>${sections[i][1]}</h3>${body}</section>`
  const role=part(1,ability(h,d,print?'print':'play'))
  const notesFor=keys=>keys.filter(key=>!print||h[key]).map(key=>print?`<h4>${notes[key]}</h4><p>${esc(h[key])}</p>`:textField(h,key,notes[key],'',true)).join('')
  const overview=part(0,identity(h)+(print?readouts(h,d):`<div id="redReadouts">${readouts(h,d)}</div>`)+
      (print?'':`<div class="fields">${field(h,'damage','Полученный урон',[0,d.hp])}${field(h,'spentLuck','Потрачено удачи',[0,Math.max(h.spentLuck,d.effective.УДЧ)])}${field(h,'loss','Прочая потеря ЧЕЛ')}</div>`)+
      `<div class="redWallet">${fact('Деньги',h.money+' eb')}${fact('Очки улучшений',h.ip)}${fact('Репутация',h.reputation)}</div>`+
      reputationView(h,d,print)+missionView(h,print)+advancementView(h,d,print)+(print?'':initiativeTools(d)+button('redResetLuck','Восстановить удачу','rotate-ccw','small','',h.spentLuck?'':'disabled')))
  const abilities=part(2,`<p>Навык · ХАР · уровень · основа. ${print?'':'Нажми на основу для проверки. Общие штрафы учитываются при броске.'}</p>`+skillList(h,d,false,print))
  const martial=print?martialView(h,d,true):`<div id="redMartial">${martialView(h,d)}</div>`
  const gear=part(3,(print?'':gunView(h))+acpaView(h,d,print)+loadout(h,d,false,print?'print':'play')+
    upkeepView(h,d,print)+chaseView(h,d,print)+agentView(h,d,print)+elfView(h,d,print)+martial+notesFor(fields[0]))
  const trauma=part(4,(print?traumaView(h,d,true):`<div id="redCare">${traumaView(h,d)}</div>`)+tarotView(h,print)+streetView(h,d,print)+notesFor(['injuries']))
  const chrome=part(5,loadout(h,d,true,print?'print':'play')+therapyView(h,d,print)+notesFor(['implants']))
  const history=part(6,hqView(h,d,print)+housingView(h,d,print)+petView(h,d,print)+lifeSheet(h)+notesFor(fields[2]))
  if(print)return `<div class="redSheet">${overview+abilities+role+gear+trauma+chrome+history}</div>`
  return `<div class="redSheet">
    <div class="redColumn">${overview+role+gear+trauma}</div>
    <div class="redColumn">${abilities+chrome+history}</div>
  </div>`
}
export function luckChoice(remaining){
  return `<label class="field"><span>Удача перед броском · осталось ${remaining}</span>
    <span class="select"><select data-red-luck aria-label="Потратить удачу">
      <option value="0">Не тратить</option>
      ${Array.from({length:remaining},(_,i)=>`<option value="${i+1}">+${i+1} к проверке · останется ${remaining-i-1}</option>`).join('')}
    </select>${icon('chevron-down',16)}</span></label>`
}
export function result(check,roll,penalty,recovery){
  const {total,face,extra}=roll
  const {name,base,weapon,dc}=check
  const rumor=check.rumor&&[13,15,17,21].filter(dc=>total>dc).length
  return `<div class="diceResult row" role="status"><b>${total}</b><div>${checkFormula(base,penalty,roll)}
    ${extra?`<small>${extra>0?'Критический успех':'Критический провал'}</small>`:''}</div></div>
    ${Number.isInteger(dc)?`<p>${check.shot?.opposed?'Уклонение ':'СЛ'}${dc} · ${total>dc?check.success||'Успех':'Провал'}</p>`:''}
    ${check.rumor?`<p>${['Слухов нет','Туманный слух','Обычный слух','Существенный слух','Детализированный слух'][rumor]}</p>`:''}
    ${face===1&&recovery?'<p>Восстановление после осечки · второй кубик не вычитается.</p>':''}
    ${face===1&&!check.shot?.broken&&(weapon?.key.endsWith('.low')||weapon?.low)?`<p class="redAlert">Оружие заклинило. ${weapon.id==='stolbovoy'?'Следующая попытка снимет клин с шансом выстрела 50%.':'Потрать действие на устранение неисправности.'}</p>`:''}
    ${check.shot?shotResult(check.shot,total):resultActions(name,weapon)}`
}
function resultActions(name,weapon){
  if(!name)return button('close','Готово','check','wide primary')
  return (weapon?.id==='hypoBayonet'?`<p>${weapon.tip}</p>`:weapon?button('redDamage','Урон · '+weapon.dice+'к6','dice-5','wide primary',weapon.key):'')+
    button(weapon?'redAttack':'redCheck','Бросить ещё','dices',weapon?'wide':'wide primary',weapon?.key??name)
}
