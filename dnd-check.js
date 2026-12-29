import {abilities,calculate,codes,languageChoices,languageName,passiveSkills,points,proficiencyOptions,readHero,short,sign,skillLabel,skills,trainingKeys} from './rules.js'

export const adjustmentLabels={hp:'Хиты',ac:'КЗ',speed:'Скорость',dark:'Тёмное зрение',initiative:'Инициатива',pb:'Бонус владения',
  training:'Доспехи и оружие',spellStat:'Характеристика магии',scores:'Характеристики',saving:'Бонусы спасбросков',skills:'Бонусы навыков',passive:'Пассивные проверки',slots:'Ячейки',spellAttack:'Атака заклинанием',spellDC:'Сл заклинаний',
  trained:'Навыки',expert:'Экспертность',known:'Языки',toolList:'Инструменты',saves:'Спасброски',mastery:'Оружейное мастерство'}
const trainingNames={light_armor:'Лёгкие доспехи',medium_armor:'Средние доспехи',heavy_armor:'Тяжёлые доспехи',shield:'Щиты',simple:'Простое оружие',martial:'Воинское оружие'}
export function adjustmentValue(key,value){
  if(!Array.isArray(value))return key==='spellStat'?abilities[codes.indexOf(value)]:sign(value)
  return value.map((x,i)=>{
    if(key==='saves')return abilities[x]
    if(key==='training')return trainingNames[x]
    if(key==='trained'||key==='expert')return skillLabel(x)
    if(typeof x!=='number')return x
    return x?skillLabel(({skills,passive:passiveSkills,scores:short,saving:short})[key]?.[i]||i+1+' ур.')+' '+sign(x):''
  }).filter(Boolean).join(', ')||'—'
}

const start='newbie/character-creation',levelUp='mechanics/character-advancement-and-multiclassing'
const languageRule='mechanics/languages',gearRule='inventory/weapons-and-armor'
export const missing=d=>d.magic.groups.reduce((n,g)=>n+Math.max(0,g.target-g.selected.length),0)
export const gearNotes=d=>[
  d.slow&&'Не хватает Силы для доспеха. Скорость снижена на 10 футов.',
  d.shield&&!d.training.shield&&'Нет тренированности со Щитами. Щит не даёт +2 к КЗ.',
  d.noisy&&!d.untrained&&'Доспех даёт Помеху проверкам Скрытности.',
  d.untrained&&'Нет тренированности с этим доспехом. Нельзя творить заклинания. Тесты к20 с Силой или Ловкостью совершаются с Помехой.'
].filter(Boolean)

// Keep inexpensive sheet notices separate from the comparison with an unmodified build.
export function readiness(h,d){
  const rows=d.warnings.map(text=>({text,step:text.includes('«Класс»')?1:3,rule:levelUp}))
  if(!h.name.trim())rows.push({text:'Укажите имя в разделе «Личность».',step:7,rule:start})
  const count=missing(d)
  if(count)rows.push({text:'Не выбрано заклинаний — '+count+'.',step:5,rule:'mechanics/spellcasting'})
  if(d.replicas){
    const {slots,known,warning}=d.replicas,rule='class/artificer#feature.replicate-magic-item'
    if(known.length<slots.length)rows.push({text:'Не выбрано схем Артефактора — '+(slots.length-known.length)+'.',step:1,rule})
    if(warning)rows.push({text:warning,step:1,rule})
  }
  if(d.gold<0)rows.push({text:'Покупки превышают доступное золото.',step:6,rule:start})
  if(h.mode==='buy'&&points(h.scores)<27)rows.push({text:'Остались очки характеристик — '+(27-points(h.scores))+'.',step:3,rule:start})
  for(const text of gearNotes(d))rows.push({text,step:6,rule:gearRule})
  return rows
}

export function inspectHero(h,d){
  const rows=readiness(h,d)
  const p=d.prof,adj=h.adjustments
  const classRule=d.c.path||'class/'+d.c.id
  function note(id,text,rule=classRule){
    rows.push({id,text,step:4,rule,allowed:h.rulePermissions.includes(id)})
  }
  // An imported list is unordered. Allocate standard languages before flexible choices.
  for(const [name,source] of p.fixedLanguages)if(!p.known.some(s=>languageName(s)===name)){
    const rule=name==='Воровской жаргон'?'class/rogue#feature.thieves-cant':name==='Друидический'&&d.counts.druid?'class/druid':languageRule
    note('missing:'+name,'В списке языков отсутствует «'+name+'». Источник — '+source+'.',rule)
  }
  const {common,extra}=languageChoices(p.known,p.fixedLanguages)
  if(common.length<2)note('standard:'+common.length,'При создании нужны два обычных языка помимо Общего. Выбрано — '+common.length+'.',languageRule)
  const slots=p.languageSources.length-2
  if(extra.length<slots)note('languages:'+slots+':'+extra.length,'Не хватает дополнительных языков — '+(slots-extra.length)+'. Источники — '+p.languageSources.slice(2).join(', ')+'.',languageRule)
  for(const name of extra.slice(slots))note('extra:'+name,'Для языка «'+name+'» нет свободного выбора. Уточните источник владения.',languageRule)
  for(const name of extra.slice(0,slots))if(!proficiencyOptions.known.includes(name))
    note('language:'+name,'Язык «'+name+'» не найден в таблицах языков. Уточните его у мастера.',languageRule)
  if(p.duplicateTool&&h.swapTools&&!adj.toolList){
    note('replacement:'+d.b.tool+':'+h.choices.swap0,'Домашнее правило · «'+h.choices.swap0+'» вместо повторного владения «'+d.b.tool+'». Согласуйте с мастером или отключите замену во владениях.',start)
  }
  if(!Object.keys(adj).length)return rows

  // calculate() fills missing choices, so always rebuild on a separate validated copy.
  const base=calculate(readHero({...h,adjustments:{}}))
  const expected=base.prof
  for(const key of Object.keys(trainingKeys))if(!!d.training[key]!==!!base.training[key]){
    note('training:'+key+':'+!!d.training[key],trainingNames[key]+(d.training[key]?
      ' — в листе есть тренированность, но выбранные класс и черты её не дают.':' — в листе отсутствует положенная тренированность.'))
  }
  for(const i of abilities.keys())if(d.saveProfs.includes(i)!==base.saveProfs.includes(i))
    note('save:'+i+':'+d.saveProfs.includes(i),'Спасбросок · '+abilities[i]+(d.saveProfs.includes(i)?' — проверьте источник владения.':' — в листе нет положенного владения.'))
  for(const key of ['trained','expert','toolList','mastery']){
    const target=expected[key].length,actual=p[key].length
    if(actual!==target)note('count:'+key+':'+actual+':'+target,adjustmentLabels[key]+' · в листе '+actual+', по расчёту Кузницы '+target+'.')
  }
  for(const name of new Set(expected.fixed))if(!p.trained.includes(name))
    note('skill:'+name,'Нет обязательного владения навыком «'+skillLabel(name)+'».',start)
  if(adj.trained&&d.c.skills.length){
    const required=expected.groups.filter(g=>/^class\d+$/.test(g.key)).length
    const valid=p.trained.filter(s=>d.c.skills.includes(s)&&!d.b.skills.includes(s)).length
    if(valid<required)note('skills:'+d.c.id+':'+valid+':'+required,'Для класса «'+d.c.name+'» нужно выбрать навыков из списка класса — '+required+'. Помимо навыков предыстории найдено '+valid+'.')
  }
  for(const name of expected.fixedTools)if(!p.toolList.includes(name))
    note('tool:'+name,'В списке нет обязательного владения «'+name+'».',start)
  for(const name of p.expert)if(!p.trained.includes(name))
    note('expert:'+name,'Экспертность требует владения навыком «'+skillLabel(name)+'».','glossary/expertise')
  const weapons=expected.groups.find(g=>g.key==='mastery0')?.options||[]
  for(const name of p.mastery)if(!weapons.includes(name))
    note('weapon:'+name,'Мастерство «'+name+'» недоступно при выбранных владениях.',gearRule)
  for(const [key,value] of Object.entries(adj)){
    if(['trained','expert','known','toolList','saves','mastery','training'].includes(key))continue
    if(Array.isArray(value)&&!value.some(Boolean))continue
    note('adjustment:'+key+':'+JSON.stringify(value),adjustmentLabels[key]+' · поправка LongStoryShort '+adjustmentValue(key,value)+'. Проверьте её источник.',start)
  }
  return rows
}
