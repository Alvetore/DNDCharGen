import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate14,create14,read14} from '../dnd-14.js'
import {races14,origin14} from '../dnd-14-origins.js'
import {settingRaces14} from '../dnd-14-setting-races.js'
import {guide14} from '../dnd-14-book.js'
import {findEntries} from '../book.js'
import {editor,sheet} from '../dnd-14-views.js'
import {article,portrait,referenceRows} from '../views.js'
import {fromLss,toLss} from '../lss.js'
import {abilities} from '../dnd-skills.js'
import {spellRange14} from '../dnd-14-range.js'

const race=id=>races14.findIndex(r=>r.id===id)
const hero=(id,line=0,choices={},level=5)=>read14({...create14(),name:'Тест',race:race(id),line,choices,level,path:Array(level).fill('wizard')})
const group=(o,key)=>o.groups.find(g=>g.key==='race.'+key)
const entry=id=>guide14.book.get('14/race/'+id)

test('the 2014 race index covers 18 sources and all setting traits with bilingual lookup',()=>{
  assert.deepEqual(races14.slice(40),settingRaces14)
  assert.equal(new Set(races14.map(r=>r.url)).size,84)
  assert.equal(settingRaces14.flatMap(r=>r.sub).length,13)
  assert.equal(settingRaces14.flatMap(r=>[...r.traits,...r.sub.flatMap(s=>s.traits)]).length,215)
  const sources={PHB:9,TCE:1,MPMM:30,VGM:13,SAS:6,GGR:5,RLW:4,VRGR:3,POA:2,WBW:2,MOT:2,AI:1,MTF:1,OGA:1,SDQ:1,LR:1,SCC:1,TP:1}
  for(const [bookCode,n] of Object.entries(sources))
    assert.equal(findEntries(4,'',{bookCode,raceType:'Раса или происхождение'},new Set(),guide14).length,n,bookCode)
  for(const r of settingRaces14){
    const e=entry(r.id)
    assert.equal(e.source,r.url)
    assert.equal(e.bookCode,r.source)
    for(const field of ['Источник','Тип существа','Размер','Скорость','Языки','Характеристики'])assert.ok(e.fields[field],r.id+' '+field)
    const html=article(e.key)
    for(const row of [r,...r.sub]){
      for(const q of [row.name,row.en])assert.ok(findEntries(4,q,{bookCode:r.source},new Set(),guide14).includes(e),q)
      for(const [name,text] of row.traits){
        assert.ok(html.includes(name),r.id+' · '+name)
        assert.ok(e.full.includes(text),name)
      }
    }
  }
})

test('old printings link to their MPMM counterparts and preserve matching 2014 portraits',()=>{
  let pairs=0
  for(const r of settingRaces14){
    const ids=r.id==='gith'?r.sub.map(s=>s.id):r.legacyOf?[r.legacyOf]:[]
    for(const [i,id] of ids.entries()){
      assert.ok(entry(r.id).linkedFields['Версия MPMM'].includes(entry(id).key))
      assert.deepEqual(entry(id).linkedFields['Версия '+r.source],[entry(r.id).key])
      for(const style of ['male','female'])for(const line of id==='genasi'?[0,1,2,3]:[i])
        assert.equal(portrait({...hero(r.id,line),portraitStyle:style}),portrait({...hero(id,id==='genasi'?line:0),portraitStyle:style}))
      pairs++
    }
  }
  assert.equal(pairs,25)
  assert.equal(entry('aarakocra-poa').fields['Скорость'],'25 фт. · полёт 50 фт.')
  assert.equal(entry('aarakocra').fields['Скорость'],'30 фт. · полёт 30 фт.')
})

test('every new portrait is available in the gallery, sheet and reference rows',()=>{
  const images=new Set()
  for(const style of ['male','female']){
    const h={...hero('autognome'),portraitStyle:style}
    const gallery=editor(h,calculate14(h),{step:0})
    for(const r of settingRaces14){
      h.race=race(r.id)
      h.line=r.legacyOf==='genasi'?2:0
      const image=portrait(h)
      assert.ok(gallery.includes('data-action="race14" data-value="'+h.race+'">'+image+'<small class="raceSource14">'+r.source+'</small>'),r.id)
      if(style==='female')assert.ok(referenceRows([entry(r.id)],new Set()).includes(image),r.id)
      if(r.portraitTile==null)continue
      assert.ok(image.includes('art14-settings-'+style))
      assert.ok(sheet(h,calculate14(h)).includes(image))
      images.add(image)
    }
  }
  assert.equal(images.size,40)
})

test('public LSS and native saves keep subrace and printing, untagged old LSS stays MPMM',()=>{
  for(const r of settingRaces14)for(let line=0;line<Math.max(1,r.sub.length);line++){
    const h=hero(r.id,line)
    const file=toLss(h)
    assert.deepEqual(fromLss(file).hero,h)
    delete file.forge14
    const saved=fromLss(file).hero
    assert.deepEqual([saved.race,saved.line],[h.race,h.line],r.id)
    if(!r.legacyOf)continue
    const data=JSON.parse(file.data)
    assert.equal(data.info.race.value,r.name+' · '+r.source)
    data.info.race.value=entry(r.legacyOf).name
    assert.equal(fromLss({...file,data:JSON.stringify(data)}).hero.race,race(r.legacyOf))
  }
})

test('racial choices keep fixed abilities, languages and tool proficiencies distinct',()=>{
  for(const [id,stat] of [['warforged',2],['simic-hybrid',2],['changeling-rlw',5]]){
    const o=origin14(hero(id,0,{'race.stat.0':abilities[stat]}))
    assert.equal(o.bonuses[stat],2)
    assert.equal(o.bonuses.reduce((a,b)=>a+b),3)
    assert.ok(!group(o,'stat.0').options.includes(abilities[stat]))
  }
  const grung=origin14({...hero('grung'),bg:0})
  assert.equal(grung.languages[0],'Язык грунгов')
  assert.deepEqual(grung.languages.slice(1),grung.backgroundLanguages)
  const auto=origin14(hero('autognome'))
  assert.ok(!group(auto,'tool.1').options.includes(group(auto,'tool.0').value))
  for(const id of ['vedalken','warforged'])assert.ok(group(origin14(hero(id)),'tool.0'))
  const hob=origin14(hero('hobgoblin-vgm'))
  assert.equal(new Set(hob.weapons).size,2)
  assert.ok(hob.training.includes('light_armor'))
  const astral=calculate14(hero('astral-elf')).origin
  assert.ok(group(astral,'astral-elf.training.0'))
  assert.ok(group(astral,'skill.0'))
  const gith=origin14(hero('gith',1,{'race.gith.training':'Инструменты кузнеца'}))
  assert.ok(gith.tools.includes('Инструменты кузнеца'))
  assert.deepEqual(gith.training,['light_armor','medium_armor'])
  assert.ok(origin14(hero('shifter-rlw',2)).skills.includes('Акробатика'))
})

test('Simic enhancements unlock once and remain distinct on the sheet and in saved choices',()=>{
  const choices={'race.simic.1':'Подводная адаптация','race.simic.5':'Проворный скалолаз','race.language.0':'Язык ведалкенов'}
  const early=origin14(hero('simic-hybrid',0,choices,4))
  assert.equal(group(early,'simic.1').options.length,3)
  assert.ok(!group(early,'simic.5'))
  assert.equal(early.climb,false)
  assert.ok(early.swim)
  const h=hero('simic-hybrid',0,choices),d=calculate14(h)
  const second=group(d.origin,'simic.5')
  assert.equal(second.options.length,5)
  assert.ok(!second.options.includes(choices['race.simic.1']))
  assert.ok(d.origin.languages.includes('Язык ведалкенов'))
  assert.deepEqual([d.swim,d.climb],[30,30])
  assert.match(sheet(h,d),/Лазание/)
  assert.ok(!d.origin.raceTraits.some(([name])=>name==='Панцирь'))
  assert.deepEqual(fromLss(toLss(h)).hero,h)
})

test('psionic and elemental spells report the components specific to the selected printing',()=>{
  for(const [id,line,spell,expected] of [['gith',0,'shield','Без компонентов'],['genasi-poa',0,'levitate','В, С']]){
    const d=calculate14(hero(id,line))
    const row=d.magic.sources.find(s=>s.id==='race').spells.find(row=>row.spell.id===spell)
    assert.equal(spellRange14(d,row).info.split(' · ')[2],expected)
    assert.notEqual(row.spell.components,expected)
  }
})
