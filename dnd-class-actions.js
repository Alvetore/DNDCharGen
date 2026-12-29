import {spells} from './catalog.js'
import {wowSpells} from './dnd-career.js'
import {tempGrant} from './dnd-feats.js'

// A second class prefixes its counters, so look them up by action.
export function grantClassActions(h,c,l,sub,mods,grant){
  if(c.id==='cleric'&&l>=10){
    const r=grant(l===20?'Великое божественное вмешательство':'Божественное вмешательство',1,'long','intervention','intervention')
    r.wait=h.spent[r.key]||0
    if(r.wait>1)r.hint='До восстановления · долгих отдыхов '+r.wait
  }
  switch(sub?.name){
    case 'Путь фанатика':
      grant('Воин богов · к12',4+[6,12,17].filter(n=>l>=n).length,'long','zealotHeal','zealotHeal')
      break
    case 'Коллегия духов':
      if(l>=6)grant('Проявление духов · укрытие наполовину',1,'short','spiritCover').hint='При сотворении Духовных стражей · для вас и союзников в Эманации.'
      break
    case 'Прорицатель':
      grant('Знамение',l>=14?3:2,'long','portent','portent')
      break
    case 'Воплотитель':
      grant('Перегрузка · без вреда',1,'long','overchannel','overchannel').hint='При сотворении наносящего урон заклинания Волшебника за ячейку 1–5-го уровня.'
      break
    case 'Космический покровитель':
      grant('Орбита · кометы',Math.max(1,mods[5]),'one','orbit','orbit').hint='Потратьте комету на дополнительный луч Мистического заряда, Затмение (Реакция) или телепортацию на 30 фт. (Бонусное действие).'
      break
    case 'Чародейство дикой магии':
      grant('Волны хаоса',1,'long','tides','tides').hint='Выберите Преимущество перед тестом к20. Заклинание Чародея за ячейку возвращает применение и вызывает Всплеск.'
      break
    case 'Теневое чародейство':
      grant('Сила могилы',1,'long','grave','grave').hint='Выберите защиту рядом с хитами. Применение тратится только при успехе спасброска Харизмы.'
      break
  }
}

export function portents(h,r){
  if(r?.action!=='portent')return []
  const faces=Array.from({length:r.max},(_,i)=>h.choices['portent'+i])
  return faces.every(n=>Number.isInteger(n)&&n>=1&&n<=20)?faces:[]
}
export function recordPortents(h,r,faces){
  if(r?.action!=='portent'||portents(h,r).length||!Array.isArray(faces)||faces.length!==r.max||
     !Array.from(faces).every(n=>Number.isInteger(n)&&n>=1&&n<=20))return false
  faces.forEach((face,i)=>h.choices['portent'+i]=face)
  return true
}
export function usePortent(h,d,i){
  const r=d.resources.find(p=>p.action==='portent')
  const faces=portents(h,r)
  if(!Number.isInteger(i)||i<0||!faces[i]||i>=r.left||r.max-r.left!==(h.spent[r.key]||0))return
  // Put the used face at the end of the available range so Undo restores it.
  const [face]=faces.splice(i,1)
  faces.splice(r.left-1,0,face)
  faces.forEach((value,k)=>h.choices['portent'+k]=value)
  h.spent[r.key]=r.max-r.left+1
  return face
}
export function tidesRoll(h,d,test){
  const r=d.resources.find(p=>p.action==='tides')
  if(!r?.left||h.spent[r.key])return
  if(!test.tides)return {stats:d}
  return {stats:{...d,tides:true},spend:next=>{
    if(next.portent24||next.dream24||next.clockwork24||h.spent[r.key])return false
    h.spent[r.key]=1
    return true
  }}
}
export function interventionSpells(h,d){
  if(!(d.counts.cleric>=10))return []
  const c=d.jobs.find(j=>j.id==='cleric').c
  const allowed=s=>s.level<=5&&!s.info.startsWith('Реакция')
  const list=spells.filter(s=>allowed(s)&&s.classes.includes('Жрец')||d.counts.cleric===20&&s.en==='Wish')
  if(h.wow||c.path)list.push(...wowSpells.filter(s=>allowed(s)&&s.classes.includes('Жрец')))
  return list.sort((a,b)=>a.level-b.level||a.name.localeCompare(b.name,'ru'))
}
export function classSurvival(h,d,key,damage){
  if(d.classic||h.damage>=d.hp||h.conditions.includes('unconscious'))return
  if(damage!=null){
    const remaining=d.hp-h.damage+h.temp-damage
    if(remaining>0||remaining<=-d.hp)return
  }
  if(key==='rage'&&d.effects.rage&&d.counts.barbarian>=11)
    return {key,name:'Непреклонная ярость',stat:2,dc:10+5*(h.spent.rageSave||0),hp:2*d.counts.barbarian}
  if(key==='grave'){
    const r=d.resources.find(p=>p.action==='grave')
    if(r?.left&&!h.spent[r.key])return {key,name:'Сила могилы',stat:5,dc:5+(damage||0),hp:Math.max(0,d.counts.sorcerer+d.mods[5]),resource:r.key}
  }
}
export function celestialTemp(h,d){
  if(d.counts.warlock>=10&&d.jobs.some(j=>j.sub?.name==='Небожитель')){
    const amount=tempGrant(d,d.counts.warlock+d.mods[5])
    if(amount>h.temp){
      h.temp=amount
      delete h.choices.heroismTemp
      delete h.choices.armorField
    }
    return amount
  }
}
