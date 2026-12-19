import {roles,calculateRed} from './red.js'
import {skills,legacyMartial,martialSkills,skillLabel} from './red-skills.js'
import {lifeGroups,homeLanguage} from './red-lifepath.js'
import {housingBill,homes,lifestyles,rentFor} from './red-housing.js'
import {injuries} from './red-trauma.js'
import {streetDrugs} from './red-street.js'
import {pdfGear,gearFieldTitle} from './red-pdf-gear.js'

// Имена полей оригинала значимы вплоть до опечаток и пробелов.
// Пары «уровень / основа» сверены по положению в строке, а не по формулам PDF.
const names={
  'Скрытие/обнаружение объекта':'Скрытие/обнар объекта','Сопротивление пыткам/наркотикам':'Сопр',
  'Выживание в дикой местности':'Выж в дикой местности','Знание района (твой дом)':'Твой дом',
  'Живопись/рисование/скульптура':'Живопись/рис./скульпт','Взяточничество':'Взятничество',
  'Луки и арбалеты':'Стрельба из лука','Игра на инструменте':'Игра на инструменте1',
  'Язык (уличный сленг)':'Язык3','Язык (культурные корни)':'Язык1','Наука':'Наука1',
  'Электроника/безопасность':'Электроника/безопасность'
}
const basis={
  'Сопр':'Сопр пыткам/наркотикам','Боевые искусства (х2)':' Боевые искусства',
  'Авиатехника':' Авиатехника','Драка':' Драка','Холодное оружие':' Холодное оружие',
  'Убеждение':' Убеждение','Уход за собой':' Уход за собой',
  'Игра на инструменте1':'Игра_3','Игра на инструменте2':'Игра_4',
  'Образование':'Боевые искусства (х2)','Обращение с животными':'Обращение с животными (ЛВК)',
  'Электроника/безопасность':'фото','Фотография/видео':'Электроника/без'
}
const extras={
  science:[['Наука12','Наука2']],music:[['Игра на инструменте 12','Игра на инструменте2']],
  language:[['Язык12','Язык2']],area:[['Знаток12','Знаток1'],['Знаток 11','Знаток2']]
}
const join=(...parts)=>parts.filter(Boolean).join(' · ')
function skillValues(h,d,v,extra,notes){
  function put(key,field){
    v[field]=d.levels[key]
    const total=field==='Выж в дикой местности'?'ОСН_'+field:'ОСН.'+(basis[field]||field)
    v[total]=d.bases[key]
  }
  for(const [key,,,cost] of skills){
    if(key===legacyMartial||martialSkills.includes(key))continue
    put(key,names[key]||key+(cost===2?' (х2)':''))
  }
  const styles=[legacyMartial,...martialSkills].filter(k=>d.levels[k]).sort((a,b)=>d.levels[b]-d.levels[a])
  put(styles[0]||legacyMartial,'Боевые искусства (х2)')
  if(styles.length)notes.push(styles[0])
  for(const key of styles.slice(1))extra.push(key+' · ур. '+d.levels[key]+' · основа '+d.bases[key])
  v['Язык11']=homeLanguage(h.life)||'Культурные корни'
  v['Наука11']=h.skillNames['Наука']
  v['Знаток13']=h.skillNames['Знание района (твой дом)']||'Твой дом'
  v['Игра на инструменте 11']=h.skillNames['Игра на инструменте']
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
// Вторая и третья строки противников пронумерованы по столбцам справа налево.
const enemies=[[9,10,11,12],[19,17,15,13],[20,18,16,14]]
export function fieldTitle(key){
  const n=Number(/^Текст(\d+)$/.exec(key)?.[1])
  if(!(n>=3))return key
  if(n<=5)return 'Друг '+(n-2)
  if(n<=8)return 'Трагичный роман '+(n-5)
  if(n>20)return gearFieldTitle(n)||key
  const row=enemies.findIndex(fields=>fields.includes(n))
  const column=['Кто','Причина','Ресурсы','Месть'][enemies[row].indexOf(n)]
  return 'Противник '+(row+1)+' · '+column
}
function lifeValues(h,v,extra){
  const story={},paths=[]
  for(const {role,rows} of lifeGroups(h.role,h.previousRoles)){
    const lines=[]
    for(const {key,label,options,visible} of rows){
      const answer=options[h.life[key]]
      if(!answer||!visible(h.life))continue
      if(role)lines.push(label+' — '+answer)
      else story[key]=answer
    }
    if(lines.length)paths.push(roles[role][0]+' · '+lines.join('. '))
  }
  Object.assign(v,{
    'Ролевое становление':[...paths,h.path].filter(Boolean).join('\n'),
    'Культурные корни':join(story.region,homeLanguage(h.life),h.roots),'Личность':story.personality,
    'Одежда и личный стиль':join(story.style,story.feature),'Причёска':story.hair,
    'Главная ценность':story.value,'Отношение к людям':story.attitude,
    'Самый ценный человек':story.person,'Самое ценное имущество':story.item,
    'Семейная предыстория':story.family,'Окружение в детстве':story.childhood,
    'Семейный кризис':story.crisis,'Жизненные цели':story.goal
  })
  for(let i=1;i<=3;i++){
    v['Текст'+(2+i)]=story['friend'+i]
    v['Текст'+(5+i)]=story['romance'+i]
    const key='enemy'+i,[who,why,resources,revenge]=enemies[i-1]
    const hurt=story[key+'Hurt']
    v['Текст'+who]=[story[key+'Who'],hurt&&(hurt==='Ты'?'Пострадал герой':'Пострадал враг')].filter(Boolean).join('\n')
    v['Текст'+why]=story[key+'Why']
    v['Текст'+resources]=story[key+'Resources']
    v['Текст'+revenge]=story[key+'Revenge']
  }
  if(h.story)extra.push('Становление · '+h.story)
}
export function pdfValues(h){
  const d=calculateRed(h),extra=[],notes=[]
  const [role,ability]=roles[h.role],{УДЧ,ЭМП,...stats}=d.effective
  const bill=housingBill(h,d),home=bill.paidHome||bill.home,life=bill.paidLife||bill.lifestyle
  const rent=rentFor(h,d,home)
  const v={
    'Прозвище':h.name,'Псевдонимы':h.name,'Роль':role,'Ролевой навык':ability,'Ролевой навык1':h.rank,
    'ПЗ':d.current,'ПЗ1':d.hp,'Человечность':d.humanity,'Человечность1':h.stats.ЭМП*10,
    'Ранение':d.threshold,'Спас':d.gear.body+(d.trauma.death?' − '+d.trauma.death:''),
    ...stats,'ЭМП1':ЭМП,'ЭМП2':h.stats.ЭМП,'УДЧ1':d.luck,'УДЧ2':УДЧ,
    'Критические травмы':Object.entries(h.trauma.wounds).map(([id,patched])=>injuries.get(id).name+(patched?' (помощь)':'')).join(', '),
    'Зависимости':h.street.addicted.map(id=>streetDrugs.find(row=>row.id===id)?.name||id).join(', '),
    'ОУ':h.ip,'ОУ1':h.advancement.reduce((sum,row)=>sum-Math.min(0,row.delta),h.ip),
    'Репутация':h.reputation,
    'События, влияющие на репутацию':h.reputationLog.events.map(e=>e.level+' · '+e.text+(e.coward?' (трусость)':'')).join('\n'),
    'Жильё':homes[home][0],'Аренда':rent===null?'—':rent+' eb','Образ жизни':lifestyles[life][0]
  }
  if(h.trauma.failed||h.fbc?.missed===2)notes.push('Персонаж погиб')
  if(d.penalty)notes.push('−'+d.penalty+' ко всем действиям')
  for(const [id,rank] of Object.entries(h.previousRoles))notes.push(join(roles[id][0],roles[id][1]+' '+rank))
  if(h.missions.active)notes.push('Миссия «'+h.missions.active.title+'»')
  skillValues(h,d,v,extra,notes)
  v['Заметки']=[...notes,h.notes].filter(Boolean).join('\n')
  if(h.injuries)extra.push('Критические травмы и зависимости · '+h.injuries)
  lifeValues(h,v,extra)
  pdfGear(h,d,v,extra)
  return {values:Object.fromEntries(Object.entries(v).filter(([,x])=>x!=null&&x!=='')),extra}
}
