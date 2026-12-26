import {duration14,timeLeft14} from './dnd-14-effects.js'
import {spellById14} from './dnd-14-magic.js'

// PHB 2014, chapter 11. Use the actual casting level. Distant Spell
// changes the range of the cast, never the area or the messenger's speed.
export function utility14(spell,level,meta='',warCaster=false){
  const s=spellById14.get(spell?.id)
  if(!s||s.level!==spell.level||!Number.isInteger(level)||level<s.level||level>9)return []
  const higher=level-s.level
  const duration=()=>timeLeft14(duration14(s,level,meta==='extended'))
  switch(s.id){
    case 'create-or-destroy-water':
      return [['Вода в открытом сосуде','до '+10*level+' галлонов'],
        ['Вместо этого · дождь или рассеивание тумана','куб со стороной '+(30+5*higher)+' фт.']]
    case 'fog-cloud':
      return [['Радиус тумана',20*level+' фт.'],['Диаметр',40*level+' фт.']]
    case 'animal-messenger':{
      const days=1+2*higher
      return [['Срок доставки',24*days+' ч'],['Путь летающего зверя','около '+50*days+' миль'],
        ['Путь другого зверя','около '+25*days+' миль']]
    }
    case 'magic-circle':
      return [['Длительность круга',duration()]]
    case 'major-image':
      return [['Срок существования образа',level>=6?'до рассеивания, без концентрации':'до '+duration()+' с концентрацией']]
    case 'fly':
      return [['Максимум согласных целей',warCaster?1:!higher&&meta==='twinned'?2:1+higher]]
    case 'mordenkainens-private-sanctum':
      return [['Сторона защищённого куба','от 5 до '+100*(1+higher)+' фт.']]
    case 'modify-memory':
      return [['Давность события',['до 24 ч','до 7 суток','до 30 суток','до 1 года','любое событие в прошлом'][higher]]]
    case 'planar-binding':
      return [['Срок службы при провале',['24 ч','10 суток','30 суток','180 суток','год и один день'][higher]]]
    case 'creation':
      return [['Предмет должен поместиться в куб','сторона '+5*(1+higher)+' фт.']]
    case 'mass-suggestion':
      return [['Максимум целей',warCaster?1:12],['Срок внушения',['24 ч','10 суток','30 суток','год и один день'][higher]]]
    case 'globe-of-invulnerability':
      return [['Барьер отсечёт заклинания извне','до '+(level-1)+'-го круга включительно по базовому уровню заклинания']]
    case 'etherealness':
      return [['Максимум существ вместе с вами',higher?3*higher:1],['Пребывание в Эфире','до '+duration()]]
    default:return []
  }
}
