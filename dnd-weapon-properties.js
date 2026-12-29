// The player chooses the target, not the sheet. Keep conditional damage out
// of the base weapon formula so a change of target or a critical hit is reversible.
const creature=[['','Существо'],['object','Объект']]
const fiend=[['','Обычная цель'],['fiend','Исчадие или Нежить']]
const undead=[['','Обычная цель'],['undead','Нежить']]
const modes={
  'Adamantine Weapon':creature,'Sword of Sharpness':creature,'Sword of Wounding':creature,
  'Vicious Weapon':creature,'Grave Reaper':creature,
  'Thunderous Greatclub':[['','Существо'],['object','Свободный объект'],['carried','Носимый объект']],
  'Mace of Disruption':fiend,'Holy Avenger':fiend,
  'Sword of Kas':undead,'Sun Blade':undead,Ashbringer:undead,
  'Sword of Life Stealing':[['','Живое существо'],['other','Конструкт, Нежить или объект']],
  'Silvered Weapon':[['','Обычная цель'],['shape','Перевоплощённое существо']],
  'Mace of Smiting':[['','Обычная цель'],['construct','Конструкт']],
  'Dragon Slayer':[['','Обычная цель'],['dragon','Дракон']],
  'Giant Slayer':[['','Обычная цель'],['giant','Великан']],
  'Executioner’s Axe':[['','Обычная цель'],['human','Гуманоид']],
  Ebonbane:[['','Обычная цель'],['enemy','Гуманоид или Небожитель']],
  'Twin Blades of Azzinoth':[['','Обычная цель'],['fiend','Исчадие']],
  'Dwarven Thrower':[['','Вблизи'],['throw','Бросок'],['giant','Бросок по Великану']],
  'Axe of the Dwarvish Lords':[['','Вблизи'],['throw','Бросок'],['giant','Бросок по Великану'],['object','Вблизи по объекту'],['throwObject','Бросок по объекту']],
  Whelm:[['','Вблизи'],['throw','Бросок'],['enemy','Бросок по Великану, Конструкту или Элементалю']],
  Oathbow:[['','Нет заклятого врага'],['sworn','Стреляю по заклятому врагу'],['other','Враг жив, стреляю по другой цели']],
  'Javelin of Lightning':[['','Колющий урон'],['lightning','Электричество']],
  'Lute of Thunderous Thumping':[['','Обычная атака'],['sing','Пою · Харизма к атаке']]
}
export const validWeaponMode=(entry,value)=>!!modes[entry.en]?.some(([key])=>key===value)

export function applyWeaponProperty(a,m,d){
  const {en,name}=m.entry
  const singing=en==='Lute of Thunderous Thumping'
  if(modes[en]&&(!singing||d.counts.bard&&a.stat===0)){
    a.weaponModes=modes[en]
    a.weaponMode=m.weaponMode||''
  }
  const mode=a.weaponMode
  const extra=(count,sides,type=a.type)=>{a.weaponDice=[name+(type?' · '+type:''),sides,1,count]}
  const twenty=(amount,type,note='')=>{a.onTwenty={amount,label:'20 на к20 · +'+amount+' '+type+(note?' · '+note:'')}}
  switch(en){
    case 'Flame Tongue':
      a.flame=!!m.activation.left
      if(a.flame)extra(2,6,'Огонь')
      break
    case 'Frost Brand':extra(1,6,'Холод');break
    case 'Vicious Weapon':if(!mode)extra(2,6);break
    case 'Adamantine Weapon':
      if(a.properties?.includes('Боеприпас')){a.ownAmmo=true;a.hitNote='Адамантиновый боеприпас'}
      if(mode)a.criticalOnHit=true
      break
    case 'Silvered Weapon':if(mode)a.silverCritical=true;break
    case 'Sword of Wounding':
      if(!mode){
        extra(2,6,'Некротический')
        a.hitNote='Тел Сл 15 · при провале нет лечения до 1 часа. Повтор в конце каждого хода.'
      }
      break
    case 'Sword of Sharpness':
      if(mode)a.maxWeaponDice=true
      else twenty(14,'Рубящий','+1 Истощение цели')
      break
    case 'Sword of Life Stealing':
      if(!mode)twenty(15,'Некротический','временные хиты равны фактическому дополнительному урону')
      break
    case 'Mace of Disruption':
      if(mode){
        extra(2,6,'Излучение')
        a.hitNote='Осталось ≤25 хитов · Мдр Сл 15. Провал уничтожает цель, успех пугает до конца вашего следующего хода.'
      }
      break
    case 'Thunderous Greatclub':if(mode!=='carried')extra(mode?3:1,8,'Звук');break
    case 'Lute of Thunderous Thumping':
      extra(2,8,'Звук')
      if(mode){
        // Only the attack roll substitutes Charisma. Damage keeps Strength.
        a.singingBonus=d.mods[5]-d.mods[0]
        a.attack+=a.singingBonus
        a.bonus+=a.singingBonus
      }
      break
    case 'Oathbow':
      if(mode==='sworn'){
        a.sworn=true
        extra(3,6,'Колющий')
        a.hitNote='Преимущество · без штрафа за дальнюю дистанцию и укрытия на ½ или ¾.'
      }
      break
    case 'Javelin of Lightning':if(mode)a.type='Электричество';break
    case 'Mace of Smiting':twenty(mode?14:7,'Дробящий',mode?'если осталось ≤25 хитов, Конструкт уничтожен':'');break
    case 'Wave':twenty(21,'Некротический');break
    case 'Axe of the Dwarvish Lords':
      if(mode==='object'||mode==='throwObject'){
        a.maxWeaponDice=true
        if(mode==='throwObject'){a.maxThrown=true;a.hitNote='Максимум за бросок · +8 Силовой'}
      }else{
        twenty(20,'Рубящий')
        if(mode)extra(mode==='giant'?2:1,8,'Силовой')
      }
      break
    case 'Dragon Slayer':if(mode)extra(3,6);break
    case 'Giant Slayer':if(mode){extra(2,6);a.hitNote='Сил Сл 15 · при провале Великан падает ничком.'}break
    case 'Grave Reaper':if(!mode)extra(2,8,'Некротический');break
    case 'Life-Sapping Blade':extra(2,4,'Некротический');a.hitNote='Цель не лечится до конца своего следующего хода.';break
    case 'Holy Avenger':if(mode)extra(2,10,'Излучение');break
    case 'Sun Blade':if(mode)extra(1,8,'Излучение');break
    case 'Sword of Kas':if(mode)extra(2,10,'Рубящий');break
    case 'Executioner’s Axe':if(mode){extra(2,8,'Рубящий');a.hitNote='Временные хиты равны фактическому дополнительному урону.'}break
    case 'Dwarven Thrower':case 'Whelm':
      if(mode)extra(mode==='throw'?1:en==='Whelm'?4:2,8,'Силовой')
      break
    case 'Ebonbane':if(mode)extra(3,6,'Некротический');break
    case 'Frostmourne':extra(2,12,'Холод');break
    case 'Shalamayne':extra(2,12,'Силовой');break
    case 'Sulfuras, Hand of Ragnaros':extra(1,10,'Огонь');break
    case 'Ashbringer':extra(mode?3:1,10,'Огонь');break
    case 'Twin Blades of Azzinoth':if(mode)extra(2,8,'Психический');break
  }
}

// Natural 20, critical hit and maximum weapon dice are independent triggers.
// In particular the single silver die is added *after* doubling the dice.
export function weaponHit(a,critical,natural20){
  critical=!!(critical||a?.criticalOnHit)
  return {critical,maximum:!!a?.maxWeaponDice,silver:critical&&!!a?.silverCritical,
    fixed:a?.maxThrown?{amount:critical?16:8,label:'Бросок по объекту · максимум Силового урона'}:natural20?a?.onTwenty:undefined}
}
