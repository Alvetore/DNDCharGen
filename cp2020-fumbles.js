// Основная книга, с. 43. Верхние границы второго броска включительны.
// Надёжность автоматического оружия проверяет resolveShot отдельно (с. 106).
export const fumbles={
  combat:{
    title:'Бой',
    rows:[
      [4,'Только промах.'],
      [5,'Вы уронили оружие.'],
      [6,'Непроизвольный выстрел или вред. Проверьте надёжность оружия.'],
      [7,'Оружие заклинило или вы сбиты с ног на раунд. Проверьте надёжность.'],
      [8,'Вы ранили себя. Определите зону попадания.'],
      [10,'Ранен участник вашей группы.']
    ]
  },
  athletics:{
    title:'Атлетика',
    rows:[
      [4,'Неловкая попытка. Свидетелям есть над чем посмеяться.'],
      [7,'Получите 1 пункт урона и сделайте спасбросок от оглушения.'],
      [10,'При физической нагрузке получите 1к6 урона от падения или перенапряжения. Спасбросок от оглушения со штрафом −1.']
    ]
  },
  tech:{
    title:'Ремонт или создание',
    rows:[
      [4,'Работа не удалась. Можно начать заново.'],
      [7,'Поломка усугубилась. При повторной попытке добавьте +5 к сложности.'],
      [10,'Устройство или заготовка уничтожены. Придётся достать замену.']
    ]
  },
  emp:{
    title:'Эмпатия · общение',
    rows:[
      [4,'Собеседник остался при своём мнении.'],
      [6,'Собеседник охладел к вашим идеям. Следующая проверка Эмпатии для другого предложения получает −4.'],
      [10,'Собеседник теперь против любого вашего плана. Бросьте ещё 1к10. На 1–4 он попытается причинить вам физический вред.']
    ]
  },
  int:{
    title:'Интеллект · анализ и наблюдение',
    rows:[
      [4,'Вы упустили важную деталь и пока не замечаете проблемы.'],
      [7,'Вы запутались. Проверьте Понимание людей со штрафом −2, чтобы узнать, заметил ли кто-то вашу ошибку.'],
      [10,'Вы ничего не поняли, и теперь это очевидно всем вокруг.']
    ]
  }
}

export function fumbleTable({title,rows}){
  return ['1к10\t'+title,...rows.map(([end,text],i)=>{
    const start=i?rows[i-1][0]+1:1
    return (start===end?end:start+'–'+end)+'\t'+text
  })]
}

// Ветка зависит от действия. По одним РЕФ нельзя отличить выстрел от вождения.
const crafts=new Set(['juryRig','aeroTech','avTech','basicTech','cyberdeckDesign','cyberTech','electronics',
  'electronicSecurity','gyroTech','pharmaceuticals','weaponsmith'])
const social=new Set(['humanPerception','interview','persuasion','seduction','social','leadership'])
const mental=new Set(['accounting','awareness','diagnose','education','expert','gambling','librarySearch','math',
  'physics','chemistry','biology','botany','zoology','geology','anthropology','history','stockMarket','systemKnowledge','shadowTrack'])

export function fumbleHint(id,face){
  const key=crafts.has(id)?'tech':social.has(id)?'emp':mental.has(id)?'int':
    id==='athletics'||id==='combat'?id:null
  if(!key)return 'Выберите последствия по действию вместе с Рефери.'
  const {title,rows}=fumbles[key]
  const [,text]=rows.find(([end])=>face<=end)
  return title+' · '+text
}
