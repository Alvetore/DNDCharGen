import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP,changeCP,calculateCP,skillBase} from '../cp2020.js'
import {importFile} from '../lss.js'
import {ALL,SAVED,findEntries} from '../book.js'
import {cpGuide} from '../cp2020-book.js'
import {sheet} from '../cp2020-views.js'
import {acquire,removeItem,catalog} from '../cp2020-market.js'
import {nwPlaces,coldEffects,snowmobileTrip} from '../cp2020-northwest.js'
import {nwGear} from '../cp2020-northwest-gear.js'
import {nwCast} from '../cp2020-northwest-cast.js'
import {nwScenes} from '../cp2020-northwest-scenes.js'
import {coldMeter,coldHour,roadModifier,nwOutcome} from '../cp2020-northwest-referee.js'

const nw=id=>'cp2020/northwest/'+id
const search=(type,q,filters={})=>findEntries(type,q,filters,new Set(),cpGuide)
test('Northwest player index links every location, skill and catalog item without referee content',()=>{
  assert.equal(search(8,'').length,14)
  for(const [q,id] of [['Аляска','start'],['Northwest Passage','start'],['Сьюард','map'],['Шишмареф','shishmaref'],['Ном','nome']]){
    assert.equal(search(8,q)[0].key,nw(id))
  }
  for(const e of search(8,'')){
    for(const key of e.related){
      if(!key.startsWith(nw('')))assert.ok(cpGuide.book.get(key).related.includes(e.key),key)
    }
  }
  const shop=search(3,'',{edition:'Северо-Западный проход'})
  assert.equal(shop.length,17)
  for(const entry of shop)assert.ok(entry.related.some(k=>k.startsWith(nw(''))),entry.name)
  for(const q of ['Колин Ньюман','ЛАПУТА','Праздник на льду','Торги остановлены','Вольфганг Краузе']){
    assert.equal(search(ALL,q).length,0,q)
  }
  assert.deepEqual(findEntries(SAVED,'',{},new Set([nw('newman'),nw('merger'),nw('map')]),cpGuide),[cpGuide.book.get(nw('map'))])
})

test('All 23 handout labels round trip, older heroes opt out and invalid stage or location is rejected',()=>{
  const h=createCP(),legacy={...h}
  delete legacy.nwPlace
  delete legacy.nwCold
  assert.deepEqual(readCP(legacy),h)
  assert.doesNotMatch(sheet(h,calculateCP(h),true),/Аляска|Холод ·/)
  assert.equal(nwPlaces.size,23)
  const map=cpGuide.book.get(nw('map'))
  for(const [id,p] of nwPlaces){
    assert.ok(map.full.includes(p.name))
    assert.ok(cpGuide.book.has(nw(p.article)))
    changeCP(h,'nwPlace',id)
    assert.equal(h.nwPlace,id)
    assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
    assert.ok(sheet(h,calculateCP(h),true).includes(p.name))
  }
  changeCP(h,'nwPlace','deering')
  for(const patch of [{nwPlace:'newman'},{nwPlace:'start'},{nwPlace:['deering']},{nwPlace:null},
    {nwCold:'3'},{nwCold:false},{nwCold:2.5},{nwCold:-1},{nwCold:8},{nwCold:null}]){
    assert.throws(()=>readCP({...h,...patch}),/Cyberpunk 2020/)
    const [key,value]=Object.entries(patch)[0]
    changeCP(h,key,value)
    assert.equal(h.nwPlace,'deering')
    assert.equal(h.nwCold,0)
  }
})

test('The hourly roll is strictly below the fresh counter, including the example on page 59',()=>{
  const wetParka={storm:true,warm:true,wet:true}
  assert.equal(coldMeter(wetParka).total,25)
  let stage=0
  for(const [roll,next] of [[16,1],[25,1],[100,1],[24,2]]){
    const result=coldHour(stage,wetParka,roll)
    assert.deepEqual(result,{total:25,stage:next})
    stage=result.stage
  }
  assert.deepEqual(coldHour(stage,{},1),{total:0,stage:2})
  assert.equal(coldHour(6,{wet:true},1).stage,7)
  for(const [s,n] of [[-1,20],[0,0],[1,101],[7,50],[2,1.5],['2',5]])assert.throws(()=>coldHour(s,{},n))
})

test('Cold protection replaces only the specified modifier and cannot stack twice',()=>{
  assert.equal(coldMeter({warm:true,dome:true}).total,0)
  assert.equal(coldMeter({rest:true}).total,10)
  assert.equal(coldMeter({rest:true,dome:true,warm:true}).total,5)
  assert.equal(coldMeter({storm:true,travel:1,wind:true}).total,35)
  assert.equal(coldMeter({travel:2,warm:true}).total,10)
  assert.equal(coldMeter({travel:3}).total,0)
  assert.equal(coldMeter({jack:2,razors:true,limb:true}).total,40)
  assert.equal(coldMeter({jack:1}).total,10)
  for(const bad of [{jack:3},{travel:-1},{limb:'1'},{extra:true}])assert.throws(()=>coldMeter(bad))
})

test('Staged cold accumulates before wound penalties and affects checks, saves and carrying capacity only once',()=>{
  const h=createCP(),base=calculateCP(h)
  changeCP(h,'nwCold',1)
  assert.equal(calculateCP(h).current.ref,7)
  for(let stage=2;stage<=7;stage++){
    changeCP(h,'nwCold',stage)
    const d=calculateCP(h)
    assert.equal(d.current.ref,6)
    assert.equal(d.initiative,base.initiative-2)
    assert.equal(skillBase(h,d,'driving'),6)
    assert.deepEqual(d.budgets,base.budgets)
    const body=stage>=3?7:8
    assert.deepEqual([d.current.body,d.carry,d.stun,d.btm],[body,10*body,body,body===7?2:3])
    assert.deepEqual(readCP(h),h)
  }
  assert.match(coldEffects(7).text,/ТЕЛО −5/)
  changeCP(h,'nwPlace','')
  assert.equal(h.nwCold,7)
  changeCP(h,'nwCold',0)
  assert.deepEqual(calculateCP(h),base)
  changeCP(h,'nwCold',3)
  h.wounds=9
  assert.equal(calculateCP(h).current.ref,3)
  acquire(h,'eu-bio-ref',{free:true})
  acquire(h,'eu-bio-body',{qty:2,free:true})
  assert.deepEqual([calculateCP(h).current.ref,calculateCP(h).current.body],[4,9])
  assert.deepEqual(calculateCP(h).budgets,base.budgets)
  const weak=createCP()
  Object.assign(weak.stats,{ref:2,body:2})
  weak.nwCold=3
  const d=calculateCP(weak)
  assert.deepEqual([d.current.ref,d.current.body,d.btm],[1,1,0])
})

test('Snowmobile control counts full 200 and 400 lb loads separately and never increases top speed',()=>{
  const w=catalog.get('nw-wolverine')
  assert.deepEqual(snowmobileTrip(w,199),{penalty:0,control:1,safe:30,offRoad:100,ice:100})
  assert.deepEqual(snowmobileTrip(w,200,0),{penalty:2,control:-1,safe:30,offRoad:50,ice:30})
  assert.equal(snowmobileTrip(w,400,399).control,-2)
  assert.equal(snowmobileTrip(w,400,400).control,-3)
  assert.equal(snowmobileTrip(catalog.get('nw-skidoo'),400,800).control,-5)
  const cat=snowmobileTrip(catalog.get('nw-arctic-cat'),0,0)
  assert.deepEqual([cat.control,cat.offRoad,cat.ice],[-3,20,20])
  assert.equal(snowmobileTrip(catalog.get('nw-twin-otter'),0),null)
  for(const v of [-1,0.5,'100',Infinity,NaN]){
    assert.equal(snowmobileTrip(w,v),null)
    assert.equal(snowmobileTrip(w,0,v),null)
  }
})

test('Arctic kit requires referee prices, vehicle armor and winter clothing do not change the wearer',()=>{
  const h=createCP(),before=calculateCP(h)
  h.money=15000
  assert.equal(nwGear.filter(e=>e.price===null).length,5)
  assert.throws(()=>acquire(h,'nw-gloves'))
  acquire(h,'nw-arctic-clothes',{free:true})
  acquire(h,'nw-wolverine')
  assert.equal(h.money,0)
  assert.deepEqual(calculateCP(h),before)
  assert.deepEqual(readCP(h),h)
  removeItem(h,1,true)
  assert.equal(h.money,15000)
})

test('All five chapters and the alternate endings link to private NPCs and stay out of JSON and print',()=>{
  assert.equal(nwCast.length,18)
  assert.equal(nwScenes.length,29)
  assert.equal(new Set(nwScenes.map(s=>s.id)).size,nwScenes.length)
  assert.deepEqual([...new Set(nwScenes.map(s=>s.chapter))],[0,1,2,3,4,5,6])
  assert.deepEqual(new Set(nwScenes.flatMap(s=>s.cast||[])),new Set(nwCast.map(n=>n.id)))
  assert.equal(nwCast.filter(n=>n.animal).length,3)
  assert.deepEqual(nwCast.filter(n=>n.initiative==null).map(n=>n.id),['officers','bailiff'])
  for(const npc of nwCast){
    assert.equal(npc.stats.length,9)
    assert.ok(npc.brief&&npc.gear&&npc.skills&&npc.page)
  }
  const hero=readCP({...createCP(),nwPlace:'nome',nwCold:3,nwReferee:{name:'Ньюман',time:510}})
  assert.ok(!Object.hasOwn(hero,'nwReferee'))
  const print=sheet(hero,calculateCP(hero),true)
  assert.match(print,/Аляска · Ном.*Холод · Стадия 3.*РЕФ −2 · ТЕЛО −1/s)
  assert.doesNotMatch(print,/Ньюман|Рефери · спойлеры|Слияние|<button|<input|<select/)
})

test('Nome road uses the correct speed surcharge before and after the cleared stretch',()=>{
  assert.deepEqual(roadModifier(0,34,30),{base:15,excess:0,total:15})
  assert.equal(roadModifier(2,35,30).total,15)
  assert.equal(roadModifier(1,45,30).total,35)
  assert.equal(roadModifier(4,45,30).total,26)
  assert.equal(roadModifier(6,25,30).total,0)
  for(const args of [[-1,30,30],[7,30,30],[0,NaN,30],[0,30,-1]])assert.equal(roadModifier(...args),null)
})

test('Broker deadline is inclusive and independent of proof payment and collateral consequences',()=>{
  assert.deepEqual(nwOutcome(510,4,1000,true),{onTime:true,handouts:[2,3,5],total:9000,share:2250,remainder:0})
  assert.deepEqual(nwOutcome(511,4,1000,false),{onTime:false,handouts:[1,4],total:9000,share:2250,remainder:0})
  assert.deepEqual(nwOutcome(null,4,0,true),{onTime:false,handouts:[1,4,5],total:0,share:0,remainder:0})
  assert.equal(nwOutcome(480,6,0,false).remainder,0.04)
  assert.equal(nwOutcome(480,3,10001,false).total,0)
  for(const args of [[1440,3,0,false],[-1,3,0,false],[510,7,0,false],[510,3.2,0,false],[1,3,-1,false],[1,3,1.001,false],[0,3,0,1]])assert.equal(nwOutcome(...args),null)
})
