import {button,esc} from './views.js'
import {skillLabel,skillType} from './red-skills.js'
import {consumeGear} from './red-gear.js'
import {devices} from './red-agents.js'
import {items} from './red-market.js'
import {addInjury,canInflate} from './red-trauma.js'
import {dogModes as modes,blackStock} from './red-black-gear.js'

const action=(op,title,icon='dices')=>button('redBlack',title,icon,'small',op)
const rules=[
  'Остаётся на месте, не атакует и не уклоняется.',
  'Держится в 8 м от владельца. Сканирует открытые участки до 50 м, замечает угрозы и защищает владельца под управлением ГМ. Не уклоняется от стрельбы.',
  'Предъявить образец запаха — действие. Дрон идёт по следу, ждёт хозяина на границе 50 м, не атакует и уклоняется только в ближнем бою.'
]
function dogControls(h,d){
  return (h.black.dogs||[]).map(({mode,hp,sp,agent},i)=>{
    const choose=(op,title,icon)=>action('dog:'+i+':'+op,title,icon)
    const active=d.gear.agent.key===agent,available=d.gear.agent.available
    const damage=hp>0?choose('hit','−1 ПЗ','minus'):''
    return `<div class="redOwned"><strong>№ ${i+1} · ${devices[agent].name} · ${hp}/25 ПЗ · ${sp}/11 ОС</strong>
      <small>${modes[mode]} · ${rules[mode]} Отзыв и смена режима свободны. Заряд на 48 часов, зарядка 1 час.</small>
      <div class="row wrapRow">${damage}${hp<25?choose('heal','+1 ПЗ','plus'):''}${sp?choose('wear','−1 ОС','minus'):''}${sp<11?choose('repair','+1 ОС','plus'):''}</div>
      ${active&&hp?`<div class="row wrapRow">${modes.map((name,j)=>j===mode?'':choose(j,name,'check')).join('')}
        ${mode===1?choose('scan','Восприятие')+choose('attack','Укус')+choose('damage','Урон · 4к6'):mode===2?choose('track','Выслеживание')+choose('marked','По метке · +4'):''}</div>`:
        !hp?'<small>Дрон выведен из строя.</small>':available.includes(agent)&&d.gear.agent.key?choose('pair','Привязать к текущему Агенту · 5 минут','check'):'<small>Выберите связанный Агент для управления.</small>'}
    </div>`
  }).join('')
}

export function blackControls(h,d,item){
  const {id,key}=item,s=h.black
  const checks=(type,bonus,condition)=>Object.keys(d.bases).filter(k=>skillType(k)===type)
    .map(k=>action('check:'+id+':'+k,skillLabel(h,k)+' · '+condition+' +'+bonus)).join('')
  let content=''
  switch(id){
    case 'bcDoberman': return dogControls(h,d)
    case 'bcScent':content=action('scent','Отметить цель · '+blackStock(h,key)+' шт.','target');break
    case 'bcDrinkMaster':
      if(blackStock(h,key)>0)content=action('drink','Налить · осталось '+blackStock(h,key),'minus')
      if(s.bcDrinkMaster>=10)content+=action('fill','Заправить 10 · 100 eb','hand-coins')
      break
    case 'bcCase':content=blackStock(h,key)>0?action('smoke','Выпустить дым · '+blackStock(h,key),'flame'):'<small>Дымовая граната израсходована.</small>';break
    case 'bcBanshee':content=checks('music',2,'пение');break
    case 'bcGuitar':content=checks('music',1,'гитара');break
    case 'bcSheath':content=action('hide','Спрятать оружие · +2');break
    case 'bcHolo':content=action('design:'+key,'Нарядов '+(h.kit[key]+(s.designs?.[key]||0))+' · новый за 100 eb','hand-coins');break
    case 'bcSonic':content=h.kit.bcTyphoid?'<small>С Typhoid в розетке · СЛ 16 в радиусе 100 м.</small>':'';break
    case 'bcFortify':content=action('scan','Урон по укрытию · +1к6');break
    case 'bcCity':
      content=`<label class="field"><span>Город · ${s.cities?'ещё одна лицензия':'первая лицензия'}</span><input data-city maxlength="60" placeholder="Например, Найт-Сити"></label>`+
        action('license',s.cities?'Добавить город · 100 eb':'Выбрать город','check')
      if(s.cities)content+='<small>'+s.cities.map(esc).join(' · ')+'</small>'+checks('area',1,'в городе')
      break
    case 'bcMedScan':content=action('consult','Консультация · 100 eb','hand-coins')+action('procedure','Процедура · 500 eb','hand-coins');break
    default:if(item.consumable&&key!=='bcNitro')content=action('use:'+key,'Использовать · −1','minus')
  }
  return content?'<div class="'+(item.agentApp?'redAgentRow':'row wrapRow')+'">'+content+'</div>':''
}
const repairTime=cost=>cost<=20?'1 ч':cost<=50?'6 ч':cost<=100?'сутки':cost<=500?'1 неделя':'2 недели'
export function neckProtection(h){
  if(h.black.airRider==='inflated')return action('deflate','AirRider · СКО −5 · сдуть действием','minus')
  if(h.black.airRider==='empty')return action('canister','AirRider · заменить баллон CO₂ за 20 eb','hand-coins')
  if(h.kit.racerBracer)return '<small>Браслет Гонщика · иммунитет к хлыстовой травме шеи.</small>'
  if(canInflate(h))return action('crash','Авария · защитить шею подушками AirRider','shield')
  return ''
}
export function blackArmorControls(h,d){
  let html=neckProtection(h)
  if(h.kit.bcExecutive&&h.wear.body)html+=action('regen','День без потери ОС · +1','plus')
  for(const armor of [d.gear.worn.head,d.gear.worn.body]){
    if(armor?.id==='bcMontage')html+=action('design:'+armor.key,armor.label+' · рисунков '+(1+(h.black.designs?.[armor.key]||0))+' · новый за 20 eb','hand-coins')
  }
  if(h.kit.bcJeeves)for(const part of ['body','head']){
    const armor=d.gear.worn[part]
    if(armor&&armor.price<=1000&&!armor.unrepairable&&h.wear[part])
      html+=action('restore:'+part,'Jeeves · '+(part==='head'?'голова':'тело')+' · '+repairTime(armor.price),'settings-2')
  }
  return html
}

function pay(h,cost){
  if(h.money<cost)return 'Не хватает '+(cost-h.money)+' eb.'
  h.money-=cost
  return ''
}
function dice(tools,count,title){
  return tools.askDice(title,[{count,sides:6}],roll=>{
    const total=Array.from({length:count},()=>roll(6)).reduce((a,b)=>a+b,0)
    tools.show(title,'<div class="diceResult row" role="status"><b>'+total+'</b> '+count+'к6</div>')
  })
}
export function useBlackItem(h,d,target,tools){
  const [op,key,arg]=target.dataset.value.split(':')
  const s=h.black,agent=d.gear.agent,app=id=>agent.active.includes(id)
  const check=(name,bonus)=>tools.rollRedCheck({name,base:d.bases[name]+bonus,title:skillLabel(h,name)+' · +'+bonus})
  const done=tools.done
  if(op==='crash'&&canInflate(h)){
    const error=addInjury(h,d,'head.8',true,'crash')
    return done(error||'Подушки AirRider предотвратили хлыстовую травму шеи. СКО −5, минимум 1.')
  }
  if(op==='deflate'&&s.airRider==='inflated'){
    s.airRider='empty'
    return done('Подушки сдуты. Для следующей аварии нужен новый баллон.')
  }
  if(op==='canister'&&s.airRider==='empty'){
    const error=pay(h,20)
    if(error)return done(error)
    delete s.airRider
    return done('Баллон CO₂ заменён. AirRider снова готов.')
  }
  if(op==='dog'){
    const dog=s.dogs?.[Number(key)]
    if(!dog)return
    if(arg==='hit'&&dog.hp)dog.hp--
    else if(arg==='heal'&&dog.hp<25)dog.hp++
    else if(arg==='wear'&&dog.sp)dog.sp--
    else if(arg==='repair'&&dog.sp<11)dog.sp++
    else if(arg==='pair'&&agent.key&&agent.available.includes(dog.agent))dog.agent=agent.key
    else if(!dog.hp||dog.agent!==agent.key)return
    else if(['0','1','2'].includes(arg))dog.mode=Number(arg)
    else if(arg==='damage'&&dog.mode===1)return dice(tools,4,'Doberman 500 · укус')
    else if(dog.mode===1&&['scan','attack'].includes(arg)||dog.mode===2&&['track','marked'].includes(arg)){
      const title=arg==='scan'?'Восприятие':arg==='attack'?'Укус':'Выслеживание'
      return tools.rollRedCheck({title:'Doberman 500 · '+title,base:arg==='marked'?14:10,independent:true})
    }else return
    return done()
  }
  if(op==='scan'&&app('bcFortify'))return dice(tools,1,'4Tify · дополнительный урон по укрытию')
  if(op==='license'&&app('bcCity')){
    const name=target.closest('.redAgentApp')?.querySelector('[data-city]')?.value?.trim()
    if(!name||name.length>60)return done('Укажите город.')
    if(s.cities?.some(n=>n.toLowerCase()===name.toLowerCase()))return done('Такая лицензия уже есть.')
    if(s.cities?.length>=999)return done('Достигнут предел лицензий.')
    if(s.cities){const error=pay(h,100);if(error)return done(error)}
    s.cities??=[]
    s.cities.push(name)
    return done()
  }
  if(op==='check'&&Object.hasOwn(d.bases,arg)){
    if(key==='bcCity'&&app(key)&&s.cities&&skillType(arg)==='area')return check(arg,1)
    if(skillType(arg)==='music'){
      if(key==='bcGuitar'&&d.gear.count.bcGuitar)return check(arg,1)
      if(key==='bcBanshee'&&h.kit.bcBanshee)return check(arg,2)
    }
    return
  }
  if(op==='hide'&&h.kit.bcSheath)return check('Скрытие/обнаружение объекта',2)
  if(op==='use'&&items.get(key)?.sources?.black&&items.get(key).consumable&&!['bcScent','bcNitro'].includes(key))return done(consumeGear(h,key))
  if(op==='scent'&&h.kit.bcScent){
    if(s.bcScent===11){delete s.bcScent;return done(consumeGear(h,'bcScent'))}
    s.bcScent=(s.bcScent||0)+1
  }else if(op==='drink'&&blackStock(h,'bcDrinkMaster')>0)s.bcDrinkMaster=(s.bcDrinkMaster||0)+1
  else if(op==='fill'&&s.bcDrinkMaster>=10){
    const error=pay(h,100)
    if(error)return done(error)
    s.bcDrinkMaster-=10
    if(!s.bcDrinkMaster)delete s.bcDrinkMaster
  }else if(op==='smoke'&&blackStock(h,'bcCase')>0)s.bcCase=(s.bcCase||0)+1
  else if(op==='regen'&&h.kit.bcExecutive&&h.wear.body)h.wear.body--
  else if(op==='restore'&&h.kit.bcJeeves&&['head','body'].includes(key)){
    const armor=d.gear.worn[key]
    if(!armor||armor.price>1000||armor.unrepairable)return
    h.wear[key]=0
    if(armor.zone==='both')h.wear.head=h.wear.body=0
  }else if(op==='design'&&h.kit[key]&&(key==='bcHolo'||items.get(key)?.id==='bcMontage')){
    if(!agent.key)return done('Сначала подключите Агент.')
    const n=s.designs?.[key]||0
    if(n>=999)return done('Достигнут предел загрузок.')
    const error=pay(h,key==='bcHolo'?100:20)
    if(error)return done(error)
    s.designs??={}
    s.designs[key]=n+1
    return done('Загрузка займёт минуту. Смена образа занимает действие.')
  }else if(['consult','procedure'].includes(op)&&app('bcMedScan')){
    const hour=op==='consult'
    return done(pay(h,hour?100:500)||(hour?'+1 к Первой помощи или Хирургии на 1 час.':'+1 к Медицинской технологии или Хирургии на процедуру.'))
  }else return
  done()
}
