import test from 'node:test'
import assert from 'node:assert/strict'
import {classes} from '../catalog.js'
import {careerJobs,wowJobs,jobKey,toggleWarcraft} from '../dnd-career.js'
import {calculate,createHero,readHero,changeLevel,useClassPower,soulStrike,restoreInitiativeFragment} from '../rules.js'
import {fromLss,toLss} from '../lss.js'
import {editor,sheet,classMenu} from '../views.js'

const base=id=>classes.find(c=>c.id===id)
const wow=slug=>wowJobs.find(c=>c.path==='class/wow/'+slug)
const make=(c,extra={})=>readHero({...createHero(),wow:true,wowJob:!!c.path,wowRace:false,race:3,bg:11,
  job:(c.path?wowJobs:classes).indexOf(c),subclass:c.sub.length-1,...extra})
const builder=h=>editor(h,calculate(h),{step:1,filter:1,query:'',queryFilter:''})
const copies=h=>{
  const f=toLss(h)
  return [readHero(h),fromLss(f).hero,fromLss({...f,forge24:undefined}).hero]
}
const snapshot=d=>({
  jobs:d.jobs.map(j=>[jobKey(j.c),j.levels,j.sub?.name]),ac:d.ac,scores:d.scores,hp:d.hp,style:d.activeStyles,
  magic:d.magic.sources.map(s=>[s.label,s.stat,s.attack,s.dc,s.fixed.map(g=>g.spell.id)]),
  selected:d.magic.groups.map(g=>[g.key,g.selected.map(s=>s.id).sort()]),resources:d.resources.map(r=>[r.key,r.left,r.max]),
  mastery:d.prof.mastery,pet:d.pet?.family.name,
})

test('all Azeroth combinations with distinct class tables calculate separately and exchange with LSS',()=>{
  let count=0
  for(const a of careerJobs)for(const b of careerJobs){
    if(a.id===b.id||!a.path&&!b.path)continue
    const h=make(a,{level:14,path:Array(7).fill(jobKey(b)),choices:{['sub_'+b.id]:b.sub.length-1}})
    const d=calculate(h)
    assert.deepEqual(d.counts,{[a.id]:7,[b.id]:7})
    assert.equal(d.jobs[1].c,b)
    for(const rows of [d.resources,d.magic.sources,d.magic.groups])assert.equal(new Set(rows.map(r=>r.key)).size,rows.length)
    if(process.env.DND24_FULL_MATRIX==='1'){
      const expected=snapshot(d)
      for(const copy of copies(h))assert.deepEqual(snapshot(calculate(copy)),expected,jobKey(a)+' / '+jobKey(b))
    }
    count++
  }
  assert.equal(count,490)
})

test('ordered Azeroth levels survive the toggle, edits and both LSS paths without duplicate base classes',()=>{
  const priest=wow('priest'),knight=wow('death-knight'),h=make(priest,{level:2})
  assert.ok(changeLevel(h,calculate(h),3,knight.path))
  assert.ok(changeLevel(h,calculate(h),4,priest.path))
  assert.ok(changeLevel(h,calculate(h),5,knight.path))
  assert.ok(changeLevel(h,calculate(h),6,knight.path))
  Object.assign(h.choices,{paladin_classRune:'Руна льда',style_paladin:'Нечестивый воин'})
  assert.deepEqual(h.path,[priest.path,knight.path,priest.path,knight.path,knight.path])
  for(const blocked of ['paladin',wow('paladin').path,'cleric','not-a-class'])assert.equal(changeLevel(h,calculate(h),7,blocked),false)
  assert.equal(h.level,6)
  assert.throws(()=>make(priest,{level:2,path:['cleric']}),/один базовый класс/)
  for(const enabled of [true,false]){
    if(!enabled)toggleWarcraft(h)
    const html=builder(h)
    assert.match(html,/value="class\/wow\/death-knight" selected/)
    assert.equal(html.includes('value="class/wow/shaman"'),enabled)
    assert.equal(changeLevel(h,calculate(h),7,wow('shaman').path),enabled)
    if(enabled)changeLevel(h,calculate(h),6)
    assert.match(JSON.parse(toLss(h).data).info.charClass.value,/Жрец \(WoW\) 3 \/ Рыцарь смерти \(WoW\) 3/)
    for(const copy of copies(h)){
      assert.deepEqual(copy.path,h.path)
      assert.equal(calculate(copy).jobs[1].special.rune,'Руна льда')
      assert.deepEqual(snapshot(calculate(copy)),snapshot(calculate(h)))
    }
  }
})

test('Azeroth Hunter as secondary class uses its own companion, level and spellcasting ability',()=>{
  const hunter=wow('hunter')
  const h=make(base('wizard'),{level:11,path:Array(6).fill(hunter.path),choices:{
    sub_ranger:hunter.sub.findIndex(s=>s.name==='Повелитель зверей'),classPet:'Змей',classHunter:'Чувство зверя'
  }})
  const d=calculate(h)
  assert.equal(d.pet.level,6)
  assert.equal(d.pet.family.name,'Змей')
  assert.equal(d.pet.hp,d.companions[0].hp)
  assert.equal(d.pet.dc,d.magic.sources.find(s=>s.jobId==='ranger').dc)
  assert.equal(d.pet.attack,d.companions[0].attack)
  assert.ok(d.prof.groups.find(g=>g.key==='mastery0').options.includes(d.pet.family.training))
  for(const html of [builder(h),sheet(h,d)])assert.equal(html.split('data-key="choices.classPetRange"').length,2)
  for(const copy of copies(h))assert.equal(calculate(copy).pet.family.name,'Змей')
})

test('secondary Demon Hunter fragments and Shaman totem use the corresponding class resources',()=>{
  const h=make(base('monk'),{level:18,path:Array(15).fill(wow('demon-hunter').path),choices:{style_ranger:'Воин Бездны'}})
  const d=calculate(h)
  assert.ok(d.activeStyles.includes('Воин Бездны'))
  assert.equal(soulStrike(d).dc,d.magic.sources.find(s=>s.jobId==='ranger').dc)
  h.spent.soulFragments=d.resources.find(r=>r.key==='soulFragments').max
  assert.ok(restoreInitiativeFragment(h,calculate(h)))
  assert.ok(useClassPower(h,'soulFragments',()=>1))
  const shaman=make(base('fighter'),{level:7,path:Array(4).fill(wow('shaman').path)})
  assert.ok(!calculate(shaman).prof.groups.some(g=>g.key==='skill_barbarian0'))
  assert.ok(useClassPower(shaman,'barbarian_totemKnowledge'))
  assert.match(classMenu(shaman,calculate(shaman)),/restoreTotem/)
  assert.ok(useClassPower(shaman,'restoreTotem'))
  assert.equal(calculate(shaman).resources.find(r=>r.action==='totemKnowledge').left,1)
  assert.equal(shaman.spent.barbarian_r1,1)
})
