// «Твой новый лучший друг», Interface Kr45n1y v2.0, стр. 294–304.
import {lifestyles} from './red-housing.js'

// В блоках характеристик напечатаны готовые основы навыков и боевые показатели.
// Спасбросок и тяжёлое ранение также берём непосредственно с карточки.
export const petStats=['ИНТ','РЕФ','ЛВК','ТЕХ','КРУТ','ВОЛЯ','СКО','ТЕЛО','ЭМП']
const skills=['Атлетика','Восприятие','Выживание в дикой природе','Выносливость','Выслеживание','Драка','Концентрация','Холодное оружие','Проницательность','Скрытность','Тактика','Уклонение']
function bases(values,extra=[]){
  return skills.flatMap((name,i)=>values[i]?[[name,values[i]]]:[]).concat(extra)
}
export const pets={
  petRabbit:{name:'DataRabbit',page:296,price:1000,food:'prepack',slots:2,level:'Шестёрка',beds:0,
    stats:[2,8,8,2,2,2,10,3,2],threshold:5,hp:10,save:5,head:11,body:11,
    attacks:[['Зубы',8,2,2],['Драка',8,2,1]],
    skills:bases([10,10,10,8,0,0,0,0,8,10,0,12]),
    gear:'Трекер, защищённый от ЭМИ киберглаз с отсеком на четыре щепки, подкожная броня.'},
  petTurtle:{name:'Forever Turtle',page:297,price:2000,food:'good',slots:2,level:'Закалённая шестёрка',beds:0,
    stats:[2,2,3,2,3,4,3,2,2],threshold:7,hp:15,save:2,head:0,body:11,
    attacks:[['Боевая челюсть',8,1,4],['Драка',5,2,1]],
    skills:bases([5,10,10,0,0,5,0,8,8,10,0,12]),
    gear:'Боевая челюсть и укреплённый панцирь. Наноматрица восстанавливает ОС за действие раз в день.',
    ability:'В панцире голова защищена ОС тела, прицельные выстрелы невозможны.'},
  petNewt:{name:'Neon Newt',page:298,price:2000,food:'good',slots:1,level:'Закалённая шестёрка',beds:0,
    stats:[1,4,5,2,3,2,5,2,2],threshold:10,hp:20,save:3,head:0,body:0,
    attacks:[['Огненное дыхание',8,2,3],['Секреция кислот',8,2,0]],
    skills:bases([5,12,10,0,0,5,0,7,4,10,0,12],[['Крупнокалиберное оружие',8]]),
    gear:'Без штатных имплантов.',
    ability:'Дыхание действует как огнемёт. После выдоха пропустите ход перед следующим применением. Кислота при попадании снимает 1 ОС всей надетой брони без урона.'},
  petOcelot:{name:'Obsidian Ocelot',page:299,price:4000,food:'fresh',slots:3,level:'Закалённый лейтенант',beds:1,
    stats:[3,9,8,2,2,4,8,5,2],threshold:20,hp:40,save:5,head:12,body:12,
    attacks:[['Боевая челюсть',8,1,4],['Кошачьи когти',8,2,3]],
    skills:bases([16,12,10,8,13,13,0,0,8,15,12,15]),
    gear:'Боевая челюсть, покрытие «Хамелеон» для ПКТ, улучшенная подкожная броня.',
    ability:'Боевое чутьё Соло 5-го уровня.'},
  petBear:{name:'CyberBear',page:300,price:20000,food:'fresh',double:true,slots:3,level:'Мини-босс',beds:2,
    stats:[3,8,8,6,5,8,6,10,5],threshold:28,hp:55,save:10,head:13,body:13,painEditor:true,
    attacks:[['Медвежьи когти',16,2,3],['Боевые челюсти',16,2,3]],
    skills:bases([14,11,14,0,0,16,10,16,7,10,0,10],[['Боевые искусства (CyberBear)',10],['Сопротивление пыткам/наркотикам',15],['Убеждение',7]]),
    gear:'Боевая челюсть, искусственные мышцы и усиленные кости, нейролинк с Редактором боли, улучшенная подкожная броня.',
    ability:'Восстановление СЛ 13 позволяет подняться бесплатно. После двух попаданий когтями по одной цели за ход доступен один Трёхрукий удар СЛ 15. При провале медведь теряет 5 ПЗ.'},
  petBoa:{name:'CyberBoa',page:301,price:4000,food:'fresh',slots:3,level:'Закалённый лейтенант',beds:1,
    stats:[3,5,9,3,4,4,4,7,1],threshold:20,hp:40,save:7,head:12,body:12,painEditor:true,
    attacks:[['Клыки вампира',8,2,1],['Драка',8,2,3]],
    skills:bases([11,10,12,8,10,16,0,15,4,13,0,14],[['Акробатика',11]]),
    gear:'Импульсная лампа, нейролинк с Редактором боли, улучшенная подкожная броня, клыки с Аэрогиппо.',
    ability:'Загрузите до 5 доз одного вещества. При попадании клыками впрыскивается доза, даже если броня поглотила урон.'},
  petRat:{name:'CyberRat',page:302,price:1000,food:'prepack',slots:2,level:'Шестёрка',beds:0,
    stats:[3,6,8,3,2,4,9,3,2],threshold:5,hp:10,save:5,head:11,body:11,
    attacks:[['Ядовитые клыки и когти',12,2,1],['Драка',5,2,1]],
    skills:bases([10,10,10,6,0,5,8,12,8,15,0,12]),
    gear:'Кибераудио с диктофоном, киберглаза с микровидео, нейролинк со щепкой, бронеткань.',
    ability:'При попадании клыками или когтями цель проверяет Сопротивление пыткам/наркотикам СЛ 13 даже без пробития. При провале ещё 1к6 прямо в ПЗ.'},
  petWolf:{name:'CyberWolf',page:303,price:4000,food:'good',slots:3,level:'Закалённый лейтенант',beds:1,
    stats:[3,6,8,3,2,4,9,3,2],threshold:20,hp:40,save:5,head:11,body:11,
    attacks:[['Боевая челюсть',12,1,4],['Клыки',12,2,2]],
    skills:bases([13,10,12,8,16,14,6,12,8,10,14,10],[['Уклонение',12]]),
    gear:'Улучшенная боевая челюсть, кибераудио с внутренним Агентом, киберглаз с Хироном и тактическим прицелом, лёгкий арморджек.',
    ability:'В 20 м от стаи действует Боевое чутьё Соло 3-го уровня. Челюсть наносит ещё 1к6 цели в захвате. В книге указаны два значения Уклонения, выберите с рефери.'}
}
export const petCost=m=>lifestyles[m.food][1]*(m.double?2:1)
export function petOffers(offer,implants){
  for(const [id,m] of Object.entries(pets)){
    offer('pet',id,m.name,m.price,{sources:{interface:m.page},
      tip:(m.page<300?'Cyberpet®':'Cyberpet+®')+' · '+m.level+' · '+m.hp+' ПЗ · '+m.slots+' сл. Через Фиксера. Содержание с месяца покупки '+petCost(m)+' eb/мес. Мест для сна '+m.beds+'. '+(m.ability||m.gear)})
  }
  const sources={interface:304}
  implants('eye',[
    ['chipCache','Отсек для Щепки',100,3,{sources,slots:3,tip:'Клиника. Скрытый отсек на четыре чипа. Извлечение за действие.'}],
    ['reinforcedEye','Усиленный корпус киберглаза',500,3,{sources,tip:'Клиника. Защита киберглаза от электричества, ЭМИ и Программ, кроме Чёрного льда.'}]
  ])
  implants('arm',[
    ['strobeLamp','Импульсная лампа',500,7,{sources,slots:2,tip:'Клиника. Действие, до 25 м. Цель с глазами проверяет Сопротивление пыткам/наркотикам СЛ 15. Провал даёт Повреждение глаза на минуту. Антиослепление защищает.'}],
    ['beaconFinger','Киберпалец-трекер маячка',500,3,{sources,tip:'ТЦ. Нужна киберрука с модульными пальцами, проверьте вручную. Указывает направление до маячка в радиусе 1,6 км. Новый маячок стоит 50 eb.'}]
  ])
  implants('internal',[
    ['traumaMatrix','Наноматрица реагирования на травмы',1000,7,{sources,tip:'Больница. За действие восстанавливает всю ОС Бронеткани или Подкожной брони. Раз в день на каждую установку.'}]
  ])
}

function newPet(id){
  const m=pets[id]
  return {id,name:'',notes:'',paid:0,rested:true,trusted:true,hp:m.hp,head:m.head,body:m.body,
    saves:0,dead:false,mods:[],
    ...(id==='petTurtle'?{hidden:false,used:false}:{}),
    ...(id==='petNewt'?{cooling:false}:{}),
    ...(id==='petBoa'?{load:'',doses:0}:{})}
}
const within=(n,max,min=0)=>Number.isInteger(n)&&n>=min&&n<=max
const string=(s,max)=>typeof s==='string'&&s.length<=max
export function readPets(raw=[],h){
  const invalid=()=>{throw Error('Некорректные данные питомцев Cyberpunk RED.')}
  const left=Object.fromEntries(Object.keys(pets).map(key=>[key,h.kit[key]||0]))
  if(!Array.isArray(raw)||raw.length!==Object.values(left).reduce((a,b)=>a+b,0))invalid()
  return Array.from(raw,r=>{
    if(!r||Array.isArray(r)||typeof r.id!=='string'||!Object.hasOwn(left,r.id))invalid()
    if(--left[r.id]<0)invalid()
    const m=pets[r.id],p=newPet(r.id)
    for(const k of Object.keys(p)){
      if(typeof p[k]==='boolean'&&typeof r[k]!=='boolean')invalid()
      p[k]=r[k]
    }
    if(!string(p.name,70)||!string(p.notes,1000)||!within(p.paid,h.housing.month)||
      !within(p.hp,m.hp)||!within(p.head,m.head)||!within(p.body,m.body)||!within(p.saves,999)||
      p.hp&&(p.dead||p.saves)||p.id==='petBoa'&&(!string(p.load,80)||!within(p.doses,5)||p.doses&&!p.load.trim())||
      !Array.isArray(p.mods)||p.mods.length>m.slots+1)invalid()
    let free=false,used=0
    p.mods=Array.from(p.mods,mod=>{
      if(!mod||Array.isArray(mod)||!string(mod.name,80)||!mod.name.trim()||!within(mod.dc,99,1)||typeof mod.ready!=='boolean'||
        !within(mod.slots,m.slots)||(!mod.slots&&free))invalid()
      used+=mod.slots
      if(used>m.slots)invalid()
      if(!mod.slots)free=true
      return {name:mod.name,dc:mod.dc,slots:mod.slots,ready:mod.ready}
    })
    return p
  })
}

// Отмена покупки возвращает цену только за нетронутый экземпляр из конструктора.
export function syncPetPurchase(h,key,delta){
  if(!Object.hasOwn(pets,key)||![1,-1].includes(delta))return 'Неизвестная модель питомца.'
  const pet=newPet(key)
  if(delta===1)h.pets.push(pet)
  else{
    const i=h.pets.findLastIndex(p=>p.id===key&&Object.keys(pet).every(k=>k==='mods'?!p.mods.length:p[k]===pet[k]))
    if(i===-1)return 'Питомец уже участвует в игре. Удалите его без возврата денег в карточке.'
    h.pets.splice(i,1)
  }
  return ''
}
export function petBill(h){
  let total=0,due=0,beds=0
  for(const p of h.pets){
    if(p.dead)continue
    const m=pets[p.id]
    total+=petCost(m)
    if(p.paid!==h.housing.month)due+=petCost(m)
    beds+=m.beds
  }
  return {total,due,beds}
}
export function payPets(h,index){
  const month=h.housing.month
  const list=h.pets.filter((p,i)=>!p.dead&&(index===undefined||index===i)&&p.paid!==month)
  const due=list.reduce((sum,p)=>sum+petCost(pets[p.id]),0)
  if(!due)return 'Нет неоплаченного содержания.'
  if(due>h.money)return 'Недостаточно денег на содержание.'
  h.money-=due
  for(const p of list)p.paid=month
  return ''
}
export function petStatus(h,d,p){
  const m=pets[p.id],training=p.mods.some(x=>!x.ready)
  const serious=p.hp>0&&p.hp<m.threshold
  const penalty=!p.hp?4:serious&&!m.painEditor?2:0
  const reasons=[]
  if(!(d.bases['Обращение с животными']>=10))reasons.push('основа навыка ниже 10')
  if(p.paid!==h.housing.month)reasons.push('не оплачено содержание')
  if(!p.rested)reasons.push('не хватает сна')
  if(!p.trusted)reasons.push('утрачено доверие')
  return {penalty,serious,training,reasons,head:p.hidden?p.body:p.head}
}
export function petSave(p,die){
  if(p.hp||p.dead||!within(die,10,1))return
  const total=die+p.saves
  p.dead=die===10||total>=pets[p.id].save
  if(!p.dead)++p.saves
  return {total,dead:p.dead}
}
