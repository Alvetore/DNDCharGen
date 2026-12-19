import {healthFor} from './red-gear.js'
import {teammates,roleRank} from './red-role-tables.js'

// Сотрудники компании (стр. 153–157). Строка таблицы определяется одним к6.
const columns=['ИНТ','РЕФ','ЛВК','ТЕХ','КРУТ','ВОЛЯ','СКО','ТЕЛО','ЭМП']
export const jobs={
  guard:{name:'Телохранитель',specialty:'Драка и короткоствольное оружие +6. Подкожная броня ОС 11.',
    rows:[[3,7,7,4,7,6,4,8,4],[5,8,6,2,7,8,4,8,2],[4,8,5,3,7,8,6,6,3],
      [4,7,8,4,7,7,4,7,2],[3,8,5,2,8,7,4,6,7],[5,7,7,2,7,6,5,7,4]]},
  agent:{name:'Секретный агент',specialty:'Скрытность и короткоствольное оружие +6. Грейферная рука и выкидной пистолет.',
    rows:[[4,8,5,4,6,8,5,7,3],[3,8,6,2,8,6,6,6,5],[6,7,5,5,7,6,3,7,4],
      [5,6,5,3,6,8,7,6,4],[3,8,4,4,8,7,4,8,4],[5,8,3,7,7,8,3,6,3]]},
  driver:{name:'Водитель',specialty:'Вождение и короткоствольное оружие +6. Автомобиль с модулем сидений.',
    rows:[[5,8,6,4,6,5,6,5,5],[5,7,7,5,5,7,4,7,3],[6,8,8,4,7,4,5,6,2],
      [8,7,4,5,4,7,5,6,4],[7,8,3,5,7,6,4,6,4],[6,8,6,6,8,5,3,5,3]]},
  netrunner:{name:'Нетраннер',specialty:'Интерфейс 2. Электроника/безопасность и криптография +4. Кибердека на 7 слотов.',
    rows:[[6,7,8,7,5,4,5,5,3],[7,8,4,6,8,3,4,6,4],[5,6,8,8,6,6,4,4,3],
      [7,8,5,6,4,4,6,5,5],[5,8,8,5,5,3,6,4,6],[8,7,6,6,4,7,4,4,4]]},
  tech:{name:'Техник',specialty:'Основы техники, кибертехника и электроника/безопасность +6. Рука-мультитул.',
    rows:[[8,8,5,7,3,4,4,5,6],[8,7,6,8,3,5,5,4,4],[8,6,5,8,4,3,3,7,6],
      [8,8,5,7,4,4,4,5,5],[7,7,3,7,5,3,6,6,3],[7,8,5,8,6,3,3,5,5]]}
}

export function memberStats({job,line}){
  if(!line)return null
  const row=jobs[job].rows[line-1]
  const stats=Object.fromEntries(columns.map((key,i)=>[key,row[i]]))
  const hp=healthFor(stats.ТЕЛО,stats.ВОЛЯ)
  return {stats,hp,threshold:Math.ceil(hp/2)}
}

// Незанятые места хранятся как null. Понижение ранга не стирает сотрудников.
export function readTeam(raw=[]){
  const invalid=()=>{throw Error('Некорректная команда менеджера Cyberpunk RED.')}
  if(!Array.isArray(raw)||raw.length>teammates(10))invalid()
  return raw.map(member=>{
    if(member===null)return null
    if(typeof member!=='object'||Array.isArray(member))invalid()
    const {name,job,line,loyalty,damage}=member
    if(typeof name!=='string'||name.length>70||typeof job!=='string'||!Object.hasOwn(jobs,job)||
      !Number.isInteger(line)||line<0||line>6||loyalty!==null&&!Number.isSafeInteger(loyalty)||
      !Number.isInteger(damage)||damage<0||damage>(memberStats(member)?.hp??0))invalid()
    return {name,job,line,loyalty,damage}
  })
}

export function changeTeam(h,el,askDice,done){
  if(!roleRank(h,'exec'))return
  const [field,slot]=(el.dataset.redTeam||el.dataset.value).split(':')
  const index=Number(slot)
  if(!Number.isInteger(index)||index<0||index>=teammates(roleRank(h,'exec')))return
  if(field==='job'){
    if(!Object.hasOwn(jobs,el.value))return
    while(h.team.length<=index)h.team.push(null)
    h.team[index]??={name:'',line:0,loyalty:null,damage:0}
  }
  const member=h.team[index]
  if(!member)return
  function setProfile(key,value){
    member[key]=value
    if(member.line)member.damage=Math.min(member.damage,memberStats(member).hp)
  }
  if(field==='job')setProfile('job',el.value)
  else if(field==='name')member.name=el.value.slice(0,70)
  else if(field==='line'&&/^[1-6]$/.test(el.value))setProfile('line',Number(el.value))
  else if(field==='damage'||field==='loyalty'){
    const value=Number(el.value)
    if(el.validity?.badInput||!Number.isSafeInteger(value)||field==='damage'&&(value<0||value>(memberStats(member)?.hp??0)))return done('Проверьте значение.')
    member[field]=field==='loyalty'&&el.value===''?null:value
  }else{
    const titles={roll:'Характеристики',start:'Стартовая лояльность',check:'Проверка лояльности'}
    if(!Object.hasOwn(titles,field)||field==='check'&&member.loyalty===null)return
    return askDice(jobs[member.job].name+' · '+titles[field],[{count:1,sides:6,bonus:field==='start'?1:0}],roll=>{
      const face=roll(6)
      if(field==='check')return done('Бросок рефери '+face+' · лояльность '+member.loyalty)
      if(field==='start')member.loyalty=face+1
      else setProfile('line',face)
      done(field==='start'?'Лояльность '+face+' + 1 = '+member.loyalty:'ХАР · строка '+face)
    })
  }
  done('')
}
