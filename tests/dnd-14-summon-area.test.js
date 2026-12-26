import test from 'node:test'
import assert from 'node:assert/strict'
import {areaMenu14,startArea14,deathBurst14,zoneAction14} from '../dnd-14-summon-area.js'

function setup(form){
  const t={form,hp:8,temp:0}
  const h={system:'dnd5e14',focus:{id:'conjure-elemental',left:600},damage:2,
    conjuration:{groups:[{id:'conjure-elemental',left:600,creatures:[t]}]}}
  const d={classic:true,pb:6,mods:[4,5,6,7,8,9]}
  const tools={
    askDice:(label,[group],finish)=>({label,group,roll:(...dice)=>finish(()=>dice.shift())}),
    show:(_,html)=>html,done:text=>text
  }
  const use=(target={},ready=true)=>startArea14(h,t,0,0,target,tools,()=>{
    if(!ready)return false
    t.spent=(t.spent||0)+1
    return true
  })
  const zone=(op,inputs={},extra={})=>{
    const alert={}
    const elements=Object.fromEntries(Object.entries({victim:'А',size:'small',mode:'normal',defense:'normal',modifier:0,...inputs})
      .map(([k,v])=>[k,{value:String(v),valueAsNumber:Number(v),checked:v===true}]))
    const target={form:{elements,querySelector:()=>alert},...extra}
    return zoneAction14(h,d,'zone:'+op,target,tools)??alert.textContent
  }
  const save=(victim,fields)=>zone('save',{victim,...fields})
  const death=()=>{
    t.hp=0
    h.conjuration=null
    return deathBurst14(h,t)
  }
  return {h,d,t,use,zone,save,death}
}

test('A successful common roll spends one action. Cancelling, invalid faces and a rejected commit do not',()=>{
  const {h,t,use,save}=setup('ice-mephit')
  assert.match(areaMenu14(t,1,2),/data-value="area:1:2"/)
  assert.equal(areaMenu14({form:'wolf'},0,0),'')
  assert.equal(deathBurst14(h,{form:'wolf'}),'')
  assert.equal(save('До броска'),undefined)
  assert.equal(use({disabled:true}),undefined)
  const target={},cancel=use(target)
  target.isConnected=false
  assert.equal(cancel.roll(2,3),undefined)
  assert.equal(use({},false).roll(2,3),undefined)
  assert.equal(use().roll(5,1),undefined)
  assert.equal(t.spent,undefined)
  const breath=use()
  assert.deepEqual(breath.group,{count:2,sides:4,bonus:0})
  assert.match(breath.roll(4,3),/Конус 15 фт./)
  assert.equal(breath.roll(1,1),undefined)
  assert.equal(t.spent,1)
  assert.equal(h.damage,2)
})

test('A cone uses one total for every save, independently applying advantage and defenses',()=>{
  const {h,t,use,save,zone}=setup('magma-mephit')
  assert.match(use().roll(5,6),/Ловкости · Сл 11/)
  const victim=save(' <Маг> ',{mode:'adv',modifier:2,defense:'resist'})
  assert.equal(victim.group.count,2)
  const first=victim.roll(1,9)
  assert.match(first,/&lt;Маг&gt;/)
  assert.doesNotMatch(first,/<Маг>/)
  assert.match(first,/Урон · огонь<\/strong> 2 · Сопротивление/)
  assert.equal(victim.roll(1,2),undefined)
  assert.match(save('<маг>'),/уже проверена/)
  const second=save('Б',{mode:'dis',defense:'weak'}).roll(20,10)
  assert.match(second,/Урон · огонь<\/strong> 22 · Уязвимость/)
  assert.match(second,/Предыдущие цели · 1/)
  assert.match(save('В',{defense:'immune'}).roll(1),/0 · Иммунитет/)
  assert.equal(zone('finish'),'Проверено целей · 3')
  assert.equal(save('После закрытия'),undefined)
  assert.equal(t.spent,1)
  assert.equal(h.damage,2)
})

test('Invalid target names, fields and stale rolls never add a victim',()=>{
  const {h,d,use,zone,save}=setup('air-elemental')
  use().roll(7,4,2)
  for(const name of [' ', 'а'.repeat(61)])assert.match(save(name),/Укажите имя/)
  for(const fields of [{modifier:1.5},{modifier:100},{mode:'fake'},{defense:'__proto__'}])
    assert.match(save('А',fields),/Проверьте/)
  assert.equal(zone('save',{},{isConnected:false}),undefined)
  assert.equal(save('А').roll(21),undefined)
  const a=save('А'),b=save('Б')
  assert.match(a.roll(13),/дробящий<\/strong> 7</)
  assert.equal(b.roll(1),undefined)
  d.classic=false
  assert.equal(save('Б'),undefined)
  d.classic=true
  const next=save('Б')
  h.focus=null
  assert.equal(next.roll(4),undefined)
  assert.equal(save('В'),undefined)
})

test('Whirlwind adds the fixed bonus once, halves on success and includes collision rules on failure only',()=>{
  const {use,save}=setup('air-elemental')
  const attack=use()
  assert.deepEqual(attack.group,{count:3,sides:8,bonus:2})
  assert.match(attack.roll(4,4,5),/Силы · Сл 13/)
  const pass=save('А').roll(13)
  assert.doesNotMatch(pass,/отброшена/)
  assert.match(pass,/дробящий<\/strong> 7</)
  const fail=save('Б').roll(12)
  assert.match(fail,/дробящий<\/strong> 15</)
  assert.match(fail,/отброшена.*20 фт.*1к6.*Ловкости Сл 13/)
})

test('Whelm pushes out a successful target and can grapple one Large or two smaller targets for this resolution',()=>{
  for(const size of ['large','small']){
    const {use,save}=setup('water-elemental')
    assert.match(use().roll(6,3),/Силы · Сл 15/)
    assert.match(save('А',{size:'invalid'}),/размер/)
    assert.match(save('А').roll(15),/дробящий<\/strong> 0<.*Цель вытолкнута/)
    assert.match(save('Б',{size:'huge'}).roll(3),/дробящий<\/strong> 13<.*слишком велика/)
    assert.match(save('В',{size}).roll(14),/захвачена и опутана.*Освобождение Сл 14/)
    assert.match(save('Г',{size:'large'}).roll(4),/Захват занят/)
    const last=save('Д').roll(2).split('</details>').at(-1)
    assert.match(last,size==='large'?/Захват занят/:/захвачена и опутана/)
    assert.match(save('Е').roll(1).split('</details>').at(-1),/Захват занят/)
  }
})

test('A later Whelm accounts for targets the elemental still holds from a previous turn',()=>{
  const {t,use,save}=setup('water-elemental')
  assert.match(areaMenu14(t,0,0),/name="occupied"/)
  const target=value=>({form:{elements:{occupied:{value}}}})
  assert.equal(use(target('3')),undefined)
  use(target('1')).roll(4,4)
  assert.match(save('А',{size:'large'}).roll(8),/Захват занят/)
  assert.match(save('Б').roll(5),/захвачена и опутана/)
  assert.match(save('В').roll(1).split('</details>').at(-1),/Захват занят/)
})

test('Dust breath blinds on Dexterity failure, dust burst on Constitution failure without a damage roll',()=>{
  const {t,use,zone,save,death}=setup('dust-mephit')
  assert.match(use(),/Ловкости · Сл 10/)
  assert.equal(t.spent,1)
  assert.doesNotMatch(save('А').roll(10),/ослеплена/)
  assert.match(save('Б').roll(9),/ослеплена на минуту.*в конце каждого/)
  assert.match(death(),/подтвердил гибель/)
  assert.equal(save('В'),undefined)
  assert.match(zone('burst'),/Подтвердите гибель/)
  assert.match(zone('burst',{death:true}),/Телосложения · Сл 10/)
  assert.match(save('В').roll(9),/ослеплена на минуту.*в каждый свой ход/)
  assert.equal(zone('burst',{death:true}),undefined)
})

test('Steam breath deals half on success but a steam death burst deals none',()=>{
  const {use,death,zone,save}=setup('steam-mephit')
  use().roll(7)
  assert.match(save('А').roll(10),/огонь<\/strong> 3</)
  death()
  const before=zone('burst',{death:true})
  const burst=zone('burst',{death:true})
  assert.match(burst.roll(7),/Радиус 5 фт./)
  assert.equal(before.roll(5),undefined)
  assert.equal(burst.roll(6),undefined)
  assert.match(save('А').roll(10),/огонь<\/strong> 0</)
  assert.match(save('Б').roll(9),/огонь<\/strong> 7</)
})

test('Ice, magma and magmin bursts use their individual areas, dice, damage type and ignition',()=>{
  for(const [form,radius,dc,dice,type] of [
    ['ice-mephit',5,10,[7],'рубящий'],['magma-mephit',5,11,[6,3],'огонь'],['magmin',10,11,[6,3],'огонь']
  ]){
    const {death,zone,save}=setup(form)
    assert.match(death(),new RegExp('Радиус '+radius+' фт.'))
    const start=zone('burst',{death:true})
    assert.equal(start.group.sides,dice.length===1?8:6)
    const html=start.roll(...dice)
    assert.equal(html.includes('Воспламеняются'),form==='magmin')
    assert.match(save('А').roll(dc),new RegExp('Урон · '+type+'</strong> '+(dc===10?3:4)+'<'))
  }
})
