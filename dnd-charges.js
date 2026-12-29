import {damageRoll} from './dnd-dice.js'

// These numbers use the same save slots as charges, but are never eligible
// for a Thief's free use or the Artificer's recharge. Loose items stack in
// the backpack. An individual replica instead keeps a single use of its own.
const supplies=new Map([
  ['Necklace of Fireballs',['Бусины','1к6+3']],
  ['Bag of Beans',['Бобы','3к4','Сумка теряет магию.']],
  ['Keoghtom’s Ointment',['Дозы','1к4+1']],
  ['Dust of Dryness',['Щепотки','1к6+4']],
  ['Nolzur’s Marvelous Pigments',['Баночки','1к4']],
  ['Sovereign Glue',['Унции','1к6+1']],
  ['Universal Solvent',['Унции','1к6+1']],
  ['Arcane Chatelaine',['Ключи','6','Шатлен исчезает.']],
  ['Chime of Opening',['Применения','10','Колокольчик сломан.']],
  ['Mythallar Bracelet',['Бусины','3','Браслет теряет магию.']],
  ['Bag of Tricks',['Пушистые шарики','3',null,true]],
  ['Alchemy Jug',['Выбор жидкости','1',null,true]],
  ['Rod of Rulership',['Применения','1',null,true]],
  ["Mage's Manacle",['Применения','1',null,true]]
])
const loose=new Set(['Bead of Force','Bead of Nourishment','Bead of Refreshment','Dust of Disappearance',
  'Dust of Sneezing and Choking','Evergreen Fertilizer','Mystery Key','Elemental Gem','Scroll of Titan Summoning'])
export const isLooseItem=e=>loose.has(e.en)||e.en.startsWith('Quaal’s Feather Token')
export const carriedSupply=e=>isLooseItem(e)||supplies.has(e.en)&&!e.attune&&e.en!=="Mage's Manacle"

// Keep the reader and sheet in sync. The atlas omits some fixed returns and dice.
const returns=new Map([
  ['Pipes of the Sewers','1к3'],['Wand of Polymorph','1к6+1'],['Winged Boots','1к4'],
  ['Bellows of Strangulation','1к6+1'],['Rod of Resurrection','1'],['Spirit Board','1'],
  ['Robe of Stars','1к6']
])
const all=new Set(['Clockwork Amulet','Eyes of Charming','Hag Eye','Hat of Vermin',
  'Instrument of Scribing','Rival Coin','Windskiff','Brooch of the Elements','Hat of Vortexes'])
const dawn=new Set(['Eye and Hand of Vecna','Helm of Domination','Life-Staff of the Web Lair','Vithrak, Gaze of the Deadman'])
const destroyed=new Set(['Scarab of Protection','Talisman of Pure Good','Talisman of Ultimate Evil'])
const mundane=new Set(['Staff of the Lost','Gem of Brightness','Ring of Three Wishes'])
export const spentItem=(entry,item)=>item.charges===0&&(destroyed.has(entry.en)||mundane.has(entry.en))
const lastRoll=new Set(['Rod of Resurrection','Staff of Birdcalls','Staff of Charming','Staff of Fire',
  'Staff of Flowers','Staff of Frost','Staff of Healing','Staff of Swarming Insects','Wand of Binding',
  'Wand of Conducting','Wand of Enemy Detection','Wand of Fear','Wand of Fireballs','Wand of Lightning Bolts',
  'Wand of Magic Missiles','Wand of Paralysis','Wand of Polymorph','Wand of Pyrotechnics','Wand of Web',
  'Wand of Wonder','Mask of Changed Appearance','Bellows of Strangulation','Diamond Staff','Wand of Slumber',
  'Wand of Teeth','Life-Staff of the Web Lair'])
function lastCharge(en){
  if(lastRoll.has(en))return 'Бросьте к20. На 1 предмет уничтожен.'
  if(en==='Staff of Power')return 'Бросьте к20. На 1 останется только +2 к атаке и урону, на 20 верните 1к8+2 заряда.'
  if(en==='Staff of the Magi')return 'Бросьте к20. На 20 верните 1к12+1 заряд.'
  if(['Staff of Striking','Staff of the Woodlands'].includes(en)||en.startsWith('Enspelled Staff'))
    return 'Бросьте к20. На 1 посох становится немагическим.'
  if(destroyed.has(en))return 'Предмет уничтожен.'
  if(mundane.has(en))return 'Предмет теряет магию.'
  if(en==='Luck Blade')return 'Клинок теряет свойство «Желание».'
  if(en==='Nine Lives Stealer')return 'Оружие больше не похищает жизни.'
}
export function completeChargeFields(en,fields){
  if(supplies.has(en)){
    const [label,count,,daily]=supplies.get(en)
    fields.Запас=label+' · '+count+(daily?' · до рассвета':'')
  }
  if(en==='Ring of Three Wishes')fields.Заряды='3'
  if(en==='Luck Blade')fields.Заряды='1к3'
  if(en==='Nine Lives Stealer')fields.Заряды='1к8+1'
  if(!fields.Заряды)return
  if(dawn.has(en))fields['Восстановление зарядов']='На рассвете'
  if(en==='Robe of Stars')fields['Восстановление зарядов']='В сумерках'
  if(en==='Figurine of Wondrous Power (ivory goats)'){
    fields['Восстановление зарядов']='Через 7 дней после исчерпания'
    fields['Расход']='У ездового козла уходит 1 заряд за каждый начатый час.'
    fields['Возврат зарядов']=fields.Заряды
  }
  if(en==='Eye and Hand of Vecna')fields['Запасы']='По 8 зарядов у каждого артефакта отдельно'
  if(en==='Luck Blade')fields['Расход']='1 заряд на «Желание», не чаще раза до следующего рассвета.'
  if(all.has(en))fields['Возврат зарядов']=fields.Заряды
  if(returns.has(en))fields['Возврат зарядов']=returns.get(en)
  const warning=lastCharge(en)
  if(warning)fields['Последний заряд']=warning
}

export function fixedCharges(entry){
  const n=Number(entry.fields.Заряды)
  return Number.isInteger(n)&&n>0?n:0
}
const possible=(roll,value)=>Number.isInteger(value)&&value>=roll.count+roll.bonus&&value<=roll.count*roll.sides+roll.bonus
export function chargePools(entry,item,hasAnimals=false){
  const f=entry.fields
  const supply=supplies.get(entry.en)||(item.copy&&isLooseItem(entry)?['Применения','1']:null)
  if(!f.Заряды&&!supply)return []
  const [unit,count,empty,daily]=supply||[]
  const initial=damageRoll(count||f.Заряды)
  const max=initial?(possible(initial,item.chargeLimit)?item.chargeLimit:0):supply?Number(count):fixedCharges(entry)
  const when=daily?'На рассвете':f['Восстановление зарядов'],restore=daily?count:f['Возврат зарядов']
  const pool=(key,label)=>{
    const left=Number.isInteger(item[key])?Math.max(0,Math.min(max,item[key])):max
    const ready=!!when&&!!restore&&left<max&&(entry.en!=='Figurine of Wondrous Power (ivory goats)'||left===0)
    return {key,label,max,left,initial,when,restore,ready,roll:max?restore&&damageRoll(restore):initial,
      warning:!left&&max?f['Последний заряд']:''}
  }
  if(supply){
    const p=pool('charges',unit)
    // A manual refill changes the stock without ending the summoned animals.
    if(hasAnimals){p.ready=true;p.dismissAnimals=true}
    return [{...p,uses:true,supply:true,warning:!p.left&&max?(daily?'До следующего рассвета.':empty||'Запас исчерпан.') :''}]
  }
  if(entry.en==='Eye and Hand of Vecna')return [pool('charges','Глаз'),pool('handCharges','Рука')]
  // Preserve the existing save field for uses that are not item charges.
  if(entry.en==='Clockwork Amulet')return [{...pool('charges','Применения'),uses:true}]
  return [pool('charges',entry.en==='Robe of Stars'?'Звёзды':'Заряды')]
}

export function readCharges(entry,item,row){
  for(const p of chargePools(entry,row))if(p.max){
    if(p.initial)item.chargeLimit=p.max
    item[p.key]=p.left
  }
}

// A correction is also available for physical dice and rulings by the DM.
// Neither a rest nor spending the last charge advances time or deletes gear.
export function changeCharges(entry,item,{key,action,amount,roll}={},hasAnimals=false){
  const p=chargePools(entry,item,hasAnimals).find(x=>x.key===key)
  if(!p)return false
  let next
  if(action==='initial'&&!p.max&&p.initial&&possible(p.initial,amount)){
    item.chargeLimit=next=amount
  }else if(action==='recover'){
    if(p.max?!p.ready:!p.initial)return false
    let value=Number(p.restore)
    if(p.roll){
      if(typeof roll!=='function')return false
      value=p.roll.bonus
      for(let i=0;i<p.roll.count;i++){
        const face=roll(p.roll.sides)
        if(!Number.isInteger(face)||face<1||face>p.roll.sides)return false
        value+=face
      }
    }
    if(!Number.isInteger(value)||value<1)return false
    next=p.max?Math.min(p.max,p.left+value):value
    if(!p.max)item.chargeLimit=next
  }else if(action==='adjust'){
    if(!Number.isInteger(amount)||!amount)return false
    next=p.left+amount
    if(next<0||next>p.max)return false
  }else return false
  item[key]=next
  if(entry.en==='Gem of Brightness'&&!next)delete item.effectRounds
  return true
}
