import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide} from '../pf2-book.js'
import {abilities,peoples} from '../pf2-play.js'
import {featRules,innateRules} from '../pf2-tables.js'
import {createPF,readPF,calculatePF,editPF,beginDay} from '../pf2.js'
import {editor,advancePicker,sheet} from '../pf2-views.js'
import {requirementsAt} from '../pf2-advance.js'

const ids=new Map(Object.keys(abilities).map(k=>[pfGuide.book.get('pf/'+k).en,k]))
function feat(en){assert.ok(ids.has(en),en);return ids.get(en)}
const picks=names=>Object.fromEntries(Object.entries(names).map(([n,name])=>['classFeat'+n,feat(name)]))
const make=opts=>readPF({...createPF(),level:20,...opts})
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))
const check=(h,n=20,prior=[],ranks={})=>requirementsAt(h,calculatePF(h).c,n,
  new Set([h.ancestryFeat,...Object.values(h.picks),...prior.map(feat)]),ranks,[4,4,4,4,4,4],h.picks,new Set(),h.study)
const folk=(ancestry,heritage,ancestryFeat,picks={},study={})=>make({ancestry,heritage,ancestryFeat,picks,study})

test('each of the nine level-six werecreature feats checks the actual animal, not just its attacks',()=>{
  const forms={werebat:'Echolocation',werebear:'Bear Hug (Werecreature)',wereboar:'Rushing Boar',
    werecrocodile:'Death Roll',weremoose:'Antler Rush',wererat:'Plague Rat',wereshark:'Feeding Frenzy',
    weretiger:'Fearful Symmetry',werewolf:'Pack Attack'}
  for(const [shape,name] of Object.entries(forms)){
    const h=make({level:6,picks:picks({2:'Werecreature Dedication',6:name}),study:{classFeat2_shape:shape}})
    const can=check(h,6)
    assert.equal(h.picks.classFeat6,feat(name))
    for(const n of Object.values(forms))assert.equal(!can(feat(n)),name===n,n)
    editPF(h,'study.classFeat2_shape','')
    assert.equal(h.pendingFeats.classFeat6,feat(name))
    assert.deepEqual(reload(h),h)
  }
})

test('kitsune heritage determines the alternate form, and Myriad Forms unlocks both',()=>{
  for(const heritage of Object.keys(peoples.kitsune.heritages)){
    const h=folk('kitsune',heritage,'feat2618',{ancestryFeat5:'feat6881',ancestryFeat9:'feat2626',ancestryFeat17:'feat2630'})
    const fox=['h136','h137'].includes(heritage)
    assert.equal(!!h.picks.ancestryFeat5,fox)
    assert.equal(!!h.picks.ancestryFeat9,!fox)
    assert.equal(!!h.picks.ancestryFeat17,fox)
    assert.deepEqual(reload(h),h)
  }
  const both=folk('kitsune','h137','feat2618',{ancestryFeat5:'feat2625',ancestryFeat9:'feat2626',ancestryFeat17:'feat2630'})
  assert.ok(both.picks.ancestryFeat9&&both.picks.ancestryFeat17)
  const other=folk('kitsune','nephilim','feat2618',{ancestryFeat5:'feat6881'},{heritage_form:'constructor'})
  assert.equal(other.study.heritage_form,undefined)
  assert.ok(other.pendingFeats.ancestryFeat5)
})

test('Iruxi Armaments has three separate options, an inherent claw is not an enhanced claw',()=>{
  const h=folk('lizardfolk','h345','feat5633',{ancestryFeat5:'feat5638',ancestryFeat9:'feat5633',
    ancestryFeat13:'feat5641',ancestryFeat17:'feat5633'},
    {ancestryFeat1_attack:'fangs',ancestryFeat9_attack:'tail',ancestryFeat17_attack:'claw'})
  assert.equal(Object.keys(h.picks).length,4)
  assert.equal(check(h)('feat5644'),'')
  const d=calculatePF(h)
  assert.match(editor(h,d,{step:0}),/study.ancestryFeat1_attack/)
  assert.match(editor(h,d,{step:5}),/study.ancestryFeat9_attack/)
  for(const paper of [false,true])assert.match(sheet(h,d,paper),/Вооружение ирукси · Хвост/)
  assert.equal(d.advanced.training.find(t=>t.id==='ancestryFeat17_attack').list.length,2)
  editPF(h,'study.ancestryFeat17_attack','fangs')
  assert.equal(h.study.ancestryFeat17_attack,undefined)
  assert.match(check(h)('feat5644'),/ирукси/)
  editPF(h,'study.ancestryFeat1_attack','claw')
  assert.ok(h.pendingFeats.ancestryFeat5&&h.picks.ancestryFeat13)
  assert.match(calculatePF(h).advanced.review.ancestryFeat5,/Клыки/)
  assert.deepEqual(reload(h),h)
})

test('a different feat needs its own attack choice, a different class keeps the same ancestry choices',()=>{
  const h=folk('lizardfolk','dragonblood','feat5633',{},{ancestryFeat1_attack:'tail'})
  editPF(h,'profession','ranger')
  assert.equal(h.study.ancestryFeat1_attack,'tail')
  editPF(h,'ancestryFeat','feat5731')
  assert.equal(h.study.ancestryFeat1_attack,undefined)
  editPF(h,'study.ancestryFeat1_attack','jaws')
  editPF(h,'ancestryFeat','feat5731')
  assert.equal(h.study.ancestryFeat1_attack,'jaws')
  const poppet=folk('poppet','h383','feat3340',{},{heritage_material:'solid'})
  editPF(poppet,'profession','rogue')
  assert.equal(poppet.study.heritage_material,'solid')
  assert.deepEqual(reload(poppet),poppet)
})

test('Draconic Aspect distinguishes jaws, claws and tail; Breath remains independently required',()=>{
  for(const choice of ['claw','jaws','tail','toString',['jaws'],null]){
    const h=folk('human','dragonblood','feat5731',{ancestryFeat5:'feat8081',ancestryFeat9:'feat8083'},
      {ancestryFeat1_attack:choice,ancestryFeat17_attack:'jaws',heritage_attack:'jaws'})
    assert.equal(!!h.picks.ancestryFeat5,choice==='jaws')
    assert.ok(h.pendingFeats.ancestryFeat9)
    assert.equal(!check(h,20,['Breath of the Dragon (Dragonblood)'])('feat8083'),choice==='jaws')
    assert.equal(h.study.heritage_attack,undefined)
    assert.equal(h.study.ancestryFeat17_attack,undefined)
  }
})

test('fangs, claws, tusks, venom and quills require a matching source',()=>{
  const cases=[
    ['human','changeling','feat4533','feat4539','feat4534'],
    ['human','changeling','feat4535','feat2339','feat4534'],
    ['human','dhampir','feat5716','feat5722','feat5717'],
    ['orc','winter','feat4519','feat2761','ferocity']
  ]
  for(const [a,t,grant,target,other] of cases){
    assert.equal(check(folk(a,t,grant))(target),'',target)
    assert.match(check(folk(a,t,other))(target),/атак/)
  }
  assert.equal(check(folk('catfolk','h313','feat5543'))('feat5557'),'')
  assert.match(check(folk('catfolk','h314','feat5543'))('feat5557'),/Когти/)
  for(const key of ['feat6890','feat3991']){
    assert.equal(check(folk('nagaji','h216','feat3983'))(key),'')
    assert.match(check(folk('nagaji','h219','feat3983'))(key),/плевок/)
    assert.equal(check(folk('nagaji','h219','feat3983',{ancestryFeat5:'feat3990'}))(key),'')
  }
  const quill=feat('Quill Spray'),coat='db/vDEfNzjLpGJU54cz',other='db/KcozzlkFAqShDEzo'
  assert.equal(check(folk('shisk',coat,feat('Shisk Lore')))(quill),'')
  assert.equal(check(folk('shisk',other,feat('Spine Stabber')))(quill),'')
  assert.ok(check(folk('shisk',other,feat('Shisk Lore')))(quill))
})

test('awakened animal and thlipit choices are validated independently of permanent grafts',()=>{
  const h=folk('awakened-animal','h289','feat5305',picks({2:'Thlipit Contestant Dedication',8:'Slurp Up',10:'Tail Guard'}),
    {heritage_attack:'claw',ancestryFeat1_attack:'claw',classFeat2_lash:'tongue'})
  assert.equal(h.study.ancestryFeat1_attack,undefined)
  assert.ok(h.picks.classFeat8&&h.pendingFeats.classFeat10)
  editPF(h,'study.ancestryFeat1_attack','tail')
  assert.match(calculatePF(h).advanced.review.classFeat10,/Подтвердите/)
  editPF(h,'picks.classFeat10',feat('Tail Guard'))
  assert.ok(h.picks.classFeat10)
  for(const name of ['Clawdancer Dedication','Winged Warrior Dedication','Thlipit Contestant Dedication'])assert.ok(featRules[feat(name)].qualification)
  assert.deepEqual(reload(h),h)
})

test('material, edicts and environmental heritages do not leak between characters',()=>{
  const poppet=folk('poppet','h383','feat3340',{ancestryFeat5:'feat6875'},{heritage_material:'solid'})
  assert.equal(poppet.picks.ancestryFeat5,'feat6875')
  editPF(poppet,'study.heritage_material','other')
  assert.match(calculatePF(poppet).advanced.review.ancestryFeat5,/металл/)
  editPF(poppet,'heritage','h189')
  assert.equal(poppet.study.heritage_material,undefined)
  const yaksha=folk('yaksha','h408','feat6968')
  editPF(yaksha,'folkLore','Асуры')
  assert.equal(calculatePF(yaksha).advanced.ranks['Знание · Асуры'],1)
  editPF(yaksha,'heritage','h406')
  assert.equal(yaksha.folkLore,'Феи')
  editPF(yaksha,'heritage','h407')
  assert.equal(yaksha.pendingFeats.ancestryFeat1,'feat6968')
  assert.equal(yaksha.folkLore,'')
  const later=folk('yaksha','h408','feat6971',{ancestryFeat5:'feat6968'},{ancestryFeat5_topic:'Ракшасы'})
  assert.equal(calculatePF(later).advanced.ranks['Знание · Ракшасы'],1)
  for(const t of Object.keys(peoples.elf.heritages)){
    const h=folk('elf',t,'nimble',{ancestryFeat13:'feat986'})
    assert.equal(!!h.picks.ancestryFeat13,['h35','h244','h435','arctic','cavern'].includes(t),t)
  }
})

test('nephilim and dhampir lineages keep planar origins, the Maelstrom and blood-drinking distinct',()=>{
  for(const [grant,expected] of [['feat4542','ac'],['feat2285','ac'],['feat4544','bd'],['feat7197','bd'],['feat7198','d'],['feat7195','']]){
    const can=check(folk('human','nephilim',grant))
    assert.equal(['feat4558','feat4561','feat4562','feat4563'].map((k,i)=>can(k)?'':'abcd'[i]).join(''),expected,grant)
  }
  for(const grant of ['feat2343','feat5713','feat5714','feat2342','feat2346']){
    assert.equal(!check(folk('human','dhampir',grant))('feat2349'),!['feat2342','feat2346'].includes(grant))
  }
})

test('old innate choices and spent uses remain inactive and recover after explicit reconfirmation',()=>{
  const key='feat4558'
  const gifts=innateRules[key].map((r,i)=>({id:key+'#'+i,key:r.spells[i],used:i}))
  const h=make({level:9,heritage:'nephilim',ancestryFeat:'feat4543',picks:{ancestryFeat9:key},magic:{gifts}})
  assert.equal(h.magic,null)
  assert.deepEqual(h.deferredGifts,gifts)
  assert.deepEqual(reload(h),h)
  const next=reload(h)
  beginDay(next)
  assert.equal(next.deferredGifts[1].used,0)
  editPF(h,'ancestryFeat','feat4542')
  assert.match(calculatePF(h).advanced.review.ancestryFeat9,/Подтвердите/)
  editPF(h,'picks.ancestryFeat9',key)
  assert.equal(h.deferredGifts,undefined)
  assert.deepEqual(h.magic.gifts.map(({id,key,used})=>({id,key,used})),gifts)
  assert.deepEqual(reload(h),h)
})

test('speech with animals, scent and low-light vision come from earlier qualifying sources',()=>{
  const h=folk('sprite','h479','feat9642',{ancestryFeat5:'feat9644'})
  assert.ok(h.picks.ancestryFeat5)
  assert.equal(check(folk('sprite','h481','feat9641'))('feat9644'),'')
  assert.ok(check(folk('sprite','h478','feat9642'))('feat9644'))
  for(const job of ['druid','fighter']){
    const x=make({profession:job,trained:['Природа'],picks:picks({2:'Wild Mimic Dedication',6:'Wild Speech'})})
    assert.equal(!!x.picks.classFeat6,job==='druid')
  }
  const barb=make({profession:'barbarian',secondFeat:feat('Acute Scent'),picks:picks({4:'Supernatural Senses',8:'Instinctive Strike'})})
  assert.ok(barb.picks.classFeat4&&barb.picks.classFeat8)
  const late=make({profession:'barbarian',heritage:'dragonblood',ancestryFeat:'feat5731',
    picks:{...picks({4:'Supernatural Senses',6:'Nocturnal Senses',8:'Instinctive Strike'}),ancestryFeat5:'feat5737'}})
  assert.ok(late.pendingFeats.classFeat4&&late.picks.classFeat6&&late.picks.classFeat8)
  assert.equal(calculatePF(late).passive.senses.scent,30)
  const dwarf=folk('dwarf','rock','iron',{ancestryFeat5:'feat4395'})
  assert.equal(calculatePF(dwarf).vision,'Высшее ночное зрение')
})

test('beastkin and awakened senses cannot self-qualify, repeat a sense or use a future choice',()=>{
  const k=feat('Animal Senses')
  const h=folk('human','db/GAn2cdhBE9Bqa85s',k,{ancestryFeat5:k,ancestryFeat9:k},
    {ancestryFeat1_sense:'lowLight',ancestryFeat5_sense:'darkvision',ancestryFeat9_sense:'scent'})
  assert.equal(calculatePF(h).vision,'Ночное зрение')
  assert.equal(calculatePF(h).passive.senses.scent,30)
  editPF(h,'study.ancestryFeat1_sense','darkvision')
  assert.equal(h.study.ancestryFeat1_sense,undefined)
  assert.equal(h.study.ancestryFeat5_sense,undefined)
  assert.equal(calculatePF(h).vision,'Обычное')
  const animal=folk('awakened-animal','h289','feat5302',{ancestryFeat5:'feat5302'},{ancestryFeat5_sense:'scent'})
  editPF(animal,'featChoice','Обоняние 30 фт.')
  assert.equal(animal.study.ancestryFeat5_sense,undefined)
  assert.equal(calculatePF(animal).passive.senses.scent,30)
  assert.deepEqual(reload(animal),animal)
})

test('swim checks include heritage, ancestry, prior archetype grants and legendary Quick Swim',()=>{
  const h=folk('lizardfolk','h345','feat5635',{...picks({2:'Undersea Privateer Dedication',4:'Fast Swimmer'}),ancestryFeat5:'feat5642'})
  assert.equal(h.ancestryFeat,'feat5635')
  assert.equal(calculatePF(h).swim,30)
  editPF(h,'heritage','h340')
  assert.notEqual(h.ancestryFeat,'feat5635')
  assert.equal(calculatePF(h).swim,15)
  assert.match(calculatePF(h).advanced.review.classFeat4,/скорость плавания/)
  const marine=make({picks:picks({2:'Marine Marauder Dedication',4:'Like a Fish in Water',10:'Marine Jet'})})
  assert.equal(calculatePF(marine).swim,15)
  assert.ok(marine.picks.classFeat10)
  const late=make({picks:{...picks({2:'Marine Marauder Dedication',10:'Marine Jet',16:'Marine Jet'}),skillFeat8:'talent5200'},
    increases:{3:'Атлетика',7:'Атлетика',15:'Атлетика'}})
  assert.equal(calculatePF(late).swim,calculatePF(late).speed)
  assert.ok(late.pendingFeats.classFeat10&&late.picks.classFeat16)
  assert.deepEqual(reload(late),late)
})

test('only permanent flight of at least 20 feet qualifies, on the actual acquisition level',()=>{
  const short=folk('human','dragonblood','feat5731',{ancestryFeat5:'feat5738'})
  const long=readPF({...short,picks:{...short.picks,ancestryFeat9:'feat5741'}})
  assert.equal(calculatePF(short).fly,undefined)
  assert.equal(calculatePF(long).fly,20)
  for(const name of ['Dive of the Divine','Glory on High']){
    const key=feat(name)
    assert.match(check(short,20,['Mortal Herald Dedication'])(key),/20 фт/)
    assert.equal(check(long,20,['Mortal Herald Dedication'])(key),'')
    const poppet=folk('poppet','h189','feat3340',{ancestryFeat17:'feat3357'})
    assert.match(check(poppet,20,['Mortal Herald Dedication'])(key),/15/)
  }
})

test('expert weapon or unarmed proficiency and the remastered monk prerequisite are evaluated before grants',()=>{
  for(const name of ['Diverse Weapon Expert','Advanced Firearm Familiarity','Performance Weapon Expert']){
    const key=feat(name)
    const source=abilities[key][4][0][0]
    const can=check(make({profession:'monk'}),abilities[key][1],[pfGuide.book.get('pf/'+source).en])
    assert.equal(can(key),'',name)
    assert.ok(featRules[key].groups.some(g=>g.some(([t,k])=>t==='prof'&&k==='unarmed')))
  }
  const k=feat('Endurance of the Rooted Tree')
  const h=make({profession:'monk',classFeat:feat('Qi Spells'),picks:{classFeat20:k}})
  assert.match(calculatePF(h).advanced.review.classFeat20,/гармонию/)
  assert.match(advancePicker(h,calculatePF(h),'classFeat20'),/гармонию/)
  editPF(h,'picks.classFeat4',feat('Harmonize Self'))
  editPF(h,'picks.classFeat20',k)
  assert.equal(h.picks.classFeat20,k)
  assert.deepEqual(reload(h),h)
})
