import assert from 'node:assert/strict'
import test from 'node:test'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {createHero,readHero,calculate,changeMagicItem,castingOptions,rest,d20Test} from '../rules.js'
import {tickEffects} from '../dnd-effects.js'
import {prepareItemAction,prepareItemEffect} from '../dnd-gear-casting.js'
import {gearVariants,ringMaterial} from '../dnd-item-powers.js'
import {toLss,fromLss} from '../lss.js'
import {getText,makeText} from '../lss-common.js'
import {sheet,castMenu} from '../views.js'

const items=new Map([...book.values()].filter(e=>e.magicItem).map(e=>[parseInt(e.key.slice(6)),e]))
const key=id=>items.get(id).key
const spell=en=>spells.find(s=>s.en===en)
const job=id=>classes.findIndex(c=>c.id===id)
const hero=(ids,extra={})=>readHero({...createHero(),race:3,bg:11,level:5,job:job('wizard'),armor:'none',shield:'no',
  magicItems:ids.map(i=>({key:key(i),equipped:true})),attunements:ids.map(i=>items.get(i)).filter(e=>e.attune).map(e=>({name:e.name,checked:true})),...extra})
const action=(h,id,name)=>prepareItemAction(h,key(id),name)
const effect=(h,id,stop=false)=>prepareItemEffect(h,key(id),stop)
const load=h=>readHero(JSON.parse(JSON.stringify(h)))
const noDice=()=>assert.fail('unexpected roll')
const data=f=>JSON.parse(f.data)
const copies=h=>{
  const f=toLss(h)
  return [f,{...f,forge24:undefined},data(f)].map(src=>fromLss(src).hero)
}

test('X-ray vision lasts ten rounds, a repeated use risks exhaustion until a long rest',()=>{
  let h=hero([16070])
  const first=effect(h,16070)
  assert.ok(first.apply(noDice))
  assert.equal(calculate(h).magicGear.xray,30)
  tickEffects(h,9)
  h=load(h)
  assert.equal(h.magicItems[0].effectRounds,1)
  tickEffects(h)
  assert.equal(calculate(h).magicGear.xray,undefined)
  rest(h,calculate(h),false)
  for(const copy of copies(h)){
    const plan=effect(copy,16070)
    assert.deepEqual(plan.check,{kind:'saveRoll',key:2})
    assert.equal(plan.apply(()=>99),undefined)
    assert.equal(copy.exhaustion,0)
    assert.equal(copy.magicItems[0].effectRounds,undefined)
    assert.match(effect(copy,16070).apply(()=>2),/Истощение \+1/)
    assert.equal(copy.exhaustion,1)
    assert.ok(effect(copy,16070,true).apply(noDice))
    assert.ok(changeMagicItem(copy,key(16070),'equip'))
    assert.ok(changeMagicItem(copy,key(16070),'equip'))
    assert.match(effect(copy,16070).apply(()=>20),/Успех/)
    assert.equal(copy.exhaustion,1)
    rest(copy,calculate(copy),true)
    assert.equal(copy.magicItems[0].xrayUsed,undefined)
    assert.ok(effect(copy,16070).apply(noDice))
  }
})

test('regeneration at the declared interval caps healing at maximum and cannot revive or cleanse poison',()=>{
  for(const [id,gain] of [[16059,4],[17766,15]]){
    const h=hero([id],{conditions:['poisoned']})
    assert.equal(action(h,id,'regenerate'),undefined)
    h.damage=16
    const plan=action(h,id,'regenerate')
    assert.ok(plan.apply(id===16059?()=>4:noDice))
    assert.equal(plan.apply(noDice),undefined)
    assert.equal(h.damage,16-gain)
    assert.ok(h.conditions.includes('poisoned'))
    h.damage=2
    assert.match(action(h,id,'regenerate').apply(()=>6).result,/Хиты \+2/)
    assert.equal(h.damage,0)
    h.damage=calculate(h).hp
    assert.equal(action(h,id,'regenerate'),undefined)
    h.damage=3
    const stale=action(h,id,'regenerate')
    assert.ok(changeMagicItem(h,key(id),'attune'))
    assert.equal(stale.apply(noDice),undefined)
    assert.equal(h.damage,3)
  }
  const h=hero([16059],{damage:9,buffs:[{kind:'hope',source:'Союзник',left:5}]})
  assert.ok(action(h,16059,'regenerate').apply(noDice))
  assert.equal(h.damage,3)
})

test('passive protections and light appear on the sheet only when equipped, hiding the ring does not hide the hero',()=>{
  const h=hero([16053,16057,17342,17759])
  const profile=()=>sheet(h,calculate(h))
  assert.match(profile(),/без урона от падения/)
  assert.match(profile(),/Еда и питьё не требуются/)
  assert.ok(effect(h,16057).apply(noDice))
  assert.ok(effect(h,17342).apply(noDice))
  assert.equal(calculate(h).conditions.has('invisible'),false)
  assert.match(profile(),/кольцо скрыто/)
  assert.match(profile(),/свет 20 \+ 20 фт\./)
  h.damage=calculate(h).hp
  h.deathFails=3
  calculate(h)
  assert.equal(h.magicItems[1].effectRounds,undefined)
  assert.ok(changeMagicItem(h,key(16053),'equip'))
  assert.equal(calculate(h).magicGear.featherFall,undefined)
})

test('paired bands and plate armor track daily uses separately and plate requires an actual suit',()=>{
  const h=hero([21140,16017])
  assert.equal(effect(h,16017),undefined)
  h.armor='Латный доспех'
  assert.ok(effect(h,16017).apply(noDice))
  assert.equal(h.magicItems[1].effectRounds,4800)
  assert.ok(action(h,21140,'protect').apply(noDice))
  assert.equal(action(h,21140,'protect'),undefined)
  const back=load(h)
  back.armor='none'
  calculate(back)
  assert.equal(back.magicItems[1].effectRounds,undefined)
  rest(back,calculate(back),true)
  for(const copy of copies(back)){
    copy.armor='Латный доспех'
    assert.equal(effect(copy,16017),undefined)
    assert.equal(action(copy,21140,'protect'),undefined)
    for(const id of [16017,21140])assert.ok(changeMagicItem(copy,key(id),'resetPowers','dawn'))
    assert.ok(effect(copy,16017).apply(noDice))
    assert.ok(action(copy,21140,'protect').apply(noDice))
  }
})

test('a worn component ring accepts only prepared spells with reusable, unpriced materials',()=>{
  const h=hero([21172])
  const options=calculate(h).ringOptions
  const mage=spell('Mage Armor')
  assert.ok(options.includes(mage))
  for(const en of ['Shield','Bless','True Strike','Protection from Evil and Good','Grease']){
    assert.ok(!options.includes(spell(en)),en)
    assert.equal(changeMagicItem(h,key(21172),'component',spell(en).id),false)
  }
  assert.equal(ringMaterial({custom:true,components:'М (травинка, расходуемая заклинанием)'}),undefined)
  assert.ok(changeMagicItem(h,key(21172),'component',mage.id))
  for(const copy of copies(h)){
    assert.equal(copy.magicItems[0].component,mage.id)
    const d=calculate(copy)
    const cast=castingOptions(copy,d,'job|prepared|'+mage.id)
    if(cast){
      assert.ok(cast.ringMaterial)
      assert.match(castMenu(cast),/Компонент в кольце/)
    }
    assert.ok(changeMagicItem(copy,key(21172),'equip'))
    assert.equal(calculate(copy).magicGear.componentRing,undefined)
  }
  assert.ok(changeMagicItem(h,key(21172),'component',''))
  assert.equal(h.magicItems[0].component,undefined)
})

test('a replicated component ring can be filled from an artificer’s prepared spells',()=>{
  const id=key(21172)
  const h=hero([],{level:14,job:job('artificer'),replicas:{plans:[id],items:[{key:id,copy:1,equipped:true}]}})
  const choice=calculate(h).ringOptions[0]
  assert.ok(changeMagicItem(h,'replica-1','component',choice.id))
  for(const copy of copies(h))assert.equal(copy.replicas.items[0].component,choice.id)
})

test('the casting window displays the component exception for one prepared spell only',()=>{
  const h=hero([21172])
  const id=spell('Mage Armor').id
  assert.ok(changeMagicItem(h,key(21172),'component',id))
  const d=calculate(h)
  assert.match(castMenu(castingOptions(h,d,'job|prepared|'+id)),/Компонент в кольце/)
  assert.doesNotMatch(castMenu(castingOptions(h,d,'job|prepared|'+spell('Sleep').id)),/Компонент в кольце/)
})

test('family selection transfers its attunement and rejects duplicates and unrelated choices',()=>{
  for(const [id,n] of [[16835,7],[16843,14],[16845,6]]){
    const h=hero([id],{job:job('bard')}),variants=gearVariants(items.get(id))
    assert.equal(variants.length,n)
    assert.equal(changeMagicItem(h,key(id),'specifyVariant',key(16059)),false)
    const copy=load(h)
    assert.ok(changeMagicItem(copy,variants[0].key,'take'))
    assert.equal(changeMagicItem(copy,key(id),'specifyVariant',variants[0].key),false)
    for(const target of variants){
      const chosen=load(h)
      assert.ok(changeMagicItem(chosen,key(id),'specifyVariant',target.key))
      assert.equal(chosen.attunements[0].name,target.name)
      assert.equal(calculate(chosen).magicGear.items[0].active,true)
    }
  }
})

test('absorption stones cancel cantrips without spending levels and burn out at 20, independently of rests',()=>{
  for(const [id,max] of [[17760,4],[17750,8]]){
    const h=hero([id])
    assert.equal(action(h,id,'absorb'+(max+1)),undefined)
    assert.ok(action(h,id,'absorb0').apply(noDice))
    assert.equal(h.magicItems[0].absorbed,undefined)
    const stale=action(h,id,'absorb1')
    assert.ok(action(h,id,'absorb'+max).apply(noDice))
    assert.equal(stale.apply(noDice),undefined)
    rest(h,calculate(h),true)
    assert.equal(h.magicItems[0].absorbed,max)
    while(h.magicItems[0].absorbed<20)assert.ok(action(h,id,'absorb4').apply(noDice))
    for(const copy of copies(h)){
      assert.equal(copy.magicItems[0].absorbed,20)
      assert.equal(calculate(copy).magicGear.items[0].active,false)
      assert.equal(action(copy,id,'absorb0'),undefined)
    }
  }
  assert.equal(action(hero([17750],{effects:{slow:3}}),17750,'absorb1'),undefined)
})

test('only three Ioun stones orbit even for an artificer with six attunement slots',()=>{
  const h=hero([17750,17759,17760,17766],{job:job('artificer'),level:20,damage:5})
  const d=calculate(h)
  assert.equal(d.magicGear.limit,6)
  assert.deepEqual(d.magicGear.items.map(m=>m.active),[true,true,true,false])
  assert.match(d.magicGear.items[3].effect,/На орбите уже 3/)
  assert.equal(action(h,17766,'regenerate'),undefined)
  assert.ok(changeMagicItem(h,key(17759),'equip'))
  assert.equal(calculate(h).magicGear.items[3].active,true)
  assert.ok(action(h,17766,'regenerate').apply(noDice))
  assert.equal(h.damage,0)
  assert.ok(h.attunements.every(a=>a.checked))
})

test('study offers a separate total for trained Intelligence checks without altering ordinary checks',()=>{
  const h=hero([21170]),d=calculate(h)
  const skill=d.prof.trained.find(s=>['Тайная магия','История','Расследование','Природа','Религия'].includes(s))
  assert.ok(skill)
  const t=d20Test(d,'skill',skill,()=>4)
  assert.equal(t.total,t.modifier+4)
  assert.ok(t.notes.some(s=>s.includes('Изучение')&&s.endsWith(String(t.modifier+10))))
  assert.ok(!d20Test(d,'skill',skill,()=>11).notes.some(s=>s.includes('Изучение')))
})

test('LSS stores duplicate spells, original caster statistics and a replica separately, invalid edits never truncate storage',()=>{
  const id=key(17765)
  const first={spell:spell('Cure Wounds').id,stat:4,mod:3,attack:8,dc:16,level:2}
  const second={...first,stat:5,mod:-1,attack:-1,dc:7}
  const h=hero([],{job:job('artificer'),level:14,magicItems:[{key:key(16062),storedSpells:[first,second]}],
    replicas:{plans:[id],items:[{key:id,copy:1,storedSpells:[second,first]}]}})
  for(const c of copies(h)){
    assert.deepEqual(c.magicItems,h.magicItems)
    assert.deepEqual(c.replicas.items,h.replicas.items)
  }
  const f=toLss(h),s=data(f)
  const rows=getText(s,'items').split('\n').map(r=>r.includes('Кольцо хранения')?r.replace('2 ур.','5 ур.'):r)
  s.text.items=makeText('items',rows)
  const copy=fromLss({...f,data:JSON.stringify(s)}).hero
  assert.deepEqual(copy.magicItems,h.magicItems)
  assert.ok(copy.blocks.find(b=>b.key==='items').text.includes('5 ур.'))
})

test('v8 plain names migrate once even when a personal note uses exactly the same title',()=>{
  const title=items.get(16062).name
  const h=hero([],{magicItems:[{key:key(16062)}],blocks:[{key:'items',title:'Предметы',text:title+'\nЗапись'}]})
  const file=toLss(h),s=data(file)
  s.text.items=makeText('items',[title,'Правка',title])
  const old={...file,forge24TextVersion:8,data:JSON.stringify(s)}
  const copy=fromLss(old).hero
  assert.deepEqual(copy.magicItems,h.magicItems)
  assert.equal(copy.blocks.find(b=>b.key==='items').text,title+'\nПравка')
  assert.equal(fromLss({...old,forge24:undefined}).hero.magicItems.length,0)
})
