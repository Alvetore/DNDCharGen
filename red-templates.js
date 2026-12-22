import {templateSkills,templateStats} from './red-template-skills.js'
import {templateKit,applyTemplateGear} from './red-template-gear.js'
import {kitItem} from './red-market.js'

export const methods={street:'Уличная крыса',edge:'Бегущий по грани'}
export const templateFocus=role=>role==='rockerboy'?'Игра на инструменте':
  role==='tech'||role==='medtech'?'Наука':''

function rolled({role,rolls,method}){
  if(!['street','edge'].includes(method)||rolls?.length!==(method==='street'?1:10))
    throw Error('Сначала бросьте к10 для характеристик.')
  return templateStats(role,rolls)
}
export function templateBudget(role,levels){
  const rows=templateSkills(role)
  if(!levels||typeof levels!=='object'||Array.isArray(levels)||
      Object.keys(levels).length!==rows.length||rows.some(({name,min,max})=>
        !Number.isInteger(levels[name])||levels[name]<min||levels[name]>max))
    return {error:'Укажите уровень от 2 до 6 для каждого из 20 навыков.'}
  const spent=rows.reduce((n,{name,cost})=>n+cost*levels[name],0)
  return {spent,error:spent===86?'':spent<86?'Осталось распределить · '+(86-spent):'Перерасход · '+(spent-86)}
}

// Заполняем только новый лист. После выдачи допускаются ручные правки и развитие.
export function applyTemplate(h,{method,role,rolls,skills,choices={},name='',focus=''}){
  h.stats=rolled({method,role,rolls})
  h.role=role
  h.name=name
  const rows=templateSkills(role),field=templateFocus(role)
  if(method==='edge'){
    const {error}=templateBudget(role,skills)
    if(error)throw Error(error)
  }
  for(const row of rows)h.skills[row.name]=method==='street'?row.level:skills[row.name]
  if(field&&focus!=='')h.skillNames[field]=focus
  const error=applyTemplateGear(h,choices)
  if(error)throw Error(error)
  h.creation={method,role,rolls:[...rolls],choices:{...choices},issued:{...h.kit}}
  for(const p of h.net.loadout)p.issued=true
}

export function readCreation(raw,h){
  const invalid=()=>{throw Error('Некорректный стартовый комплект Cyberpunk RED.')}
  const net=h.net.custom||h.net
  const free=[...net.loadout,...net.backup,...h.net.reserve].filter(p=>p.issued)
  if(h.net.factory&&h.net.loadout.some(p=>p.issued))invalid()
  if(raw==null){
    if(free.length)invalid()
    return null
  }
  const {method,role,rolls,choices,issued}=raw
  rolled(raw)
  if(role!==h.role&&!Object.hasOwn(h.previousRoles,role)||!issued||typeof issued!=='object'||Array.isArray(issued))invalid()
  const {kit,programs}=templateKit(role,choices)
  for(const [key,n] of Object.entries(issued)){
    if(!Number.isInteger(n)||n<1||!(kit[key]>=n)||!(h.kit[key]>=n)||h.fbc&&kitItem(key).cyber)invalid()
  }
  for(const {id} of free){
    const i=programs.indexOf(id)
    if(i<0)invalid()
    programs.splice(i,1)
  }
  return {method,role,rolls:[...rolls],choices:{...choices},issued:{...issued}}
}

// Сравнение именно стартового распределения, без купленных за О.Р. уровней.
export function templateChanges(h,d){
  const {method,role,rolls}=h.creation
  const original=templateStats(role,rolls)
  const stats=Object.keys(original).some(key=>h.stats[key]!==original[key])
  const rows=templateSkills(role)
  const skills=d.skillPoints!==86||rows.some(({name,level,min,max})=>{
    const value=d.starting[name]
    return method==='street'?value!==level:value<min||value>max
  })
  const allowed=new Set(rows.map(row=>row.name))
  const extra=Object.entries(d.starting).some(([name,n])=>n&&!allowed.has(name)&&
    (name!=='Язык (культурные корни)'||n!==4))
  return {stats,skills:skills||extra}
}
