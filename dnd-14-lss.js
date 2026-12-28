import {abilities,codes,clamp,physical,trainingKeys,skills} from './rules.js'
import {classes14} from './dnd-14-classes.js'
import {races14,backgrounds14,feats14} from './dnd-14-origins.js'
import {raceIntro14} from './dnd-14-lineages.js'
import {spells14} from './dnd-14-spells.js'
import {spellById14} from './dnd-14-magic.js'
import {create14,read14,calculate14} from './dnd-14.js'
import {inventoryItems14} from './dnd-14-gear.js'
import {skillKeys,unique,field,named,norm,bio,slotKey,makeText,buildSheet,slotUse,
  val,string,number,sheetNumbers,same,sheetLevel,getText,list,matchIndex,classList,money,spellList} from './lss-common.js'

const byCard=new Map(spells14.filter(s=>s.lssId).map(s=>[s.lssId,s]))
const byTitle=new Map(spells14.flatMap(s=>[s.name,s.en,s.alias].filter(Boolean).map(name=>[norm(name),s])))
const names=new Map(classes14.map(c=>[c.id,c.name]))
const bookGroup=g=>/^(wizard_(book|copied|mastery[12])|warlock_(ritual|copied)|ritual-caster_ritual)$/.test(g.key)
const distinction=g=>/^wizard_(mastery|signature)[12]$/.test(g.key)
const groupLabel=g=>g.src+' · '+g.label+' — '

function makeMagic(h,d,text){
  const prepared=new Set(),book=new Set(),fallback=new Map()
  function add(s,inBook){
    if(s.lssId)(inBook?book:prepared).add(s.lssId)
    else{
      const key=inBook?'spellbook':'spells-level-'+s.level
      if(!fallback.has(key))fallback.set(key,new Set())
      fallback.get(key).add(s.name)
    }
  }
  for(const g of d.magic.groups)for(const s of g.selected)add(s,bookGroup(g))
  for(const src of d.magic.sources)for(const row of src.spells)add(row.spell,!!row.onlyRitual)
  for(const [key,values] of fallback)text[key]=makeText(key,[...values],false)
  const standard={},pact={}
  for(const p of d.magic.slotPools)(p.pact?pact:standard)[slotKey(p.level-1)]={value:p.max,filled:p.max-p.left}
  const primary=d.magic.sources[0]
  const spellsInfo={
    base:{name:'base',value:primary?abilities[primary.stat]:'',code:codes[primary?.stat??3]},
    ...named({save:String(primary?.dc??''),mod:String(primary?.attack??'')}),
    available:{classes:unique(d.casters.map(a=>a.restricted?'wizard':a.id))}
  }
  return {standard,pact,spellsInfo,cards:{mode:'cards',edition:'2014',prepared:[...prepared],book:[...book],granted:[],slotless:[]}}
}

const options=d=>[...d.origin.groups,...d.choices,...d.prof.picks,...d.start.groups]
// Public LSS fields have no spell timers. Normalize the full hero first, then
// use the same untimed values for export and for interpreting external edits.
function sheetStats(h){
  const current=calculate14(h)
  return h.theft||h.shape||h.focus||h.wild||h.ongoing.length||Object.keys(h.martial).length?
    calculate14({...h,theft:null,shape:null,prey:{},focus:null,wild:null,ongoing:[],martial:{},spent:{...h.spent}}):current
}

export function toLss14(input){
  const h=read14(input),d=sheetStats(h),{jobs,prof,origin:o,r,b,c}=d
  const charClass=jobs.length===1?c.name:jobs.map(j=>j.c.name+' '+j.levels).join(' / ')
  const info=named({charClass,charSubclass:d.sub?.name||'',level:h.level,background:b.name,
    playerName:h.player,race:r.legacyOf?r.name+' · '+r.source:r.name,alignment:h.alignment,experience:h.experience||''})
  info.size=field(o.size==='Маленький'?'small':'medium')
  const lines={
    prof:['Инструменты: '+prof.tools.join(', '),'Языки: '+prof.languages.join(', '),
      'Доспехи: '+prof.armor.join(', '),'Оружие: '+unique([...prof.arms,...o.weapons]).join(', ')],
    allies:[r.sub[h.line]?.name,raceIntro14(r,r.sub[h.line]),r.sub[h.line]?.brief,...(o.raceTraits||[]).map(([name,brief])=>name+' — '+brief),
      o.variant?.brief||b.brief].filter(Boolean),
    traits:jobs.flatMap(j=>[j.c.name+(j.sub?' · '+j.sub.name:''),
      ...j.features.flatMap(([n,name,summary])=>[n+' ур. · '+name,summary].filter(Boolean))]),
    feats:d.advancement.flatMap(({level,choice})=>{
      if(!choice)return []
      const feat=feats14.find(f=>f.id===choice.feat)
      return [level+' ур. · '+(feat?feat.name:abilities[choice.a]+' +1, '+abilities[choice.b]+' +1'),feat?.brief].filter(Boolean)
    }),
    equipment:[...d.items.map(({item,n})=>equipmentName(item)+(n>1?' × '+n:'')),h.inventory].filter(Boolean),
    items:o.gear,attacks:[],ideals:[],bonds:[],
    'notes-1':[...jobs.length>1?['Уровни · '+h.path.map(id=>names.get(id)).join(' → ')]:[],
      ...options(d).map(g=>g.label+' — '+g.value)],
    'notes-2':[d.worn?'Надето · '+d.worn.name:'Без доспеха'],
    'notes-3':d.magic.sources.flatMap(s=>[s.label+' · '+abilities[s.stat]+' · Сл '+s.dc+' · атака '+(s.attack>=0?'+':'')+s.attack,
      ...s.groups.filter(g=>g.selected.length).map(g=>groupLabel(g)+g.selected.map(sp=>sp.name).join(' | '))])
  }
  for(const [key,property] of Object.entries(bio))lines[key]=[h[property]]
  const coins={gp:field(Math.trunc(d.gold)),cp:field(Math.round((d.gold-Math.trunc(d.gold))*100))}
  const training={}
  for(const key of [...d.training,...prof.arms.includes('Простое оружие')?['simple']:[],...prof.arms.includes('Воинское оружие')?['martial']:[]])
    if(trainingKeys[key])training[trainingKeys[key]]=field(true)
  const hitDice=d.resources.filter(r=>r.die).reduce((sum,r)=>sum+r.left,0)
  return {...buildSheet({h,d,info,lines,makeMagic,coins,training,shieldBonus:d.shield?2:0,
    hitDice,speed:d.speed,edition:'2014'}),forge14:h}
}

const matches=[
  ['job','Класс','charClass',classes14],['race','Раса','race',races14],['bg','Предыстория','background',backgrounds14]
]
const nameMatches=(r,value)=>norm(r.name)===norm(value)||!!r.en&&norm(r.en)===norm(value)
const raceSource=/\s*·\s*([A-Z]+)\s*$/i
function raceIndex(raw,id){
  const source=raw.match(raceSource)?.[1].toUpperCase()
  const name=raw.replace(raceSource,'')
  // An existing standalone race (e.g. Duergar in MPMM) wins over a new PHB subrace.
  const parent=races14.findIndex(r=>(!source||r.source===source)&&nameMatches(r,name))
  if(parent>=0)return parent
  const exact=races14.findIndex(r=>r.sub.some(s=>(!source||(s.source||r.source)===source)&&nameMatches(s,name)))
  return exact>=0||source?exact:matchIndex('race',races14,raw,id)
}
function backgroundIndex(raw,id){
  // Generic LSS matching drops parenthetical qualifiers, including the city.
  const name=raw.replace(/\s*[(\[]Врата Балдура[)\]]$/i,' Врат Балдура')
  const exact=backgrounds14.findIndex(b=>nameMatches(b,name)||b.variant&&nameMatches(b.variant,name))
  return exact>=0?exact:matchIndex('bg',backgrounds14,raw,id)
}
function catalog(h,sheet,file,old,resolved,warnings){
  const {info}=sheet,missing=[]
  const rawClass=string(info.charClass)||string(old?.info.charClass)
  let path=resolved.job===undefined&&classList(rawClass,classes14)
  const selected={}
  for(const [key,label,property,items] of matches){
    const raw=string(info[property])||string(info[property]?.id)||string(old?.info[property])
    const id=string(info[property]?.id)
    let index=path&&key==='job'?classes14.findIndex(c=>c.id===path[0]):
      key==='bg'?backgroundIndex(raw,id):key==='race'?raceIndex(raw,id):matchIndex(key,items,raw,id)
    index=resolved[key]??index
    if(!Number.isInteger(index)||!items[index])missing.push({key,label,raw,items})
    else selected[key]=index
  }
  if(missing.length)return missing
  h.level=sheetLevel(sheet,file)
  if(path){
    if(info.level==null||val(info.level)==='')h.level=path.length
    if(path.length!==h.level)throw Error('Сумма уровней классов расходится с общим уровнем в файле LSS.')
    if(old&&rawClass===string(old.info.charClass))path=h.path
    else{
      const row=getText(sheet,'notes-1').split('\n').find(line=>line.startsWith('Уровни · '))
      const ordered=row?.slice(9).split(' → ').map(name=>classes14.find(c=>c.name===name)?.id)
      if(ordered&&ordered[0]===path[0]&&[...ordered].sort().join()===path.slice().sort().join())path=ordered
      else warnings.push('Классы распределены в порядке записи LSS. Проверьте последовательность уровней.')
    }
  }
  h.path=path||Array(h.level).fill(classes14[selected.job].id)
  if(h.race!==selected.race)h.line=0
  h.bg=selected.bg
  h.race=selected.race
  const race=races14[h.race],line=getText(sheet,'allies').split('\n')[0]
  const name=string(info.race).replace(raceSource,'')
  const explicit=race.sub.findIndex(s=>nameMatches(s,name))
  const subrace=explicit>=0?explicit:race.sub.findIndex(s=>nameMatches(s,line))
  if(subrace>=0)h.line=subrace
  const variant=backgrounds14[h.bg].variant
  if(variant&&nameMatches(variant,string(info.background)))h.choices['bg.variant']=variant.name
  const traits=getText(sheet,'traits').split('\n')
  for(const id of unique(h.path)){
    const c=classes14.find(c=>c.id===id)
    const primary=id===h.path[0]
    if(old&&(primary?string(info.charSubclass)===string(old.info.charSubclass)&&id===file.forge14.path[0]:
      getText(sheet,'traits')===getText(old,'traits')))continue
    const raw=primary?string(info.charSubclass)||string(info.charSubclass?.id):traits.find(t=>t.startsWith(c.name+' · '))?.slice(c.name.length+3)
    const i=c.sub.findIndex(s=>nameMatches(s,raw)||norm(s.id)===norm(raw)||s.id==='banneret'&&norm(raw)==='purpledragonknight')
    if(i>=0)h.subclasses[id]=i
    else if(raw)warnings.push('Проверьте подкласс «'+raw.slice(0,100)+'» для класса «'+c.name+'».')
  }
  return missing
}

function readOptions(h,sheet,old){
  if(!old||getText(sheet,'feats')!==getText(old,'feats')){
    h.advances={}
    for(const text of getText(sheet,'feats').split('\n')){
      const match=text.match(/^(\d{1,2}) ур\. · (.+)$/)
      if(!match)continue
      const title=norm(match[2])
      const feat=feats14.find(f=>norm(f.name)===title||norm(f.en)===title||f.alias&&norm(f.alias)===title)
      const stats=match[2].split(', ').map(s=>abilities.indexOf(s.replace(/ \+1$/,'')))
      if(feat)h.advances[match[1]]={feat:feat.id}
      else if(stats.length===2&&!stats.includes(-1))h.advances[match[1]]={a:stats[0],b:stats[1]}
    }
  }
  if(!old||getText(sheet,'notes-1')!==getText(old,'notes-1')){
    const choices=getText(sheet,'notes-1').split('\n').slice(0,600)
    // Some lists depend on earlier choices, including the language and skill picks.
    for(let n=0;n<3;n++){
      const rows=choices.slice()
      let changed=false
      for(const g of options(calculate14(h))){
        const prefix=g.label+' — '
        const at=rows.findIndex(row=>row.startsWith(prefix)&&g.options.includes(row.slice(prefix.length)))
        if(at<0)continue
        const value=rows.splice(at,1)[0].slice(prefix.length)
        if(g.value!==value){h.choices[g.key]=value;changed=true}
      }
      if(!changed)break
    }
  }
  // The editable size field takes precedence over an older copy in notes.
  const size=string(sheet.info.size)
  if(races14[h.race].flexibleSize&&(!old||size!==string(old.info.size))&&['small','medium'].includes(size))
    h.choices['race.size']=size==='small'?'Маленький':'Средний'
  if(sheet.skills&&(!old||JSON.stringify(sheet.skills)!==JSON.stringify(old.skills))){
    const ranks=new Map(skills.map(s=>[s,Number(sheet.skills[skillKeys[s]]?.isProf)||0]))
    let d=calculate14(h)
    // External sheets may carry only the proficiency ticks. Restore restricted
    // background picks first, before allocating free class skills.
    if(!old&&d.b.skillOptions){
      for(let i=d.b.skills.length;i<2;i++){
        const key='bg.'+d.b.id+'.skill.'+i
        const g=d.origin.groups.find(g=>g.key===key)
        if(!g||ranks.get(g.value)||getText(sheet,'notes-1').includes(g.label+' — '))continue
        const value=g.options.find(s=>ranks.get(s)>0)
        if(value){h.choices[key]=value;d=calculate14(h)}
      }
    }
    const {prof}=d
    for(const expert of [false,true]){
      const used=new Set()
      const picks=prof.picks.filter(g=>g.key.startsWith('expert.')===expert)
      const remaining=skills.filter(s=>ranks.get(s)>Number(expert)&&
        (expert||!prof.trained.includes(s)||picks.some(g=>g.value===s)))
      for(const g of picks){
        const eligible=s=>remaining.includes(s)&&!used.has(s)
        const value=eligible(g.value)?g.value:g.options.find(eligible)
        if(value){used.add(value);if(value!==g.value)h.choices[g.key]=value}
      }
    }
  }
}

function readSpells(h,file,sheet,prior,warnings){
  const before=prior&&spellList(prior,JSON.parse(prior.data),null,byCard,byTitle)
  const {prepared,book,unknown}=spellList(file,sheet,null,byCard,byTitle)
  if(before&&same([...prepared],[...before.prepared])&&same([...book],[...before.book])&&same(unknown,before.unknown))return
  const notes=getText(sheet,'notes-3').split('\n')
  const initial=calculate14(h).magic
  // The external card lists do not distinguish two classes learning the same
  // spell. Prefer existing selections or the readable per-source list.
  const known=new Set(prepared),written=new Set(book),preferred=new Map()
  for(const g of initial.groups){
    const prefix=groupLabel(g)
    const row=notes.find(l=>l.startsWith(prefix))
    const ids=row?row.slice(prefix.length).split(' | ').map(name=>byTitle.get(norm(name))?.id):h.picks[g.key]||[]
    const spells=ids.map(id=>spellById14.get(id)).filter(s=>(bookGroup(g)?written:known).has(s))
    preferred.set(g.key,spells)
    if(!g.key.startsWith('wizard_mastery'))for(const s of spells)(bookGroup(g)?book:prepared).delete(s)
  }
  for(const src of initial.sources)for(const r of src.spells)if(r.fixed||r.daily)(r.onlyRitual?book:prepared).delete(r.spell)
  // Preparation depends on the reconstructed book and signature spells.
  // Only an explicit selection can confer mastery or a signature.
  const phase=g=>distinction(g)?2:bookGroup(g)?Number(g.key.endsWith('_copied')):3
  for(const step of [0,1,2,3]){
    if(!initial.groups.some(g=>phase(g)===step))continue
    const groups=calculate14(h).magic.groups.filter(g=>phase(g)===step).sort((a,b)=>a.pool.length-b.pool.length)
    for(const g of groups){
      const pool=bookGroup(g)?book:prepared
      const selected=[]
      const add=s=>{
        if(s&&g.pool.includes(s)&&!selected.includes(s)&&selected.length<g.max&&(!g.limit||g.limit(s,selected))){
          selected.push(s)
          pool.delete(s)
        }
      }
      for(const s of preferred.get(g.key)||[])add(s)
      if(!distinction(g))for(const s of pool)add(s)
      if(g.key==='wizard_book'||g.key==='wizard_copied'){
        for(const s of [...preferred.get('wizard_prepared')||[],...preferred.get('wizard_signature1')||[],...preferred.get('wizard_signature2')||[],...prepared]){
          if(!s.level||written.has(s)||g.key==='wizard_copied'&&h.picks.wizard_book.includes(s.id))continue
          add(s)
        }
      }
      h.picks[g.key]=selected.map(s=>s.id)
    }
  }
  const actual=calculate14(h).magic
  for(const src of actual.sources)for(const row of src.spells)(row.onlyRitual?written:known).delete(row.spell)
  for(const g of actual.groups)if(bookGroup(g))for(const s of g.selected)written.delete(s)
  const extra=unique([...unknown,...[...written,...known].map(s=>s.name)])
  if(extra.length){
    warnings.push('Проверьте заклинания вне списков PHB 2014. Их названия сохранены в заметках.')
    h.notes=[h.notes,'Заклинания LSS · '+extra.join(', ')].filter(Boolean).join('\n')
  }
}

function readCounters(h,sheet,old,math){
  const d=calculate14(h)
  function spent(key,n,max){
    const amount=clamp(n,0,max)
    if(amount||Object.hasOwn(h.spent,key))h.spent[key]=amount
  }
  for(const p of d.magic.slotPools){
    const key=p.pact?'spellsPact':'spells'
    const index=p.pact&&!sheet[key]?.[slotKey(p.level-1)]?0:p.level-1
    if(sheet[key]?.[slotKey(index)])spent(p.key,slotUse(sheet[key],old?.[key],index,p.max),p.max)
  }
  const hd=number(sheet.vitality?.['hp-dice-current']),dice=d.resources.filter(r=>r.die)
  if(hd!=null&&dice.length===1)spent(dice[0].key,dice[0].max-hd,dice[0].max)
  for(const r of dice){
    const left=number(sheet.vitality?.['hp-dice-multi']?.['d'+r.die]?.current)
    if(left!=null)spent(r.key,r.max-left,r.max)
  }
  if(!sheet.resources||typeof sheet.resources!=='object')return
  const natural=d.resources.filter(r=>!r.key.startsWith('custom')&&!r.key.startsWith('slot')&&r.key!=='pact')
  h.resources=[]
  for(const r of Object.values(sheet.resources)){
    if(!r||r.isDeleted)continue
    const name=string(r.name),max=math.resolve(r.maxExpr)??number(r.max)??number(r.resolvedMax)
    if(!name||!Number.isInteger(max)||max<1)continue
    const at=natural.findIndex(x=>norm(x.name)===norm(name)&&x.max===max)
    const match=at>=0?natural.splice(at,1)[0]:null
    if(match?.die&&dice.length===1&&hd!=null)continue
    const key=match?.key||'custom'+h.resources.length
    if(!match)h.resources.push({name,max,reset:r.isShortRest||r.icon==='short-rest'?'short':'long'})
    if(key==='ward'&&match.dormant){
      if(!number(r.current))continue
      h.spent.ward=0
    }
    spent(key,max-(number(r.current)??max),max)
  }
}

function readSaveBonus(h,d,sheet,old,math,warnings){
  // The 2014 sheet has one global adjustment. Never turn a single special
  // save into a bonus to every save, or count a paladin's aura twice.
  const contributions=s=>list(s?.bonuses).filter(b=>b?.target?.startsWith?.('save.'))
    .map(b=>[b.target,b.expr,b.value,b.mode,b.disabled,b.priority])
  if(old&&JSON.stringify(contributions(sheet))===JSON.stringify(contributions(old)))return
  if(!old&&!contributions(sheet).length)return
  const differences=codes.map((code,i)=>{
    const base=d.mods[i]+(d.saveProfs.includes(i)?d.pb:0)
    return math.apply('save.'+code,math.apply('save.all',base))-d.saves[i]
  })
  if(differences.every(v=>v===differences[0]))h.saveBonus+=differences[0]
  else warnings.push('В LSS есть отдельные поправки к спасброскам. Сверьте их вручную на листе 2014.')
}

// The PHB potion and the DMG family share a Russian title. Keep legacy
// unqualified names bound to PHB when editing a sheet outside the app.
const equipmentName=item=>item.group==='magic'?item.name+' ['+item.source+']':item.name
function readEquipment(h,sheet,old){
  if(sheet.text?.equipment!=null&&(!old||getText(sheet,'equipment')!==getText(old,'equipment'))){
    const items=new Map(inventoryItems14.map(item=>[equipmentName(item),item.id]))
    for(const item of inventoryItems14)if(!items.has(item.name))items.set(item.name,item.id)
    const bag={},extra=[]
    for(const line of getText(sheet,'equipment').split('\n')){
      const [name,n]=line.split(' × '),id=items.get(name)
      if(id&&(n==null||/^\d{1,4}$/.test(n)))bag[id]=(bag[id]||0)+Number(n??1)
      else extra.push(line)
    }
    for(const id of calculate14(h).start.items)bag[id]=(bag[id]||0)-1
    h.bag=Object.fromEntries(Object.entries(bag).filter(([,n])=>n))
    h.inventory=extra.join('\n')
    const worn=getText(sheet,'notes-2')
    h.armor=worn==='Без доспеха'?'none':items.get(worn.replace(/^Надето · /,''))||'auto'
  }
  const shield=val(sheet.vitality?.shield)
  if(typeof shield==='boolean'&&shield!==val(old?.vitality?.shield))h.shield=shield?'on':'off'
  const gold=money(sheet)
  if(gold!=null&&gold!==money(old||{}))h.goldDelta=gold-calculate14(h).origin.gold
}

export function fromLss14(file,sheet,resolved){
  const warnings=[]
  let h=create14(),prior
  if(file.forge14){
    try{h=read14(file.forge14);prior=toLss14(h)}
    catch{h=create14();warnings.push('Копия Кузницы повреждена. Использованы открытые поля LSS.')}
  }
  const old=prior&&JSON.parse(prior.data)
  const missing=catalog(h,sheet,file,old,resolved,warnings)
  if(missing.length)return {missing}
  const info=sheet.info,v=sheet.vitality||{}
  if(!old||string(sheet.name)!==string(old.name))h.name=string(sheet.name)||string(info.charName)||string(file.name)
  if(!old||string(info.playerName)!==string(old.info.playerName))h.player=string(info.playerName)
  if(!old||string(info.alignment)!==string(old.info.alignment))h.alignment=string(info.alignment)
  h.experience=number(info.experience)??0
  h.exhaustion=clamp(number(sheet.exhaustion),0,6)
  h.conditions=list(sheet.conditions).map(string).filter(Boolean)
  h.inspiration=val(sheet.inspiration)===true
  for(const key of ['deathFails','deathSuccesses'])h[key]=clamp(number(v[key]),0,3)
  for(const key of Object.keys(physical))if(!old||string(sheet.subInfo?.[key])!==string(old.subInfo[key]))h[key]=string(sheet.subInfo?.[key])
  for(const [key,property] of Object.entries(bio))
    if(!old||getText(sheet,key)!==getText(old,key))h[property]=getText(sheet,key)
  const journal=Object.keys(sheet.text||{}).filter(key=>sheet.text[key]?.customLabel==='Заметки Кузницы')
  if(journal.length&&(!old||journal.some(k=>getText(sheet,k)!==getText(old,k))))h.journal=journal.map(k=>getText(sheet,k)).join('\n')
  readOptions(h,sheet,old)
  const math=sheetNumbers(sheet,h.level,warnings)
  const d=sheetStats(h)
  if(d.scores.some((n,i)=>n!==math.totals[i])){
    h.mode='manual'
    h.scores=math.totals.map((v,i)=>clamp(v-d.scores[i]+d.base[i],1,30))
    if(sheetStats(h).scores.some((n,i)=>n!==math.totals[i]))warnings.push('Проверьте бонусы расы и повышений характеристик.')
  }
  readEquipment(h,sheet,old)
  const current=sheetStats(h)
  const ac=math.resolve(v.ac),hp=math.resolve(v['hp-max'])
  if(ac!=null)h.acBonus+=math.apply('ac',ac+(val(v.shield)?math.apply('shield',math.resolve(v.shield?.mod)??2):0))-current.ac
  if(hp!=null)h.hpBonus+=(math.apply('hp.max',hp+(number(v['hp-max-bonus'])||0))-current.hp)*(h.exhaustion>=4?2:1)
  const max=calculate14(h).hp
  h.damage=clamp(max-(number(v['hp-current'])??max),0,max)
  h.temp=clamp(number(v['hp-temp']),0,9999)
  if(h.damage<max)h.massiveDamage=false
  readSaveBonus(h,sheetStats(h),sheet,old,math,warnings)
  readSpells(h,file,sheet,prior,warnings)
  readCounters(h,sheet,old,math)
  if(!old)warnings.push('Восстановлены поля LSS. Сверьте классовые выборы и способности из дополнений.')
  return {hero:read14(h),warnings:unique(warnings),missing:[]}
}
