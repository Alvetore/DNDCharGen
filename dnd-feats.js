// 2024 feat-granted spells belong to their own source. A spell on a mark's
// expanded list is only an option until prepared or granted by Potent Dragonmark.
import {feats,spells} from './catalog.js'

const byNumber=new Map(feats.map(f=>[parseInt(f.id),f]))
const spellByName=new Map(spells.map(s=>[s.en,s]))
const fromList=text=>text?text.split('|').map(name=>spellByName.get(name)):[]
const markRules=[
  [439,[]],
  [440,['Расследование','Проницательность'],'Detect Magic|Detect Poison and Disease','See Invisibility','Detect Evil and Good|Identify|Detect Thoughts|Find Traps|Nondetection|Clairvoyance|Arcane Eye|Divination|Legend Lore'],
  [441,['Восприятие','Выживание'],"Hunter's Mark",'Locate Object','Faerie Fire|Longstrider|Locate Animals or Plants|Mind Spike|Clairvoyance|Speak with Plants|Locate Creature|Divination|Commune with Nature'],
  [442,['Природа','Обращение с животными'],'Animal Friendship|Speak with Animals','','Find Familiar|Command|Beast Sense|Calm Emotions|Beacon of Hope|Conjure Animals|Aura of Life|Dominate Beast|Awaken'],
  [443,['Медицина'],'Cure Wounds','Lesser Restoration','Healing Word|False Life|Arcane Vigor|Prayer of Healing|Aura of Vitality|Mass Healing Word|Aura of Life|Aura of Purity|Greater Restoration'],
  [444,['Убеждение'],'Purify Food and Drink|Unseen Servant','Calm Emotions','Goodberry|Sleep|Aid|Enhance Ability|Create Food and Water|Leomund’s Tiny Hut|Aura of Purity|Mordenkainen’s Private Sanctum|Hallow'],
  [445,['Тайная магия'],'Mending|Magic Weapon','','Identify|Tenser’s Floating Disk|Continual Flame|Spiritual Weapon|Conjure Barrage|Elemental Weapon|Fabricate|Stone Shape|Creation'],
  [446,['Атлетика','Акробатика'],'Misty Step','','Expeditious Retreat|Jump|Pass without Trace|Find Steed|Blink|Phantom Steed|Dimension Door|Freedom of Movement|Teleportation Circle'],
  [447,['История'],'Message|Comprehend Languages','Magic Mouth','Illusory Script|Command|Animal Messenger|Silence|Sending|Tongues|Arcane Eye|Confusion|Dream'],
  [448,['Проницательность','Восприятие'],'Shield','','Compelled Duel|Shield of Faith|Zone of Truth|Warding Bond|Protection from Energy|Counterspell|Death Ward|Guardian of Faith|Bigby’s Hand'],
  [449,['Скрытность','Выступление'],'Minor Illusion|Invisibility','','Silent Image|Disguise Self|Pass without Trace|Darkness|Major Image|Clairvoyance|Greater Invisibility|Hallucinatory Terrain|Mislead'],
  [450,['Акробатика'],'Thunderclap','Gust of Wind','Feather Fall|Fog Cloud|Shatter|Levitate|Sleet Storm|Wind Wall|Control Water|Conjure Minor Elementals|Conjure Elemental'],
  [451,['Расследование'],'Alarm|Mage Armor','Arcane Lock','Armor of Agathys|Sanctuary|Nystul’s Magic Aura|Knock|Magic Circle|Glyph of Warding|Mordenkainen’s Faithful Hound|Leomund’s Secret Chest|Antilife Shell']
].map(([id,skills,first,third,list])=>({id,name:byNumber.get(id).name,greater:byNumber.get(id+13).name,
  skills,first:fromList(first),third:fromList(third),list:fromList(list)}))
export const tempGrant=(d,amount)=>amount+(d.traits?.includes('Дар изобильного здоровья')?5:0)
export const dragonmark=(traits=[])=>markRules.find(m=>traits.includes(m.name))
export const markAbility=(h,mark)=>mark.id===439?2:[3,4,5].includes(h.choices.dragonmark)?h.choices.dragonmark:3
export function markCheck(traits,skill){
  const mark=dragonmark(traits)
  if(mark?.skills.includes(skill))return {mode:'die',value:traits.includes(mark.greater)?6:4,name:mark.name}
}
const gifts=new Map([
  [395,'Beast Sense'],[412,'Otto’s Irresistible Dance'],[426,'Fog Cloud'],[428,'Light'],
  [432,'Charm Person'],[433,'Spider Climb'],[437,'Hex'],[438,'Faerie Fire'],[485,'Message|Augury'],
  [486,'Mage Hand'],[488,'Alter Self'],[490,'Chill Touch'],[491,'Beast Sense|Speak with Animals']
])
const siberys=fromList('Control Weather|Demiplane|Symbol|True Seeing|Maze|Heroes’ Feast|Plane Shift|Animal Shapes|Project Image|Regenerate|Mind Blank|Teleport')
export function grantFeatSpells({h,traits,advances,pb,source,group,gift,best,hasCaster}){
  const level=h.totalLevel||h.level
  const mark=dragonmark(traits)
  if(mark){
    const src=source(mark.name,'dragonmark',markAbility(h,mark))
    src.options=mark.id!==439
    const greater=traits.includes(mark.greater)
    if(mark.id===439){
      const pool=spells.filter(s=>s.classes.includes('Чародей'))
      group(src,'markTrick','Заговор Чародея',pool.filter(s=>!s.level),1)
      group(src,'markSpell','Аберрантная магия',pool.filter(s=>s.level===1),1,true).mode='short'
    }else{
      for(const s of [...mark.first,...(level>=3?mark.third:[])]){
        gift(src,s,!s.level?0:greater&&s.en==='Cure Wounds'?pb:1)
        if(greater&&['Magic Weapon','Invisibility'].includes(s.en))src.fixed.at(-1).freeLevel=3
      }
      if(hasCaster&&traits.includes('Могущественная драконья метка'))
        for(const s of mark.list)gift(src,s)
    }
  }
  for(const [id,names] of gifts){
    const f=byNumber.get(id)
    if(!traits.includes(f.name))continue
    const a=advances.find(a=>a.feat===f)
    if(a?.blocked.has(f.name))continue
    const key='grant'+id,stat=a?.changes[0]?.value??f.stats[0]
    const src=source(f.name,key,stat??best,stat==null)
    for(const s of fromList(names))gift(src,s,s.level?1:0)
    if(id===433)group(src,'vampireMagic','Иллюзия или Очарование',spells.filter(s=>s.level===1&&['Иллюзия','Очарование'].includes(s.school)),1,true)
  }
  for(const a of advances){
    const id=parseInt(a.feat.id),name=a.feat.name,stat=a.changes[0]?.value??a.feat.stats[0]
    if(a.blocked.has(name))continue
    if(id===466){
      const src=source(name,'siberys',best,true)
      group(src,'siberysSpell','Магия Сибериса · без компонентов',spells.filter(s=>s.level>0&&s.level<=8&&(s.classes.includes('Чародей')||siberys.includes(s))),1,true).mode='short'
    }
    if(id===397){
      const src=source(name,'genieMagic',stat)
      // Select when casting, with one shared use even when the choice is changed.
      const g=group(src,'genieWish','Магия желания · выберите заклинание',spells.filter(s=>s.level===1&&s.classes.includes('Чародей')&&s.info.startsWith('Действие')),1,true)
      Object.assign(g,{featureOnly:true,freeLevel:level>=17?3:level>=11?2:1})
    }
    if(id===548){
      const src=source(name,'inscriptionAdept',stat)
      for(const [limit,en] of [[0,'Illusory Script'],[3,'Glyph of Warding'],[5,'Symbol']])
        if(pb>=limit)gift(src,spellByName.get(en),1)
    }
  }
}

// Separate pools for distinct benefits. Uses that are already attached to a
// spell are deliberately absent. Targets and per-turn triggers stay at the table.
export function featResources(d,add){
  const {traits,pb,mods}=d
  const mark=dragonmark(traits)
  const grant=(id,name,max=1,reset='long',hint='',dice,suffix='')=>{
    const f=byNumber.get(id)
    if(!traits.includes(f.name))return
    const a=d.advances.find(a=>a.feat===f)
    if(a?.blocked.has(f.name))return
    const mod=mods[a?.changes[0]?.value??f.stats[0]]??0
    const amount=max==='mod'?mod:max
    if(amount<=0)return
    const key='feat'+id+suffix
    const r=add(name,amount,reset,key)
    Object.assign(r,{featId:id,article:'feats/'+f.id,hint:typeof hint==='function'?hint(mod):hint})
    if(dice)r.dice={count:dice[0],sides:dice[1],bonus:dice[2]?mod:0}
    return r
  }
  grant(339,'Защищённый разум',1,'short','Провал спасброска Инт, Мдр или Хар превратите в успех.')
  grant(376,'Улучшение судьбы',1,'short','При Тесте к20 в 60 фт. · прибавьте или вычтите 2к4. Восстанавливается и при Инициативе.',[2,4])
  grant(379,'Последний рубеж',1,'long','Вместо 0 хитов оставьте 1 и восстановите половину максимума.')
  grant(379,'Восстановление жизненной силы · к10',10,'long','Бонусным действием выберите число костей лечения.',[1,10],'b')
  grant(385,'Вдохновлённый страхом',1,'short','Вы вызвали Испуг · получите Героическое вдохновение.')
  grant(389,'Воодушевляющий клич',1,'long','При броске Инициативы · Героическое вдохновение для видимых существ в 30 фт., до '+pb+'.')
  grant(390,'Огонь чаропламени',pb,'long','Священное пламя Бонусным действием.')
  grant(396,'Волнующий удар',pb,'long',m=>'При попадании · Мудрость Сл '+(8+pb+m)+'. При провале Помеха на спасброски до конца вашего следующего хода.')
  grant(399,'Знаменосец',1,'long','Бонусное действие · до 3 целей в 60 фт. на 1 минуту.')
  grant(400,'Защита мифала',pb,'long',m=>'Реакция · бросьте к20 по таблице черты. Сл '+(8+pb+m)+'.',[1,20])
  grant(402,'Подбодрить союзника',pb,'long','Бонусное действие · временные хиты союзнику в 30 фт.',[2,6,true])
  grant(409,'Высасывание жизни',1,'short','Реакция при падении врага до 0 хитов в 120 фт. · лечение 50 хитов.')
  grant(411,'Бегите, глупцы!',1,'short','Реакция · испуганная цель в 60 фт. · Мудрость Сл '+(8+pb+mods[5])+'.')
  grant(415,'Мощное излучение',1,'long','Вместо броска урона Излучением возьмите максимум на костях.')
  grant(416,'Дар изменчивых форм')
  grant(421,'Неустанный гуляка',pb,'short','Союзник в 60 фт. тратит Героическое вдохновение · получите своё.')
  grant(422,'Оберег жизни',1,'short')
  grant(423,'Своевременное отступление',pb)
  grant(424,'Кровавое пиршество',pb,'long','Раз в ход при попадании по окровавленной цели, кроме Конструкта и Нежити. Потратьте Кость хитов.')
  grant(427,'Закалённая плоть',1,'short')
  grant(428,'Солнечное сияние')
  grant(428,'Исцеление солнца',1,'short','На солнечном свету · Бонусным действием потратьте Кость хитов без модификатора Телосложения.',null,'b')
  grant(429,'Сладостная боль',1,'short')
  grant(430,'Некроз',1,'short')
  grant(431,'Сияющий удар',1,'short')
  grant(436,'Дар туманного побега')
  const aberrant=traits.includes('Старшая аберрантная метка')
  grant(439,'Аберрантная стойкость',1,aberrant?'short':'long','Реакция · добавьте к проваленному спасброску Телосложения.',[1,aberrant?6:4])
  grant(448,'Неусыпный страж',pb,'long','Реакция · примите попадание за существо в 5 фт.')
  grant(452,'Метка вдохновения',pb,'long','При сотворении заговора можно выбрать одну или две Кости хитов.')
  grant(455,'Усмирение животного',pb,'long','Зверь или Чудовище в 30 фт. · Мудрость Сл '+(8+pb+mods[4])+'. При провале Испуг до начала вашего следующего хода.')
  grant(457,'Вдохновлённое гостеприимство',1,'long','Вместо Очищения пищи и питья · у выбранных существ в 30 фт. −1 уровень Истощения, временные хиты равны '+pb+' + выбранный модификатор Инт, Мдр или Хар.')
  grant(460,'Вдохновенное письмо',1,'long','При Понимании языков · до трёх согласных существ в 30 фт. Телепатия в пределах 1 мили.')
  grant(464,'Улучшенное охранение',pb,'long','Реакция · Помеха атаке по вам или по видимой цели в 30 фт.')
  if(mark&&traits.includes('Могущественная драконья метка')){
    const level=Math.min(5,Math.ceil(d.level/2))
    const pool=add('Ячейка метки · '+level+' ур.',1,'short','dragonmarkSlot')
    pool.level=level
  }
  grant(481,'Остроглазый',pb,'long','Преимущество при Поиске или Изучении · списывайте только при успехе.')
  grant(482,'Собраться с духом',1,'long','Реакция · добавьте к спасброску +'+pb+'.')
  grant(485,'Неземной крик',pb)
  grant(486,'Удлинённый выпад',pb,'long','В свой ход · досягаемость рукопашной атаки +10 фт.')
  grant(487,'Туманный отшаг',pb)
  grant(489,'Симбиотическая подпитка',pb)
  grant(509,'Вдохновляющая магия')
  grant(511,'Отвлекающий манёвр',pb,'long','Уклонение Бонусным действием.')
  grant(512,'Благое предчувствие',pb,'long','Реакция · добавьте 1к4 к проваленному спасброску в 30 фт.',[1,4])
  grant(513,'Всплеск мощи',1,'long','К одному броску урона заклинанием Воплощения +'+pb+'.')
  grant(514,'Сопротивление · бонусное действие',pb)
  grant(515,'Понимание смерти',1,'long','После стабилизации существа получите Героическое вдохновение.')
  grant(516,'Друг-помощник',pb)
  grant(517,'Портальный шаг',pb,'long','Раз за ход · за 15 фт. движения телепортируйтесь на 15 фт.')
  grant(518,'Стойкая анатомия',pb,'long','Реакция · добавьте к проваленному спасброску Телосложения.',[1,4])
  grant(521,'Провидческое вмешательство',1,'long','Возвращается также при сотворении заклинания Прорицания за ячейку.')
  grant(532,'Прячущие заклинания','mod','long','После заклинания за действие с ячейкой · Рывок и Затаивание Бонусным действием.')
  grant(535,'Перегрузка заклинания',1,'short','На костях урона заклинания с ячейкой замените 1 и 2 на 3. Восстанавливается и при Инициативе.')
}

// Hit Dice used by a mark are spent without healing. A multiclass hero can
// spend two dice of different sizes or two from one pool, if available.
export function aberrantOptions(d,cast){
  if(!d.traits.includes('Аберрантная метка'))return
  const greater=!cast.spell.level&&d.resources.find(r=>r.featId===452&&r.left)
  if(!greater&&!(cast.sourceKey==='dragonmark'&&cast.spell.level===1))return
  const dice=d.resources.filter(r=>r.hitDie&&r.left)
  if(!dice.length)return
  const choices=[]
  function add(pools){
    const groups=[...new Set(pools)].map(p=>({sides:p.hitDie,count:pools.filter(r=>r===p).length,pool:p}))
    const label=groups.map(g=>g.count+'к'+g.sides).join(' + ')
    choices.push({key:pools.map(p=>p.key).join('+'),label,groups})
  }
  for(const [i,p] of dice.entries()){
    add([p])
    if(greater)for(const other of dice.slice(i))if(other!==p||p.left>1)add([p,other])
  }
  return {name:greater?greater.name:'Аберрантный выброс',greater,choices}
}

export function applyAberrant(h,d,cast,options,spend){
  const {name,greater,choices}=cast.aberrant
  const choice=choices.find(c=>c.key===options.markDice)
  const faces=options.markFaces
  if(!choice||!Array.isArray(faces))return
  const sizes=choice.groups.flatMap(g=>Array(g.count).fill(g.sides))
  if(sizes.length!==faces.length||!sizes.every((s,i)=>Number.isInteger(faces[i])&&faces[i]>0&&faces[i]<=s))return
  const total=faces.reduce((n,v)=>n+v,0)
  for(const g of choice.groups)spend(h,g.pool,g.count)
  if(greater)spend(h,greater)
  let note=' · '+name+' · '+faces.join(' + ')
  if(greater||total%2===0){
    const hp=tempGrant(d,Math.max(0,total+(greater?d.mods[2]:0)))
    if(hp>h.temp){
      h.temp=hp
      delete h.choices.armorField
      delete h.choices.heroismTemp
    }
    note+=' · временные хиты '+hp+' (осталось '+h.temp+')'
  }
  if(greater||total%2)note+=' · Силовой урон другому существу в 30 фт. '+total+(greater?'':'. Если рядом никого, нанесите этот урон себе.')
  return note
}
