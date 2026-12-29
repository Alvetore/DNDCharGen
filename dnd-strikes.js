const polearm=a=>['Боевой посох','Копьё'].includes(a.item?.name)||
  a.properties?.includes('Тяжёлое')&&a.properties.includes('Досягаемость')

// Combat reactions affect a particular attack or another creature. Keep them
// on the sheet without treating them as permanent changes to AC or hit points.
export function strikeTools(d){
  if(d.classic)return []
  const tools=[],has=name=>d.traits.includes(name),style=name=>d.activeStyles.includes(name)
  const weapon=d.attacks.some(a=>a.item)
  const note=(label,text)=>tools.push({label,text})
  if(style('Перехват')&&(weapon||d.shield))tools.push({key:'intercept',label:'Перехват',sides:10,bonus:d.pb,
    text:'Реакцией уменьшите урон по другой цели в 5 фт. Нужны видимый атакующий и щит либо простое или воинское оружие в руке.'})
  if(style('Сражение без оружия'))tools.push({key:'grapple',label:'Урон в захвате',sides:4,bonus:0,
    text:'В начале своего хода можно нанести Дробящий урон одному схваченному вами существу.'})
  if(d.shield&&style('Защита'))note('Защита','Реакцией выставите щит, когда видимый противник атакует другую цель в 5 фт. Эта и следующие атаки по ней получают Помеху до начала вашего следующего хода, пока вы в 5 фт. от неё.')
  if(d.shield&&has('Мастер щита'))note('Мастер щита','При успешном спасброске Ловкости на половину урона можно Реакцией избежать всего урона.')
  if(has('Парирующий дуэлянт')&&d.attacks.some(a=>a.properties?.includes('Фехтовальное')))
    note('Парирование','С Фехтовальным оружием при попадании по вам рукопашной атакой можно Реакцией получить +'+d.pb+' к КЗ ('+(d.ac+d.pb)+') против этой и следующих рукопашных атак до начала вашего следующего хода.')
  if(has('Мастер древкового оружия')&&d.attacks.some(polearm))
    note('Превентивный удар','С подходящим древковым оружием можно Реакцией атаковать в ближнем бою существо, вошедшее в пределы досягаемости оружия.')
  if(has('Страж'))note('Страж','Существо в 5 фт. совершило Отход или попало по другой цели — можно совершить по нему Провоцированную атаку. При попадании Провоцированной атакой скорость цели падает до 0 до конца хода.')
  if(has('Налётчик'))note('Налётчик','Рывок даёт ещё 10 фт. После разбега вместо +1к8 можно оттолкнуть цель на 10 фт., если она максимум на размер крупнее.')
  if(has('Эксперт по арбалетам')&&d.attacks.some(a=>/арбалет/i.test(a.item?.name)))
    note('Эксперт по арбалетам','Можно игнорировать Перезарядку, заряжать без свободной руки и стрелять из арбалета без Помехи от врага в 5 фт.')
  if(has('Меткий стрелок'))note('Меткий стрелок','Дальнобойные атаки оружием игнорируют укрытие на ½ и ¾. Дальнобойное оружие игнорирует Помеху от врага в 5 фт. и от дальней дистанции.')
  return tools
}

// A choice applies to a single damage roll. Never write these modifiers to
// the equipped weapon, a saved manual formula, or a Long Story Short row.
export function strikePlan(d,a,parts,critical,picks=[]){
  if(d.classic||!a||a.spell||a.linkedSpell)return
  const melee=a.item?.group.startsWith('melee'),ranged=a.item?.group.startsWith('ranged')
  const unarmed=!!a.unarmed||/^(безоружный удар|unarmed strike)$/i.test(a.name)
  if(!melee&&!ranged&&!unarmed&&!a.armorer)return
  const has=name=>d.traits.includes(name),style=name=>d.activeStyles.includes(name)
  const property=s=>a.properties?.includes(s)
  const heavy=property('Тяжёлое'),light=property('Лёгкое'),two=property('Двуручное')
  const thrown=property('Метательное'),fists=has('Неистовые кулаки')
  const crossbow=/арбалет/i.test(a.item?.name)
  const choices=[],notes=[],extra=[]
  const choose=(key,label)=>{
    const active=picks.includes(key)
    choices.push({key,label,active})
    if(active)notes.push(label)
    return active
  }
  let {sides,count,bonus}=parts
  let type=a.type,floor=1
  const versatile=Number(a.properties?.match(/Универсальное \(1к(\d+)\)/)?.[1])
  const bothHands=!d.shield||d.magicGear.animatedShield
  const twoHanded=two||a.serpentGrip==='two'||!!(versatile&&count===1&&bothHands&&!a.serpentGrip&&
    choose('grip','Двумя руками · 1к'+Math.max(versatile,sides)))
  if(!two&&twoHanded&&versatile&&count===1)sides=Math.max(sides,versatile)
  const pole=melee&&has('Мастер древкового оружия')&&polearm(a)
  const butt=pole&&choose('butt','Удар древком · Бонусное действие после удара действием Атака · 1к4 Дробящий')
  if(butt){sides=4;count=1;type='Дробящий'}
  const toss=thrown&&!twoHanded&&!butt&&style('Сражение метательным оружием')&&
    choose('throw','Сражение метательным оружием · дальнобойная атака +2')
  if(toss)bonus+=2
  if(melee&&!twoHanded&&style('Дуэлянт')&&choose('duel','Дуэлянт · в одной руке, без другого оружия +2'))bonus+=2
  if(melee&&twoHanded&&style('Сражение большим оружием')&&choose('great','Сражение большим оружием · 1 и 2 считать за 3'))floor=3
  if((unarmed||light)&&fists&&count&&choose('clean','Неистовые кулаки · 1 считать за 2'))floor=Math.max(floor,2)
  const dual=melee&&!twoHanded&&has('Мастер боя двумя оружиями')
  let second=false
  if((light||dual)&&!butt){
    const full=style('Сражение двумя оружиями')||light&&crossbow&&has('Эксперт по арбалетам')
    const remove=full?0:Math.max(0,d.mods[a.stat]||0)
    const source=light?'Лёгкое':'Мастер боя двумя оружиями'
    const detail=full?'модификатор уже учтён':remove?'без модификатора −'+remove:'штраф сохраняется'
    second=choose('second',source+' · доп. атака другим оружием · '+detail)
    if(second)bonus-=remove
  }
  if(heavy&&!butt&&has('Мастер тяжёлого оружия')&&choose('heavy','Мастер тяжёлого оружия · Атака в свой ход по существу +'+d.pb))bonus+=d.pb
  const action=!butt&&(!second||a.mastered&&a.mastery==='Быстрое')
  if(action&&!toss&&(melee||unarmed)&&has('Налётчик')&&
    choose('charge','Налётчик · Атака в свой ход с разбега 10 фт. по прямой · +1к8 раз за ход'))
    extra.push(['Налётчик',8,1])
  const pierce=type==='Колющий'&&has('Пронзатель')
  const pierceDie=!!(pierce&&critical&&sides&&choose('pierce','Пронзатель · крит по существу +1к'+sides))
  const brawler=unarmed&&has('Дебошир')
  if(brawler)notes.push('Дебошир · раз в свой ход при попадании действием Атака можно оттолкнуть цель на 5 фт.')
  if(type==='Рубящий'&&has('Рубака'))notes.push('Рубака · раз за ход −10 фт. к скорости цели'+(critical?', при крите Помеха на её атаки':'')+' до начала вашего следующего хода.')
  if(type==='Дробящий'&&has('Крушитель'))notes.push('Крушитель · раз за ход сдвиг на 5 фт. в свободное место, цель максимум на размер крупнее.'+(critical?' При крите Преимущество на атаки против неё до начала вашего следующего хода.':''))
  if(melee&&has('Мастер тяжёлого оружия'))notes.push('Сечь · при крите или снижении хитов цели до 0 можно сразу атаковать тем же оружием Бонусным действием.')
  if(melee&&d.shield&&has('Мастер щита')&&action)notes.push('Удар щитом · раз в свой ход при попадании действием Атака в 5 фт. Сила Сл '+(8+d.mods[0]+d.pb)+', при провале толчок 5 фт. или Опрокинутый.')
  const savage=(melee||ranged)&&count>0&&has('Неистово атакующий')&&!a.maxWeaponDice
  const combo=unarmed&&fists
  if(!choices.length&&!notes.length&&!savage&&!pierce&&!combo)return
  return {sides,count,bonus,choices,notes,extra,floor,pierce,pierceDie,brawler,savage,combo,manual:a.manual}
}

// Keep raw faces separate from benefits that change a die's effective value.
// The same rules apply to automatic dice and physical dice entered by hand.
export function strikeRerolls(plan,groups,faces,used=[]){
  const options=[]
  for(const [i,group] of groups.entries()){
    if(group.fixed||group.minus)continue
    for(const [j,n] of faces[i].entries()){
      const key=i+':'+j
      if(used.includes(key))continue
      if((plan.pierce&&!used.length)||(plan.brawler&&!i&&n===1))
        options.push({key,i,j,sides:group.sides,label:(group.label||'Урон')+' · к'+group.sides+' №'+(j+1)+' · '+n})
    }
  }
  return options
}
