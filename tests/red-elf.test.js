import test from 'node:test'
import assert from 'node:assert/strict'
import {createRed,calculateRed,readRed} from '../red.js'
import {readElf,elfAction,elfInfo,elfSkills,elfItems,elfAccess} from '../red-elf.js'
import {changeElf,elfView} from '../red-elf-views.js'

const run=(h,...args)=>elfAction(h,calculateRed(h),...args)
const ok=(h,...args)=>assert.equal(run(h,...args),'',String(args))
function blocked(h,...args){
  const before=structuredClone(h)
  assert.ok(run(h,...args))
  assert.deepEqual(h,before)
}
function hero(){
  const h=createRed()
  ok(h,'text','name','Лириэль')
  ok(h,'example')
  ok(h,'start')
  return h
}
const roundtrip=h=>assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
const click=(h,value,tools,values={})=>changeElf(h,calculateRed(h),{
  dataset:{value},closest:()=>({querySelector:selector=>({value:values[selector.split('"')[1]]})})
},tools)

test('RED ELO starts as an optional sheet, migrates older saves and enforces the separate 50/60 budget',()=>{
  const h=createRed()
  const old=structuredClone(h)
  delete old.elf
  assert.deepEqual(readRed(old),h)
  assert.equal(elfView(h,calculateRed(h),true),'')
  assert.equal(Object.keys(elfSkills).length,22)
  assert.equal(Object.keys(elfItems).length,14)
  assert.equal(Object.keys(h.elf.stats).length,9)
  assert.equal(h.elf.stats.УДЧ,undefined)
  assert.equal(elfInfo(h.elf).skillPoints,0)
  assert.equal(h.elf.skills.elvish,4)
  blocked(h,'skill','elvish',3)
  blocked(h,'stat','СКО',2)
  blocked(h,'stat','УДЧ',6)
  blocked(h,'skill','dodge',7)
  ok(h,'skill','aid',6)
  assert.equal(elfInfo(h.elf).skillPoints,12)
  blocked(h,'example')
  blocked(h,'start')
  ok(h,'skill','aid',0)
  ok(h,'example')
  blocked(h,'stat','СКО',7)
  blocked(h,'skill','animals',1)
  blocked(h,'start')
  changeElf(h,calculateRed(h),{dataset:{redElf:'text:name'},value:'Лириэль'},{done:message=>assert.equal(message,'')})
  ok(h,'start')
  assert.equal(h.elf.gp,200)
  assert.equal(elfInfo(h.elf).bases.ride,h.elf.stats.ЭМП)
  assert.equal(elfInfo(h.elf).bases.animals,h.elf.stats.ЭМП)
  blocked(h,'text','name',' ')
  blocked(h,'skill','aid',0)
  roundtrip(h)
})

test('RED ELO grants titles after three stat ranks, validates double and paired upgrades, and caps rank at ten',()=>{
  const h=hero()
  const original=structuredClone(h.elf.stats)
  blocked(h,'rank',['melee'])
  for(const key of ['РЕФ','РЕФ','ЛВК'])ok(h,'rank',[key])
  assert.equal(elfInfo(h.elf).title,'Лучник-Мастер')
  ok(h,'undo')
  ok(h,'undo')
  ok(h,'rank',['ВОЛЯ'])
  ok(h,'rank',['ЛВК'])
  assert.equal(elfInfo(h.elf).title,'Путник')
  for(const step of [['РЕФ'],['wild'],['wild','wild'],['wild','melee'],['bow','dodge']])blocked(h,'rank',step)
  ok(h,'rank',['bow'])
  ok(h,'rank',['bow'])
  blocked(h,'rank',['bow'])
  for(const step of [['sail','animals'],['craft','music'],['aid'],['melee'],['dodge']])ok(h,'rank',step)
  const r=elfInfo(h.elf)
  assert.equal(r.rank,10)
  assert.equal(r.levels.bow,10)
  assert.equal(r.levels.aid,5)
  assert.equal(r.levels.sail,2)
  assert.deepEqual(h.elf.stats,original)
  blocked(h,'rank',['dodge'])
  roundtrip(h)
})

test('RED ELO gold, loot, worn armor and healing stay isolated from the RED character',()=>{
  const h=hero()
  const before=structuredClone(h)
  ok(h,'buy','mail',1)
  ok(h,'armor','mail')
  ok(h,'buy','herbs',2)
  blocked(h,'buy','arrow',1)
  ok(h,'loot','long',2)
  const r=elfInfo(h.elf)
  assert.equal(r.effective.СКО,r.stats.СКО-2)
  assert.equal(r.bases.bow,11)
  assert.match(elfView(h,calculateRed(h)),/3к6 · СКА 2/)
  ok(h,'zone','',true)
  ok(h,'hit','',22)
  assert.equal(elfInfo(h.elf).penalty,2)
  blocked(h,'rest')
  blocked(h,'herbs')
  ok(h,'zone','',false)
  ok(h,'herbs')
  assert.equal(h.elf.damage,11)
  assert.equal(h.elf.kit.herbs,1)
  ok(h,'rest')
  assert.equal(h.elf.damage,0)
  ok(h,'discard','mail',1)
  assert.equal(h.elf.armor,'')
  assert.deepEqual({...h,elf:before.elf},before)
  roundtrip(h)
})

test('RED ELO death charges once, leaves miasma, and applies resurrection sickness on insufficient gold',()=>{
  const h=hero()
  ok(h,'text','camp','Восток')
  ok(h,'zone','',true)
  ok(h,'hit','',40)
  assert.equal(h.elf.gp,200)
  assert.equal(h.elf.miasma,false)
  assert.equal(h.elf.camp,'Восток')
  assert.equal(elfInfo(h.elf).effective.СКО,1)
  blocked(h,'hit','',1)
  blocked(h,'rank',['ТЕЛО'])
  blocked(h,'revive','',41)
  blocked(h,'cure')
  roundtrip(h)
  ok(h,'revive','',25)
  ok(h,'exchange','',18)
  assert.equal(h.money,2550-18)
  ok(h,'cure')
  assert.equal(h.elf.gp,0)
  assert.equal(elfInfo(h.elf).effective.СКО,6)
  blocked(h,'cure')
  ok(h,'gain','',2001)
  ok(h,'hit','',50)
  assert.equal(h.elf.gp,1)
  assert.equal(h.elf.sick,false)
  blocked(h,'hit','',1)
  roundtrip(h)
})

test('RED ELO monthly access checks paid lifestyle before charging RED and validates gold amounts',()=>{
  const h=hero()
  assert.equal(elfAccess(h,calculateRed(h)).paid,false)
  ok(h,'subscribe')
  blocked(h,'subscribe')
  assert.equal(h.money,2530)
  h.housing.month++
  h.housing.paidLife='prepack'
  assert.equal(elfAccess(h,calculateRed(h)).included,true)
  blocked(h,'subscribe')
  blocked(h,'pay','',201)
  blocked(h,'gain','',1e9)
  for(const n of [0,-5,1.5,2531,Infinity,NaN])blocked(h,'exchange','',n)
  roundtrip(h)
})

test('RED ELO rolls ignore RED luck and wounds, consume an arrow only after a completed check and permit separate damage',()=>{
  const h=hero()
  h.damage=25
  ok(h,'buy','bow',1)
  ok(h,'buy','arrow',1)
  let result='',refresh=0
  const tools={done:()=>refresh++,show:(_,html)=>{result=html},askDice:()=>{}}
  click(h,'strike:arrow',tools)
  assert.equal(h.elf.kit.arrow,1)
  let calls=0
  tools.askDice=(_,groups,done,luck)=>{
    assert.ok(!luck)
    assert.equal(groups[0].sides,10)
    calls++
    if(calls===1)done(()=>10,true)
    else done(()=>5)
  }
  click(h,'strike:arrow',tools)
  assert.equal(calls,2)
  assert.match(result,/<b>28<\/b>/)
  assert.equal(refresh,1)
  assert.equal(h.elf.kit.arrow,undefined)
  assert.equal(h.spentLuck,0)
  tools.askDice=(_,groups,done)=>done(()=>3)
  click(h,'damage:arrow',tools)
  assert.match(result,/<b>12<\/b>/)
  roundtrip(h)
})

test('RED ELO import rejects fabricated progression, inventories, future payments and inconsistent drafts',()=>{
  const h=hero()
  for(const change of [
    {steps:[['constructor']]},{steps:[['ТЕЛО'],['ТЕЛО'],['ТЕЛО'],['dodge','brawl']]},
    {steps:Array(4).fill(['РЕФ'])},{stats:{...h.elf.stats,ИНТ:2}},{skills:{...h.elf.skills,aid:4}},
    {gp:-1},{gp:0.25},{paidMonth:2},{ready:false,gp:100},{kit:{bow:0}},{kit:{constructor:1}},
    {armor:'mail'},{sick:1},{miasma:true,damage:40},{damage:41},{notes:'a'.repeat(1601)}
  ])assert.throws(()=>readRed({...h,elf:{...h.elf,...change}}),/Elflines/)
  assert.throws(()=>readElf(null),/Elflines/)
  assert.throws(()=>readElf([]),/Elflines/)
})

test('RED ELO play and print escape names, camp and notes, with no form fields on paper',()=>{
  const h=hero()
  for(const key of ['name','guild','camp','notes'])ok(h,'text',key,'<img src=x onerror=alert()>')
  ok(h,'buy','bow',1)
  const d=calculateRed(h)
  const printed=elfView(h,d,true)
  assert.match(printed,/Лук ×1/)
  assert.doesNotMatch(printed,/<input|<button|<select|<textarea/)
  for(const html of [printed,elfView(h,d)]){
    assert.doesNotMatch(html,/<img|undefined|NaN/)
    assert.match(html,/&lt;img/)
  }
  roundtrip(h)
})
