import {armCount,coveredArm,freePlugs} from './red-exotics.js'
import {decks} from './red-net-market.js'

// Основная книга, стр. 196, 201–208. Любая копия занимает собственное место в деке.
export const classes={
  boost:'Усиливающие',defense:'Защитные',attack:'Атакующие',
  ice:'Чёрный лёд',hardware:'Железо'
}
export const programs=new Map()
function add(id,name,kind,price,tip,stats={}){
  programs.set(id,{id,name,kind,price,tip,slots:1,rez:0,def:0,atk:0,...stats})
}
for(const [id,name,price,skill] of [
  ['speed','Быстрый Гонзалес',100,'Реакция'],['eraser','Ластик',20,'Плащ'],
  ['see','Увидимся',20,'Следопыт'],['worm','Червь',50,'Бэкдор']
])add(id,name,'boost',price,skill+' +2',{skill,rez:7})

for(const [id,name,price,tip] of [
  ['armor','Доспехи',50,'−4 к урону по мозгу.'],
  ['flak','Зенитный огонь',50,'АТК программ против вас равна 0, кроме чёрного льда.'],
  ['shield','Щит',20,'Блокирует первый эффект программы с уроном по мозгу, кроме чёрного льда. После этого ЦЕЛ 0.']
])add(id,name,'defense',price,tip,{rez:7,once:true})

// Для оружия против программ указаны два броска: обычная программа и чёрный лёд.
for(const [id,name,price,atk,tip,rolls] of [
  ['hellbolt','Адская стрела',100,2,'2к6 по мозгу. Без изоляции цель загорается, −2 ПЗ в конце хода до тушения.',[2]],
  ['hammer','Банхаммер',50,1,'3к6 по программе или 2к6 по чёрному льду.',[3,2]],
  ['krash','ДекKRASH',100,0,'Небезопасный выход цели из сети.'],
  ['sword','Меч',50,1,'2к6 по программе или 3к6 по чёрному льду.',[2,3]],
  ['shock','Нейроразряд',50,1,'1к6 по мозгу, −1 сетевое действие в следующий ход, минимум 2.',[1]],
  ['nerve','Нервотрёпка',100,0,'ИНТ, РЕФ и ЛВК цели −1к6 на час, минимум 1.',[1]],
  ['poison','Обнуляющий яд',100,0,'Уничтожает случайную программу цели, кроме чёрного льда.'],
  ['glue','Суперклей',100,2,'На 1к6 раундов блокирует спуск и безопасный выход. Раз за нетран.',[1]]
])add(id,name,'attack',price,tip,{atk,rolls,once:id==='glue',target:rolls?.length===2?'Программа':'Нетраннер'})

for(const [id,name,price,per,speed,atk,def,rez,tip,die,antiProgram] of [
  ['hellhound','Адская гончая',500,6,6,6,2,20,'2к6 по мозгу. Без изоляции цель горит, −2 ПЗ в конце хода до тушения.',2],
  ['asp','Аспид',100,4,6,2,2,15,'Уничтожает случайную программу в деке цели.'],
  ['wisp','Блуждающий огонёк',50,4,4,4,2,15,'1к6 по мозгу, −1 сетевое действие в следующий ход, минимум 2.',1],
  ['raven','Ворон',50,6,4,4,2,15,'Обнуляет ЦЕЛ случайной активной защиты цели, затем 1к6 по мозгу.',1],
  ['giant','Великан',1000,2,2,8,4,25,'3к6 по мозгу и небезопасный выход цели без повторного удара Великана.',3],
  ['kraken','Кракен',1000,6,2,8,4,30,'3к6 по мозгу. Блокирует спуск и безопасный выход до конца следующего хода.',3],
  ['lich','Лич',500,8,2,6,2,25,'ИНТ, РЕФ и ЛВК цели −1к6 на час, минимум 1.',1],
  ['scorpion','Скорпион',100,2,6,2,2,15,'РЕА цели −1к6 на час, минимум 1.',1],
  ['skunk','Скунс',500,2,4,4,2,10,'−2 к Подкату одной цели, пока Скунс целостен. Суммируется.'],
  ['dragon','Дракон',1000,6,4,6,6,30,'6к6 по программе. При ЦЕЛ 0 уничтожает её.',6,true],
  ['sabre','Саблезубый',1000,8,6,6,2,25,'6к6 по программе. При ЦЕЛ 0 уничтожает её.',6,true],
  ['killer','Убийца',500,4,8,6,2,20,'4к6 по программе. При ЦЕЛ 0 уничтожает её.',4,true]
])add(id,name,'ice',price,tip,{slots:2,per,speed,atk,def,rez,rolls:die?[die]:[],target:antiProgram?'Программа':'Нетраннер'})

for(const [id,name,slots,tip] of [
  ['barrier','KRASH барьер',2,'Защита от принудительного отключения программой.'],
  ['lock','ДНК-замок',2,'Доступ по биометрии или проверке Электроники/безопасности СЛ17.'],
  ['hardened','Закалённая схема',1,'Защита от ЭМИ, кроме эффектов чёрного льда.'],
  ['insulated','Изолированная проводка',1,'Защита деки и одежды от возгорания из-за программы.'],
  ['backup','Резервный диск',2,'Сохраняет уничтоженные программы, кроме чёрного льда. Восстановление требует мясного действия.'],
  ['range','Увеличение дистанции',1,'Дистанция до точки доступа увеличена с 6 до 8 м.']
])add(id,name,'hardware',100,tip,{slots})

add('whistle','Свисток для Обработки','hardware',100,'С Взломщиком добавляет ранг Интерфейса к проверке Электроники/безопасности против Агента.',{page:135})
add('snakeTrap','Змееловка','hardware',500,'Раз за нетран блокирует первое уничтожение случайной программы программой или чёрным льдом. Копии не суммируются.',{page:158})
add('quickWash','Быстрая мойка','hardware',500,'Плащ можно использовать один раз за нетран. Бросьте дважды за одно действие и выберите лучший результат.',{slots:2,page:158})

// Программа, внесённая вручную, не является покупкой. Сопоставляем лишь
// известные эффекты и броски, оставляя характеристики из исходного листа.
const aliases=new Map([
  ['eraser','eraser'],['seeya','see'],['speedy gonzalvez','speed'],['speedy gonzalez','speed'],
  ['worm','worm'],['armor','armor'],['shield','shield'],['sword','sword'],['deckkrash','krash'],['hellhound','hellhound']
])
for(const p of programs.values())if(p.kind!=='hardware')aliases.set(p.name.toLowerCase(),p.id)
export function programInfo(row){
  if(row.id!=='manual')return programs.get(row.id)
  const p=row.manual,known=programs.get(aliases.get(p.name.trim().toLowerCase()))
  const base=known?.kind===p.kind?known:null
  return {...base,...p,id:base?.id||'manual',price:0,slots:p.kind==='ice'?2:1,once:p.kind==='defense'||!!base?.once}
}
export const defenseKey=item=>item.id==='manual'?'manual:'+item.name.trim().toLowerCase():item.id

// Interface, стр. 152. Комплекты «Мудреца» используют одно и то же железо покрытия.
const shared=['hardened','insulated','barrier','snakeTrap','range']
export const presets={
  left:{name:'Левая · отличная №1',arm:'armL',deck:'deck.high',
    ids:['armor','krash','hellbolt','speed','speed','glue','sword','sword','sword','worm','worm']},
  fighter:{name:'Левая · «Боец»',arm:'armL',deck:'deck.fighter',ids:['armor','giant','kraken','kraken','kraken']},
  right:{name:'Правая · отличная №2',arm:'armR',deck:'deck.high',ids:[...Array(9).fill('eraser'),'quickWash']},
  kestrel:{name:'Правая · «Кестрел 2»',arm:'armR',deck:'deck.kestrel',tuning:1,
    ids:['sabre','sabre','sabre','speed','speed','worm','worm']}
}
export const factoryIds=(preset,missing=[])=>[
  ...presets[preset].ids.filter((id,i)=>!missing.includes(i)),...shared
]

export function deckInfo(net,kit,gloves=[],chair){
  const preset=presets[net.factory]
  const choices=Object.keys(decks).filter(key=>kit[key])
  if(net.personal?.owned){
    const index=choices.findIndex(key=>decks[key].slots<net.personal.slots-net.personal.used)
    choices.splice(index<0?choices.length:index,0,'personal')
  }
  const key=preset?.deck||net.deck||choices[0]
  const model=choices.includes(key)?(key==='personal'?net.personal:decks[key]):null
  const base=model?.slots||0
  const keys=Object.keys(kit)
  const plugs=freePlugs(kit,gloves)
  const integrated=!!(base&&(net.port||kit.fbcSuit&&keys.some(k=>k.startsWith('armDeck.')&&!coveredArm(kit,gloves,k.split('.')[1],'armDeck'))))
  const arm=!!(base&&!net.port&&(integrated||plugs>0&&armCount(kit,gloves,'armDeck',chair)))
  const upgrade=arm&&armCount(kit,gloves,'deckUpgrade',chair)>0
  const extra=Number(arm)+Number(upgrade)+(preset?.tuning||0)
  const suit=!!(base&&!kit.fbcSuit&&keys.some(k=>k==='bcLotos'||k==='bodyweight'||k.startsWith('bodyweight.')))
  const load=net.loadout.map(programInfo)
  const gear=load.filter(item=>item.kind==='hardware')
  // Отсек обычного костюма принимает только однослотовое железо (корник, стр. 356).
  // Покрытия ПКТ дают по два слота и исключают преимущества костюма (Interface, стр. 156).
  const suitUsed=suit&&gear.some(item=>item.slots===1)
  const gearSlots=gear.reduce((n,item)=>n+item.slots,0)
  const fbcSlots=integrated&&kit.fbcSuit?2*kit.fbcSuit:0
  const fromSuit=fbcSlots?Math.min(fbcSlots,gearSlots):Number(suitUsed)
  const disks=base&&kit.neuroport?Math.min(kit.megaDisk||0,gearSlots-fromSuit):0
  const slots=base+extra
  const used=load.reduce((n,item)=>n+item.slots,model?.used||0)-fromSuit-disks
  const badGear=!!(net.port||model?.start)&&gearSlots-fromSuit-disks>extra
  const virtual=!!kit.vr||!!kit.neuroport||!!kit['bcTacticalPart.virtuality']||keys.some(k=>k.startsWith('virtuality.'))
  const targetRange=net.port?50:gear.some(item=>item.id==='range')?8:6
  const range=net.port?20:preset?10:targetRange
  const starts=model?.start?Math.min(model.max,load.filter(item=>item.id===model.start&&item.rez).length):0
  return {key,model,choices,base,slots,used,suit,suitUsed,arm,extra,virtual,range,targetRange,disks,plugs,integrated,fbcSlots,fromSuit,badGear,starts}
}

export function netProblem(net,kit,gloves=[],chair){
  if(!net)return ''
  const {base,slots,used,plugs,integrated,badGear}=deckInfo(net,kit,gloves,chair)
  if(net.port&&(!kit.deckPort||!base||net.factory))return 'Нужны личная кибердека и Порт Нейропорта. Перед снятием отсоедините деку.'
  if(net.targets?.some(t=>t.direct)&&(!kit.neuroport||plugs<1+Number(!integrated)))return 'Личный порт занят прямым подключением.'
  if(net.port&&badGear)return 'Для железа в Нейропорте нужны свободные слоты Мегадисков или Бодивейта.'
  if(net.online&&(!base||!kit.link&&!kit.neuroport||!integrated&&plugs<1))return 'Сначала отключитесь от сети.'
  if(net.deck&&!base)return 'Сначала выберите другую кибердеку на листе.'
  if(net.factory){
    const side=presets[net.factory].arm
    if(!base||(kit.fbcSuit||0)<3||!kit['armDeck.'+side]||!kit['deckUpgrade.'+side]||
      coveredArm(kit,gloves,side,'armDeck'))return 'Недоступна штатная дека «Мудреца».'
    const error=netProblem({...net.custom,personal:net.personal},kit,gloves,chair)
    if(error)return error
  }
  if(badGear)return 'Штатные слоты этой модели предназначены только для программ. Для железа нужен дополнительный слот.'
  if(used>slots)return base?'В кибердеке не хватает слотов.':'Сначала снимите программы и железо с кибердеки.'
  if(net.backup.length&&(!net.loadout.some(row=>row.id==='backup')||used+net.backup.length>slots))
    return 'Сначала восстановите программы с резервного диска.'
  return ''
}
