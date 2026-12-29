import {book} from './book.js'

// DMG 2024 p. 274. The DM rolls only for a newly found flask. The linked
// creature is the result at the table, not a minion added to the party.
const flask=[
  [50],[51,'21187-arcanaloth'],[54,'21225-bone-devil'],[56,'21237-cambion'],[58,'21265-dao'],
  [59,'21275-deva'],[61,'21279-djinni'],[63,'21291-efreeti'],[65,'21298-erinyes'],[67,'21311-fomorian'],
  [68,'21354-githyanki-knight'],[69,'21358-githzerai-zerth'],[71,'21359-glabrezu'],[74,'21394-hezrou'],
  [75,'21410-incubus'],[77,'21412-invisible-stalker'],[79,'21443-marid'],[80,'21444-marilith'],
  [82,'21450-mezzoloth'],[84,'21469-nalfeshnee'],[86,'21471-night-hag'],[88,'21476-nycaloth'],
  [89,'21501-planetar'],[91,'21521-red-slaad'],[93,'21536-salamander'],[94,'21555-solar'],
  [95,'21573-succubus'],[96,'21599-ultroloth'],[99,'21611-vrock'],[100,'21635-xorn']
]
export function flaskResult(action,face){
  const [,id]=flask.find(([max])=>face<=max)
  const creature=id&&'bestiary/'+id
  return {...action,creature,result:'к100 · '+face+' · '+(creature?book.get(creature).name:'Пусто')}
}

const controls=[
  'Ноги · выпустить или убрать. Без ног обе Скорости равны 0.',
  'Переднее окно · открыть или закрыть заслонку.',
  'Боковые окна · открыть или закрыть заслонки.',
  'Две клешни · выпустить или втянуть.',
  'Каждая выпущенная клешня · ближняя атака +8 в 5 фт. Вверх — удар на 2к6 Дробящего. Вниз — захват, освобождение Сл 15.',
  'Движение · вперёд или назад при выпущенных ногах.',
  'Поворот · на 90° влево или вправо при выпущенных ногах.',
  'Свет · включить яркий 30 фт. и тусклый ещё 30 фт. или погасить.',
  'В жидкости · погрузиться или подняться до 20 фт.',
  'Задний люк · открыть или герметично закрыть.'
]
const action=(key,label,note,extra)=>({key,label,note,cost:0,...extra})
const roll=(count,sides,label,bonus=0)=>({count,sides,label,bonus})
const water='Магия · пресная или солёная вода до начала вашего следующего хода.'
const horn='Магия · Конус 30 фт. Слышно за 600 фт. Телосложение Сл 15. При провале Оглохший на 1 минуту. Стекло и кристаллы, которые никто не носит и не несёт, получают 10к8 Звуком.'
const area=[[15,18,6,5],[30,17,4,4],[50,15,2,2],[100,14,1,1]]
const ritual='Постоянный доступ к взрослому или древнему дракону, живому или мёртвому. В стоимость входит камень души. Работа без перерывов, отдых до 8 ч. в день. Срок делится между участниками. Один помощник с теми же требованиями, больше только с согласия Мастера.'
const flaskCapture='Магия · выберите видимое инопланарное существо в 60 фт. Мудрость Сл 17, с Преимуществом при повторном заточении. При провале цель попадает в пустую флягу. Отметьте пленника в заметках.'

// These properties depend on the final sheet (slot capacity, Dexterity,
// attunement or whether a timed device is running).
export function deviceActions(item,d,merged){
  if(merged||item.broken)return
  const {en}=item.entry
  let actions
  switch(en){
    case 'Apparatus of Kwalish':
      item.effect='Защёлка · Интеллект (Анализ) Сл 20. КЗ 20 · 200 хитов · ходьба и плавание 30 фт. Иммунитет к Яду и Психическому урону. До двух существ не крупнее Среднего, воздух на 10 часов делится между дышащими.'
      actions=controls.map((note,i)=>action('lever'+(i+1),'Рычаг '+(i+1)+' · '+note.split(' · ')[0],note+' Использование · до двух рычагов. Сначала указано движение вверх, затем вниз.'))
      actions.push(action('claw','Урон одной клешни',controls[4],{roll:roll(2,6,'Дробящий')}),
        action('depth','Глубже 900 фт. · Книга Мастера 2024','Урон аппарату за минуту на этой глубине. В переводе next.dnd.su указано 2к8.',{roll:roll(2,6,'Дробящий')}),
        action('depthRu','Глубже 900 фт. · next.dnd.su','Урон аппарату за минуту по русской карточке. В Книге Мастера 2024 указано 2к6.',{roll:roll(2,8,'Дробящий')}))
      break
    case 'Decanter of Endless Water':
      actions=[action('stream','Плеск · 1 галлон',water),action('fountain','Фонтан · 5 галлонов',water),
        action('geyser','Гейзер · 30 галлонов',water+' Линия 30 × 1 фт. Одна цель · Сила Сл 13, при провале урон и Опрокинутый. Либо опрокиньте свободный предмет до 200 фунтов.',{roll:roll(1,4,'Дробящий')})]
      break
    case 'Horn of Blasting':
      item.effect='Конус 30 фт. · 5к8 Звуком. При каждом использовании шанс взрыва 20%, урон себе 10к6 Силовым.'
      actions=[false,true].map(glass=>action(glass?'blastGlass':'blast','Подуть в рог'+(glass?' · со стеклом':''),
        horn,{roll:roll(5,8,'Звук'),half:true,blast:true,glass}))
      break
    case 'Iron Bands of Bilarro':
      item.effect='Магия · видимая цель до Огромного размера в 60 фт. Бросок с Ловкостью и бонусом владения один раз до рассвета.'
      actions=[action('bands','Метнуть ленты','При попадании цель Опутана до вашей команды Бонусным действием. Промах сворачивает ленты. Чтобы разорвать их, коснитесь и действием совершите проверку Силы (Атлетика) Сл 20. Провал исключает для вас новые попытки на 24 часа.',{
        check:{kind:'strike',key:{attack:d.mods[1]+d.pb,stat:1,ranged:true}},daily:'bands',blocked:item.usedPowers.includes('bands')?'до рассвета':''})]
      break
    case 'Workshop Wrecker':
      if(!item.active||!item.activation?.left)return
      actions=area.map(([side,dc,n,bonus])=>action('cube'+side,'Куб '+side+' фт. · Сл '+dc,
        'При активации и в начале вашего хода · Ловкость Сл '+dc+' для всех в области. Урон при провале, а также свободным немагическим объектам.',{roll:roll(n,6,'Дробящий',bonus)}))
      break
    case 'Iron Flask':
      if(!item.active)return
      actions=[action('flask','Находка · к100 Мастера','Тип пленника раскрывается только при открытии. Опознание показывает лишь наличие пленника. Нажмите «Освободить» для отсчёта часа подчинения.',{roll:roll(1,100,'Содержимое фляги')}),
        action('capture','Заточить · Мудрость Сл 17',flaskCapture)]
      break
    case 'Tome of the Dragon':{
      const eligible=d.magicGear.spellcaster&&(d.magic.slots[4]||0)+(d.magic.pact?.[4]||0)>=2
      item.effect=(eligible?'Есть две ячейки 5-го уровня.':'Требуется тип Дракон или заклинатель с двумя ячейками 5-го уровня.')+' Ритуал создаёт независимого Драколича.'
      const finish={roll:roll(12,6,'Некротический'),creature:'bestiary/21281-dracolich'}
      const end='Урон принимает каждый участник. При 0 хитов он погибает и восстаёт Зомби Мастера. Драколич не подчиняется создателям. Отметьте материалы, время и урон вручную.'
      actions=[action('ritual','Материалы и время','Заклинатель · 80 000 зм, 180 дней. Дракон · 40 000 зм, 90 дней. '+ritual),
        action('lich','Завершить ритуал заклинателя',end,{...finish,blocked:eligible?'':'нет ячеек'}),
        action('dragonLich','Завершить · Мастер подтвердил тип Дракон',end,finish)]
      break
    }
    default:return
  }
  item.carriedUse=true
  item.actions=actions
  if(item.effect==='Эффекты вручную'||item.effect==='В рюкзаке')item.effect=item.entry.brief
}

export const hornRolls=glass=>[roll(1,100,'Взрыв на 01–20'),...(glass?[roll(10,8,'Звук · стекло и кристаллы')]:[])]
export function resolveHorn(outcome,next){
  const risk=next(100)
  if(!Number.isInteger(risk)||risk<1||risk>100)return false
  if(outcome.glass){
    const hits=Array.from({length:10},()=>next(8))
    if(hits.some(n=>!Number.isInteger(n)||n<1||n>8))return false
    outcome.result+=' · стекло и кристаллы '+hits.reduce((a,b)=>a+b,0)
  }
  outcome.result+=' · к100 ['+risk+']'
  if(risk<=20){
    outcome.exploded=true
    outcome.die=6
    outcome.count=10
    outcome.note+=' Рог взорвался. Бросьте 10к6 и отметьте Силовой урон себе с учётом защиты.'
  }
  return true
}
