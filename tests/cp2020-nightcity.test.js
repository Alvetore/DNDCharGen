import test from 'node:test'
import assert from 'node:assert/strict'
import {createCP,readCP,changeCP,calculateCP} from '../cp2020.js'
import {ncZones,ncSites,securityText,securityLevels,forces,decodeThreat} from '../cp2020-nightcity.js'
import {ncGangs} from '../cp2020-nightcity-gangs.js'
import {ncGear,agencies,tickets,parking,drinks} from '../cp2020-nightcity-gear.js'
import {catalog,acquire,removeItem} from '../cp2020-market.js'
import {importFile} from '../lss.js'
import {ALL,SAVED,findEntries} from '../book.js'
import {esc} from '../views.js'
import {cpGuide} from '../cp2020-book.js'
import {ncGuide} from '../cp2020-nightcity-guide.js'
import {nightcity} from '../cp2020-nightcity-views.js'
import {sheet} from '../cp2020-views.js'

const edition='Путеводитель по Найт-Сити'
const nc=id=>'cp2020/nightcity/'+id
const search=(type,q,filters={})=>findEntries(type,q,filters,new Set(),cpGuide)

test('Night City preserves all district labels, missing numbers, letter suffixes and mall floors',()=>{
  const counts={
    A1:28,A2:25,A3:23,A4:32,A5:16,A6:16,B1:21,B2:37,B3:20,B4:21,B5:23,B6:60,
    C1:29,C2:6,C3:12,C4:21,C5:12,C6:16,D:0,E1:3,F1:1,G1:4,H1:4,I1:0,J1:4
  }
  assert.deepEqual(Object.fromEntries([...ncZones].map(([code,z])=>[code,z.sites.length])),counts)
  assert.equal(ncSites.size,434)
  assert.equal(new Set([...ncSites.values()].map(s=>s.id)).size,ncSites.size)
  for(const [code,z] of ncZones){
    const [first,last]=z.pages.split('–').map(Number)
    assert.equal(z.code,code)
    assert.ok(z.name&&z.brief&&z.full)
    for(const s of z.sites){
      const address=code+'#'+s.number
      assert.equal(s.address,address)
      assert.equal(s.code,code)
      assert.equal(ncSites.get(address),s,address)
      assert.ok(s.name&&s.brief&&Number.isInteger(s.page)&&s.page>=first&&s.page<=last,address)
      if(typeof s.security==='number')assert.ok(Number.isInteger(s.security)&&s.security>=0&&s.security<=4,address)
    }
  }
  assert.equal(ncSites.has('B2#36'),false)
  for(const address of ['A4#4a','A4#4b','B1#19a','B1#19b','B2#37','B6#2','B6#2-1A','B6#2-2T','B6#2-3S','C4#13b','C6#3b']){
    assert.ok(ncSites.has(address),address)
  }
  assert.equal(securityText(ncSites.get('C2#1').security),'0')
  assert.equal(securityText(ncSites.get('C2#3').security),'Нет')
  assert.equal(securityText(ncSites.get('G1#2').security),'не указана')
  assert.match(securityText(ncSites.get('C3#6').security),/1.*3.*верхнем/)
})

test('Legacy CP2020 saves have no selected district, and a place requires its matching district',()=>{
  const h=createCP(),legacy={...h}
  delete legacy.ncZone
  delete legacy.ncSite
  assert.deepEqual([h.ncZone,h.ncSite],['',''])
  assert.deepEqual(readCP(legacy),h)
  assert.deepEqual(importFile(JSON.stringify(legacy)).hero,h)
  assert.doesNotMatch(sheet(h,calculateCP(h),true),/cpCityPrint|Найт-Сити/)
  assert.deepEqual(readCP({...legacy,ncZone:'A1'}),{...h,ncZone:'A1'})
  assert.deepEqual(readCP({...legacy,ncSite:''}),h)
  assert.throws(()=>readCP({...legacy,ncSite:'A1#5'}),/Cyberpunk 2020/)
  for(const value of [null,undefined,false,1,{},['A1'],'a1','А1','A7','A1#5','__proto__']){
    assert.throws(()=>readCP({...h,ncZone:value}),/Cyberpunk 2020/)
    changeCP(h,'ncZone',value)
    assert.equal(h.ncZone,'')
  }
  changeCP(h,'ncZone','A1')
  changeCP(h,'ncSite','A1#5')
  for(const value of [null,undefined,true,5,{},['A1#5'],'A1','А1#5','A1#0','A1#5 ','B2#36','C1#5']){
    assert.throws(()=>readCP({...h,ncSite:value}),/Cyberpunk 2020/)
    changeCP(h,'ncSite',value)
    assert.equal(h.ncSite,'A1#5')
  }
  assert.throws(()=>readCP({...h,ncZone:''}),/Cyberpunk 2020/)
  assert.throws(()=>readCP({...h,ncZone:'D'}),/Cyberpunk 2020/)
})

test('Changing districts clears only the previous place and leaves other campaigns and stats alone',()=>{
  const h={...createCP(),nwPlace:'nome',nwCold:2,ukRecord:5}
  const before=structuredClone(h),stats=calculateCP(h)
  changeCP(h,'ncZone','C6')
  changeCP(h,'ncSite','C6#3b')
  changeCP(h,'ncZone','C6')
  changeCP(h,'ncZone','unknown')
  assert.deepEqual([h.ncZone,h.ncSite],['C6','C6#3b'])
  assert.deepEqual(calculateCP(h),stats)
  changeCP(h,'ncZone','C4')
  assert.deepEqual([h.ncZone,h.ncSite],['C4',''])
  changeCP(h,'ncSite','C4#13b')
  changeCP(h,'ncSite','')
  assert.deepEqual([h.ncZone,h.ncSite],['C4',''])
  changeCP(h,'ncSite','C4#13')
  changeCP(h,'ncZone','')
  changeCP(h,'ncSite','C4#13')
  assert.deepEqual(h,before)
})

test('Three-part threat codes, general threat grades and building security stay distinct',()=>{
  assert.deepEqual(decodeThreat(' е4d '),{code:'E4D',rank:2,base:10,weapon:'Ближний бой и малые пистолеты',sp:'4–10'})
  assert.deepEqual(decodeThreat('А1В'),{code:'A1B',rank:10,base:18,weapon:'Штурмовое и экзотическое',sp:'25'})
  assert.deepEqual(decodeThreat('с5е'),{code:'C5E',rank:6,base:14,weapon:'Без оружия или подручные предметы',sp:'0–3'})
  assert.equal(decodeThreat('B2A').sp,'30')
  assert.equal(decodeThreat('D3C').base,12)
  for(const input of [null,0,{},['E4D'],'','AA','AA1A','A0B','D6B','F2A','B2X','A 1B','A12','B1C!']){
    assert.equal(decodeThreat(input),null)
  }
  assert.deepEqual(securityLevels.map(row=>row.slice(1,3)),[[10,15],[20,20],[25,25],[30,25],[35,30]])
  assert.equal(forces.length,6)
  for(const [name,,code] of forces)assert.equal(decodeThreat(code)?.code,code,name)
  for(const g of ncGangs.filter(g=>g.threat))assert.equal(decodeThreat(g.threat)?.code,g.threat,g.name)
})

test('City fares keep per-mile, hourly, daily and per-page units and charge exact cents',()=>{
  assert.equal(ncGear.length,69)
  assert.deepEqual([tickets.length,drinks.length,parking.length],[8,13,25])
  assert.deepEqual(tickets.map(t=>t.price),[150,100,75,30,100,75,50,25])
  assert.deepEqual(agencies.map(a=>[a.over,...a.odds]),[[0,100,80,50,30,25],[15,80,40,20,10,5]])
  for(const [id,unit,price] of [
    ['bus','билет',1],['rail','станция',25],['taxi','миля',3],['luxus','день',200],['mileage','миля',60],
    ['lot-3','час',6],['lot-9','час',7],['airport','день',50],['pad-23','день',145],['print','страница',50]
  ]){
    const item=catalog.get('nc-'+id)
    assert.deepEqual([item.unit,item.price,item.edition],[unit,price,edition],id)
  }
  const h={...createCP(),money:51.03}
  assert.equal(acquire(h,'nc-today',{qty:3}).paid,0.03)
  assert.equal(acquire(h,'nc-print').paid,50)
  assert.equal(acquire(h,'nc-deposit').paid,1)
  assert.equal(h.money,0)
  assert.throws(()=>acquire(h,'nc-today'),/Недостаточно/)
  assert.deepEqual(readCP(h),h)
  removeItem(h,2,true)
  assert.equal(h.money,1)
  assert.throws(()=>readCP({...h,inventory:[{id:'nc-today',qty:3,paid:3}]}),/Cyberpunk 2020/)
})

test('City quotes with referee-set rates enforce the per-unit bounds on purchase and import',()=>{
  for(const [service,min,max] of [['smog',20,35],['fine',100,200],['tow',200,300],['parking',5,8],['pad',100,150],['av',10,15],['clinic',5,600]]){
    const id='nc-'+service,h={...createCP(),money:5000}
    for(const price of [undefined,min-0.01,max+0.01]){
      assert.throws(()=>acquire(h,id,{price,qty:2}),id)
      assert.equal(h.money,5000)
      assert.deepEqual(h.inventory,[])
    }
    for(const price of [min,max])assert.equal(acquire(h,id,{price,qty:2}).paid,2*price)
    assert.deepEqual(readCP(h),h)
    assert.throws(()=>readCP({...h,inventory:[{id,qty:2,paid:max*2+0.02}]}),/Cyberpunk 2020/)
  }
})

test('All Night City selections survive JSON import and print the correct public card',()=>{
  const h=createCP()
  assert.equal(nightcity(h,true),'')
  assert.match(nightcity(h),/data-key="ncZone"/)
  assert.doesNotMatch(nightcity(h),/data-key="ncSite"/)
  for(const [code,z] of ncZones){
    changeCP(h,'ncZone',code)
    assert.deepEqual(importFile(JSON.stringify(h)).hero,h,code)
    const panel=nightcity(h)
    assert.ok(panel.includes('data-value="'+nc(z.id)+'"'),code)
    assert.equal(panel.includes('data-key="ncSite"'),z.sites.length>0,code)
    assert.ok(nightcity(h,true).includes(esc(z.brief)),code)
    for(const s of z.sites){
      changeCP(h,'ncSite',s.address)
      assert.equal(h.ncSite,s.address)
      assert.deepEqual(importFile(JSON.stringify(h)).hero,h,s.address)
      const print=nightcity(h,true)
      assert.ok(print.includes(esc(z.name)),s.address)
      assert.ok(print.includes(esc(s.address+' · '+s.name)),s.address)
      assert.ok(print.includes('Охрана · '+esc(securityText(s.security))+' · с. '+s.page),s.address)
      assert.doesNotMatch(print,/<button|<select|<input|Рефери · спойлеры|undefined/)
    }
  }
})

test('The city sheet selects the exact shop and keeps private state out of saves and print',()=>{
  const h=readCP({...createCP(),ncZone:'B6',ncSite:'B6#2-1A',ncReferee:{name:'Хелен Ли Аткинс'}})
  const panel=nightcity(h)
  assert.match(panel,/<option value="B6" selected/)
  assert.match(panel,/<option value="B6#2-1A" selected/)
  assert.match(panel,/data-value="cp2020\/nightcity\/site-b6-2-1a"/)
  assert.match(panel,/data-action="cpDataTerm"/)
  assert.match(panel,/data-action="cpCityReferee"/)
  assert.doesNotMatch(panel,/value="B5#1"/)
  const stats=calculateCP(h),print=sheet(h,stats,true)
  assert.ok(sheet(h,stats).includes(panel))
  assert.ok(print.includes(nightcity(h,true)))
  assert.doesNotMatch(print,/<button|<select|<input|Рефери · спойлеры|cpDataTerm/)
  assert.doesNotMatch(JSON.stringify(h)+panel+print,/ncReferee|Хелен Ли Аткинс/)
  const bad={...h,ncZone:'B5'}
  assert.throws(()=>importFile(JSON.stringify(bad)),/Cyberpunk 2020/)
})

test('Every player article is reachable from the city entry and each service links back to its source',()=>{
  const entries=search(9,'')
  assert.equal(entries.length,ncGuide.length)
  assert.equal(entries.length,cpGuide.sectionCounts[9])
  const visited=new Set([nc('entry')])
  for(const key of visited){
    const e=cpGuide.book.get(key)
    assert.ok(e?.name&&e.brief&&e.group,key)
    assert.ok(e.publication.startsWith(edition+', с. '),key)
    for(const ref of e.related){
      assert.ok(cpGuide.book.has(ref),ref)
      if(ref.startsWith(nc('')))visited.add(ref)
      else assert.ok(cpGuide.book.get(ref).related.includes(key),ref)
    }
  }
  assert.deepEqual(visited,new Set(ncGuide.map(e=>nc(e.id))))
  const shop=search(3,'',{edition})
  assert.equal(shop.length,ncGear.length)
  for(const item of shop)assert.ok(item.related.some(key=>visited.has(key)),item.key)
  for(const z of ncZones.values()){
    const zone=cpGuide.book.get(nc(z.id))
    assert.ok(zone.related.includes(nc('map')))
    for(const s of z.sites){
      const site=cpGuide.book.get(nc(s.id))
      assert.ok(zone.related.includes(site.key),s.address)
      assert.ok(site.related.includes(zone.key)&&site.related.includes(nc('security')),s.address)
      assert.equal(site.fields['На карте'],s.address)
      assert.equal(site.fields['Охрана'],securityText(s.security))
      assert.equal(site.publication,edition+', с. '+s.page)
    }
  }
})

test('City search resolves map labels before partial matches and never indexes referee-only contacts',()=>{
  assert.equal(search(9,'',{group:'Районы'}).length,ncZones.size+1)
  assert.equal(search(9,'',{group:'Места · B6'}).length,60)
  for(const [address,site] of ncSites)assert.equal(search(9,address)[0]?.key,nc(site.id),address)
  for(const [q,id] of [
    ['Night City','entry'],['Лейк-Парк','zone-c2'],['Пасифика','zone-g1'],['Ямагуми','site-c3-10'],
    ['А1#5','site-a1-5'],['А1 5','site-a1-5'],['С6 3b','site-c6-3b'],['С6#3в','site-c6-3b'],
    ['В6#2-1A','site-b6-2-1a'],['В6#2-1А','site-b6-2-1a'],['B6 2-2Т','site-b6-2-2t'],
    ['DataTerm','terminal'],['Темные Ангелы','nodes']
  ])assert.equal(search(9,q)[0]?.key,nc(id),q)
  for(const name of ['Лин Чи Нань','Хелен Ли Аткинс','Ирен Сталлис','Пэтти Херст']){
    assert.equal(search(ALL,name).length,0,name)
  }
  const saved=new Set([nc('site-c4-13b'),nc('site-b2-36'),nc('referee')])
  assert.deepEqual(findEntries(SAVED,'',{},saved,cpGuide),[cpGuide.book.get(nc('site-c4-13b'))])
})
