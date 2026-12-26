import test from 'node:test'
import assert from 'node:assert/strict'
import {classes} from '../catalog.js'
import {wowJobs} from '../dnd-career.js'
import {calculate,createHero,readHero} from '../rules.js'
import {fromLss,toLss} from '../lss.js'
import {getText} from '../lss-common.js'
import {cards} from '../lss-cards.js'

const make=(job,wow,level,subclass,extra={})=>readHero({...createHero(),wowJob:wow,wowRace:false,
  wow,job,race:3,bg:11,level,subclass,...extra})
const job=id=>classes.findIndex(c=>c.id===id)
const spells=list=>list.map(s=>s.id).sort()
const snapshot=d=>({
  classes:d.jobs.map(j=>[j.c.path||j.id,j.levels,j.sub?.name]),
  scores:d.scores,saves:d.saves,ac:d.ac,hp:d.hp,initiative:d.initiative,passive:d.passive,
  trained:d.prof.trained.toSorted(),mastery:d.prof.mastery,styles:d.activeStyles,
  resources:d.resources.map(r=>[r.key,r.left,r.max]),
  magic:d.magic.sources.map(s=>[s.key,s.stat,s.dc,s.attack,spells(s.fixed.map(g=>g.spell))]),
  groups:d.magic.groups.map(g=>[g.key,spells(g.selected)])
})

function roundTrip(h,d,label){
  const expected=snapshot(d),file=toLss(h)
  for(const copy of ['embedded','standalone']){
    if(copy==='standalone')delete file.forge24
    const {hero,missing}=fromLss(file)
    assert.deepEqual(missing,[],label+' '+copy)
    assert.deepEqual(hero.path,h.path,label+' '+copy)
    assert.deepEqual(snapshot(calculate(hero)),expected,label+' '+copy)
  }
}

// DND24_FULL_MATRIX=1 also exchanges LSS at every intermediate level.
test('all base and Azeroth class paths across levels 1–20 retain class features and spell sources',()=>{
  let count=0
  for(const [wow,catalog] of [[false,classes],[true,wowJobs]])for(const [i,c] of catalog.entries()){
    for(const [subclass,sub] of c.sub.entries())for(let level=1;level<=20;level++){
      const label=[c.path||c.id,sub.name,level].join(' · ')
      const h=make(i,wow,level,subclass),d=calculate(h)
      assert.equal(d.c,c,label)
      assert.equal(d.sub,level>=(c.deathKnight?1:3)?sub:null,label)
      assert.equal(d.pb,2+Math.floor((level-1)/4),label)
      assert.ok(d.features.every(([l])=>l<=level),label)
      assert.ok([d.ac,d.speed,d.hp,d.initiative,...d.saves,...d.magic.slots].every(Number.isFinite),label)
      for(const rows of [d.resources,d.magic.sources,d.magic.groups]){
        assert.equal(new Set(rows.map(r=>r.key)).size,rows.length,label)
      }
      for(const g of d.magic.groups){
        assert.ok(g.selected.every(s=>g.pool.includes(s)),label)
        assert.equal(new Set(g.selected).size,g.target,label+' '+g.key)
      }
      if(level===20||process.env.DND24_FULL_MATRIX==='1')roundTrip(h,d,label)
      count++
    }
  }
  assert.equal(count,(91+78)*20)
})

test('all ordered base-class pairs keep secondary subclasses, shared spells and resources through both LSS paths',()=>{
  for(const [i,c] of classes.entries())for(const other of classes){
    if(c===other)continue
    const h=make(i,false,14,c.sub.length-1,{path:Array(7).fill(other.id),choices:{['sub_'+other.id]:other.sub.length-1}})
    const d=calculate(h)
    assert.deepEqual(d.counts,{[c.id]:7,[other.id]:7})
    assert.equal(d.jobs[1].sub,other.sub.at(-1))
    roundTrip(h,d,c.id+' + '+other.id)
  }
})

test('class totals override stale sequencing, while separate subclass rows and ordinary notes survive re-export',()=>{
  const h=make(job('fighter'),false,8,1,{path:['wizard','fighter','wizard','wizard','wizard'],
    choices:{sub_wizard:2},blocks:[{key:'traits',title:'Умения',text:'Заметка игрока'}]})
  const file=toLss(h)
  delete file.forge24
  const restored=fromLss(file).hero
  const repeated=JSON.parse(toLss(restored).data)
  const traits=getText(repeated,'traits')
  assert.match(traits,/Заметка игрока/)
  assert.equal(traits.match(/Уровни · /g).length,1)
  assert.equal(traits.match(/Подкласс · Волшебник · /g).length,1)
  const sheet=JSON.parse(file.data)
  sheet.info.charClass.value='Воин 5 / Волшебник 3'
  sheet.info.charSubclass.value=classes[h.job].sub[2].name
  const {hero,warnings}=fromLss({...file,data:sheet})
  assert.deepEqual(calculate(hero).counts,{fighter:5,wizard:3})
  assert.equal(hero.subclass,2)
  assert.equal(hero.choices.sub_wizard,2)
  assert.ok(warnings.some(w=>w.includes('последовательность')))
})

test('restoring source assignments never reinstates a spell removed from LSS cards',()=>{
  const id='10270-cure-wounds'
  const h=make(job('bard'),false,8,0,{path:Array(4).fill('cleric'),choices:{sub_cleric:0},
    picks:{prepared:[id],cleric_prepared:[id]}})
  const file=toLss(h)
  delete file.forge24
  const count=()=>calculate(fromLss(file).hero).magic.groups.filter(g=>g.selected.some(s=>s.id===id)).length
  assert.equal(count(),2)
  file.spells.prepared=file.spells.prepared.filter(k=>k!==cards[id])
  assert.equal(count(),0)
})

test('a later fighting style keeps its spell list even if the primary class has a different style',()=>{
  for(const [secondary,style] of [['ranger','Воин-друид'],['paladin','Благословенный воитель']]){
    const h=make(job('fighter'),false,12,1,{path:Array(6).fill(secondary),style:'Оборона',choices:{['style_'+secondary]:style}})
    const d=calculate(h)
    assert.deepEqual(d.activeStyles,['Оборона',style])
    roundTrip(h,d,secondary)
  }
})

test('editing a spell note in LSS does not duplicate class assignments on the next export',()=>{
  const h=make(job('bard'),false,12,1,{path:Array(6).fill('wizard')})
  const file=toLss(h),data=JSON.parse(file.data)
  const count=sheet=>getText(sheet,'notes-3').split('\n').filter(s=>s.startsWith('Магия · ')).length
  data.text['notes-3'].value.data.content.push({type:'paragraph',content:[{type:'text',text:'Заметка игрока'}]})
  const imported=fromLss({...file,data}).hero
  const copy=JSON.parse(toLss(imported).data)
  assert.ok(count(data)>0)
  assert.equal(count(copy),count(data))
  assert.ok(getText(copy,'notes-3').includes('Заметка игрока'))
})
