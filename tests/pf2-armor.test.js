import test from 'node:test'
import assert from 'node:assert/strict'
import '../pf2-book.js'
import {armor} from '../pf2-play.js'
import {createPF,readPF,calculatePF,editPF} from '../pf2.js'
import {editor,sheet} from '../pf2-views.js'

const buckle='db/emh9kvqSJtxTX8He',chain='db/Kf4eJEXnFPuAsseP',plate='db/6AhDKX1dwRwFpQsU'
const weak={background:'acolyte',key:1,folk:[1,2],free:[1,2,3,4],origin:[4,1],trained:['Скрытность'],
  advances:{5:[1,2,3,4],10:[1,2,3,4],15:[1,2,3,4]},increases:{3:'Скрытность',7:'Скрытность',15:'Скрытность'}}
const bonus=(d,key)=>d.checks.find(c=>c.key===key).bonus

// Compare all skill checks with the same hero out of armor, including fear.
function checkPenalties(opts,expected){
  const h=readPF({...createPF(),...opts}),d=calculatePF(h)
  assert.equal(h.armor,opts.armor)
  assert.deepEqual(d.armorPenalties,expected)
  const copy=readPF(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(calculatePF(copy).checks,d.checks)
  editPF(copy,'armor','none')
  const plain=calculatePF(copy)
  assert.deepEqual(plain.armorPenalties,{})
  for(const c of d.checks)assert.equal(c.bonus,bonus(plain,c.key)-(expected[c.key]||0),c.key)
  return d
}

test('noisy armor keeps its Stealth penalty at sufficient Strength unless Armored Stealth is active',()=>{
  assert.equal(Object.values(armor).filter(a=>a.noisy).length,4)
  const d=checkPenalties({armor:buckle},{Скрытность:1})
  assert.equal(bonus(d,'Скрытность'),3)
  checkPenalties({armor:chain,fear:2},{Скрытность:2})
  const rogue=checkPenalties({armor:buckle,profession:'rogue',level:2,expert:'Скрытность',secondSkill:'Скрытность в доспехах'},{})
  assert.equal(bonus(rogue,'Скрытность'),8)
  checkPenalties({armor:buckle,level:4,trained:['Скрытность'],increases:{3:'Скрытность'},picks:{generalFeat3:'talent6461'}},{})
})

test('flexible armor exempts only Acrobatics and Athletics, including noisy chain mail',()=>{
  assert.equal(Object.values(armor).filter(a=>a.flexible).length,7)
  const d=checkPenalties({...weak,armor:'db/QprqsAVxZvmhoBKb'},{Воровство:1,Скрытность:1})
  assert.equal(d.mods[0],0)
  checkPenalties({...weak,armor:chain},{Воровство:2,Скрытность:2})
  checkPenalties({...weak,armor:chain,level:15,picks:{skillFeat4:'talent6461'}},{Воровство:2,Скрытность:2})
})

test('Armored Stealth scales with proficiency for non-noisy armor and never grants a bonus',()=>{
  for(const [level,penalty] of [[1,3],[4,2],[7,1],[15,0]]){
    const opts={...weak,armor:plate,level,picks:{skillFeat4:'talent6461'}}
    const d=checkPenalties(opts,{Акробатика:3,Атлетика:3,Воровство:3,...(penalty?{Скрытность:penalty}:{})})
    assert.equal(d.mods[0],0)
  }
  checkPenalties({...weak,armor:'studded',level:15,picks:{skillFeat4:'talent6461'}},{Акробатика:1,Атлетика:1,Воровство:1})
})

test('builder, sheet and print identify applied penalties and clear them on changing armor',()=>{
  const h=readPF({...createPF(),armor:buckle})
  const screens=d=>[editor(h,d,{step:6}),sheet(h,d),sheet(h,d,true)]
  for(const html of screens(calculatePF(h)))assert.match(html,/Штрафы доспеха учтены<\/strong> Скрытность −1<\/div>/)
  editPF(h,'armor','leather')
  for(const html of screens(calculatePF(h)))assert.doesNotMatch(html,/Штрафы доспеха учтены/)
})
