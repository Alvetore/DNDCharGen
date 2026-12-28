import test from 'node:test'
import assert from 'node:assert/strict'
import {classes14} from '../dnd-14-classes.js'
import {races14,backgrounds14} from '../dnd-14-origins.js'
import {create14,read14,calculate14,change14,rest14} from '../dnd-14.js'
import {divine14,divineControls14,divineStrike14} from '../dnd-14-divine.js'
import {companions14} from '../dnd-14-shape.js'
import {damageAfter} from '../dnd-effects.js'
import {strikeOptions14} from '../dnd-14-strike.js'
import {sheet} from '../dnd-14-views.js'
import {applySpell14} from '../dnd-14-effects.js'
import {spellById14} from '../dnd-14-magic.js'
import {changeHitPoints} from '../rules.js'

function hero(id,n,tag,more=[]){
  const index=classes14.find(c=>c.id===id).sub.findIndex(s=>s.id===tag)
  return {...create14(),level:n+more.length,path:[...Array(n).fill(id),...more],subclasses:{[id]:Math.max(0,index)}}
}
const press=(h,key,handlers={},target=null,d=calculate14(h))=>divine14(h,d,key,target,{
  done(){},show:(_,html)=>html,askDice:(label,dice,resolve)=>({label,dice,resolve}),...handlers})
const form=elements=>({form:{elements}})
const number=valueAsNumber=>({valueAsNumber})
const ui=(h,paper=false)=>divineControls14(h,calculate14(h),paper)
const pool=(d,key)=>d.resources.find(r=>r.key===key)
const rest=(h,long=true)=>rest14(h,calculate14(h),long)
const pick=(h,value)=>press(h,'pet:select',{},form({beast:{value}}))
const setPetHp=(h,n)=>press(h,'pet:hp',{},form({petHp:number(n)}))

test('all 38 divine subclasses at every level have the expected spell grants and option counts',()=>{
  let cases=0
  for(const c of classes14.filter(c=>['cleric','druid','paladin','ranger'].includes(c.id))){
    for(const s of c.sub)for(let n=1;n<=20;n++){
      const h=hero(c.id,n,s.id),d=calculate14(h),src=d.magic.sources[0]
      const key=s.id+' '+n,active=n>=c.subLevel
      assert.equal(d.jobs[0].sub?.id,active?s.id:undefined,key)
      assert.deepEqual(d.asi,[4,8,12,16,19].filter(v=>v<=n),key)
      assert.equal(d.maxAttacks,n>=5&&['ranger','paladin'].includes(c.id)?2:1,key)
      assert.doesNotMatch(divineControls14(h,d),/undefined|NaN/,key)
      assert.doesNotMatch(divineControls14(h,d,true),/<button|<input|<select/,key)
      if(c.id==='cleric'){
        assert.equal(src.spells.length,Math.min(10,2*Math.ceil(n/2))+Number(['light','grave'].includes(s.id)),key)
        const extra=['knowledge','trickery','war'].includes(s.id)&&n>=6
        assert.equal((press(h,'channel')||'').match(/data-value="channel:/g)?.length||0,n>=2?1+Number(extra):0,key)
      }
      if(c.id==='paladin'){
        assert.equal(src?.spells.length||0,n<3?0:Math.min(10,2*(1+Math.floor((n-1)/4))),key)
        assert.equal((press(h,'channel')||'').match(/data-value="channel:/g)?.length||0,n>=3?2:0,key)
      }
      if(c.id==='druid'){
        const paired=Math.min(8,2*Math.floor((n-1)/2))
        const expected={land:paired,moon:Number(n>=14),spores:paired+1,stars:2,wildfire:paired+2}
        assert.equal(src.spells.length,active?expected[s.id]||0:0,key)
      }
      if(c.id==='ranger'){
        const bonus=Number(s.id==='swarmkeeper'||s.id==='fey-wanderer'&&n>=11)
        const granted=s.id==='drakewarden'?1:s.source!=='PHB'?1+Math.floor((n-1)/4)+bonus:0
        assert.equal(src?.spells.length||0,active?granted:0,key)
        assert.equal(d.choices.filter(g=>/^enemy\d/.test(g.key)).length,1+Number(n>=6)+Number(n>=14),key)
        assert.equal(d.choices.filter(g=>/^terrain\d/.test(g.key)).length,1+Number(n>=6)+Number(n>=10),key)
      }
      cases++
    }
  }
  assert.equal(cases,760)
  assert.equal(ui(create14()),'')
})

test('the Life channel shares the cleric and paladin pool and respects the rounded-down half-HP cap',()=>{
  const h=hero('cleric',6,'life',['paladin','paladin','paladin'])
  const hp=calculate14(h).hp
  if(!(hp%2))h.hpBonus++
  h.damage=Math.ceil(calculate14(h).hp/2)+4
  const initial=h.damage
  assert.match(press(h,'channel'),/Сохранение жизни/)
  assert.match(press(h,'channel'),/Священное оружие/)
  assert.match(press(h,'channel:life0'),/Себе · до 4 хитов/)
  const heal=(a,b)=>press(h,'preserve',{},form({self:number(a),others:number(b)}))
  for(const [a,b] of [[5,0],[4,27],[0,0],[1.5,2],[-1,10]])heal(a,b)
  assert.equal(h.damage,initial)
  assert.equal(h.spent.channel,undefined)
  heal(4,26)
  assert.equal(h.damage,initial-4)
  assert.equal(h.spent.channel,1)
  press(h,'channel:devotion0')
  assert.equal(h.spent.channel,2)
  heal(0,30)
  assert.equal(h.spent.channel,2)
  rest(h,false)
  assert.equal(h.spent.channel,undefined)
  const low=hero('cleric',1,'life',['paladin','paladin','paladin'])
  assert.doesNotMatch(press(low,'channel'),/Сохранение жизни/)
  press(low,'preserve',{},form({self:number(0),others:number(5)}))
  assert.equal(low.spent.channel,undefined)
})

test('cleric domain rolls pay once after valid dice and reject a stale or unavailable channel',()=>{
  const h=hero('cleric',5,'light')
  const action=press(h,'channel:light0')
  assert.deepEqual(action.dice,[{count:2,sides:10,bonus:5}])
  action.resolve(()=>11)
  assert.equal(h.spent.channel,undefined)
  assert.match(action.resolve(()=>6),/При успехе<\/strong> 8/)
  action.resolve(()=>1)
  assert.equal(h.spent.channel,1)
  rest(h,false)
  const stale=press(h,'channel:light0')
  h.subclasses.cleric=4
  stale.resolve(()=>1)
  assert.equal(h.spent.channel,undefined)
  press(h,'wrath:max')
  assert.equal(h.spent.wrath,1)
  assert.equal(h.spent.channel,1)
  press(h,'wrath:max')
  assert.equal(h.spent.wrath,1)
  assert.match(press(h,'wrath:roll').resolve(()=>3),/При успехе<\/strong> 3/)
  assert.equal(h.spent.wrath,2)
})

test('Divine Intervention checks the cleric level, recovery on failure and seven days on success',()=>{
  const h=hero('cleric',10,'knowledge',['fighter'])
  const roll=()=>press(h,'intervention')
  assert.match(roll().resolve(()=>11),/Ответа нет/)
  rest(h,false)
  assert.equal(roll(),undefined)
  rest(h)
  assert.match(roll().resolve(()=>10),/7 дней/)
  const loaded=read14(JSON.parse(JSON.stringify(h)))
  for(let n=7;n>0;n--){
    assert.equal(loaded.spent.interventionDays,n)
    assert.equal(pool(calculate14(loaded),'intervention').left,0)
    assert.equal(press(loaded,'intervention'),undefined)
    rest(loaded)
  }
  assert.equal(pool(calculate14(loaded),'intervention').left,1)
  const epic=hero('cleric',20,'nature')
  assert.match(press(epic,'intervention'),/Автоматический успех/)
  assert.equal(epic.spent.interventionDays,7)
})

test('nature and paladin immunities suspend conditions without deleting the underlying state',()=>{
  const h=hero('paladin',10,'devotion')
  h.conditions=['charmed','frightened']
  assert.deepEqual([...calculate14(h).conditions],[])
  h.conditions.push('unconscious')
  assert.deepEqual([...calculate14(h).conditions],h.conditions)
  const land=hero('druid',10,'land')
  change14(land,calculate14(land),'condition','poisoned')
  assert.deepEqual(land.conditions,[])
  assert.equal(damageAfter(calculate14(land),11,'Яд'),0)
  for(const low of [hero('druid',9,'land'),hero('druid',10,'moon')])
    assert.equal(damageAfter(calculate14(low),11,'Яд'),11)
  const war=calculate14(hero('cleric',17,'war'))
  assert.equal(damageAfter(war,11,'Рубящий',undefined,'mundane'),5)
  assert.equal(damageAfter(war,11,'Рубящий',undefined,'spell'),11)
  const ancients=calculate14(hero('paladin',7,'ancients'))
  assert.ok(!ancients.effects.spellGuard)
  assert.equal(damageAfter(ancients,11,'Огонь',undefined,'spell'),5)
  assert.equal(damageAfter(ancients,11,'Огонь'),11)
})

test('Lay on Hands cleanses poison and Undying Sentinel can only save a living paladin once per day',()=>{
  const h=hero('paladin',15,'ancients')
  h.conditions=['poisoned','frightened']
  press(h,'cleanse')
  press(h,'cleanse')
  assert.deepEqual(h.conditions,['frightened'])
  assert.equal(h.spent.layOnHands,5)
  const hp=calculate14(h).hp
  changeHitPoints(h,calculate14(h),-hp)
  assert.match(ui(h),/Бессмертный страж/)
  press(h,'stand')
  assert.equal(h.damage,hp-1)
  assert.equal(h.spent.sentinel,1)
  changeHitPoints(h,calculate14(h),-1)
  press(h,'stand')
  assert.equal(h.damage,hp)
  changeHitPoints(h,calculate14(h),1)
  rest(h)
  changeHitPoints(h,calculate14(h),-2*hp)
  press(h,'stand')
  assert.equal(h.damage,hp)
  assert.equal(h.spent.sentinel,undefined)
})

test('Divine Strike and Colossus Slayer require a weapon, scale independently and double dice on a critical hit',()=>{
  const h=hero('cleric',14,'war',['ranger','ranger','ranger'])
  const d=calculate14(h),i=d.attacks.findIndex(a=>a.item?.weapon&&!a.blocked)
  assert.match(strikeOptions14(h,d,i,true,25),/Божественный удар · 4к8/)
  assert.match(divineStrike14(h,d,i,true),/Убийца колоссов · 2к8/)
  assert.equal(divineStrike14(h,d,'spell',true),'')
  assert.equal(divineStrike14(h,d,d.attacks.length-1,true),'')
  assert.deepEqual(press(h,'strike:'+i+':0').dice,[{count:2,sides:8}])
  assert.deepEqual(press(h,'colossus:'+i+':1').dice,[{count:2,sides:8}])
  h.choices.prey='Убийца великанов'
  assert.equal(press(h,'colossus:'+i+':1'),undefined)
})

test('Primeval Awareness spends the selected slot, including Pact Magic, without casting or breaking focus',()=>{
  const h=hero('ranger',3,'hunter',['warlock','warlock','warlock'])
  applySpell14(h,spellById14.get('hunters-mark'),1)
  assert.match(press(h,'sense'),/sense:pact/)
  press(h,'sense:slot1')
  press(h,'sense:pact')
  assert.deepEqual(h.spent,{slot1:1,pact:1})
  assert.equal(h.focus.id,'hunters-mark')
  const low=hero('ranger',2,'hunter')
  press(low,'sense:slot1')
  assert.deepEqual(low.spent,{})
})

test('ranger situational checks combine favored terrain and enemy locally and respect disadvantage and expertise',()=>{
  const h=hero('ranger',10,'hunter')
  h.choices={terrain0:'Лес',enemy0:'Феи','skill.ranger.0':'Выживание'}
  const d=calculate14(h),base=d.skillBonus['Выживание']
  const askTest=(_,test,resolve)=>resolve(()=>12)
  const menu=press(h,'explore')
  assert.match(menu,/Враг в избранной местности/)
  assert.match(menu,/Маскировка на виду/)
  const both=press(h,'explore:2:0',{askTest})
  assert.match(both,/12 \/ 12/)
  assert.ok(both.includes('Итог</strong> '+(12+base+d.pb)))
  assert.equal(calculate14(h).skillBonus['Выживание'],base)
  h.exhaustion=1
  assert.doesNotMatch(press(h,'explore:2:0',{askTest}),/12 \/ 12/)
  d.prof.expert.push('Выживание')
  assert.doesNotMatch(press(h,'explore',{},null,d),/Враг в избранной местности/)
})

test('all 42 legal companions use total proficiency but ranger level for HP, attacks, training and shared spells',()=>{
  const h=hero('ranger',3,'beast',['fighter','fighter'])
  assert.equal(companions14.length,42)
  for(const id of ['brown-bear','fire-elemental','giant-eagle','__proto__'])pick(h,id)
  assert.equal(calculate14(h).companion,undefined)
  for(const f of companions14){
    pick(h,f.id)
    const d=calculate14(h),c=d.companion
    assert.equal(c.id,f.id)
    assert.equal(c.ac,f.ac+3)
    assert.equal(c.max,Math.max(f.hp,12))
    assert.equal(c.magical,false)
    assert.doesNotMatch(ui(h),/undefined|NaN/)
  }
  pick(h,'wolf')
  const c=calculate14(h).companion
  assert.equal(c.skills['Восприятие'],6)
  assert.equal(c.attacks[0].attack,7)
  assert.equal(c.attacks[0].damage,'2к4+5')
  assert.match(press(h,'pet:attack:0').resolve(()=>20),/Критический урон/)
  assert.deepEqual(press(h,'pet:critical:0').dice,[{count:4,sides:4,bonus:5}])
  for(const n of [6,7,10,11,14,15]){
    const higher=hero('ranger',n,'beast')
    pick(higher,'wolf')
    const p=calculate14(higher).companion
    assert.equal(p.magical,n>=7)
    assert.equal(p.swings,n>=11?2:1)
    assert.equal(ui(higher).includes('Заклинанием на себя'),n>=15)
  }
})

test('companion HP persists separately, cannot be refreshed by reselecting it and does not revive at zero',()=>{
  const h=hero('ranger',3,'beast')
  pick(h,'wolf')
  setPetHp(h,4)
  setPetHp(h,100)
  pick(h,'wolf')
  assert.equal(h.damage,0)
  const saved=read14(JSON.parse(JSON.stringify(h)))
  assert.equal(calculate14(saved).companion.hp,4)
  rest(saved,false)
  assert.equal(calculate14(saved).companion.hp,4)
  rest(saved)
  assert.equal(calculate14(saved).companion.hp,12)
  setPetHp(saved,0)
  rest(saved)
  assert.equal(calculate14(saved).companion.hp,0)
  assert.equal(press(saved,'pet:attack:0'),undefined)
  assert.match(ui(saved,true),/Волк/)
  assert.doesNotMatch(ui(saved,true),/<button|<input/)
  assert.match(sheet(saved,calculate14(saved)),/data-value="pet:choose"/)
  saved.subclasses.ranger=0
  assert.equal(calculate14(saved).companion,undefined)
})

const ancestry=(race,line=0,bg='sage',choices={})=>({...create14(),race:races14.findIndex(r=>r.id===race),line,
  bg:backgrounds14.findIndex(b=>b.id===bg),choices})

test('all 176 racial configurations and 83 backgrounds plus 6 variants retain proficiencies on reload',()=>{
  let count=0
  for(const r of races14)for(let line=0;line<Math.max(1,r.sub.length);line++){
    for(const size of r.flexibleSize?['Средний','Маленький']:[null])
    for(const b of backgrounds14)for(const variant of b.variant?[false,true]:[false]){
      const h=ancestry(r.id,line,b.id,{...variant&&{'bg.variant':b.variant.name},...size&&{'race.size':size}})
      const d=calculate14(h),o=d.origin
      if(size)assert.equal(o.size,size)
      assert.equal(o.variant?.name,variant?b.variant.name:undefined)
      assert.equal(d.gold,b.id==='dimir-operative'?10:b.gold)
      for(const s of variant&&b.variant.skills||b.skills)assert.ok(d.prof.trained.includes(s),s)
      assert.equal(new Set(o.languages).size,o.languages.length)
      assert.equal(new Set(o.tools).size,o.tools.length)
      const saved=read14(JSON.parse(JSON.stringify(h)))
      assert.deepEqual(calculate14(saved).origin,o)
      assert.doesNotMatch(ui(h),/undefined|NaN/)
      count++
    }
  }
  assert.equal(count,15664)
})

test('specialty choices stay optional, preserve old equipment and avoid duplicate performance routines',()=>{
  const all=backgrounds14.map(b=>calculate14(ancestry('human',0,b.id)).origin)
  assert.equal(all.filter(o=>o.groups.some(g=>g.key.startsWith('bg.detail.'))).length,9)
  assert.ok(all.every(o=>!o.details.some(s=>s.includes('Не выбрано'))))
  const entertainer=ancestry('human',0,'entertainer',{'bg.detail.entertainer.0':'Танец','bg.detail.entertainer.1':'Танец','bg.detail.entertainer.2':'Пение'})
  const d=calculate14(entertainer)
  assert.deepEqual(d.origin.details,['Жанр выступлений · Танец, Пение'])
  assert.match(sheet(entertainer,d,true),/Жанр выступлений · Танец, Пение/)
  for(const choice of ['Чётки','Молитвенный барабан']){
    const h=ancestry('dwarf',1,'acolyte',{'bg.devotion':choice})
    assert.equal(calculate14(read14(h)).origin.gear[1],choice)
  }
  const cheat=ancestry('elf',0,'charlatan',{'bg.con':'Колода краплёных карт'})
  assert.equal(calculate14(cheat).origin.gear[2],'Колода краплёных карт')
})

test('duplicate class and origin tool training offers a replacement while keeping the original equipment',()=>{
  for(const [id,bg,tool,total] of [['druid','hermit','Набор травника',2],['rogue','criminal','Воровские инструменты',3],['bard','entertainer','Барабан',5]]){
    const h={...ancestry('human',0,bg),path:[id]}
    const d=calculate14(h),choice=d.origin.groups.find(g=>g.key.startsWith('bg.swap.class.'))
    assert.ok(choice,id)
    assert.equal(d.prof.tools.length,total)
    assert.ok(!choice.options.includes(tool))
    h.choices[choice.key]='Инструменты кузнеца'
    const revised=calculate14(read14(h))
    assert.ok(revised.prof.tools.includes('Инструменты кузнеца'))
    assert.ok(revised.prof.tools.includes(tool))
    assert.deepEqual(revised.origin.gear,d.origin.gear)
  }
})

test('racial checks apply only to their context and respect disadvantage, training and the selected subrace',()=>{
  const askTest=(_,test,resolve)=>resolve(()=>12)
  const roll=(h,key)=>press(h,'race:'+key,{askTest})
  for(const [race,line,condition] of [['dwarf',1,'poison'],['halfling',0,'fear'],['halfling',1,'poison'],['elf',2,'charm'],['half-elf',0,'charm']]){
    const h=ancestry(race,line)
    assert.match(ui(h),/Расовые особенности/)
    assert.match(roll(h,condition),/Телосложение/)
    assert.match(roll(h,condition+':2'),/12 \/ 12/)
    h.exhaustion=3
    assert.doesNotMatch(roll(h,condition+':2'),/12 \/ 12/)
  }
  assert.equal(roll(ancestry('halfling',0),'poison:2'),undefined)
  assert.equal(roll(ancestry('elf',1),'sun'),undefined)
  assert.match(roll(ancestry('elf',2),'sun'),/Помеха/)
  for(const [race,line] of [['dwarf',0],['gnome',1]])for(const bg of ['sage','soldier']){
    const h=ancestry(race,line,bg),d=calculate14(h)
    assert.ok(roll(h,'history').includes('Итог</strong> '+(12+d.mods[3]+2*d.pb)))
    assert.deepEqual(calculate14(h).skillBonus,d.skillBonus)
  }
})

test('half-orc Relentless Endurance can save a hero once, without affecting massive damage or other races',()=>{
  for(const [race,loss,allowed] of [['half-orc',1,true],['half-orc',2,false],['human',1,false]]){
    const h=ancestry(race),d=calculate14(h)
    changeHitPoints(h,d,-d.hp*loss)
    press(h,'endurance')
    assert.equal(d.hp-h.damage,Number(allowed))
    if(!allowed)continue
    assert.equal(h.spent.endurance,1)
    changeHitPoints(h,calculate14(h),-1)
    press(h,'endurance')
    assert.equal(h.damage,d.hp)
    changeHitPoints(h,calculate14(h),1)
    rest(h)
    assert.equal(h.spent.endurance,undefined)
  }
})
