import {abilities,peoples,spells,traditionKeys,traditionSkills,heritageOf} from './pf2-play.js'
import {innateRules,bodySources} from './pf2-tables.js'

// A family patron does not change a cleric's deity or font. An astrological
// sign is keyed by its unique spell within the chosen background.
export const patrons=innateRules.h231
export const signsFor=h=>innateRules[h.background]?.[0]?.sign?innateRules[h.background]:[]
export const signFor=h=>signsFor(h).find(r=>r.spells[0]===h.starSign)
export const magiphageSkill=h=>traditionSkills[traditionKeys.indexOf(h.magiphage)]

const animalAttacks=['antler','beak','claw','fangs','fist','horn','jaws','tail','talon','tongue','wing']
const animalSenses=['lowLight','darkvision','echo','scent','tremor']
export const beastSenses='db/AKrxQ2JuDObM8coY'
const labels={
  antler:'Ветвистые рога',beak:'Клюв',claw:'Когти',fangs:'Клыки',fist:'Кулак',horn:'Рог',jaws:'Челюсти',tail:'Хвост',
  talon:'Птичьи когти',tongue:'Язык',wing:'Крыло',tusk:'Бивни',hoof:'Копыто',branch:'Ветка',pincer:'Клешня',
  solid:'Металл или керамика',other:'Другой вариант',both:'Язык и хвост',fox:'Лиса',tailless:'Бесхвостый гуманоид',
  lowLight:'Сумеречное зрение',darkvision:'Ночное зрение',echo:'Эхолокация 10 фт.',scent:'Обоняние 30 фт.',
  tremor:'Виброчувствительность 30 фт.',swim:'Плавание',climb:'Лазание',spit:'Ядовитый плевок нагаджи',
  quill:'Атака иглами',speech:'Общение с животными'
}
export const vowLore=h=>h.heritage==='h406'?['Феи']:['Ракшасы','Асуры']
export const senseChoices=animalSenses.map(v=>labels[v])
const attackOptions={
  feat5633:['claw','fangs','tail'],feat5731:['claw','jaws','tail'],feat4548:['claw','hoof','jaws','tail'],
  feat3090:['claw','pincer'],feat5305:animalAttacks,'db/qkxXfUDn5MSQoibU':['claw','hoof','horn','jaws'],
  'db/zi84Xt4dTsLeJ3uD':['claw','horn','jaws','tusk','tail'],'db/Cb44J1g1nO43DEBd':['claw','branch']
}
const kitsuneForms={h135:'tailless',h136:'fox',h137:'fox',h138:'tailless',h139:'tailless',h384:'tailless'}
const kitsuneForm=(h,study)=>kitsuneForms[h.heritage]||study.heritage_form
export const thlipit='db/LKHfdSmIg8ZNWDyc'
// Keep separate choices per grant. Only previously validated slots are visible.
export function bodyChoice(h,k,slot,picks,study,training,lines,vision=0){
  function choose(suffix,label,values,hint){
    const id=slot+'_'+suffix
    const list=[['','Выберите вариант'],...values.map(v=>[v,labels[v]])]
    const selected=h.study?.[id]
    const key=values.includes(selected)?selected:''
    training.push({id,slot,list,key,attribute:true,label,hint,body:true})
    if(key){
      study[id]=key
      lines.push([label+' · '+labels[key],abilities[k]?.[0]||heritageOf(h).name,k])
    }
  }
  if(slot==='heritage'){
    if(h.ancestry==='awakened-animal')choose('attack','Атака животного',animalAttacks,'Согласуйте атаку с ведущим по виду животного.')
    if(h.heritage==='h202')choose('attack','Атака скелета',['claw','horn','tail','wing'])
    if(h.heritage==='h383')choose('material','Материал тела',['solid','other'])
    if(h.ancestry==='kitsune'&&!kitsuneForms[h.heritage])choose('form','Второй облик кицунэ',['fox','tailless'])
    return
  }
  const used=suffix=>Object.entries({ancestryFeat1:h.ancestryFeat,...picks})
    .filter(([,id])=>id===k).map(([field])=>study[field+'_'+suffix])
  if(attackOptions[k]){
    const prior=used('attack')
    if(k==='feat5305')prior.push(study.heritage_attack)
    const title=k==='feat5633'?'Вооружение ирукси':k==='feat5305'?'Вторая атака животного':'Безоружная атака'
    choose('attack',title,attackOptions[k].filter(v=>!prior.includes(v)),k==='feat5731'?'Выбор делается при создании героя. По правилам его нельзя переучить.':'')
  }
  if(k===thlipit)choose('lash','Чем наносите удар плетью',['tail','tongue','both','other'],'Выберите части тела, с которыми получили посвящение.')
  if(k==='feat3105')choose('motion','Передвижение автомата',['climb','swim'])
  if(k==='feat7202'&&slot!=='ancestryFeat1')choose('motion','Передвижение нефилима',['climb','swim'])
  if(k===beastSenses||k==='feat5302'&&slot!=='ancestryFeat1'){
    const prior=used('sense')
    if(h.ancestryFeat==='feat5302')prior.push(animalSenses[senseChoices.indexOf(h.featChoice)])
    const pool=k===beastSenses?['lowLight','darkvision','scent']:animalSenses
    choose('sense','Чувство животного',pool.filter(v=>!prior.includes(v)&&(k!==beastSenses||v!=='darkvision'||vision>=1)),
      'Выберите чувство, свойственное животному.'+(k===beastSenses&&!vision?' Для ночного зрения сначала нужно сумеречное.':''))
  }
}
export function chosenSenses(h){
  const result=[]
  if(h.ancestryFeat==='feat5302')result.push(animalSenses[senseChoices.indexOf(h.featChoice)])
  if(h.ancestryFeat===beastSenses)result.push(h.study.ancestryFeat1_sense)
  for(const [slot,k] of Object.entries(h.picks))if(k===beastSenses||k==='feat5302')result.push(h.study[slot+'_sense'])
  return result
}
const innateAttacks={
  claw:['h313','h309','db/x5S4MNQ0aqUmgHcC','db/xuKHmsjBfSl5dTee'],
  jaws:['h137','h252','h337','db/Kq3k1Z6IWGVsLrmg'],tail:['h217'],spit:['h216'],quill:['h287'],speech:['h376','h479']
}
export function bodyRequirement(h,taken,picks,study,type,key){
  if(type==='form'){
    if(h.ancestry==='kitsune'&&(kitsuneForm(h,study)===key||taken.has('feat2625')))return ''
    return 'Нужен второй облик кицунэ · '+labels[key]
  }
  if(key==='solid')return h.heritage==='h383'&&study.heritage_material==='solid'?'':'Укажите материал тела куклы · металл или керамика'
  if(type==='body'){
    if(bodySources[key]?.some(id=>taken.has(id))||innateAttacks[key]?.includes(h.heritage))return ''
    if(key==='speech'&&(h.profession==='druid'||h.ancestry==='awakened-animal'))return ''
    if(key==='claw'&&(h.ancestry==='lizardfolk'||h.heritage==='h412'&&taken.has('feat6991')))return ''
    if(key==='jaws'&&['dragonet','kholo','ratfolk'].includes(h.ancestry))return ''
    if(key==='jaws'&&Object.entries(study).some(([field,val])=>field.endsWith('_witchAttack')&&val==='teeth'))return ''
    if(key==='fangs'&&(h.ancestry==='anadi'||h.ancestry==='nagaji'&&h.heritage!=='h217'))return ''
    if((h.ancestry==='awakened-animal'||h.heritage==='h202')&&study.heritage_attack===key)return ''
  }
  for(const [slot,k] of Object.entries({ancestryFeat1:h.ancestryFeat,...picks})){
    if(type==='iruxi'&&k!=='feat5633')continue
    if(attackOptions[k]?.includes(key)&&study[slot+'_attack']===key)return ''
    if(k===thlipit&&['tongue','tail'].includes(key)&&[key,'both'].includes(study[slot+'_lash']))return ''
  }
  if(type==='iruxi')return 'Природное вооружение ирукси · выберите «'+labels[key]+'»'
  if(key==='speech')return 'Нужно уметь общаться хотя бы с одним видом животных'
  return 'Нужна безоружная атака · '+labels[key]
}
export function normalizeLineage(h){
  if(h.heritage!=='h231'||!patrons.some(r=>r.patron===h.familyPatron))h.familyPatron=''
  if(!signFor(h))h.starSign=''
  if(h.ancestry!=='surki')h.magiphage=''
  else if(!traditionKeys.includes(h.magiphage)){
    const former=h.ancestryFeat==='feat5386'&&traditionKeys[traditionSkills.indexOf(h.folkSkill)]
    h.magiphage=former||'arcane'
  }
}

const evolutions={
  h309:[
    ['wedge','Копательный клин','Взаимодействием включайте или убирайте магический клин. Коготь наносит 1к6 и теряет признак «быстрое».'],
    ['spikes','Опорные шипы','При вынужденном перемещении от 10 футов можно пройти половину расстояния. Для лазания достаточно одной свободной руки.','db/kWrks0NxMQH39JHD']
  ],
  h310:[
    ['wings','Светящиеся крылья','Раз в день можно сотворить «Полёт» на себя.','db/A2JfEKe6BZcTG1S8'],
    ['song','Пронзительная песнь','Мембраны на плечах позволяют издавать пронзительный звук.','db/VPl4pifKcq7ecK87']
  ],
  h311:[
    ['shell','Укреплённый панцирь','Реакцией на критическое попадание с физическим уроном совершите чистую проверку СЛ 17. При успехе попадание становится обычным.'],
    ['harmonics','Гасящие гармоники','Создайте защитное поле против знакомой магии.','db/cczvLO5r7QuHaXwx']
  ],
  h312:[
    ['beam','Луч фонаря','Сконцентрируйте свет через магическую линзу.','db/ako5zZwC6o26cfCQ'],
    ['strobe','Мерцание фонаря','Дополнительные источники света мигают в такт фонарю.','db/aVGNaNgG6cYNRp5A']
  ]
}

export function lineageChoices(study,suffix){
  return Object.entries(study).filter(([id])=>id.endsWith('_'+suffix)).map(([,value])=>value)
}
export const secondarySurki=study=>lineageChoices(study,'adapt')[0]

// Both feats use one choice. Non-spell benefits belong to the same rows as
// the corresponding spells, including forms that gain no second spell.
const expert='Эксперт в атаках и СЛ природных заклинаний.'
const forms={
  anteater:['Муравьед',expert],
  'cat-sith':['Кот-сит','Если на вас направлен эффект неудачи, пройдите чистую проверку СЛ 13. При успехе эффект на вас не действует.'],
  'cursed-bluebird':['Проклятая синяя птица'],
  dryad:['Дриада','Листья — дистанционная безоружная атака, 1к6 рубящего урона. Группа дротиков, признаки «магический» и «безоружный». Дальность согласуйте с ведущим.'],
  faun:['Фавн'],
  gremlin:['Гремлин',expert],
  monarch:['Монарх','Раз в день на 10 минут отрастают крылья бабочки. Скорость полёта равна вашей Скорости.'],
  unicorn:['Единорог','Обучение Медицине или эксперт, если уже обучены. Бонус состояния +2 к спасброскам против ядов и очарования.']
}
export const feyForms=innateRules.feat1239.map(({fey,spells:[spell],note})=>{
  const [name,benefit]=forms[fey]
  const gifts=innateRules.feat4048.filter(r=>r.fey===fey)
  const rank=gifts[0]?.rank
  const effect=[rank&&rank+'-й ранг.',benefit||gifts[0]?.note].filter(Boolean).join(' ')
  return {id:fey,name,spell,note,effect,extra:gifts.flatMap(r=>r.spells)}
})
export function feyForm(study){
  const id=lineageChoices(study,'fey')[0]
  return feyForms.find(f=>f.id===id)
}

// A change in an earlier slot must not displace a later choice or refund its uses.
export function lineageConflict(study,id,value){
  if(!value||value===study[id])return false
  return lineageChoices(study,id.split('_').at(-1)).includes(value)
}

function availableEvolutions(h,study){
  const used=lineageChoices(study,'evolve')
  return [h.heritage,secondarySurki(study)].flatMap(ref=>(evolutions[ref]||[])
    .filter(([id])=>!used.includes(id)).map(([id,name,note,link])=>[id,name,note,link||ref,ref]))
}
export const canEvolve=(h,study)=>availableEvolutions(h,study).length>0

// Called in advancement order. Later feats and raw, unvalidated study fields
// must never supply an earlier enhancement or an extra evolution.
export function lineageFeat(h,k,slot,taken,study,training,lines){
  function choose(suffix,label,list){
    const id=slot+'_'+suffix
    const key=list.find(([v])=>v===h.study?.[id])?.[0]||''
    training.push({id,slot,list,key,label,lineage:true})
    if(key)study[id]=key
    return key
  }
  if(k==='feat1239'||k==='feat4048'){
    if(k==='feat1239')choose('fey','Облик феи',feyForms.map(f=>[f.id,f.name+' · '+spells[f.spell].name]))
    return feyForm(study)?.name||''
  }
  if(k==='feat5390'){
    const list=Object.entries(peoples.surki.heritages).filter(([ref])=>ref!==h.heritage).map(([ref,v])=>[ref,v.name])
    const key=choose('adapt','Вторая родословная',list)
    if(key){
      const v=peoples.surki.heritages[key]
      lines.push([v.name,v.brief,key])
      return v.name
    }
  }
  if(k==='feat5393'){
    const options=availableEvolutions(h,study)
    const key=choose('evolve','Эволюция',options.map(([id,name])=>[id,name]))
    if(key){
      const [,name,note,link,ref]=options.find(([id])=>id===key)
      training.at(-1).heritage=ref
      lines.push([name,note,link])
      return name
    }
  }
  if(k==='feat3103'||k==='feat3111'){
    const greater=k==='feat3111'
    function enhance(max,label){
      const used=lineageChoices(study,'augment')
      const list=[...taken].filter(ref=>{
        const f=abilities[ref]
        return f?.[2]==='Народ'&&f[3]?.includes('automaton')&&f[1]<=max&&!used.includes(ref)
      }).map(ref=>[ref,abilities[ref][0]])
      return choose(label,'Усилить черту до '+max+' ур.',list)
    }
    const first=enhance(greater?13:5,'augment')
    if(first==='feat3103'){
      const second=enhance(5,'extra_augment')
      return second?abilities[first][0]+' · '+abilities[second][0]:abilities[first][0]
    }
    if(first)return abilities[first][0]
  }
  return ''
}
