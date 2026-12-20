import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {ALL,SAVED,book,guideFor,findEntries} from '../book.js'
import {pfGuide} from '../pf2-book.js'
import {createPF,calculatePF,editPF,readPF,recordCampaignFeat,campaignIssue} from '../pf2.js'
import {campaignFeats} from '../pf2-tables.js'
import {campaignEditor,campaignPreview} from '../pf2-views.js'
import {peoples,classes,backgrounds,armor,kit,skills} from '../pf2-data.js'
import {referenceHome,referenceRows,article,previewArticle,referenceFilters,systemSwitch,emptySystem,esc} from '../views.js'
import {editor,sheet} from '../pf2-views.js'
import {offsets} from '../pf2-atlas.js'

const search=(type,q,f={},saved)=>findEntries(type,q,f,saved,pfGuide)

test('campaign awards keep the original progression separate from level and story requirements',()=>{
  const h=createPF()
  const cards=pfGuide.byType[8].filter(e=>['Особая','Мифическая'].includes(e.group))
  assert.equal(cards.length,121)
  assert.equal(Object.values(campaignFeats).filter(rule=>!rule.progression).length,121)
  assert.equal(Object.values(campaignFeats).filter(rule=>rule.progression==='Мифическая судьба · Божок').length,14)
  for(const [progression,n] of Object.entries({'Повсеместная магия':4,'Девиантные способности':30,'Реинкарнация':25,'Последствия':13,'Мифическое развитие':49})){
    const entries=search(8,'',{progression})
    assert.equal(entries.length,n)
    if(n===13)assert.ok(entries.every(e=>e.fields.Требования))
  }
  const menu=campaignEditor(h)
  for(const e of cards){
    const k=e.key.slice(3)
    assert.equal(campaignFeats[k].level,e.level)
    assert.ok(menu.includes('value="'+k+'"'))
    assert.ok(campaignPreview(h,k).includes(esc(e.fields.Получение)))
    assert.ok(article(e.key).includes(esc(e.fields.Получение)))
    if(campaignFeats[k].deviant)assert.ok(e.fields['Пробуждение I']&&e.fields['Пробуждение II'])
    if(e.level>1)assert.equal(recordCampaignFeat(h,k),false)
  }
  assert.equal(cards.filter(e=>e.fields['Пробуждение II']).length,28)
  assert.match(campaignPreview(h,'db/VF5XFpzBlqUFd8Mw'),/Алетсии/)
  const base='db/I2DGiMcof703Cnjc',next='db/B5f7eCAC3ZEmlR9h'
  editPF(h,'level',5)
  assert.ok(!recordCampaignFeat(h,next))
  assert.ok(recordCampaignFeat(h,base)&&recordCampaignFeat(h,next))
  assert.ok(recordCampaignFeat(h,base,true))
  assert.match(campaignIssue(h,next),/требуемую/)
  editPF(h,'level',1)
  assert.deepEqual(readPF(h).campaignFeats,[next])
  assert.match(sheet(h,calculatePF(h)),/Нужен уровень 4/)
})

test('each awakening keeps its target and benefit in JSON, interactive and printed sheets',()=>{
  const h=createPF()
  editPF(h,'level',12)
  const first='db/TtAvM02UvfNaXeXd',other='db/YePPw9Oc4JlDAmYD',aw='db/mXp6G4YWCXGvp7Qd'
  const a=aw+':'+first+':2',b=aw+':'+other+':1'
  const d=calculatePF(h)
  assert.ok(!recordCampaignFeat(h,a))
  assert.ok(recordCampaignFeat(h,first)&&recordCampaignFeat(h,other))
  assert.ok(recordCampaignFeat(h,a)&&recordCampaignFeat(h,b))
  assert.ok(!recordCampaignFeat(h,a)&&!recordCampaignFeat(h,aw+':'+first+':1'))
  assert.deepEqual(calculatePF(h),d)
  assert.deepEqual(h.refs,[])
  const saved=JSON.parse(JSON.stringify(h))
  saved.campaignFeats.push(null,{},first,'__proto__',aw,aw+':'+first+':1',first+':1',aw+':'+other+':3','pf/heal')
  const restored=readPF(saved)
  assert.deepEqual(restored.campaignFeats,h.campaignFeats)
  for(const paper of [true,false]){
    const html=sheet(restored,d,paper)
    assert.match(html,/Луч из глаз/)
    assert.match(html,/тошнота 1/)
    assert.doesNotMatch(html,/pfRemoveAward/)
  }
  assert.ok(recordCampaignFeat(h,first,true))
  assert.match(campaignIssue(h,a),/требуемую/)
  assert.ok(recordCampaignFeat(h,a,true))
  assert.deepEqual(h.campaignFeats,[other,b])
})

test('creature, NPC and hazard action names preserve numbers, search terms and individual parameters',()=>{
  const rows=readFileSync(new URL('../tools/pf2_action_names.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).map(row=>row.split('\t'))
  assert.equal(rows.length,7200)
  assert.equal(new Map(rows).size,rows.length)
  const labels=new Set()
  for(const type of [19,20,21]){
    for(const card of pfGuide.byType[type]){
      if(type!==21)assert.doesNotMatch(JSON.stringify(card.fields),/[a-z]/i,card.en)
      for(const line of card.full.split('\n')){
        if(!line.startsWith('• '))continue
        const label=line.slice(2).split(' · ')[0]
        // A7 is a map coordinate, b9000 a name in the Rt5rrmn profile.
        if(label!=='b9000')assert.doesNotMatch(label.replace('[Legacy]','').replace('A7',''),/[a-z]/i,card.en+' '+label)
        assert.doesNotMatch(line,/flat СЛ/)
        labels.add(label)
      }
    }
  }
  const numbers=s=>(s.replace(/(\d)[, ](?=\d{3}\b)/g,'$1').match(/\d+/g)||[]).sort()
  for(const [en,ru] of rows){
    assert.ok(labels.has(ru),en)
    assert.deepEqual(numbers(ru),numbers(en.replace('Five-Foot','5-Foot')),en)
  }
  const [cat]=search(19,'Dander Scent')
  assert.equal(cat.key,'pf/db/EItI5u34FIIuZM9W')
  assert.ok(search(19,'Беззвучный вопль').includes(cat))
  assert.match(cat.full,/Беззвучный вопль · ◆◆ · Воля СЛ 30 · 8к10 · ментальный · 24 ч\./)
  assert.ok(cat.alias.includes('Silent Yowl')&&cat.alias.includes('Darkvision'))
  assert.match(cat.fields.Признаки,/Зло/)
  assert.ok(search(19,'evil').includes(cat))
  assert.ok(search(19,'Earthbane').some(e=>e.full.includes('Регенерация 15 (отключение — «Проклятие земли»)')))
})

test('all 44 runesmith runes are indexed by class with their original page and rule links',()=>{
  const cards=search(9,'',{group:'Руны рунотворца',job:'Рунотворец'})
  assert.equal(cards.length,44)
  assert.deepEqual([1,5,9,13,17].map(n=>cards.filter(c=>c.level===n).length),[16,8,12,4,4])
  assert.equal(cards.filter(c=>c.fields.Признаки.includes('Диакритика')).length,12)
  for(let id=1;id<=44;id++){
    const rune=pfGuide.book.get('pf/runesmith/'+id)
    assert.ok(cards.includes(rune))
    assert.equal(rune.original,'https://2e.aonprd.com/RunesmithRunes.aspx?ID='+id)
    assert.ok(rune.fields.Носитель&&rune.fields.Активация&&rune.brief)
    for(const k of ['pf/db/nTI9tKJ2yriFFL3h','pf/db/tWglojKfzQjwm4af']){
      assert.ok(rune.related.includes(k)&&pfGuide.book.get(k).related.includes(rune.key))
    }
    assert.ok(article(rune.key).includes(esc(rune.fields.Активация)))
  }
})

test('Kingmaker events and meals cover four outcomes per stage, including resolutions and exceptions',()=>{
  const events=search(23,'',{group:'События'}),meals=search(23,'',{group:'Трапезы'})
  assert.equal(events.length,56)
  assert.equal(events.filter(e=>e.fields.Завершение).length,21)
  assert.equal(meals.length,28)
  assert.equal(meals.filter(e=>e.fields.Длительность).length,27)
  assert.ok(!pfGuide.book.get('pf/km/recipes/basic-meal').fields.Длительность)
  for(const e of [...events,...meals]){
    const multi=e.en==='Cult Activity'
    assert.match(e.brief,/^Успех/,e.en)
    const html=article(e.key)
    for(const suffix of multi?[' · стадия 1',' · стадия 2']:['']){
      for(const field of ['Критический успех','Провал','Критический провал']){
        const note=e.fields[field+suffix]
        assert.ok(note&&html.includes(esc(note)),e.en+' '+field+suffix)
      }
    }
  }
  const cult=pfGuide.book.get('pf/km/events/cult-activity').fields
  assert.match(cult.Завершение,/Фольклора/)
  assert.match(cult['Провал · стадия 2'],/СЛ 6/)
  const trial=pfGuide.book.get('pf/km/events/the-trial')
  assert.equal(trial.name,'Суд')
  assert.ok(search(23,'Испытание').includes(trial))
  assert.match(trial.brief,/помиловать/)
  assert.match(pfGuide.book.get('pf/km/recipes/hearty-purple-soup').brief,/дважды/)
})

test('Kingmaker notes match the source entries and lead to the relevant activities and tactics',()=>{
  const rows=readFileSync(new URL('../tools/pf2_kingmaker.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).map(row=>row.split('\t'))
  const cards=pfGuide.byType[23].filter(e=>e.indexCard)
  assert.equal(rows.length,383)
  assert.deepEqual(new Set(rows.map(([id])=>'pf/'+id)),new Set(cards.map(e=>e.key)))
  for(const [id,en,note,refs] of rows){
    const card=pfGuide.book.get('pf/'+id)
    assert.equal(card.en,en)
    assert.equal(card.brief,note,en)
    assert.match(note,/[а-яё]/i)
    assert.doesNotMatch(note+JSON.stringify(card.fields),/[a-z<>@]/i,en)
    if(refs!=='-')for(const ref of refs.split(' ')){
      assert.equal(pfGuide.book.get('pf/'+ref)?.type,23)
      assert.ok(card.related.includes('pf/'+ref),en+' → '+ref)
    }
    if(card.group==='Трапезы')assert.match(note,/^Успех · /)
    if(card.group==='Тактические действия'){
      const tactic=card.related.map(key=>pfGuide.book.get(key)).find(e=>e.group==='Тактики')
      assert.equal(card.fields['Требуется тактика'],tactic.name)
    }
  }
  const cult=cards.find(e=>e.en==='Cult Activity')
  assert.match(cult.brief,/Успех на первой стадии/)
  assert.match(cult.fields['Успех на второй стадии'],/1к4/)
  const academy=pfGuide.book.get('pf/km/structures/academy')
  assert.match(academy.brief,/\+2 .*«Творческое решение»/)
  assert.match(article(academy.key),/data-value="pf\/db\/Sc4nKtdFqZqeh86f"/)
})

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

test('all family abilities have distinct offline summaries, checks and valid links',()=>{
  const rows=readFileSync(new URL('../tools/pf2_family_abilities.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).map(row=>row.split('\t'))
  const family=search(22,'',{group:'Семейство'})
  assert.equal(rows.length,487)
  assert.deepEqual(new Set(rows.map(([id])=>'pf/'+id)),new Set(family.map(e=>e.key)))
  assert.equal(new Set(family.map(e=>e.brief)).size,487)
  assert.equal(family.filter(e=>e.license==='ORC').length,304)
  assert.equal(family.filter(e=>e.license==='OGL').length,183)
  for(const [id,en,brief,details,refs] of rows){
    const e=pfGuide.book.get('pf/'+id)
    assert.equal(e.en,en)
    assert.equal(e.pack,'bestiary-family-ability-glossary')
    assert.equal(e.brief,brief)
    assert.match(e.brief,/[а-яё]/i)
    assert.doesNotMatch(brief+details,/[<>@]|\[\[/)
    assert.doesNotMatch(JSON.stringify(e.fields),/[a-z]|СЛ 0|(?:^|\D)0(?:к| фт\.)/i,en)
    assert.equal(e.full,[details.replaceAll('|','\n'),'Источник',e.publication+' · '+e.license].filter(Boolean).join('\n'))
    for(const ref of refs.split(' '))assert.ok(ref&&ref!==id&&e.related.includes('pf/'+ref)&&pfGuide.book.has('pf/'+ref),en+' → '+ref)
    const html=article(e.key)
    assert.doesNotMatch(html,/<dt>Применение<\/dt>/)
    assert.ok(html.indexOf('class="brief"')<html.indexOf('id="pfLocal"'),en)
  }
  const get=en=>family.find(e=>e.en===en)
  assert.match(get('(Ghost) Rejuvenation').brief,/2к4 дня/)
  assert.match(get('(Graveknight) Rejuvenation').brief,/1к10 дней/)
  assert.match(get('(Vampire, Strigoi) Drink Essence').brief,/Истощение 1 и Одурманенность 1/)
  assert.match(get('(Vampire, Strigoi Progenitor) Drink Essence').brief,/Истощение 2 и Одурманенность 2/)
  assert.equal(get('(Floodslain) Vomit Flotsam').fields.Проверки,'Рефлекс')
  assert.equal(get('(Floodslain) Drowning Touch').fields.Проверки,'Стойкость')
  assert.equal(get('(Nymph Queen) Focus Beauty').fields.Проверки,'Воля')
  assert.equal(get('(Golem) Golem Antimagic').fields.Параметры,undefined)
})

test('creature sense ranges and actions link to the exact common or family rule within the stat block',()=>{
  for(const type of [19,20]){
    const linked=pfGuide.byType[type].filter(e=>e.senseLinks||e.actionLinks)
    const common=new Set(),families=new Set(),rules=new Set()
    let familyLinks=0
    for(const e of linked){
      const actions=e.full.split('\n').slice(1).map(s=>s.slice(2))
      const senses=e.fields.Чувства?.split(' · ')
      for(const [links,labels] of [[e.senseLinks,senses],[e.actionLinks,actions]]){
        for(const [i,k] of Object.entries(links||{})){
          const rule=pfGuide.book.get(k)
          assert.equal(rule.type,22)
          assert.ok(e.related.includes(k)&&e.creatureAbilities.includes(rule.name))
          if(rule.group==='Семейство'){
            assert.equal(links,e.actionLinks)
            families.add(e)
            rules.add(k)
            familyLinks++
            const name=rule.name.replace(/^(\(.+?\) |.+? · )/,'')
            assert.ok(labels[i].startsWith(name+' ')||labels[i]===name,e.en+' → '+rule.name)
          }else{
            assert.equal(rule.group,'Общая')
            common.add(e)
            assert.ok(labels[i].startsWith(rule.name),e.en+' → '+rule.name)
          }
        }
      }
    }
    assert.equal(common.size,type===19?5693:118)
    assert.equal(families.size,type===19?417:0)
    assert.equal(familyLinks,type===19?1162:0)
    assert.equal(rules.size,type===19?148:0)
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
  // Neither a family-specific variant nor a conflicting compendium ID is a common rule.
  assert.ok(!pfGuide.book.get('pf/db/VC7rtYR4hLxwg7WZ').creatureAbilities.includes('Вонь'))
  assert.ok(!pfGuide.book.get('pf/db/AcUb8s5fiktYw8Fx').creatureAbilities.includes('Внезапная атака'))
})

test('opening a family action keeps the selected creature statistics separate from the template',()=>{
  const ghast=pfGuide.book.get('pf/db/VC7rtYR4hLxwg7WZ')
  const stench=ghast.actionLinks[2]
  assert.ok(search(19,'Ghast',{creatureAbilities:'(Гаст) Вонь'}).includes(ghast))
  assert.equal(pfGuide.book.get(stench).en,'(Ghast) Stench')
  assert.match(article(ghast.key),/aria-label="Открыть описание — \(Гаст\) Вонь">Вонь/)
  assert.match(article(stench,{key:ghast.key,occurrence:0}),/Гаст · Стойкость СЛ 16 · 10 фт\./)
  assert.doesNotMatch(article(stench),/Стойкость СЛ 16/)
  const paralysis=pfGuide.book.get(ghast.actionLinks[6])
  assert.equal(paralysis.en,'(Ghast) Paralysis')
  assert.doesNotMatch(paralysis.brief,/эльфа/)
  const ghoul=pfGuide.book.get('pf/db/FW4KAUHb7r8WkxUc')
  assert.ok(paralysis.related.includes(ghoul.key))
  assert.match(ghoul.brief,/кроме эльфа/)
  assert.match(pfGuide.book.get('pf/db/9Uc7T3x3cxNo7lvY').full,/Заводка · Пассивное · 24 ч\. · Воровство СЛ 14/)
  assert.match(pfGuide.book.get('pf/db/ciLdEf6sld8h2a2j').full,/Анатомия протея 5 · Пассивное/)
  assert.match(pfGuide.book.get('pf/db/cINSKPBcnWgzeTFx').full,/Урон — пустота · Лечение — жизненность · Замедление — эмоция/)
})

test('common rules keep the individual DCs, damage modifiers and limits of each creature',()=>{
  const monster=id=>pfGuide.book.get('pf/db/'+id)
  assert.match(monster('gvCCATlH9mPGWbsp').full,/Регенерация 20 .*кислота или огонь/)
  assert.match(monster('gvCCATlH9mPGWbsp').full,/Раздирать · ◆ · Удар — Коготь/)
  assert.match(monster('tpNP1UooPPHMyZye').full,/Проглотить целиком · ◆ · Размер ≤ Средний · 3к6\+8 · дробящий · Разрыв 26/)
  assert.match(monster('TZcDdN5o7s4alZNE').full,/Рефлекс СЛ 19 · 2к6 · кислота · Вырваться СЛ 19 · Разрыв 7 · Есть особые условия/)
  assert.match(search(19,'Ygracix')[0].full,/Изменение формы .*1к10-1.*20 фт\. · 10 фт\./)
})

test('all creature casting entries open at the listed rank or have a matching local variant',()=>{
  const targets=new Set()
  const rows=readFileSync(new URL('../tools/pf2_casting_variants.tsv',import.meta.url),'utf8').trim().split(/\r?\n/)
  const names=new Map(rows.map(line=>line.split('\t').slice(1,3)))
  assert.equal(names.size,27)
  const seen=new Set(),actors=new Set()
  let variants=0,special=0,reserve=0,groups=0
  for(const [type,total,links] of [[19,2757,30233],[20,74,1027]]){
    const casters=pfGuide.byType[type].filter(e=>e.casting)
    assert.equal(casters.length,total)
    assert.equal(search(type,'',{castingType:'Без списка магии'}).length,pfGuide.byType[type].length-total)
    assert.ok(search(type,'',{castingRank:'none'}).every(e=>!e.casting))
    assert.equal(search(type,'',{castingRank:'none',castingType:'Врождённые'}).length,0)
    let linked=0
    for(const e of casters){
      const expected=[],local=[]
      for(const block of e.casting){
        groups++
        assert.ok(block.rows.length&&e.castingType.includes(block.kind))
        for(const row of block.rows){
          assert.ok(Number.isInteger(row.rank)&&row.rank>=1&&row.rank<=10&&row.spells.length,e.en)
          assert.ok(e.castingRank.includes(String(row.rank)))
          if(row.reserve)reserve+=row.spells.length
          for(const s of row.spells){
            if(!s.key){
              assert.equal(s.name,names.get(s.alias),e.en+' → '+s.alias)
              assert.match(s.note,/отдельный вариант|особый ранг/)
              assert.ok(s.variant.split('\n').length>=2)
              for(const line of s.variant.split('\n'))assert.match(line,/[а-яё]/i)
              if(s.note.includes('особый ранг'))special++
              seen.add(s.alias)
              actors.add(e.key)
              local.push([s.name,row.rank,s.variant.split('\n')[0]])
              variants++
              continue
            }
            assert.equal(s.variant,undefined)
            const target=pfGuide.book.get(s.key)
            assert.equal(target.type,block.kind==='Ритуалы'?13:11)
            assert.ok(row.rank>=target.rank&&e.related.includes(s.key),e.en+' → '+target.en)
            targets.add(s.key)
            expected.push([s.key,row.rank])
          }
        }
      }
      const html=article(e.key)
      assert.match(html,/data-action="toCasting"/)
      const list=html.match(/<section class="pfCreatureCasting".*?<\/section>/s)[0]
      assert.doesNotMatch(list,/@UUID|Compendium\.pf2e|\[\[|undefined|NaN/)
      const variantsInList=[...list.matchAll(/<details class="pfCastVariant">.*?<\/details>/gs)]
      assert.equal(variantsInList.length,local.length)
      for(const [i,[name,rank,facts]] of local.entries()){
        const [markup]=variantsInList[i]
        assert.ok(markup.includes('<summary><span>'+esc(name)))
        assert.ok(markup.includes('<strong>'+rank+' ранг · '+esc(facts)+'</strong>'))
        assert.doesNotMatch(markup,/data-magic-rank|data-action=/)
      }
      const actual=Array.from(list.matchAll(/data-value="([^"]+)" data-magic-rank="(\d+)"/g),m=>[m[1],Number(m[2])])
      assert.deepEqual(actual,expected,e.en)
      linked+=actual.length
    }
    assert.equal(linked,links)
  }
  assert.deepEqual([groups,targets.size,variants,special,actors.size,reserve],[3921,897,404,15,350,20])
  assert.deepEqual(seen,new Set(names.keys()))
})

test('embedded variants use the profile restrictions, original rank and heightened dice',()=>{
  const variants=id=>pfGuide.book.get('pf/db/'+id).casting.flatMap(b=>b.rows.flatMap(r=>
    r.spells.filter(s=>s.variant).map(s=>({...s,rank:r.rank}))))
  const spell=(id,alias)=>variants(id).find(s=>s.alias===alias).variant
  assert.match(spell('K9ClMcqPZ4BdZ7iU','Produce Flame'),/Водный вариант · 2к4 дробящего/)
  assert.doesNotMatch(spell('K9ClMcqPZ4BdZ7iU','Produce Flame'),/огнём/)
  assert.match(spell('1vsQlCVwa9kVmgRi','Produce Flame'),/11к4 огнём.*10к4 продолжительного/)
  assert.match(spell('u3vdt2J02rw8RyRq','Dragon Breath'),/9к6 огнём/)
  assert.match(spell('7qyR096MhufccSiM','Dragon Breath'),/13к6 огнём/)
  assert.match(spell('kciXaXw31gHA3gZl','Litany against Wrath'),/4к6 духовного/)
  assert.match(spell('ROHOyxPW1njsDOG3','Detect Alignment'),/только о наличии/)
  assert.match(spell('Z6R8YjgX8Jvt9Ds4','Detect Alignment'),/Постоянно.*\nПоказывает место/)
  assert.match(spell('ht4d7kCdhjnsF2CQ','Veil'),/Только на себя.*Маскирует также голос/s)
  assert.doesNotMatch(spell('ht4d7kCdhjnsF2CQ','Veil'),/до 10 существ/)
  assert.match(spell('BWI2CbtRo2lUcraX','Monstrous Bloom'),/Сюжетный ритуал.*главы 5/s)
  assert.match(spell('53lk7ek73j65A09B','Wish'),/3 действия · Вариант заклинания/)
  const fiends=variants('sQZDwS08l6Agsryq').filter(s=>s.alias==='Summon Fiend')
  assert.deepEqual(fiends.map(s=>[s.rank,s.note]),[[4,'только адская гончая, особый ранг'],[2,'только вельстрак-авгур, особый ранг']])
  for(const name of ['Стена силы','Wall of Force']){
    const found=rank=>search(19,'Urevian '+name,{castingRank:rank}).some(e=>e.en==='Urevian')
    assert.ok(found('5'))
    assert.ok(!found('6'))
  }
})

test('creature spells open at the listed rank without borrowing the hero’s statistics',()=>{
  const unicorn=pfGuide.book.get('pf/db/lYoAwofYGbhWL75Q')
  assert.ok(search(19,'Unicorn Heal',{castingType:'Природная',castingRank:'3'}).includes(unicorn))
  assert.ok(!search(19,'Unicorn Heal',{castingRank:'5'}).includes(unicorn))
  assert.ok(search(19,'Единорог Свет',{castingRank:'cantrip'}).includes(unicorn))
  assert.doesNotMatch(unicorn.full,/• Heal/)
  assert.match(article(unicorn.key),/Открыть описание — Исцеление · 2 в день · 3 ранг/)
  const back={key:unicorn.key,occurrence:0,childRank:'3'}
  const html=article('pf/heal',back,false,17,undefined,false,undefined,3)
  assert.match(html,/Единорог · Природная · Врождённые · СЛ 21 · Атака \+13 · 3 ранг · 2 в день/)
  assert.match(html,/Базовый ранг 1/)
  assert.match(html,/3к8\+24/)
  assert.doesNotMatch(article('pf/heal'),/Единорог · Природная/)
  const mage=pfGuide.book.get('pf/db/x7Mnb3F4r6JvXD9C')
  assert.ok(search(20,'Mage for Hire Shield',{castingType:'Подготовленные',castingRank:'cantrip'}).includes(mage))
  assert.match(article(mage.key),/data-value="pf\/shield" data-magic-rank="2"/)
})

test('prepared spell slots respect each version of a caster and both ranks of the adult dragon’s Fireball',()=>{
  const prepared=id=>pfGuide.book.get('pf/db/'+id).casting.filter(b=>b.kind==='Подготовленные').flatMap(b=>b.rows)
  const names=row=>row.spells.map(s=>pfGuide.book.get(s.key)?.en)
  const adult=prepared('jHD1bsWWmcUa2e7H')
  assert.deepEqual(adult.filter(r=>names(r).includes('Fireball')).map(r=>r.rank).sort(),[3,5])
  const young=prepared('lnINJvSfYcw2YV0G').find(r=>r.cantrip)
  assert.equal(young.rank,4)
  assert.equal(young.spells.length,5)
  for(const [id,rank,count] of [
    ['CPDWLOHl0ODbMplt',2,3],['KR3t3QnVESdhkYr2',1,4],['8q3pSr4OLkcIDMIH',1,4],
    ['4DPuCgAisPyphiMN',1,8],['UG5iXBqsLxRifjSW',4,2]
  ]){
    const row=prepared(id).find(r=>!r.cantrip&&r.rank===rank)
    assert.equal(row.spells.reduce((n,s)=>n+(s.count||1),0),count,id)
  }
  assert.ok(!prepared('UG5iXBqsLxRifjSW').some(r=>r.rank===5))
  assert.ok(prepared('Idl8zxFPu9dyRA5h').some(r=>r.rank===5&&!r.cantrip&&r.spells.length===2))
})

test('prepared copies, repeated spells and filters stay with the correct list and rank',()=>{
  const lich=article('pf/db/smItqlbr0iuDJ8nL')
  assert.match(lich,/data-value="pf\/barrage" data-magic-rank="3"/)
  assert.match(lich,/Воющая метель ×2/)
  assert.match(lich,/Ослабление ×2/)
  assert.match(lich,/Заговоры<br>6 ранг/)
  const cultist=pfGuide.book.get('pf/db/2ooIWWoCK1NCJKwT')
  for(const rank of ['1','2']){
    const matches=castingType=>search(19,'Grioth Cultist Heal',{castingType,castingRank:rank}).includes(cultist)
    assert.ok(matches('Божественная')&&matches('Подготовленные'))
    assert.ok(!matches('Оккультная')&&!matches('Врождённые'))
  }
  assert.ok(!search(19,'',{castingType:'Оккультная',castingRank:'1'}).includes(cultist))
  const key='pf/db/jjJtjn6IC9SC7zl3'
  for(const [occurrence,dc] of [22,24,26].entries()){
    const html=article('pf/fireball',{key,occurrence,childRank:'3'})
    assert.ok(html.includes('СЛ '+dc+' · Атака +'+(dc-8)+' · 3 ранг'))
  }
  assert.match(article('pf/db/eAu4SOvMaNISD3RZ'),/Вне ячеек/)
})

test('innate limits, special sources, spontaneous slots, rituals and legacy names remain distinct',()=>{
  const dryad=article('pf/db/4MoqBCDQA6FR1sPw')
  assert.match(dryad,/Единство с растениями · по желанию, см. «Слияние с деревом»/)
  assert.match(dryad,/Очарование · 3 в день · 4 ранг/)
  assert.match(article('pf/db/kKFfigxrJ2vbJazp'),/Казнить · 4 в день · 10 ранг/)
  assert.match(article('pf/db/WQy7HBUcgDLsfVJd'),/Обнаружение магии · постоянно · 3 ранг/)
  const volluk=pfGuide.book.get('pf/db/ZAXuvUW6kl6v3SuW')
  assert.deepEqual(volluk.casting.map(b=>b.kind),['Спонтанные','Врождённые','Ритуалы'])
  assert.deepEqual(volluk.casting[0].rows.filter(r=>!r.cantrip).map(r=>r.slots),[3,4,4,4])
  const html=article(volluk.key)
  assert.match(html,/Оживление объекта.*Создание нежити/s)
  assert.match(html,/<summary><span>Пляшущие огоньки · отдельный вариант<\/span>/)
  assert.match(article('pf/db/8IYynuqZxDpXZwBE'),/Ячейки 3\/4/)
  assert.match(article('pf/db/Mk6Uo4Vt1HkG9EvL'),/Стена силы · особый ранг.*5 ранг · 3 действия · 30 фт.*Твёрдость 30, 60 ПЗ/s)
  const apprentice=pfGuide.book.get('pf/db/d50bL4eXBTXkcE8l')
  assert.ok(search(19,'Fleshwarp Apprentice Magic Missile',{castingRank:'1'}).includes(apprentice))
  assert.match(article(apprentice.key),/data-value="pf\/barrage" data-magic-rank="1"/)
  assert.doesNotMatch(article(apprentice.key),/data-action="toActions"/)
})

test('all 53 standard hazards have offline notes matched to the specific source profile',()=>{
  const rows=readFileSync(new URL('../tools/pf2_hazards.tsv',import.meta.url),'utf8').trim().split(/\r?\n/).map(s=>s.split('\t'))
  const notes=search(21,'',{hazardSet:'Основной набор'})
  assert.equal(notes.length,53)
  assert.equal(notes.filter(e=>e.license==='ORC').length,35)
  assert.equal(notes.filter(e=>e.license==='OGL').length,18)
  assert.equal(notes.filter(e=>e.fields.Цикл).length,16)
  assert.equal(notes.filter(e=>e.fields.Повтор).length,30)
  assert.deepEqual(new Set(rows.map(([id])=>'pf/'+id)),new Set(notes.map(e=>e.key)))
  for(const [id,en,trigger,disable,effect,cycle,reset,refs] of rows){
    const e=pfGuide.book.get('pf/'+id)
    assert.equal(e.pack,'hazards')
    assert.equal(e.en,en)
    assert.equal(e.brief,trigger)
    assert.equal(e.fields.Отключение,disable)
    assert.equal(e.fields.Эффект,effect)
    assert.equal(e.fields.Цикл,cycle||undefined)
    assert.equal(e.fields.Повтор,reset||undefined)
    assert.equal(!!cycle,e.group==='Комплексная')
    assert.ok(refs.split(' ').every(k=>e.related.includes('pf/'+k)),en)
    const html=article(e.key)
    assert.match(html,/class="pfHazard"/)
    assert.equal(html.split('<dt>Отключение</dt>').length,2)
    assert.equal(html.includes('<dt>Цикл</dt>'),!!cycle)
    assert.equal(html.includes('<dt>Повтор</dt>'),!!reset)
    assert.ok(html.indexOf('class="pfHazard"')<html.indexOf('id="pfLocal"'))
  }
})

test('all additional hazard notes match their exact pack, profile and local links',()=>{
  const rows=readFileSync(new URL('../tools/pf2_adventure_hazards.tsv',import.meta.url),'utf8').trim().split(/\r?\n/)
  const notes=search(21,'',{hazardSet:'Приключения и другие книги'})
  assert.equal(notes.length,1211)
  assert.equal(new Set(notes.map(e=>e.pack)).size,55)
  assert.equal(notes.filter(e=>e.license==='ORC').length,493)
  assert.equal(notes.filter(e=>e.license==='OGL').length,718)
  assert.equal(notes.filter(e=>e.fields.Цикл).length,605)
  assert.equal(notes.filter(e=>e.fields.Повтор).length,687)
  const pending=new Map(notes.map(e=>[e.key,e]))
  for(const row of rows){
    const [key,en,trigger,disable,effect,cycle,reset,links,pack]=row.split('\t')
    const e=pending.get('pf/'+key)
    assert.ok(e&&pending.delete(e.key),key)
    assert.equal(e.pack,pack)
    assert.equal(e.en,en)
    assert.equal(e.brief,trigger)
    assert.match(trigger,/[а-яё]/i)
    if(disable)assert.equal(e.fields.Отключение,disable)
    assert.match(effect,/[а-яё]/i)
    assert.equal(e.fields.Эффект,effect.replaceAll('|','\n'))
    assert.equal(e.fields.Цикл,cycle.replaceAll('|','\n')||undefined)
    assert.equal(e.fields.Повтор,reset||undefined)
    if(cycle)assert.equal(e.group,'Комплексная')
    if(links)for(const link of links.split(' '))assert.ok(e.related.includes('pf/'+link),key+' '+link)
    const html=article(e.key)
    assert.match(html,/class="pfHazard"/)
    assert.equal(html.includes('<dt>Цикл'),!!cycle)
    assert.equal(html.includes('<dt>Повтор</dt>'),!!reset)
    assert.doesNotMatch(html.match(/<dl class="pfHazard"[^>]*>[\s\S]*?<\/dl>/)[0],/undefined|NaN|@UUID|@Damage|\[\[|\|/)
  }
  assert.equal(pending.size,0)
})

test('hazards separate outcomes, variant values, summon links and nonstandard routines',()=>{
  const get=id=>pfGuide.book.get('pf/db/'+id)
  const blood=get('XLTPZ592Z9MXXBlA')
  assert.match(blood.fields.Эффект,/Провал — 1к8\+6 пустота/)
  assert.match(blood.fields.Цикл,/Провал — 1к10\+6 кровотечение/)
  assert.match(blood.fields.Повтор,/рассвете.*D9/)
  assert.ok(blood.related.includes('pf/blinded'))
  const html=article(blood.key)
  assert.equal(html.split('<strong>Крит. провал</strong>').length,3)
  assert.match(html,/pfHazardCost">1 действие/)
  assert.match(get('xwLdaMLETLv6XSlK').fields.Цикл,/Атлетика \+9\.\nСтойкость СЛ 17/)
  assert.match(get('YtkTx8318EKs43yn').fields.Цикл,/Атлетика \+12\.\nСтойкость СЛ 20/)
  assert.match(get('5OfLUJIjYUNhaxMH').fields.Цикл,/глубиной 5 фт/)
  assert.match(get('eqGnN1ie6jLepKyV').fields.Цикл,/глубиной 10 фт/)
  assert.notEqual(get('4O7wKZdeAemTEbvG-pfs-season-7-bestiary').brief,get('4O7wKZdeAemTEbvG-menace-under-otari-bestiary').brief)
  const comet=get('EcSc3C1qSmm4qfpC').fields
  assert.match(comet.Цикл,/Рефлекс СЛ 42/)
  assert.equal(comet.Повтор,undefined)
  assert.match(get('tKCrebehC0sHvvE2').fields.Цикл,/30 × 30 фт/)
  const rune=get('1CjTIaMYUvQUkQI2')
  assert.match(rune.fields.Эффект,/мукради на 1 мин/)
  assert.ok(rune.related.some(id=>pfGuide.book.get(id).en==='Mukradi'))
  assert.equal(rune.fields.Цикл,undefined)
  assert.match(get('9arU1eNe72I1lTjW').fields.Эффект,/24 ч\./)
})

test('hazard checks retain training, multiple DCs, source links and explicit initiative exceptions',()=>{
  const hazards=pfGuide.byType[21]
  assert.equal(hazards.length,1264)
  assert.equal(hazards.filter(e=>e.fields.Обнаружение).length,1256)
  assert.equal(hazards.filter(e=>e.fields.Отключение).length,1250)
  assert.equal(hazards.filter(e=>e.fields.Инициатива).length,636)
  for(const e of hazards){
    assert.ok(e.hazardNote)
    assert.ok(e.related.includes('pf/seek')&&e.related.includes('pf/gm-hazard'))
    assert.ok(e.related.every(k=>pfGuide.book.has(k)))
    assert.ok(e.hazardSkills.length&&e.hazardTraits.length)
    // Adventure locations keep their printed map identifiers, e.g. A11 or C8b.
    const body=[e.brief,...Object.values(e.fields)].join('\n').replace(/\b(?:[ABST]|[A-Z]\d+[a-z]?)\b/g,'')
    assert.doesNotMatch(body,/undefined|NaN|@Check|@UUID|\[\[|[a-z]/i,e.en)
    assert.doesNotMatch(e.full,/\b(?:flat|type|Reflex|[a-z]+ lore) СЛ/)
    if(!e.fields.ПЗ)assert.notEqual(e.fields.КБ,10)
    if(e.group==='Простая')assert.equal(e.fields.Инициатива,undefined)
    if(e.hazardSkills.includes('Рассеивание магии'))assert.ok(e.related.includes('pf/dispel')&&e.related.includes('pf/counteract'))
  }
  const pit=pfGuide.book.get('pf/db/OekigjNLNp9XENjx')
  assert.match(pit.fields.Отключение,/Воровством СЛ 18 .*Воровство СЛ 22 .*Атлетика СЛ 22/)
  assert.match(pit.fields.Эффект,/Внимание СЛ 22 \(эксперт\)/)
  assert.equal(pit.fields.Обнаружение,'СЛ 20 (обучен)')
  for(const [id,initiative] of [['zMhXntik28g9dcwX','+12'],['u9QIJIpkSgW5VRIG','+5']]){
    const f=pfGuide.book.get('pf/db/'+id).fields
    assert.equal(f.Обнаружение,'СЛ 0')
    assert.equal(f.Инициатива,initiative)
  }
  const rift=pfGuide.book.get('pf/db/59P7RXOjA4nwcMMj')
  assert.equal(rift.fields.Обнаружение,undefined)
  assert.equal(rift.fields.Инициатива,undefined)
})

test('hazard filters combine methods, traits, level and coverage without treating damage saves as methods',()=>{
  const [sand]=search(21,'',{hazardSet:'Основной набор',hazardTraits:'Окружение',hazardSkills:'Выживание',level:'3',group:'Комплексная'})
  assert.equal(sand.en,'Quicksand')
  assert.equal(sand.fields.КБ,undefined)
  assert.equal(sand.fields.Спасброски,undefined)
  const html=article(sand.key)
  assert.match(html,/Обнаружение СЛ 22 \(обучен\) · Инициатива \+12/)
  assert.match(html,/по шею → с головой/)
  assert.match(html,/Атлетика СЛ 20/)
  assert.match(html,/data-value="pf\/db\/c8TGiZ48ygoSPofx"/)
  assert.match(referenceRows([sand],new Set()),/СЛ 22 \(обучен\) · Выживание СЛ 18/)
  const rune=search(21,'Fireball Rune',{hazardSkills:'Рассеивание магии',sourceBook:'Pathfinder GM Core'})[0]
  assert.equal(rune.fields.Обнаружение,'СЛ 24 (эксперт)')
  assert.ok(rune.related.includes('pf/fireball')&&rune.related.includes('pf/skill/Воровство'))
  assert.match(rune.fields.Эффект,/6к6 огнём, базовый Рефлекс СЛ 22/)
  assert.ok(!search(21,'Fireball Rune',{hazardSkills:'Рефлекс'}).includes(rune))
  const monolith=pfGuide.book.get('pf/db/cWenvBwMHSnN0sHV')
  assert.equal(monolith.fields['Сопутствующий спасбросок'],'Рефлекс СЛ 17')
  assert.ok(!monolith.hazardSkills.includes('Рефлекс'))
  const earth=pfGuide.book.get('pf/db/5OfLUJIjYUNhaxMH')
  assert.deepEqual(earth.hazardSkills,['Мистицизм','Природа','Воровство'])
  assert.equal(earth.fields.Отключение,'Мистицизм / Природа / Воровство СЛ 15 (обучен)')
  assert.equal(earth.fields['Действий за ход'],'3')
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
    assert.doesNotMatch(html+previewArticle(k),/next\.dnd|DnD\.su|undefined|\bNaN\b|<script|onclick=|\[object Object\]|@UUID|@item\.|@Damage|@Check\[|Compendium\.pf2e|\[\[\/|None фт/,k)
    // Inline links (including equipment and spells) can be built outside e.related.
    for(const [,id] of html.matchAll(/data-action="read"[^>]*?data-value="([^"]*)"/g)){
      assert.ok(pfGuide.book.has(id),k+' → '+id)
    }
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
  assert.match(systemSwitch('pf2e'),/data-action="switchSystem"/)
  assert.match(systemSwitch('dnd5e24',true),/data-action="refSystem"/)
  assert.match(emptySystem(true,pfGuide),/createPF.*import.*reference.*refType/s)
  const home=emptySystem(true,pfGuide,createPF())
  assert.match(home,/resumeHero.*createPF.*import.*reference.*refType/s)
  assert.doesNotMatch(home,/пока нет героев/)
})
