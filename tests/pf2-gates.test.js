import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {abilities,archetypeExtras,featRules} from '../pf2-tables.js'
import {advancement,requirementsAt} from '../pf2-advance.js'
import {classInfo} from '../pf2-play.js'
import {createPF,readPF,calculatePF,editPF} from '../pf2.js'
import {gatesAt,gateChoices,thresholds,elementsFor,addElement,kineticDedication,overlap} from '../pf2-gates.js'
import {blastInfo} from '../pf2-tactics.js'
import {sheetHero} from '../pf2-sheet.js'
import {advancePicker,editor,sheet} from '../pf2-views.js'

const [reload,formation,bulwark,seeker,armor,two,counter,,transform,apotheosis]=["db/sjChYEuEWPqndCSK","db/4jaCuX2JSjTSJ3wp","db/5TPKikTyN7lrCvzY","db/Ze9vb0wlRmWWqnXC","db/wDo5dsSmyJqfmPgj","db/5mx0lL5O0WCsGsNr","db/6Jj9YWkGaNfzLheQ","db/mIL5Qw3mBgvNggZ0","db/KwYtlupIsQyx7n8Z","db/nr2ZvNFTuvshuq3Y"]
const nourish='db/srxzbmm6671nL0YL',student='db/eHjqNXgylSuvA887',sentinel='db/8foxmfC6FFT3oYpV'
const through='db/6tDIVv2gafdO6GV4',advanced='db/ztRfsRDE7hdGbgG0'
const water='Water Gate',fire='Fire Gate',earth='Earth Gate',air='Air Gate'
const gateId=gate=>gateChoices.find(([,,name])=>name===gate)[0]
const make=(props={})=>readPF({...createPF(),level:20,profession:'kineticist',...props})
const again=h=>readPF(JSON.parse(JSON.stringify(h)))
const pick=(h,n,key)=>editPF(h,'picks.classFeat'+n,key)
const field=(h,id)=>calculatePF(h).advanced.training.find(t=>t.id===id)
const options=(h,id)=>field(h,id).list
function row(h,n,k,free=false){
  const d=calculatePF(h)
  return advancement(h,d.c,d.learned,d.folk,(free?'archetypeFeat':'classFeat')+n,true).find(r=>r.k===k)
}
const allExpand=Object.fromEntries(thresholds.map(n=>[n,'expand']))

test('skill junctions grant training and a linked feat at the threshold, with a non-stacking aura bonus',()=>{
  const skills=[
    [air,'Скрытность','smuggler'],[earth,'Атлетика','talent5156'],[fire,'Запугивание','glare'],
    ['Metal Gate','Ремесло','talent5198'],[water,'Атлетика','talent5230'],['Wood Gate','Выживание','talent5223']
  ]
  for(const [gate,skill,feat] of skills){
    const h=make({level:5,paths:{'kineticist-kinetic-gate':gateId(gate)},thresholds:{5:'expand'}})
    const before=calculatePF(h)
    const prior=before.advanced.ranks[skill]
    editPF(h,'study.classFeature5_junction','skill:'+gate)
    assert.equal(!!field(h,'classFeature5_skill'),!!prior)
    if(prior)editPF(h,'study.classFeature5_skill','Воровство')
    const d=calculatePF(again(h))
    assert.equal(d.advanced.ranks[skill],prior||1)
    if(prior)assert.equal(d.advanced.ranks.Воровство,1)
    assert.equal(d.bulkLimit,before.bulkLimit+(gate===earth?2:0))
    assert.ok(d.advanced.lines.some(([,note,k])=>k===feat&&note.includes(skill)))
    for(const html of [editor(h,d,{step:2}),sheet(h,d),sheet(h,d,true)]){
      assert.ok(html.includes('data-value="pf/'+feat+'"'),gate)
      if(gate==='Wood Gate')assert.ok(html.includes('местность — лес'))
    }
    for(const [n,bonus] of [[5,1],[9,1],[10,2],[16,2],[17,3],[20,3]]){
      editPF(h,'level',n)
      const active=again({...h,battle:{...h.battle,aura:true}})
      const paused=calculatePF(sheetHero(active))
      const actual=calculatePF(active)
      for(const row of paused.checks){
        assert.equal(actual.checks.find(t=>t.key===row.key).bonus,row.bonus+(row.key===skill?bonus:0),gate+' '+n+' '+row.key)
      }
    }
    editPF(h,'level',5)
    editPF(h,'study.classFeature5_junction','critical:'+gate)
    const after=calculatePF(again(h))
    assert.equal(after.bulkLimit,before.bulkLimit)
    assert.equal(after.advanced.ranks[skill],prior)
    assert.equal(after.advanced.ranks.Воровство,before.advanced.ranks.Воровство)
    assert.ok(!after.advanced.lines.some(([,,k])=>k===feat))
  }
})

test('two Athletics junctions grant one replacement and keep its Lore after level loss and JSON',()=>{
  const h=make({thresholds:{5:'expand',9:earth,13:'expand'},study:{classFeature5_junction:'skill:'+water,classFeature13_junction:'skill:'+earth}})
  const lore='Знание · Порты'
  editPF(h,'study.classFeature13_skill','Знание · <img>')
  assert.ok(!h.study.classFeature13_skill)
  editPF(h,'study.classFeature13_skill',lore)
  const d=calculatePF(h)
  assert.equal(d.advanced.ranks[lore],1)
  assert.equal(d.advanced.ranks.Атлетика,1)
  assert.equal(d.bulkLimit,7+d.mods[0])
  const active=calculatePF(again({...h,battle:{...h.battle,aura:true}}))
  assert.equal(active.checks.find(t=>t.key==='Атлетика').bonus,d.checks.find(t=>t.key==='Атлетика').bonus+3)
  editPF(h,'level',9)
  assert.equal(h.deferredStudy.classFeature13_skill,lore)
  assert.ok(!calculatePF(h).advanced.ranks[lore])
  const copy=again(h)
  editPF(copy,'level',13)
  assert.equal(copy.study.classFeature13_skill,lore)
  assert.equal(calculatePF(again(copy)).advanced.ranks[lore],1)
})

test('each available junction has a local note and a rule in the editor and on paper',()=>{
  for(const [key,,gate] of gateChoices){
    const second=gate===air?water:air
    const h=make({paths:{'kineticist-kinetic-gate':key},battle:{gate:second},thresholds:{5:'expand'}})
    for(const kind of ['impulse','aura','resistance','critical']){
      editPF(h,'study.classFeature5_junction',kind+':'+gate)
      const d=calculatePF(h)
      const note=d.advanced.lines.find(([,text,k])=>k===key&&text.includes('Сопряжение врат'))?.[1]
      assert.ok(note&&!note.includes('undefined'),kind+' '+gate)
      if(kind==='resistance')assert.match(note,/сопротивление 20.+Иммунитет/)
      for(const html of [editor(h,d,{step:2}),sheet(h,d,true)])assert.ok(html.includes(note.split('Сопряжение врат · ')[1]))
    }
  }
})

test('ten source clauses retain identity and class or dedication alternatives at their own levels',()=>{
  for(const k of [reload,formation,bulwark,seeker,armor,two,counter,overlap,transform,apotheosis]){
    assert.ok(pfGuide.book.get('pf/'+k).fields.Требования)
    assert.ok(featRules[k]&&!featRules[k].manual)
  }
  for(const [k,job,base,n] of [[reload,'gunslinger',1,4],[formation,'guardian',2,8],[bulwark,'guardian',8,10]]){
    const [ded,level]=archetypeExtras[k]
    assert.equal(level,n)
    const main=make({profession:job})
    assert.equal(requirementsAt(main,classInfo(main),base,new Set(),{},[])(k),'')
    const h=make({profession:'fighter',legacyAlignment:'good',trained:['Религия'],memberships:{knight:6},freeArchetype:true})
    assert.equal(row(h,n,k),undefined)
    assert.match(requirementsAt(h,classInfo(h),n,new Set(),{},[])(k),/Класс .* или Нужна черта/)
    const slot='picks.archetypeFeat'+abilities[ded][1]
    editPF(h,slot,ded)
    assert.match(row(h,n-2,k).reason,new RegExp('с '+n+' ур'))
    assert.equal(row(h,n,k).reason,'')
    assert.equal(row(h,n,k,true).reason,'')
    editPF(h,'picks.archetypeFeat'+n,k)
    assert.equal(calculatePF(h).advanced.archetypes[0].count,1)
    editPF(h,slot,'')
    assert.equal(h.pendingFeats['archetypeFeat'+n],k)
    assert.equal(again(h).pendingFeats['archetypeFeat'+n],k)
  }
})

test('class access from multiclass training stays inside its nested class choice',()=>{
  const h=make({profession:'fighter',picks:{classFeat2:'db/zNInvTqZrDdNJAS7',classFeat4:'db/FQEV0unwDlvPkyGo',classFeat16:'db/sabbfPz4YuVzRX1j'}})
  assert.ok(options(h,'classFeat4_class').includes(formation))
  assert.ok(options(h,'classFeat16_class').includes(bulwark))
  assert.equal(row(h,8,bulwark),undefined)
  const g=make({profession:'fighter',free:[1,2,4,0],folk:[1,2],picks:{classFeat2:'db/USt0jwK8XI5loG4E',classFeat4:'db/1VrV24hhPSEvuKgT'}})
  assert.ok(options(g,'classFeat4_class').includes(reload))
})

test('Student of Perfection bypasses only its own lock, credits both schools and needs no championship date',()=>{
  const h=make({profession:'monk',memberships:{perfection:2},events:{heavenTraining:0}})
  pick(h,2,student)
  assert.equal(row(h,4,seeker).reason,'')
  assert.equal(row(h,4,seeker).viaFeat,true)
  assert.ok(!advancePicker(h,calculatePF(h),'classFeat4').includes('event.heavenTraining'))
  pick(h,4,seeker)
  assert.match(row(h,6,sentinel).reason,/две черты/)
  pick(h,6,'db/qJdbK8vgIqeHU7bu')
  pick(h,8,'db/Y4gYfrxjSir2Enui')
  assert.equal(row(h,10,sentinel).reason,'')
  editPF(h,'membership.perfection',0)
  assert.equal(h.pendingFeats.classFeat4,seeker)
  editPF(h,'event.heavenTraining',4)
  assert.equal(h.pendingFeats.classFeat4,seeker)
  pick(h,4,seeker)
  assert.equal(again(h).picks.classFeat4,seeker)
  const unrelated=make({profession:'fighter',events:{heavenTraining:1},picks:{classFeat2:sentinel}})
  assert.match(row(unrelated,4,seeker).reason,/две черты/)
})

test('a champion is not a tournament mentor and training gained later does not unlock an earlier slot',()=>{
  const h=make({profession:'champion'})
  assert.equal(row(h,4,seeker).viaFeat,false)
  assert.ok(advancePicker(h,calculatePF(h),'classFeat4').includes('event.heavenTraining'))
  editPF(h,'event.heavenTraining',5)
  assert.match(row(h,4,seeker).reason,/с 5 ур/)
  assert.equal(row(h,6,seeker).reason,'')
  editPF(h,'event.heavenTraining',0)
  assert.match(row(h,6,seeker).reason,/Нет/)
  editPF(h,'event.heavenTraining',4)
  pick(h,4,seeker)
  assert.equal(h.picks.classFeat4,seeker)
})

test('legacy Signifer training is distinct from modern preferment, dated, and grants expertise only when confirmed',()=>{
  const h=make({profession:'wizard',events:{signifer:5},freeArchetype:true})
  assert.equal(h.events.signifer,undefined)
  assert.equal(row(h,12,armor,true).reason,'')
  editPF(h,'picks.archetypeFeat12',armor)
  assert.equal(calculatePF(h).protection.heavy,0)
  editPF(h,'event.signifer',6)
  assert.equal(calculatePF(h).protection.medium,2)
  assert.equal(calculatePF(h).protection.heavy,2)
  editPF(h,'event.signifer',13)
  assert.equal(h.pendingFeats.archetypeFeat12,armor)
  assert.equal(calculatePF(h).protection.heavy,0)
  editPF(h,'event.signifer',0)
  assert.match(requirementsAt(h,classInfo(h),12,new Set(['db/62hpJOuvYYSa4X7u']),{},[])(armor),/Нет/)
  editPF(h,'event.signifer',6)
  assert.equal(again(h).pendingFeats.archetypeFeat12,armor)
})

test('old heroes retain uncertain choices until a known threshold contradicts the slot',()=>{
  const h=make({picks:{classFeat6:counter,classFeat10:two}})
  assert.equal(classInfo(h).impulses.elements.length,1)
  assert.ok(row(h,6,counter).gate.unknown)
  assert.ok(row(h,10,two).gate.unknown)
  assert.match(advancePicker(h,calculatePF(h),'classFeat6'),/data-key="threshold.5"/)
  editPF(h,'threshold.5','expand')
  assert.ok(!row(h,6,counter).gate.unknown)
  assert.equal(row(h,10,two).gate.resolve,9)
  editPF(h,'threshold.9','expand')
  assert.equal(h.pendingFeats.classFeat10,two)
  editPF(h,'threshold.9',fire)
  assert.equal(h.pendingFeats.classFeat10,two)
  pick(h,10,two)
  assert.deepEqual(again(h).picks,{classFeat6:counter,classFeat10:two})
  assert.match(row(h,10,transform).reason,/ровно одна/)
  editPF(h,'threshold.5',earth)
  assert.equal(h.pendingFeats.classFeat6,counter)
  assert.equal(h.picks.classFeat10,two)
})

test('all four gates, duplicate gates, hostile JSON and an attack choice never fake an earlier element',()=>{
  const h=make({thresholds:{4:earth,5:water,9:fire,13:'constructor',17:[],21:air},battle:{gate:water}})
  assert.deepEqual(h.thresholds,{5:water,9:fire})
  assert.deepEqual(gatesAt(h,classInfo(h),9),{known:[water,fire],missing:[5],count:2})
  assert.ok(row(h,6,two).gate.unknown)
  for(const [i,n] of thresholds.entries())editPF(h,'threshold.'+n,[air,earth,fire,'Wood Gate'][i])
  editPF(h,'threshold.17',fire)
  editPF(h,'threshold.5.bad',earth)
  editPF(h,'threshold.2',air)
  editPF(h,'tactic.activeGate',fire)
  assert.equal(blastInfo(h,calculatePF(h),true).gate,fire)
  assert.equal(blastInfo(h,calculatePF(h),true).die,6)
  assert.deepEqual(gatesAt(h,classInfo(h),6).known,[water,air])
  assert.deepEqual(gatesAt(h,classInfo(h),20).known,[water,air,earth,fire,'Wood Gate'])
  const d=calculatePF(h)
  for(const paper of [true,false])assert.match(sheet(h,d,paper),/Вода, Воздух, Земля, Огонь, Дерево/)
  assert.match(sheet(h,d,false,true),/tactic.activeGate/)
  assert.deepEqual(again(h),h)
  editPF(h,'level',6)
  assert.equal(h.battle.activeGate,undefined)
  assert.equal(gatesAt(h,classInfo(h),6).count,2)
  editPF(h,'level',20)
  assert.equal(gatesAt(h,classInfo(h),20).count,5)
  editPF(h,'profession','fighter')
  assert.deepEqual(h.thresholds,{})
})

test('two starting gates count immediately, a later fork cannot unlock a previous composite impulse',()=>{
  const h=make({battle:{gate:air,second:true},thresholds:{5:'expand',9:earth}})
  assert.equal(row(h,6,two).reason,'')
  assert.match(row(h,6,counter).reason,/ровно одна/)
  editPF(h,'tactic.second')
  assert.equal(row(h,6,two).reason,'')
  const composite='db/gC3IeHyuVsX2Vtg8'
  assert.match(row(h,8,composite).reason,/Земля/)
  assert.equal(row(h,10,composite).reason,'')
  pick(h,10,composite)
  editPF(h,'threshold.9','expand')
  assert.equal(h.pendingFeats.classFeat10,composite)
  assert.ok(!calculatePF(h).features.some(t=>t[2]===composite))
})

test('apotheosis still requires Nourishing Gate, transformation and counter use their own slots',()=>{
  const h=make({thresholds:allExpand})
  assert.match(row(h,6,two).reason,/две стихии/)
  for(const [n,k] of [[6,counter],[8,overlap],[10,transform]])assert.equal(row(h,n,k).reason,'')
  assert.match(row(h,18,apotheosis).reason,/Подпитывающие врата/)
  pick(h,14,nourish)
  assert.equal(row(h,18,apotheosis).reason,'')
  pick(h,18,apotheosis)
  editPF(h,'threshold.17',fire)
  assert.equal(h.pendingFeats.classFeat18,apotheosis)
  assert.equal(row(h,10,transform).reason,'')
  editPF(h,'threshold.17','expand')
  assert.match(calculatePF(h).advanced.review.classFeat18,/Подтвердите/)
})

test('forks award a single-element impulse, expansions allow composites and avoid duplicate junctions',()=>{
  const h=make({thresholds:{5:earth,9:'expand',13:'expand'}})
  const list=options(h,'classFeature5_impulse')
  assert.ok(list.length)
  for(const k of list){
    assert.deepEqual(elementsFor(k),[earth])
    assert.ok(abilities[k][1]<=5)
  }
  assert.ok(options(h,'classFeature9_impulse').includes('db/gC3IeHyuVsX2Vtg8'))
  editPF(h,'study.classFeature5_impulse',list[0])
  assert.match(row(h,6,list[0]).reason,/Уже получено/)
  editPF(h,'study.classFeature9_junction','impulse:'+earth)
  editPF(h,'tactic.activeGate',earth)
  assert.ok(blastInfo(h,calculatePF(h),true).effect)
  const opts=options(h,'classFeature13_junction')
  assert.ok(!opts.some(([key])=>key.startsWith('impulse:')))
  const d=calculatePF(h)
  assert.match(editor(h,d,{step:2}),/Сопряжение врат/)
  assert.ok(sheet(h,d,true).includes(abilities[list[0]][0]))
  assert.deepEqual(again(h),h)
  editPF(h,'level',4)
  assert.equal(h.study.classFeature5_impulse,undefined)
  assert.ok(!calculatePF(h).advanced.lines.some(t=>t[2]===list[0]))
  const back=again(h)
  editPF(back,'level',13)
  assert.equal(back.study.classFeature5_impulse,list[0])
  assert.equal(back.study.classFeature9_junction,'impulse:'+earth)
  assert.equal(back.deferredStudy,undefined)
})

test('Elemental Overlap allows a lower composite without awarding a second element, and keeps suspended training',()=>{
  const h=make({thresholds:allExpand,picks:{classFeat8:overlap,classFeat10:overlap}})
  const list=options(h,'classFeat8_overlap')
  assert.ok(list.length)
  for(const key of list){
    assert.equal(elementsFor(key).length,2)
    assert.ok(elementsFor(key).includes(water))
    assert.ok(abilities[key][1]<8)
  }
  editPF(h,'study.classFeat8_overlap',list[0])
  assert.ok(!options(h,'classFeat10_overlap').includes(list[0]))
  assert.ok(row(h,12,two).reason)
  editPF(h,'threshold.5',earth)
  assert.equal(h.pendingFeats.classFeat8,overlap)
  const back=again(h)
  editPF(back,'threshold.5','expand')
  pick(back,8,overlap)
  assert.equal(back.study.classFeat8_overlap,list[0])
})

test('multiclass Add Element uses half level, changes later choices and cannot duplicate the first branch',()=>{
  const h=make({profession:'fighter',picks:{classFeat2:kineticDedication,classFeat4:through,classFeat6:advanced,classFeat12:advanced,classFeat14:addElement,classFeat16:advanced},
    study:{classFeat2_branch:gateId(fire),classFeat14_element:gateId(water)}})
  assert.ok(!options(h,'classFeat14_element').some(([key])=>key===gateId(fire)))
  assert.ok(options(h,'classFeat12_class').includes(counter))
  assert.ok(!options(h,'classFeat12_class').includes(two))
  assert.ok(options(h,'classFeat16_class').includes(two))
  assert.ok(!options(h,'classFeat16_class').includes(counter))
  const list=options(h,'classFeat14_impulse')
  assert.ok(list.length)
  assert.ok(list.every(k=>abilities[k][1]<=7&&elementsFor(k).length===1&&elementsFor(k).includes(water)))
  editPF(h,'study.classFeat14_impulse',list[0])
  editPF(h,'study.classFeat16_class',two)
  assert.deepEqual(again(h),h)
  pick(h,14,'')
  assert.equal(h.pendingFeats.classFeat16_class,two)
  assert.equal(h.study.classFeat16_class,undefined)
  assert.ok(!calculatePF(h).advanced.lines.some(t=>t[2]===two))
  pick(h,14,addElement)
  assert.equal(h.pendingFeats.classFeat16_class,two)
  editPF(h,'study.classFeat16_class',two)
  assert.equal(h.study.classFeat16_class,two)
})
