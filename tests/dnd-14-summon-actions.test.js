import test from 'node:test'
import assert from 'node:assert/strict'
import {summonRollMenu14,summonRoll14} from '../dnd-14-summon-actions.js'
import {summonProfiles14} from '../dnd-14-summon-data.js'
import {skills,skillStat} from '../dnd-skills.js'

const profile={
  id:'example',name:'Зверь',scores:[18,15,12,3,11,8],saves:{1:5},skills:{Восприятие:4},
  multiSlots:[0,1,1],
  attacks:[
    {name:'Укус',attack:5,damage:'1к6+3',type:'колющий',extra:{damage:'1к4',type:'огонь'}},
    {name:'Когти',attack:2,damage:'1к4−2',type:'рубящий'},
    {name:'Шип',attack:3,damage:'1',type:'колющий'},
    {name:'Паутина',attack:3,damage:'—',type:'опутывает'}
  ]
}
function setup(id='conjure-animals',chain=false,p=profile){
  const persistent=id.startsWith('find-')
  const count=id==='conjure-animals'?2:1
  const creatures=Array.from({length:count},()=>({form:p.id,name:'Зверь',temp:30,hp:7}))
  const g={id,left:persistent?0:600,creatures}
  const h={system:'dnd5e14',conjuration:{groups:[g]},focus:persistent?null:{id,left:g.left},
    path:['warlock'],choices:{pact:chain?'Договор цепи':''},damage:1}
  const d={classic:true,canAct:true,pb:6,mods:[7,7,7,7,7],effects:{bless:true}}
  const click=(op,inputs={},extra={})=>{
    const alert={},result={alert}
    const data={weapon:0,ac0:'',ac1:'',ac2:'',ac3:'',mode0:'normal',mode1:'normal',mode2:'normal',mode3:'normal',mode:'normal',dc:'',...inputs}
    const elements=Object.fromEntries(Object.entries(data).map(([k,v])=>[k,{value:String(v),checked:v===true,valueAsNumber:Number(v)}]))
    result.target={form:{elements,querySelector:()=>alert},...extra}
    summonRoll14(h,d,h.conjuration.groups[0],0,0,p,op,result.target,{
      askDice:(label,groups,finish)=>{
        result.groups=groups
        result.roll=(...faces)=>finish(()=>faces.shift())
      },
      show:(label,html)=>result.html=html
    },chain)
    return result
  }
  return {h,d,g,click,menu:()=>summonRollMenu14(g,0,0,p,chain)}
}

test('Each summoned creature uses its own scores, proficient saves and trained skills without its caster bonuses',()=>{
  const {h,click,menu}=setup()
  const before=structuredClone(h)
  assert.match(menu(),/Инициатива группы/)
  assert.match(menu(),/Спасбросок · Ловкость \+5/)
  assert.match(menu(),/Восприятие \+4/)
  const bonus=test=>{
    const {groups}=click('test',{test})
    assert.equal(groups.length,1)
    return groups[0].bonus
  }
  const mods=[4,2,1,-4,0,-1]
  assert.equal(bonus('initiative'),2)
  for(const [i,mod] of mods.entries()){
    assert.equal(bonus('save'+i),i===1?5:mod)
    assert.equal(bonus('stat'+i),mod)
  }
  for(const [i,key] of skills.entries())assert.equal(bonus('skill'+i),profile.skills[key]??mods[skillStat[key]])
  assert.deepEqual(h,before)
})

test('Checks apply advantage, disadvantage and optional DC, with no automatic success or failure for 20 or 1',()=>{
  const {click}=setup()
  const check=(test,mode,dc)=>click('test',{test,mode,dc})
  assert.match(check('save1','dis',6).roll(20,1),/Успех/)
  assert.match(check('stat3','adv',17).roll(1,20),/Провал/)
  assert.doesNotMatch(check('initiative','normal',14).roll(10),/Успех|Провал/)
  assert.ok(check('save2','normal',1.5).alert.textContent)
  assert.equal(check('save6','normal',2).roll,undefined)
  assert.equal(check('initiative','invalid',2).roll,undefined)
})

test('Natural rolls override AC. Critical damage doubles all attack dice but no constants or flat damage',()=>{
  const {click,h}=setup()
  const before=structuredClone(h)
  assert.match(click('attack',{mode0:'dis',ac0:0}).roll(20,1),/Промах/)
  assert.equal(click('damage').roll,undefined)
  assert.match(click('attack',{mode0:'adv',ac0:99}).roll(1,20),/Критическое попадание/)
  const damage=click('damage')
  assert.deepEqual(damage.groups.map(r=>[r.count,r.sides,r.bonus]),[[2,6,3],[2,4,0]])
  const result=damage.roll(6,5,4,1)
  assert.match(result,/колющий<\/strong> 14/)
  assert.match(result,/огонь<\/strong> 5/)
  assert.match(result,/edit:0:0/)
  click('attack',{weapon:2}).roll(20)
  const flat=click('damage')
  assert.equal(flat.groups,undefined)
  assert.match(flat.html,/колющий<\/strong> 1/)
  assert.deepEqual(h,before)
})

test('Without AC only confirmed hits roll damage. Cancelling leaves the last result available',()=>{
  const {click}=setup()
  assert.match(click('attack').roll(5),/Сравните с КЗ/)
  assert.ok(click('damage').alert.textContent)
  const first=click('damage',{hit0:true}),second=click('damage',{hit0:true})
  assert.match(second.roll(1,3),/колющий<\/strong> 4/)
  assert.equal(first.roll(5,1),undefined)
  assert.equal(click('damage',{hit0:true}).roll,undefined)
  const web=click('attack',{weapon:3,ac0:10}).roll(10)
  assert.match(web,/опутывает/)
  assert.doesNotMatch(web,/roll:0:0:damage/)
})

test('Multiattack resolves each prescribed attack with separate target AC, hit mode and critical dice',()=>{
  const {click,menu}=setup()
  assert.match(menu(),/Мультиатака · 3/)
  const attack=click('multi',{ac0:19,mode0:'adv',ac1:12,mode2:'dis'})
  assert.deepEqual(attack.groups.map(g=>[g.count,g.bonus]),[[2,5],[1,2],[2,2]])
  const html=attack.roll(9,10,10,20,20)
  assert.match(html,/Промах · КЗ 19/)
  assert.match(html,/Попадание · КЗ 12/)
  assert.match(html,/Критическое попадание/)
  const damage=click('damage',{hit0:true})
  assert.deepEqual(damage.groups.map(g=>[g.count,g.bonus]),[[1,-2],[2,-2]])
  assert.match(damage.roll(1,4,3),/рубящий<\/strong> 0.*рубящий<\/strong> 5/)
})

test('Ordinary familiars cannot attack. Pact of the Chain permits a single reaction in place of one attack',()=>{
  const normal=setup('find-familiar')
  assert.match(normal.menu(),/Касание/)
  assert.doesNotMatch(normal.menu(),/roll:0:0:(attack|multi)/)
  assert.equal(normal.click('attack',{replace:true}).roll,undefined)
  assert.match(normal.click('test',{test:'initiative'}).roll(4),/Инициатива/)
  normal.g.dismissed=true
  assert.equal(normal.menu(),'')
  assert.equal(normal.click('test',{test:'initiative'}).roll,undefined)
  const {click,menu,d}=setup('find-familiar',true)
  assert.match(menu(),/реакцию/)
  assert.doesNotMatch(menu(),/roll:0:0:multi/)
  assert.equal(click('multi',{replace:true}).roll,undefined)
  assert.ok(click('attack').alert.textContent)
  assert.match(click('attack',{replace:true,ac0:10}).roll(10),/Попадание/)
  assert.match(click('damage').roll(3,3),/колющий/)
  d.canAct=false
  assert.equal(click('attack',{replace:true}).roll,undefined)
})

test('Controlled steed cannot attack, independent steed keeps its own initiative',()=>{
  const {click,menu}=setup('find-steed')
  assert.match(menu(),/инициативу всадника/)
  assert.ok(click('attack').alert.textContent)
  assert.ok(click('multi').alert.textContent)
  assert.match(click('attack',{separate:true,ac0:15}).roll(10),/Попадание/)
})

test('Hostile and removed summons, obsolete forms and invalid input cannot produce rolls',()=>{
  const {click,g,d,h,menu}=setup()
  assert.ok(click('attack',{ac0:0.5}).alert.textContent)
  assert.equal(click('attack',{mode0:'none'}).roll,undefined)
  assert.equal(click('attack',{weapon:'constructor'}).roll,undefined)
  assert.equal(click('attack',{}, {disabled:true}).roll,undefined)
  assert.equal(click('attack',{}, {isConnected:false}).roll,undefined)
  g.hostile=true
  assert.equal(menu(),'')
  assert.equal(click('attack').roll,undefined)
  g.hostile=false
  d.classic=false
  assert.equal(click('attack').roll,undefined)
  d.classic=true
  h.system='dnd5e24'
  assert.equal(click('attack').roll,undefined)
  h.system='dnd5e14'
  g.creatures[0].form='wolf'
  assert.equal(click('attack').roll,undefined)
  g.creatures=[]
  assert.equal(click('attack').roll,undefined)
})

test('Deferred results accept a rebuilt group but reject duplicate resolutions or changes of state',()=>{
  const {h,click}=setup()
  const attack=click('attack')
  h.conjuration=structuredClone(h.conjuration)
  h.conjuration.groups[0].creatures[0]={name:'Зверь',hp:7,temp:30,form:profile.id}
  assert.match(attack.roll(20),/Критическое/)
  assert.equal(attack.roll(20),undefined)
  const damage=click('damage')
  h.conjuration.groups[0].creatures[0].hp--
  assert.equal(damage.roll(1,1,1,1),undefined)
  assert.equal(click('damage').roll,undefined)
  const invalid=click('attack')
  assert.equal(invalid.roll(21),undefined)
  const detached=click('attack')
  detached.target.isConnected=false
  assert.equal(detached.roll(9),undefined)
  const cancelled=click('attack')
  h.focus=null
  assert.equal(cancelled.roll(20),undefined)
  assert.equal(click('attack').roll,undefined)
})

test('Action and hit labels are escaped. A non-attacker retains tests and saves',()=>{
  const {menu,click}=setup('conjure-fey',false,{...profile,attacks:[{...profile.attacks[0],name:'<b>X</b>'}],multiSlots:undefined})
  assert.match(menu(),/&lt;b&gt;X/)
  assert.doesNotMatch(click('attack').roll(5),/<b>X/)
  const pacifist=setup('conjure-animals',false,{...profile,attacks:[],multiSlots:undefined})
  assert.doesNotMatch(pacifist.menu(),/roll:0:0:attack/)
  assert.match(pacifist.menu(),/roll:0:0:test/)
  assert.equal(pacifist.click('attack').roll,undefined)
})

test('Every profile supports its attack and damage formulas, including the complete multiattack sequence',()=>{
  const source={fiend:'find-familiar',dragon:'find-familiar',celestial:'conjure-celestial',elemental:'conjure-elemental'}
  for(const p of summonProfiles14.values()){
    const id=source[p.kind]||'conjure-fey'
    const {click,menu}=setup(id,id==='find-familiar',p)
    assert.doesNotMatch(menu(),/NaN|undefined/,p.id)
    const attack=(op,slots)=>{
      const result=click(op,{weapon:slots[0],replace:true})
      assert.deepEqual(result.groups.map(g=>g.bonus),slots.map(k=>p.attacks[k].attack),p.id)
      const html=result.roll(...slots.map(()=>20))
      const hits=slots.filter(k=>p.attacks[k].damage!=='—')
      if(!hits.length)return assert.doesNotMatch(html,/roll:0:0:damage/,p.id)
      const damage=click('damage')
      const rolled=damage.groups?damage.roll(...damage.groups.flatMap(g=>Array(g.count).fill(1))):damage.html
      assert.doesNotMatch(rolled,/NaN|undefined/,p.id)
      assert.equal(rolled.match(/class="info"/g).length,hits.reduce((n,k)=>n+(p.attacks[k].extra?2:1),0),p.id)
    }
    for(const k of p.attacks.keys())attack('attack',[k])
    if(p.multiSlots)attack('multi',p.multiSlots)
  }
})
