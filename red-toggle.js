import {factoryInfo} from './red-mounts.js'

// «Храм Тоггла», Interface Kr45n1y v2.0, стр. 163–174 и 180–185.
// Модели используют боевой профиль своего типа. Установленные опции
// входят в цену, свободные слоты и ёмкость зависят от комплектации.
const quality={low:'Низкое',normal:'Стандартное',high:'Отличное'}
const folding='Можно скрыть в сложенном виде. Сложить или разложить можно без действия.'
const twoBarrels={mag:2,mix:true,fixedMagazine:true}
const sealed={fixedMagazine:true,tip:'Одноразовое оружие. Тип боеприпасов выбирают при покупке. Извлечь патроны или перезарядить нельзя.'}
function flavors(caliber){
  return [
    ['basic','Базовые',20],['rubber','Резиновые',20],['piercing','Бронебойные',50],
    ['expanding','Экспансивные',50],['fire','Зажигательные',50]
  ].flatMap(([code,label,price])=>{
    if(caliber!=='slug')return [{code,label,price,prefilled:code+'.'+caliber}]
    const types=code==='basic'||code==='fire'?['slug','shot']:['slug']
    return types.map(type=>({code:code+'-'+type,label:label+(type==='shot'?' · дробь':' · жакан'),
      price,prefilled:code+'.'+type}))
  })
}

export function toggleOffers(offer,items){
  function group(model,rows){
    const {name:type,skill,dice,rof,mag,round,caliber}=items.get(model+'.normal')
    for(const [page,id,name,price,grade,extra={},variants] of rows){
      const details={model,skill,dice,rof,mag,round,caliber,sources:{interface:page},
        hands:['pistol','heavyPistol','veryHeavyPistol','smg','heavySmg'].includes(model)?1:2,
        concealable:['pistol','heavyPistol','smg'].includes(model),
        mountSlots:3,low:grade==='low',bonus:grade==='high'?1:0,...extra}
      const kind=model==='bow'?(extra.crossbow?'Арбалет':'Лук'):type
      const notes=[kind,quality[grade]+' качество']
      const {factoryNames,...factory}=factoryInfo(details)
      if(factoryNames)notes.push('В комплекте — '+factoryNames)
      if(details.mix)notes.push('Можно зарядить два разных боеприпаса и выбирать перед выстрелом.')
      if(details.fixedMagazine&&!variants)notes.push('Нельзя увеличить магазин.')
      if(extra.tip)notes.push(extra.tip)
      offer('toggle',id,name,price,{...details,...factory,tip:notes.join(' · ')},variants)
    }
  }
  group('pistol',[
    [163,'streetmaster','Dai Lung Streetmaster',20,'low'],
    [163,'escapePlan','План побега Файсала (Faisal’s Escape Plan)',60,'low',
      {tip:'Выдерните защёлку без действия и бросьте пистолет как дымовую гранату до конца хода. Оружие, патроны и модули будут уничтожены.'}],
    [163,'federatedX9','Federated Arms X-9mm',50,'normal'],
    [164,'avenger','Militech Avenger',100,'high'],
    [164,'nomad357','Nomad .357 Magnum',150,'normal',{factory:['extended']}],
    [164,'towa12','Полицейский пистолет Towa Type-12',550,'high',{factory:['smartLink'],mag:6,fixedMagazine:true}]
  ])
  group('heavyPistol',[
    // В описании 500 eb, в таблице и общем каталоге 50 eb.
    [164,'daiMagnum','Dai Lung Magnum',50,'low'],
    [164,'midnightDefender','GunMart Midnight Defender',550,'low',{factory:['nightSight']}],
    [164,'sheriff','Militech Sheriff',200,'high',{mag:6,fixedMagazine:true}],
    [164,'markII','Mustang Arms Mark II',600,'high',{factory:['extended']}],
    [164,'markIII','Mustang Arms Mark III',100,'normal'],
    [165,'cityhunterX','Nova Cityhunter X',500,'high']
  ])
  group('veryHeavyPistol',[
    [165,'convenience','Удобство Фейсала (Faisal’s Convenience)',20,'normal',
      {...sealed,tip:sealed.tip+' Для активации вытащите вкладку без действия.'},flavors('veryHeavy')],
    [165,'superChiefPlus','Federated Arms Super Chief Plus',50,'low'],
    [165,'boomerBuster','Militech Boomer Buster',500,'high'],
    [165,'bigGulp','Nomad Big Gulp',100,'high',twoBarrels],
    [166,'p35','Sternmeyer P-35',100,'normal'],
    [166,'p35Covert','Sternmeyer P-35 Covert',200,'normal',{factory:['silencer']}]
  ])
  group('smg',[
    [166,'minami','Arasaka Minami 10',500,'high'],
    [166,'minamiPMS','Arasaka Minami 10 P/M/S',600,'high',{factory:['silencer']}],
    [166,'cybermag','Dai Lung Cybermag 20',550,'low',{factory:['drumMag']}],
    [166,'techAssault','Federated Arms Tech-Assault III',50,'low'],
    [167,'miniGat','Militech Mini-Gat',100,'normal'],
    [167,'rodeo','Mustang Arms Rodeo',100,'low',{dice:3,autoMax:2,
      tip:'При автоогне дополнительно проверьте Короткоствольное оружие против СЛ 15 без действия. При успехе максимум ×3, иначе ×2.'}]
  ])
  group('heavySmg',[
    [167,'cityReaper','Chadran Arms City Reaper',50,'low'],
    [167,'uz2045','IMI UZ 2045 Pro',600,'normal',{factory:['smartLink']}],
    [167,'viper','Militech Viper',500,'high'],
    [167,'smg21','Sternmeyer SMG-21',100,'normal'],
    [167,'hiddenCougar','Sanroo Hello Cutie Hidden Cougar',500,'high',{mag:11,fixedMagazine:true,concealable:true}],
    [167,'happyDancer','Sanroo Hello Cutie Happy Dancer',500,'high',{tip:'Пищит при каждом выстреле.'}]
  ])
  group('shotgun',[
    [168,'rapidAssault','Arasaka Rapid Assault',500,'normal'],
    [168,'onlyChance','Последний шанс Фейсала (Faisal’s OnlyChance)',20,'low',sealed,flavors('slug')],
    [168,'homeDefender','GunMart Home Defender',100,'low'],
    [168,'bulldog','Militech Bulldog',1000,'high'],
    [168,'deathstalker','Mustang Arms Deathstalker',600,'normal',{factory:['hypoBayonet']}],
    [169,'electroMag','SlamDance ElectroMag',500,'normal',{mountSlots:2,caliber:'magnetic',round:'Магнитные патроны',
      tip:'Один и тот же магнитный патрон можно выстрелить как жакан или дробь.'}]
  ])
  offer('ammo','magnetic','Магнитные патроны SlamDance ElectroMag',10,{sources:{interface:169},caliber:'magnetic',pack:10},[
    {code:'basic',label:'Базовые',ammoType:'basic'},{code:'fire',label:'Зажигательные',price:100,ammoType:'fire'}
  ])
  group('assault',[
    [169,'jungleReaper','Chadran Arms Jungle Reaper',100,'low'],
    [169,'binary','Darra Polytechnic Binary',1000,'normal',{factory:['subLauncher']}],
    [169,'militechDragon','Militech Dragon',1000,'high'],
    [169,'ronin','Militech Ronin',500,'normal'],
    [169,'hyperlight','Militech Ronin Hyperlight Assault',600,'high',{dice:4,factory:['extended']}],
    [170,'m95a4','Sternmeyer M-95A4 Assault Weapon',1600,'high',{factory:['drumMag','scope']}]
  ])
  group('sniper',[
    [170,'wss','Снайперская система Arasaka WSS',1000,'high'],
    [170,'kodiakHunter','Everest VentureWare Kodiak Hunter',100,'high',
      {mag:3,fixedMagazine:true,tip:'Между выстрелами потратьте действие, чтобы передёрнуть затвор.'}],
    [170,'snipeStarr','GunMart Snipe-Starr',100,'low',{mountSlots:1}],
    [170,'ninjaSniper','Militech Ninja Sniper',600,'normal',{factory:['silencer']}],
    [170,'nomadLong','Длинноствольная винтовка Кочевников (Nomad Long Rifle)',500,'normal'],
    [170,'towaKai','Towa Type-00-Kai',1500,'high',{factory:['smartLink']}]
  ])
  group('bow',[
    [170,'origami','Arasaka Origami',200,'normal',{crossbow:false,concealable:true,tip:folding}],
    [171,'bearcat','Eagletech Bearcat',500,'high',{crossbow:false}],
    [171,'tigercat','Eagletech Tigercat',1000,'high',{crossbow:false,factory:['smartLink']}],
    [171,'tomcat','Eagletech Tomcat',100,'normal',{crossbow:false}],
    [171,'hawksEye','GunMart Hawk’s Eye',100,'low',{crossbow:false,concealable:true,tip:folding}],
    [171,'sherwood','GunMart Sherwood',50,'low',{crossbow:false}],
    [171,'arbelest','Eagletech Arbelest',1000,'high',{crossbow:true,factory:['smartLink']}],
    [171,'scorpion','Eagletech Scorpion',500,'high',{crossbow:true}],
    [171,'stryker','Eagletech Stryker',100,'normal',{crossbow:true}],
    [171,'mountaineer','Everest VentureWare Mountaineer',200,'normal',{crossbow:true,factory:['grappleMount']}],
    [172,'gunMartHunter','GunMart Hunter',50,'low',{crossbow:true}],
    [172,'midnightHunter','GunMart Midnight Hunter',550,'low',{crossbow:true,factory:['nightSight']}]
  ])
  group('launcher',[
    [172,'portaMorta','GunMart Porta-Morta',600,'low',{factory:['drumMag']}],
    [172,'miniGrenade','Militech Mini-Grenade',500,'normal'],
    [172,'typeG','Towa Manufacturing Type-G',100,'low'],
    [172,'typeG2','Towa Manufacturing Type-G*2',500,'normal',twoBarrels],
    [173,'type18','Tsunami Arms Type-18',1000,'high'],
    [173,'type18S','Tsunami Arms Type-18-S',1500,'high',{factory:['smartLink']}]
  ])
  group('rocket',[
    [173,'hela','MetaCorp Hela Smart Launcher',1000,'normal',{factory:['smartLink']}],
    [173,'hotshot','Militech Hotshot L-ATGM',1000,'high'],
    [173,'starshot','Militech Starshot L-ATGM-N',1500,'high',{factory:['nightSight']}],
    [173,'militechUrban','Militech Urban',500,'normal'],
    [173,'typeR','Towa Manufacturing Type-R',100,'low'],
    [174,'typeR2','Towa Manufacturing Type-R*2',500,'normal',{...twoBarrels,tip:'Перезарядка требует двух действий за два хода.'}]
  ])
}
