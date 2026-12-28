import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {cast14,methods14,rollsFor14,spellById14} from '../dnd-14-magic.js'
import {metaMenu14,metaNote14} from '../dnd-14-metamagic.js'
import {spellRange14} from '../dnd-14-range.js'
import {castMenu14,sheet} from '../dnd-14-views.js'
import {fromLss,toLss} from '../lss.js'

const row=id=>({spell:spellById14.get(id)})
const range=(d,id,distant=false)=>spellRange14(d,row(id),distant)
function caster(){
  return read14({...create14(),name:'Тара',level:6,path:['warlock','warlock',...Array(4).fill('sorcerer')],
    advances:{6:{feat:'spell-sniper'}},
    choices:{invocation0:'Мистическое копьё',invocation1:'Мучительный взрыв',meta0:'Далёкое заклинание',
      'feat.spell-sniper.class':'Колдун'},
    picks:{'spell-sniper_cantrip':['eldritch-blast'],sorcerer_cantrips:['fire-bolt','shocking-grasp'],
      sorcerer_known:['magic-missile','scorching-ray','shield']}})
}

test('2014 Distant Spell checks every card including miles, 5 feet and setting spells',()=>{
  const h=caster()
  h.advances={}
  h.choices.invocation0=''
  const d=calculate14(h)
  let allowed=0
  for(const s of spellById14.values()){
    const r=range(d,s.id,true)
    const ft=/^(\d+) фт\.$/.exec(s.range)
    const expected=ft?Number(ft[1])*2+' фт.':{'Касание':'30 фт.','1 миля':'2 мили','500 миль':'1000 миль'}[s.range]
    assert.equal(r.distant,!!expected,s.id)
    assert.equal(r.range,expected||s.range,s.id)
    const note=metaNote14(d,{spell:s},s.level,'distant')
    if(expected){
      allowed++
      assert.ok(note.includes('Дистанция '+expected),s.id)
    }else assert.equal(note,'',s.id)
  }
  assert.equal(allowed,398)
  assert.equal(range(d,'ravenous-void',true).range,'2000 фт.')
  assert.equal(range(d,'flock-of-familiars',true).range,'30 фт.')
  assert.equal(range(d,'fire-bolt').range,'120 фт.')
  assert.equal(range(d,'fire-bolt').hint,'')
  assert.equal(range(d,'shocking-grasp',true).range,'30 фт.')
})

test('Spell Sniper, Eldritch Spear and Distant stack across sources without changing the catalog or damage',()=>{
  const h=caster(),d=calculate14(h)
  const src=d.magic.sources.find(x=>x.id==='spell-sniper')
  const blast=src.spells[0].spell
  assert.equal(range(d,blast.id).range,'600 фт.')
  assert.equal(range(d,blast.id,true).range,'1200 фт.')
  assert.equal(range(d,'fire-bolt').range,'240 фт.')
  assert.equal(range(d,'fire-bolt',true).range,'480 фт.')
  assert.equal(range(d,'scorching-ray',true).range,'480 фт.')
  assert.equal(rollsFor14(d,src,blast,0)[0].bonus,d.mods[5])
  assert.equal(blast.range,'120 фт.')
  assert.match(blast.info,/120 фт\./)
  h.picks.warlock_cantrips=['eldritch-blast']
  h.advances={}
  const plain=calculate14(h)
  assert.equal(range(plain,blast.id).range,'300 фт.')
  assert.equal(range(plain,blast.id,true).range,'600 фт.')
  assert.equal(range(plain,'fire-bolt').range,'120 фт.')
})

test('Only mandatory attack rolls double the range, only ranged attacks ignore partial cover',()=>{
  const d=calculate14(caster())
  for(const id of ['magic-missile','fireball','sacred-flame','bigbys-hand','spiritual-weapon','produce-flame','vampiric-touch']){
    assert.equal(range(d,id).range,spellById14.get(id).range,id)
  }
  assert.equal(range(d,'fireball',true).range,'300 фт.')
  assert.equal(range(d,'thorn-whip').range,'60 фт.')
  assert.equal(range(d,'thorn-whip',true).range,'120 фт.')
  assert.equal(range(d,'mordenkainens-sword').range,'120 фт.')
  for(const id of ['thorn-whip','mordenkainens-sword','magic-missile','fireball','shocking-grasp'])
    assert.doesNotMatch(range(d,id,true).hint,/укрытие/,id)
  for(const id of ['produce-flame','ray-of-sickness','fire-bolt','eldritch-blast'])
    assert.match(range(d,id).hint,/наполовину и на три четверти.*Полное укрытие/,id)
})

test('Touch is not a number until Distant changes it, attack type and travel requirements stay intact',()=>{
  const d=calculate14(caster())
  for(const id of ['shocking-grasp','inflict-wounds','contagion']){
    assert.equal(range(d,id).range,'Касание')
    assert.equal(range(d,id,true).range,'60 фт.')
    assert.match(range(d,id,true).info,/Рукопашная атака/)
  }
  assert.equal(range(d,'invisibility',true).range,'30 фт.')
  assert.equal(range(d,'plane-shift',true).range,'60 фт. при изгнании')
  assert.match(range(d,'plane-shift',true).hint,/берутся за руки/)
})

test('Eldritch Blast prerequisite checks actual spell grants, including a feat or the Tome, not stale picks',()=>{
  const h=caster()
  const warning=()=>calculate14(h).warnings.filter(w=>w.includes('требуется «Мистический заряд»')).length
  assert.equal(warning(),0)
  h.choices['feat.spell-sniper.class']='Волшебник'
  assert.equal(warning(),1)
  h.picks.warlock_cantrips=['minor-illusion','chill-touch','eldritch-blast']
  assert.equal(warning(),1)
  h.picks.warlock_cantrips=[]
  h.level++
  h.path.push('warlock')
  h.choices.pact='Договор гримуара'
  h.picks.warlock_bonus=['eldritch-blast']
  assert.equal(warning(),0)
  h.choices.pact='Договор цепи'
  assert.equal(warning(),1)
})

test('Sheet and print show persistent range, the cast receipt alone also shows purchased distance',()=>{
  const h=caster(),src='spell-sniper',id='eldritch-blast',d=calculate14(h)
  for(const paper of [false,true])assert.match(sheet(h,d,paper),/Заговор · 600 фт\./)
  const preview=castMenu14(h,d,src,id)
  assert.match(preview,/Действие · 600 фт\./)
  assert.match(preview,/Далёкое · Дистанция 1200 фт\./)
  assert.ok(cast14(h,d,src,id,'free',{meta:'distant'}))
  assert.equal(h.spent.sorcery,1)
  const receipt=castMenu14(h,calculate14(h),src,id,0,'distant')
  assert.match(receipt,/Действие · 1200 фт\./)
  assert.doesNotMatch(receipt,/Действие · (120|600) фт\./)
  for(const saved of [read14(JSON.parse(JSON.stringify(h))),fromLss(toLss(h)).hero]){
    assert.equal(range(calculate14(saved),id).range,'600 фт.')
    assert.equal(saved.spent.sorcery,1)
  }
})

test('Distant never changes a self-only grant or a reaction trigger, even if the underlying card has range',()=>{
  const h=caster(),d=calculate14(h)
  for(const id of ['counterspell','feather-fall','hellish-rebuke']){
    assert.match(metaNote14(d,row(id),3,'distant'),/120 фт\..*реакции.*60 фт\./)
  }
  assert.equal(metaNote14(d,{...row('fly'),selfOnly:true},3,'distant'),'')
  assert.equal(cast14(h,d,'sorcerer','shield','slot1',{meta:'distant'}),false)
  assert.deepEqual(h.spent,{})
  const school=classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id==='transmutation')
  const wiz=read14({...h,level:13,path:[...Array(10).fill('wizard'),...Array(3).fill('sorcerer')],
    subclasses:{wizard:school},picks:{wizard_prepared:['polymorph']}})
  const mixed=calculate14(wiz),r=mixed.magic.sources[0].spells.find(r=>r.spell.id==='polymorph')
  const options=methods14(mixed,r)
  assert.equal(metaMenu14(mixed,r,options.filter(m=>m.key==='shapechange')),'')
  assert.equal(cast14(wiz,mixed,'wizard','polymorph','shapechange',{meta:'distant'}),false)
  assert.deepEqual(wiz.spent,{})
  assert.ok(cast14(wiz,mixed,'wizard','polymorph','slot4',{meta:'distant'}))
  assert.deepEqual(wiz.spent,{slot4:1,sorcery:1})
})
