import {guide14} from './dnd-14-book.js'
import {cpGuide} from './cp2020-book.js'
import {azerothFeats} from './dnd-azeroth.js'
import {addSkills} from './dnd-skills.js'
import {options,expandBook} from './dnd-reference.js'
import {pfGuide,foldPF} from './pf2-base.js'
import {classes, spells, equipment, backgrounds, feats, specialOptions} from './catalog.js'
import {species} from './species.js'
import {articles} from './book-data.js'
import {spellAliases} from './lss-cards.js'

export const sections=['Заклинания','Черты','Снаряжение','Классы','Виды','Предыстории','Подклассы','Умения','Магические предметы','Глоссарий','Механики','Бестиарий','Ведущему','World of Warcraft']
export const sectionOrder=[0,3,4,2,1,7,6,5,8,9,10,11,12,13]
export const categories={weapon:'Оружие',armor:'Доспехи',tool:'Инструменты',item_pack:'Наборы',equipment:'Предметы',spellcasting_focus:'Фокусировки',ammunition:'Боеприпасы'}
export const gearCategory=group=>group==='shield'?'armor':Object.keys(categories).find(key=>group.includes(key))
const kinds={dark_gift:'Тёмный дар',origin:'Черта происхождения',general:'Универсальная черта',dragonmark:'Драконья метка',epic_boon:'Эпический дар',fighting_style:'Боевой стиль'}
const paths={warlock:'invocations',fighter:'maneuvers',sorcerer:'metamagic'}
const choices={warlock:'Таинственные воззвания',fighter:'Приёмы',sorcerer:'Метамагия'}
export const book=new Map()
export const speciesKey=r=>'species/'+(r.id||'@'+r.name)
export const featKey=name=>{
  const feat=feats.find(f=>f.name===name.split(' (')[0])||azerothFeats.find(f=>f.name===name)
  return feat&&'feats/'+feat.id
}
export const featLabel=name=>kinds[book.get(featKey(name))?.kind]||'Черта'
function add(type,key,name,detail,source=key,related=[]){
  const own=options.get(key)
  const [brief,full,fields={}]=articles[key]||[]
  const entry={type,key,name,detail,source,brief,full,fields,related}
  if(own)Object.assign(entry,own,{local:true,shortText:true})
  book.set(key,entry)
  return entry
}
for(const s of spells){
  const entry=add(0,'spells/'+s.id,s.name,[s.en,s.level?s.level+' ур.':'Заговор',s.school].join(' · '))
  entry.spell=s
  entry.searchNames=spellAliases[s.id]
  if(s.en==='Shatter')entry.searchNames=[...(entry.searchNames||[]),'Shutter']
}
for(const f of feats)add(1,'feats/'+f.id,f.name,kinds[f.kind]+' · '+f.level+' ур.').kind=f.kind
for(const e of equipment)add(2,'equipment/'+e.id,e.name,e.price==null?'По договорённости':e.price+' ЗМ').category=gearCategory(e.group)
for(const c of classes){
  const path='class/'+c.id
  const root=add(3,path,c.name,'Класс · '+c.primary)
  root.characterClass=c
  for(const branch of [c,...c.sub]){
    const sub=branch!==c
    const parent=sub?add(6,path+'@'+branch.name,branch.name,'Подкласс · '+c.name,path+'#'+branch.features[0][2]):root
    if(sub){
      parent.job=c.name
      root.related.push(parent.key)
    }
    for(const [level,name,id] of branch.features){
      const key=path+'#'+id
      const feature=add(7,key,name,branch.name+' · '+level+' ур.')
      feature.job=c.name
      parent.related.push(key)
      if(sub&&name.includes('аклинания')){
        feature.related=branch.gifts.filter(([,id])=>book.has('spells/'+id)).map(([,id])=>'spells/'+id)
      }
    }
  }
  if(paths[c.id]){
    const group=path+'/'+paths[c.id]
    const list=add(7,group,choices[c.id],c.name)
    list.job=c.name
    root.related.unshift(group)
    for(const [name,level] of specialOptions[c.id]){
      const key=group+'@'+name
      add(7,key,name,list.name+' · '+c.name+(level?' · от '+level+' ур.':''),group).job=c.name
      list.related.push(key)
    }
  }
}
for(const r of species){
  const related=(r.spells||[]).flat().map(en=>spells.find(s=>s.en===en)).filter(Boolean).map(s=>'spells/'+s.id)
  add(4,speciesKey(r),r.name,r.id?'Вид':'Вид · адаптация 5e14',r.id?speciesKey(r):null,related).species=r
}
for(const b of backgrounds){
  const e=add(5,'backgrounds/'+b.id,b.name,'Предыстория · '+featLabel(b.feat)+' — '+b.feat,undefined,[featKey(b.feat)])
  e.background=b
  if(b.darkGift)e.related.push(...feats.filter(f=>f.kind==='dark_gift'&&f.name!==b.feat).map(f=>featKey(f.name)))
}

expandBook(book)
// Older inventories and LSS attunements address items by their original name.
// Keep it stable and display the current index name alongside it.
const itemAliases=new Map()
export const canonicalItemName=name=>itemAliases.get(name)??name
for(const [key,name] of [
  ['spells/12468-sylunes-viper','Гадюка Силунэ'],
  ['bestiary/29351-karas-chembryl','Карас Шембриль'],
  ['items/16840-fochlucan-bandore','Бандура Фохлукан'],
  ['items/22164-hearthstone','Камень возвращения']
]){
  const entry=book.get(key)
  if(entry.magicItem)itemAliases.set(name,entry.name)
  entry.indexName=name
  entry.nameHint=name
  entry.searchNames=[...(entry.searchNames||[]),name]
}
export function classFeatureKey(c,id){
  if(c.hunter&&id==='feature.pet-specialization')return c.path+'/pets'
  if(c.deathKnight)id=id.replace(/^feature\.(blood|frost|unholy)\./,'feature.')
  if(c.path&&book.has(c.path+'#'+id))return c.path+'#'+id
  if(c.demonHunter&&['feature.spellcasting','feature.fighting-style'].includes(id))return c.path
  const key='class/'+c.id+'#'+id
  if(c.deathKnight&&!/^feature\.(ASI-|aura-|extra-attack|epic-boon|channel-divinity)/.test(id))return c.path
  return c.path&&!book.has(key)?c.path:key
}
addSkills(book)
// Divine Aid is a monster bonus action, not an alias for Aid or Divine Favor.
const divineAidNames=['Божественная помощь','Divine Aid']
export const divineAidEntries=[...book.values()].filter(e=>e.type===11&&e.full?.includes('Божественная помощь ('))
for(const entry of divineAidEntries)entry.searchNames=divineAidNames
export const sectionCounts=sections.map((_,i)=>[...book.values()].filter(e=>e.type===i).length)
const classFilter=['job','Все классы',classes.map(c=>c.name)]
function filterValue(e,k){
  if(k==='cr'&&e.spirit)return 'По заклинанию'
  if(k==='bookCode'&&e.bookCodes)return e.bookCodes
  return e.spell?.[k]??e[k]
}
function choicesFor(type,key,title){
  const values=[...new Set([...book.values()].filter(e=>e.type===type).map(e=>filterValue(e,key)))]
  const rating=n=>n==='По заклинанию'?Infinity:n.includes('/')?1/Number(n.slice(2)):Number(n)
  values.sort(key==='cr'?(a,b)=>rating(a)-rating(b):(a,b)=>a.localeCompare(b,'ru'))
  return [key,title,values]
}
const groupFor=i=>choicesFor(i,'group','Все категории')
const booksFor=i=>choicesFor(i,'publication','Все книги')
export const filters={
  0:[
    ['level','Все уровни',[[0,'Заговоры'],...Array.from({length:9},(_,i)=>[i+1,(i+1)+' ур.'])]],
    ['job','Все классы',[...new Set(spells.flatMap(s=>s.classes))].sort()],
    ['school','Все школы',[...new Set(spells.map(s=>s.school))].sort()]
  ],
  1:[['kind','Все черты',Object.entries(kinds)]],
  2:[['category','Все категории',Object.entries(categories)]],
  6:[classFilter],7:[classFilter],
  8:[groupFor(8),choicesFor(8,'rarity','Любая редкость'),['attune','Любая настройка',[[true,'С настройкой'],[false,'Без настройки']]],booksFor(8)],
  9:[groupFor(9)],10:[groupFor(10)],11:[groupFor(11),choicesFor(11,'cr','Любой ПО'),booksFor(11)],
  12:[groupFor(12)],13:[groupFor(13)]
}
const normalize=s=>s.toLowerCase().replaceAll('ё','е').replaceAll('’',"'").replace(/[-_./\s]+/g,' ').trim()
// LSS labels can include both languages, e.g. «Разбивающий звук [Shatter]».
const normalize24=s=>normalize(s.replace(/[()[\]]/g,' '))
const divineAidQueries=[...divineAidNames,divineAidNames.join(' ')].map(normalize24)
export const isDivineAid=query=>divineAidQueries.includes(normalize24(query))
export function spellSearch(query=''){
  if(!query.trim())return ()=>true
  const terms=normalize24(query).split(' ')
  return s=>{
    const entry=book.get('spells/'+s.id)
    const names=entry?.spell?index(entry).names:[normalize24(s.name),normalize24(s.en||'')]
    return terms.every(t=>names.some(n=>n.includes(t)))
  }
}
export const dndGuide={book,sections,sectionOrder,sectionCounts,filters}
// RED builds its index from the character and market tables on first use.
export const redGuide={book:new Map()}
export const guideFor=key=>key.startsWith('cp2020/')?cpGuide:key.startsWith('pf/')?pfGuide:key.startsWith('red/')?redGuide:key.startsWith('14/')?guide14:dndGuide
export const entryFor=key=>guideFor(key).book.get(key)
const indexes=new WeakMap()
function index(e){
  if(!indexes.has(e)){
    const fold=e.pf?foldPF:guideFor(e.key)===dndGuide?normalize24:normalize
    const names=[e.name,e.spell?.en,e.en,e.packName,e.otherName,e.lookupName,...(e.searchNames||[])].filter(Boolean).map(fold)
    if(e.spell&&e.key.startsWith('spells/'))names.push(fold(e.name+' '+e.spell.en))
    const text=fold([e.name,e.detail,e.key,e.job,categories[e.category],...(e.spell?.classes||[]),...(e.searchNames||[]),
      ...(e.pf||e.local?[e.en,e.otherName,e.lookupName,e.alias,e.brief,e.full,e.lore,e.publication,e.packName,...Object.values(e.fields)]:[])].join(' '))
    // Keep spell names by rank so a staff with a 3rd-rank fireball and another
    // 5th-rank spell doesn't match a search for a 5th-rank fireball.
    const spellNames=e.itemSpells?.map(([rank,keys])=>[rank===null?'none':String(rank),fold(keys.flatMap(k=>{
      const spell=entryFor(k)
      return [spell.name,spell.en,spell.otherName,spell.lookupName]
    }).join(' '))])
    const casting=e.casting?.flatMap(block=>block.rows.map(row=>({
      block,row,names:row.spells.map(s=>{
        const spell=s.key&&entryFor(s.key)
        return fold([spell?.name,spell?.en,spell?.otherName,spell?.lookupName,s.name,s.alias,s.note,s.origin,block.title].join(' '))
      })
    })))
    indexes.set(e,{names,text,spellNames,casting})
  }
  return indexes.get(e)
}
export const ALL=-1, SAVED=-2
export function findEntries(type,q,filter={},saved=new Set(),guide=dndGuide,includeWow=false){
  const query=guide===pfGuide?foldPF(q):guide===dndGuide?normalize24(q):normalize(q),terms=query.split(' ')
  const filters=Object.entries(filter).filter(([,v])=>v!=null&&v!=='')
  const hits=[[],[],[],[]]
  const entries=guide.byType?.[type]||guide.all||guide.book.values()
  for(const e of entries){
    if(type===ALL&&e.wow&&!includeWow)continue
    if(type===SAVED?!saved.has(e.key):type!==ALL&&e.type!==type)continue
    if(!filters.every(([key,v])=>{
      const value=key==='job'&&e.spell?e.spell.classes:filterValue(e,key)
      return Array.isArray(value)?value.includes(v):String(value)===String(v)
    }))continue
    if(!query&&!(filter.castingType&&filter.castingRank)){hits[0].push(e);continue}
    const {names,text,spellNames,casting}=index(e)
    if(casting){
      // Require rank, list and spell name to refer to the same entry. A
      // creature can have multiple traditions with separate spells and DCs.
      const missing=terms.filter(t=>!text.includes(t))
      const variants=filter.castingType===pfGuide.variantFilter
      if(!casting.some(({block,row,names})=>
        (!filter.castingType||variants||block.kind===filter.castingType||block.tradition===filter.castingType)&&
        (!filter.castingRank||(filter.castingRank==='cantrip'?row.cantrip:String(row.rank)===filter.castingRank))&&
        names.some((name,i)=>(!variants||row.spells[i].variant)&&missing.every(t=>name.includes(t)))))continue
    }else if(!terms.every(t=>text.includes(t)||spellNames?.some(([rank,s])=>
      (!filter.itemRanks||rank===filter.itemRanks)&&s.includes(t))))continue
    if(!query){hits[0].push(e);continue}
    const rank=names.includes(query)?0:names.some(n=>n.startsWith(query))?1:names.some(n=>n.includes(query))?2:3
    hits[rank].push(e)
  }
  return hits.flat()
}
