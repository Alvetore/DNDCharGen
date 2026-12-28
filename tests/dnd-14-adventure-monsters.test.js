import test from 'node:test'
import assert from 'node:assert/strict'
import {adventureMonsters14 as monsters,adventureFamilies14,adventureGear14} from '../dnd-14-adventure-monsters.js'
import {guide14} from '../dnd-14-book.js'
import {sigilSkills14} from '../dnd-14-backgrounds.js'
import {entryFor,findEntries,dndGuide} from '../book.js'
import {article} from '../views.js'
import {create14,read14} from '../dnd-14.js'
import {toLss,fromLss} from '../lss.js'

const search=(q,filters={})=>findEntries(9,q,filters,new Set(),guide14)
const key=id=>'14/bestiary/'+id
const card=n=>entryFor(key(monsters.find(m=>m.id.startsWith(n+'-')).id))

test('2014 adventures have distinct, searchable local cards with stable source URLs',()=>{
  assert.equal(monsters.length,2068)
  assert.equal(new Set(monsters.map(m=>m.brief)).size,2068)
  for(const [code,count] of [['OTA',101],['WDMM',108],['SKT',94],['COS',89],['WDH',90],['TOA',88],
    ['IDRF',83],['BGDA',59],['GOS',60],['CM',40],['WBW',50],['TYP',20],['VRGR',31],['JRC',35],['KGV',38],['PBSO',28],
    ['LMOP',6],['HDQ',15],['POA',42],['SDQ',29],['MC2',11],['AI',40],['V:ER',34],['QIS',32],
    ['RLW',38],['MOT',52],['VD',1],['GGR',81],['SCC',47],['PAM',55],['BMT',37],['MC4',25],['SAS',92],['MC1',10],['EGW',76],['CRCN',68],['BPGG',71],['GSF',4],['DMG',10],['MTF',2],['TCE',18],['VGM',12],['XGE',2],['AL',44],
    ['EKDIP',9],['EKSLW',7],['EKSDW',2],['EKDC',2],['ROT',9],['AL00-06',15],
    ['MFF1',17],['HT',2],['IMR',5],['LDR',9],['AAM',4],['HaT',7],['MiM',6],['MC3',5],['DLCT',1]])
    assert.equal(monsters.filter(m=>m.source===code).length,count)
  for(const m of monsters){
    const e=entryFor(key(m.id))
    assert.equal(e.monster14,m)
    assert.equal(e.source,'https://dnd.su/bestiary/'+m.id+'/')
    assert.ok(e.classic&&!dndGuide.book.has(e.key))
    assert.ok(e.fields.Источник&&e.brief.length>80,m.id)
    if(m.scores.length===6)assert.ok(e.fields.Чувства,m.id)
    for(const name of [m.name,m.en,...m.aliases])assert.ok(search(name,{bookCode:m.source}).includes(e),m.id+' '+name)
    const html=article(e.key)
    assert.match(html,/art14-mm/)
    assert.doesNotMatch(html,/undefined|NaN|\{@|data-action="(?:enemy|encounter|toActions)"|next\.dnd\.su/,m.id)
    assert.ok(html.includes('href="'+e.source+'"'))
    assert.equal(html.includes('<span>Атаки</span>'),m.attacks.length>0)
  }
})

test('fixed hit points and unrated constructs stay distinct from rolled HP and CR 0',()=>{
  // Keep the listed hit points and check that each exception also explains the CON calculation.
  const printedHp=new Map([
    [7689,[11,'2к8+2',14]],[5965,[22,'4к8+4',14]],[5988,[22,'4к8+4',14]],
    [5974,[137,'10к20+32',18]],[6000,[137,'10к20+32',18]],[20456,[17,'5к6',9]],
    [17384,[45,'7к8+14',10]]
  ])
  const unrated=search('',{bookCode:'WDMM',challenge:'Без ПО'})
  assert.deepEqual(new Set(unrated),new Set([6186,6229,6123,6119].map(card)))
  assert.ok(unrated.every(e=>e.kind==='Конструкт'&&!e.detail.includes('ПО Без ПО')))
  assert.ok(search('Space Hamster',{bookCode:'WDMM',challenge:'0'}).includes(card(6159)))
  assert.equal(search('Animated Staff',{bookCode:'WDMM',challenge:'0'}).length,0)
  assert.equal(card(6119).fields.Хиты,'40')
  assert.equal(card(6160).fields.Хиты,'111')
  assert.equal(card(6186).size,'Большой')
  assert.equal(card(5906).monster14.scores[3],16)
  assert.ok(search('Vantha Coaxrock').includes(card(5906)))
  for(const id of [5386,6219])assert.match(card(id).monster14.speed.Полёт,/^60 .*гибрида/)
  for(const m of monsters){
    assert.equal(m.scores.length,({Объект:0,Транспорт:3})[m.kind]??6,m.id)
    assert.ok(m.scores.every(x=>Number.isInteger(x)&&x>=1&&x<=30),m.id)
    assert.ok(parseInt(m.ac)>0,m.id)
    if(m.challenge==='По уровню'&&typeof m.hp==='string'){
      if(m.source==='BMT')assert.ok(['8401-reaper-spirit','13238-deck-defender'].includes(m.id),m.id)
      else{
        assert.equal(m.source,'TCE')
        assert.match(m.hp,/уровень/)
      }
      continue
    }
    if(m.id==='867-avatar-of-death'){
      assert.equal(m.challenge,'Без ПО')
      assert.equal(entryFor(key(m.id)).fields.Хиты,'Половина максимума хитов призывателя')
      continue
    }
    if(m.id==='8048-meeseeks'){
      assert.equal(m.challenge,'0')
      assert.equal(m.dice,'')
      assert.equal(entryFor(key(m.id)).fields.Хиты,'Иммунитет ко всему урону')
      continue
    }
    assert.ok(m.hp>0,m.id)
    if(!m.dice){
      assert.equal(entryFor(key(m.id)).fields.Хиты,String(m.hp))
      continue
    }
    const [,count,die,bonus='0']=/^(\d+)к(4|6|8|10|12|20)([+-]\d+)?$/.exec(m.dice)
    const base=Math.floor(count*(+die+1)/2),con=count*Math.floor((m.scores[2]-10)/2)
    const printed=printedHp.get(parseInt(m.id))
    if(printed){
      assert.deepEqual([m.hp,m.dice,m.scores[2]],printed,m.id)
      const modifier=con>0?'+'+con:con||''
      assert.ok(m.facts['Кости хитов'].includes((base+con)+' ('+count+'к'+die+modifier+')'),m.id)
    }else assert.equal(+bonus,con,m.id)
    assert.equal(m.hp,base+Number(bonus),m.id)
  }
})

test('attack, legendary and spell details are specific to the adventure stat block',()=>{
  assert.equal(monsters.flatMap(m=>m.attacks).length,3167)
  assert.equal(card(5864).fields['Легендарные действия · 2 за раунд'],'Хвост (1), Сводящий с ума взор (1)')
  assert.match(card(5864).full,/4к10\+9, некротический 4к10/)
  assert.match(card(6144).fields.КЗ,/14 с посохом силы, 17/)
  assert.match(card(6144).fields.Заклинания,/Сл 17 · атака \+11 с посохом/)
  assert.match(card(6146).full,/некротический 4к8/)
  assert.match(card(6119).full,/\+5 · 5 фт. · дробящий 2к6, холод 1/)
  assert.match(card(6163).full,/кислота 6к6 .*12к6/)
  assert.match(card(5901).full,/Кинжал .*дальняя \+5/)
  assert.match(card(5844).full,/Коготь.*рубящий 1к4\+4/)
  assert.match(card(5897).full,/колющий 1к10\+1/)
  assert.deepEqual(card(5382).linkedFields['9 ур. · 1 ячейка'],['14/spells/meteor-swarm','14/spells/wish'])
  assert.deepEqual(card(5382).linkedFields['Скипетр · 4-й круг · Сл 16'],['14/spells/thunderwave'])
  let count=0
  for(const m of monsters){
    const e=entryFor(key(m.id))
    for(const [label,ids] of Object.entries(m.magic)){
      assert.deepEqual(e.linkedFields[label],ids.map(id=>'14/spells/'+id))
      const level=/^(\d) ур\./.exec(label)
      for(const path of e.linkedFields[label]){
        const spell=guide14.book.get(path)
        assert.equal(spell.type,0)
        if(level)assert.equal(spell.spell.level,Number(level[1]),m.id)
        count++
      }
    }
  }
  assert.equal(count,6579)
})

test('Storm King allies, animals and the shared tressym keep their source and rating',()=>{
  const allies=search('',{bookCode:'SKT',challenge:'Без ПО'})
  assert.equal(allies.length,18)
  assert.ok(allies.includes(card(7774)))
  assert.equal(card(7774).fields.Скорость,'Ходьба 20 фт.')
  assert.equal(card(7771).fields.Хиты,'52 (8к8+16)')
  assert.equal(card(7785).fields.Хиты,'58 (9к8+18)')
  assert.equal(card(7733).fields.Хиты,'195 (17к12+85)')
  assert.equal(card(7739).fields.Скорость,'0 фт.')
  assert.match(card(7739).full,/Безоружный удар.*3к4\+5/)
  assert.match(card(7724).full,/Хвост.*10 фт.*Сл 14/)
  const zero=search('',{bookCode:'SKT',challenge:'0'})
  assert.ok(zero.includes(card(7740))&&zero.includes(card(6402)))
  assert.ok(allies.every(e=>!zero.includes(e)))
  assert.deepEqual(search('Tressym',{bookCode:'BGDA'}),[card(6402)])
  assert.deepEqual(search('Трессим',{bookCode:'SKT'}),[card(6402)])
  assert.ok(card(5601).related.includes(key('ancient-blue-dragon')))
})

test('Barovia preserves forms, limited magic and separate actions',()=>{
  const strahd=card(960)
  assert.equal(strahd.fields['Легендарные действия · 3 за раунд'],'Перемещение (1), Безоружный удар (1), Укус (2)')
  assert.match(strahd.fields.Скорость,/40 фт. в облике волка.*20 фт. .*тумана/)
  assert.deepEqual(strahd.linkedFields['3 ур. · 3 ячейки'],['14/spells/animate-dead','14/spells/fireball','14/spells/nondetection'])
  assert.equal(card(4663).linkedFields['Книга заклинаний'].length,9)
  assert.deepEqual(Object.keys(card(4699).monster14.magic),['Заговоры'])
  assert.deepEqual(card(4795).linkedFields['Сглаз · один эффект на выбор'],['14/spells/animal-friendship','14/spells/charm-person','14/spells/hold-person'])
  assert.match(card(950).monster14.attacks[1],/корни.*1к6\+6/)
  assert.match(card(950).monster14.attacks[2],/Укус .*3к8\+6/)
  assert.equal(card(4679).fields.Хиты,'2')
  assert.deepEqual(card(4679).monster14.attacks,[])
  assert.equal(card(4769).monster14.speed.Полёт,40)
  assert.match(card(4813).fields.Чувства,/тёмное зрение 60/)
})

test('adventure equipment links open existing 2014 items without replacing spells',()=>{
  assert.equal(Object.keys(adventureGear14).length,203)
  assert.equal(Object.values(adventureGear14).flat().length,286)
  for(const [id,gear] of Object.entries(adventureGear14)){
    const e=entryFor(key(id))
    assert.equal(new Set(gear).size,gear.length)
    assert.deepEqual(e.linkedFields['Магические предметы'],gear.map(item=>'14/gear/'+item))
    for(const path of e.linkedFields['Магические предметы'])assert.equal(guide14.book.get(path).type,8)
  }
  assert.equal(card(7764).fields['Магические предметы'],'Скипетр Королнора')
  assert.ok(card(7764).linkedFields.Неограниченно.length)
  assert.match(card(7732).fields['Магические предметы'],/Секира Гурта/)
  assert.match(card(7732).fields.Чувства,/Восприятие 14/)
  for(const n of [5604,4663])assert.match(card(n).fields['Сопротивление урону'],/холод .*кольцо/)
  for(const n of [7719,4799,4777])assert.match(card(n).fields['Сопротивление урону'],/от заклинаний.*Под «Каменной кожей»/)
})

test('shared Waterdeep and Chult sources resolve to the same pinned entry',()=>{
  for(const [id,q,books] of [[5120,'Сокол',['WDH','PHB']],[2642,'Chwinga',['TOA','IDRF','CM']]]){
    const e=card(id)
    assert.deepEqual(e.bookCodes,books)
    for(const bookCode of books){
      // The MM hawk also has the alias «Сокол» in the player's handbook.
      const expected=bookCode==='PHB'?[entryFor(key('hawk')),e]:[e]
      assert.deepEqual(new Set(search(q,{bookCode})),new Set(expected))
    }
    assert.equal(search(q).filter(x=>x.key===e.key).length,1)
  }
  const hero=create14()
  hero.refs=[card(5120).key,card(2642).key,card(1232).key,card(5376).key]
  assert.deepEqual(read14(hero).refs,hero.refs)
  assert.deepEqual(fromLss(toLss(hero)).hero.refs,hero.refs)
})

test('Waterdeep distinguishes eye rays, Blackstaff charges and unrated profiles',()=>{
  const xanathar=card(5376)
  assert.equal(xanathar.fields['В логове'],'ПО 14')
  assert.equal(xanathar.fields['Легендарные действия · 3 за раунд'],'Луч из глаз (1)')
  assert.equal(Object.keys(xanathar.fields).filter(k=>/^\d+ · /.test(k)).length,10)
  assert.match(xanathar.fields['9 · Расщепление'],/10к8/)
  assert.match(xanathar.fields['10 · Смерть'],/10к10/)
  assert.ok(xanathar.related.includes(key('beholder')))
  assert.equal(xanathar.linkedFields['Магические предметы'].length,3)
  assert.match(card(5298).fields['Скрытая атака · раз за ход'],/7к6/)
  assert.match(card(5339).fields['После возвращения к жизни'],/боевой топор/)
  const vajra=card(5211)
  assert.deepEqual(vajra.linkedFields['Посох · 5 зарядов · 5-й уровень'],['14/spells/fireball','14/spells/lightning-bolt'])
  assert.deepEqual(vajra.linkedFields['Магические предметы'],['14/gear/item-2446'])
  assert.ok(vajra.linkedFields['3 ур. · 3 ячейки'].includes('14/spells/counterspell'))
  assert.match(card(5105).fields.Заклинания,/Сл 13.*7-го уровня/)
  assert.match(card(5110).fields.Заклинания,/ХАР.*бард/)
  assert.deepEqual(new Set(search('',{bookCode:'WDH',challenge:'Без ПО'})),new Set([5360,5361,5359,5367,5115,5123].map(card)))
  assert.equal(card(5123).fields.Хиты,'1')
  assert.ok(search('Falcon',{bookCode:'WDH',challenge:'0'}).includes(card(5120)))
})

test('Tomb of Annihilation preserves unusual spell slots, curses and creature variants',()=>{
  const lich=card(1232)
  assert.deepEqual(lich.linkedFields['3 ур. · неограниченно'],['14/spells/animate-dead','14/spells/counterspell'])
  assert.deepEqual(lich.linkedFields['9 ур. · 2 ячейки'],['14/spells/power-word-kill','14/spells/time-stop'])
  assert.match(lich.fields['Призыв проклятья'],/Сл 23/)
  assert.match(lich.fields['Легендарные действия · 3 за раунд'],/Талисман сферы \(2\)/)
  assert.ok(lich.linkedFields['Магические предметы'].includes('14/gear/dmg-228'))
  assert.match(card(1625).fields['Проклятие смерти'],/127.*107/)
  assert.equal(card(6067).fields.Хиты,'79')
  assert.deepEqual(card(6014).linkedFields['7 ур. · 1 ячейка'],['14/spells/fire-storm'])
  assert.match(card(6014).monster14.speed.Полёт,/^30 /)
  assert.match(card(6014).fields['Огненное дыхание'],/ЛОВ Сл 15/)
  assert.doesNotMatch(card(6074).brief,/лука/)
  assert.deepEqual(card(6006).linkedFields['Кольцо · 1 заряд'],['14/spells/sleet-storm','14/spells/spike-growth'])
  assert.equal(card(6010).size,'Средний')
  assert.equal(card(6011).size,'Маленький')
  assert.ok(card(6011).related.includes(card(6010).key))
  assert.equal(card(6056).fields.Хиты,'200')
  assert.ok(card(6017).related.includes(key('tyrannosaurus-rex')))
})

test('Icewind Dale keeps the three forms of Auril and the two Dzaan profiles distinct',()=>{
  const forms=[5724,5726,5728].map(card)
  assert.deepEqual(new Set(search('Auril',{bookCode:'IDRF'})),new Set(forms))
  assert.deepEqual(forms.map(e=>e.monster14.hp),[95,136,136])
  assert.deepEqual(forms.map(e=>e.fields['Уязвимость к урону']),['излучение','огонь','звук'])
  assert.deepEqual(forms.map(e=>parseInt(e.fields['Легендарное сопротивление'])),[2,2,1])
  for(const e of forms)assert.deepEqual(new Set(e.related),new Set(forms.filter(f=>f!==e).map(f=>f.key)))
  assert.match(forms[1].fields['Хрупкая Дева · смена формы'],/третьей форме.*60 футов/)
  assert.match(forms[2].brief,/следующего зимнего солнцестояния/)
  assert.match(forms[2].fields['Возрождение в солнцестояние'],/поклоняются/)
  const wizard=card(5736),copy=card(5735)
  assert.equal(wizard.kind,'Гуманоид')
  assert.equal(copy.kind,'Конструкт')
  assert.equal(copy.fields.Хиты,'24')
  assert.ok(wizard.linkedFields['5 ур. · 1 ячейка'])
  assert.ok(copy.linkedFields['2 ур. · 2 ячейки'])
  assert.equal(copy.linkedFields['5 ур. · 1 ячейка'],undefined)
  assert.deepEqual(card(5745).linkedFields['Исходное заклинание'],['14/spells/bigbys-hand'])
  assert.match(card(5809).fields.Чувства,/не видит и не слышит/)
})

test('Ice Troll Heart is a pinnable object with no creature stats or CR zero',()=>{
  const heart=card(10611)
  assert.deepEqual(search('',{kind:'Объект',bookCode:'IDRF'}),[heart])
  assert.deepEqual(search('Ice Troll Heart',{bookCode:'IDRF',challenge:'Без ПО'}),[heart])
  assert.equal(search('Сердце ледяного тролля',{challenge:'0'}).length,0)
  assert.equal(heart.fields.КЗ,'13')
  assert.equal(heart.fields.Хиты,'4')
  assert.deepEqual(heart.movement,[])
  for(const name of ['Скорость','Чувства','Мировоззрение'])assert.equal(heart.fields[name],undefined)
  assert.doesNotMatch(article(heart.key),/mmScores14|<span>Атаки<\/span>/)
  assert.match(heart.fields.Метель,/10 минут.*8 часов/)
  assert.deepEqual(heart.linkedFields['Похожий эффект'],['14/spells/control-weather'])
  assert.deepEqual(heart.linkedFields['Магические предметы'],['14/gear/dmg-69'])
  assert.ok(card(5754).related.includes(heart.key))
  const hero=create14()
  hero.refs=[heart.key,card(5726).key,card(6371).key,card(6420).key]
  assert.deepEqual(read14(hero).refs,hero.refs)
  assert.deepEqual(fromLss(toLss(hero)).hero.refs,hero.refs)
})

test('Avernus has its own Zariel, Lulu and story-specific magic restrictions',()=>{
  const zariel=card(6371),lulu=card(6420)
  assert.ok(search('Зариэль',{bookCode:'BGDA'}).includes(zariel))
  assert.deepEqual(search('Archduke Zariel of Avernus',{bookCode:'BGDA'}),[zariel])
  assert.ok(zariel.related.includes(key('7086-zariel')))
  assert.match(zariel.full,/Маталоток.*холод 3к6/)
  assert.deepEqual(zariel.linkedFields['Магические предметы'],['14/gear/item-2249'])
  assert.match(lulu.fields['Врождённая магия'],/вместе с памятью/)
  assert.deepEqual(lulu.linkedFields['По 1 в день · без ошибки'],['14/spells/teleport'])
  assert.ok(lulu.related.includes(card(6385).key))
  assert.deepEqual(search('Оллифант',{bookCode:'BGDA'}),[card(6385)])
  assert.match(card(6440).fields['Врождённая магия'],/недоступна/)
  assert.match(card(6440).full,/^Укус\. Ближняя/)
  assert.equal(card(4852).size,'Крошечный')
  assert.match(card(6431).fields.Скорость,/летучая мышь.*туман/)
})

test('Saltmarsh keeps the juvenile kraken, aquatic variants and fixed traits distinct',()=>{
  const kraken=card(7513)
  assert.deepEqual(search('Juvenile Kraken',{bookCode:'GOS'}),[kraken])
  assert.ok(kraken.related.includes(key('kraken')))
  assert.equal(kraken.fields.Хиты,'207 (18к12+90)')
  assert.match(kraken.fields['Как выбраться'],/35.*ТЕЛ Сл 23/)
  assert.match(kraken.fields['Захват и проглатывание'],/6к6/)
  assert.equal(kraken.fields['Легендарные действия · 3 за раунд'],'Атака щупальцем (2), Бросок (1), Облако чернил (3)')
  assert.match(kraken.fields['Облако чернил · под водой'],/40 футов.*2к10.*Сл 18/)
  assert.match(card(7564).full,/Укус.*2к10\+5/)
  assert.equal(card(7555).fields['Сопротивление урону'],'колющий, рубящий')
  assert.match(card(7504).fields['Некротические чернила · перезарядка 5–6'],/гуманоид.*синегнилью/)
  for(const id of [7501,7502,7503,7504])assert.match(card(id).fields['После продолжительного отдыха'],/ТЕЛ Сл 12.*4к8/)
  assert.deepEqual(search('',{bookCode:'GOS',size:'Большой рой средних'}),[card(7555)])
  assert.deepEqual(search('',{bookCode:'GOS',size:'Большой рой крошечных'}),[card(7549)])
  assert.deepEqual(card(7531).monster14.scores,[12,14,12,11,10,13])
  assert.match(card(7532).fields.Чувства,/Восприятие 15/)
  assert.ok(card(7550).linkedFields['3 ур. · 3 ячейки'].includes('14/spells/fear'))
  assert.deepEqual(card(7505).monster14.attacks,[])
})

test('Candlekeep separates breath effects, limited powers and item references',()=>{
  const dragon=card(5058),ghost=card(5015)
  assert.match(dragon.fields['Холод или некротическая энергия'],/15к8.*ТЕЛ Сл 21.*15к10.*ЛОВ Сл 21/)
  assert.match(dragon.fields['Парализующий газ'],/ТЕЛ Сл 21/)
  assert.equal(ghost.fields.Мировоззрение,undefined)
  assert.equal(ghost.fields.Хиты,'104 (16к12)')
  assert.deepEqual(ghost.linkedFields['3 в день'],['14/spells/telekinesis'])
  assert.match(ghost.full,/3к8\+8/)
  assert.match(card(5055).fields['Вспышка молнии · 3 раза в день'],/8к6.*ЛОВ Сл 16/)
  assert.equal(card(5078).monster14.scores[3],16)
  assert.match(card(5078).fields.Чувства,/Восприятие 24/)
  assert.match(card(5039).fields['Песочное дыхание · перезарядка 5–6'],/15к6 рубящего/)
  assert.match(card(5066).brief,/1000 фунтов/)
  assert.deepEqual(card(5013).linkedFields['Магические предметы'],['14/gear/dmg-197'])
  assert.deepEqual(card(3641).linkedFields['Магические предметы'],['14/gear/item-2121'])
  assert.ok(card(3641).related.includes(card(5048).key))
  assert.deepEqual(search('Сапфировый страж',{bookCode:'CM'}),[card(5065)])
})

test('Saltmarsh and Candlekeep reuse shared URLs but preserve distinct printed variants on the sheet',()=>{
  for(const [id,q,books] of [[9492,'Sea lion',['GOS','TYP']],[6905,'Верворон',['CM','VRGR']]]){
    assert.deepEqual(card(id).bookCodes,books)
    for(const bookCode of books)assert.deepEqual(search(q,{bookCode}),[card(id)])
  }
  assert.ok(card(6905).related.includes(card(949).key))
  assert.deepEqual(search('Wereraven',{bookCode:'COS'}),[card(949)])
  assert.deepEqual(search('Meenlock',{bookCode:'CM'}),[card(8895)])
  assert.ok(card(8895).related.includes(key('6835-meenlock')))
  const hero=create14()
  hero.refs=[card(7513).key,card(9492).key,card(6905).key,card(949).key,card(2642).key,card(5058).key]
  assert.deepEqual(read14(hero).refs,hero.refs)
  assert.deepEqual(fromLss(toLss(hero)).hero.refs,hero.refs)
})

test('Witchlight distinguishes both hands and links the Hourglass Coven and Iggwilv',()=>{
  const witch=card(8396),bookCode='WBW'
  for(const name of ['Таша','Zybilna','Iggwilv the Witch Queen'])
    assert.ok(search(name,{bookCode}).includes(witch))
  assert.ok(witch.linkedFields['Магические предметы'].includes('14/gear/item-2847'))
  assert.ok(witch.linkedFields['По 1 в день'].includes('14/spells/wish'))
  assert.match(witch.fields['Тёмная речь'],/МДР Сл 22.*2к10/)
  for(const id of [8411,8412,8413]){
    const hag=card(id)
    assert.ok(witch.related.includes(hag.key))
    assert.equal(hag.linkedFields['Общие заклинания шабаша'].length,6)
    assert.match(hag.fields['Шабаш Песочных часов'],/30 футов.*рассвета/)
  }
  for(const [id,size,hp] of [[8428,'Маленький','7 (2к6)'],[8395,'Средний','9 (2к8)']]){
    assert.deepEqual(search('Witchlight Hand',{bookCode,size}),[card(id)])
    assert.equal(card(id).fields.Хиты,hp)
    assert.match(card(id).fields['Тайное владение'],/Акробатика \+6.*Уход за животными \+5/)
  }
  assert.equal(card(8369).size,'Средний рой крошечных')
  assert.match(card(8372).full,/Хвост.*15 фт\./)
})

test('Yawning Portal keeps equipment bonuses, spellbook and prepared spells separate',()=>{
  const knight=card(17442),wizard=card(17441),kraken=card(17439)
  assert.deepEqual(search('Malformed Kraken',{bookCode:'TYP'}),[kraken])
  assert.ok(kraken.related.includes(card(7513).key))
  assert.ok(kraken.related.includes(key('kraken')))
  assert.match(kraken.fields.Гроза,/150 фт.*3к10.*ЛОВ Сл 16/)
  assert.equal(knight.fields.КЗ,'18 (кольчуга, щит)')
  assert.match(knight.full,/Длинный меч.*\+6.*1к8\+4/)
  assert.deepEqual(knight.linkedFields['Магические предметы'],['14/gear/item-2421'])
  assert.ok(knight.related.includes(wizard.key))
  assert.deepEqual(wizard.linkedFields['Книга заклинаний'],['14/spells/detect-magic','14/spells/silent-image'])
  assert.equal(wizard.linkedFields['1 ур. · 2 ячейки'].length,4)
  assert.match(card(17415).brief,/В конце каждого хода пращника/)
  assert.match(card(17422).full,/кислота 3к6 и холод 2к10/)
})

test('Ravenloft distinguishes mythic actions, undead boons and optional horror forms',()=>{
  const rider=card(6863),priest=card(6882),horror=card(6903)
  assert.equal(rider.fields['Легендарное сопротивление'],'2 в день')
  assert.match(rider.brief,/97 хитов.*11 800/)
  assert.match(rider.fields['Мифические действия'],/После зова.*легендарные/)
  assert.match(rider.fields['Вопль безголового (2)'],/3к10.*Сл 15.*10 временных/)
  assert.ok(rider.related.includes(card(6862).key))
  assert.equal(card(6862).monster14.attacks.length,3)
  assert.equal(Object.keys(priest.fields).filter(k=>/^[1-6] · /.test(k)).length,6)
  assert.ok(priest.related.includes(key('flameskull')))
  assert.match(priest.fields.Заклинания,/только при результате 6/)
  assert.deepEqual(priest.linkedFields['Перезарядка 5–6'],['14/spells/circle-of-death'])
  assert.match(horror.fields['Иммунитет к состояниям'],/только с Аберрантным доспехом/)
  assert.match(horror.fields['Заряд порчи · перезарядка 5–6'],/7к12.*замены/)
  assert.equal(Object.keys(horror.fields).filter(k=>/^[1-4] · .*порча$/.test(k)).length,4)
  assert.equal(card(6870).fields.Хиты,'85 (9к8+45)')
  assert.match(card(6870).fields['Кровавая рвота · перезарядка 5–6'],/ТЕЛ Сл 16.*4к8/)
  assert.match(card(6889).full,/2к12\+7/)
  assert.ok(card(6888).related.includes(card(6889).key))
  const hero=create14()
  hero.refs=[card(8428),card(8395),card(8396),card(17439),rider,priest,horror].map(e=>e.key)
  assert.deepEqual(read14(hero).refs,hero.refs)
  assert.deepEqual(fromLss(toLss(hero)).hero.refs,hero.refs)
})

test('Radiant Citadel separates individual powers and conditional damage from standard profiles',()=>{
  const dragon=card(8407),archmage=card(8533),anarchist=card(8529)
  assert.deepEqual(search('Bakunawa',{bookCode:'JRC'}),[dragon])
  assert.match(dragon.fields.Чувства,/пассивное Восприятие 21/)
  assert.match(dragon.brief,/30 урона.*Сл 16/)
  assert.match(dragon.fields['Легендарные действия · 3 за раунд'],/Удары молнии \(3\)/)
  assert.match(dragon.fields['Удары молнии'],/60 фт.*Сл 15.*4к10/)
  assert.match(archmage.fields['Заклинания до боя'],/Каменная кожа/)
  assert.deepEqual(archmage.linkedFields['9 ур. · 1 ячейка'],['14/spells/time-stop'])
  assert.deepEqual(card(8490).linkedFields['3 в день'],['14/spells/wall-of-fire'])
  assert.ok(anarchist.related.includes(key('spy')))
  assert.deepEqual(anarchist.monster14.magic,{})
  assert.match(anarchist.fields['Скрытая атака · раз за ход'],/2к6/)
  assert.match(card(8403).brief,/союзники.*10 футов.*преимуществом/)
  assert.match(card(8400).fields['Каждый час'],/ТЕЛ Сл 13.*истощения/)
  assert.ok(card(8399).related.includes(key('crawling-claw')))
})

test('Golden Vault keeps six rivals searchable and separately pinnable across three level bands',()=>{
  const filters={bookCode:'KGV'}
  const rivals=[[12714,12715,12716],[12717,12718,12719],[12720,12721,12722],
    [12723,12725,12726],[12727,12728,12729],[12730,12732,12733]]
  for(const ids of rivals){
    const versions=ids.map(card)
    assert.deepEqual(versions.map(e=>e.fields['Уровни группы']),['1–4','5–8','9–11'])
    for(const e of versions)for(const other of versions)
      if(e!==other)assert.ok(e.related.includes(other.key))
  }
  const middleBand=new Set(rivals.map(ids=>card(ids[1])))
  assert.deepEqual(new Set(search('уровни 5–8',filters)),middleBand)
  // Plain hyphens split the query into words. Exact aliases rank ahead of matches in stats.
  assert.deepEqual(new Set(search('уровни 5-8',filters).slice(0,6)),middleBand)
  assert.equal(search('Sabrina Kilgore',filters).length,3)
  assert.equal(search('Энна Галакиир',filters).length,3)
  assert.deepEqual(search('Молодой потустороний ужас',filters),[card(12711)])
  assert.deepEqual(search('Молодой потусторонний ужас',filters),[card(12711)])
  assert.equal(card(12714).fields.Навыки,'Атлетика +4, Обман +4')
  assert.deepEqual(card(12715).monster14.magic,{})
  assert.deepEqual(card(12716).linkedFields['5 ур. · 1 ячейка'],['14/spells/cone-of-cold'])
  assert.match(card(12693).fields['Возмездие исчадия'],/5 фт.*4к6.*ТЕЛ Сл 14/)
  assert.match(card(12751).fields['Огненное контрзаклинание'],/проверку ИНТ/)
  assert.doesNotMatch(card(12752).fields['Иммунитет к урону'],/кислота/)
  for(const id of [12690,12703])assert.deepEqual(card(id).monster14.attacks,[])
  const hero=create14()
  hero.refs=rivals[0].map(id=>card(id).key)
  assert.deepEqual(read14(hero).refs,hero.refs)
  assert.deepEqual(fromLss(toLss(hero)).hero.refs,hero.refs)
})

test('Phandelver links the two staves to their spells and shares Sildar with Lost Mine',()=>{
  const mage=card(12555),spider=card(12556),sildar=card(23)
  assert.deepEqual(sildar.bookCodes,['PBSO','LMOP'])
  for(const bookCode of sildar.bookCodes)assert.deepEqual(search('Sildar Hallwinter',{bookCode}),[sildar])
  assert.equal(sildar.fields.Чувства,'пассивное Восприятие 12')
  assert.ok(mage.related.includes(sildar.key)&&mage.related.includes(spider.key))
  assert.deepEqual(mage.linkedFields['Магические предметы'],['14/gear/item-6736'])
  assert.deepEqual(mage.linkedFields['Посох · 2 заряда · реакцией'],['14/spells/shield'])
  assert.deepEqual(spider.linkedFields['Магические предметы'],['14/gear/item-6735'])
  assert.deepEqual(spider.linkedFields['Посох · 2 заряда · Сл 15'],['14/spells/web'])
  assert.deepEqual(search('Iarno Albrek',{bookCode:'PBSO'}),[mage])
  assert.deepEqual(search('Nezznar the Spider',{bookCode:'PBSO'}),[spider])
  assert.equal(card(12553).fields.Реакции,'Псионический щит')
  assert.equal(card(12553).fields['Бонусные действия'],'Ловкий побег')
  assert.equal(card(12550).fields.Хиты,'76 (8к10+32)')
  assert.equal(card(12509).fields['Иммунитет к урону'],'психическая энергия')
  assert.match(card(13955).fields.Языки,/телепатия 100 миль/)
  assert.match(card(13955).fields['Легендарные действия · 3 за раунд'],/Выпустить коготь \(2\)/)
  assert.match(card(12501).fields['Как выбраться'],/30 урона.*ТЕЛ Сл 15/)
})

test('Lost Mine and Shattered Obelisk keep separate versions and one shared Sildar',()=>{
  for(const [oldId,newId] of [[16,12556],[10,12554]]){
    const first=card(oldId),second=card(newId)
    assert.equal(first.name,second.name)
    assert.deepEqual(search(first.name,{bookCode:'LMOP'}),[first])
    assert.deepEqual(search(first.name,{bookCode:'PBSO'}),[second])
    assert.ok(first.related.includes(second.key)&&second.related.includes(first.key))
  }
  assert.equal(search('',{bookCode:'LMOP'}).filter(e=>e===card(23)).length,1)
  assert.match(card(16).full,/Паучий посох.*яд 1к6/)
  assert.match(card(12556).full,/Взрыв яда/)
  assert.deepEqual(card(16).linkedFields['Магические предметы'],['14/gear/item-267'])
  assert.deepEqual(card(16).linkedFields['Посох · 2 заряда · Сл 15'],['14/spells/web'])
  assert.deepEqual(card(16).linkedFields['2 ур. · 3 ячейки'],['14/spells/invisibility','14/spells/suggestion'])
  assert.deepEqual(card(8035).monster14.magic,{})
  const hero=create14()
  hero.refs=[16,12556,10,12554,23,3339,4918,10610,10286].map(n=>card(n).key)
  assert.deepEqual(read14(hero).refs,hero.refs)
  assert.deepEqual(fromLss(toLss(hero)).hero.refs,hero.refs)
})

test('Hoard of the Dragon Queen keeps conditional protection and mask actions',()=>{
  assert.match(card(483).fields['Сопротивление урону'],/один вид.*пяти/)
  assert.match(card(483).fields['Бонусные действия'],/полёт.*30 фт.*до конца/)
  assert.deepEqual(card(483).movement,['Ходьба'])
  assert.match(card(3339).fields['Легендарное сопротивление'],/1 в день с Маской/)
  assert.match(card(3339).fields['Легендарные действия · 2 за раунд с маской'],/Тьма \(2\)/)
  assert.equal(card(3725).fields.Спасброски,'СИЛ +6, ТЕЛ +5')
  assert.match(card(480).full,/2к6 рубящего урона при двух/)
})

test('Princes of the Apocalypse links each prophet to a weapon and explains node benefits',()=>{
  const books=guide14.filters[9].find(([filter])=>filter==='bookCode')[2]
  assert.equal(new Map(books).get('POA'),'Принцы Апокалипсиса')
  for(const [id,item] of [[3658,2388],[4922,2386],[4929,2390],[4918,2387]]){
    const e=card(id)
    assert.deepEqual(e.linkedFields['Магические предметы'],['14/gear/item-'+item])
    assert.equal(e.fields['Легендарное сопротивление'],'2 в день')
    assert.match(e.fields['Сила узла'],/ещё одно легендарное сопротивление/)
    assert.ok(e.fields['Магия логова'])
  }
  assert.equal(card(4929).fields.Хиты,'112 (15к8+45)')
  assert.match(card(4918).fields['Сопротивление урону'],/кислота.*Железным клыком/)
  assert.deepEqual(card(4918).linkedFields['Действие логова · без компонентов'],['14/spells/earthquake'])
  assert.match(card(4936).fields['Создание горгульи'],/свыше 50 хитов/)
  assert.match(card(4941).brief,/30 урона.*Сл 21/)
})

test('Dragonlance siege engines are unrated objects and the Kalaman soldier has a mixed size',()=>{
  const filters={bookCode:'SDQ',kind:'Объект'}
  const engines=[card(10610),card(10619)]
  assert.deepEqual(new Set(search('',{kind:'Объект'})),new Set([card(10611),...engines,...[3316,3315,8972,8973,8974,8975,8976].map(card)]))
  assert.deepEqual(new Set(search('',{...filters,challenge:'Без ПО'})),new Set(engines))
  assert.deepEqual(search('',{...filters,challenge:'0'}),[])
  for(const e of engines){
    assert.equal(e.fields.КЗ,'15')
    assert.equal(e.fields.Хиты,'100')
    assert.deepEqual(e.movement,[])
    assert.deepEqual(e.monster14.scores,[])
    assert.deepEqual(e.monster14.attacks,[])
    assert.ok(!e.fields.Скорость&&!e.fields.Опасность&&!e.fields.Чувства)
  }
  for(const q of ['Gnomeflinger','Gnomeflinge'])assert.deepEqual(search(q,filters),[card(10610)])
  assert.match(card(10610).brief,/60, 150 или 300/)
  assert.match(card(10619).brief,/радиусом 30.*5к10.*Сл 15/)
  const mixed={size:'Маленький или средний'}
  assert.deepEqual(search('',{...mixed,bookCode:'SDQ'}),[card(10583)])
  assert.deepEqual(search('',{...mixed,bookCode:'GGR'}),[card(10542)])
  assert.equal(search('',{...mixed,bookCode:'SCC'}).length,21)
  assert.equal(search('',{...mixed,bookCode:'PAM'}).length,15)
  assert.equal(search('',{...mixed,bookCode:'BMT'}).length,5)
  assert.equal(search('',{...mixed,bookCode:'CRCN'}).length,9)
  assert.deepEqual(search('',{...mixed,bookCode:'AAM'}),[card(13215)])
  assert.equal(search('',mixed).length,53)
  assert.equal(card(10583).fields.Хиты,'16 (3к8+3)')
})

test('Dragonlance and the second Monstrous Compendium preserve legendary options and costs',()=>{
  const label='Легендарные действия · 3 за раунд'
  assert.equal(card(10578).fields[label],'Коготь (1), Натиск Катаклизма (2)')
  assert.equal(card(10604).fields[label],'Неумолимый манёвр (1), Удар (2), Накладывание заклинания (3)')
  assert.deepEqual(card(10604).linkedFields['1 в день · 6-й уровень'],['14/spells/banishment'])
  assert.match(card(10300).fields[label],/Пылкий удар \(2\)/)
  assert.ok(card(10300).linkedFields['Магические предметы'].includes('14/gear/item-5347'))
  assert.match(card(10300).fields['Пылкий удар'],/2к6 дробящего/)
  assert.equal(card(10286).fields['Легендарное сопротивление'],'5 в день')
  assert.match(card(10286).fields['Обжигающий укус'],/2к6 урона огнём/)
  assert.ok(Object.values(card(10288).linkedFields).flat().includes('14/spells/major-image'))
})

test('Acquisitions Incorporated keeps named spells, relative scale and programmed replies',()=>{
  const ai={bookCode:'AI'}
  const jim=card(7462)
  assert.deepEqual(search('Джим Темномаг',ai),[jim])
  assert.deepEqual(search('Jim Darkmagic',ai),[jim])
  assert.ok(jim.linkedFields['1 ур. · 4 ячейки'].includes('14/spells/jims-magic-missile'))
  assert.deepEqual(jim.linkedFields['Магические предметы'],['14/gear/dmg-28'])
  assert.match(card(7466).fields.Заклинания,/Сл 13 · атака \+5/)
  assert.match(card(7486).fields['Легендарные действия · 3 за раунд'],/Теневое карканье \(2\)/)
  assert.equal(card(8511).fields.Скорость,'Ходьба 400 фт. · Лазание 200 фт.')
  assert.equal(card(8511).monster14.hp,2)
  assert.match(card(8511).brief,/урон снижается до 0/)
  for(const id of [8512,8513,8514,8515,8516])assert.match(card(id).fields.Языки,/Общий.*запрограммированные ответы/)
})

test('Death House and Castle Ravenloft keep distinct Strahd profiles, links and pins',()=>{
  const castle=card(960),house=card(15727)
  for(const q of ['Страд фон Зарович','Strahd von Zarovich']){
    assert.deepEqual(search(q,{bookCode:'COS'}),[castle])
    assert.deepEqual(search(q,{bookCode:'V:ER'}),[house])
  }
  assert.ok(castle.related.includes(house.key)&&house.related.includes(castle.key))
  assert.match(house.full,/Удар смерти/)
  assert.match(castle.full,/Безоружный удар/)
  assert.deepEqual(house.linkedFields['По 1 в день'],['14/spells/greater-invisibility','14/spells/polymorph'])
  assert.ok(!castle.linkedFields['По 1 в день'])
  assert.deepEqual(house.linkedFields['Магические предметы'],['14/gear/item-9134'])
  assert.equal(house.fields['Легендарные действия · 3 за раунд'],'Хитрый побег (1), Удар (2)')
  const hero=create14()
  hero.refs=[castle.key,house.key,card(7462).key,card(17207).key,card(17218).key]
  assert.deepEqual(read14(hero).refs,hero.refs)
  assert.deepEqual(fromLss(toLss(hero)).hero.refs,hero.refs)
})

test('Eve of Ruin distinguishes bonus actions, repeated reactions and legendary costs',()=>{
  const windfall=card(15730)
  assert.match(windfall.fields['Бонусные действия'],/Ошеломительное сияние.*5–6/)
  assert.equal(windfall.fields['Легендарные действия · 3 за раунд'],'Проворный танец (1), Драконий сполох (1), Накладывание заклинания (2)')
  assert.match(card(15701).fields['Питание · 2 действия'],/3к6/)
  assert.match(card(15696).fields.Реакции,/До двух за раунд, по одной за ход/)
  assert.equal(card(15693).fields.Хиты,'310 (20к20+100)')
  assert.match(card(15693).fields.Чувства,/слепое зрение 30 фт.*тёмное зрение 120 фт/)
  assert.deepEqual(card(15722).linkedFields['Магические предметы'],['14/gear/item-9133'])
  assert.deepEqual(card(15721).linkedFields['2 в день'],['14/spells/polymorph'])
  assert.ok(card(15721).linkedFields.Неограниченно.includes('14/spells/dispel-magic'))
})

test('Infinite Staircase keeps the swarm distinct from its members and android modes conditional',()=>{
  const swarm=card(17207),one=card(17206)
  assert.deepEqual(search('',{size:'Большой рой маленьких'}),[swarm])
  assert.deepEqual(search('',{bookCode:'QIS',kind:'Исчадие',challenge:'0'}),[one])
  assert.ok(swarm.related.includes(one.key)&&one.related.includes(swarm.key))
  assert.equal(swarm.challenge,'3')
  assert.match(swarm.full,/4к4\+4 .*2к4\+4 при половине/)
  assert.equal(swarm.fields['Сопротивление урону'],'дробящий, колющий, рубящий')
  const android=card(17197)
  assert.match(android.fields.Скорость,/Плавание 30 фт.*только водолаз.*Полёт 30 фт.*только летун/)
  assert.match(android.fields.Чувства,/только страж/)
  assert.deepEqual(android.linkedFields['По 2 в день · только медик · 3-й уровень'],['14/spells/cure-wounds'])
})

test('Infinite Staircase preserves group casting, weapon charges and encounter limits',()=>{
  const pech=card(17230),drelnza=card(17218)
  assert.deepEqual(pech.linkedFields['Ещё минимум 3 пича'],['14/spells/wall-of-stone'])
  assert.deepEqual(pech.linkedFields['Ещё минимум 7 пичей'],['14/spells/greater-restoration'])
  assert.match(pech.fields.Мультиатака,/обе попали.*СИЛ Сл 14/)
  assert.deepEqual(drelnza.linkedFields['Магические предметы'],['14/gear/item-10595'])
  assert.deepEqual(drelnza.linkedFields['Меч · 2 заряда'],['14/spells/fly'])
  for(const id of [17217,17218,17219,17227,17233])assert.match(card(id).fields.Реакции,/До трёх за раунд, по одной за ход/)
  assert.equal(card(17219).fields['Легендарное сопротивление'],'4 в день')
  assert.equal(card(17227).fields['Легендарное сопротивление'],'5 в день')
  assert.match(card(17234).fields['Сопротивление магии'],/только при тусклом свете или в темноте/)
})

test('Eberron distinguishes lair CR, legendary budgets and conditional defences',()=>{
  const eye=card(4818),dyrrn=card(4969),councilor=card(4995)
  assert.deepEqual(search('Belashyrra',{bookCode:'RLW',challenge:'22'}),[eye])
  assert.deepEqual(search('Belashyrra',{bookCode:'RLW',challenge:'23'}),[])
  assert.match(eye.fields.Опасность,/ПО 22 · 41 000 опыта, в логове ПО 23 · 50 000 опыта/)
  assert.match(eye.fields['Разрыв реальности · 3 действия'],/ТЕЛ Сл 22.*3к12.*истощения/)
  assert.deepEqual(eye.linkedFields['Магические предметы'],['14/gear/item-2277'])
  assert.match(dyrrn.fields['Аберрация · 2 действия'],/пожиратель интеллекта.*после Диррна/)
  assert.match(dyrrn.fields['Взрыв мозга · 3 действия'],/ИНТ Сл 23.*5к8 \+ 8.*ошеломлены/)
  assert.equal(councilor.fields['Легендарные действия · 2 за раунд'],'Касание (1), Мерцающая аура (2)')
  assert.match(councilor.fields['Мерцающая аура · 2 действия'],/30 фт.*ТЕЛ Сл 17.*слепнет/)
  assert.match(card(4988).fields.КЗ,/^23 .*25 против дальнобойных атак/)
  assert.match(card(4986).fields['Стремительный клинок · 3 действия'],/без провоцированных атак.*крыльями/)
})

test('the magewright keeps eight trades with shared cantrips and separate ritual lists',()=>{
  const mage=card(5003),links=mage.linkedFields
  assert.deepEqual(search('Magewright',{bookCode:'RLW',challenge:'0'}),[mage])
  assert.match(mage.fields['Цена ритуала'],/20 зм за уровень.*40 зм/)
  assert.deepEqual(links['Только ритуал'],['14/spells/knock'])
  const trades=Object.keys(links).filter(k=>k.endsWith(' · заговор')||k.endsWith(' · заговоры'))
  assert.deepEqual(new Set(trades.map(k=>k.split(' · ')[0])),
    new Set(['Ремесленник','Артист','Целитель','Фонарщик','Слесарь','Медиатор','Медиум','Оракул']))
  for(const name of ['Ремесленник · заговоры','Медиатор · заговор','Оракул · заговор'])
    assert.ok(links[name].includes('14/spells/guidance'),name)
  for(const name of ['Ремесленник · заговоры','Слесарь · заговор'])
    assert.ok(links[name].includes('14/spells/mending'),name)
  assert.deepEqual(links['Слесарь · только ритуал'],['14/spells/arcane-lock'])
  assert.deepEqual(links['Медиум · только ритуал'],['14/spells/speak-with-dead'])
  assert.deepEqual(links['Оракул · только ритуал'],['14/spells/augury','14/spells/divination'])
})

test('the Vecna Dossier links to Eve of Ruin without assigning the archlich to that book',()=>{
  const vecna=card(7943)
  assert.deepEqual(vecna.bookCodes,['VD'])
  assert.deepEqual(search('Vecna the Archlich',{bookCode:'VD'}),[vecna])
  assert.deepEqual(search('Векна, архилич',{bookCode:'V:ER'}),[])
  assert.equal(vecna.fields.Хиты,'272 (32к8+128)')
  assert.match(vecna.fields.Реакции,/До трёх за раунд, по одной за ход.*Ужасное контрзаклинание/)
  assert.match(vecna.fields['Нечестивый телепорт'],/3к6.*хотя бы одно.*80 хитов/)
  assert.match(vecna.full,/Послесловие.*1к4\+5.*2к8.*ТЕЛ Сл 20/)
  assert.deepEqual(vecna.linkedFields['1 в день · только на себя'],['14/spells/plane-shift'])
  assert.deepEqual(vecna.linkedFields['2 в день · действием'],['14/spells/scrying'])
  assert.deepEqual(new Set(vecna.linkedFields['Магические предметы']),
    new Set(['14/gear/dmg-160','14/gear/dmg-2225','14/gear/dmg-2226','14/gear/dmg-2223']))
  for(const id of [15722,15721,15724]){
    const other=card(id)
    assert.ok(other.bookCodes.includes('V:ER'))
    assert.ok(vecna.related.includes(other.key)&&other.related.includes(vecna.key))
  }
})

test('Theros keeps mythic transitions distinct from ordinary legendary options',()=>{
  const arasta=card(7213),hythonia=card(7215),kraken=card(7216)
  for(const [e,action] of [[arasta,'Плетение Никса (2)'],[hythonia,'Посмотри на меня (3)'],[kraken,'Рост кораллов (2)']]){
    assert.ok(e.fields['Мифические действия'].includes(action))
    assert.ok(!e.fields['Легендарные действия · 3 за раунд'].includes(action))
    assert.equal(e.fields['Легендарное сопротивление'],'3 в день')
  }
  assert.match(arasta.brief,/200 хитов.*100 временных хитов/)
  assert.deepEqual(arasta.linkedFields['Логово · только пауки'],['14/spells/giant-insect'])
  assert.match(hythonia.brief,/199 хитов.*не провоцирует атак/)
  assert.deepEqual(hythonia.linkedFields['Эффект призрачных змей'],['14/spells/confusion'])
  assert.deepEqual(hythonia.linkedFields['Снятие окаменения'],['14/spells/greater-restoration'])
  assert.match(kraken.brief,/четыре сердца.*основания хвоста/)
  assert.match(kraken.fields['Каждое сердце'],/КЗ 22, 100 хитов.*немагических атак.*10 \(\+0\)/)
  assert.match(kraken.full,/схваченная цель.*проглочена.*12к6/)
  assert.equal(card(7187).fields['Легендарные действия · 2 за раунд'],'Коготь (1), Рык (2)')
  assert.ok(!card(7187).fields['Мифические действия'])
})

test('Theran chimera options and medusa attacks remain separate from Monster Manual profiles',()=>{
  const chimera=card(7180),medusa=card(7262)
  assert.ok(chimera.related.includes(key('chimera'))&&medusa.related.includes(key('medusa')))
  assert.deepEqual(chimera.monster14.attacks.map(s=>s.split('.')[0]),['Когти','Голова','Хвост'])
  assert.match(chimera.fields.Мультиатака,/Вместо когтей или головы.*дыхание/)
  assert.match(chimera.fields['Оружие дыхания · перезарядка 5–6'],/5к12.*Сл 15/)
  assert.match(chimera.fields['Отражение заклинаний'],/4-го круга.*самого заклинателя/)
  for(const table of ['Строение тела','Атака головой','Атака хвостом','Оружие дыхания'])
    assert.ok(chimera.fields[table+' · к4'],table)
  assert.match(chimera.fields['Атака головой · к4'],/Клюв куролиска.*ТЕЛ Сл 15.*в камень на сутки/)
  assert.match(chimera.fields['Оружие дыхания · к4'],/8к8.*5к10.*10к6.*7к8/)
  assert.match(medusa.fields.Мультиатака,/змеиными волосами, сжиманием и коротким мечом.*два выстрела/)
  assert.match(medusa.full,/Сжимание.*2к6.*Сл 11/)
  assert.doesNotMatch(entryFor(key('medusa')).full,/Сжимание/)
  assert.ok(medusa.related.includes(card(7215).key))
})

test('pins for the Dossier, Eberron and both Theran and classic variants survive local LSS exchange',()=>{
  const hero=create14()
  hero.refs=[card(7943).key,card(15722).key,card(5003).key,card(4818).key,
    key('medusa'),card(7262).key,card(7215).key,key('chimera'),card(7180).key]
  assert.deepEqual(read14(hero).refs,hero.refs)
  assert.deepEqual(fromLss(toLss(hero)).hero.refs,hero.refs)
})

test('Ravnica and Strixhaven preserve spell choices and reactions from the English stat blocks',()=>{
  for(const [id,label,expected,other] of [
    [17273,'По 1 в день','blight','bane'],
    [17306,'4 ур. · 2 ячейки','blight','bane'],
    [17309,'По 3 в день','charm-person','hold-person'],
    [17324,'1 в день','sanctuary','hallow'],
    [8082,'Неограниченно','dancing-lights','light']
  ]){
    const spells=card(id).linkedFields[label]
    assert.ok(spells.includes('14/spells/'+expected),String(id))
    assert.ok(!spells.includes('14/spells/'+other),String(id))
  }
  assert.match(card(17310).fields.Реакции,/3 раза в день.*преимущество или помеху/)
  assert.match(card(17302).fields.Реакции,/короткого или продолжительного отдыха.*\+10.*30 фт/)
  assert.ok(search('Galvanic Weird',{bookCode:'GGR'}).includes(card(3615)))
})

test('Krenko’s Way links the gang and the loading rig as separate Ravnica profiles',()=>{
  const boss=card(17328),gang=card(17327),rig=card(17329)
  assert.deepEqual(new Set(search('Krenko’s Way',{bookCode:'GGR'})),new Set([boss,gang,rig]))
  assert.ok(boss.related.includes(gang.key)&&boss.related.includes(rig.key))
  assert.deepEqual([boss,gang,rig].map(e=>e.monster14.hp),[21,10,39])
  assert.match(boss.fields.Реакции,/Перенаправление атаки/)
  assert.match(boss.full,/Скимитар.*рубящий 1к6\+2, яд 1к4/)
  assert.match(boss.full,/арбалет.*\+4.*80\/320.*1к8\+2/i)
  assert.match(gang.full,/Кинжал.*колющий 1к4\+3/)
  assert.equal(rig.kind,'Конструкт')
  assert.match(rig.fields.Неустойчивость,/Сл 10.*скорость равна 0.*Магия.*Сл 10/)
  assert.match(rig.fields.Ремонт,/Сл 15.*1к6 хитов/)
})

test('Niv-Mizzet and the Obzedat distinguish simultaneous spells and shared legendary actions',()=>{
  const niv=card(8150),ghost=card(17324),budget='Легендарные действия · 3 за раунд'
  assert.match(niv.fields['Концентрация огненного разума'],/двух разных заклинаниях.*с преимуществом/)
  assert.ok(niv.linkedFields['2 ур. · 3 ячейки'].includes('14/spells/hold-person'))
  for(const spell of ['polymorph','wall-of-fire'])
    assert.ok(niv.linkedFields['4 ур. · 3 ячейки'].includes('14/spells/'+spell))
  assert.deepEqual(niv.linkedFields['5 ур. · 2 ячейки'],['14/spells/conjure-elemental','14/spells/wall-of-force'])
  assert.match(niv.fields[budget],/Атака крыльями \(2\).*Драконий гений \(3\)/)
  assert.match(niv.fields['Драконий гений · 3 действия'],/одну ячейку не выше 3-го уровня/)
  assert.deepEqual(ghost.linkedFields['Только Энезеску · неограниченно'],['14/spells/ray-of-enfeeblement'])
  assert.deepEqual(ghost.linkedFields['Только Вулиев · неограниченно'],['14/spells/misty-step'])
  assert.match(ghost.fields['Вытягивание жизни'],/ТЕЛ Сл 13.*продолжительного отдыха.*0.*умирает/)
  assert.match(ghost.fields['Общий запас действий'],/все пятеро.*30 фт.*наивысшей инициативой/)
  assert.match(ghost.fields[budget],/Наёмные духи \(3\)/)
  assert.ok(ghost.related.includes(card(6939).key))
})

test('Simic krasis adaptations scale with the category and remain optional',()=>{
  const categories=[card(3617),card(17270),card(17271)]
  assert.deepEqual(new Set(search('Krasis',{bookCode:'GGR'})),new Set(categories))
  assert.deepEqual(categories.map(e=>e.challenge),['1','6','16'])
  assert.deepEqual(categories.map(e=>e.size),['Средний','Большой','Огромный'])
  for(const [i,e] of categories.entries()){
    assert.match(e.fields['Выбор адаптаций'],/одну основную и одну второстепенную.*1к8/)
    assert.ok(e.fields['Основные · 1–2'].includes(['1к4','1к8','1к12'][i]+' урона кислотой'))
    assert.ok(e.fields['Основная · 5'].includes('Сл высвобождения '+[13,15,19][i]))
    assert.ok(e.fields['Основная · 8'].includes('восстанавливает '+[2,5,10][i]+' хит'))
    assert.match(e.fields['Второстепенная · 6'],/Чернильное облако.*под водой/)
    assert.deepEqual(Object.keys(e.monster14.speed),['Ходьба'])
    assert.ok(e.related.includes(card(17297).key))
  }
})

test('each Strixhaven founder summons the mascot of its own college',()=>{
  for(const [id,mascot,action,creature] of [
    [8056,5412,'Изобилие жизни','вредителей'],
    [8347,5414,'Повторение истории','статуи духов'],
    [8062,5409,'Текучее созидание','элементалей искусства'],
    [8329,5410,'Фрактальное преломление','фракталов'],
    [8341,5411,'Вспышка вдохновения','чернильников']
  ]){
    const dragon=card(id),summon=card(mascot)
    assert.deepEqual(dragon.bookCodes,['SCC'])
    assert.equal(dragon.fields['Легендарное сопротивление'],'3 в день')
    assert.ok(dragon.fields['Легендарные действия · 3 за раунд'].includes(action+' (3)'))
    assert.ok(dragon.fields[action+' · 3 действия'].includes('1к4 '+creature))
    assert.ok(dragon.related.includes(summon.key)&&summon.related.includes(dragon.key))
  }
  assert.match(card(8329).fields['Фрактальное преломление · 3 действия'],/120 футов.*через минуту/)
  assert.match(card(8056).fields['Изобилие жизни · 3 действия'],/60 футов.*через 10 минут/)
})

test('guilds, Simic hybrids and colleges link player choices to the right creatures in both directions',()=>{
  function check(path,label,ids){
    const source=entryFor('14/'+path)
    const targets=ids.map(card)
    assert.deepEqual(source.related.filter(k=>k.startsWith('14/bestiary/')),targets.map(e=>e.key))
    for(const target of targets){
      assert.deepEqual(target.linkedFields[label],[source.key])
      assert.ok(article(source.key).includes('data-value="'+target.key+'"'))
      assert.ok(article(target.key).includes('data-value="'+source.key+'"'))
    }
  }
  for(const [bg,leader] of [
    ['azorius-functionary',17321],['boros-legionnaire',17292],['dimir-operative',17322],
    ['golgari-agent',17323],['gruul-anarch',17296],['izzet-engineer',8150],['orzhov-representative',17324],
    ['rakdos-cultist',17294],['selesnya-initiate',17293],['simic-scientist',942]
  ])check('bg/'+bg,'Предыстория гильдии',[leader])
  check('race/simic-hybrid','Игровая раса',[17278,17277,17279,17281,17280])
  const colleges=[['lorehold',8347,5414],['prismari',8062,5409],['quandrix',8329,5410],
    ['silverquill',8341,5411],['witherbloom',8056,5412]]
  for(const [college,founder,mascot] of colleges)
    check('bg/'+college+'-student','Предыстория факультета',[founder,mascot])
  check('feats/strixhaven-mascot','Черта призыва',colleges.map(row=>row[2]))
})

test('Strixhaven professors retain distinct spell traits and Murgaxor has his own lair and orb',()=>{
  assert.equal(card(8082).fields.Хиты,'110 (17к8+34)')
  assert.equal(card(8077).fields['Сопротивление урону'],'силовое поле')
  for(const id of [8077,8082])
    assert.deepEqual(card(id).linkedFields['Голос из прошлого · 1 в день'],['14/spells/contact-other-plane'])
  assert.deepEqual(card(8352).linkedFields['Передача эссенции · 1 в день'],['14/spells/animate-dead'])
  assert.match(card(8323).fields['Дилатация · перезарядка 5–6'],/расширение или сокращение/)
  assert.match(card(8324).fields['Деление на ноль · 2 в день'],/реакцией.*Сл 15/)
  const mage=card(8355)
  assert.match(mage.fields['Действия логова'],/инициативы 20.*раз за продолжительный отдых/)
  assert.match(mage.fields['Призыв мефитов'],/Четыре грязевых мефита.*инициативе 15/)
  assert.match(mage.fields['Глиняное чудище'],/глиняный голем.*инициативе 10/)
  assert.ok(mage.related.includes(key('mud-mephit'))&&mage.related.includes(key('clay-golem')))
  assert.ok(mage.linkedFields['Магические предметы'].includes('14/gear/item-3169'))
})

test('Ravnica variants, founders, mascots and Murgaxor keep their pins through local LSS exchange',()=>{
  const hero=create14()
  hero.refs=[17328,17327,17329,3617,17270,17271,8150,17324,8329,5410,8324,8355].map(id=>card(id).key)
  hero.refs.push(key('mud-mephit'),key('clay-golem'),'14/gear/item-3169')
  assert.deepEqual(read14(hero).refs,hero.refs)
  assert.deepEqual(fromLss(toLss(hero)).hero.refs,hero.refs)
})

test('Planar Philosopher links to all twelve Sigil factions and back',()=>{
  const philosopher=entryFor('14/bg/planar-philosopher')
  const members=philosopher.related.map(k=>entryFor(k)).filter(e=>e.type===9)
  assert.equal(members.length,15)
  assert.deepEqual(new Set(members.map(e=>e.fields['Фракция Сигила'])),new Set(Object.keys(sigilSkills14)))
  for(const e of members){
    assert.equal(e.bookCode,'PAM')
    assert.deepEqual(e.linkedFields['Предыстория Сигила'],[philosopher.key])
    assert.ok(search(e.fields['Фракция Сигила'],{bookCode:'PAM'}).includes(e))
  }
})

test('Planescape and Book of Many Things keep lair challenges separate from the base search rating',()=>{
  const lairs=['PAM','BMT'].flatMap(bookCode=>search('',{bookCode})).filter(e=>e.fields['Действия логова'])
  assert.equal(lairs.length,12)
  assert.equal(lairs.filter(e=>e.fields.Опасность.includes('в логове ПО')).length,11)
  for(const e of lairs)assert.match(e.fields['Действия логова'],/инициативе 20/)
  const dragon=card(13133)
  assert.equal(dragon.fields.Опасность,'ПО 26 · 90 000 опыта, в логове ПО 27 · 105 000 опыта')
  assert.ok(search('',{bookCode:'PAM',challenge:'26'}).includes(dragon))
  assert.ok(!search('',{bookCode:'PAM',challenge:'27'}).includes(dragon))
  assert.match(card(13134).fields.Опасность,/в логове ПО 19 · 22 000 опыта/)
  assert.equal(card(13289).fields.Опасность,'ПО 17 · 18 000 опыта')
  assert.match(card(13283).fields['Нерождённый паланкин'],/КЗ 20, 250 хитов/)
  assert.match(card(13250).fields['Действия логова'],/Благой рынок/)
})

test('Planescape time dragons have three reactions, but only the ancient dragon opens time gates',()=>{
  const adult=card(13134),ancient=card(13133)
  for(const dragon of [adult,ancient]){
    assert.match(dragon.fields.Реакции,/До трёх за раунд, по одной за ход.*Быстрый разрыв.*Задержка времени/)
    assert.ok(!dragon.fields['Легендарные действия · 3 за раунд'])
  }
  assert.match(ancient.fields['Возвращение в поток времени'],/Сл 24.*три успеха/)
  assert.match(ancient.fields['Временные врата · 1 в день'],/8000 лет/)
  assert.ok(!adult.fields['Временные врата · 1 в день'])
  assert.equal(card(13079).fields['Иммунитет к состояниям'],'истощение')
  assert.equal(card(13084).fields['Иммунитет к урону'],'некротическая энергия')
  assert.equal(card(13084).fields['Сопротивление урону'],'холод')
  assert.equal(card(13127).fields['Иммунитет к состояниям'],'отравление, очарование')
})

test('Planescape distinguishes forced planar travel, imprisonment and conditional psionics',()=>{
  const kolyarut=card(13103),shator=card(13095),eater=card(13096)
  assert.match(kolyarut.full,/Безупречный клинок.*автоматическое попадание.*силовое поле 24.*1к6/)
  assert.match(kolyarut.fields.Парирование,/6 к КЗ/)
  assert.deepEqual(kolyarut.linkedFields['3 в день'],['14/spells/plane-shift'])
  assert.match(kolyarut.fields['Принудительный переход'],/60 фт.*Сигиле.*ХАР Сл 18/)
  assert.deepEqual(shator.linkedFields['1 в день · только на Карцери'],['14/spells/plane-shift'])
  assert.deepEqual(shator.linkedFields['Тюремщик · 1 в день'],['14/spells/imprisonment'])
  assert.match(shator.fields.Тюремщик,/Сл 18.*цепями/)
  assert.deepEqual(card(13099).linkedFields['По 1 в день'],['14/spells/jump','14/spells/see-invisibility'])
  assert.match(card(13077).fields.Псионика,/больше половины максимума хитов/)
  assert.equal(Object.keys(eater.monster14.magic).length,11)
  assert.deepEqual(eater.linkedFields['0 мозгов · только на себя'],['14/spells/plane-shift'])
  assert.deepEqual(eater.linkedFields['6 мозгов'],['14/spells/telekinesis'])
  assert.deepEqual(eater.linkedFields['10 мозгов и больше'],['14/spells/mass-suggestion'])
})

test('the Reaper Spirit scales with spell level and the Deck Defender scales with its owner',()=>{
  const spirit=card(8401),defender=card(13238),spell=entryFor('14/spells/spirit-of-death')
  assert.deepEqual(new Set(search('',{bookCode:'BMT',challenge:'По уровню'})),new Set([spirit,defender]))
  for(const e of [spirit,defender]){
    assert.equal(e.challengeLabel,'По уровню')
    assert.ok(!e.fields.Опасность)
    assert.deepEqual(e.monster14.magic,{})
  }
  assert.equal(spirit.fields.КЗ,'11 + уровень ячейки (природный доспех)')
  assert.equal(spirit.fields.Хиты,'40 + 10 за каждый уровень ячейки выше 4-го')
  assert.equal(spirit.monster14.dice,'')
  assert.match(spirit.fields.Мультиатака,/половине уровня заклинания с округлением вниз/)
  assert.match(spirit.full,/Жатвенная коса.*с преимуществом по преследуемой цели.*1к8\+3 \+ уровень заклинания/)
  assert.ok(Object.values(spirit.linkedFields).flat().includes(spell.key))
  assert.ok(Object.values(spell.linkedFields).flat().includes(spirit.key))
  assert.equal(defender.fields.КЗ,'16 (природный доспех)')
  assert.equal(defender.fields.Хиты,'5 + 5 × уровень владельца (1к8 за уровень владельца)')
  assert.match(defender.fields.Мультиатака,/половине бонуса мастерства с округлением вниз/)
  assert.match(defender.fields.Акробат,/Рывок или Отход/)
  assert.match(defender.fields.Берсерк,/с преимуществом/)
  assert.match(defender.fields.Страж,/реакцией дать помеху/)
  assert.ok(defender.linkedFields['Магические предметы'].includes('14/gear/dmg-89'))
  assert.deepEqual(entryFor('14/gear/dmg-89').linkedFields['Вариант карты «Рыцарь»'],[defender.key])
})

test('Book of Many Things keeps the two medusas’ forms, saving throws and legendary options separate',()=>{
  const priest=card(13289),euryale=card(13302),gaze='Окаменяющий взгляд · перезарядка 4–6'
  assert.equal(priest.fields['Легендарное сопротивление'],'4 в день')
  assert.match(priest.fields['Легендарные действия · 3 за раунд'],/Завершающий разрез \(3\)/)
  assert.match(priest.fields.Обезглавливание,/натуральной 20.*ТЕЛ Сл 20/)
  assert.match(priest.fields['Исключения для клинка'],/легендарные действия.*Огромного.*8к6/)
  assert.deepEqual(priest.linkedFields['2 в день · 8-й уровень'],['14/spells/mass-cure-wounds'])
  assert.deepEqual(priest.linkedFields['Зов верности · 1 в день'],['14/spells/resurrection'])
  assert.match(priest.fields[gaze],/ТЕЛ Сл 18.*3к6/)
  assert.match(euryale.fields[gaze],/ТЕЛ Сл 18.*4к6/)
  assert.match(euryale.fields.Заклинания,/только в облике медузы/)
  assert.match(euryale.monster14.speed.Лазание,/50 .*только в облике змеи/)
  assert.match(euryale.fields['Ядовитый удар · 2 действия'],/отравленная цель.*3к10/)
})

test('Eldraine distinguishes limited reactions and the snapping hydra’s extra opportunity attacks',()=>{
  const archon=card(17330),stag=card(17358),dragon=card(17360),hydra=card(17355)
  const mother=card(17343)
  assert.ok(mother.related.includes(hydra.key))
  assert.match(mother.fields['Отрастание голов'],/ядом/)
  assert.match(mother.fields['Содержимое яйца · 4–7'],/серебряного ворона/)
  assert.deepEqual(mother.linkedFields['Магические предметы'],[67,50,277,222].map(id=>'14/gear/dmg-'+id))
  assert.match(archon.fields.Реакции,/До трёх за раунд, по одной за ход.*Парирование/)
  assert.match(archon.fields.Парирование,/КЗ на 5/)
  for(const e of [stag,dragon])assert.match(e.fields.Реакции,/До двух за раунд, по одной за ход/)
  assert.match(stag.fields['Молниеносный ответ'],/спасбросок.*120 футов.*3к12.*Сл 16/)
  assert.equal(stag.fields['Иммунитет к урону'],'звук, электричество')
  assert.match(dragon.fields['Чарующий взгляд'],/10 футов.*Сл 17.*3к6/)
  assert.match(hydra.fields['Отрастание голов'],/холодом.*две головы.*10 хитов/)
  assert.match(hydra.fields['Реагирующие головы'],/только на провоцированную атаку/)
  assert.match(hydra.fields['Панцирная защита'],/\+4 к КЗ.*не может потерять голову/)
})

test('Eldraine keeps the fox form, rat-only spells and conditions for waking from a nightmare',()=>{
  const fox=card(17353),ogre=card(17352),nightmare=card(17351)
  assert.match(fox.monster14.speed.Ходьба,/30 .*40 фт.*лисы или гибрида/)
  assert.match(fox.fields['Смена формы'],/лисы, эльфа или гибрида.*облик эльфа/)
  assert.match(fox.fields['Вульпийская проворность'],/Рывок или Отход/)
  assert.deepEqual(ogre.linkedFields['Неограниченно · только крысы'],['14/spells/beast-sense'])
  assert.deepEqual(ogre.linkedFields['1 в день · только крысы'],['14/spells/animal-messenger'])
  assert.match(nightmare.fields['Погружение в сон'],/опутывание сменяется потерей сознания/)
  assert.match(nightmare.fields.Пробуждение,/Снятие проклятия/)
  assert.equal(nightmare.fields['Иммунитет к урону'],'психическая энергия')
  assert.equal(card(17338).fields.Хиты,'38 (7к8+7)')
})

test('Planescape, level-based summons and Eldraine keep distinct local pins through LSS exchange',()=>{
  const hero=create14()
  hero.refs=[13133,13134,13103,13096,8401,13238,13289,13302,17353,17355,17360].map(id=>card(id).key)
  hero.refs.push('14/spells/spirit-of-death','14/gear/dmg-89')
  assert.deepEqual(read14(hero).refs,hero.refs)
  assert.deepEqual(fromLss(toLss(hero)).hero.refs,hero.refs)
})

test('Spelljammer links six playable races to their distinct crew and named NPC profiles',()=>{
  const counts={'astral-elf':8,autognome:1,giff:5,hadozee:4,plasmoid:3,'thri-kreen':3}
  const profiles=new Set()
  for(const [id,count] of Object.entries(counts)){
    const race=entryFor('14/race/'+id)
    const creatures=race.related.map(k=>entryFor(k)).filter(e=>e.type===9)
    assert.equal(creatures.length,count,id)
    for(const creature of creatures){
      assert.equal(creature.bookCode,'SAS')
      assert.deepEqual(creature.linkedFields['Игровая раса'],[race.key])
      profiles.add(creature.key)
    }
  }
  assert.equal(profiles.size,24)
  assert.equal(search('Light of Xaryxis',{bookCode:'SAS'}).length,20)
  for(const n of [9267,9264]){
    assert.ok(card(n).related.includes(card(8871).key))
    assert.deepEqual(card(n).linkedFields['Магические предметы'],['14/gear/dmg-259','14/gear/dmg-99'])
  }
  assert.match(card(8837).fields['Легендарные действия · 3 за раунд'],/Излюбленное оружие \(2\)/)
  assert.match(card(8707).fields['15–16'],/ослеплён/)
})

test('lunar and solar dragons keep distinct ages, regional hazards and legendary costs',()=>{
  assert.equal(search('',{bookCode:'SAS',kind:'Дракон'}).length,8)
  const ancient=card(8770),adult=card(8771),young=card(8772),wyrmling=card(8773)
  for(const e of [adult,young,wyrmling])assert.ok(ancient.related.includes(e.key))
  assert.match(ancient.fields['Вокруг логова'],/6 миль/)
  assert.match(adult.fields['Вокруг логова'],/3 мили/)
  assert.ok(!young.fields['Вокруг логова'])
  assert.match(ancient.full,/Хвост.*20 фт\./)
  assert.match(adult.fields['Легендарные действия · 2 за раунд'],/Предательский лёд/)
  assert.match(wyrmling.fields['Холодное дыхание · перезарядка 5–6'],/скорость уменьшается вдвое/)
  for(const n of [8870,8774]){
    assert.match(card(n).fields['Звёздный жар'],/24к10/)
    assert.deepEqual(card(n).linkedFields['Магические предметы'],['14/gear/dmg-154'])
  }
  assert.match(card(8870).fields['Вспышка света · 2 действия'],/30 футов.*Сл 23/)
  assert.match(card(8870).fields['Вспышка света · вариант DnD.su'],/20 футов.*Сл 19/)
})

test('Spelljammer spell lists preserve shared uses, brain thresholds and once-in-a-lifetime magic',()=>{
  const vampire=card(8886),brain=card(8850)
  assert.deepEqual(vampire.linkedFields['Одно на выбор · 1 раз за день'],
    ['darkness','dimension-door','fly','hypnotic-pattern'].map(id=>'14/spells/'+id))
  assert.equal(Object.keys(brain.monster14.magic).length,12)
  assert.deepEqual(brain.linkedFields['1 мозг'],['14/spells/arms-of-hadar'])
  assert.deepEqual(brain.linkedFields['12 мозгов'],['14/spells/stinking-cloud'])
  assert.deepEqual(card(8887).linkedFields['Один раз за жизнь'],['14/spells/wish'])
  assert.deepEqual(card(7692).linkedFields['Бонусным действием · 1 в день'],['14/spells/suggestion'])
  assert.equal(card(8823).fields.Чувства,'Слепое зрение 300 фт. (слеп за пределами этого радиуса), пассивное Восприятие 12')
})

test('helm hazards link back to the helm and distinguish counterspells from castable spells',()=>{
  const helm=entryFor('14/gear/item-4387')
  assert.deepEqual(helm.linkedFields['Угрозы для руля'],[8844,7685,7686].map(n=>card(n).key))
  for(const n of [8844,7685,7686]){
    assert.ok(card(n).linkedFields['Магические предметы'].includes(helm.key))
    assert.deepEqual(card(n).monster14.magic,{})
  }
  assert.match(card(8844).fields['Перегрузка рулевого'],/ТЕЛ Сл 13.*4к4/)
  assert.match(card(7685).fields.Нити,/КЗ 12, 20 хитов/)
  assert.deepEqual(card(7685).linkedFields['Снятие силков'],['14/spells/dispel-magic'])
  assert.deepEqual(card(7686).linkedFields['Отключение механизма'],['14/spells/dispel-magic'])
})

test('the Eldritch Lich and Fractine connect to consequences of their powers',()=>{
  const lich=card(7687),fractine=card(7688)
  for(const id of ['gibbering-mouther','otyugh'])assert.ok(lich.related.includes(key(id)))
  assert.match(lich.fields['Отравление щупальцем'],/третьего провала.*инициативе жертвы/)
  assert.equal(lich.fields['Легендарное сопротивление'],'4 в день')
  assert.deepEqual(fractine.linkedFields['Побег из демиплана'],['14/spells/plane-shift'])
  assert.match(fractine.fields.Разделение,/10 хитов.*округлением вниз/)
  assert.match(fractine.full,/8к6/)
})

test('both Chwingas and Spelljammer cards survive saves and local LSS exchange',()=>{
  const old=card(2642),astronaut=card(8718)
  assert.deepEqual(search('Chwinga Astronaut',{bookCode:'SAS'}),[astronaut])
  assert.equal(old.fields.Хиты,'5 (2к4)')
  assert.equal(astronaut.fields.Хиты,'7 (3к4)')
  assert.deepEqual(astronaut.monster14.speed,{Ходьба:20,Лазание:20,Плавание:20})
  assert.ok(astronaut.related.includes(old.key))
  assert.deepEqual(astronaut.monster14.attacks,[])
  const hero=create14()
  hero.refs=[old,astronaut,card(8770),card(8837),card(7687),card(7685),card(7686)].map(e=>e.key)
  hero.refs.push('14/race/giff','14/gear/item-4387')
  assert.deepEqual(read14(hero).refs,hero.refs)
  assert.deepEqual(fromLss(toLss(hero)).hero.refs,hero.refs)
})

test('the Stahlmaster is an unrated vehicle with three physical scores and a separate pilot',()=>{
  const vehicle=card(29489),pilot=card(29491)
  assert.deepEqual(search('',{kind:'Транспорт',challenge:'Без ПО'}),[vehicle])
  assert.ok(!search('',{bookCode:'EGW',challenge:'0'}).includes(vehicle))
  assert.deepEqual(vehicle.monster14.scores,[18,10,14])
  assert.equal(vehicle.fields.Скорость,'Ходьба 30 фт.')
  assert.equal(vehicle.fields.Хиты,'67 (9к10+18)')
  assert.ok(!vehicle.fields.Чувства&&!vehicle.fields.Опасность&&!vehicle.fields.Мировоззрение)
  assert.match(vehicle.fields.Пилотирование,/полное укрытие.*Бонусные действия и реакции/)
  assert.match(vehicle.fields.Катапультирование,/0 хитов.*5 фт/)
  assert.equal(vehicle.monster14.attacks.length,2)
  assert.ok(vehicle.related.includes(pilot.key)&&pilot.related.includes(vehicle.key))
  assert.deepEqual(pilot.linkedFields['Магические предметы'],['14/gear/dmg-154'])
  const scores=article(vehicle.key).match(/<dl class="mmScores14">([\s\S]*?)<\/dl>/)[1]
  assert.equal((scores.match(/<dd>/g)||[]).length,3)
  assert.doesNotMatch(scores,/Интеллект|Мудрость|Харизма|NaN/)
})

test('Wildemount links the Vox Seeker item to its construct and preserves damaged profiles',()=>{
  const item=entryFor('14/gear/item-2281'),seeker=card(3610)
  assert.equal(item.name,seeker.name)
  assert.deepEqual(item.linkedFields['Профиль конструкта'],[seeker.key])
  assert.deepEqual(seeker.linkedFields['Магические предметы'],[item.key])
  assert.equal(card(7448).fields.Хиты,'5')
  assert.ok(!card(7448).fields.Мультиатака)
  assert.equal(card(7455).fields.Хиты,'24')
  assert.equal(card(7447).size,'Крошечный')
  assert.equal(card(7447).challenge,'1/8')
  assert.deepEqual(card(7447).linkedFields['Отключение ножа'],['14/spells/dispel-magic'])
  assert.deepEqual(search('Валемис Тирдра',{bookCode:'EGW'}),[card(7413)])
})

test('the sea fury and Wildemount casters distinguish lair rating, innate spells and equipment',()=>{
  const fury=card(7409)
  assert.equal(fury.fields.Опасность,'ПО 12 · 8 400 опыта, в логове ПО 14 · 11 500 опыта')
  assert.ok(search('',{bookCode:'EGW',challenge:'12'}).includes(fury))
  assert.ok(!search('',{bookCode:'EGW',challenge:'14'}).includes(fury))
  assert.match(fury.fields.Волна,/60 фт.*СИЛ Сл 16.*15 фт/)
  assert.ok(fury.related.includes(key('specter')))
  assert.match(fury.fields['Легендарные действия · 3 за раунд'],/Призыв змей \(3\)/)
  assert.deepEqual(card(7267).linkedFields['1 в день'],['14/spells/hex'])
  assert.deepEqual(card(7451).linkedFields['Одно на выбор · 1 раз за отдых'],['14/spells/suggestion','14/spells/divination'])
  assert.deepEqual(card(7444).linkedFields['Кольцо · 3 в день на себя'],['14/spells/fog-cloud'])
  assert.deepEqual(card(7444).linkedFields['Магические предметы'],['14/gear/item-2286'])
})

test('each of the fifteen rivals links to both other tiers and all four teammates of the same tier',()=>{
  const groups=[7790,7793,7804,7807,7810].map(first=>[0,1,2].map(n=>card(first+n)))
  assert.deepEqual(new Set(search('Соперники',{bookCode:'CRCN'})),new Set(groups.flat()))
  for(const group of groups)for(const [index,e] of group.entries()){
    const others=[...group,...groups.map(g=>g[index])].filter(other=>other!==e)
    assert.equal(e.fields['Отряд соперников'],'Ступень '+(index+1)+' из 3')
    assert.deepEqual(new Set(e.related),new Set(others.map(other=>other.key)))
  }
  assert.ok(!card(7790).fields.Передислокация)
  for(const n of [7791,7792]){
    assert.equal(card(n).fields['Бонусные действия'],'Передислокация')
    assert.match(card(n).fields.Передислокация,/союзник.*реакцией/)
  }
  assert.match(card(7792).full,/Руидиевый гарпун.*2к8\+3.*2к6/)
})

test('rival equipment and magic stay specific to each tier',()=>{
  const dagger=card(7806),dermot=card(7794)
  assert.equal(dagger.fields.Хиты,'90 (20к8)')
  assert.match(dagger.monster14.speed.Плавание,/40 .*кольцо плавания/)
  assert.ok(!card(7805).monster14.speed.Плавание)
  assert.deepEqual(dagger.linkedFields['1 в день · действием'],['14/spells/scrying'])
  assert.deepEqual(dermot.linkedFields['2 в день · 2-й уровень'],['14/spells/bless'])
  assert.deepEqual(dermot.linkedFields['2 в день · 3-й уровень'],['14/spells/cure-wounds'])
  assert.deepEqual(card(7795).linkedFields['По 2 в день · 3-й уровень'],['14/spells/bless','14/spells/cure-wounds'])
  const weapons=entryFor('14/gear/item-3617').linkedFields['Оружие соперников']
  assert.deepEqual(new Set(weapons),new Set([7792,7795,7806,7809].map(n=>card(n).key)))
  assert.deepEqual(entryFor('14/gear/item-3615').linkedFields['Доспех соперницы'],[card(7812).key])
})

test('Netherdeep language choices supplement the stat block without dropping named languages or telepathy',()=>{
  for(const [ids,choice] of [
    [[7887,7862,7859],'один язык'],[[7852,7857,7863,7889],'два языка'],
    [[7892,7893,7851,7864],'три языка'],[[7850,7894],'четыре языка']
  ])for(const n of ids)assert.equal(card(n).fields.Языки,'Общий и ещё '+choice)
  assert.equal(card(7888).fields.Языки,'Общий, Великаний и ещё два языка, телепатия 60 фт.')
  assert.match(card(7876).fields.Языки,/Общий и Ауран.*подражания/)
})

test('Alyxian keeps four shrine profiles separate from the hunter and the aboleth',()=>{
  const forms=[7821,7816,7818,7814].map(card)
  const jewel=entryFor('14/gear/item-3606')
  assert.deepEqual(new Set(jewel.linkedFields['Формы Аликсиана']),new Set(forms.map(e=>e.key)))
  for(const e of forms){
    assert.ok(forms.every(other=>other===e||e.related.includes(other.key)))
    assert.match(e.fields['Действия логова'],/инициативе 20/)
    assert.match(e.fields['Хватка Авандры · H2'],/ЛОВ Сл 15.*КЗ 10, 15 хитами/)
    assert.match(e.fields['Мучения Сеханин · H4'],/1к8\+4/)
    assert.match(e.fields['Молитва богам'],/МДР \(Религия\) Сл 15.*4к6/)
  }
  assert.match(forms[0].fields['Обновление Апотеона'],/Бессердечный/)
  assert.match(forms[1].fields['Обновление Апотеона'],/Обездоленный/)
  for(const e of [forms[2],forms[3]])assert.ok(!e.fields['Обновление Апотеона'])
  for(const n of [7820,7813])assert.ok(!card(n).fields['Молитва богам'])
})

test('Wildemount and Netherdeep pins remain distinct through local LSS exchange',()=>{
  const hero=create14()
  hero.refs=[29489,29491,3610,7409,7790,7791,7792,7821,7816,7818,7814,7813].map(n=>card(n).key)
  hero.refs.push('14/gear/item-2281','14/gear/item-3606')
  assert.deepEqual(read14(hero).refs,hero.refs)
  assert.deepEqual(fromLss(toLss(hero)).hero.refs,hero.refs)
})

test('four shared Star Forge creatures appear in both books with one key and one pinned article',()=>{
  const bigby=search('',{bookCode:'BPGG'}),forge=search('',{bookCode:'GSF'})
  assert.equal(new Set([...bigby,...forge]).size,75)
  const shared=[11830,11831,11832,11833].map(card)
  assert.deepEqual(new Set(forge.filter(e=>bigby.includes(e))),new Set(shared))
  for(const e of shared){
    assert.deepEqual(e.bookCodes,['BPGG','GSF'])
    assert.match(e.detail,/BPGG \/ GSF/)
    assert.match(e.fields.Источник,/Слава великанов.*Звёздной кузни/)
    for(const code of e.bookCodes)assert.ok(search(e.en,{bookCode:code}).includes(e))
  }
  assert.deepEqual(new Set(search('Giants of the Star Forge')),new Set(forge))
  const hero=create14()
  hero.refs=[...shared,card(11835),card(11837),card(12289),card(12290)].map(e=>e.key)
  assert.deepEqual(read14(hero).refs,hero.refs)
  assert.deepEqual(fromLss(toLss(hero)).hero.refs,hero.refs)
})

test('six elemental cradles awaken the right giants with independent hit points and daily resistances',()=>{
  const pairs=[[12282,12283],[12286,12287],[12295,12297],[12293,12294],[12284,12285],[12289,12290]]
  assert.deepEqual(new Set(search('Отпрыски великанов',{bookCode:'BPGG'})),new Set(pairs.flat().map(card)))
  for(const [i,[start,end]] of pairs.entries()){
    const cradle=card(start),scion=card(end)
    assert.equal(cradle.kind,'Элементаль')
    assert.equal(scion.kind,'Великан')
    assert.equal(scion.fields.Подтип,'титан')
    assert.equal(cradle.challenge,String(22+i))
    assert.equal(cradle.challenge,scion.challenge)
    assert.ok(cradle.related.includes(scion.key)&&scion.related.includes(cradle.key))
    assert.match(cradle.fields['Пробуждение отпрыска'],/0 хитов.*инициатива/)
    assert.ok(cradle.fields['Пробуждение отпрыска'].includes(scion.name.slice(1)))
    assert.ok(scion.fields.Пробуждение.includes(cradle.name))
    assert.match(cradle.fields['Легендарное сопротивление'],/^5 раз/)
    assert.match(scion.fields['Легендарное сопротивление'],/^6 раз/)
    assert.ok(scion.fields['Местные эффекты'].includes(i<3?'+7 к броскам':'+8 к броскам'))
    assert.ok(!cradle.fields['Местные эффекты'])
  }
})

test('the six giant feats link to their matching rune bearers and scions',()=>{
  for(const [id,giant,scion] of [
    ['vigor-of-the-hill-giant',12173,12283],['keenness-of-the-stone-giant',12263,12287],
    ['fury-of-the-frost-giant',12130,12297],['embar-of-the-fire-giant',11832,12294],
    ['guile-of-the-cloud-giant',12066,12285],['soul-of-the-storm-giant',12266,12290]
  ]){
    const feat=entryFor('14/feats/'+id)
    assert.ok(feat.related.includes('14/feats/strike-of-the-giants'))
    for(const e of [card(giant),card(scion)]){
      assert.ok(feat.related.includes(e.key))
      assert.deepEqual(e.linkedFields['Связанная черта'],[feat.key])
    }
  }
  assert.equal(search('Носители рун',{bookCode:'BPGG'}).length,8)
  for(const [race,...ids] of [['goliath',12171],['firbolg',12115,11831]]){
    const e=entryFor('14/race/'+race)
    for(const id of ids){
      assert.ok(e.related.includes(card(id).key))
      assert.deepEqual(card(id).linkedFields['Игровая раса'],[e.key])
    }
  }
})

test('giant spells keep item DCs and casting restrictions separate from ordinary spellcasting',()=>{
  const storm=card(12266),ball=entryFor('14/gear/dmg-245')
  assert.match(storm.fields.Заклинания,/ХАР · Сл 21 · атака \+13/)
  assert.deepEqual(storm.linkedFields['Штормовая руна · Сл 17'],['14/spells/scrying'])
  assert.deepEqual(storm.linkedFields['Магические предметы'],[ball.key])
  assert.deepEqual(ball.linkedFields['Носитель штормовой руны'],[storm.key])
  assert.deepEqual(storm.linkedFields['1 в день · действием'],['14/spells/control-weather'])
  assert.deepEqual(card(12125).linkedFields['По 1 в день · 6-й уровень'],['14/spells/cone-of-cold','14/spells/fireball'])
  assert.deepEqual(card(12125).linkedFields['1 в день · только на себя'],['14/spells/plane-shift'])
  assert.deepEqual(card(12166).linkedFields['Рысий взгляд · 1 в день'],['14/spells/clairvoyance'])
  assert.deepEqual(card(12122).monster14.magic,{})
  assert.deepEqual(card(12122).linkedFields['Возвращение души'],['14/spells/wish','14/spells/true-resurrection'])
  assert.ok(card(12122).related.includes(key('lemure')))
  assert.ok(card(12130).related.includes(key('winter-wolf')))
})

test('giant encounters distinguish escapes, elemental damage and effects that survive a miss',()=>{
  assert.match(card(12282).fields['Как отсечь корень'],/19.*15 рубящего/)
  assert.match(card(12283).fields['Побег из желудка'],/60 урона.*ТЕЛ Сл 17/)
  assert.match(card(12287).full,/Рунный валун.*4к8\+9.*промахе.*ЛОВ Сл 22/)
  assert.match(card(12295).fields['Ледяная статуя'],/1 хит.*Дробящий.*огнём/)
  assert.match(card(12294).fields['Каменная ловушка'],/КЗ 17, 40 хитов/)
  assert.match(card(12285).fields['Грозовой вихрь · перезарядка 5–6'],/СИЛ Сл 24.*8к12.*ТЕЛ Сл 24/)
  assert.match(card(12290).fields['Управление тучей'],/Нельзя повторять/)
  assert.match(card(12290).fields['Иммунитет к состояниям'],/сбивание с ног/)
  assert.match(card(12270).fields.Регенерация,/15 хитов.*5 хитов/)
  assert.match(card(12015).full,/Сл 11.*помехой/)
  assert.match(card(12098).full,/заклинанием \+7.*2к12\+4/)
})

test('Star Forge named profiles and acidic apparition retain their own statistics and base links',()=>{
  for(const [id,base] of [[11835,'adult-red-dragon'],[11837,'air-elemental'],[11838,'commoner'],[11834,'knight']]){
    assert.ok(card(id).related.includes(key(base)))
    assert.ok(entryFor(key(base)).related.includes(card(id).key))
  }
  assert.match(card(11835).fields['Легендарные действия · 3 за раунд'],/Атака крыльями \(2\)/)
  assert.equal(card(11838).challenge,'0')
  assert.equal(card(11837).fields['Иммунитет к урону'],'кислота, яд')
  assert.match(card(11837).full,/кислота 2к8\+5/)
  assert.doesNotMatch(entryFor(key('air-elemental')).full,/кислота/)
})

test('DMG siege equipment uses object statistics and separate operating actions',()=>{
  const siege=[3316,3315,8972,8973,8974,8975,8976].map(card)
  assert.deepEqual(new Set(search('Осадная техника',{bookCode:'DMG',kind:'Объект',challenge:'Без ПО'})),new Set(siege))
  assert.deepEqual(search('',{bookCode:'DMG',challenge:'0'}),[card(1261)])
  for(const e of siege){
    assert.deepEqual(e.movement,[])
    assert.deepEqual(e.monster14.scores,[])
    assert.ok(!e.fields.Скорость&&!e.fields.Опасность&&!e.fields.Чувства)
    assert.doesNotMatch(article(e.key),/mmScores14/)
  }
  assert.equal(card(8974).size,'Громадный')
  assert.equal(card(8974).fields.Хиты,'200')
  assert.match(card(3316).fields.Расчёт,/трёх этапов/)
  assert.match(card(3315).full,/600\/2400 фт.*8к10/)
  assert.match(card(8972).fields['Кипящее масло'],/ЛОВ Сл 15.*3к6/)
  assert.match(card(8976).full,/300\/1200 фт.*8к10/)
})

test('the Deck of Many Things, ebony fly and Mighty Servant link to distinct unrated profiles',()=>{
  for(const [id,item,label] of [[867,'dmg-89','Карта «Череп»'],[1102,'dmg-222','Муха из эбенового дерева'],[3762,'item-2529','Профиль конструкта']]){
    const e=card(id),gear=entryFor('14/gear/'+item)
    assert.deepEqual(e.linkedFields['Магические предметы'],[gear.key])
    assert.deepEqual(gear.linkedFields[label],[e.key])
    assert.equal(e.challenge,'Без ПО')
  }
  assert.deepEqual(entryFor('14/gear/dmg-89').linkedFields['Вариант карты «Рыцарь»'],[card(13238).key])
  assert.match(card(867).full,/автоматическое попадание.*1к8\+3.*1к8/)
  assert.match(card(3762).fields['Иммунитет к состояниям'],/истощение/)
  assert.equal(card(3762).fields.Хиты,'310 (27к12+135)')
  assert.ok(card(3762).fields.Самоуничтожение)
  assert.deepEqual(search('',{bookCode:'TCE',challenge:'0'}),[card(4315)])
})

test('all nine Tasha summoning spells open their own scaling spirits and link back',()=>{
  const spirits=[3105,3140,3141,3142,3143,3144,3145,3146,3147].map(card)
  const spells=['aberration','beast','celestial','construct','elemental','fey','fiend','shadowspawn','undead']
  assert.deepEqual(new Set(search('Призываемые духи',{bookCode:'TCE',challenge:'По уровню'})),new Set(spirits))
  for(const [i,e] of spirits.entries()){
    const s=entryFor('14/spells/summon-'+spells[i])
    assert.deepEqual(e.linkedFields['Призывающее заклинание'],[s.key])
    assert.deepEqual(s.linkedFields['В бестиарии'],[e.key])
    assert.match(e.fields.КЗ,/уровень ячейки/)
    assert.ok(e.fields.Хиты.includes('выше '+s.spell.level+'-го'))
    assert.match(e.fields.Мультиатака,/половине уровня ячейки.*вниз/)
    assert.ok(!e.fields.Опасность)
    assert.ok(article(e.key).includes('data-value="'+s.key+'"'))
  }
  assert.match(card(3140).fields.Хиты,/Воздух 20.*30.*5 за каждый/)
  assert.match(card(3141).fields.КЗ,/защитник.*\+2/)
  assert.match(card(3143).monster14.speed.Полёт,/парение.*воздух/)
  assert.match(card(3143).fields['Иммунитет к состояниям'],/бессознательность/)
  assert.match(card(3145).fields.Хиты,/Демон 50.*40.*60.*15 за каждый/)
  assert.equal(card(3145).monster14.speed.Полёт,'60 (только дьявол)')
  assert.match(card(3147).monster14.speed.Полёт,/только призрак/)
})

test('primal companions use ranger levels and stay separate from the summoned beast and PHB companion',()=>{
  const beasts=[4311,4312,4313].map(card)
  const feature=entryFor('14/feature/ranger/2/0')
  assert.equal(feature.bookCode,'PHB')
  assert.deepEqual(feature.linkedFields['Вариант Таши · первобытный спутник'],beasts.map(e=>e.key))
  assert.deepEqual(new Set(search('Первобытный спутник',{bookCode:'TCE'})),new Set(beasts))
  for(const e of beasts){
    assert.deepEqual(e.linkedFields['Заменяет умение'],[feature.key])
    assert.ok(!e.linkedFields['Призывающее заклинание'])
    assert.match(e.fields.КЗ,/13 \+ бонус мастерства/)
    assert.ok(e.related.includes(card(3140).key))
    assert.ok(beasts.every(other=>other===e||e.related.includes(other.key)))
  }
  assert.equal(beasts[0].fields.Хиты,'5 + 5 × уровень следопыта')
  assert.equal(beasts[1].monster14.speed.Плавание,60)
  assert.equal(beasts[2].fields.Хиты,'4 + 4 × уровень следопыта')
  assert.match(beasts[2].fields['Кости хитов'],/к6/)
  assert.match(beasts[2].full,/1к4\+3 \+ БМ/)
})

test('class allies connect to the right infusion or feature and use the owner bonus',()=>{
  assert.equal(search('Классовые спутники',{bookCode:'TCE'}).length,7)
  for(const [id,label,owner] of [[3987,'Инфузия','Слуга-гомункул'],[3988,'Умение изобретателя','Стальной защитник'],[3989,'Умение барда','Танцующий предмет'],[4235,'Умение друида','Дух дикого огня'],[2017,'Умение чародея','Гончая дурного знамения']]){
    const e=card(id),source=entryFor(e.linkedFields[label][0])
    assert.equal(source.type,7)
    assert.equal(source.name,owner)
    assert.deepEqual(source.linkedFields['В бестиарии'],[e.key])
  }
  for(const id of [3987,3988]){
    assert.deepEqual(card(id).linkedFields['Восстановление хитов'],['14/spells/mending'])
    assert.match(card(id).fields.Чувства,/10 \+ 2 × БМ/)
  }
  assert.match(card(3988).fields.Хиты,/модификатор ИНТ.*5 × уровень изобретателя/)
  assert.match(card(4235).fields['Огненная телепортация'],/15 фт.*1к6 \+ БМ/)
  assert.equal(card(2017).challenge,'1')
  assert.equal(card(2017).size,'Средний')
  assert.ok(card(2017).related.includes(key('dire-wolf')))
  assert.equal(card(501).challenge,'Без ПО')
  assert.deepEqual(entryFor('14/spells/tiny-servant').linkedFields['В бестиарии'],[card(501).key])
})

test('Volo casters distinguish innate psionics, slots, recharge and shape restrictions',()=>{
  const lich=card(5666)
  assert.ok(lich.related.includes(key('lich')))
  assert.deepEqual(lich.linkedFields['1 в день · только на себя'],['14/spells/plane-shift'])
  assert.ok(lich.linkedFields['7 ур. · 1 ячейка'].includes('14/spells/plane-shift'))
  assert.deepEqual(lich.linkedFields['9 ур. · 1 ячейка'],['14/spells/power-word-kill'])
  assert.match(lich.fields['Врождённая псионика'],/Сл 20.*без компонентов/)
  assert.match(card(5649).fields.Псионика,/10-го уровня.*Сл 15.*\+7/)
  assert.match(card(573).fields.Языки,/не говорит/)
  assert.match(card(573).fields.Заклинания,/без вербальных/)
  assert.deepEqual(card(572).linkedFields['Вуаль · 1 раз за отдых'],['14/spells/darkness'])
  for(const id of [5659,5660]){
    assert.deepEqual(card(id).linkedFields['Неограниченно · только змеи'],['14/spells/animal-friendship'])
    assert.ok(card(id).related.includes(key('yuan-ti-malison')))
  }
  assert.match(card(647).fields.Чувства,/тёмное зрение 30/)
  assert.match(card(571).full,/1к8\+2/)
})

test('source notes and pins survive local exchange for mixed fixed and variable profiles',()=>{
  const corby=card(17362)
  assert.deepEqual(search('Dire Corby',{bookCode:'MTF'}),[corby])
  assert.match(corby.fields.Источник,/Fiendish Folio.*7/)
  assert.equal(corby.fields['Уязвимость к урону'],'звук')
  assert.equal(corby.fields['Иммунитет к состояниям'],'испуг')
  const h=create14()
  h.refs=[3316,867,17362,3140,4311,3988,5666,2017,501].map(n=>card(n).key)
  h.refs.push('14/spells/tiny-servant','14/spells/summon-beast')
  assert.deepEqual(read14(h).refs,h.refs)
  assert.deepEqual(fromLss(toLss(h)).hero.refs,h.refs)
})

test('Adventurers League separates the Chult supplement from the other seven profiles',()=>{
  const al={bookCode:'AL'},entries=search('',al)
  assert.equal(entries.length,44)
  for(const name of ['Лига приключенцев','Adventurers League'])assert.deepEqual(new Set(search(name,al)),new Set(entries))
  const beasts=search('Доисторические звери Чульта',al),zombies=search('Зомби Чульта',al)
  assert.equal(beasts.length,13)
  assert.ok(beasts.every(e=>e.kind==='Зверь'))
  assert.equal(zombies.length,24)
  assert.deepEqual(new Set(search('Beasts of the Jungle Rot',al)),new Set([...beasts,...zombies]))
  assert.deepEqual(new Set(search('',{...al,size:'Средний рой крошечных'})),new Set([5972,5996,14171,20456].map(card)))
  assert.deepEqual(new Set(search('',{...al,challenge:'0'})),new Set([5971,5995].map(card)))
  assert.deepEqual(search('',{...al,kind:'Нежить',terrain:'Горы'}),[card(5992)])
  assert.equal(card(14170).size,'Маленький')
  assert.ok(card(14170).related.includes(key('hill-giant')))
  assert.match(card(14172).fields['Яд жала'],/стабилизируется.*1 час.*парализована/)
})

test('all 24 Chult zombies have their own living counterpart and undead fortitude',()=>{
  const undead=search('',{bookCode:'AL',kind:'Нежить'})
  const originals=new Set()
  for(const e of undead){
    const name=e.en.replace(/ Zombies?$/,'')
    const living=e.related.map(entryFor).filter(x=>x.kind==='Зверь'&&x.en.toLowerCase()===name.toLowerCase())
    assert.equal(living.length,1,e.name)
    const [beast]=living
    assert.ok(beast.related.includes(e.key))
    originals.add(beast)
    assert.match(e.fields['Стойкость нежити'],/ТЕЛ.*5 \+ полученный урон.*1 хит.*излучением.*критическое/)
    assert.equal(beast.fields['Стойкость нежити'],undefined)
    assert.match(e.fields['Иммунитет к состояниям'],/отравление/)
  }
  assert.equal(originals.size,24)
  assert.deepEqual(['AL','MM','MPMM'].map(code=>[...originals].filter(e=>e.bookCode===code).length),[13,4,7])
  assert.deepEqual(card(5970).movement,['Плавание'])
  assert.deepEqual(card(5993).movement,['Плавание'])
  assert.deepEqual([5970,5993].map(n=>card(n).monster14.speed.Плавание),[50,40])
  assert.equal(card(5992).movement.includes('Полёт'),false)
  assert.match(card(5992).fields['Прыжок с места'],/30 фт.*15 фт/)
  for(const n of [5998,5999])assert.match(card(n).fields['Бессмертный голод · раз за ход'],/когтями.*5 временных хитов/)
})

test('living and undead legendary dinosaurs have distinct actions and swallowing effects',()=>{
  const legends=[5966,5990,5976,6003].map(card)
  assert.deepEqual(new Set(search('Легендарные динозавры')),new Set(legends))
  const actions=legends.map(e=>e.fields['Легендарные действия · 3 за раунд'])
  assert.match(actions[0],/Перемещение \(1\)/)
  assert.match(actions[1],/Изрыгнуть зомби \(1\)/)
  assert.match(actions[3],/Ядовитый газ \(2\)/)
  assert.match(card(5966).fields['Внутри желудка'],/6к6.*кислотой/)
  assert.match(card(5990).fields['Внутри гиганотозавра'],/4к6.*ядом/)
  for(const id of ['zombie','ogre-zombie'])assert.ok(card(5990).related.includes(key(id)))
  assert.deepEqual([5976,6003].map(n=>card(n).fields.Хиты),['201 (13к20+65)','201 (13к20+65)'])
})

test('League constructs separate innate magic from spells that can disable them',()=>{
  const guard=card(20482),coins=card(20456)
  assert.equal(search('Swarm of Creeping Coins')[0],coins)
  assert.equal(coins.source,'https://dnd.su/bestiary/20456-swarm-of-sreeping-soins/')
  assert.equal(guard.fields.Скорость,'0 фт.')
  assert.match(guard.fields['Врождённое колдовство'],/ИНТ, Сл 12.*без компонентов/)
  assert.deepEqual(guard.linkedFields['3 в день каждое'],['counterspell','crown-of-madness','hypnotic-pattern','telekinesis'].map(id=>'14/spells/'+id))
  for(const e of [guard,coins]){
    assert.match(e.fields['Восприимчивость к антимагии'],/ТЕЛ.*1 минуту/)
    for(const id of ['antimagic-field','dispel-magic'])assert.ok(article(e.key).includes('data-value="14/spells/'+id+'"'))
  }
  assert.match(coins.full,/4к6\+2.*2к6/)
  assert.match(card(14171).full,/0 фт.*4к4.*2к4/)
  assert.equal(card(20454).fields['Уязвимость к урону'],'силовое поле')
  assert.equal(card(20481).kind,'Конструкт')
  assert.equal(card(20481).fields['Уязвимость к урону'],'дробящий')
})

test('Troodon and both Nemicolopterus swarms keep distinct search and sheet keys',()=>{
  assert.equal(search('Troodon')[0],card(5977))
  assert.equal(search('Troodon Zombie')[0],card(6005))
  assert.equal(search('Ютараптор')[0],card(5967))
  assert.equal(search('Argentinosaurus Zombie')[0],card(6003))
  assert.match(card(6005).fields['Улучшенный критический удар'],/19 или 20/)
  assert.match(card(5996).fields['Некротический помёт · перезарядка 6'],/ЛОВ Сл 10.*3к6/)
  for(const n of [5972,5996])assert.match(card(n).fields.Рой,/не восстанавливает хиты/)
  const h=create14()
  h.refs=[5977,6005,5971,5995,5972,5996,20482].map(n=>card(n).key)
  assert.equal(new Set(h.refs).size,7)
  assert.deepEqual(read14(h).refs,h.refs)
  assert.deepEqual(fromLss(toLss(h)).hero.refs,h.refs)
})

test('Essentials Kit uses one pin for a shared sidekick and a separate one for its starting profile',()=>{
  const base={bookCode:'EKDIP'},books=['EKSLW','EKSDW','EKDC']
  const high=[8023,8024,8025,8027].map(card),low=[8017,8016,8014,8022].map(card)
  assert.equal(search('Essentials Kit').length,20)
  assert.deepEqual(new Set(search('Напарники базового набора')),new Set([...low,...high]))
  assert.deepEqual(new Set(search('Sidekick',{...base,challenge:'По уровню'})),new Set(low))
  for(const bookCode of books){
    assert.deepEqual(new Set(search('',{bookCode,challenge:'По уровню'})),new Set(high))
    assert.equal(search('',{bookCode,challenge:'0'}).length,0)
  }
  for(const [i,e] of low.entries()){
    const older=high[i]
    assert.ok(e.related.includes(older.key))
    assert.deepEqual(older.bookCodes,books)
    for(const [profile,level] of [[e,1],[older,7]]){
      assert.ok(profile.name.endsWith(level+'-й уровень'))
      assert.equal(profile.fields.Скорость,'Ходьба 30 фт.')
      assert.equal(profile.fields.Опасность,undefined)
      const steps=Object.keys(profile.fields).filter(label=>/^\d+-й уровень ·/.test(label))
      assert.deepEqual(steps.map(t=>parseInt(t)),[1,2,3,4,5].map(n=>n+level))
    }
  }
  assert.equal(search("Storm Lord's Wrath").length,7)
  assert.equal(search('Пробуждение спящего дракона').length,6)
  assert.equal(search('Божественное противостояние').length,6)
  const h=create14()
  h.refs=[...low,...high].map(e=>e.key)
  assert.deepEqual(read14(h).refs,h.refs)
  assert.deepEqual(fromLss(toLss(h)).hero.refs,h.refs)
})

test('sidekick spells gained at later levels are distinct from the initial prepared lists',()=>{
  const mage=card(8027),healer=card(8025)
  assert.deepEqual(card(8022).linkedFields['1 ур. · 2 ячейки'],['14/spells/sleep'])
  assert.deepEqual(card(8014).linkedFields['1 ур. · 2 ячейки'],['14/spells/cure-wounds'])
  assert.deepEqual(card(8022).linkedFields['Добавляется на 5-м уровне'],['14/spells/invisibility'])
  assert.deepEqual(card(8014).linkedFields['Добавляется на 5-м уровне'],['14/spells/aid'])
  assert.equal(mage.linkedFields['1 ур. · 4 ячейки'].length,3)
  assert.equal(mage.linkedFields['1 ур. · 2 ячейки'],undefined)
  assert.deepEqual(mage.linkedFields['Добавляются на 10-м уровне'],['14/spells/shocking-grasp','14/spells/hold-monster'])
  assert.deepEqual(healer.linkedFields['Добавляется на 11-м уровне'],['14/spells/heal'])
  assert.match(card(8016).full,/Короткий лук.*1к6\+2/)
  assert.match(card(8024).full,/Короткий лук.*1к6\+3/)
  assert.match(card(8023).fields['11-й уровень · 78 хитов'],/трижды/)
})

test('Talos and Ebondeath entries distinguish the lair, priest and incorporeal dragon',()=>{
  assert.equal(search('Культ Талоса').length,3)
  assert.ok(card(7908).related.includes(card(8012).key))
  assert.equal(card(8019).fields.Хиты,'13 (3к8)')
  assert.match(card(8021).fields.Чувства,/пассивное Восприятие 15/)
  const dragon=card(8029),ghost=card(8031)
  assert.ok(dragon.fields['Действия логова']&&dragon.fields['Местные эффекты'])
  assert.deepEqual(dragon.linkedFields['Погода в окрестностях логова'],['14/spells/control-weather'])
  assert.equal(dragon.linkedFields['1 в день каждое'].length,4)
  assert.equal(dragon.linkedFields['4 ур. · 2 ячейки'].length,2)
  assert.equal(ghost.fields.Хиты,'225')
  assert.deepEqual(ghost.movement,['Полёт'])
  assert.deepEqual(ghost.linkedFields['Изгнание из тела'],['14/spells/dispel-evil-and-good'])
  assert.ok(ghost.related.includes(card(8030).key))
  assert.ok(card(8030).related.includes(key('death-knight')))
  assert.match(card(8030).fields.Паралич,/Сл 10/)
})

test('Tiamat has her own five breath options, separate from the Fizban aspect and the mask wearer',()=>{
  const queen=card(491),severin=card(486)
  assert.equal(search('Тиамат',{bookCode:'ROT',challenge:'30'})[0],queen)
  assert.equal(queen.kind,'Исчадие')
  assert.equal(queen.fields.Хиты,'615 (30к20+300)')
  assert.ok(queen.related.includes(key('5519-aspect-of-tiamat')))
  assert.match(queen.fields['Несколько голов'],/реакцию каждый ход/)
  assert.match(queen.fields['Легендарные действия · 5 за раунд'],/дыхание \(2\)/)
  for(const [color,dice] of [['Чёрная','15к8'],['Синяя','16к10'],['Зелёная','22к6'],['Красная','26к6'],['Белая','16к8']])
    assert.ok(queen.fields[color+' голова · 2 действия'].includes('Сл 27')&&queen.fields[color+' голова · 2 действия'].includes(dice))
  assert.deepEqual(queen.linkedFields['3 в день'],['14/spells/divine-word'])
  assert.match(severin.fields['Иммунитет к урону'],/Только в маске.*огонь/)
  assert.deepEqual(entryFor('14/gear/item-301').linkedFields['Носитель маски'],[severin.key])
  for(const id of [481,484])assert.match(card(id).fields['Сопротивление урону'],/Один вид на выбор/)
  const rath=card(489)
  assert.deepEqual(rath.linkedFields.Свитки,['14/spells/dimension-door','14/spells/feather-fall','14/spells/fireball'])
  assert.ok(rath.linkedFields['3 ур. · 3 ячейки'].includes('14/spells/fireball'))
})

test('Kwalish monastery has two distinct blades and a separate profile for each monk rank',()=>{
  assert.equal(search('Монастырь Страдающего тела',{bookCode:'AL00-06'}).length,6)
  for(const [id,item,spell] of [[17373,10838,'polymorph'],[17374,10837,'flesh-to-stone']]){
    const e=card(id),gear=entryFor('14/gear/item-'+item)
    assert.deepEqual(e.linkedFields['Магические предметы'],[gear.key])
    assert.deepEqual(gear.linkedFields['Владелец клинка'],[e.key])
    assert.deepEqual(e.linkedFields['Эффект клинка'],['14/spells/'+spell])
    assert.ok(e.related.includes(card(17369).key))
  }
  for(const id of [17376,17377]){
    assert.equal(card(id).monster14.attacks.length,1)
    assert.ok(card(id).fields['Вариант DnD.su'])
  }
  assert.equal(card(17369).fields.Спасброски,'ИНТ +5, МДР +6, ХАР +7')
  assert.equal(card(17368).monster14.scores[3],24)
  assert.equal(card(17381).monster14.speed.Лазание,'10 (гроб)')
})

test('Kwalish spell limits, protections and mechanical equipment are linked independently',()=>{
  const brain=card(17380),mary=card(17384),modron=card(17385)
  assert.equal(brain.challenge,'6')
  assert.equal(brain.fields.Скорость,'0 фт.')
  assert.deepEqual(brain.linkedFields['1 в день · версия 3-го уровня'],['14/spells/sleep'])
  assert.deepEqual(brain.linkedFields['Защита от обнаружения сознания'],['14/spells/mind-blank'])
  assert.equal(mary.linkedFields['Магия договора · 2 ячейки 3-го уровня'].length,6)
  assert.equal(mary.linkedFields['Магические предметы'].length,3)
  assert.equal(card(17382).linkedFields['1 ур. · 3 ячейки'].length,5)
  assert.deepEqual(modron.linkedFields.Заговоры,['14/spells/light'])
  for(const item of [430,431])assert.deepEqual(entryFor('14/gear/item-'+item).linkedFields['Программа модрона'],[modron.key])
})

test('Folio creatures keep corrected stat blocks and distinct forms of Symbol',()=>{
  assert.deepEqual(search('Assassin Bug'),[card(13620)])
  assert.deepEqual(search('Assasin Bug'),[card(13620)])
  assert.deepEqual(search('Fog Giant'),[card(17363)])
  assert.deepEqual(card(17367).monster14.scores,[13,17,12,6,13,6])
  assert.equal(card(17367).fields.Хиты,'16 (3к8+3)')
  assert.equal(card(13671).fields.Хиты,'45 (6к8+18)')
  assert.equal(card(17365).monster14.speed.Лазание,30)
  const lord=card(13729)
  assert.deepEqual(lord.linkedFields['3 в день · только разногласие'],['14/spells/symbol'])
  assert.deepEqual(lord.linkedFields['1 в день · только смерть'],['14/spells/symbol'])
  assert.deepEqual(lord.linkedFields['Возвращение к жизни после удара косы'],['14/spells/wish'])
  assert.ok(lord.related.includes(key('death-slaad')))
})

test('the Hunt, Infernal Machine and Rick adventures preserve identity and unusual hit points',()=>{
  const hunt=card(8033),ettin=card(8520)
  assert.deepEqual(search('Демогоргон',{bookCode:'HT'}),[hunt])
  assert.deepEqual(search('Demogorgon',{bookCode:'IMR'}),[ettin])
  assert.deepEqual([hunt.kind,hunt.challenge,ettin.kind,ettin.challenge],['Монстр','4','Великан','8'])
  assert.deepEqual(ettin.linkedFields['Эффект взора безумия'],['14/spells/confusion'])
  assert.ok(!Object.values(ettin.monster14.magic).flat().includes('confusion'))
  assert.deepEqual(search('Тессальгидра'),[card(3632)])
  assert.deepEqual(card(8522).linkedFields['Меч гибели · 1 раз в 7 дней'],['14/spells/disintegrate'])
  assert.deepEqual(entryFor('14/gear/item-3794').linkedFields['Владелец меча'],[card(8522).key])
  assert.deepEqual(search('Mr. Meeseeks',{bookCode:'LDR',challenge:'0'}),[card(8048)])
  assert.deepEqual([card(8041).fields.Хиты,card(8050).fields.Хиты],['34','75'])
  assert.ok(card(8050).related.includes(card(6235).key))
})

test('Mortuary, film and compendium entries distinguish magic, equipment and alternative printings',()=>{
  for(const [term,bookCode] of [['Честь среди воров','HaT'],['Существа Minecraft','MC3'],['Затерянные чудовища','MiM'],['Рик и Морти','LDR']]){
    assert.deepEqual(new Set(search(term)),new Set(search('',{bookCode})))
  }
  assert.ok(card(13216).related.includes(card(6869).key))
  assert.deepEqual(card(13214).linkedFields['1 в день · только на себя'],['14/spells/plane-shift'])
  assert.match(card(13214).fields['Иммунитет к состояниям'],/паралич/)
  assert.equal(card(13215).size,'Маленький или средний')
  assert.deepEqual(card(10442).linkedFields['Неограниченно · с жетоном в руке'],['14/spells/speak-with-dead'])
  assert.equal(card(10409).fields.Спасброски,'СИЛ +7, ТЕЛ +6')
  assert.match(card(11087).fields.Псионика,/невидима/)
  assert.equal(card(11848).fields.Навыки,'Восприятие +3, Скрытность +4')
  assert.deepEqual(card(11849).linkedFields['Магические предметы'],['14/gear/item-6328'])
  assert.deepEqual(entryFor('14/gear/item-6329').linkedFields['Источник жемчуга'],[card(11850).key])
  const pech=card(15252)
  assert.ok(pech.related.includes(card(17230).key))
  assert.deepEqual(pech.linkedFields['Совместная магия · 2 в день суммарно'],['14/spells/wall-of-stone','14/spells/greater-restoration'])
  assert.deepEqual(pech.linkedFields['Самостоятельно · 3 в день'],['14/spells/stone-shape'])
  assert.match(pech.fields['Участники совместной магии'],/30 фт.*три.*семь/)
})

test('separate ratings and printings keep individual sheet pins across local exchange',()=>{
  const h=create14()
  h.refs=[8033,8520,5864,6586,6869,13216,17230,15252,8048].map(n=>n===6586?key('6586-demogorgon'):card(n).key)
  assert.equal(new Set(h.refs).size,9)
  assert.deepEqual(read14(h).refs,h.refs)
  assert.deepEqual(fromLss(toLss(h)).hero.refs,h.refs)
})

test('same-name creatures, versions and their pinned cards survive save and local LSS exchange',()=>{
  const ota=card(5864),mpmm=entryFor(key('6586-demogorgon'))
  assert.deepEqual(search('Demogorgon',{bookCode:'OTA'}).map(e=>e.key),[ota.key])
  assert.deepEqual(search('Демогоргон',{bookCode:'MPMM'}).map(e=>e.key),[mpmm.key])
  assert.deepEqual([ota.monster14.hp,mpmm.monster14.hp],[493,464])
  assert.match(article(ota.key),/Демогоргон<\/span> <small>MPMM<\/small>/)
  for(const [parent,...children] of adventureFamilies14)for(const child of children){
    assert.ok(entryFor(key(parent)).related.includes(key(child)))
    assert.ok(entryFor(key(child)).related.includes(key(parent)))
  }
  assert.notEqual(card(5830).name,card(5832).name)
  assert.deepEqual(card(5830).monster14.magic,{})
  assert.deepEqual(card(5832).monster14.magic,card(5833).monster14.magic)
  const h=create14()
  h.refs=[key('wolf'),ota.key,mpmm.key,card(5830).key,card(5832).key,card(5382).key,card(960).key,card(6402).key,card(7732).key]
  assert.deepEqual(read14(h).refs,h.refs)
  assert.deepEqual(fromLss(toLss(h)).hero.refs,h.refs)
})
