import test from 'node:test'
import assert from 'node:assert/strict'
import {calculate,createHero,readHero} from '../rules.js'
import {jobFor,toggleWarcraft} from '../dnd-career.js'
import {toLss,importFile} from '../lss.js'
import {cards} from '../lss-cards.js'
import {getText} from '../lss-common.js'

const jump='10288-jump'
const fragments=[jump,'10506-feather-fall','10219-counterspell']
const cantrips=['10457-chill-touch','10580-mind-sliver']
const make=(job,subclass,prepared=[])=>readHero({
  ...createHero(),wow:true,wowJob:true,wowRace:false,job,subclass,race:3,bg:11,level:17,
  ...(job===11?{style:'Воин Бездны',picks:{style:cantrips,prepared}}:{picks:{prepared}})
})
const load=file=>importFile(JSON.stringify(file)).hero
const selected=(d,key)=>d.magic.groups.find(g=>g.key===key).selected.map(s=>s.id)

test('LSS keeps soul fragment casting separate from prepared spells and Void Warrior cantrips',()=>{
  for(const prepared of [[],[jump]]){
    const h=make(11,1,prepared)
    h.spent.soulFragments=1
    toggleWarcraft(h)
    const file=toLss(h)
    const {forge24,...standalone}=file
    assert.equal(forge24.wow,false)
    for(const id of fragments)assert.equal(file.spells.prepared.filter(k=>k===cards[id]).length,prepared.includes(id)?1:0,id)
    for(const id of cantrips)assert.ok(file.spells.prepared.includes(cards[id]),id)
    for(const data of [file,standalone]){
      const hero=load(data),d=calculate(hero)
      assert.equal(hero.wow,data===standalone)
      assert.equal(d.sub.name,'Истребление')
      assert.equal(hero.style,'Воин Бездны')
      assert.equal(hero.spent.soulFragments,1)
      assert.doesNotMatch(hero.notes,/Другие заклинания LSS/)
      assert.deepEqual(new Set(selected(d,'style')),new Set(cantrips))
      assert.deepEqual(selected(d,'prepared'),prepared)
      const souls=d.magic.sources.find(s=>s.key==='souls')
      assert.deepEqual(new Set(souls.fixed.filter(g=>g.fragmentOnly).map(g=>g.spell.id)),new Set(fragments))
    }
  }
})

test('editing Jump in LSS overrides the native preparation without losing soul powers',()=>{
  for(const before of [false,true]){
    const file=toLss(make(11,0,before?[jump]:[]))
    if(before)file.spells.prepared=file.spells.prepared.filter(id=>id!==cards[jump])
    else file.spells.prepared.push(cards[jump])
    const hero=load(file),d=calculate(hero)
    assert.deepEqual(selected(d,'prepared'),before?[]:[jump])
    assert.ok(d.magic.sources.find(s=>s.key==='souls').fixed.some(g=>g.fragmentOnly&&g.spell.id===jump))
  }
})

test('shared and specialization spells stay fixed in hidden and standalone heroic LSS exports',()=>{
  for(const [job,common,specialties] of [
    [11,'15870-throw-glaive',['15858-consume-soul','15861-fel-rush','15863-infernal-strike']],
    [12,'10458-chromatic-orb',['15567-eruption','15556-azure-strike','15562-dream-breath']]
  ])for(const [subclass,specialty] of specialties.entries()){
    const h=make(job,subclass)
    toggleWarcraft(h)
    const file=toLss(h)
    const source=calculate(h).magic.sources.find(s=>s.key==='job')
    const {forge24,...standalone}=file
    assert.equal(forge24.subclass,subclass)
    for(const id of [common,specialty]){
      const {spell}=source.fixed.find(g=>g.spell.id===id)
      if(cards[id])assert.ok(file.spells.prepared.includes(cards[id]),id)
      else assert.ok(getText(JSON.parse(file.data),'spells-level-'+spell.level).includes(spell.name+' (WoW)'),id)
    }
    for(const data of [file,standalone]){
      const hero=load(data),d=calculate(hero)
      assert.equal(jobFor(hero),jobFor(h))
      assert.equal(hero.subclass,subclass)
      assert.doesNotMatch(hero.notes,/Другие заклинания LSS/)
      const fixed=d.magic.sources.find(s=>s.key==='job').fixed
      assert.deepEqual(new Set(fixed.map(g=>g.spell.id)),new Set(source.fixed.map(g=>g.spell.id)))
      assert.deepEqual(selected(d,'prepared'),[])
    }
  }
})
