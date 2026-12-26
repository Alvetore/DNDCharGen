import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {races14,backgrounds14} from '../dnd-14-origins.js'
import {guide14} from '../dnd-14-book.js'
import {findEntries,ALL,SAVED,entryFor,guideFor} from '../book.js'
import {article,reference,referenceHome,referenceRows,referenceFilters,esc} from '../views.js'
import {editor,stepNav,summary,sheetNav,sheet,spellRows14,shopRows14,castMenu14,report14} from '../dnd-14-views.js'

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

test('2014 builder, class choices, sheet navigation and both print variants render all 40 subclasses',()=>{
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
        for(const g of d.choices)assert.ok(html.includes('data-key="choice.'+g.key+'"'),g.key)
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
  assert.equal(count,40)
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

test('2014 offline reader renders 1047 local entries and resolves every related article in its own edition',()=>{
  assert.equal(guide14.book.size,1047)
  assert.deepEqual(guide14.sectionCounts,[361,42,193,12,9,13,40,377])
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

test('2014 search ranks Russian and English titles, supports bookmarks, every offered filter and filter combinations',()=>{
  assert.equal(search(ALL).length,1047)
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
          const field=key==='job'&&e.spell?e.spell.classes:e.spell?.[key]??e[key]
          assert.ok(Array.isArray(field)?field.includes(value):field===value,label+' → '+e.key)
        }
      }
    }
  }
  assert.equal(search(0,'Fireball',{job:'Волшебник',school:'Воплощение',level:'3'})[0].key,fireball)
  assert.equal(search(0,'Fireball',{job:'Жрец',level:'3'}).length,0)
  assert.equal(search(0,'Fireball',{ritual:'true'}).length,0)
})
