import {tempGrant} from './dnd-feats.js'
// Player summaries in our own words. IDs correspond to the Azeroth catalogue.
const arcane='4-й уровень · +1 к Интеллекту, максимум 20.'
const monk='4-й уровень · Ловкость и Мудрость от 13 каждая. Повысьте одну из них на 1, максимум до 20.'
const human='Происхождение · человек в кампании Warcraft.'
export const azerothGuides={
  541:[arcane,'Критическая атака заклинанием позволяет сразу ответить заговором.',
    'Если вы нанесли критическое попадание атакой заклинанием, можно потратить Реакцию на заговор со временем сотворения «Действие».',
    'При подсчёте Силового урона заклинания каждую выпавшую единицу разрешено заменить двойкой.'],
  542:[arcane,'Ваш холод пробивает Сопротивление и сильнее ранит Опутанных.',
    'Сопротивление Холоду не снижает урон ваших заклинаний. Иммунитет сохраняется.',
    'Нанеся Опутанной цели урон Холодом, бросьте по к4 за каждую единицу Бонуса владения. Добавьте сумму к урону Холодом.'],
  543:[arcane,'Огненные заклинания поджигают цель даже при Сопротивлении Огню.',
    'Ваши заклинания игнорируют Сопротивление Огню. Получив от них урон Огнём, существо начинает гореть.',
    'Если цель уже горит и вы наносите ей урон Огнём, прибавьте 1к4 к урону от горения. Это прибавка к горению, а не к самому попаданию.'],
  544:[monk,'После получения урона можно тут же перейти к Уклонению.',
    'Потратьте Реакцию на действие Уклонение. Полученный урон сохраняется.',
    'До начала вашего следующего хода вы с Преимуществом совершаете спасброски Ловкости, а видимые вами противники атакуют вас с Помехой. Эти преимущества теряются при Недееспособности или скорости 0.'],
  545:[monk,'После лечения защитите цель Исцеляющим коконом.',
    'Восстановив Хиты заклинанием, особенностью или умением, выберите одну из костей этого лечения и бросьте отдельно. Результат задаёт силу кокона.',
    'При попадании атакой по цели до начала её следующего хода можно потратить Реакцию. Вычтите силу кокона из урона этой атаки и снимите кокон.',
    'Если кокон сохранился до начала следующего хода цели, она получает столько же Временных хитов.'],
  546:[monk,'Лёгкое оружие и Безоружные удары получают более стабильный урон.',
    'При атаке Лёгким оружием или Безоружном ударе можно засчитать каждую единицу на костях урона за двойку.',
    'К урону Безоружного удара прибавьте по 1 за каждое своё предыдущее попадание рукопашной атакой по этой же цели в текущем ходу.'],
  547:[monk,'Часть урона переходит в запас Отсроченного вреда.',
    'При получении урона вычтите модификатор Ловкости, минимум 1. За каждый такой случай положите в запас одну к6.',
    'Очищение. Бонусным действием уберите из запаса столько костей, сколько даёт модификатор Мудрости.',
    'В конце своего хода бросьте все оставшиеся к6, опустошите запас и получите Силовой урон в размере суммы.'],
  548:['4-й уровень · владение инструментами каллиграфа, картографа или художника.',
    'Магия начертания даёт всегда подготовленные заклинания и по одному бесплатному сотворению каждого.',
    'Повысьте Интеллект, Мудрость или Харизму на 1, максимум до 20. Эта характеристика становится заклинательной для черты.',
    'Сразу доступны Иллюзорные письмена. При Бонусе владения +3 добавьте Охранную руну, при +5 также Знак.',
    'Каждое можно сотворить без ячейки один раз за Долгий отдых либо использовать подходящую ячейку. Взамен материального компонента можно потратить равноценные ресурсы травничества.'],
  549:[human,'Проще избежать Очарования и остаться в сознании.',
    'Спасброски, позволяющие избежать Очарования или снять его, вы совершаете с Преимуществом.',
    'Провалив спасбросок против Бессознательного состояния или для выхода из него, можно объявить успех. Бросьте 1к4. Столько Долгих отдыхов понадобится до следующего применения.'],
  550:[human,'Плывите со своей обычной скоростью и дольше задерживайте дыхание.',
    'Скорость плавания равна вашей Скорости. Задержать дыхание можно на число минут, равное 2 + модификатор Телосложения, минимум на минуту.'],
  551:[human,'Можно действовать в свой ход вопреки Недееспособности ценой Истощения.',
    'Если вы в сознании, но Недееспособны, в свой ход можете проигнорировать Недееспособность за 1 степень Истощения. Другие состояния и их ограничения сохраняются.']
}

export const hasAzeroth=(d,name)=>!d.classic&&d.traits?.includes(name)
export const staggerReduction=(d,source)=>source!=='deferred'&&hasAzeroth(d,'Пошатывание')?Math.max(1,d.mods[1]):0
const deals=(s,type)=>s?.custom?s.result==='damage'&&s.damageType===type:s?.en!=='Wish'&&s?.info?.split(' · ').includes(type)
export const clearcasting=(d,s,label)=>hasAzeroth(d,'Ясность мысли')&&deals(s,'Силовой')&&
  (s.en!=='Bigby’s Hand'||label==='Кулак')&&(s.en!=='Holy Star of Mystra'||/Силов/i.test(label))
export function azerothSpellNotes(d,s){
  const notes=[]
  if(hasAzeroth(d,'Ледяные пальцы')&&deals(s,'Холод'))
    notes.push('Ледяные пальцы · игнорируйте Сопротивление Холоду. Опутанной цели дополнительно '+d.pb+'к4 Холодом.')
  if(hasAzeroth(d,'Путь огня')&&deals(s,'Огонь'))
    notes.push('Путь огня · игнорируйте Сопротивление Огню. Урон Огнём поджигает цель, а у уже горящей усиливает горение на 1к4.')
  return notes
}

const counter=(value,limit)=>Number.isInteger(value)&&value>0?Math.min(limit,value):0
export const deferredDice=h=>counter(h.choices.stagger,999)
export const addDeferred=h=>{h.choices.stagger=Math.min(999,deferredDice(h)+1)}
export function restAzeroth(h,long){
  delete h.choices.cocoon
  if(long&&counter(h.choices.arathi,4)>1)h.choices.arathi=counter(h.choices.arathi,4)-1
  else if(long)delete h.choices.arathi
}
// Only the player knows when a turn starts and whom they healed. Never spend
// a Reaction or apply a target-specific damage bonus on a generic dice roll.
export function azerothActions(h,d){
  if(d.classic||!d.traits)return []
  const choices=h.choices,rows=[],has=name=>d.traits.includes(name)
  const conscious=h.damage<d.hp&&d.exhaustion<6&&!d.conditions.has('unconscious')
  const ready=conscious&&!d.conditions.has('incapacitated'),reaction=ready&&!d.effects.slow
  const row=(name,note,...buttons)=>rows.push({name,note,buttons:buttons.filter(Boolean)})
  if(has('Дитя моря'))row('Дитя моря','Задержка дыхания · '+Math.max(1,2+d.mods[2])+' мин.')
  if(has('Наследие арати')){
    const n=counter(choices.arathi,4)
    row('Наследие арати','Против Очарования · Преимущество. '+(n?'До восстановления устойчивости · Долгих отдыхов '+n:'Провал против Бессознательного можно заменить успехом.'),
      !n&&['arathi','Заменить провал · 1к4 Долгих отдыхов',4])
  }
  if(has('Воля к жизни')&&conscious&&d.conditions.has('incapacitated')&&!h.effects.willToSurvive)
    row('Воля к жизни','Игнорировать Недееспособность в свой ход. Другие состояния сохранятся.',
      ['will','+1 Истощение'+(h.exhaustion===5?' · смерть':'')])
  if(has('Вёрткий задира')&&reaction&&d.speed&&!h.effects.dodge)
    row('Вёрткий задира','Реакция после получения урона',['dodge','Уклонение · 1 раунд'])
  if(has('Пошатывание')){
    const n=deferredDice(h),remove=Math.min(n,Math.max(0,d.mods[4]))
    row('Пошатывание','Урон −'+staggerReduction(d)+' · Отсроченный вред '+n+'к6',
      ready&&remove&&['cleanse','Очищение · бонусное действие −'+remove+'к6'],
      n&&['deferred','Конец своего хода · '+n+'к6 Силовой',6,n])
  }
  if(has('Ледяные пальцы'))row('Ледяные пальцы','Заклинания обходят Сопротивление Холоду.',
    ['cold','Холод по Опутанному · +'+d.pb+'к4',4,d.pb])
  if(has('Путь огня'))row('Путь огня','Огненные заклинания поджигают и обходят Сопротивление Огню.',
    ['fire','Цель уже горит · +1к4 к горению',4])
  if(has('Окутывающий туман')){
    const n=counter(choices.cocoon,20)
    if(n)row('Исцеляющий кокон · '+n,'До начала следующего хода цели',
      reaction&&['absorb','Реакция · урон атаки −'+n],['transfer','Цели · '+n+' врем. хитов'],
      tempGrant(d,n)>h.temp&&['self','Себе · '+tempGrant(d,n)+' врем. хитов'],['clear','Снять'])
    else if(ready)row('Окутывающий туман','Выберите одну кость прошедшего лечения.',
      ...[4,6,8,10,12,20].map(n=>['cocoon'+n,'к'+n,n]))
  }
  return rows
}
export const azerothAction=(h,d,key)=>azerothActions(h,d).flatMap(r=>r.buttons).find(([id])=>id===key)
export function useAzeroth(h,d,key,roll){
  const action=azerothAction(h,d,key)
  if(!action)return
  const [,label,sides,count=1]=action
  const faces=sides?Array.from({length:count},()=>roll(sides)):[]
  if(faces.some(n=>!Number.isInteger(n)||n<1||n>sides))return
  const total=faces.reduce((a,b)=>a+b,0)
  const c=h.choices
  if(key==='arathi')c.arathi=total
  if(key==='will'){h.exhaustion=Math.min(h.exhaustion+1,6);h.effects.willToSurvive=1}
  if(key==='dodge')h.effects.dodge=1
  if(key==='cleanse'){
    const left=deferredDice(h)-d.mods[4]
    if(left>0)c.stagger=left
    else delete c.stagger
  }
  if(key.startsWith('cocoon'))c.cocoon=total
  if(key==='self'){h.temp=tempGrant(d,c.cocoon);delete c.armorField;delete c.heroismTemp}
  if(['absorb','self','transfer','clear'].includes(key))delete c.cocoon
  // Deferred damage is committed by the HP form, with full undo.
  return {label,faces,total}
}
