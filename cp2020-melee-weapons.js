import {damageRoll} from './dnd-dice.js'

// С. 62, 64 и Chromebook № 1, с. 55. У M-33 собственное правило защиты.
const mono=new Set(['w-monoknife','w-monokatana','cb-mono-two','cb-mono-two-large'])
const blades=new Set(['w-knife','w-folding-knife','w-sword','w-axe','w-naginata','w-chainsaw'])

// С. 77–79, 99, 112 и Chromebook № 1, с. 32–38. В карточках имплантов
// формулы записаны текстом. Конкретная конечность и её усилители не связаны.
const spike={kind:'special',hint:'Бронебойный шип. Защиту и прошедший урон определите с Рефери.'}
const flail={accuracy:-2,hint:'Штраф −2 к РЕФ этой руки уже учтён в атаке.'}
const limb='Миомар удваивает число костей, гидравлика утраивает. Выбранный усилитель уже учтён в броске (с. 99).'
const cyber=new Map([
  ['c-scratchers',[{dice:'1D6',divisor:2}]],
  ['c-vampires',[
    {label:'укус',dice:'1D6',divisor:3},
    {label:'полный комплект зубов',dice:'1D6',divisor:2}
  ]],
  ['c-rippers',[{dice:'1D6+3',kind:'blade'}]],
  ['c-wolvers',[{dice:'3D6',kind:'blade'}]],
  ['c-big-knucks',[{dice:'1D6+2'}]],
  ['c-slice-dice',[{dice:'2D6',kind:'mono'}]],
  ['c-cyberarm',[
    {label:'удар',dice:'1D6',skill:'brawling',hint:limb},
    {label:'сдавливание',dice:'2D6',skill:'brawling',hint:limb}
  ]],
  ['c-cyberleg',[{label:'удар',dice:'2D6',skill:'brawling',hint:limb}]],
  ['c-ripper-hand',[{dice:'1D6+3',kind:'blade'}]],
  ['c-hammer-hand',[{dice:'1D10'}]],
  ['c-buzz-hand',[{dice:'2D6+2',kind:'special',hint:'Износ мягкой брони учтите вручную.'}]],
  ['c-spike-hand',[{...spike,dice:'1D6+3'}]],
  ['c-talon-foot',[{dice:'1D6',kind:'blade'}]],
  ['c-heel-spike',[{...spike,dice:'2D6'}]],
  ['cb-digits-shears',[{dice:'1D6',divisor:3,kind:'blade'}]],
  ['cb-whip',[
    {label:'подсечка',dice:'1D6',divisor:2},
    {label:'удушение за раунд',dice:'1D6'}
  ]],
  ['cb-flail',[
    {...flail,label:'кистень',dice:'2D6+1'},
    {...flail,label:'удар кулаком',dice:'1D10−2',skill:'brawling'}
  ]],
  ['cb-cutter',[{dice:'1D6+2'}]],
  ['cb-tazer-grip',[{kind:'special',hint:'Эффект оглушения определите с Рефери.'}]]
])

function profile(item,{label,skill=item.skill??'melee',accuracy=item.accuracy??0,dice=item.damage,divisor=1,kind='normal',hint}){
  const name=label?item.name+' · '+label:item.name
  const damage=dice?damageRoll(dice)??null:null
  const note=[item.note,hint].filter(Boolean).join(' ')
  return {name,skill,accuracy,damage,divisor,kind,note}
}

export function meleeWeapons(item){
  if(item?.kind==='cyber')return (cyber.get(item.id)??[]).map(attack=>profile(item,attack))
  if(item?.kind!=='weapon'||!['melee','fencing'].includes(item.skill)||!Number.isInteger(item.accuracy))return []
  if(item.id==='w-battleglove')return [
    profile(item,{label:'удар',dice:'2D6'}),
    profile(item,{label:'сжатие',dice:'3D6'})
  ]
  if(item.id==='w-folding-knife')return [profile(item,{dice:'1D6',divisor:2,kind:'blade'})]
  if(item.id==='cb-m33')return [profile(item,{kind:'special',hint:'Защиту рассчитайте вручную.'})]
  const kind=mono.has(item.id)?'mono':blades.has(item.id)?'blade':'normal'
  return [profile(item,{kind})]
}
