import test from 'node:test'
import assert from 'node:assert/strict'
import {book,sectionCounts,findEntries,ALL,SAVED,dndGuide} from '../book.js'
import {classes,backgrounds} from '../catalog.js'
import {species} from '../species.js'
import {calculate,createHero,readHero,rest,changeMagicItem,backgroundFeats,attunementLimit,conditions} from '../rules.js'
import {toLss,importFile} from '../lss.js'
import {sheet,article,editor} from '../views.js'

const make=opts=>({...createHero(),armor:'none',shield:'no',...opts})
const race=id=>species.findIndex(r=>r.id===id)
const key=en=>[...book.values()].find(e=>e.magicItem&&e.en===en).key
const ring=key('Ring of Protection'),cloak=key('Cloak of Protection')
const bracers=key('Bracers of Defense'),stone=key('Stone of Good Luck (Luckstone)')
const apply=(h,k,...actions)=>actions.forEach(a=>assert.ok(changeMagicItem(h,k,a),a+' '+k))
test('reference snapshot, optional Warcraft search and usable stats',()=>{
  assert.deepEqual(sectionCounts,[444,195,197,14,32,70,91,789,566,155,11,657,6,216])
  for(const k of Object.keys(conditions))assert.ok(book.has('glossary/'+k),k)
  for(const e of book.values()){
    if(e.cr){
      assert.ok(e.hp>0&&e.ac>0&&e.fields['Скорость']&&e.fields['Опыт'])
      assert.equal(e.full.split('\n')[1].split('\t').length,6)
    }
    if(e.local)assert.ok(e.source&&!e.source.includes('undefined'),e.key)
  }
  const wow='class/wow/death-knight'
  assert.equal(findEntries(ALL,'').length,book.size-216)
  assert.ok(findEntries(ALL,'Рыцарь смерти',{},new Set(),dndGuide,true).some(e=>e.key===wow))
  assert.equal(findEntries(SAVED,'',{},new Set([wow]))[0].key,wow)
  assert.equal(findEntries(8,'ring of protection',{attune:'true'})[0].key,ring)
  assert.equal(findEntries(11,'badger',{cr:'0'})[0].name,'Барсук')
  assert.match(article('class/pugilist',false,false,10),/aria-current="true"><td>10/)
})
test('equipped and attuned are independent, bonuses reversible, manual slots count',()=>{
  const h=make({attunements:[{name:'Личный амулет',checked:true}],adjustments:{ac:2}})
  const d=calculate(h)
  apply(h,ring,'take','equip')
  assert.equal(calculate(h).ac,d.ac)
  apply(h,ring,'attune')
  assert.equal(calculate(h).ac,d.ac+1)
  assert.deepEqual(calculate(h).saves,d.saves.map(x=>x+1))
  assert.ok(!changeMagicItem(h,ring,'take'))
  assert.ok(!changeMagicItem(h,ring,'remove'))
  apply(h,cloak,'take','attune','equip')
  assert.equal(calculate(h).ac,d.ac+2)
  apply(h,bracers,'take','equip')
  assert.ok(!changeMagicItem(h,bracers,'attune'))
  apply(h,ring,'equip')
  assert.equal(calculate(h).magicGear.count,3)
  assert.equal(calculate(h).ac,d.ac+1)
  apply(h,ring,'attune','remove')
  apply(h,bracers,'attune')
  assert.equal(calculate(h).ac,d.ac+3)
  h.shield='yes'
  assert.equal(calculate(h).ac,calculate({...h,magicItems:[]}).ac+1)
  assert.deepEqual(h.adjustments,{ac:2})
  h.job=classes.findIndex(c=>c.id==='artificer')
  for(const [level,n] of [[9,3],[10,4],[14,5],[18,6]])assert.equal(attunementLimit({...h,level}),n)
})
test('native, LSS and old saves keep items, pins, checks and saves without stacking',()=>{
  const h=make({refs:['glossary/exhaustion'],job:13,level:12})
  const d=calculate(h)
  for(const k of [stone,ring])apply(h,k,'take','equip','attune')
  const current=calculate(h)
  assert.equal(current.initiative,d.initiative+1)
  assert.equal(current.passive[0],d.passive[0]+1)
  assert.deepEqual(current.saves,d.saves.map(v=>v+2))
  for(const data of [h,toLss(h)]){
    const {hero}=importFile(JSON.stringify(data))
    assert.deepEqual(hero.refs,h.refs)
    assert.deepEqual(hero.magicItems,h.magicItems)
    assert.deepEqual(hero.attunements,h.attunements)
    const dd=calculate(hero)
    for(const k of ['ac','initiative','passive','saves','skillBonus'])assert.deepEqual(dd[k],current[k],k)
    assert.match(sheet(hero,dd,true),/Памятки героя/)
    assert.equal(hero.blocks.length,0)
  }
  const clean=readHero({...h,refs:[...h.refs,...h.refs,'pf/class/fighter','__proto__'],magicItems:[...h.magicItems,...h.magicItems,{key:'class/wizard'}]})
  assert.deepEqual(clean.magicItems,h.magicItems)
  assert.deepEqual(clean.refs,h.refs)
  delete h.refs
  delete h.magicItems
  assert.deepEqual(readHero(h).refs,[])
  assert.deepEqual(readHero(h).magicItems,[])
})
test('pugilist progression, rest, species and dark gifts',()=>{
  const h=make({job:13,level:2,race:race('kithkin'),line:1})
  let d=calculate(h)
  assert.equal(d.dark,120)
  assert.equal(d.ac,Math.max(10+d.mods[1],12+d.mods[2]))
  assert.ok(d.attacks.some(a=>a.name==='Безоружный удар'&&a.damage.startsWith('1к8')))
  h.spent.moxie=1
  rest(h,d,false)
  assert.equal(h.spent.moxie,0)
  h.level=20
  h.line=0
  d=calculate(h)
  assert.equal(d.dark,0)
  assert.equal(d.carry,d.scores[0]*30)
  h.damage=50
  h.exhaustion=4
  rest(h,d,false)
  assert.equal(h.damage,10)
  rest(h,d,true)
  assert.equal(h.exhaustion,0)
  for(const [subclass,branch] of classes[h.job].sub.entries()){
    const data=calculate({...h,subclass})
    if(branch.name==='Святой улиц')assert.equal(data.resources.find(r=>r.key==='streetHeal').max,60)
    if(branch.name==='Десница ужаса'){
      const source=data.magic.sources.find(s=>s.key==='blackMagic')
      assert.equal(source.stat,2)
      assert.deepEqual(source.groups.map(g=>g.selected.length),[2,1])
    }
  }
  for(const [bg,b] of backgrounds.entries()){
    if(!b.darkGift)continue
    h.bg=bg
    assert.ok(backgroundFeats(b).length>=9)
    h.choices.darkGift='Касание смерти'
    d=calculate(h)
    assert.equal(d.traits[0],'Касание смерти')
    assert.match(editor(h,d,{step:2}),/Тёмный дар/)
  }
  for(const [i,s] of species.entries()){
    if(i<20)continue
    const hero=make({race:i,level:1})
    const first=calculate(hero)
    if(s.id==='hexblood')assert.deepEqual(first.magic.sources.find(x=>x.key==='innate').fixed.map(g=>g.free),[1,1])
    for(const step of [0,2,4,5,8])assert.doesNotMatch(editor(hero,first,{step,query:'',queryFilter:''}),/NaN|undefined/,s.name)
  }
})
