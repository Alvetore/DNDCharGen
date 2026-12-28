import test from 'node:test'
import assert from 'node:assert/strict'
import {abilities} from '../dnd-skills.js'
import {create14,read14,calculate14} from '../dnd-14.js'
import {backgrounds14,races14,feats14,origin14,racialFeatAllowed14,featRequirement14} from '../dnd-14-origins.js'

const xge=feats14.filter(f=>f.source==='XGE')
const raceIndex=id=>races14.findIndex(r=>r.id===id)
const sage=backgrounds14.findIndex(b=>b.id==='sage')
function hero(race,feat,line=0,choices={}){
  return read14({...create14(),race:raceIndex(race),bg:sage,line,choices,
    level:4,path:Array(4).fill('fighter'),advances:{4:{feat}}})
}

test('XGE lists all fifteen racial feats with their DnD.su references and correct ancestry requirements',()=>{
  const allowed={
    dwarf:['dwarven-fortitude','squat-nimbleness'],
    elf:['elven-accuracy'],
    halfling:['bountiful-luck','second-chance'],
    human:['prodigy'],
    dragonborn:['dragon-fear','dragon-hide'],
    gnome:['fade-away'],
    'half-elf':['prodigy','elven-accuracy'],
    'half-orc':['prodigy','orcish-fury'],
    tiefling:['infernal-constitution','flames-of-phlegethos'],
    'custom-lineage':[]
  }
  const elvenMagic={drow:'drow-high-magic',wood:'wood-elf-magic',high:'fey-teleportation'}
  assert.equal(xge.length,15)
  for(const [i,f] of xge.entries()){
    assert.equal(f.url,'https://dnd.su/feats/'+(143+i)+'-'+f.id+'/')
    assert.ok(f.requirement&&f.brief.startsWith(f.requirement)&&f.brief.length>f.requirement.length)
    assert.equal(featRequirement14(f.id),f.requirement)
  }
  for(const [race,r] of races14.entries())for(let line=0;line<Math.max(1,r.sub.length);line++){
    const sub=r.sub[line]?.id
    const expected=[...allowed[r.id]||[]]
    if(['astral-elf','eladrin','sea-elf','shadar-kai'].includes(r.id))expected.push('elven-accuracy')
    if(r.id==='duergar')expected.push('dwarven-fortitude','squat-nimbleness')
    if(r.id==='deep-gnome')expected.push('fade-away')
    if(r.size==='Маленький')expected.push('squat-nimbleness')
    if(r.id==='elf')expected.push(elvenMagic[sub])
    if(r.id==='custom-lineage'&&sub==='small')expected.push('squat-nimbleness')
    const h={race,line,bg:sage}
    const base=origin14(h)
    for(const f of xge){
      const valid=expected.includes(f.id)
      const label=[r.id,sub,f.id].join(' · ')
      assert.equal(racialFeatAllowed14(f.id,r.id,sub),valid,label)
      assert.equal(racialFeatAllowed14(f.id,r.id,sub,base.size),valid,label)
      assert.equal(featRequirement14(f.id,{race:r.id,line:sub,size:base.size}),valid?'':f.requirement,label)
      if(!valid)assert.deepEqual(origin14({...h,feats:[f.id]}),base,label)
      else for(const stat of f.stats){
        const choices={['feat.'+f.id+'.stat']:abilities[stat]}
        const origin=origin14({...h,feats:[f.id,f.id],choices})
        const expectedBonuses=[...base.bonuses]
        expectedBonuses[stat]++
        assert.deepEqual(origin.bonuses,expectedBonuses,label)
      }
    }
  }
})

test('Prodigy at character creation grants three choices and expertise in a trained skill',()=>{
  const h=read14({...create14(),race:raceIndex('human'),line:1,bg:sage,advances:{0:{feat:'prodigy'}},choices:{
    'feat.prodigy.skill':'Медицина','feat.prodigy.tool':'Лютня','feat.prodigy.language.0':'Сильван',
    'feat.prodigy.expert':'Медицина'
  }})
  const d=calculate14(read14(JSON.parse(JSON.stringify(h))))
  assert.ok(d.prof.trained.includes('Медицина'))
  assert.ok(d.prof.tools.includes('Лютня'))
  assert.ok(d.prof.languages.includes('Сильван'))
  assert.deepEqual(d.prof.expert,['Медицина'])
  assert.equal(d.skillBonus['Медицина'],d.mods[4]+2*d.pb)
  h.path=['rogue']
  h.choices['expert.0']='Медицина'
  const rogue=calculate14(h)
  assert.equal(new Set(rogue.prof.expert).size,3)
  assert.ok(!rogue.prof.picks.find(p=>p.key==='feat.prodigy.expert').options.includes('Медицина'))
})

test('XGE training, speed, languages and resistances apply on level up and drop after changing ancestry',()=>{
  const gnome=hero('gnome','squat-nimbleness',0,{'feat.squat-nimbleness.skill':'Атлетика'})
  const d=calculate14(gnome)
  assert.equal(d.speed,30)
  assert.ok(d.origin.skills.includes('Атлетика'))
  const resist=hero('tiefling','infernal-constitution')
  assert.deepEqual(calculate14(resist).wards.resist,['Огонь','Холод','Яд'])
  resist.race=raceIndex('half-orc')
  const changed=calculate14(resist)
  assert.deepEqual(changed.feats,[])
  assert.deepEqual(changed.wards.resist,[])
  assert.ok(changed.warnings.some(w=>w.includes('Требуется тифлинг')))
  const elf=hero('elf','fey-teleportation',0,{'race.language.0':'Сильван'})
  const languages=calculate14(elf).origin.languages
  assert.equal(new Set(languages).size,6)
  assert.ok(languages.includes('Сильван'))
  elf.line=1
  assert.equal(calculate14(elf).origin.languages.length,4)
})

test('Dragon Hide allows a shield and does not increase worn armor AC',()=>{
  const h=hero('dragonborn','dragon-hide')
  h.armor='none'
  h.shield='on'
  const d=calculate14(h)
  assert.equal(d.ac,13+d.mods[1]+2)
  h.armor='auto'
  const armored=calculate14(h)
  assert.ok(armored.worn)
  h.advances={}
  assert.equal(armored.ac,calculate14(h).ac)
})
