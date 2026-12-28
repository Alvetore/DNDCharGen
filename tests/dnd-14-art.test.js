import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {create14,read14,calculate14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {races14} from '../dnd-14-origins.js'
import {guide14} from '../dnd-14-book.js'
import {editor,sheet,summary,spellRows14} from '../dnd-14-views.js'
import {portrait,portraitChoices,library,article,referenceHome,referenceRows,editor as editor24} from '../views.js'
import {createHero,calculate} from '../rules.js'
import {dndGuide} from '../book.js'

const ui={query:'',spellLevel:'',queryFilter:'',group:''}
const oldArt=/\bspeciesArt\b|class="art classes\b|class="cover"|class="thumb glyph"|assets\/(?:portraits[\w-]*|classes|reference)\.webp/
const newArt=/\b(?:art14|school14)\b|assets\/dnd14-/
const read=path=>readFileSync(new URL('../'+path,import.meta.url))
const row=key=>referenceRows([guide14.book.get(key)],new Set())
function card(html,action,value){
  const found=html.match(new RegExp('<button[^>]*data-action="'+action+'"[^>]*data-value="'+value+'"[^>]*>([\\s\\S]*?)</button>'))
  assert.ok(found,action+' · '+value)
  return found[1]
}
// Match the atlas cell, even if a renderer rounds the percentage for one third.
function tile(html,kind,index,cols,rows){
  assert.doesNotMatch(html,oldArt)
  const tag=html.match(new RegExp('<span[^>]*class="[^"]*\\b'+kind+'\\b[^"]*"[^>]*>'))?.[0]
  assert.ok(tag,kind+' · '+index)
  const x=Number(tag.match(/--x:([\d.]+)%/)?.[1])
  const y=Number(tag.match(/--y:([\d.]+)%/)?.[1])
  assert.ok(Math.abs(x-index%cols*100/(cols-1))<0.01,tag)
  if(rows>1)assert.ok(Math.abs(y-Math.floor(index/cols)*100/(rows-1))<0.01,tag)
}

test('2014 portraits use both 3×3 atlases in the picker, summary, library, live and printed sheets',()=>{
  const races=['dwarf','elf','halfling','human','dragonborn','gnome','half-elf','half-orc','tiefling']
  for(const portraitStyle of ['male','female'])for(const [i,id] of races.entries()){
    const race=races14.findIndex(r=>r.id===id)
    const h=read14({...create14(),race,portraitStyle}),d=calculate14(h)
    const picker=editor(h,d,{...ui,step:0})
    for(const html of [portrait(h),card(picker,'race14',race),card(picker,'portraitStyle',portraitStyle),
      summary(h,d),library([['hero',h]],'hero'),sheet(h,d),sheet(h,d,true)]){
      tile(html,'art14-'+portraitStyle,i,3,3)
    }
    if(portraitStyle==='female')for(const html of [row('14/race/'+id),article('14/race/'+id)])tile(html,'art14-female',i,3,3)
  }
})

test('a custom 2014 portrait survives hiding, reloading and returning to it',()=>{
  const photo='data:image/png;base64,QUJD'
  const h=read14({...create14(),portrait:photo,portraitStyle:'male',portraitHidden:true})
  assert.match(portrait(h),/art14-male/)
  assert.doesNotMatch(sheet(h,calculate14(h)),/data:image/)
  const saved=read14(JSON.parse(JSON.stringify(h)))
  assert.equal(saved.portrait,photo)
  saved.portraitHidden=false
  const d=calculate14(saved)
  for(const html of [portrait(saved),card(portraitChoices(saved),'portraitStyle','custom'),summary(saved,d),sheet(saved,d),sheet(saved,d,true)]){
    assert.ok(html.includes('src="'+photo+'"'))
    assert.doesNotMatch(html,/speciesArt|art14-(?:male|female)/)
  }
})

test('all twelve 2014 class portraits agree between the builder, guide rows and subclass articles',()=>{
  const ids=['barbarian','bard','fighter','wizard','druid','cleric','warlock','monk','paladin','rogue','ranger','sorcerer']
  const h=create14(),picker=editor(h,calculate14(h),{...ui,step:1})
  assert.doesNotMatch(picker,oldArt)
  for(const [i,id] of ids.entries()){
    const index=classes14.findIndex(c=>c.id===id)
    tile(card(picker,'job14',index),'art14-class',i,4,3)
    const keys=['14/class/'+id,...classes14[index].sub.map((_,n)=>'14/sub/'+id+'/'+(n+1))]
    for(const key of keys)for(const html of [article(key),row(key)])tile(html,'art14-class',i,4,3)
  }
})

test('2014 covers retain their section IDs and DMG uses nine distinct item illustrations',()=>{
  const home=referenceHome([],new Set(),guide14)
  assert.doesNotMatch(home,oldArt)
  assert.equal(guide14.sections.length,10)
  for(let i=0;i<8;i++)if(i!==1)tile(card(home,'refType',i),'art14-reference',i,4,2)
  tile(card(home,'refType',1),'art14-feats',0,4,3)
  tile(card(home,'refType',8),'art14-dmg',0,3,3)
  tile(card(home,'refType',9),'art14-mm',0,4,4)
  const kinds=['Чудесный предмет','Оружие','Доспех','Зелье','Кольцо','Свиток','Волшебная палочка','Жезл','Посох']
  for(const e of guide14.book.values())if(e.type===8){
    for(const html of [article(e.key),row(e.key)])tile(html,'art14-dmg',kinds.indexOf(e.kind),3,3)
  }
})

test('2014 feats have one illustration per book and their own cover',()=>{
  const books='PHB XGE TCE BPGG BMT RLW PAM SCAG SDQ SCC FTD'.split(' ')
  const seen=new Set()
  for(const e of guide14.book.values())if(e.type===1){
    const i=books.indexOf(e.bookCode)
    assert.ok(i>=0,e.bookCode)
    seen.add(e.bookCode)
    for(const html of [article(e.key),row(e.key)])tile(html,'art14-feats',i+1,4,3)
  }
  assert.equal(seen.size,books.length)
})

test('2014 bestiary cards and rows use their own atlas for creatures and objects',()=>{
  const kinds=['Зверь','Гуманоид','Монстр','Дракон','Исчадие','Нежить','Элементаль','Аберрация','Конструкт','Растение','Великан','Фея','Небожитель','Слизь','Объект']
  for(const e of guide14.book.values())if(e.type===9){
    const illustration=e.kind==='Транспорт'?'Конструкт':e.kind
    assert.ok(kinds.includes(illustration),e.key)
    for(const html of [article(e.key),row(e.key)])tile(html,'art14-mm',1+kinds.indexOf(illustration),4,4)
  }
})

test('2014 setting backgrounds share an illustration only within the same source',()=>{
  const books='AI BPGG BMT RLW EGW GGR MOT PAM SAS SCAG VRGR BGDA COS SDQ GOS HDQ OTA SCC TOA WBW'.split(' ')
  const seen=new Set()
  for(const e of guide14.book.values())if(e.type===5&&e.bookCode!=='PHB'){
    const i=books.indexOf(e.bookCode)
    assert.ok(i>=0,e.bookCode)
    seen.add(e.bookCode)
    for(const html of [article(e.key),row(e.key)])tile(html,'art14-backgrounds',i,5,4)
  }
  assert.equal(seen.size,books.length)
})

test('all eight 2014 schools use their own symbols in the spellbook and reader',()=>{
  const schools=['Воплощение','Вызов','Очарование','Ограждение','Преобразование','Некромантия','Иллюзия','Прорицание']
  const d=calculate14({...create14(),path:['wizard']})
  const html=spellRows14(d,{...ui,group:'wizard_book'})
  assert.doesNotMatch(html,oldArt)
  const rows=html.split('<div class="list14 magicRow14">').slice(1)
  for(const [i,school] of schools.entries()){
    const spell=d.magic.groups.find(g=>g.key==='wizard_book').pool.find(s=>s.school===school)
    const key='14/spells/'+spell.id
    const entry=rows.find(s=>s.includes('data-value="'+key+'"'))
    assert.ok(entry,school)
    for(const block of [entry,article(key),row(key)])tile(block,'school14',i,8,1)
  }
})

test('2014 and 2024 heroes keep distinct portraits side by side and 2024 retains its own guide artwork',()=>{
  const h=createHero(),classic=create14()
  const mixed=library([['new',h],['classic',classic]],'new')
  assert.ok(mixed.includes(portrait(h))&&mixed.includes(portrait(classic)))
  const picker=editor24(h,calculate(h),{...ui,step:1})
  const home=referenceHome([],new Set(),dndGuide)
  const job=article('class/wizard'),spell=article('spells/10514-fireball')
  for(const html of [portrait(h),portraitChoices(h),picker,home,job,spell])assert.doesNotMatch(html,newArt)
  assert.match(portrait(h),/speciesArt/)
  assert.match(portraitChoices(h),/speciesArt alternate/)
  for(const html of [job,picker])assert.match(html,/class="art classes"/)
  assert.match(home,/class="cover"/)
  assert.match(spell,/class="thumb glyph"/)
})

test('2014 tiles select the corresponding image file instead of the 2024 sprite sheets',()=>{
  const css=read('dnd-14.css').toString()
  assert.doesNotMatch(css,oldArt)
  const assets={'art14-male':'male.webp','art14-female':'female.webp','art14-class':'classes.webp',
    'art14-reference':'reference.webp','art14-dmg':'dmg.webp','art14-mm':'mm.webp','art14-backgrounds':'backgrounds.webp','art14-feats':'feats.webp',school14:'schools.svg'}
  for(const [name,file] of Object.entries(assets)){
    const rules=css.match(new RegExp('\\.'+name+'\\b[^{}]*\\{[^}]*\\}','g'))||[]
    assert.ok(rules.some(rule=>rule.includes('assets/dnd14-'+file)),name)
  }
})

test('offline installation caches all fifteen 2014 images and the original 2024 atlases',async()=>{
  const scope='https://example.test/forge/',handlers={},cached=new Set()
  const cache={addAll:requests=>requests.forEach(r=>cached.add(r.url))}
  runInNewContext(read('sw.js').toString(),{
    self:{registration:{scope},addEventListener:(type,fn)=>{handlers[type]=fn},skipWaiting(){}},
    caches:{open:async()=>cache},URL,Request
  })
  let pending
  handlers.install({waitUntil:p=>{pending=p}})
  await pending
  assert.ok(cached.has(scope+'dnd-14.css'))
  assert.ok(cached.has(scope+'dnd-14-mm.js'))
  assert.ok(cached.has(scope+'dnd-14-backgrounds.js'))
  assert.ok(cached.has(scope+'dnd-14-setting-feats.js'))
  const names=['dnd14-male','dnd14-female','dnd14-classes','dnd14-reference','dnd14-dragon','dnd14-tce',
    'dnd14-mpmm-male','dnd14-mpmm-female','dnd14-genasi','dnd14-dmg','dnd14-mm','dnd14-backgrounds','dnd14-feats','portraits','portraits-alt','classes','reference']
  for(const file of [...names.map(n=>n+'.webp'),'dnd14-mark.svg','dnd14-schools.svg']){
    const path='assets/'+file
    assert.ok(cached.has(scope+path),path)
    const bytes=read(path)
    if(file.endsWith('.webp'))assert.equal(bytes.toString('ascii',8,12),'WEBP',path)
    else assert.match(bytes.toString(),/<svg\b/,path)
  }
})
