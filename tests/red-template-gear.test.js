import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,createFromTemplate,calculateRed,readRed,roles} from '../red.js'
import {items} from '../red-market.js'
import {changePurchase} from '../red-gear.js'
import {stock,combatWeapon,magazine} from '../red-ammo.js'
import {deckInfo} from '../red-net-data.js'
import {changeProgram,deckAction,destroyProgram,newNetTurn,restorePrograms,selectDeck} from '../red-net.js'
import {housingBill} from '../red-housing.js'
import {transfer,fitPacked} from '../red-fbc.js'
import {templateChoices,templateKit,applyTemplateGear} from '../red-template-gear.js'

const equipped=(role,choices)=>createFromTemplate({role,method:'street',rolls:[1],choices})
function combinations(role){
  return templateChoices(role).reduce((rows,{id,label,options})=>{
    assert.ok(label&&options.length>1&&options.every(s=>typeof s==='string'&&s.length>0))
    return rows.flatMap(picks=>options.map((_,i)=>({...picks,[id]:i})))
  },[{}])
}

test('RED all 72 starting kits agree with preview, armor, first month and p.117 humanity totals',()=>{
  const loss={rockerboy:9,solo:14,netrunner:14,tech:12,medtech:12,media:10,lawman:10,exec:12,fixer:16,nomad:14}
  const distinct=new Set()
  for(const role of Object.keys(roles))for(const picks of combinations(role)){
    const preview=templateKit(role,picks)
    distinct.add(JSON.stringify(preview))
    for(const key of Object.keys(preview.kit))assert.ok(items.has(key),key)
    const h=equipped(role,picks),d=calculateRed(h)
    assert.equal(d.gear.problem,'',role)
    assert.deepEqual(h.kit,preview.kit)
    assert.deepEqual(h.net.loadout.map(p=>p.id),preview.programs)
    assert.equal(h.money,500)
    assert.equal(d.gear.sp.body,11)
    assert.equal(d.gear.sp.head,11)
    assert.equal(d.humanity,h.stats.ЭМП*10-loss[role],role)
    assert.equal(h.loss,role==='medtech'?3:0)
    assert.equal(d.gear.agent.key,role==='exec'?'internalAgent':'agent')
    const bill=housingBill(h,d)
    assert.equal(bill.paidHome,role==='exec'?'corporate':'container')
    assert.equal(bill.paidLife,role==='exec'?'good':'kibble')
    assert.equal(bill.settled,true)
    assert.equal(bill.total,role==='exec'?600:1100)
    assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
  }
  assert.equal(distinct.size,72)
})

test('RED starting loads are packs of ten, grenades are single items, and weapon choices carry matching rounds',()=>{
  const rocker=equipped('rockerboy',{backup:1,gear:1})
  assert.equal(stock(rocker,'basic.veryHeavy').total,50)
  assert.equal(stock(rocker,'tear.grenade').total,2)
  assert.equal(stock(rocker,'flash.grenade').total,1)
  assert.ok(rocker.kit.bugs&&!rocker.kit.guitar&&!rocker.kit['heavyBlade.normal'])
  const solo=equipped('solo',{backup:1,implant:2})
  assert.equal(stock(solo,'basic.veryHeavy').total,30)
  assert.equal(stock(solo,'basic.rifle').total,70)
  assert.equal(calculateRed(solo).gear.sp.shield,10)
  assert.ok(solo.kit['claws.armR']&&!solo.kit.sandevistan)
  for(const longGun of [0,1]){
    const caliber=longGun?'rifle':'shot',key=longGun?'assault.normal':'shotgun.normal'
    const tech=equipped('tech',{longGun,eye:1,hand:1})
    assert.ok(tech.kit['eye.eyeR']&&tech.kit['micro.eyeR']&&tech.kit['toolHand.armR'])
    assert.equal(stock(tech,'basic.'+caliber).total,100)
    assert.equal(stock(tech,'flash.grenade').total,1)
    const med=equipped('medtech',{longGun})
    assert.equal(stock(med,'basic.'+caliber).total,100)
    assert.equal(stock(med,'fire.'+caliber).total,10)
    assert.equal(stock(med,'smoke.grenade').total,2)
    assert.equal(calculateRed(med).gear.sp.shield,10)
    assert.deepEqual(magazine(med,combatWeapon(med,key)).choices,['basic.'+caliber,'fire.'+caliber])
  }
  const law=equipped('lawman',{longGun:2,backup:1})
  assert.ok(law.kit['shotgun.normal']&&!law.kit.shield)
  assert.equal(stock(law,'basic.slug').total,100)
  assert.equal(stock(law,'basic.heavy').total,30)
  assert.equal(stock(law,'smoke.grenade').total,2)
})

test('RED different roles retain the quantities and the separate handguns of the source tables',()=>{
  const media=equipped('media',{pistol:1,audio:1})
  assert.equal(media.kit.phone,2)
  assert.equal(stock(media,'basic.veryHeavy').total,50)
  assert.ok(media.kit.recorder&&media.kit.stress&&!media.kit.hearing)
  const exec=equipped('exec',{fashion:1,filter:1})
  assert.equal(exec.kit.radio,4)
  assert.equal(exec.kit['business.g4'],2)
  assert.ok(exec.kit.nose&&exec.kit.hair&&!exec.kit.monitor&&!exec.kit.agent)
  const fixer=equipped('fixer',{pistol:1,backup:1})
  assert.equal(fixer.kit['veryHeavyPistol.normal'],2)
  assert.equal(stock(fixer,'basic.veryHeavy').total,100)
  assert.ok(fixer.kit['lightBlade.normal']&&fixer.kit.internalAgent&&fixer.kit.agent)
  const nomad=equipped('nomad',{backup:1})
  assert.equal(nomad.kit['heavyPistol.normal'],2)
  assert.equal(stock(nomad,'basic.heavy').total,100)
  assert.equal(nomad.kit['nomad.g1'],4)
  assert.ok(nomad.kit.techScanner&&nomad.kit.plugs)
})

test('RED Netrunner gets five independent programs and can enter the NET immediately',()=>{
  const h=equipped('netrunner',{program3:1,program4:0,program5:1})
  assert.deepEqual(h.net.loadout.map(p=>p.id),['armor','sword','eraser','sword','sword'])
  const info=deckInfo(h.net,h.kit)
  assert.equal(info.slots,7)
  assert.equal(info.used,5)
  assert.equal(info.virtual,true)
  assert.equal(deckAction(h,'enter'),'')
  assert.equal(h.net.online,true)
  assert.equal(h.money,500)
  assert.deepEqual(readRed(h),h)
})

test('RED free gear has no cash value, including duplicate purchases and recovered deck programs',()=>{
  const h=equipped('netrunner')
  const {gear}=calculateRed(h)
  assert.equal(gear.loss,14)
  assert.equal(gear.styleLeft,0)
  assert.equal(gear.cashCost,0)
  assert.equal(changePurchase(h,'generic.g1',1),'')
  assert.equal(h.money,480)
  assert.equal(changePurchase(h,'generic.g1',-1),'')
  assert.equal(h.money,500)
  assert.equal(changePurchase(h,'generic.g1',-1),'')
  assert.equal(h.money,500)
  assert.equal(h.creation.issued['generic.g1'],9)
  assert.equal(changeProgram(h,'backup'),'')
  assert.equal(h.money,400)
  assert.equal(deckAction(h,'enter'),'')
  destroyProgram(h,0)
  assert.equal(h.net.backup[0].issued,true)
  assert.deepEqual(readRed(h),h)
  newNetTurn(h)
  restorePrograms(h)
  assert.equal(deckAction(h,'unsafe'),'')
  assert.equal(h.net.loadout.at(-1).issued,true)
  assert.equal(changeProgram(h,null,h.net.loadout.length-1),'')
  assert.equal(h.money,400)
  assert.equal(changeProgram(h,null,h.net.loadout.length-1),'')
  assert.equal(h.money,500)
  assert.deepEqual(readRed(h),h)
})

test('RED starting gear survives FBC transfers, with issued personal programs kept separate from Wiseman presets',()=>{
  const h=equipped('netrunner')
  h.money=100000
  const personal=structuredClone(h.net.loadout)
  assert.equal(transfer(h,'alpha'),'')
  assert.deepEqual(h.fbc.packed,{link:1,plugs:1,lenses:1})
  assert.ok(!h.creation.issued.link&&!h.creation.issued.plugs&&!h.creation.issued.lenses)
  assert.equal(h.creation.issued['deck.normal'],1)
  assert.equal(calculateRed(h).gear.cashCost,0)
  const before=calculateRed(h).humanity
  assert.equal(fitPacked(h,'lenses'),'')
  assert.equal(calculateRed(h).humanity,before)
  assert.equal(h.money,80100)
  assert.deepEqual(readRed(h),h)
  assert.equal(transfer(h,'wiseman'),'')
  assert.equal(selectDeck(h,'left'),'')
  assert.deepEqual(h.net.custom.loadout,personal)
  assert.ok(h.net.loadout.every(row=>!row.issued))
  const saved=readRed(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(saved,h)
  const balance=saved.money
  assert.equal(transfer(saved,'alpha'),'')
  assert.deepEqual(saved.net.loadout,personal)
  assert.equal(saved.kit.lenses,1)
  assert.equal(changePurchase(saved,'lenses',-1),'')
  assert.equal(saved.fbc.packed.lenses,1)
  assert.equal(changeProgram(saved,null,0),'')
  assert.equal(saved.money,balance)
  assert.deepEqual(readRed(saved),saved)
})

test('RED bad template inputs and repeated issue cannot change a character or future previews',()=>{
  const h=createRed(),before=structuredClone(h)
  for(const value of [null,[],true,{extra:1},{backup:-1},{backup:2},{backup:'1'},{gear:0.5}]){
    assert.throws(()=>templateKit(h.role,value))
    assert.ok(applyTemplateGear(h,value))
    assert.deepEqual(h,before)
  }
  for(const role of ['unknown','toString',['media']]){
    assert.deepEqual(templateChoices(role),[])
    assert.throws(()=>templateKit(role))
    assert.ok(applyTemplateGear({...h,role}))
  }
  const preview=templateKit('netrunner')
  preview.kit.agent=99
  preview.programs.length=0
  const hero=equipped('netrunner'),original=structuredClone(hero)
  assert.equal(hero.kit.agent,1)
  assert.equal(hero.net.loadout.length,5)
  assert.ok(applyTemplateGear(hero))
  assert.deepEqual(hero,original)
})
