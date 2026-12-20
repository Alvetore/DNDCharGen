import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,readRed,calculateRed} from '../red.js'
import {items,kitItem} from '../red-market.js'
import {changePurchase} from '../red-gear.js'
import {combatLoadout,loadout} from '../red-gear-views.js'
import {changeMount,mountOptions} from '../red-mounts.js'
import {magazine,reload,selectGun} from '../red-ammo.js'
import {pdfGear} from '../red-pdf-gear.js'
import {makers,patterns,types,grades,tableIndex,gradeFor,gunName,rollType,rollMod,modsFor,
  fits,model,typeName,gunInfo,randomGun,readGuns,buyGun} from '../red-gun.js'
import {changeGun,gunView} from '../red-gun-views.js'

const draft=(parts={})=>({maker:21,type:'heavyPistol',grade:'normal',mod:'extended',pattern:0,name:'MK-12',...parts})
const roundtrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
const remove=(h,slot,id)=>changeMount(h,{dataset:{value:slot+':'+id}},kitItem)
const blocked=(h,action)=>{
  const before=structuredClone(h)
  assert.ok(action())
  assert.deepEqual(h,before)
}
const faces=n=>Array.from({length:n},(_,i)=>i+1)
function roll(...values){
  return sides=>{
    const value=values.shift()
    assert.ok(Number.isInteger(value)&&value>=1&&value<=sides,'Unexpected d'+sides+' result '+value)
    return value
  }
}

test('RED Toggle matches all 100 manufacturer rolls on p. 175 and all 100 naming rolls on p. 179',()=>{
  const producers=[
    'Местный Техник','Оружейник кочевников','Arasaka','BudgetArms','Centurion Essentials','Chadran Arms',
    'Constitutional Arms','Dai Lung','Eagletech','Everest VentureWare','Faisal’s Customs','Federated Arms',
    'Georgia Arms','GunMart','IMI','Kendachi','KTech','Magnum Opus','Malorian Arms','MetaCorp','Midnight Arms',
    'Militech','Mustang Arms','Nova Arms','Pursuit Security Inc.','Rostović','Sanroo Firearms of Tokyo','Segotari',
    'Sternmeyer','Stolbovoy','Techtronika','Towa Manufacturing','Tsunami Arms','UrbanTech'
  ]
  const starts=[1,11,13,21,24,26,28,30,32,33,34,35,38,39,55,56,57,59,61,62,63,66,77,79,81,83,86,87,88,90,92,96,98,99]
  assert.equal(makers.length,34)
  assert.equal(patterns.length,30)
  assert.deepEqual([makers.at(-1)[0],patterns.at(-1)[0]],[100,100])
  for(const n of faces(100)){
    const index=starts.findLastIndex(start=>start<=n)
    assert.equal(makers[tableIndex(makers,n)][1],producers[index],'manufacturer '+n)
    const expected=n<=9?0:n<=15?1:n<=21?2:3+Math.floor((n-22)/3)
    const scheme=tableIndex(patterns,n)
    assert.equal(scheme,expected,'name pattern '+n)
    for(const choose of [()=>1,sides=>sides]){
      const name=gunName(scheme,choose)
      assert.ok(name.trim()&&name.length<=90)
      assert.doesNotMatch(name,/undefined|NaN|\[object/)
      if(n<=9)assert.match(name,/^[A-Z]{2}-\d+$/)
      if(n>=64&&n<=69)assert.doesNotMatch(name,/\s/)
    }
  }
})

test('RED Toggle resolves all type, quality, bow, heavy and bayonet dice on pp. 176–178',()=>{
  assert.deepEqual(faces(8).map(n=>rollType(roll(n))),
    ['pistol','heavyPistol','veryHeavyPistol','smg','heavySmg','shotgun','assault','sniper'])
  assert.deepEqual(faces(6).map(n=>rollType(roll(9,n))),['crossbow','bow','crossbow','bow','crossbow','bow'])
  assert.deepEqual(faces(6).map(n=>rollType(roll(10,n))),['launcher','launcher','launcher','launcher','rocket','rocket'])
  assert.deepEqual(faces(6).map(gradeFor),['low','low','low','normal','normal','high'])
  const small=['drumMag','extended','nightSight','silencer','smartLink','scope']
  const large=['bayonet','drumMag','extended','grappleMount','subLauncher','nightSight','subShotgun','silencer','smartLink','scope']
  for(const type of types){
    const long=['shotgun','assault','sniper'].includes(type)
    const options=long?large:['launcher','rocket'].includes(type)?small.map(k=>k==='silencer'?null:k):
      ['bow','crossbow'].includes(type)?[type==='bow'?null:'grappleMount','nightSight','nightSight','smartLink','scope','scope']:small
    assert.deepEqual(faces(options.length).map(n=>rollMod(type,roll(n,1))),options,type)
    const allowed=[...new Set(options.filter(Boolean))]
    if(long){
      assert.deepEqual(faces(6).map(n=>rollMod(type,roll(1,n))),
        ['bayonet','bayonet','bayonet','bayonet','bayonet','hypoBayonet'])
      allowed.push('hypoBayonet')
    }
    assert.deepEqual(modsFor(type).sort(),allowed.sort(),type)
    for(const mod of [...small,...large,'hypoBayonet','shockBayonet','unknown']){
      assert.equal(fits(type,mod),allowed.includes(mod),type+' '+mod)
    }
  }
  assert.equal(typeName('bow'),'Лук')
  assert.equal(typeName('crossbow'),'Арбалет')
})

test('RED Toggle random generation rerolls incompatible results before consuming the naming roll',()=>{
  const bow=randomGun(roll(100,9,2,6,1,1,2,100,1))
  assert.deepEqual([bow.maker,bow.type,bow.grade,bow.mod,bow.pattern],[33,'bow','high','nightSight',29])
  const heavy=randomGun(roll(1,10,5,3,4,3,9,1,26,99))
  assert.deepEqual(heavy,draft({maker:0,type:'rocket',grade:'low',mod:'nightSight',name:'AZ-99'}))
  assert.equal(randomGun(roll(10,9,3,4,1,1,1,1,1)).mod,'grappleMount')
  assert.equal(randomGun(roll(10,6,4,1,6,1,1,1,1)).mod,'hypoBayonet')
})

test('RED Toggle quotes and buys all 240 legal type, quality and part combinations at exact totals',()=>{
  const cost={
    pistol:[20,50,100],heavyPistol:[50,100,500],veryHeavyPistol:[50,100,500],
    smg:[50,100,500],heavySmg:[50,100,500],bow:[50,100,500],crossbow:[50,100,500],
    shotgun:[100,500,1000],assault:[100,500,1000],sniper:[100,500,1000],launcher:[100,500,1000],rocket:[100,500,1000]
  }
  assert.deepEqual(grades,['low','normal','high'])
  assert.deepEqual([...types].sort(),Object.keys(cost).sort())
  let count=0
  for(const type of types)for(const [i,grade] of grades.entries())for(const mod of modsFor(type)){
    const g=draft({type,grade,mod}),h=createRed()
    const base=cost[type][i],addon=['drumMag','nightSight','smartLink','subLauncher','subShotgun'].includes(mod)?500:100
    const total=base+addon
    const quote=gunInfo(g)
    const key=model(type)+'.'+grade,part=mod+'.'+model(type),slot=key+':1'
    assert.deepEqual([quote.weapon.key,quote.part.key,quote.weapon.price,quote.part.price,quote.price],[key,part,base,addon,total])
    assert.equal(quote.category,total>=1000?'Очень дорого':total>=500?'Дорого':'Премиум')
    h.money=total
    h.guns.draft=g
    assert.equal(buyGun(h,g),'',JSON.stringify(g))
    assert.equal(h.money,0)
    assert.equal(h.guns.draft,null)
    assert.deepEqual(h.kit,{[key]:1,[part]:1})
    assert.deepEqual(h.mounts,{[slot]:[mod]})
    assert.deepEqual(h.guns.names[slot],{type,name:g.name,maker:21})
    assert.equal(magazine(h,items.get(key)).limit,quote.mag)
    roundtrip(h)
    count++
  }
  assert.equal(count,240)
  const extended=gunInfo(draft()),drum=gunInfo(draft({mod:'drumMag'}))
  assert.deepEqual([extended.price,extended.category,extended.mag],[200,'Премиум',14])
  assert.deepEqual([drum.price,drum.category,drum.mag],[600,'Дорого',28])
})

test('RED Toggle copy names follow the selected magazine in print and PDF and disappear only with the returned copy',()=>{
  const h=createRed(),weapon=items.get('heavyPistol.normal')
  const original=h.money
  assert.equal(buyGun(h,draft()),'')
  assert.equal(buyGun(h,draft({mod:'drumMag',name:' Второй <тест> '})),'')
  assert.equal(h.money,original-800)
  assert.equal(h.ammo.active[weapon.key],2)
  assert.equal(magazine(h,weapon).limit,28)
  const values={}
  pdfGear(h,calculateRed(h),values,[])
  assert.match(values['Оружие_1'],/Militech Второй <тест> №2/)
  assert.match(values['Оружие_2'],/Militech MK-12 №1/)
  const d=calculateRed(h)
  for(const html of [loadout(h,d,false,'edit'),combatLoadout(h,d),loadout(h,d,false,'print')]){
    assert.match(html,/Militech Второй &lt;тест&gt;/)
    assert.doesNotMatch(html,/<тест>/)
  }
  selectGun(h,weapon,1)
  assert.equal(magazine(h,weapon).limit,14)
  const slot=weapon.key+':2'
  blocked(h,()=>changePurchase(h,weapon.key,-1))
  blocked(h,()=>changePurchase(h,'drumMag.heavyPistol',-1))
  assert.equal(remove(h,slot,'drumMag'),'')
  assert.equal(h.guns.names[slot].name,'Второй <тест>')
  roundtrip(h)
  assert.equal(changePurchase(h,weapon.key,-1),'')
  assert.equal(h.guns.names[slot],undefined)
  assert.equal(h.guns.names[weapon.key+':1'].name,'MK-12')
  assert.equal(changePurchase(h,'drumMag.heavyPistol',-1),'')
  assert.equal(h.money,original-200)
  assert.equal(changePurchase(h,weapon.key,1),'')
  assert.equal(h.guns.names[slot],undefined)
  roundtrip(h)
})

test('RED Toggle bows cannot acquire a crossbow grapple by swapping parts or importing a forged save',()=>{
  const h=createRed()
  assert.equal(buyGun(h,draft({type:'bow',mod:'scope'})),'')
  assert.equal(buyGun(h,draft({type:'crossbow',mod:'grappleMount'})),'')
  const bow='bow.normal:1',crossbow='bow.normal:2'
  assert.equal(remove(h,crossbow,'grappleMount'),'')
  const equip=slot=>changeMount(h,{dataset:{value:slot},closest:()=>({querySelector:()=>({value:'grappleMount'})})},kitItem)
  blocked(h,()=>equip(bow))
  assert.ok(mountOptions(h,items.get('bow.normal'),bow,false).choices.find(x=>x.id==='grappleMount').blocked)
  const bad=structuredClone(h)
  bad.mounts[bow].push('grappleMount')
  assert.throws(()=>readRed(bad),/Cyberpunk RED/)
  assert.equal(equip(crossbow),'')
  roundtrip(h)
})

test('RED Toggle failure on the weapon or part leaves the whole draft, cash, previous copy and ammunition unchanged',()=>{
  const h=createRed()
  assert.equal(buyGun(h,draft()),'')
  assert.equal(changePurchase(h,'basic.heavy',1),'')
  assert.equal(reload(h,items.get('heavyPistol.normal'),'basic.heavy'),'')
  h.guns.draft=draft({mod:'drumMag'})
  for(const cash of [0,99,100,599]){
    h.money=cash
    blocked(h,()=>buyGun(h,h.guns.draft))
    roundtrip(h)
  }
  h.money=5000
  h.kit['drumMag.heavyPistol']=999
  blocked(h,()=>buyGun(h,h.guns.draft))
})

test('RED Toggle draft and slot validation reject invalid indices, encodings, mismatched parts, model types and names',()=>{
  const h=createRed(),legacy=structuredClone(h)
  delete legacy.guns
  assert.deepEqual(readRed(legacy),h)
  assert.equal(buyGun(h,draft()),'')
  h.guns.draft=draft({name:'<test> "Москва"'})
  assert.match(gunView(h),/&lt;test&gt; &quot;Москва&quot;/)
  roundtrip(h)
  for(const patch of [{maker:-1},{maker:34},{maker:2.5},{pattern:30},{pattern:'0'},{grade:'medium'},
    {type:'constructor'},{type:'bow',mod:'grappleMount'},{type:'launcher',mod:'silencer'},
    {mod:'hypoBayonet'},{mod:'bogus'},{name:''},{name:'  '},{name:'ABC\n123'},{name:'x'.repeat(91)}]){
    const invalid=draft(patch)
    blocked(h,()=>buyGun(h,invalid))
    assert.throws(()=>readRed({...h,guns:{...h.guns,draft:invalid}}),/Тоггла/)
  }
  const slot='heavyPistol.normal:1',name=h.guns.names[slot]
  const bad=names=>assert.throws(()=>readGuns({draft:null,names},h.kit),/Тоггла/)
  for(const key of ['heavyPistol.normal:01','heavyPistol.normal:0','heavyPistol.normal:2',slot+':sub',
    'heavyPistol.normal:1.0','heavyPistol.normal:1e0','pistol.low:1','constructor'])bad({[key]:name})
  for(const patch of [{maker:100},{name:' '},{name:'A\tB'},{type:'pistol'},{type:'constructor'}])bad({[slot]:{...name,...patch}})
  for(const raw of [null,[],{},{draft:1,names:{}},{draft:null,names:[]}]){
    assert.throws(()=>readGuns(raw),/Тоггла/)
  }
})

test('RED Toggle normalizes a pasted Tab before the draft can be saved or purchased',()=>{
  const h=createRed()
  h.guns.draft=draft()
  let saved
  const edit=value=>changeGun(h,{}, {dataset:{redGun:'name'},value},{
    done:()=>{saved=readRed(JSON.parse(JSON.stringify(h)))}
  })
  edit('  Night\tCity  ')
  assert.equal(saved.guns.draft.name,'Night City')
  edit('\t')
  assert.deepEqual(h,saved)
  assert.equal(buyGun(h,h.guns.draft),'')
  assert.equal(h.guns.names['heavyPistol.normal:1'].name,'Night City')
  roundtrip(h)
})

test('RED Toggle manual dice prompt for secondary choices, reroll forbidden parts and preserve draft on cancel',()=>{
  const h=createRed()
  h.guns.draft=draft()
  const g=h.guns.draft
  const manual=(op,...steps)=>{
    changeGun(h,{}, {dataset:{value:op}},{
      askDice:(_,groups,done)=>{
        const [sides,face]=steps.shift()
        assert.deepEqual(groups,[{count:1,sides}])
        if(face!==undefined)done(roll(face),true)
      },
      done:()=>{}
    })
    assert.deepEqual(steps,[])
  }
  manual('type',[10,9],[6])
  assert.equal(g.type,'heavyPistol')
  manual('type',[10,9],[6,2])
  assert.equal(g.type,'bow')
  assert.ok(fits(g.type,g.mod))
  manual('mod',[6,1],[6,6])
  assert.equal(g.mod,'scope')
  manual('type',[10,10],[6,4])
  assert.equal(g.type,'launcher')
  manual('mod',[6,4],[6,2])
  assert.equal(g.mod,'extended')
  manual('type',[10,7])
  manual('mod',[10,1],[6,6])
  assert.equal(g.mod,'hypoBayonet')
  manual('maker',[100,100])
  manual('pattern',[100,100])
  manual('grade',[6,6])
  assert.deepEqual([g.maker,g.pattern,g.grade],[33,29,'high'])
  roundtrip(h)
})
