import {optionWeapon} from './red-exotics.js'

// Внешние опции ставятся в устройство и не отнимают ЧЕЛ и слоты имплантов.
export const chairs={mercurius:'Mercurius',spider:'Spider'}
const devices=[
  {id:'smartLens',part:'lensPart',title:'умной линзы',slots:1,sections:['eye'],sides:[['eyeL','левый глаз'],['eyeR','правый глаз']]},
  {id:'bcTactical',part:'bcTacticalPart',title:'смарт-очков тактической брони',slots:2,sections:['eye'],glasses:true},
  {id:'smartEars',part:'earsPart',title:'умных ушей',slots:2,sections:['audio']},
  {id:'spider',part:'spiderPart',title:'кресла Spider',slots:4,sections:['arm','leg','limb']}
]

export function accessoryOffers(offer,items){
  for(const {id,part,title,slots,sections,sides,glasses} of devices){
    const choices=[]
    const seen=new Set()
    for(const item of items.values()){
      // Визор MonoVision снимает требование пары только внутри самого визора.
      if(!sections.includes(item.section)||item.base!==undefined||item.parts?.includes('mono')||
        item.pair&&id==='smartLens'||seen.has(item.id)||item.slots>slots||item.battery||item.fingers)continue
      seen.add(item.id)
      for(const [side,label] of sides||[['','']]){
        const parent=id+(side?'.'+side:'')
        // Очки обслуживают оба глаза одной опцией. В цене парного импланта
        // уже учтены две покупки, а слоты указаны для одного глаза.
        const cost=(item.externalSlots??item.slots)*(item.pair&&!glasses?2:1)
        if(cost>slots)continue
        choices.push({code:item.id+(side?'-'+side:''),label:item.name+(side?' · '+label:''),
          price:glasses&&item.pair?item.price/2:item.price,device:parent,partId:item.id,slots:cost,
          ...optionWeapon(item),tip:item.tip,sources:items.get(parent).sources,stand:items.get(parent).stand})
      }
    }
    offer('gear',part,'Опции '+title,0,{},choices)
  }
}

export function validateAccessories(h,lines){
  if(h.chair&&(!Object.hasOwn(chairs,h.chair)||!h.kit[h.chair]))return 'Сначала пересядьте из киберкресла.'
  const used={},coatings={}
  for(const {item,n} of lines){
    if(item.deviceSlots&&n>1)return 'Это устройство уже установлено.'
    if(!item.device)continue
    const device=lines.find(row=>row.item.key===item.device)?.item
    if(!device)return 'Для опции нужно устройство · '+item.name
    if(!item.slots){
      coatings[item.device]=(coatings[item.device]||0)+n
      if(coatings[item.device]>1)return 'На устройстве уже есть покрытие.'
    }
    used[item.device]=(used[item.device]||0)+item.slots*n
    if(used[item.device]>device.deviceSlots)return 'Не хватает слотов · '+device.name
  }
  return ''
}

export function bicycleMotion(body){
  // В таблице перевода строки для 7 нет. Для неё значение выбирает рефери.
  if(body>=11||body===7)return null
  return body<4?[8,19]:body<7?[10,32]:[15,48]
}
export function bicycleSpeed(body){
  if(body>=11)return 'Для стандартного велосипеда ТЕЛО слишком велико.'
  if(body===7)return 'Для ТЕЛО 7 скорость определяет рефери.'
  const [move,km]=bicycleMotion(body)
  return 'СКО '+move+' · '+km+' км/ч'
}
