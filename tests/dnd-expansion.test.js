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
const warlock=classes.findIndex(c=>c.id==='warlock')
const lesson='Уроки древних'
test('each active Lessons invocation grants its own distinct origin feat starting at warlock 2',()=>{
  const h=make({job:warlock,level:2,bg:11,choices:{warlock0:lesson,warlock1:lesson,warlock2:'Договор цепи'}})
  const original=calculate(h)
  assert.equal(original.warnings.filter(w=>w.includes(lesson)).length,2)
  assert.ok(original.special.choices[1].options.includes(lesson))
  assert.ok(!original.special.choices[0].origin.options.includes(original.traits[0]))
  Object.assign(h.choices,{warlock0Origin:'Крепкий',warlock1Origin:'Одарённый'})
  const d=calculate(readHero(h))
  assert.deepEqual(d.traits,[original.traits[0],'Крепкий','Одарённый'])
  assert.equal(d.hp,original.hp+4)
  assert.equal(d.prof.groups.filter(g=>g.key.startsWith('skilled')).length,3)
  assert.ok(!d.special.choices[0].origin.options.includes('Одарённый'))
  assert.ok(!d.special.choices[1].origin.options.includes('Крепкий'))
  const html=editor(h,d,{step:1})
  for(const key of ['warlock0Origin','warlock1Origin'])assert.ok(html.includes('data-key="choices.'+key+'"'))
  assert.match(sheet(h,d),/Уроки древних.*Крепкий.*Уроки древних.*Одарённый/s)
  h.choices.warlock1Origin='Крепкий'
  assert.equal(calculate(h).special.choices[1].origin.value,'')
  h.choices.warlock0='Договор цепи'
  h.choices.warlock1Origin='Увеличение характеристик'
  const changed=calculate(h)
  assert.equal(changed.hp,original.hp)
  assert.equal(changed.special.choices.filter(g=>g.value==='Договор цепи').length,1)
  assert.deepEqual(changed.traits,original.traits)
  h.level=1
  assert.ok(!calculate(h).special.choices[0].options.includes(lesson))
})
test('lessons apply in class progression order without renumbering existing magic initiate choices',()=>{
  const h=make({job:warlock,level:5,bg:11,choices:{feat4:'Посвящённый в магию',list1:'Волшебник'}})
  const cantrips=calculate(h).magic.groups.find(g=>g.key==='miCantrip1')
  h.picks.miCantrip1=[cantrips.pool.at(-1).id]
  Object.assign(h.choices,{warlock0:lesson,warlock0Origin:'Посвящённый в магию',warlock3:lesson,warlock3Origin:'Бдительный'})
  const d=calculate(readHero(h))
  assert.equal(d.magic.sources.find(s=>s.key==='init1').chooseList.value,'Волшебник')
  assert.deepEqual(d.magic.groups.find(g=>g.key==='miCantrip1').selected.map(s=>s.id),h.picks.miCantrip1)
  const source=d.magic.sources.find(s=>s.label.startsWith(lesson))
  assert.deepEqual(source.groups.map(g=>g.max),[2,1])
  assert.ok(!source.chooseList.options.includes('Волшебник'))
  h.choices.warlock3Origin='Друг-фамильяр'
  assert.ok(calculate(h).advances[0].blocked.has('Стихийный фамильяр'))
  h.choices.warlock0Origin='Друг-фамильяр'
  assert.ok(!calculate(h).advances[0].blocked.has('Стихийный фамильяр'))
})
test('secondary warlock lessons survive native and LSS saves, including explicit LSS text without a snapshot',()=>{
  const h=make({job:classes.findIndex(c=>c.id==='bard'),race:race('human'),origin:'Везучий',level:3,path:['warlock','warlock'],
    choices:{warlock_warlock0:lesson,warlock_warlock1:lesson,warlock_warlock0Origin:'Крепкий',warlock_warlock1Origin:'Бдительный'}})
  assert.match(editor(h,calculate(h),{step:1}),/choices.warlock_warlock1Origin/)
  const file=toLss(h)
  const external={...file}
  delete external.forge24
  for(const data of [h,file,external]){
    const {hero}=importFile(JSON.stringify(data))
    const d=calculate(hero)
    assert.deepEqual(d.traits,[d.b.feat,'Везучий','Крепкий','Бдительный'])
    assert.deepEqual(d.jobs[1].special.choices.slice(0,2).map(g=>g.origin.value),['Крепкий','Бдительный'])
  }
  h.level=2
  assert.deepEqual(calculate(h).traits,[backgrounds[h.bg].feat,'Везучий'])
})
test('the print appendix describes only learned features, selected options and feats, with repeated descriptions once',()=>{
  const h=make({job:warlock,level:4,path:['fighter'],style:'Оборона',choices:{
    warlock0:lesson,warlock1:lesson,warlock2:'Договор цепи',warlock0Origin:'Крепкий',warlock1Origin:'Одарённый'}})
  const d=calculate(h)
  const main=sheet(h,d,true,false),full=sheet(h,d,true)
  assert.ok(full.startsWith(main))
  assert.doesNotMatch(main+sheet(h,d),/paperAbilities/)
  const appendix=full.slice(main.length)
  assert.match(appendix,/Способности · Элира Вейл/)
  assert.match(appendix,/Шаг феи.*Ваш покровитель дарует вам способность/s)
  assert.match(appendix,/Второе дыхание.*Бонусным действием/s)
  assert.match(appendix,/Крепкий.*Ваш максимум Хитов/s)
  assert.ok(appendix.includes(d.activeStyles[0]))
  assert.equal(appendix.split('Вы получили знания от древней сущности').length,2)
  assert.doesNotMatch(appendix,/Туманное исчезновение|Дар защитников|<button|undefined/)
})
test('magic item cards offer the same reversible actions after pin or take, without auto-equipping',()=>{
  const h=make({})
  const card=k=>article(k,false,false,h.level,h.refs.includes(k),false,calculate(h))
  const ac=calculate(h).ac
  assert.doesNotMatch(article(ring),/data-action="(?:take|equip|attune)"/)
  assert.doesNotMatch(card(ring),/data-action="(?:equip|attune)"/)
  h.refs.push(ring)
  assert.match(card(ring),/Надеть.*Настроиться/s)
  assert.equal(h.magicItems.length,0)
  apply(h,ring,'equip')
  assert.equal(calculate(h).ac,ac)
  assert.match(card(ring),/Снять.*Нужна настройка/s)
  apply(h,ring,'attune')
  h.refs=[]
  assert.equal(calculate(h).ac,ac+1)
  assert.match(card(ring),/Снять настройку.*\+1 КЗ.*1\/3/s)
  assert.equal(h.magicItems.length,1)
  apply(h,ring,'attune','equip')
  assert.equal(calculate(h).ac,ac)
  const swim=key('Ring of Swimming')
  apply(h,swim,'take')
  assert.match(card(swim),/Надеть/)
  assert.doesNotMatch(card(swim),/data-action="attune"/)
})
test('pinned items respect class, attunement and inventory limits even when attuning first',()=>{
  const staff=key('Staff of Power')
  const h=make({refs:[staff,ring,cloak]})
  const card=k=>article(k,false,false,h.level,true,false,calculate(h))
  assert.match(card(staff),/data-action="attune"[^>]+disabled.*Волшебником/s)
  assert.ok(!changeMagicItem(h,staff,'attune'))
  h.attunements=[1,2,3].map(n=>({name:'Амулет '+n,checked:true}))
  assert.match(card(ring),/Лимит настройки[^>]*disabled/)
  assert.ok(!changeMagicItem(h,ring,'attune'))
  assert.equal(h.magicItems.length,0)
  h.attunements.pop()
  apply(h,ring,'attune')
  assert.deepEqual(h.magicItems,[{key:ring,equipped:false}])
  assert.equal(calculate(h).magicGear.items[0].active,false)
  for(const e of book.values())if(e.magicItem&&e.key!==cloak&&h.magicItems.length<100)changeMagicItem(h,e.key,'take')
  assert.ok(!changeMagicItem(h,cloak,'equip'))
  assert.match(card(cloak),/уже 100 магических предметов/)
})
test('reference snapshot, optional Warcraft search and usable stats',()=>{
  assert.deepEqual(sectionCounts,[444,195,197,14,32,70,91,798,566,155,29,698,6,272])
  assert.equal([...book.keys()].filter(k=>k.startsWith('class/fighter/arcane-shots')).length,9)
  for(const k of Object.keys(conditions))assert.ok(book.has('glossary/'+k),k)
  for(const e of book.values()){
    if(e.cr){
      assert.ok(e.hp>0&&e.ac>0&&e.fields['Скорость']&&e.fields['Опыт'])
      assert.equal(e.full.split('\n')[1].split('\t').length,6)
    }
    if(e.local)assert.ok(e.source&&!e.source.includes('undefined'),e.key)
  }
  const wow='class/wow/death-knight'
  assert.equal(findEntries(ALL,'').length,book.size-272)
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
