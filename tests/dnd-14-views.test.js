import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {toLss,fromLss} from '../lss.js'
import {races14,backgrounds14} from '../dnd-14-origins.js'
import {guide14} from '../dnd-14-book.js'
import {findEntries,ALL,SAVED,entryFor,guideFor} from '../book.js'
import {article,reference,referenceHome,referenceRows,referenceFilters,esc,art14} from '../views.js'
import {editor,stepNav,summary,sheetNav,sheet,originRows14,spellRows14,shopRows14,castMenu14,report14} from '../dnd-14-views.js'

const ui={query:'',spellLevel:'',queryFilter:'',group:''}
const headings=['Выберите расу','Выберите класс','Предыстория','Характеристики','Владения','Заклинания','Стартовое снаряжение','Личность героя']
const fireball='14/spells/fireball'
const search=(type,q='',filters={},saved=new Set())=>findEntries(type,q,filters,saved,guide14)
const values=(html,action)=>[...html.matchAll(new RegExp('data-action="'+action+'"[^>]*?data-value="([^"]+)"','g'))].map(m=>m[1])
function check(html,context){
  assert.ok(html.length,context)
  const bad=html.match(/.{0,30}(?:undefined|NaN|Infinity|\[object Object\]|next\.dnd\.su|<script|<iframe|>null<).{0,30}/)
  assert.ok(!bad,context+' · '+bad?.[0])
  const links=values(html,'read')
  for(const key of links)assert.ok(guide14.book.has(key),context+' → '+key)
  return links
}

test('2014 race cards keep original indices and distinguish source, creature type and matching lineages',()=>{
  const h=create14(),d=calculate14(h),before=JSON.stringify(h)
  const list=filter=>originRows14(h,{step:0,...filter})
  const html=editor(h,d,{step:0})
  assert.doesNotMatch(html,/data-key="race"/)
  assert.deepEqual(values(html,'race14').map(Number).sort((a,b)=>a-b),races14.map((r,i)=>i))
  const birds=values(list({query:'  AARAKOCRA '}),'race14')
  assert.deepEqual(birds.map(i=>races14[i].source).sort(),['MPMM','POA'])
  for(const i of birds){
    const source=races14[i].source
    const result=list({query:'Ааракокра',originBook14:source})
    assert.deepEqual(values(result,'race14'),[i])
    assert.ok(result.includes('<small class="raceSource14">'+source+'</small>'))
  }
  const elf=races14.findIndex(r=>r.id==='elf'),line=races14[elf].sub.findIndex(s=>s.id==='drow')
  assert.ok(list({query:'темный эльф',originBook14:'PHB'}).includes('data-line="'+line+'" data-action="race14" data-value="'+elf+'"'))
  assert.equal(values(list({originBook14:'FTD'}),'race14').length,3)
  assert.deepEqual(values(list({originType14:'Конструкт'}),'race14').map(i=>races14[i].id),['autognome'])
  assert.match(list({originBook14:'PHB',originType14:'Конструкт'}),/Совпадений нет/)
  assert.equal(JSON.stringify(h),before)
})

test('2014 background filters include optional skills and variants without changing the saved choice',()=>{
  const h=create14(),d=calculate14(h),before=JSON.stringify(h)
  const list=filter=>originRows14(h,{step:2,...filter})
  const html=editor(h,d,{step:2})
  assert.doesNotMatch(html,/data-key="bg"|value="HDQ"|value="OTA"/)
  assert.deepEqual(values(html,'bg14').map(Number),backgrounds14.map((b,i)=>i))
  assert.match(html,new RegExp('data-value="'+h.bg+'" aria-pressed="true"'))
  const ids=filter=>values(list(filter),'bg14').map(i=>backgrounds14[i].id)
  assert.deepEqual(ids({originBook14:'PHB',query:'sailor'}),['sailor'])
  assert.deepEqual(ids({query:'Пират'}),['sailor'])
  assert.match(list({query:'Пират'}),/data-variant="Пират"/)
  assert.match(list({originBook14:'SCAG',originSkill14:'Расследование'}),/data-variant="Сыщик"/)
  assert.match(list({query:'Городской стражник',originSkill14:'Расследование'}),/data-variant="Сыщик"/)
  assert.deepEqual(ids({query:'Городской стражник',originSkill14:'Атлетика'}),['city-watch'])
  assert.ok(ids({originSkill14:'Скрытность'}).includes('urban-bounty-hunter'))
  assert.match(list({originBook14:'PHB',query:'Сыщик'}),/Совпадений нет/)
  assert.equal(JSON.stringify(h),before)
})

test('2014 artificer and custom lineage use three distinct tiles without replacing PHB artwork',()=>{
  const c=classes14.findIndex(c=>c.id==='artificer'),r=races14.findIndex(r=>r.id==='custom-lineage')
  assert.match(art14(c,'class'),/art14-tce" style="--x:0%/)
  assert.match(art14(r,'male'),/art14-tce" style="--x:50%/)
  assert.match(art14(r,'female'),/art14-tce" style="--x:100%/)
  assert.match(art14(r,'class'),/art14-class/)
  assert.match(art14(r-1,'male'),/art14-male/)
})

test('2014 builder, class choices, sheet navigation and both print variants render all 118 subclasses',()=>{
  let count=0
  for(const c of classes14)for(const [i,sub] of c.sub.entries()){
    const context=c.name+' · '+sub.name
    const h=read14({...create14(),name:'Тест <Герой>',journal:'</textarea><script>1</script>',level:20,path:Array(20).fill(c.id),
      subclasses:{[c.id]:i},race:count%races14.length,bg:count%backgrounds14.length,refs:[fireball],
      advances:{4:{feat:'alert'},8:{a:1,b:2}},damage:2,exhaustion:1,conditions:['poisoned']})
    count++
    const d=calculate14(h)
    check(summary(h,d),context+' · сводка')
    check(report14(d),context+' · проверка')
    for(const [step,heading] of headings.entries()){
      const html=editor(h,d,{...ui,step,query:step===6?'кинжал':''})
      const links=check(html,context+' · '+heading)
      assert.ok(html.includes('<h2>'+heading+'</h2>'),context+' · '+heading)
      assert.ok(values(html,'step').includes(String(step+1)),context+' · далее')
      if(step===1){
        assert.ok(links.includes('14/class/'+c.id))
        assert.ok(links.includes('14/sub/'+c.id+'/'+(i+1)))
      }
      for(const g of d.choices){
        const page=g.key.startsWith('tceSpells.')||g.key==='egwSpells.wizard'?5:g.key.startsWith('feat.')||g.key==='invocationAdept'?3:1
        if(step===page)assert.ok(html.includes('data-key="choice.'+g.key+'"'),g.key)
      }
      if(step===3)assert.ok(links.includes('14/feats/alert'))
    }
    const parts=['top','resources','checks','skills','origin','attacks','refs','features','states','inventory','notes']
    if(d.magic.sources.length)parts.push('magic')
    const nav=sheetNav(h,d)
    check(nav,context+' · навигация')
    assert.deepEqual(values(nav,'jump').sort(),parts.sort(),context)
    const live=editor(h,d,{...ui,step:8})
    assert.ok(live.includes('data-action="hitDie14"'),context)
    const full=sheet(h,d,true),compact=sheet(h,d,true,false)
    for(const html of [live,full,compact]){
      const links=check(html,context+' · лист')
      assert.ok(links.includes(fireball)&&links.includes('14/sub/'+c.id+'/'+(i+1)),context)
      assert.deepEqual([...html.matchAll(/data-part="([^"]+)"/g)].map(m=>m[1]).sort(),parts,context)
      assert.ok(html.includes('Тест &lt;Герой&gt;'))
      assert.ok(html.includes(esc(h.journal)))
    }
    assert.ok(full.includes(esc(sub.features[0][2])),context+' · описание умения')
    assert.ok(!compact.includes(esc(sub.features[0][2])),context+' · краткая печать')
    for(const g of d.magic.groups)check(spellRows14(d,{...ui,group:g.key}),context+' · '+g.key)
    for(const src of d.magic.sources)for(const row of src.spells){
      const menu=castMenu14(h,d,src.id,row.spell.id)
      assert.ok(check(menu,context+' · '+row.spell.name).includes('14/spells/'+row.spell.id))
    }
  }
  assert.equal(count,118)
})

test('2014 class builder handles all score modes including disabled increment and decrement controls',()=>{
  const h=create14()
  for(let step=0;step<=8;step++){
    const nav=stepNav(step)
    check(nav,'Этап '+step)
    assert.ok(nav.includes('data-value="'+step+'" aria-current="step"'))
    assert.ok(nav.includes('Раса'))
  }
  for(const mode of ['auto','standard','buy','manual','roll']){
    h.mode=mode
    const html=editor(h,calculate14(h),{...ui,step:3})
    check(html,mode)
    assert.equal(values(html,'score14').length,mode==='auto'?0:12)
  }
  const d=calculate14(h)
  assert.ok(!values(sheetNav(h,d),'jump').includes('refs'))
  assert.ok(!values(sheetNav(h,d),'jump').includes('magic'))
  for(const queryFilter of ['weapons','armor','other']){
    const keys=check(shopRows14(d,{...ui,queryFilter}),queryFilter)
    assert.ok(keys.length)
    const expected={weapons:'Оружие',armor:'Доспехи и щиты',other:'Снаряжение'}[queryFilter]
    assert.ok(keys.every(k=>entryFor(k).group===expected))
  }
})

test('2014 offline reader renders core and setting books and resolves every related article in its own edition',()=>{
  assert.equal(search(ALL,'',{bookCode:'PHB'}).length,1170)
  assert.deepEqual(guide14.sectionCounts,[524,105,194,16,129,89,118,1056,934,2875])
  const home=referenceHome([fireball],new Set([fireball]),guide14)
  check(home,'Главная справочника')
  assert.deepEqual(values(home,'refType').map(Number),guide14.sectionOrder)
  assert.match(reference('dnd5e14'),/value="dnd5e14"\s+selected/)
  for(const type of guide14.sectionOrder){
    const entries=search(type)
    assert.equal(entries.length,guide14.sectionCounts[type])
    const keys=check(referenceRows(entries,new Set()),guide14.sections[type])
    assert.deepEqual(keys,entries.map(e=>e.key))
    for(const e of entries){
      assert.equal(guideFor(e.key),guide14)
      assert.equal(entryFor(e.key),e)
      const html=article(e.key)
      const links=check(html,e.key)
      assert.ok(html.includes(esc(e.name))&&html.includes('5e14'),e.key)
      assert.ok(e.source.startsWith('https://dnd.su/')&&html.includes('href="'+esc(e.source)+'"'),e.key)
      for(const k of e.related)assert.ok(links.includes(k),e.key+' → '+k)
    }
  }
})

test('2014 reprints use the same spell and bookmark under either book filter',()=>{
  for(const [code,primary,start,count] of [['POA','XGE',373,43],['SCAG','TCE',458,4]]){
    const reprints=search(0,'',{bookCode:code})
    const first=new Set(search(0,'',{bookCode:primary}))
    assert.deepEqual(reprints.map(e=>Number(e.source.split('/')[4].split('-')[0])).sort(),Array.from({length:count},(_,i)=>start+i))
    for(const e of reprints){
      assert.ok(first.has(e))
      assert.deepEqual(e.bookCodes,[primary,code])
      assert.equal(e.spell.source,primary)
      assert.ok(referenceRows([e],new Set(),guide14).includes(primary+' / '+code))
    }
  }
  assert.equal(search(0,'Tenser’s floating disk')[0].key,'14/spells/tensers-floating-disk')
  assert.deepEqual(search(0,'Green-Flame Blade',{bookCode:'SCAG',level:'0'}).map(e=>e.key),['14/spells/green-flame-blade'])
})

test('2014 sidekicks are reference entries with links to the starter profiles, separate from player classes',()=>{
  const heroes=search(3,'',{classType:'Класс героя'})
  assert.deepEqual(new Set(heroes.map(e=>e.key)),new Set(classes14.map(c=>'14/class/'+c.id)))
  for(const e of heroes)assert.equal(search(3,e.en)[0],e)
  const roles=search(3,'',{classType:'Напарник',bookCode:'TCE'})
  assert.deepEqual(new Set(roles.map(e=>e.en)),new Set(['Warrior Sidekick','Expert Sidekick','Spellcaster Sidekick']))
  const starters=roles.flatMap(e=>{
    assert.match(e.full,/20-го уровня|20-й уровень|20-м уровне/)
    assert.equal(search(3,e.en)[0],e)
    const keys=e.linkedFields['Готовые напарники из базового набора']
    for(const k of keys)assert.deepEqual(entryFor(k).linkedFields['Правила напарника из Таши'],[e.key])
    return keys
  })
  assert.equal(new Set(starters).size,8)
  const caster=entryFor('14/sidekick/spellcaster')
  assert.match(caster.fields['Ячейки · 13–20-й уровни'],/4\/3\/3\/3\/2/)
  const h=create14()
  h.refs=[...roles.map(e=>e.key),...starters,'14/invocation/0','14/invocation/phb/0','14/spells/green-flame-blade']
  assert.deepEqual(read14(h).refs,h.refs)
  assert.deepEqual(fromLss(toLss(h)).hero.refs,h.refs)
})

test('2014 feature choices are reachable from their class or subclass, including PHB options',()=>{
  const counts=[
    ['Воин','Боевой стиль',6,11],['Следопыт','Боевой стиль',4,7],['Паладин','Боевой стиль',4,7],
    ['Колдун','Предмет договора',3,4],['Колдун','Таинственные воззвания',32,54],
    ['Воин','Боевое превосходство',16,23],['Монах','Ученик стихий',16,16],['Чародей','Метамагия',8,10]
  ]
  const allKeys=new Set()
  for(const [job,name,base,total] of counts){
    const parent=search(7,name,{job,bookCode:'PHB'}).find(e=>e.name===name&&e.linkedFields?.Варианты)
    const keys=parent.linkedFields.Варианты
    assert.equal(new Set(keys).size,total,name)
    assert.equal(keys.filter(k=>entryFor(k).bookCode==='PHB').length,base,name)
    const links=values(article(parent.key),'read')
    for(const key of keys){
      const option=entryFor(key)
      assert.ok(links.includes(key),key)
      assert.equal(option.job,job)
      assert.ok(option.brief&&search(7,option.name,{job}).includes(option))
      allKeys.add(key)
    }
  }
  assert.equal([...allKeys].filter(k=>entryFor(k).bookCode==='PHB').length,89)
  assert.equal(entryFor('14/invocation/0').bookCode,'XGE')
  assert.equal(entryFor('14/invocation/14').bookCode,'TCE')
  assert.ok(entryFor('14/invocation/phb/0').name==='Взгляд двух разумов')
})

test('subclass cards distinguish spells to learn from prepared spells and link each class milestone',()=>{
  const exact=en=>search(6,en).find(e=>e.en===en)
  const spells=(en,label)=>exact(en).linkedFields[label].map(key=>entryFor(key).spell.en)
  assert.deepEqual(spells('Life Domain','Подготовлены · 1 ур.'),['Bless','Cure Wounds'])
  assert.deepEqual(spells('Alchemist','Подготовлены · 3 ур.'),['Healing Word','Ray of Sickness'])
  assert.deepEqual(spells('The Fiend','Для изучения · 5 ур.'),['Fireball','Stinking Cloud'])
  assert.deepEqual(spells('Gloom Stalker','Известны · 17 ур.'),['Seeming'])
  assert.deepEqual(spells('Circle of Spores','Подготовлены · 3 ур.'),['Blindness/Deafness','Gentle Repose'])
  assert.equal(spells('Circle of the Land','Арктика · по два на 3, 5, 7 и 9 ур.').length,8)
  assert.deepEqual(spells('The Genie','Таинственный арканум · 17 ур.'),['Wish'])
  assert.deepEqual(spells('Divine Soul','Добро'),['Cure Wounds'])
})

test('2014 mundane gear lists the PHB price, weight and capacity',()=>{
  for(const [id,price,weight] of [['priests-pack',19,24],['poisoners-kit',50,2]]){
    const e=entryFor('14/gear/'+id)
    assert.equal(e.fields.Цена,price+' ЗМ')
    assert.equal(e.fields.Вес,weight+' фнт.')
    assert.equal(e.fields.Источник,'Книга игрока 2014')
  }
  assert.match(entryFor('14/gear/jug').brief,/галлон/)
  assert.match(entryFor('14/gear/backpack').brief,/30 фунтов/)
  assert.match(entryFor('14/gear/ball-bearings').brief,/ЛОВ Сл 10/)
  assert.equal(entryFor('14/gear/shield').fields.КЗ,'+2')
})

test('2014 search ranks Russian and English titles, supports bookmarks, every offered filter and filter combinations',()=>{
  assert.equal(search(ALL).length,guide14.book.size)
  for(const q of ['Fireball','Огненный шар'])assert.equal(search(ALL,q)[0].key,fireball)
  assert.equal(search(ALL,'Второе дыхание')[0].job,'Воин')
  assert.equal(search(ALL,'5e24').length,0)
  assert.deepEqual(search(SAVED,'',{},new Set([fireball,'spells/10514-fireball'])).map(e=>e.key),[fireball])
  for(const [type,fields] of Object.entries(guide14.filters)){
    const controls=referenceFilters(+type,guide14)
    check(controls,'Фильтры '+type)
    for(const [key,,options] of fields){
      assert.ok(controls.includes('data-ref-filter="'+key+'"'))
      for(const option of options){
        const value=Array.isArray(option)?option[0]:option
        const hits=search(+type,'',{[key]:String(value)})
        const label=guide14.sections[type]+' · '+key+' · '+value
        assert.ok(hits.length,label)
        for(const e of hits){
          const field=key==='job'&&e.spell?e.spell.classes:key==='bookCode'&&e.bookCodes?e.bookCodes:e.spell?.[key]??e[key]
          assert.ok(Array.isArray(field)?field.includes(value):field===value,label+' → '+e.key)
        }
      }
    }
  }
  assert.equal(search(0,'Fireball',{job:'Волшебник',school:'Воплощение',level:'3'})[0].key,fireball)
  assert.equal(search(0,'Fireball',{job:'Жрец',level:'3'}).length,0)
  assert.equal(search(0,'Fireball',{ritual:'true'}).length,0)
})
