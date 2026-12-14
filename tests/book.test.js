import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,existsSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {book,sections,sectionCounts,filters,ALL,SAVED,findEntries} from '../book.js'
import {articles} from '../book-data.js'
import {classes,spells,backgrounds,feats,equipment} from '../catalog.js'
import {species} from '../species.js'
import {article,referenceHome,referenceRows,editor,sheet} from '../views.js'
import {calculate,createHero} from '../rules.js'

test('offline references use sheet skill names and preserve unrelated magic terminology',()=>{
  for(const [key,e] of book){
    assert.doesNotMatch(e.brief+' '+e.full,/Расследовани|Тайная [Мм]агия|Обращени[ею] с животными/,key)
  }
  assert.match(article('spells/10582-minor-illusion'),/Интеллекта \(Анализ\)/)
  assert.match(article('feats/337-keen-mind'),/Религия или Магия/)
  assert.match(article('backgrounds/896-farmer'),/Уход за животными/)
  assert.match(article('class/wizard'),/Изучая тайную магию/)
})

test('all catalog cards have a local preview, full reading and correct source',()=>{
  assert.deepEqual([...book.values()].filter(e=>!e.local).map(e=>e.key).sort(),Object.keys(articles).sort())
  for(const [key,e] of book){
    const html=article(key)
    assert.ok(e.brief&&e.full&&e.brief!==e.full,key)
    if(e.local)assert.match(html,/<details class="expanded" open><summary><span>(Подробнее|Описание · SRD|Параметры и источник|Характеристики и действия)/,key)
    else if(html.includes('<details'))assert.match(html,/<details class="expanded" open><summary><span>Полное описание/)
    else{
      assert.equal(e.category,'ammunition')
      for(const value of Object.values(e.fields))assert.ok(html.includes(value))
    }
    assert.doesNotMatch(html,/<script|<iframe|undefined|NaN|onclick=/,key)
    for(const k of e.related)assert.ok(book.has(k),key+' → '+k)
    if(key.startsWith('species/@')){
      assert.match(html,/адаптация 5e14/)
      assert.doesNotMatch(html,/next\.dnd\.su/)
    }else{
      assert.ok(html.includes('https://next.dnd.su/'+e.source),key)
      assert.match(html,e.local?/Кузница · .*DnD\.su/:/Перевод — команда DnD\.su/)
      assert.doesNotMatch(e.source,/@/)
    }
  }
  for(const list of [spells,feats, equipment, classes, species, backgrounds]){
    for(const item of list)assert.ok([...book.values()].some(e=>e.name===item.name),item.name)
  }
  for(const s of spells)assert.equal(Object.keys(book.get('spells/'+s.id).fields).length,4)
  for(let i=0;i<sections.length;i++)assert.match(referenceRows(findEntries(i,''),new Set()),/data-action="read"/)
  assert.match(referenceRows(findEntries(0,'Fireball'),new Set()),/Огненный шар/)
  assert.match(article('spells/10514-fireball'),/8к6.*1к6/s)
  assert.match(article('class/paladin#feature.aura-of-protection'),/модификатору Харизмы/)
  assert.match(article('class/wizard'),/<table class="progression">.*<td>20<\/td>/s)
})

test('reader offers level links, compact facts and original rules at first open',()=>{
  const wizard=article('class/wizard',false,false,10)
  assert.match(wizard,/<tr aria-current="true"><td>10<\/td>/)
  assert.match(wizard,/<th colspan="9" scope="colgroup">Ячейки заклинаний/)
  assert.match(wizard,/data-action="readRelated"/)
  assert.match(wizard,/class="related".*1 ур\..*Подклассы/s)
  for(const key of book.get('class/wizard').related)assert.ok(wizard.includes('data-value="'+key+'"'))
  const item=article('equipment/4-dagger')
  assert.equal(item.split('1к4, Колющий').length,2)
  assert.match(item,/Мастерство: Быстрое\./)
  const thief=book.get('class/rogue@Вор')
  assert.equal(article(thief.key).split(thief.brief).length,2)
  assert.match(article('spells/10514-fireball'),/Сотворение.*Длительность.*8к6.*1к6/s)
})

test('origin feats and backgrounds are separate on the sheet, in print and in the builder',()=>{
  const h={...createHero(),bg:backgrounds.findIndex(b=>b.name==='Преступник'),race:species.findIndex(r=>r.id==='human'),origin:'Везучий'}
  const d=calculate(h)
  for(const html of [editor(h,d,{step:8}),editor(h,d,{step:2})]){
    assert.match(html,/<strong>Черта происхождения<\/strong> <button [^>]*data-value="feats\/310-alert"/)
    assert.doesNotMatch(html,/<strong>Предыстория<\/strong> <button [^>]*data-value="feats\//)
  }
  for(const paper of [true,false]){
    const origin=sheet(h,d,paper).split('data-part="origin"')[1].split('</section>')[0]
    assert.match(origin,/<strong>Предыстория<\/strong> <button [^>]*data-value="backgrounds\/894-criminal"[^>]*>Преступник/)
    assert.equal(origin.match(/<strong>Черта происхождения<\/strong>/g).length,2)
    assert.match(origin,/Бдительный.*Везучий/s)
  }
  h.bg=backgrounds.findIndex(b=>b.feat==='Аберрантная метка')
  assert.match(editor(h,calculate(h),{step:2}),/<strong>Драконья метка<\/strong>/)
  assert.match(article('backgrounds/894-criminal'),/<dt>Черта происхождения<\/dt><dd><button [^>]*>Бдительный/)
})

test('rule text has readable sections, sentence breaks and highlighted values',()=>{
  const sneak=article('class/rogue#feature.sneak-attack').split('</summary>')[1]
  assert.ok(sneak.match(/<p>/g).length>=4)
  assert.match(sneak,/<p>Если в пределах /)
  assert.match(sneak,/<b>1к6<\/b>/)
  const alert=article('feats/310-alert')
  assert.match(alert,/<h4>Владение Инициативой\.<\/h4>/)
  assert.match(alert,/<h4>Обмен Инициативой\.<\/h4>/)
  assert.match(article('spells/10514-fireball'),/<b>8к6<\/b>/)
  assert.match(article('class/rogue'),/<dt>Кость хитов<\/dt>/)
  assert.match(article('species/aasimar'),/<li><strong>Скорость:<\/strong>/)
  assert.match(article('class/rogue@Вор'),/<h3>Уровень 3: Быстрые руки<\/h3>/)
  assert.match(article('equipment/4-dagger'),/<h4>Фехтовальное\.<\/h4>/)
})

test('guide covers every article and searches across sections with exact titles first',()=>{
  assert.equal(sectionCounts.reduce((a,b)=>a+b),book.size)
  const home=referenceHome(['class/wizard'])
  assert.equal(home.match(/data-action="refType"/g).length,sections.length)
  for(const name of sections)assert.ok(home.includes(name))
  assert.match(home,/Недавно открывали.*Волшебник/s)
  for(const term of [' FireBALL ', 'огненный   ШАР', 'шар огн волшебник']){
    assert.equal(findEntries(ALL,term)[0].key,'spells/10514-fireball')
  }
  assert.equal(findEntries(ALL,'воин')[0].key,'class/fighter')
  assert.equal(findEntries(ALL,'аура защиты')[0].key,'class/paladin#feature.aura-of-protection')
  assert.equal(findEntries(0,'Звездный светлячок')[0].name,'Звёздный светлячок')
  assert.deepEqual(findEntries(ALL,'щит').filter(e=>e.name==='Щит').map(e=>e.type),[0,2])
  assert.deepEqual(findEntries(3,'Fireball'),[])
  assert.doesNotMatch(referenceRows(findEntries(ALL,''),new Set()),/undefined|NaN|<script/)
})

test('guide rows show actionable facts before opening the article, including in mixed searches',()=>{
  const row=key=>referenceRows([book.get(key)],new Set())
  assert.match(row('spells/10514-fireball'),/150 фт\..*3 ур\. · Воплощение · Действие.*В, C, М.*Мгновенная/s)
  assert.match(row('spells/10479-detect-thoughts'),/class="concentration">Конц\. до 1 мин\./)
  assert.match(row('equipment/4-dagger'),/2 ЗМ.*1к4, Колющий · Быстрое.*1 фнт\./s)
  assert.match(row('equipment/44-leather-armor'),/КЗ 11 \+ Лов · Лёгкий доспех/)
  assert.match(row('backgrounds/902-sage'),/Черта · Посвящённый в магию.*История, Магия.*Тел, Инт, Мдр/s)
  assert.match(row('class/rogue'),/Кость хитов к8.*Спасброски Лов, Инт/s)
  assert.match(row('species/human'),/Находчивость · Умелый · Универсальность/)
  for(const key of ['feats/310-alert','class/rogue@Вор','class/barbarian#feature.rage']){
    const e=book.get(key)
    assert.ok(row(key).includes(e.detail)&&row(key).includes(e.brief))
  }
  const mixed=referenceRows(findEntries(ALL,'Щит'),new Set())
  assert.match(mixed,/Реакция/)
  assert.match(mixed,/Доспехи/)
  assert.doesNotMatch(mixed,/совершаемая вами, когда по вам попадает/)
})

test('guide filters combine and each filter covers the complete section',()=>{
  const hits=findEntries(0,'',{level:'0',job:'Волшебник',school:'Воплощение'})
  assert.ok(hits.length)
  assert.equal(findEntries(0,'',{level:0}).length,spells.filter(s=>!s.level).length)
  for(const {spell:s} of hits)assert.ok(!s.level&&s.school==='Воплощение'&&s.classes.includes('Волшебник'))
  for(const [type,groups] of Object.entries(filters)){
    for(const [key,,values] of groups){
      const covered=new Set()
      for(const value of values){
        const selected=findEntries(Number(type),'',{[key]:String(Array.isArray(value)?value[0]:value)})
        assert.ok(selected.length,key+' '+value)
        selected.forEach(e=>covered.add(e.key))
      }
      assert.equal(covered.size,sectionCounts[type],key)
    }
  }
  assert.equal(findEntries(7,'Аура защиты',{job:'Воин'}).length,0)
  assert.equal(findEntries(6,'Берсерк',{job:'Варвар'})[0].name,'Путь берсерка')
})

test('bookmarks limit results and mark articles in the list and the reader',()=>{
  const saved=new Set(['class/wizard','spells/10514-fireball'])
  assert.equal(findEntries(SAVED,'',{},saved).length,2)
  const results=findEntries(SAVED,'шар',{},saved)
  assert.deepEqual(results.map(e=>e.key),['spells/10514-fireball'])
  assert.match(referenceRows(results,saved),/aria-pressed="true"/)
  assert.match(article('class/wizard',false,true),/Убрать из закладок/)
  assert.deepEqual(findEntries(SAVED,'',{},new Set()),[])
})

test('sheet and class choices resolve across all subclasses without external navigation',()=>{
  for(const [job,c] of classes.entries())for(const [subclass] of c.sub.entries()){
    const h={...createHero(),job,subclass,level:20,cart:[1],gear:-1,custom:'<script>no</script>'}
    const d=calculate(h)
    for(const step of [1,6,8]){
      const html=editor(h,d,{step,query:'',queryFilter:''})
      assert.doesNotMatch(html,/next\.dnd\.su|<script>|NaN|undefined/)
      const ids=[...html.matchAll(/data-action="read" data-value="([^"]+)"/g)].map(m=>m[1])
      for(const id of ids)assert.ok(book.has(id),id)
      if(step===8)for(const [,,id] of d.features)assert.ok(ids.includes('class/'+c.id+'#'+id))
    }
  }
})

test('offline cache covers local assets, serves bookmarks and leaves other sites alone',async()=>{
  const scope='https://example.test/DNDCharGen/'
  const handlers={}
  const storage=new Map()
  let activated=false
  const cache={
    addAll:requests=>{
      for(const r of requests){
        const path=r.url.slice(scope.length)||'index.html'
        assert.ok(existsSync(new URL('../'+path,import.meta.url)),path)
        storage.set(r.url,path)
      }
    },
    match:url=>storage.get(url)
  }
  const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8')
  runInNewContext(read('sw.js'),{
    self:{registration:{scope},addEventListener:(type,fn)=>{handlers[type]=fn},skipWaiting(){
      assert.ok(storage.has(scope+'app.js'))
      activated=true
    }},
    caches:{open:async()=>cache},URL,Request
  })
  let job
  handlers.install({waitUntil:p=>{job=p}})
  await job
  assert.equal(activated,true)
  activated=false
  cache.addAll=async()=>{throw Error('offline')}
  handlers.install({waitUntil:p=>{job=p}})
  await assert.rejects(job,/offline/)
  assert.equal(activated,false)
  for(const path of storage.values()){
    if(!/\.(js|css|html)$/.test(path))continue
    for(const m of read(path).matchAll(/(?:from |href=|src=|url\()['"]?(?:\.\/)?((?:assets\/)?[\w-]+\.(?:js|woff2|webp|css|svg))/g)){
      assert.ok(storage.has(scope+m[1]),m[1])
    }
  }
  const get=url=>{
    let response
    handlers.fetch({request:new Request(url),respondWith:p=>{response=p}})
    return response
  }
  assert.equal(await get(scope+'index.html?from=bookmark'),'index.html')
  assert.equal(await get(scope+'portrait.js'),'portrait.js')
  assert.equal(await get(scope+'book-data.js'),'book-data.js')
  assert.equal(get(scope+'unknown.json'),undefined)
  assert.equal(get('https://next.dnd.su/'),undefined)
})
