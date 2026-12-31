import {catalog} from './cp2020-market.js'
import {vehicleProfile} from './cp2020-transport.js'

// Порядок внутри каждого атласа — слева направо, сверху вниз.
// Имена сюжетов не зависят от порядка выдачи, закладок и перевода названий.
const pictures=new Map()
function atlas(sheet,names,columns=4){
  const rows=names.length/columns
  names.forEach((name,i)=>{
    const x=i%columns*100/(columns-1),y=Math.floor(i/columns)*100/(rows-1)
    pictures.set(name,`<span class="cpArt cpArt-${sheet}" style="--x:${x}%;--y:${y}%" aria-hidden="true"></span>`)
  })
}

const covers=['crew','repair','dice','case','london','stocks','strip','rail','snow','skyline','stage','freeway']
atlas('index-west',covers.slice(0,6),2)
atlas('index-east',covers.slice(6),2)
atlas('roles',[
  'solo','rockerboy','netrunner','media',
  'nomad','fixer','cop','corporate',
  'techie','medtech','pilot','avatar'
])
atlas('skills',[
  'study','speech','eye','deal',
  'style','dance','jump','karate',
  'shadow','lock','guitar','camera',
  'plant','science','compass','paint'
])
atlas('rules',[
  'file','life','credit','watch',
  'luck','fame','strength','boxing',
  'pulse','aid','trauma','surgery',
  'drugs','lab','limb','sculpting'
])
atlas('equipment',[
  'vest','helmet','jacket','fireSuit',
  'pack','tools','radio','recorder',
  'binoculars','security','terminal','stereo',
  'leather','shades','briefcase','crate'
])
atlas('cyberware',[
  'optic','audio','neural','implant',
  'arm','leg','hand','fingers',
  'exo','plates','tattoo','dna',
  'memory','reflex','chip','plugs'
])
atlas('net',[
  'deck','network','fortress','cube',
  'hammer','key','watchdog','radar',
  'bolt','cloak','shield','dragon',
  'glitch','control','demon','duel'
])
atlas('transport',[
  'car','sport','motorcycle','truck',
  'plane','aerodyne','rotor','blimp',
  'boat','train','taxi','bus',
  'parking','pad','loader','snowmobile'
])
atlas('range',[
  'arcade','raygun','emitter','blaster',
  'stunner','laser','telescope','trunk',
  'target','range','bow','foil',
  'katana','ammo','scope','barrier'
])
atlas('museum',[
  'pocket','pistol','revolver','heavy',
  'compact','smg','rifle','shotgun',
  'hunting','cannon','grenade','shells',
  'knife','axe','baton','holster'
])
atlas('venues',[
  'club','bar','noodles','dining',
  'hotel','capsule','apartment','penthouse',
  'cinema','mall','market','grocery',
  'electronics','books','clinic','tv'
])
atlas('lifestyle',[
  'boots','suit','fashion','jewelry',
  'mask','phone','press','ticket',
  'ration','burger','fish','pizza',
  'beer','whisky','cocktail','soda'
])
atlas('city',[
  'italy','northside','hall','eastside',
  'marina','pier','hills','plaza',
  'bank','hospital','downtown','stadium',
  'campus','park','japan','china'
])
atlas('bay',[
  'studio','casino','ruin','port',
  'mansion','fair','navy','suburb',
  'factory','map','airport','warehouse',
  'church','gallery','patrol','rain'
])
atlas('business',[
  'briefing','contract','calculator','shares',
  'cargo','board','exchange','ballot',
  'office','court','visa','courier',
  'mixer','concert','backstage','tourbus'
])
atlas('street',[
  'crown','redDot','brain','cleaver',
  'beret','scarf','sledge','planet',
  'penguin','theatre','palm','clown',
  'feathers','tiger','knight','graffiti'
])
atlas('britain',[
  'bridge','flood','estates','pub',
  'bristol','smog','liverpool','manchester',
  'edinburgh','glasgow','belfast','coast',
  'fields','wales','highlands','caravan'
])
atlas('europe',[
  'paris','marseille','amsterdam','brussels',
  'frankfurt','munich','berlin','hamburg',
  'madrid','barcelona','lisbon','rome',
  'milan','athens','istanbul','islands'
])
atlas('east',[
  'warsaw','prague','budapest','village',
  'adriatic','checkpoint','kyiv','assembly',
  'copenhagen','fjord','stockholm','domes',
  'moscow','petersburg','geothermal','morocco'
])
atlas('frontier',[
  'weather','tundra','deering','trailer',
  'nome','mine','bushplane','tent',
  'parka','goggles','vegas','motel',
  'junction','roulette','desert','booth'
])
atlas('chrome',[
  'lungs','voice','heart','mesh',
  'nanobot','joint','fiber','faceplate',
  'claws','fangs','snake','knuckles',
  'grapple','multitool','mount','light'
])
atlas('chips',[
  'chipStyle','chipMoney','chipBio','chipScience',
  'chipWorld','chipMusic','chipLock','chipPower',
  'chipDrive','chipFlight','chipAim','chipMelee',
  'chipTools','chipAid','chipMind','chipPolice'
])

const skills={
  grooming:'style',wardrobe:'style',endurance:'strength',strengthFeat:'strength',swimming:'jump',
  interrogation:'speech',intimidation:'solo',oratory:'speech',resist:'strength',streetwise:'fixer',
  humanPerception:'eye',interview:'media',leadership:'speech',seduction:'style',social:'deal',
  persuasion:'deal',perform:'stage',culture:'paint',accounting:'calculator',anthropology:'life',
  awareness:'eye',biology:'plant',botany:'plant',chemistry:'lab',composition:'guitar',
  diagnose:'pulse',education:'study',expert:'study',gambling:'luck',geology:'science',
  hideEvade:'shadow',history:'life',language:'speech',librarySearch:'study',math:'science',
  physics:'science',programming:'cube',shadowTrack:'shadow',stockMarket:'stocks',
  systemKnowledge:'avatar',teaching:'study',survival:'compass',zoology:'plant',
  archery:'bow',athletics:'jump',brawling:'boxing',dance:'dance',dodge:'jump',driving:'freeway',
  fencing:'foil',handgun:'pistol',heavyWeapons:'cannon',melee:'baton',rifle:'hunting',smg:'smg',
  martialArts:'karate',motorcycle:'motorcycle',heavyMachinery:'loader',pilotRotor:'rotor',
  pilotFixed:'pilot',pilotDirigible:'blimp',pilotAV:'aerodyne',
  stealth:'shadow',aeroTech:'plane',avTech:'aerodyne',basicTech:'repair',cryotank:'limb',
  cyberdeckDesign:'deck',cyberTech:'arm',disguise:'style',electronics:'repair',
  electronicSecurity:'lock',firstAid:'aid',forgery:'file',gyroTech:'rotor',paint:'paint',
  photoFilm:'camera',pharmaceuticals:'lab',pickLock:'lock',pickPocket:'shadow',playInstrument:'guitar',
  demolitions:'barrier',weaponsmith:'tools'
}
const rules={
  budget:'file',career:'crew',pickup:'study',training:'strength',lifepath:'life',income:'credit',
  living:'calculator',cityRates:'taxi',fashion:'fashion',housing:'capsule',services:'courier',
  check:'dice',reputation:'fame',fumble:'dice',luck:'luck',initiative:'watch',movement:'jump',
  difficulties:'tools',duration:'watch',round:'watch',ambush:'shadow',
  boosters:'reflex',chipset:'chip',chipOptions:'chipMind',connectors:'plugs',recognition:'optic',
  customRole:'file',customSkill:'study',languages:'speech',
  familyHistory:'life',lifeEvents:'dice',relationships:'deal',sponsor:'contract',
  npc:'file',teams:'crew',session:'briefing',encounters:'eastside',
  humanity:'avatar',body:'strength',wounds:'pulse',saves:'pulse',care:'aid',drugs:'drugs',
  pharmacy:'lab',trauma:'trauma',medicalBill:'credit',bodyBank:'limb',sculpting:'sculpting',
  surgery:'surgery',armor:'vest',hit:'target',cover:'barrier',shooting:'range',ammo:'ammo',automatic:'smg',
  shotgun:'shotgun',area:'grenade',scatter:'dice',vehicle:'car',collision:'freeway',
  melee:'boxing',martialArts:'karate',parry:'foil',
  net:'netrunner',netCombat:'duel',ldl:'network',fortress:'fortress',demons:'demon',
  netEffects:'glitch',software:'cube',virtual:'avatar'
}

const programs={
  'Вторжение':'hammer','Расшифровка':'key','Обнаружение / Тревога':'radar',
  'Анти-системный':'bolt','Уклонение / Скрытность':'cloak','Защита':'shield',
  'Анти-ЛЁД':'dragon','Анти-личностные':'glitch','Контроллер':'control','Утилиты':'cube',
  'Демон':'demon','Замаскированный ANTI-IC':'watchdog','Антипользовательские':'glitch',
  'Демон / Анти-IC':'demon','Анти-IC против Vampyre':'shield'
}
const gear={
  'Лёгкие пистолеты':'pocket','Средние пистолеты':'pistol','Тяжёлые пистолеты':'heavy',
  'Очень тяжёлые пистолеты':'heavy','Пистолеты':'pistol','Лёгкие пистолеты-пулемёты':'compact',
  'Средние пистолеты-пулемёты':'smg','Тяжёлые пистолеты-пулемёты':'smg','Пистолеты-пулемёты':'smg',
  'Штурмовые винтовки':'rifle','Дробовики':'shotgun','Тяжёлое вооружение':'cannon',
  'Экзотическое оружие':'blaster','Оружие ближнего боя':'katana','Боеприпасы':'ammo',
  'Оружейные опции':'holster','Аксессуары для оружия':'scope','Гранаты':'grenade','Специальное оружие':'trunk',
  'Броня для тела':'vest','Особая экипировка':'exo','Мода':'fashion','Инструменты':'tools',
  'Личная электроника':'stereo','Системы данных':'terminal','Связь':'radio','Наблюдение':'binoculars',
  'Безопасность':'security','Медицина':'aid','Банк Тел':'limb','Бодискульптинг':'sculpting',
  'Препараты':'drugs','Фэшн-оснащение':'tattoo','Нейро-оснащение':'neural','Импланты':'implant',
  'Биоимпланты':'dna','Кибероружие':'hand','Кибероптика':'optic','Кибер-аудио':'audio',
  'Кибер-конечности':'arm','Кисти рук и ступни':'hand','Встраиваемые элементы':'arm',
  'Кибероружие дальнего боя':'mount','Линейные рамы':'exo','Нательные пластины':'plates',
  'Чипы памяти':'memory','Рефлексные чипы':'reflex','Связь и офис':'briefcase',
  'Оборудование Нетраннера':'deck','Бронированная одежда':'jacket','Походное снаряжение':'pack',
  'Звук и видео':'stereo','Огнеупорная одежда':'fireSuit','Спецснаряжение':'crate',
  'Стальные доспехи':'plates','Киберконечности':'arm','Покрытия киберкисти':'hand',
  'Киберпальцы':'fingers','Боевые опции киберконечностей':'arm','Память':'memory',
  'Нейроинтерфейсы':'neural','Биомодификации':'dna','Кибераудио':'audio','Встроенное оружие':'arm',
  'Киберчипы':'chip','Биотехнологии':'dna','Еврокарты':'credit','В дорогу':'pack',
  'Городские услуги':'file','Парковки':'parking','Посадочные площадки':'pad',
  'Выживание':'snow','Образ жизни':'phone','Развлечения':'cinema','Мебель':'apartment',
  'Бакалея':'ration','Жильё':'apartment','Бытовые товары':'grocery','Мода и аксессуары':'fashion',
  'Услуги':'deal','Пресса':'press','Еда и напитки':'noodles','Расходы в Европе':'apartment',
  'Снаряжение':'mask','Напитки':'cocktail','Билеты':'ticket'
}

// Конкретные предметы внутри одной группы могут выглядеть совсем по-разному.
const items={
  'g-hi-profile':'camera',
  'w-derringer':'pocket','w-barrett-arasaka':'hunting','w-winchester-m70':'hunting',
  'w-caws':'shotgun','uk-double-barrel':'shotgun','uk-sawed-off':'shotgun','uk-caws-11':'shotgun',
  'w-microwaver':'emitter','w-militech-laser':'laser','w-militech-taser':'stunner',
  'w-enertex-akm':'raygun','w-tomcat':'bow','w-stryker':'bow','w-arrows':'bow','w-bolts':'bow',
  'w-grenade':'grenade','w-c6':'trunk','w-mine':'barrier','w-ka-f253':'fireSuit','w-fuel':'crate',
  'w-battleglove':'hand','w-club':'baton','w-tonfa':'baton','w-knife':'knife','w-monoknife':'knife',
  'w-folding-knife':'knife','w-axe':'axe','w-brass-knuckles':'boxing','w-shuriken':'target',
  'w-sledgehammer':'tools','w-chainsaw':'tools','w-silencer':'trunk','w-micro-grenades':'grenade',
  'cb-super-chief':'revolver','cb-malorian-3516':'heavy','cb-stundart':'stunner','cb-mini-gat':'compact',
  'cb-dcr-frag':'grenade','cb-dcr-at':'grenade','cb-black-zap':'hand','cb-apex':'security',
  'uk-spitfire':'heavy','uk-spitfire-sas':'heavy','uk-sternmeyer-35':'heavy','uk-plas-9':'pocket',
  'a-heavy-leather':'leather','a-steel-helmet':'helmet','a-nylon-helmet':'helmet','a-metalgear':'plates',
  'a-light-jacket':'jacket','a-medium-jacket':'jacket','a-heavy-jacket':'jacket','a-clothes':'style',
  'g-smartglasses':'shades','g-mirrorshades':'shades','g-glasses':'shades','g-contacts':'eye',
  'g-goggles':'shades','g-tech-scanner':'terminal','g-data-chip':'chip','g-compass':'compass',
  'g-light-amplifier':'scope','g-ir-glasses':'shades','g-ir-lamp':'telescope','c-teleoptics':'telescope',
  'g-recorder':'recorder','g-video-tape':'recorder','g-camera':'camera','g-video-camera':'camera',
  'g-guitar':'guitar','g-keyboard-instrument':'stage','g-drums':'stage','g-pocket-tv':'terminal',
  'g-amplifier':'mixer','g-house':'suburb','g-hospital':'hospital','gw-cetaen':'cargo','nw-patrol':'patrol',
  'g-cybermodem':'deck','g-cell-modem':'deck','g-interface-cable':'plugs','g-low-impedance':'plugs',
  'g-electrodes':'neural','g-key-lock':'lock','g-card-lock':'lock','g-voice-lock':'lock',
  'cb-smartlock':'lock','cb-smartlock-guard':'lock','g-id-card':'credit','g-line-tap':'radio',
  'g-cryo':'limb','g-cloned-limb':'limb','g-surgery':'surgery','g-medical-scanner':'pulse','g-analyzer':'lab',
  'c-biomonitor':'pulse','c-watch':'watch','c-shift-lenses':'optic','c-techhair':'style',
  'c-interface-plugs':'plugs','c-kerenzikov':'reflex','c-sandevistan':'reflex','c-grafted-muscle':'strength',
  'c-tactile-boost':'fingers','c-modem-link':'deck','c-vehicle-link':'car','c-smartgun-link':'target',
  'c-machine-link':'loader','c-dataterm-link':'terminal','c-chip-sockets':'chip',
  'c-muscle-bone-lace':'fiber','c-skinweave':'mesh','c-nanosurgeons':'nanobot',
  'c-nasal-filters':'mask','c-gills':'lungs','c-oxygen':'lungs','c-subdermal-armor':'mesh',
  'c-motion-detector':'radar','c-chemical-analyzer':'lab','c-voice-synth':'voice','c-audiovox':'voice',
  'c-scratchers':'claws','c-vampires':'fangs','c-rippers':'claws','c-wolvers':'claws',
  'c-big-knucks':'knuckles','c-slice-dice':'fingers','c-cybersnake':'snake',
  'cb-wat-drive':'memory','cb-voice-sample':'voice','cb-forked-tongue':'voice','cb-rebreathers':'lungs',
  'cb-decentralized-heart':'heart','cb-pacesetter':'heart','cb-pacesetter-2000':'heart',
  'cb-wearman-ii':'stereo','cb-e-monitor':'pulse','cb-antiplague':'nanobot','cb-lifesaver':'mesh',
  'eu-bio-ref':'reflex','eu-bio-body':'strength','eu-bio-attr':'sculpting','eu-bio-ma':'jump',
  'eu-bio-oxygen':'lungs','eu-bio-skin':'mesh','eu-bio-endurance':'strength','eu-bio-trauma':'pulse',
  'eu-bio-memory-1':'brain','eu-bio-memory-2':'brain','eu-bio-memory-3':'brain',
  'c-color-shift':'eye','c-targeting-scope':'target','c-display':'terminal','c-micro-optics':'scope',
  'c-antidazzle':'shades','c-low-light':'binoculars','c-thermograph':'radar',
  'c-eye-video':'tv','c-eye-camera':'camera','cb-optishields':'shades','cb-video-imager':'terminal',
  'cb-camera-transmitter':'security','cb-times-square-plus':'terminal','cb-times-square-upgrade':'cube',
  'c-radio-link':'radio','c-phone-link':'phone','c-scrambler':'glitch','c-bug-detector':'radar',
  'c-sound-editor':'mixer','c-wearman':'stereo','c-radar-detector':'radar','c-tracker':'map',
  'c-tight-beam':'network','c-radio-scanner':'radio','c-micro-recorder-link':'recorder','c-digital-recorder-link':'plugs',
  'c-digital-recorder':'recorder','c-av-recorder':'recorder','c-radar':'radar','c-sonar':'radar',
  'c-cyberleg':'leg','c-leg-holster':'leg','cb-skate-feet':'leg','cb-psiberstuff-hand':'hand',
  'c-quick-change':'joint','c-hydraulics':'joint','c-myomar':'fiber','c-reinforced-joints':'joint',
  'c-emp-shield':'shield','c-realskinn':'mesh','c-limb-armor':'plates','c-cowl':'helmet','c-faceplate':'faceplate',
  'c-ripper-hand':'claws','c-hammer-hand':'knuckles','c-tool-hand':'multitool','c-grapple-hand':'grapple',
  'c-extending-hand':'joint','c-spike-hand':'knuckles','c-modular-hand':'fingers',
  'c-limb-av':'recorder','c-limb-modem':'deck','c-limb-cell-modem':'deck','c-limb-video':'tv',
  'c-tech-scanner':'terminal','c-capacitor-laser':'laser','c-popup-gun':'pistol',
  'cb-digits-lockpick':'multitool','cb-digits-lightpen':'light','cb-digits-light':'light',
  'cb-digits-shears':'multitool','cb-flashbulb':'light','cb-tazer-grip':'knuckles',
  'cb-flail':'grapple','cb-whip':'grapple','cb-gas-jet':'mount','cb-sliver-arm':'mount',
  'c-limb-camera':'camera','c-limb-recorder':'recorder','c-limb-display':'terminal','c-optic-mount':'optic',
  'cb-mapmaker':'compass','cb-navstar':'compass','cb-newsdeck':'camera','cb-datatel-radio':'radio',
  'c-chip-grooming':'chipStyle','c-chip-wardrobe':'chipStyle','c-chip-accounting':'chipMoney',
  'c-chip-anthropology':'chipWorld','c-chip-biology':'chipBio','c-chip-botany':'chipBio',
  'c-chip-chemistry':'chipScience','c-chip-education':'chipMind','c-chip-geology':'chipScience',
  'c-chip-history':'chipWorld','c-chip-language':'chipWorld','c-chip-math':'chipScience',
  'c-chip-physics':'chipScience','c-chip-stock-market':'chipMoney','c-chip-survival':'chipWorld',
  'c-chip-zoology':'chipBio','c-chip-reminder':'chipMind','c-chip-archery':'chipAim',
  'c-chip-dance':'chipMusic','c-chip-driving':'chipDrive','c-chip-fencing':'chipMelee',
  'c-chip-handgun':'chipAim','c-chip-heavy-weapons':'chipAim','c-chip-martial-arts':'chipMelee',
  'c-chip-melee':'chipMelee','c-chip-motorcycle':'chipDrive','c-chip-heavy-machinery':'chipDrive',
  'c-chip-pilot-rotor':'chipFlight','c-chip-pilot-fixed':'chipFlight','c-chip-pilot-dirigible':'chipFlight',
  'c-chip-pilot-av':'chipFlight','c-chip-rifle':'chipAim','c-chip-smg':'chipAim',
  'c-chip-aero-tech':'chipTools','c-chip-av-tech':'chipTools','c-chip-basic-tech':'chipTools',
  'c-chip-cryotank':'chipAid','c-chip-cyberdeck-design':'chipMind','c-chip-cyber-tech':'chipTools',
  'c-chip-demolitions':'chipPower','c-chip-disguise':'chipStyle','c-chip-electronics':'chipPower',
  'c-chip-electronic-security':'chipLock','c-chip-first-aid':'chipAid','c-chip-forgery':'chipLock',
  'c-chip-gyro-tech':'chipTools','c-chip-pharmaceuticals':'chipAid','c-chip-pick-lock':'chipLock',
  'c-chip-pick-pocket':'chipLock','c-chip-instrument':'chipMusic','c-chip-weaponsmith':'chipTools',
  'cb-chip-mo':'chipMind','cb-chip-courier':'chipLock','cb-chip-security-i':'chipLock',
  'cb-chip-security-ii':'chipLock','cb-chip-operative':'chipWorld','cb-chip-poser':'chipStyle',
  'cb-chip-poser-feedback':'chipStyle','cb-chip-photomemory':'chipMind','cb-chip-compression':'memory',
  'cb-chip-programmer':'terminal','cb-chip-mind-games':'chipMind','cb-chip-business':'chipMoney',
  'cb-chip-tourist':'chipWorld','cb-chip-space':'chipFlight','cb-chip-maximum-lover':'chipStyle',
  'cb-chip-stress':'chipMind','cb-chip-adrenaline':'chipPower','cb-chip-neural-feedback':'reflex',
  'cb-chip-ambidexterity':'chipMelee','cb-chip-independent':'chipMelee','cb-chip-death-trance':'chipAid',
  'cb-chip-backup':'memory','cb-chip-fish':'chipBio','cb-chip-visual-tech':'chipTools',
  'cb-chip-visual-corporate':'chipMoney','cb-chip-corporate-update':'chipMoney',
  'cb-chip-visual-police':'chipPolice','cb-chip-police-update':'chipPolice','cb-chip-police-terminal':'terminal',
  'cb-chip-visual-military':'chipAim','cb-chip-visual-military-old':'chipAim',
  'cb-chip-visual-rocker':'chipMusic','cb-chip-rocker-update':'chipMusic','cb-chip-visual-secretary':'chipStyle',
  'net-watchdog':'watchdog','net-bloodhound':'watchdog','net-pitbull':'watchdog','net-hellhound':'watchdog',
  'cb-guard-dog':'watchdog','cb-bulldog':'watchdog','net-firestarter':'bolt','net-hellbolt':'bolt',
  'net-wizards-book':'study','net-lottery':'luck','net-see-ya':'eye','net-hidden-virtue':'cloak',
  'net-deckcrash':'deck','net-virizz':'glitch','net-virus-15':'glitch','net-replicator':'duel',
  'net-armor':'plates','net-flak':'cannon','net-sword':'katana','net-brainwipe':'brain','net-knockout':'boxing',
  'net-jack-attack':'plugs','net-vid-master':'security','net-soundmachine':'mixer','net-open-sesame':'key',
  'net-hotwire':'car','net-news-at-8':'tv','net-home-phone':'phone','net-instant-replay':'recorder',
  'net-net-map':'network','net-gatekeeper':'fortress','net-padlock':'lock','net-electrolock':'key',
  'net-filelocker':'lock','net-file-packer':'file','net-backup':'memory','cb-smarteye':'optic',
  'cb-shiva-plugs':'plugs','cb-thundergod-control':'neural','cb-bell-modem':'deck','cb-bell-ir':'rotor',
  'cb-ambunaught':'trauma','cb-arasaka-riot-viii':'truck','cb-punknaught':'truck',
  'cb-pedicab':'taxi','cb-pedicab-ride':'taxi','cb-cab-hailer':'taxi',
  'g-dataterm':'terminal','g-account':'credit','g-insurance':'file','g-trauma-team':'trauma',
  'g-air':'mask','g-maglev':'train','g-taxi':'taxi','g-av-taxi':'aerodyne','g-cable-tv':'terminal',
  'nc-bus':'bus','nc-rail':'train','nc-taxi':'taxi','nc-av':'aerodyne','nc-fine':'parking','nc-tow':'truck',
  'nc-honda':'car','nc-luxus':'car','nc-omega':'car','nc-mileage':'freeway','nc-air-license':'pad',
  'nc-car-license':'car','nc-driver':'car','nc-print':'terminal','nw-goggles':'goggles','nw-twin-otter':'bushplane',
  'nw-arctic-clothes':'parka','nw-gloves':'parka','nw-arctic-dome':'tent','nw-sleeping-bag':'tent',
  'cb-ets-limo':'car','cb-ets-av4':'aerodyne','cb-ets-v22b':'rotor','uk-wales-transit':'bus',
  'eu-maglev':'train','eu-plane':'plane','eu-airship':'blimp','eu-bike':'motorcycle','eu-car':'car','eu-truck':'truck',
  'g-phone':'phone','g-mini-phone':'phone','g-jacket':'leather','g-shoes':'boots','g-jewelry':'jewelry',
  'g-mask':'mask','g-bag':'pack','g-sleeping-bag':'pack','g-cube':'capsule','g-clinic':'clinic',
  'g-intensive-care':'pulse','g-coffin':'capsule','g-hotel':'hotel',
  'g-tape-rental':'recorder','g-braindance':'avatar','g-live-show':'stage','g-fast-food':'burger',
  'g-drink':'whisky','g-restaurant':'dining','g-natural-food':'market',
  'cb-security-meals':'ration','cb-security-delivery':'grocery','cb-security-sensors':'security',
  'cb-security-safe':'lock','cb-triumph-tower':'penthouse','cb-triumph-optics':'optic',
  'cb-triumph-limb':'arm','cb-drifter':'freeway','cb-furniture':'apartment','cb-travel-bar':'bar',
  'cb-sleep':'capsule','cb-powergrid':'electronics','cb-continental':'dining','cb-clean-sweep':'security',
  'cb-cryochilled':'tattoo','cb-orbital-crystal':'jewelry','cb-icon-bomber':'leather','cb-icon-duster':'leather',
  'cb-gibson-plates':'plates','cb-takanaka-armor':'vest','cb-takanaka-case':'briefcase','cb-takanaka-sheath':'katana',
  'cb-takanaka-cologne':'style','cb-sycust-tattoo':'tattoo','cb-sycust-coating':'hand','cb-sycust-eye':'optic',
  'cb-sycust-operation':'surgery','cb-sycust-limblite':'arm','cb-sycust-processor':'neural','cb-sycust-chip':'chip',
  'cb-habit':'suit','cb-bodycure':'sculpting','cb-bodycure-pack':'sculpting',
  'uk-royal-room':'penthouse','uk-wales-board':'hotel','uk-royal-court':'hotel','uk-caesar':'hotel',
  'uk-filter-rent':'mask','uk-filter-deposit':'mask','uk-capsule':'ration','uk-pub':'pub','uk-basket':'fish',
  'uk-fish-chips':'fish','uk-pizza':'pizza','uk-ale':'beer','uk-lager':'beer','uk-cider':'beer',
  'uk-blend':'whisky','uk-single-malt':'whisky','uk-glenlivet':'whisky',
  'eu-cube':'capsule','eu-kibble':'ration','eu-soy':'ration','eu-cheap':'burger','eu-good':'noodles',
  'eu-luxury':'dining','eu-mobile':'phone','eu-credit':'credit','eu-debit':'credit',
  'eu-athens':'visa','eu-bonds':'shares','eu-medical':'aid','eu-trauma':'trauma',
  'nc-clinic':'clinic','nc-deposit':'cop','nc-today':'press','nc-ticket-0-3':'study','nc-ticket-1-3':'stadium',
  'nc-drink-1':'whisky','nc-drink-2':'whisky','nc-drink-5':'soda','nc-drink-6':'club',
  'nc-drink-7':'soda','nc-drink-8':'soda','nc-drink-9':'beer','nc-drink-11':'whisky'
}
const productLines={
  asf:'capsule',execuclean:'suit',baskin:'shadow',party:'club',williams:'apartment',
  united:'courier',allfood:'grocery',takanaka:'suit',bodyline:'tattoo'
}
function itemArt(e){
  const id=e.itemId
  if(items[id])return items[id]
  const [brand,line]=id.split('-')
  if(brand==='deck')return 'deck'
  if(brand==='cb'&&productLines[line])return productLines[line]
  if(id.endsWith('-boots')||id.endsWith('-shoes'))return 'boots'
  if(id.startsWith('w-ammo-')&&id.endsWith('-shotgun'))return 'shells'
  if(id.endsWith('-foot')||id==='c-heel-spike')return 'leg'
  if(e.group==='Оружие XX века'){
    const skill=e.fields['Навык']
    if(skill==='Пистолеты')return 'revolver'
    if(skill==='Винтовки')return 'rifle'
    return gear[skill]
  }
  if(e.group==='Программы')return programs[e.fields['Класс']]
  if(e.group==='Транспорт'){
    if(e.fields['Тип']==='Снегоход')return 'snowmobile'
    const model=vehicleProfile(catalog.get(id))
    if(model?.skill==='pilotFixed')return 'plane'
    if(model?.skill==='pilotAV')return 'aerodyne'
    if(model?.type==='other'||model?.type==='tilt')return skills[model.skill]
    return model?.type
  }
  return gear[e.group]
}

const districts={
  a1:'italy',a2:'northside',a3:'hall',a4:'eastside',a5:'marina',a6:'pier',
  b1:'hills',b2:'plaza',b3:'bank',b4:'hospital',b5:'downtown',b6:'stadium',
  c1:'campus',c2:'park',c3:'japan',c4:'china',c5:'studio',c6:'casino',
  d:'ruin',e1:'port',f1:'mansion',g1:'fair',h1:'navy',i1:'suburb',j1:'factory'
}

// Ключи мест совпадают с номерами на карте. Если у места нет своей
// иллюстрации, оно сохраняет вид своего района.
const sites={
  a1:{
    1:'electronics',2:'terminal',3:'shadow',4:'style',5:'patrol',6:'dining',7:'clinic',8:'bank',
    9:'ticket',10:'security',11:'plane',12:'studio',13:'tv',14:'penthouse',15:'stocks',16:'dining',
    18:'paint',19:'strength',20:'bar',21:'credit',22:'surgery',23:'fashion',24:'plane',25:'sculpting',
    26:'ruin',27:'mansion'
  },
  a2:{
    1:'capsule',2:'warehouse',3:'press',4:'church',5:'range',6:'bar',7:'downtown',8:'market',
    9:'burger',10:'target',11:'aerodyne',12:'sport',13:'car',15:'ruin',16:'eastside',17:'mall',
    18:'repair',19:'market',20:'plaza',21:'arm',22:'security',23:'stereo',24:'parking',25:'electronics'
  },
  a3:{
    2:'court',3:'gallery',4:'books',5:'fashion',6:'jewelry',7:'hotel',8:'electronics',9:'dining',
    10:'church',11:'dining',12:'downtown',13:'deal',14:'books',15:'courier',16:'press',17:'mall',
    18:'stocks',19:'noodles',20:'plaza',21:'contract',22:'train',23:'bank'
  },
  a4:{
    1:'office',2:'lab',3:'club',4:'truck','4a':'warehouse','4b':'crate',5:'guitar',6:'bar',
    7:'warehouse',8:'stereo',9:'plaza','9a':'burger',10:'gallery',11:'press',12:'dining',
    13:'drugs',14:'cube',15:'bank',16:'car',17:'apartment',18:'cinema',19:'dining',
    '19a':'terminal','19b':'mall','19c':'market',20:'office',21:'casino',22:'hotel',23:'bank',
    24:'barrier',25:'books',26:'deal'
  },
  a5:{
    1:'truck',2:'ration',3:'press',4:'aid',5:'press',6:'suit',7:'trunk',8:'cargo',9:'office',
    10:'noodles',11:'ticket',12:'port',13:'bar',14:'car',15:'limb'
  },
  a6:{
    1:'burger',3:'tools',4:'port',5:'aerodyne',6:'deal',7:'boat',8:'warehouse',9:'style',
    10:'market',11:'factory',12:'club',13:'arcade',14:'capsule',15:'guitar',16:'cargo'
  },
  b1:{
    1:'park',2:'strength',3:'church',5:'dining',6:'noodles',7:'gallery',8:'market',9:'apartment',
    10:'paint',11:'mall',12:'books',13:'gallery',14:'campus',15:'office',16:'hotel',17:'board',
    18:'paint','19a':'car','19b':'parking',20:'parking'
  },
  b2:{
    1:'dining',2:'office',3:'bar',4:'stocks',5:'terminal',6:'bank',7:'electronics',8:'tattoo',
    9:'club',10:'fashion',11:'cinema',12:'gallery',13:'burger',14:'mall',15:'map',16:'hotel',
    17:'apartment',18:'mall',19:'suit',20:'hotel',21:'park',22:'penthouse',23:'apartment',
    24:'penthouse',25:'ticket',26:'visa',27:'visa',28:'visa',29:'visa',30:'suburb',31:'arm',
    32:'chip',34:'tv',35:'network',37:'taxi',38:'truck'
  },
  b3:{
    3:'stocks',4:'plaza',5:'office',6:'hall',7:'visa',8:'hotel',9:'deal',10:'clinic',11:'hospital',
    12:'campus',13:'plaza',14:'factory',15:'plaza',16:'office',17:'tv',18:'plane',19:'board',20:'security'
  },
  b4:{
    1:'court',2:'bank',3:'courier',4:'hotel',5:'clinic',6:'guitar',7:'apartment',8:'bar',
    9:'bus',10:'parking',11:'board',12:'trauma',13:'club',14:'aid',15:'hotel',16:'implant',
    18:'network',19:'hotel',20:'lab'
  },
  b5:{
    1:'noodles',2:'apartment',3:'trauma',4:'strength',5:'fashion',6:'aid',7:'plant',9:'mall',
    10:'dining',11:'grocery',12:'factory',13:'burger',14:'press',15:'shadow',16:'apartment',17:'tools',
    18:'ruin',19:'hall',20:'bank',21:'court',22:'stocks',23:'hospital'
  },
  b6:{
    2:'mall','2-1a':'electronics','2-1b':'cinema','2-1c':'fashion','2-1d':'chip','2-1f':'suit',
    '2-1g':'fashion','2-1h':'jacket','2-1i':'fashion','2-1j':'boots','2-1k':'leather','2-1l':'style',
    '2-1m':'jacket','2-1n':'fashion','2-1o':'stereo','2-1p':'terminal','2-1q':'clinic','2-1r':'marina',
    '2-1s':'deal','2-2a':'arm','2-2b':'stereo','2-2c':'jewelry','2-2d':'books','2-2e':'terminal',
    '2-2f':'dice','2-2g':'guitar','2-2h':'cube','2-2i':'electronics','2-2j':'dna','2-2k':'ration',
    '2-2l':'credit','2-2m':'pack','2-2n':'apartment','2-2o':'drugs','2-2p':'pizza','2-2r':'shades',
    '2-2s':'avatar','2-3a':'market','2-3b':'apartment','2-3c':'tattoo','2-3d':'file','2-3e':'repair',
    '2-3f':'pistol','2-3g':'arcade','2-3i':'burger','2-3k':'noodles','2-3l':'burger','2-3m':'grocery',
    '2-3n':'market','2-3o':'fish','2-3p':'soda','2-3q':'jewelry','2-3r':'security','2-3s':'suit'
  },
  c1:{
    1:'office',3:'lab',4:'science',7:'books',8:'clinic',9:'crew',11:'study',12:'books',13:'stage',
    14:'apartment',15:'grocery',16:'market',17:'fashion',18:'burger',19:'books',20:'lock',
    21:'drugs',22:'bar',23:'cinema',24:'noodles',25:'style',26:'hospital',27:'apartment',28:'downtown',29:'apartment'
  },
  c2:{4:'barrier',5:'bus',6:'taxi'},
  c3:{1:'stage',2:'park',5:'stocks',6:'plaza',7:'mall',8:'office',9:'bank',10:'hotel',11:'fashion'},
  c4:{
    1:'patrol',2:'stadium',3:'office',4:'hotel',5:'parking',6:'bank',7:'train',8:'apartment',9:'park',
    10:'karate',11:'crate',12:'hotel',13:'car','13b':'pad',14:'aerodyne',15:'drugs',16:'market',
    17:'sculpting',18:'arcade',19:'dining'
  },
  c5:{
    1:'office',2:'camera',4:'tv',5:'warehouse',6:'crate',7:'terminal',8:'radio',9:'church',
    10:'heavy',11:'club',12:'apartment'
  },
  c6:{
    1:'lab',2:'warehouse',3:'hotel','3b':'parking',4:'marina',6:'gallery',7:'crate',8:'cinema',
    9:'dining',10:'apartment',11:'penthouse',12:'office',13:'factory',14:'dining',15:'network'
  },
  e1:{1:'factory',3:'factory'},g1:{1:'mansion',2:'penthouse',4:'plaza'},
  h1:{1:'suburb',3:'rotor',4:'cannon'},j1:{2:'dna',3:'electronics',4:'range'}
}

const city={
  entry:'skyline',map:'map',services:'hall',clubs:'club',tickets:'ticket',parking:'parking',
  terminal:'terminal',nodes:'network',messages:'press',security:'security',threat:'barrier',forces:'patrol',
  'flash-california':'marina','flash-roads':'freeway','flash-air':'airport','flash-ferry':'boat',
  'flash-bus':'bus','flash-rail':'train','flash-schools':'campus','flash-museums':'gallery',
  'flash-outdoors':'park','flash-hotels':'hotel','flash-rooms':'capsule','flash-rentals':'taxi',
  'flash-civic':'court','flash-consuls':'visa','flash-help':'aid','flash-food':'dining',
  'flash-plaza':'plaza','flash-lunch':'noodles','flash-shops':'mall','flash-tech':'electronics',
  'flash-services':'courier','history-city':'downtown','history-war':'ruin','history-america':'map',
  'history-weather':'rain','history-towns':'suburb','history-people':'life','history-elite':'penthouse',
  'history-corporates':'suit','history-movers':'office','history-edge':'crew','history-mall':'mall',
  'history-beavers':'suburb','history-street':'eastside',gangs:'graffiti',
  'gang-black-queens':'crown','gang-wild-things':'redDot','gang-brainiacs':'brain',
  'gang-slaughterhouse':'cleaver','gang-back-alley-brawlers':'beret','gang-djs':'scarf',
  'gang-maelstrom':'sledge','gang-silver-slash':'planet','gang-philharmonic-vampires':'penguin',
  'gang-juilliard':'theatre','gang-sacred-blades':'palm','gang-bozos':'clown','gang-voodoo-boys':'feathers',
  'gang-brady-bunch':'tv','gang-red-chrome-legion':'boots','gang-steel-slaughterers':'guitar',
  'gang-gilligans':'boat','gang-kennedys':'suit','gang-warriors-heart':'karate','gang-piranhas':'club',
  'gang-inquisitors':'strength','gang-willow-sisters':'sculpting','gang-second-coming':'church',
  'gang-blood-and-tears':'tattoo','gang-tyger-claws':'tiger','gang-sinners-and-saints':'mixer',
  'gang-golden-knights':'knight','gang-arzin-tainon':'arm','gang-death-at-noon':'ruin',
  'gang-edison':'repair','gang-fangs-of-justice':'court','gang-western-stars':'revolver',
  'gang-jack-the-ripper':'shadow','gang-valentinos':'style','gang-wharf-rats':'pier','gang-individuals':'fame'
}
function nightCityArt(id){
  if(id.startsWith('zone-'))return districts[id.slice(5)]
  if(id.startsWith('site-')){
    const [,zone,no,unit]=id.split('-')
    const area=sites[zone]
    return (unit&&area?.[no+'-'+unit])||area?.[no]||districts[zone]
  }
  return city[id]
}

const guides={
  world:{
    timeline:'watch',regions:'map',wars:'duel',orbit:'planet',city:'downtown',law:'court',
    permits:'holster',fuel:'fields',slang:'speech',nomads:'caravan',clubs:'guitar',screamsheets:'recorder',
    companies:'board',contracts:'contract',exchange:'exchange',news:'camera',
    ebm:'electronics',zetatech:'chip',network54:'tv',orbital:'plane',microtech:'terminal',
    biotechnica:'dna',infocomp:'file',maf:'shares',wns:'press',petrochem:'factory',
    trauma:'trauma',worldsat:'radar',arasaka:'security',militech:'rifle'
  },
  uk:{
    entry:'visa',money:'credit',roads:'train',food:'pub',code:'court',convictions:'file',police:'patrol',
    wight:'tv',training:'strength',branches:'beret',press:'press',media:'media',music:'guitar',
    'south-wales-sprawl':'factory',london:'london','central-london':'bridge','east-end':'flood',
    'south-london':'estates','outer-london':'downtown',bristol:'bristol',birmingham:'smog',
    'cheshire-plains':'freeway',liverpool:'liverpool',manchester:'manchester','tyne-tees':'factory',
    'lanark-lothian':'estates',glasgow:'glasgow',edinburgh:'edinburgh',belfast:'belfast',
    devon:'coast',sussex:'boat','east-anglia':'flood',midlands:'fields',mercia:'barrier',
    wessex:'park',lindisfarne:'truck',lindsey:'smog','man-channel':'marina',northumbria:'fields',
    wales:'wales','north-wales':'wales','south-wales':'port','northern-ireland':'belfast',
    scotland:'edinburgh',lowlands:'glasgow',highlands:'highlands',islands:'coast',
    nomads:'caravan',spv:'plant','children-of-danu':'coast','stag-dancers':'caravan',longboats:'boat',
    'children-of-manannan':'pier',pendragon:'wales','crows-and-rats':'eastside','sacred-hoop':'nomad',
    'spiral-tribe':'club','triple-moon':'caravan','wild-hunt':'motorcycle',highwaymen:'freeway',
    'cheviot-clans':'highlands',restoration:'london','martial-council':'board',westminster:'ballot',
    ima:'fields',hilliard:'plaza',tourism:'bus',firm:'briefing',mafia:'deal','cosa-nostra':'suit',
    yakuza:'katana',triads:'china','south-american-syndicates':'cargo',gangs:'stadium',
    forces:'navy',regiments:'beret','special-forces':'rotor'
  },
  greenwar:{
    briefing:'corporate',contract:'contract',budget:'calculator',fee:'shares',company:'cargo',
    management:'board',value:'stocks',ownership:'deal',votes:'ballot',quote:'exchange'
  },
  vegas:{
    city:'vegas',civic:'hall',newton:'motel',junction:'junction',old:'factory',new:'plaza',
    glitter:'roulette',desert:'desert',combat:'ruin',frontier:'booth',map:'map'
  },
  europe:{
    entry:'visa',cards:'credit',residence:'file',travel:'train',lifepath:'life',rent:'apartment',law:'court',
    biotech:'dna',clinics:'clinic',upgrade:'arm',council:'ballot',secretariat:'board',finance:'bank',
    interpol:'patrol',trade:'cargo',defence:'navy',technology:'network',supply:'fields',
    'contact-kruger':'guitar','contact-de-tour':'speech','contact-hardenberg':'calculator',
    'contact-vogel':'beret','contact-touvier':'tv','contact-lutoslawska':'exchange',
    'contact-ocasek':'vest','contact-blaine':'chip',society:'penthouse',style:'suit',
    subcultures:'eastside',daily:'credit',education:'campus',entertainment:'concert',income:'credit',
    taxes:'calculator','sos-booth':'aid','corporate-homes':'mansion',
    'west-history':'rail',france:'rail',paris:'paris',marseille:'marseille',benelux:'brussels',
    netherlands:'amsterdam',amsterdam:'amsterdam',belgium:'brussels',brussels:'brussels',
    luxembourg:'bank','jan-man':'fixer',germany:'berlin',hanse:'cargo',daimler:'car',
    frankfurt:'frankfurt',munich:'munich','rhine-ruhr':'factory',berlin:'berlin',chemnitz:'estates',
    hamburg:'hamburg','chris-schumann':'helmet','south-history':'islands',spain:'madrid',madrid:'madrid',
    barcelona:'barcelona',seville:'dining',zaragoza:'train',tenerife:'islands',portugal:'lisbon',
    lisbon:'lisbon',coimbra:'campus',italy:'rome',milan:'milan',rome:'rome',naples:'marina',
    palermo:'islands',greece:'islands',athens:'athens',rhodes:'islands',turkey:'istanbul',
    istanbul:'istanbul',mediterranean:'islands','europa-sur':'port',
    poland:'ballot',warsaw:'warsaw',czechia:'board',prague:'prague',slovakia:'assembly',
    hungary:'court',budapest:'budapest',romania:'village',bulgaria:'factory',fragments:'checkpoint',
    bosnia:'checkpoint',serbia:'credit',croatia:'adriatic',slovenia:'highlands',
    uk:'london',london:'bridge',bristol:'bristol',ireland:'fields',dublin:'pub',
    scandinavia:'fjord',denmark:'copenhagen',norway:'fjord',stockholm:'stockholm',helsinki:'domes',
    iceland:'geothermal',greenland:'snow',russia:'factory',moscow:'moscow',petersburg:'petersburg',
    ukraine:'kyiv',belarus:'assembly',moldova:'fields','south-ussr':'checkpoint',africa:'morocco',
    edge:'crew',simnet:'avatar',jurisdiction:'court',pirates:'boat',methods:'repair',
    runners:'netrunner',spies:'shadow'
  },
  northwest:{
    start:'snow',bar:'bar',map:'map',weather:'weather',tundra:'tundra',deering:'deering',
    shishmaref:'trailer',nome:'nome',roads:'mine',air:'bushplane',ride:'snowmobile',
    winter:'tent',cold:'parka',optics:'goggles'
  },
  eurotour:{
    start:'stage',programme:'ticket',contract:'contract',staff:'backstage',press:'press',
    travel:'tourbus',show:'concert',stage:'mixer'
  }
}

export function cpCover(type){
  return `<span class="cover cpCover">${pictures.get(covers[type])}</span>`
}

function subject(e){
  const [,section,id]=e.key.split('/')
  if(section==='role')return id
  if(e.group==='Особая способность'||e.group==='Команда'||e.group==='Зацепки для ролей'||e.group==='Роли в Европе'){
    const role=e.related.find(key=>key.startsWith('cp2020/role/'))
    if(role)return role.slice('cp2020/role/'.length)
  }
  if(section==='skill')return skills[id]
  if(section==='rule')return rules[id]
  if(section==='item')return itemArt(e)
  if(section==='nightcity')return nightCityArt(id)
  return guides[section]?.[id]
}

export function cpArticleArt(entry){
  return pictures.get(subject(entry))||pictures.get(covers[entry.type])
}
