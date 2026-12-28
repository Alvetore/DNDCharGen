import test from 'node:test'
import assert from 'node:assert/strict'
import {spells14} from '../dnd-14-spells.js'
import {spellById14} from '../dnd-14-magic.js'
import {create14,read14,calculate14} from '../dnd-14.js'

const spell=id=>spellById14.get(id)
const setting=spells14.filter(s=>s.source==='GGR'||s.source==='SCC')

test('the six guild and college spells have distinct 2014 cards and DnD.su references',()=>{
  const pages={'encode-thoughts':741,'silvery-barbs':3946,'borrowed-knowledge':3938,'kinetic-jaunt':3939,
    'vortex-warp':3947,'wither-and-bloom':3948}
  assert.deepEqual(setting.map(s=>s.id),Object.keys(pages))
  assert.deepEqual(setting.map(s=>s.level),[0,1,2,2,2,2])
  assert.deepEqual(setting.map(s=>s.school),['Очарование','Очарование','Прорицание','Преобразование','Вызов','Некромантия'])
  for(const field of ['id','name','en','url'])assert.equal(new Set(spells14.map(s=>s[field])).size,spells14.length,field)
  for(const s of setting){
    assert.equal(spell(s.id),s)
    assert.equal(s.source,s.id==='encode-thoughts'?'GGR':'SCC')
    assert.equal(s.url,'https://dnd.su/spells/'+pages[s.id]+'-'+s.id+'/')
    assert.equal(s.en.toLowerCase().replaceAll(' ','-'),s.id)
    assert.equal(s.lssId,null)
    assert.equal(s.ritual,false)
    assert.equal(s.attack,false)
    assert.deepEqual(s.optionalClasses,[])
    for(const k of ['name','brief','time','range','duration','components'])assert.match(s[k],/[а-яё]/i,s.id+' '+k)
    for(const k of ['time','range','duration','components','checks'])assert.ok(s.info.includes(s[k]),s.id+' '+k)
  }
})

test('Strixhaven uses 2014 class lists and the Dimir cantrip has no ordinary class grant',()=>{
  assert.deepEqual(spell('silvery-barbs').classes,['bard','sorcerer','wizard'])
  assert.deepEqual(spell('borrowed-knowledge').classes,['bard','cleric','warlock','wizard'])
  assert.deepEqual(spell('kinetic-jaunt').classes,['artificer','bard','sorcerer','wizard'])
  assert.deepEqual(spell('vortex-warp').classes,['artificer','sorcerer','wizard'])
  assert.deepEqual(spell('wither-and-bloom').classes,['druid','sorcerer','wizard'])
  const dimir=spell('encode-thoughts')
  assert.deepEqual(dimir.classes,[])
  assert.match(dimir.brief,/Димиров.*Использованием заклинаний.*Магией договора/)
  const h=read14({...create14(),level:5,path:Array(5).fill('artificer'),picks:{artificer_cantrips:[dimir.id]}})
  const {groups,spells}=calculate14(h).magic.sources.find(s=>s.id==='artificer')
  assert.ok(!spells.some(row=>row.spell===dimir))
  assert.ok(!groups.some(g=>g.pool.includes(dimir)))
  const pool=groups.find(g=>g.key==='artificer_prepared').pool
  assert.deepEqual(pool.filter(s=>s.source==='SCC').map(s=>s.id),['kinetic-jaunt','vortex-warp'])
})

test('setting spell cards distinguish reactions, concentration, priced components and slot scaling',()=>{
  assert.deepEqual(setting.filter(s=>s.concentration).map(s=>s.id),['kinetic-jaunt'])
  assert.deepEqual(setting.filter(s=>s.checks==='Спасбросок Телосложения').map(s=>s.id),['vortex-warp','wither-and-bloom'])
  assert.equal(spell('silvery-barbs').time,'Реакция')
  assert.match(spell('silvery-barbs').brief,/60 футов.*к20.*меньший.*минуты/)
  assert.equal(spell('kinetic-jaunt').time,'Бонусное действие')
  assert.match(spell('kinetic-jaunt').brief,/10 футов.*1к8/)
  assert.match(spell('borrowed-knowledge').components,/25 зм/)
  assert.equal(spell('encode-thoughts').duration,'До 8 ч')
  assert.equal(spell('vortex-warp').range,'90 фт.')
  assert.match(spell('vortex-warp').brief,/добровольно.*выше 2-го.*30 футов/)
  assert.match(spell('wither-and-bloom').brief,/2к6.*Кость Хитов.*выше 2-го.*1к6.*Кость Хитов/)
})
