import {luckMax} from './red-hq.js'

// Основная книга, стр. 129–130. Удачу объявляют до первого броска.
// Дополнительный к10 меняет только результат и не открывает новый выбор.
export function redCheck(base,penalty,face,roll,recovery=false){
  const extra=face===10?roll(10):face===1&&!recovery?-roll(10):0
  return {face,extra,total:base-penalty+face+extra}
}

export function spendLuck(h,points){
  if(!Number.isInteger(points)||points<1||points>luckMax(h)-h.spentLuck)return 0
  h.spentLuck+=points
  return points
}

export function checkFormula(base,penalty,{face,extra,luck}){
  return 'Основа '+base+' + к10 ('+face+')'+(extra?(extra>0?' + ':' − ')+Math.abs(extra):'')+
    (penalty?' − '+penalty+' (штраф)':'')+(luck?' + '+luck+' (УДЧ)':'')
}

// Все проверки персонажа завершаются одинаково. Для «Быстрой мойки»
// сравниваем два броска одной проверки и тратим УДЧ только один раз.
export function askRedCheck(askDice,{title,base,penalty,recovery=false,twice=false,allowLuck=true},done){
  const count=twice?2:1
  askDice(title,[{count,sides:10,bonus:base-penalty}],(next,manual,commitLuck)=>{
    const faces=Array.from({length:count},()=>next(10))
    const finish=roll=>{
      const results=faces.map(face=>redCheck(base,penalty,face,roll,recovery))
      const luck=allowLuck&&commitLuck?commitLuck():0
      for(const result of results){
        result.luck=luck
        result.total+=luck
      }
      done(results.reduce((a,b)=>a.total>=b.total?a:b),results)
    }
    const critical=faces.filter(face=>face===10||face===1&&!recovery)
    if(manual&&critical.length){
      const label=twice?'Дополнительные к10 по порядку бросков':critical[0]===1?'Критический провал':'Критический успех'
      return askDice(label,[{count:critical.length,sides:10}],finish)
    }
    finish(next)
  },allowLuck)
}
