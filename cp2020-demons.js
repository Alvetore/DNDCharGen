// С. 141, 143. Для готовых программ используем вместимость и Силу из сводной
// таблицы. Штраф к Силе при разработке новой программы уже не вычитаем.
export const demonSlots=new Map([['net-imp',2],['net-efreet',3],['net-succubus',4],['net-balrog',5]])
// Vampyre II из Chromebook поглощает программы по своим правилам.
export const canNest=(id,custom)=>!demonSlots.has(id)&&id!=='cb-vampyre-ii'&&!custom?.get(id)?.design.functions.includes('compiler')

export function demonPrograms(deck){
  const sources=new Map()
  for(const [parent,children] of Object.entries(deck?.demons??{})){
    for(const id of children)sources.set(id,parent)
  }
  return sources
}

// С. 170. Не меняем купленный уровень скорости, чтобы улучшения стоили столько же.
export function deckSpeed(deck,custom){
  if(!deck)return 0
  const builtIn=deck.programs.reduce((sum,id)=>sum+(custom?.get(id)?.design.parts.length??0),0)
  return deck.speed-demonPrograms(deck).size-builtIn
}
export function speedLabel(deck,custom){
  const speed=deckSpeed(deck,custom)
  const penalty=deck.speed-speed
  const result=speed<0?'−'+Math.abs(speed):'+'+speed
  return 'Скорость +'+deck.speed+(penalty?' − '+penalty+' = '+result:'')
}
export const muLabel=n=>String(n).replace('.',',')

// С. 169 описывает половину суммарной Сложности. Для готовых программ
// известны лишь MU, поэтому считаем по половине MU без округления.
export function deckMemory(deck,stock){
  const size=id=>stock.get(id)??Infinity
  let used=deck.programs.reduce((sum,id)=>sum+size(id),0)
  for(const children of Object.values(deck.demons??{})){
    for(const id of children)used+=size(id)/2
  }
  return used
}

export function readDemons(raw,programs,stock,custom){
  if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Проверьте список Демонов.')
  const loaded=new Set(programs),demons={}
  for(const [parent,children] of Object.entries(raw)){
    const max=demonSlots.get(parent)
    if(!max||!programs.includes(parent))throw Error('Сначала загрузите Демона в деку.')
    if(!Array.isArray(children)||!children.length||children.length>max)
      throw Error('У этого Демона от 1 до '+max+' занятых слотов. Для пустого Демона уберите список подпрограмм.')
    for(const id of children){
      if(!canNest(id,custom))throw Error('Демона нельзя поместить внутрь другого Демона.')
      if(!(stock.get(id)>0))throw Error('Для подпрограммы нужна копия в инвентаре с известным объёмом MU.')
      if(loaded.has(id))throw Error('Одну программу можно загрузить в деку только один раз.')
      loaded.add(id)
    }
    demons[parent]=[...children]
  }
  return demons
}

// После удаления копии может остаться более объёмная версия той же программы.
// Выгружаем только её, если она больше не помещается или неизвестен объём.
export function reconcileDeck(deck,id,stock){
  if(!deck.programs.includes(id)&&!demonPrograms(deck).has(id))return
  if(deckMemory(deck,stock)<=deck.mu)return
  deck.programs=deck.programs.filter(key=>key!==id)
  if(!deck.demons)return
  const rest={}
  for(const [parent,children] of Object.entries(deck.demons)){
    const kept=children.filter(key=>key!==id)
    if(parent!==id&&kept.length)rest[parent]=kept
  }
  if(Object.keys(rest).length)deck.demons=rest
  else delete deck.demons
}
