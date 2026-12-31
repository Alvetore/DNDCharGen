import {programs} from './cp2020-programs.js'
import {softwareCard,softwareCards,softwareId} from './cp2020-software.js'
import {validVirtual,virtualStats} from './cp2020-virtual.js'
export {realities,realism} from './cp2020-virtual.js'

// Карта подсети и смета Рефери, с. 154–158 и 163–166. Координаты A1…T20.
export const side=20
export const address=i=>String.fromCharCode(65+i%side)+(Math.floor(i/side)+1)
export const devices={
  terminal:'Терминал',mic:'Микрофон',camera:'Камера',screen:'Видеоэкран',printer:'Принтер',alarm:'Сигнализация',
  robot:'Транспорт или робот',door:'Дверь или ворота',lift:'Лифт',arm:'Манипулятор',machine:'Станок',holo:'Голоэкран',ldl:'Линия LDL'
}
export const files=['Служебная переписка','Базы данных','Деловые записи','Транзакции','Серые операции','Чёрные операции']
export const aiOptions=[
  ['Личность',['Дружелюбный','Параноидальный','Деловой','Отстранённый','Машинообразный','Возвысившийся']],
  ['Реакция',['Нейтральная','Убивать','Наблюдать','Докладывать','Говорить']],
  ['Ярлык',['Человек','Геометрия','Мифология','Голос','Техника','Гуманоид']]
]
export const skillNames=['Учёт','Антропология','Ботаника','Химия','Сочинение','Эксплуатация криокамеры','Диагностика болезней',
  'Вождение','Образование и общие знания','Азартные игры','Геология','Тяжёлое вооружение (стационарное)','История','Язык',
  'Поиск библиотек','Математика','Управление тяжёлой техникой','Рисование','Фармацевтика','Физика','Пилотирование',
  'Игра на электронных инструментах','Программирование','Винтовки (стационарные)','Фондовый рынок',
  'Пистолеты-пулемёты (стационарные)','Системные знания','Преподавание','Зоология']
export const software=new Map(programs.map(p=>[p.id,p]))
const killerId=power=>'net-killer-'+['ii','iv','vi'][Math.floor((power-1)/2)]
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max
const string=(s,len)=>typeof s==='string'&&s.length<=len
const entry=(obj,keys)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&Object.keys(obj).length===keys.length&&keys.every(k=>Object.hasOwn(obj,k))
const list=(rows,max,valid)=>Array.isArray(rows)&&rows.length<=max&&Array.from(rows).every(valid)
const cell=n=>int(n,0,side*side-1)
const memory=n=>/^m[1-9]\d?$/.test(n)
const gate=n=>/^g([1-9]|10)$/.test(n)
const core=n=>n==='cpu'||memory(n)
const barrier=n=>n==='wall'||gate(n)
const tile=n=>typeof n==='string'&&(!n||n==='wall'||core(n)||gate(n)||Object.hasOwn(devices,n))
const ensure=(ok,reason='Проверьте данные крепости.')=>{if(!ok)throw Error(reason)}
export function tileLabel(n){
  return n==='cpu'?'Процессор':memory(n)?'Память '+n.slice(1):gate(n)?'Кодовые врата · '+n.slice(1):
    n==='wall'?'Стена данных':devices[n]||'Свободно'
}

// Рефери хранит самостоятельную копию проекта. У разных героев идентификаторы
// soft-N могут совпадать, поэтому характеристики восстанавливаем из записи.
export function guardProgram(g){
  return softwareId(g.id)?softwareCard(g.id,g.design):software.get(g.id)
}
export function copyGuard(h,id,slot,pos){
  const guard={slot,pos,id,power:null}
  ensure(cell(pos)&&int(slot,1,28))
  if(software.has(id))return guard
  const card=h?.system==='cp2020'&&softwareCards(h.software).get(id)
  ensure(card,'Выберите готовую программу.')
  return {...guard,design:structuredClone(card.design)}
}
function validGuard(g,slot){
  const keys=['slot','pos','id','power']
  const custom=softwareId(g?.id)
  if(custom)keys.push('design')
  if(!entry(g,keys)||!slot(g.slot)||!cell(g.pos))return false
  if(custom)return g.power===null&&!!guardProgram(g)
  return software.has(g.id)&&(g.power===null||int(g.power,1,6)&&g.id===killerId(g.power))
}

export function readFortress(raw){
  ensure(entry(raw,['name','notes','cpu','wall','ai','skills','cells','files','virtuals','guards']))
  const {name,notes,cpu,wall,ai,skills,cells,files,virtuals,guards}=raw
  ensure(string(name,80)&&string(notes,3000)&&int(cpu,1,7)&&int(wall,cpu,10))
  ensure(list(ai,3,(v,i)=>int(v,0,aiOptions[i][1].length-1))&&ai.length===3)
  ensure(list(skills,15,s=>entry(s,['name','level'])&&string(s.name,60)&&s.name.trim()&&int(s.level,4,10)))
  ensure(list(cells,side*side,tile)&&cells.length===side*side&&cells.filter(n=>n==='cpu').length===cpu)
  const modules=cells.filter(memory)
  ensure(modules.length===4*cpu&&new Set(modules).size===modules.length&&modules.every(n=>Number(n.slice(1))<=4*cpu))
  const slot=n=>int(n,1,4*cpu)
  ensure(list(files,280,f=>entry(f,['slot','type','title'])&&slot(f.slot)&&int(f.type,0,5)&&string(f.title,100)))
  ensure(list(virtuals,28,v=>validVirtual(v,4*cpu)))
  ensure(list(guards,280,g=>validGuard(g,slot)))
  return structuredClone(raw)
}

// Собственная компоновка. У каждого ЦП свой ряд из четырёх модулей, врат и терминала.
export function newFortress(cpu){
  ensure(int(cpu,1,7),'Выберите от 1 до 7 ЦП.')
  const cells=Array(side*side).fill('')
  const start=10-Math.floor(cpu/2),top=Math.min(6,start-2),bottom=Math.max(14,start+cpu+1)
  for(let y=top;y<=bottom;y++)for(let x=5;x<=14;x++)
    if(y===top||y===bottom||x===5||x===14)cells[y*side+x]='wall'
  for(let i=0;i<cpu;i++){
    const p=(start+i)*side
    cells[p+9]='cpu'
    cells[p+5]='g2'
    cells[p+12]='terminal'
    for(const [j,x] of [7,8,10,11].entries())cells[p+x]='m'+(4*i+j+1)
  }
  return {name:'',notes:'',cpu,wall:cpu,ai:[0,0,0],skills:[],cells,files:[],virtuals:[],guards:[]}
}

// Замена, перенос или обмен клеток. Ядро и пронумерованные модули нельзя стереть.
export function editCell(f,pos,tool){
  ensure(cell(pos))
  const cells=[...f.cells]
  if(cell(tool)){
    cells[pos]=f.cells[tool]
    cells[tool]=f.cells[pos]
  }else{
    ensure(tile(tool)&&!core(tool))
    ensure(!core(cells[pos]),'Перенесите ЦП или модуль инструментом «Обмен».')
    cells[pos]=tool
  }
  return {...f,cells}
}
function neighbors(p){
  return [p-side,p+side,p%side?p-1:-1,p%side<side-1?p+1:-1].filter(cell)
}
function visit(cells,starts,pass){
  const found=new Set(starts)
  for(const p of found)for(const next of neighbors(p))if(pass(cells[next]))found.add(next)
  return found
}

// С. 158, 173. Считаем в сотых долях MU. Заполненный модуль не может
// связывать две части одной виртуальности. Если старт занят, берём самую
// вместительную группу его свободных соседей. Избыток виден в черновике.
function placeVirtual(cells,units,slot,mu){
  const index=code=>Number(code.slice(1))-1
  const free=code=>memory(code)&&units[index(code)]<1000
  const start=cells.indexOf('m'+slot)
  const starts=free(cells[start])?[start]:neighbors(start).filter(i=>free(cells[i]))
  let best=[],capacity=0
  for(const p of starts){
    const group=[...visit(cells,[p],free)].map(i=>index(cells[i]))
    const room=group.reduce((sum,k)=>sum+1000-units[k],0)
    if(room>capacity){best=group;capacity=room}
  }
  const parts=[]
  let rest=Math.round(mu*100)
  for(const k of best){
    const allocated=Math.min(1000-units[k],rest)
    units[k]+=allocated
    parts.push({slot:k+1,mu:allocated/100})
    rest-=allocated
    if(!rest)break
  }
  units[slot-1]+=rest
  return {parts,overflow:rest/100}
}
export function fortressStats(f){
  const {cpu,cells,skills,guards,wall,virtuals}=f
  const indices=pred=>cells.flatMap((n,i)=>pred(n,i)?[i]:[])
  const processors=indices(n=>n==='cpu'),memories=indices(memory)
  const gates=indices(gate),terminals=indices(n=>n==='terminal')
  const costs={
    'ЦП':cpu*10000,'Стена':(wall-cpu)*1000,
    'Врата':Math.max(0,gates.length-cpu)*2000+gates.reduce((n,i)=>n+Math.max(0,Number(cells[i].slice(1))-2)*1000,0),
    'Терминалы':Math.max(0,terminals.length-cpu)*5000,
    'Навыки':skills.reduce((sum,s)=>sum+200+100*(s.level-4),0),
    'Виртуальности':virtuals.reduce((sum,v)=>sum+(virtualStats(v).price??0),0),'Программы':0
  }
  const warnings=[]
  const connected=visit(cells,processors,memory)
  const detached=memories.filter(p=>!connected.has(p))
  if(detached.length)warnings.push('Память без связи с ЦП · '+detached.map(address).join(', '))
  const outside=visit(cells,indices((_,i)=>!barrier(cells[i])&&(i<side||i>=side*(side-1)||i%side===0||i%side===side-1)),n=>!barrier(n))
  if([...processors,...memories].some(i=>outside.has(i)))warnings.push('Стена не замкнута вокруг ЦП или памяти.')
  if(!gates.length)warnings.push('Не размещены Кодовые врата.')
  if(gates.some(i=>neighbors(i).filter(j=>barrier(cells[j])).length<2))warnings.push('Проверьте расположение врат между стенами.')
  const used=Array(memories.length).fill(0)
  for(const file of f.files)used[file.slot-1]++
  for(const g of guards){
    const p=guardProgram(g)
    used[g.slot-1]+=p.mu
    if(g.power!==null&&g.power!==Number(p.fields.Сила))warnings.push('Цена «Убийцы» с Силой '+g.power+' неизвестна и в смету не включена.')
    else if(p.price===null)warnings.push('Цена программы «'+p.name+'» неизвестна и в смету не включена.')
    else costs.Программы+=p.price
  }
  const units=used.map(n=>Math.round(n*100))
  const placements=virtuals.map(v=>placeVirtual(cells,units,v.slot,virtualStats(v).mu))
  units.forEach((n,i)=>{used[i]=n/100})
  const full=used.flatMap((n,i)=>n>10?[i+1]:[])
  if(full.length)warnings.push('Превышено 10 MU в модулях · '+full.join(', ')+'. Перераспределите содержимое или соедините модули для виртуальности.')
  return {int:cpu*3,ai:cpu>=4,used,placements,mu:units.reduce((n,x)=>n+x,0)/100,capacity:cpu*40,gates,terminals,
    costs,price:Object.values(costs).reduce((n,x)=>n+x,0),warnings:[...new Set(warnings)]}
}

// Быстрое возведение, с. 164–165. Сила 1…6 у «Убийцы» выпадает отдельно.
export function quickFortress(roll){
  const die=(sides=6)=>{
    const face=roll(sides)
    ensure(int(face,1,sides),'Проверьте бросок для быстрой крепости.')
    return face
  }
  const cpu=die(),f=newFortress(cpu)
  if(cpu>=4)f.ai=[die()-1,Math.max(0,die()-2),die()-1]
  f.wall=cpu+Math.floor(die()/2)
  f.cells=f.cells.map(n=>gate(n)?'g'+(cpu+Math.floor(die()/2)):n)
  for(const name of ['Учёт','Системные знания','Программирование','Поиск библиотек','Образование и общие знания'])
    f.skills.push({name,level:die()+4})
  for(let i=0;i<8*cpu;i++)f.files.push({slot:Math.floor(i/2)+1,type:die()-1,title:''})
  if(die()>=5)f.virtuals.push({slot:1,type:die()-1,quality:Math.max(1,die()-1)})
  const count=cpu+die(),load=Array(cpu*4).fill(2)
  for(let i=0;i<count;i++){
    const kind=die(10),n=die()-1
    let power=null,id
    if(kind<=4)id=['watchdog','bloodhound','pitbull'][Math.floor(n/2)]
    else if(kind<=6){
      if(n<2)power=die()
      else id=n<4?'manticore':'aardvark'
    }else if(kind<=8)id=['flatline','poison-flatline','crash','virus-15','deckcrash','murphy'][n]
    else id=['stun','hellbolt','brainwipe','knockout','zombie','hellhound'][n]
    id=power?killerId(power):'net-'+id
    const k=load.indexOf(Math.min(...load))
    load[k]+=software.get(id).mu
    f.guards.push({id,power,slot:k+1,pos:f.cells.indexOf('m'+(k+1))})
  }
  const extra=die(),remote=['mic','camera','terminal','screen','printer','alarm','robot','door','lift','arm']
  for(let i=0;i<extra;i++)f.cells[(7+i)*side+6]=remote[die(10)-1]
  return f
}
