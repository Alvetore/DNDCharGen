// Только характеристики вымышленных программ для листа Cyberpunk 2020, с. 167–170.
// Третья колонка — множитель из таблицы цен. Для части функций он не указан.
export const functions={
  evasion:['Уклонение',10,2],stealth:['Скрытность',15],antiIce:['Анти-ЛЁД',20,4],
  system:['Анти-системный',15,3],detect:['Обнаружение',10,2],alert:['Тревога',15],
  personal:['Анти-личностные',20,25],intrusion:['Вторжение',15,1],protect:['Защита',10],
  decode:['Расшифровка',15,1],control:['Контроллер',10,1],utility:['Утилита',10,1],
  interactive:['Интерактивность',10],compiler:['Компилятор (Демон)',10]
}
export const parameters={
  move:['Способность передвигаться',5],tracking:['Трекинг',2],rebuild:['Авто-пересборка',3],
  recognize:['Распознавание',2],invisible:['Невидимость',3],memory:['Память',5],speed:['Скорость',2],
  endurance:['Выносливость',3],speech:['Способность разговаривать',3],intelligence:['Псевдо-интеллект',6]
}
export const icons=['Без Ярлыка','Простой','Контекстный','Фрактальный','Фотореалистичный','Суперреалистичный']
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const exact=(data,keys)=>data&&typeof data==='object'&&!Array.isArray(data)&&
  Object.keys(data).length===keys.length&&keys.every(k=>Object.hasOwn(data,k))
const text=(s,max)=>typeof s==='string'&&s.length<=max
function ensure(ok,message='Проверьте проект программы.'){
  if(!ok)throw Error(message)
}
function choices(keys,table){
  ensure(Array.isArray(keys)&&keys.length<=Object.keys(table).length&&new Set(keys).size===keys.length)
  return Array.from(keys,k=>{
    ensure(typeof k==='string'&&Object.hasOwn(table,k))
    return table[k]
  })
}
export const softwareId=id=>typeof id==='string'&&/^soft-[1-9]\d{0,5}$/.test(id)
export function softwarePlan(design){
  ensure(exact(design,['name','note','functions','params','power','icon','adjust','parts']))
  const {name,note,power,icon,adjust,parts}=design
  ensure(text(name,80)&&name.trim(),'Введите название программы.')
  ensure(text(note,1000)&&int(icon,0,5))
  ensure(int(power,1,10),'Сила программы должна быть от 1 до 10.')
  ensure(int(adjust,-99,99),'Поправка Рефери должна быть целой от −99 до +99.')
  const features=choices(design.functions,functions),params=choices(design.params,parameters)
  ensure(features.length,'Выберите хотя бы одну функцию.')
  ensure(Array.isArray(parts)&&parts.length<=9)
  ensure(!parts.length||design.functions.includes('compiler'),'Для подпрограмм нужен Компилятор.')
  ensure(power>parts.length,'После вычета подпрограмм у Демона должна остаться хотя бы 1 Сила.')
  let sub=0
  for(const part of parts){
    ensure(exact(part,['name','complexity'])&&text(part.name,80)&&part.name.trim()&&int(part.complexity,10,999),
      'Укажите название и целую Сложность от 10 до 999 для каждой подпрограммы.')
    sub+=part.complexity
  }
  const total=list=>list.reduce((sum,[,n])=>sum+n,0)
  const base=total(features)+total(params)+icon+power+adjust
  const complexity=base+sub/2
  ensure(complexity>=10,'В таблице памяти Сложность начинается с 10.')
  const mu=[15,20,25,30,35,40,Infinity].findIndex(limit=>complexity<=limit)+1
  const rate=features.every(f=>f[2])?Math.max(...features.map(f=>f[2])):null
  return {base,complexity,mu,power:power-parts.length,hours:complexity*6,rate,price:rate&&complexity*10*rate,
    kind:features.map(([label])=>label).join(', '),traits:params.map(([label])=>label).join(', ')}
}

// С. 168. Вся группа делает один бросок, и равенства достаточно.
export function softwareTeam(plan,intelligence,rank,team){
  // Текущий ИНТ с листа учитывает препараты. Помощников вводят вручную.
  ensure(int(intelligence,1,13)&&int(rank,0,10))
  ensure(Array.isArray(team)&&team.length<=49)
  let base=intelligence+rank
  for(const member of team){
    ensure(int(member?.int,1,10)&&int(member?.rank,0,10),'Укажите ИНТ помощника от 1 до 10 и Программирование от 0 до 10.')
    base+=member.int+member.rank
  }
  return {base,needed:Math.ceil(plan.complexity-base),hours:plan.hours/(team.length+1)}
}
export function softwareCheck(plan,team,face){
  ensure(int(face,1,10),'Нужен результат 1к10.')
  const total=team.base+face
  return {total,success:total>=plan.complexity}
}

// Карточка каждый раз выводится из исходного проекта. В JSON нет доверенных цен, MU и бонусов.
export function softwareCard(id,design){
  ensure(softwareId(id))
  const plan=softwarePlan(design)
  const {name,parts,icon}=design
  const note=[design.note,plan.traits,icon?'Ярлык · '+icons[icon]:'',parts.length?'Подпрограммы · '+parts.map(p=>p.name).join(', '):''].filter(Boolean).join('. ')
  return {id,name,note,design,group:'Программы',mu:plan.mu,price:plan.price,complexity:plan.complexity,
    fields:{Класс:plan.kind,Сила:String(plan.power)}}
}
export function readSoftware(raw){
  ensure(Array.isArray(raw)&&raw.length<=80,'Можно хранить до 80 проектов.')
  const ids=new Set()
  return Array.from(raw,record=>{
    ensure(exact(record,['id','design','ready']))
    const {id,design,ready}=record
    ensure(softwareId(id)&&!ids.has(id)&&typeof ready==='boolean')
    ids.add(id)
    softwarePlan(design)
    return {id,ready,design:structuredClone(design)}
  })
}
export function softwareCards(projects=[]){
  const cards=new Map()
  for(const {id,design,ready} of projects)if(ready)cards.set(id,softwareCard(id,design))
  return cards
}
export function saveProject(h,id,design,ready){
  ensure(h.system==='cp2020'&&h.role==='netrunner')
  const rows=h.software
  if(id){
    ensure(rows.some(p=>p.id===id&&!p.ready),'Готовую программу можно изменить через копию.')
    return readSoftware(rows.map(row=>row.id===id?{id,design,ready}:row))
  }
  let n=1
  while(rows.some(p=>p.id==='soft-'+n))n++
  return readSoftware([...rows,{id:'soft-'+n,ready,design}])
}
