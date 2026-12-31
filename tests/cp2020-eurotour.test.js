import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP,changeCP,calculateCP,skillBase} from '../cp2020.js'
import {roles,skills} from '../cp2020-data.js'
import {createTour,tourSummary,audienceLimit,tourText,tourShows,applyShow} from '../cp2020-eurotour.js'
import {tourCast,tourChapters,tourScenes,cluePages,plots,tourPay} from '../cp2020-eurotour-referee.js'
import {tourCrew} from '../cp2020-eurotour-crew.js'
import {eurotour} from '../cp2020-eurotour-views.js'
import {editor,sheet} from '../cp2020-views.js'
import {cpGuide} from '../cp2020-book.js'
import {ALL,SAVED,findEntries,redGuide} from '../book.js'
import {euPlaces} from '../cp2020-europe.js'
import {acquire,quote} from '../cp2020-market.js'
import {importFile,readNative} from '../lss.js'
import {createRed} from '../red.js'

const blank={place:'',venue:'',task:'',notes:'',done:false,travel:'',km:0,audience:0}
const hero=()=>({...createCP(),eurotour:createTour()})
function rejectTour(eurotour){
  const file={...createCP(),eurotour}
  assert.throws(()=>readCP(file),/Cyberpunk 2020/)
  assert.throws(()=>importFile(JSON.stringify(file)),/Cyberpunk 2020/)
}

test('Eurotour stays off in new and legacy CP2020 saves and creates six independent episodes',()=>{
  const h=createCP(),legacy={...h}
  delete legacy.eurotour
  assert.equal(h.eurotour,null)
  assert.deepEqual(readCP(h),h)
  assert.deepEqual(readNative(legacy),h)
  assert.deepEqual(importFile(JSON.stringify(legacy)),{hero:h,native:true})
  const first=createTour(),second=createTour()
  assert.deepEqual(first,{current:1,episodes:Array(6).fill(blank)})
  assert.equal(new Set(first.episodes).size,6)
  first.current=6
  first.episodes[0].done=true
  assert.deepEqual(second,{current:1,episodes:Array(6).fill(blank)})
  assert.deepEqual(tourSummary(second),{done:0,km:0,cost:0})
})

test('All European locations and valid field limits survive native import without changing the current city',()=>{
  const h=hero(),tour=h.eurotour
  Object.assign(h,{euPlace:'paris',euOrigin:'europe',euLanguage:'Французский',ncZone:'C1',ncSite:'C1#5',notes:'Личные записи'})
  Object.assign(tour.episodes[5],{
    place:'berlin',venue:'я'.repeat(100),task:'т'.repeat(240),notes:'н'.repeat(2000),
    done:true,travel:'eu-plane',km:9999,audience:1000000
  })
  Object.assign(tour.episodes[1],{venue:'Зал «Север»',task:'Саундчек',notes:'<встреча>\nВход со двора',travel:'eu-maglev',km:1})
  for(const place of euPlaces.keys()){
    tour.episodes[0].place=place
    assert.deepEqual(readCP(h),h,place)
  }
  for(let n=1;n<=6;n++){
    tour.current=n
    assert.deepEqual(importFile('\uFEFF'+JSON.stringify(h)),{hero:h,native:true})
  }
  const restored=readNative(h)
  restored.eurotour.episodes[5].notes=''
  restored.eurotour.current=1
  assert.equal(tour.episodes[5].notes.length,2000)
  assert.equal(tour.current,6)
})

test('Eurotour import discards foreign fields and derived amounts at all levels',()=>{
  const expected=hero()
  expected.eurotour.episodes[0].place='rome'
  const file=structuredClone(expected)
  file.tourState={referee:true}
  Object.assign(file.eurotour,{cost:12345,done:6,secret:'скрыто',paid:true})
  Object.assign(file.eurotour.episodes[0],{cash:99,referee:{note:'спойлер'},role:'solo',price:42})
  assert.deepEqual(readNative(file),expected)
  assert.deepEqual(importFile(JSON.stringify(file)),{hero:expected,native:true})
})

test('A malformed tour or incomplete episode list cannot silently become a new itinerary',()=>{
  for(const value of [false,true,0,'',[],{},[createTour()],{episodes:createTour().episodes}])rejectTour(value)
  for(const current of [null,false,'1',0,1.5,7,[],{}])rejectTour({...createTour(),current})
  for(const episodes of [null,{},'six',[],Array(5).fill(blank),Array(7).fill(blank),Array(6)]){
    rejectTour({current:1,episodes})
  }
  for(const episode of [null,0,true,'',[],{}]){
    const tour=createTour()
    tour.episodes[5]=episode
    rejectTour(tour)
  }
  for(const field of Object.keys(blank)){
    const tour=createTour()
    delete tour.episodes[4][field]
    rejectTour(tour)
  }
})

test('Each episode rejects non-catalog locations, unsupported fares, coercion and out-of-range values',()=>{
  const bad={
    place:[null,false,1,['paris'],{},'Paris','truro','C1','entry','__proto__'],
    travel:[null,false,1,['eu-plane'],{},'plane','eu-taxi','nc-rail','eu-maglev '],
    venue:[null,1,false,[],{},'я'.repeat(101)],
    task:[null,1,false,[],{},'я'.repeat(241)],
    notes:[null,1,false,[],{},'я'.repeat(2001)],
    done:[null,0,1,'true',[],{}],
    km:[null,false,'1',[],{},-1,0.5,10000],
    audience:[null,true,'1',[],{},-1,0.5,1000001]
  }
  for(const [field,values] of Object.entries(bad)){
    for(const value of values){
      const tour=createTour()
      tour.episodes[2][field]=value
      rejectTour(tour)
    }
  }
})

test('Travel totals count selected fares across episodes, preserve cents and never spend cash or change the sheet',()=>{
  const h={...createCP(),money:2.03,nwPlace:'nome',nwCold:2,euPlace:'paris'}
  acquire(h,'nc-bus')
  const base=calculateCP(h),withoutTour=structuredClone(h)
  const tour=h.eurotour=createTour()
  Object.assign(tour.episodes[0],{done:true,travel:'eu-maglev',km:1})
  Object.assign(tour.episodes[1],{travel:'eu-plane',km:1})
  Object.assign(tour.episodes[2],{done:true,km:9999})
  Object.assign(tour.episodes[3],{travel:'eu-plane',km:0})
  assert.deepEqual(tourSummary(tour),{done:2,km:2,cost:0.3})
  Object.assign(tour.episodes[4],{travel:'eu-maglev',km:137})
  Object.assign(tour.episodes[5],{done:true,travel:'eu-plane',km:9999})
  const amounts=[['eu-maglev',138],['eu-plane',1],['eu-plane',9999]].map(([id,qty])=>quote(h,id,{qty}).row.paid)
  const cost=amounts.reduce((sum,n)=>sum+Math.round(100*n),0)/100
  const snapshot=structuredClone(h)
  assert.deepEqual(tourSummary(tour),{done:3,km:10138,cost})
  assert.deepEqual(tourSummary(readNative(h).eurotour),{done:3,km:10138,cost})
  assert.deepEqual(calculateCP(h),base)
  assert.deepEqual(h,snapshot)
  h.eurotour=null
  assert.deepEqual(h,withoutTour)
})

test('Audience limit uses only an active Rockerboy’s Charismatic Leadership rank',()=>{
  const h=hero()
  changeCP(h,'role','rockerboy')
  assert.equal(audienceLimit(h),0)
  changeCP(h,'ranks.oratory',10)
  h.eurotour.episodes[0].audience=1000000
  for(const [rank,limit] of [[1,200],[4,3200],[10,20000],[0,0]]){
    changeCP(h,'ranks.charismaticLeadership',rank)
    assert.equal(audienceLimit(h),limit)
  }
  changeCP(h,'ranks.charismaticLeadership',4)
  changeCP(h,'role','solo')
  assert.equal(audienceLimit(h),0)
  changeCP(h,'role','rockerboy')
  assert.equal(audienceLimit(readCP(h)),3200)
  assert.equal(h.eurotour.episodes[0].audience,1000000)
})

test('Eurotour data remains exclusive to CP2020 when importing either Cyberpunk system',()=>{
  const red=createRed(),cp=hero()
  Object.assign(cp.eurotour.episodes[0],{place:'london',notes:'Репетиция'})
  assert.ok(!Object.hasOwn(red,'eurotour'))
  assert.equal(audienceLimit(red),0)
  assert.equal(audienceLimit({...red,role:'rockerboy',ranks:{charismaticLeadership:4}}),0)
  assert.deepEqual(importFile(JSON.stringify({...red,eurotour:cp.eurotour})),{native:true,hero:red})
  assert.deepEqual(readNative({...cp,skills:red.skills,rank:red.rank}),cp)
  assert.throws(()=>readCP({...red,eurotour:cp.eurotour}),/Cyberpunk 2020/)
  assert.throws(()=>readNative({...cp,system:'red'}),/Cyberpunk RED/)
})

test('Eurotour search, topics, bookmarks and cross-book links stay in the CP2020 guide',()=>{
  const search=(type,q='',filter={},saved)=>findEntries(type,q,filter,saved,cpGuide)
  const start='cp2020/eurotour/start'
  const type=cpGuide.sections.indexOf('Евротур')
  const articles=search(type)
  assert.equal(articles.length,18)
  assert.equal(search(type,'',{group:'Работа в туре'}).length,4)
  assert.equal(search(type,'',{group:'Подготовка к туру'}).length,4)
  assert.equal(search(type,'',{group:'Команда'}).length,10)
  for(const name of ['Jack Entropy','Джек Энтропия','Eurotour','Гастроли']){
    assert.equal(search(ALL,name)[0].key,start)
  }
  const saved=new Set(articles.map(e=>e.key))
  assert.deepEqual(search(SAVED,'',{},saved),articles)
  assert.deepEqual(findEntries(SAVED,'',{},saved,redGuide),[])
  for(const entry of articles){
    assert.ok(entry.publication&&!entry.publication.includes('undefined'))
    assert.equal(new Set(entry.related).size,entry.related.length)
    if(entry.key!==start)assert.ok(entry.related.includes(start))
    for(const key of entry.related){
      assert.ok(cpGuide.book.has(key),key)
      if(!saved.has(key))assert.ok(cpGuide.book.get(key).related.includes(entry.key),key)
    }
  }
})

test('All ten original crew suggestions use active career skills and sheet roll bases',()=>{
  assert.deepEqual(Object.keys(tourCrew).sort(),Object.keys(roles).sort())
  for(const [role,idea] of Object.entries(tourCrew)){
    const h=hero()
    changeCP(h,'role',role)
    const article=cpGuide.book.get('cp2020/eurotour/crew-'+role)
    assert.equal(article.brief,idea.task)
    assert.equal(article.fields['Вариант для игры'],'Идея Кузницы')
    assert.ok(idea.task.length>0&&idea.task.length<=tourText.task)
    changeCP(h,'ranks.'+roles[role].skills[0],3)
    const d=calculateCP(h),block=eurotour(h,false,d)
    assert.deepEqual([...block.matchAll(/data-action="cpRoll"[^>]*data-value="(\w+)"/g)].map(m=>m[1]),idea.skills)
    for(const key of idea.skills){
      assert.ok(d.career.includes(key)&&skills[key].stat,key)
      assert.ok(article.related.includes('cp2020/skill/'+key))
      assert.ok(block.includes(skills[key].name+' · '+skillBase(h,d,key)))
    }
  }
})

test('Only the current stop supplies the city link and the catalog quantity, with rolls on the sheet alone',()=>{
  const h=hero(),d=calculateCP(h)
  h.euPlace='rome'
  Object.assign(h.eurotour.episodes[0],{place:'london',travel:'eu-maglev',km:800,venue:'<Клуб>',done:true})
  Object.assign(h.eurotour.episodes[1],{place:'paris',travel:'eu-plane',km:300,task:'Репетиция'})
  h.eurotour.current=2
  const builder=editor(h,d,{step:4}),live=eurotour(h,false,d)
  assert.match(builder,/data-action="cpTour"/)
  assert.doesNotMatch(builder,/data-action="cpRoll"/)
  assert.ok(sheet(h,d).includes(live))
  assert.match(live,/Эпизод 2 из 6/)
  assert.match(live,/cp2020\/europe\/paris/)
  assert.doesNotMatch(live,/Лондон|Рим|Клуб|eu-maglev/)
  assert.match(live,/data-value="eu-plane" data-qty="300"/)
  assert.match(live,/1100 км · Смета 140 eb/)
  h.eurotour.current=1
  assert.match(eurotour(h),/data-value="eu-maglev" data-qty="800"/)
  h.eurotour.episodes[0].km=0
  assert.doesNotMatch(eurotour(h),/data-action="cpMarket"/)
  assert.equal(h.euPlace,'rome')
})

test('Print includes filled stops and escapes player text without buttons or empty separators',()=>{
  const h=hero()
  assert.equal(eurotour(createCP(),true),'')
  assert.equal(eurotour(h,true),'')
  Object.assign(h.eurotour.episodes[0],{place:'berlin',venue:'<Зал> & бар',notes:'Начало\n<script>тест</script>'})
  h.eurotour.episodes[2].done=true
  Object.assign(h.eurotour.episodes[5],{task:'<img src=x>',audience:700,km:301,travel:'eu-plane'})
  const restored=readCP(JSON.parse(JSON.stringify(h)))
  const paper=eurotour(restored,true)
  assert.ok(sheet(restored,calculateCP(restored),true).includes(paper))
  assert.match(paper,/Берлин · &lt;Зал&gt; &amp; бар/)
  assert.match(paper,/Начало\n&lt;script&gt;/)
  assert.match(paper,/3 · Завершён<\/strong><\/p>/)
  assert.match(paper,/6<\/strong> · &lt;img src=x&gt;/)
  assert.match(paper,/301 км · 60.2 eb\nЗрителей · 700/)
  assert.doesNotMatch(paper,/<button|data-action|<strong>[245]/)
  for(const html of [paper,eurotour(h)])assert.doesNotMatch(html,/<script|<img|<Зал>/)
})

test('Rockerboy crowd advice follows the rank while Oratory changes only the roll',()=>{
  const h=hero()
  changeCP(h,'role','rockerboy')
  const live=()=>eurotour(h,false,calculateCP(h))
  assert.doesNotMatch(live(),/charismaticLeadership/)
  changeCP(h,'ranks.charismaticLeadership',3)
  const base=skillBase(h,calculateCP(h),'charismaticLeadership')
  changeCP(h,'ranks.oratory',6)
  assert.ok(live().includes('Харизматическое лидерство · '+(base+1)))
  for(const [count,advice] of [[9,'Слишком мало'],[10,'В пределах'],[1800,'В пределах'],[1801,'Выберите часть зала']]){
    h.eurotour.episodes[0].audience=count
    assert.ok(live().includes('от 10 до 1800 человек · '+advice))
  }
  changeCP(h,'role','solo')
  assert.doesNotMatch(live(),/Харизматическое лидерство|Выберите часть зала/)
})

test('Printed programme has 17 dates, works with legacy places and never replaces an existing address',()=>{
  assert.equal(tourShows.length,17)
  const article=cpGuide.book.get('cp2020/eurotour/programme')
  assert.equal(article.publication,'Евротур, с. 27–28')
  for(const [index,show] of tourShows.entries()){
    const h=hero(),e=h.eurotour.episodes[2]
    h.euPlace='rome'
    Object.assign(e,{task:'Записать интервью',notes:'До выступления',done:true,km:13,travel:'eu-plane'})
    assert.ok(applyShow(e,index))
    assert.ok(euPlaces.has(show.place))
    assert.ok(article.full.includes([show.date,show.city,show.venue].join('\t')))
    assert.equal(e.place,show.place)
    assert.ok(e.venue.includes(show.venue)&&e.venue.includes(show.date))
    if(show.city!==euPlaces.get(e.place).name)assert.ok(e.venue.includes(show.city))
    assert.equal(e.task,'Записать интервью')
    assert.equal(h.euPlace,'rome')
    assert.deepEqual(readCP(h),h)
    const snapshot=structuredClone(e)
    assert.equal(applyShow(e,0),false)
    assert.deepEqual(e,snapshot)
  }
  for(const index of [-1,0.5,17,'0',null])assert.equal(applyShow({...blank},index),false)
  assert.equal(applyShow({...blank,venue:'Вход'},0),false)
  assert.equal(applyShow({...blank,place:'uk'},0),false)
  assert.deepEqual(tourShows.filter(s=>s.city==='Париж').map(s=>s.date),['3 июня','4 июня','5 июня'])
  assert.equal(tourShows.at(-1).city,'Копенгаген')
})

test('Six chapters plus introduction and epilogue have traceable scenes and working character references',()=>{
  assert.equal(tourChapters.length,8)
  assert.deepEqual(tourChapters.map((_,i)=>tourScenes.filter(s=>s.chapter===i).length),[2,7,7,7,7,8,8,2])
  const cast=new Map(tourCast.map(n=>[n.id,n]))
  assert.equal(cast.size,72)
  assert.equal(cast.size,tourCast.length)
  for(const s of tourScenes){
    assert.ok(s.name&&s.brief&&s.pages&&s.steps.length)
    assert.equal(new Set(s.cast).size,s.cast?.length||0)
    for(const id of s.cast||[])assert.ok(cast.has(id),id)
  }
  assert.deepEqual(new Set(tourScenes.flatMap(s=>s.cast||[])),new Set(cast.keys()))
  assert.equal(tourCast.filter(n=>n.initiative!=null).length,68)
  for(const n of tourCast){
    assert.ok(n.name&&n.brief&&n.page>=7&&n.page<=92,n.id)
    if(n.initiative==null){
      assert.equal(n.save,undefined)
      assert.equal(n.btm,undefined)
      continue
    }
    assert.ok(Number.isInteger(n.initiative)&&n.initiative>0,n.id)
    assert.ok(Number.isInteger(n.save)&&n.save>0,n.id)
    const h=createCP()
    h.stats.body=n.save
    assert.equal(n.btm,-calculateCP(h).btm||0,n.id)
    if(n.accelerated)assert.equal(n.accelerated,n.initiative+(n.speedware==='Ubermensch'?2:3))
  }
  assert.equal(cast.get('angus').accelerated,18)
  assert.equal(cast.get('early-solo').accelerated,16)
  assert.equal(cast.get('middle-wortrac').initiative,14)
  assert.equal(cast.get('late-sniper').initiative,16)
})

test('Each plot has its own ending and exactly the clues provided by the translation',()=>{
  assert.equal(plots.length,6)
  assert.equal(new Set(plots.map(p=>p.ending)).size,6)
  assert.deepEqual(cluePages,['26–27','37','49','62–63','76','91–92'])
  for(const [index,p] of plots.entries()){
    assert.ok(p.motive&&p.ending&&p.name&&p.pages)
    assert.equal(p.clues.length,6)
    for(const [chapter,clue] of p.clues.entries()){
      if(index===5&&chapter===2)assert.equal(clue,null)
      else assert.ok(clue?.length>20)
    }
  }
  assert.match(plots[1].clues[0],/20%/)
  assert.match(plots[1].clues[1],/15%/)
  assert.match(plots[3].ending,/Кибертехникой 14/)
  assert.match(plots[5].ending,/Атлетикой 19/)
})

test('Spoilers never reach search, reader, sheet, print or saves',()=>{
  const h=hero(),d=calculateCP(h)
  const html=[editor(h,d,{step:4}),sheet(h,d),sheet(h,d,true),JSON.stringify(h),
    JSON.stringify([...cpGuide.book.values()])].join('\n')
  assert.doesNotMatch(html,/Мария ДеВалл|Мантенья|Янис Восс|Угроза в Венеции|Особое положение 7|«Слепой леди»/)
  for(const name of ['Мария ДеВалл','Янис Восс','Гастроли на окраине','Угроза в Венеции']){
    assert.equal(findEntries(ALL,name,{},new Set(),cpGuide).length,0,name)
  }
  assert.match(eurotour(h),/data-action="cpTourReferee"/)
  assert.doesNotMatch(sheet(h,d,true),/cpTourReferee|Рефери · спойлеры/)
  assert.equal(readCP({...h,plot:2}).plot,undefined)
})

test('Tour contract uses the active salary, grants luxury at rank seven and keeps promises separate from cash',()=>{
  const h=hero()
  changeCP(h,'ranks.combatSense',6)
  assert.doesNotMatch(eurotour(h,false,calculateCP(h)),/Люкс/)
  changeCP(h,'ranks.combatSense',7)
  const d=calculateCP(h)
  assert.match(eurotour(h,false,d),/Оклад за месяц · 4500 eb · Проживание за счёт тура · Люкс/)
  assert.deepEqual(tourPay({salary:d.salary}),{extra:0,total:4500,balance:4500})
  assert.deepEqual(tourPay({salary:3000,bonus:true,loss:500,paid:1000,voucher:1000,tower:1000}),
    {extra:350,total:5850,balance:4850})
  assert.deepEqual(tourPay({salary:500,paid:600,voucher:0.03,tower:0.10}),{extra:0.03,total:500.03,balance:-99.97})
  for(const bad of [{salary:0},{salary:''},{bonus:1},{loss:501},{paid:-1},{voucher:0.001},{tower:NaN}]){
    assert.equal(tourPay({salary:500,...bad}),null)
  }
  assert.equal(h.money,0)
})
