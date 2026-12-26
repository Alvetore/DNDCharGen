import test from 'node:test'
import assert from 'node:assert/strict'
import {create14,read14,calculate14} from '../dnd-14.js'
import {classes14} from '../dnd-14-classes.js'
import {cast14,spellById14} from '../dnd-14-magic.js'
import {resetMeta14} from '../dnd-14-metamagic.js'
import {castMenu14} from '../dnd-14-views.js'
import {wordMenu14,wordAction14,wordSpells14} from '../dnd-14-word.js'

const divine='divine-word',stun='power-word-stun',kill='power-word-kill'
const school=id=>classes14.find(c=>c.id==='wizard').sub.findIndex(s=>s.id===id)
function hero(job='wizard',sub='illusion',others=[]){
  const words=[stun,kill]
  const path=[...Array(job==='cleric'?15:17).fill(job),...others]
  return read14({...create14(),name:'Тест',level:path.length,path,subclasses:{wizard:school(sub)},
    mode:'manual',scores:[10,13,12,16,14,14],advances:{4:{feat:'war-caster'}},
    choices:{meta0:'Удвоенное заклинание',meta1:'Непреодолимое заклинание',meta2:'Далёкое заклинание'},
    picks:{wizard_book:words,wizard_prepared:words,sorcerer_known:words,cleric_prepared:[divine]}})
}
function menu(h,id,level=spellById14.get(id).level){
  const d=calculate14(h),src=d.magic.sources.find(s=>s.id===h.path[0])
  return wordMenu14(h,d,src,spellById14.get(id),level)
}
function cast(h,id,options={},level=spellById14.get(id).level){
  assert.ok(cast14(h,calculate14(h),h.path[0],id,'slot'+level,options),id)
  return menu(h,id,level)
}
function press(h,key,data={},attrs={}){
  const alert={}
  const elements=Object.fromEntries(Object.entries({victim:'Страж',hp:50,visible:true,modifier:0,mode:'normal',...data})
    .map(([name,value])=>[name,{value:String(value),valueAsNumber:Number(value),checked:value===true}]))
  const target={form:{elements,querySelector:()=>alert},...attrs}
  const tools={show:(_,html)=>html,done:text=>text,
    askDice:(_,dice,finish)=>({dice,target,roll:(...faces)=>finish(()=>faces.shift())})}
  return wordAction14(h,calculate14(h),key,target,tools)??alert.textContent
}
const apply=(h,hp,data={})=>press(h,'resolve',{hp,...data})
const repeat=(h,i=0,data={})=>press(h,'repeat:'+i,{end:true,...data})

test('Power Word Kill uses current HP at 100 inclusive with no save or repeat cost',()=>{
  assert.deepEqual([...wordSpells14].sort(),[divine,kill,stun])
  for(const hp of [0,100,101]){
    const h=hero()
    assert.equal(menu(h,kill),'')
    assert.equal(apply(h,hp),undefined)
    assert.match(cast(h,kill),/видим|Вижу цель/)
    assert.equal(menu(h,kill,8),'')
    assert.equal(menu(h,stun),'')
    const after=structuredClone(h)
    const result=apply(h,hp)
    assert.match(result,hp<=100?/мгновенно умирает/:/Слово не действует/)
    assert.doesNotMatch(result,/name="modifier"|name="victim"/)
    assert.equal(apply(h,hp,{victim:'Другой'}),undefined)
    assert.equal(repeat(h),undefined)
    assert.deepEqual(h,after)
    assert.deepEqual(h.spent,{slot9:1})
    assert.equal(menu(read14(h),kill),'')
  }
})

test('Only a matching cast supplies controls. Updating the inline journal preserves other cast options',()=>{
  const h=hero('wizard','enchantment')
  const html=used=>castMenu14(h,calculate14(h),'wizard',stun,used)
  assert.doesNotMatch(html(),/data-word14/)
  assert.doesNotMatch(html(8),/data-word14/)
  cast(h,stun)
  assert.match(html(8),/data-word14/)
  assert.doesNotMatch(html(8),/data-action="enchantment14"/)
  const host={querySelectorAll:()=>[]}
  const submit=attrs=>press(h,'resolve',{}, {closest:()=>host,...attrs})
  submit({disabled:true})
  submit({isConnected:false})
  assert.equal(host.innerHTML,undefined)
  submit()
  assert.match(host.innerHTML,/Страж.*ошеломлена/s)
  assert.doesNotMatch(host.innerHTML,/data-word14/)
  const delayed=repeat(h)
  h.system='dnd5e24'
  assert.equal(delayed.roll(20),undefined)
  assert.equal(repeat(h),undefined)
})

test('Power Word Stun checks 150 before any save and offers saves only while the target is stunned',()=>{
  const h=hero('wizard','enchantment')
  assert.match(cast(h,stun),/Раздвоенное очарование/)
  assert.match(apply(h,151),/Слово не действует/)
  assert.equal(repeat(h),undefined)
  assert.match(apply(h,150,{victim:'  Синий   маг  '}),/Синий маг.*без начального спасброска/s)
  assert.equal(apply(h,149,{victim:'Лишний'}),undefined)
  assert.match(press(h,'repeat:1'),/Подтвердите/)
  assert.match(repeat(h,1,{modifier:1}).roll(15),/Ошеломление сохраняется/)
  const result=repeat(h,1,{modifier:1}).roll(16)
  assert.match(result,/Ошеломление снято/)
  assert.doesNotMatch(result,/repeat:1/)
  assert.equal(repeat(h,1),undefined)
  assert.deepEqual(h.spent,{slot8:1})
})

test('Split Enchantment and Twinned Spell allow two distinct targets, War Caster only one',()=>{
  const h=hero('sorcerer')
  assert.match(cast(h,kill,{meta:'twinned'}),/0 \/ 2/)
  assert.match(apply(h,100,{victim:'<Страж>'}),/&lt;Страж&gt;/)
  assert.match(apply(h,100,{victim:' <СТРАЖ> '}),/уже проверена/)
  assert.match(apply(h,99),/2 \/ 2/)
  assert.deepEqual(h.spent,{sorcery:9,slot9:1})
  const wizard=hero('wizard','enchantment')
  assert.match(cast(wizard,stun,{warCaster:true}),/0 \/ 1/)
  apply(wizard,151)
  assert.equal(apply(wizard,40,{victim:'Другая'}),undefined)
})

test('Divine Word applies only the strongest HP effect, with planar return independent of all thresholds',()=>{
  for(const [hp,pattern] of [[20,/мгновенно умирает/],[21,/ошеломление на 1 час/],[30,/ошеломление на 1 час/],
    [31,/слепота на 10 минут/],[40,/слепота на 10 минут/],[41,/Глухота на 1 минуту/],
    [50,/Глухота на 1 минуту/],[51,/Слово не действует/]]){
    const h=hero('cleric')
    assert.match(cast(h,divine),/Харизмы · Сл 15/)
    const result=apply(h,hp).roll(14)
    assert.match(result,pattern)
    assert.doesNotMatch(result,/возвращается на родной план/)
  }
  const h=hero('cleric')
  cast(h,divine,{},8)
  const safe=apply(h,1,{away:true,mode:'adv'}).roll(1,15)
  assert.doesNotMatch(safe,/умирает|возвращается на родной план/)
  const exile=apply(h,250,{victim:'Джинн',away:true}).roll(2)
  assert.match(exile,/на родной план.*24 часов.*Исполнения желаний/s)
  assert.match(apply(h,20,{victim:'Бес',away:true}).roll(2),/мгновенно умирает.*на родной план/s)
  assert.equal(press(h,'finish'),'Проверено целей · 3')
  assert.equal(menu(h,divine,8),'')
  assert.equal(apply(h,25),undefined)
  assert.deepEqual(h.spent,{slot8:1})
})

test('Invalid, cancelled, disconnected, repeated and superseded save callbacks cannot overwrite a journal',()=>{
  const h=hero('cleric')
  cast(h,divine)
  for(const data of [{visible:false},{hp:NaN},{hp:-1},{hp:0.5},{victim:'  '},{victim:'а'.repeat(61)},
    {modifier:1.5},{mode:'other'},{protected:true}])assert.equal(typeof apply(h,10,data),'string')
  const cancelled=apply(h,50),stale=apply(h,50)
  assert.equal(stale.roll(21),undefined)
  stale.target.isConnected=false
  assert.equal(stale.roll(1),undefined)
  const valid=apply(h,50)
  assert.match(valid.roll(1),/Проверено целей · 1/)
  assert.equal(valid.roll(1),undefined)
  assert.equal(cancelled.roll(1),undefined)
  const later=apply(h,1,{victim:'Второй'})
  assert.match(cast(h,divine,{},8),/Проверено целей · 0/)
  assert.equal(later.roll(2),undefined)
  const pending=apply(h,1)
  resetMeta14(h)
  assert.equal(pending.roll(1),undefined)
  assert.equal(apply(h,20),undefined)
})

test('Heightened applies to the first actual save, Distant doubles range and Wild Magic cancels advantage',()=>{
  const h=hero('sorcerer')
  cast(h,stun,{meta:'heightened'})
  apply(h,150)
  assert.equal(repeat(h).dice[0].count,2)
  assert.match(repeat(h).roll(20,1),/Ошеломление сохраняется/)
  assert.equal(repeat(h).dice[0].count,1)
  assert.match(cast(h,kill,{meta:'distant'}),/120 фт/)
  const q=hero('cleric','illusion',Array(3).fill('sorcerer'))
  cast(q,divine,{meta:'heightened'})
  const selected=apply(q,50,{heightened:true})
  assert.equal(selected.dice[0].count,2)
  selected.roll(20,2)
  assert.match(apply(q,20,{victim:'Второй',heightened:true}),/Помеха уже/)
  assert.equal(apply(q,20,{victim:'Второй'}).dice[0].count,1)
  const w=hero('sorcerer')
  w.subclasses.sorcerer=classes14.find(c=>c.id==='sorcerer').sub.findIndex(s=>s.id==='wild')
  w.wild={effects:{21:10}}
  cast(w,stun)
  apply(w,1)
  assert.equal(repeat(w).dice[0].count,2)
  assert.equal(repeat(w,0,{mode:'adv'}).dice[0].count,1)
})

test('Sculpt Spells and Careful Spell use their own actual protection budget without dice',()=>{
  const h=hero('cleric','evocation',['wizard','wizard'])
  cast(h,divine,{protectedCount:1})
  assert.match(apply(h,1,{protected:true,away:true}),/Автоматический успех/)
  assert.match(apply(h,2,{victim:'Второй',protected:true}),/Нет доступной защиты/)
  const q=hero('cleric','illusion',Array(3).fill('sorcerer'))
  q.choices.meta0='Аккуратное заклинание'
  cast(q,divine,{meta:'careful'})
  for(let i=0;i<2;i++)assert.match(apply(q,1,{victim:'Защита '+i,protected:true}),/Автоматический успех/)
  assert.match(apply(q,1,{protected:true}),/Нет доступной защиты/)
  assert.deepEqual(q.spent,{slot7:1,sorcery:1})
})
