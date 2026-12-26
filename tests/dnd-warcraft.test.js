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
  for(const [step,action,count] of [[0,'race',species.length],[0,'wowRace',16],[1,'job',classes.length],[1,'wowJob',13]]){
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

test('legacy numeric Warcraft class indices keep their original meaning',()=>{
  const legacy=['death-knight','druid','mage','monk','paladin','priest','rogue','warlock','warrior']
  for(const [job,slug] of legacy.entries()){
    const h=readHero({...createHero(),wow:true,job,race:0})
    assert.equal(jobFor(h).path,'class/wow/'+slug)
  }
})

test('Hunter, Shaman, Demon Hunter and Evoker keep their specializations in native and LSS files with Warcraft shown or hidden',()=>{
  const hunterSpells=['15524-explosive-trap','15526-freezing-trap','15527-serpent-sting']
  for(const [job,slug,name,id,count,specializations] of [
    [9,'hunter','Охотник','ranger',6],
    [10,'shaman','Шаман','barbarian',8],
    [11,'demon-hunter','Охотник на демонов','ranger',3,['Пожирание','Истребление','Отмщение']],
    [12,'evoker','Пробудитель','sorcerer',3,['Насыщение','Опустошение','Хранитель']]
  ]){
    const c=wowJobs[job]
    assert.deepEqual([c.path,c.name,c.id,c.sub.length],['class/wow/'+slug,name,id,count])
    assert.equal(book.get(c.path).name,name)
    if(specializations)assert.deepEqual(c.sub.map(s=>s.name),specializations)
    else assert.deepEqual(new Set(c.sub.map(s=>s.name)),new Set(classes.find(x=>x.id===id).sub.map(s=>s.name)))
    for(const [subclass,sub] of c.sub.entries()){
      const picks=slug==='hunter'?{prepared:hunterSpells}:{}
      const h=readHero({...createHero(),wow:true,wowJob:true,wowRace:false,job,subclass,race:0,bg:11,level:17,picks})
      for(const enabled of [true,false]){
        if(!enabled)toggleWarcraft(h)
        assert.deepEqual(picked(h,1),[['wowJob',String(job)]])
        const file=toLss(h)
        const sheet=JSON.parse(file.data)
        assert.equal(sheet.info.charClass.value,name+' (WoW)')
        assert.equal(sheet.info.charSubclass.value,sub.name)
        const {forge24,...standalone}=file
        assert.ok(forge24)
        for(const data of [h,file,standalone]){
          const {hero}=importFile(JSON.stringify(data))
          assert.equal(jobFor(hero),c)
          assert.equal(hero.subclass,subclass)
          assert.equal(hero.wow,data===standalone||enabled)
          assert.equal(raceFor(hero).id,species[0].id)
          const d=calculate(hero)
          assert.equal(d.sub.name,sub.name)
          if(slug==='hunter'){
            const prepared=d.magic.groups.find(g=>g.key==='prepared')
            assert.deepEqual(new Set(prepared.selected.map(s=>s.id)),new Set(hunterSpells))
          }
        }
      }
    }
  }
})

test('standalone LSS keeps the base Ranger with the Hunter subclass outside Warcraft',()=>{
  const job=classes.findIndex(c=>c.id==='ranger')
  const subclass=classes[job].sub.findIndex(s=>s.name==='Охотник')
  const file=toLss({...createHero(),job,subclass,level:5})
  delete file.forge24
  const {hero}=importFile(JSON.stringify(file))
  assert.equal(jobFor(hero),classes[job])
  assert.equal(calculate(hero).sub.name,'Охотник')
  assert.equal(hero.wow,false)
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
    assert.deepEqual(new Set(g.pool.filter(s=>s.wow).map(s=>s.id)),new Set(enabled?[id,'15517-scourge-strike']:[id]))
    const granted=d.magic.sources.find(s=>s.key==='job').fixed.filter(g=>g.spell.wow)
    assert.deepEqual(new Set(granted.map(g=>g.spell.id)),new Set(['15516-rune-strike','15512-death-grip','15518-vampiric-blood']))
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

test('all 70 WoW class spells survive standalone LSS, casting and a long rest as fixed or selected spells',()=>{
  const check=(h,key,spell)=>{
    const file=toLss(h)
    delete file.forge24
    const {hero}=importFile(JSON.stringify(file))
    assert.equal(jobFor(hero),jobFor(h),spell.name)
    assert.equal(hero.subclass,h.subclass,spell.name)
    const token='job|'+key+'|'+spell.id
    const cast=castingOptions(hero,calculate(hero),token)
    assert.equal(cast?.spell,spell,spell.name)
    const option=cast.options[0]
    assert.ok(option,spell.name)
    assert.ok(castSpell(hero,token,option.method))
    if(!option.pool)return
    const left=()=>calculate(hero).resources.find(r=>r.key===option.pool.key).left
    assert.equal(left(),option.pool.left-1)
    rest(hero,calculate(hero),true)
    assert.equal(left(),option.pool.max)
  }
  assert.equal(wowSpells.length,70)
  for(const spell of wowSpells){
    const job=wowJobs.findIndex(c=>spell.classes.includes(c.name))
    assert.notEqual(job,-1,spell.name)
    const c=wowJobs[job]
    const key=spell.level?(c.id==='warlock'&&spell.level>5?'arcanum'+spell.level:'prepared'):'cantrip'
    // A specialization can grant a spell that another prepares manually. Exercise both paths once.
    const tested=new Set()
    for(const subclass of c.heroic?c.sub.keys():[0]){
      const h=readHero({...createHero(),wow:true,job,subclass,race:0,bg:11,level:20,armor:'none',shield:'no'})
      const src=calculate(h).magic.sources.find(s=>s.key==='job')
      const fixed=src.fixed.some(g=>g.spell===spell)
      assert.equal(src.groups.some(g=>(g.key===key||g.book)&&g.pool.includes(spell)),!fixed,spell.name)
      if(tested.has(fixed))continue
      tested.add(fixed)
      if(!fixed)h.picks[key]=[spell.id]
      check(h,fixed?'':key,spell)
    }
    assert.ok(tested.size,spell.name)
  }
})

test('all Azeroth specializations and the spell lists of their classes are selectable',()=>{
  const ids=new Set(),fixed=new Set()
  assert.equal(wowJobs.reduce((n,c)=>n+c.sub.length,0),78)
  for(const [job,c] of wowJobs.entries())for(const [subclass,sub] of c.sub.entries()){
    const h=readHero({...createHero(),wow:true,job,subclass,level:20})
    const d=calculate(h)
    assert.equal(d.sub.name,sub.name)
    for(const g of d.magic.groups)for(const spell of g.pool)if(spell.wow){
      assert.ok(spell.classes.includes(c.name))
      ids.add(spell.id)
    }
    for(const src of d.magic.sources)for(const {spell} of src.fixed)if(spell.wow){
      assert.ok(spell.classes.includes(c.name))
      fixed.add(spell.id)
    }
  }
  assert.equal(ids.size,63)
  assert.equal(fixed.size,40)
  assert.deepEqual(new Set([...fixed].filter(id=>!ids.has(id))),new Set([
    '15516-rune-strike','15512-death-grip','15511-death-and-decay',
    '15870-throw-glaive','15866-sigil-of-flame','15864-metamorphosis','15856-chaos-nova'
  ]))
  assert.deepEqual(new Set([...ids,...fixed]),new Set(wowSpells.map(s=>s.id)))
})

test('all 70 Azeroth spells and 11 feats are available as campaign grants, with separate guide categories',()=>{
  const list=rewardForm(null,true),base=rewardForm()
  const card=(key,wow)=>article(key,false,false,5,false,false,undefined,undefined,wow)
  for(const key of [...wowSpells.map(s=>'spells/'+s.id),...wowFeats.map(f=>'feats/'+f.id)]){
    assert.match(card(key,true),/data-action="wowReward"/)
    assert.doesNotMatch(card(key,false),/data-action="wowReward"/)
  }
  assert.equal(findEntries(13,'',{group:'Заклинания'}).length,70)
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
  assert.equal(hero.rewards[0].spells.length,70)
  assert.equal(calculate(hero).magic.sources.find(s=>s.key==='gifta').fixed.length,70)
})
