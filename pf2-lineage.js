import {abilities,peoples,traditionKeys,traditionSkills} from './pf2-play.js'
import {innateRules} from './pf2-tables.js'

// A family patron does not change a cleric's deity or font. An astrological
// sign is keyed by its unique spell within the chosen background.
export const patrons=innateRules.h231
export const signsFor=h=>innateRules[h.background]?.[0]?.sign?innateRules[h.background]:[]
export const signFor=h=>signsFor(h).find(r=>r.spells[0]===h.starSign)
export const magiphageSkill=h=>traditionSkills[traditionKeys.indexOf(h.magiphage)]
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
