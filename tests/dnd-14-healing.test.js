import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,calculate14,read14,rest14} from '../dnd-14.js'
import {advance14,applySpell14,readEffect14} from '../dnd-14-effects.js'
import {importFile,toLss} from '../lss.js'
import {cast14,spellById14} from '../dnd-14-magic.js'
import {healingOptions14,heal14} from '../dnd-14-healing.js'
import {castMenu14,sheet} from '../dnd-14-views.js'
import {faceRoller} from '../dnd-dice.js'

const levels=(id,n)=>Array(n).fill(id)
const hero=(path,extra={})=>({...create14(),path,level:path.length,mode:'manual',scores:[10,10,16,10,16,12],
  hpBonus:300,damage:160,temp:9,...extra})
const cleric=(n,spell,life=false)=>hero(levels('cleric',n),{subclasses:{cleric:life?0:1},picks:{cleric_prepared:[spell]}})

function cast(h,id,level,source='cleric',payment='slot'+level){
  assert.ok(cast14(h,calculate14(h),source,id,payment),source+' · '+id)
  const d=calculate14(h)
  const src=d.magic.sources.find(s=>s.id===source)
  const key=mode=>[source,id,level,mode].join('|')
  const ui={
    d,key,rolls:[],messages:[],
    get html(){return healingOptions14(h,d,src,spellById14.get(id),level)},
    press(mode,target){
      heal14(h,d,mode.includes('|')?mode:key(mode),target,{
        askDice(label,groups,finish){ui.rolls.push({label,groups,finish})},
        done(message){ui.messages.push(message)},
        show(title,html){ui.result={title,html}}
      })
    },
    roll(...faces){
      const {groups,finish}=ui.rolls.at(-1)
      finish(faceRoller(groups,[faces]))
    }
  }
  return ui
}

test('2014 Cure Wounds consumes only the cast slot, applies one roll and caps actual HP without touching temporary HP',()=>{
  const h=cleric(5,'cure-wounds')
  const ui=cast(h,'cure-wounds',3)
  const saved=structuredClone(h)
  assert.match(ui.html,/Вылечить себя · 3к8\+3/)
  assert.ok(ui.html.includes('data-value="'+ui.key('self')+'"'))
  assert.doesNotMatch(ui.html,/Благословенный целитель/)
  ui.press('self')
  assert.deepEqual(ui.rolls[0].groups,[{count:3,sides:8,bonus:3}])
  assert.deepEqual(h,saved)
  ui.roll(1,2,8)
  ui.roll(8,8,8)
  ui.press('self')
  assert.equal(h.damage,146)
  assert.equal(ui.messages.length,1)
  assert.equal(ui.rolls.length,1)
  assert.deepEqual(h.spent,{slot3:1})
  assert.equal(h.temp,9)
  h.damage=2
  const again=cast(h,'cure-wounds',3)
  assert.equal(again.d.magic.slotPools.find(p=>p.level===3).left,0)
  again.press('self')
  again.roll(8,8,8)
  assert.equal(h.damage,0)
  assert.match(again.messages[0],/хитов 2$/)
  assert.deepEqual(h.spent,{slot3:2})
})

test('Healing Word uses the selected source and Blessed Healer requires six actual Life cleric levels',()=>{
  for(const [source,modifier] of [['bard',1],['cleric',3]]){
    const h=hero(['bard',...levels('cleric',6)],{picks:{bard_known:['healing-word'],cleric_prepared:['healing-word']}})
    const ui=cast(h,'healing-word',2,source)
    assert.match(ui.html,/Благословенный целитель · \+4/)
    assert.ok(!ui.html.includes('|both'))
    ui.press('both')
    ui.press('self')
    assert.deepEqual(ui.rolls[0].groups,[{count:2,sides:4,bonus:modifier+4}])
    ui.roll(1,4)
    ui.press('ally')
    assert.equal(h.damage,160-(1+4+modifier+4))
    assert.deepEqual(h.spent,{slot2:1})
  }
  const low=hero(['bard',...levels('cleric',5)])
  const early=cast(low,'cure-wounds',1)
  assert.doesNotMatch(early.html,/Благословенный целитель/)
  early.press('ally')
  assert.equal(low.damage,160)
  const other=cleric(6,'cure-wounds',true)
  const ui=cast(other,'cure-wounds',2)
  const before=castMenu14(other,ui.d,'cleric','cure-wounds')
  const result=castMenu14(other,ui.d,'cleric','cure-wounds',2)
  assert.doesNotMatch(before,/data-action="heal14"/)
  assert.ok(result.includes(ui.html))
  ui.press('ally')
  ui.press('ally')
  ui.press('self')
  assert.equal(other.damage,156)
  assert.equal(ui.rolls.length,0)
  assert.match(ui.result.html,/data-action="dice14".*Лечение другой цели · 2к8\+7.*data-value="cleric\|cure-wounds\|2\|0"/)
  assert.doesNotMatch(ui.result.html,/data-action="(?:heal14|use14)"/)
  assert.deepEqual(other.spent,{slot2:1})
})

test('a single prayer or mass healing roll combines self healing and Blessed Healer only when another target was healed',()=>{
  for(const [id,level,count,sides] of [['prayer-of-healing',3,3,8],['mass-cure-wounds',6,4,8],['mass-healing-word',4,2,4]]){
    for(const mode of ['self','both']){
      const h=cleric(11,id,true)
      const ui=cast(h,id,level)
      assert.ok(ui.html.includes(ui.key('both')))
      ui.press(mode)
      assert.deepEqual(ui.rolls[0].groups,[{count,sides,bonus:3+2+level}])
      ui.roll(...Array(count).fill(2))
      assert.equal(h.damage,160-count*2-3-(mode==='both'?2:1)*(2+level))
      assert.equal(ui.messages.length,1)
      assert.deepEqual(h.spent,{['slot'+level]:1})
    }
  }
})

test('Beacon of Hope and Supreme Healing maximize only healing dice and never stack twice',()=>{
  for(const [life,hope,expected] of [[false,true,19],[true,false,23],[true,true,23]]){
    const h=cleric(17,'cure-wounds',life)
    if(hope){
      h.picks.cleric_prepared.push('beacon-of-hope')
      assert.ok(cast14(h,calculate14(h),'cleric','beacon-of-hope','slot3',{self:true}))
    }
    const ui=cast(h,'cure-wounds',2)
    assert.equal(!!ui.d.effects.hope,hope)
    assert.ok(ui.html.includes('Вылечить себя · '+expected))
    ui.press('self')
    assert.equal(h.damage,160-expected)
    assert.equal(ui.rolls.length,0)
  }
})

test('a personal Beacon of Hope does not maximize the roll for another creature',()=>{
  const h=cleric(6,'mass-healing-word',true)
  assert.ok(cast14(h,calculate14(h),'cleric','beacon-of-hope','slot3',{self:true}))
  const ui=cast(h,'mass-healing-word',3)
  assert.match(ui.html,/Маяк надежды/)
  ui.press('both')
  assert.equal(h.damage,160-(4+3+5)-5)
  assert.equal(ui.rolls.length,0)
  assert.match(ui.result.html,/Лечение другой цели · 1к4\+8.*data-value="cleric\|mass-healing-word\|3\|0"/)
  assert.deepEqual(h.spent,{slot3:2})
})

test('Heal scales at levels 6–9, Power Word Heal fills HP and Regenerate handles just its first roll',()=>{
  for(const level of [6,7,8,9])for(const life of [false,true]){
    const h=cleric(17,'heal',life)
    const ui=cast(h,'heal',level)
    const amount=70+(level-6)*10+(life?2+level:0)
    assert.ok(ui.html.includes('Вылечить себя · '+amount))
    ui.press('self')
    assert.equal(h.damage,160-amount)
    assert.equal(ui.rolls.length,0)
  }
  const bard=hero(levels('bard',17),{picks:{bard_known:['power-word-heal']}})
  const power=cast(bard,'power-word-heal',9,'bard')
  power.press('self')
  assert.equal(bard.damage,0)
  assert.equal(power.rolls.length,0)
  const h=cleric(13,'regenerate')
  const regen=cast(h,'regenerate',7)
  assert.match(regen.html,/начальное лечение/)
  regen.press('self')
  regen.roll(1,2,3,4)
  assert.equal(h.damage,135)
  assert.equal(advance14(h,1),1)
  assert.equal(h.damage,134)
})

test('Regenerate advances per turn, caps recovery, and never stacks its timer on a recast',()=>{
  const h=cleric(15,'regenerate')
  cast(h,'regenerate',7)
  assert.equal(h.ongoing[0].left,600)
  assert.match(sheet(h,calculate14(h)),/В начале хода \+1 ХП/)
  assert.equal(advance14(h,10),10)
  assert.equal(h.damage,150)
  cast(h,'regenerate',8)
  assert.equal(h.ongoing.length,1)
  assert.equal(h.ongoing[0].level,8)
  assert.equal(h.ongoing[0].left,600)
  const copy=read14(JSON.parse(JSON.stringify(h)))
  assert.equal(advance14(copy,580),150)
  assert.equal(copy.damage,0)
  copy.damage=40
  assert.equal(advance14(copy,100),20)
  assert.equal(copy.damage,20)
  assert.equal(copy.temp,9)
  assert.deepEqual(copy.ongoing,[])
  assert.equal(advance14(copy,1),0)
})

test('Regenerate snapshots Disciple of Life and slot level, survives LSS, and progresses during rest',()=>{
  const h=cleric(15,'regenerate',true)
  cast(h,'regenerate',8)
  assert.match(sheet(h,calculate14(h)),/В начале хода \+11 ХП · Поборник жизни/)
  const copy=importFile(JSON.stringify(toLss(h))).hero
  assert.equal(advance14(copy,3),33)
  assert.equal(copy.damage,127)
  rest14(copy,calculate14(copy),false)
  assert.equal(copy.damage,0)
  assert.deepEqual(copy.ongoing,[])
  const extended=readEffect14(spellById14.get('regenerate'),{level:7,extended:true,left:9000})
  assert.equal(extended.left,1200)
})

test('Ally-only Regenerate never starts a personal timer or offers initial self-healing',()=>{
  const h=cleric(13,'regenerate',true)
  assert.ok(cast14(h,calculate14(h),'cleric','regenerate','slot7',{self:false}))
  const html=castMenu14(h,calculate14(h),'cleric','regenerate',7,'',false)
  assert.doesNotMatch(html,/Вылечить себя/)
  assert.match(html,/Благословенный целитель/)
  assert.deepEqual(h.ongoing,[])
  assert.equal(advance14(h,10),0)
  assert.equal(h.damage,160)
})

test('Regenerate restores a dying creature but cannot revive a dead one',()=>{
  const h=cleric(13,'regenerate')
  cast(h,'regenerate',7)
  h.damage=calculate14(h).hp
  h.deathFails=2
  h.deathSuccesses=1
  for(const stop of [{massiveDamage:true},{deathFails:3},{exhaustion:6}]){
    const dead=structuredClone({...h,...stop})
    assert.equal(advance14(dead,3),0)
    assert.equal(dead.damage,h.damage)
  }
  assert.equal(advance14(h,1),1)
  assert.equal(h.deathFails+h.deathSuccesses,0)
  assert.equal(h.damage,calculate14(h).hp-1)
})

test('Regenerate splits elapsed time at Wild Shape expiry without transferring excess healing',()=>{
  const h=hero(levels('druid',13),{subclasses:{druid:1},shape:{id:'brown-bear',hp:33,left:4}})
  applySpell14(h,spellById14.get('regenerate'),7)
  const copy=structuredClone(h)
  assert.equal(advance14(h,10),7)
  assert.equal(h.shape,null)
  assert.equal(h.damage,154)
  for(let i=0;i<10;i++)advance14(copy,1)
  assert.deepEqual(h,copy)
})

test('Mass Heal applies only the assigned share, validates the 700 HP pool and accounts for both Life features once',()=>{
  const h=cleric(17,'mass-heal',true)
  h.hpBonus=900
  h.damage=800
  const ui=cast(h,'mass-heal',9)
  assert.match(ui.html,/name="amount".*max="700"/)
  const error={}
  const form={elements:{amount:{}},querySelector:()=>error}
  for(const n of [0,2.5,NaN,700,701]){
    form.elements.amount.valueAsNumber=n
    ui.press('both',{form})
    assert.match(error.textContent,/699/)
    assert.equal(h.damage,800)
  }
  form.elements.amount.valueAsNumber=30
  ui.press('both',{form})
  ui.press('self',{form})
  assert.equal(h.damage,800-30-11-11)
  assert.match(ui.result.html,/Осталось распределить.*670/)
  assert.deepEqual(h.spent,{slot9:1})
})

test('daily Magic Initiate and Pact Magic work with no matching ordinary slot left',()=>{
  const feat=hero(levels('fighter',4),{advances:{4:{feat:'magic-initiate'}},choices:{'feat.magic-initiate.class':'Жрец'},
    picks:{'magic-initiate_daily':['healing-word']}})
  const daily=cast(feat,'healing-word',1,'magic-initiate','initiate')
  daily.press('self')
  daily.roll(3)
  assert.equal(feat.damage,154)
  assert.deepEqual(feat.spent,{initiate:1})
  const pact=hero(['cleric',...levels('warlock',3)])
  const ui=cast(pact,'cure-wounds',2,'cleric','pact')
  ui.press('self')
  ui.roll(1,2)
  assert.equal(pact.damage,150)
  assert.deepEqual(pact.spent,{pact:1})
})

test('unpaid, conditional or nonhealing spells, bad keys and stale rolls cannot change HP',()=>{
  const h=cleric(8,'aid',true)
  const d=calculate14(h),s=d.magic.sources[0]
  assert.equal(healingOptions14(h,d,s,spellById14.get('cure-wounds'),1),'')
  const aid=cast(h,'aid',2)
  assert.equal(aid.html,'')
  aid.press('self')
  aid.press('ally')
  assert.deepEqual(aid.messages,[])
  const ui=cast(h,'cure-wounds',1)
  for(const key of ['cleric|cure-wounds|8|self','cleric|heal|1|ally','cleric|bless|1|self','cleric|cure-wounds|1|both',
    'bard|cure-wounds|1|self','cleric|cure-wounds|1|unknown','cleric|cure-wounds|1|self|extra'])ui.press(key)
  ui.press('self',{isConnected:false})
  ui.press('self',{disabled:true})
  assert.equal(ui.rolls.length,0)
  ui.press('self')
  ui.roll(0)
  ui.roll(9)
  h.conditions=['stunned']
  ui.roll(4)
  h.conditions=[]
  h.spent.slot1=0
  ui.roll(4)
  assert.equal(h.damage,160)
  assert.deepEqual(ui.messages,[])
})

test('negative healing never damages the caster, and deferred, resurrection and temporary HP spells stay manual',()=>{
  const bard=hero(['bard'],{picks:{bard_known:['healing-word']},scores:[10,10,16,10,16,2]})
  const ui=cast(bard,'healing-word',1,'bard')
  ui.press('self')
  ui.roll(1)
  assert.equal(bard.damage,160)
  assert.equal(bard.temp,9)
  assert.match(ui.messages[0],/хитов 0$/)
  for(const [job,id,level] of [['druid','goodberry',1],['sorcerer','false-life',1],['cleric','revivify',3],['paladin','aura-of-vitality',3]]){
    const key=job==='sorcerer'?'sorcerer_known':job+'_prepared'
    const h=hero(levels(job,9),{picks:{[key]:[id]}})
    const castUI=cast(h,id,level,job)
    assert.equal(castUI.html,'',id)
    castUI.press('self')
    assert.equal(castUI.rolls.length,0,id)
    assert.equal(h.damage,160,id)
  }
})
