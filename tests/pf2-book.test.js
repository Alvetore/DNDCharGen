import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ALL,SAVED,book,guideFor,findEntries} from '../book.js'
import {pfGuide} from '../pf2-book.js'
import {createPF,calculatePF,editPF,readPF} from '../pf2.js'
import {peoples,classes,backgrounds,armor,kit,skills} from '../pf2-data.js'
import {referenceHome,referenceRows,article,previewArticle,referenceFilters,systemSwitch,emptySystem,esc} from '../views.js'
import {editor,sheet} from '../pf2-views.js'
import {offsets} from '../pf2-atlas.js'

const search=(type,q,f={},saved)=>findEntries(type,q,f,saved,pfGuide)

test('all common creature abilities have offline notes with stable sources and rule links',()=>{
  const rows=readFileSync(new URL('../tools/pf2_creature_abilities.tsv',import.meta.url),'utf8').trim().split(/\r?\n/)
  const common=search(22,'',{group:'Общая'})
  assert.equal(common.length,55)
  assert.deepEqual(pfGuide.byType[22].slice(0,55),common)
  assert.deepEqual(new Set(rows.map(row=>'pf/'+row.split('\t')[0])),new Set(common.map(e=>e.key)))
  for(const row of rows){
    const [id,en,brief,details,refs]=row.split('\t')
    const card=pfGuide.book.get('pf/'+id)
    assert.equal(card.en,en)
    assert.equal(card.pack,'bestiary-ability-glossary-srd')
    assert.equal(card.brief,brief)
    assert.ok(card.full.startsWith(details.replaceAll('|','\n')+'\nИсточник\n'),en)
    assert.ok(card.full.includes(card.license))
    assert.doesNotMatch(JSON.stringify(card.fields),/(?:^|\D)0 фт\./)
    for(const ref of refs.split(' '))assert.ok(card.related.includes('pf/'+ref),en+' → '+ref)
  }
  const get=en=>common.find(e=>e.en===en)
  assert.match(get('Frightful Presence').full,/испуг 1.*испуг 2.*испуг 4/s)
  assert.match(get('Improved Grab').full,/продление.*одно действие/i)
  assert.match(get('Regeneration').full,/до конца следующего хода/)
  assert.ok(get('Knockdown').related.includes('pf/trip'))
  assert.equal(get('Change Formation').fields['Модификаторы при выполнении условий'],undefined)
  assert.equal(search(22,'',{group:'Общая',actionCost:'Реакция'}).length,8)
  assert.equal(search(22,'',{family:'Адамантиновый дракон',actionCost:'◆◆'}).length,4)
  const family=search(22,'',{group:'Семейство'})
  assert.equal(new Set(family.map(e=>e.family)).size,93)
  assert.equal(family.length,487)
  for(const e of family)assert.ok(e.name.startsWith('('+e.family+') ')||e.name.startsWith(e.family+' · '),e.name)
  assert.deepEqual(search(22,'Stench',{family:'Гаст'}).map(e=>e.en),['(Ghast) Stench'])
})

test('creature sense ranges and actions link to the exact common rule within the stat block',()=>{
  for(const type of [19,20]){
    const linked=pfGuide.byType[type].filter(e=>e.senseLinks||e.actionLinks)
    assert.equal(linked.length,type===19?5693:118)
    for(const e of linked){
      const actions=e.full.split('\n').slice(1).map(s=>s.slice(2))
      const senses=e.fields.Чувства?.split(' · ')
      for(const [links,labels] of [[e.senseLinks,senses],[e.actionLinks,actions]]){
        for(const [i,k] of Object.entries(links||{})){
          const rule=pfGuide.book.get(k)
          assert.equal(rule.type,22)
          assert.equal(rule.group,'Общая')
          assert.ok(e.related.includes(k)&&e.creatureAbilities.includes(rule.name))
          assert.ok(labels[i].startsWith(rule.name),e.en+' → '+rule.name)
        }
      }
    }
  }
  const wolf=search(19,'Wolf',{level:'1',creatureAbilities:'Нокдаун',sourceBook:'Pathfinder Monster Core'}).find(e=>e.en==='Wolf')
  assert.ok(search(19,'Knockdown').includes(wolf))
  const html=article(wolf.key)
  assert.match(html,/data-action="toActions"/)
  assert.match(html,/Нюх 30 фт\. \(неточное\)/)
  assert.match(html,/data-value="pf\/db\/BCLvAx4Pz4MLa2pu"[^>]+>Нокдаун/)
  assert.equal(html.split('data-value="pf/db/BCLvAx4Pz4MLa2pu"').length,2)
  const swarm=pfGuide.book.get('pf/db/BrGvmcM6jl3xUs4d')
  assert.match(swarm.fields.Чувства,/40 фт\. \(точное\).*80 фт\. \(неточное\)/)
  assert.equal(swarm.senseLinks[0],swarm.senseLinks[1])
  assert.match(article(swarm.key),/aria-label="Открыть описание — Виброчувствительность 80 фт\. \(неточное\)"/)
  assert.match(search(20,'Prisoner',{creatureAbilities:'Внезапная атака'})[0].full,/1к6 точного урона/)
  // Neither a family-specific variant nor a conflicting compendium ID is a match.
  assert.ok(!pfGuide.book.get('pf/db/VC7rtYR4hLxwg7WZ').creatureAbilities.includes('Вонь'))
  assert.ok(!pfGuide.book.get('pf/db/AcUb8s5fiktYw8Fx').creatureAbilities.includes('Внезапная атака'))
})

test('common rules keep the individual DCs, damage modifiers and limits of each creature',()=>{
  const monster=id=>pfGuide.book.get('pf/db/'+id)
  assert.match(monster('gvCCATlH9mPGWbsp').full,/Регенерация 20 .*кислота или огонь/)
  assert.match(monster('gvCCATlH9mPGWbsp').full,/Раздирать · ◆ · Удар — Коготь/)
  assert.match(monster('tpNP1UooPPHMyZye').full,/Проглотить целиком · ◆ · Размер ≤ Средний · 3к6\+8 · дробящий · Разрыв 26/)
  assert.match(monster('TZcDdN5o7s4alZNE').full,/Рефлекс СЛ 19 · 2к6 · кислота · Вырваться СЛ 19 · Разрыв 7 · Есть особые условия/)
  assert.match(search(19,'Ygracix')[0].full,/Изменение формы .*1к10-1.*20 фт\. · 10 фт\./)
})

test('player and GM scopes partition the library and class tables lead to real choices',()=>{
  const {book,byType,player,gm}=pfGuide
  assert.deepEqual([...player,...gm].sort((a,b)=>a-b),byType.map((_,i)=>i))
  const heroes=search(ALL,'',{scope:'Игрокам'}),gmCards=search(ALL,'',{scope:'Ведущему'})
  assert.equal(heroes.length+gmCards.length,book.size)
  assert.ok(heroes.every(e=>player.includes(e.type)))
  assert.ok(gmCards.every(e=>gm.includes(e.type)))
  assert.equal(search(ALL,'Adamantine Dragon',{scope:'Игрокам'}).filter(e=>e.type===19).length,0)
  assert.ok(search(19,'Adamantine Dragon',{sourceBook:'Pathfinder Monster Core'}).length)
  for(const e of byType[7]){
    assert.deepEqual(Array.from(e.full.matchAll(/^(\d+)\t/gm),m=>Number(m[1])),Array.from({length:20},(_,i)=>i+1))
    for(const t of [8,9])assert.ok(search(t,'',{job:e.name}).length,e.name+' '+t)
  }
  assert.ok(search(8,'Sudden Charge',{job:'Варвар'}).some(e=>e.key==='pf/sudden'))
  const dedication=search(12,'Acrobat Dedication',{group:'Посвящение'})[0]
  assert.ok(search(12,'',{archetype:dedication.archetype}).length>1)
  assert.ok(byType[13].every(e=>e.related.includes('pf/ritual-guide')))
  assert.ok(byType[14].every(e=>e.related.includes('pf/familiar-guide')))
  assert.ok(book.get('pf/treat').related.includes('pf/wounds-table'))
})
test('personal reading list survives JSON and print, with limits and isolated hero data',()=>{
  const h=createPF()
  h.refs=['pf/wounds-table',pfGuide.byType[12][0].key,'pf/skill/Медицина']
  const copy=readPF(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(copy.refs,h.refs)
  assert.deepEqual(createPF().refs,[])
  for(const paper of [false,true])assert.match(sheet(copy,calculatePF(copy),paper),/Лечение ран по рангам/)
  assert.deepEqual(readPF({...h,refs:[null,1,'spells/fireball','pf/<img>','pf/turn','pf/turn']}).refs,['pf/turn'])
  assert.equal(readPF({...h,refs:[...pfGuide.book.keys()]}).refs.length,100)
  for(const k of pfGuide.book.keys())assert.ok(k.length<140&&/^pf\/[\p{L}\d /_-]+$/u.test(k),k)
  for(const [a,b] of Object.values(offsets))assert.ok(Number.isInteger(a)&&Number.isInteger(b)&&a>=0&&a<b&&b<=18741073)
})

test('each PF2e section has a local cover, entries, full text and working links within the same system',()=>{
  const home=referenceHome([],new Set(),pfGuide)
  assert.equal(pfGuide.sectionCounts.reduce((a,b)=>a+b),pfGuide.book.size)
  assert.equal((home.match(/class="cover pfCover"/g)||[]).length,25)
  for(const [type,label] of pfGuide.sections.entries()){
    assert.ok(home.includes(label))
    assert.ok(search(type,'').length,label)
    // Foundry IDs may contain the letters NaN. Only a standalone numeric placeholder is an error.
    assert.doesNotMatch(referenceRows(search(type,''),new Set()),/\bNaN\b|undefined|<script/)
  }
  for(const [k,e] of pfGuide.book){
    assert.equal(guideFor(k),pfGuide)
    assert.ok(!book.has(k))
    assert.ok(e.brief&&e.full&&e.brief!==e.full,k)
    assert.ok(e.related.length,k)
    if(e.original.includes('/Search.aspx?')){
      assert.equal(new URL(e.original).searchParams.get('q'),e.en)
      assert.equal(new URL(e.original).origin,'https://2e.aonprd.com')
    }else assert.match(e.original,/^https:\/\/2e\.aonprd\.com\/\w+\.aspx\?ID=\d+$/,k)
    for(const id of e.related)assert.ok(pfGuide.book.has(id)&&id!==k,k+' → '+id)
    const html=article(k,false,true)
    assert.match(html,/class="expanded" open/)
    assert.match(html,/https:\/\/pf2\.ru\/(?:rules\/player-core|ancestries|heritages)\//)
    assert.doesNotMatch(html+previewArticle(k),/next\.dnd|DnD\.su|undefined|\bNaN\b|<script|onclick=|\[object Object\]|@UUID|@item\.|None фт/,k)
    assert.ok(html.includes(esc(e.name))&&html.includes('Убрать из закладок'),k)
  }
})
test('PF2e search handles two languages, homonyms, body text and independent saved items',()=>{
  assert.equal(search(ALL,'fireball')[0].key,'pf/fireball')
  assert.equal(search(ALL,'   ОГНЕННЫЙ шар')[0].key,'pf/fireball')
  assert.equal(search(ALL,'ошеломление')[0].key,'pf/stunned')
  assert.equal(search(ALL,'Treat Wounds')[0].key,'pf/treat')
  assert.ok(search(ALL,'порог поломки').some(e=>e.key==='pf/gear/shield'))
  assert.deepEqual(search(ALL,'воин').filter(e=>e.name==='Воин').map(e=>e.type).sort(),[6,7,9])
  const saved=new Set(['pf/fireball','spells/10514-fireball'])
  assert.deepEqual(search(SAVED,'',{},saved).map(e=>e.key),['pf/fireball'])
  assert.deepEqual(findEntries(SAVED,'',{},saved).map(e=>e.key),['spells/10514-fireball'])
  assert.match(referenceHome(['pf/fireball'],new Set(['pf/turn']),pfGuide),/Ход и реакция.*Огненный шар/s)
  assert.match(article('pf/class/fighter',false,false,2),/aria-current="true"><td>2/)
})
test('every PF2e filter has matching articles and filters work together',()=>{
  for(const [id,groups] of Object.entries(pfGuide.filters)){
    const type=Number(id)
    for(const [field,title,options] of groups){
      const ids=new Set()
      assert.ok(referenceFilters(type,pfGuide).includes(title))
      for(const value of options){
        const hits=search(type,'',{[field]:String(Array.isArray(value)?value[0]:value)})
        assert.ok(hits.length,title+' '+value)
        hits.forEach(e=>ids.add(e.key))
      }
      assert.equal(ids.size,pfGuide.sectionCounts[type],field)
    }
  }
  assert.equal(search(11,'heal',{rank:'1',tradition:'Божественная'})[0].name,'Исцеление')
  assert.equal(search(11,'heal',{rank:'0',tradition:'Божественная'}).length,0)
})
test('all supported PF2e choices have guide entries and the sheet links to their articles',()=>{
  for(const [path,map] of Object.entries({folk:peoples,origin:backgrounds,class:classes,gear:{...kit,...armor},skill:skills})){
    for(const id of Object.keys(map))assert.ok(pfGuide.book.has('pf/'+path+'/'+id),id)
  }
  for(const [id,r] of Object.entries(peoples)){
    for(const k of [...Object.keys(r.heritages),...Object.keys(r.feats)])assert.ok(pfGuide.book.has('pf/'+k))
    for(const job of Object.keys(classes)){
      const h=createPF()
      editPF(h,'profession',job)
      editPF(h,'ancestry',id)
      editPF(h,'level',2)
      const d=calculatePF(h)
      const html=Array.from({length:9},(_,step)=>editor(h,d,{step})).join('')
      for(const [,key] of html.matchAll(/data-action="read"[^>]*data-value="([^"]+)"/g))assert.ok(pfGuide.book.has(key),key)
      for(const k of [h.ancestryFeat,h.heritage,h.classFeat,h.secondFeat,'class/'+job])assert.ok(html.includes('data-value="pf/'+k+'"'),k)
    }
  }
  assert.match(systemSwitch(true),/data-action="switchSystem"/)
  assert.match(systemSwitch(false,true),/data-action="refSystem"/)
  assert.match(emptySystem(true,pfGuide),/createPF.*import.*reference.*refType/s)
})
