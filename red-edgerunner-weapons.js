import {factoryInfo} from './red-mounts.js'

// «Бегущие по Грани», стр. 30–34. Параметры магазинов и автоогня — по карточкам оружия.
export function edgeWeapons(offer,items){
  function gun(page,id,name,price,model,mag,rebuild,tip,extra={}){
    const {skill,dice,rof,round,caliber}=items.get(model+'.normal')
    const exotic=extra.exotic!==false
    const details={model,skill,dice,rof,round,caliber,mag,exotic,hands:2,concealable:false,
      mountSlots:exotic?1:3,factory:[rebuild+'Rebuild'],sources:{edge:page},...extra}
    const {factoryNames,...factory}=factoryInfo(details)
    offer('dlcWeapon',id,name,price,{...details,...factory,tip:(exotic?'Экзотическое оружие. ':'')+tip+' В комплекте · '+factoryNames+'.'})
  }
  const hidden={hands:1,concealable:true}
  const triple='Одиночный выстрел расходует 3 патрона. Если осталось 1–2, тратит остаток и наносит на 1к6 меньше.'
  gun(31,'yukimura','Arasaka HJKE-11 Yukimura',500,'smg',30,'smart',
    'ПП с автоогнём ×3. '+triple,{...hidden,dice:3,triple:true})
  gun(32,'masamune','Arasaka HJSH-18 Masamune',500,'assault',24,'power',
    'Штурмовая винтовка с автоогнём ×4. '+triple,{triple:true})
  gun(32,'shingen','Arasaka TKI-20 Shingen',1000,'heavySmg',30,'smart',
    'Тяжёлый ПП с автоогнём ×4. '+triple,{autoMax:4,triple:true})
  gun(32,'carnage','Budget Arms Carnage',100,'shotgun',5,'power',
    'Дробовик низкого качества. При ТЕЛО ниже 10 стрелок получает «Разрыв мышц», если этой травмы ещё нет.',{exotic:false,low:true})
  gun(32,'unity','Constitutional Arms Unity',500,'heavyPistol',12,'power',
    'Тяжёлый пистолет. Прицельный выстрел наносит 4к6 вместо 3к6.',hidden)
  gun(32,'zhuo','Kang Tao L-69 Zhuo',1000,'shotgun',32,'smart',
    'Дробовик под улучшенную умную дробь. По 8 патронов на атаку, с меньшим запасом не стреляет. Урон 4к6 по всем целям впереди до 6 м.',
    {dice:4,caliber:'shot',round:'Улучшенная умная дробь',only:['enhancedSmart']})
  gun(32,'crusher207x','Militech Crusher (примерно 207X)',1000,'veryHeavyPistol',12,'power',
    'Очень тяжёлый пистолет. Только дробь. СЛ13 по всем видимым целям впереди в пределах 6 м.',
    {hands:1,dice:3,caliber:'shot',round:'Дробь'})
  gun(32,'lexington','Militech M-10AF Lexington',1000,'heavyPistol',21,'power',
    'Тяжёлый пистолет с магазином на 21 патрон. Подходит для скрытого ношения.',hidden)
  gun(33,'omaha','Militech M-76e Omaha',500,'heavyPistol',9,'tech',
    'Тяжёлый пистолет. Электромагнитный заряд сохраняет СКА 2 и действует до конца хода выстрела. Каждая заряженная атака расходует 3 патрона или весь остаток.',hidden)
  gun(33,'satara','Дробовик Rostovic DB-2 Satara',500,'shotgun',2,'tech',
    'Два ствола заряжаются независимо. Допускает разные и нестандартные боеприпасы.',{mix:true,allAmmo:true})
  gun(33,'burya','Techtronika RT-46 Буря',1000,'veryHeavyPistol',4,'tech',
    'Очень тяжёлый пистолет. Зарядка без действия движения. Без киберруки или искусственных мышц и усиленных костей стрелок получает перелом руки, если его ещё нет.',{hands:1})
  gun(33,'grad','Techtronika SPT32 Град',500,'sniper',4,'power',
    'Снайперская винтовка отличного качества. Допускает нестандартные патроны. После выстрела нужно потратить действие на затвор.',{bonus:1,allAmmo:true})
  gun(34,'nekomata','Tsunami Arms Nekomata',1000,'sniper',4,'tech',
    'Снайперская винтовка. Электромагнитный заряд позволяет видеть контуры цели и стрелять сквозь тонкое и толстое укрытие.',{exotic:false})

  const types=['pistol','heavyPistol','veryHeavyPistol','assault','bow','shotgun','launcher','rocket']
  const rounds=types.map(type=>items.get(type+'.normal'))
  rounds.push({round:'Дробь',caliber:'shot'})
  offer('ammo','enhancedSmart','Улучшенные умные боеприпасы',50,{sources:{edge:31},
    tip:'Требуется умное переоснащение. Одного коннектора смартлинка недостаточно.'},
    rounds.map(({round:label,caliber})=>{
      const explosive=caliber==='grenade'||caliber==='rocket'
      return {code:caliber,caliber,label,price:explosive?500:50,pack:explosive?1:10}
    }))
}
