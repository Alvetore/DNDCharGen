import {items} from './red-market.js'
import {equipment} from './red-gear.js'
import {changeProgram} from './red-net.js'
import {programs} from './red-net-data.js'

// Основная книга, стр. 98–99, 103, 105, 117. У «Улицы» и «Грани» один
// список на роль. Количество патронов здесь в упаковках, гранат — в штуках.
const heavy='heavyPistol.normal',veryHeavy='veryHeavyPistol.normal',blade='heavyBlade.normal'
const armor={'lightJack.body':1,'lightJack.head':1}
const starter={
  rockerboy:{
    [veryHeavy]:1,'basic.veryHeavy':5,'tear.grenade':2,
    agent:1,computer:1,paint:5,amp:1,music:1,camera:1,
    'generic.g2':1,'generic.g4':3,'generic.g1':4,'leisure.g4':1,'leisure.g5':1,'leisure.g3':1,
    'urban.g0':1,'urban.g1':1,
    audio:1,audioRecorder:1,skinColor:1,hair:1
  },
  solo:{
    'assault.normal':1,[veryHeavy]:1,'basic.veryHeavy':3,'basic.rifle':7,
    agent:1,'leisure.g3':2,'leisure.g2':3,'leisure.g5':1,'leisure.g0':2,'leisure.g1':2,
    monitor:1,link:1
  },
  netrunner:{
    [veryHeavy]:1,'basic.veryHeavy':3,
    agent:1,'deck.normal':1,vr:1,'generic.g1':10,'leisure.g3':2,'leisure.g4':1,'leisure.g0':2,'urban.g2':1,
    link:1,plugs:1,lenses:1
  },
  tech:{
    'flash.grenade':1,
    agent:1,respirator:1,phone:1,tape:5,torch:1,flare:6,techBag:1,
    'generic.g0':8,'generic.g1':10,'leisure.g3':2,
    watch:1
  },
  medtech:{
    'smoke.grenade':2,shield:1,
    agent:1,airhypo:1,cuffs:1,torch:1,'generic.g2':3,paint:1,medicalBag:1,
    'leisure.g3':1,'leisure.g0':3,'leisure.g1':5,
    monitor:1
  },
  media:{
    agent:1,recorder:1,binoculars:1,torch:1,computer:1,music:1,cipher:1,camera:1,
    'generic.g3':1,'generic.g0':1,'generic.g1':1,'leisure.g2':1,'urban.g5':1,
    audio:1,tattoo:1
  },
  lawman:{
    [heavy]:1,'basic.heavy':3,
    agent:1,torch:1,cuffs:2,radio:1,flare:10,'generic.g2':1,'generic.g0':2,'generic.g1':3,
    'leisure.g3':2,'leisure.g2':2,'leisure.g0':2,'leisure.g5':1,'leisure.g1':2,
    holster:1,pocket:1
  },
  exec:{
    [veryHeavy]:1,'basic.veryHeavy':5,
    radio:4,cipher:1,'business.g3':1,'business.g2':1,'business.g0':1,'business.g5':1,'business.g1':1,'business.g4':2,
    audio:1,internalAgent:1
  },
  fixer:{
    'lightBlade.normal':1,
    agent:1,bugs:1,computer:1,phone:2,'generic.g7':1,'generic.g4':1,'leisure.g5':1,
    'urban.g3':1,'urban.g2':1,'urban.g0':1,'urban.g1':1,
    audio:1,internalAgent:1,pocket:1
  },
  nomad:{
    agent:1,respirator:1,tape:1,torch:1,grapple:1,bed:1,medicalBag:1,radio:2,rope:1,techScanner:1,camping:1,
    'bohemian.g4':1,'nomad.g1':4,'nomad.g0':2,'nomad.g3':2,'nomad.g2':1,'nomad.g8':1,
    link:1
  }
}

// Группируем оружие с подходящими калибрами и опции с их основой.
const one=key=>[items.get(key).name,{[key]:1}]
const claws=['armL','armR'].map(hand=>['Когти · '+items.get('claws.'+hand).label.toLowerCase(),{['claws.'+hand]:1}])
const eyes=micro=>['eyeL','eyeR'].map(side=>[items.get('eye.'+side).label,
  {['eye.'+side]:1,...(micro?{['micro.'+side]:1}:{})}])
const pistol=packs=>['pistol','Пистолет и патроны ×'+packs*10,
  [items.get(heavy).name,{[heavy]:1,'basic.heavy':packs}],
  [items.get(veryHeavy).name,{[veryHeavy]:1,'basic.veryHeavy':packs}]]
const longGun=fire=>['longGun',fire?'Оружие · 100 базовых и 10 зажигательных':'Оружие и боеприпасы ×100',
  ['Дробовик · дробь',{'shotgun.normal':1,'basic.shot':10,...(fire?{'fire.shot':1}:{})}],
  ['Штурмовая винтовка',{'assault.normal':1,'basic.rifle':10,...(fire?{'fire.rifle':1}:{})}]]
const program=(n,a,b)=>['program'+n,'Программа '+n,...[a,b].map(id=>[programs.get(id).name,id])]
const choices={
  rockerboy:[
    ['backup','Дополнительное оружие',one(blade),['Светошумовая граната',{'flash.grenade':1}]],
    ['gear','Снаряжение',one('guitar'),one('bugs')]
  ],
  solo:[
    ['backup','Оружие или щит',one(blade),one('shield')],
    ['implant','Киберимплант',one('sandevistan'),...claws]
  ],
  netrunner:[program(3,'see','eraser'),program(4,'sword','shock'),program(5,'worm','sword')],
  tech:[
    longGun(false),['eye','Киберглаз с микрооптикой',...eyes(true)],
    ['hand','Рука-мультитул',['Левая рука',{'toolHand.armL':1}],['Правая рука',{'toolHand.armR':1}]]
  ],
  medtech:[
    longGun(true),['eye','Киберглаз',...eyes(false)],['filter','Внутренний имплант',one('nose'),one('binders')]
  ],
  media:[
    pistol(5),['gear','Снаряжение',['Одноразовый мобильник ×2',{phone:2}],one('grapple')],
    ['audio','Кибераудио',one('hearing'),one('stress')]
  ],
  lawman:[
    ['longGun','Оружие и боеприпасы ×100',
      ['Штурмовая винтовка',{'assault.normal':1,'basic.rifle':10}],
      ['Дробовик · дробь',{'shotgun.normal':1,'basic.shot':10}],
      ['Дробовик · жаканы',{'shotgun.normal':1,'basic.slug':10}]],
    ['backup','Дополнительная защита',one('shield'),['Дымовая граната ×2',{'smoke.grenade':2}]]
  ],
  exec:[
    ['fashion','Стилевый имплант',one('monitor'),one('hair')],
    ['filter','Внутренний имплант',one('binders'),one('nose')]
  ],
  fixer:[
    // В таблице два пистолета и одна сотня патронов. При разных калибрах
    // выберите основным тот пистолет, для которого нужны боеприпасы.
    pistol(10),['backup','Второй пистолет',one(heavy),one(veryHeavy)],
    ['audio','Кибераудио',one('stress'),one('hearing')]
  ],
  nomad:[
    pistol(10),['backup','Дополнительное оружие',one(blade),one(heavy)],
    ['implant','Киберимплант',one('plugs'),...claws]
  ]
}
export function templateChoices(role){
  if(typeof role!=='string'||!Object.hasOwn(choices,role))return []
  return choices[role].map(([id,label,...options])=>({id,label,options:options.map(([name])=>name)}))
}

export function templateKit(role,picks={}){
  if(typeof role!=='string'||!Object.hasOwn(choices,role))throw Error('Выберите роль.')
  const groups=choices[role]
  const invalid=()=>{throw Error('Проверьте варианты стартового комплекта.')}
  if(!picks||typeof picks!=='object'||Array.isArray(picks)||Object.keys(picks).some(k=>!groups.some(([id])=>id===k)))invalid()
  const kit={...armor,...starter[role]}
  const loadout=role==='netrunner'?['armor','sword']:[]
  for(const [id,,...options] of groups){
    const index=Object.hasOwn(picks,id)?picks[id]:0
    if(!Number.isInteger(index)||index<0||index>=options.length)invalid()
    const value=options[index][1]
    if(typeof value==='string')loadout.push(value)
    else for(const [key,n] of Object.entries(value))kit[key]=(kit[key]||0)+n
  }
  return {kit,programs:loadout}
}

export function applyTemplateGear(h,picks={}){
  if(Object.keys(h.kit).length||h.net.loadout.length)return 'Для стартового комплекта нужен пустой инвентарь.'
  let template
  try{template=templateKit(h.role,picks)}catch(error){return error.message}
  const {kit,programs:loadout}=template
  // Сначала проверяем весь набор, включая программы. Стартовый комплект
  // выдаётся бесплатно, 500 eb остаются на дополнительные покупки.
  const next={...h,kit,net:{...h.net},money:500}
  const {problem}=equipment(next)
  if(problem)return problem
  for(const id of loadout){
    const error=changeProgram(next,id)
    if(error)return error
  }
  h.kit=kit
  h.net=next.net
  h.money=500
  // На стр. 117 у Медтеха ПЧ 12, хотя по отдельным имплантам сумма равна 9.
  if(h.role==='medtech')h.loss+=3
  return ''
}
