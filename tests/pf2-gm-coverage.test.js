import test from 'node:test'
import assert from 'node:assert/strict'
import {pfGuide as guide} from '../pf2-book.js'
import {findEntries} from '../book.js'
import {article,esc} from '../views.js'

const get=id=>guide.book.get('pf/'+id)
const search=(type,q,f)=>findEntries(type,q,f,undefined,guide)
const profile='Магия из профиля'

test('all seven GM sections have offline cards, intact references and source boundaries',()=>{
  const counts=guide.gm.map(t=>[t,guide.byType[t].length]).sort(([a],[b])=>a-b)
  assert.deepEqual(counts,[[18,12],[19,6290],[20,277],[21,1264],[22,542],[23,385],[24,8]])
  let indexed=0
  for(const [type] of counts)for(const e of guide.byType[type]){
    assert.ok(e.brief&&/[а-яё]/i.test(e.name),e.key)
    if(e.indexCard){
      indexed++
      assert.ok(e.pack&&e.publication&&e.license,e.key)
    }
    for(const id of e.related)assert.ok(guide.book.has(id),e.key+' → '+id)
  }
  assert.equal(indexed,8756)
  assert.equal(guide.byType[22].filter(e=>e.group==='Общая').length,55)
  assert.equal(guide.byType[22].filter(e=>e.group==='Семейство').length,487)
})

test('creature variants identify their own edition and reason without overriding normal spells',()=>{
  const totals=[0,0,0,0],editions=[0,0]
  const found=search(19,'',{castingType:profile})
  assert.equal(found.length,350)
  for(const e of found){
    const html=article(e.key)
    for(const block of e.casting)for(const row of block.rows)for(const s of row.spells){
      if(s.key){
        assert.equal(s.reason,undefined)
        assert.equal(s.origin,undefined)
        continue
      }
      assert.ok(html.includes(esc(s.reason))&&html.includes(esc(s.origin)),e.key)
      assert.match(s.origin,/Remaster · (OGL|ORC)$/)
      editions[Number(!s.origin.includes('До Remaster'))]++
      if(s.note.includes('особый ранг')){
        const m=s.reason.match(/с (\d+)-го ранга/)
        assert.ok(m&&row.rank<Number(m[1]),s.alias)
        totals[0]++
      }else if(['Wish','Glyph of Warding','Control Weather'].includes(s.alias)){
        assert.match(s.reason,/это ритуал/)
        totals[1]++
      }else if(s.alias==='Monstrous Bloom'){
        assert.match(s.reason,/Сюжетный ритуал/)
        assert.match(s.variant,/стр\. 229/)
        totals[2]++
      }else{
        assert.match(s.reason,/нет отдельной статьи/)
        totals[3]++
      }
    }
  }
  assert.deepEqual(totals,[15,19,2,368])
  assert.deepEqual(editions,[401,3])
  assert.match(article('pf/db/j7fPCy71EfQL1KmU'),/даже если оно обычное/)
  assert.match(article('pf/db/6AN7eagk2WrWc4im'),/обычное или доступное заклинание/)
})

test('profile filter requires the same embedded spell, not any other rank or spell of the actor',()=>{
  const actor=get('db/sQZDwS08l6Agsryq')
  const match=(name,rank)=>search(19,name,{castingType:profile,castingRank:rank}).includes(actor)
  assert.ok(match('Summon Fiend','4'))
  assert.ok(match('Призыв беса','2'))
  assert.ok(!match('Summon Fiend','5'))
  assert.ok(!match('Fireball','3'))
  assert.ok(!match('','6'))
  assert.ok(search(19,'Summon Fiend',{castingRank:'5'}).includes(actor))
  assert.ok(search(19,'Urevian Wall of Force',{castingType:profile,castingRank:'5'}).includes(get('db/Mk6Uo4Vt1HkG9EvL')))
})

test('hazards without disable checks separate anticipation from preparation, saves and outcomes',()=>{
  const missing=search(21,'',{hazardSkills:'Без отключения в профиле'})
  const disasters=search(21,'',{hazardSkills:'Подготовка к катастрофе'})
  assert.equal(missing.length,14)
  assert.equal(disasters.length,8)
  for(const e of guide.byType[21]){
    assert.equal(!e.fields.Отключение,missing.includes(e),e.key)
    assert.equal(!!e.fields.Противодействие,missing.includes(e),e.key)
    assert.equal(!!e.fields.Предвестники,disasters.includes(e),e.key)
    assert.equal(!!e.fields.Подготовка,disasters.includes(e),e.key)
  }
  for(const e of disasters){
    const html=article(e.key)
    assert.match(html,/<dt>Предвестники<\/dt>.*СЛ \d+.*<dt>Подготовка<\/dt>.*СЛ \d+.*<dt>Эффект<\/dt>.*<dt>Цикл/s)
    assert.equal(html.split('<dt>Подготовка</dt>').length,2)
  }
  const quake=get('db/n7S9gz7suRbiuqRH'),strong=get('db/GRipBAomeHCBPwep')
  assert.match(quake.fields.Эффект,/6к10.*Схватиться за уступ.*при падении в трещину добавьте 20/s)
  assert.match(strong.fields.Эффект,/8к10.*при падении в трещину добавьте 30/s)
  const forge=get('db/0h5S5DqqGGvnsZfX')
  assert.match(forge.full,/Осквернить и загрязнить · Реакция · Стойкость СЛ 41\n/)
  assert.doesNotMatch(forge.full,/5к8/)
  assert.match(forge.fields.Противодействие,/способ и СЛ в профиле не указаны/)
  assert.match(forge.fields.Эффект,/20 фт.*5к8 урона пустотой.*Только внутри.*5к8.*D6e.*Ослабление 2/s)
  assert.match(get('db/h8j1vsXe3y88B8UD').fields.Эффект,/Со второго.*СЛ 5/)
  assert.ok(get('db/dMKDSmwSOuHwGUBL').related.includes('pf/db/lI5vqwD8QKmoSjuD'))
  assert.match(get('db/hQ0aR4oXug0yoTbT').fields.Эффект,/1к6.*2к6/s)
})

test('Earthfall links both disasters, escalations keep their own checks and damage',()=>{
  const earth=get('db/wS28Ma8oh1yf2p4m')
  for(const id of ['EkotP7bqpIjOW6tN','qWoRrv6Xw84vrU9t','Qf1ylAbdVi1rkc8M'])assert.ok(earth.related.includes('pf/db/'+id))
  assert.match(earth.fields.Цикл,/6к12\+35.*4к12\+25.*СЛ 35/s)
  const shower=get('db/qWoRrv6Xw84vrU9t'),heavy=get('db/79o8JqOC2wf1es9Y')
  assert.equal(shower.fields.Подготовка,heavy.fields.Подготовка)
  assert.match(shower.fields.Эффект,/6к10.*СЛ 44/)
  assert.match(heavy.fields.Эффект,/7к10.*СЛ 46.*Твёрдость ниже 20/s)
  for(const [id,dc,dice] of [['59P7RXOjA4nwcMMj',42,2],['Pc86yoga9y1MAJS0',45,4]]){
    const f=get('db/'+id).fields
    assert.ok(f.Подготовка.includes('СЛ '+dc)&&f.Эффект.includes('СЛ '+dc))
    assert.ok(f.Цикл.includes('СЛ 18'))
    const planes=f['План (1к20)'].split('\n')
    assert.equal(planes.length,20)
    for(const i of [15,16])assert.ok(planes[i].includes(dice+'к6'))
  }
})

test('Kingmaker overview cards lead to specific activities and identify campaign limits',()=>{
  const cards=guide.byType[23]
  for(const [pack,n] of [['kingmaker-tools',234],['kingmaker-features',127],['kingmaker-bestiary',22]]){
    assert.equal(cards.filter(e=>e.pack===pack).length,n)
  }
  for(const [id,refs] of [['gm-camp',['world-weather','km/camping-activities/organize-watch','km/camping-activities/cook-meal']],
    ['gm-kingdom',['db/77aIhr8LOfTt1QHp','db/LhefN6fEfIRuRozx','km/events/cult-activity']]]){
    const html=article('pf/'+id)
    assert.match(html,/книге Kingmaker/)
    for(const ref of refs)assert.ok(html.includes('data-value="pf/'+ref+'"'))
  }
  assert.equal(get('km/camping-activities/organize-watch').fields.Подготовка,'Эксперт')
})
