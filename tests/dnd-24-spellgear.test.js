import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes,spells} from '../catalog.js'
import {createHero,readHero,calculate,rest,restOptions,recoverSlots,changeMagicItem} from '../rules.js'
import {itemChoices,itemCasting,castFromItem} from '../dnd-gear-casting.js'
import {castMenu,recoveryMenu,sheet} from '../views.js'
import {fromLss,toLss} from '../lss.js'

const gear=en=>[...book.values()].find(e=>e.magicItem&&e.en===en)
const hat=gear('Hat of Wizardry'),shard=gear('Dark Shard Amulet'),scarlet=gear('Scarlet Spellbook')
const spell=en=>spells.find(s=>s.en===en)
const hero=(entry,job='wizard',extra={})=>readHero({...createHero(),race:3,bg:11,level:5,
  job:classes.findIndex(c=>c.id===job),armor:'none',shield:'no',subclass:0,mode:'manual',scores:[10,13,14,16,12,8],
  magicItems:[{key:entry.key,equipped:true}],attunements:[{name:entry.name,checked:true}],...extra})
const load=h=>readHero(JSON.parse(JSON.stringify(h)))
const cast=(h,en)=>itemCasting(h,calculate(h),h.magicItems[0].key,spell(en).id)
const use=(h,c,die)=>castFromItem(h,c.token,c.options[0]?.method,{},()=>die)
const noDice=()=>assert.fail('unexpected roll')
const wizardRecovery=d=>({source:restOptions(d).options.find(o=>o.r.job==='wizard').r.key,pool:'slot0',count:1})
const bookIds=d=>d.magic.groups.find(g=>g.book).selected.map(s=>s.id).sort()
function replacement(d,i){
  const {group,pool}=restOptions(d).memorize
  return {from:group.selected[i].id,to:pool[i].id}
}

test('the hat and shard only offer unknown class cantrips with a casting time of one action',()=>{
  for(const [entry,job,known,foreign,stat] of [[hat,'wizard','Fire Bolt','Eldritch Blast',3],[shard,'warlock','Eldritch Blast','Fire Bolt',5]]){
    const h=hero(entry,job),d=calculate(h)
    const list=itemChoices(d.magicGear.items[0]).map(o=>o.spell)
    assert.ok(list.includes(spell('Blade Ward')))
    for(const en of [known,foreign,'Mending','Shield','Guidance'])assert.equal(cast(h,en),undefined,en)
    const c=cast(h,'Blade Ward')
    assert.deepEqual(c.check,{kind:'skill',key:'Тайная магия',label:'Интеллект (Магия)',dc:10})
    assert.equal(c.caster.stat,stat)
    assert.equal(c.caster.dc,d.magic.sources.find(s=>s.key==='job').dc)
    assert.doesNotMatch(castMenu(c),/свиток/i)
    assert.match(castMenu(c),/Сл 10/)
    for(const bad of [0,21,2.5])assert.equal(use(h,c,bad),undefined)
    assert.equal(h.magicItems[0].usedPowers,undefined)
    const n=10-d.skillBonus['Тайная магия']
    const result=use(h,c,n)
    assert.equal(result.success,true)
    assert.equal(result.level,0)
    assert.match(result.message,/10 против Сл 10/)
    assert.equal(h.focus.id,spell('Blade Ward').id)
    assert.deepEqual(h.spent,{})
    assert.equal(use(h,c,20),undefined)
    assert.ok(cast(h,'Chill Touch').reason)
    assert.doesNotMatch(sheet(h,calculate(h)),/data-action="resetPowers"/)
  }
})

test('a failed attempt leaves concentration alone and recharges only after a long rest including when unequipped',()=>{
  const h=hero(shard,'warlock',{focus:{id:spell('Hex').id,level:1,left:600}})
  const c=cast(h,'Blade Ward')
  assert.equal(use(h,c,1).success,false)
  assert.equal(h.focus.id,spell('Hex').id)
  const f=toLss(h)
  for(const copy of [load(h),fromLss(f).hero,fromLss({...f,forge24:undefined}).hero]){
    assert.deepEqual(copy.magicItems[0].usedPowers,['cantrip'])
    rest(copy,calculate(copy),false)
    assert.equal(use(copy,c,20),undefined)
    assert.equal(changeMagicItem(copy,shard.key,'resetPowers','dawn'),false)
    assert.ok(changeMagicItem(copy,shard.key,'equip'))
    rest(copy,calculate(copy),true)
    assert.equal(copy.magicItems[0].usedPowers,undefined)
    assert.equal(use(copy,c,20),undefined)
    assert.ok(changeMagicItem(copy,shard.key,'equip'))
    assert.ok(use(copy,c,20).success)
  }
})

test('cantrip checks respect the source class for multiclass heroes and exclude known spells from other sources',()=>{
  const h=hero(shard,'wizard',{path:['warlock'],picks:{cantrip:[spell('Chill Touch').id],warlock_cantrip:[spell('Mage Hand').id]}})
  assert.equal(cast(h,'Chill Touch'),undefined)
  const c=cast(h,'Blade Ward')
  assert.equal(c.sourceKey,'warlock_job')
  assert.equal(c.caster.stat,5)
  assert.equal(castFromItem(h,c.token.replace('warlock_job','job'),'cantrip'),undefined)
  assert.equal(use(hero(shard,'wizard'),c,20),undefined)
  assert.ok(changeMagicItem(h,shard.key,'attune'))
  assert.equal(use(h,c,20),undefined)
})

test('wizard short rest changes one prepared spell at level 5, keeps old pages and never spends Arcane Recovery for a swap',()=>{
  assert.equal(restOptions(calculate(hero(scarlet,'wizard',{level:4}))).memorize,undefined)
  const h=hero(hat),d=calculate(h),swap=replacement(d,0)
  assert.equal(restOptions(d).memorize.limit,1)
  assert.match(recoveryMenu(d),/Запомнить заклинание/)
  assert.equal(recoverSlots(h,[],{swaps:[swap,replacement(d,1)]},noDice),false)
  assert.ok(recoverSlots(h,[],{swaps:[swap]},noDice))
  const back=calculate(load(h))
  assert.deepEqual(bookIds(back),bookIds(d))
  assert.ok(back.magic.groups.find(g=>g.key==='prepared').selected.some(s=>s.id===swap.to))
  assert.equal(back.resources.find(r=>r.action==='slotRecovery').left,1)
})

test('the Scarlet Spellbook grants two legal swaps and heals once for 2d6 + half wizard level rounded down',()=>{
  const h=hero(scarlet,'cleric',{level:8,path:Array(5).fill('wizard'),spent:{slot0:2},damage:15}),d=calculate(h)
  const pick={...wizardRecovery(d),count:2},a=replacement(d,0),b=replacement(d,1)
  assert.match(recoveryMenu(d),/2к6\+2/)
  assert.equal(restOptions(d).memorize.limit,2)
  const before=JSON.stringify(h)
  for(const swaps of [[a,a],[a,{from:b.from,to:a.to}],[a,{...b,to:spell('Fire Bolt').id}],[null],[{from:a.from}]]){
    assert.equal(recoverSlots(h,[pick],{swaps},noDice),false)
    assert.equal(JSON.stringify(h),before)
  }
  assert.equal(recoverSlots(h,[pick],{swaps:[a,b]},()=>7),false)
  assert.equal(JSON.stringify(h),before)
  let calls=0
  assert.ok(recoverSlots(h,[pick],{swaps:[a,b]},sides=>{assert.equal(sides,6);calls++;return 4}))
  assert.equal(calls,2)
  assert.equal(h.damage,5)
  assert.equal(h.spent.slot0,0)
  assert.equal(h.spent[pick.source],1)
  assert.deepEqual(h.picks.wizard_prepared.slice(0,2),[a.to,b.to])
  assert.deepEqual(bookIds(calculate(load(h))),bookIds(d))
  assert.equal(recoverSlots(h,[pick],{},noDice),false)
})

test('swapping a prepared spell cannot displace automatic Mastery or Signature spells',()=>{
  const special=d=>d.magic.groups.filter(g=>g.key.startsWith('mastery')||g.key==='signature').map(g=>g.selected.map(s=>s.id))
  for(const level of [18,19,20]){
    const h=hero(scarlet,'wizard',{level}),d=calculate(h)
    assert.ok(recoverSlots(h,[],{swaps:[replacement(d,0),replacement(d,1)]},noDice))
    const back=calculate(load(h))
    assert.deepEqual(special(back),special(d))
    assert.deepEqual(bookIds(back),bookIds(d))
  }
})

test('Scarlet Spellbook requires attunement and heals only for wizard recovery, capped at maximum hit points',()=>{
  const h=hero(scarlet,'wizard',{level:12,path:Array(6).fill('druid'),choices:{sub_druid:1},spent:{slot0:2},damage:3})
  const d=calculate(h),pick=wizardRecovery(d)
  const druid=restOptions(d).options.find(o=>o.r.job==='druid')
  assert.ok(recoverSlots(h,[{...pick,source:druid.r.key}],{},noDice))
  assert.equal(h.damage,3)
  const copy=load(h)
  assert.ok(changeMagicItem(copy,scarlet.key,'attune'))
  assert.equal(restOptions(calculate(copy)).memorize.limit,1)
  assert.ok(recoverSlots(copy,[pick],{},noDice))
  assert.equal(copy.damage,3)
  assert.ok(recoverSlots(h,[pick],{},()=>6))
  assert.equal(h.damage,0)
})
