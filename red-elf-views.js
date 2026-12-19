import {button,icon,esc} from './views.js'
import {askRedCheck,checkFormula} from './red-check.js'
import {elfAction,elfAccess,elfInfo,elfItems,elfSkills,elfText,elfTitles} from './red-elf.js'

const action=(op,title,symbol='',disabled=false)=>button('redElf',title,symbol,'small',op,disabled?'disabled':'')
const panel=(key,title,content)=>`<details data-red-elf-panel="${key}"><summary>${title}${icon('chevron-down',16)}</summary>${content}</details>`
const row=content=>`<div class="elfRow">${content}</div>`
const option=(key,text,current)=>`<option value="${esc(key)}" ${key===current?'selected':''}>${esc(text)}</option>`
const select=(key,label,options,edit=false)=>`<label class="field"><span>${label}</span><span class="select"><select ${edit?'data-red-elf':'data-elf-field'}="${key}">${options}</select>${icon('chevron-down',14)}</span></label>`
const range=(min,max,n)=>Array.from({length:max-min+1},(_,i)=>option(min+i,min+i,n)).join('')
const input=(key,title,value='',max=999999999)=>`<label class="field"><span>${title}</span>
  <input type="number" inputmode="numeric" min="1" max="${max}" data-elf-field="${key}" value="${value}"></label>`
const text=(e,key,label)=>`<label class="field"><span>${label}</span>
  <input data-red-elf="text:${key}" maxlength="${elfText[key]}" value="${esc(e[key])}"></label>`
const trained=r=>Object.entries(r.levels).filter(([,n])=>n)
const statLine=r=>Object.entries(r.effective).map(([k,n])=>k+' '+n).join(' · ')
const status=(e,r)=>`Ранг ${r.rank}${r.title?' · '+r.title:''} · ПЗ ${r.current}/${r.hp} · ${e.gp} gp`
const effects=(e,r)=>[r.armor&&r.armor.name+' · ОС '+r.armor.sp,
  e.miasma?'Миазмы · PvP':'Вне Миазм',e.sick&&'Болезнь Возрождения · СКО 1',
  !r.current?'Возвращение в лагерь':r.penalty&&'Тяжёлое ранение · −2'].filter(Boolean).join(' · ')
const inventory=e=>Object.entries(e.kit).map(([k,n])=>elfItems[k].name+' ×'+n).join(' · ')

function printed(e,r){
  if(!e.ready)return ''
  return `<div class="redElf"><h4>Elflines Online · ${esc(e.name)}</h4><p>${status(e,r)}<br>${effects(e,r)}</p>
    ${e.guild?`<p>Эльфлайн · ${esc(e.guild)}</p>`:''}${e.camp?`<p>Лагерь · ${esc(e.camp)}</p>`:''}
    <p>${statLine(r)}</p><p>Уровень / основа · ${trained(r).map(([k,n])=>elfSkills[k][0]+' '+n+'/'+r.bases[k]).join(' · ')}</p>
    ${inventory(e)?`<p>${inventory(e)}</p>`:''}${e.notes?`<p class="elfNotes">${esc(e.notes)}</p>`:''}</div>`
}
function training(e,r){
  const stats=e.ready?statLine(r):`<div class="elfStats">${Object.entries(e.stats).map(([k,n])=>
    select('stat:'+k,k,range(3,8,n),true)).join('')}</div>`
  const skills=Object.entries(elfSkills).map(([key,[name,stat,cost]])=>{
    const level=r.levels[key],label=name+(cost?' ×2':'')
    const left=e.ready?`<div>${label}<small>${stat} ${r.effective[stat]} + навык ${level}</small></div>`:
      select('skill:'+key,label+' · '+stat,range(key==='elvish'?4:0,6,level),true)
    return row(left+(e.ready?action('roll:'+key,'Основа '+r.bases[key],'dices',!r.current):`<b>${r.bases[key]}</b>`))
  }).join('')
  return panel('stats',e.ready?'Характеристики':'ХАР · '+r.statPoints+'/50',stats)+
    panel('skills',e.ready?'Навыки и проверки':'Навыки · '+r.skillPoints+'/60',
      `<small>${e.ready?'Основа до штрафа за ранение. Уклоняться от стрел можно при любом РЕФ. Для общения с игроком вне механики ELO используйте навыки героя RED.':'Эльфийский 4 бесплатно. Справа указана основа проверки. Двойная стоимость отмечена ×2.'}</small>`+skills)
}
function advance(e,r){
  const label=step=>step.map(k=>elfTitles[k]?k+' +1':elfSkills[k][0]+' +2').join(' · ')
  const history=e.steps.map((step,i)=>`<li>${i+1} · ${label(step)}</li>`).join('')
  const picks=twice=>Object.entries(elfSkills).filter(([k,[,,cost]])=>r.levels[k]<=8&&!!cost===twice)
    .map(([k,[name]])=>option(k,name+' · '+r.levels[k])).join('')
  const normal=picks(false),double=picks(true)
  const next=r.rank===10?'<p>Максимальный ранг.</p>':r.rank<3?
    row(select('increase','ХАР +1',Object.keys(elfTitles).filter(k=>r.stats[k]<10).map(k=>option(k,k+' · '+r.stats[k])).join(''))+
      action('rank','Повысить ранг','plus',!r.current)):
    row(select('double','Один навык ×2',double)+action('rankDouble','Повысить на 2','plus',!r.current||!double))+
    row(select('first','Или два разных навыка',normal)+select('second','Второй навык',option('','Выберите')+normal)+
      action('rankPair','Оба на 2','plus',!r.current||!normal))
  return panel('rank','Ранг · '+r.rank+'/10',next+(history?`<ol>${history}</ol>${action('undo','Отменить повышение','rotate-ccw',!r.current)}`:''))
}
function wallet(h,d){
  const e=h.elf,{included,paid}=elfAccess(h,d)
  const subscription=included?'Включено в образ жизни':paid?'Подписка оплачена':'Подписка 20 eb'
  const kit=[h.kit.rushRevolution?'Шлем есть':'Нужен RUSH Revolution',h.kit.revolutionGame?'Проверьте название игры':'Нужна копия игры']
  return panel('wallet',`Кошелёк · ${e.gp} gp`,`<p>Месяц ${h.housing.month} · ${subscription}. В кошельке RED ${h.money} eb.</p>
    <small>${kit.join(' · ')}. Можно учесть вещи и доступ вручную.</small>
    ${paid?'':action('subscribe','Оплатить месяц · 20 eb','hand-coins',h.money<20)}
    ${row(input('eb','Потратить eb',1)+action('exchange','Купить gp · 1 к 100'))}
    ${row(input('gp','Сумма в gp')+action('gain','Получить','plus')+action('pay','Потратить','minus'))}
    <small>Если в Миазмах вы убили игрока из другого Эльфлайна, начислите себе 1 000 gp, когда он уплатит налог или снимет болезнь.</small>`)
}
function shop(e){
  const options=Object.entries(elfItems).map(([k,item])=>option(k,item.name+' · '+item.price+' gp')).join('')
  const owned=Object.entries(e.kit).map(([k,n])=>{
    const item=elfItems[k]
    const properties=item.sp?'ОС '+item.sp+(item.penalty?' · −'+item.penalty+' РЕФ, ЛВК, СКО':''):
      item.dice?item.dice+'к6 · СКА '+(k==='long'&&n>=2?2:item.rof):''
    return `<li><b>${item.name} ×${n}</b><small>${[properties,item.tip].filter(Boolean).join(' · ')}</small></li>`
  }).join('')
  return panel('shop','Арсенал · '+e.gp+' gp',
    select('item','Предмет',options)+row(input('qty','Количество',1,9999)+action('buy','Купить','plus')+
    action('loot','Добыча')+action('discard','Убрать','minus'))+
    `<small>«Добыча» добавляет предмет бесплатно. «Убрать» списывает без возврата gp. Продажу проведите через кошелёк.</small>
    ${owned?`<ul>${owned}</ul>`:''}`)
}
function battle(e,r){
  const armor=option('','Без доспеха',e.armor)+Object.keys(e.kit).filter(k=>elfItems[k].sp)
    .map(k=>option(k,elfItems[k].name+' · ОС '+elfItems[k].sp,e.armor)).join('')
  const injury=r.current?row(input('hp','Урон после брони')+action('hit','Получить урон','minus'))+
    `<small>При 0 ПЗ вы вернётесь в последний лагерь. Сразу спишутся 2 000 gp. Если денег мало, действует Болезнь Возрождения.</small>`:
    `<p>Лагерь · ${esc(e.camp)||'уточните у рефери'}. ${e.sick?'Болезнь Возрождения':'Налог уплачен'}.</p>`+
    row(input('hp','ПЗ по решению рефери','',r.hp)+action('revive','Возродиться','plus'))
  const healing=r.current&&!e.miasma&&e.damage?
    row(action('rest','Стабилизирован · минута вне боя')+action('herbs','Травы · +'+(r.stats.ТЕЛО+r.stats.ВОЛЯ)+' ПЗ','',!e.kit.herbs)):''
  const weapons=Object.keys(e.kit).filter(k=>elfItems[k].dice&&k!=='bow')
  if(e.kit.bow)weapons.push('arrow','poisoned')
  const attacks=weapons.map(k=>{
    const arrow=['arrow','poisoned'].includes(k)
    const dice=k==='poisoned'?2:arrow?4:elfItems[k].dice
    const name=arrow?'Лук · '+(k==='poisoned'?'яд':'стрелы')+' ×'+(e.kit[k]||0):elfItems[k].name
    return row(action('strike:'+k,name,'dices',!e.kit[k])+action('damage:'+k,'Урон '+dice+'к6'))
  }).join('')
  return panel('battle','Бой и лечение · '+r.current+'/'+r.hp+' ПЗ',
    select('armor','Надето',armor,true)+injury+(e.sick?action('cure','Снять болезнь · 2 000 gp','',e.gp<2000):'')+
    (r.current?row(action('zone',e.miasma?'Выйти из Миазм':'Войти в Миазмы')):'')+healing+
    `<small>В Миазмах доступен PvP, лечение заблокировано. Вне их после срочной помощи травма считается вылеченной. Износ и травмы запишите ниже. Ремонт занимает минуту и стоит половину цены RED в gp.</small>
    ${r.current?attacks:''}${e.kit.bow?'<small>Стрела расходуется после проверки атаки. Ядовитая · СЛ13 сопротивления, при провале 2к6 прямо по ПЗ.</small>':''}`)
}
export function elfView(h,d,print=false){
  const e=h.elf
  if(!e)return ''
  const r=elfInfo(e)
  if(print)return printed(e,r)
  const setup=`<small>Без роли и Удачи. Распределите 50 очков ХАР и 60 навыков. После создания изменять их можно повышением ранга.</small>
    ${row(action('example','Пример лучника','',r.statPoints!==27||r.skillPoints>0)+action('start','Завершить создание','check'))}`
  const details=e.ready?`<p>${effects(e,r)}</p>${row(text(e,'guild','Эльфлайн')+text(e,'camp','Последний лагерь'))}
    ${battle(e,r)}${shop(e)}${wallet(h,d)}`:setup
  return `<details class="redElf" data-red-elf-panel="main"><summary>Elflines Online${icon('chevron-down',16)}</summary>
    <small>Interface · стр. 306–309 · отдельный персонаж</small>
    ${text(e,'name','Эльфийское имя')}<strong>${status(e,r)}</strong>
    ${details}${training(e,r)}${e.ready?advance(e,r):''}
    <label class="field"><span>Заметки эльфа</span><textarea rows="3" maxlength="${elfText.notes}" data-red-elf="text:notes">${esc(e.notes)}</textarea></label>
  </details>`
}

function roll(e,r,skill,title,tools,ammo){
  const base=r.bases[skill],penalty=r.penalty
  // У эльфа свои штрафы, нет УДЧ и преимуществ Соло.
  askRedCheck(tools.askDice,{base,penalty,title,allowLuck:false},result=>{
    if(ammo){
      if(!--e.kit[ammo])delete e.kit[ammo]
      tools.done()
    }
    tools.show(title,`<div class="diceResult row"><b>${result.total}</b><div>${checkFormula(base,penalty,result)}</div></div>
      ${ammo?`<p>Стрел осталось · ${e.kit[ammo]||0}</p>`:''}`)
  })
}
export function changeElf(h,d,target,tools){
  const e=h.elf,r=elfInfo(e)
  const [op,key]=(target.dataset.redElf||target.dataset.value).split(':')
  const field=k=>target.closest('.redElf').querySelector(`[data-elf-field="${k}"]`).value
  const finish=(type,what,value)=>tools.done(elfAction(h,d,type,what,value))
  if(op==='stat'||op==='skill')return finish(op,key,Number(target.value))
  if(op==='text')return finish(op,key,target.value)
  if(op==='armor')return finish(op,target.value)
  if(op==='zone')return finish(op,'',!e.miasma)
  if(op==='rank')return finish(op,[field('increase')])
  if(op==='rankDouble')return finish('rank',[field('double')])
  if(op==='rankPair')return finish('rank',[field('first'),field('second')])
  if(['buy','loot','discard'].includes(op))return finish(op,field('item'),Number(field('qty')))
  if(['hit','revive','exchange','pay','gain'].includes(op))return finish(op,'',Number(field(op==='exchange'?'eb':op==='hit'||op==='revive'?'hp':'gp')))
  if(!['roll','strike','damage'].includes(op))return finish(op)
  if(!e.ready||!r.current)return
  if(op==='roll'){
    if(Object.hasOwn(elfSkills,key))roll(e,r,key,elfSkills[key][0],tools)
    return
  }
  const ammo=['arrow','poisoned'].includes(key)?key:''
  const item=elfItems[ammo?'bow':key]
  if(!item?.dice||!e.kit[ammo?'bow':key]||key==='bow')return
  const title=item.name+(ammo?' · '+elfItems[ammo].name:'')
  if(op==='strike'){
    if(ammo&&!e.kit[ammo])return tools.done('Нет стрел.')
    return roll(e,r,ammo?'bow':'melee',title,tools,ammo)
  }
  const count=key==='poisoned'?2:item.dice
  tools.askDice(title+' · урон',[{count,sides:6}],next=>{
    const dice=Array.from({length:count},()=>next(6))
    const tip=key==='poisoned'?elfItems.poisoned.tip:ammo?'Примените полную ОС цели.':'Примените половину ОС цели с округлением вверх.'
    tools.show(title,`<div class="diceResult row"><b>${dice.reduce((a,b)=>a+b,0)}</b><div>${dice.join(' + ')}</div></div><p>${tip}</p>`)
  })
}
