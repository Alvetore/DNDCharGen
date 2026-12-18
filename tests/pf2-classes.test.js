import test from 'node:test'
import assert from 'node:assert/strict'
import {createPF,editPF,calculatePF,readPF,normalizePF,strikeDamage,takeAction,undoAction} from '../pf2.js'
import {classes,traditions,kit,armor} from '../pf2-play.js'
import {runes} from '../pf2-runes.js'
import {runeCapacity} from '../pf2-disciplines.js'
import {applyRunes,runeForm} from '../pf2-discipline-views.js'
import {pfGuide} from '../pf2-book.js'
import {findEntries} from '../book.js'
import {editor,sheet,summary} from '../pf2-views.js'
import {configurePartner,partnerInfo} from '../pf2-companions.js'

function hero(job,path){
  const h=createPF()
  editPF(h,'profession',job)
  if(path)specialize(h,path)
  return h
}
function specialize(h,path){
  const [tag,options]=classes[h.profession].paths[0]
  editPF(h,'paths.'+tag,options.find(o=>o[2]===path)[0])
}
const reload=h=>readPF(JSON.parse(JSON.stringify(h)))

// Initial Proficiencies from the linked Archives of Nethys class pages.
// ID, HP, additional skills, key attribute indices, Perception/Fortitude/Reflex/Will.
const initial={
  alchemist:[56,8,3,[3],[1,2,2,1]],
  animist:[64,8,2,[4],[1,1,1,2]],
  barbarian:[57,12,3,[0],[2,2,1,2]],
  bard:[32,8,4,[5],[2,1,1,2]],
  champion:[58,10,2,[0,1],[1,2,1,2]],
  cleric:[33,8,2,[4],[1,1,1,2]],
  commander:[66,8,2,[3],[2,1,2,2]],
  druid:[34,8,2,[4],[1,1,1,2]],
  exemplar:[65,10,3,[0,1],[1,2,1,2]],
  fighter:[35,10,3,[0,1],[2,2,2,1]],
  guardian:[67,12,3,[0],[1,2,1,2]],
  gunslinger:[20,8,3,[1],[2,2,2,1]],
  inventor:[71,8,3,[3],[1,2,1,2]],
  investigator:[59,8,4,[3],[2,1,2,2]],
  kineticist:[23,8,3,[2],[1,2,2,1]],
  magus:[74,8,2,[0,1],[1,2,1,2]],
  monk:[60,10,4,[0,1],[1,2,2,2]],
  necromancer:[75,8,2,[3],[1,2,1,1]],
  oracle:[61,8,3,[5],[1,1,1,2]],
  psychic:[68,6,3,[3,5],[1,1,1,2]],
  ranger:[36,10,4,[0,1],[2,2,2,1]],
  rogue:[37,8,7,[1],[2,1,2,2]],
  runesmith:[76,8,2,[3],[1,2,1,2]],
  sorcerer:[62,6,2,[5],[1,1,1,2]],
  summoner:[77,10,3,[5],[1,2,1,2]],
  swashbuckler:[63,10,4,[1],[2,1,2,2]],
  thaumaturge:[69,8,3,[5],[2,2,1,2]],
  witch:[38,6,3,[3],[1,1,1,2]],
  wizard:[39,6,2,[3],[1,1,1,2]]
}
test('starting profiles of all classes match the source pages, including direct links',()=>{
  assert.deepEqual(Object.keys(classes).sort(),Object.keys(initial).sort())
  for(const [job,[id,hp,count,keys,ranks]] of Object.entries(initial)){
    const c=classes[job],e=pfGuide.book.get('pf/'+c.ref)
    assert.equal(e.original,'https://2e.aonprd.com/Classes.aspx?ID='+id,job)
    assert.equal(c.hp,hp,job)
    assert.equal(c.trained,count,job)
    assert.deepEqual([...c.keys].sort(),keys,job)
    assert.deepEqual([c.perception,...c.saves],ranks,job)
    assert.ok(e.fields.Обучение.includes(count+' + ИНТ'),job)
  }
  for(const [job,q] of [['magus','Магус'],['ranger','Рейнджер'],['investigator','Следователь'],['commander','Командующий'],['exemplar','Герой']]){
    const found=findEntries(7,q,{},undefined,pfGuide)
    assert.ok(found.some(e=>e.key==='pf/'+classes[job].ref),q)
  }
  for(const [id,q] of Object.entries({jotunborn:'Ётунорожденный',catfolk:'Коточеловек',samsaran:'Самсар',surki:'Суркай',kholo:'Кхоло',yaoguai:'Яогай'})){
    assert.ok(findEntries(4,q,{},undefined,pfGuide).some(e=>e.key==='pf/folk/'+id),q)
  }
  for(const e of pfGuide.book.values()){
    assert.doesNotMatch(e.brief+JSON.stringify(e.fields),/\d[dD]\d/,e.en)
  }
})

// Class Features on the same Archives of Nethys pages as "initial", independent
// of the generated Foundry tables. Each list gives the levels of successive
// proficiency increases. Use the first doctrine and the default monk saves.
// Perception, Fortitude, Reflex, Will, defenses, attacks, class DC, spell DC,
// then the levels of weapon specialization (or spirit striking).
const robes=[13],light=[13,19],medium=[11,19],full=[7,15,19],bounded=[9,17]
const martial=[5,13],caster=[11],specialist=[7,15],late=[13]
const growth={
  alchemist:   [[9],[11],[15],[7],       [light,2],  [[7,15],false],   [9,17],[],late],
  animist:     [[9],[3],[11],[13],       [[11],2],   [caster,false],    [],full,late],
  barbarian:   [[17],[7,13],[9],[15],    [light,2],  [martial,true],    [11,19],[],specialist],
  bard:        [[11],[9],[3],[9,17],     [robes,1],  [caster,true],     [],full,late],
  champion:    [[11],[9],[9],[11],       [[7,13,17],3],[martial,true],  [9,17],bounded,specialist],
  cleric:      [[5],[3],[11],[9],        [robes,0],  [caster,false],    [],full,late],
  commander:   [[13],[9],[15],[11],      [[11,17],3],[martial,true],   [7,15,19],[],specialist],
  druid:       [[3],[3],[5],[11],        [robes,2],  [caster,false],    [],full,late],
  exemplar:    [[9,17],[15],[9],[7,13],  [light,2],  [martial,true],    [9,17],[],specialist],
  fighter:     [[7],[9],[15],[3],        [[11,17],3],[[1,13,19],true], [11,19],[],specialist],
  guardian:    [[7],[9],[7],[17],        [[11,15],3],[martial,true],   [9,19],[],[11,17]],
  gunslinger:  [[7,19],[17],[11],[3],    [light,2],  [martial,true],    [9,17],[],specialist],
  inventor:    [[13],[17],[7],[11],      [medium,2], [martial,true],   [9,17],[],specialist],
  investigator:[[7,13],[9],[15],[11,17], [light,1],  [martial,true],    [9,19],[],specialist],
  kineticist:  [[9],[7,15],[11],[3],     [light,1],  [caster,false],    [7,15,19],[],late],
  magus:       [[9],[15],[5],[9],        [[11,17],2],[martial,true],   [],bounded,specialist],
  monk:        [[5],[7,15],[11],[],      [[1,13,17],0],[martial,false],[9,17],bounded,specialist],
  necromancer: [[7],[11,17],[5],[3],     [robes,1],  [caster,false],    [],full,late],
  oracle:      [[11],[9],[13],[7,17],    [robes,1],  [caster,false],    [],full,late],
  psychic:     [[11],[9],[5],[11,17],    [robes,0],  [caster,false],    [],full,late],
  ranger:      [[7,15],[11],[7,15],[3],  [medium,2], [martial,true],   [9,17],[],specialist],
  rogue:       [[7,13],[9],[7,13],[17],  [light,1],  [martial,true],    [11,19],[],specialist],
  runesmith:   [[13],[11],[7],[],        [light,2],  [martial,true],    [7,15,19],[],[]],
  sorcerer:    [[11],[5],[9],[17],       [robes,0],  [caster,false],    [],full,late],
  summoner:    [[3],[11],[9],[15],       [robes,0],  [caster,false],    [],bounded,late],
  swashbuckler:[[11],[3],[7,13],[17],    [light,1],  [martial,true],    [9,19],[],specialist],
  thaumaturge: [[9],[15],[3],[7,13],     [medium,2], [martial,true],   [9,17],[],specialist],
  witch:       [[11],[5],[9],[17],       [robes,0],  [caster,false],    [],full,late],
  wizard:      [[11],[9],[5],[17],       [robes,0],  [caster,false],    [],full,late]
}

const club='db/c58wczIzH2gzeXQL'
test('all 580 class levels agree with the source progression, editor, sheet, print and JSON',()=>{
  assert.deepEqual(Object.keys(growth).sort(),Object.keys(initial).sort())
  for(const [job,profile] of Object.entries(growth)){
    const [,,,,[defense,armorTypes],[weapons,martialTrained],classDC,spells,damage]=profile
    const [,hp,,keys,base]=initial[job]
    // Human warrior. No gear bonuses, no raised shield. The club is a simple
    // melee Strike outside the fighter's chosen group, with no agile or finesse.
    const free=[0,1,2,4]
    const h=readPF({...createPF(),profession:job,kit:club,armor:'none',folk:[0,2],origin:[0,4],free})
    for(let n=1;n<=20;n++){
      editPF(h,'level',n)
      if(n%5===0)for(let i=0;i<4;i++)editPF(h,'advances.'+n+'.'+i,free[i])
      const label=job+' '+n, d=calculatePF(h)
      const count=levels=>levels.filter(level=>level<=n).length
      const bonus=rank=>n+2*rank
      const key=job==='psychic'?5:keys[0]
      assert.equal(h.key,key,label)
      const mods=[3,1,2,0,2,0]
      mods[key]++
      for(const i of free){
        const score=mods[i]+Math.floor(n/5)
        mods[i]=score<=4?score:4+Math.floor((score-4)/2)
      }
      assert.deepEqual(d.mods,mods,label+' boosts')
      const [str,dex,con,,wis]=mods
      const senses=base.map((rank,i)=>rank+count(profile[i]))
      const protection=[0,1,2,3].map(i=>i>armorTypes?0:1+count(job==='guardian'&&i>=2?[5,11,15]:defense))
      const strike=1+count(weapons),advanced=job==='fighter'?strike-1:0
      const dc=1+count(classDC),spell=spells.length?1+count(spells):0
      const ranks=['perception','fortitude','reflex','will','unarmored','light','medium','heavy','simple','unarmed','martial','advanced',job,'spellcasting']
      assert.deepEqual(ranks.map(k=>d.c.ranks[k]),[...senses,...protection,strike,strike,martialTrained?strike:0,advanced,dc,spell],label+' ranks')
      assert.equal(d.hp,8+(hp+con)*n,label+' HP')
      assert.equal(d.ac,10+bonus(protection[0])+dex,label+' AC')
      assert.equal(d.perception,bonus(senses[0])+wis,label+' perception')
      assert.deepEqual(d.saves,[con,dex,wis].map((mod,i)=>mod+bonus(senses[i+1])),label+' saves')
      assert.equal(d.classDC,10+bonus(dc)+mods[key],label+' class DC')
      if(spell){
        const attribute=({champion:5,magus:3,monk:4})[job]??key
        const attack=bonus(spell)+mods[attribute]
        assert.equal(d.magic.attack,attack,label+' spell attack')
        assert.equal(d.magic.dc,10+attack,label+' spell DC')
      }
      assert.equal(d.attackRank,strike,label+' weapon')
      assert.equal(d.baseAttack,bonus(strike)+str,label+' attack')
      assert.equal(d.dmg,str+count(damage)*strike,label+' damage')
      // Check the best trained armor with its actual Dexterity cap and a
      // martial weapon, including exceptions to the normal class rank.
      const suit=['none','leather','breastplate','db/oGVtymwknrJS8gWW'][armorTypes]
      const crossbow=job==='gunslinger'
      const equipped=reload({...h,armor:suit,kit:crossbow?'db/LcIfvbMPnOGYXVge':'sword'})
      const gearStats=calculatePF(equipped)
      const armorBonus=[dex,1+Math.min(dex,4),4+Math.min(dex,1),6][armorTypes]
      assert.equal(equipped.armor,suit,label+' suit')
      assert.equal(gearStats.ac,10+bonus(protection[armorTypes])+armorBonus,label+' equipped AC')
      const rank=crossbow?strike+1:job==='fighter'&&n>=5&&n<19?strike+1:martialTrained?strike:0
      assert.equal(gearStats.attackRank,rank,label+' martial rank')
      assert.equal(gearStats.baseAttack,(rank?bonus(rank):0)+(crossbow?dex:str),label+' martial attack')
      const copy=reload(h)
      assert.deepEqual(copy,h,label+' JSON')
      const again=calculatePF(copy)
      for(const k of ['mods','hp','ac','perception','saves','classDC','baseAttack','dmg','dc'])assert.deepEqual(again[k],d[k],label+' '+k)
      const builder=summary(h,d),gear=editor(h,d,{step:6}),live=sheet(copy,again),paper=sheet(copy,again,true)
      for(const html of [builder,live,paper]){
        assert.ok(html.includes('<b>'+d.ac+'</b><small>КБ')&&html.includes('<b>'+d.hp+' / '+d.hp+'</b><small>ПЗ'),label)
        assert.ok(html.includes('<b>+'+d.perception+'</b><small>Внимание'),label)
        for(const [i,name] of ['Стойкость','Рефлекс','Воля'].entries()){
          const at=html.indexOf('<span>'+name,html===builder?0:html.indexOf('data-part="skills"'))
          assert.ok(at>=0,label+' '+name)
          const text=html.slice(at,at+105)
          assert.ok(text.includes('<b>+'+d.saves[i]+'</b>'),label+' '+name)
        }
      }
      for(const html of [gear,live,paper])assert.ok(html.includes('Удар +'+d.baseAttack+'</strong> Дубинка · 1к'+(job==='exemplar'?8:6)+'+'+d.dmg+'</div>'),label+' displayed strike')
      for(const html of [live,paper]){
        assert.ok(html.includes('СЛ класса</span><b>'+d.classDC+'</b>'),label)
        if(job==='monk')assert.ok(html.includes('МДР · СЛ '+d.magic.dc),label)
        else if(spell)assert.ok(html.includes('СЛ заклинаний · ')&&html.includes('</span><b>'+d.magic.dc+'</b>'),label)
      }
    }
  }
})

test('alchemical bomb proficiency, splash and item bonuses do not transfer to unrelated weapons',()=>{
  const bombs=Object.entries(kit).filter(([,w])=>w.group==='bomb')
  assert.equal(bombs.length,27)
  const h=hero('alchemist')
  editPF(h,'potency',3)
  editPF(h,'striking',3)
  for(const level of [1,6,7,12,13,14,15,20,4]){
    editPF(h,'level',level)
    const rank=level>=15?3:level>=7?2:1
    for(const [key,w] of bombs){
      editPF(h,'kit',key)
      const d=calculatePF(h)
      const vial=key==='db/ljT5pe8D7rudJqus',water=key==='db/hZ0s1gz0Cr0LGOLG'
      const grade=vial?(level>=18?3:level>=12?2:level>=4?1:0):0
      assert.equal(d.attackRank,rank,w.name)
      assert.equal(d.baseAttack,d.mods[1]+level+rank*2+grade+Number(water),w.name)
      assert.equal(d.dmg,level>=13?rank:0)
      assert.equal(d.w.dice,1+grade)
      const fire=Number(key==='db/iGT4UeQq3YFcNpEb')
      assert.equal(strikeDamage(h,d,false,n=>n).damage,(1+grade+fire)*w.die+d.dmg,w.name)
      assert.equal(d.w.splash,key==='db/RIhdmH0yMzht7OD5'?undefined:1+grade+Number(water))
    }
    editPF(h,'kit','sword')
    const d=calculatePF(reload(h))
    assert.equal(d.attackRank,0)
    assert.equal(d.baseAttack,d.mods[0]+3)
    assert.equal(d.w.dice,4)
  }
  editPF(h,'kit','db/ljT5pe8D7rudJqus')
  for(const [n,bonus] of [[3,0],[4,1],[11,1],[12,2],[17,2],[18,3],[1,0]]){
    editPF(h,'level',n)
    const copy=reload(h),d=calculatePF(copy)
    assert.equal(d.w.attackBonus,bonus)
    assert.equal(d.w.dice,1+bonus)
    assert.equal(d.resources.vials,2+d.mods[3])
    const gear=editor(copy,d,{step:6})
    assert.ok(!gear.includes('data-key="striking"'))
    for(const html of [gear,sheet(copy,d),sheet(copy,d,true)]){
      assert.ok(html.includes('Брызги '+(1+bonus)))
      assert.ok(html.includes('Универсальная склянка · '+(1+bonus)+'к6'))
      assert.ok(html.includes('data-value="pf/db/PBQh0amk1FlomV0r"'))
    }
  }
  const wizard=readPF({...h,profession:'wizard',level:20})
  assert.equal(calculatePF(wizard).attackRank,0)
  assert.equal(calculatePF(wizard).w.dice,1)
})

test('Ruffian and Avenger keep only their own armor, weapons and sneak conditions after retraining',()=>{
  const h=hero('rogue','Ruffian')
  editPF(h,'armor','breastplate')
  for(const n of [1,12,13,18,19,20,4]){
    editPF(h,'level',n)
    const d=calculatePF(reload(h))
    assert.equal(d.protection.medium,n>=19?3:n>=13?2:1)
    assert.equal(d.a.name,armor.breastplate.name)
    assert.equal(d.ac,10+n+2*d.protection.medium+4+Math.min(d.mods[1],1))
  }
  for(const [key,allowed] of [[club,true],['db/NApB2Fl7i8wzp7RX',true],['db/YnPYSKCQBLIOtm0J',true],['sword',false],['dagger',true]]){
    editPF(h,'kit',key)
    editPF(h,'sneak',1)
    const copy=reload(h),d=calculatePF(copy)
    assert.equal(copy.sneak,allowed,key)
    assert.equal(sheet(copy,d).includes('data-action="pfSneak"'),allowed,key)
    assert.equal(strikeDamage(copy,d,false,n=>n).damage,d.w.die+d.dmg+(allowed?6:0))
  }
  editPF(h,'kit',club)
  specialize(h,'Thief')
  assert.equal(h.sneak,false)
  assert.equal(calculatePF(h).protection.medium,0)
  assert.notEqual(h.armor,'breastplate')
  specialize(h,'Avenger')
  editPF(h,'deity','db/51kMMWaT6CqpGlGk')
  editPF(h,'kit','db/wkzxLpSe7LN6c5Ld')
  for(const n of [1,4,5,12,13,20,1]){
    editPF(h,'level',n)
    assert.equal(calculatePF(reload(h)).attackRank,n>=13?3:n>=5?2:1)
  }
  editPF(h,'deity','db/8HoxdDHyYy4RtbiZ')
  assert.equal(calculatePF(h).attackRank,0)
  editPF(h,'kit','sword')
  editPF(h,'sneak',1)
  assert.equal(h.sneak,true)
  for(const paper of [false,true])assert.match(sheet(h,calculatePF(h),paper),/застигнутой врасплох добыче/)
  editPF(h,'deity','db/51kMMWaT6CqpGlGk')
  assert.equal(h.sneak,false)
  assert.doesNotMatch(sheet(h,calculatePF(h)),/застигнутой врасплох добыче/)
})

test('Hell’s Armaments checks the actual Strike even after order and weapon changes',()=>{
  const armaments='db/J5s7NeFHYuFSdhrX'
  const h=readPF({...createPF(),level:12,picks:{classFeat2:'db/qhs0mWbaLKsdckZX',classFeat6:'db/oNh2vedij8xbDbph',classFeat12:armaments},study:{classFeat2_order:'Rack'}})
  function check(on){
    const copy=reload(h),d=calculatePF(copy)
    for(const page of [editor(copy,d,{step:6}),sheet(copy,d),sheet(copy,d,true)]){
      assert.equal(page.includes('проверяет Стойкость против СЛ класса '+d.classDC),on)
      if(on)assert.ok(page.includes('data-value="pf/'+armaments+'"'))
    }
  }
  check(true)
  editPF(h,'kit','dagger')
  check(false)
  editPF(h,'study.classFeat2_order','Gate')
  check(true)
  editPF(h,'study.classFeat2_order','Wall')
  check(false)
  editPF(h,'qualification.weapon-Wall','gear/dagger')
  check(true)
  editPF(h,'picks.classFeat12','')
  check(false)
})

test('runesmith repertoire, optimization and etch limits follow class levels and survive suspension',()=>{
  const h=hero('runesmith')
  for(let n=1;n<=20;n++){
    editPF(h,'level',n)
    const max=n>=17?6:n>=13?5:n>=9?4:n>=5?3:2
    assert.deepEqual(runeCapacity(h,[]),{etched:max,any:max*2,known:max*2,total:max*2})
    for(const grade of [0,1,2,3]){
      editPF(h,'striking',grade)
      const d=calculatePF(h)
      assert.equal(d.dmg,d.mods[0]+(grade?(grade+1)*(n>=15?2:n>=7?1:0):0))
    }
  }
  editPF(h,'kit','db/yd3kEK21YknZLlcT')
  assert.equal(calculatePF(h).dmg,0)
  const late=runes.find(r=>r.level===17),early=runes.filter(r=>r.level===1).slice(0,7).map(r=>r.name)
  const data=new FormData()
  data.set('runes',[late.en,late.name,...early].join('\n'))
  data.set('etched',[late.en,early[0],early[0]].join('\n'))
  assert.equal(applyRunes(h,data),'')
  normalizePF(h)
  const original=structuredClone(h.battle)
  assert.deepEqual(original.runes,[late.name,...early])
  editPF(h,'discipline.invoke','0')
  editPF(h,'level',1)
  assert.deepEqual(h.battle.runes,early.slice(0,4))
  assert.deepEqual(h.battle.etched,[early[0]])
  assert.deepEqual(h.battle.invoke,[])
  assert.notEqual(h.battle.selected,late.name)
  const copy=reload(h)
  assert.deepEqual(copy,h)
  for(const html of [runeForm(copy),sheet(copy,calculatePF(copy)),sheet(copy,calculatePF(copy),true)]){
    assert.match(html,/Отложено до восстановления уровня или черты/)
    assert.ok(html.includes(late.name))
  }
  data.set('runes',late.en)
  data.set('etched',late.en)
  assert.match(applyRunes(h,data),/17-го уровня/)
  editPF(copy,'level',20)
  assert.deepEqual(copy.battle.runes,original.runes)
  assert.deepEqual(copy.battle.etched,original.etched)
  assert.ok(!copy.battle.reserve&&!copy.battle.reserveEtched)
  editPF(h,'discipline.invoke','0')
  assert.ok(takeAction(h,'invoke'))
  const spent=reload(h)
  assert.deepEqual(spent.battle.etched,[])
  editPF(spent,'level',20)
  assert.deepEqual(spent.battle.etched,[late.name,early[0]])
  const forgot=reload(h)
  undoAction(forgot)
  const changes=new FormData()
  changes.set('runes',forgot.battle.runes.join('\n'))
  changes.set('etched',forgot.battle.etched.join('\n'))
  changes.set('clearReserve','on')
  assert.equal(applyRunes(forgot,changes),'')
  editPF(forgot,'level',20)
  assert.deepEqual(forgot.battle.runes,early.slice(0,4))
  assert.deepEqual(forgot.battle.etched,[early[0]])
})

test('removing the runesmith glossary suspends its two slots until the feat returns',()=>{
  const h=hero('runesmith')
  const glossary='db/whpgUz2YV7hWeIRY'
  editPF(h,'level',12)
  editPF(h,'picks.classFeat12',glossary)
  const names=runes.slice(0,10).map(r=>r.name)
  const data=new FormData()
  data.set('runes',names.join('\n'))
  data.set('etched',names.at(-1))
  assert.equal(applyRunes(h,data),'')
  normalizePF(h)
  editPF(h,'picks.classFeat12','')
  const copy=reload(h)
  assert.deepEqual(copy.battle.runes,names.slice(0,8))
  assert.deepEqual(copy.battle.etched,[])
  editPF(copy,'picks.classFeat12',glossary)
  assert.deepEqual(reload(copy).battle.runes,names)
  assert.deepEqual(reload(copy).battle.etched,[names.at(-1)])
})

test('magus keeps the physical class DC separate from Intelligence for magic and familiar',()=>{
  const h=hero('magus')
  for(const key of [0,1])for(const n of [1,8,9,16,17,20]){
    editPF(h,'key',key)
    editPF(h,'level',n)
    const d=calculatePF(h)
    assert.equal(d.classDC,10+n+2+d.mods[key])
    const spellDC=10+n+(n>=17?6:n>=9?4:2)+d.mods[3]
    assert.equal(d.magic.dc,spellDC)
    assert.equal(d.magic.attack,spellDC-10)
    assert.equal(d.dc,spellDC)
    for(const paper of [true,false]){
      const html=sheet(h,d,paper)
      assert.ok(html.includes('СЛ класса</span><b>'+d.classDC+'</b>'))
      assert.ok(html.includes('СЛ заклинаний · ИНТ</span><b>'+spellDC+'</b>'))
    }
  }
  const d=calculatePF(h)
  configurePartner(h,d,'familiar',{enabled:true,abilities:[]})
  const copy=reload(h)
  assert.equal(partnerInfo(copy,calculatePF(copy),'familiar').perception,copy.level+d.mods[3])
  const frightened=calculatePF(reload({...copy,fear:2}))
  assert.equal(frightened.magic.dc,d.magic.dc-2)
  assert.equal(frightened.classDC,d.classDC-2)
})

test('skill choices from classes and paths apply once, survive JSON and reject unrelated skills',()=>{
  for(const [job,path,choice] of [
    ['runesmith',null,'Религия'],['animist',null,'Оккультизм'],['champion',null,'Медицина'],
    ['fighter',null,'Акробатика'],['rogue','Mastermind','Природа'],['gunslinger','Way of the Pistolero','Обман'],
    ['investigator','Palatine Detective','Религия'],['investigator','Empiricism Methodology','Знание · Сады']
  ]){
    const h=hero(job,path)
    editPF(h,'baseSkill',choice)
    const copy=reload(h),d=calculatePF(copy)
    assert.equal(copy.baseSkill,choice,job)
    assert.ok(d.trainingInfo.locked.includes(choice),job)
    assert.equal(d.checks.filter(row=>row.key===choice&&row.rank>0).length,1,job)
    assert.ok(editor(copy,d,{step:2}).includes('data-key="baseSkill"'))
    assert.ok(!copy.trained.includes(choice))
    const invalid=reload({...copy,baseSkill:'Знание · <img>'})
    assert.notEqual(invalid.baseSkill,'Знание · <img>')
  }
  const h=hero('champion')
  editPF(h,'baseSkill','Медицина')
  const count=h.trained.length
  editPF(h,'baseSkill','Религия')
  assert.equal(h.trained.length,count+1)
  assert.equal(calculatePF(h).checks.find(t=>t.key==='Религия').rank,1)
})

test('ranger and draconic paths update training when the selection changes',()=>{
  const h=hero('ranger')
  assert.deepEqual(calculatePF(h).c.skills,['Выживание','Природа'])
  specialize(h,'Vindicator')
  assert.deepEqual(calculatePF(reload(h)).c.skills,['Выживание','Религия'])
  specialize(h,'Outwit')
  assert.deepEqual(calculatePF(h).c.skills,['Выживание','Природа'])
  for(const [job,path] of [['sorcerer','Bloodline: Draconic'],['summoner','Dragon Eidolon']]){
    const x=hero(job,path)
    for(const [i,skill] of ['Мистицизм','Религия','Оккультизм','Природа'].entries()){
      editPF(x,'tradition',traditions[i])
      assert.deepEqual(calculatePF(reload(x)).c.skills,['Запугивание',skill])
    }
  }
})

test('Avenger replaces ordinary rogue training and Surprise Attack, keeping excess skills from older saves',()=>{
  const h=hero('rogue','Avenger')
  editPF(h,'baseSkill','Выживание')
  const d=calculatePF(h)
  assert.deepEqual(d.c.skills,['Скрытность','Запугивание','Религия','Выживание'])
  assert.equal(d.c.trained,3)
  assert.ok(d.c.features.some(([,id])=>id==='hunt'))
  assert.ok(!d.c.features.some(([,id])=>id==='surprise'))
  const extra=['Знание · Порты','Знание · Мосты','Знание · Сады','Знание · Библиотеки']
  const copy=reload({...h,trained:[...h.trained,...extra],deferredSkills:[]})
  assert.deepEqual(copy.deferredSkills,extra)
  assert.deepEqual(reload(copy),copy)
  assert.ok(!calculatePF(copy).checks.some(row=>extra.includes(row.key)&&row.rank))
  for(const n of [1,13,19]){
    editPF(copy,'level',n)
    const {medium,light}=calculatePF(copy).protection
    assert.ok(light>0&&medium===light)
  }
  specialize(copy,'Thief')
  assert.equal(calculatePF(copy).c.trained,7)
  assert.ok(!copy.deferredSkills)
})

test('psychic specialization grants its extra damage from level 13 only',()=>{
  const h=hero('psychic')
  for(const level of [12,13,20,12]){
    editPF(h,'level',level)
    const d=calculatePF(reload(h))
    assert.equal(d.c.specialization,Number(level>=13))
    assert.equal(d.attackRank,2)
    assert.equal(d.dmg,d.mods[0]+(level>=13?2:0))
  }
})
