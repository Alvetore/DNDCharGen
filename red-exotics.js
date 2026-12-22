// Стр. 353–356. Базовые параметры наследуются у стандартного оружия.
export function exoticOffers(offer,items){
  function add(id,name,price,model,tip,extra={}){
    const {skill,dice,rof,mag,round,caliber}=items.get(model+'.normal')
    offer('exotic',id,name,price,{exotic:true,model,skill,dice,rof,mag,round,caliber,tip,...extra})
  }
  const heavy='Тяжёлое оружие'
  const stun='При снижении ПЗ ниже 1 цель остаётся с 1 ПЗ без сознания. Нет износа брони и критических травм.'
  const battery={battery:true,round:'Аккумулятор',caliber:'battery',mag:8}
  const large={minBody:11}
  const piercing='Игнорирует броню с ОС ниже 11.'
  add('cowboy','Гранатомёт Militech Cowboy U-56',5000,'launcher','Позволяет выпустить две гранаты за действие атаки. Принимает все виды гранат.',{...large,mag:4,rof:2})
  add('dartgun','Дротикомёт',100,'veryHeavyPistol','Только небазовые стрелы. В отличие от лука, перезаряжается магазином как очень тяжёлый пистолет.',{caliber:'arrow',round:'Стрела'})
  add('stunBaton','Дубинка-шокер',100,'blade',stun,{noCrit:true})
  add('shrieker','Визгун',500,'veryHeavyPistol',
    'Сопротивление пыткам/наркотикам СЛ15. При провале цель получает повреждение уха. Без защиты слуха стрелок тоже получает эту травму при каждом выстреле.',
    {...battery,dice:0})
  add('microwave','Микроволновка',500,'veryHeavyPistol',
    'Кибертехника СЛ15. При провале рефери на минуту отключает два устройства или импланта цели.',
    {...battery,dice:0})
  add('taser','Тазер',100,'heavyPistol',stun,{...battery,noCrit:true})
  add('flamer','Огнемёт',500,'shotgun',
    'Только зажигательная дробь. Без прицельного огня и критических травм. Горящая цель теряет 4 ПЗ в конце хода до тушения.',
    {skill:heavy,dice:3,noCrit:true,caliber:'shot',round:'Зажигательная дробь'})
  add('airPistol','Пневматический пистолет',100,'pistol',
    'Шарики с краской не наносят урона. Кислота снимает 1 ОС в зоне попадания.',
    {dice:0,round:'Пейнтбольные шарики',caliber:'paintball'})
  add('hurricane','Штурмовое оружие Constitution Arms Hurricane',5000,'shotgun','Экзотический дробовик с барабаном. Можно выстрелить дважды за действие атаки, но нельзя вести прицельный огонь.',
    {...large,mag:16,rof:2})
  add('monoThree','Kendachi Mono-Three',5000,'greatBlade',
    'С верным биометрическим ключом игнорирует броню с ОС ниже 11. Требует обеих рук.',{bonus:1})
  add('malorian','Malorian Arms 3516',10000,'veryHeavyPistol',
    'Встроенный интерфейс умного оружия. Стреляет только при подключении через разъём или подкожный захват.',
    {dice:5,bonus:1,smart:true})
  add('railgun','Рельсовая пушка Rhinemetall EMG-86',5000,'assault',
    piercing+' Только одиночный огонь, без прицельных атак.',{...large,skill:heavy,mag:4})
  add('helix','Tsunami Arms Helix',5000,'assault',
    'Только автоогонь. Очередь из 20 патронов, множитель до ×5.',
    {...large,skill:'Автоогонь',dice:2,mag:40,autoOnly:true})

  offer('ammo','paintball','Пейнтбольные шарики',10,{pack:10,caliber:'paintball'},[
    {code:'paint',label:'Краска'},{code:'acid',label:'Кислота'}
  ])
  offer('gear','powerPack','Запасной аккумуляторный блок',50,{pack:1,tip:'Для Визгуна, Микроволновки и Тазера. Зарядка занимает час.'})
}

// У оружия в перчатке и в Spider свой магазин. ПЧ импланта в устройство не переносится.
export function optionWeapon({skill,dice,rof,bonus,model,mag,round,caliber,exotic,allAmmo,ranges,mountSlots,allowedMounts,low}){
  return {skill,dice,rof,bonus,model,mag,round,caliber,exotic,allAmmo,ranges,mountSlots,allowedMounts,low}
}

// Перчатка даёт собственные слоты. Купленные опции не имплантируются в тело.
export function gloveOffers(offer,items,arms){
  offer('exotic','glove','Боевая перчатка',1000,{exotic:true,
    tip:'3 слота опций киберруки и киберконечности. Надеть или снять — действие. Скрыть нельзя.'},arms)
  offer('gear','cyberDude','Умная перчатка CyberDude',750,{sources:{interface:105},
    tip:'Подкожный захват и 2 слота. Опции пальцев под перчаткой доступны.'},arms)
  offer('gear','xtraDex','Умная перчатка Dynalar Xtra-Dex',1000,{sources:{interface:98},
    tip:'2 слота и место для пяти модульных пальцев. Нужен интерфейсный разъём. Пальцы устанавливаются в разделе «Киберпальцы для перчатки».'},arms)
  const options=[]
  for(const item of items.values()){
    if(!['arm','limb'].includes(item.section)||item.base!==undefined||item.parts[0]!=='armL')continue
    for(const {code,label} of arms)options.push({code:item.id+'-'+code,price:item.price,
      label:item.name+' · '+label,hand:code,option:item.id,slots:item.externalSlots??item.slots,
      ...optionWeapon(item),fingers:item.fingers,tip:item.tip,sources:item.sources})
  }
  offer('gear','glovePart','Опции перчатки',0,{},options)
}
export const gloveSlots={glove:3,xtraDex:2,cyberDude:2,mechaGlove:1,tasmanianClaw:1}
export const isGlove=id=>Object.hasOwn(gloveSlots,id)
export const hasGlove=(kit,hand)=>Object.keys(gloveSlots).some(id=>kit[id+'.'+hand])
export function coveredArm(kit,worn,hand,id){
  return worn.includes(hand)&&!(kit['cyberDude.'+hand]&&(id.startsWith('finger')||['claws','rippers','slice','quickFingers','monoPaw'].includes(id)))
}
export function freePlugs(kit,worn=[]){
  const frame=kit.exoOmega?3:kit.exoFuma||kit.exoSwat||kit.exoVermilion?2:0
  return (kit.plugs||0)+(kit.neuroport||0)-frame-worn.filter(hand=>kit['xtraDex.'+hand]).length
}
export function armCount(kit,worn,id,chair){
  let count=chair==='spider'?kit['spiderPart.'+id]||0:0
  for(const [key,n] of Object.entries(kit)){
    if(key.startsWith(id+'.')&&!coveredArm(kit,worn,key.split('.')[1],id))count+=n
    if(id==='grip'&&(key.startsWith('cyberDude.')||key.startsWith('mechaGlove.'))&&worn.includes(key.split('.')[1]))count+=n
    if((key.startsWith('glovePart.'+id+'-')||key.startsWith('gloveFinger.'+id+'-'))&&worn.includes(key.split('-')[1]))count+=n
  }
  return count
}
