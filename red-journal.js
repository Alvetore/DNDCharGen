// Сохраняем идентификаторы старого чарника. Имена могут совпадать и меняться.
export const contactKinds={contact:'Контакт',ally:'Союзник',enemy:'Враг',organization:'Организация'}
export const logKinds={start:'Начало',end:'Конец',note:'Заметка',roll:'Бросок',change:'Изменение',undo:'Отмена',action:'Действие'}
export const resources={hpCurrent:'ПЗ',luckCurrent:'Удача',humanityCurrent:'Человечность',cashEb:'Наличные',bankEb:'Банк',ip:'IP',head:'ОС головы',body:'ОС тела'}
export const recordLimit=300
export const noteLimit=100000

const invalid=()=>{throw Error('Некорректные связи или записи Cyberpunk RED.')}
function object(x){
  if(!x||typeof x!=='object'||Array.isArray(x))invalid()
  return x
}
function text(value,max=noteLimit){
  if(typeof value!=='string'||value.length>max)invalid()
  return value
}
function number(value){
  if(!Number.isFinite(value))invalid()
  return value
}
function flag(value){
  if(typeof value!=='boolean')invalid()
  return value
}
function oneOf(value,values){
  if(!Object.hasOwn(values,text(value)))invalid()
  return value
}
function array(items,read,max=recordLimit){
  if(!Array.isArray(items)||items.length>max)invalid()
  return items.map(read)
}
function distinct(values){
  if(new Set(values).size!==values.length)invalid()
  return values
}
function list(items,read){
  const rows=array(items,x=>{
    const id=text(object(x).id,256)
    if(!id)invalid()
    return {id,...read(x)}
  })
  distinct(rows.map(row=>row.id))
  return rows
}

// Журнал прежних сессий — архив. Изменения ресурсов и броски уже учтены в листе.
function readRoll(raw){
  const {id,timestamp,title,type,summary,total}=object(raw)
  if(!['skill','stat','attack','damage','death_save','custom','initiative','net'].includes(type))invalid()
  const roll={id:text(id,256),timestamp:number(timestamp),title:text(title),type,summary:text(summary),total:number(total)}
  for(const key of ['d10Result','critFailD10','diceTotal','baseVal','luckSpent','targetDv','margin','bonusDamage','rawDamage'])
    if(raw[key]!==undefined)roll[key]=number(raw[key])
  for(const key of ['isSuccess','isCritSuccess','isCritFail','isCritInjury'])
    if(raw[key]!==undefined)roll[key]=flag(raw[key])
  for(const key of ['explodedD10s','damageDice'])
    if(raw[key]!==undefined)roll[key]=array(raw[key],number,1000)
  if(raw.modifiers!==undefined)roll.modifiers=array(raw.modifiers,x=>({name:text(object(x).name),val:number(x.val)}))
  return roll
}
function readEvent(raw){
  const event={at:number(object(raw).at),kind:oneOf(raw.kind,logKinds),title:text(raw.title)}
  if(raw.session!==undefined)event.session=text(raw.session)
  if(raw.changes!==undefined)event.changes=array(raw.changes,x=>({
    resource:oneOf(object(x).resource,resources),before:number(x.before),after:number(x.after)
  }),8)
  if(raw.kind==='roll')event.roll=readRoll(raw.roll)
  else if(raw.roll!==undefined)invalid()
  return event
}

export function readDossier(raw={}){
  const {contacts=[],missions=[],timeline=[],progress=[],entries=[],links=[],journal=[],session=''}=object(raw)
  const people=list(contacts,c=>({kind:oneOf(c.kind,contactKinds),name:text(c.name,300),details:text(c.details)}))
  const ids=new Set(people.map(c=>c.id))
  function reference(id){
    if(!ids.has(id))invalid()
    return id
  }
  return {
    contacts:people,
    missions:list(missions,m=>({title:text(m.title,300),done:flag(m.done),details:text(m.details),
      ...(m.contact===undefined?{}:{contact:reference(m.contact)})})),
    timeline:list(timeline,t=>({date:text(t.date,100),text:text(t.text)})),
    progress:array(progress,p=>{
      if(!Number.isSafeInteger(object(p).delta))invalid()
      return {at:number(p.at),delta:p.delta,reason:text(p.reason)}
    }),
    links:distinct(array(links,reference)),
    entries:list(entries,e=>({title:text(e.title,300),text:text(e.text),contacts:distinct(array(e.contacts,reference))})),
    journal:array(journal,readEvent,350),session:text(session)
  }
}
export function importDossier(old){
  if(old.dossier!==undefined)object(old.dossier)
  return readDossier({...old.dossier,journal:old.journal,session:old.session})
}

export function removeRecord(d,section,index){
  if(!['contacts','missions','timeline','entries'].includes(section)||!Number.isInteger(index)||!d[section][index])return
  const [{id}]=d[section].splice(index,1)
  if(section!=='contacts')return
  d.links=d.links.filter(k=>k!==id)
  for(const e of d.entries)e.contacts=e.contacts.filter(k=>k!==id)
  for(const m of d.missions)if(m.contact===id)delete m.contact
}

export function noteTemplates(today=new Date().toLocaleDateString('ru-RU')){
  return {
    session:['Сессия','### Сессия · '+today+'\n- **Место** — \n- **События** — \n- **Итоги** — '],
    contact:['Контакт / NPC','### Контакт · [Имя]\n- Роль — \n- Связь — \n- Отношение — \n- Заметки — '],
    contract:['Контракт','### Контракт · [Название или цель]\n- Заказчик — \n- Задача — \n- Награда — [eb]\n- Дедлайн и риски — '],
    list:['Чеклист','### Задачи\n- [ ] Разведка объекта\n- [ ] Связаться с фиксером\n- [ ] Купить боеприпасы'],
    loot:['Лут / схрон','### Лут и схрон\n- Предметы — \n- Локация и код — '],
    debt:['Долг / угроза','### Долг или враг · [Кто]\n- Сумма или причина — \n- Срок расплаты — ']
  }
}

export function describeEvent(e){
  const r=e.roll
  return [e.title,r&&r.title!==e.title&&r.title,r&&'Итог '+r.total,
    r?.targetDv!==undefined&&'СЛ '+r.targetDv+(r.isSuccess===undefined?'':r.isSuccess?' ✓':' ×'),r?.summary,
    ...e.changes?.map(c=>resources[c.resource]+' '+c.before+' → '+c.after)||[]
  ].filter(Boolean).join(' · ')
}

export function dossierNotes(h){
  const {contacts,missions,timeline,links,entries}=h.dossier
  const names=new Map(contacts.map(c=>[c.id,c.name]))
  const linked=ids=>ids.map(id=>names.get(id)).join(', ')
  const line=(...parts)=>parts.filter(Boolean).join(' · ')
  return [
    ...contacts.map(c=>line(contactKinds[c.kind],c.name,c.details)),
    ...missions.map(m=>line(m.done?'Завершено':'Задание',m.title,names.get(m.contact),m.details)),
    ...timeline.map(t=>line(t.date,t.text)),
    ...(links.length?['Личные записи · '+linked(links)]:[]),
    ...entries.map(e=>line(e.title,linked(e.contacts),e.text))
  ]
}
