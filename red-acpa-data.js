// Interface Kr45n1y v2.0, «Соло удачи 2045», стр. 217, 219–223.
// У серийных моделей используем напечатанные параметры после настройки.
export const frames={
  marauder:{name:'Мародёрский',price:1000,availability:'Очень дорого',body:10,hp:14,move:0},
  sigma:{name:'Сигма',price:2000,availability:'Роскошь',body:12,hp:22,move:1},
  beta:{name:'Бета',price:10000,availability:'Супер роскошь',body:14,hp:27,move:2},
  omega:{name:'Омега',price:20000,availability:'Супер роскошь',body:16,hp:32,move:3}
}
export const shells={
  marauder:{name:'Мародёрская',price:1000,availability:'Очень дорого',sp:14,hp:2,move:-1},
  light:{name:'Лёгкий Metalgear®',price:2000,availability:'Роскошь',sp:16,hp:3,move:0},
  hybrid:{name:'Гибридный Metalgear®',price:5124,availability:'Роскошь',sp:17,hp:10,move:-1},
  metal:{name:'Metalgear®',price:20000,availability:'Супер роскошь',sp:18,hp:17,move:-3},
  heavy:{name:'Тяжёлый Metalgear®',price:20000,availability:'Супер роскошь',sp:19,hp:21,move:-4}
}
export const tuning={
  acceleration:['Ускорение','−7 ПЗ','−1 ЛВК'],
  hydraulics:['Гидравлика','−1 ОС','−1 СКО'],
  agility:['Манёвренность','−7 ПЗ','−1 РЕФ'],
  mass:['Масса','+7 ПЗ','+1 СКО']
}
const model=(name,page,price,availability,frame,shell,hp,sp,move,ref,dex,weapons,implants)=>({
  name,page,price,availability,frame,shell,body:frames[frame].body,hp,sp,move,ref,dex,weapons,implants
})
export const acpaModels={
  guardian:model('Arasaka Neo Guardian',219,17900,'Роскошь','sigma','light',25,16,0,0,-1,
    ['takanami','takanami','needler','stunBaton'],['internalAgent','target']),
  standard:model('Arasaka Neo Standard',219,25100,'Супер роскошь','beta','light',37,16,1,-1,-1,
    ['needler','type18S'],['internalAgent','target']),
  daioni:model('Arasaka Shin DaiOni',220,61350,'Супер роскошь','omega','heavy',39,19,-1,0,0,
    ['neoRapid','monoThree','monoThree','dawnmaker','type18S','helixCitrus'],['jump','target','tele']),
  rat:model('BlueRaven «Sever Rat»',220,14104,'Очень дорого','marauder','marauder',23,14,-2,-1,-1,
    ['scatterRatter','scatterRatter'],['popupShield','popupShield']),
  nyx:model('MetaCorp Nyx',221,35400,'Супер роскошь','omega','light',28,16,3,0,-1,
    ['sniper.high','victoria'],['night','comm','web']),
  commando:model('Militech Commando',221,25274,'Супер роскошь','beta','hybrid',30,17,0,0,0,
    ['mk27','mountainGoat'],['night','comm','audioCipher']),
  bombardier:model('СовОйл Бомбардир',222,32400,'Супер роскошь','beta','metal',51,18,-2,-1,-1,
    Array(4).fill('rocket.high'),[]),
  magus:model('Tsunami Arms Magus',222,26624,'Супер роскошь','sigma','hybrid',25,17,-1,0,0,
    ['deathwind'],['climb','target','tele']),
  grasshopper:model('Zetatech Grasshopper',223,11600,'Роскошь','sigma','light',18,15,1,0,0,
    ['bigBoomer'],['plugs','skate']),
  boris:model('Zhirafa Борис',223,46900,'Супер роскошь','omega','heavy',60,19,-2,-1,-1,
    [...Array(4).fill('rocket.high'),'bmg500'],['target'])
}
export const factoryMods={
  daioni:{neoRapid:'дополнительный слот и смартлинк',dawnmaker:'скаутский ствол',helixCitrus:'смартлинк'},
  nyx:{'sniper.high':'барабан и перекалибровка'},
  bombardier:{'rocket.high':'барабан и длинная труба'},
  boris:{'rocket.high':'расширенный магазин и смартлинк'}
}
// Дополнительно к штатным приспособлениям самого оружия.
export const factoryMounts={
  daioni:{neoRapid:['smartLink'],dawnmaker:['range-scout'],helixCitrus:['smartLink']},
  nyx:{'sniper.high':['drumMag','sniperCaliber']},
  bombardier:{'rocket.high':['drumMag','range-longRocket']},
  boris:{'rocket.high':['extended','smartLink']}
}
