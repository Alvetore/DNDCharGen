import {classes, spells, equipment, backgrounds, feats, specialOptions} from './catalog.js'
import {species} from './species.js'
import {articles} from './book-data.js'

export const sections=['Заклинания','Черты','Снаряжение','Классы','Виды','Предыстории','Подклассы','Умения']
const kinds={origin:'Черта происхождения',general:'Универсальная черта',dragonmark:'Драконья метка',epic_boon:'Эпический дар',fighting_style:'Боевой стиль'}
const paths={warlock:'invocations',fighter:'maneuvers',sorcerer:'metamagic'}
const choices={warlock:'Таинственные воззвания',fighter:'Приёмы',sorcerer:'Метамагия'}
export const book=new Map()
export const speciesKey=r=>'species/'+(r.id||'@'+r.name)
export const featKey=name=>{
  const feat=feats.find(f=>f.name===name.split(' (')[0])
  return feat&&'feats/'+feat.id
}
function add(type,key,name,detail,source=key,related=[]){
  const [brief,full,fields={}]=articles[key]
  const entry={type,key,name,detail,source,brief,full,fields,related}
  book.set(key,entry)
  return entry
}
for(const s of spells){
  const entry=add(0,'spells/'+s.id,s.name,[s.en,s.level?s.level+' ур.':'Заговор',s.school].join(' · '))
  entry.spell=s
}
for(const f of feats)add(1,'feats/'+f.id,f.name,kinds[f.kind]+' · '+f.level+' ур.')
for(const e of equipment)add(2,'equipment/'+e.id,e.name,e.price==null?'По договорённости':e.price+' ЗМ')
for(const c of classes){
  const path='class/'+c.id
  const root=add(3,path,c.name,'Класс · '+c.primary)
  for(const branch of [c,...c.sub]){
    const sub=branch!==c
    const parent=sub?add(6,path+'@'+branch.name,branch.name,'Подкласс · '+c.name,path+'#'+branch.features[0][2]):root
    if(sub)root.related.push(parent.key)
    for(const [level,name,id] of branch.features){
      const key=path+'#'+id
      const feature=add(7,key,name,branch.name+' · '+level+' ур.')
      parent.related.push(key)
      if(sub&&name.includes('аклинания')){
        feature.related=branch.gifts.filter(([,id])=>book.has('spells/'+id)).map(([,id])=>'spells/'+id)
      }
    }
  }
  if(paths[c.id]){
    const group=path+'/'+paths[c.id]
    const list=add(7,group,choices[c.id],c.name)
    root.related.unshift(group)
    for(const [name,level] of specialOptions[c.id]){
      const key=group+'@'+name
      add(7,key,name,list.name+' · '+c.name+(level?' · от '+level+' ур.':''),group)
      list.related.push(key)
    }
  }
}
for(const r of species){
  const related=(r.spells||[]).flat().map(en=>spells.find(s=>s.en===en)).filter(Boolean).map(s=>'spells/'+s.id)
  add(4,speciesKey(r),r.name,r.id?'Вид':'Вид · адаптация 5e14',r.id?speciesKey(r):null,related)
}
for(const b of backgrounds)add(5,'backgrounds/'+b.id,b.name,'Предыстория · '+b.feat,undefined,[featKey(b.feat)])
