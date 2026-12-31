import {esc,icon,option} from './views.js'
import {fold,npcRolls,refereeWindow} from './cp2020-referee-views.js'
import {refereeDuel,refereeDuelEvents} from './cp2020-reputation-views.js'
import {tourChapters,tourScenes,tourCast,plots,cluePages,tourPay} from './cp2020-eurotour-referee.js'

const field=(label,control)=>`<label class="field"><span>${label}</span>${control}</label>`
const chapterLabel=i=>(i>0&&i<7?i+' · ':'')+tourChapters[i][0]
const amount=n=>n.toLocaleString('ru-RU')+' eb'
const nameById=new Map(tourCast.map(n=>[n.id,n.name]))

function scenesPanel(current){
  const menu=tourChapters.map((_,i)=>option(i,chapterLabel(i),current)).join('')
  const chapters=tourChapters.map(([,place,pages],i)=>{
    const scenes=tourScenes.filter(s=>s.chapter===i).map(scene=>{
      const {name,pages,brief,steps,duel,cast=[]}=scene
      const links=cast.map(id=>`<button type="button" class="small" data-character="${id}">${esc(nameById.get(id))}</button>`)
      return fold(name,`<small>С. ${pages}</small><p>${esc(brief)}</p>
        <ol>${steps.map(step=>'<li>'+esc(step)+'</li>').join('')}</ol>
        ${duel?refereeDuel(duel,tourScenes.indexOf(scene)):''}
        ${links.length?'<div class="cpActions">'+links.join('')+'</div>':''}`)
    })
    return `<div data-chapter="${i}"${i===current?'':' hidden'}>
      <p><b>${place}</b> · с. ${pages}</p>${scenes.join('')}</div>`
  }).join('')
  return field('Глава',`<select data-et-chapter>${menu}</select>`)+
    `<div class="cpInset"><div data-et-hint></div>
      <button type="button" class="small" data-et-choose>Выбрать линию заговора</button></div>${chapters}
      ${fold('Изменения в афише',`<p>Сверяйте новости с исходом сцен вашей группы. В журнале игрока остаётся исходная афиша со с. 27–28.</p>
        <ul><li>С. 38, 49, 77 · Бирмингем остаётся в расписании. Сняты Лондон и Лиссабон. Перед Венецией команда делает остановку в Берне.</li>
        <li>С. 63 · Оба венецианских концерта переносят на плавучую сцену у площади Сан-Марко. Вход свободный.</li>
        <li>С. 65–66, 76–77, 92 · После Рима отменяют Афины и Будапешт. В освободившееся окно добавляется Стокгольм. Точную дату согласуйте за столом.</li>
        <li>С. 93, 97 · После Праги снимают Варшаву и Копенгаген. Из Берна команда возвращается в Штаты.</li></ul>`)}`
}

function castPanel(){
  const names=tourCast.map((n,i)=>[i,n.name]).sort((a,b)=>a[1].localeCompare(b[1],'ru'))
  const jump=field('Перейти к карточке',`<select data-et-find>${option('','Персонаж или группа','')}
    ${names.map(([i,name])=>option(i,name,'')).join('')}</select>`)
  return jump+'<small>Уже учтены Чувство боя и указанный в книге уровень Керезникова. Если уровень не указан, уточните его перед броском. Ранения учитывайте отдельно.</small>'+
    tourCast.map((npc,i)=>fold(npc.name,`<small data-character-id="${npc.id}">С. ${npc.page}</small>
      <p>${esc(npc.brief)}</p>${npcRolls(npc,i)}
      ${npc.skills?'<p><b>Навыки</b> · '+esc(npc.skills)+'</p>':''}
      ${npc.gear?'<p><b>Снаряжение</b> · '+esc(npc.gear)+'</p>':''}
      <button type="button" class="small" data-return-scene hidden>${icon('arrow-left',16)}К сцене</button>`)).join('')
}

function plotPanel(){
  return `<p>Выберите одну версию до начала игры и запишите её номер отдельно. В главах появятся только её подсказки. Вплетайте их в сцены по ходу игры (с. 5–6).</p>
    ${field('Линия заговора',`<select data-et-path>${option('','Без подсказок','')}
      ${plots.map((p,i)=>option(i+1,(i+1)+' · '+p.name,'')).join('')}</select>`)}
    <button type="button" data-et-back>К текущей главе</button>
    <div data-et-plot></div>`
}

function payPanel(salary){
  const money=(key,label,value=0)=>field(label,`<input type="number" inputmode="decimal" min="0" step="0.01" value="${value}" data-pay="${key}">`)
  return `<p>Расчёт на одного героя за месяц. Базовый оклад взят из листа, его можно заменить суммой по договору. Наличные героя не меняются.</p>
    <div class="cpPair">${money('salary','Месячный оклад, eb',salary||'')}${money('paid','Уже выплачено, eb')}</div>
    <label class="euCheck"><input data-et-bonus type="checkbox">Премия по итогам тура · ещё один оклад (с. 4)</label>
    ${money('loss','Потеря недельного заработка, eb')}
    <small>Только при досрочной отмене в Венеции без улик (с. 60). Впишите недельную ставку по договору. При отъезде в Скандинавию последнюю неделю оплачивают позже (с. 93).</small>
    <div data-et-premiums hidden><h3>Премии Клементс</h3>
      <p>Введите суммы, с которых начисляются премии. Оставьте 0, если премия не положена.</p>
      <div class="cpPair">${money('voucher','Ваучер +20% · с. 26, eb')}${money('tower','Успех в башне +15% · с. 37, eb')}</div>
    </div>
    <div class="cpTotal" data-et-result role="status"></div>
    ${fold('Отдельные суммы и расходы',`<p>На художника в Брюсселе выделено 1 000 eb, на одежду в Париже можно запросить до 300 eb. В Стокгольме у группы общая карта на 2 000 eb под отчёт.</p>
      <p>Суммы контрактов Восса и Олссон относятся к туру. Восс может отдельно передать герою 10 000 eb и ещё 5 000 eb после сделки (с. 74).</p>
      <p>В Праге различайте обещанные за задание до 5 000 eb и возможный фонд расходов около 5 000 eb (с. 82–83). Фактические выплаты решает Рефери.</p>`)}`
}

const clue=(plot,index)=>plot.clues[index]||'В этой главе нет подсказки для выбранной линии.'
const ending=plot=>fold('Развязка · с. '+plot.pages,'<p>'+esc(plot.ending)+'</p>')

// Только номер эпизода и оклад передаются из листа. Все решения остаются внутри окна.
export function tourReferee(tools,current=0,salary=0){
  const sections=[['scenes','Главы',scenesPanel(current)],['cast','Персонажи',castPanel()],
    ['plot','Заговор',plotPanel()],['pay','Выплаты',payPanel(salary)]]
  const root=refereeWindow(tools,'et','Евротур',sections,tourCast)
  for(const el of root.querySelectorAll('[data-duel]')){
    refereeDuelEvents(el,tourScenes[el.dataset.duel].duel,tools.askDice)
  }
  const get=selector=>root.querySelector(selector)
  const chapter=get('[data-et-chapter]'),path=get('[data-et-path]'),find=get('[data-et-find]')
  const pay=get('[data-et-panel=pay]')
  const line=()=>plots[Number(path.value)-1]
  function refreshHint(){
    const i=Number(chapter.value),plot=line()
    const hint=get('[data-et-hint]')
    const choose=get('[data-et-choose]')
    choose.textContent=plot?'Сменить линию':'Выбрать линию заговора'
    if(!plot){
      hint.textContent='Линия заговора не выбрана. Подсказки и развязка скрыты.'
      return
    }
    const body=i===0?esc(plot.motive):i===tourChapters.length-1?ending(plot):'С. '+cluePages[i-1]+' · '+esc(clue(plot,i-1))
    hint.innerHTML=`<strong>${path.value} · ${esc(plot.name)}</strong><div>${body}</div>`
  }
  chapter.onchange=()=>{
    for(const panel of root.querySelectorAll('[data-chapter]'))panel.hidden=panel.dataset.chapter!==chapter.value
    for(const b of root.querySelectorAll('[data-return-scene]'))b.hidden=true
    refreshHint()
  }
  get('[data-et-choose]').onclick=()=>{get('[data-et-tab=plot]').click();path.focus()}
  get('[data-et-back]').onclick=()=>{get('[data-et-tab=scenes]').click();chapter.focus()}
  find.onchange=()=>{
    if(!find.value)return
    const id=tourCast[Number(find.value)].id
    const card=get('[data-character-id="'+id+'"]').closest('details')
    find.value=''
    card.open=true
    card.querySelector('summary').focus()
    card.scrollIntoView({block:'start'})
  }
  pay.oninput=()=>{
    const values={bonus:get('[data-et-bonus]').checked}
    for(const input of pay.querySelectorAll('[data-pay]')){
      if(!input.closest('[hidden][data-et-premiums]'))values[input.dataset.pay]=input.valueAsNumber
    }
    const result=tourPay(values)
    const display=get('[data-et-result]')
    if(!result){
      display.textContent='Укажите положительный оклад и суммы от нуля до сотых долей eb. Потеря за неделю не может превышать оклад.'
      return
    }
    const {extra,total,balance}=result
    display.textContent=(extra?'Премии Клементс · '+amount(extra)+' · ':'')+'Начислено '+amount(total)+
      (balance<0?' · Переплата '+amount(-balance):' · К выплате '+amount(balance))
  }
  path.onchange=()=>{
    const plot=line()
    get('[data-et-plot]').innerHTML=plot?`<div class="cpInset">${esc(plot.motive)}</div>
      <h3>Подсказки по главам</h3>
      ${cluePages.map((pages,i)=>fold(chapterLabel(i+1),`<small>С. ${pages}</small><p>${esc(clue(plot,i))}</p>`)).join('')}
      ${ending(plot)}`:''
    get('[data-et-premiums]').hidden=path.value!=='2'
    pay.oninput()
    refreshHint()
  }
  path.onchange()
}
