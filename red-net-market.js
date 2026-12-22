// В отличие от обычных кибердек, семь штатных слотов у этих моделей только для программ.
export const decks={
  'deck.high':{name:'Отличное качество',slots:9},
  bcLotos:{name:'Lotos · отличное качество',slots:9},
  'deck.normal':{name:'Стандартное качество',slots:7},
  'deck.fighter':{name:'MicroTech «Боец»',slots:7,start:'armor',max:1,
    tip:'7 слотов для программ. При входе можно запустить одну копию «Доспехов» без сетевого действия.'},
  'deck.kestrel':{name:'Raven MicroCybernetics «Кестрел 2»',slots:7,start:'speed',max:2,
    tip:'7 слотов для программ. При входе можно бесплатно запустить до двух копий «Быстрого Гонзалеса».'},
  'deck.low':{name:'Низкое качество',slots:5}
}

export function netOffers(offer){
  for(const [id,deck] of Object.entries(decks)){
    if(deck.start)offer('gear',id,'Кибердека '+deck.name,1000,{sources:{interface:158},tip:deck.tip})
  }
}
