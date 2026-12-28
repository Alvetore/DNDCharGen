import test from 'node:test'
import assert from 'node:assert/strict'
import {monsters14,monsterKinds14} from '../dnd-14-mm.js'
import {guide14} from '../dnd-14-book.js'
import {ALL,dndGuide,entryFor,findEntries} from '../book.js'
import {article} from '../views.js'

const key=id=>'14/bestiary/'+id
const card=id=>entryFor(key(id))
const search=(q,filters={})=>findEntries(9,q,{bookCode:'MM',...filters},new Set(),guide14)

test('PHB and MM filters share the original creature entries and keep the separate falcon',()=>{
  const phb=search('',{bookCode:'PHB'})
  const shared='imp warhorse brown-bear wolf raven giant-eagle giant-spider riding-horse zombie boar quasit cat crocodile rat lion bat elk dire-wolf frog mastiff mule panther pseudodragon reef-shark skeleton owl sprite tiger constrictor-snake black-bear poisonous-snake hawk'.split(' ')
  assert.deepEqual(new Set(phb.map(e=>e.key)),new Set([...shared,'5120-falcon'].map(key)))
  for(const id of shared){
    assert.deepEqual(card(id).bookCodes,['MM','PHB'])
    assert.ok(phb.includes(card(id)))
  }
})

test('MM 2014 has 450 book references and three separately credited DnD.su variants',()=>{
  assert.equal(guide14.sections[9],'Бестиарий')
  assert.ok(guide14.sectionOrder.includes(9))
  assert.equal(guide14.sectionCounts[9],2875)
  const entries=findEntries(ALL,'',{bookCode:'MM'},new Set(),guide14)
  assert.equal(entries.length,453)
  assert.equal(monsters14.length,453)
  for(const field of ['id','name','en','brief'])assert.equal(new Set(monsters14.map(m=>m[field])).size,453,field)
  const variants=['dust-devil','giant-hellish-boar','redjaw']
  const numbers=new Set()
  for(const m of monsters14){
    const e=card(m.id)
    assert.equal(e.monster14,m)
    assert.equal(e.type,9)
    assert.equal(e.bookCode,'MM')
    assert.ok(e.classic&&!dndGuide.book.has(e.key))
    assert.equal(e.source,m.url)
    const [,number,slug]=/^https:\/\/dnd\.su\/bestiary\/(\d+)-([a-z0-9-]+)\/$/.exec(e.source)
    numbers.add(number)
    assert.equal(slug,m.id)
    if(variants.includes(m.id))assert.match(e.fields.Источник,/Вариант DnD\.su/)
    else{
      const page=Number(/^Monster Manual 2014 · стр\. (\d+)$/.exec(e.fields.Источник)?.[1])
      assert.ok(page>=12&&page<=350,m.id)
    }
    assert.ok(e.brief.trim()&&e.brief!==e.detail,m.id)
    assert.equal(e.full,m.attacks.join('\n'),m.id)
  }
  assert.equal(numbers.size,453)
  assert.equal(monsters14.flatMap(m=>m.attacks).length,734)
})

test('hit dice, Constitution bonuses, average HP and ability scores agree for every stat block',()=>{
  for(const m of monsters14){
    assert.equal(m.scores.length,6,m.id)
    assert.ok(m.scores.every(n=>Number.isInteger(n)&&n>=1&&n<=30),m.id)
    assert.ok(parseInt(m.ac)>=5&&parseInt(m.ac)<=25,m.id)
    const [,count,die,bonus='0']=/^(\d+)к(4|6|8|10|12|20)([+-]\d+)?$/.exec(m.dice)
    assert.equal(+bonus,count*Math.floor((m.scores[2]-10)/2),m.id)
    assert.equal(m.hp,Math.floor(count*(+die+1)/2)+Number(bonus),m.id)
    assert.ok(m.hp>0,m.id)
    for(const n of Object.values(m.speed))assert.ok(parseInt(n)>0&&parseInt(n)%5===0,m.id)
    assert.ok(card(m.id).fields.Опасность.startsWith('ПО '+m.challenge+' · '),m.id)
  }
  assert.equal(card('gas-spore').fields.Хиты,'1 (1к10-4)')
  assert.equal(card('shrieker').fields.Скорость,'0 фт.')
  assert.equal(card('frog').fields.Опасность,'ПО 0 · 0 опыта')
  assert.equal(card('demilich').challenge,'18')
  assert.match(card('demilich').fields['В логове'],/ПО 20/)
  assert.match(card('archmage').fields.КЗ,/12, 15 с «Доспехами мага»/)
  assert.equal(card('tarrasque').fields.Хиты,'676 (33к20+330)')
})

test('bestiary search ranks both names and alternate names first, and combines all six filters',()=>{
  for(const m of monsters14)for(const q of [m.name,m.en,...m.aliases])assert.equal(search(q)[0]?.key,key(m.id),q)
  const options=Object.fromEntries(guide14.filters[9].map(([k,,values])=>[k,values.map(v=>Array.isArray(v)?v[0]:v)]))
  const counts=k=>options[k].map(v=>search('',{[k]:v}).length)
  assert.deepEqual(options.kind,monsterKinds14)
  assert.deepEqual(counts('kind'),[98,74,54,53,37,32,24,19,16,14,13,7,7,5,0,0])
  assert.deepEqual(options.challenge,['0','1/8','1/4','1/2',...Array.from({length:28},(_,i)=>String(i+1)),'30','По уровню','Без ПО'])
  assert.deepEqual(counts('challenge'),[31,24,44,37,38,63,37,19,36,16,11,15,11,8,9,3,10,4,6,5,8,1,1,3,4,2,4,2,0,0,0,0,1,0,0])
  assert.deepEqual(counts('size'),[38,31,187,135,40,15,0,7,0,0,0])
  assert.deepEqual(counts('movement'),[427,144,73,47,25])
  assert.deepEqual(Object.fromEntries(options.terrain.map(v=>[v,search('',{terrain:v}).length])),
    {Арктика:47,Болото:51,Город:80,Горы:56,Лес:137,Луг:76,Побережье:49,'Под водой':22,Подземье:119,Пустыня:69,Холмы:82})
  assert.deepEqual(options.bookCode,['PHB','DMG','MM','XGE','TCE','MPMM','AI','BPGG','BMT','RLW','EGW','GGR','MOT','PAM','SAS','VRGR','BGDA','COS','SDQ','GOS','HDQ','OTA','SCC','TOA','WBW','FTD','IDRF','AL00-06','POA','VGM','MTF','ROT','LMOP','CM','HT','EKDC','LDR','EKSDW','SKT','TYP','WDH','WDMM','CRCN','IMR','AL','JRC','MC2','KGV','HaT','MC3','PBSO','DLCT','V:ER','QIS','VD','MC1','MC4','GSF','EKDIP','EKSLW','MFF1','AAM','MiM'])
  const filters={kind:'Зверь',challenge:'1/4',size:'Средний',movement:'Ходьба',terrain:'Холмы',bookCode:'MM'}
  assert.deepEqual(search('wolf',filters).map(e=>e.key),[key('wolf'),key('giant-wolf-spider')])
  assert.deepEqual(search('wolf',{...filters,movement:'Лазание'}).map(e=>e.key),[key('giant-wolf-spider')])
  assert.equal(search('волк',{...filters,movement:'Полёт'}).length,0)
})

test('template examples, colour forms and named variants link back to the correct article',()=>{
  const colors=['red','orange','yellow','green','blue','indigo','violet'].map(c=>'faerie-dragon-'+c)
  assert.deepEqual(new Set(card('faerie-dragon').related),new Set([...colors,'8430-sir-talavar'].map(key)))
  assert.deepEqual(colors.map(id=>card(id).challenge),['1','1','1','2','2','2','2'])
  assert.deepEqual(colors.map(id=>Object.values(card(id).linkedFields).flat().length),[3,4,5,6,7,8,9])
  const malisons=['yuan-ti-malison-type-1','yuan-ti-malison-type-2','yuan-ti-malison-type-3',
    '5659-yuan-ti-malison-type-4','5660-yuan-ti-malison-type-5']
  assert.deepEqual(new Set(card('yuan-ti-malison').related),new Set(malisons.map(key)))
  for(const [parent,child] of [['dracolich','adult-blue-dracolich'],['shadow-dragon-template','young-red-shadow-dragon'],
    ['air-elemental','dust-devil'],['cult-fanatic','redjaw'],['giant-boar','giant-hellish-boar']])
    assert.ok(card(parent).related.includes(key(child)))
  for(const e of search(''))for(const k of e.related){
    assert.equal(entryFor(k).type,9,k)
    assert.ok(entryFor(k).related.includes(e.key),k)
    assert.ok(article(e.key).includes('data-value="'+k+'"'),k)
  }
})

test('all monster spell lists link to local 2014 spells in the matching casting group',()=>{
  const casters=monsters14.filter(m=>Object.keys(m.magic).length)
  const spells=casters.flatMap(m=>Object.values(m.magic).flat())
  assert.equal(casters.length,85)
  assert.equal(spells.length,703)
  assert.equal(new Set(spells).size,179)
  for(const m of casters){
    const e=card(m.id),html=article(e.key)
    for(const [label,ids] of Object.entries(m.magic)){
      const keys=ids.map(id=>'14/spells/'+id)
      assert.deepEqual(e.linkedFields[label],keys,m.id)
      assert.equal(e.fields[label],keys.map(k=>entryFor(k).name).join(', '),m.id)
      for(const k of keys){
        assert.equal(entryFor(k).type,0,k)
        assert.ok(html.includes('data-value="'+k+'"'),m.id+' '+k)
      }
    }
  }
})

test('the 2014 reader shows all six scores, correct modifiers and no 2024 encounter controls',()=>{
  for(const m of monsters14){
    const html=article(key(m.id))
    assert.match(html,/art14-mm/,m.id)
    assert.ok(html.includes('href="'+m.url+'"'),m.id)
    assert.doesNotMatch(html,/data-action="(?:enemy|encounter|toActions)"|next\.dnd\.su|undefined|NaN/,m.id)
    const scores=html.match(/<dl class="mmScores14">([\s\S]*?)<\/dl>/)?.[1]||''
    assert.deepEqual([...scores.matchAll(/<dd>(\d+) \(([+−-]?\d+)\)<\/dd>/g)].map(([,n,mod])=>[+n,Number(mod.replace('−','-'))]),
      m.scores.map(n=>[n,Math.floor((n-10)/2)]),m.id)
    assert.equal(html.includes('<span>Атаки</span>'),m.attacks.length>0,m.id)
  }
})
