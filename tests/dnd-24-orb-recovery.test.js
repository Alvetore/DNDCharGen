import test from 'node:test'
import assert from 'node:assert/strict'
import {book} from '../book.js'
import {classes} from '../catalog.js'
import {calculate,changeMagicItem,createHero,readHero,rest,sorceryOptions,spend} from '../rules.js'
import {prepareItemRecovery,recoveryOptions} from '../dnd-item-recovery.js'
import {itemRecoveryMenu} from '../views.js'

const orb=[...book.values()].find(e=>e.magicItem&&e.en==='Orb of Sorcery')
const hero=(job='sorcerer',path=[])=>readHero({...createHero(),race:3,bg:11,level:5,path,
  job:classes.findIndex(c=>c.id===job),magicItems:[{key:orb.key,equipped:true}],
  attunements:[{name:orb.name,checked:true}],spent:{slot0:1}})
const points=h=>sorceryOptions(calculate(h))?.points
const menu=h=>recoveryOptions(h,calculate(h),orb.key)
const choices=h=>menu(h).options.map(o=>o.key)
const prepare=(h,n=2)=>prepareItemRecovery(h,orb.key,'points:'+n)

test('Orb of Sorcery restores one or two spent points and never a spell slot',()=>{
  const h=hero()
  assert.match(menu(h).reason,/Нет потраченных очков/)
  spend(h,points(h))
  assert.deepEqual(choices(h),['points:1'])
  assert.ok(!prepare(h,2))
  spend(h,points(h),2)
  assert.deepEqual(choices(h),['points:2','points:1'])
  const html=itemRecoveryMenu(calculate(h).magicGear.items[0],menu(h))
  assert.match(html,/Очки чародейства/)
  assert.match(html,/2 очка · 2 → 4 из 5/)
  assert.doesNotMatch(html,/Ячейки/)
  for(const key of ['slot0','points:3','points:0','__proto__'])assert.ok(!prepareItemRecovery(h,orb.key,key))
  const first=prepare(h),second=prepare(h,1)
  assert.deepEqual(first.dice,[])
  assert.match(first.apply(),/Очки чародейства/)
  assert.ok(!first.apply())
  assert.ok(!second.apply())
  assert.equal(points(h).left,4)
  assert.equal(h.spent.slot0,1)
  const saved=readHero(h)
  for(const long of [false,true])rest(saved,calculate(saved),long)
  spend(saved,points(saved),2)
  assert.match(menu(saved).reason,/рассвета/)
  assert.ok(!changeMagicItem(saved,orb.key,'resetPowers','dusk'))
  assert.ok(changeMagicItem(saved,orb.key,'resetPowers','dawn'))
  assert.ok(prepare(saved,1).apply())
  assert.equal(points(saved).left,4)
})

test('the orb uses the multiclass sorcery pool and rejects stale or ineligible activations',()=>{
  const h=hero('cleric',['sorcerer','sorcerer','sorcerer'])
  assert.equal(points(h).max,3)
  spend(h,points(h),2)
  const stale=prepare(h)
  spend(h,points(h))
  assert.ok(!stale.apply())
  const dropped=prepare(h)
  assert.ok(changeMagicItem(h,orb.key,'equip'))
  assert.ok(!dropped.apply())
  assert.match(menu(h).reason,/в руку/)
  assert.ok(changeMagicItem(h,orb.key,'equip'))
  h.conditions=['stunned']
  assert.ok(!prepare(h))
  h.conditions=[]
  assert.ok(changeMagicItem(h,orb.key,'attune'))
  assert.ok(!prepare(h))
  assert.ok(changeMagicItem(h,orb.key,'attune'))
  assert.ok(prepare(h).apply())
  assert.equal(points(h).left,2)
  assert.equal(h.spent.slot0,1)
  assert.deepEqual(choices(hero('wizard')),[])
})
