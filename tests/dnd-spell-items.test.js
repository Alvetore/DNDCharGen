import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {calculate,campaignReward,castSpell,changeMagicItem,createHero,d20Test,readHero,rest} from '../rules.js'
import {fromLss,toLss} from '../lss.js'
import {magicReaderTools,sheet,slotDetails} from '../views.js'

const items=[...book.values()].filter(e=>e.magicItem)
const item=en=>items.find(e=>e.en===en)
const rod=item('Rod of the Pact Keeper')
const fixed=n=>item('Rod of the Pact Keeper, +'+n)
const spell=en=>spells.find(s=>s.en===en)
const job=id=>classes.findIndex(c=>c.id===id)
const hero=(id='warlock',options={})=>({...createHero(),race:3,bg:11,level:5,job:job(id),...options})
const source=h=>calculate(h).magic.sources[0]
const apply=(h,e,...actions)=>{
  for(const action of actions)assert.ok(changeMagicItem(h,e.key,action),e.name+' · '+action)
}
const wear=(h,e)=>apply(h,e,'take','equip','attune')
const restore=(h,e=rod)=>changeMagicItem(h,e.key,'recoverPact')

test('every catalog item with a spell attack or save DC field uses the stated bonus exactly once',()=>{
  const expected=new Map([
    ['Robe of the Archmagi',['wizard',2,2]],['Robe of Thayan Arcana',['warlock',1,1]],
    ['Talisman of Pure Good',['cleric',2,0]],['Talisman of Ultimate Evil',['warlock',2,0]],
    ['Staff of the Woodlands',['druid',2,0]],['Staff of Power',['wizard',2,0]],['Staff of the Magi',['wizard',2,0]]
  ])
  const catalog=items.filter(e=>e.fields['Атаки заклинаниями']||e.fields['Сл заклинаний'])
  assert.deepEqual(new Set(catalog.map(e=>e.en)),new Set(expected.keys()))
  for(const e of catalog){
    const [id,attack,dc]=expected.get(e.en)
    const h=hero(id),before=calculate(h),base=before.magic.sources[0]
    apply(h,e,'take','equip')
    assert.equal(source(h).attack,base.attack)
    apply(h,e,'attune')
    const d=calculate(h),src=d.magic.sources[0]
    assert.equal(src.attack,base.attack+attack,e.en)
    assert.equal(src.dc,base.dc+dc,e.en)
    assert.doesNotMatch(d.magicGear.items[0].effect,/вручную/)
    if(e.en==='Staff of Power'){
      assert.equal(d.ac,before.ac+2)
      assert.deepEqual(d.saves,before.saves.map(x=>x+2))
    }
    if(e.en==='Robe of Thayan Arcana')assert.equal(d.ac,before.ac)
    apply(h,e,'equip')
    assert.equal(source(h).attack,base.attack)
    assert.equal(source(h).dc,base.dc)
  }
  const wizard=hero('wizard')
  for(const e of [rod,item('Talisman of Pure Good')]){
    apply(wizard,e,'take','equip')
    assert.equal(changeMagicItem(wizard,e.key,'attune'),false)
    assert.equal(calculate(wizard).magicGear.items.at(-1).active,false)
  }
})

test('all fixed pact rods affect warlock spell attacks and saves, never damage or True Strike',()=>{
  for(const n of [1,2,3]){
    const h=hero('warlock',{picks:{cantrip:['Eldritch Blast','Toll the Dead','True Strike'].map(en=>spell(en).id)}})
    const before=calculate(h),base=source(h),e=fixed(n)
    apply(h,e,'take','equip')
    assert.equal(source(h).attack,base.attack)
    assert.equal(changeMagicItem(h,e.key,'rodBonus',2),false)
    apply(h,e,'attune')
    const d=calculate(readHero(h))
    assert.equal(d.magic.sources[0].attack,base.attack+n)
    assert.equal(d.magic.sources[0].dc,base.dc+n)
    assert.equal(d20Test(d,'cantrip',0,()=>11).total,11+base.attack+n)
    assert.equal(d.cantrips[1].dc,base.dc+n)
    assert.equal(d.cantrips[2].attack,before.cantrips[2].attack)
    assert.deepEqual(d.cantrips.map(a=>a.damage),before.cantrips.map(a=>a.damage))
    assert.deepEqual(d.attacks,before.attacks)
    assert.doesNotMatch(magicReaderTools(e,false,d),/data-bonus=/)
    assert.doesNotMatch(sheet(h,d,true),/data-action="recoverPact"/)
    apply(h,e,'attune')
    assert.equal(source(h).dc,base.dc)
    assert.equal(calculate(h).magic.rodRecovery,undefined)
  }
})

test('variable rod respects attunement, saves its choice and stacks only with other item families',()=>{
  const h=hero('warlock',{refs:[rod.key]})
  const base=source(h)
  apply(h,rod,'attune')
  assert.equal(source(h).attack,base.attack)
  apply(h,rod,'equip')
  assert.equal(source(h).dc,base.dc+1)
  for(const n of [0,4,1.5,'3'])assert.equal(changeMagicItem(h,rod.key,'rodBonus',n),false)
  assert.equal(changeMagicItem(h,rod.key,'wandBonus',2),false)
  assert.ok(changeMagicItem(h,rod.key,'rodBonus',2))
  const file=toLss(h),data=JSON.parse(file.data)
  assert.equal(data.spellsInfo.mod.value,String(base.attack+2))
  assert.equal(data.spellsInfo.save.value,String(base.dc+2))
  for(const copy of [fromLss(file).hero,readHero(JSON.parse(JSON.stringify(h)))]){
    const d=calculate(copy)
    assert.equal(d.magic.sources[0].dc,base.dc+2)
    for(const html of [sheet(copy,d),magicReaderTools(rod,true,d)])assert.match(html,/data-bonus="2" aria-pressed="true"/)
    wear(copy,fixed(3))
    wear(copy,item('Wand of the War Mage, +1'))
    assert.equal(source(copy).attack,base.attack+4)
    assert.equal(source(copy).dc,base.dc+3)
    assert.equal(calculate(copy).resources.filter(r=>r.key==='pactRod').length,1)
    apply(copy,fixed(3),'equip')
    assert.equal(source(copy).attack,base.attack+3)
    assert.equal(source(copy).dc,base.dc+2)
    copy.attunements.unshift(...[1,2,3].map(i=>({name:'Амулет '+i,checked:true})))
    assert.equal(source(copy).attack,base.attack)
    assert.equal(calculate(copy).magic.rodRecovery,undefined)
  }
})

test('only the warlock source gains the rod even when classes and independent grants use Charisma',()=>{
  for(const [main,side] of [['sorcerer','warlock'],['warlock','sorcerer']]){
    const reward=campaignReward({id:'aa',name:'Дар',stat:5,spells:[{id:spell('Eldritch Blast').id}]})
    const h=hero(main,{level:8,path:[side,side,side],rewards:[reward]})
    const before=calculate(h)
    wear(h,rod)
    wear(h,item('Robe of Thayan Arcana'))
    const d=calculate(h)
    for(const src of d.magic.sources){
      const base=before.magic.sources.find(s=>s.key===src.key)
      const bonus=src.label==='Колдун'?2:1
      assert.equal(src.attack,base.attack+bonus,src.label)
      assert.equal(src.dc,base.dc+bonus,src.label)
    }
    const blasts=d.cantrips.filter(s=>s.spell.en==='Eldritch Blast')
    assert.equal(blasts.length,2)
    assert.equal(blasts.find(a=>a.source==='Колдун').attack,blasts.find(a=>a.source==='Дар').attack+1)
  }
})

test('linked LSS cantrips keep their own formula and apply gear just once after editing notes',()=>{
  const blast=spell('Eldritch Blast')
  const h=hero('warlock',{attacks:[{name:blast.name,stat:5,trained:true,bonus:1,damage:'1к10+3',type:'Силовой',notes:''}]})
  const base=calculate(h).attacks[0].attack
  const legacy=JSON.parse(toLss(h).data).weaponsList
  wear(h,fixed(2))
  wear(h,item('Staff of Power'))
  const file=toLss(h),data=JSON.parse(file.data)
  data.weaponsList[0].notes.value='Лучи'
  for(const weaponsList of [data.weaponsList,legacy]){
    const copy=fromLss({...file,data:JSON.stringify({...data,weaponsList})}).hero
    const d=calculate(copy)
    assert.equal(d.attacks[0].attack,base+4)
    assert.equal(d.attacks[0].damage,'1к10+3')
    assert.equal(d20Test(d,'attack',0,()=>10).total,10+base+4)
    assert.equal(copy.attacks[0].bonus,1)
    apply(copy,fixed(2),'equip')
    assert.equal(calculate(copy).attacks[0].attack,base+2)
  }
})

test('rod restores one spent pact slot only once per long rest, including secondary warlocks',()=>{
  for(const mixed of [false,true]){
    const h=mixed?hero('wizard',{level:8,path:['warlock','warlock','warlock']}):hero()
    const spellKey=(mixed?'warlock_job|warlock_prepared|':'job|prepared|')+spell('Hex').id
    const pool=mixed?'pact1':'slot2'
    wear(h,rod)
    if(mixed)h.spent.slot0=1
    assert.ok(!restore(h))
    assert.equal(h.spent.pactRod,undefined)
    assert.ok(castSpell(h,spellKey,pool))
    assert.ok(castSpell(h,spellKey,pool))
    apply(h,rod,'equip')
    assert.ok(!restore(h))
    apply(h,rod,'equip')
    assert.match(slotDetails(calculate(h)),/Вернуть ячейку жезлом/)
    assert.ok(restore(h))
    assert.equal(h.spent[pool],1)
    if(mixed)assert.equal(h.spent.slot0,1)
    assert.ok(!restore(h))
    for(const copy of [readHero(h),fromLss(toLss(h)).hero]){
      assert.equal(copy.spent[pool],1)
      assert.ok(!restore(copy))
      wear(copy,fixed(3))
      assert.ok(!restore(copy,fixed(3)))
      rest(copy,calculate(copy),false)
      assert.ok(castSpell(copy,spellKey,pool))
      assert.ok(!restore(copy,fixed(3)))
      rest(copy,calculate(copy),true)
      assert.ok(castSpell(copy,spellKey,pool))
      assert.ok(!restore(copy))
      assert.ok(restore(copy,fixed(3)))
      assert.equal(copy.spent[pool],0)
    }
  }
})
