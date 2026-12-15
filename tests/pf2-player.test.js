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
import {article,referenceRows} from '../views.js'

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
  assert.ok(html.includes('3 ур. · Общая · ◆ · '+entry(grit).brief))
  assert.ok(html.includes('4 ур. · Навык · 1 действие · '+entry('medicine').brief))
  assert.equal(restored.secondSkill,'Сшивание плоти')
  const extra=idOf('Different Worlds')
  const human=build({heritage:'versatile',general:extra})
  assert.equal(readPF(human).general,extra)
  assert.ok(editor(human,calculatePF(human),{step:0}).includes(entry(extra).brief))
})

test('all abilities have offline notes and can be filtered by kind or searched by effect',()=>{
  assert.equal(pfGuide.byType[9].length,940)
  const counts={'Класс':866,'Народ':56,'Мифическое призвание':18}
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
  assert.equal(cards.length,377)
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
  const counts={Посохи:198,Жезлы:120,Свитки:10,Гримуары:62,Катализаторы:87}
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
        if(!keys.length)assert.match(e.en,/^Magic Wand |^Scroll of |^Wand of Choking Mist \(4th-Rank\)$/)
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
  assert.deepEqual([ranked,cantrips,references],[1914,209,127])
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

test('all player titles are localized and authored summaries keep stable pack identifiers',()=>{
  assert.equal(new Set(rows.map(([id])=>id)).size,11033)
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
