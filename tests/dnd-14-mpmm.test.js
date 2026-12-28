import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate14,create14,read14,change14} from '../dnd-14.js'
import {races14} from '../dnd-14-origins.js'
import {mpmmRaces14} from '../dnd-14-mpmm.js'
import {guide14} from '../dnd-14-book.js'
import {findEntries,ALL} from '../book.js'
import {editor,sheet} from '../dnd-14-views.js'
import {article,portrait,referenceRows} from '../views.js'
import {importFile,toLss} from '../lss.js'

const race=id=>races14.findIndex(r=>r.id===id)
const hero=(id,choices={},level=5)=>read14({...create14(),name:'Тест',race:race(id),choices,level,path:Array(level).fill('wizard')})
const roundtrip=h=>assert.deepEqual(importFile(JSON.stringify(toLss(h))).hero,h)
const pick=(o,key)=>o.groups.find(g=>g.key==='race.'+key)

test('MPMM appends 30 races after existing saves and uses its own two portrait atlases in the editor and book',()=>{
  assert.deepEqual(races14.slice(0,10).map(r=>r.id),['dwarf','elf','halfling','human','dragonborn','gnome','half-elf','half-orc','tiefling','custom-lineage'])
  assert.deepEqual(races14.slice(10,40),mpmmRaces14)
  const images=new Set()
  for(const style of ['male','female']){
    const h=hero('aasimar')
    h.portraitStyle=style
    const gallery=editor(h,calculate14(h),{step:0})
    assert.equal((gallery.match(/data-action="race14"/g)||[]).length,84)
    for(const [i,r] of mpmmRaces14.entries()){
      h.race=race(r.id)
      h.line=r.id==='genasi'?2:0
      const image=portrait(h)
      assert.ok(image.includes('art14-mpmm-'+style))
      assert.ok(image.includes('--x:'+i%6*20+'%;--y:'+Math.floor(i/6)*25+'%'))
      assert.ok(gallery.includes('data-action="race14" data-value="'+h.race+'">'+image))
      if(style==='female')assert.ok(referenceRows([guide14.book.get('14/race/'+r.id)],new Set()).includes(image))
      images.add(image)
    }
    h.race=race('genasi')
    for(const line of [0,1,3]){
      h.line=line
      const image=portrait(h)
      assert.match(image,/art14-genasi/)
      assert.ok(sheet(h,calculate14(h)).includes(image))
      assert.ok(editor(h,calculate14(h),{step:0}).includes('data-action="race14" data-value="'+h.race+'">'+image))
      images.add(image)
    }
  }
  assert.equal(images.size,66)
})

test('MPMM keeps all races alongside its bestiary entries in the offline reference',()=>{
  const results=findEntries(ALL,'',{bookCode:'MPMM'},new Set(),guide14)
  assert.equal(results.length,296)
  assert.equal(results.filter(e=>e.type===4).length,30)
  assert.equal(guide14.book.size,6040)
  for(const [section,fields] of Object.entries(guide14.filters)){
    const books=fields.find(([key])=>key==='bookCode')
    assert.equal(!!books?.[2].some(([name])=>name==='MPMM'),section==='4'||section==='9')
  }
  for(const r of mpmmRaces14){
    const e=results.find(e=>e.key==='14/race/'+r.id)
    assert.equal(e.source,r.url)
    assert.equal(e.type,4)
    assert.equal(e.fields['Тип существа'],r.fey?'Фея':'Гуманоид')
    const html=article(e.key)
    for(const [name] of [...r.traits,...r.sub.flatMap(s=>s.traits)])assert.ok(html.includes(name),r.name+' · '+name)
    for(const q of [r.en,...r.sub.map(s=>s.en)])
      assert.ok(findEntries(4,q,{},new Set(),guide14).includes(e),q)
  }
})

test('MPMM flexible bonuses stay distinct and survive native and LSS saves for every lineage and size',()=>{
  let count=0
  for(const r of mpmmRaces14)for(let line=0;line<Math.max(1,r.sub.length);line++)
    for(const size of r.flexibleSize?['Маленький','Средний']:[r.size])for(const split of [true,false]){
      const h=hero(r.id,{'race.size':size,'race.bonuses':split?'Три по +1':'+2 и +1',
        'race.stat.0':'Харизма','race.stat.1':'Харизма','race.stat.2':'Интеллект'})
      h.line=line
      const d=calculate14(h),o=d.origin
      assert.equal(o.size,size)
      assert.deepEqual(o.bonuses,split?[1,0,0,1,0,1]:[1,0,0,0,0,2])
      assert.ok(!pick(o,'stat.1').options.includes('Харизма'))
      assert.ok(o.languages.includes('Общий')&&o.languages.includes(pick(o,'language.0').value))
      const ui=editor(h,d,{step:0})
      for(const g of o.groups.filter(g=>g.key.startsWith('race.'))){
        assert.ok(ui.includes('data-key="choice.'+g.key+'"'))
        assert.equal(new Set(g.options).size,g.options.length)
      }
      roundtrip(h)
      assert.deepEqual(read14(JSON.parse(JSON.stringify(h))),h)
      count++
    }
  assert.equal(count,88)
})

test('MPMM sheet, print and LSS show only the selected variant at the appropriate level',()=>{
  for(const r of mpmmRaces14.filter(t=>t.variants))for(const option of r.variants.options){
    const h=hero(r.id,{['race.'+r.id+'.variant']:option})
    const d=calculate14(h),o=d.origin
    assert.deepEqual(o.raceTraits.filter(([name])=>r.variants.options.includes(name)).map(([name])=>name),[option])
    const brief=o.raceTraits.find(([name])=>name===option)[1]
    assert.ok(sheet(h,d).includes(brief))
    assert.ok(sheet(h,d,true).includes(brief))
    assert.ok(!sheet(h,d,true,false).includes(brief))
    assert.ok(toLss(h).data.includes(brief))
    roundtrip(h)
  }
  const h=hero('aasimar',{'race.aasimar.variant':'Сияющая душа'},2)
  assert.equal(calculate14(h).origin.raceVariant,undefined)
  change14(h,calculate14(h),'level',3)
  assert.equal(calculate14(h).origin.raceVariant,'Сияющая душа')
  change14(h,calculate14(h),'race',race('human'))
  const o=calculate14(h).origin
  assert.deepEqual(o.bonuses,[1,1,1,1,1,1])
  assert.equal(o.raceTraits,undefined)
})

test('Trance, Astral Knowledge and satyr music grant distinct proficiencies without adding equipment',()=>{
  for(const id of ['githyanki','eladrin','sea-elf','shadar-kai']){
    const h=hero(id,{['race.'+id+'.training.0']:'Длинный меч',['race.'+id+'.training.1']:'Лютня'})
    const d=calculate14(h),o=d.origin
    assert.ok(o.weapons.includes('Длинный меч'))
    assert.ok(!d.items.some(i=>i.item.name==='Длинный меч'))
    const second=pick(o,id+'.training.1')
    if(id==='githyanki')assert.equal(second,undefined)
    else{
      assert.ok(d.prof.tools.includes('Лютня'))
      assert.ok(!second.options.includes('Длинный меч'))
    }
    roundtrip(h)
    h.path.fill('fighter')
    assert.ok(!pick(calculate14(h).origin,id+'.training.0').options.includes('Длинный меч'))
  }
  assert.ok(calculate14(hero('satyr',{'race.music':'Лютня'})).prof.tools.includes('Лютня'))
})

test('2014 public LSS fields recover genasi lineage and size without an embedded save',()=>{
  const h=hero('genasi',{'race.size':'Маленький','race.spellStat':'Харизма'})
  h.line=3
  const file=toLss(h)
  delete file.forge14
  const copy=importFile(JSON.stringify(file)).hero
  assert.deepEqual([copy.race,copy.line],[h.race,3])
  assert.equal(calculate14(copy).origin.size,'Маленький')
  assert.equal(calculate14(copy).origin.spellStat,5)
  const data=JSON.parse(file.data)
  data.info.size.value='medium'
  assert.equal(calculate14(importFile(JSON.stringify({...file,data:JSON.stringify(data)})).hero).origin.size,'Средний')
  data.info.size.value='small'
  data.info.race.value='Water Genasi'
  delete data.text.allies
  delete data.text['notes-1']
  const plain=importFile(JSON.stringify({...file,data:JSON.stringify(data)})).hero
  assert.deepEqual([plain.race,plain.line,calculate14(plain).origin.size],[h.race,3,'Маленький'])
})
