import {button,icon,esc} from './views.js'
import {baseRent} from './red-housing.js'
import {roleCheck,medicineLevel} from './red-abilities.js'
import {skillLabel} from './red-skills.js'
import {checkFormula} from './red-check.js'
import {recoverable} from './red-therapy.js'
import {rooms,tenancies,morale,drills,buildRoom,changeHQAccess,level,roomLimit,moraleRank,practiced,train,hqAward,hqHumanity,readHQ} from './red-hq.js'

const act=(id,text,symbol='',disabled=false)=>button('redHQ',text,symbol,'small',id,disabled?'disabled':'')
const panel=(id,title,body)=>`<details data-red-hq-panel="${id}"><summary>${title}${icon('chevron-down',16)}</summary>${body}</details>`
const field=(title,control)=>`<label class="field"><span>${title}</span>${control}</label>`
const input=(key,title,s,max)=>field(title,`<input maxlength="${max}" data-hq="${key}" value="${esc(s[key])}">`)
const select=(key,title,list,value)=>field(title,`<span class="select"><select data-hq="${key}">
  ${list.map(([id,text])=>`<option value="${esc(id)}" ${value===id?'selected':''}>${esc(text)}</option>`).join('')}
  </select>${icon('chevron-down',15)}</span>`)
const tick=(key,text,checked=false)=>`<label class="redRepTick"><input type="checkbox" data-hq="${key}" ${checked?'checked':''}>${text}</label>`
function baseInfo(s){
  if(!s.tenancy)return ''
  const [name,beds]=tenancies[s.tenancy]
  const n=s.access&&s.rooms.rent||0
  return name+' · '+baseRent(s.tenancy,!!n)+' eb/мес. · спальных мест '+(beds+Math.max(0,n-1))
}
function profile(s){
  return panel('profile','База и проживание',
    input('name','Название',s,100)+input('location','Расположение',s,160)+
    select('tenancy','Аренда штаба',[['','Своё помещение или покровитель'],...Object.entries(tenancies).map(([k,[name]])=>[k,name])],s.tenancy)+
    tick('resident','Живу здесь. Применять скидку к моему жилью этого типа',s.resident)+
    field('Описание, сотрудники и заметки',`<textarea data-hq="notes" rows="3" maxlength="3000">${esc(s.notes)}</textarea>`)+
    act('save','Сохранить базу','check')+
    '<small>Аренду оплачивайте в разделе жилья. Доли участников при совместной оплате согласуйте с рефери.</small>')
}
export function hqChecks(h,d){
  const list=[],r=d.ranks
  function group(id,keys,bonus=2){
    if(!level(h,id))return
    for(const key of keys){
      const role=key==='Хирургия'?'surgery':key==='Торг'?'deal':''
      const base=role?roleCheck(h,d,role)?.base:d.bases[key]-(id==='server'?d.training.active.field||0:0)
      if(Number.isFinite(base))list.push({title:rooms[id][0]+' · '+skillLabel(h,key)+' +'+bonus,base:base+bonus,id})
    }
  }
  if(r.lawman||r.media)group('wall',['Композиция','Криминология','Криптография','Дедукция','Образование','Фальсификация','Поиск информации','Фотография/видео'],r.lawman&&level(h,'wall')===2?3:2)
  if(r.lawman&&level(h,'cell')===2)group('cell',['Допрос'])
  if(r.fixer)group('lounge',['Взяточничество','Бюрократия','Бизнес','Общение','Проницательность','Убеждение','Торговля','Торг'])
  if(r.fixer&&moraleRank(h)>=5)group('morale',['Торг'])
  if(r.medtech){
    group('medical',['Первая помощь','Парамедицина','Хирургия'])
    if(level(h,'medical')===2)group('medical',Object.keys(h.skillNames).filter(k=>(k==='Наука'||k.startsWith('science.'))&&/^химия$/i.test(h.skillNames[k])),medicineLevel(d.training.active))
  }
  if(r.netrunner&&level(h,'server')===2)group('server',['Электроника/безопасность'],r.netrunner)
  if(r.rockerboy)group('studio',['Актёрское мастерство','Композиция','Игра на инструменте',...Object.keys(h.skillNames).filter(k=>k.startsWith('music.')),'Живопись/рисование/скульптура','Фотография/видео'],2*Math.max(1,h.hq.weeks))
  return list
}
function benefits(h,d){
  const rank=moraleRank(h),skills=practiced(h)
  const options=hqChecks(h,d)
  const training=drills.map(k=>[k,k])
  return (rank?`<div class="redHqBlock"><b>Моральный буст · ${rank}/10</b>
    <small>${rank>=9?'Лучший из двух к6':rank>=4?'1к6':'Половина 1к6'} ЧЕЛ в начале месяца · доступно к восстановлению <span data-hq-restore>${recoverable(h,d.gear)}</span></small>
    ${h.hq.recovered===h.housing.month?'<small>В этом месяце уже использовано.</small>':act('recover','Восстановить ЧЕЛ','heart-pulse',!recoverable(h,d.gear))}</div>`:'')+
    (level(h,'training')?`<div class="redHqBlock"><b>Тренировка · неделя</b>
      ${skills.length?`<small>+1 · ${skills.join(', ')}</small>`:''}
      ${select('first','Навык',training,skills[0])}
      ${d.ranks.solo&&level(h,'training')===2?select('second','Второй навык Соло',[['','Без второго навыка'],...training],skills[1]):''}
      ${act('train','Отработать навыки','check')}</div>`:'')+
    (options.length?`<div class="redHqBlock">${select('check','Проверка с бонусом штаба',options.map(({title,base},i)=>[i,title+' · '+base]))}
      <small>Используйте только в подходящей ситуации. Остальные проверки листа этот бонус не получают.</small>
      ${act('check','Проверка','dices')}
      ${d.ranks.rockerboy&&level(h,'studio')===2?`<small>Студия · недель на проекте ${h.hq.weeks}. После провала можно добавить неделю. На единице проект пропадёт.</small>
      <div class="redRepRow">${act('week','Неделя в студии','plus',h.hq.weeks>=999)}${act('finish','Завершить проект','check',!h.hq.weeks)}</div>`:''}</div>`:'')
}
export function refreshHQ(h,d,root){
  if(!root)return
  const amount=recoverable(h,d.gear)
  const label=root.querySelector('[data-hq-restore]'),button=root.querySelector('[data-value=recover]')
  if(label)label.textContent=amount
  if(button)button.disabled=!amount
  const select=root.querySelector('[data-hq=check]')
  if(select)hqChecks(h,d).forEach(({title,base},i)=>select.options[i].textContent=title+' · '+base)
}
function upgrade(h,id){
  const s=h.hq,n=s.rooms[id]||0,max=roomLimit(s,id),[label,first,second]=rooms[id]
  const title=n?label+' · '+(n>1?'мод. '+(n-1):'есть'):label
  return panel(id,title,`<small>${first}</small>${id==='morale'?`<ol>${morale.map((text,i)=>`<li class="${n>i+1?'built':''}">${text}</li>`).join('')}</ol>`:`<small>Модернизация · ${second}</small>`}
    ${!max?'<small>Укажите платную аренду в разделе базы.</small>':n<max?act('build:'+id,(n?'Модернизировать':'Построить')+' · 40 ОУ ШК','plus',s.points<40||!s.access):'<small>Максимальный уровень</small>'}
    ${id==='garage'&&n?tick('wreck','Машина безвозвратно уничтожена')+act('garage','Списать гараж без возврата очков','trash-2',!s.access):''}`)
}
export function hqView(h,d,print=false){
  const s=h.hq,built=Object.keys(s.rooms)
  const title='Штаб-квартира'+(s.name?' · '+esc(s.name):'')
  const status=s.access?'Улучшений · '+built.length:'Доступ потерян · бонусы отключены'
  const head=`<div class="redHqBalance"><b>${s.points} ОУ ШК</b><span>${status}</span></div>`
  const address=[esc(s.location),baseInfo(s)].filter(Boolean).join(' · ')
  if(print){
    if(!built.length&&!s.points&&!s.name&&!s.location&&!s.notes&&!s.tenancy)return ''
    return `<div class="redHub"><h4>${title}</h4>${head}<p>${address}</p><p>${built.map(id=>rooms[id][0]+(s.rooms[id]>1?' · мод. '+(s.rooms[id]-1):'')).join(', ')}</p>
      ${practiced(h).length?`<p>Тренировка +1 · ${practiced(h).join(', ')}</p>`:''}<p>${esc(s.notes)}</p></div>`
  }
  return `<div class="redHub redHq">${panel('main',title,head+
    `<small>${address}</small>
    <div class="redRepRow">${field('Групповая награда',`<input data-hq="award" type="number" min="1" max="999999" step="1" placeholder="40" required>`)}
    ${act('award','Начислить ОУ ШК','plus')}</div>
    <small>Введите групповые ОУ один раз за миссию. Это завершает тренировку. Личные очки начисляются отдельно в «Развитии». Решения по базе принимает вся команда.</small>`+
    profile(s)+benefits(h,d)+panel('rooms','Улучшения и модернизации',Object.keys(rooms).map(id=>upgrade(h,id)).join(''))+
    panel('access','Доступ и потеря штаба',act(s.access?'lost':'back',s.access?'Приостановить бонусы':'Вернуть доступ','rotate-ccw')+
      tick('confirm','Штаб уничтожен. Удалить все улучшения и записи, сохранить остаток очков')+act('destroy','Списать штаб','trash-2'))+
    '<small>Interface Kr45n1y · стр. 34–40. Данные команды хранятся в этом листе.</small>')}</div>`
}
export function changeHQ(h,d,target,tools){
  const [op,key]=target.dataset.value.split(':'),s=h.hq
  const get=k=>target.closest('.redHq').querySelector('[data-hq="'+k+'"]')
  const warn=msg=>tools.show('Штаб-квартира','<p>'+msg+'</p>')
  let error
  if(op==='save'){
    const next={...s}
    for(const k of ['name','location','tenancy','notes'])next[k]=get(k).value.trim()
    next.resident=get('resident').checked
    try{h.hq=readHQ(next,h.housing.month)}catch{return warn('Проверьте аренду штаба, проживание и число дополнительных кроватей.')}
  }else if(op==='award')error=hqAward(h,get('award').valueAsNumber)
  else if(op==='build')error=buildRoom(h,key)
  else if(op==='train')error=train(h,[get('first').value,get('second')?.value].filter(Boolean))
  else if(op==='recover'){
    const count=moraleRank(h)>=9?2:1
    return tools.askDice('Моральный буст · ЧЕЛ',[{count,sides:6}],roll=>{
      const dice=Array.from({length:count},()=>roll(6))
      tools.done('к6 ('+dice.join(', ')+') · восстановлено ЧЕЛ '+hqHumanity(h,d,dice))
    })
  }else if(op==='check'){
    const check=hqChecks(h,d)[+get('check').value]
    if(!check)return
    if(check.id==='studio'&&s.weeks)check.onResult=(result,penalty)=>{
      if(result.face===1){s.weeks=0;tools.done()}
      tools.show(check.title,`<p>${checkFormula(check.base,penalty,result)} = <b>${result.total}</b></p>${result.face===1?'<p>Проект пропал. Накопленный бонус сброшен.</p>':''}`)
    }
    return tools.rollRedCheck(check)
  }else if(op==='finish'||op==='week'){
    if(!d.ranks.rockerboy||level(h,'studio')!==2)return
    s.weeks=op==='week'?Math.min(999,s.weeks+1):0
  }else{
    if(op==='destroy'&&!get('confirm').checked||op==='garage'&&!get('wreck').checked)return warn('Подтвердите безвозвратную потерю галочкой.')
    error=changeHQAccess(h,op)
  }
  if(error)return warn(error)
  tools.done(op==='award'?'Баланс · '+s.points+' ОУ ШК':'')
}
