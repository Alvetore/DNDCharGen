import {esc,icon,option} from './views.js'
import {stats} from './cp2020.js'
import {fold,npcRolls,refereeWindow} from './cp2020-referee-views.js'
import {coldStages,coldEffects} from './cp2020-northwest.js'
import {coldMeter,coldHour,coldFlags,coldOptions,nwOutcome,roadChecks,roadModifier} from './cp2020-northwest-referee.js'
import {nwCast} from './cp2020-northwest-cast.js'
import {nwScenes} from './cp2020-northwest-scenes.js'

const field=(label,control)=>`<label class="field"><span>${label}</span>${control}</label>`
const menu=(key,label,values)=>field(label,`<select data-${key}>${values.map((v,i)=>option(i,v,0)).join('')}</select>`)
const check=(key,label)=>`<label class="euCheck"><input type="checkbox" data-${key}>${label}</label>`
const amount=n=>n.toLocaleString('ru-RU')+' eb'
const chapters=['Введение','1 · На север до Аляски','2 · Все на борт!','3 · В случае чрезвычайной ситуации…','4 · Свет звезды, яркой звезды','5 · Король дороги','Последствия']
function scenesPanel(){
  return nwScenes.map(({chapter,name,brief,pages,steps,cast=[],id},i)=>{
    const title=nwScenes[i-1]?.chapter===chapter?'':'<h3>'+chapters[chapter]+'</h3>'
    const links=cast.map(key=>`<button type="button" class="small" data-character="${key}">${esc(nwCast.find(n=>n.id===key).name)}</button>`)
    return title+fold(name,`<small>С. ${pages}</small><p>${esc(brief)}</p>
      <ol>${steps.map(step=>'<li>'+esc(step)+'</li>').join('')}</ol>
      ${id==='herds'?`<button type="button" data-herd>${icon('dices')}Реакция стада · 1к10</button><div class="cpTotal" role="status"></div>`:''}
      ${id==='road'?roadPanel():''}
      ${links.length?'<div class="cpActions">'+links.join('')+'</div>':''}`)
  }).join('')
}
function castPanel(){
  const labels=Object.values(stats).map(s=>s.short)
  return nwCast.map((npc,i)=>fold(npc.name,`<small data-character-id="${npc.id}">С. ${npc.page}</small><p>${esc(npc.brief)}</p>
    <div class="cpMetrics">${npc.stats.map((n,k)=>`<div><small>${labels[k]}</small><b>${esc(n)}</b></div>`).join('')}</div>
    ${npcRolls(npc,i)}
    <p><b>Навыки</b> · ${esc(npc.skills)}</p>
    <p><b>Снаряжение и атаки</b> · ${esc(npc.gear)}</p>
    ${npc.note?'<p class="cpAlert">'+esc(npc.note)+'</p>':''}
    <button type="button" class="small" data-return-scene hidden>${icon('arrow-left',16)}К сцене</button>`)).join('')
}
function roadPanel(){
  return `<div class="cpInset cpFields" data-road>
    <b>Поправка к сложности Вождения · с. 46–47</b>
    ${menu('obstacle','Карта 9',roadChecks.map(([name])=>name))}
    <div class="cpPair">
      ${field('Скорость, миль/ч','<input data-speed type="number" min="0" value="40" inputmode="numeric">')}
      ${field('Безопасный манёвр, миль/ч','<input data-safe type="number" min="0" value="30" inputmode="numeric">')}
    </div>
    <div class="cpTotal" role="status"></div>
  </div>`
}
function bindScenes(root,askDice){
  const herd=root.querySelector('[data-herd]')
  herd.onclick=()=>askDice('Овцебыки',[{sides:10,count:1}],roll=>{
    const n=roll(10)
    herd.nextElementSibling.textContent=n+' · '+(n>=7?'15 самцов атакуют ближайшую цель.':'Стадо настороже. Если герои останутся, повторите в следующем раунде.')
  })
  const road=root.querySelector('[data-road]')
  road.oninput=()=>{
    const result=roadModifier(Number(road.querySelector('select').value),road.querySelector('[data-speed]').valueAsNumber,road.querySelector('[data-safe]').valueAsNumber)
    road.querySelector('[role=status]').textContent=result?`Препятствие +${result.base} · скорость +${result.excess} · всего +${result.total}`:'Нужны целые значения от нуля.'
  }
  road.oninput()
}

const stageNames=coldStages.map(([name],i)=>i+' · '+name)
function coldPanel(){
  const slots=Array.from({length:6},(_,i)=>'Герой '+(i+1))
  const form=`<div class="cpPair">
      ${field('Имя или позывной','<input data-call type="text" maxlength="40" autocomplete="off">')}
      ${menu('stage','Текущая стадия',stageNames)}
    </div>
    <div class="cpPair">${Object.entries(coldOptions).map(([key,[label,values]])=>menu(key,label,values)).join('')}</div>
    <div class="nwConditions">${Object.entries(coldFlags).map(([k,v])=>check(k,v)).join('')}</div>
    <div class="cpTotal" data-meter role="status"></div>
    <div data-symptom></div>
    <button type="button" data-hour class="primary">${icon('dices')}За час · 1к100</button>
    <div class="cpTotal" data-last role="status"></div>
    <button type="button" data-blind class="small">${icon('dices')}Снежная слепота · 1к6</button>
    <div class="cpTotal" data-vision role="status"></div>`
  return `<h3>Гипотермия · с. 58–59</h3>
    ${menu('slot','Участник перехода',slots)}
    ${slots.map((_,i)=>`<div class="cpFields" data-exposure="${i}"${i?' hidden':''}>${form}</div>`).join('')}
    ${fold('Как вести переход',`<p>Проверяйте условия заново каждый час. Счётчик не складывается с прошлым. Если 1к100 строго меньше счётчика, добавляется стадия. Успех не снимает прежние симптомы.</p>
    <p>Ветер отмечайте для дополнительного охлаждения. На стоянке одежда или купол уменьшают штраф до 5. На буксире под куполом нет надбавки пассажира. Для открытой киберконечности отдельно считайте −1 к силе и рефлексам этой конечности за час до укрытия или обогрева.</p>
    <p>Сообщайте только симптомы. Игрок может отметить стадию на листе. После лечения верните стадию к нулю. На седьмой стадии нужна проверка ТЕЛО −5 каждый час. Итог определяет Рефери.</p>
    <p>После часа на ярком снегу без защиты можно определить длительность слепоты. Киберглаза без компенсации вспышек тоже уязвимы.</p>`)}`
}
function bindCold(root,askDice){
  const slot=root.querySelector('[data-slot]')
  const panels=root.querySelectorAll('[data-exposure]')
  slot.onchange=()=>panels.forEach((p,i)=>{p.hidden=i!==slot.selectedIndex})
  panels.forEach((panel,i)=>{
    const get=k=>panel.querySelector('[data-'+k+']')
    const stage=get('stage'),last=get('last'),hour=get('hour')
    const name=()=>get('call').value.trim()||'Герой '+(i+1)
    function conditions(){
      const flags=Object.keys(coldFlags).map(k=>[k,get(k).checked])
      return {jack:Number(get('jack').value),travel:Number(get('travel').value),...Object.fromEntries(flags)}
    }
    function draw(){
      const n=Number(stage.value)
      slot.options[i].textContent=name()+' · стадия '+n
      const {parts,total}=coldMeter(conditions())
      const values=Object.values(parts).filter(Boolean)
      get('meter').textContent='Счётчик · '+(values.length>1?values.join(' + ')+' = ':'')+total+'%'
      get('symptom').textContent=coldEffects(n).text
      hour.disabled=n===7
    }
    panel.oninput=e=>{
      if(e.target===stage)last.textContent=''
      draw()
    }
    hour.onclick=()=>askDice(name()+' · за час на холоде',[{count:1,sides:100}],roll=>{
      const face=roll(100),n=Number(stage.value)
      const result=coldHour(n,conditions(),face)
      stage.value=result.stage
      last.textContent=`1к100 · ${face} при счётчике ${result.total} · ${result.stage>n?'новая стадия '+result.stage:'без изменений'}`
      draw()
    })
    get('blind').onclick=()=>askDice(name()+' · снежная слепота',[{count:1,sides:6}],roll=>{
      get('vision').textContent=`Полная слепота · ${roll(6)*10} мин. Затем ещё час нечёткого зрения.`
    })
    draw()
  })
}

function outcomePanel(){
  return `<h3>Передача файлов · с. 50, 52–53</h3>
    <p>Цель — попасть в «Цюрих» к 08:00 во вторник. Пресс-релиз выходит в 08:15. В 08:30 фиксируется цена сделки.</p>
    ${check('missing','Файлы так и не передали')}
    <div class="cpPair">
      ${field('Время передачи во вторник','<input data-time type="time" value="08:00" step="60">')}
      ${field('Героев в команде','<select data-party>'+[3,4,5,6].map(n=>option(n,n,4)).join('')+'</select>')}
    </div>
    ${field('Всего получено от Ньюмана, eb','<input data-received type="number" min="0" step="0.01" value="0" inputmode="decimal">')}
    ${check('harm','Крупный ущерб или гибель мирных жителей')}
    <div class="cpInset" data-outcome role="status"></div>
    <small>Раздатку 6 выдайте в начале отдельно от остальных. Номера раздаток для финала приведены по с. 60. Деньги героев не меняются.</small>`
}
function bindOutcome(root){
  const get=k=>root.querySelector('[data-'+k+']')
  const panel=root.querySelector('[data-nw-panel=outcome]'),result=get('outcome')
  panel.oninput=()=>{
    const time=get('time')
    const missing=get('missing').checked
    time.disabled=missing
    get('received').disabled=missing
    const count=Number(get('party').value)
    const received=missing?0:get('received').valueAsNumber
    const deal=nwOutcome(missing?null:time.valueAsNumber/60000,count,received,get('harm').checked)
    if(!deal){result.textContent='Укажите время передачи и сумму от нуля с точностью до цента.';return}
    const {onTime,handouts,total,share,remainder}=deal
    const payout=missing?'Без передачи файлов награды нет.':
      `Награда 10 000 eb. Ранее получено · ${amount(received)}. К выплате · ${amount(total)}. На ${count} чел. по ${amount(share)}.${remainder?' Остаток · '+amount(remainder)+'.':''}`
    result.innerHTML=`<strong>${onTime?'Торги остановлены · поглощение сорвано':'Слияние с Петрохем состоялось'}</strong>
      <p>${payout}</p>
      <p>Сразу · раздатка ${handouts[0]} (с. ${onTime?61:60}). При поиске новостей · раздатка ${handouts[1]} (с. ${onTime?61:62})${onTime?' через две недели':''}.</p>
      ${handouts.includes(5)?'<b>Розыск · добавьте раздатку 5 со с. 61.</b>':''}`
  }
  panel.oninput()
}

export function northReferee(tools){
  const sections=[['scenes','Сцены',scenesPanel()],['cast','Персонажи',castPanel()],
    ['cold','Холод',coldPanel()],['outcome','Финал',outcomePanel()]]
  const root=refereeWindow(tools,'nw','Северо-Западный проход',sections,nwCast)
  bindScenes(root,tools.askDice)
  bindCold(root,tools.askDice)
  bindOutcome(root)
}
