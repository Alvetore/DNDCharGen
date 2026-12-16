export function damageRoll(text){
  const parts=text.match(/^\s*(\d{1,2})[кd](\d{1,3})(?:\s*([+−-])\s*(\d{1,3}))?(?:\s*\([^()]*\))?\s*$/i)
  if(!parts||+parts[1]<1||+parts[1]>50||+parts[2]<2||+parts[2]>100)return
  return {count:+parts[1],sides:+parts[2],bonus:parts[4]?(parts[3]==='+'?1:-1)*Number(parts[4]):0}
}

// Manual input supplies the same individual dice as the application's roller.
// Do not use a total here: advantage, discarded dice and doubles need the faces.
export function readFaces(input,{count,sides}){
  const values=input.trim().split(/[\s,;+]+/)
  if(values.length!==count||values.some(v=>!/^\d{1,3}$/.test(v)||+v<1||+v>sides))return
  return values.map(Number)
}
export function faceRoller(groups,faces){
  const dice=groups.flatMap((g,i)=>faces[i].map(value=>({sides:g.sides,value})))
  let index=0
  return sides=>{
    const die=dice[index++]
    if(die?.sides!==sides)throw Error('Состав броска изменился')
    return die.value
  }
}
export function formula({sides,count,bonus=0}){
  return (count?count+'к'+sides:'')+(count&&bonus>0?'+':'')+(bonus||!count?bonus:'')
}
