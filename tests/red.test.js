import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {createHero} from '../rules.js'
import {createPF} from '../pf2.js'
import {importFile,readNative} from '../lss.js'
import {library,systemSwitch} from '../views.js'
import {systems} from '../pf2-views.js'
import {createRed,calculateRed,redCheck,roles,skills,stats} from '../red.js'
import {editor,emptySystem,summary,sheet,sheetNav} from '../red-views.js'
import {prepareRedGuide} from '../red-guide.js'
import {referenceRows} from '../views.js'
import {market,items} from '../red-market.js'
import {changePurchase,takeHit} from '../red-gear.js'
import {shop} from '../red-gear-views.js'

test('RED starts with the mandatory levels and free language, charges double skills correctly',()=>{
  const h=createRed()
  assert.equal(Object.keys(roles).length,10)
  assert.equal(Object.keys(stats).length,10)
  assert.equal(Object.keys(h.skills).length,skills.length)
  assert.equal(h.rank,4)
  assert.equal(h.skills['Язык (культурные корни)'],4)
  assert.equal(calculateRed(h).skillPoints,26)
  h.stats.ИНТ=8
  h.skills['Язык (культурные корни)']=5
  h.skills['Автоогонь']=3
  const d=calculateRed(h)
  assert.equal(d.skillPoints,33)
  assert.equal(d.statPoints,62)
  assert.equal(d.bases['Автоогонь'],9)
  assert.equal(d.bases['Восприятие'],10)
})
test('RED wounds use the strict rounded half threshold and empathy follows humanity',()=>{
  const h=createRed()
  h.stats.ТЕЛО=7
  h.loss=21
  h.damage=22
  const d=calculateRed(h)
  assert.equal(d.hp,45)
  assert.equal(d.threshold,23)
  assert.equal(d.penalty,0)
  assert.equal(d.humanity,39)
  assert.equal(d.effective.ЭМП,3)
  assert.equal(d.bases['Общение'],5)
  h.damage++
  assert.equal(calculateRed(h).penalty,2)
  h.damage=45
  assert.equal(calculateRed(h).penalty,4)
  assert.equal(calculateRed(h).effective.СКО,1)
  assert.equal(h.stats.ЭМП,6)
})
test('one additional d10 at most for RED critical checks',()=>{
  let count=0
  const roll=n=>{count++;assert.equal(n,10);return 10}
  assert.equal(redCheck(8,2,6,roll).total,12)
  assert.equal(count,0)
  assert.equal(redCheck(8,2,10,roll).total,26)
  assert.equal(redCheck(8,0,1,roll).total,-1)
  assert.equal(count,2)
})
test('RED save data round trips and malformed files cannot become D&D saves or inject markup',()=>{
  const h=createRed()
  h.name='<script>bad()</script>'
  h.notes='</textarea><img src=x>'
  h.role='fixer'
  h.loss=32
  h.skills['Автоогонь']=6
  assert.deepEqual(importFile(JSON.stringify(h)),{native:true,hero:h})
  assert.deepEqual(readNative({...h,job:0,refs:[]}),h)
  for(const patch of [{version:2},{role:'__proto__'},{rank:0},{stats:{}},{stats:{...h.stats,ИНТ:2.5}},
    {skills:{...h.skills,Атлетика:1}},{skills:[]},{damage:1000},{notes:{}},{portrait:'https://example.org/x'}]){
    assert.throws(()=>importFile(JSON.stringify({...h,...patch})),/Cyberpunk RED/)
  }
  const d=calculateRed(h)
  for(const step of [0,1,2,3,4,5,8]){
    const html=editor(h,d,{step})
    assert.doesNotMatch(html,/<script>|<img src=x>|undefined|NaN/)
  }
  assert.doesNotMatch(summary(h,d),/<script>/)
  assert.doesNotMatch(sheet(h,d,true),/<input|<button|<textarea|<img src=x>|<script>/)
  for(const [,key] of sheetNav(h,d).matchAll(/data-value="(\w+)"/g))assert.ok(sheet(h,d).includes('data-part="'+key+'"'))
})
test('system picker, creation, reference and library support RED alongside both existing systems',()=>{
  assert.match(systems('pf2e'),/data-action="switchSystem" data-value="red"/)
  assert.match(systems(),/data-action="createRed"/)
  assert.match(systems(),/data-action="redTemplate"/)
  assert.doesNotMatch(systems('red'),/data-action="redTemplate"/)
  assert.match(systemSwitch('red'),/Cyberpunk RED/)
  assert.match(emptySystem(),/data-action="createRed"/)
  assert.doesNotMatch(emptySystem(),/data-action="resumeHero"/)
  assert.match(emptySystem(createRed()),/resumeHero.*createRed.*redTemplate.*import.*refType/s)
  assert.match(referenceRows([...prepareRedGuide().book.values()].filter(e=>e.type===0),new Set()),/Харизматическое влияние/)
  const all=[['red',createRed()],['pf',createPF()],['dnd',createHero()]]
  const html=library(all,'red')
  assert.match(html,/Cyberpunk RED · Рокербой · ранг 4/)
  assert.match(html,/D&amp;D 5e24/)
  assert.match(html,/PF2e/)
  assert.doesNotMatch(html,/undefined/)
  assert.doesNotMatch(library(all,'red',false,'Cyberpunk RED'),/data-action="load" data-value="(dnd|pf)"/)
})
test('RED code and art ship in the offline, Android and desktop asset lists',()=>{
  const read=file=>readFileSync(new URL('../'+file,import.meta.url),'utf8')
  const manifest=read('sw.js').split('const files=[')[1].split(']')[0]
  const android=read('android/build.gradle')
  const modules=readdirSync(new URL('../',import.meta.url)).filter(file=>/^red(-.*)?\.(js|css)$/.test(file))
  for(const file of [...modules,'local-file.js','assets/pdf-lib.js','assets/red-sheet.pdf','assets/red-mark.svg','assets/red-body.svg','assets/red-loadout.svg','assets/red-city.webp','assets/dnd-system.webp','assets/pf2-system.webp']){
    assert.ok(manifest.includes("'"+file+"'"),file)
    const pattern=file.startsWith('assets/')?'assets/*':file.replace(/^red-.*\./,'red-*.')
    assert.ok(android.includes("'"+pattern+"'"),file)
    if(file.endsWith('.css'))assert.ok(read('index.html').includes('href="./'+file+'"'),file)
  }
})

function buy(h,...keys){
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
function blocked(h,key,delta=1){
  const before=structuredClone(h)
  assert.ok(changePurchase(h,key,delta),key)
  assert.deepEqual(h,before)
}
test('RED market variants have unique keys and prices, and a useful search entry',()=>{
  assert.equal(items.size,market.flatMap(row=>row.choices).length)
  // Все варианты раздела приспособлений видны при наличии всех базовых моделей.
  const h=createRed()
  h.money=100000
  for(const item of items.values())if(item.section==='weapon'&&item.caliber&&item.key.endsWith('.normal'))buy(h,item.key)
  const d=calculateRed(h)
  const shops=[false,true].map(cyber=>{
    const home=shop(h,d,cyber)
    assert.doesNotMatch(home,/data-product=/)
    return [...home.matchAll(/data-action="redBrowse" data-value="(\w+)"/g)]
      .map(([,id])=>shop(h,d,cyber,false,id)).join('')
  })
  for(const [key,item] of items){
    if(key==='rockerStones')assert.equal(item.price,0)
    else assert.ok(item.price>0,key)
    if(item.skill)assert.ok(Number.isInteger(d.bases[item.skill]))
    if(item.cyber)assert.ok(Number.isInteger(item.loss))
    assert.ok(shops[Number(item.cyber)].includes('"'+key+'"'),key)
  }
  assert.equal(items.get('heavyPistol.high').price,500)
  assert.equal(items.get('basic.heavy').pack,10)
  assert.equal(items.get('piercing.grenade').pack,1)
  assert.equal(items.has('basic.rocket'),false)
})
test('RED style credit stays restricted, including split payments and refunds in a different order',()=>{
  const h=createRed()
  buy(h,'agent','business.g2','tattoo','tattoo','tattoo')
  assert.equal(h.money,2450)
  assert.equal(calculateRed(h).gear.styleLeft,0)
  assert.equal(calculateRed(h).bases['Гардероб и стиль'],8)
  buy(h,'urban.g2')
  assert.equal(h.money,2350)
  assert.equal(changePurchase(h,'business.g2',-1),'')
  assert.equal(h.money,2450)
  assert.equal(calculateRed(h).gear.styleLeft,400)
  blocked(h,'cryo')
  blocked(h,'__proto__')
  blocked(h,'rifle',-1)
  assert.deepEqual(readNative(h),h)
})
test('RED armor uses the worst penalty once and ablates all layers only in the hit zone',()=>{
  const h=createRed()
  buy(h,'lightJack.head','mediumJack.body','subdermal','shield')
  blocked(h,'heavyJack.body')
  let d=calculateRed(h)
  assert.equal(d.effective.РЕФ,4)
  assert.equal(d.bases['Уклонение'],6)
  assert.equal(d.gear.sp.body,12)
  assert.equal(takeHit(h,'body',12,'normal').wear,0)
  assert.deepEqual(takeHit(h,'head',7,'melee'),{absorbed:6,damage:2,wear:1})
  assert.deepEqual(h.wear,{body:0,head:1,skinHead:1,skinBody:0,shield:0,plateHead:0,plateBody:0})
  assert.equal(takeHit(h,'body',15,'piercing').damage,3)
  assert.equal(takeHit(h,'body',5,'direct').damage,5)
  assert.equal(takeHit(h,'shield',60,'normal').damage,0)
  assert.equal(takeHit(h,'shield',7,'normal'),undefined)
  assert.equal(h.damage,10)
  assert.deepEqual(calculateRed(h).gear.sp,{body:10,head:10,shield:0})
  assert.equal(changePurchase(h,'lightJack.head',-1),'')
  buy(h,'flak.head')
  d=calculateRed(h)
  assert.equal(d.effective.ЛВК,2)
  assert.equal(h.wear.skinHead,1)
  assert.equal(d.gear.sp.head,15)
  assert.deepEqual(importFile(JSON.stringify(h)).hero,h)
})
test('RED paired cyberoptics require both eyes, charge both halves and occupy slots on both',()=>{
  const h=createRed()
  buy(h,'eye.eyeL')
  blocked(h,'night.eyeL-eyeR')
  buy(h,'eye.eyeR','night.eyeL-eyeR','virtuality.eyeL-eyeR')
  const d=calculateRed(h)
  assert.equal(d.humanity,36)
  assert.equal(d.effective.ЭМП,3)
  assert.equal(d.gear.limitLoss,12)
  assert.equal(d.gear.used.eyeL,3)
  assert.equal(d.gear.used.eyeR,3)
  assert.equal(h.money,1150)
  blocked(h,'micro.eyeL')
  blocked(h,'eye.eyeR',-1)
  blocked(h,'eye.eye1')
  assert.deepEqual(readNative(h),h)
})
test('RED mortal wounds cannot increase armored movement and direct HP damage bypasses the helmet',()=>{
  const h=createRed()
  h.stats.СКО=4
  buy(h,'flak.head')
  assert.equal(calculateRed(h).effective.СКО,0)
  assert.deepEqual(takeHit(h,'head',5,'direct'),{absorbed:0,damage:5,wear:0})
  assert.equal(h.wear.head,0)
  h.damage=40
  assert.equal(calculateRed(h).effective.СКО,0)
})
test('RED subdermal grip occupies one slot in the arm and another in the neural link',()=>{
  const h=createRed()
  h.money=5000
  blocked(h,'grip.armL')
  buy(h,'link','grip.armL','plugs','plugs','plugs','plugs')
  assert.equal(calculateRed(h).gear.used.neural,5)
  blocked(h,'grip.armR')
  blocked(h,'claws.armL')
  blocked(h,'link',-1)
  buy(h,'arm.armL','claws.armL')
  assert.equal(calculateRed(h).gear.used.armL,2)
})
test('RED shop displays negative humanity and the sheet totals ammunition across packs',()=>{
  const h=createRed()
  h.loss=53
  buy(h,'link','basic.medium','basic.medium')
  assert.doesNotMatch(shop(h,calculateRed(h),true),/киберпсихоза/)
  buy(h,'plugs')
  const d=calculateRed(h)
  assert.match(shop(h,d,true),/киберпсихоза/)
  assert.match(sheet(h,d,true),/20 шт. всего/)
  assert.equal(d.effective.ЭМП,0)
})
test('RED neural dependencies, chip pricing and non-stacking effects survive save cycles',()=>{
  const h=createRed()
  h.money=30000
  blocked(h,'sandevistan')
  buy(h,'link','sandevistan','socket','skillChip.Автоогонь')
  blocked(h,'kerenzikov')
  blocked(h,'socket',-1)
  blocked(h,'link',-1)
  blocked(h,'pain')
  assert.equal(h.money,27500)
  assert.equal(calculateRed(h).bases['Автоогонь'],9)
  assert.equal(calculateRed(h).skillPoints,26)
  h.skills['Автоогонь']=5
  assert.equal(calculateRed(h).bases['Автоогонь'],11)
  buy(h,'socket','pain','binders','binders')
  h.damage=21
  assert.equal(calculateRed(h).penalty,0)
  assert.equal(calculateRed(h).bases['Сопротивление пыткам/наркотикам'],8)
  buy(h,'plugs','plugs')
  blocked(h,'plugs')
  h.damage=40
  assert.equal(calculateRed(h).penalty,4)
  assert.deepEqual(readNative(h),h)
})
test('RED limb mounts, flesh options, body modifiers and frame dependencies are enforced',()=>{
  const h=createRed()
  h.money=30000
  blocked(h,'arm.arm3')
  blocked(h,'sigma')
  buy(h,'claws.armL')
  blocked(h,'chrome.armL')
  blocked(h,'toolHand.armL')
  buy(h,'arm.armL','chrome.armL','armDeck.armL')
  blocked(h,'scratch.armL')
  buy(h,'muscle')
  assert.equal(calculateRed(h).hp,45)
  buy(h,'sigma')
  assert.equal(calculateRed(h).hp,55)
  assert.equal(calculateRed(h).effective.ТЕЛО,12)
  blocked(h,'muscle',-1)
  h.damage=54
  assert.equal(changePurchase(h,'sigma',-1),'')
  assert.equal(h.damage,45)
  assert.deepEqual(readNative(h),h)
})
test('RED legacy text, money and loss are preserved and invalid equipment is rejected',()=>{
  const h=createRed()
  h.loss=12
  h.money=350
  h.weapons='Пистолет'
  h.implants='Памятка'
  const {kit,wear,portraitHidden,...old}=h
  assert.deepEqual(readNative(old),h)
  buy(h,'pistol.normal','eye.eyeL')
  assert.equal(calculateRed(h).humanity,41)
  assert.equal(h.weapons,old.weapons)
  for(const patch of [{kit:{bogus:1}},{kit:{agent:0}},{kit:{agent:1.5}},{kit:{pain:1}},
    {kit:{'lightJack.head':2}},{wear:{...wear,head:1}},{wear:null}]){
    assert.throws(()=>readNative({...h,...patch}),/Cyberpunk RED/)
  }
  const html=sheet(h,calculateRed(h),true)
  assert.match(html,/Средний пистолет/)
  assert.match(html,/Левый глаз/)
  assert.doesNotMatch(html,/<input|<button|<textarea|undefined|NaN/)
})
