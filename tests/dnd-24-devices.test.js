import assert from 'node:assert/strict'
import test from 'node:test'
import {book} from '../book.js'
import {actionOutcome} from '../dnd-item-actions.js'
import {calculate,createHero,readHero,changeMagicItem} from '../rules.js'
import {tickEffects} from '../dnd-effects.js'
import {prepareItemAction,prepareItemEffect} from '../dnd-gear-casting.js'
import {finishItemRoll} from '../dnd-item-actions.js'
import {dismissSummon,changeSummonHP,summonStats} from '../dnd-summons.js'
import {sheet} from '../views.js'
const key=id=>[...book.values()].find(e=>e.key.startsWith('items/'+id+'-')).key
const hero=(id,extra={})=>readHero({...createHero(),race:3,bg:11,level:10,job:3,armor:'none',shield:'no',
  magicItems:[{key:key(id),equipped:true}],attunements:book.get(key(id)).attune?[{name:book.get(key(id)).name,checked:true}]:[],...extra})
const act=(h,k,ok=false)=>prepareItemAction(h,h.magicItems[0].key,k,ok)
const use=(h,k,face=4)=>act(h,k,true)?.apply(()=>face)
const item=h=>calculate(h).magicGear.items[0]
const power=(h,stop=false,mode)=>prepareItemEffect(h,h.magicItems[0].key,stop,{mode})?.apply()

const reload=h=>readHero(JSON.parse(JSON.stringify(h)))
const dawn=h=>changeMagicItem(h,h.magicItems[0].key,'resetPowers','dawn')
const fail=()=>assert.fail('unexpected roll')

test('efreeti bottle rolls once for the DM, hostile and wish branches expire and leave the bottle inert',()=>{
  for(let n=1;n<=10;n++){
    let h=hero(15918)
    const result=use(h,'summon',n)
    assert.ok(result.summoned)
    h=reload(h)
    const s=h.summons[0]
    assert.equal(s.hp,212)
    assert.equal(s.left,n===1?5:600)
    assert.ok(summonStats(calculate(h),s).rolls.some(r=>r.sides===12))
    assert.equal(act(h,'summon'),undefined)
    if(n===1||n===10){
      assert.ok(item(h).broken)
      assert.match(summonStats(calculate(h),s).traits.join(' '),n===1?/Атакует вас/:/Желание/)
      tickEffects(h,s.left)
      assert.equal(h.summons.length,0)
      assert.equal(act(reload(h),'summon'),undefined)
    }else assert.equal(item(h).efreetUses,1)
  }
})

test('three obedient efreeti visits, each followed by exactly 24h, then the fourth opening frees it',()=>{
  let h=hero(15918)
  assert.equal(use(h,'summon',0),undefined)
  assert.equal(item(h).efreetUses,undefined)
  for(let i=1;i<=3;i++){
    assert.ok(act(h,'summon').apply(i===1?()=>9:fail).summoned)
    assert.equal(item(h).efreetUses,i)
    assert.equal(act(h,'summon'),undefined)
    assert.equal(act(h,'efreetEscape'),undefined)
    tickEffects(h,601)
    h=reload(h)
    assert.deepEqual(item(h).summonWait,[14399])
    tickEffects(h,14398)
    assert.equal(act(h,'summon'),undefined)
    assert.equal(act(h,'efreetEscape'),undefined)
    tickEffects(h,1)
  }
  assert.ok(act(h,'efreetEscape').apply(fail))
  assert.equal(h.summons.length,0)
  assert.ok(item(reload(h)).broken)
})

test('mechanical variants retain damage, have independent clocks and break at zero',()=>{
  for(const [id,hp,time] of [[18701,5,144000],[18702,2,14400]]){
    let h=hero(18700)
    assert.equal(item(h).variants.length,4)
    assert.ok(changeMagicItem(h,key(18700),'specifyVariant',key(id)))
    assert.ok(use(h,'summon').summoned)
    assert.equal(h.summons[0].hp,hp)
    assert.equal(h.summons[0].left,time)
    assert.ok(changeSummonHP(h,calculate(h),0,-1))
    tickEffects(h,time)
    h=reload(h)
    assert.equal(item(h).deviceDamage,1)
    assert.ok(use(h,'summon').summoned)
    assert.equal(h.summons[0].lost,1)
    assert.ok(changeSummonHP(h,calculate(h),0,-10,'',false,true))
    if(id===18701){
      assert.equal(h.summons[0].lost,4)
      assert.ok(dismissSummon(h,0))
      assert.ok(use(h,'summon').summoned)
      assert.equal(h.summons[0].lost,4)
      assert.ok(changeSummonHP(h,calculate(h),0,-1,'Электричество',false,true))
    }
    assert.equal(h.summons.length,0)
    assert.equal(item(h).deviceDamage,undefined)
    assert.ok(item(reload(h)).broken)
    assert.equal(act(h,'summon'),undefined)
  }
})

test('pot requires 30 days confirmation, shrub survives a broken pot without a timer',()=>{
  const h=hero(16021)
  assert.equal(act(h,'awaken'),undefined)
  assert.match(sheet(h,calculate(h)),/Куст рос 30 дней/)
  assert.ok(use(h,'awaken').summoned)
  tickEffects(h,144000)
  const copy=reload(h)
  assert.ok(item(copy).broken)
  assert.equal(copy.summons[0].hp,10)
  assert.equal(copy.summons[0].bound,false)
  assert.equal(act(copy,'awaken',true),undefined)
})

test('horn validates every die before consuming, includes glass, half and a 20 percent explosion',()=>{
  let h=hero(15962)
  assert.equal(act(h,'blast').apply(n=>n===100?101:1),undefined)
  const seq=[1,2,3,4,5,4,1,1,1,1,1,1,1,1,1,0]
  assert.equal(act(h,'blastGlass').apply(()=>seq.shift()),undefined)
  assert.equal(item(h).broken,undefined)
  const safe=act(h,'blast').apply(n=>n===100?21:3)
  assert.equal(safe.total,15)
  assert.match(safe.result,/при успехе 7/)
  const blast=act(h,'blastGlass').apply(n=>n===100?20:4)
  assert.equal(blast.total,20)
  assert.match(blast.result,/стекло и кристаллы 40/)
  assert.match(finishItemRoll(blast,Array(10).fill(5)).result,/Силовой урон 50/)
  h=reload(h)
  assert.ok(item(h).broken)
  assert.equal(act(h,'blast'),undefined)
})

test('bands consume the throw even on a miss, workshop area rolls are repeatable for ten rounds',()=>{
  const h=hero(15972),d=calculate(h)
  assert.equal(use(h,'bands',1).total,1+d.mods[1]+d.pb)
  assert.equal(act(reload(h),'bands'),undefined)
  assert.ok(dawn(h))
  assert.equal(use(h,'bands',21),undefined)
  h.effects.bless=4
  assert.equal(act(h,'bands').apply(n=>n===20?15:3).total,18+d.mods[1]+d.pb)
  const w=hero(21186)
  assert.equal(act(w,'cube15'),undefined)
  assert.ok(power(w))
  for(const [side,total,dc] of [[15,41,18],[30,28,17],[50,14,15],[100,7,14]]){
    const o=use(w,'cube'+side,6)
    assert.equal(o.total,total)
    assert.ok(o.note.includes('Сл '+dc))
  }
  tickEffects(w,10)
  assert.equal(act(w,'cube15'),undefined)
  assert.equal(power(reload(w)),undefined)
  assert.ok(dawn(w))
  assert.ok(power(w))
})

test('flask follows all 100 results and keeps the one-hour obedience clock separate from concentration',()=>{
  const h=hero(15973)
  const option=item(h).actions.find(o=>o.key==='flask')
  const keys=new Set()
  for(let n=1;n<=100;n++){
    const row=actionOutcome(option,[n])
    assert.equal(!!row.creature,n>50)
    if(row.creature)keys.add(row.creature)
  }
  assert.equal(keys.size,29)
  assert.match(use(h,'flask',81).result,/Меззолот/)
  assert.ok(power(h))
  tickEffects(h,599)
  assert.equal(item(reload(h)).activation.left,1)
  assert.equal(h.focus,null)
  tickEffects(h,1)
  assert.equal(item(h).activation.left,undefined)
})

test('fortress, boat and shackles have persistent controls, dragon ritual checks caster slots',()=>{
  for(const id of [15897,15907,15937]){
    let h=hero(id)
    assert.ok(power(h))
    h=reload(h)
    assert.ok(item(h).activation.left)
    assert.ok(power(h,true))
    if(id===15937){
      assert.ok(power(h,false,'keel'))
      assert.equal(item(reload(h)).activation.status,'килевая лодка')
      assert.ok(power(h,true))
      assert.ok(power(h))
      assert.equal(item(h).activation.status,'гребная лодка')
    }
    if(id===15897){
      assert.ok(changeMagicItem(h,key(id),'attune'))
      assert.equal(power(h),undefined)
    }
  }
  assert.equal(act(hero(18611,{level:9}),'lich'),undefined)
  assert.equal(use(hero(18611),'lich',4).total,48)
  assert.equal(use(hero(18611,{level:5}),'dragonLich',2).total,24)
})

test('apparatus covers all ten levers and both depth entries, decanter has three pressures',()=>{
  const h=hero(15838)
  for(let i=1;i<=10;i++)assert.ok(use(h,'lever'+i).note)
  assert.equal(use(h,'depth',6).total,12)
  assert.equal(use(h,'depthRu',8).total,16)
  const q=hero(15901)
  assert.equal(item(q).actions.length,3)
  assert.equal(use(q,'geyser',4).total,4)
  assert.match(use(q,'geyser').note,/Сила Сл 13/)
})
