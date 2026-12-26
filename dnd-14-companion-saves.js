import {button,info} from './views.js'
import {abilities,short,sign} from './rules.js'
import {companion14} from './dnd-14-shape.js'

// INT, WIS, CHA from the same SRD 5.1 stat blocks as dnd-14-shape-data.js
// (CC BY 4.0, see SOURCES.md). Wild Shape retains the druid's mental scores.
const mental={
  baboon:[4,12,6],badger:[2,12,5],bat:[2,12,4],'blood-hawk':[3,14,5],
  boar:[2,9,5],cat:[3,12,7],crab:[1,8,2],deer:[2,14,5],eagle:[2,14,7],
  'flying-snake':[2,12,5],frog:[1,8,3],'giant-badger':[2,12,5],
  'giant-centipede':[1,7,3],'giant-crab':[1,9,3],'giant-fire-beetle':[1,7,3],
  'giant-frog':[2,10,3],'giant-poisonous-snake':[2,10,3],'giant-rat':[2,10,4],
  'giant-weasel':[4,12,5],'giant-wolf-spider':[3,12,4],goat:[2,10,5],
  hawk:[2,14,6],hyena:[2,12,5],jackal:[3,12,6],lizard:[1,8,3],
  mastiff:[3,12,7],mule:[2,10,5],octopus:[3,10,4],owl:[2,12,7],
  panther:[3,14,7],'poisonous-snake':[1,10,3],pony:[2,11,7],quipper:[1,7,2],
  rat:[2,10,4],raven:[2,12,6],scorpion:[1,8,2],'sea-horse':[1,10,2],
  spider:[1,10,2],stirge:[2,8,6],vulture:[2,12,4],weasel:[2,12,3],wolf:[3,12,6]
}

// PHB 2014 p. 93. Only listed save bonuses get the ranger's PB. None of the
// 42 eligible SRD beasts has a proficient save, even when it has trained skills.
export function companionSaves14(c,pb){
  return [...c.scores,...mental[c.id]].map((score,i)=>
    c.saves?.[i]==null?Math.floor((score-10)/2):c.saves[i]+pb)
}

const has=(c,id)=>c.shared.some(e=>e.id===id)
const sureFooted=c=>c.id==='goat'||c.id==='mule'
const field=(key,label)=>'<label class="attune row"><input type="checkbox" name="'+key+'">'+label+'</label>'
const control=(key,label)=>button('divine14',label,'','small','pet:'+key)

export function companionSaveControls14(d,paper){
  if(!paper)return control('saves','Спасброски зверя')
  const saves=companionSaves14(d.companion,d.pb)
  return info('Спасброски зверя',saves.map((bonus,i)=>short[i]+' '+sign(bonus)).join(' · '))
}

function menu(c,saves){
  const options=saves.map((bonus,i)=>'<option value="'+i+'">'+abilities[i]+' '+sign(bonus)+'</option>').join('')
  return `<form class="stack featMenu14">
    <label class="field">Спасбросок<select name="stat">${options}</select></label>
    <label class="field">Сл, если известна<input name="dc" type="number" step="1" min="0" max="99" inputmode="numeric"></label>
    ${has(c,'bless')?'<small>Благословение добавляет 1к4 к броску.</small>':''}
    ${has(c,'haste')?'<small>Ускорение даёт преимущество на спасброски Ловкости.</small>':''}
    ${has(c,'protection-from-poison')?field('poison','Спасбросок от отравления · Защита от яда'):''}
    ${sureFooted(c)?field('prone','Зверя сбивают с ног · преимущество на Силу и Ловкость'):''}
    ${field('dodge','Действует Уклонение · преимущество на Ловкость')}
    <div class="row wrapRow">${field('adv','Преимущество')}${field('dis','Помеха')}</div>
    <div role="alert"></div>${control('save','Бросить спасбросок')}</form>`
}

export function companionSaveAction14(h,d,key,target,tools,ask){
  const c=companion14(h,d)
  if(!c?.hp||c.id!==d.companion?.id)return
  const saves=companionSaves14(c,d.pb)
  if(key==='saves')return tools.show(c.name+' · Спасброски',menu(c,saves))
  const form=target?.form,fields=form?.elements
  if(key!=='save'||!/^[0-5]$/.test(fields?.stat?.value))return
  const i=Number(fields.stat.value),bonus=saves[i]
  const input=fields.dc,dc=input?.value===''?null:input?.valueAsNumber
  if(input?.validity?.badInput||dc!==null&&(!Number.isInteger(dc)||dc<0||dc>99)){
    const alert=form.querySelector?.('[role=alert]')
    if(alert)alert.textContent='Укажите целую Сл от 0 до 99 или оставьте поле пустым.'
    return
  }
  const reasons=[]
  if(i===1&&has(c,'haste'))reasons.push('Ускорение')
  if(i===1&&fields.dodge?.checked)reasons.push('Уклонение')
  if(i<=1&&sureFooted(c)&&fields.prone?.checked)reasons.push('Устойчивость')
  if(has(c,'protection-from-poison')&&fields.poison?.checked)reasons.push('Защита от яда')
  const adv=!!(reasons.length||fields.adv?.checked),dis=!!fields.dis?.checked
  const mode=adv===dis?(adv?'Преимущество и помеха погашены':'Обычный бросок'):adv?'Преимущество':'Помеха'
  const groups=[{count:adv===dis?1:2,sides:20,bonus,label:mode}]
  if(has(c,'bless'))groups.push({count:1,sides:4,label:'Благословение'})
  const title=c.name+' · Спасбросок · '+abilities[i]
  return ask(h,d,target,tools,title,groups,([dice,blessing])=>{
    const face=dis?Math.min(...dice):Math.max(...dice)
    const bless=blessing?.[0]||0,total=face+bonus+bless
    const result=dc===null?'Сравните со Сл':total>=dc?'Успех':'Провал'
    return info(abilities[i]+(dc===null?'':' против Сл '+dc),total)+
      '<small>'+[mode,...reasons].join(' · ')+'</small><small>к20 · '+dice.join(' / ')+' '+sign(bonus)+
      (bless?' · Благословение +'+bless:'')+'</small><b>'+result+'</b>'+control('saves','Ещё спасбросок')
  },false)
}
