import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,calculateCP} from '../cp2020.js'
import {acquire,toggleArmor} from '../cp2020-market.js'
import {covers,hitArmor,hitZone,incomingHit} from '../cp2020-hit.js'
import {importFile} from '../lss.js'
import {sheet} from '../cp2020-views.js'
import {cpGuide} from '../cp2020-book.js'

function equipped(...ids){
  const h=createCP()
  for(const id of ids){
    acquire(h,id,{free:true})
    toggleArmor(h,h.inventory.length-1)
  }
  return h
}
const shot=(h,damage,options={})=>incomingHit(h,{zone:'torso',kind:'normal',damage,...options})

test('Hit location follows all ten faces of the CP2020 chart, with 10 for the last face',()=>{
  assert.deepEqual(Array.from({length:10},(_,i)=>hitZone(i+1)),[
    'head','torso','torso','torso','rightArm','leftArm','rightLeg','rightLeg','leftLeg','leftLeg'
  ])
  for(const face of [-1,0,11,1.5,'1',true,NaN,null,undefined])assert.throws(()=>hitZone(face))
})

test('SP 18 stops 14 and 18, while 22 passes four points before BODY and wears only the torso',()=>{
  const h=equipped('a-medium-jacket')
  for(const damage of [14,18]){
    const hit=shot(h,damage)
    assert.deepEqual([hit.sp,hit.through,hit.injury,hit.nextSP],[18,0,0,18])
    assert.deepEqual(hit.changes,{wounds:0})
    assert.deepEqual(hit.saves,[])
  }
  const hit=shot(h,22)
  assert.deepEqual([hit.through,hit.afterAmmo,hit.btm,hit.injury,hit.nextSP],[4,4,3,1,17])
  assert.deepEqual(hit.saves,[['Оглушение',8]])
  assert.deepEqual(hit.changes.inventory[0].wear,{torso:1})
  const {protection}=calculateCP({...h,...hit.changes})
  assert.deepEqual([protection.torso,protection.leftArm,protection.rightArm],[17,18,18])
})

test('Page 102 AP example halves the combined SP and rounds 25 remaining points down to 12',()=>{
  const h=equipped('a-kevlar')
  const hit=shot(h,30,{kind:'ap'})
  assert.deepEqual([hit.base,hit.sp,hit.through,hit.halfDamage,hit.afterAmmo],[10,5,25,true,12])
  assert.deepEqual([hit.afterBody,hit.injury,hit.nextSP,hit.wound],[9,9,9,'Критическое'])
  assert.deepEqual(hit.saves,[['Оглушение',6]])
  assert.equal(shot(h,5,{kind:'ap'}).injury,0)
  assert.equal(shot(h,6,{kind:'ap'}).injury,1)
  assert.equal(shot(createCP(),30,{kind:'ap'}).afterAmmo,15)
})

test('Cover is the outermost layer for one attack, including when worn armor consists of two layers',()=>{
  assert.deepEqual(covers.map(([,sp])=>sp),[5,30,30,25,10,5,15,20,35,25,10,40,40,35,25,35,25])
  const h=equipped('a-kevlar','a-light-jacket')
  const blocked=shot(h,22,{cover:5})
  // 10 + 14 gives 19, then the difference of 14 adds three for the door.
  assert.deepEqual([blocked.base,blocked.sp,blocked.injury,blocked.nextSP],[19,22,0,19])
  assert.deepEqual(blocked.changes,{wounds:0})
  const ap=shot(h,25,{kind:'ap',cover:5})
  assert.deepEqual([ap.sp,ap.through,ap.afterAmmo,ap.injury,ap.nextSP],[11,14,7,4,18])
  assert.deepEqual(ap.changes.inventory.map(row=>row.wear),[{torso:1},{torso:1}])
  const door=shot(createCP(),6,{cover:5})
  assert.deepEqual(door.changes,{wounds:1})
  assert.equal(door.nextSP,0)
})

test('BODY modifiers use current stats and never erase a point that penetrated armor',()=>{
  const h=createCP()
  h.stats.body=10
  assert.equal(shot(h,10).injury,6)
  assert.equal(shot(h,1).injury,1)
  acquire(h,'c-grafted-muscle',{level:1,free:true},()=>3)
  assert.equal(shot(h,10).btm,5)
  h.nwCold=3
  assert.equal(shot(h,10).btm,4)
  h.stats.body=2
  assert.equal(shot(h,10).injury,10)
})

test('Head damage doubles after BODY, and only a single hit exceeding eight is fatal',()=>{
  const h=equipped('a-steel-helmet')
  h.wounds=9
  const light=shot(h,15,{zone:'head'})
  assert.deepEqual([light.afterBody,light.injury,light.fatal],[1,2,false])
  const eight=shot(h,21,{zone:'head'})
  assert.deepEqual([eight.afterBody,eight.injury,eight.fatal,eight.lostLimb],[4,8,false,false])
  assert.deepEqual(eight.saves,[['Оглушение',4],['Смерть · в конце раунда',7]])
  const fatal=shot(h,22,{zone:'head'})
  assert.deepEqual([fatal.injury,fatal.fatal,fatal.lostLimb,fatal.nextSP],[10,true,false,13])
  assert.deepEqual(fatal.saves,[])
})

test('A destroyed limb adds an immediate Mortal 0 save independently of the cumulative wound track',()=>{
  const h=createCP()
  for(const zone of ['leftArm','rightArm','leftLeg','rightLeg']){
    const eight=shot(h,11,{zone})
    assert.deepEqual([eight.injury,eight.lostLimb],[8,false])
    const nine=shot(h,12,{zone})
    assert.deepEqual([nine.injury,nine.lostLimb,nine.fatal],[9,true,false])
    assert.deepEqual(nine.saves,[['Смерть · потеря конечности',8],['Оглушение',6]])
  }
  h.wounds=8
  const hit=shot(h,12,{zone:'rightLeg'})
  assert.deepEqual(hit.saves,[['Смерть · потеря конечности',8],['Оглушение',4],['Смерть · в конце раунда',7]])
  assert.equal(shot(h,11,{zone:'rightLeg'}).lostLimb,false)
  const torso=shot(h,12)
  assert.deepEqual([torso.fatal,torso.lostLimb,torso.wound],[false,false,'Смертельное 1'])
  assert.deepEqual(torso.saves,[['Оглушение',4],['Смерть · в конце раунда',7]])
})

test('Shock and death checks use the new wound tier, including the Mortal 4 example on page 104',()=>{
  const h=createCP()
  h.stats.body=10
  const checks=[[10],[9],[8],[7,10],[6,9],[5,8],[4,7],[3,6],[2,5],[1,4]]
  for(const [tier,expected] of checks.entries()){
    for(const wounds of [4*tier,4*tier+3]){
      h.wounds=wounds
      const hit=shot(h,5)
      assert.equal(hit.changes.wounds,wounds+1)
      assert.deepEqual(hit.saves.map(([,n])=>n),expected)
      assert.deepEqual(shot(h,5,{cover:5}).saves,[])
    }
  }
})

test('The wound track saturates at 40 and reports all excess without changing single-hit effects',()=>{
  const h=createCP()
  h.wounds=39
  const exact=shot(h,1)
  assert.deepEqual([exact.changes.wounds,exact.overflow],[40,0])
  const hit=shot(h,13,{zone:'leftArm'})
  assert.deepEqual([hit.changes.wounds,hit.injury,hit.overflow,hit.lostLimb],[40,10,9,true])
  assert.deepEqual(hit.saves.map(([,n])=>n),[8,1,2])
  h.wounds=40
  const excess=shot(h,9999,{cover:999})
  assert.deepEqual([excess.changes.wounds,excess.overflow,excess.wound],[40,8997,'Смертельное 6'])
})

test('Shotgun AP slugs halve SP, but only soft armor halves the remaining damage',()=>{
  const soft=equipped('a-heavy-jacket'),hard=equipped('a-vest')
  for(const [h,half,afterAmmo] of [[soft,true,10],[hard,false,20]]){
    assert.equal(hitArmor(h,'torso','slug').choices,null)
    const hit=shot(h,30,{kind:'slug'})
    assert.deepEqual([hit.sp,hit.halfDamage,hit.afterAmmo,hit.nextSP],[10,half,afterAmmo,19])
  }
  const mixed=equipped('a-kevlar','a-vest')
  assert.throws(()=>shot(mixed,30,{kind:'slug'}),/тип защиты/)
  for(const [material,afterAmmo] of [['hard',19],['soft',9]]){
    const hit=shot(mixed,30,{kind:'slug',material})
    assert.deepEqual([hit.base,hit.sp,hit.afterAmmo],[23,11,afterAmmo])
  }
  mixed.inventory[1].wear={torso:20}
  assert.equal(shot(mixed,30,{kind:'slug'}).halfDamage,true)
  mixed.inventory[0].wear={torso:10}
  delete mixed.inventory[1].wear
  assert.equal(shot(mixed,30,{kind:'slug'}).halfDamage,false)
})

test('Blade reductions apply to individual marked layers, mono uses a third of soft and two thirds of hard SP',()=>{
  const h=equipped('a-kevlar','a-vest')
  const blade=shot(h,28,{kind:'blade'})
  // 5 and 20 give 22, whereas the mono blade faces 3 and 13, giving 16.
  assert.deepEqual([blade.sp,blade.afterAmmo,blade.injury],[22,6,3])
  const mono=shot(h,28,{kind:'mono'})
  assert.deepEqual([mono.sp,mono.afterAmmo,mono.injury],[16,12,9])
  assert.equal(shot(equipped('a-heavy-leather'),8,{kind:'blade'}).sp,4)
  assert.equal(shot(equipped('a-kevlar','a-light-jacket'),20,{kind:'blade'}).sp,12)
  for(const kind of ['blade','mono'])assert.throws(()=>shot(h,28,{kind,cover:5}),/укрытия/)
})

test('Manual armor requires a blade or material ruling, wears separately and a manual zero remains authoritative',()=>{
  const h=equipped('a-vest')
  h.armor.torso=12
  h.armor.rightLeg=4
  for(const kind of ['blade','mono','slug'])assert.throws(()=>shot(h,30,{kind}),/тип защиты/)
  for(const [kind,material,sp] of [['blade','full',12],['blade','half',6],['mono','soft',4],['mono','hard',8]]){
    const hit=shot(h,30,{kind,material})
    assert.deepEqual([hit.manual,hit.sp,hit.nextSP],[true,sp,11])
    assert.deepEqual(hit.changes.armor,{...h.armor,torso:11})
    assert.ok(!Object.hasOwn(hit.changes,'inventory'))
    assert.equal(h.armor.torso,12)
  }
  assert.equal(shot(h,30,{kind:'slug',material:'soft'}).afterAmmo,12)
  assert.equal(shot(h,30,{kind:'slug',material:'hard'}).afterAmmo,24)
  h.armor.torso=1
  const worn=shot(h,2,{kind:'mono',material:'soft'})
  assert.deepEqual([worn.sp,worn.injury,worn.nextSP],[1,1,0])
  Object.assign(h,worn.changes)
  const bare=shot(h,5,{kind:'blade'})
  assert.deepEqual([bare.base,bare.sp,bare.nextSP],[0,0,0])
  assert.deepEqual(bare.changes,{wounds:3})
  assert.equal(h.inventory[0].wear,undefined)
})

test('Preview is repeatable and applies only on confirmation, with zone-specific wear preserved through JSON',()=>{
  const h=equipped('a-light-jacket','a-light-jacket')
  h.inventory[0].wear={rightArm:2,torso:1}
  toggleArmor(h,1)
  acquire(h,'c-skinweave',{free:true},()=>3)
  h.money=123.45
  const before=structuredClone(h)
  const hit=shot(h,25)
  assert.deepEqual(shot(h,25),hit)
  assert.deepEqual(h,before)
  assert.deepEqual([hit.base,hit.nextSP,hit.injury],[18,17,4])
  assert.deepEqual(hit.changes.inventory.map(r=>r.wear),[{rightArm:2,torso:2},undefined,{torso:1}])
  const noWear=shot(h,25,{wear:false})
  assert.deepEqual(noWear.changes,{wounds:4})
  assert.equal(noWear.nextSP,18)
  const saved={...h,...hit.changes}
  const {hero}=importFile(JSON.stringify(saved))
  assert.deepEqual(hero,saved)
  assert.equal(calculateCP(hero).protection.torso,17)
  assert.deepEqual(h,before)
})

test('A depleted layer loses its bonus and cannot acquire further wear',()=>{
  const h=equipped('a-kevlar','a-light-jacket')
  for(const row of h.inventory)row.wear={torso:9}
  const hit=shot(h,11)
  assert.deepEqual([hit.base,hit.nextSP],[10,4])
  Object.assign(h,hit.changes)
  for(let sp=4;sp>=1;sp--){
    const next=shot(h,sp+1)
    assert.deepEqual([next.base,next.nextSP],[sp,sp-1])
    Object.assign(h,next.changes)
    assert.equal(h.inventory[0].wear.torso,10)
  }
  assert.deepEqual(h.inventory.map(row=>row.wear.torso),[10,14])
  assert.deepEqual(shot(h,1).changes,{wounds:6})
  assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
})

test('Incoming hits reject invalid parameters and coercible identifiers before changing the sheet',()=>{
  const h=equipped('a-medium-jacket')
  h.armor.torso=8
  const before=structuredClone(h)
  for(const damage of [0,-1,1.5,10000,NaN,Infinity,'10',true,undefined,null])assert.throws(()=>shot(h,damage))
  for(const cover of [-1,2.1,1000,NaN,Infinity,'3',null])assert.throws(()=>shot(h,8,{cover}))
  for(const wear of [0,1,'true',null])assert.throws(()=>shot(h,8,{wear}))
  for(const zone of ['body','__proto__',null,['head']])assert.throws(()=>shot(h,8,{zone}))
  for(const kind of ['bullet','toString',null,['ap']])assert.throws(()=>shot(h,8,{kind}))
  for(const material of ['half','constructor',null,['hard']])assert.throws(()=>shot(h,8,{kind:'slug',material}))
  assert.throws(()=>shot(h,8,{kind:'blade',material:'soft'}))
  assert.deepEqual(h,before)
})

test('The sheet offers hits and repair while print shows the damaged zone without controls',()=>{
  const h=equipped('a-medium-jacket')
  assert.doesNotMatch(sheet(h,calculateCP(h)),/cpRepair/)
  Object.assign(h,shot(h,22).changes)
  const d=calculateCP(h),html=sheet(h,d)
  assert.match(html,/data-action="cpHit"/)
  assert.match(html,/data-action="cpRepair"/)
  assert.match(html,/cp2020\/rule\/hit/)
  const paper=sheet(h,d,true)
  assert.doesNotMatch(paper,/cpHit|cpRepair/)
  assert.match(paper,/Торс · осталось 17 SP/)
  assert.match(paper,/Лёгкое · 1 \/ 40/)
})

test('Hit and cover rules link to each other and use the same SP values as the calculator',()=>{
  const hit=cpGuide.book.get('cp2020/rule/hit'),cover=cpGuide.book.get('cp2020/rule/cover')
  assert.ok(hit.related.includes(cover.key)&&cover.related.includes(hit.key))
  for(const [name,sp] of covers)assert.ok(cover.full.includes(name+'\t'+sp))
})
