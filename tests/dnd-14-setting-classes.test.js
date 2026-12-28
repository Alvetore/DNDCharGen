import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate14,create14,read14,change14,rest14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {guide14} from '../dnd-14-book.js'
import {races14,backgrounds14} from '../dnd-14-origins.js'
import {cast14,methods14,rollsFor14,spellById14} from '../dnd-14-magic.js'
import {shopRows14} from '../dnd-14-views.js'
import {article} from '../views.js'
import {dndGuide,findEntries} from '../book.js'
import {importFile,toLss} from '../lss.js'

const branches={
  barbarian:['battlerager'],fighter:['banneret','echo-knight'],wizard:['chronurgy','graviturgy'],
  cleric:['arcana'],warlock:['undying'],monk:['long-death'],paladin:['crown']
}
const cls=id=>classes14.find(c=>c.id===id)
const index=(job,tag)=>cls(job).sub.findIndex(s=>s.id===tag)
const race=id=>races14.findIndex(r=>r.id===id)
const bg=id=>backgrounds14.findIndex(b=>b.id===id)
const hero=(job,tag,level,extra={})=>read14({...create14(),name:'Тест',race:race('human'),bg:bg('soldier'),
  level,path:Array(level).fill(job),subclasses:{[job]:index(job,tag)},...extra})
const source=(d,id=d.c.id)=>d.magic.sources.find(s=>s.id===id)
const group=(d,key)=>d.magic.groups.find(g=>g.key===key)
const search=(type,q,filters={})=>findEntries(type,q,filters,new Set(),guide14)
const card=key=>guide14.book.get(key)
const load=file=>importFile(JSON.stringify(file)).hero
function external(h){
  const file=toLss(h)
  assert.deepEqual(load(file),h)
  delete file.forge14
  return load(file)
}

test('SCAG and EGW append nine subclasses without shifting earlier class and feature keys',()=>{
  const sizes=[7,7,8,11,7,12,7,8,7,9,7,7,4]
  for(const [i,c] of classes14.entries()){
    const additions=c.sub.slice(sizes[i],sizes[i]+(branches[c.id]?.length||0))
    assert.deepEqual(additions.map(s=>s.id),branches[c.id]||[])
    for(const s of additions){
      const key='14/sub/'+c.id+'/'+(c.sub.indexOf(s)+1)
      const entry=card(key)
      assert.equal(entry.source,c.url+'#'+s.anchor)
      assert.equal(entry.bookCode,s.source)
      assert.ok(!dndGuide.book.has(key))
      assert.equal(search(6,s.en)[0],entry)
      assert.equal(search(6,s.name)[0],entry)
      assert.equal(entry.related.length,s.features.length)
      for(const [n,k] of entry.related.entries()){
        assert.equal(card(k).name,s.features[n][1])
        assert.equal(card(k).source,entry.source)
        assert.equal(card(k).bookCode,s.source)
      }
      const h=hero(c.id,s.id,20)
      assert.equal(calculate14(external(h)).sub,s,s.id)
    }
  }
  assert.equal(search(6,'',{bookCode:'EGW'}).length,3)
  assert.equal(search(6,'',{bookCode:'SCAG'}).length,6)
  assert.equal(search(7,'',{bookCode:'EGW'}).length,15)
  assert.equal(search(7,'',{bookCode:'SCAG'}).length,37)
  assert.equal(search(6,'Баннерет')[0].name,'Рыцарь Пурпурного дракона')
})

test('both Wildemount traditions unlock dunamancy from wizard 2 without a permission override or extra slots',()=>{
  for(const tag of branches.wizard){
    const h=hero('wizard',tag,2,{choices:{'egwSpells.wizard':'Без дюнамантии'},picks:{wizard_book:['gift-of-alacrity']}})
    const d=calculate14(h)
    assert.equal(d.choices.some(c=>c.key==='egwSpells.wizard'),false)
    assert.equal(group(d,'wizard_book').max,8)
    assert.deepEqual(group(d,'wizard_book').pool.filter(s=>s.source==='EGW').map(s=>s.id),['gift-of-alacrity','magnify-gravity'])
    assert.equal(group(d,'wizard_cantrips').pool.filter(s=>s.source==='EGW').length,1)
    assert.equal(source(d).spells.length,0)
    assert.equal(group(calculate14(external(h)),'wizard_book').selected[0].id,'gift-of-alacrity')
    const entry=search(6,tag==='chronurgy'?'Хронургия':'Гравитургия')[0]
    assert.equal(entry.name,d.sub.name)
    assert.equal(Object.values(entry.linkedFields).flat().length,15)
    change14(h,d,'sub.wizard',String(index('wizard','evocation')))
    assert.equal(group(calculate14(h),'wizard_book').selected.length,0)
    const early=calculate14(hero('wizard',tag,1))
    assert.ok(!group(early,'wizard_book').pool.some(s=>s.source==='EGW'))
  }
  const d=calculate14(hero('wizard','chronurgy',6))
  assert.equal(d.initiative,d.checks[1]+d.mods[3])
  assert.equal(d.resources.find(r=>r.key==='chronalShift').max,2)
  assert.equal(d.resources.find(r=>r.key==='stasis').max,Math.max(1,d.mods[3]))
  assert.ok(!d.resources.some(r=>r.key==='abeyance'))
})

test('domain, oath and patron link the correct five pairs and learn them at the class milestones',()=>{
  for(const [job,tag,levels] of [['cleric','arcana',[1,3,5,7,9]],['warlock','undying',[1,3,5,7,9]],['paladin','crown',[3,5,9,13,17]]]){
    const s=cls(job).sub[index(job,tag)]
    const feature=card(search(6,s.en)[0].related[0])
    const links=Object.values(feature.linkedFields)
    assert.equal(links.length,5)
    assert.deepEqual(links.flat().map(k=>card(k).spell.en),s.spells)
    for(const [i,level] of levels.entries()){
      const d=calculate14(hero(job,tag,level)),src=source(d)
      const pair=links[i].map(k=>card(k).spell.id)
      assert.ok(pair.every(id=>article(feature.key).includes('14/spells/'+id)))
      if(job==='warlock'){
        assert.deepEqual(src.spells.map(r=>r.spell.id),['spare-the-dying'])
        assert.ok(pair.every(id=>group(d,'warlock_known').pool.includes(spellById14.get(id))))
      }else{
        assert.equal(src.spells.length,2*(i+1))
        assert.ok(src.spells.every(r=>r.fixed))
        assert.ok(!group(d,job+'_prepared').pool.some(sp=>pair.includes(sp.id)))
      }
    }
  }
  const crown=calculate14(hero('paladin','crown',20))
  assert.equal(crown.resources.filter(r=>r.name==='Возвышенный чемпион').length,1)
})

test('Arcana Domain picks wizard cantrips and four mastery spells as cleric spells outside the preparation budget',()=>{
  const picks={cleric_bonus:['fire-bolt','mage-hand'],cleric_arcana6:['disintegrate'],cleric_arcana7:['teleport'],
    cleric_arcana8:['maze'],cleric_arcana9:['wish'],cleric_prepared:['bless']}
  const early=calculate14(hero('cleric','arcana',16,{picks}))
  assert.equal(group(early,'cleric_arcana6'),undefined)
  const h=hero('cleric','arcana',17,{picks})
  for(const after of [h,external(h)]){
    const d=calculate14(after)
    assert.ok(d.prof.trained.includes('Тайная магия'))
    assert.equal(group(d,'cleric_bonus').max,2)
    assert.equal(group(d,'cleric_prepared').max,17+d.mods[4])
    for(const [key,ids] of Object.entries(picks))assert.deepEqual(group(d,key).selected.map(s=>s.id),ids,key)
    for(const level of [6,7,8,9]){
      const g=group(d,'cleric_arcana'+level)
      assert.equal(g.max,1)
      assert.ok(g.pool.every(s=>s.level===level&&s.classes.includes('wizard')))
    }
    assert.equal(rollsFor14(d,source(d),spellById14.get('fire-bolt'))[0].bonus,d.mods[4])
    assert.equal(rollsFor14(d,source(d),spellById14.get('guidance'))[0].bonus,0)
  }
})

test('Totem Warrior offers six SCAG alternatives at separate levels and applies the selected elk and tiger benefits',()=>{
  const choices={spirit:'Лось',aspect:'Тигр',attune:'Тигр','skill.tiger.0':'Акробатика','skill.tiger.1':'Скрытность'}
  const h=hero('barbarian','totem',14,{choices,rage:10})
  const d=calculate14(h)
  assert.equal(d.speed,d.origin.speed+25)
  assert.ok(d.prof.trained.includes('Акробатика')&&d.prof.trained.includes('Скрытность'))
  assert.equal(d.choices.filter(g=>g.options.includes('Тигр')&&g.options.includes('Лось')).length,3)
  assert.equal(calculate14({...h,rage:0}).speed,d.origin.speed+10)
  assert.equal(calculate14({...h,armor:'plate-armor',bag:{'plate-armor':1}}).speed,d.origin.speed)
  assert.equal(calculate14(hero('barbarian','totem',5,{choices})).selected.aspect,undefined)
  const parent=card('14/sub/barbarian/2')
  const options=Object.values(parent.linkedFields).flat()
  assert.equal(options.length,6)
  assert.ok(options.every(k=>card(k).bookCode==='SCAG'))
  for(const key of options){
    const ability=parent.related.find(k=>card(key).name.startsWith(card(k).name))
    assert.ok(card(ability).linkedFields['Варианты из SCAG'].includes(key))
  }
})

test('spiked armor is wearable and the campaign restriction leaves dwarf and duergar characters available',()=>{
  const item=search(2,'Spiked Armor',{bookCode:'SCAG'})[0]
  assert.equal(item.key,'14/gear/spiked-armor')
  assert.equal(item.related[0],search(6,'Path of the Battlerager')[0].key)
  for(const ancestry of ['dwarf','duergar','human']){
    const h=hero('barbarian','battlerager',3,{race:race(ancestry),armor:'spiked-armor',bag:{'spiked-armor':1},shield:'off'})
    const d=calculate14(h)
    assert.equal(d.worn.price,75)
    assert.equal(d.worn.weight,45)
    assert.equal(d.worn.stealth,true)
    assert.equal(d.ac,14+Math.min(2,d.mods[1]))
    assert.match(shopRows14(d,{queryFilter:'armor',query:'шипованный'}),/Купить · Шипованный доспех/)
    assert.equal(d.warnings.some(w=>w.includes('Забытых Королевствах')),ancestry==='human')
  }
})

test('Banneret expertise and Echo Knight uses depend on fighter level, not total level',()=>{
  const trained=calculate14(hero('fighter','banneret',7,{bg:bg('noble')}))
  assert.equal(trained.skillBonus['Убеждение'],trained.mods[5]+2*trained.pb)
  assert.equal(trained.prof.picks.find(p=>p.key==='skill.banneret').options.length,4)
  const fresh=calculate14(hero('fighter','banneret',7))
  assert.ok(fresh.prof.trained.includes('Убеждение'))
  assert.equal(fresh.prof.picks.some(p=>p.key==='skill.banneret'),false)
  const h=hero('fighter','echo-knight',10,{path:[...Array(9).fill('fighter'),'wizard']})
  const d=calculate14(h)
  assert.equal(d.resources.find(r=>r.key==='unleash').max,Math.max(1,d.mods[2]))
  assert.ok(!d.resources.some(r=>r.key==='shadowMartyr'))
  assert.equal(calculate14(hero('fighter','echo-knight',10)).resources.find(r=>r.key==='shadowMartyr').reset,'short')
})

test('all 118 DnD.su subclasses resolve by both names and share exact source anchors with their features',()=>{
  const urls=new Set()
  for(const c of classes14)for(const [i,s] of c.sub.entries()){
    const e=card('14/sub/'+c.id+'/'+(i+1))
    assert.ok(s.en&&s.anchor)
    assert.equal(e.source,c.url+'#'+s.anchor)
    assert.equal(search(6,s.en)[0],e,s.en)
    assert.equal(search(6,s.name)[0],e,s.name)
    assert.equal(search(6,s.en,{job:c.name,bookCode:s.source})[0],e)
    assert.ok(!dndGuide.book.has(e.key))
    assert.equal(e.related.length,s.features.length)
    for(const k of e.related)assert.equal(card(k).source,e.source,k)
    urls.add(e.source)
  }
  assert.equal(urls.size,118)
  assert.ok(urls.has('https://dnd.su/class/91-fighter/#archetype.eldritch-knigh'))
  assert.ok(urls.has('https://dnd.su/class/99-rogue/#archetype.assasin'))
})

test('the eight remaining entries append after the existing 110 and survive both local exchange formats',()=>{
  const prior=[8,7,10,13,7,13,8,9,8,9,7,7,4]
  const added={barbarian:'giant',bard:'spirits',cleric:'death',warlock:'undead',monk:'ascending-dragon',
    paladin:'oathbreaker',ranger:'drakewarden',sorcerer:'lunar-sorcery'}
  for(const [i,c] of classes14.entries()){
    const tag=added[c.id]
    assert.deepEqual(c.sub.slice(prior[i]).map(s=>s.id),tag?[tag]:[])
    if(tag)assert.equal(calculate14(external(hero(c.id,tag,20))).sub.id,tag)
  }
  for(const [code,n] of Object.entries({BPGG:5,VRGR:10,FTD:11,DMG:14,SDQ:6}))
    assert.equal(search(7,'',{bookCode:code}).length,n)
})

test('Spirits offers Guidance and all twelve Tales from Beyond in one offline card',()=>{
  const e=search(6,'College of Spirits')[0]
  const tale=e.related.map(card).find(x=>x.name==='Истории с того света')
  assert.equal(Object.keys(tale.fields).length,12)
  for(let n=1;n<=12;n++){
    const text=tale.fields['Бросок '+n]
    assert.ok(text.length>35&&article(tale.key).includes(text))
  }
  assert.equal(source(calculate14(hero('bard','spirits',2))).spells.length,0)
  const d=calculate14(hero('bard','spirits',3))
  assert.equal(source(d).spells[0].spell.id,'guidance')
  assert.equal(group(d,'bard_cantrips').max,2)
})

test('DMG spell pairs are always prepared, Undead expands the pact list, and Reaper grants one necromancy cantrip',()=>{
  for(const [job,tag] of [['cleric','death'],['paladin','oathbreaker'],['warlock','undead']]){
    const levels=job==='paladin'?[3,5,9,13,17]:[1,3,5,7,9]
    const sub=cls(job).sub[index(job,tag)]
    const links=card(search(6,sub.en)[0].related[0]).linkedFields
    assert.deepEqual(Object.values(links).flat().map(k=>card(k).spell.en),sub.spells)
    for(const [i,n] of levels.entries()){
      const d=calculate14(hero(job,tag,n)),list=sub.spells.slice(0,2*i+2)
      if(job==='warlock'){
        assert.deepEqual(d.casters[0].expanded,list)
        assert.equal(source(d).spells.length,0)
        assert.ok(list.every(en=>group(d,'warlock_known').pool.some(s=>s.en===en)))
      }else{
        assert.equal(source(d).spells.length,list.length)
        assert.ok(source(d).spells.every(r=>r.fixed&&list.includes(r.spell.en)))
      }
    }
  }
  const h=hero('cleric','death',1,{picks:{cleric_reaper:['chill-touch']}})
  for(const data of [h,external(h)]){
    const d=calculate14(data),g=group(d,'cleric_reaper')
    assert.ok(d.prof.arms.includes('Воинское оружие'))
    assert.deepEqual(g.selected.map(s=>s.id),['chill-touch'])
    assert.equal(g.max,1)
    assert.ok(g.pool.every(s=>s.school==='Некромантия'&&!s.level&&s.classes.length))
    assert.equal(group(d,'cleric_cantrips').max,3)
  }
  const pact=calculate14(hero('warlock','undead',10))
  assert.ok(pact.wards.resist.includes('Некротический'))
  assert.equal(pact.resources.find(r=>r.key==='formOfDread').max,pact.pb)
})

test('Lunar Sorcery learns all three phases, and only the active one offers its free cast',()=>{
  const e=search(6,'Lunar Sorcery')[0]
  const fields=Object.values(card(e.related[0]).linkedFields)
  assert.deepEqual(fields.map(list=>list.length),[5,5,5])
  for(const n of [1,2,3,5,7,9,20]){
    const d=calculate14(hero('sorcerer','lunar-sorcery',n))
    const expected=['14/spells/sacred-flame',...fields.flatMap(list=>list.slice(0,Math.ceil(n/2)))]
    assert.deepEqual(source(d).spells.map(r=>'14/spells/'+r.spell.id).sort(),expected.sort())
    assert.ok(!group(d,'sorcerer_known').pool.some(s=>expected.includes('14/spells/'+s.id)))
  }
  for(const level of [5,6]){
    const h=hero('sorcerer','lunar-sorcery',level)
    const free=id=>{
      const d=calculate14(h),row=source(d).spells.find(r=>r.spell.id===id)
      const methods=methods14(d,row)
      assert.ok(methods.some(m=>m.key==='slot1'))
      return methods.find(m=>m.key===row.daily)?.key
    }
    assert.ok(!free('ray-of-sickness'))
    const key=free('shield')
    assert.ok(key&&cast14(h,calculate14(h),'sorcerer','shield',key))
    assert.ok(!free('shield')&&!h.spent.slot1)
    change14(h,calculate14(h),'choice.lunarPhase','Новолуние')
    assert.equal(!!free('ray-of-sickness'),level>=6)
    assert.ok(!free('shield'))
    rest14(h,calculate14(h),true)
    assert.ok(free('ray-of-sickness'))
    assert.equal(calculate14(external(h)).selected.lunarPhase,'Новолуние')
  }
})

test('giant and dragon training grants the correct language, cantrip and level-dependent resources',()=>{
  const h=hero('barbarian','giant',3,{picks:{barbarian_giant:['druidcraft']}})
  const giant=calculate14(h)
  assert.ok(giant.prof.languages.includes('Великаний'))
  assert.equal(source(giant).stat,4)
  assert.equal(group(giant,'barbarian_giant').selected[0].id,'druidcraft')
  assert.equal(calculate14(hero('barbarian','giant',2)).magic.sources.some(s=>s.id==='barbarian'),false)
  const monk=calculate14(hero('monk','ascending-dragon',6,{choices:{'ascending-dragonLanguage':'Сильван'}}))
  assert.ok(monk.prof.languages.includes('Сильван'))
  assert.equal(monk.resources.find(r=>r.key==='wingsUnfurled').max,monk.pb)
  const drake=calculate14(hero('ranger','drakewarden',15))
  assert.ok(drake.prof.languages.includes('Драконий'))
  assert.deepEqual(source(drake).spells.map(r=>r.spell.id),['thaumaturgy'])
  assert.equal(drake.resources.find(r=>r.key==='drakeBond').max,drake.pb)
  assert.ok(search(6,'Drakewarden')[0].related.map(card).some(e=>e.name==='Параметры дрейка'))
})
