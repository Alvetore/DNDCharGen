import test from 'node:test'
import assert from 'node:assert/strict'
import {classes} from '../catalog.js'
import {cards} from '../lss-cards.js'
import {species} from '../species.js'
import {book,findEntries} from '../book.js'
import {jobFor,raceFor,toggleWarcraft,wowFolk,wowJobs,wowSpells,wowFeats} from '../dnd-career.js'
import {calculate,campaignReward,createHero,readHero,castingOptions,castSpell,rest} from '../rules.js'
import {article,editor,portrait,rewardForm} from '../views.js'
import {toLss,importFile} from '../lss.js'

const view=(h,step)=>editor(h,calculate(h),{step,filter:1,query:'',queryFilter:''})
const picked=(h,step)=>[...view(h,step).matchAll(/aria-pressed="true" data-action="(race|job|wowRace|wowJob)" data-value="(\d+)"/g)].map(m=>m.slice(1))

test('Warcraft is additive and isolated to the current D&D hero',()=>{
  const h=readHero({...createHero(),race:27,job:0,level:4,path:['fighter','fighter','fighter']})
  const original=calculate(h)
  assert.doesNotMatch(view(h,0),/data-action="wowRace"/)
  toggleWarcraft(h)
  const enabled=calculate(h)
  assert.deepEqual(enabled.jobs,original.jobs)
  assert.equal(enabled.r,original.r)
  assert.deepEqual(h.path,['fighter','fighter','fighter'])
  for(const [step,action,count] of [[0,'race',species.length],[0,'wowRace',16],[1,'job',classes.length],[1,'wowJob',9]]){
    const html=view(h,step)
    assert.match(html,/role="switch" aria-checked="true"/)
    assert.equal(html.split('data-action="'+action+'"').length-1,count)
  }
  assert.deepEqual(picked(h,0),[['race','27']])
  assert.deepEqual(picked(h,1),[['job','0']])
  assert.equal(createHero().wow,false)
  toggleWarcraft(h)
  assert.deepEqual(readHero(h).path,h.path)
  assert.doesNotMatch(view(h,1),/data-action="wowJob"/)
  assert.throws(()=>readHero({...h,wowRace:'true'}))
  assert.throws(()=>readHero({...h,wowRace:true}))
})

test('legacy, mixed and hidden Warcraft choices retain their identities in native and LSS files',()=>{
  for(const [race,folk] of wowFolk.entries())for(const [line] of folk.variants.entries()){
    const legacy=readHero({...createHero(),wow:true,race,line,job:race%wowJobs.length,level:5})
    for(const h of [legacy,{...legacy,wowJob:false,job:2},{...legacy,wowRace:false,race:0,line:0}]){
      for(const enabled of [true,false]){
        if(!enabled)toggleWarcraft(h)
        const describe=x=>[raceFor(x).id,x.line,jobFor(x).path||jobFor(x).id,portrait(x),x.wow]
        for(const file of [h,toLss(h)]){
          const {hero}=importFile(JSON.stringify(file))
          assert.deepEqual(describe(hero),describe(h),folk.name)
        }
        assert.equal(picked(h,0).length,1)
        assert.equal(picked(h,1).length,1)
      }
    }
  }
})

test('Warcraft class spells and feats stay selected after hiding new options',()=>{
  const id='15510-chains-of-ice'
  const h=readHero({...createHero(),wow:true,job:0,race:14,level:4,
    choices:{feat4:'Ясность мысли',wowOrigin:'Воля к жизни'},picks:{prepared:[id]}})
  for(const enabled of [true,false]){
    if(!enabled)toggleWarcraft(h)
    const d=calculate(readHero(h))
    assert.deepEqual(d.traits.slice(0,2),['Воля к жизни','Ясность мысли'])
    const g=d.magic.groups.find(g=>g.key==='prepared')
    assert.deepEqual(g.selected.map(s=>s.id),[id])
    assert.equal(g.pool.filter(s=>s.wow).length,enabled?5:1)
    assert.ok(g.pool.filter(s=>s.wow).every(s=>s.classes.includes('Рыцарь смерти')))
    assert.equal(d.advances[0].options.some(f=>f.name==='Путь огня'),enabled)
  }
  const wizard=readHero({...createHero(),job:3,level:5})
  const hasMageSpell=()=>calculate(wizard).magic.groups.some(g=>g.pool.some(s=>s.wow&&s.classes.includes('Маг')))
  assert.equal(hasMageSpell(),false)
  toggleWarcraft(wizard)
  assert.equal(hasMageSpell(),true)
})

test('enabling WoW never replaces automatic wizard school entries, manually copied spells stay',()=>{
  const job=classes.findIndex(c=>c.id==='wizard')
  const subclass=classes[job].sub.findIndex(s=>s.name==='Воплотитель')
  const frost=wowSpells.find(s=>s.name==='Кольцо льда')
  const tome=h=>calculate(h).magic.groups.find(g=>g.book)
  for(let level=3;level<=20;level++){
    const h=readHero({...createHero(),job,subclass,level,race:3,bg:11})
    const before=tome(h).selected
    toggleWarcraft(h)
    assert.ok(tome(h).pool.includes(frost))
    assert.deepEqual(tome(h).selected,before,'level '+level)
    h.picks.book=[...before,frost].map(s=>s.id)
    toggleWarcraft(h)
    assert.ok(tome(readHero(h)).selected.includes(frost))
  }
})

test('changing LSS preparation keeps Azeroth spells even in older exports without WoW labels',()=>{
  const prepared=['15510-chains-of-ice','15529-find-steed']
  const h=readHero({...createHero(),wow:true,race:0,job:0,level:6,bg:11,picks:{prepared}})
  for(const enabled of [true,false]){
    if(!enabled)toggleWarcraft(h)
    const file=toLss(h)
    file.data=file.data.replaceAll(' (WoW)','')
    file.spells.prepared.push(cards['10445-bless'])
    const result=importFile(JSON.stringify(file))
    assert.deepEqual(result.hero.picks.prepared,[...prepared,'10445-bless'])
    assert.equal(result.hero.wow,enabled)
    assert.equal(result.warnings.length,0)
  }
})

test('LSS can recover both catalogues without forge24 and manually resolve an unknown name',()=>{
  for(const [wowJob,wowRace] of [[true,true],[true,false],[false,true]]){
    const h={...createHero(),wow:true,wowJob,wowRace,job:wowJob?8:2,race:wowRace?2:4,line:1,level:3}
    const file=toLss(h)
    delete file.forge24
    const {hero}=importFile(JSON.stringify(file))
    assert.equal(jobFor(hero),jobFor(h))
    assert.equal(raceFor(hero).id,raceFor(h).id)
  }
  const file=toLss({...createHero(),wow:true,race:0,job:0,level:3})
  delete file.forge24
  const sheet=JSON.parse(file.data.replaceAll(' (WoW)',''))
  const parse=resolved=>importFile(JSON.stringify({...file,data:sheet}),resolved)
  assert.equal(jobFor(parse().hero),wowJobs[0])
  assert.equal(raceFor(parse().hero).id,wowFolk[0].id)
  sheet.info.race.value='Неизвестный вид'
  sheet.info.charClass.value='Маг'
  const choice=parse().missing[0].items.findIndex(i=>i.name==='Ворген (WoW)')
  const {hero}=parse({race:choice})
  assert.equal(jobFor(hero).id,'wizard')
  assert.equal(jobFor(hero).path,undefined)
  assert.equal(raceFor(hero).id,'wow/worgen')
})

test('each available WoW class spell survives standalone LSS, casting and a long rest',()=>{
  for(const spell of wowSpells){
    const job=wowJobs.findIndex(c=>spell.classes.includes(c.name))
    if(job<0)continue
    const key=spell.level?(wowJobs[job].id==='warlock'&&spell.level>5?'arcanum'+spell.level:'prepared'):'cantrip'
    const h=readHero({...createHero(),wow:true,job,race:0,bg:11,level:20,armor:'none',shield:'no',picks:{[key]:[spell.id]}})
    const file=toLss(h)
    delete file.forge24
    const {hero}=importFile(JSON.stringify(file))
    const token='job|'+key+'|'+spell.id
    const cast=castingOptions(hero,calculate(hero),token)
    assert.equal(cast?.spell,spell,spell.name)
    const option=cast.options[0]
    assert.ok(option,spell.name)
    assert.ok(castSpell(hero,token,option.method))
    if(!option.pool)continue
    const left=()=>calculate(hero).resources.find(r=>r.key===option.pool.key).left
    assert.equal(left(),option.pool.left-1)
    rest(hero,calculate(hero),true)
    assert.equal(left(),option.pool.max)
  }
})

test('all Azeroth specializations and the spell lists of their classes are selectable',()=>{
  const ids=new Set()
  for(const [job,c] of wowJobs.entries())for(const [subclass,sub] of c.sub.entries()){
    const h=readHero({...createHero(),wow:true,job,subclass,level:20})
    const d=calculate(h)
    assert.equal(d.sub.name,sub.name)
    for(const g of d.magic.groups)for(const spell of g.pool)if(spell.wow){
      assert.ok(spell.classes.includes(c.name))
      ids.add(spell.id)
    }
  }
  assert.equal(ids.size,38)
  assert.deepEqual(new Set(wowSpells.filter(s=>!ids.has(s.id)).flatMap(s=>s.classes)),new Set(['Охотник','Пробудитель']))
})

test('all 57 Azeroth spells and 11 feats are available as campaign grants, with separate guide categories',()=>{
  const list=rewardForm(null,true),base=rewardForm()
  const card=(key,wow)=>article(key,false,false,5,false,false,undefined,undefined,wow)
  for(const key of [...wowSpells.map(s=>'spells/'+s.id),...wowFeats.map(f=>'feats/'+f.id)]){
    assert.match(card(key,true),/data-action="wowReward"/)
    assert.doesNotMatch(card(key,false),/data-action="wowReward"/)
  }
  assert.equal(findEntries(13,'',{group:'Заклинания'}).length,57)
  assert.equal(findEntries(13,'',{group:'Магические предметы'}).length,36)
  for(const f of wowFeats){
    assert.ok(list.includes(f.name)&&!base.includes(f.name))
    assert.equal(campaignReward({id:'f',feat:f.name}).feat,f.name)
  }
  for(const s of wowSpells){
    assert.ok(list.includes(s.id)&&!base.includes(s.id))
    assert.equal(book.get('spells/'+s.id).spell,s)
  }
  const h=readHero({...createHero(),wow:true,race:0,job:0,rewards:[{id:'a',name:'Дар',spells:wowSpells}]})
  const {hero}=importFile(JSON.stringify(toLss(h)))
  assert.equal(hero.rewards[0].spells.length,57)
  assert.equal(calculate(hero).magic.sources.find(s=>s.key==='gifta').fixed.length,57)
})
