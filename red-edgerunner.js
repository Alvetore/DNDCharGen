// «Бегущие по Грани», стр. 25–30, 34. Эпоха не связана с методом создания героя.
import {equipment,maxMoney,changeBackpack,consumeGear} from './red-gear.js'
import {kitItem} from './red-market.js'
import {syncTherapy,recoverable} from './red-therapy.js'
import {changeRedHealth,changeRedHumanity,isRedDead} from './red.js'

export function readEdge(raw,kit={},month=1){
  const blank={enabled:false,freePort:false,berserk:0,bonus:0,doseMonth:0,withdrawal:0,rescued:false}
  if(raw===undefined)return blank
  const invalid=()=>{throw Error('Некорректные данные «Бегущих по Грани».')}
  if(!raw||typeof raw!=='object'||Array.isArray(raw))invalid()
  const e={...blank}
  for(const key of Object.keys(e)){
    if(typeof raw[key]!==typeof e[key])invalid()
    if(typeof e[key]==='number'&&!Number.isSafeInteger(raw[key]))invalid()
    e[key]=raw[key]
  }
  if(e.freePort&&!kit.neuroport||e.berserk< -1||e.berserk>20||e.berserk&&!kit.berserkEdge||
    e.bonus<0||e.bonus>12||e.doseMonth<0||e.doseMonth>month||!!e.bonus!==!!e.doseMonth||
    e.withdrawal<0||e.withdrawal>20||e.withdrawal&&e.doseMonth||e.rescued&&!e.withdrawal)invalid()
  return e
}

// Перенос стартового набора заменяет нейролинк вместе с признаком выдачи.
// Пока переход не прошёл проверки, кошелёк и список вещей не меняются.
export function setEra(h,mode){
  if(!['red','edge','starter'].includes(mode))return 'Неизвестная эпоха.'
  if(mode==='red'&&h.net.targets?.length)return 'Сначала отключитесь от Нейропортов целей.'
  const edge={...h.edge,enabled:mode!=='red'},kit={...h.kit}
  let refund=0,creation=h.creation,granted=h.granted,backpack=h.backpack
  if(mode==='starter'){
    if(kit.neuroport)return 'Нейропорт уже установлен.'
    if(h.missions.active?.loans.link)return 'Сначала верните выданный Нейролинк.'
    if(kit.link&&!h.fbc){
      delete kit.link
      if(creation?.issued.link){
        creation=structuredClone(creation)
        delete creation.issued.link
      }else if(granted.link){
        backpack={...backpack}
        const error=changeBackpack({backpack},'link',1)
        if(error)return error
        granted={...granted}
        delete granted.link
      }else refund=kitItem('link').price
    }
    kit.neuroport=1
    edge.freePort=true
  }
  const gear=equipment({...h,edge,kit,creation,granted})
  if(gear.problem)return gear.problem
  if(h.money+refund>maxMoney)return 'Сумма превышает предел кошелька.'
  Object.assign(h,{edge,kit,creation,granted,backpack,money:h.money+refund})
  syncTherapy(h,gear)
  return ''
}

export function availability(ranks){
  const {fixer=0,exec,media,rockerboy,lawman,nomad}=ranks
  const grade=fixer>=9?'Супер роскошь':fixer>=7?'Роскошь':fixer>=4?'Очень дорого':
    fixer||[exec,media,rockerboy].some(rank=>rank>=4)?'Дорого':''
  return [grade&&'Поштучно доступны дефицитные товары до категории «'+grade+'» включительно.',
    lawman>=4&&'Законнику доступны дорогие товары по работе с согласия ГМ.',
    nomad&&'Кочевнику доступны любые машины и улучшения поштучно.'].filter(Boolean).join(' ')
}

export const humanityEvents=[
  ['События · потеря','Ограбление, угроза смерти, участие в пытках или наблюдение за ними, подготовка к убийству или несправедливый суд.',
    'Первое убийство, тяжёлая травма, увиденное жестокое убийство или известие о потере близкого.',
    'Участие в убийстве невиновного или гибель близкого на ваших глазах.'],
  ['События · восстановление','Дружба, примирение с родными, победа над врагом или важная символическая победа.',
    'Спасение жизни или день отдыха с друзьями за 1 000 eb и более, до 10 друзей, раз в неделю.',
    'Свадьба, помолвка, рождение ребёнка, исполнение мечты или день отдыха за 10 000 eb и более, до 10 друзей, раз в месяц.'],
  ['Среда · потеря','Киббл в этом месяце, ночи в куб-отеле, работа на корпорацию или информационная перегрузка в городе без хорошей еды.',
    'Утрата без прощания, одна смертельная или три тяжёлые раны за месяц, голод либо больше недели в заключении.',
    'Больше недели в зоне боевых действий или затяжного бедствия.'],
  ['Среда · восстановление','Общение с близкими или другом, неделя настоящего отпуска либо жизнь за городом без лишений.',
    'Свежая еда или ночлег преимущественно в корпоративной комнате и лучше.',
    'Выполнены хотя бы четыре других условия восстановления от среды и меньше трёх условий потери.']
]
export const blockerBonus=(h,gear)=>h.edge?.doseMonth===h.housing.month?Math.min(h.edge.bonus,recoverable(h,gear)):0

export function edgeStatusLines(h,d){
  const e=h.edge
  return [e.berserk>0&&'Берсерк · '+e.berserk+' раундов',e.berserk===-1&&'Берсерк · восстановление',
    e.doseMonth&&(e.doseMonth===h.housing.month?'Иммуноблокаторы · +'+d.blocker+' ЧЕЛ временно':'Проверьте побочный эффект Иммуноблокаторов'),
    e.withdrawal&&'Иммуноблокаторы · −2 к проверкам ещё '+e.withdrawal+' раундов'].filter(Boolean)
}

export function edgeEffect(h,d,action,roll=0){
  if(isRedDead(h))return 'Персонаж погиб.'
  const e=h.edge
  if(!Number.isInteger(roll))return 'Проверьте бросок.'
  switch(action){
    case 'start':
      if(!h.kit.berserkEdge||e.berserk)return 'Берсерк недоступен.'
      e.berserk=20
      break
    case 'round':
      if(e.berserk<=0)return 'Берсерк не активирован.'
      if(!--e.berserk)e.berserk=-1
      break
    case 'end':
      if(e.berserk<=0)return 'Берсерк не активирован.'
      e.berserk=-1
      break
    case 'cool':
      if(e.berserk!==-1)return 'Берсерк не восстанавливается.'
      e.berserk=0
      break
    case 'sandy':
      if(!h.kit.davidSandy||roll<2||roll>12||h.loss+roll>999)return 'Проверьте имплант и предел ПЧ.'
      changeRedHumanity(h,d,-roll)
      if(d.humanity<0)changeRedHealth(h,d,-roll)
      break
    case 'dose':
      if(!h.kit.immunoblocker||e.doseMonth||e.withdrawal||roll<2||roll>12)return 'Доза недоступна.'
      e.bonus=Math.min(roll,recoverable(h,d.gear))
      if(!e.bonus)return 'Человечность уже на пределе терапии.'
      e.doseMonth=h.housing.month
      consumeGear(h,'immunoblocker')
      break
    case 'expire':
      if(!e.doseMonth)return 'Эффект уже закончился.'
      e.bonus=e.doseMonth=0
      if(roll<=21)e.withdrawal=20
      break
    case 'rescue':
      if(!e.withdrawal||e.rescued||!(h.kit.immunoblocker>=2))return 'Нужны две дозы Иммуноблокаторов.'
      consumeGear(h,'immunoblocker',2)
      e.rescued=true
      break
    case 'tick':
      if(e.withdrawal<=1)return 'Завершите минуту и примените эффект.'
      e.withdrawal--
      break
    case 'resolve':
      if(!e.withdrawal)return 'Нет побочного эффекта.'
      if(!e.rescued){
        if(roll<4||roll>24||h.loss+roll>999)return 'Проверьте бросок 4к6 и предел ПЧ.'
        changeRedHumanity(h,d,-roll)
      }
      e.withdrawal=0
      e.rescued=false
      break
    default:return 'Неизвестный эффект.'
  }
  return ''
}
