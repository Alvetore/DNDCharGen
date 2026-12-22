import {roles,calculateRed} from './red.js'
import {skills,legacyMartial,martialSkills,skillLabel} from './red-skills.js'
import {dossierNotes} from './red-journal.js'
import {lifeGroups,homeLanguage,lifeAnswer} from './red-lifepath.js'
import {housingBill,homes,lifestyles,rentFor} from './red-housing.js'
import {injuries} from './red-trauma.js'
import {streetDrugs} from './red-street.js'
import {pdfGear,gearFieldTitle} from './red-pdf-gear.js'
import {pdfPages} from './red-pdf-pages.js'
import {edgeStatusLines} from './red-edgerunner.js'

// Исключения из общего правила именования полей полного листа Kr45n1y.
const names={
  'Знание района (твой дом)':'Знание_района_1','Игра на инструменте':'Игра_на_инструменте_1',
  'Язык (уличный сленг)':'Язык_1','Язык (культурные корни)':'Язык_2','Наука':'Наука_1',
  'Холодное оружие':'Холодное оружие','Основы техники':'Основы техники','Оружейная техника':'Оружейная техника'
}
const basis={
  'Акробатика':'акробатика','Атлетика':'Акробатика','Язык_3':'Язык_2_1',
  'Обращение_с_животными':'Обращение с животными'
}
const extras={
  science:[['Дисциплина_2','Наука_2']],music:[['Инструмент_2','Игра_на_инструменте_2']],
  language:[['Язык_2_1','Язык_3']],area:[['Район_2','Знание_района_2'],['Район_3','Знание_района_3']]
}
const join=(...parts)=>parts.filter(Boolean).join(' · ')
function skillValues(h,d,v,extra,notes){
  function put(key,field){
    v[field]=d.levels[key]
    const total='ОСН_'+(basis[field]||field.replaceAll(' ','_'))
    v[total]=d.bases[key]
  }
  for(const [key] of skills){
    if(key===legacyMartial||martialSkills.includes(key))continue
    put(key,names[key]||key.replace(/[ /]/g,'_'))
  }
  const styles=[legacyMartial,...martialSkills].filter(k=>d.levels[k]).sort((a,b)=>d.levels[b]-d.levels[a])
  put(styles[0]||legacyMartial,'Боевые_искусства')
  if(styles.length)notes.push(styles[0])
  for(const key of styles.slice(1))extra.push(key+' · ур. '+d.levels[key]+' · основа '+d.bases[key])
  v['Язык_1_1']=homeLanguage(h.life)||'Культурные корни'
  v['Дисциплина_1']=h.skillNames['Наука']
  v['Район_1']=h.skillNames['Знание района (твой дом)']||'Твой дом'
  v['Инструмент_1']=h.skillNames['Игра на инструменте']
  for(const [type,rows] of Object.entries(extras)){
    const keys=Object.keys(h.skillNames).filter(k=>k.startsWith(type+'.'))
    keys.forEach((key,i)=>{
      if(!rows[i])return extra.push(skillLabel(h,key)+' · ур. '+d.levels[key]+' · основа '+d.bases[key])
      const [label,field]=rows[i]
      v[label]=h.skillNames[key]
      put(key,field)
    })
  }
}
export function fieldTitle(key){
  const enemy=/^(Враг|Почему_враг|Ресурсы_враг|Действие_враг)_(\d)$/.exec(key)
  const columns={Враг:'Кто',Почему_враг:'Причина',Ресурсы_враг:'Ресурсы',Действие_враг:'Месть'}
  if(enemy)return 'Противник '+enemy[2]+' · '+columns[enemy[1]]
  return gearFieldTitle(key)||key.replaceAll('_',' ')
}
function lifeValues(h,v,extra){
  const story={},paths=[]
  for(const {role,rows} of lifeGroups(h.role,h.previousRoles)){
    const lines=[]
    for(const {key,label,options,visible} of rows){
      const answer=lifeAnswer(options,h.life[key])
      if(!answer||!visible(h.life))continue
      if(role)lines.push(label+' — '+answer)
      else story[key]=answer
    }
    if(lines.length)paths.push(roles[role][0]+' · '+lines.join('. '))
  }
  Object.assign(v,{
    'Ролевое_становление':[...paths,h.path].filter(Boolean).join('\n'),
    'Культурные_корни':join(story.region,homeLanguage(h.life),h.roots),'Личность':story.personality,
    'Одежда_и_личный_стиль':join(story.style,story.feature),'Причёска':story.hair,
    'Главная_ценность':story.value,'Отношение_к_людям':story.attitude,
    'Самый_ценный_человек':story.person,'Самое_ценное_имущество':story.item,
    'Семейная_предыстория':story.family,'Окружение_в_детстве':story.childhood,
    'Семейный_кризис':story.crisis,'Жизненные_цели':story.goal
  })
  for(let i=1;i<=3;i++){
    v['Друг_'+i]=story['friend'+i]
    v['Роман_'+i]=story['romance'+i]
    const key='enemy'+i
    const hurt=story[key+'Hurt']
    v['Враг_'+i]=[story[key+'Who'],hurt==='Ты'?'Пострадал герой':hurt==='Враг'?'Пострадал враг':hurt].filter(Boolean).join('\n')
    v['Почему_враг_'+i]=story[key+'Why']
    v['Ресурсы_враг_'+i]=story[key+'Resources']
    v['Действие_враг_'+i]=story[key+'Revenge']
  }
  if(h.story)extra.push('Становление · '+h.story)
}
export function pdfValues(h,options={}){
  const d=calculateRed(h),extra=[],notes=[]
  const [role,ability]=roles[h.role],{УДЧ,ЭМП,...stats}=d.effective
  const bill=housingBill(h,d),home=bill.paidHome||bill.home,life=bill.paidLife||bill.lifestyle
  const rent=rentFor(h,d,home)
  const v={
    'Имя':h.name,'Прозвище':h.name,'Роль':role,'Ролевой навык':ability,'Ранг_ролевой_навык':h.rank,
    'Пункты_здоровья_1':d.current,'Пункты_здоровья':d.hp,'Человечность_1':d.humanity,'Человечность':h.stats.ЭМП*10,
    'Тяжёлое_ранение':d.threshold,'Спасбросок_от_смерти':d.gear.body+(d.trauma.death?' − '+d.trauma.death:''),
    ...stats,'ЭМП1':ЭМП,'ЭМП':h.stats.ЭМП,'УДЧ1':d.luck,'УДЧ':УДЧ,
    'Критические_травмы':Object.entries(h.trauma.wounds).map(([id,patched])=>injuries.get(id).name+(patched?' (помощь)':'')).join(', '),
    'Зависимости':h.street.addicted.map(id=>streetDrugs.find(row=>row.id===id)?.name||id).join(', '),
    'Очки_развития_1':h.ip,'Очки_развития':h.advancement.reduce((sum,row)=>sum-Math.min(0,row.delta),h.ip),
    'Репутация':h.reputation,
    'События_репутация':h.reputationLog.events.map(e=>e.level+' · '+e.text+(e.coward?' (трусость)':'')).join('\n'),
    'Жильё':homes[home][0],'Аренда':rent===null?'—':rent+' eb','Образ_жизни':lifestyles[life][0]
  }
  if(h.trauma.failed||h.fbc?.missed===2)notes.push('Персонаж погиб')
  if(d.penalty)notes.push('−'+d.penalty+' ко всем действиям')
  if(h.edge)notes.push(...edgeStatusLines(h,d))
  for(const [id,rank] of Object.entries(h.previousRoles))notes.push(join(roles[id][0],roles[id][1]+' '+rank))
  if(h.missions.active)notes.push('Миссия «'+h.missions.active.title+'»')
  skillValues(h,d,v,extra,notes)
  v['Заметки']=[...notes,h.notes].filter(Boolean).join('\n')
  if(h.injuries)extra.push('Критические травмы и зависимости · '+h.injuries)
  lifeValues(h,v,extra)
  const weaponNotes=[]
  const guns=pdfGear(h,d,v,extra,weaponNotes)
  if(h.bank)extra.push('Банковский счёт · '+h.bank+' eb')
  const pages=pdfPages(h,d,guns,v,options,extra)
  if(!pages.weapons)extra.push(...weaponNotes)
  extra.push(...dossierNotes(h))
  return {values:Object.fromEntries(Object.entries(v).filter(([,x])=>x!=null&&x!=='')),extra,pages}
}
