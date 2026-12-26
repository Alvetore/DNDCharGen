import {classes14} from './dnd-14-classes.js'
import {races14,backgrounds14,feats14} from './dnd-14-origins.js'
import {gear14} from './dnd-14-gear.js'
import {spells14} from './dnd-14-spells.js'
import {abilities,skillLabel} from './dnd-skills.js'

const sections=['Заклинания','Черты','Снаряжение','Классы','Расы','Предыстории','Подклассы','Умения']
const sectionOrder=[0,3,4,2,1,7,6,5]
const catalog=new Map()
const jobName=id=>classes14.find(c=>c.id===id)?.name
const jobFilter=['job','Все классы',classes14.map(c=>c.name)]
const fieldsFor=entries=>Object.fromEntries(entries.filter(([,v])=>v))
function add(type,path,{name,brief,url},detail,fields={},full=''){
  const key='14/'+path
  const e={key,type,name,brief:brief||detail,source:url,detail,fields,related:[],full,local:true,shortText:true,classic:true}
  catalog.set(key,e)
  return e
}
for(const s of spells14){
  const classes=s.classes.map(jobName).filter(Boolean)
  const e=add(0,'spells/'+s.id,s,[s.en,s.level?s.level+' ур.':'Заговор',s.school].join(' · '),{
    'Сотворение':s.time||s.info,'Дистанция':s.range||'','Компоненты':s.components||'','Длительность':s.duration||'',
    'Классы':classes.join(', '),...s.checks&&{'Проверка':s.checks},...s.ritual&&{'Ритуал':'Да'},...s.concentration&&{'Концентрация':'Да'}
  })
  e.spell={...s,classes}
}
for(const f of feats14)add(1,'feats/'+f.id,f,'Черта · PHB 2014')
for(const x of gear14){
  const group=x.weapon?'Оружие':x.group.endsWith('_armor')||x.group==='shield'?'Доспехи и щиты':'Снаряжение'
  const fields=fieldsFor([['Цена',x.price!=null?x.price+' ЗМ':''],['Урон',x.damage&&x.damage+' · '+x.type],['Дистанция',x.range],['КЗ',x.base?String(x.base):'']])
  const e=add(2,'gear/'+x.id,x,[group,fields.Цена].filter(Boolean).join(' · '),fields)
  e.group=group
}
for(const c of classes14){
  const root=add(3,'class/'+c.id,c,'Класс · к'+c.die,{'Спасброски':c.saves.map(i=>abilities[i]).join(', '),'Навыки':c.skillCount+' из списка · '+c.skills.map(skillLabel).join(', '),'Подкласс':c.subLevel+' ур.'})
  root.job=c.name
  for(const [index,branch] of [c,...c.sub].entries()){
    const id=c.id+'/'+index
    const parent=index?add(6,'sub/'+id,{...branch,url:branch.url||c.url},c.name+' · '+c.subLevel+' ур.'):root
    if(index){parent.job=c.name;root.related.push(parent.key)}
    branch.features.forEach(([level,name,brief],i)=>{
      const feature=add(7,'feature/'+id+'/'+i,{name,brief,url:c.url},branch.name+' · '+level+' ур.')
      feature.job=c.name
      parent.related.push(feature.key)
    })
  }
}
for(const r of races14){
  const e=add(4,'race/'+r.id,r,'Раса · PHB 2014',{},r.sub.map(o=>o.name+' — '+o.brief).join('\n'))
  e.raceName=r.name
}
for(const b of backgrounds14)add(5,'bg/'+b.id,b,'Предыстория',fieldsFor([
  ['Навыки',b.skills.map(skillLabel).join(', ')],['Инструменты',b.tools.join(', ')],['Языки',b.languages?String(b.languages):''],
  ['Снаряжение',b.gear.join(', ')],['Деньги',b.gold+' ЗМ']
]))
const filters={
  0:[['level','Все уровни',Array.from({length:10},(_,i)=>[i,i?i+' ур.':'Заговоры'])],
    ['job','Все классы',classes14.filter(c=>spells14.some(s=>s.classes.includes(c.id))).map(c=>c.name)],
    ['school','Все школы',[...new Set(spells14.map(s=>s.school))].sort()],['ritual','Любое сотворение',[[true,'Ритуал']]]],
  2:[['group','Все категории',['Оружие','Доспехи и щиты','Снаряжение']]],6:[jobFilter],7:[jobFilter]
}
const sectionCounts=sections.map((_,i)=>[...catalog.values()].filter(e=>e.type===i).length)
export const guide14={book:catalog,sections,sectionOrder,sectionCounts,filters}
