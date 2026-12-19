// Interface Kr45n1y, стр. 142–153 и 159. Цена и средняя ПЧ указаны за корпус.
// Биосистема приобретается отдельно и переезжает вместе с владельцем.
function chassis(name,page,price,loss,limitLoss,body,options,tip){
  const frame={12:'sigma',14:'beta',16:'omega'}[body]
  // Минимальная комплектация со стр. 145 действует и для «Водолея» (ноги),
  // и для «Класса Альфа» (нейролинк), хотя в их описаниях эти детали пропущены.
  const kit={
    link:1,audio:1,cyberSkull:1,[frame]:1,
    'arm.armL':1,'arm.armR':1,'leg.legL':1,'leg.legR':1,
    ...(!options.monoVision&&{'eye.eyeL':1,'eye.eyeR':1}),
    ...options
  }
  return {name,page,price,loss,limitLoss,body,kit,tip}
}

export const bodies={
  alpha:chassis('Rocklin Augmentics «Класс Альфа»',152,9900,21,4,12,{
    plugs:1,subdermal:1
  },'Стартовый корпус с интерфейсным разъёмом и защитой головы и тела.'),
  gemini:chassis('Raven Microcybernetics «Близнецы»',151,10200,14,4,12,{
    gemini:1,hair:1,lenses:1,stud:1,weaving:1
  },'Выглядит как человек. Инфракрасное зрение выдаёт холодный металл. Включён вариант с «Мистером Перчиком».'),
  aquarius:chassis('Dynalar «Водолей»',145,13000,37,16,12,{
    'night.eyeL-eyeR':1,audioRadar:1,comm:1,sonar:1,subdermal:1,'web.legL-legR':1
  },'Для погружений и подводных работ. Есть ласты, сонар и ночное зрение.'),
  copernicus:chassis('Cybermatrix Inc. «Коперник»',145,17300,52,28,12,{
    monoVision:1,'dazzle.mono':1,empCoat:2,'grappleHand.armL':1,'grappleHand.armR':1,
    'hydraulics.base':1,'transformFoot.legL':1,'transformFoot.legR':1,sonar:1,comm:1,
    'toolHand.armL':1,'toolHand.armR':1,'zeroG.legL-legR':1
  },'Стопы превращаются в кисти за действие. Вне невесомости это снижает СКО на 4 до минимума 1. Баки для манёвров в невесомости меняют через 24 часа использования.'),
  brimstone:chassis('Dynalar «Сера»',147,17600,53,20,12,{
    hearing:1,brimstone:1,heavySkin:1,'night.eyeL-eyeR':1,sonar:1,comm:1,
    'popupGrenade.armL':1,'popupGrenade.armR':1
  },'Иммунитет к огню и возгоранию. В каждом из двух выкидных гранатомётов магазин увеличен на одну гранату.'),
  dragoon:chassis('Militech «Драгун»',147,35000,64,34,16,{
    'dazzle.eyeL-eyeR':1,'chyron.eyeL':1,dragoonArmor:1,empCoat:2,internalAgent:1,'night.eyeL-eyeR':1,
    'reinforced.armL':1,'reinforced.armR':1,'reinforced.legL':1,'reinforced.legR':1,
    'grip.armL':1,'grip.armR':1,'hydraulics.tuned':1
  },'Модифицированная военная платформа. Усилены все четыре конечности. Оружие приобретается отдельно.'),
  eclipse:chassis('Militech «Затмение»',149,29200,67,28,14,{
    monoVision:1,hearing:1,camouflage:3,'climb.legL-legR':1,'night.mono':1,comm:1,audioCipher:1,
    subdermal:1,pocket:2,'popupBlade.armR':1,monoThree:1,'hydraulics.tuned':1
  },'«Хамелеон» активируется после 3 раундов неподвижности. Два кармана увеличены под оружие. В правой руке спрятан Kendachi Mono-Three.'),
  // Средняя ПЧ и цена совпадают на стр. 149 и 159. В примере на стр. 144
  // для этого корпуса максимум ЧЕЛ равен 80 − 4 (Биосистема) − 26 = 50.
  enforcer:chassis('Militech «Страж Порядка»',149,16800,53,26,12,{
    monoVision:1,'dazzle.mono':1,audioRecorder:1,heavySkin:1,holster:1,'night.mono':1,
    'popupGrenade.armL':1,'popupBlade.armR':1,stunBaton:1,comm:1,'grip.armR':1,'target.mono':1,stress:1
  },'Для задержания целей. В левой руке гранатомёт, в правой дубинка-шокер.'),
  spyder:chassis('Militech «Паук 2.0»',149,24900,73,36,14,{
    monoVision:1,hearing:1,shoulder:1,'arm.arm3':1,'arm.arm4':1,socket:1,camouflage:1,
    'grappleHand.armL':1,'grappleHand.armR':1,'grappleHand.arm3':1,'grappleHand.arm4':1,
    'climb.legL-legR':1,'image.mono':1,internalAgent:1,'night.mono':1,'microvideo.mono':1,
    touch:1,'tele.mono':1,'hydraulics.tuned':1
  },'Четыре руки с грейферами. «Хамелеон» активируется после 20 раундов неподвижности. Разъём для щепок занят тактильным усилителем.'),
  pit:chassis('Moore Technologies «Яма»',151,19600,32,14,14,{
    chemical:1,socket:1,'chyron.eyeL':1,heavySkin:1,internalAgent:1,'radiation.eyeR':1
  },'Для работы в опасной среде. Разъём для щепок занят химическим анализатором.'),
  samson:chassis('NovelTech «Самсон»',151,20500,39,18,16,{
    'dazzle.eyeL-eyeR':1,'chyron.eyeL':1,internalAgent:1,'radiation.eyeR':1,subdermal:1,
    'armScanner.armL':1,'toolHand.armL':1,'toolHand.armR':1
  },'Промышленный корпус с техсканером и двумя руками-мультитулами.'),
  wiseman:chassis('Raven Microcybernetics «Мудрец»',152,27480,70,30,12,{
    'chyron.eyeL':1,'armDeck.armL':2,'armDeck.armR':2,fbcSuit:3,internalAgent:1,
    'deckUpgrade.armL':2,'deckUpgrade.armR':2,'virtuality.eyeL-eyeR':1,
    'deck.high':2,'deck.fighter':1,'deck.kestrel':1
  },'В левой руке отличная дека и MicroTech «Боец», в правой отличная дека и улучшенная «Кестрел 2». Три покрытия «Бодивейт» дают шесть общих слотов оборудования. Одновременно активна одна дека.'),
  kildare:chassis('Trauma Team «Киль-Дара»',153,12200,39,20,12,{
    monoVision:1,hearing:1,'chyron.mono':1,'image.mono':1,'night.mono':1,'medScanner.armL':1,
    'micro.mono':1,comm:1,'microWaldo.armR':1,'toolHand.armR':1,'armScanner.armL':1
  },'Медицинский корпус. В руку-мультитул встроено Аэрогиппо. Для покупки нужна лицензия врача либо особая договорённость.')
}
