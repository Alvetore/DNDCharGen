import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {pfGuide} from '../pf2-book.js'
import {findEntries} from '../book.js'
import {abilities,classes,inventory,backgrounds,spells,peoples,versatileHeritages} from '../pf2-play.js'
import {animals,familiar} from '../pf2-companion-data.js'
import {giftForPatron} from '../pf2-bonds.js'
import {calculatePF,createPF,editPF,packPF,readPF,recoveryDC} from '../pf2.js'
import {advancePicker,editor,sheet} from '../pf2-views.js'
import {article,referenceFilters,referenceRows} from '../views.js'

const rows=readFileSync(new URL('../tools/pf2_player.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).map(line=>line.split('\t'))
const entry=id=>pfGuide.book.get('pf/'+id)
const idOf=(en,type)=>rows.find(([id,label])=>label===en&&(!type||entry(id).type===type))[0]
const search=(type,q)=>findEntries(type,q,{},new Set(),pfGuide)
const build=options=>{
  const h=createPF()
  for(const [k,v] of Object.entries(options))editPF(h,k,v)
  return h
}

test('ancestry restrictions preserve incompatible old choices for review and restore them when valid',()=>{
  const flight='db/3xik5W8vs6bPA9rA',sea='db/Xr4JQO9vPvTcyR1X'
  const h=build({ancestry:'gremlin',heritage:idOf('Mitflit Gremlin'),level:5})
  const old={...h,ancestryFeat:flight,picks:{ancestryFeat5:sea}}
  const restored=readPF(old)
  assert.deepEqual(old.pendingFeats,{})
  assert.notEqual(restored.ancestryFeat,flight)
  assert.deepEqual(restored.pendingFeats,{ancestryFeat1:flight,ancestryFeat5:sea})
  assert.match(editor(restored,calculatePF(restored),{step:0}),/Прежняя черта.*Полёт гремлина.*Нужна родословная/)
  const next=readPF(JSON.parse(JSON.stringify(restored)))
  editPF(next,'heritage',idOf('Haniver Gremlin'))
  assert.equal(next.ancestryFeat,flight)
  editPF(next,'picks.ancestryFeat5',sea)
  assert.equal(next.picks.ancestryFeat5,sea)
  editPF(restored,'ancestryFeat',restored.ancestryFeat)
  assert.equal(restored.pendingFeats.ancestryFeat1,undefined)
  assert.equal(restored.pendingFeats.ancestryFeat5,sea)
})

test('a heritage or a feat unlocks the same choice at the correct level, including on import',()=>{
  const horn=idOf('Fighting Horn'),skin=idOf('Tough Skin')
  const h=build({ancestry:'kashrishi',heritage:idOf('Xyloshi'),level:13,ancestryFeat:skin,
    'picks.ancestryFeat5':horn,'picks.ancestryFeat9':horn,'picks.ancestryFeat13':horn})
  const d=calculatePF(h)
  assert.equal(d.natural,skin)
  assert.deepEqual([d.a.category,d.a.bonus,d.a.cap,d.a.penalty,d.a.slow,d.a.str],['medium',4,1,2,5,3])
  assert.equal(h.picks.ancestryFeat5,horn)
  assert.equal(h.picks.ancestryFeat9,horn)
  assert.deepEqual(h.pendingFeats,{ancestryFeat13:horn})
  const restored=readPF({...h,heritage:idOf('Athamasi')})
  assert.equal(restored.pendingFeats.ancestryFeat5,horn)
  assert.equal(calculatePF(restored).natural,'')
  const blocked=advancePicker(restored,calculatePF(restored),'ancestryFeat5')
  assert.match(blocked,/Прокалывающий рог» или .*Зилоши/)
  assert.ok(!blocked.includes('data-value="ancestryFeat5.'+horn+'"'))
  editPF(restored,'ancestryFeat',idOf('Puncturing Horn'))
  editPF(restored,'picks.ancestryFeat5',horn)
  assert.equal(readPF(restored).picks.ancestryFeat5,horn)
})

test('size and versatile heritage constraints apply separately to a saved awakened animal',()=>{
  const h=build({ancestry:'awakened-animal',level:9,size:'Крошечный',heritage:idOf('Undine'),
    'picks.ancestryFeat5':'feat5310','picks.ancestryFeat9':'feat5308'})
  assert.deepEqual(h.picks,{ancestryFeat5:'feat5310',ancestryFeat9:'feat5308'})
  editPF(h,'size','Средний')
  assert.deepEqual(h.pendingFeats,{ancestryFeat5:'feat5310'})
  editPF(h,'heritage','h288')
  assert.deepEqual(readPF(h).pendingFeats,{ancestryFeat5:'feat5310',ancestryFeat9:'feat5308'})
})

test('higher-level notes appear at selection and on the sheet with the acquisition level',()=>{
  const sea=idOf('Sea Gremlin')
  const h=build({ancestry:'gremlin',heritage:idOf('Fuath Gremlin'),level:13})
  assert.ok(advancePicker(h,calculatePF(h),'ancestryFeat5').includes(entry(sea).brief))
  editPF(h,'picks.ancestryFeat5',sea)
  assert.equal(calculatePF(h).swim,15)
  assert.ok(sheet(h,calculatePF(h)).includes('5 ур. · Народ · '+entry(sea).brief))
  editPF(h,'picks.ancestryFeat9',sea)
  editPF(h,'picks.ancestryFeat13',sea)
  assert.equal(calculatePF(readPF(h)).swim,25)
  assert.deepEqual(h.pendingFeats,{ancestryFeat13:sea})
  editPF(h,'heritage',idOf('Haniver Gremlin'))
  assert.deepEqual(h.picks,{ancestryFeat5:sea})
  assert.equal(calculatePF(h).swim,25)
  editPF(h,'heritage',idOf('Mitflit Gremlin'))
  assert.deepEqual(h.picks,{})
  assert.ok(!calculatePF(readPF(h)).swim)
})

test('Gremlin Hide stacks with Toughness for HP and recovery, its weakness rounds down',()=>{
  const h=build({ancestry:'gremlin',level:9})
  const base=calculatePF(h).hp
  editPF(h,'picks.ancestryFeat9',idOf('Gremlin Hide'))
  assert.equal(calculatePF(h).hp,base+9)
  assert.equal(calculatePF(h).passive.weak['cold-iron'],4)
  assert.equal(recoveryDC({...h,dying:2}),11)
  editPF(h,'picks.generalFeat3','tough')
  assert.equal(calculatePF(readPF(h)).hp,base+18)
  assert.equal(recoveryDC({...h,dying:2}),8)
  editPF(h,'picks.ancestryFeat9','')
  assert.deepEqual(calculatePF(h).passive.weak,{})
  assert.equal(recoveryDC({...h,dying:2}),11)
})

test('repeated flight needs both earlier choices and stops at 35 feet',()=>{
  const flight=idOf('Fully Flighted')
  const h=build({ancestry:'strix',level:17,ancestryFeat:idOf('Fledgling Flight'),
    'picks.ancestryFeat5':idOf('Juvenile Flight'),'picks.ancestryFeat9':flight})
  assert.equal(calculatePF(h).fly,25)
  editPF(h,'picks.ancestryFeat13',flight)
  editPF(h,'picks.ancestryFeat17',flight)
  assert.equal(calculatePF(readPF(h)).fly,35)
  assert.deepEqual(h.pendingFeats,{ancestryFeat17:flight})
  editPF(h,'picks.ancestryFeat5','')
  assert.deepEqual(h.picks,{})
  assert.ok(!calculatePF(h).fly)
})

test('vision checks exclude the benefit being selected and repeat only without innate vision',()=>{
  const eyes=idOf('Pierce the Darkness'),h=build({ancestry:'goloma',ancestryFeat:eyes})
  assert.equal(h.pendingFeats.ancestryFeat1,eyes)
  editPF(h,'heritage',idOf('Farsight Goloma'))
  assert.equal(calculatePF(h).vision,'Ночное зрение')
  editPF(h,'level',5)
  editPF(h,'picks.ancestryFeat5',idOf('Ambush Awareness'))
  const d=calculatePF(h)
  assert.equal(d.checks.find(c=>c.key==='Инициатива · Внимание').bonus,d.perception+2)
  const aquatic=idOf('Aquatic Eyes')
  for(const ancestry of ['human','elf']){
    const hero=build({ancestry,heritage:idOf('Undine'),level:9,ancestryFeat:aquatic})
    assert.equal(calculatePF(hero).vision,ancestry==='human'?'Сумеречное зрение':'Ночное зрение')
    editPF(hero,'picks.ancestryFeat5',aquatic)
    assert.equal(hero.picks.ancestryFeat5,ancestry==='human'?aquatic:undefined)
    assert.equal(calculatePF(readPF(hero)).vision,'Ночное зрение')
    editPF(hero,'picks.ancestryFeat9',idOf('Strong Swimmer'))
    assert.equal(calculatePF(hero).swim,calculatePF(hero).speed)
  }
})

test('heritage choices survive loading, follow level and leave no stale effects',()=>{
  const h=build({ancestry:'fetchling',heritage:idOf('Deep Fetchling')})
  assert.equal(calculatePF(h).passive.resistances.cold,1)
  assert.match(editor(h,calculatePF(h),{step:0}),/heritageResist/)
  editPF(h,'heritageResist','void')
  editPF(h,'level',9)
  assert.deepEqual(calculatePF(readPF(h)).passive.resistances,{void:4})
  assert.equal(readPF({...h,heritageResist:'__proto__'}).heritageResist,'cold')
  editPF(h,'heritage',idOf('Wisp Fetchling'))
  assert.equal(h.heritageResist,'')
  assert.deepEqual(calculatePF(h).passive.resistances,{})
  const shisk=build({ancestry:'shisk',heritage:idOf('Lorekeeper Shisk'),heritageSkill:'Религия',level:4})
  assert.equal(calculatePF(shisk).advanced.ranks['Религия'],1)
  editPF(shisk,'level',5)
  const ranks=calculatePF(readPF(shisk)).advanced.ranks
  assert.equal(ranks['Религия'],2)
  assert.equal(ranks['Знание · Родословная 1'],2)
})

test('granted feats and training follow android heritage without stacking or forgetting craft',()=>{
  const h=build({ancestry:'android',profession:'wizard',heritage:idOf('Artisan Android'),craft:'Керамика'})
  const d=calculatePF(readPF(h))
  assert.ok(d.features.some(([name])=>name==='Специализация в ремесле · Керамика'))
  assert.ok(d.trainingInfo.locked.includes('Ремесло'))
  editPF(h,'heritage',idOf('Laborer Android'))
  assert.equal(h.craft,'')
  const worker=calculatePF(h)
  assert.equal(worker.bulkLimit,d.bulkLimit+2)
  assert.ok(worker.features.some(row=>row[2]==='talent5156'))
  editPF(h,'heritage',idOf('Warrior Android'))
  assert.equal(calculatePF(h).protection.martial,1)
  assert.equal(calculatePF(h).bulkLimit,d.bulkLimit)
})

test('polyglot android gets three languages per Multilingual feat, including later levels',()=>{
  const h=build({ancestry:'android',heritage:idOf('Polyglot Android'),level:5,'trained.0':'Общество'})
  const start=calculatePF(h).extraLanguages
  editPF(h,'picks.generalFeat3','talent5181')
  editPF(h,'picks.skillFeat4','talent5181')
  assert.equal(calculatePF(readPF(h)).extraLanguages,start+6)
})

test('all ancestry cards include offline summaries, including the 434 supplemental feats',()=>{
  const cards=[...pfGuide.book.values()].filter(e=>e.type===8&&e.group==='Народ')
  assert.equal(cards.length,1671)
  assert.equal(cards.filter(e=>e.indexCard).length,434)
  for(const card of cards){
    if(card.indexCard)assert.equal(card.playerNote,true,card.key)
    assert.match(card.brief,/[а-яё]{3,}/i,card.key)
  }
})

test('every class feat through level 20 and automatic feature has a Russian offline summary',()=>{
  const feats=[...pfGuide.book.values()].filter(e=>e.type===8&&e.group==='Класс')
  const gains=new Set(Object.values(classes).flatMap(c=>c.gains.map(([,id])=>id)))
  assert.equal(feats.length,2008)
  assert.equal(feats.filter(e=>e.level<=2).length,400)
  assert.deepEqual([4,6,8,10,12,14,16,18,20].map(n=>feats.filter(e=>e.level===n).length),
    [248,234,228,196,191,154,108,115,134])
  assert.equal(gains.size,386)
  for(const card of [...feats,...Array.from(gains,entry)]){
    if(card.indexCard)assert.equal(card.playerNote,true,card.key)
    assert.match(card.brief,/[а-яё]{3,}/i,card.key)
  }
})

test('each higher class feat has its own effect in at least one class picker',()=>{
  const missing=new Set([...pfGuide.book.values()].filter(e=>e.type===8&&e.group==='Класс'&&e.level>2))
  for(const profession of Object.keys(classes)){
    const h=build({profession,level:20})
    const html=advancePicker(h,calculatePF(h),'classFeat20')
    for(const row of html.split('data-advance="').slice(1)){
      const card=entry(row.slice(0,row.indexOf('"')))
      if(card.group!=='Класс'||card.level<4)continue
      assert.ok(row.includes(card.brief),profession+' '+card.en)
      missing.delete(card)
    }
  }
  assert.deepEqual([...missing].map(e=>e.en),[])
})

test('class feats show limits once, keep level restrictions and restore effects on the sheet',()=>{
  const h=build({profession:'fighter',level:20})
  const early=advancePicker(h,calculatePF(h),'classFeat4')
  const high=idOf('Weapon Supremacy')
  const row=early.split('data-advance="'+high+'"')[1].split('data-advance=')[0]
  assert.ok(row.includes('Доступно с 20 ур.')&&row.includes(entry(high).brief))
  assert.ok(!row.includes('data-action="pfAdvance"'))
  assert.ok(early.includes('◆◆◆ · 1 / минуту · '+entry(idOf('Haft Beatdown')).brief))
  assert.ok(early.includes('◆ · '+entry(idOf('Determination')).brief))
  const picks={classFeat4:idOf('Shielded Stride'),classFeat14:idOf('Whirlwind Strike'),classFeat20:high}
  for(const [slot,id] of Object.entries(picks))editPF(h,'picks.'+slot,id)
  const copy=readPF(JSON.parse(JSON.stringify(h))),d=calculatePF(copy)
  assert.deepEqual(copy.picks,picks)
  for(const play of [sheet(copy,d),sheet(copy,d,true)]){
    for(const id of Object.values(picks))assert.ok(play.includes(entry(id).brief),id)
    assert.ok(play.includes('14 ур. · Класс · ◆◆◆ · '+entry(picks.classFeat14).brief))
  }
  assert.equal(entry(idOf('Become Thought')).fields['Частота'],'1 / год')
  assert.equal(entry(idOf('Eternal Guide')).fields['Частота'],'1 / неделю')
  assert.match(entry(idOf('Bloodline Mutation')).fields['Модификаторы при выполнении условий'],/выбранная энергия 20/)
})

test('Irezoko Tattoo needs an expert skill and leaves focus source and membership for review',()=>{
  const id=idOf('Irezoko Tattoo')
  for(const [profession,skill] of [['wizard','Мистицизм'],['bard','Оккультизм']]){
    const h=build({profession,level:4})
    const row=()=>advancePicker(h,calculatePF(h),'classFeat4').split('data-advance="'+id+'"')[1].split('data-advance=')[0]
    assert.match(row(),/data-state="blocked".*Мистицизм или Оккультизм/s)
    editPF(h,'increases.3',skill)
    assert.match(row(),/data-state="review".*Коллегии тайн.*запас фокуса/s)
    editPF(h,'picks.classFeat4',id)
    assert.equal(readPF(h).picks.classFeat4,id)
  }
})

test('automatic features remain visible alongside default paths for all classes without duplicate entries',()=>{
  assert.equal(Object.keys(classes).length,29)
  for(const profession of Object.keys(classes)){
    const h=build({profession})
    for(const level of [1,2,20]){
      editPF(h,'level',level)
      const d=calculatePF(h),page=editor(h,d,{step:2}),play=sheet(h,d)
      assert.ok(!/undefined|NaN|\[object Object\]/.test(page+play+editor(h,d,{step:5})),profession)
      for(const [id,name] of d.c.chosen)
        assert.equal(d.features.filter(([n,,k])=>k===id||n===name).length,1,profession+' '+name)
      for(const [,id,name] of d.c.features){
        assert.equal(d.features.filter(([n,,k])=>k===id||n===name).length,1,profession+' '+name)
        const card=entry(id)
        if(card.playerNote)for(const html of [page,play])assert.ok(html.includes(card.brief),profession+' '+name)
      }
    }
  }
})

test('class feat choices, effects and action costs survive export and are shown in later choices',()=>{
  const first=idOf('Double Slice'),second=idOf('Dueling Parry'),shield=idOf('Reactive Shield')
  const h=build({profession:'fighter',level:4,classFeat:first,secondFeat:second})
  const copy=readPF(JSON.parse(JSON.stringify(h))),d=calculatePF(copy)
  assert.deepEqual([copy.classFeat,copy.secondFeat],[first,second])
  const page=editor(copy,d,{step:5})
  for(const html of [page,sheet(copy,d),sheet(copy,d,true)]){
    assert.ok(html.includes('◆◆ · '+entry(first).brief))
    assert.ok(html.includes(entry(second).brief))
  }
  assert.ok(page.includes('data-slot="classFeat"')&&page.includes('data-slot="secondFeat"'))
  assert.ok(advancePicker(copy,d,'classFeat4').includes(entry(shield).brief))
  editPF(copy,'picks.classFeat4',shield)
  const play=sheet(copy,calculatePF(copy))
  assert.ok(play.includes(entry(shield).brief)&&play.includes('4 ур. · Класс'))
  assert.ok(!play.includes('Условия и применение — в статье.'))
})

test('class search shows the reason for an unavailable feat without offering to select it',()=>{
  const h=build({profession:'bard',level:2}),d=calculatePF(h),martial=idOf('Martial Performance')
  const page=editor(h,d,{step:5})
  const reason=d.initial.blocked.find(([id])=>id===martial)[1]
  const result=page.split('data-feat="'+martial+'"')[1].split('</div>')[0]
  assert.ok(result.includes(reason)&&result.includes(entry(martial).brief))
  assert.ok(!result.includes('pfSecondClassFeat'))
  assert.ok(sheet(h,d).includes(entry(idOf('Bard Spellcasting')).brief))
})

test('lowering level removes later class notes from both the class step and the sheet',()=>{
  const h=build({profession:'barbarian',level:19})
  for(const level of [19,3,1]){
    editPF(h,'level',level)
    const d=calculatePF(h)
    for(const html of [editor(h,d,{step:2}),sheet(h,d)]){
      assert.equal(html.includes(entry(idOf('Furious Footfalls')).brief),level>=3)
      assert.equal(html.includes(entry(idOf('Devastator')).brief),level>=19)
    }
  }
})

test('archetype summaries cover the entire pack and preserve special sources outside ordinary dedications',()=>{
  const cards=[...pfGuide.book.values()].filter(e=>e.type===12)
  assert.equal(cards.length,2413)
  assert.equal(cards.filter(e=>e.group==='Посвящение').length,238)
  assert.equal(cards.filter(e=>e.group==='Навык').length,114)
  for(const card of cards){
    assert.equal(card.playerNote,true,card.key)
    assert.match(card.brief,/[а-яё]{3,}/i,card.key)
    assert.match(card.fields['Архетип'],/[а-яё]{3,}/i,card.key)
  }
  for(const [name,source] of [['Warshard Rune','Warshard Warrior Dedication'],['Soul Bleed','Splinter of Finality'],['Ursine Avenger Form','Ursine Avenger Hood']]){
    const card=entry(idOf(name,12))
    const parent=card.related.map(key=>pfGuide.book.get(key)).find(e=>e.en===source)
    assert.equal(card.fields['Архетип'],parent.name)
    if(parent.type===12)assert.notEqual(abilities[parent.key.slice(3)][2],'Посвящение')
    else assert.equal(parent.type,10)
  }
})

test('regular and free archetypes show the selected effects and action cost before and after reload',()=>{
  for(const free of [false,true]){
    const h=build({profession:'fighter',level:6,freeArchetype:Number(free)})
    const prefix=free?'archetypeFeat':'classFeat'
    for(const [level,name] of [[2,'Acrobat Dedication'],[4,'Contortionist'],[6,'Dodge Away']]){
      const id=idOf(name,12),slot=prefix+level
      const picker=advancePicker(h,calculatePF(h),slot)
      assert.ok(picker.includes('data-value="'+slot+'.'+id+'"'))
      assert.ok(picker.includes(entry(id).brief))
      assert.ok(!picker.includes('Посвящение акробата · Посвящение акробата'))
      editPF(h,'picks.'+slot,id)
      assert.equal(h.picks[slot],id)
    }
    const saved=readPF(JSON.parse(JSON.stringify(h)))
    assert.deepEqual(saved.picks,h.picks)
    const html=sheet(saved,calculatePF(saved))
    const label=free?'Свободный архетип':'Архетип'
    assert.ok(html.includes('4 ур. · '+label+' · '+entry(h.picks[prefix+4]).brief))
    assert.ok(html.includes('6 ур. · '+label+' · Реакция · '+entry(h.picks[prefix+6]).brief))
  }
})

test('all PF2e feats have Russian offline summaries, including general, skill and special rules',()=>{
  const cards=[...pfGuide.book.values()].filter(e=>e.type===8)
  const counts={}
  for(const card of cards){
    counts[card.group]=(counts[card.group]||0)+1
    assert.match(card.brief,/[а-яё]{3,}/i,card.key)
    if(card.indexCard)assert.equal(card.playerNote,true,card.key)
    if(['Особая','Мифическая'].includes(card.group))assert.equal(abilities[card.key.slice(3)],undefined)
  }
  assert.deepEqual(counts,{Народ:1671,Класс:2008,Навык:232,Общая:41,Особая:72,Мифическая:49})
  const early=cards.filter(e=>e.group==='Навык'&&e.level<=2&&e.indexCard)
  assert.equal(early.length,44)
  for(const card of early)assert.equal(early.filter(e=>e.name===card.name).length,1)
})

test('supplemental skill feats use training and the earlier slot, with no duplicate first-level grants',()=>{
  const h=build({profession:'rogue',level:4})
  const feat=entry(idOf('Godless Healing')),stitch=entry(idOf('Stitch Flesh'))
  const options=()=>calculatePF(h).learned.slots.secondSkill.options
  assert.ok(!options().includes(feat.name))
  editPF(h,'skillFeat','Боевая медицина')
  assert.ok(options().includes(feat.name))
  editPF(h,'secondSkill',feat.name)
  const copy=readPF(JSON.parse(JSON.stringify(h))),d=calculatePF(copy)
  assert.equal(copy.secondSkill,feat.name)
  const html=editor(copy,d,{step:5})
  assert.ok(html.includes(feat.fields['Требования']))
  assert.ok(html.includes(feat.brief))
  assert.ok(sheet(copy,d).includes(feat.brief))
  assert.equal(sheet(copy,d).split(entry('medicine').brief).length,2)
  assert.ok(!advancePicker(copy,d,'skillFeat4').includes('data-value="skillFeat4.'+feat.key.slice(3)+'"'))
  editPF(h,'skillFeat',stitch.name)
  assert.ok(!options().includes(stitch.name))
  assert.ok(!options().includes(feat.name))
  assert.notEqual(h.secondSkill,feat.name)
  assert.ok(sheet(h,calculatePF(h)).includes(stitch.brief))
})

test('skill prerequisites distinguish named Lore and skill ranks at the level the feat is taken',()=>{
  const name=entry(idOf('Tactical Acumen')).name
  const h=build({profession:'rogue',level:6,expert:'Медицина'})
  const options=()=>calculatePF(h).learned.slots.secondSkill.options
  assert.ok(!options().includes(name))
  assert.ok(options().includes('Цветотерапия'))
  editPF(h,'expert','Знание · Военное дело')
  assert.ok(options().includes(name))
  assert.ok(!options().includes('Цветотерапия'))
  editPF(h,'secondSkill',name)
  assert.equal(readPF(h).secondSkill,name)
  const c=build({profession:'fighter',level:6,secondSkill:'Дополнительное знание',secondFocus:'Знания травничества'})
  const aid=idOf('Pei Zing Adept'),prepare=idOf('Prepare Elemental Medicine')
  editPF(c,'picks.generalFeat3',prepare)
  editPF(c,'picks.skillFeat4',aid)
  assert.equal(readPF(c).picks.skillFeat4,aid)
  editPF(c,'secondFocus','Кулинария')
  assert.equal(c.picks.skillFeat4,undefined)
  assert.equal(c.pendingFeats.skillFeat4,aid)
})

test('general and skill slots show effect, source level, cost and optional rules without losing earlier choices',()=>{
  const h=build({level:6,secondSkill:'Сшивание плоти'})
  const grit=idOf('Steel Your Resolve')
  const sheetBefore=sheet(h,calculatePF(h))
  assert.ok(sheetBefore.includes(entry(idOf('Stitch Flesh')).brief))
  const picker=advancePicker(h,calculatePF(h),'generalFeat3')
  assert.ok(picker.includes('data-advance="'+grit+'" data-state="review"'))
  assert.ok(picker.includes('◆ · '+entry(grit).brief))
  assert.ok(picker.includes(entry('tough').brief))
  assert.ok(!picker.includes('Без отдельного действия · '))
  editPF(h,'picks.generalFeat3',grit)
  editPF(h,'picks.skillFeat4','medicine')
  const restored=readPF(JSON.parse(JSON.stringify(h)))
  const html=sheet(restored,calculatePF(restored))
  assert.ok(html.includes('3 ур. · Общая · Уточните условие в разделе «Черты» · ◆ · '+entry(grit).brief))
  assert.ok(html.includes('4 ур. · Навык · 1 действие · '+entry('medicine').brief))
  assert.equal(restored.secondSkill,'Сшивание плоти')
  const extra=idOf('Different Worlds')
  const human=build({heritage:'versatile',general:extra})
  assert.equal(readPF(human).general,extra)
  assert.ok(editor(human,calculatePF(human),{step:0}).includes(entry(extra).brief))
})

test('all abilities have offline notes and can be filtered by kind or searched by effect',()=>{
  assert.equal(pfGuide.byType[9].length,984)
  const counts={'Класс':866,'Народ':56,'Мифическое призвание':18,'Руны рунотворца':44}
  assert.deepEqual(pfGuide.filters[9].find(([k])=>k==='group')[2].toSorted(),Object.keys(counts).sort())
  for(const [group,total] of Object.entries(counts)){
    const cards=findEntries(9,'',{group},new Set(),pfGuide)
    assert.equal(cards.length,total)
    for(const card of cards){
      assert.equal(card.group,group)
      if(card.indexCard)assert.equal(card.playerNote,true,card.key)
      assert.match(card.brief,/[а-яё]{3,}/i,card.key)
    }
  }
  assert.equal(findEntries(9,'мифический ранг',{group:'Мифическое призвание'},new Set(),pfGuide).length,18)
  assert.ok(search(9,'Контроль дыхания').some(x=>x.en==='Aquatic Adaptation'))
  assert.equal(entry(idOf('Lesson of Vows')).name,'Урок клятв')
})

test('supplemental profiles keep the short note in the builder, on the sheet and once in print',()=>{
  for(const [field,set,type,step,total,added] of [['ancestry',peoples,4,0,54,18],['profession',classes,7,2,29,13]]){
    assert.equal(pfGuide.byType[type].length,total)
    assert.equal(pfGuide.byType[type].filter(x=>x.playerNote).length,added)
    for(const [id,profile] of Object.entries(set)){
      const card=entry(profile.ref)
      assert.match(card.brief,/[а-яё]/i)
      if(!card.indexCard)continue
      assert.ok(card.playerNote,card.en)
      const h=build({[field]:id}),d=calculatePF(h)
      for(const html of [editor(h,d,{step}),sheet(h,d),sheet(h,d,true)]){
        assert.equal(html.split(card.brief).length,2,card.en)
      }
      h.refs=[card.key]
      const restored=readPF(JSON.parse(JSON.stringify(h)))
      assert.deepEqual(restored,h,card.en)
      assert.equal(sheet(restored,calculatePF(restored),true).split(card.brief).length,2,card.en)
    }
  }
})

test('ancestry articles explain available heritages and classes keep advice before the level table',()=>{
  let total=0
  for(const r of Object.values(peoples)){
    const card=entry(r.ref)
    if(!card.indexCard)continue
    assert.equal(card.fields['Языки'],r.languages)
    assert.doesNotMatch(r.languages,/[a-z]/i)
    for(const id of [...r.innate,...Object.keys(r.heritages)]){
      assert.ok(card.related.includes('pf/'+id),id)
      assert.ok(card.full.includes(entry(id).brief),id)
    }
    total+=Object.keys(r.heritages).length
  }
  assert.equal(total,99)
  for(const c of Object.values(classes)){
    const card=entry(c.ref)
    if(!card.indexCard)continue
    assert.match(card.full,/^Как играть\n[^\n]+\nРазвитие класса\n/)
    assert.equal(card.full.match(/^\d+\t/gm).length,20)
  }
  assert.ok(search(4,'частица космической силы').some(x=>x.en==='Conrasu'))
  assert.ok(search(7,'силой мысли').some(x=>x.en==='Psychic'))
  assert.match(article(entry(peoples.goloma.ref).key),/Глаза на затылке/)
  assert.match(article(entry(classes.magus.ref).key),/Перезарядить его можно/)
})

test('innate abilities link both ways and appear once for the current ancestry, including on paper',()=>{
  const seen=new Set()
  for(const [ancestry,r] of Object.entries(peoples)){
    const h=build({ancestry}),d=calculatePF(h)
    const pages=[editor(h,d,{step:0}),sheet(h,d),sheet(h,d,true)]
    for(const id of r.innate){
      const card=entry(id)
      seen.add(id)
      assert.equal(card.group,'Народ')
      assert.equal(card.fields['Народ'],r.name)
      assert.ok(entry(r.ref).related.includes(card.key))
      assert.ok(card.related.includes(entry(r.ref).key))
      for(const html of pages)assert.equal(html.split(card.brief).length,2,card.key)
    }
  }
  assert.equal(seen.size,49)
  const h=build({ancestry:'dwarf'})
  editPF(h,'ancestry','azarketi')
  assert.equal(calculatePF(h).swim,30)
  assert.ok(!sheet(h,calculatePF(h)).includes(entry(idOf('Clan Dagger',9)).brief))
  const mist=Object.keys(peoples.azarketi.heritages).find(k=>peoples.azarketi.heritages[k].en==='Mistbreath Azarketi')
  editPF(h,'heritage',mist)
  assert.equal(calculatePF(readPF(h)).swim,15)
})

test('every selectable pack specialization shows its effect in the editor and on the restored sheet',()=>{
  for(const [profession,c] of Object.entries(classes)){
    for(const [tag,items] of c.paths)for(const [id] of items){
      const card=entry(id)
      if(!card.indexCard)continue
      const h=readPF(build({profession,['paths.'+tag]:id})),d=calculatePF(h)
      assert.equal(h.paths[tag],id,card.en)
      for(const html of [editor(h,d,{step:2}),sheet(h,d)])assert.equal(html.split(card.brief).length,2,card.en)
    }
  }
})

test('familiar notes, filters, activation costs and linked abilities use the same offline records',()=>{
  const cards=pfGuide.byType[14]
  assert.equal(cards.length,117)
  for(const card of cards){
    assert.equal(familiar[card.key.slice(3)],card.name)
    assert.ok(card.playerNote&&card.brief.length>30,card.en)
  }
  const groups=pfGuide.filters[14].find(([name])=>name==='group')[2]
  assert.equal(groups.length,9)
  for(const group of groups){
    const hits=findEntries(14,'',{group},new Set(),pfGuide)
    assert.ok(hits.length&&hits.every(card=>card.group===group))
  }
  const form=entry(idOf("Master's Form",14))
  for(const name of ['Speech','Manual Dexterity'])assert.ok(form.related.includes(entry(idOf(name,14)).key))
  assert.equal(form.fields.Применение,'◆')
  assert.equal(entry(idOf('Lifelink',14)).fields.Применение,'Реакция')
  assert.equal(entry(idOf('Recall Familiar',14)).fields.Частота,'1 / день')
  assert.ok(search(14,'временные ПЗ').some(e=>e.en==='Pot of Tea'))
  const gifts=cards.filter(e=>e.group==='Дар покровителя')
  assert.equal(gifts.length,16)
  for(const [id,,en] of classes.witch.paths.find(([tag])=>tag==='witch-patron')[1]){
    const gift=entry(giftForPatron(en)),patron=entry(id)
    assert.ok(gifts.includes(gift)&&gift.related.includes(patron.key)&&patron.related.includes(gift.key))
    assert.equal(gift.fields.Покровитель,patron.name)
    assert.match(gift.fields.Применение,/сглаза/)
    assert.ok(search(14,patron.name).includes(gift))
  }
})

test('all companion profiles, support benefits and maneuvers have searchable localized rules and correct owners',()=>{
  const cards=pfGuide.byType[17]
  assert.equal(cards.length,378)
  for(const card of cards){
    assert.ok(card.playerNote&&card.brief.length>30,card.en)
    if(['Поддержка','Манёвр'].includes(card.group)){
      assert.notEqual(card.fields.Применение,'Пассивное',card.en)
      assert.ok(card.fields.Спутник,card.en)
    }
  }
  for(const [id,[name,hp,,mods,,,,speeds]] of Object.entries(animals)){
    const card=entry(id)
    assert.equal(card.name,name)
    assert.equal(card.fields.ПЗ,hp,name)
    assert.deepEqual(['СИЛ','ЛОВ','ТЕЛ','ИНТ','МДР','ХАР'].map(k=>Number(card.fields[k])),mods,name)
    for(const [type,value] of Object.entries(speeds)){
      const label={climb:'Лазание',swim:'Плавание',fly:'Полёт',burrow:'Копание'}[type]
      assert.equal(card.fields[label],value+' фт.',name)
      assert.ok(card.detail.includes(label+' '+value),name)
    }
    const actions=card.related.map(k=>pfGuide.book.get(k)).filter(e=>e.type===17)
    assert.equal(actions.filter(e=>e.group==='Поддержка').length,card.en==='Gibtas'?0:1,name)
    assert.equal(actions.filter(e=>e.group==='Манёвр').length,1,name)
    for(const action of actions){
      assert.ok(action.related.includes(card.key),action.name)
      assert.ok(card.full.includes(action.brief),action.name)
    }
  }
  const profile=en=>entry(idOf(en,17))
  const supports=en=>profile(en).related.map(k=>pfGuide.book.get(k)).filter(e=>e.group==='Поддержка').map(e=>e.en)
  assert.deepEqual(supports('Yzobu'),['Yzobu Support Benefit'])
  assert.deepEqual(supports('Yzobu (Infernal Inheritance)'),['Yzobu Support Benefit (Infernal Inheritance)'])
  assert.ok(search(17,'Death Roll').includes(profile('Crocodile')))
  assert.ok(search(17,'Плавание 40').includes(profile('Shark')))
  assert.ok(search(17,'Медвежье объятие').includes(profile('Bear')))
  assert.equal(profile('Isgeri Boarhound').fields.Навык,'Скрытность')
  assert.equal(profile('Isgeri Boarhound').fields.ПЗ,4)
  assert.equal(profile('Blood Wolf').fields.ПЗ,6)
  assert.equal(profile('Ulgrem-Lurann').fields.Плавание,'25 фт.')
  assert.equal(profile('Wyvern').fields.Навык,'Скрытность')
  assert.equal(profile('Goblin Dog').fields.ЛОВ,'+2')
  assert.match(profile('Cave Pterosaur').fields['Базовые атаки'],/Клюв 1к6.*Коготь 1к4/)
})

const faith=pfGuide.byType[15]
const divine=en=>faith.find(e=>e.en===en)
test('all faiths and interventions have localized offline notes and source-specific fields',()=>{
  assert.equal(faith.length,730)
  assert.equal(new Set(faith.map(x=>x.brief)).size,730)
  for(const e of faith){
    assert.ok(e.playerNote&&e.brief.length>=50,e.en)
    assert.doesNotMatch([e.brief,...Object.values(e.fields)].join(' '),/[a-z]|@UUID|<|>|\[\[/i,e.en)
    if(e.pack==='deities')assert.match(e.brief,/анафема/i,e.en)
  }
  assert.equal(divine('Abadar').fields.Освящение,'Можно выбрать святое или нечестивое')
  assert.equal(divine('Asmodeus').fields.Освящение,'Обязательно нечестивое')
  assert.equal(divine('Sarenrae').fields.Освящение,'Можно выбрать святое')
  assert.equal(divine('Atheists and Free Agents').fields.Освящение,undefined)
  assert.equal(divine('Abadar').fields.Предпочтение,'Арбалет')
  assert.equal(divine('Irori').fields.Предпочтение,'Кулак')
  const pantheons=faith.filter(e=>e.group==='Пантеон')
  assert.equal(pantheons.length,39)
  assert.equal(pantheons.filter(e=>e.fields.Участники).length,38)
  for(const p of pantheons)for(const k of p.related){
    const member=pfGuide.book.get(k)
    if(member.pack==='deities'){
      assert.ok(member.related.includes(p.key),p.name)
      assert.ok(p.linkedFields.Участники.includes(member.key))
      assert.equal(article(p.key).split('data-value="'+k+'"').length,2)
    }
  }
  assert.ok(divine('The Godclaw').related.includes(divine('Abadar').key))
  assert.ok(divine('The Endless Road').related.includes(divine('Desna').key))
  assert.equal(divine('Insight of Ego Triumphant').fields.Участники,undefined)
})

test('boons and curses link to their patrons and seven effects link both ways to the right intervention',()=>{
  const owners=faith.filter(e=>e.interventions),effects=faith.filter(e=>e.group==='Эффект')
  assert.equal(owners.length,40)
  assert.equal(effects.length,7)
  for(const owner of owners){
    const children=owner.interventions.map(k=>pfGuide.book.get(k))
    assert.deepEqual(children.map(e=>e.group),['Дар','Проклятие','Дар','Проклятие','Дар','Проклятие'])
    const html=article(owner.key)
    for(const child of children){
      assert.equal(child.fields.Покровитель,owner.name)
      assert.ok(child.related.includes(owner.key))
      assert.deepEqual(child.domain,owner.domain)
      assert.deepEqual(child.font,owner.font)
      assert.equal(html.split('data-value="'+child.key+'"').length,2)
    }
  }
  for(const e of effects){
    const cause=e.related.map(k=>pfGuide.book.get(k)).find(c=>c.name===e.fields.Причина)
    assert.ok(cause?.related.includes(e.key),e.name)
    assert.deepEqual(e.linkedFields.Причина,[cause.key])
    assert.equal(e.degree,cause.degree)
    assert.equal(e.fields.Покровитель,cause.fields.Покровитель)
  }
  const filters={group:'Проклятие',font:'Исцеление',degree:'Небольшая',domain:'Знание'}
  assert.deepEqual(findEntries(15,'Irori',filters,new Set(),pfGuide),[divine('Irori - Minor Curse')])
  assert.ok(search(15,'законного суда').includes(divine('Abadar')))
  assert.ok(search(15,'критическим провалом обманщика').includes(divine('Abadar - Minor Boon')))
  assert.match(article(divine('Abadar').key),/Кратко о вере.*<strong>Анафема<\/strong>/)
})

const vehicles=pfGuide.byType[16]
const vehicle=name=>vehicles.find(e=>e.en===name)
test('all vehicle cards have offline notes, dimensions, controls and localized mechanics',()=>{
  assert.equal(vehicles.length,103)
  for(const e of vehicles){
    assert.ok(e.playerNote&&e.brief.length>60,e.en)
    assert.ok(e.fields.Экипаж&&e.fields.Скорость&&e.fields.Управление,e.en)
    assert.equal(e.fields.Среда,e.travel.join(', '))
    assert.match(e.fields['Д × Ш × В'],/^\d+ × \d+ × \d+ фт\.$/,e.en)
    assert.doesNotMatch([...Object.values(e.fields),e.full.split('Источник')[0]].join(' '),/[a-z]|КС \d|@UUID|<|>|\[\[/i,e.en)
    const links=e.related.map(key=>pfGuide.book.get(key).en)
    for(const action of ['Take Control','Drive','Stop'])assert.ok(links.includes(action),e.en)
  }
  assert.equal(vehicle('Battle Dirigible').fields['Д × Ш × В'],'100 × 50 × 50 фт.')
  assert.equal(vehicle('Firework Pogo').fields.Управление,'Ремесло (СЛ 21) или Знания пилотирования (СЛ 19)')
  assert.equal(vehicle('Shark Diver').fields.Управление,'Ремесло (СЛ 30) или Знания пилотирования (СЛ 28)')
  assert.match(vehicle('Titanic Stomper').fields.Управление,/Знания вождения \(СЛ 34\) или Ремесло \(СЛ не указана\)/)
  assert.equal(vehicle('Medical Wagon').fields.Управление,'В источнике не указано')
  assert.match(vehicle('Sky Chariot (Heavy)').fields.Управление,/СЛ 33–41/)
  assert.equal(vehicle('Sky Chariot (Heavy)').fields.Тяга,'6 Больших или 2 Огромных или 1 Исполинское существо')
  assert.equal(vehicle('Sled').fields.Тяга,'2 Средних или 4 Маленьких')
  assert.ok(vehicle('Airship').related.includes('pf/skill/Мистицизм'))
  assert.equal(vehicle('Sailing Ship').key,'pf/db/R2ga1eyeSQA9w6KF-vehicles')
  assert.notEqual(vehicle('Sled').name,vehicle('Sleigh').name)
  assert.match(vehicle('Clunkerjunker').full,/Чистая проверка СЛ 11/)
})

test('vehicle filters combine alternate travel modes with standard passenger capacity excluding crew',()=>{
  const list=(travel,seats,q='')=>findEntries(16,q,{travel,seats},new Set(),pfGuide)
  const ice=vehicle('Ice Breaker'),sub=vehicle('Flying Submersible')
  assert.deepEqual(list('Лёд','100'),[ice])
  assert.deepEqual(list('Под водой','20'),[sub])
  assert.ok(list('Воздух','20').includes(sub))
  assert.ok(list('Вода','20').includes(sub))
  assert.ok(list('Суша','1','катамаран').includes(vehicle('Adaptable Paddleboat')))
  assert.ok(list('Под землёй','2','бур').includes(vehicle('Clockwork Borer')))
  assert.ok(!list('Воздух','1').includes(vehicle('Glider')))
  assert.ok(list('Воздух','unknown').includes(vehicle('Glider')))
  assert.deepEqual(list('Воздух','0'),[vehicle('Combat Kite')])
  assert.ok(!list('Вода','10').includes(vehicle('Galley')))
  assert.ok(!list('Суша','4').includes(vehicle('Mobile Inn')))
  assert.ok(list('Воздух','10').includes(vehicle('Bunta')))
  assert.ok(search(16,'тяжёлых льдах').includes(ice))
  assert.ok(search(16,'Ice Breaker').includes(ice))
  const row=referenceRows([ice],new Set())
  for(const text of ['270000 зм','Пасс. 100','Плавание 40 фт.'])assert.ok(row.includes(text))
  assert.ok(article(sub.key).includes('Плавание или полёт 30 фт.'))
})

test('all 800 actions have offline guidance, a source and a cost separate from their category',()=>{
  const actions=pfGuide.byType[1]
  assert.equal(actions.length,800)
  assert.equal(actions.filter(e=>e.playerNote).length,726)
  assert.equal(actions.filter(e=>e.shortText).length,47)
  for(const e of actions){
    assert.ok(!e.indexCard||e.playerNote||e.shortText,e.en)
    assert.ok(e.publication&&['ORC','OGL'].includes(e.license),e.en)
    assert.match(e.brief,/[а-яё]{3,}/i,e.en)
    assert.ok(e.fields.Применение&&!e.group.includes('◆'),e.en)
    assert.doesNotMatch(Object.values(e.fields).join(' '),/[a-z{}]|@UUID|\[\[/i,e.en)
    if(e.playerNote){
      assert.ok(referenceRows([e],new Set()).includes(e.brief),e.en)
      assert.ok(article(e.key).replace(/<[^>]+>/g,'').includes(e.brief),e.en)
    }
  }
})

test('action filters combine variable costs, classes, training and text without duplicating cards',()=>{
  const find=(actionCost,filter={},q='')=>findEntries(1,q,{actionCost,...filter},new Set(),pfGuide)
  const costs=pfGuide.filters[1].find(([k])=>k==='actionCost')[2].map(x=>Array.isArray(x)?x[0]:x)
  assert.equal(new Set(costs.flatMap(cost=>find(cost))).size,800)
  for(const [name,expected] of [
    ['Act Together',['◆','◆◆','◆◆◆']],['Drive',['◆','◆◆','◆◆◆']],
    ['Trace Rune',['◆','◆◆']],['Elemental Blast',['◆','◆◆']],
    ['Devise a Stratagem',['◆','Свободное']],['Shift Immanence',['◆','Свободное']],
    ['Aid',['Реакция']],['Long-Term Rest',['Другое время']],['Scout',['Другое время']]
  ]){
    assert.deepEqual(costs.flatMap(c=>find(c).filter(e=>e.en===name).map(()=>c)),expected,name)
  }
  assert.ok(find('◆',{group:'Основные'}).some(e=>e.key==='pf/attack'))
  assert.ok(find('◆◆',{skillNames:'Воровство',training:'Требуется обучение'}).some(e=>e.en==='Pick a Lock'))
  assert.ok(find('◆◆',{job:'Кинетик'},'модификатор Силы').some(e=>e.en==='Elemental Blast'))
  assert.ok(find('Реакция',{},'урон от падения').some(e=>e.en==='Arrest a Fall'))
  const echo=entry(idOf('Mythic Echo',1))
  assert.match(referenceRows([echo],new Set()),/1 \/ игровую встречу/)
  assert.equal(entry(idOf('Anadi Venom',1)).fields.Частота,'По уровню в день')
  assert.equal(entry(idOf('Pursue a Lead',1)).fields.Применение,'1 мин.')
})

test('all PF2e spell cards show the Russian effect in the list and offline article',()=>{
  const cards=pfGuide.byType[11]
  assert.equal(cards.length,1862)
  assert.equal(cards.filter(e=>e.playerNote).length,1745)
  for(const e of cards){
    assert.ok(!e.indexCard||e.playerNote,e.en)
    assert.match(e.brief,/[а-яё]{3,}/i,e.en)
    assert.ok(referenceRows([e],new Set()).includes(e.brief),e.en)
    assert.ok(article(e.key).replace(/<[^>]+>/g,'').includes(e.brief),e.en)
  }
  assert.match(entry(idOf('Raise Dead',11)).fields.Стоимость,/200 зм × уровень цели/)
  assert.equal(entry(idOf('Geyser',11)).fields.Область,'Цилиндр радиусом 10 фт.')
})

test('spell filters include all casting options and compose with effect and rank searches',()=>{
  const find=(actionCost,q='',filter={})=>findEntries(11,q,{actionCost,...filter},new Set(),pfGuide)
  const costs=pfGuide.filters[11].find(([k])=>k==='actionCost')[2].map(x=>Array.isArray(x)?x[0]:x)
  const byCost=costs.map(c=>find(c))
  assert.equal(new Set(byCost.flat()).size,1862)
  assert.equal(find('2 раунда').length,7)
  for(const [name,expected] of [
    ['Heal',['◆','◆◆','◆◆◆']],['Heal Animal',['◆','◆◆']],['Boneshaker',['◆◆','◆◆◆']],
    ['Channel Arrogance',['◆','◆◆◆']],['Horizon Thunder Sphere',['◆◆','◆◆◆','2 раунда']],
    ['Tempt Fate',['Реакция']],['Cackle',['Свободное']],['Raise Dead',['Другое время']]
  ])assert.deepEqual(costs.filter((_,i)=>byCost[i].some(e=>e.en===name)),expected,name)
  assert.ok(find('Реакция','обычный провал',{rank:'4'}).some(e=>e.en==='Tempt Fate'))
  assert.ok(find('◆◆','недышащие').some(e=>e.en==='Fungal Exhalation'))
  assert.ok(find('2 раунда','Horizon Thunder Sphere').some(e=>e.name==='Диапазонная грозовая сфера'))
})

test('all spell equipment has a player note, backpack entry and resolvable local links',()=>{
  const counts={Посохи:198,Жезлы:200,Свитки:10,Гримуары:62,Катализаторы:87}
  let ranked=0,cantrips=0,references=0
  for(const [group,count] of Object.entries(counts)){
    const items=pfGuide.byType[10].filter(e=>e.group===group)
    assert.equal(items.length,count)
    for(const e of items){
      assert.ok(e.playerNote&&e.fields.Применение,e.en)
      const html=article(e.key,false,false,undefined,false)
      assert.match(html,/data-action="pfPack"/)
      assert.doesNotMatch(html,/Упоминаются в правиле/)
      if(['Посохи','Жезлы','Свитки'].includes(group))assert.ok(Array.isArray(e.itemRanks)&&e.itemRanks.length,e.en)
      const links=[]
      for(const [rank,keys] of e.itemSpells||[]){
        if(rank!==null)assert.ok(Number.isInteger(rank)&&rank>=0&&rank<=10,e.en)
        if(!keys.length)assert.match(e.en,/^(?:Magic Wand |Cyrusian Wand |Wand of (?:Continuation|Hybrid Form|Legerdemain|Mercy|Reaching|Widening) |Scroll of |Wand of Choking Mist \(4th-Rank\)$)/)
        for(const k of keys){
          const spell=pfGuide.book.get(k)
          assert.ok(e.related.includes(k)&&[11,13].includes(spell.type),e.en+' '+k)
          if(rank===null)references++
          else if(rank===0){assert.equal(spell.rank,0);cantrips++}
          else {assert.ok(spell.rank>0&&rank>=spell.rank&&spell.type===11,e.en+' '+spell.en);ranked++}
          links.push([k,rank||null])
        }
      }
      const rendered=[...html.matchAll(/data-action="read" data-value="([^"]+)" (?:data-magic-rank="(\d+)")?/g)]
        .filter(([,k])=>links.some(([key])=>key===k)).map(([,k,n])=>[k,Number(n)||null])
      assert.deepEqual(rendered,links,e.en)
    }
  }
  assert.deepEqual([ranked,cantrips,references],[1949,209,127])
})

test('item spell search matches the requested rank independently of item level',()=>{
  const item=en=>entry(idOf(en,10))
  const staff=item('Staff of Fire (Major)')
  const find=(q,rank,filter={})=>findEntries(10,q,{itemRanks:rank,...filter},new Set(),pfGuide)
  assert.deepEqual(staff.itemRanks,['0','1','2','3','4','5'])
  for(const q of ['Огненный шар','fireball']){
    assert.ok(find(q,'5',{level:'12',group:'Посохи'}).includes(staff))
    assert.ok(!find(q,'2').includes(staff))
    assert.ok(find(q,'3').includes(item("Bounty's Light")))
    assert.ok(find(q,'5').includes(item('Wand of Smoldering Fireballs (5th-Rank Spell)')))
    assert.ok(search(10,q).includes(item('Firestarter Pellets')))
    assert.ok(find(q,'none').includes(item('Firestarter Pellets')))
    assert.ok(!find(q,'3').includes(item('Firestarter Pellets')))
  }
  assert.ok(find('Ignition','0').includes(staff))
  assert.deepEqual(find('','10',{group:'Свитки'}),[item('Scroll of 10th-rank Spell')])
  assert.deepEqual(item("Bounty's Light").itemSpells,item('Staff of Fire (Greater)').itemSpells)
  assert.deepEqual(item('Wand of Tormented Slumber').itemRanks,['4'])
  assert.deepEqual(item('Magic Wand (9th-Rank Spell)').itemSpells,[[9,[]]])
  assert.equal(item('Toothwort Extract').itemSpells,undefined)
  assert.equal(item('Shadow Ash').itemSpells[0][1].length,2)
  assert.match(item('Seventh Prism (Pentagonal)').fields.Параметры,/Чистая проверка СЛ 7/)
  for(const en of ['Staff of Phantasms (Greater)','Staff of Phantasms (Major)','Staff of the Ruling Beast','Wand of Choking Mist (4th-Rank)']){
    const e=item(en)
    assert.match(e.brief,/ведущ/)
    assert.equal(e.itemSpells.at(-1)[0],null)
    assert.match(article(e.key),/Уточнить/)
  }
})

test('potions, elixirs and oils have readable offline notes and preserve the source activation',()=>{
  const item=en=>entry(idOf(en,10))
  const all=[]
  for(const [group,count] of Object.entries({Зелья:183,Эликсиры:149,Масла:66})){
    const items=pfGuide.byType[10].filter(e=>e.group===group)
    assert.equal(items.length,count)
    for(const e of items){
      assert.ok(e.playerNote&&e.fields.Применение&&inventory[e.key.slice(3)],e.en)
      assert.doesNotMatch(e.brief,/[{}|]|@UUID|ЭНЕРГИЯ/)
      assert.doesNotMatch(e.full,/Упоминаются в правиле/)
      const html=article(e.key,false,false,undefined,false)
      assert.match(html,/data-action="pfPack"/)
      assert.ok(html.includes(e.fields.Применение),e.en)
      assert.ok(referenceRows([e],new Set()).includes(e.brief),e.en)
      all.push(e)
    }
  }
  assert.equal(all.filter(e=>e.fields.Применение.includes('церемонию')).length,7)
  assert.equal(item('Oil of Mending').fields.Применение,'1 минута')
  assert.equal(item('Beetle Gel (Greater)').fields.Применение,'3 действия')
  assert.equal(item('Skinstitch Salve').fields.Применение,'1 действие или свободное действие')
  assert.equal(item('Grasping Tree').fields.Применение,'Силок · при входе в клетку')
  assert.match(item('Moon Blossom Tea').brief,/до 4 часов/)
  assert.match(item('Energy Breath Potion (Sonic, Lesser)').brief,/4к6 звуком, базовая Стойкость СЛ 23/)
  assert.match(item('Energy Breath Potion (Acid, Greater)').brief,/линией 30 футов.*10к6 кислотой, базовый Рефлекс СЛ 37/)
  assert.match(item('Numbing Tonic (True)').brief,/25 временных ПЗ/)
  assert.match(item('Soothing Tonic (Greater)').brief,/быстрое исцеление 5/)
  for(const [name,target] of [['Oil of Potency (Greater)','Striking (Greater)'],['Holy Steam Ball Refill','Holy Steam Ball'],["Lover's Ink",'Writing Set']]){
    assert.ok(item(name).related.some(k=>pfGuide.book.get(k).en===target),name)
  }
})

test('consumable spell previews distinguish exact ranks, comparisons and rituals',()=>{
  const items=pfGuide.byType[10].filter(e=>['Зелья','Эликсиры','Масла'].includes(e.group)&&e.itemSpells)
  assert.equal(items.length,34)
  let ranked=0
  for(const e of items){
    const html=article(e.key)
    for(const [rank,keys] of e.itemSpells)for(const k of keys){
      const target=pfGuide.book.get(k)
      assert.ok(e.related.includes(k)&&[11,13].includes(target.type))
      assert.equal(html.split('data-value="'+k+'"').length,2,e.en)
      if(rank===null){
        assert.doesNotMatch(html,/data-magic-rank=/)
        assert.equal(e.itemRanks,'none')
      }else{
        ranked++
        assert.ok(target.type===11&&rank>=target.rank&&rank<=10)
        assert.ok(html.includes('data-value="'+k+'" data-magic-rank="'+rank+'"'),e.en)
      }
    }
  }
  assert.equal(ranked,16)
  const find=(text,rank)=>findEntries(10,text,{group:'Зелья',itemRanks:rank},new Set(),pfGuide).map(e=>e.en)
  assert.deepEqual(find('Clear Mind','8'),['Psyche Salts (Greater)'])
  assert.deepEqual(find('Невидимость','4'),['Potion of Undetectability'])
  assert.deepEqual(find('Invisibility','2'),['Invisibility Potion'])
  assert.deepEqual(find('Animal Form','4'),['Bloodhammer Reserve Black Label'])
  assert.deepEqual(find('Shrink','4'),['Shrinking Potion (Greater)'])
  assert.ok(find('Mind Swap','none').includes('Mind-Swap Potion'))
})

test('one dose is shown in the backpack without applying healing, multiplying it or treating checks as healing',()=>{
  const doses=pfGuide.byType[10].filter(e=>e.fields.Лечение)
  assert.equal(doses.length,30)
  assert.equal(doses.filter(e=>e.group==='Боеприпасы').length,6)
  const family=name=>doses.filter(e=>e.en.startsWith(name+' (')).map(e=>e.fields.Лечение.split(' ')[0])
  const amounts=['1к8','2к8+5','3к8+10','6к8+20','8к8+30']
  assert.deepEqual(family('Healing Potion'),amounts)
  assert.deepEqual(family('Oil of Unlife'),amounts)
  assert.deepEqual(family('Elixir of Life'),['1к6','3к6+6','5к6+12','7к6+18','8к6+21','10к6+27'])
  const checks=pfGuide.byType[10].filter(e=>e.en.startsWith('Potion of Annulment ('))
  assert.deepEqual(checks.map(e=>e.fields.Противодействие),['1к20+17','1к20+24','1к20+30'])
  for(const e of checks)assert.ok(!e.fields.Лечение&&!e.fields.Кости)
  const h=createPF()
  for(const name of ['Healing Potion (Lesser)','Elixir of Life (Greater)','Oil of Unlife (Minor)','Numbing Tonic (True)','Potion of Annulment (Lesser)']){
    const id=idOf(name,10)
    assert.ok(packPF(h,id,1)&&packPF(h,id,1))
  }
  const original=structuredClone(h)
  const restored=readPF(JSON.parse(JSON.stringify(h))),d=calculatePF(restored)
  for(const html of [editor(restored,d,{step:6}),sheet(restored,d),sheet(restored,d,true)]){
    assert.equal(html.match(/За дозу · /g)?.length,3)
    assert.match(html,/За дозу · 2к8\+5 ПЗ · жизненность/)
    assert.match(html,/За дозу · 7к6\+18 ПЗ · живым/)
    assert.match(html,/За дозу · 1к8 ПЗ · пустота/)
  }
  assert.deepEqual(restored,original)
})

test('all mutagens separate the drawback from the benefits in offline cards',()=>{
  const items=pfGuide.byType[10].filter(e=>e.group==='Мутагены')
  assert.equal(items.length,72)
  for(const e of items){
    assert.ok(e.playerNote&&e.fields.Недостаток,e.en)
    assert.equal(e.fields.Применение,'1 действие')
    assert.ok(!e.fields.Лечение,e.en)
    const html=article(e.key)
    assert.equal(html.split('Недостаток').length,2,e.en)
    assert.match(html,/class="brief pfDrawback"/)
    assert.ok(html.indexOf('pfDrawback')<html.indexOf('<dl>'))
  }
  const item=en=>entry(idOf(en,10))
  assert.match(item('Quicksilver Mutagen (Greater)').fields.Недостаток,/удвоенному уровню/)
  assert.match(item('Juggernaut Mutagen (Major)').brief,/45 временных ПЗ/)
  assert.match(item('Martial Mayhem Mutagen (Major)').fields['Ближний бой'],/неуклюжесть 1/)
  assert.match(item('Metabolism Booster (Greater)').fields['Ответный урон'],/3к6/)
  assert.ok(item('Deadweight Mutagen (Lesser)').related.includes('pf/encumbered'))
})

test('talisman and fulu filters match every eligible mount and link to the correct attachment rule',()=>{
  const filter=(mount,group)=>findEntries(10,'',{mount,group},new Set(),pfGuide)
  const choices=pfGuide.filters[10].find(([key])=>key==='mount')[2].filter(v=>v!=='Без отметки')
  assert.equal(filter('Без отметки').length,5685)
  assert.deepEqual(choices,['Броня','Головной убор','Земля','Инновация','Объект','Одежда','Оружие','Посох','Строение','Существо','Щит'])
  const found=new Set(choices.flatMap(m=>filter(m)))
  assert.equal(found.size,321)
  for(const [group,count] of [['Талисманы',156],['Фулу',46]]){
    const items=pfGuide.byType[10].filter(e=>e.group===group)
    assert.equal(items.length,count)
    for(const e of items){
      const {Крепление,Удержание,Применение,Признаки}=e.fields
      assert.ok(e.playerNote&&Применение&&!!Крепление!==!!Удержание,e.en)
      assert.equal(found.has(e),!!Крепление)
      const html=article(e.key,false,false,undefined,false)
      assert.match(html,/data-action="pfPack"/)
      assert.ok(referenceRows([e],new Set()).includes((Крепление||Удержание)+' · '+Применение),e.en)
      if(!Крепление)continue
      const rule=Признаки.includes('Талисман')?'Affix a Talisman':'Affix a Fulu'
      assert.ok(e.related.some(k=>pfGuide.book.get(k).en===rule),e.en)
    }
  }
  for(const mount of ['Щит','Броня','Оружие'])assert.ok(filter(mount,'Талисманы').some(e=>e.en==='Fortifying Pebble'))
  assert.deepEqual(filter('Щит','Фулу').map(e=>e.en),['Rebound Fulu'])
  assert.ok(filter('Существо','Фулу').some(e=>e.en==='Discord Fulu'))
  assert.ok(filter('Оружие','Фулу').some(e=>e.en==='Ghostbane Fulu'))
  assert.ok(!filter('Оружие','Фулу').some(e=>e.en.startsWith('Demolition Fulu')))
  assert.equal(filter('Посох','Талисманы').length,3)
})

test('equipment references open exact spell ranks without treating a counteract rank as a spell rank',()=>{
  const item=en=>entry(idOf(en,10))
  const dragon=['Dragonclaw Scutcheon','Dragonscale Cameo','Dragontooth Trophy'].map(item)
  for(const e of dragon){
    for(const other of dragon)if(e!==other)assert.ok(e.related.includes(other.key))
    assert.match(e.full,/Комплект дракона/)
    assert.deepEqual(e.itemRanks,['8'])
  }
  const find=(text,rank,mount)=>findEntries(10,text,{mount,itemRanks:rank},new Set(),pfGuide).map(e=>e.en)
  assert.deepEqual(find('Dragon Breath','8','Щит'),['Dragonclaw Scutcheon'])
  assert.deepEqual(find('Spell Riposte','7','Щит'),[])
  assert.deepEqual(find('Spell Riposte','none','Щит'),['Reflecting Shard','Reflecting Shard (Greater)'])
  assert.match(item('Reflecting Shard').brief,/не выше 5-го ранга.*противодействия 7/)
  assert.ok(item('Snapleaf').related.some(k=>pfGuide.book.get(k).en==='Gentle Landing'))
  assert.equal(item("Voyager's Pack").itemSpells[0][1].length,2)
  assert.ok(item('Horn of Plenty').related.some(k=>pfGuide.book.get(k).type===9))
  assert.ok(item('Ghost Courier Fulu').related.includes(item('Ghost Delivery Fulu').key))
  let ranked=0,refs=0
  for(const e of pfGuide.byType[10].filter(e=>['Талисманы','Фулу','Контейнеры'].includes(e.group))){
    const html=article(e.key)
    for(const [rank,keys] of e.itemSpells||[])for(const key of keys){
      const target=pfGuide.book.get(key)
      assert.ok([11,13].includes(target.type)&&e.related.includes(key))
      assert.equal(html.split('data-value="'+key+'"').length,2)
      if(rank===null)refs++
      else{
        ranked++
        assert.ok(target.type===11&&rank>=target.rank&&rank<=10,e.en)
      }
    }
  }
  assert.deepEqual([ranked,refs],[14,15])
})

test('container capacity is descriptive, separate from carried Bulk and never multiplied by stack size',()=>{
  const item=en=>entry(idOf(en,10))
  for(const [group,count] of [['Контейнеры',45],['Руны',214],['Наборы',1]]){
    const items=pfGuide.byType[10].filter(e=>e.group===group)
    assert.equal(items.length,count)
    for(const e of items)assert.ok(e.playerNote&&article(e.key,false,false,undefined,false).includes('data-action="pfPack"'),e.en)
  }
  assert.deepEqual(['I','II','III','IV'].map(v=>item('Box of Unspoiling (Type '+v+')').fields.Вместимость),[25,50,100,150])
  assert.equal(item("Smuggler's Sack (Type V)").fields.Вместимость,'5 + 50')
  assert.equal(item('Chair Storage').fields.Вместимость,undefined)
  assert.equal(item("Cartographer's Kit").related.length,5)
  assert.match(item('Reinforcing Rune (Supreme)').brief,/на 7 .*на 108 .*на 54/)
  const h=createPF(),d0=calculatePF(h)
  const box=idOf('Box of Unspoiling (Type IV)',10)
  for(let i=0;i<2;i++)assert.ok(packPF(h,box,1))
  const restored=readPF(JSON.parse(JSON.stringify(h))),d=calculatePF(restored)
  assert.equal(d.bulk,d0.bulk+2)
  for(const html of [editor(restored,d,{step:6}),sheet(restored,d),sheet(restored,d,true)]){
    assert.match(html,/Вместимость · 150/)
    assert.doesNotMatch(html,/Вместимость · 300/)
  }
  assert.deepEqual(restored,h)
})

test('Броня, щиты и татуировки имеют памятки, характеристики и рабочие ссылки',()=>{
  const item=en=>entry(idOf(en,10))
  for(const [group,count] of [['Броня',216],['Щиты',123],['Татуировки',98]]){
    const items=pfGuide.byType[10].filter(e=>e.group===group)
    assert.equal(items.length,count)
    for(const e of items){
      assert.ok(e.playerNote&&e.brief&&inventory[e.key.slice(3)],e.en)
      const f=e.fields
      const html=referenceRows([e],new Set())
      if(group==='Щиты'){
        assert.ok(f.ПЗ>0&&f.Твёрдость>=0,e.en)
        assert.equal(f['Порог поломки'],Math.floor(f.ПЗ/2),e.en)
        for(const id of ['pf/raise','pf/block','pf/broken'])assert.ok(e.related.includes(id))
        assert.ok(html.includes('Твёрдость '+f.Твёрдость+' · '+f.ПЗ+' ПЗ'),e.en)
      }
      if(group==='Броня'){
        assert.ok(e.related.includes('pf/ac')&&f.Категория,e.en)
        assert.ok(html.includes('КБ '+f['Бонус КБ']+' · Предел ЛОВ +'+f['Предел ЛОВ']),e.en)
      }
      for(const [rank,keys] of e.itemSpells||[])for(const key of keys){
        const spell=pfGuide.book.get(key)
        assert.ok(e.related.includes(key)&&spell.type===11,e.en)
        assert.ok(rank===null||rank>=spell.rank&&rank<=10,e.en)
      }
    }
  }
  assert.equal(item('Sun Sight').fields.Применение,'1–3 действия')
  assert.equal(item('Fungal Armor').fields.Применение,'Реакция или 1 действие')
  assert.equal(item('Swarmsuit').fields['Штраф проверок'],-1)
  assert.equal(item('Light Barding').fields.Категория,'Лёгкая для компаньона')
  assert.deepEqual(item('Faith Tattoo (Greater)').itemSpells.map(([r,ks])=>[r,ks.length]),[[3,2]])
  assert.ok(item('Faith Tattoo (Greater)').related.some(k=>pfGuide.book.get(k).type===13))
  assert.deepEqual(item('Tales in Timber (Greater)').itemRanks,['3','4'])
  assert.deepEqual(item('Tales in Timber (Greater)').itemSpells.map(([r,ks])=>[r,ks.length]),[[3,1],[4,1],[null,1]])
  assert.deepEqual(item('Tradecraft Tattoo').itemRanks,['4','5'])
  assert.ok(article(item('Life-Saver Mail (Greater)').key).includes('data-magic-rank="9"'))
})

test('Упрочнение щитов учитывает пределы руны и исключения из описаний',()=>{
  for(const [name,hardness,hp] of [
    ['Dragon Shield',8,84],['Tiger Shield',6,56],['Spellshock Shield',10,92],
    ["Martyr's Shield (Hellbreakers)",8,64],
    ['Worldscale Shield',9,60],['Forge Warden',8,72],['Imposing Shield',6,36],
    ["Silkspinner's Shield",10,60],['Energized Shield (Moderate)',8,84],
    ['Energized Shield (Greater)',10,100],['Energized Shield (Major)',10,104]
  ]){
    const f=entry(idOf(name,10)).fields
    assert.deepEqual([f.Твёрдость,f.ПЗ,f['Порог поломки']],[hardness,hp,hp/2],name)
  }
  assert.equal(pfGuide.byType[10].filter(e=>e.group==='Щиты'&&e.fields.Уточнить).length,7)
  const dragon=entry(idOf('Dragon Shield',10))
  assert.ok(dragon.related.includes('pf/'+idOf('Reinforcing Rune (Moderate)',10)))
})

test('Параметры предмета в рюкзаке не умножаются на количество и не меняют надетую броню',()=>{
  const h=createPF(),before=calculatePF(h)
  const armor=idOf('Armor of the Holy Warrior',10),shield=idOf('Dragon Shield',10)
  const f=entry(armor).fields
  assert.equal(f['Бонус КБ'],'+7')
  assert.equal(f['Расчёт КБ'],'Основа +5 · руна +2')
  assert.equal(f.Спасброски,'+3 предмета')
  assert.ok(entry(armor).related.some(k=>pfGuide.book.get(k).en==='Armor Potency (+2)'))
  for(const id of [armor,shield,shield])assert.ok(packPF(h,id,1))
  const restored=readPF(JSON.parse(JSON.stringify(h))),after=calculatePF(restored)
  assert.deepEqual(restored,h)
  assert.equal(after.ac,before.ac)
  for(const html of [editor(restored,after,{step:6}),sheet(restored,after),sheet(restored,after,true)]){
    assert.match(html,/КБ \+7 · Предел ЛОВ \+1 · СИЛ \+3 · Спасброски \+3 предмета/)
    assert.match(html,/Твёрдость 8 · 84 ПЗ · Поломка при 42 ПЗ/)
  }
})

test('Памятки расходников и гаджетов различают время активации, размещение и особые действия',()=>{
  const item=en=>entry(idOf(en,10))
  for(const [group,count] of [['Расходники',589],['Гаджеты',77]]){
    const items=pfGuide.byType[10].filter(e=>e.group===group)
    assert.equal(items.length,count)
    for(const e of items){
      assert.ok(e.playerNote&&e.brief&&inventory[e.key.slice(3)],e.en)
      const {Применение,Размещение,Заряды}=e.fields
      assert.ok(Заряды>=1&&Применение!=='Выпить',e.en)
      const row=referenceRows([e],new Set())
      for(const field of [Применение,Размещение].filter(Boolean))assert.ok(row.includes(field),e.en)
      const html=article(e.key,false,false,undefined,false)
      assert.ok(html.includes('data-action="pfPack"')&&!html.includes('Упоминаются в правиле'),e.en)
    }
  }
  assert.equal(item('Rations').fields.Применение,undefined)
  assert.equal(item('Instant Spy').fields.Применение,'1 действие')
  assert.equal(item('Blood Pack Squib').fields.Применение,'1 действие или реакция')
  assert.equal(item('Therapeutic Snap Peas').fields.Применение,'2 действия или 10 минут')
  assert.equal(item('Curled Cure Gel').fields.Применение,'При Лечении ран')
  assert.equal(item('Cantrip Deck (Full Pack)').fields.Применение,'По времени сотворения заговора')
  assert.equal(item('Ablative Shield Plating (Lesser)').fields.Размещение,'На щите')
  assert.equal(item('Clockwork Rejuvenator').fields.Применение,'После завода · 1 или 2 действия')
  assert.match(item('Impact Foam Chassis (Lesser)').fields.Применение,/Автоматически/)
  assert.ok(item('Alkenstar Ice Wine').related.includes(item('Alcohol').key))
  assert.ok(item('Moritype (Greater)').related.includes(item('Krasovnatype').key))
})

test('Заклинания расходников открываются на заданном ранге, упоминания не попадают в фильтр рангов',()=>{
  const item=en=>entry(idOf(en,10))
  const supplies=pfGuide.byType[10].filter(e=>['Расходники','Гаджеты'].includes(e.group)&&e.itemSpells)
  assert.equal(supplies.length,65)
  for(const e of supplies)for(const [rank,keys] of e.itemSpells)for(const k of keys){
    const spell=pfGuide.book.get(k)
    assert.ok(e.related.includes(k)&&spell.type===11,e.en)
    assert.ok(rank===null||rank>=spell.rank&&rank<=10,e.en)
  }
  for(const family of ['Spirit Bulb','Elemental Fragment']){
    for(const [suffix,rank] of [['',5],[' (Greater)',6],[' (Major)',7]]){
      const e=item(family+suffix)
      assert.deepEqual(e.itemRanks,[String(rank)])
      assert.equal(article(e.key).split('data-magic-rank="'+rank+'"').length,3,e.en)
    }
  }
  assert.deepEqual(item('Celestial Peach (Rejuvenation)').itemSpells.map(([r,ks])=>[r,ks.length]),[[7,2]])
  assert.equal(item('Rose of Loves Lost').itemRanks,'none')
  assert.equal(item('Cantrip Deck (5-pack)').itemRanks,'none')
  assert.ok(item('Elder Seed').related.some(k=>pfGuide.book.get(k).type===13))
})

test('Запас и мгновенное лечение приводятся на один предмет без списаний и автоматического лечения',()=>{
  const item=en=>entry(idOf(en,10))
  const multi=pfGuide.byType[10].filter(e=>['Расходники','Гаджеты'].includes(e.group)&&e.fields.Заряды>1)
  assert.equal(multi.length,15)
  assert.equal(item('Twig of Knowledge and Memory').fields.Заряды,3)
  assert.ok(item('Twig of Knowledge and Memory').related.includes('pf/recall'))
  assert.match(article(item('Twig of Knowledge and Memory').key),/Запас<\/dt><dd>3 применения</)
  assert.equal(item('Cantrip Deck (Full Pack)').fields.Заряды,25)
  assert.equal(item('Therapeutic Snap Peas').fields.Лечение,undefined)
  assert.equal(item('Clockwork Rejuvenator').fields.Лечение,undefined)
  const h=createPF()
  h.damage=3
  for(const name of ['Twig of Knowledge and Memory','Clinging Bubbles (Greater)','Instant Spy','Panacea Fruit','Invigorating Soap']){
    const id=idOf(name,10)
    assert.ok(packPF(h,id,1)&&packPF(h,id,1))
  }
  assert.equal(h.damage,3)
  const restored=readPF(JSON.parse(JSON.stringify(h))),d=calculatePF(restored)
  for(const html of [editor(restored,d,{step:6}),sheet(restored,d),sheet(restored,d,true)]){
    assert.match(html,/3 применения на предмет/)
    assert.match(html,/10 применений на предмет/)
    assert.equal(html.match(/на предмет/g)?.length,2)
    assert.match(html,/Лечение · 8к8\+30 ПЗ/)
    assert.match(html,/Лечение · 10 ПЗ/)
  }
  assert.deepEqual(restored,h)
})

test('У всех артефактов и ценностей есть памятки, источники и рабочие переходы',()=>{
  const item=en=>entry(idOf(en,10))
  for(const [group,count] of [['Артефакты',181],['Ценности',153]]){
    const items=pfGuide.byType[10].filter(e=>e.group===group)
    assert.equal(items.length,count)
    for(const e of items){
      assert.ok(e.playerNote&&e.brief&&e.publication&&e.license&&inventory[e.key.slice(3)],e.en)
      assert.ok(e.related.every(k=>pfGuide.book.has(k)),e.en)
      if(group==='Ценности'){
        const [price,,,kind]=inventory[e.key.slice(3)]
        assert.ok(price>0&&e.related.includes('pf/money'),e.en)
        assert.equal(e.fields.Категория,({gem:'Драгоценный камень','art-object':'Художественная ценность',coin:'Монета'})[kind],e.en)
        assert.ok(referenceRows([e],new Set()).includes(e.fields.Цена),e.en)
      }
      for(const [rank,keys] of e.itemSpells||[])for(const k of keys){
        const spell=pfGuide.book.get(k)
        assert.ok(e.related.includes(k)&&spell.type===11,e.en)
        assert.ok(rank===null||rank>=spell.rank&&rank<=10,e.en)
      }
    }
  }
  assert.ok(item('Dream Lens').related.includes(item('Midnight Milk (Pure)').key))
  assert.ok(item('Gauntlight').related.some(k=>pfGuide.book.get(k).en==='Belcorra Haruvex'))
  assert.ok(item("Alisendra's Fan").related.some(k=>pfGuide.book.get(k).en==='Alisendra Arudora'))
  assert.deepEqual(item('Viridian Crown').itemSpells.map(([r,ks])=>[r,ks.length]),[[9,3],[10,4],[null,1]])
  assert.deepEqual(item('Briar').itemRanks,['2','4','6','8'])
  assert.equal(item('Shadowpiercer').itemRanks,'none')
  assert.deepEqual(item('Starfaring Cloak').itemRanks,['4','10'])
  assert.ok(item('Starfaring Cloak').related.some(k=>pfGuide.book.get(k).type===13))
  for(const name of ['Scale of Igroon','Vambrace of Gorum']){
    const shield=item(name)
    assert.match(referenceRows([shield],new Set()),/Твёрдость 20 · 160 ПЗ · Поломка при 80 ПЗ/)
    assert.ok(shield.related.includes('pf/block'))
  }
  assert.equal(item('Ancestral Embrace').fields['Бонус КБ'],'+5')
  assert.equal(item("Slithermaw's Bane (Heroic)").fields.Спасброски,'+3 предмета')
})

test('Колода судьбы содержит шесть мастей по девять карт с обратными ссылками и стоимостью действия',()=>{
  const item=en=>entry(idOf(en,10))
  const deck=item('The Deck of Destiny'),html=article(deck.key)
  const suits=Object.entries(deck.linkedFields)
  assert.equal(suits.length,6)
  const unique=new Set()
  for(const [suit,cards] of suits){
    assert.equal(cards.length,9)
    for(const k of cards){
      const card=pfGuide.book.get(k)
      assert.equal(card.fields.Масть,suit)
      assert.ok(card.fields.Применение&&card.related.includes(deck.key))
      assert.match(card.name,/^Карта харро /)
      assert.ok(referenceRows([card],new Set()).includes(suit+' · '+card.fields.Применение))
      assert.equal(html.split('data-value="'+k+'"').length,2)
      unique.add(k)
    }
  }
  assert.equal(unique.size,54)
  assert.equal(item('The Avalanche').fields.Частота,'Раз в день')
  assert.equal(item('The Juggler').fields.Частота,undefined)
  assert.equal(item('The Winged Serpent').itemRanks,'none')
  assert.match(item('The Winged Serpent').fields['Ранг заклинания'],/минимум 9/)
  assert.deepEqual(item('The Mountain Man').itemRanks,['2','4'])
})

test('Фильтры ценностей и артефактов учитывают номиналы, масти и ранги',()=>{
  const choices=group=>referenceFilters(10,pfGuide,group)
  const items=filter=>findEntries(10,'',filter,new Set(),pfGuide)
  assert.match(choices('Артефакты'),/Все масти харро/)
  assert.match(choices('Артефакты'),/Ранг в предмете/)
  assert.doesNotMatch(choices('Артефакты'),/Куда крепится/)
  assert.match(choices('Ценности'),/Вид ценности/)
  assert.match(choices('Ценности'),/Любая цена/)
  assert.doesNotMatch(choices('Ценности'),/Куда крепится|Все уровни|Ранг в предмете/)
  assert.match(choices('Талисманы'),/Куда крепится/)
  assert.equal(items({group:'Артефакты',suit:'Щиты · ТЕЛ'}).length,9)
  assert.deepEqual(items({group:'Артефакты',suit:'Щиты · ТЕЛ',itemRanks:'4'}).map(e=>e.en),['The Mountain Man'])
  assert.equal(items({group:'Ценности',treasureType:'Драгоценный камень'}).length,50)
  assert.equal(items({group:'Ценности',treasureType:'Художественная ценность'}).length,99)
  assert.equal(items({group:'Ценности',treasureType:'Монета'}).length,4)
  assert.deepEqual(items({group:'Ценности',treasureType:'Монета',treasurePrice:'1000'}).map(e=>e.en),['Platinum Pieces'])
})

test('Монеты разных номиналов дают одну нагрузку за общую полную тысячу, стоимость считается отдельно',()=>{
  const h=createPF(),base=calculatePF(h)
  const [cp,sp,gp,pp,gem]=['Copper Pieces','Silver Pieces','Gold Pieces','Platinum Pieces','Agate'].map(name=>idOf(name,10))
  for(const k of [cp,sp,gp,pp,gem])assert.ok(packPF(h,k,1))
  editPF(h,'bag.'+cp,996)
  const small=calculatePF(h)
  assert.equal(small.coins,999)
  assert.equal(small.bulk,base.bulk)
  assert.ok(packPF(h,cp,1))
  const full=calculatePF(h)
  assert.equal(full.bulk,base.bulk+1)
  assert.equal(full.coins,1000)
  assert.equal(full.coinBulk,1)
  assert.equal(full.treasure,21.57)
  assert.equal(full.gold,Math.round((base.gold-21.57)*100)/100)
  editPF(h,'bag.'+cp,2001)
  for(const v of [0,-1,'2',3.5,NaN,Infinity,1000000])editPF(h,'bag.'+cp,v)
  assert.equal(h.bag[cp],2001)
  const restored=readPF(JSON.parse(JSON.stringify(h))),d=calculatePF(restored)
  assert.deepEqual(restored,h)
  assert.equal(d.bulk,base.bulk+2)
  assert.equal(d.treasure,31.61)
  for(const html of [editor(restored,d,{step:6}),sheet(restored,d),sheet(restored,d,true)]){
    assert.match(html,/Нагрузка монет · 2/)
    assert.match(html,/31,61 зм/)
    assert.doesNotMatch(html,/Нагрузка 2001/)
  }
  assert.ok(sheet(restored,d).includes('data-key="bag.'+cp+'"'))
  assert.ok(!sheet(restored,d,true).includes('data-key="bag.'))
  assert.equal(readPF({...h,bag:{[gem]:5000,[gp]:1000000}}).bag[gem],999)
  assert.equal(readPF({...h,bag:{[gp]:1000000}}).bag[gp],999999)
})

test('Жезлы учитывают выбор при создании, время сотворения и трость без собственного заклинания',()=>{
  const item=en=>entry(idOf(en,10))
  const slow=pfGuide.byType[10].filter(e=>e.group==='Жезлы'&&e.fields.Применение.startsWith('+1 действие'))
  assert.equal(slow.length,43)
  for(const e of slow){
    assert.match(e.full,/Добавьте 1 действие/)
    assert.match(article(e.key),/Заклинание на выбор при создании/)
  }
  const wand=item('Wand of Purification (2nd-Rank Spell)')
  assert.deepEqual(wand.itemRanks,['2'])
  assert.deepEqual(wand.itemSpells[0][1].map(k=>pfGuide.book.get(k).en),['Cleanse Affliction','Clear Mind','Sound Body'])
  assert.equal(item('Wand Cane').group,'Предметы')
  assert.equal(item('Wand Cane').itemRanks,'none')
  assert.equal(item('Wand Cane').fields.Настройка,'1 минута')
  assert.equal(item('Wand of Shattering Images').itemRanks[0],'2')
})

test('У сердец заклинаний разделены эффекты креплений, заговоры и заклинания по рангам',()=>{
  const group='Сердца заклинаний'
  const list=(heartMount='',itemRanks='',q='')=>findEntries(10,q,{group,heartMount,itemRanks},new Set(),pfGuide)
  assert.equal(list().length,122)
  assert.equal(list('Оружие').length,122)
  assert.equal(list('Металлическая броня').length,119)
  assert.equal(list('Неметаллическая броня').length,118)
  assert.equal(list('Неметаллическая броня','','Five-Feather Wreath').length,2)
  let cantrips=0,ranked=0
  for(const e of list()){
    assert.ok(e.playerNote&&inventory[e.key.slice(3)]&&e.mount.includes('Броня')&&e.mount.includes('Оружие'),e.en)
    assert.ok(e.related.some(k=>pfGuide.book.get(k).en==='Affix a Talisman'),e.en)
    const html=article(e.key)
    assert.match(html,/<strong>(?:Броня|Металлическая броня|Неметаллическая броня)<\/strong>.*\n.*<strong>Оружие<\/strong>/)
    assert.ok(e.heartEffects.length===2&&e.heartEffects.every(Boolean))
    for(const [rank,keys] of e.itemSpells)for(const k of keys){
      const spell=pfGuide.book.get(k)
      assert.ok(e.related.includes(k)&&spell.type===11&&spell.rank<=rank&&rank<=10,e.en)
      if(rank===0){assert.equal(spell.rank,0);cantrips++}
      else {assert.ok(rank>0&&spell.rank>0);ranked++}
    }
  }
  assert.deepEqual([cantrips,ranked],[122,154])
  const star=list('Оружие','4','Fireball')
  assert.deepEqual(star.map(e=>e.en),['Flaming Star (Major)'])
  assert.equal(star[0].fields['СЛ заклинаний'],'29')
  assert.equal(star[0].fields['Атака заклинанием'],'+19')
  assert.match(referenceRows(star,new Set(),'Оружие'),/1к8 урона огнём/)
  assert.match(referenceRows(star,new Set(),'Броня'),/сопротивление 10 огню/)
  assert.deepEqual(list('','5','Lightning Lasso').map(e=>e.en),['Energizing Vial (Greater)'])
  for(const r of ['2','4'])assert.ok(list('',r,'Blistering Invective').some(e=>e.en==="Jester's Bell (Major)"))
  assert.equal(list('','1','Thicket of Knives').length,0)
  assert.match(entry(idOf('Cheery Chime (Greater)',10)).fields.Частота,/не указана/)
  assert.match(entry(idOf('Perfect Droplet (Major)',10)).fields.Частота,/или/)
})

test('Наивысшие предметы, фокус и приращения показывают ограничения и точные ранги',()=>{
  const item=en=>entry(idOf(en,10))
  const items=(group,filter={})=>findEntries(10,'',{group,...filter},new Set(),pfGuide)
  for(const [group,count] of [['Наивысшие предметы',44],['Фокусирующие предметы',40],['Приращения',36]]){
    assert.equal(items(group).length,count)
    assert.doesNotMatch(referenceFilters(10,pfGuide,group),/Куда крепится/)
    for(const e of items(group)){
      assert.ok(e.playerNote&&e.fields.Размещение&&e.related.every(k=>pfGuide.book.has(k)),e.en)
      if(group==='Наивысшие предметы')assert.ok(e.apex&&e.fields.Применение&&e.full.includes('24 часа'),e.en)
      if(group==='Фокусирующие предметы')assert.match(e.full,/не более 1 дополнительного очка/)
      if(group==='Приращения')assert.match(e.full,/место в дневном лимите/)
      for(const [r,keys] of e.itemSpells||[])for(const k of keys){
        const spell=pfGuide.book.get(k)
        assert.ok(e.related.includes(k)&&spell.type===11&&(r===null||r>=spell.rank&&r<=10),e.en)
      }
    }
  }
  assert.equal(items('Наивысшие предметы',{apex:'ИНТ'}).length,6)
  assert.equal(item('Gate Attenuator (Major)').itemSpells[0][1].length,6)
  assert.deepEqual(item('Razmiri Mask (Porcelain)').itemRanks,['8','10'])
  assert.equal(item('Corruption Cassock').fields['Получить фокус'],'1 действие')
  assert.equal(item('Phantom Piano').itemSpells[0][1].length,6)
  assert.match(referenceFilters(10,pfGuide,'Предметы'),/Размещение/)
  assert.ok(items('Предметы',{placement:'В одной руке'}).includes(item('Wand Cane')))
  assert.ok(items('Предметы').every(e=>e.placement))
})

test('Подсказки о магических вещах видны на листе без применения эффектов при покупке',()=>{
  const h=createPF(),d=calculatePF(h)
  for(const name of ['Crown of Intellect','Flaming Star (Major)','Gills','Accolade Robe','Wand of Widening (3rd-Rank Spell)'])
    assert.ok(packPF(h,idOf(name,10),1))
  const copy=readPF(JSON.parse(JSON.stringify(h))),next=calculatePF(copy)
  assert.deepEqual(copy.bag,h.bag)
  assert.deepEqual(next.mods,d.mods)
  assert.equal(copy.invested,0)
  for(const html of [sheet(copy,next),sheet(copy,next,true),editor(copy,next,{step:6})]){
    assert.match(html,/Повышение ИНТ/)
    assert.match(html,/Атака \+19 · СЛ 29/)
    assert.match(html,/1 место инвестирования/)
    assert.match(html,/Фокус · Свободное действие/)
    assert.match(html,/3 ранг · \+1 действие/)
  }
})

test('Руны различают назначение, степень, заклинание и предел ранга',()=>{
  const item=en=>entry(idOf(en,10))
  const runes=(filter={},q='')=>findEntries(10,q,{group:'Руны',...filter},new Set(),pfGuide)
  const filters=referenceFilters(10,pfGuide,'Руны')
  assert.match(filters,/Куда наносится/)
  assert.match(filters,/Вид руны/)
  assert.doesNotMatch(filters,/Куда крепится/)
  assert.equal(item('Dragon Rune Bracelet').group,'Фокусирующие предметы')
  assert.equal(item('Dragon Rune Bracelet').fields['Получить фокус'],'Свободное действие')
  assert.equal(runes({runeKind:'Основная'}).length,22)
  assert.equal(runes({runeTarget:'Броня'}).length,78)
  assert.equal(runes({runeTarget:'Оружие'}).length,97)
  assert.equal(runes({runeTarget:'Щит'}).length,21)
  assert.equal(runes({runeTarget:'Транспорт'}).length,2)
  for(const e of runes()){
    assert.ok(e.runeKind&&e.runeTarget&&e.fields.Нанесение&&e.related.includes(item('Runestone').key),e.en)
    assert.ok(e.related.every(k=>pfGuide.book.has(k)),e.en)
    assert.ok(referenceRows([e],new Set()).includes(e.fields.Нанесение),e.en)
    for(const k of e.linkedFields?.['Другие степени']||[]){
      const peer=pfGuide.book.get(k)
      assert.equal(peer.runeFamily,e.runeFamily)
      assert.ok(peer.related.includes(e.key)&&k!==e.key)
    }
    for(const [r,keys] of e.itemSpells||[])for(const k of keys){
      const spell=pfGuide.book.get(k)
      assert.ok(e.related.includes(k)&&spell.type===11&&(r===null||r>=spell.rank&&r<=10),e.en)
    }
  }
  assert.equal(item('Called').linkedFields,undefined)
  assert.equal(item('Called (Lastwall)').runeTarget,'Оружие')
  assert.equal(item('Bloodbane (Greater)').fields.Нанесение,'Клановый кинжал')
  assert.equal(item('Fortification (Greater)').fields.Параметры,'Чистая проверка СЛ 14')
  assert.deepEqual(item('Anchoring (Greater)').itemRanks,['4','8'])
  const tether=item('Anchoring (Greater)').itemSpells[1][1][0]
  assert.match(article(tether,false,false,1,false,false,null,8),/По ссылке · 8 ранг/)
  assert.doesNotMatch(article(tether,false,false,1,false,false,null,11),/По ссылке/)
  assert.deepEqual(item('Invisibility (Greater)').itemRanks,['2'])
  assert.equal(item('Ethereal').itemRanks,'none')
  assert.equal(item('Spell Bastion').fields['Предел ранга'],3)
  const breath=item("Dragon's Breath (9th Level Spell)")
  assert.equal(breath.fields['Предел ранга'],9)
  assert.equal(breath.itemRanks,'none')
  assert.equal(breath.linkedFields['Другие степени'].length,8)
  assert.match(article(breath.key,false,false,1,false),/>8 ранг /)
  assert.match(article(item('Striking').key,false,false,1,false),/>12 ур. · 1065 зм /)
  assert.ok(breath.related.includes('pf/widen'))
  for(const target of ['Щит','Одежда'])assert.ok(runes({runeTarget:target}).includes(breath))
  const anti=item('Antimagic')
  assert.deepEqual(runes({runeTarget:'Броня',runeKind:'Свойство',itemRanks:'7'},'Рассеивание магии'),[anti])
  assert.deepEqual(anti.itemSpells,[[7,['pf/dispel']]])
  assert.match(article(anti.key,false,false,undefined,false),/data-magic-rank="7"/)
})

test('Основные руны применяются только при выборе и сохраняют степень на листе и в печати',()=>{
  const h=createPF(),base=calculatePF(h)
  assert.ok(packPF(h,idOf('Antimagic',10),1))
  assert.ok(packPF(h,idOf('Mythic Armor Potency',10),1))
  const previous=calculatePF(h)
  assert.equal(previous.ac,base.ac)
  assert.deepEqual(previous.checks,base.checks)
  const slots=['potency','striking','defense','resilient']
  for(const grade of [1,2,3,4,0]){
    for(const field of slots)editPF(h,field,grade)
    const restored=readPF(JSON.parse(JSON.stringify(h))),d=calculatePF(restored)
    assert.deepEqual(restored,h)
    assert.equal(d.ac,base.ac+grade)
    assert.equal(d.baseAttack,base.baseAttack+grade)
    for(const i of [1,2,3])assert.equal(d.checks[i].bonus,base.checks[i].bonus+grade)
    assert.deepEqual(restored.bag,h.bag)
    for(const html of [editor(restored,d,{step:6}),sheet(restored,d),sheet(restored,d,true)]){
      assert.ok(html.includes((grade+1)+'к'+d.w.die))
      assert.ok(html.includes('Броня · Реакция'))
      for(const field of slots){
        const key=pfGuide.fundamentalRunes[field][grade||1]
        assert.equal(html.includes('data-value="'+key+'"'),grade!==0,field)
      }
    }
  }
  const view=editor(h,calculatePF(h),{step:6})
  assert.match(view,/5 костей · Мифическая/)
  assert.match(view,/2 кости/)
  assert.equal(pfGuide.book.get(pfGuide.fundamentalRunes.striking[4]).en,'Mythic Striking')
})

const gearItems=(filters={},q='')=>findEntries(10,q,{group:'Предметы',...filters},new Set(),pfGuide)
const gearItem=en=>gearItems().find(e=>e.en===en)

test('Предметы из шести книг Core имеют памятки, виды и связанные варианты',()=>{
  const all=gearItems()
  assert.equal(all.length,1591)
  assert.ok(all.every(e=>e.playerNote&&e.brief.length>24))
  const core=all.filter(e=>e.publication.includes('Core'))
  assert.equal(new Set(core.map(e=>e.publication)).size,6)
  assert.equal(core.length,333)
  assert.ok(core.every(e=>e.playerNote))
  assert.deepEqual(pfGuide.equipmentFilters('Предметы').map(f=>f[0]),['group','level','itemKind','placement','itemRanks','edition','sourceBook'])
  for(const [itemKind,n] of [['С памяткой',1591],['Знамёна',41],['Чудесные фигурки',10],['Драгоценные материалы',31],['Путеводные компасы',16]]){
    assert.equal(gearItems({itemKind}).length,n)
  }
  for(const e of all){
    for(const k of e.linkedFields?.['Другие варианты']||[]){
      const peer=pfGuide.book.get(k)
      assert.equal(peer.group,e.group)
      assert.ok(k!==e.key&&peer.linkedFields['Другие варианты'].includes(e.key))
      assert.ok(e.related.includes(k))
    }
    for(const [r,keys] of e.itemSpells||[])for(const k of keys){
      const spell=pfGuide.book.get(k)
      assert.ok(e.related.includes(k)&&spell.type===11&&(r===null||r>=spell.rank&&r<=10),e.en)
    }
  }
  assert.equal(gearItem('Wondrous Figurine, Stuffed Fox').linkedFields['Другие варианты'].length,9)
  assert.equal(gearItem('Necklace of Fireballs VII').linkedFields['Другие варианты'].length,6)
  assert.equal(gearItem('Necklace of Fireballs VII').itemRanks,'none')
  assert.equal(gearItem('Channel Protection Amulet').itemRanks,'none')
  assert.deepEqual(gearItem('Anima Robe').itemRanks,['3','7'])
  assert.deepEqual(gearItem('Collar of Inconspicuousness').itemRanks,['2','4'])
  assert.deepEqual(gearItem('Holy Prayer Beads (Greater)').itemRanks,['4'])
  assert.deepEqual(gearItem('Symbol of Conflict (Major)').itemSpells.map(([r,ks])=>[r,ks.length]),[[6,6]])
  assert.equal(gearItem('Ring of the Ram').fields.Применение,'1–3 действия')
  assert.equal(gearItem('Holy Prayer Beads').fields.Применение,'По времени сотворения')
  assert.equal(gearItem('Holy Prayer Beads').fields.Частота,'Раз в день на каждое заклинание')
})

test('Камни эонов разделяют эффект и резонанс, из карточки доступен нужный ранг',()=>{
  const compass=gearItem('Wayfinder'),stones={itemKind:'Камни эонов'}
  assert.match(article(compass.key),/data-action="pfStones"/)
  assert.deepEqual(compass.itemRanks,['1'])
  assert.equal(gearItems(stones).length,35)
  for(const stone of gearItems(stones)){
    assert.equal(stone.wayfinder,compass.key)
    assert.ok(stone.related.includes(compass.key))
    const html=article(stone.key)
    assert.match(html,/<strong>Эффект<\/strong>.*<\/p>\s*<p><strong>Резонанс<\/strong>/)
    assert.equal(html.split('data-value="'+compass.key+'"').length,2)
    assert.doesNotMatch(html,/undefined/)
  }
  for(const [rank,name] of [[6,'Pale Lavender Ellipsoid'],[8,'Lavender and Green Ellipsoid']]){
    const stone=gearItem('Aeon Stone ('+name+')')
    assert.deepEqual(gearItems({...stones,itemRanks:String(rank),placement:stone.placement},'Рассеивание магии'),[stone])
    assert.ok(article(stone.key).includes('data-magic-rank="'+rank+'"'))
    assert.equal(stone.fields.Применение,'Реакция')
  }
})

test('Таблицы предметов сохраняют пороги исходника и покрывают все результаты броска',()=>{
  const materials=gearItems({itemKind:'Драгоценные материалы'})
  assert.equal(materials.filter(e=>e.full.includes('Тв.\tПЗ')).length,29)
  assert.match(gearItem('Keep Stone Chunk').full,/Тонкое изделие · высокое\t10\t46\t24/)
  assert.doesNotMatch(gearItem('Sisterstone Chunk').full,/Прочность изделий/)
  assert.equal(article(gearItem('Silver Ingot').key).match(/<tr>/g).length,10)
  for(const [name,n] of [['Madcap Top',20],['Rod of Wonder',100]]){
    const item=gearItem(name)
    let expected=1
    for(const [,lo,hi] of item.full.matchAll(/^(\d+)(?:–(\d+))?\t/gm)){
      assert.equal(+lo,expected)
      expected=Number(hi||lo)+1
    }
    assert.equal(expected,n+1)
    assert.ok(article(item.key).includes('1к'+n+'</th>'))
  }
})

test('В рюкзаке видны параметры ауры и частота без автоматической активации',()=>{
  const h=createPF(),base=calculatePF(h)
  const banner=gearItem('Banner of Creeping Death (Major)')
  assert.equal(gearItems({itemKind:'Знамёна'}).filter(e=>e.fields.Аура==='30 фт.').length,40)
  const common=gearItem('Banner of Common Cause')
  assert.equal(common.fields.Аура,undefined)
  assert.equal(common.fields.Частота,undefined)
  assert.equal(common.fields.Применение,'Реакция или свободное действие')
  assert.match(referenceRows([banner],new Set()),/Раз в минуту/)
  assert.ok(packPF(h,banner.key.slice(3),1))
  assert.ok(packPF(h,gearItem('Wayfinder of Rescue').key.slice(3),1))
  assert.deepEqual(readPF(JSON.parse(JSON.stringify(h))),h)
  const d=calculatePF(h)
  assert.equal(d.ac,base.ac)
  assert.deepEqual(d.checks,base.checks)
  for(const html of [editor(h,d,{step:6}),sheet(h,d),sheet(h,d,true)]){
    assert.match(html,/1 действие · Раз в минуту · Аура 30 фт\./)
    assert.match(html,/1 или 2 действия · Раз в день/)
  }
})

test('Предметы с местом ношения находятся по каждому допустимому варианту',()=>{
  const worn=gearItems({itemKind:'С местом ношения'})
  assert.equal(worn.length,391)
  const places=new Set(worn.flatMap(e=>e.placement))
  assert.equal(places.size,21)
  for(const placement of places){
    const matches=gearItems({placement})
    for(const e of worn)assert.equal(matches.includes(e),[e.placement].flat().includes(placement),e.en+' '+placement)
  }
  for(const e of worn){
    assert.ok(e.playerNote,e.en)
    const html=article(e.key)
    assert.equal(html.match(/data-action="pfPlacement"/g)?.length,[e.placement].flat().length,e.en)
  }
  assert.deepEqual(gearItem('Bands of Imprisonment').placement,['На щиколотках','Наручи','Обруч'])
  assert.deepEqual(gearItem('Pelt of the Beast').placement,['Плащ','Пояс'])
  assert.deepEqual(gearItem("Victor's Wreath").placement,['Головной убор','Пояс'])
  assert.match(gearItem('Splendid Pyschopomp Mask').brief,/\+1 к проверкам Запугивания/)
  assert.match(gearItem("Assassin's Bracers (Type I)").fields['Другие варианты'],/Вид 2.*Вид 3/)
  const cloak=gearItem('Cindergrass Cloak').fields
  assert.equal(cloak.Применение,'Реакция')
  assert.equal(cloak.Частота,'Раз в час')
})

test('Орудия и иконы ведут к собственным умениям, действиям и ступеням без повторов',()=>{
  const tools=gearItems({itemKind:'Орудия тауматурга'}),ikons=gearItems({itemKind:'Иконы экземплара'})
  assert.equal(tools.length,8)
  assert.equal(ikons.length,6)
  for(const e of [...tools,...ikons]){
    const html=article(e.key)
    for(const [label,keys] of Object.entries(e.gearLinks)){
      const isAction=label==='Действие'||label==='Превосхождение'
      for(const k of keys){
        assert.ok(e.related.includes(k))
        assert.equal(pfGuide.book.get(k).type,isAction?1:9)
        assert.equal(html.split('data-value="'+k+'"').length,2)
      }
    }
    if(ikons.includes(e)){
      assert.equal(e.gearLinks.Икона.length,1)
      assert.equal(e.gearLinks.Превосхождение.length,1)
    }else{
      const name=e.en.replace(/ Implement$/,'')
      assert.deepEqual(e.gearLinks.Ступени.map(k=>pfGuide.book.get(k).en),
        ['Initiate','Adept','Paragon'].map(t=>t+' Benefit ('+name+')'))
      assert.match(html,/Посвящённый.*Адепт.*Парагон/)
    }
  }
  assert.equal(gearItem('Amulet Implement').fields.Применение,'Реакция')
  assert.equal(gearItem('Wand Implement').fields.Применение,'◆◆')
  const chalice=gearItem('Chalice Implement')
  assert.equal(chalice.fields.Частота,'Раз в раунд')
  const h=createPF(),base=calculatePF(h)
  for(const e of [chalice,gearItem('Pelt of the Beast')])assert.ok(packPF(h,e.key.slice(3),1))
  const d=calculatePF(h)
  assert.deepEqual(d.checks,base.checks)
  for(const html of [editor(h,d,{step:6}),sheet(h,d),sheet(h,d,true)]){
    assert.match(html,/Плащ \/ Пояс/)
    assert.match(html,/◆ · Раз в раунд/)
  }
})

test('У короны друида виден выбор материала, у носимых вещей различаются ранги и упоминания',()=>{
  const crown=gearItem("Druid's Crown")
  assert.match(crown.full,/Рога\tЗапугивание\tУвеличение\nЦветы\tДипломатия\tЖивотные союзники\nЛистья\tСкрытность\tЕдинство с растениями/)
  assert.ok(crown.related.some(k=>pfGuide.book.get(k).en==='Living Mantle'))
  assert.deepEqual(crown.itemSpells.map(([r,ks])=>[r,ks.length]),[[2,3]])
  for(const [grade,rank] of [['Lesser',3],['Moderate',5],['Greater',8],['Major',10]]){
    const e=gearItem('True Name Amulet ('+grade+')')
    assert.deepEqual(e.itemRanks,[String(rank)])
    assert.ok(article(e.key).includes('data-magic-rank="'+rank+'"'))
  }
  assert.deepEqual(gearItem('Cloak of the False Foe').itemRanks,['3','5'])
  assert.deepEqual(gearItem('Locket of Sealed Nightmares').itemRanks,['9'])
  assert.deepEqual(gearItem('Razmiri Mask (Gold)').itemSpells.map(([r])=>r),[8,null])
  assert.equal(gearItem('Herd Mask').itemRanks,'none')
})

test('Для рук учитываются все разрешённые варианты, на каждом уровне есть памятки для всех предметов',()=>{
  const held=gearItems({itemKind:'В руках'})
  assert.equal(held.length,736)
  const low=held.filter(e=>e.level<=5)
  assert.equal(low.length,363)
  assert.ok(held.every(e=>e.playerNote))
  const one=gearItems({placement:'В одной руке'}),two=gearItems({placement:'В двух руках'})
  assert.equal(one.length,544)
  assert.equal(two.length,194)
  assert.deepEqual(new Set([...one,...two]),new Set(held))
  const both=gearItems({placement:'В одной или двух руках'})
  assert.deepEqual(one.filter(e=>two.includes(e)),both)
  for(const e of both){
    const html=article(e.key)
    assert.match(html,/В одной или двух руках/)
    for(const label of ['В одной руке','В двух руках'])assert.ok(html.includes('data-value="'+label+'"'))
  }
  const quill=gearItem('Inquisitive Quill')
  assert.deepEqual(gearItems({placement:'В руке или на опоре'}),[quill])
  assert.ok(one.includes(quill)&&!two.includes(quill))
  assert.ok(gearItems({itemKind:'Знамёна'}).every(e=>one.includes(e)&&!two.includes(e)))
  assert.equal(gearItems({itemKind:'В руках',level:'0'}).length,135)
})

test('Из карточек доступны действия, черты и таблицы со всеми исходами',()=>{
  const book=gearItem('Thresholds of Truth')
  assert.deepEqual(book.itemSpells.map(([r,ks])=>[r,ks.length]),[[0,10],[1,7],[2,5],[3,5],[4,3]])
  assert.equal(new Set(book.itemSpells.flatMap(([,ks])=>ks)).size,30)
  assert.equal(pfGuide.book.get(book.gearLinks.Черты[0]).en,'Eldritch Researcher Dedication')
  assert.ok(gearItems({itemRanks:'3'},'Ускорение').includes(book))
  assert.ok(!gearItems({itemRanks:'2'},'Ускорение').includes(book))
  assert.deepEqual(gearItem("Battle Medic's Baton").gearLinks.Черты,['pf/medicine'])
  for(const e of gearItems()){
    if(!e.gearLinks)continue
    const html=article(e.key)
    for(const k of Object.values(e.gearLinks).flat()){
      assert.ok(e.related.includes(k)&&pfGuide.book.has(k))
      assert.equal(html.split('data-value="'+k+'"').length,2,e.en)
    }
  }
  const purifier=gearItem('Water Purifier')
  for(const [r,m] of [[1,5],[5,9],[10,17]]){
    const filter=gearItem('Replacement Filter (Level '+r+')')
    assert.ok(purifier.related.includes(filter.key)&&filter.related.includes(purifier.key))
    assert.ok(purifier.full.includes('Уровень '+r+'\t'+r+'\t+'+m))
  }
  const envelope=gearItem('Hongbao of Many Things')
  assert.deepEqual([...envelope.full.matchAll(/^(\d+)\t/gm)].map(m=>+m[1]),Array.from({length:12},(_,i)=>i+1))
  assert.equal(article(envelope.key).match(/<tr>/g).length,13)
})

test('Степени, частота применения и ранги сверяются отдельно для каждого предмета',()=>{
  assert.equal(gearItem('Furnace of Endings (Lesser)').fields.Применение,'1 действие')
  assert.equal(gearItem('Furnace of Endings (Lesser)').fields.Частота,undefined)
  assert.equal(gearItem('Furnace of Endings').fields.Частота,'Раз в день')
  assert.equal(gearItem("Lady's Chalice").fields.Частота,'Раз в день на оба эффекта вместе')
  assert.equal(gearItem('Successor Doll').fields.Частота,'Каждая реакция раз в день')
  assert.match(gearItem('Anglerfish Lantern (Submersible)').fields.Частота,/раз в час.*раз в день/)
  for(const [en,n] of [['Lucky Gold',2],['Standard Astrolabe',2],['Highhelm Drill Mark I',2],
    ["Warcaller's Chime of Dread",5],['Arcane Scroll Case of Simplicity',3]]){
    assert.equal(gearItem(en).linkedFields['Другие варианты'].length,n,en)
  }
  const dawn=gearItem('Dawnlight (Major)')
  assert.deepEqual(dawn.itemSpells.map(([r,keys])=>[r,keys.map(k=>pfGuide.book.get(k).en)]),
    [[4,['Holy Light','Vital Beacon']],[5,['Vitality Lash','Light']]])
  assert.ok(!gearItems({itemRanks:'5'},'Живительный маяк').includes(dawn))
  assert.deepEqual(gearItem('Whispering Wire').itemRanks,['0'])
  assert.deepEqual(gearItem('Whispering Wire (Greater)').itemRanks,['3'])
  assert.deepEqual(gearItem('Bullhook (Greater)').itemRanks,['5'])
  assert.equal(gearItem('Rhythm Bone').itemRanks,'none')
  assert.equal(gearItem('Guiding Cajon Drum').itemRanks,'none')
  assert.equal(gearItem('Floorbell').itemRanks,'none')
})

test('Окаменелости открывают нужное существо, а ограничения следуют конкретному варианту',()=>{
  const fossils=gearItems({itemKind:'Фрагменты окаменелостей'})
  assert.equal(fossils.length,7)
  const forms={'Deinonychus Claw':'Deinonychus','Eurypterid Paddle':'Spiny Eurypterid',
    'Amber Mosquito':'Giant Mosquito','Petrified Wood':'Awakened Tree','Triceratops Frill':'Triceratops',
    'Tyrannosaur Tooth':'Tyrannosaurus','Brontosaurus Phalange':'Brontosaurus'}
  for(const [part,form] of Object.entries(forms)){
    const e=gearItem('Fossil Fragment ('+part+')')
    assert.ok(fossils.includes(e))
    assert.deepEqual(e.gearLinks.Существа.map(k=>pfGuide.book.get(k).en),[form])
    assert.equal(e.fields.Частота,form==='Brontosaurus'?'Четыре раза в месяц':form==='Spiny Eurypterid'?'Раз в неделю':'Раз в день')
    assert.equal(e.linkedFields['Другие варианты'].length,6)
  }
  const lenses=gearItems({itemKind:'Опорные линзы'}),holder=gearItem('Fulcrum Lattice')
  assert.equal(lenses.length,4)
  for(const e of lenses){
    assert.equal(e.linkedFields['Другие варианты'].length,3)
    assert.ok(e.related.includes(holder.key)&&holder.related.includes(e.key))
  }
  assert.equal(gearItem('Poisonous Cloak Type IV').linkedFields['Другие варианты'].length,3)
  assert.equal(gearItem('Nosoi Charm (Greater)').fields.Частота,'Послание раз в день')
  assert.match(gearItem('Nosoi Charm').fields.Частота,/чувство жизни/)
  assert.equal(gearItem('Bag of Cats').fields.Частота,'Каждый эффект раз в день')
  assert.match(gearItem('Horrid Figurine').fields.Частота,/на оба эффекта вместе/)
})

test('В таблицах сохранены порядковые номера, повторные карты, стоимость и режимы',()=>{
  for(const [name,n] of [['Deck of illusions',34],['Hallajin Key',5],["Jabali's Dice",4],["Jann's Prism",7],
    ['Cube of Force',6],['Paradigm Cube',6],['Splendid Floodlight',4],['Brain Cylinder',6]]){
    assert.equal(article(gearItem(name).key).match(/<tr>/g)?.length,n+1,name)
  }
  const deck=gearItem('Deck of illusions').full
  assert.deepEqual([...deck.matchAll(/^(\d+)\t/gm)].map(m=>+m[1]),Array.from({length:34},(_,i)=>i+1))
  assert.deepEqual([...deck.matchAll(/^(\d+)\tТролль$/gm)].map(m=>+m[1]),[12,28])
  const key=gearItem('Hallajin Key')
  assert.equal(key.fields['Начальные заряды'],'10')
  assert.match(key.full,/10 минут\t5\tСоюзники/)
  assert.match(gearItem('Cube of Force').full,/6\tСразу\tСнять барьер/)
  assert.equal(gearItem('Cube of Force').fields.Частота,'Раз в день')
  assert.match(gearItem("Jabali's Dice").full,/12\tОкаменеть со СЛ 31/)
})

test('Фонари, веера и проклятые шары показывают именно доступные ранги',()=>{
  assert.equal(gearItems({itemKind:'Фонари'}).length,20)
  for(const [i,tier] of ['Lesser','Moderate','Greater','Major'].entries()){
    const e=gearItem('Midday Lantern ('+tier+')')
    assert.deepEqual(e.itemRanks,[String(2*i+2)])
    assert.ok(gearItems({itemKind:'Фонари',itemRanks:e.itemRanks[0]},'Пылающая стрела').includes(e))
  }
  for(const [name,ranks] of [['Fan of Soothing Winds',[2,3,4]],['Fan of Soothing Winds (Greater)',[4,5,6]]]){
    const fan=gearItem(name)
    assert.deepEqual(fan.itemSpells,ranks.map(r=>[r,['pf/heal']]))
    assert.equal(fan.fields.Частота,'Раз в день на каждую бусину')
  }
  for(const stone of ['Clear Quartz','Selenite','Moonstone','Peridot','Obsidian']){
    const orb=gearItem('Tattletale Orb ('+stone+')'),base=gearItem('Crystal Ball ('+stone+')')
    assert.ok(orb.related.includes(base.key))
    assert.deepEqual(orb.itemSpells,base.itemSpells)
    for(const field of ['Частота','Применение','Параметры'])assert.equal(orb.fields[field],base.fields[field])
    assert.match(orb.brief,/Проклятый/)
  }
  assert.deepEqual(gearItem('Fiendish Teleportation').itemRanks,['4'])
  assert.deepEqual(gearItem('Clockwork Songbird').itemRanks,['3','4'])
  assert.deepEqual(gearItem('Elysian Clairglass').itemRanks,['3','4','8'])
  for(const en of ['Cube of Force','Deck of illusions','Golem Stylus','Emerald Fulcrum Lens','Compass of Transpositional Awareness']){
    assert.equal(gearItem(en).itemRanks,'none',en)
  }
})

test('Носимые предметы, кресла и носовые фигуры доступны в подборках независимо от размещения',()=>{
  assert.equal(gearItems({placement:'На теле'}).length,309)
  for(const [itemKind,n] of [['Кресла',15],['Кольца и печатки',59],['Носовые фигуры',5],['Протезы',16],
    ['Глаза карг',6],['Перевязи храбрости',8],['Магические медали',5]]){
    assert.equal(gearItems({itemKind}).length,n,itemKind)
  }
  for(const e of gearItems({itemKind:'Глаза карг'}))assert.equal(e.linkedFields['Другие варианты'].length,5)
  for(const en of ['Basic Companion Chair',"Traveling Companion's Chair"]){
    const chair=gearItem(en)
    assert.ok(gearItems({itemKind:'Кресла'}).includes(chair))
    assert.equal(chair.fields.Признаки,'Доспех животного, Компаньон')
    assert.ok(gearItems({itemKind:'Для спутников'}).includes(chair))
  }
  assert.equal(gearItem('Support').name,'Поддержка для сустава')
  assert.equal(pfGuide.book.get(gearItem('Horned Hand Rests').gearLinks.Спутники[0]).en,'Legchair')
  assert.deepEqual(gearItem('Lucky Keepsake').gearLinks.Черты,['pf/feat4505'])
  assert.equal(pfGuide.book.get(gearItem("Winder's Ring").gearLinks.Существа[0]).en,'Clockwork Spy')
})

test('У аттенюатора и маски каждая стихия или ветвь открывает своё заклинание',()=>{
  const elements=['Воздух','Земля','Огонь','Металл','Вода','Дерево']
  for(const [en,rank,labels,names] of [
    ['Gate Attenuator',1,elements,['Gust of Wind','Pummeling Rubble','Dehydrate','Thunderstrike','Snowball','Flourishing Flora']],
    ['Gate Attenuator (Greater)',5,elements,['Pressure Zone','Sand Form','Flames of Ego','Impaling Spike','Freezing Rain','Entwined Roots']],
    ["Branch Attendant's Mask",0,['Носители каскада','Изумрудные ветви','Писцы дождя','Маги бури и солнца','Узунджати'],
      ['Read Aura','Root Reading','Deep Breath','Electric Arc','Prestidigitation']]]){
    const e=gearItem(en),html=article(e.key)
    assert.deepEqual(e.itemRanks,[String(rank)])
    const keys=e.itemSpells[0][1]
    assert.equal(keys.length,names.length)
    for(const [i,label] of labels.entries()){
      const target=keys[e.spellChoices.indexOf(label)]
      assert.equal(pfGuide.book.get(target).en,names[i])
      const row=html.split('<dt>'+label+'</dt>')[1].split('</dd>')[0]
      assert.ok(row.includes('data-value="'+target+'"'))
      if(rank)assert.ok(row.includes('data-magic-rank="'+rank+'"'))
      else assert.ok(row.includes('Заговор')&&!row.includes('data-magic-rank'))
    }
  }
})

test('Условные ранги, запас перевязи и ссылки на чужие эффекты разделены',()=>{
  assert.deepEqual(gearItem('Toshigami Blossom').itemRanks,['3','5','6'])
  assert.deepEqual(gearItem('Ring of Observation (Greater)').itemRanks,['2','4'])
  assert.deepEqual(gearItem('Vial of the Immortal Wellspring').itemSpells,[[9,['pf/heal']]])
  assert.deepEqual(gearItem('Spider Chair').itemRanks,['4'])
  assert.deepEqual(gearItem('Curious Teardrop').itemRanks,['3','7','8'])
  for(const en of ['Lost Ember','Heartstone','Sihedron Medallion','Pocket Gala',"Dream Hunter's Lodge"]){
    assert.equal(gearItem(en).itemRanks,'none',en)
  }
  for(const e of gearItems({itemKind:'Перевязи храбрости'})){
    assert.equal(e.fields['Запас зарядов'],'До 2, при инвестировании 0')
    assert.equal(e.fields.Частота,'Раз в час')
    assert.equal(e.itemRanks.length,1)
  }
  assert.deepEqual(gearItem('Bravery Baldric (Greater Healthful)').itemRanks,['4'])
  assert.deepEqual(gearItem('Bravery Baldric (Restoration)').itemRanks,['2'])
})

test('У всех трёх кузниц есть таблица исходов, брелок и действие создания',()=>{
  const charm=gearItem('Essence Charm')
  for(const [grade,dc] of [['Lesser',20],['Moderate',30],['Greater',40]]){
    const forge=gearItem('Essence Forge ('+grade+')')
    assert.ok(forge.related.includes(charm.key)&&charm.related.includes(forge.key))
    assert.equal(pfGuide.book.get(forge.gearLinks.Действия[0]).en,'Craft')
    assert.ok(forge.brief.includes('СЛ '+dc+'.'))
    assert.equal(forge.fields.Применение,'1 минута, 2 часа или 1 действие')
    assert.equal(article(forge.key).match(/<tr>/g).length,9)
  }
  for(const [name,n] of [['Golden Rod Memento',4],['Motivating Treat Bag',3],['Armored Skirt',2],['Shield Augmentation',2]]){
    assert.equal(article(gearItem(name).key).match(/<tr>/g).length,n+1,name)
  }
})

const effectItems=(group,filters={},q='')=>findEntries(10,q,{group,...filters},new Set(),pfGuide)
const effectItem=en=>pfGuide.byType[10].find(e=>e.itemEffect&&e.en===en)

test('Яды и западни показывают только применимые фильтры, русские памятки и быстрые ссылки',()=>{
  for(const [group,count] of [['Яды',115],['Западни',82]]){
    const all=effectItems(group)
    assert.equal(all.length,count)
    const selectors=pfGuide.equipmentFilters(group)
    assert.deepEqual(selectors.map(f=>f[0]),['group','level','itemSave','itemConditions','itemEffect','edition','sourceBook'])
    for(const [field,,values] of selectors.slice(2,5)){
      assert.deepEqual(new Set(values),new Set(all.flatMap(e=>e[field])))
    }
    for(const e of all){
      assert.ok(e.playerNote&&e.brief.length>24&&inventory[e.key.slice(3)],e.en)
      assert.ok(!e.fields.Параметры&&!e.fields.Кости,e.en)
      const html=article(e.key)
      for(const k of Object.values(e.gearLinks||{}).flat()){
        assert.ok(e.related.includes(k)&&pfGuide.book.has(k))
        assert.equal(html.split('data-value="'+k+'"').length,2,e.en)
      }
      if(e.fields.Спасбросок)assert.ok(html.includes(e.fields.Спасбросок),e.en)
      if(e.itemEffect.includes('Базовый спасбросок'))assert.ok(e.gearLinks.Правила.includes('pf/basic-save'))
    }
  }
  assert.equal(effectItems('Яды',{itemEffect:'С отсрочкой'}).length,55)
  assert.equal(effectItems('Яды',{itemEffect:'Вирулентные'}).length,13)
  assert.equal(effectItems('Западни',{itemEffect:'Базовый спасбросок'}).length,20)
  assert.deepEqual(effectItems('Яды',{itemConditions:'Окаменение'}),[effectItem("Gorgon's Breath")])
  assert.ok(effectItems('Западни',{itemConditions:'Слепота',itemSave:'Рефлекс'}).includes(effectItem('Dust Pods')))
})

test('Карточки всех стадий и степеней успеха совпадают с таблицей эффектов',()=>{
  const contents=readFileSync(new URL('../tools/pf2_outcomes.tsv',import.meta.url),'utf8').trim().split(/\r?\n/)
  const tables=new Map()
  for(const line of contents){
    const [en,label,interval,text]=line.split('\t')
    if(!tables.has(en))tables.set(en,[])
    tables.get(en).push({label,interval,text})
  }
  const all=pfGuide.byType[10].filter(e=>e.itemEffect)
  const stages=all.filter(e=>e.itemEffect.includes('По стадиям'))
  const degrees=all.filter(e=>e.itemEffect.includes('По степеням успеха'))
  assert.equal(stages.length,106)
  assert.equal(degrees.length,44)
  assert.equal(tables.size,stages.length+degrees.length)
  for(const e of [...stages,...degrees]){
    const data=tables.get(e.en),html=article(e.key)
    assert.equal(html.match(/<tr>/g).length,data.length+1,e.en)
    assert.ok(html.indexOf('<table')<html.indexOf('id="pfLocal"'))
    if(stages.includes(e)){
      assert.ok(e.gearLinks.Правила.includes('pf/affliction'))
      assert.ok(e.gearLinks.Действия.some(k=>pfGuide.book.get(k).en==='Treat Poison'))
      assert.deepEqual(data.map(x=>+x.label),Array.from({length:data.length},(_,i)=>i+1))
    }
    for(const {label,interval,text} of data){
      const title=interval&&!e.fields.Интервал?label+' · '+interval:label
      assert.ok(e.full.includes(title+'\t'+text),e.en)
      if(e.fields.Интервал)assert.equal(interval,e.fields.Интервал)
    }
  }
})

test('Основной спасбросок отделён от дополнительных проверок и пропусков в источнике',()=>{
  const gruel=effectItem("Toiler's Gruel"),death=effectItem('Creeping Death')
  assert.deepEqual(gruel.itemSave,['Стойкость'])
  assert.match(gruel.full,/Воля СЛ 19/)
  assert.equal(death.fields['Предел длительности'],'6 раундов')
  assert.match(death.full,/3 · 2 дня\t2к6 ядом, Под контролем/)
  assert.match(effectItem('False Hope').full,/3 · —\tБез эффекта/)
  assert.equal(effectItem('Unending Itch').full.match(/1к6 ядом/g).length,5)
  assert.equal(effectItem('Unending Itch').fields.Спасбросок,'Стойкость СЛ 34')
  assert.deepEqual(effectItem('Spider Mold').itemEffect,['По стадиям','С отсрочкой'])
  assert.equal(effectItem("King's Sleep").fields['Предел длительности'],undefined)
  assert.equal(effectItem('Frenzy Oil').fields.Отсрочка,'1к6 мин.')
  assert.match(effectItem('Nethershade').full,/1\t2к6 пустотой и 2к6 ядом\n2\t3к6 пустотой и 2к6 ядом, Ослабление 1\n3\t3к6 пустотой и 3к6 ядом, Ослабление 2/)
  assert.deepEqual(effectItem('Setup Snare').itemSave,['Рефлекс','Воля'])
  assert.ok(!effectItem('Ice Slick Snare').related.includes('pf/basic-save'))
  assert.ok(effectItem('Envenomed Snare').related.includes(effectItem('Giant Wasp Venom').key))
  assert.ok(effectItem('Grasping Snare').gearLinks.Действия.includes('pf/escape'))
  assert.equal(effectItem('Toadskin Salve').linkedFields['Другие варианты'].length,2)
  assert.match(article('pf/affliction'),/после двух успехов подряд/)
})

test('СЛ и интервалы видны в поиске, сохранённом рюкзаке и на печатном листе без изменения героя',()=>{
  const e=effectItem('Frenzy Oil'),h=createPF(),id=e.key.slice(3)
  const summary='Стойкость СЛ 37 · Отсрочка 1к6 мин. · Интервал 1 раунд · Предел 6 раундов'
  assert.ok(referenceRows([e],new Set()).includes(summary))
  assert.ok(packPF(h,id,1))
  const copy=JSON.parse(JSON.stringify(h)),restored=readPF(copy),d=calculatePF(restored)
  assert.ok(editor(restored,d,{step:6}).includes(summary))
  assert.ok(sheet(restored,d,true).includes(summary))
  assert.equal(restored.bag[id],1)
  assert.deepEqual(restored,h)
})

const weapons=pfGuide.byType[10].filter(e=>e.group==='Оружие')
const weaponCard=en=>weapons.find(e=>e.en===en)
const weaponSearch=filters=>findEntries(10,'',{group:'Оружие',...filters},new Set(),pfGuide)

test('Оружие основного и расширенного набора попадает в одни и те же фильтры',()=>{
  assert.equal(weapons.length,654)
  assert.equal(weapons.filter(e=>e.indexCard&&e.playerNote).length,651)
  assert.equal(weaponSearch({level:'0'}).length,253)
  const selectors=pfGuide.equipmentFilters('Оружие')
  assert.deepEqual(selectors.map(f=>f[0]),['group','level','weaponCategory','weaponGroup','weaponTraits','weaponRunes','itemRanks','edition','sourceBook'])
  assert.deepEqual(new Set(selectors[6][2].map(([rank])=>rank)),new Set(weapons.flatMap(e=>e.itemRanks)))
  for(const [field,,values] of selectors.slice(2,6)){
    assert.deepEqual(new Set(values),new Set(weapons.flatMap(e=>e[field])))
    assert.ok(values.every(x=>x&&!/[a-z]/i.test(x)),field)
  }
  for(const list of [weaponSearch({weaponCategory:'Простое',weaponGroup:'Ножи',weaponTraits:'Быстрое',level:'0'}),
                     weaponSearch({weaponCategory:'Воинское',weaponGroup:'Мечи',weaponTraits:'Точное',level:'0'})]){
    assert.ok(list.some(e=>!e.indexCard)&&list.some(e=>e.indexCard))
  }
  assert.ok(weaponSearch({weaponGroup:'Мечи',weaponCategory:'Воинское'}).includes(entry('gear/sword')))
  for(const e of weapons){
    assert.ok(e.fields.Урон&&e.weaponCategory&&e.weaponGroup,e.name)
    assert.ok((!e.indexCard||e.playerNote)&&e.brief.length>24,e.en)
    assert.ok(e.gearLinks.Действия.includes('pf/attack')&&e.gearLinks.Правила.includes('pf/map'),e.en)
  }
})

test('Разящая руна задаёт итоговое число костей, бонус мощи остаётся отдельным',()=>{
  const matches=weaponSearch({weaponRunes:'Разящая руна'})
  assert.ok(matches.includes(weaponCard('Singing Sword')))
  assert.ok(!matches.includes(weaponCard('Ankylostar')))
  assert.equal(weaponCard('Ankylostar').fields.Урон,'3к6 дробящий')
  assert.equal(weaponCard('Searing Blade (Greater)').fields.Урон,'3к8 рубящий')
  assert.equal(weaponCard('Dazzling Shortbow').fields.Урон,'2к6 колющий')
  assert.equal(weaponCard('Singing Shortbow (Greater)').fields['Бонус атаки'],'+3')
  assert.equal(weaponCard('Gloom Blade').fields.Урон,'1к6 колющий')
  assert.equal(weaponCard('Dart Umbrella').fields.Урон,'1 колющий')
  assert.equal(weaponCard('Handwraps of Mighty Blows').fields.Урон,'1 кость безоружной атаки')
  assert.equal(weaponCard('Dragon Handwraps').fields.Урон,'4 кости безоружной атаки')
  assert.deepEqual(weaponCard('Rod of Razors').weaponRunes,[])
  assert.equal(weapons.filter(e=>e.fields['Уточнение']).length,11)
  assert.equal(weapons.filter(e=>e.fields['Второй профиль']).length,27)
  for(const e of weapons){
    const links=e.gearLinks.Руны||[]
    const grade=links.map(k=>pfGuide.book.get(k)).find(r=>r.runeSlot==='striking')?.runeGrade
    if(grade){
      assert.equal(parseInt(e.fields.Урон),grade+1,e.en)
      if(e.fields['Второй профиль'])assert.ok(e.fields['Второй профиль'].includes(' · '+(grade+1)+'к'),e.en)
    }
    for(const k of links){
      assert.equal(pfGuide.book.get(k).group,'Руны')
      assert.ok(e.related.includes(k))
      assert.equal(article(e.key).split('data-value="'+k+'"').length,2,e.en)
    }
  }
})

test('Подсказки по признакам, действия, варианты и заклинания открываются из карточки',()=>{
  assert.match(weaponCard('Greatpick').brief,/на к12.*1к12/)
  assert.match(weaponCard('Rapier').brief,/после удвоения урона добавьте 1к8/)
  assert.match(weaponCard('Bastard Sword').brief,/кость на к12/)
  assert.ok(weaponCard('Tiger Fork').gearLinks.Действия.includes('pf/grapple'))
  assert.equal(weaponCard("Dragon's Tongue").linkedFields['Другие варианты'].length,2)
  assert.deepEqual(weaponCard('Searing Blade (Greater)').itemSpells,[[9,['pf/spell1565']]])
  assert.deepEqual(weaponCard('Worldringer').itemSpells,[[1,['pf/spell2034','pf/spell1470']]])
  assert.ok(article(weaponCard('Searing Blade (Greater)').key).includes('data-magic-rank="9"'))
  assert.ok(weaponCard('Spectral Dagger').weaponRunes.includes('Руна призрачного касания'))
  assert.ok(!weaponCard('Gloom Blade').itemSpells)
})

test('Обе стороны пары доступны по одной ссылке, сменные руны не считаются постоянными',()=>{
  for(const [a,b] of [['Rime Foil','Shattered Plan'],['Grounding Spike','Polarizing Mace'],['Blood-Drinker','Fleshrender']]){
    for(const [from,to] of [[a,b],[b,a]]){
      const e=weaponCard(from),k=weaponCard(to).key
      assert.deepEqual(e.gearLinks.Пара,[k])
      assert.ok(e.related.includes(k))
      assert.equal(article(e.key).split('data-value="'+k+'"').length,2)
    }
  }
  for(const e of weapons.filter(e=>e.gearLinks['Сменные руны'])){
    for(const k of e.gearLinks['Сменные руны']){
      const rune=pfGuide.book.get(k)
      assert.equal(rune.group,'Руны')
      assert.ok(!weaponSearch({weaponRunes:rune.name}).includes(e))
      assert.equal(article(e.key).split('data-value="'+k+'"').length,2)
    }
  }
  assert.ok(weaponCard('Ouroboros Flail (Major)').gearLinks.Действия.includes('pf/escape'))
  assert.ok(weaponCard('Tentacle Cannon (Major)').gearLinks.Действия.includes('pf/grapple'))
})

test('Поиск и переход в заклинание учитывают ранг конкретного варианта и условие активации',()=>{
  const withSpells=weapons.filter(e=>e.itemSpells)
  assert.equal(withSpells.length,59)
  for(const e of withSpells){
    const html=article(e.key)
    for(const [rank,keys] of e.itemSpells){
      assert.ok(weaponSearch({itemRanks:String(rank)}).includes(e),e.en)
      for(const k of keys){
        assert.equal(pfGuide.book.get(k).type,11,e.en)
        assert.ok(e.related.includes(k))
        assert.ok(html.includes('data-value="'+k+'" data-magic-rank="'+rank+'"'),e.en)
        assert.equal(html.split('data-value="'+k+'"').length,2,e.en)
      }
    }
  }
  for(const [en,rank] of [['Blade of Four Energies',5],['Blade of Four Energies (Greater)',7]]){
    const e=weaponCard(en)
    assert.deepEqual(e.itemRanks,[String(rank)])
    assert.deepEqual(e.spellChoices,['1 · Кислота','2 · Огонь','3 · Холод','4 · Электричество'])
    assert.deepEqual(e.itemSpells[0][1].map(k=>pfGuide.book.get(k).en),['Acid Grip','Fireball','Howling Blizzard','Lightning Bolt'])
    assert.equal(e.gearLinks['Сменные руны'].length,4)
  }
  assert.deepEqual(weaponCard("Jian of Life's Duality").itemSpells,[[5,['pf/harm','pf/heal']]])
  assert.deepEqual(weaponCard("Jian of Life's Duality").spellChoices,['3 тёмных','3 светлых'])
  assert.deepEqual(weaponCard('Spark Dancer').spellChoices,['Огонь','Электричество'])
  assert.deepEqual(weaponCard('Animate Dreamer').itemRanks,['5','7'])
  for(const en of ['Blessed Reformer','Skeletal Claw','Gearblade','Alghollthu Lash'])assert.equal(weaponCard(en).itemRanks,'none',en)
})

test('Таблицы эффектов покрывают каждый бросок ровно один раз и все три стадии недугов',()=>{
  for(const [en,count] of [['Pistol of Wonder',100],['Erraticannon',8]]){
    const e=weaponCard(en),html=article(e.key)
    const ranges=e.full.split('\n').filter(s=>s.includes('\t')).slice(1)
    const rolls=ranges.flatMap(row=>{
      const [min,max=min]=row.split('\t')[0].split('–').map(Number)
      return Array.from({length:max-min+1},(_,i)=>min+i)
    })
    assert.deepEqual(rolls,Array.from({length:count},(_,i)=>i+1))
    assert.equal((html.match(/<table>/g)||[]).length,1)
    assert.equal((html.match(/<tr><td>/g)||[]).length,ranges.length)
    assert.ok(html.indexOf('pfItemTable')<html.indexOf('pfClassGear'))
  }
  const wonder=weaponCard('Pistol of Wonder')
  assert.equal(wonder.itemSpells.flatMap(([,ks])=>ks).length,17)
  assert.ok(wonder.itemSpells.find(([r])=>r===4)[1].includes('pf/spell1561'))
  const table=article(wonder.key).split('</table>')[0]
  assert.equal((table.match(/data-magic-rank=/g)||[]).length,17)
  assert.match(table,/<td>38–47<\/td><td><button [^>]+data-value="pf\/spell1561" data-magic-rank="4"/)
  for(const en of ['Alghollthu Lash','Dezullon Fountain','Lionfish Spear','Lionfish Spear (Greater)','Black Scorpion Stingmace']){
    const e=weaponCard(en)
    assert.ok(e.gearLinks.Правила.includes('pf/affliction'))
    assert.deepEqual(e.full.match(/^\d(?=\t)/gm),['1','2','3'])
  }
  assert.match(weaponCard('Lionfish Spear').brief,/раз в день.*СЛ 28/)
  assert.match(weaponCard('Lionfish Spear (Greater)').brief,/раз в час.*СЛ 31/)
})

test('Профиль из рюкзака виден при печати и не заменяет основную атаку или руны героя',()=>{
  const e=weaponCard('Singing Sword'),h=createPF()
  editPF(h,'potency',2)
  editPF(h,'striking',3)
  const before=calculatePF(h)
  assert.ok(packPF(h,e.key.slice(3),1))
  const restored=readPF(JSON.parse(JSON.stringify(h))),d=calculatePF(restored)
  assert.deepEqual(restored,h)
  assert.deepEqual(d.w,before.w)
  assert.equal(d.baseAttack,before.baseAttack)
  assert.equal(restored.striking,3)
  assert.equal(restored.potency,2)
  const summary='2к8 рубящий · Бонус к атаке +1 · Воинское · Мечи'
  for(const html of [article(e.key),referenceRows([e],new Set()),editor(restored,d,{step:6}),sheet(restored,d,true)]){
    assert.ok(html.includes(summary))
  }
})

test('У всего снаряжения есть памятки, а новые фильтры соответствуют составу каждой группы',()=>{
  const all=pfGuide.byType[10]
  assert.equal(all.length,6006)
  for(const e of all){
    assert.ok(e.brief.length>24&&(!e.indexCard||e.playerNote),e.key)
  }
  for(const [group,count,extra] of [['Боеприпасы',218,'itemRanks'],['Бомбы',171,'itemDamage']]){
    const items=effectItems(group)
    assert.equal(items.length,count)
    const filters=pfGuide.equipmentFilters(group)
    assert.deepEqual(filters.map(f=>f[0]),['group','level','itemSave','itemConditions','itemEffect',extra,'edition','sourceBook'])
    for(const [k,,values] of filters.slice(2,-2)){
      assert.deepEqual(new Set(values.map(v=>Array.isArray(v)?v[0]:v)),new Set(items.flatMap(e=>e[k])))
    }
    for(const e of items){
      assert.ok(!e.fields.Параметры&&!e.fields.Кости&&inventory[e.key.slice(3)],e.en)
      const html=article(e.key)
      for(const k of Object.values(e.gearLinks||{}).flat()){
        assert.ok(e.related.includes(k)&&pfGuide.book.has(k))
        assert.equal(html.split('data-value="'+k+'"').length,2,e.en)
      }
      for(const k of e.linkedFields?.['Другие варианты']||[]){
        const peer=pfGuide.book.get(k)
        assert.equal(peer.group,group)
        assert.ok(k!==e.key&&peer.linkedFields['Другие варианты'].includes(e.key))
      }
    }
  }
})

test('Разновидности с лечением, заклинаниями и разными стихиями не смешиваются',()=>{
  const list=effectItems('Боеприпасы',{itemEffect:'Лечение'}).sort((a,b)=>a.level-b.level)
  assert.deepEqual(list.map(e=>e.fields.Лечение),['1к4 ПЗ','3к4+3 ПЗ','5к4+7 ПЗ','7к4+10 ПЗ','8к4+11 ПЗ','10к4+14 ПЗ'])
  for(const e of list){
    assert.ok(e.brief.includes(e.fields.Лечение))
    assert.equal(e.linkedFields['Другие варианты'].length,5)
  }
  const fixed=effectItems('Боеприпасы',{itemEffect:'С заклинанием'})
  assert.equal(fixed.length,5)
  for(const e of fixed){
    const [[rank,[k]]]=e.itemSpells
    assert.equal(pfGuide.book.get(k).type,11)
    assert.ok(article(e.key).includes('data-value="'+k+'" data-magic-rank="'+rank+'"'))
  }
  for(const [rank,en] of [['2','Silencing Ammunition'],['4','Silencing Shot']]){
    assert.deepEqual(effectItems('Боеприпасы',{itemRanks:rank},'Тишина'),[effectItem(en)])
  }
  const variable=effectItems('Боеприпасы',{itemEffect:'Вмещает заклинание'})
  assert.equal(variable.length,9)
  assert.ok(variable.every(e=>e.itemRanks==='none'))
  assert.match(effectItem('Spellstrike Ammunition (Type IX)').fields.Уточнение,/10-й ранг/)
  const fire=effectItem('Elemental Ammunition (Moderate, Fire)')
  assert.deepEqual(fire.linkedFields['Другие варианты'].map(k=>pfGuide.book.get(k).en),
    ['Elemental Ammunition (Lesser, Fire)','Elemental Ammunition (Greater, Fire)'])
  assert.equal(effectItem('Depth Charge IV').linkedFields['Другие варианты'].length,6)
  assert.ok(!effectItem('Rounds (Spider Gun)').linkedFields)
  assert.deepEqual(effectItem('Singularity Ammunition').itemSave,['Стойкость','Рефлекс'])
})

test('Профиль учитывает разные виды урона, плоские значения, недуги и эффекты без урона',()=>{
  const sun=effectItem('Bottled Sunlight (Major)')
  assert.equal(sun.fields.Урон,'4к4 жизненностью + 4к4 огнём')
  assert.equal(sun.fields.Брызги,'4 жизненностью')
  for(const itemDamage of ['Огонь','Жизненность'])assert.ok(effectItems('Бомбы',{itemDamage}).includes(sun))
  const acid=effectItem('Acid Flask (Major)')
  assert.equal(acid.fields.Урон,'1 кислотой')
  assert.equal(acid.fields['Продолжительный урон'],'4к6 кислотой')
  assert.equal(acid.fields.Брызги,'4 кислотой')
  assert.equal(effectItem('Blood Bomb (Major)').fields['Продолжительный урон'],'6к6 кровотечением')
  assert.deepEqual(effectItem('Pernicious Spore Bomb (Major)').itemDamage,['Яд','Колющий'])
  assert.deepEqual(effectItem('Bioluminescence Bomb').itemSave,['Рефлекс','Стойкость'])
  const noDamage=effectItems('Бомбы',{itemDamage:'Без урона'})
  assert.equal(noDamage.length,5)
  for(const e of noDamage)assert.ok(!e.fields.Урон&&!e.fields.Брызги&&!e.fields['Продолжительный урон'])
  const disease=effectItem('Blightburn Bomb (Greater)')
  assert.deepEqual(effectItems('Бомбы',{itemEffect:'Недуг',itemConditions:'Истощение',level:'20'}),[disease])
  assert.equal(disease.fields.Спасбросок,'Стойкость СЛ 43')
  assert.equal(disease.fields['Бонус атаки'],'+3')
  assert.match(disease.fields.Уточнение,/\+2/)
  assert.equal((article(disease.key).match(/<tr><td>/g)||[]).length,5)
  assert.ok(disease.gearLinks.Правила.includes('pf/affliction'))
})

test('Рюкзак и печатный лист показывают лечение и раздельный урон без изменения ПЗ героя',()=>{
  const h=createPF()
  h.damage=3
  for(const en of ['Life Shot (True)','Acid Flask (Major)','Bolts'])assert.ok(packPF(h,effectItem(en).key.slice(3),1))
  const restored=readPF(JSON.parse(JSON.stringify(h))),d=calculatePF(restored)
  assert.deepEqual(restored,h)
  assert.equal(inventory[effectItem('Bolts').key.slice(3)][2],10)
  for(const html of [editor(restored,d,{step:6}),sheet(restored,d,true)]){
    assert.ok(html.includes('Лечение при попадании · 10к4+14 ПЗ'))
    assert.ok(html.includes('Брызги 4 кислотой · Продолжительный урон 4к6 кислотой'))
    assert.ok(html.includes('1 × 10'))
  }
  assert.equal(restored.damage,3)
})

test('all player titles are localized and authored summaries keep stable pack identifiers',()=>{
  assert.equal(rows.length,16081)
  assert.equal(new Set(rows.map(([id])=>id)).size,rows.length)
  for(const e of pfGuide.book.values()){
    if(e.scope==='Игрокам'&&/[a-z]/i.test(e.name))assert.match(e.name,/[а-яё]/i,e.key)
  }
  for(const [id,en,name,note] of rows){
    const e=entry(id)
    assert.equal(e.scope,'Игрокам',id)
    assert.equal(e.name,name,id)
    assert.equal(e.packName,en,id)
    assert.equal(e.en,en,id)
    if(e.type===13)assert.match(e.brief,/[а-яё]{3,}/i)
    else assert.equal(e.brief,note,id)
    for(const text of [e.brief,e.detail,...Object.values(e.fields)]){
      assert.doesNotMatch(String(text).replace(/d\d+/g,''),/[a-z]|@UUID|<|>|\[\[/i,id)
    }
    if(e.type===12||e.type===8&&!['Особая','Мифическая'].includes(e.group))assert.equal(abilities[id][0],name)
    if(e.type===10)assert.ok(inventory[id])
    if(e.type===11)assert.equal(spells[id].name,name)
    if(e.type===6)assert.equal(backgrounds[id].name,name)
  }
})

test('GM titles retain pack IDs and original names for both searches, including tier variants',()=>{
  const titles=readFileSync(new URL('../tools/pf2_gm.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).map(line=>line.split('\t'))
  assert.equal(new Set(titles.map(([id])=>id)).size,4381)
  for(const [id,en,name] of titles){
    const card=entry(id)
    assert.equal(card.scope,'Ведущему',id)
    assert.equal(card.en,en,id)
    assert.equal(card.name,name,id)
  }
  for(const card of pfGuide.book.values()){
    if(card.scope==='Ведущему'&&/[a-z]/i.test(card.name))assert.match(card.name,/[а-яё]/i,card.key)
  }
  for(const [type,en,ru] of [[19,'Ghost','Призрак'],[21,'A Broken Promise','Нарушенное обещание'],[22,'Shadow Touch','Касание тени'],[23,'A Devil Comes Calling','Дьявол наносит визит']]){
    const expected=titles.filter(([id,label])=>entry(id).type===type&&label.includes(en)&&entry(id).name.includes(ru))
    assert.ok(expected.length>=(type===21?2:1),en)
    for(const term of [en,ru]){
      const results=new Set(search(type,term).map(e=>e.key))
      for(const [id] of expected)assert.ok(results.has('pf/'+id),term+' '+id)
    }
  }
})

test('English and Russian searches find the same cards including homonyms and companion entries',()=>{
  for(const [type,en] of [[10,'Contract Blade'],[12,'Contract Blade'],[11,'Theatrical Throwdown'],[8,'Theatrical Throwdown'],[17,'Unicorn'],[13,'Fey Sidekick']]){
    const id=idOf(en,type),card=entry(id)
    for(const term of [en,card.name])assert.ok(search(type,term).some(e=>e.key===card.key),term)
  }
  assert.equal(animals[idOf('Unicorn')][0],'Единорог')
  assert.equal(entry(idOf('Turnip Lantern')).fields['Цель'],undefined)
  assert.match(entry(idOf('Shadow Chaser')).fields['Скорость'],/Плавание 40/)
  assert.match(entry(idOf('Fey Sidekick')).fields['Стоимость'],/ранг ритуала/)
  assert.match(article(entry(idOf('Bottle Memory')).key),/отрезок длительностью до часа/)
})

test('first-level choices show the rule and requirement inline and survive export',()=>{
  const heritage=idOf('Grimple Gremlin'),feat=idOf('Gremlin Flight')
  const h=build({ancestry:'gremlin',heritage,ancestryFeat:feat,background:idOf('Borderborn')})
  assert.equal(peoples.gremlin.heritages[heritage].name,entry(heritage).name)
  assert.equal(h.ancestryFeat,feat)
  const d=calculatePF(h),html=editor(h,d,{step:0})
  assert.ok(html.includes(entry(heritage).brief))
  assert.ok(html.includes(entry(feat).brief))
  assert.match(html,/Гремлин-гримпл или ханивер/)
  assert.ok(editor(h,d,{step:1}).includes(entry(h.background).brief))
  assert.ok(sheet(h,d).includes(entry(heritage).brief))
  assert.deepEqual(readPF(JSON.parse(JSON.stringify(h))),h)
})

test('versatile pack heritages unlock their level-one feats by trait while keeping save IDs',()=>{
  for(const [id,v] of Object.entries(versatileHeritages).filter(([id])=>id.startsWith('db/'))){
    const h=build({heritage:id})
    const matching=Object.entries(abilities).filter(([,f])=>f[1]===1&&f[2]==='Народ'&&f[3].includes(v.en.toLowerCase()))
    assert.ok(matching.length,v.name)
    if(v.en==='Fadrim')assert.equal(matching.length,5)
    for(const [key] of matching)assert.ok(v.feats[key],key)
    const first=matching.find(([k])=>calculatePF(h).feats[k])[0]
    editPF(h,'ancestryFeat',first)
    assert.equal(readPF(h).ancestryFeat,first)
  }
  const heritage=idOf('Fadrim')
  assert.equal(calculatePF(build({heritage})).vision,'Сумеречное зрение')
  assert.equal(calculatePF(build({ancestry:'elf',heritage})).vision,'Ночное зрение')
})

test('heritage size, HP and swim speed agree with the notes and revert after a switch',()=>{
  const h=build({ancestry:'gremlin',heritage:idOf('Mitflit Gremlin')})
  assert.equal(h.size,'Небольшой')
  const before=calculatePF(h)
  assert.equal(before.folkHP,8)
  editPF(h,'heritage',idOf('Haniver Gremlin'))
  assert.equal(h.size,'Крошечный')
  assert.equal(calculatePF(h).hp,before.hp-2)
  assert.equal(calculatePF(h).swim,10)
  const bugbear=build({ancestry:'bugbear',heritage:idOf('Towering Bugbear')})
  assert.equal(bugbear.size,'Большой')
  editPF(bugbear,'heritage',idOf('Murd Bugbear'))
  assert.equal(bugbear.size,'Средний')
  assert.equal(calculatePF(bugbear).swim,10)
  assert.equal(calculatePF(build({ancestry:'nymph',heritage:idOf('Oceanid Nymph')})).swim,15)
})

test('all 547 backgrounds have offline notes and the same skill and feat choices in both views',()=>{
  const entries=Object.entries(backgrounds)
  assert.equal(entries.length,547)
  let paired=0,independent=0
  for(const [background,b] of entries){
    const e=entry(b.ref||'origin/'+background)
    assert.match(e.brief,/[а-яё]{3,}/i,background)
    if(!b.ref)continue
    assert.equal(e.playerNote,true,e.en)
    for(const skill of [...b.trained,...(b.choice||[])])assert.ok(e.training.includes(skill),e.en)
    if(b.skillGrants)paired++
    if(b.featOptions)independent++
    if(!b.skillGrants&&!b.featOptions)continue
    for(const originSkill of b.choice||['']){
      for(const [originFeat] of b.featOptions||[['']]){
        const h=build({background,originSkill,originFeat})
        const chosen=b.skillGrants?.[originSkill]?.[0]||originFeat
        assert.ok(e.related.includes('pf/'+chosen),e.en)
        const lines=calculatePF(h).b.lines
        assert.deepEqual(lines.map(x=>x[2]).sort(),[...b.grants.map(x=>x[0]),chosen].sort(),e.en)
        assert.deepEqual(readPF(JSON.parse(JSON.stringify(h))),h,e.en)
      }
    }
  }
  assert.deepEqual([paired,independent],[22,12])
  const background=idOf('Stargazer',6),h=build({background,originSkill:'Природа'}),d=calculatePF(h)
  assert.ok(search(6,'с точностью до часа').some(e=>e.key==='pf/'+background))
  assert.equal(d.b.lines[0][0],'Уверенность · Природа')
  assert.equal(d.checks.find(c=>c.key==='Природа').assurance,13)
  for(const html of [editor(h,d,{step:1}),sheet(h,d),sheet(h,d,true)]){
    assert.ok(html.includes(entry(background).brief))
    assert.ok(html.includes('Уверенность · Природа'))
    assert.ok(!html.includes('Знание · Знания астрономии'))
  }
  editPF(h,'originSkill','Оккультизм')
  assert.equal(calculatePF(h).b.lines[0][0],'Уверенность · Оккультизм')
})

test('background grants follow the chosen skill and cannot be injected from a save',()=>{
  const h=build({background:idOf('Child Of Notoriety',6),originSkill:'Запугивание'})
  assert.equal(h.originLore,'Преступный мир')
  assert.equal(calculatePF(h).b.lines[0][2],'glare')
  editPF(h,'originSkill','Дипломатия')
  assert.equal(h.originLore,'Генеалогия')
  assert.equal(calculatePF(h).b.lines[0][2],'talent5155')
  editPF(h,'background',idOf('Professional Letter Writer',6))
  assert.ok(h.craft)
  editPF(h,'originFeat','talent5181')
  assert.equal(h.craft,'')
  const copy=readPF({...h,originFeat:'tough',originSkill:'__proto__',originTerrain:'Леса',originLore3:'Тайна',waterOnly:true})
  assert.equal(copy.originFeat,'talent5216')
  assert.deepEqual([copy.originSkill,copy.originTerrain,copy.originLore3,copy.waterOnly],['','','',false])
  editPF(h,'background',idOf('Alloysmith',6))
  assert.equal(h.originFeat,'')
  assert.equal(readPF({...h,craft:'Алхимия'}).craft,'Кузнечное дело')
  editPF(h,'background',idOf('Aeronaut',6))
  assert.equal(calculatePF(h).b.lines[0][0],'Уверенность · Знание · '+h.originLore)
  editPF(h,'background',idOf('Reputation Seeker',6))
  editPF(h,'originLore','Джунгли')
  assert.equal(calculatePF(h).b.lines[0][0],'Знаток местности · Леса')
  editPF(h,'background',idOf('Brevic Noble',6))
  editPF(h,'originSkill','Выживание')
  editPF(h,'originTerrain','Подземелья')
  assert.equal(h.originLore,'Охота')
  assert.equal(h.originTerrain,'Водоёмы')
  editPF(h,'originSkill','Общество')
  assert.equal(h.originTerrain,'')
  assert.equal(h.originLore,'Торговля')
  assert.equal(calculatePF(h).b.lines[0][2],'talent5181')
})

test('simultaneous background Lore grants split the old combined rank only once',()=>{
  for(const [en,total] of [['Hookclaw Digger',2],['Ruby Phoenix Fanatic',3],['Undercover Lotus Guard',2]]){
    const background=idOf(en,6),b=backgrounds[background],old='Знание · '+b.legacyLore
    const h=build({background,level:3})
    const saved={...h,originLore:b.legacyLore,increases:{3:old}}
    const copy=readPF(saved),d=calculatePF(copy)
    assert.equal(d.b.lores.length,total)
    assert.equal(copy.increases[3],'Знание · '+b.lore[0])
    assert.deepEqual(d.b.lores.map(name=>d.checks.find(c=>c.key==='Знание · '+name).rank),total===3?[2,1,1]:[2,1])
    assert.equal(saved.increases[3],old)
    assert.deepEqual(readPF(copy),copy)
  }
  const h=build({background:idOf('Concordance Researcher',6)})
  editPF(h,'originLore','План Дерева')
  const restored=readPF({...h,originLore2:h.originLore,originLore4:'Лишнее'})
  assert.equal(new Set(calculatePF(restored).b.lores).size,4)
  editPF(h,'background',idOf('Time Traveler',6))
  for(const [i,key] of ['originLore','originLore2','originLore3'].entries())editPF(h,key,'Эпоха '+i)
  assert.deepEqual(calculatePF(readPF(h)).b.lores,['Эпоха 0','Эпоха 1','Эпоха 2'])
})

test('optional boosts and Toughness from a background apply once and stay tied to that background',()=>{
  const h=build({background:idOf('Song of the Deep',6)})
  assert.equal(h.origin.length,1)
  editPF(h,'waterOnly',1)
  assert.equal(readPF(h).origin.length,2)
  editPF(h,'background',idOf('The Hunted',6))
  assert.equal(h.waterOnly,false)
  assert.ok(readPF({...h,origin:[1,0]}).origin.every(i=>[1,2,4].includes(i)))
  const a=build({background:idOf('Shielded Fortune',6),level:5,heritage:'versatile',general:'tough'})
  assert.notEqual(a.general,'tough')
  const d=calculatePF(a)
  assert.equal(d.features.filter(x=>x[2]==='tough').length,1)
  assert.equal(recoveryDC(a),9)
  const b=build({background:idOf('Energy Scarred',6),level:5,heritage:'versatile'})
  assert.deepEqual(a.origin,b.origin)
  assert.equal(d.hp,calculatePF(b).hp+5)
  editPF(b,'background',idOf('Saved by Clockwork',6))
  const clockwork=calculatePF(b)
  assert.equal(clockwork.checks.find(c=>c.key==='Инициатива · Внимание').bonus,clockwork.perception+2)
})

test('old background Lore retains rank, Assurance and related choices without rewriting custom Lore',()=>{
  const current='Знание · Первый мир',old='Знание · First World Lore',background=idOf('Borderborn')
  const h=build({profession:'rogue',level:2,background,expert:current,skillFeat:'Уверенность · '+current,secondSkill:'Автоматическое знание'})
  const legacy={...h,originLore:'First World Lore',expert:old,skillFeat:'Уверенность · '+old}
  const copy=readPF(legacy)
  assert.equal(copy.expert,current)
  assert.equal(copy.skillFeat,'Уверенность · '+current)
  assert.equal(copy.secondSkill,'Автоматическое знание')
  assert.equal(legacy.expert,old)
  const fighter=build({level:3,background,'increases.3':current})
  const input={...fighter,originLore:'First World Lore',increases:{3:old}}
  const restored=readPF(input)
  assert.equal(restored.increases[3],current)
  assert.equal(input.increases[3],old)
  assert.equal(calculatePF(restored).checks.find(c=>c.key===current).rank,2)
  assert.deepEqual(readPF(restored),restored)
  const personal=build({'trained.0':old})
  assert.ok(readPF({...personal,trained:[old,...personal.trained.slice(1)]}).trained.includes(old))
})

test('inventory links, pack cost and light Bulk totals survive an offline round trip',()=>{
  const h=createPF(),id=idOf('Magic Mushroom (Bigger)'),start=calculatePF(h)
  assert.match(article(entry(id).key),/одурманенность 3/)
  for(let n=0;n<11;n++)assert.ok(packPF(h,id,1))
  const restored=readPF(h),d=calculatePF(restored)
  assert.equal(restored.bag[id],11)
  assert.equal(start.gold-d.gold,176)
  assert.equal(d.bulk,start.bulk+1)
  for(const html of [editor(restored,d,{step:6}),sheet(restored,d),sheet(restored,d,true)]){
    assert.match(html,/Волшебный гриб роста/)
    assert.match(html,/Нагрузка 1 \+ 1Л/)
    assert.ok(html.includes(entry(id).key))
  }
})
