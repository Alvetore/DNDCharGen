import {spells14} from './dnd-14-spells.js'
import {duration14} from './dnd-14-effects.js'
import {enchantmentName14,pendingEnchantment14} from './dnd-14-enchantment.js'

// PHB 2014, ch. 11. The initial save and subsequent attempts have different
// triggers. In particular, damage does not spend the end-of-turn attempt.
const paralysis={effect:'Паралич',scale:true,repeat:'end',note:'При нескольких целях расстояние между ними не больше 30 фт.'}
const combat='Вы или ваши спутники сражаетесь с целью'
const dominate={effect:'Очарование и подчинение',adv:combat,repeat:'damage',note:'Каждый случай урона даёт новый спасбросок.'}
const change={effect:'Превращение',eligible:'Несогласное существо с хитами выше 0, не перевёртыш',note:'Выбор формы и хиты нового облика ведите на листе цели.'}
export const controlRules14=new Map(Object.entries({
  'compelled-duel':{effect:'Вызов на дуэль',eligible:'Вижу цель',repeat:'duel',
    note:'Помеха на атаки против других. Успех при попытке отойти дальше 30 фт. разрешает движение в этот ход, дуэль продолжается.'},
  'animal-friendship':{effect:'Очарование',scale:true,eligible:'Зверь с Интеллектом ниже 4 видит и слышит меня',
    note:'Вред от вас или спутников прекращает чары.'},
  'tashas-hideous-laughter':{effect:'Ничком, недееспособность и невозможность встать',repeat:'laughter',
    eligible:'Интеллект цели не ниже 5',note:'После урона спасбросок с преимуществом. В конце хода отдельная попытка.'},
  'faerie-fire':{effect:'Подсветка',area:true,note:'Невидимость не помогает. Атаки с преимуществом, если нападающий видит цель.'},
  entangle:{effect:'Опутывание',area:true,repeat:'strength',note:'Цели в области в момент сотворения. Труднопроходимая местность остаётся даже после освобождения.'},
  'charm-person':{effect:'Очарование',scale:true,adv:combat,eligible:'Гуманоид без иммунитета к очарованию',
    note:'Цели в пределах 30 фт. друг от друга. Вред от вас или спутников прекращает чары. Затем цель узнаёт о них.'},
  command:{effect:'Исполняет приказ в следующий ход',scale:true,eligible:'Цель понимает одно слово приказа, не является нежитью. Приказ не вредит ей напрямую',
    note:'Выбирайте цели в пределах 30 фт. друг от друга. Невыполнимый приказ прекращает действие.'},
  suggestion:{effect:'Следует внушению',eligible:'Цель слышит и понимает разумную просьбу, нет иммунитета к очарованию',
    note:'После выполнения поручения или вреда от вас или спутников снимите отметку.'},
  'blindness-deafness':{effect:'Лишение чувства',scale:true,repeat:'end',choices:['Слепота','Глухота']},
  'crown-of-madness':{effect:'Очарование короной',eligible:'Гуманоид без иммунитета к очарованию',repeat:'end',
    note:'В последующие ходы тратьте действие на поддержание. Если есть подходящая цель, гуманоид атакует её до перемещения.'},
  levitate:{effect:'Левитация',eligible:'Несогласное существо весит не более 500 фунтов',note:'Начальный подъём до 20 фт. В дальнейшем высоту меняют действием.'},
  enthrall:{effect:'Помеха на Восприятие для обнаружения других существ',area:true,adv:combat,
    eligible:'Вижу цель, она слышит меня и может быть очарована',note:'Эффект длится пока цель вас слышит. Прекращается, если вы замолчите или станете недееспособны.'},
  'hold-person':{...paralysis,eligible:'Гуманоид'},
  'calm-emotions':{effect:'Умиротворение',eligible:'Гуманоид в области',area:true,voluntary:true,
    choices:['Подавление испуга или очарования','Безразличие'],note:'Подавленный эффект может вернуться по окончании заклинания. Вред или нападение на друга может прекратить безразличие.'},
  'hypnotic-pattern':{effect:'Очарование, недееспособность и скорость 0',area:true,eligible:'Цель видит узор и может быть очарована',
    note:'Получение урона или действие другого существа для пробуждения снимает эффект с одной цели.'},
  fear:{effect:'Испуг',area:true,repeat:'sight',note:'Цель бросает предметы и убегает Рывком, если есть путь. Повторный спасбросок только вне прямой видимости заклинателя.'},
  banishment:{effect:'Изгнание',scale:true,choices:['Местная цель · в полуплане, недееспособна','Чужая цель · на родном плане'],
    note:'При ранней потере концентрации цель возвращается. Если прошла полная минута, пришелец остаётся на родном плане.'},
  'otilukes-resilient-sphere':{effect:'Изоляция в сфере',eligible:'Несогласное существо не крупнее Большого'},
  'dominate-beast':{...dominate,eligible:'Зверь без иммунитета к очарованию'},
  'dominate-person':{...dominate,eligible:'Гуманоид без иммунитета к очарованию'},
  'dominate-monster':{...dominate,eligible:'Существо без иммунитета к очарованию'},
  polymorph:change,
  'true-polymorph':{...change,note:'Для превращения несогласного существа. При концентрации весь срок превращение сохраняется до рассеивания.'},
  compulsion:{effect:'Вынужденное перемещение',area:true,repeat:'move',eligible:'Цель слышит меня, я её вижу, нет иммунитета к очарованию',
    note:'Направление задаётся бонусным действием. После движения возможен повторный спасбросок.'},
  'modify-memory':{effect:'Очарование и недееспособность',adv:'Цель сражается со мной',eligible:'Цель без иммунитета к очарованию',
    note:'Урон или другое заклинание до завершения рассказа отменяет изменение воспоминания.'},
  'hold-monster':{...paralysis,eligible:'Существо не является нежитью'},
  seeming:{effect:'Изменённый облик',area:true,eligible:'Несогласное существо',note:'Осмотреть иллюзию можно действием. Проверка Интеллекта (Расследование) против Сл заклинания.'},
  'ottos-irresistible-dance':{effect:'Непреодолимый танец',direct:true,repeat:'action',eligible:'Цель без иммунитета к очарованию',
    note:'Первичного спасброска нет. Цель тратит передвижение на танец, атаки по ней с преимуществом. Её атаки и спасброски Ловкости с помехой.'},
  'flesh-to-stone':{effect:'Опутывание',repeat:'stone',eligible:'Тело существа состоит из плоти',
    note:'Три успеха освобождают, три провала обращают в камень. Первый провал учитывается. При концентрации весь срок окаменение сохраняется до снятия.'},
  maze:{effect:'В лабиринте',direct:true,repeat:'maze',note:'Первичного спасброска нет. Цель может действием искать выход. Минотавр и гористро автоматически преуспевают.'},
  scrying:{effect:'Наблюдение',eligible:'Цель находится на том же плане существования',voluntary:true,
    note:'При успехе нельзя снова нацелить это заклинание на то же существо в течение 24 часов.'}
}))

const spells=new Map(spells14.map(s=>[s.id,s]))
const valid=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const maximum=(s,level,rule)=>rule.area?64:rule.scale?1+level-s.level:1
export const controlLimit14=g=>g.single?1:g.extra?2:maximum(spells.get(g.id),g.level,controlRules14.get(g.id))
export const initial14=g=>duration14(spells.get(g.id),g.level,g.extended)===g.left
export const controlSpell14=g=>spells.get(g.id)
export const controlName14=enchantmentName14
export const controlStat14=g=>spells.get(g.id).checks.match(/^Спасбросок ([А-Яа-яЁё]+)/u)?.[1]
export const activeControl14=(h,g)=>!spells.get(g.id).concentration||
  h.focus?.id===g.id&&h.focus.level===g.level&&h.focus.left===g.left

export function prepareControl14(h,d,cast,selfOnly){
  const {spell:s,sourceId,level,meta}=cast
  if(s.concentration&&h.focus?.id===s.id&&h.focus.level===level&&h.control)
    h.control=h.control.filter(g=>!spells.get(g.id)?.concentration)
  const rule=controlRules14.get(s.id)
  if(!rule||selfOnly)return
  const dc=d.magic.sources.find(src=>src.id===sourceId)?.dc
  if(!valid(dc,1,99))return
  const extended=meta==='extended'
  const g={id:s.id,level,dc,left:duration14(s,level,extended),rows:[]}
  if(!g.left||!activeControl14(h,g))return
  if(extended)g.extended=true
  if(cast.warCaster)g.single=true
  else if(meta==='twinned'||pendingEnchantment14(h)?.split)g.extra=true
  if(meta==='heightened')g.heightened=true
  if(cast.disadvantage)g.disadvantage=true
  const protectedCount=cast.protectedCount+(meta==='careful'?Math.max(1,d.mods[5]):0)
  if(protectedCount)g.protectedCount=protectedCount
  cast.control=g
}

function readRow(g,rule,raw){
  const name=controlName14(raw?.name)
  if(!name||!['active','pass','ended','stone'].includes(raw.status))return
  if(g.rows.some(r=>r.name.toLowerCase()===name.toLowerCase()))return
  const row={name,status:raw.status}
  if(rule.choices){
    if(!rule.choices.includes(raw.choice))return
    row.choice=raw.choice
  }
  if(raw.heightened===true&&g.heightened&&!g.rows.some(r=>r.heightened))row.heightened=true
  if(rule.direct&&row.heightened&&raw.attempted===true)row.attempted=true
  if(raw.protected===true&&g.rows.filter(r=>r.protected).length<g.protectedCount)row.protected=true
  if(row.status==='stone'&&rule.repeat!=='stone')return
  if(rule.repeat==='stone'&&row.status==='active'){
    row.successes=valid(raw.successes,0,2)?raw.successes:0
    row.failures=valid(raw.failures,1,2)?raw.failures:1
  }
  if(row.status==='active'&&raw.checked===true&&['end','laughter','stone','sight'].includes(rule.repeat))row.checked=true
  return row
}

export function readControl14(h,data){
  const out=[]
  if(!Array.isArray(data)||h.system!=='dnd5e14')return out
  let focused=false
  for(const entry of data.slice(0,32)){
    const rule=controlRules14.get(entry?.id),s=spells.get(entry?.id)
    if(!rule||!Array.isArray(entry.rows)||s.concentration&&focused)continue
    const {id,level,dc,left}=entry
    if(!valid(level,s.level,9)||!valid(dc,1,99)||!valid(left,1,duration14(s,level,entry.extended===true)))continue
    const g={id,level,dc,left,rows:[]}
    if(!activeControl14(h,g))continue
    for(const key of ['extended','single','heightened','disadvantage'])if(entry[key]===true)g[key]=true
    if(!g.single&&entry.extra===true&&maximum(s,level,rule)===1)g.extra=true
    if(valid(entry.protectedCount,1,20))g.protectedCount=entry.protectedCount
    for(const raw of entry.rows.slice(0,controlLimit14(g))){
      const row=readRow(g,rule,raw)
      if(row)g.rows.push(row)
    }
    if(!g.rows.length&&!initial14(g))continue
    if(s.concentration)focused=true
    out.push(g)
  }
  return out
}

export function tickControl14(h,rounds){
  if(!h.control?.length)return
  h.control=h.control.filter(g=>{
    if(!activeControl14(h,g)||!g.rows.some(r=>r.status==='active'||r.status==='stone')||(g.left-=rounds)<=0)return false
    for(const r of g.rows)delete r.checked
    return true
  })
}
