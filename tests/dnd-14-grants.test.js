import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {changeSpell14,cast14,methods14,rollsFor14,spellById14} from '../dnd-14-magic.js'
import {classes14} from '../dnd-14-classes.js'
import {fromLss,toLss} from '../lss.js'

const hero=(job,n,picks={},choices={},extra=[])=>read14({...create14(),name:'Тест',armor:'none',picks,choices,
  path:[...Array(n).fill(job),...extra],level:n+extra.length})
const group=(h,key)=>calculate14(h).magic.groups.find(g=>g.key===key)
const pick=(h,key,id)=>changeSpell14(h,group(h,key),id)
const row=(d,id,src=d.c.id)=>d.magic.sources.find(s=>s.id===src).spells.find(r=>r.spell.id===id)
const methods=(h,id,src)=>{
  const d=calculate14(h),r=row(d,id,src)
  return r?methods14(d,r).map(m=>m.key):[]
}
const cast=(h,id,key)=>cast14(h,calculate14(h),h.path[0],id,key)
const rest=(h,long=false)=>rest14(h,calculate14(h),long)

test('Spell Mastery uses wizard level, both book lists and normal preparation',()=>{
  const picks={wizard_book:['shield','detect-magic','fireball'],wizard_copied:['misty-step'],
    wizard_mastery1:['detect-magic'],wizard_mastery2:['misty-step']}
  const low=hero('wizard',17,picks,{},['fighter','fighter','fighter'])
  assert.equal(group(low,'wizard_mastery1'),undefined)
  assert.equal(cast(low,'detect-magic','free'),false)
  const h=hero('wizard',18,picks,{},['fighter','fighter'])
  assert.equal(group(h,'wizard_signature1'),undefined)
  assert.deepEqual(group(h,'wizard_mastery1').pool.map(s=>s.id),['shield','detect-magic'])
  assert.deepEqual(group(h,'wizard_mastery2').pool.map(s=>s.id),['misty-step'])
  assert.deepEqual(methods(h,'detect-magic'),['ritual'])
  assert.deepEqual(methods(h,'misty-step'),[])
  for(const id of ['detect-magic','misty-step']){
    assert.equal(pick(h,'wizard_prepared',id),undefined)
    assert.ok(cast(h,id,'free'))
    assert.ok(cast(h,id,'free'))
  }
  assert.deepEqual(h.spent,{})
  assert.ok(cast(h,'detect-magic','ritual'))
  assert.ok(cast(h,'misty-step','slot3'))
  assert.deepEqual(h.spent,{slot3:1})
  pick(h,'wizard_copied','misty-step')
  assert.equal(cast(h,'misty-step','free'),false)
  pick(h,'wizard_prepared','detect-magic')
  assert.deepEqual(methods(h,'detect-magic'),['ritual'])
})

test('Signature Spells are distinct, always prepared and each replenish on either rest',()=>{
  const picks={wizard_book:['shield','fireball'],wizard_copied:['haste'],
    wizard_prepared:['shield','fireball'],wizard_signature1:['fireball'],wizard_signature2:['fireball']}
  assert.equal(group(hero('wizard',19,picks,{},['fighter']),'wizard_signature1'),undefined)
  const h=hero('wizard',20,picks)
  assert.deepEqual(group(h,'wizard_signature2').selected,[])
  assert.ok(pick(h,'wizard_signature2','shield'))
  assert.equal(pick(h,'wizard_signature2','haste'),undefined)
  assert.equal(pick(h,'wizard_signature1','fireball'),undefined)
  assert.ok(pick(h,'wizard_signature1','haste'))
  assert.equal(pick(h,'wizard_signature1','fireball'),undefined)
  assert.deepEqual(group(h,'wizard_prepared').selected.map(s=>s.id),['shield'])
  assert.equal(group(h,'wizard_prepared').max,calculate14(h).mods[3]+20)
  const d=calculate14(h)
  assert.ok(row(d,'haste').fixed)
  assert.ok(cast14(h,d,'wizard','fireball','signature1'))
  assert.equal(cast14(h,d,'wizard','fireball','signature1'),false)
  assert.equal(cast(h,'fireball','signature2'),false)
  assert.ok(cast(h,'haste','signature2'))
  assert.deepEqual(h.spent,{signature1:1,signature2:1})
  assert.equal(h.focus.id,'haste')
  assert.ok(cast(h,'fireball','slot3'))
  assert.ok(cast(h,'fireball','slot6'))
  rest(h)
  assert.deepEqual(h.spent,{slot3:1,slot6:1})
  assert.ok(cast(h,'fireball','signature1'))
  assert.ok(cast(h,'haste','signature2'))
  rest(h,true)
  assert.ok(methods(h,'fireball').includes('signature1'))
  assert.ok(methods(h,'haste').includes('signature2'))
})

test('each spell invocation is gated by its class level and grants only its own method',()=>{
  const invocations=[
    ['Видения далёких миров','arcane-eye',15],['Восходящий шаг','levitate',9],['Доспех теней','mage-armor',2],
    ['Дьявольская энергия','false-life',2],['Звериная речь','speak-with-animals',2],['Маска многих лиц','disguise-self',2],
    ['Мастер бесчисленных обликов','alter-self',15],['Мистическое зрение','detect-magic',2],['Потусторонний прыжок','jump',9],
    ['Туманные видения','silent-image',2],['Цепи Карцери','hold-monster',15],['Шёпот могил','speak-with-dead',9],
    ['Воровство пяти судеб','bane',2,true],['Знак дурного предзнаменования','bestow-curse',5,true],
    ['Приспешники хаоса','conjure-elemental',9,true],['Скульптор плоти','polymorph',7,true],
    ['Ужасающее слово','confusion',7,true],['Умопомрачение','slow',5,true],['Колдовской шёпот','compulsion',7,true]
  ]
  for(const [name,id,n,limited] of invocations){
    const choices={invocation0:name,pact:'Договор цепи'}
    assert.deepEqual(methods(hero('warlock',n-1,{},choices,['wizard']),id),[],name)
    const h=hero('warlock',n,{},choices),d=calculate14(h)
    const key=limited?'invoke-'+id:'free'
    assert.deepEqual(methods(h,id),[key],name)
    assert.equal(methods14(d,row(d,id))[0].level,limited?d.pact.level:spellById14.get(id).level)
    assert.ok(row(d,id).hint.includes(name))
    assert.equal(cast(h,id,'pact'),false,name)
    assert.ok(cast(h,id,key),name)
    assert.deepEqual(h.spent,limited?{pact:1,[key]:1}:{},name)
  }
})

test('pact invocations spend both resources atomically and never use standard slots',()=>{
  const h=hero('warlock',9,{wizard_book:['shield','detect-magic'],wizard_prepared:['shield']},
    {invocation0:'Воровство пяти судеб',invocation1:'Знак дурного предзнаменования'},['wizard'])
  const d=calculate14(h)
  assert.equal(cast(h,'bane','slot1'),false)
  assert.ok(cast14(h,d,'warlock','bane','invoke-bane'))
  assert.equal(cast14(h,d,'warlock','bane','invoke-bane'),false)
  assert.equal(h.focus.id,'bane')
  assert.deepEqual(h.spent,{pact:1,'invoke-bane':1})
  assert.ok(cast14(h,d,'wizard','shield','pact'))
  assert.deepEqual(methods(h,'bestow-curse'),[])
  assert.equal(cast14(h,d,'warlock','bestow-curse','invoke-bestow-curse'),false)
  assert.deepEqual(h.spent,{pact:2,'invoke-bane':1})
  rest(h)
  assert.deepEqual(methods(h,'bane'),[])
  assert.ok(cast14(h,calculate14(h),'wizard','detect-magic','ritual'))
  assert.ok(cast(h,'bestow-curse','invoke-bestow-curse'))
  assert.equal(h.focus.id,'detect-magic')
  assert.deepEqual(h.spent,{pact:1,'invoke-bane':1,'invoke-bestow-curse':1})
  const restored=read14(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(methods(restored,'bane'),[])
  rest(restored,true)
  assert.ok(cast(restored,'bane','invoke-bane'))
  assert.ok(cast(restored,'bestow-curse','invoke-bestow-curse'))
})

test('an invocation coexists with the same known spell and other casting classes',()=>{
  const h=hero('warlock',15,{warlock_known:['hold-monster'],wizard_book:['mage-armor'],wizard_prepared:['mage-armor']},
    {invocation0:'Цепи Карцери',invocation1:'Доспех теней',pact:'Договор цепи'},['wizard'])
  assert.deepEqual(methods(h,'hold-monster'),['free','pact'])
  assert.deepEqual(methods(h,'mage-armor'),['free'])
  assert.deepEqual(methods(h,'mage-armor','wizard'),['slot1','pact'])
  assert.match(row(calculate14(h),'hold-monster').hint,/раз на цель/)
  h.choices.pact='Договор гримуара'
  assert.deepEqual(methods(h,'hold-monster'),['pact'])
})

test('Armor of Shadows is self-only while a prepared Mage Armor can target an ally',()=>{
  const h=hero('warlock',2,{wizard_book:['mage-armor'],wizard_prepared:['mage-armor']},
    {invocation0:'Доспех теней'},['wizard'])
  const armor=(job,key,self)=>cast14(h,calculate14(h),job,'mage-armor',key,{self})
  assert.ok(row(calculate14(h),'mage-armor').selfOnly)
  assert.equal(armor('warlock','free',false),false)
  assert.ok(armor('warlock','free',true))
  assert.ok(h.ongoing.some(e=>e.id==='mage-armor'))
  h.armor='auto'
  assert.ok(calculate14(h).worn)
  assert.deepEqual(methods(h,'mage-armor'),[])
  assert.equal(armor('warlock','free',true),false)
  assert.equal(armor('wizard','slot1',true),false)
  assert.deepEqual(h.spent,{})
  assert.ok(armor('wizard','slot1',false))
  assert.deepEqual(h.spent,{slot1:1})
  assert.deepEqual(h.ongoing,[])
})

test('Book of Ancient Secrets grants two level-one rituals and allows additional copies by warlock level',()=>{
  const h=hero('warlock',3,{warlock_known:['unseen-servant']},
    {pact:'Договор гримуара',invocation0:'Книга древних секретов',invocation1:'Мистическое зрение'},['wizard','wizard'])
  assert.deepEqual(methods(h,'unseen-servant'),['slot1','pact','ritual'])
  assert.ok(pick(h,'warlock_ritual','augury'))
  assert.equal(pick(h,'warlock_ritual','identify'),undefined)
  assert.equal(pick(h,'warlock_ritual','detect-magic'),undefined)
  assert.ok(pick(h,'warlock_ritual','alarm'))
  assert.ok(pick(h,'warlock_copied','detect-magic'))
  assert.ok(pick(h,'warlock_copied','feign-death'))
  assert.equal(pick(h,'warlock_copied','augury'),undefined)
  assert.ok(group(h,'warlock_copied').optional)
  assert.deepEqual(methods(h,'detect-magic'),['free','ritual'])
  assert.deepEqual(methods(h,'identify'),['ritual'])
  assert.deepEqual(methods(h,'augury'),['ritual'])
  assert.ok(cast(h,'augury','ritual'))
  assert.deepEqual(h.spent,{})
  h.choices.pact='Договор цепи'
  assert.equal(group(h,'warlock_ritual'),undefined)
  assert.deepEqual(methods(h,'unseen-servant'),['slot1','pact'])
  assert.deepEqual(methods(h,'detect-magic'),['free'])
  assert.deepEqual(methods(h,'augury'),[])
  assert.deepEqual(methods(h,'find-familiar'),['slot1','pact','ritual'])
})

test('LSS retains advanced selections and independent uses for both spellbooks',()=>{
  const wizard=hero('wizard',20,{wizard_book:['detect-magic','fireball','haste'],wizard_copied:['misty-step'],
    wizard_mastery1:['detect-magic'],wizard_mastery2:['misty-step'],wizard_signature1:['fireball'],wizard_signature2:['haste'],
    wizard_prepared:['detect-magic']})
  const warlock=hero('warlock',20,{warlock_ritual:['identify','alarm'],warlock_copied:['augury'],warlock_known:['unseen-servant']},
    {invocation0:'Книга древних секретов',invocation1:'Воровство пяти судеб',pact:'Договор гримуара'})
  assert.ok(cast(wizard,'fireball','signature1'))
  assert.ok(cast(warlock,'bane','invoke-bane'))
  for(const h of [wizard,warlock]){
    const file=toLss(h)
    for(const id of h===wizard?['misty-step']:['identify','alarm','augury']){
      const card=spellById14.get(id).lssId
      assert.ok(file.spells.book.includes(card))
      assert.ok(!file.spells.prepared.includes(card))
    }
    assert.deepEqual(fromLss(file).hero,h)
    delete file.forge14
    const copy=fromLss(file).hero
    assert.equal(copy.notes,h.notes)
    assert.deepEqual(copy.spent,h.spent)
    for(const [key,ids] of Object.entries(h.picks))assert.deepEqual(group(copy,key).selected.map(s=>s.id),ids,key)
  }
})

test('external LSS cards alone never turn an ordinary spell into a wizard specialty',()=>{
  const h=hero('wizard',20,{wizard_book:['shield','misty-step','fireball','haste'],wizard_prepared:['shield','fireball']})
  const file=toLss(h)
  delete file.forge14
  const copy=fromLss(file).hero
  for(const key of ['mastery1','mastery2','signature1','signature2'])assert.deepEqual(group(copy,'wizard_'+key).selected,[])
  assert.deepEqual(methods(copy,'shield'),methods(h,'shield'))
  assert.deepEqual(methods(copy,'fireball'),methods(h,'fireball'))
  assert.deepEqual(methods(copy,'haste'),[])
})

const rolls=(d,src,id,level)=>rollsFor14(d,d.magic.sources.find(s=>s.id===src),spellById14.get(id),level??spellById14.get(id).level)

test('Improved Abjuration and Jack of All Trades never stack on the same casting check',()=>{
  for(const [n,bard,school] of [[9,0,1],[9,2,1],[10,0,1],[10,5,1],[10,5,0],[11,1,0]]){
    const h=hero('wizard',n,{}, {},Array(bard).fill('bard'))
    h.subclasses.wizard=school
    const d=calculate14(h),full=school===1&&n>=10,half=bard>=2?Math.floor(d.pb/2):0
    for(const id of ['counterspell','dispel-magic']){
      const [check]=rolls(d,'wizard',id,8)
      assert.equal(check.bonus,d.mods[3]+(full?d.pb:half))
      assert.equal(check.label.includes('Улучшенное ограждение'),full)
      assert.equal(check.label.includes('Мастер на все руки'),!full&&half>0)
      assert.deepEqual(rolls(d,'wizard',id,9),[])
    }
    if(bard>=5)assert.equal(rolls(d,'bard','dispel-magic')[0].bonus,d.mods[5]+(full?d.pb:half))
    assert.equal(rolls(d,'wizard','telekinesis')[0].bonus,d.mods[3]+half)
    assert.equal(rolls(d,'wizard','bigbys-hand')[2].bonus,8)
    assert.equal(rolls(d,'wizard','blink')[0].bonus,0)
  }
})

test('Potent Spellcasting adds Wisdom to cleric cantrip damage only in domains that grant it',()=>{
  for(const [index,domain] of classes14.find(c=>c.id==='cleric').sub.entries())for(const n of [7,8]){
    const h=hero('cleric',n,{cleric_cantrips:['sacred-flame','resistance','guidance'],warlock_bonus:['sacred-flame']},
      {pact:'Договор гримуара'},['warlock','warlock','warlock'])
    h.subclasses.cleric=index
    const d=calculate14(h),potent=n>=8&&['knowledge','light','grave','peace','arcana'].includes(domain.id)
    const [damage]=rolls(d,'cleric','sacred-flame')
    assert.equal(damage.count,n===7?2:3)
    assert.equal(damage.bonus,potent?d.mods[4]:0,domain.name)
    assert.equal(damage.label.includes('Могущественное колдовство'),potent)
    assert.equal(rolls(d,'warlock','sacred-flame')[0].bonus,0)
    for(const id of ['guidance','resistance','guiding-bolt'])assert.equal(rolls(d,'cleric',id)[0].bonus,0)
  }
})
