import {esc,info} from './views.js'
import {sign} from './rules.js'

// The target is not the summoner. Its modifier and defenses come from the table.
const defenses={normal:'Нет',resist:'Сопротивление',immune:'Иммунитет',weak:'Уязвимость'}
export function defenseFields14(type){
  return '<label class="field">Защита цели · '+esc(type)+'<select name="defense">'+
    Object.entries(defenses).map(([k,v])=>'<option value="'+k+'">'+v+'</option>').join('')+'</select></label>'
}

export function readDefense14(fields,type){
  const key=type?fields?.defense?.value:'normal'
  if(typeof key!=='string'||!Object.hasOwn(defenses,key))return
  return base=>{
    const damage=key==='immune'?0:key==='resist'?Math.floor(base/2):key==='weak'?base*2:base
    return {damage,html:type?info('Урон · '+type,damage+(key==='normal'?'':' · '+defenses[key])):''}
  }
}
const label=(stat,dc)=>(stat.startsWith('Проверка ')?stat:'Спасбросок '+stat)+' · Сл '+dc

export function saveFields14(stat,dc,damageType=''){
  return '<b>'+esc(label(stat,dc))+'</b>'+
    '<label class="field">Модификатор цели<input type="number" step="1" min="-99" max="99" name="modifier" value="0" required></label>'+
    '<label class="field">Бросок цели<select name="mode"><option value="normal">Обычный</option>'+
    '<option value="adv">С преимуществом</option><option value="dis">С помехой</option></select></label>'+
    (damageType?defenseFields14(damageType):'')
}

export function readSave14(fields,stat,dc,damageType='',half=true){
  const bonus=fields?.modifier?.valueAsNumber,mode=fields?.mode?.value
  const defense=readDefense14(fields,damageType)
  if(!Number.isInteger(bonus)||Math.abs(bonus)>99||!['normal','adv','dis'].includes(mode)||!defense)return null
  const group={label:label(stat,dc),count:mode==='normal'?1:2,sides:20,bonus}
  return {group,resolve(next,amount=0){
    const dice=Array.from({length:group.count},()=>next(20))
    if(dice.some(n=>!Number.isInteger(n)||n<1||n>20)||!Number.isSafeInteger(amount)||amount<0)return null
    const total=(mode==='dis'?Math.min(...dice):Math.max(...dice))+bonus,pass=total>=dc
    const base=pass?(half?Math.floor(amount/2):0):amount
    const {damage,html:result}=defense(base)
    const html=info(group.label,dice.join(' / ')+' '+sign(bonus)+' = '+total+' · '+(pass?'Успех':'Провал'))+result
    return {pass,total,damage,html}
  }}
}
