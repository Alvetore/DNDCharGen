// PHB 2014 pp. 102, 111, 170. Only the spell's range changes, never a
// distance in its area, reaction trigger, movement or subsequent attacks.
function twice(range){
  const m=range.match(/^(\d+) (фт\.|миля|миль)$/)
  if(!m)return
  if(m[2]==='фт.')return +m[1]>=5?2*m[1]+' фт.':undefined
  return m[1]==='1'?'2 мили':2*m[1]+' миль'
}

export function spellRange14(d,row,distant=false){
  const s=row.spell
  const self=row.selfOnly||row.shapeOnly
  const spear=s.id==='eldritch-blast'&&d.choices.some(c=>c.key.startsWith('invocation')&&c.value==='Мистическое копьё')
  const sniper=s.attack&&d.feats.some(f=>f.id==='spell-sniper')
  const ranged=sniper&&s.checks.includes('Дальнобойная атака заклинанием')
  // These two spells allow an attack, but do not require one when cast.
  const optional=s.id==='spiritual-weapon'||s.id==='bigbys-hand'
  const base=self?'На себя':spear?'300 фт.':s.range
  const far=distant&&(base==='Касание'?'30 фт.':twice(base))
  const doubled=sniper&&!optional&&twice(far||base)
  // Plane Shift has two modes. Only banishing an unwilling creature
  // requires the attack. Willing travellers still have to link hands.
  const range=doubled&&s.id==='plane-shift'?doubled+' при изгнании':doubled||far||base
  const hints=[]
  if(spear)hints.push('«Мистическое копьё» задаёт дистанцию 300 фт. до удвоений.')
  if(doubled)hints.push('«Меткие заклинания» удваивают дистанцию.')
  if(optional&&sniper)hints.push('При наложении атака необязательна, поэтому «Меткие заклинания» не увеличивают дистанцию.')
  if(ranged)hints.push('Дальнобойная атака заклинанием игнорирует укрытие наполовину и на три четверти. Полное укрытие сохраняется.')
  if(sniper&&!far&&base==='Касание')hints.push('«Меткие заклинания» сами по себе не увеличивают дистанцию касания.')
  if(far&&s.id==='plane-shift')hints.push('Для совместного перехода согласные существа по-прежнему берутся за руки.')
  const components=row.noComponents?'Без компонентов':row.noMaterial?s.components.replace(/, М.*$/,''):s.components
  const info=s.info.replace(s.range,range).replace(' · '+s.components+' · ',' · '+components+' · ')
  return {
    range,distant:!!far,hint:hints.join(' '),
    info:row.noConcentration?info.replace('До 1 ч · Концентрация','1 ч'):info,summary:range===s.range?'':' · '+range
  }
}
