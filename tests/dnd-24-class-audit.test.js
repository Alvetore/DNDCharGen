import test from 'node:test'
import assert from 'node:assert/strict'
import {classes,equipment} from '../catalog.js'
import {wowJobs} from '../dnd-career.js'
import {book,findEntries} from '../book.js'
import {calculate,createHero,hasWeaponTraining,isDead,readHero,recoverSlots,rest,spend,useClassPower} from '../rules.js'
import {damageAfter} from '../dnd-effects.js'
import {editor,sheet,classMenu,article} from '../views.js'
import {toLss,fromLss} from '../lss.js'

const paths=[false,true].flatMap(wow=>(wow?wowJobs:classes).flatMap((c,job)=>c.sub.map((sub,subclass)=>({
  wow,c,sub,make:(level,extra={})=>readHero({...createHero(),race:3,bg:11,wow,wowJob:wow,wowRace:false,level,job,subclass,...extra})
}))))
const variants=name=>paths.filter(p=>p.sub.name===name)
const multiclass=(name,n,choices={})=>{
  const {c,sub}=variants(name)[0]
  return paths.find(p=>p.c.id==='wizard').make(n+4,{
    path:Array(n).fill(c.id),choices:{['sub_'+c.id]:c.sub.indexOf(sub),...choices}
  })
}
const resource=(d,action)=>d.resources.find(r=>r.action===action)
const shotValues=d=>d.jobs.find(j=>j.id==='fighter').special.choices.map(g=>g.value)

test('all 169 paths grant each subclass feature on time and keep legal proficiencies and choice values',()=>{
  assert.equal(paths.length,169)
  let samples=0
  for(const {c,sub,make} of paths){
    const levels=new Set([1,20,...sub.features.flatMap(([n])=>n===1?[n]:[n-1,n])])
    for(const level of levels){
      const label=[c.path||c.id,sub.name,level].join(' · ')
      const d=calculate(make(level))
      for(const [n,name,id] of sub.features){
        const found=d.features.some(([l,,key])=>l===n&&key===id)
        assert.equal(found,n<=level,label+' · '+name)
      }
      for(const key of ['trained','expert','toolList','mastery','known']){
        const names=d.prof[key]
        assert.equal(new Set(names).size,names.length,label+' · '+key)
      }
      for(const skill of d.prof.expert)assert.ok(d.prof.trained.includes(skill),label+' · '+skill)
      for(const weapon of d.prof.mastery){
        const item=equipment.find(e=>e.name===weapon)
        assert.ok(item&&hasWeaponTraining(d.training,item),label+' · '+weapon)
      }
      const groups=[...d.prof.groups,...d.special.choices]
      assert.equal(new Set(groups.map(g=>g.key)).size,groups.length,label)
      for(const g of groups){
        assert.ok(g.value&&g.options.includes(g.value),label+' · '+g.key)
        if(g.article)assert.ok(book.get(g.article)?.full,label+' · '+g.article)
      }
      samples++
    }
  }
  assert.equal(samples,1661)
})

test('the builder links all 895 subclass feature rows, preferring specific cards for shared Azeroth features',()=>{
  let ordinary=0,inherited=0,azeroth=0
  for(const {c,wow,sub,make} of paths){
    const h=make(20),d=calculate(h),html=editor(h,d,{step:1})
    for(const g of d.special.choices)assert.ok(html.includes('data-key="choices.'+g.key+'"'),sub.name+' · '+g.key)
    const features=html.split('<div class="features">').at(-1)
    const buttons=[...features.matchAll(/<small>(\d+) ур\.<\/small><button [^>]*data-action="read" data-value="([^"]+)"[^>]*>([^<]+)<svg/g)]
    for(const [level,name,id] of sub.features){
      const label=[c.name,sub.name,level,name].join(' · ')
      const key=buttons.find(([,n,,title])=>Number(n)===level&&title.trim()===name)?.[2]
      const entry=book.get(key)
      assert.ok(entry?.full,label)
      assert.equal(entry.name,name,label)
      assert.notEqual(key,c.path,label)
      if(!wow)ordinary++
      else if(entry.wow)azeroth++
      else inherited++
    }
  }
  assert.deepEqual({ordinary,inherited,azeroth},{ordinary:478,inherited:377,azeroth:40})
})

test('Death Knight specialization recommendations appear once, and do not replace actual class choices',()=>{
  for(const name of ['Кровь','Лёд','Нечестивости']){
    const {make,c}=variants(name).find(p=>p.c.deathKnight)
    const h=make(20,{style:'Благословенный воитель'}),d=calculate(h)
    assert.equal(new Set(d.features.map(([n,t])=>n+t)).size,d.features.length)
    assert.equal(d.style,'Нечестивый воин')
    assert.equal(d.magic.groups.find(g=>g.key==='style').selected.length,2)
    assert.equal(d.resources.find(r=>r.key==='deathCoil').max,Math.max(1,1+d.mods[5]))
    assert.equal(calculate(make(6)).wards.resist.length,0)
    assert.deepEqual(calculate(make(7)).wards.resist.toSorted(),['Холод','Некротический','Психический'].sort())
    h.choices.aura='off'
    assert.deepEqual(calculate(h).wards.resist,[])
    assert.equal(book.get(c.path+'#feature.ebon-blade-spells').cellLinks.size,20)
    assert.ok(d.resources.some(r=>r.key==='runeMastery'))
    assert.ok(d.resources.some(r=>r.key==='horsemen'))
    const file=toLss(h)
    delete file.forge24
    assert.equal(calculate(fromLss(file).hero).style,'Нечестивый воин')
  }
})

test('permanent resistances turn on at the printed class level, including the same Azeroth branches',()=>{
  for(const [name,n,...types] of [
    ['Некромант',3,'Некротический'],['Пси-воин',10,'Психический'],['Великий древний',10,'Психический'],
    ['Небожитель',6,'Излучение'],['Нежить',10,'Некротический'],['Зимний ходок',3,'Холод'],
    ['Домен войны',17,'Дробящий','Колющий','Рубящий'],['Аберрантное чародейство',6,'Психический'],
    ['Алхимик',15,'Кислота','Яд']
  ]){
    assert.ok(variants(name).length,name)
    for(const {make} of variants(name)){
      const before=calculate(make(n-1)),after=calculate(make(n))
      for(const type of types){
        assert.equal(damageAfter(before,11,type),11,name)
        assert.equal(damageAfter(after,11,type),5,name)
      }
    }
  }
})

test('all eight Arcane Shots have readable cards, unique picks and the right pool, DC and die',()=>{
  const root='class/fighter/arcane-shots'
  const names=['Взрывной','Изгоняющий','Ищущий','Ослабляющий','Пронзающий','Тьмяной','Удерживающий','Чарующий'].map(s=>s+' выстрел')
  assert.deepEqual(book.get(root).related.map(k=>book.get(k).name),names)
  assert.ok(book.get('class/fighter#feature.arcane.arcane-shot').related.includes(root))
  for(const name of names){
    const key=root+'@'+name,entry=book.get(key)
    assert.equal(findEntries(7,entry.en)[0].key,key)
    assert.ok(article(key).includes('https://next.dnd.su/'+root+'#'))
    assert.ok(article(root).includes(key))
  }
  for(const {make} of variants('Чародейный стрелок')){
    for(const [level,count,die] of [[2,0],[3,2,6],[6,2,6],[7,3,6],[9,3,6],[10,4,8],[14,4,8],[15,5,10],[17,5,10],[18,6,12],[20,6,12]]){
      const h=make(level,{choices:{arcaneShot0:names[7],arcaneShot1:names[7]}})
      const d=calculate(h),pool=resource(d,'arcaneShot')
      assert.equal(shotValues(d).length,count)
      assert.equal(new Set(shotValues(d)).size,count)
      assert.equal(!!resource(d,'magicAmmo'),level>=7)
      if(!count){assert.equal(pool,undefined);continue}
      assert.equal(shotValues(d)[0],names[7])
      assert.equal(pool.max,Math.max(1,d.mods[3]))
      assert.equal(pool.name,'Чародейный выстрел · к'+die+' · Сл '+(8+d.pb+d.mods[3]))
      assert.equal(pool.reset,'short')
      assert.ok(classMenu(h,d).includes(root+'@'+names[7]))
    }
  }
})

test('Arcane Archer selection survives reloading, both LSS paths, and an earlier primary class',()=>{
  const picks=['Удерживающий выстрел','Тьмяной выстрел','Чарующий выстрел']
  const choices=prefix=>Object.fromEntries(picks.map((name,i)=>[prefix+'arcaneShot'+i,name]))
  const heroes=variants('Чародейный стрелок').map(p=>p.make(7,{choices:choices('')}))
  heroes.push(multiclass('Чародейный стрелок',7,choices('fighter_')))
  for(const h of heroes){
    const d=calculate(h)
    assert.deepEqual(shotValues(d),picks)
    assert.deepEqual(shotValues(calculate(readHero(h))),picks)
    assert.match(resource(d,'arcaneShot').name,/к6 · Сл/)
    for(const html of [editor(h,d,{step:1}),sheet(h,d,false),sheet(h,d,true)]){
      for(const name of picks)assert.ok(html.includes('class/fighter/arcane-shots@'+name))
    }
    const file=toLss(h)
    for(const copy of [true,false]){
      if(!copy)delete file.forge24
      assert.deepEqual(shotValues(calculate(fromLss(file).hero)),picks)
    }
  }
})

test('Magic Ammunition restores for one Second Wind without healing or spending Arcane Shot',()=>{
  assert.equal(useClassPower(multiclass('Чародейный стрелок',6),'restoreAmmo'),null)
  const h=multiclass('Чародейный стрелок',7),d=calculate(h)
  const wind=resource(d,'wind'),ammo=resource(d,'magicAmmo'),shot=resource(d,'arcaneShot')
  assert.ok(shot.max>1)
  assert.equal(useClassPower(h,'restoreAmmo'),null)
  assert.ok(useClassPower(h,shot.key))
  assert.ok(useClassPower(h,ammo.key))
  assert.equal(useClassPower(h,ammo.key),null)
  assert.ok(classMenu(h,calculate(h)).includes('restoreAmmo'))
  assert.ok(useClassPower(h,'restoreAmmo'))
  assert.equal(resource(calculate(h),'wind').left,wind.max-1)
  assert.equal(resource(calculate(h),'arcaneShot').left,shot.max-1)
  assert.equal(resource(calculate(h),'magicAmmo').left,1)
  assert.equal(useClassPower(h,'restoreAmmo'),null)
  assert.ok(useClassPower(h,ammo.key))
  h.spent[wind.key]=wind.max
  assert.equal(useClassPower(h,'restoreAmmo'),null)
  rest(h,calculate(h),false)
  assert.equal(resource(calculate(h),'arcaneShot').left,shot.max)
  assert.equal(resource(calculate(h),'magicAmmo').left,1)
  assert.equal(resource(calculate(h),'wind').left,1)
})

test('Nature’s Ward tracks all four terrain choices and distinguishes poison damage from the poisoned condition',()=>{
  const wards=['Огонь','Холод','Электричество','Яд']
  for(const {make} of variants('Круг земли')){
    const before=calculate(make(9,{conditions:['poisoned']}))
    assert.ok(before.conditions.has('poisoned'))
    assert.deepEqual(before.wards.resist,[])
    const h=make(10,{conditions:['poisoned']})
    for(const [i,terrain] of ['Засушливая местность','Полярная местность','Умеренная местность','Тропическая местность'].entries()){
      assert.ok(useClassPower(h,'classOption:terrain:'+terrain))
      const d=calculate(h)
      assert.ok(!d.conditions.has('poisoned'))
      assert.deepEqual(d.wards.resist,[wards[i]])
      assert.equal(damageAfter(d,11,'Яд'),i===3?5:11)
    }
    const file=toLss(h)
    delete file.forge24
    assert.deepEqual(calculate(fromLss(file).hero).wards.resist,['Яд'])
  }
  assert.deepEqual(calculate(multiclass('Круг земли',9)).wards.resist,[])
  assert.deepEqual(calculate(multiclass('Круг земли',10,{druid_terrain:'Умеренная местность'})).wards.resist,['Электричество'])
})

test('paladin oath wards require the protection aura and do not remove independent resistances',()=>{
  for(const name of ['Клятва древних','Клятва благородных гениев']){
    assert.deepEqual(calculate(multiclass(name,6)).wards.resist,[])
    for(const {make} of variants(name)){
      const h=make(7)
      assert.deepEqual(calculate(make(6)).wards.resist,[])
      if(name==='Клятва древних'){
        assert.deepEqual(calculate(h).wards.resist.toSorted(),['Некротический','Психический','Излучение'].sort())
      }else{
        assert.match(classMenu(h,calculate(h)),/В начале своего хода/)
        for(const type of ['Звук','Кислота','Огонь','Холод','Электричество']){
          assert.ok(useClassPower(h,'classOption:auraWard:'+type))
          assert.deepEqual(calculate(h).wards.resist,[type])
        }
        assert.equal(useClassPower(h,'classOption:auraWard:Яд'),null)
        const file=toLss(h)
        delete file.forge24
        assert.deepEqual(calculate(fromLss(file).hero).wards.resist,['Электричество'])
      }
      h.wards.resist=['Некротический']
      for(const extra of [{conditions:['stunned']},{conditions:['unconscious']},{choices:{aura:'off'}},{damage:999}]){
        const d=calculate(readHero({...h,...extra}))
        assert.equal(d.auraBonus,0)
        assert.deepEqual(d.wards.resist,['Некротический'])
      }
      assert.ok(calculate(h).auraBonus>0)
    }
  }
})

test('65 subclass counters follow feature levels and survive spent uses, reload and rests',()=>{
  const checked=new Set()
  for(const {make,c,sub} of paths){
    const h=make(20),d=calculate(h)
    const pools=d.resources.filter(r=>r.article)
    if(!pools.length)continue
    const menu=classMenu(h,d)
    for(const pool of pools){
      checked.add(pool.article)
      const [n,,id]=sub.features.find(([,name])=>name===pool.name)
      assert.equal(pool.article,(sub.name==='Домен тьмы'?c.path:'class/'+c.id)+'#'+id)
      assert.ok(book.get(pool.article)?.full)
      assert.ok(menu.includes('data-value="'+pool.article+'"'))
      assert.equal(calculate(make(n-1)).resources.some(r=>r.key===pool.key),false,pool.name)
      assert.ok(calculate(make(n)).resources.some(r=>r.key===pool.key),pool.name)
      assert.ok(useClassPower(h,pool.key))
    }
    const hero=readHero(h)
    const before=calculate(hero)
    rest(hero,before,false)
    const short=calculate(hero)
    rest(hero,short,true)
    const long=calculate(hero)
    for(const pool of pools){
      const left=d=>d.resources.find(r=>r.key===pool.key).left
      assert.equal(left(before),pool.max-1,pool.name)
      assert.equal(left(short),pool.max-Number(!['short','one'].includes(pool.reset)),pool.name)
      assert.equal(left(long),pool.max,pool.name)
    }
  }
  assert.equal(checked.size,65)
})

test('specific pool sizes and short rest recovery change with the right ability and class level',()=>{
  for(const [sub,name,n,stat,short] of [
    ['Домен войны','Боевой священник',3,4,true],['Домен света','Ограждающая вспышка',5,4,false],
    ['Домен света','Ограждающая вспышка',6,4,true],['Домен упокоения','Страж на пороге смерти',6,4,false],
    ['Нежить','Аватар ужаса',3,5,false],['Воин открытой ладони','Целостность тела',6,4,false],
    ['Фантом','Могильные стенания',3,1,false],['Наследник троицы','Кровожадность',3,3,false],
    ['Путь дикой магии','Магическая осведомлённость',13,null,false]
  ]){
    for(const {make} of variants(sub)){
      const h=make(n),d=calculate(h),r=d.resources.find(r=>r.name===name)
      assert.equal(r.max,stat===null?d.pb:Math.max(1,d.mods[stat]),name)
      assert.equal(r.reset,short?'short':'long',name)
      spend(h,r)
      const file=toLss(h)
      delete file.forge24
      const restored=calculate(fromLss(file).hero).resources.filter(p=>p.name===name)
      assert.deepEqual(restored.map(p=>[p.key,p.left]),[[r.key,r.max-1]],name)
    }
  }
  const h=variants('Певец клинка')[0].make(6,{spent:{slot0:1}})
  const d=calculate(h),song=d.resources.find(r=>r.name==='Песнь клинка')
  spend(h,song,2)
  rest(h,calculate(h),false)
  assert.equal(h.spent[song.key],2)
  assert.ok(recoverSlots(h,[{source:resource(d,'slotRecovery').key,pool:'slot0',count:1}]))
  assert.equal(h.spent[song.key],1)
})

test('a Psi Warrior and Soulknife keep separate dice based on their individual tables',()=>{
  const fighter=variants('Пси-воин')[0],rogue=variants('Клинок душ')[0]
  const h=fighter.make(20,{path:Array(3).fill('rogue'),choices:{sub_rogue:rogue.c.sub.indexOf(rogue.sub)}})
  const d=calculate(h),pools=d.resources.filter(r=>r.key.endsWith('psi'))
  assert.deepEqual(pools.map(p=>[p.key,p.max,p.name.split(' · ').at(-1)]),[['psi',12,'к12'],['rogue_psi',4,'к6']])
  spend(h,pools[1],3)
  rest(h,calculate(h),false)
  assert.deepEqual(calculate(h).resources.filter(r=>r.key.endsWith('psi')).map(r=>r.left),[12,2])
})

test('condition immunity uses actual auras and rage, and suppressed conditions survive a native LSS round trip',()=>{
  const states=['charmed','frightened']
  for(const {make} of variants('Клятва преданности')){
    const h=make(10,{conditions:states})
    assert.deepEqual([...calculate(make(7,{conditions:states})).conditions],['frightened'])
    assert.deepEqual([...calculate(h).conditions],[])
    const file=toLss(h)
    assert.deepEqual(JSON.parse(file.data).conditions,[])
    const copy=fromLss(file).hero
    copy.choices.aura='off'
    assert.deepEqual([...calculate(copy).conditions],states)
  }
  for(const {make} of variants('Путь берсерка')){
    const h=make(6,{conditions:states,conditionRounds:{charmed:2,frightened:3}})
    assert.ok(useClassPower(h,resource(calculate(h),'rage').key))
    assert.deepEqual(h.conditions,[])
    assert.deepEqual(h.conditionRounds,{})
    assert.deepEqual([...calculate(h).conditionImmunity].sort(),states)
  }
  for(const [name,n,remaining] of [['Архифея',10,['frightened']],['Баннерет',18,[]]]){
    for(const {make} of variants(name)){
      assert.deepEqual([...calculate(make(n-1,{conditions:states})).conditions],states)
      assert.deepEqual([...calculate(make(n,{conditions:states})).conditions],remaining)
    }
  }
})

test('Hollow Warden gets a Constitution save bonus at 7 and ignores exhaustion at 15 without erasing the tracked level',()=>{
  for(const {make} of variants('Страж пустошей')){
    for(const n of [6,7]){
      const d=calculate(make(n))
      assert.equal(d.saves[2],d.mods[2]+(n>=7?Math.max(1,d.mods[4]):0))
    }
    assert.equal(calculate(make(14,{exhaustion:3})).exhaustion,3)
    const h=make(15,{exhaustion:6}),d=calculate(h)
    assert.equal(d.exhaustion,0)
    assert.equal(d.speed,calculate(make(15)).speed)
    assert.equal(isDead(h,d),false)
    assert.match(sheet(h,d,false),/Истощение · иммунитет/)
    const file=toLss(h)
    assert.equal(JSON.parse(file.data).exhaustion,0)
    assert.equal(fromLss(file).hero.exhaustion,6)
    delete file.forge24
    const copy=calculate(fromLss(file).hero)
    assert.deepEqual([copy.speed,copy.saves],[d.speed,d.saves])
  }
})
