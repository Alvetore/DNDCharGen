import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {races14} from '../dnd-14-origins.js'
import {guide14} from '../dnd-14-book.js'
import {racialFeatAllowed14} from '../dnd-14-feats.js'
import {cast14,methods14} from '../dnd-14-magic.js'
import {criticalDice14} from '../dnd-14-strike.js'
import {findEntries} from '../book.js'
import {article,portrait,referenceRows} from '../views.js'
import {editor,sheet,castMenu14} from '../dnd-14-views.js'
import {fromLss,toLss} from '../lss.js'

function hero(id,sub,level=5,choices={}){
  const race=races14.findIndex(r=>r.id===id)
  const line=sub?races14[race].sub.findIndex(s=>s.id===sub):0
  return read14({...create14(),name:'Тест',race,line,level,path:Array(level).fill('fighter'),choices})
}
const variants=races14.flatMap(r=>r.sub.filter(s=>s.source).map(s=>[r,s]))
const search=(q,filter={})=>findEntries(4,q,{raceType:'Разновидность',...filter},new Set(),guide14)

test('all 84 parent cards show their English name, source and physical and language details',()=>{
  const parents=search('',{raceType:'Раса или происхождение'})
  assert.equal(parents.length,84)
  let baseOptions=0
  for(const r of races14){
    const e=guide14.book.get('14/race/'+r.id)
    const lookup=q=>search(q,{raceType:'Раса или происхождение',bookCode:r.source})
    assert.ok(parents.includes(e))
    assert.equal(e.source,r.url)
    assert.ok(r.en&&e.detail.startsWith(r.en),r.id)
    assert.equal(e.en,r.en)
    for(const field of ['Тип существа','Размер','Скорость','Характеристики','Языки','Источник'])
      assert.ok(e.fields[field],r.id+' '+field)
    for(const q of [r.name,r.en])assert.ok(lookup(q).includes(e),q)
    if(!['PHB','TCE'].includes(r.source))continue
    for(const s of r.sub){
      if(s.source){
        assert.ok(!Object.hasOwn(e.fields,s.name),s.id)
        assert.ok(e.linkedFields['Разновидности из других книг'].includes(e.key+'/'+s.id))
      }else if(s.brief){
        baseOptions++
        assert.ok(s.en&&e.full.includes(s.brief),s.id)
        for(const q of [s.name,s.en])assert.ok(lookup(q).includes(e),q)
      }
    }
  }
  assert.equal(baseOptions,23)
})

test('PHB and Tasha cards distinguish alternative increases, sizes and spell grants',()=>{
  const card=id=>guide14.book.get('14/race/'+id)
  const custom=card('custom-lineage').fields
  assert.equal(custom.Размер,'Средний или Маленький')
  assert.equal(custom.Характеристики,'+2 к одной характеристике на выбор')
  assert.match(custom['Выборочная особенность'],/60 фт.*навыком/)
  assert.ok(!custom['Тёмное зрение'])
  assert.match(card('human').fields['Альтернативный человек'],/\+1 к двум разным/)
  assert.match(card('half-elf').fields.Характеристики,/Харизма \+2.*двум другим/)
  assert.match(card('elf').fields['Лесной эльф'],/35 фт\./)
  assert.match(card('elf').fields['Тёмный эльф (дроу)'],/120 фт\./)
  assert.equal(card('dwarf').fields.Скорость,'25 фт.')
  for(const [id,label,spells] of [
    ['elf','Магия дроу',['dancing-lights','faerie-fire','darkness']],
    ['gnome','Заговор лесного гнома',['minor-illusion']],
    ['tiefling','Адское наследие',['thaumaturgy','hellish-rebuke','darkness']]
  ]){
    const keys=spells.map(spell=>'14/spells/'+spell)
    assert.deepEqual(card(id).linkedFields[label],keys)
    const html=article(card(id).key)
    for(const key of keys)assert.ok(html.includes('data-value="'+key+'"'),id+' '+key)
  }
})

test('45 detailed lineages from six sources are findable, linked and reachable from the nine PHB races',()=>{
  assert.equal(variants.length,45)
  assert.equal(new Set(variants.map(([r])=>r.id)).size,9)
  assert.equal(search('').length,45)
  for(const [bookCode,n] of Object.entries({MTF:13,RLW:13,SCAG:11,EGW:4,FTD:3,POA:1}))
    assert.equal(search('',{bookCode}).length,n,bookCode)
  assert.equal(search('Mark of Finding').length,2)
  for(const [r,s] of variants){
    const base=guide14.book.get('14/race/'+r.id),key=base.key+'/'+s.id,e=guide14.book.get(key)
    assert.ok(base.linkedFields['Разновидности из других книг'].includes(key))
    assert.deepEqual(e.linkedFields['Основная раса'],[base.key])
    assert.equal(e.bookCode,s.source)
    assert.ok(e.source.startsWith(r.url+'#')&&!e.source.endsWith('#undefined'))
    for(const q of [s.name,s.en])assert.ok(search(q,{bookCode:s.source}).includes(e),q)
    const html=article(key)
    for(const [name,text] of s.traits){
      assert.ok(html.includes(name),s.id+' · '+name)
      assert.ok(e.full.includes(text))
    }
    for(const spell of [...s.spells||[],...(s.innate||[]).map(([,id])=>id)])
      assert.ok(html.includes('14/spells/'+spell),s.id+' '+spell)
    const h=hero(r.id,s.id),d=calculate14(h)
    assert.ok(editor(h,d,{step:0}).includes(key))
    assert.ok(sheet(h,d).includes(key))
    assert.equal(e.fields['Размер'],d.origin.size)
    assert.ok(e.fields['Скорость'].startsWith(d.origin.speed+' фт.'))
  }
})

test('10 original portrait pairs and five matching MPMM pairs use the selected subrace in every view',()=>{
  const images=new Set()
  for(const [r,s] of variants){
    const h=hero(r.id,s.id)
    for(const portraitStyle of ['male','female']){
      h.portraitStyle=portraitStyle
      const tile=portrait(h)
      if(tile.includes('art14-lineages'))images.add(tile)
      if(['duergar','sea-elf','eladrin','deep-gnome','shadar-kai'].includes(s.id))
        assert.equal(tile,portrait({...hero(s.id),portraitStyle}))
      assert.ok(editor(h,calculate14(h),{step:0}).includes('data-action="race14" data-value="'+h.race+'">'+tile),s.id)
      if(portraitStyle==='female')assert.ok(referenceRows([guide14.book.get('14/race/'+r.id+'/'+s.id)],new Set()).includes(tile),s.id)
    }
  }
  assert.equal(images.size,20)
})

test('LSS round trips all lineages and preserves the 84 parent race identities despite duplicate names',()=>{
  for(const [race,r] of races14.entries())for(let line=0;line<Math.max(1,r.sub.length);line++){
    const h=hero(r.id,r.sub[line]?.id)
    const file=toLss(h)
    assert.deepEqual(fromLss(file).hero,h)
    delete file.forge14
    const saved=fromLss(file).hero
    assert.deepEqual([saved.race,saved.line],[race,line],r.id+' '+line)
  }
  const file=toLss(hero('duergar'))
  delete file.forge14
  const data=JSON.parse(file.data)
  data.info.race.value='Duergar · MTF'
  const h=fromLss({...file,data:JSON.stringify(data)}).hero
  assert.equal(races14[h.race].id,'dwarf')
  assert.equal(races14[h.race].sub[h.line].id,'duergar')
})

test('older Underdark lineages grant Undercommon and darkvision without importing MPMM traits',()=>{
  for(const [id,sub] of [['dwarf','duergar'],['gnome','deep-gnome']]){
    const d=calculate14(hero(id,sub))
    assert.equal(d.dark,120)
    assert.ok(d.prof.languages.includes('Подземный'))
    assert.ok(!d.wards.resist.includes('Психический'))
    assert.equal(racialFeatAllowed14('svirfneblin-magic',id,sub),id==='gnome')
  }
  assert.ok(!calculate14(hero('dwarf','duergar',2)).magic.sources.some(s=>s.id==='race'))
  const h=hero('dwarf','duergar'),d=calculate14(h),src=d.magic.sources.find(s=>s.id==='race')
  assert.equal(src.stat,3)
  const row=src.spells.find(x=>x.spell.id==='enlarge-reduce')
  assert.equal(methods14(d,row).length,1)
  assert.doesNotMatch(castMenu14(h,d,'race',row.spell.id),/<option>Уменьшение/)
  for(const opts of [{self:false},{choice:'Уменьшение'}])assert.equal(cast14(h,d,'race',row.spell.id,row.daily,opts),false)
  assert.ok(cast14(h,d,'race',row.spell.id,row.daily))
  assert.equal(h.focus.choice,'Увеличение')
})

test('the Mark of Finding replaces Half-Orc endurance, Intimidation and savage criticals',()=>{
  const h=hero('half-orc','mark-finding'),d=calculate14(h),base=calculate14(hero('half-orc'))
  assert.ok(!d.origin.skills.includes('Запугивание')||d.origin.backgroundSkills.includes('Запугивание'))
  assert.ok(!d.resources.some(r=>r.key==='endurance'))
  assert.ok(base.resources.some(r=>r.key==='endurance'))
  const weapon=base.attacks.find(a=>criticalDice14(base,a,8).length)
  assert.ok(weapon)
  assert.deepEqual(criticalDice14(d,weapon,8),[])
  assert.doesNotMatch(toLss(h).data,/Непоколебимая стойкость/)
})

test('MTF elf and SCAG halfling alternatives keep their specific proficiencies, seasons and spells',()=>{
  const sea=calculate14(hero('elf','sea-elf'))
  assert.equal(sea.swim,30)
  assert.ok(sea.origin.languages.includes('Акван'))
  assert.deepEqual(sea.origin.weapons,['Копьё','Трезубец','Лёгкий арбалет','Сеть'])
  assert.deepEqual(calculate14(hero('elf','shadar-kai')).origin.resist,['некротический'])
  for(const level of [1,3]){
    const h=hero('elf','eladrin',level,{'race.eladrin.variant':'Лето'})
    const d=calculate14(h)
    assert.equal(d.origin.raceTraits.some(([n])=>n==='Лето'),level>=3)
    assert.equal(d.origin.raceTraits.some(([n])=>n==='Зима'),false)
    assert.equal(d.origin.variantStat,level>=3?5:undefined)
  }
  for(const [id,sub,spells] of [['halfling','lotusden',['druidcraft','entangle','spike-growth']],['elf','pallid',['light','sleep','invisibility']]]){
    const d=calculate14(hero(id,sub)),src=d.magic.sources.find(s=>s.id==='race')
    assert.equal(src.stat,4)
    assert.deepEqual(src.spells.map(row=>row.spell.id),spells)
    assert.ok(src.spells.every(row=>row.noMaterial))
  }
  assert.ok(calculate14(hero('halfling','ghostwise')).origin.raceTraits.some(([n])=>n==='Безмолвная речь'))
})
