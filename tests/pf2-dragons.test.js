import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {article} from '../views.js'
import {spells} from '../pf2-play.js'
import {dragons,discipleDragons,dragonArcanaSpells} from '../pf2-tables.js'
import {acolyte,disciple,dragonSkill,scales,mightyShape,heritageDragons} from '../pf2-dragons.js'
import {damageAdjustment} from '../pf2-effects.js'
import {spellChoices,selectSpell} from '../pf2-magic.js'
import {editor,sheet} from '../pf2-views.js'
import {readPF,createPF,calculatePF,editPF,beginDay,castPF,undoAction} from '../pf2.js'

const hero=opts=>readPF({...createPF(),level:20,...opts})
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))
const kobold={ancestry:'kobold',heritage:'h334',ancestryFeat:'feat8068',dragon:'conspirator',
  picks:{ancestryFeat9:'feat8073',ancestryFeat13:'feat8075',ancestryFeat17:'feat8074'}}
const breath='db/Sr75bQtqmCM6dyAM',wings='db/Uzz7oZit3FNO9FxO',ally='db/7hucfLLgeNeX5Pkw'
const shape='db/eR0sifECG27CC4do',cloudShape='db/1fVKWWYjlVtOECku',walk='db/XeFMWjJkZy2O7lou'
const arcana='db/gMPnLWLlHoNU9Lqv'
const pupil=(picks={},opts={})=>hero({study:{classFeat2_disciple:'red'},picks:{classFeat2:disciple,...picks},...opts})

test('40 dragon patrons use the prepared spells and ranks of all three ages, including heightened spells',()=>{
  const base=pfGuide.book.get('pf/feat8073'),elite=pfGuide.book.get('pf/feat8075')
  assert.equal(base.grantLinks.length,40)
  assert.equal(elite.grantLinks.length,40)
  const guide=article(base.key)+article(elite.key)
  assert.match(guide,/data-search="pfDragons"/)
  assert.doesNotMatch(guide,/undefined|NaN/)
  const casters=[...pfGuide.book.values()].filter(e=>e.type===19&&/Dragon \((Young|Adult|Ancient), Spellcaster\)/.test(e.en))
  let count=0
  for(const [id,type] of Object.entries(dragons)){
    const h=hero({...kobold,dragon:id})
    const ages=casters.filter(e=>e.en.split(' ')[0].toLowerCase()===id)
    assert.equal(ages.length,3,id)
    for(const [i,g] of h.magic.gifts.entries()){
      const rank=i+1
      assert.equal(g.tradition,type.tradition)
      assert.equal(g.rank,rank)
      assert.equal(g.uses,rank<=2?2:1)
      const list=spellChoices(h,'gifts',i)
      const expected=ages.flatMap(e=>e.casting.filter(c=>c.kind==='Подготовленные')
        .flatMap(c=>c.rows.filter(r=>!r.cantrip&&r.rank===rank).flatMap(r=>r.spells.map(s=>s.key))))
      const table=(rank<=2?base:elite).grantLinks.find(r=>r.patron==='pf/'+discipleDragons[id].ref)
      assert.deepEqual(new Set(list.map(k=>'pf/'+k)),new Set(expected))
      assert.deepEqual(table.groups.find(([r])=>r===rank)[1],list.map(k=>'pf/'+k))
      assert.ok(list.length)
      for(const key of list){
        assert.ok(selectSpell(h,'gifts',i,key))
        assert.ok(spells[key].rank<=rank)
        assert.equal(h.magic.gifts[i].rank,rank)
        count++
      }
    }
    assert.deepEqual(reload(h),h)
    const html=sheet(h,calculatePF(h),true)
    assert.ok(html.includes(discipleDragons[id].name))
    assert.doesNotMatch(html,/undefined|NaN/)
  }
  assert.equal(count,478)
})

test('Dracomancer keeps one choice per rank, shares a patron and does not restore spent uses by switching',()=>{
  const h=hero(kobold)
  const before=calculatePF(h)
  assert.equal(before.magic.rows.length,0)
  assert.equal(before.magic.bestDC,10+h.level+2+before.mods[5])
  const keys=['fright','invisibility','db/DCQHaLrYXMI37dvW','db/zvKWclOZ7A53DObE']
  assert.ok(!selectSpell(h,'gifts',0,'heal'))
  keys.forEach((key,i)=>assert.ok(selectSpell(h,'gifts',i,key)))
  assert.equal(calculatePF(h).magic.bestDC,before.magic.bestDC)
  assert.match(sheet(h,calculatePF(h)),/Конус 15 фт.*яд.*Стойкость.*10к4.*3к4/)
  assert.ok(castPF(h,1,{cost:2},()=>10))
  assert.equal(h.magic.gifts[1].used,1)
  editPF(h,'dragon','fortune')
  assert.equal(h.dragon,'conspirator')
  assert.deepEqual(reload(h),h)
  undoAction(h)
  editPF(h,'level',16)
  assert.deepEqual(h.magic.gifts.map(g=>g.uses),[1,1,1,1])
  editPF(h,'dragon','adamantine')
  assert.ok(h.magic.gifts.every(g=>g.tradition==='primal'&&(!g.key||dragons.adamantine.spells[g.rank-1].includes(g.key))))
  editPF(h,'level',9)
  assert.equal(h.magic.gifts.length,2)
  editPF(h,'level',8)
  assert.equal(h.magic,null)
})

test('old and forged choices cannot grant spells outside the patron, heritage or current level',()=>{
  const old=hero({...kobold,dragon:''})
  assert.deepEqual(old.picks,kobold.picks)
  assert.equal(old.magic,null)
  assert.match(sheet(old,calculatePF(old)),/Выберите дракона-покровителя/)
  for(const id of ['red','constructor','__proto__',null,[]]){
    const h=hero({...kobold,dragon:id,magic:hero(kobold).magic})
    assert.equal(h.dragon,'')
    assert.equal(h.magic,null)
  }
  const h=hero({...kobold,heritage:'h333'})
  assert.equal(h.dragon,'')
  assert.ok(!h.picks.ancestryFeat9&&!h.magic)
  const forged=hero(kobold)
  Object.assign(forged.magic.gifts[0],{key:'heal',tradition:'divine',rank:9,uses:20})
  assert.deepEqual(reload(forged).magic.gifts[0],hero(kobold).magic.gifts[0])
})

test('Dragonblood lineage limits the exemplar and uses its damage type and speeds',()=>{
  const blood={heritage:'dragonblood'}
  for(const [feat,tag] of Object.entries({feat5726:'arcane',feat5727:'divine',feat5728:'occult',feat5729:'primal',feat8076:'swim',feat8077:'climb',feat8078:'burrow'})){
    const h=hero({...blood,ancestryFeat:feat})
    const options=heritageDragons(h)
    assert.ok(options.length&&options.length<40)
    assert.ok(options.every(k=>[dragons[k].speed,dragons[k].tradition].includes(tag)))
    editPF(h,'dragon',options[0])
    assert.equal(h.dragon,options[0])
    editPF(h,'dragon',Object.keys(dragons).find(k=>!options.includes(k)))
    assert.equal(h.dragon,options[0])
  }
  const h=hero({...blood,level:1,dragon:'adamantine',ancestryFeat:'feat5732'})
  assert.equal(damageAdjustment(calculatePF(h),'bludgeoning'),-1)
  editPF(h,'dragonResist','fire')
  assert.equal(damageAdjustment(calculatePF(h),'fire'),-1)
  editPF(h,'dragon','empyreal')
  assert.equal(h.dragonResist,'spirit')
  const later=hero({...blood,dragon:'stormcrown',ancestryFeat:'feat5730',picks:{ancestryFeat5:'feat5732',ancestryFeat9:'feat5740'}})
  assert.equal(damageAdjustment(calculatePF(later),'electricity'),-10)
  assert.match(sheet(later,calculatePF(later),true),/Линия 60 фт.*10к6/)
})

test('Dragonblood spells obey their fixed ranks, tradition and weekly limit',()=>{
  const h=hero({heritage:'dragonblood',ancestryFeat:'feat5727',dragon:'empyreal',
    picks:{ancestryFeat13:'feat5743',ancestryFeat17:'feat8089'}})
  assert.deepEqual(h.magic.gifts.map(g=>[g.rank,g.uses,g.tradition]),[[5,1,'divine'],[7,2,'divine']])
  h.magic.gifts.forEach(g=>g.used=1)
  beginDay(h)
  assert.deepEqual(h.magic.gifts.map(g=>g.used),[0,1])
  editPF(h,'dragon','diabolic')
  assert.equal(h.dragon,'empyreal')
  editPF(h,'picks.ancestryFeat17','feat5745')
  assert.equal(h.magic.gifts[1].rank,8)
  assert.deepEqual(reload(h),h)
})

test('Draconic Acolyte validates the skill at dedication, grants scaling Lore and follows its patron',()=>{
  for(const [id,dragon] of Object.entries(dragons)){
    const h=hero({trained:[dragonSkill(id)],picks:{classFeat2:acolyte,classFeat14:ally},study:{classFeat2_benefactor:id}})
    assert.equal(h.study.classFeat2_benefactor,id)
    assert.equal(calculatePF(h).advanced.ranks['Знание · Драконы'],4)
    assert.deepEqual(h.magic.gifts.map(g=>[g.rank,g.tradition]),[[10,dragon.tradition]])
    assert.ok(castPF(h,0,{cost:3},()=>10))
    editPF(h,'study.classFeat2_benefactor','')
    assert.equal(h.study.classFeat2_benefactor,id)
    assert.deepEqual(reload(h),h)
  }
  const forged=hero({trained:['Природа'],increases:{3:'Мистицизм'},picks:{classFeat2:acolyte,classFeat14:ally},study:{classFeat2_benefactor:'fortune'}})
  assert.ok(!forged.study.classFeat2_benefactor&&!forged.magic)
  const h=hero({...kobold,ancestryFeat:'feat8066',folkSkill:'Оккультизм',picks:{classFeat2:acolyte,classFeat14:ally},
    study:{classFeat2_benefactor:'fortune',classFeat2_focus:'Монеты'}})
  assert.deepEqual(h.study,{classFeat2_focus:'Знание · Монеты'})
  assert.ok(calculatePF(h).advanced.ranks['Знание · Монеты'])
  assert.equal(h.magic.gifts[0].tradition,'occult')
  const wrong=hero({...kobold,trained:['Природа'],picks:{classFeat2:acolyte}})
  assert.equal(wrong.pendingFeats.classFeat2,acolyte)
})

test('Dragon Disciple scales protect only unarmored AC and improve the strongest resistance',()=>{
  const plain=pupil({},{armor:'none'})
  for(const [id,{damage}] of Object.entries(discipleDragons)){
    const h=pupil({classFeat4:scales},{armor:'none',study:{classFeat2_disciple:id}})
    assert.equal(damageAdjustment(calculatePF(h),damage),-13,id)
    assert.equal(calculatePF(h).a.bonus,2)
    assert.equal(calculatePF(h).a.cap,3)
    assert.deepEqual(reload(h),h)
  }
  assert.equal(damageAdjustment(calculatePF(plain),'fire'),-10)
  const armored=pupil({classFeat4:scales},{armor:'leather'})
  assert.equal(calculatePF(armored).ac,calculatePF(pupil({},{armor:'leather'})).ac)
  assert.ok(!pupil({},{study:{classFeat2_disciple:'constructor'}}).study.classFeat2_disciple)
})

test('Dragon Disciple has two focus spells, valid follow-ups, independent innate magic and scaled dragon form',()=>{
  const h=pupil({classFeat8:breath,classFeat10:walk,classFeat12:wings,classFeat14:cloudShape,classFeat18:mightyShape},{study:{classFeat2_disciple:'cloud'}})
  assert.equal(h.picks.classFeat18,mightyShape)
  const d=calculatePF(h)
  assert.equal(d.magic.focusMax,2)
  assert.match(editor(h,d,{step:9}),/Ученик дракона/)
  assert.equal(d.magic.rows[0].grant.dc,10+h.level+2+d.mods[5])
  assert.ok(castPF(h,0,{cost:2},()=>10))
  assert.equal(h.magic.focusUsed,1)
  editPF(h,'study.classFeat2_disciple','red')
  assert.equal(h.study.classFeat2_disciple,'cloud')
  assert.deepEqual(reload(h),h)
  undoAction(h)
  assert.equal(h.magic.focusUsed,0)
  assert.deepEqual(h.magic.gifts.map(g=>g.rank),[4,9])
  assert.equal(h.magic.gifts[1].period,'hour')
  const later=pupil({classFeat14:shape})
  for(const level of [18,17,16,15,14]){
    editPF(later,'level',level)
    assert.equal(later.magic.gifts[0].rank,Math.floor(level/2))
  }
  const great='db/SlXLsuxBHeUyUPII'
  assert.equal(pupil({classFeat18:great}).pendingFeats.classFeat18,great)
  const flight=pupil({classFeat12:wings,classFeat18:great})
  assert.equal(calculatePF(flight).fly,calculatePF(flight).speed)
})

test('Dragon Arcana checks slots and expands the list without granting extra slots',()=>{
  assert.equal(pupil({classFeat4:arcana}).pendingFeats.classFeat4,arcana)
  const cleric=pupil({classFeat4:arcana},{profession:'cleric'})
  const control=pupil({},{profession:'cleric'})
  assert.equal(cleric.picks.classFeat4,arcana)
  assert.deepEqual(cleric.magic.ranks,control.magic.ranks)
  const i=cleric.magic.ranks.indexOf(9)
  const before=spellChoices(control,'prepared',i),after=spellChoices(cleric,'prepared',i)
  const added=after.filter(key=>!before.includes(key))
  assert.deepEqual(new Set(added),new Set(dragonArcanaSpells.filter(key=>spells[key].rank&&!spells[key].tradition.includes('Божественная'))))
  assert.ok(added.includes('haste'))
  assert.ok(!spellChoices(cleric,'prepared',cleric.magic.ranks.indexOf(2)).includes('haste'))
  assert.equal(after.filter(k=>k===dragonArcanaSpells[6]).length,1)
  assert.deepEqual(reload(cleric),cleric)
})
