import {limits,textLimits} from './cp2020.js'
import {lifeFamily} from './cp2020-life-family.js'
import {lifeEvent,lifeTheme} from './cp2020-life-events.js'

// Основная книга, с. 34. Столбцы стиля разыгрываются независимо.
const clothing=['байкерская кожа','синий деним','корпоративный костюм','комбинезон','мини-юбка',
  'высокая мода','камуфляж','повседневная одежда','без одежды','бездомный шик']
const hair=['ирокез','длинные распущенные волосы','короткий ёжик','взъерошенные волосы','бритая голова',
  'полосатые пряди','крашеные волосы','аккуратная короткая стрижка','короткие кудри','прямые длинные волосы']
const marks=['татуировки','зеркальные очки','ритуальные шрамы','перчатки с шипами','кольцо в носу',
  'серьги','длинные ногти','ботинки на каблуках','необычные контактные линзы','перчатки без пальцев']
const origins=[
  ['Англо-Америка',['английский']],
  ['Африка',['банту','фанте','конго','ашанти','зулу','суахили']],
  ['Япония или Корея',['японский','корейский']],
  ['Центральная Европа или СССР',['болгарский','русский','чешский','польский','украинский','словацкий']],
  ['Тихоокеанские острова',['микронезийский','тагальский','полинезийский','малайский','суданский','индонезийский','гавайский']],
  ['Китай или Южная Азия',['бирманский','кантонский','мандаринский','тайский','тибетский','вьетнамский']],
  ['Афроамериканское происхождение',['английский','афроамериканский диалект']],
  ['Латиноамериканское происхождение',['испанский','английский']],
  ['Центральная или Южная Америка',['испанский','португальский']],
  ['Европа',['французский','немецкий','английский','испанский','итальянский','греческий','датский','нидерландский','норвежский','шведский','финский']]
]
const groups=origins.map(([name])=>name)

// Мотивы, с. 36. Те же черты помогают описать знакомых со с. 38–39.
const traits=['застенчивость и скрытность','бунтарство и жестокость','высокомерие и равнодушие',
  'угрюмость, упрямство и безрассудство','придирчивость и нервозность','решительность и серьёзность',
  'простодушие','подлость и лживость','ум и замкнутость','дружелюбие и общительность']
const people=['родитель','брат или сестра','любимый человек','друг','только я','питомец','наставник','знаменитость','мой кумир','никто']
const values=['деньги','честь','верность данному слову','честность','знания','месть','любовь','власть','веселье','дружба']
const attitudes=['Отношусь к людям нейтрально.','Мне нравятся почти все.','Ненавижу почти всех.',
  'Использую людей в своих целях.','Ценю неповторимость каждого.','Уничтожу любого, кто встанет на пути.',
  'Людям нельзя доверять.','Ни от кого не завишу.','Лучше бы людей сменили тараканы.','Люди прекрасны.']
const possessions=['оружие','инструменты','одежда','фотографии','книги и дневники','звукозапись',
  'музыкальные инструменты','украшения','игрушки','рукописное письмо']
const themes=Array.from({length:10},(_,i)=>lifeTheme(i+1))

export const lifeParts={style:'Внешность',origin:'Происхождение и язык',family:'Семья и детство',motives:'Характер и мотивы'}
export function lifeYears(age){
  if(!Number.isInteger(age)||age<0||age>limits.age[1])throw Error('Проверьте возраст героя.')
  return Array.from({length:Math.max(0,age-16)},(_,i)=>i+17)
}

// При смене развилки оставляем общие броски, даже если меняется их порядок.
export function lifeEntry(h,id,dice,{rolls=[],language,portrait=false}={}){
  const entry={id,rolls:[]}
  function roll(label,sides=10,options){
    const previous=rolls.find(r=>r.label===label&&r.sides===sides)
    const face=previous?previous.face:dice(sides)
    if(!Number.isInteger(face)||face<1||face>sides)throw Error('Нужен результат 1к'+sides+'.')
    entry.rolls.push({label,sides,face,options})
    return face
  }
  const pick=(label,items)=>items[roll(label,10,items)-1]
  const look=()=>[pick('Одежда',clothing),pick('Причёска',hair),pick('Примета',marks)].join(', ')
  const trait=()=>pick('Черты характера',traits)
  const value=()=>pick('Главная ценность',values)
  if(id==='style')entry.text='Стиль · '+look()+'.'
  else if(id==='origin'){
    const [group,languages]=origins[roll('Этническая группа',10,groups)-1]
    entry.languages=languages
    entry.language=languages.includes(language)?language:languages[0]
    entry.text=group+'. Родной язык · '+entry.language+' +8. Знаю уличный жаргон.'
  }else if(id==='family')entry.text=lifeFamily(roll,h.euOrigin,h.role)
  else if(id==='motives'){
    entry.text='Характер · '+trait()+'. Кто мне дороже всего · '+pick('Кто дороже всего',people)+
      '. Главное для меня · '+value()+'. '+pick('Отношение к людям',attitudes)+' Любимая вещь · '+pick('Любимая вещь',possessions)+'.'
  }else{
    if(!Number.isInteger(id)||id<17||id>h.age||id>limits.age[1])throw Error('Проверьте год жизненного пути.')
    entry.text=id+' · '+lifeEvent(roll,h.euOrigin)
    const theme=entry.rolls[0]
    theme.options=themes
    if(theme.face>=4&&theme.face<=8){
      entry.portrait=portrait
      if(portrait)entry.text+=' Портрет · '+look()+'. Характер · '+trait()+'. Главное · '+value()+'.'
    }
  }
  return entry
}

// Сначала проверяем все поля. Черновик, включая броски, не попадает в JSON.
const fields={style:'Стиль',background:'Происхождение и характер',events:'Жизненные события'}
export function lifeNotes(h,selected){
  const changes={}
  let count=0
  for(const {id,text} of selected){
    const field=typeof id==='number'?'events':id==='style'||id==='origin'?'style':'background'
    const old=changes[field]??h[field]
    if(('\n'+old+'\n').includes('\n'+text+'\n'))continue
    changes[field]=old+(old&&!old.endsWith('\n')?'\n':'')+text
    count++
  }
  for(const [field,next] of Object.entries(changes)){
    const over=next.length-textLimits[field]
    if(over>0)return {error:'«'+fields[field]+'» · лишних знаков — '+over+'. Снимите часть отметок.'}
  }
  return {changes,count}
}
