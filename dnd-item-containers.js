// These records belong to one physical item. They never move, destroy or
// charge for anything in the character's actual inventory.
const storageRisk='Не вкладывайте в другое межпространство. Обе вещи погибнут и откроют врата в Астрал в радиусе 10 фт.'
const ropeDefence='КЗ 20 · иммунитет к яду и психическому урону. Если хиты не закончились, восстанавливает 1 хит каждые 5 минут.'
const rules=new Map([
  ['Bag of Devouring',{label:'Содержимое и риск',kind:'devour',limits:[['Объём, куб. фт.',1]],
    note:'Органика исчезает. Раз в день Мастер переносит остальные вещи на другой план. Риск втягивания живого существа 50%. Атлетика Сл 15, чтобы выбраться, или 20, чтобы вытащить другого. В начале своего хода пленник погибает.'}],
  ['Bag of Holding',{label:'Вместимость',kind:'bag',pockets:[['Сумка',500,64]],
    note:'Вес 5 фунтов. Достать вещь действием Использование. Перегрузка уничтожит сумку, содержимое унесёт в Астрал. '+storageRisk}],
  ['Heward’s Handy Haversack',{label:'Карманы рюкзака',kind:'bag',pockets:[['Центральный',500,64],['Левый',200,25],['Правый',200,25]],
    note:'Вес 5 фунтов. Достать вещь действием Использование или Бонусным действием. Перегрузка одного кармана уничтожит весь рюкзак и содержимое, кроме Артефактов. '+storageRisk}],
  ['Quiver of Ehlonna',{label:'Отделения колчана',kind:'quiver',limits:[['Стрелы и болты',60],['Метательные копья',18],['Луки, посохи и копья',6]],
    note:'Вес до 2 фунтов при любой загрузке. Извлечение как из обычного колчана или ножен.'}],
  ['Mirror of Life Trapping',{label:'Хиты и камеры',kind:'mirror',limits:[['Хиты',10]],
    note:'КЗ 11 · уязвимость к дробящему, иммунитет к яду и психическому урону. Действие Магия в 5 фт. у висящего зеркала. Другие видят себя в 30 фт. — спасбросок Харизмы Сл 15, с Преимуществом при знании опасности. Конструкты всегда успешны. При переполнении освободите случайного пленника. При 0 хитов все освобождены. '+storageRisk}],
  ['Rope of Climbing',{label:'Хиты и узлы',kind:'climb',limits:[['Хиты',20]],
    note:'До 3 000 фунтов. Действием Магия направьте конец верёвки на 10 фт., затем ещё на 10 фт. в начале каждого хода. Узлы через 1 фт. дают Преимущество на проверки лазания. '+ropeDefence}],
  ['Rope of Entanglement',{label:'Хиты и цель',kind:'bind',limits:[['Хиты',20]],
    note:'30 фт. Действие Магия · цель в 20 фт., спасбросок Ловкости Сл 15 против опутывания. Выход действием через Атлетику или Акробатику Сл 15. Отпустите конец или освободите цель Бонусным действием. '+ropeDefence}],
  ['Rope of Mending',{label:'Длина верёвки',kind:'mend',limits:[['Осталось, фт.',50]],
    note:'Действием Магия соедините соприкасающиеся свободные отрезки. Вычитайте только утраченные или уничтоженные части.'}],
  ['Universal Pantograph',{label:'Пантограф и клон',kind:'clone',
    note:'Ящик 2 × 2 × 2 фт. копирует немагический предмет при закрытии крышки. Действием Магия измените размер. Для заклинания «Клон» нужен алмазный порошок от 100 ЗМ. Расход отметьте вручную. После сотворения крышка заперта на 120 дней.'}],
  ['Deck of Illusions',{label:'Карты иллюзий',kind:'illusion',
    note:'Действием Магия бросьте карту в пределах 30 фт. Иллюзия безвредна. В пределах 120 фт. при видимости можно действием Магия перемещать её в 30 фт. от карты. Анализ Сл 15 или касание раскрывает обман. Перемещение карты или рассеивание завершает иллюзию.'}],
  ['Deck of Many Things',{label:'Объявить и тянуть',kind:'many',
    note:'Объявите количество заранее. Между картами не более часа, иначе оставшиеся действуют разом. Срок и последствия отмечайте за столом. Все карты, кроме Дурака и Шута, возвращаются в колоду.'}],
  ['Robe of Useful Items',{label:'Заплаты мантии',kind:'robe',
    note:'Наденьте мантию. Действием Магия снимите заплату и получите изображённое. Добавьте результат в рюкзак вручную. Без заплат мантия теряет магию.'}]
])
for(const rule of rules.values())if(rule.pockets)
  rule.limits=rule.pockets.flatMap(([label,weight,size])=>[['Вес, фунты',weight],['Объём, куб. фт.',size],['Дышат внутри',999]])
export const containerRule=entry=>rules.get(entry.en)
const bounded=(n,max,min=0)=>Number.isInteger(n)&&n>=min&&n<=max
const text=(s,n)=>typeof s==='string'?s.slice(0,n).trim():''
const rope=kind=>kind==='climb'||kind==='bind'
const valid=(rule,i,n)=>bounded(n,rule.limits[i][1])||
  Number.isFinite(n)&&n>=0&&n<=rule.limits[i][1]&&(rule.pockets&&i%3!==2||['mend','devour'].includes(rule.kind))
const defaultAmount=kind=>rope(kind)?20:kind==='mirror'?10:kind==='mend'?50:0
const emptyPatches=()=>Array.from({length:patches.length},(_,i)=>i<6?2:0)
export function readContainer(entry,raw){
  const r=containerRule(entry)
  if(!r||!raw||typeof raw!=='object'||Array.isArray(raw))return
  const {kind}=r,s={}
  if(r.limits){
    s.values=r.limits.map((_,i)=>valid(r,i,raw.values?.[i])?raw.values[i]:defaultAmount(kind))
    if(raw.note)s.note=text(raw.note,600)
    if(kind==='mirror'){
      s.cells=Array.from({length:12},(_,i)=>text(raw.cells?.[i],60))
      s.on=raw.on===true&&s.values[0]>0
    }
    if(kind==='climb')s.knots=raw.knots===true&&s.values[0]>0
    if(rope(kind)&&s.values[0]>0&&s.values[0]<20)s.elapsed=bounded(raw.elapsed,49)?raw.elapsed:0
  }
  if(kind==='clone'){
    s.large=raw.large===true
    if(text(raw.clone,60)&&bounded(raw.left,120*14400)){
      s.clone=text(raw.clone,60)
      s.left=raw.left
    }
  }
  if(kind==='robe'&&Array.isArray(raw.patches)&&raw.patches.length===patches.length&&
    raw.patches.every((n,i)=>bounded(n,i<6?2:16))&&bounded(raw.extra,16)&&sum(raw.patches.slice(6))+raw.extra<=16){
    s.patches=raw.patches.slice()
    s.extra=raw.extra
  }
  if(kind==='illusion'&&bounded(raw.left,34)){
    s.drawn=Array.isArray(raw.drawn)?raw.drawn.filter((n,i,a)=>bounded(n,33)&&a.indexOf(n)===i):[]
    s.left=Math.min(raw.left,34-s.drawn.length)
  }
  if(kind==='many'&&[13,22].includes(raw.size)){
    s.size=raw.size
    s.pending=bounded(raw.pending,10002)?raw.pending:0
    if(raw.fool===true&&raw.size===22)s.fool=true
    if(raw.jester===true)s.jester=true
    if([1,2].includes(raw.bonus))s.bonus=raw.bonus
  }
  if(raw.last)s.last=text(raw.last,420)
  return s
}

export function tickContainer(s,count){
  if(s.clone)s.left=Math.max(0,s.left-count)
  if(!s.values||!Object.hasOwn(s,'elapsed'))return
  const time=s.elapsed+count
  s.values[0]=Math.min(20,s.values[0]+Math.floor(time/50))
  if(s.values[0]===20)delete s.elapsed
  else s.elapsed=time%50
}

const sum=arr=>arr.reduce((a,b)=>a+b,0)
export function containerSummary(r,s={}){
  const {kind}=r
  const v=s.values||r.limits?.map(()=>defaultAmount(kind))
  if(r.pockets)return r.pockets.map(([label,weight,volume],i)=>label+' '+v[i*3]+'/'+weight+' фунтов · '+v[i*3+1]+'/'+volume+' куб. фт.').join(' • ')
  if(kind==='quiver')return r.limits.map(([,max],i)=>v[i]+'/'+max).join(' · ')
  if(kind==='devour')return v[0]+'/1 куб. фт. · риск 50%'
  if(kind==='mend')return 'Осталось '+v[0]+'/50 фт.'
  if(kind==='mirror')return !v[0]?'Разбито · все освобождены':(s.on?'Активно':'Выключено')+' · '+v[0]+'/10 хитов · занято '+(s.cells?.filter(Boolean).length||0)+'/12'
  if(rope(kind))return !v[0]?'Верёвка уничтожена':v[0]+'/20 хитов · '+(kind==='bind'?'опутывание Сл 15':s.knots?'50 фт. · узлы, Преимущество':'60 фт.')
  if(kind==='clone')return s.clone?'Клон · '+s.clone+' · '+(s.left?'осталось '+Math.ceil(s.left/14400)+' дн.':'созрел'):s.large?'Для Среднего существа':'Куб · 2 фт.'
  if(kind==='many')return s.size?s.size-(s.fool?1:0)-(s.jester?1:0)+' карт · осталось вытянуть '+s.pending:'Выберите колоду · 13 или 22 карты'
  if(kind==='illusion')return s.left==null?'Полная колода · 34 карты':'Осталось карт · '+s.left
  if(kind==='robe')return s.patches?sum(s.patches)+s.extra?'Заплаты · '+(sum(s.patches)+s.extra):'Обычная мантия':'12 основных заплат и 4к4 дополнительных'
}

// DMG 2024. The last two physical illusion cards show the same reflection.
const illusions=['Взрослый красный дракон','Архимаг','Убийца','Капитан бандитов','Бехолдер','Берсерк','Багбир-воин','Облачный великан','Друид','Эриния','Эттин','Огненный великан','Ледяной великан','Гнолл-воин','Гоблин-воин','Нага-хранитель','Холмовой великан','Хобгоблин-воин','Инкуб','Железный голем','Рыцарь','Кобольд-воин','Лич','Медуза','Ночная карга','Огр','Они','Жрец','Суккуб','Тролль','Воин-ветеран','Виверна','Ваше отражение','Ваше отражение']
export const patches=['Зажжённый направленный фонарь','Кинжал','Зеркало','Шест','Верёвка','Мешок','Кошель · 100 ЗМ','Серебряный ларец · 500 ЗМ','Железная дверь до 10 × 10 фт.','10 камней по 100 ЗМ','Лестница 24 фт.','Верховая лошадь с седлом','Яма 10 × 10 × 10 фт. в пределах 10 фт.','4 зелья лечения','Гребная лодка 12 фт.','Свиток заклинания 1–3 уровня','2 мастифа','Окно 2 × 4 фт. глубиной до 2 фт.','Портативный таран']
const patchEnds=[8,15,22,30,44,51,59,68,75,83,90,96,100]
// Upper bounds in the 13- and 22-card tables respectively.
const cards=[
  [0,5,'Баланс · можно +2 к характеристике до 22 взамен −2 к другой со значением выше 5.'],
  [0,10,'Комета · выберите врага при следующей инициативе. Снизьте его хиты до 0 и получите Преимущество на спасброски от смерти на год.'],
  [0,14,'Темница · вы заточены вне мира, Артефакты остаются здесь. Больше карт не тяните.'],
  [8,18,'Эвриала · проклятие, −2 к спасброскам до помощи божества или карты Судьбы.'],
  [0,23,'Судьбы · до смерти можете отменить одно событие.'],
  [16,27,'Огонь · могущественный дьявол преследует вас до гибели одного из вас.'],
  [0,31,'Дурак · Помеха на Тесты к20 на 72 ч. Вытяните замену.'],
  [0,36,'Самоцвет · 25 украшений по 2 000 ЗМ или 50 камней по 1 000 ЗМ.'],
  [24,41,'Шут · Преимущество на Тесты к20 на 72 ч. или ещё 2 карты.'],
  [32,46,'Ключ · Мастер выбирает для вас Редкое или более редкое оружие, которым вы владеете.'],
  [40,51,'Рыцарь · на службе у вас до смерти. Появляется в свободном месте в 30 фт.'],
  [48,56,'Луна · получите 1к3 применений «Желания».'],
  [0,60,'Загадка · Интеллект или Мудрость −1к4 − 1 до минимума 1. Можно вытянуть ещё одну карту.'],
  [56,64,'Плут · НИП втайне враждебен вам до «Желания» или вмешательства божества.'],
  [64,68,'Разорение · теряете имущество и Бастион. Магические предметы остаются.'],
  [0,73,'Мудрец · за год можно один раз получить правдивый ответ в медитации.'],
  [72,77,'Череп · поединок с Аватаром смерти. Нанёсший ему урон союзник призывает своего. Погибшего от аватара не воскресить.'],
  [80,82,'Звезда · +2 к одной характеристике до 24.'],
  [88,87,'Солнце · предмет по выбору Мастера и 10 временных хитов на каждом рассвете до смерти.'],
  [0,91,'Когти · магические вещи уничтожены, Артефакты исчезают.'],
  [96,96,'Трон · небольшая крепость, владение и компетентность в Истории, Проницательности, Запугивании или Убеждении.'],
  [100,100,'Пустота · душа заключена в предмете, тело неподвижно. Больше карт не тяните.']
]

export function containerDice(key){
  if(key==='extras')return [{count:4,sides:4}]
  const sides={risk:100,release:12,found:20,illusion:100,size:100,draw:100,patch:100}[key]
  return Number.isInteger(sides)?[{count:1,sides}]:[]
}
export function changeContainer(entry,state,key,input={},roll){
  const r=containerRule(entry)
  if(!r)return
  const {kind}=r,s=readContainer(entry,state||{})
  const [{count,sides}={}]=containerDice(key)
  let n=0
  for(let i=0;i<count;i++){
    const face=roll?.(sides)
    if(!bounded(face,sides,1))return
    n+=face
  }
  const last=result=>{s.last=(sides?'к'+sides+' ['+n+'] · ':'')+result;return s}
  if(r.limits&&key==='save'){
    const values=r.limits.map((_,i)=>input['n'+i])
    if(values.some((v,i)=>!valid(r,i,v)))return
    s.values=values
    if(text(input.note,600))s.note=text(input.note,600)
    else delete s.note
    if(rope(kind)){
      if(values[0]>0&&values[0]<20)s.elapsed??=0
      else delete s.elapsed
      if(kind==='climb')s.knots=values[0]>0&&input.knots===true
    }
    if(kind==='mirror'){
      s.on=values[0]>0&&input.on===true
      s.cells=s.cells.map((_,i)=>text(input['cell'+i],60))
    }
    return s
  }
  if(kind==='devour'&&key==='risk')return last(n<=50?'Существо затянуто · до начала хода Атлетика Сл 15.':'Существо снаружи.')
  if(kind==='mirror'&&key==='release'&&s.cells.every(Boolean)&&s.values[0]>0)return last('Освободите пленника №'+n+' · '+s.cells[n-1])
  if(kind==='clone'){
    if(key==='grow'&&!s.clone){s.large=!s.large;return s}
    if(key==='clone'&&!s.clone&&text(input.clone,60)&&input.paid===true){
      s.clone=text(input.clone,60)
      s.left=120*14400
      return s
    }
    if(key==='end'&&s.clone&&!s.left)return {large:s.large}
  }
  if(kind==='illusion'){
    if(s.left==null){
      if(key==='found')return {left:35-n,drawn:[]}
      if(key==='cards'&&bounded(input.cards,34))return {left:input.cards,drawn:[]}
    }else if(key==='illusion'&&s.left){
      let index=Math.floor((n-1)/3)
      if(n>96)index=s.drawn.includes(32)?33:32
      if(s.drawn.includes(index))return last('Карта уже ушла. Бросьте ещё раз.')
      s.drawn.push(index)
      s.left--
      return last(illusions[index])
    }
  }
  if(kind==='many'){
    if(!s.size){
      if(key==='size')return {size:n<=75?13:22,pending:0}
      if(key==='setSize'&&[13,22].includes(input.size))return {size:input.size,pending:0}
    }else if(s.bonus){
      if(!['accept','decline'].includes(key))return
      if(key==='accept')s.pending+=s.bonus
      delete s.bonus
      return s
    }else if(!s.pending&&key==='declare'&&bounded(input.count,10000,1)){
      s.pending=input.count
      delete s.last
      return s
    }else if(s.pending&&key==='draw'){
      const index=cards.findIndex(c=>n<=c[s.size===13?0:1])
      if(index===6&&s.fool||index===8&&s.jester)return last('Карта покинула колоду. Бросьте ещё раз.')
      if(index===6)s.fool=true
      else s.pending--
      if(index===2||index===21)s.pending=0
      if(index===8){s.jester=true;s.bonus=2}
      if(index===12)s.bonus=1
      return last(cards[index][2])
    }
  }
  if(kind==='robe'){
    if(!s.patches){
      const extra=key==='extras'?n:key==='chosen'?input.extra:null
      if(bounded(extra,16,4))return {patches:emptyPatches(),extra}
    }else if(s.extra&&(key==='patch'||key==='add')){
      const index=key==='patch'?6+patchEnds.findIndex(end=>n<=end):input.patch
      if(!bounded(index,patches.length-1,6))return
      s.patches[index]++
      s.extra--
      return last('Добавлена заплата · '+patches[index])
    }else if(key==='tear'&&bounded(input.patch,patches.length-1)&&s.patches[input.patch]>0){
      s.patches[input.patch]--
      return last('Снята заплата · '+patches[input.patch])
    }
  }
}
