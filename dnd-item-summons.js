import {book} from './book.js'

// Item uses, the life of a creature, and the wait after a figurine reverts
// run on three distinct clocks. A slot identifies one figurine in a set.
const hour=600,day=24*hour
const rules=new Map()
const figurines='Figurine of Wondrous Power',horns='Horn of Valhalla'
const names=new Map([[figurines,[]],[horns,[]]])
const creature=id=>'bestiary/'+id
const die=(sides,label)=>({count:1,sides,label})
const form=(label,id,extra={})=>({key:'summon',label,creature:creature(id),rounds:hour,cost:0,...extra})
const add=(en,choices,extra={})=>rules.set(en,{choices,...extra})
function family(name,variant,choices,extra){
  const en=name+' ('+variant+')'
  names.get(name).push(en)
  add(en,choices,extra)
}
const statue=(label,id,hours,days,extra)=>form(label,id,{rounds:hours*hour,after:days*day,slot:0,...extra})
for(const [variant,label,id,hours,days,note] of [
  ['bronze griffon','Грифон','21382-griffon',6,5],
  ['marble elephant','Слон','19985-elephant',24,7],
  ['obsidian steed','Кошмар','21472-nightmare',24,5,'Атакует только в целях самозащиты. На 01–10 не подчиняется, в том числе приказу вернуться. Если сесть верхом на непокорного, оба переносятся в Аид, где скакун становится статуэткой.'],
  ['onyx dog','Мастиф','21445-mastiff',6,7,'Интеллект 8, Слепое зрение 60 фт., говорит на Общем.'],
  ['silver raven','Ворон','21519-raven',12,2,'Можно сотворить «Почтовое животное» на этого ворона.'],
  ['serpentine owl','Гигантская сова','21339-giant-owl',8,2,'Телепатия на любом расстоянии в пределах одного плана.'],
  ['ebony fly','Гигантская муха','',12,2,'Большой верховой Зверь. Тёмное зрение 60 фт., пассивное Восприятие 10.'],
  ['Jeweled Panther','Пантера','21486-panther',12,2,'Большая пантера, может служить скакуном.']
]){
  const option=statue(label,id,hours,days,{note})
  if(variant==='obsidian steed')option.roll=die(100,'Неповиновение на 01–10')
  if(variant==='Jeweled Panther')option.fly=true
  // SRD 5.2 lists the Giant Fly inside the item rather than in the bestiary.
  if(!id)Object.assign(option,{creature:'',preset:{name:label,type:'Зверь',hp:19,ac:11,speed:'Ходьба 30 фт., Полёт 60 фт.'}})
  family(figurines,variant,[option])
}
const lions=[statue('Первый лев','21431-lion',1,7,{key:'first'}),statue('Второй лев','21431-lion',1,7,{key:'second',slot:1})]
family(figurines,'golden lions',[...lions,{...lions[0],label:'Оба льва',key:'both',pair:lions}])
family(figurines,'ivory goats',[
  statue('Козёл труда','21335-giant-goat',3,30,{key:'travail'}),
  statue('Козёл ужаса','21335-giant-goat',3,15,{key:'terror',slot:1,noAttack:true,
    note:'Не атакует. Действием Магия можно снять рог до возвращения статуэтки (Кавалерийское копьё +1 или Длинный меч +2). Пока вы верхом, враги в 30 фт. в начале хода совершают спасбросок Мудрости Сл 15 от Испуга до минуты. Повтор в конце хода. Успех даёт иммунитет на 24 часа.'}),
  form('Ездовой козёл · 1 час','21526-riding-horse',{key:'travel',slot:2,cost:1,travel:true,
    note:'Большой козёл с характеристиками ездовой лошади. Продолжая поездку, отмечайте следующий час после окончания текущего. При исчерпании запаса верните все 24 заряда через 7 дней.'})
])
for(const [metal,count,training,requirement] of [
  ['Silver',2],['Brass',3,'simple','всё простое оружие'],['Bronze',4,'medium_armor','все средние доспехи'],['Iron',5,'martial','всё воинское оружие']
])family(horns,metal,[form('Призвать духов · '+count,'21215-berserker',{count,training,requirement,wait:7*day,
  note:'Действие Магия · свободные места в 60 фт. Духи невосприимчивы к Испугу и Очарованию.'})])

const elements=[
  ['Censer of Controlling Air Elementals','21167-air-elemental','Раскачивайте кадило.','Синий сапфир'],
  ['Bowl of Commanding Water Elementals','21618-water-elemental','До 5 фт. от наполненной водой чаши.','Изумруд'],
  ['Brazier of Commanding Fire Elementals','21304-fire-elemental','До 5 фт. от жаровни.','Красный корунд'],
  ['Stone of Controlling Earth Elementals','21290-earth-elemental','Прижмите камень к земле. Выберите место в 30 фт.','Жёлтый алмаз']
]
for(const [en,id,note] of elements)add(en,[form('Призвать элементаля',id,{note})],{dawn:true})
add('Elemental Gem',elements.map(([,id,,label])=>form(label,id,{key:id,cost:1,note:'Использование · разбейте камень. Элементаль появляется рядом.'})))
add('Axe of the Dwarvish Lords',[form('Призвать элементаля','21290-earth-elemental',{rounds:day,note:'Держите топор, выберите свободное место в 30 фт.'})],{dawn:true})
add('Fork of Eddy Summoning',[form('Призвать вихрь','27185-eldritch-eddy',{note:'Ударьте камертоном по предмету. Без приказов вихрь только защищается.'})],{dawn:true})
add('Cube of Summoning',[],{dawn:true,cube:true})
add('Pot of Awakening',[form('Пробудить куст','21193-awakened-shrub',{key:'awaken',rounds:0,consumePot:true,
  note:'Дружелюбен. Выполняет ваши приказы, без них бездействует.'})])
for(const [kind,id,days,hp,note] of [
  ['Domestic','29384-domestic-wonder',10,5,'При падении до 0 хитов без критического попадания и Электричества совершите спасбросок Телосложения Сл 5 + урон. При успехе остаётся 1 хит.'],
  ['Flying','29385-flying-wonder',1,2,'Груз до 100 фунтов. Бонусным действием Рывок или Перезвон в 60 фт. для Преимущества союзнику на следующую проверку музыкального инструмента или Инструментов ремонтника до начала следующего хода дива.']
])add('Mechanical '+kind+' Wonder',[form('Завести ключом · 1 мин.',id,{rounds:days*day,transform:true,
  note:'Ход сразу после вас. Приказы голосом без действия. Без приказов уклоняется и избегает опасности. Отключение ключом действием Использование. '+note})],{deviceHp:hp})
add('Efreeti Bottle',[
  form('Открыть бутылку','21291-efreeti',{after:day,slot:0,uncontrolled:true,
    note:'Понимает ваши языки и выполняет приказы один час. После возвращения в бутылку перерыв 24 часа.'}),
  form('Враждебный ифрит','21291-efreeti',{key:'efreetAttack',rounds:5,uncontrolled:true,
    note:'Атакует вас. Исчезает после 5 раундов боя.'}),
  form('Желание ифрита','21291-efreeti',{key:'efreetWish',uncontrolled:true,
    note:'Понимает ваши языки. Может один раз сотворить Желание. Уберите ифрита после исполнения желания. Через час он исчезает.'})
])
// DMG 2024 p. 277. The manual is consumed at completion. The creature has
// no timer and its profile stays available even after the book is gone.
for(const [kind,id,range,days,gold,damage,sides,count] of [
  ['Clay','21247-clay-golem','1–5',30,'65 000','Кислота',12,1],
  ['Flesh','21308-flesh-golem','6–17',60,'50 000','Электричество',8,1],
  ['Iron','21413-iron-golem','18',120,'100 000','Огонь',6,3],
  ['Stone','21571-stone-golem','19–20',90,'80 000','Силовой',8,2]
])add('Manual of Golems ('+kind+')',[form('Оживить голема',id,{key:'construct',rounds:0,
  manual:{kind,range,days,gold,absorption:kind==='Stone'?null:damage,damage,sides,count},
  note:'Выполняет ваши приказы. Не меняет форму. Спасброски против магии с Преимуществом.'})])
add('Ring of Djinni Summoning',[form('Призвать джинна','21279-djinni',{concentration:true,after:day,slot:0,
  note:'Действие Магия · видимое свободное место в 120 фт. Дружественен вам и союзникам. Без приказов только защищается. После возвращения перерыв 24 часа. При гибели джинна кольцо теряет магию.'})])
add('Baba Yaga’s Dancing Broom',[form('Оживить метлу','21181-animated-broom',{rounds:0,transform:true,
  note:'Держите метлу. Она оживает рядом и ходит сразу после вас. Мысленные команды в 30 фт. без действия, пока вы дееспособны. Верните бонусным действием до потери последних хитов, иначе метла разрушится.'})])
add('Staff of the Python',[form('Превратить в удава','21328-giant-constrictor-snake',{rounds:0,transform:true,after:hour,slot:0,
  note:'Бросьте в свободное место в 10 фт. Змея ходит сразу после вас. Мысленные команды в 60 фт. без действия, пока вы дееспособны. Верните бонусным действием до потери последних хитов, иначе посох разрушится. После возвращения перерыв 1 час.'})])
add('Magen Handbell',[form('Призвать магена','27187-terran-magen',{roll:die(6,'Дней до следующего призыва'),wait:6*day,
  note:'До 30 фт. Если в начале хода осталось 60 хитов или меньше, бросьте к6. На 6 маген атакует ближайшую цель и его нельзя отпустить. Чтобы вернуть контроль, держатель колокольчика действует Влиянием, Убеждение Сл 15.'})])
const titans=['21179-animal-lord','21220-blob-of-annihilation','21252-colossus','21292-elemental-cataclysm','21297-empyrean','21421-kraken','21585-tarrasque']
add('Scroll of Titan Summoning',titans.map(id=>form('',id,{key:id,cost:1,rounds:0,hostile:true,
  note:'Магия · видимое свободное место на земле или воде в пределах мили. Кракену нужна вода. При нехватке места просто спишите свиток. Титан враждебен всем до 0 хитов.'})))
const animals=[
  ['Серая','21620-weasel','21340-giant-rat','19821-badger','19841-boar','21486-panther','19988-giant-badger','19983-dire-wolf','21332-giant-elk'],
  ['Рыжая','21518-rat','21484-owl','21445-mastiff','21365-goat','21335-giant-goat','21326-giant-boar','21431-lion','19977-brown-bear'],
  ['Бежевая','21414-jackal','19838-ape','21198-baboon','21195-axe-beak','19840-black-bear','21350-giant-weasel','21336-giant-hyena','21588-tiger']
]
add('Bag of Tricks',animals.map(([color,...ids],i)=>({key:'animal'+i,label:color+' сумка',cost:1,animals:ids.map(creature),
  roll:die(8,'Зверь'),note:'Магия · бросок до 20 фт. Дружественное существо ходит сразу после вас. Приказы бонусным действием. Исчезает при 0 хитов или при восстановлении сумки на рассвете.'})))
add('Hat of Vermin',[['Летучая мышь','19839-bat'],['Лягушка','19987-frog'],['Крыса','21518-rat']].map(([label,id])=>
  form(label,id,{key:label,cost:1,uncontrolled:true,note:'Пытается сбежать и не подчиняется вам. Исчезает через час или при 0 хитов.'})))

export const summonRule=e=>rules.get(e?.en)
export function prepareManual(item,spellcaster,magic){
  const action=item.actions[0],{days,gold}=action.manual
  const work=days+' дней · '+gold+' зм на материалы'
  // Required slot capacity includes Pact Magic, regardless of uses left.
  if(spellcaster&&(magic.slots[4]||0)+(magic.pact?.[4]||0)>=2){
    item.effect=work+'. Работайте без перерывов со справочником в руках. Отдых до 8 часов в день.'
    return
  }
  item.effect=work+'. Нужен заклинатель с двумя ячейками 5-го уровня.'
  item.actions=[{key:'readManual',cost:0,label:'Попытаться прочесть · 6к6',roll:{count:6,sides:6,label:'Психический урон'},
    note:'Отметьте Психический урон в хитах с учётом защиты. Справочник остался в рюкзаке.'}]
}
export const summonFamily=e=>names.has(e?.en)
export const carriedSummon=e=>!e.attune&&(summonFamily(e)||!!summonRule(e))
export function summonVariants(e,wow){
  const allowed=names.get(e.en)
  return allowed?[...book.values()].filter(x=>x.magicItem&&allowed.includes(x.en)&&(!x.wow||wow)):[]
}
export const ownsSummon=(item,row)=>row.fromItem===item.key&&row.itemCopy===item.copy
export function waitTime(n){
  return [[day,'д.'],[hour,'ч.'],[10,'мин.'],[1,'р.']].flatMap(([unit,label])=>{
    const count=Math.floor(n/unit)
    n%=unit
    return count?[count+' '+label]:[]
  }).join(' ')
}
export function readSummonWait(entry,item,row){
  const rule=summonRule(entry)
  if(row.broken===true&&(rule?.choices.some(o=>o.transform||o.concentration||o.consumePot)||entry.en==='Efreeti Bottle'||entry.en==='Horn of Blasting')){
    item.broken=true
    return
  }
  if(rule?.deviceHp&&Number.isInteger(row.deviceDamage)&&row.deviceDamage>0&&row.deviceDamage<rule.deviceHp)item.deviceDamage=row.deviceDamage
  if(entry.en==='Efreeti Bottle'&&Number.isInteger(row.efreetUses)&&row.efreetUses>0&&row.efreetUses<=3)item.efreetUses=row.efreetUses
  if(!Array.isArray(row.summonWait))return
  const waits=[]
  for(const o of summonRule(entry)?.choices||[]){
    if(o.pair||!(o.after||o.wait))continue
    const n=row.summonWait[o.slot||0]
    waits.push(Number.isInteger(n)&&n>0?Math.min(n,o.after||o.wait):0)
  }
  if(waits.some(Boolean))item.summonWait=waits
}
export function tickSummonWaits(h,count){
  for(const item of [...h.magicItems||[],...h.replicas?.items||[]]){
    if(!item.summonWait)continue
    item.summonWait=item.summonWait.map(n=>Math.max(0,n-count))
    if(!item.summonWait.some(Boolean))delete item.summonWait
  }
}
export function summonChoice(row){
  return summonRule(book.get(row.fromItem))?.choices.find(o=>!o.pair&&o.key===row.itemChoice)
}
export const transformed=row=>{
  const o=summonChoice(row)
  return !!(o?.after||o?.transform||o?.travel)
}
export function returnItem(h,row,elapsed=0){
  const o=summonChoice(row)
  if(!transformed(row))return
  if(row.bound&&row.fromItem===h.focus?.id)h.focus=null
  const record=(row.itemCopy?h.replicas.items:h.magicItems).find(m=>ownsSummon(m,row))
  if(!record)return
  if((o.transform||o.concentration)&&row.lost>=row.hp){
    record.broken=true
    delete record.deviceDamage
    return
  }
  if(o.transform&&summonRule(book.get(row.fromItem)).deviceHp){
    if(row.lost)record.deviceDamage=row.lost
    else delete record.deviceDamage
  }
  if(!o.after||o.after<=elapsed)return
  const parts=summonRule(book.get(row.fromItem)).choices.filter(c=>!c.pair&&c.after)
  record.summonWait??=parts.map(()=>0)
  record.summonWait[o.slot]=o.after-elapsed
}
export function summonActions(item){
  const options=summonRule(item.entry)?.choices
  if(!options)return []
  if(item.entry.en==='Efreeti Bottle'){
    const uses=item.efreetUses||0
    const blocked=item.called.length?'ифрит уже здесь':item.summonWait?'через '+waitTime(item.summonWait[0]):''
    if(uses===3)return [{key:'efreetEscape',cost:0,blocked,label:'4-е открытие · отпустить навсегда',
      note:'Ифрит вырывается на свободу и исчезает. Бутылка лишилась магии.'}]
    return [{...options[0],summon:true,blocked,efreet:true,label:uses?'Открыть бутылку · '+(uses+1)+'/3':'Первое открытие · к10 Мастера',
      roll:uses?undefined:die(10,'Мастер · судьба ифрита')}]
  }
  return options.map(o=>{
    const group=o.pair||[o]
    const busy=group.find(c=>(c.after||c.transform||c.travel)&&item.called?.some(row=>row.itemChoice===c.key))
    const left=Math.max(...group.map(c=>item.summonWait?.[c.slot||0]||0))
    const blocked=busy?'уже призвано':left?'через '+waitTime(left):item.usedPowers.includes('summon')?'до рассвета':''
    const label=o.label||book.get(o.creature).name
    // The creature card shows its own traits. Only placement belongs in the receipt.
    const note=item.entry.en.startsWith(figurines)?'Магия · бросьте на свободное место в пределах 60 фт.':''
    return {...o,summon:true,blocked,label,note}
  })
}
export function efreetOutcome(face){
  const choice=rules.get('Efreeti Bottle').choices[face===1?1:face===10?2:0]
  return {...choice,summon:true,efreet:true,result:face?'к10 · '+face+' · '+choice.label:choice.label,
    note:'В конце хода ифрит появляется в свободном месте в 30 фт.'}
}
