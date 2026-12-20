// «Соло удачи 2045», Interface Kr45n1y v2.0. СЛ по восьми диапазонам
// основной книги. Отсутствие значения означает, что атака недоступна.
export const soloRanges={
  pocket:[12,14,20,26,35],standardPistol:[13,15,20,25,30,35],longPistol:[15,13,14,19,20,22,30],
  compact:[13,13,14,21,27,30],smg:[15,13,15,20,25,25,30],
  shortShotgun:[12,14,23,27,32],shotgun:[13,15,20,25,30,35],longShotgun:[14,16,15,18,25,28],
  carbine:[16,15,13,15,20,25,30],assault:[17,16,15,13,15,20,25,30],
  battle:[18,16,16,14,14,19,24,29],marksman:[20,18,17,15,14,18,21,27],
  scout:[21,20,19,18,17,17,19,24],sniper:[30,25,25,20,15,16,17,20],
  largeSniper:[30,30,28,22,15,15,16,17],
  shortBow:[13,14,16,21,22],bow:[15,13,15,17,20,22],longBow:[17,15,13,15,17,20,22],
  launcher:[16,15,15,17,20,22,25],rocket:[17,16,15,15,20,20,25,30],longRocket:[30,25,25,20,17,20,20,20]
}
export const autoRanges={autoPistol:[17,20,22,27,30],machine:[21,18,18,19,25]}
export const rangeGroups=[
  [['pistol','heavyPistol','veryHeavyPistol'],['pocket','Укороченный пистолет'],['standardPistol','Пистолет'],['longPistol','Удлинённый пистолет']],
  [['smg','heavySmg'],['compact','Субкомпактный ПП'],['smg','Пистолет-пулемёт']],
  [['shotgun'],['shortShotgun','Укороченный дробовик'],['shotgun','Дробовик'],['longShotgun','Удлинённый дробовик']],
  [['assault'],['carbine','Карабин'],['assault','Штурмовая винтовка'],['battle','Боевая винтовка'],['marksman','Марксманская винтовка']],
  [['sniper'],['scout','Скаутская винтовка'],['sniper','Снайперская винтовка'],['largeSniper','Крупнокалиберная снайперская винтовка']],
  [['bow'],['shortBow','Короткий лук/арбалет'],['bow','Лук/арбалет'],['longBow','Длинный лук/арбалет']],
  [['launcher','rocket'],['launcher','Гранатомёт'],['rocket','Ракетница'],['longRocket','Ракетная установка']]
]

export function soloWeapons(offer,items,factoryInfo){
  const heavy='Тяжёлое оружие'
  function add(page,id,name,price,model,tip,extra){
    const {skill,dice,rof,mag,round,caliber}=items.get(model+'.normal')
    const details={model,skill,dice,rof,mag,round,caliber,hands:2,mountSlots:3,sources:{interface:page},...extra}
    const {factoryNames,...factory}=factoryInfo(details)
    if(factoryNames)tip+=' Комплект · '+factoryNames+'.'
    offer('soloWeapon',id,name,price,{...details,...factory,tip})
  }
  const high={bonus:1},machine={skill:heavy,autoType:'machine',minBody:11,prone:11}
  const bipod='ТЕЛО 11+, крепление или положение лёжа.'
  const reload='Перезарядка за два действия.'
  add(197,'neoRapid','Штурмовая Arasaka Neo Rapid 16',1600,'shotgun','Дробовик. Автоогонь ×4 за 4 жакана, особый режим дроби.',
    {...high,mountSlots:2,factory:['drumMag','slugAuto']})
  add(197,'takanami','ПП Arasaka Takanami',600,'heavySmg','Субкомпактный ПП. Автоогонь ПП ×4, подавление.',
    {...high,hands:1,ranges:soloRanges.compact,autoMax:4,factory:['extended']})
  add(197,'victoria','Пулемёт MetaCorp «Victoria»',4000,'assault',
    'ТЕЛО 12+ или крепление. Автоогонь пулемёта ×5 и подавление по 20 патронов. '+reload,
    {...high,skill:'Автоогонь',mag:100,dice:0,autoOnly:true,autoType:'machine',autoMax:5,autoCost:20,suppress:true,minBody:12})
  add(198,'dawnmaker','СВК Midnight Arms Dawnmaker',2300,'sniper','Крупнокалиберная снайперская винтовка. С перекалибровкой 6к6.',
    {...high,skill:heavy,dice:6,ranges:soloRanges.largeSniper,factory:['nightSight','smartLink','sniperCaliber']})
  add(198,'midnightHB','Штурмовой Midnight Arms Midnight HB',3000,'assault',
    'Марксманская винтовка. Автоогонь пулемёта ×5, подавление. '+bipod,
    {...machine,mag:60,ranges:soloRanges.marksman,autoMax:5})
  add(198,'mk27','Лёгкий пулемёт Militech MK.27',1400,'assault',
    'Автоогонь пулемёта ×4, подавление. '+bipod+' '+reload,
    {...machine,mag:80,dice:4,autoMax:4})
  add(198,'mountainGoat','Винтовка Militech Mountain Goat',1550,'assault',
    'Боевая винтовка. Автоогонь штурмовой винтовки ×4, подавление.',
    {...high,ranges:soloRanges.battle,factory:['smartLink','scope']})
  add(199,'bmg500','Техтроника Россия BMG-500 (Silver Edition)',3000,'assault',
    'Пулемёт. Автоогонь штурмовой винтовки ×5, подавление. '+bipod,
    {...machine,mag:500,autoType:'assault',autoMax:5})
  // По особым свойствам на стр. 199 только автоогонь. Расход стандартный,
  // в отличие от базового Helix из основной книги.
  add(199,'helixCitrus','Tsunami Arms Helix (Citrus Edition)',5000,'assault',
    'ТЕЛО 11+ или крепление. Только автоогонь штурмовой винтовки ×5. '+reload,
    {...high,skill:'Автоогонь',mag:40,dice:0,autoOnly:true,autoCost:10,autoMax:5,minBody:11})
  add(199,'scatterRatter','Scatter Ratter',2552,'assault',
    'ТЕЛО 8+ или крепление. Пулемёт с автоогнём ПП ×5 и подавлением. Выберите режим прошлого хода перед атакой.',
    {skill:heavy,mag:56,rof:2,low:true,minBody:8,dice:4,ranges:soloRanges.smg,autoType:'smg',autoMax:5})
  add(200,'deathwind','Рельсотрон Tsunami Arms «Deathwind»',12000,'sniper',
    'ТЕЛО 14+ или 12+ лёжа. Два подключения. Скаутская винтовка, без прицельного огня. Игнорирует ОС ниже 12. После трёх выстрелов за 10 раундов качество плохое до отвода тепла действием. '+reload,
    {...high,skill:heavy,dice:6,mag:30,fixedMagazine:true,minBody:14,prone:12,connections:2,noAim:true,
      factory:['smartLink','sniperCaliber','range-scout']})
  add(203,'highland','ПУ липких бомб Highland Defense',1300,'launcher',
    'ТЕЛО 8+ или крепление. Только мини-заряды C9. При попадании эффект определяет рефери, стр. 203.',
    {hands:1,mag:8,rof:2,minBody:8,dice:0,caliber:'miniC9',round:'Мини-заряд C9'})
  add(204,'bigBoomer','Militech Big Boomer',1100,'veryHeavyPistol','Укороченный пистолет. Автоогонь автоматического пистолета ×4.',
    {...high,hands:1,mountSlots:2,ranges:soloRanges.pocket,factory:['drumMag','pistolAuto']})

  const bullets=['medium','heavy','veryHeavy','rifle'],solid=[...bullets,'slug','arrow'],all=[...solid,'shot']
  const labels={medium:'Средний пистолет',heavy:'Тяжёлый пистолет',veryHeavy:'Очень тяжёлый пистолет',rifle:'Винтовка',
    slug:'Жакан',arrow:'Стрела',shot:'Дробь',grenade:'Граната',rocket:'Ракета'}
  for(const [page,id,name,price,types,tip] of [
    [201,'penetrating','Проникающие боеприпасы',40,all,'СЛ помощи и лечения травмы +2. Быстрая помощь допустима только при полном устранении травмы.'],
    [201,'rupture','Разрывные боеприпасы',100,solid,'Атака −2, нельзя целиться. Для критической травмы пятёрки считаются шестёрками.'],
    [201,'precisionAmmo','Высокоточные боеприпасы',100,solid,'Нужен уровень навыка 7+ или ранг Боевого чутья. Одиночный выстрел +1, прицельный +2.'],
    [201,'velocity','Высокоскоростные боеприпасы',40,bullets,'Если цель пытается уклониться от выстрела, она получает −2 к проверке Уклонения.'],
    [202,'hyperExpanding','Гиперэкспансивные боеприпасы',100,all,'При критической травме ещё одна новая травма без дополнительного урона.'],
    [202,'hollow','Зазубренные стрелы / полые боеприпасы',30,solid,'При первой критической травме за атаку штраф спасброска от смерти +1. При «Инородном теле» ещё одна другая травма с дополнительным уроном.'],
    [202,'tracer','Трассирующие боеприпасы',40,bullets,'Светящийся след помогает корректировать очередь. Даёт +1 к проверке Автоогня.'],
    [207,'hypoArrow','Боеприпасы гипострела',100,['arrow'],'Без урона. При попадании цель получает одну выбранную дозу. Стрелу можно подобрать.'],
    [208,'airburst','Боеприпасы с воздушным подрывом',125,['grenade','rocket'],'Без урона. Расход три одинаковые дозы, при попадании по плоти действует одна доза. Фильтры и защита от газа блокируют эффект.']
  ])offer('soloWeapon',id,name,price,{sources:{interface:page},pack:page>202?1:10,tip},
    types.map(code=>({code,label:labels[code],caliber:code})))
}
