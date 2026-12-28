import test from 'node:test'
import {servantLimits14} from '../dnd-14-servants.js'
import assert from 'node:assert/strict'
import {classes14} from '../dnd-14-classes.js'
import {create14,read14,calculate14,rest14} from '../dnd-14.js'
import {methods14,cast14,divinationMenu14,spellById14,rollsFor14} from '../dnd-14-magic.js'
import {summonOptions14} from '../dnd-14-conjuration.js'
import {utility14} from '../dnd-14-utility.js'
import {controlRules14} from '../dnd-14-control.js'
import {wordSpells14} from '../dnd-14-word.js'
import {revivalSpells14} from '../dnd-14-revival.js'
import {investigationSpells14} from '../dnd-14-investigation.js'
import {restorations14} from '../dnd-14-effects.js'
import {affinityTypes14,spells14,spellRolls14} from '../dnd-14-spells.js'
import {empowerMenu14,resetMeta14} from '../dnd-14-metamagic.js'
import {effects14,duration14,applySpell14,readEffect14,advance14} from '../dnd-14-effects.js'
import {healingOptions14} from '../dnd-14-healing.js'
import {damageRoll,formula} from '../dnd-dice.js'
import {d20Test} from '../rules.js'

const levels=(id,n)=>Array(n).fill(id)
const cls=id=>classes14.find(c=>c.id===id)
function hero(id,n,sub,extra={}){
  const index=cls(id).sub.findIndex(s=>s.id===sub)
  assert.ok(index>=0,sub)
  return {...create14(),level:n,path:levels(id,n),subclasses:{[id]:index},...extra}
}
const group=(d,key)=>d.magic.groups.find(g=>g.key===key)
const row=(d,id,src='wizard')=>d.magic.sources.find(s=>s.id===src)?.spells.find(r=>r.spell.id===id)
const book=(...ids)=>({wizard_book:ids,wizard_prepared:ids})
const cast=(h,id,key,extra={},src='wizard')=>cast14(h,calculate14(h),src,id,key,extra)

test('all 38 arcane subclasses at each of 20 levels have PHB slots, cantrips and class-specific budgets',()=>{
  const tables={
    bard:[4,5,6,7,8,9,10,11,12,14,15,15,16,18,19,19,20,22,22,22],
    sorcerer:[2,3,4,5,6,7,8,9,10,11,12,12,13,13,14,14,15,15,15,15],
    warlock:[2,3,4,5,6,7,8,9,10,10,11,11,12,12,13,13,14,14,15,15]
  }
  const slots=['2','3','42','43','432','433','4331','4332','43331','43332','433321','433321',
    '4333211','4333211','43332111','43332111','433321111','433331111','433332111','433332211']
  let count=0
  for(const [id,base] of Object.entries({wizard:3,bard:2,sorcerer:4,warlock:2})){
    for(const sub of cls(id).sub)for(let n=1;n<=20;n++){
      const d=calculate14(hero(id,n,sub.id)),job=d.jobs[0]
      const check=sub.id+' '+n
      assert.equal(job.sub?.id,n<cls(id).subLevel?undefined:sub.id,check)
      assert.ok(job.features.every(([l])=>l<=n),check)
      for(const f of sub.features)assert.equal(job.features.includes(f),f[0]<=n,check)
      assert.equal(d.slots.join(''),id==='warlock'?'':slots[n-1],check)
      assert.equal(group(d,id+'_cantrips').max,base+Number(n>=4)+Number(n>=10),check)
      if(id==='wizard'){
        assert.equal(group(d,'wizard_book').max,4+2*n,check)
        assert.equal(group(d,'wizard_prepared').max,Math.max(1,n+d.mods[3]),check)
      }else assert.equal(group(d,id+'_known').max,tables[id][n-1]+(sub.id==='lore'&&n>=6?2:0),check)
      if(id==='sorcerer'){
        assert.equal(d.choices.filter(c=>c.key.startsWith('meta')).length,n<3?0:n<10?2:n<17?3:4,check)
        assert.equal(d.resources.find(r=>r.key==='sorcery')?.max,n>=2?n:undefined,check)
      }
      if(id==='warlock'){
        assert.deepEqual(d.pact,{level:Math.min(5,Math.ceil(n/2)),count:n===1?1:n<11?2:n<17?3:4},check)
        assert.equal(d.casters[0].expanded.length,2*d.pact.level,check)
        assert.deepEqual(d.casters[0].arcanum,[6,7,8,9].filter(l=>n>=l*2-1),check)
      }
      count++
    }
  }
  assert.equal(count,760)
})

test('Magical Secrets can include cantrips without increasing the ordinary cantrip budget',()=>{
  const picks={bard_known:['fire-bolt','counterspell','eldritch-blast','healing-word']}
  for(const [sub,n,secrets] of [['lore',5,0],['lore',6,2],['valor',9,0],['valor',10,2],['lore',10,4]]){
    const d=calculate14(hero('bard',n,sub,{picks}))
    const selected=group(d,'bard_known').selected.map(s=>s.id)
    assert.deepEqual(selected,[...picks.bard_known.slice(0,Math.min(secrets,3)),'healing-word'])
    assert.equal(group(d,'bard_cantrips').selected.length,0)
  }
})

test('Expert Divination restores exactly the chosen lower slot including Pact Magic, never on a failed or free cast',()=>{
  const picks=book('see-invisibility','rarys-telepathic-bond','shield','detect-magic')
  const h=hero('wizard',13,'divination',{picks,spent:{slot1:2,slot2:1,slot5:1,slot6:1}})
  const d=calculate14(h),s=row(d,'see-invisibility')
  const menu=divinationMenu14(d,s,methods14(d,s))
  assert.match(menu,/name="recoverSlot14"/)
  assert.match(menu,/value="slot5"/)
  assert.doesNotMatch(menu,/value="slot6"/)
  const before={...h.spent}
  for(const [id,key,recoverSlot] of [
    ['shield','slot3','slot1'],['rarys-telepathic-bond','ritual','slot1'],
    ['see-invisibility','slot2','slot2'],['see-invisibility','slot4','slot3'],
    ['see-invisibility','slot4','slot5'],['see-invisibility','slot4','recovery']
  ])assert.equal(cast(h,id,key,{recoverSlot}),false)
  assert.deepEqual(h.spent,before)
  assert.ok(cast(h,'detect-magic','slot3',{recoverSlot:'slot2'}))
  assert.equal(h.spent.slot2,0)
  assert.equal(h.spent.slot3,1)
  assert.equal(cast14(h,d,'wizard','see-invisibility','slot3',{recoverSlot:'slot2'}),false)
  assert.ok(cast(h,'see-invisibility','slot2',{recoverSlot:'slot1'}))
  assert.equal(h.spent.slot1,1)
  const multi=hero('wizard',6,'divination',{level:7,path:[...levels('wizard',6),'warlock'],picks,spent:{pact:1}})
  assert.ok(cast(multi,'see-invisibility','slot2',{recoverSlot:'pact'}))
  assert.deepEqual(multi.spent,{pact:0,slot2:1})
  const high=hero('wizard',18,'divination',{picks:{...picks,wizard_mastery2:['see-invisibility']},spent:{slot1:1,slot6:1}})
  assert.equal(cast(high,'see-invisibility','free',{recoverSlot:'slot1'}),false)
  assert.equal(cast(high,'see-invisibility','slot7',{recoverSlot:'slot6'}),false)
  const low=hero('wizard',5,'divination',{picks,spent:{slot1:1}})
  assert.equal(cast(low,'see-invisibility','slot2',{recoverSlot:'slot1'}),false)
})

test('conjuration recharge requires a successful non-cantrip, including ritual casting',()=>{
  const h=hero('wizard',6,'conjuration',{picks:{...book('shield','find-familiar'),wizard_cantrips:['mage-hand']},spent:{transport:1}})
  assert.ok(cast(h,'mage-hand','free'))
  assert.ok(cast(h,'shield','slot1'))
  assert.equal(cast(h,'find-familiar','free'),false)
  assert.equal(h.spent.transport,1)
  assert.ok(cast(h,'find-familiar','ritual'))
  assert.equal(h.spent.transport,0)
})

test('school spellbook grants preserve preparation rules and the transmuter gets one restricted cast per rest',()=>{
  for(const [sub,n,id] of [['necromancy',6,'animate-dead'],['transmutation',10,'polymorph']]){
    const h=hero('wizard',n,sub),s=spellById14.get(id)
    assert.equal(group(calculate14(hero('wizard',n-1,sub)),'wizard_prepared').pool.includes(s),false)
    assert.ok(group(calculate14(h),'wizard_prepared').pool.includes(s))
    assert.equal(cast(h,id,'slot'+s.level),false)
    h.picks.wizard_prepared=[id]
    assert.ok(cast(h,id,'slot'+s.level))
    h.picks.wizard_book=[id]
    assert.equal(group(calculate14(read14(h)),'wizard_prepared').pool.filter(x=>x===s).length,1)
  }
  const h=hero('wizard',10,'transmutation')
  assert.equal(cast(h,'polymorph','shapechange',{self:false}),false)
  assert.ok(cast(h,'polymorph','shapechange'))
  assert.equal(cast(h,'polymorph','shapechange'),false)
  assert.deepEqual(h.spent,{shapechange:1})
  rest14(h,calculate14(h),false)
  assert.ok(cast(h,'polymorph','shapechange'))
})

// Keep the existing damage dialog's next-ray controls in place. Only the
// state of a single casting is shared by the separate damage dialogs.
function damage(h,sourceId,id,level,index,values,amount){
  const d=calculate14(h),source=d.magic.sources.find(src=>src.id===sourceId)
  const total={textContent:String(amount)},faces={},buttons=[],inputs=values.map((_,i)=>({checked:i===0}))
  let reroll
  const actions={insertAdjacentHTML(where,html){
    const button={isConnected:true,html}
    buttons.push(button)
    this.previousElementSibling={...button,querySelector:()=>button,querySelectorAll:()=>inputs}
    if(!html.includes('fieldset'))this.previousElementSibling=button
  }}
  const modal={querySelector:s=>s==='.rollActions'?actions:s==='.rolledFaces14'?faces:total}
  empowerMenu14(h,d,source,spellById14.get(id),level,index,values,amount,
    {modal,askDice:(title,dice,next)=>{reroll=next},done(){}})
  return {buttons,total,reroll:face=>reroll(()=>face)}
}

test('Empowered Evocation and Elemental Affinity are independent once per casting, never doubled by a critical or lost on a reroll',()=>{
  const id='scorching-ray'
  const h=hero('wizard',10,'evocation',{level:16,path:[...levels('wizard',10),...levels('sorcerer',6)],
    mode:'manual',scores:[10,12,12,17,10,15],choices:{dragon:'Красный · огонь',meta0:'Усиленное заклинание'},
    picks:{...book(id),sorcerer_known:[id]}})
  const d=calculate14(h)
  const ray=(src='wizard')=>damage(h,src,id,2,0,[1,3,4,6],14)
  assert.equal(ray().buttons.length,0)
  assert.ok(cast(h,id,'slot2'))
  const first=ray()
  assert.equal(first.buttons.length,3)
  first.buttons[0].onclick()
  first.buttons[0].onclick()
  assert.equal(+first.total.textContent,14+d.mods[3])
  first.buttons[2].onclick()
  first.reroll(5)
  assert.equal(+first.total.textContent,18+d.mods[3])
  const second=ray()
  assert.equal(second.buttons.length,1)
  assert.match(second.buttons[0].html,/Родство со стихией/)
  second.buttons[0].onclick()
  assert.equal(+second.total.textContent,14+d.mods[5])
  assert.equal(ray().buttons.length,0)
  assert.ok(cast(h,id,'slot2',{},'sorcerer'))
  assert.equal(ray().buttons.length,0)
  assert.equal(ray('sorcerer').buttons.length,2)
  resetMeta14(h)
  assert.equal(ray('sorcerer').buttons.length,0)
})

test('Elemental Affinity distinguishes chosen elements, mixed damage rows and a prismatic colour roll',()=>{
  assert.deepEqual(affinityTypes14('hunger-of-hadar',1),['кислота'])
  assert.deepEqual(affinityTypes14('storm-of-vengeance',2),['электричество'])
  assert.deepEqual(affinityTypes14('prismatic-spray',0),[])
  assert.deepEqual(affinityTypes14('prismatic-spray',4),['яд'])
  assert.equal(affinityTypes14('chromatic-orb',0).length,5)
  const h=hero('sorcerer',7,'draconic',{picks:{sorcerer_known:['ice-storm']}})
  assert.ok(cast(h,'ice-storm','slot4',{},'sorcerer'))
  assert.equal(damage(h,'sorcerer','ice-storm',4,0,[2,6],8).buttons.length,0)
  assert.equal(damage(h,'sorcerer','ice-storm',4,1,[2,6,2,2],12).buttons.length,1)
})

test('totem rituals and Shadow Arts never consume spell slots, even on a multiclass character',()=>{
  const barb=hero('barbarian',10,'totem')
  assert.equal(calculate14(barb).magic.sources[0].spells.length,3)
  assert.equal(calculate14(hero('barbarian',9,'totem')).magic.sources[0].spells.length,2)
  assert.ok(cast(barb,'commune-with-nature','ritual',{},'barbarian'))
  assert.deepEqual(barb.spent,{})
  barb.rage=5
  assert.equal(cast(barb,'beast-sense','ritual',{},'barbarian'),false)
  const h=hero('monk',3,'shadow',{level:6,path:[...levels('monk',3),...levels('wizard',3)]})
  const d=calculate14(h)
  assert.ok(cast(h,'minor-illusion','free',{},'monk'))
  assert.equal(cast(h,'darkness','slot2',{},'monk'),false)
  assert.ok(cast14(h,d,'monk','pass-without-trace','ki2'))
  assert.equal(cast14(h,d,'monk','silence','ki2'),false)
  assert.deepEqual(h.spent,{ki:2})
  assert.ok(calculate14(h).effects.pass)
})

test('Four Elements ki limits follow monk level, Astral Projection is self-only for 8 ki',()=>{
  for(const [n,cap] of [[3,2],[4,2],[5,3],[8,3],[9,4],[12,4],[13,5],[16,5],[17,6]]){
    const h=hero('monk',n,'elements',{choices:{discipline0:'Кулак четырёх громов'}})
    const d=calculate14(h),s=row(d,'thunderwave','monk')
    assert.equal(methods14(d,s).at(-1).level,cap-1)
    assert.equal(cast(h,'thunderwave','ki'+(cap+1),{},'monk'),false)
    assert.ok(cast(h,'thunderwave','ki'+cap,{},'monk'))
    assert.equal(h.spent.ki,cap)
  }
  const h=hero('monk',18,'open')
  assert.equal(cast(h,'astral-projection','ki8',{self:false},'monk'),false)
  assert.ok(cast(h,'astral-projection','ki8',{},'monk'))
  assert.equal(h.spent.ki,8)
})

test('361 PHB cards have valid formulas, casting levels and timers, with distinct categories of support',()=>{
  // Synthetic source to exercise the actual roll, healing and timer paths.
  // It does not imply that any one wizard could learn all these spells.
  const h=hero('wizard',20,'illusion',{damage:3})
  const d=calculate14(h),src=d.magic.sources[0]
  src.spells=spells14.map(spell=>({spell}))
  for(const p of d.magic.slotPools)h.spent[p.key]=1
  const counts={},schools={}
  const classes=new Set(['bard','cleric','druid','paladin','ranger','sorcerer','warlock','wizard','artificer'])
  let variants=0
  for(const s of spells14.filter(s=>s.source==='PHB')){
    assert.ok(Number.isInteger(s.level)&&s.level>=0&&s.level<=9,s.id)
    assert.ok(s.classes.length&&s.classes.every(c=>classes.has(c)),s.id)
    schools[s.school]=(schools[s.school]||0)+1
    const rows=rollsFor14(d,src,s,s.level)
    const dice=rows.some(r=>r.count),fixed=rows.some(r=>!r.count),effect=effects14.has(s.id)
    const healing=!!healingOptions14(h,d,src,s,s.level)
    const servants=servantLimits14(d,s.id,s.level).length>0
    const summons=summonOptions14(s.id,s.level).length>0
    const control=controlRules14.has(s.id),words=wordSpells14.has(s.id),utility=utility14(s,s.level).length>0
    const revival=revivalSpells14.has(s.id),investigation=investigationSpells14.has(s.id),restore=restorations14.has(s.id)
    const supported=dice||fixed||effect||healing||s.attack||servants||summons||control||utility||words||revival||investigation||restore
    for(const [key,value] of Object.entries({
      dice,fixed,mixed:dice&&fixed,effect,healing,attacks:s.attack,nonDamageAttacks:s.attack&&!dice,
      ritual:s.ritual,concentration:s.concentration,timer:s.concentration||effect,saves:s.checks.includes('Спасбросок'),
      servants,summons,control,utility,words,revival,investigation,restore,supported,timerOnly:!supported&&s.concentration,manual:!supported&&!s.concentration
    }))if(value)counts[key]=(counts[key]||0)+1
    for(let n=s.level;n<=(s.level?9:0);n++){
      variants++
      const results=rollsFor14(d,src,s,n)
      assert.equal(new Set(results.map(r=>r.label)).size,results.length,s.id)
      for(const r of results){
        const {count,sides,bonus}=r
        assert.ok(r.label&&Number.isInteger(count)&&count>=0&&Number.isInteger(bonus),s.id)
        if(!count){
          assert.ok(!r.critical&&!r.beams,s.id)
          continue
        }
        assert.deepEqual(damageRoll(formula(r)),{count,sides,bonus},s.id)
        assert.ok([4,6,8,10,12,20,100].includes(sides),s.id)
        if(r.critical)assert.ok(sides<=12&&count*2<=50,s.id)
        if(r.beams)assert.ok(s.attack&&r.critical&&Number.isInteger(r.beams)&&r.beams<=10,s.id)
      }
      const duration=duration14(s,n)
      const losesFocus=s.id==='bestow-curse'&&n>=5||s.id==='major-image'&&n>=6
      const timed=(effect||s.concentration)&&!losesFocus
      assert.ok(Number.isInteger(duration)&&duration>=0&&(!timed||duration>0),s.id)
      for(const extended of [false,true]){
        const state={focus:null,ongoing:[],rage:0,martial:{}}
        applySpell14(state,s,n,{meta:extended?'extended':''})
        const timer=state.focus||state.ongoing[0]
        assert.equal(!!timer,timed,s.id)
        if(!timed)continue
        const expected=extended&&duration>=10?Math.min(14400,duration*2):duration
        assert.equal(timer.left,expected,s.id)
        assert.equal(!!state.focus,s.concentration,s.id)
        assert.deepEqual(readEffect14(s,timer),timer,s.id)
        advance14(state,expected)
        assert.ok(!state.focus&&!state.ongoing.length,s.id)
      }
    }
  }
  assert.equal(variants,2067)
  assert.deepEqual(schools,{Вызов:59,Очарование:34,Преобразование:64,Ограждение:45,Некромантия:27,Воплощение:74,Иллюзия:28,Прорицание:30})
  assert.deepEqual(counts,{dice:145,fixed:8,mixed:2,effect:33,healing:9,attacks:23,nonDamageAttacks:4,
    ritual:31,concentration:154,timer:168,saves:133,servants:2,summons:8,control:31,utility:13,words:3,
    revival:6,investigation:11,restore:2,supported:254,timerOnly:36,manual:71})
})

test('contextual formulas distinguish Intelligence checks, partial destruction and fixed amounts by slot',()=>{
  const h=hero('bard',6,'lore',{exhaustion:1}),d=calculate14(h)
  const rolls=(id,level)=>rollsFor14(d,d.magic.sources[0],spellById14.get(id),level)
  const [check]=rolls('detect-thoughts',2)
  assert.equal(check.checkStat,3)
  assert.equal(check.bonus,d.mods[3]+Math.floor(d.pb/2))
  assert.notEqual(check.bonus,d.checks[5])
  assert.equal(d20Test(d,'test',check.checkStat,()=>10).rolls.length,2)
  assert.deepEqual(rolls('meld-into-stone',3).map(formula),['6к6','50'])
  assert.equal(rolls('alter-self',2)[0].bonus,1+d.mods[0])
  assert.equal(rolls('aid',5)[0].bonus,20)
  assert.equal(rolls('armor-of-agathys',5)[0].bonus,25)
  assert.equal(rolls('heroism',1)[0].bonus,d.mods[5])
  assert.equal(rolls('goodberry',3)[0].bonus,1)
  assert.deepEqual(rolls('guardian-of-faith',4).map(r=>r.bonus),[20,60])
  assert.deepEqual([2,3,4,5,6,9].map(n=>rolls('magic-weapon',n)[0].bonus),[1,1,2,2,3,3])
  assert.deepEqual(rolls('elemental-weapon',7).map(formula),['3к4','3'])
  assert.deepEqual(spellRolls14(spellById14.get('magic-weapon'),6),[])
})
