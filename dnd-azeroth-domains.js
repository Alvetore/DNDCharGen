import {wowJobs} from './dnd-career.js'

// The builder and the offline tables use the same priest levels and spell IDs.
export const priestSpells={
  'Домен послушания':[
    [3,'10234-magic-weapon','10430-arcane-vigor','10237-guiding-bolt','10256-shield-of-faith'],
    [5,'10227-protection-from-energy','15535-prayer-of-mending'],
    [7,'10231-stoneskin','10250-guardian-of-faith'],
    [9,'10460-circle-of-power','10477-destructive-wave']
  ],
  'Домен тьмы':[
    [3,'10483-dissonant-whispers','10470-crown-of-madness','10581-mind-spike','15545-shadow-word-pain'],
    [5,'10664-summon-undead','10691-vampiric-touch'],
    [7,'15544-psychic-horror','10499-evards-black-tentacles'],
    [9,'15546-void-eruption','10488-dominate-person']
  ]
}

const channel='class/cleric#feature.channel-divinity'
const reminders={
  'feature.discipline.holy-bolt':{
    brief:'Бонусным действием атакуйте заклинанием на 60 фт. При попадании можно и ранить врага, и исцелить союзника.',
    full:'Покажите Священный символ и потратьте одно Проведение божественности. Выберите существо в пределах 60 футов и совершите дальнобойную атаку заклинанием.\nПри попадании цель получает 2к10 + модификатор Мудрости урона Излучением. Выберите видимое вам существо в пределах 60 футов от вас. Оно восстанавливает 1к10 + модификатор Мудрости хитов.',
    fields:{Расход:'1 Проведение божественности',Урон:'2к10 + Мдр',Лечение:'1к10 + Мдр'},
    related:[channel,'equipment/233-holy-symbol','#feature.discipline.ultimate-penitence']
  },
  'feature.discipline.atonement':{
    brief:'Исцелённые заклинанием существа получают дополнительное лечение, когда вы тратите ячейку на боевое заклинание.',
    full:'Когда ваше заклинание 1-го уровня или выше восстанавливает хиты, отметьте всех, кого оно исцелило. Благословение действует до конца вашего следующего хода.\nКаждый раз, когда вы тратите ячейку на заклинание, наносящее урон, каждое существо под благословением восстанавливает столько хитов, каков уровень этой ячейки.',
    fields:{Длительность:'До конца вашего следующего хода'},
    related:['#feature.discipline.luminous-barrier','glossary/hit-points']
  },
  'feature.discipline.luminous-barrier':{
    brief:'Дайте всем под действием Искупления временные хиты и сопротивление любому урону.',
    full:'Бонусным действием потратьте одно Проведение божественности. Каждое существо, на котором сейчас действует ваше Искупление, получает временные хиты в размере вашего уровня Жреца плюс модификатор Мудрости.\nСопротивление всему урону сохраняется у каждого отдельно, пока остаётся хотя бы один временный хит именно от этой преграды.',
    fields:{Расход:'1 Проведение божественности','Временные хиты':'Уровень Жреца + Мдр'},
    related:['#feature.discipline.atonement',channel,'glossary/temporary-hit-points','glossary/resistance']
  },
  'feature.discipline.ultimate-penitence':{
    brief:'Священный снаряд позволяет телепортироваться перед атакой и выпустить дополнительные снаряды за ячейку.',
    full:'Шаг вознесённого. До броска атаки Священным снарядом можно телепортироваться в видимое свободное место в пределах 30 футов.\nЗалп вознесённого. В рамках того же Бонусного действия можно потратить ячейку. К исходному снаряду добавьте по одному за каждый уровень ячейки. Распределите их между целями по своему выбору и бросайте атаку отдельно за каждый снаряд.',
    fields:{Телепортация:'До 30 фт.',Снаряды:'1 + уровень потраченной ячейки'},
    related:['#feature.discipline.holy-bolt','glossary/teleportation']
  },
  'feature.shadow.shadowform':{
    brief:'На минуту получите Затаивание Бонусным действием в тени и дополнительный урон заклинаний.',
    full:'Бонусным действием потратьте одно Проведение божественности. В Тусклом свете или Темноте можно совершать Затаивание Бонусным действием.\nЕсли вы тратите ячейку на заклинание с Некротическим или Психическим уроном, к одному его броску урона можно прибавить 1к6.\nОблик заканчивается через минуту, при получении состояния Недееспособный или когда вы наносите заклинанием урон Излучением. Его можно снять раньше без действия.',
    fields:{Расход:'1 Проведение божественности',Длительность:'До 1 минуты',Урон:'+1к6 к одному броску'},
    related:[channel,'glossary/hide','glossary/dim-light','glossary/darkness','glossary/incapacitated','#feature.shadow.vampiric embrace']
  },
  'feature.shadow.devouring-plague':{
    brief:'При провале спасброска видимого существа в 30 фт. нанесите 1к10 Некротического урона и восстановите хиты.',
    full:'Когда существо в пределах 30 футов, которое вы видите, проваливает спасбросок, вы можете нанести ему 1к10 Некротического урона. Восстановите себе столько хитов, сколько урона оно фактически получило.\nЧисло применений равно модификатору Мудрости, минимум одно. Долгий отдых возвращает все применения.',
    fields:{Дистанция:'30 фт.',Применения:'Модификатор Мудрости, минимум 1',Восстановление:'Долгий отдых'},
    related:['glossary/hit-points','glossary/long-rest']
  },
  'feature.shadow.dispersion':{
    brief:'Реакцией на попадание получите сопротивление всему урону и полёт 40 фт. Затем можно потратить Кости хитов.',
    full:'Когда по вам попадают атакой, используйте Реакцию. Сопротивление всему урону распространяется уже на это попадание. До конца вашего следующего хода вы можете летать со скоростью 40 футов, но не можете совершать действия, Бонусные действия и Реакции.\nКогда эффект закончится, можно потратить до половины общего числа своих Костей хитов на лечение по правилам Короткого отдыха. Умение снова доступно после Короткого или Долгого отдыха.',
    fields:{Длительность:'До конца вашего следующего хода',Восстановление:'Короткий или Долгий отдых'},
    related:['glossary/reaction','glossary/resistance','glossary/fly-speed','glossary/hit-point-dice','glossary/short-rest']
  },
  // The actual fragment in the priest's source page contains a space.
  'feature.shadow.vampiric embrace':{
    brief:'Дополнительная кость урона Облика Тьмы одновременно восстанавливает хиты одному существу в 30 фт.',
    full:'Каждый раз, когда в Облике Тьмы добавляете к урону заклинания 1к6, выберите одно существо в пределах 30 футов от себя. Оно восстанавливает столько хитов, сколько выпало на этой же кости. Повторно бросать к6 не требуется.',
    fields:{Дистанция:'30 фт.',Лечение:'Результат той же 1к6'},
    related:['#feature.shadow.shadowform','glossary/hit-points']
  }
}

function spellTable(book,domain){
  const cellLinks=new Map()
  const rows=priestSpells[domain].flatMap(([level,...ids])=>ids.map(id=>{
    const key='spells/'+id,name=book.get(key).name
    cellLinks.set(name,key)
    return level+'\t'+name
  }))
  return {
    brief:'На 3-м уровне Жреца доступны четыре заклинания домена. На 5-м, 7-м и 9-м добавляются ещё по два.',
    full:'Заклинания открытых уровней всегда подготовлены и не занимают места в обычном списке подготовки. Для сотворения действуют обычные правила расхода ячеек.\nУр.\tЗаклинание домена\n'+rows.join('\n'),
    fields:{},related:[...cellLinks.values()],cellLinks
  }
}

export function addDomainFeatures(book,insert){
  const c=wowJobs.find(job=>job.path==='class/wow/priest')
  const priest=book.get(c.path)
  for(const domain of c.sub.filter(s=>Object.hasOwn(priestSpells,s.name))){
    const spellId=domain.features[0][2],domainKey='class/cleric#'+spellId
    const overview=book.get(domainKey)
    priest.related.push(domainKey)
    for(const [level,name,id] of domain.features){
      const key=c.path+'#'+id
      const data=id===spellId?spellTable(book,domain.name):reminders[id]
      const related=data.related.map(k=>k.startsWith('#')?c.path+k:k)
      insert(13,key,name,domain.name+' · Жрец · '+level+' ур.',data.brief,data.full,data.fields,[domainKey,...related],
        {group:'Умения',publication:priest.publication,source:key,cellLinks:data.cellLinks})
      overview.related.push(key)
    }
  }
}
