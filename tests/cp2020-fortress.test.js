import test from 'node:test'
import assert from 'node:assert/strict'
import {side,address,tileLabel,newFortress,quickFortress,editCell,readFortress,fortressStats} from '../cp2020-fortress.js'

const warningText=f=>fortressStats(f).warnings.join('\n')
const file=(slot=1)=>({slot,type:0,title:''})
const guard=(id='net-shield',slot=1,pos=0,power=null)=>({slot,pos,id,power})

test('CP2020 fortress layouts cover A1 to T20 with four memories, one gate and one terminal per CPU',()=>{
  assert.equal(side,20)
  assert.deepEqual([0,19,20,399].map(address),['A1','T1','A2','T20'])
  for(const cpu of [1,2,3,4,5,6,7]){
    const f=newFortress(cpu),s=fortressStats(f)
    assert.equal(f.cells.length,400)
    assert.equal(f.cells.filter(n=>n==='cpu').length,cpu)
    for(let i=1;i<=4*cpu;i++)assert.equal(f.cells.filter(n=>n==='m'+i).length,1)
    assert.equal(s.int,cpu*3)
    assert.equal(s.ai,cpu>=4)
    assert.deepEqual(s.used,Array(4*cpu).fill(0))
    assert.equal(s.capacity,40*cpu)
    assert.deepEqual(s.gates.map(i=>f.cells[i]),Array(cpu).fill('g2'))
    assert.equal(s.terminals.length,cpu)
    assert.equal(s.price,cpu*10000)
    assert.deepEqual(s.warnings,[])
    assert.deepEqual(readFortress(JSON.parse(JSON.stringify(f))),f)
  }
  for(const n of [0,8,'1',true,1.3,NaN,null])assert.throws(()=>newFortress(n))
  assert.match(tileLabel('m28'),/28/)
  assert.match(tileLabel('g10'),/10/)
})

test('CP2020 quick generation follows both extremes of the printed dice tables, including the AI threshold',()=>{
  const low=quickFortress(()=>1),high=quickFortress(sides=>sides)
  for(const f of [low,high])assert.deepEqual(readFortress(f),f)
  assert.equal(low.cpu,1)
  assert.equal(low.wall,1)
  assert.equal(low.cells.filter(n=>n==='g1').length,1)
  assert.deepEqual(low.skills.map(s=>s.level),[5,5,5,5,5])
  assert.deepEqual(low.files,Array.from({length:8},(_,i)=>file(1+Math.floor(i/2))))
  assert.deepEqual(low.virtuals,[])
  assert.deepEqual(low.guards.map(g=>g.id),['net-watchdog','net-watchdog'])
  assert.deepEqual(fortressStats(low).used,[7,7,2,2])
  assert.equal(fortressStats(low).price,12720)
  assert.equal(low.cells.filter(n=>n==='mic').length,1)
  assert.equal(high.cpu,6)
  assert.equal(high.wall,9)
  assert.equal(high.cells.filter(n=>n==='g9').length,6)
  assert.deepEqual(high.ai,[5,4,5])
  assert.equal(high.files.length,48)
  assert.ok(high.files.every(f=>f.type===5))
  assert.deepEqual(high.virtuals,[{slot:1,type:5,quality:5}])
  assert.equal(high.guards.length,12)
  assert.ok(high.guards.every(g=>g.id==='net-hellhound'&&high.cells[g.pos]==='m'+g.slot))
  assert.equal(high.cells.filter(n=>n==='arm').length,6)
  const s=fortressStats(high)
  assert.equal(s.mu,280)
  assert.equal(s.price,50229000)
  assert.match(warningText(high),/10 MU/)
  for(const value of [0,7,'5',1.5,NaN])assert.throws(()=>quickFortress(()=>value))
  assert.throws(()=>quickFortress(sides=>sides===10?11:1))
})

test('CP2020 quick generation rolls each gate and each guard independently, keeping unusual Killer powers',()=>{
  const rolls=[2,4,1,6,1,2,3,4,5,...Array(16).fill(2),4,6]
  const guards=[[4,4],[5,1,3],[6,2,6],[5,3],[6,6],[7,4],[8,5],[9,4]]
  const queue=rolls.map(n=>[6,n])
  for(const [kind,n,power] of guards){
    queue.push([10,kind],[6,n])
    if(power)queue.push([6,power])
  }
  queue.push([6,2],[10,3],[10,9])
  const f=quickFortress(sides=>{
    const [expected,value]=queue.shift()
    assert.equal(sides,expected)
    return value
  })
  assert.deepEqual(queue,[])
  assert.deepEqual(readFortress(f),f)
  assert.equal(f.wall,4)
  assert.deepEqual(fortressStats(f).gates.map(i=>f.cells[i]),['g2','g5'])
  assert.deepEqual(f.skills.map(s=>s.level),[5,6,7,8,9])
  assert.deepEqual(f.guards.map(g=>g.id),['net-bloodhound','net-killer-iv','net-killer-vi','net-manticore',
    'net-aardvark','net-virus-15','net-deckcrash','net-knockout'])
  assert.deepEqual(f.guards.map(g=>g.power),[null,3,6,null,null,null,null,null])
  assert.equal(f.cells.filter(n=>n==='terminal').length,3)
  assert.equal(f.cells.filter(n=>n==='lift').length,1)
  assert.match(warningText(f),/Силой 3/)
  assert.equal(fortressStats(f).costs.Программы,700+1480+880+1000+590+600+6250)
})

test('CP2020 fortress budget charges upgrades and additional gates, terminals, skills, programs and realism once',()=>{
  let f=newFortress(2)
  f.wall=5
  f=editCell(f,f.cells.indexOf('g2'),'g5')
  f=editCell(f,f.cells.indexOf('wall'),'g4')
  f=editCell(f,399,'terminal')
  f.skills=[{name:'Язык',level:4},{name:'Физика',level:10}]
  f.guards=[guard('net-shield',3,399),guard('net-killer-ii',4,0,2)]
  f.virtuals=[{slot:1,type:2,quality:5}]
  const saved=structuredClone(f)
  const s=fortressStats(f)
  assert.deepEqual(s.costs,{'ЦП':20000,'Стена':3000,'Врата':7000,'Терминалы':5000,
    'Навыки':1000,'Виртуальности':500000,'Программы':1470})
  assert.equal(s.price,537470)
  assert.equal(s.used[0],10)
  assert.equal(s.used[1]+s.used[4],10)
  assert.deepEqual(s.used.slice(2,4),[1,5])
  assert.equal(s.mu,26)
  assert.deepEqual(f,saved)
})

test('CP2020 wall checks distinguish a breach, a closed gate and a missing gate from a detached memory',()=>{
  const f=newFortress(1),p=f.cells.indexOf('g2')
  const noGate=editCell(f,p,'wall')
  assert.match(warningText(noGate),/врата/i)
  assert.doesNotMatch(warningText(noGate),/не замкнута/)
  const hole=editCell(f,p,'')
  assert.match(warningText(hole),/не замкнута/)
  assert.deepEqual(fortressStats(editCell(hole,p,'g10')).warnings,[])
  const second=editCell(f,f.cells.indexOf('wall')+2,'camera')
  assert.match(warningText(second),/не замкнута/)
  assert.match(warningText(editCell(f,399,'g2')),/между стенами/)
  const detached=editCell(f,0,f.cells.indexOf('m1'))
  assert.match(warningText(detached),/A1/)
  assert.match(warningText(detached),/не замкнута/)
  assert.equal(f.cells[0],'')
  assert.equal(f.cells[p],'g2')
  assert.equal(readFortress(detached).cells[0],'m1')
})

test('CP2020 virtual spaces can span adjacent memory, files and guards cannot spill into spare modules',()=>{
  const f=newFortress(1)
  f.files=Array.from({length:5},()=>file(1))
  f.guards=[guard('net-killer-iv',1,399)]
  f.virtuals=[{slot:1,type:3,quality:1}]
  assert.deepEqual(fortressStats(f).used,[10,8,0,0])
  assert.equal(warningText(f),'')
  f.files.push(file())
  assert.deepEqual(fortressStats(f).used,[11,8,0,0])
  assert.match(warningText(f),/10 MU.*1/)
  f.files=[]
  f.guards=[]
  f.virtuals=[{slot:1,type:4,quality:1}]
  const a=editCell(f,19,f.cells.indexOf('m1'))
  const separated=editCell(a,20,a.cells.indexOf('m2'))
  assert.deepEqual(fortressStats(separated).used,[16,0,0,0])
  assert.match(warningText(separated),/10 MU/)
  const joined=editCell(separated,18,20)
  assert.deepEqual(fortressStats(joined).used,[10,6,0,0])
  assert.doesNotMatch(warningText(joined),/10 MU/)
})

test('CP2020 cell tools refuse to erase or duplicate cores and preserve the original on swaps',()=>{
  const f=newFortress(1),before=structuredClone(f)
  const cpu=f.cells.indexOf('cpu'),mem=f.cells.indexOf('m1')
  for(const value of [-1,400,0.5,true,'0',null,NaN]){
    assert.throws(()=>editCell(f,value,'wall'))
    assert.throws(()=>editCell(f,0,value))
  }
  for(const tool of ['cpu','m1','m0','g0','g11','__proto__','constructor',['wall']])assert.throws(()=>editCell(f,0,tool))
  for(const pos of [cpu,mem])for(const tool of ['','door','wall','g1'])assert.throws(()=>editCell(f,pos,tool))
  const changed=editCell(f,cpu,mem)
  assert.equal(changed.cells[mem],'cpu')
  assert.equal(changed.cells[cpu],'m1')
  assert.deepEqual(readFortress(changed),changed)
  assert.deepEqual(f,before)
})

test('CP2020 microphones and machines are devices, only numbered memories consume slots',()=>{
  const f=editCell(editCell(newFortress(1),0,'mic'),399,'machine')
  assert.deepEqual(readFortress(f),f)
  assert.deepEqual(fortressStats(f).used,[0,0,0,0])
  assert.match(tileLabel('mic'),/Микрофон/)
  assert.match(tileLabel('machine'),/Станок/)
  assert.equal(editCell(f,399,'').cells[399],'')
  assert.equal(editCell(f,0,'door').cells[0],'door')
  assert.equal(readFortress(quickFortress(()=>1)).cells.includes('g1'),true)
})

test('CP2020 a random Killer power must correspond to its model, while a catalog purchase keeps null',()=>{
  for(const [id,max] of [['net-killer-ii',2],['net-killer-iv',4],['net-killer-vi',6]]){
    for(const power of [null,1,2,3,4,5,6]){
      const f={...newFortress(1),guards:[guard(id,1,0,power)]}
      if(power===null||power===max||power===max-1)assert.deepEqual(readFortress(f),f)
      else assert.throws(()=>readFortress(f))
    }
  }
})

test('CP2020 fortress import strictly validates schema, boundaries and references, including missing arrays',()=>{
  const f=newFortress(1)
  const skill={name:'Язык',level:4},virtual={slot:4,type:5,quality:5}
  const bad=patch=>assert.throws(()=>readFortress({...f,...patch}))
  for(const key of Object.keys(f)){
    const missing={...f}
    delete missing[key]
    assert.throws(()=>readFortress(missing))
  }
  for(const row of [null,[],{},true,'',0])assert.throws(()=>readFortress(row))
  for(const patch of [{extra:1},{name:'x'.repeat(81)},{notes:'x'.repeat(3001)},{cpu:'1'},{cpu:2},{wall:0},{wall:11},
    {ai:[0,0]},{ai:[0,5,0]},{ai:[6,0,0]},{ai:[0,0,'0']},{cells:f.cells.slice(1)},{cells:[...f.cells,'']},
    {skills:Array(16).fill(skill)},{files:Array(281).fill(file())},{guards:Array(281).fill(guard())},
    {virtuals:Array(29).fill(virtual)},{guards:Array(1)}])bad(patch)
  for(const value of ['cpu','m1','g11','m00','m5','toString',['cpu'],null,42]){
    const cells=[...f.cells]
    cells[0]=value
    bad({cells})
  }
  for(const value of ['','m2','m5','m01']){
    const cells=[...f.cells]
    cells[cells.indexOf('m1')]=value
    bad({cells})
  }
  for(const patch of [{name:''},{name:'   '},{name:'x'.repeat(61)},{level:3},{level:11},{level:4.5},{extra:1}])
    bad({skills:[{...skill,...patch}]})
  for(const patch of [{slot:0},{slot:5},{slot:'1'},{type:6},{type:-1},{title:'x'.repeat(101)},{extra:1}])
    bad({files:[{...file(),...patch}]})
  for(const patch of [{slot:0},{slot:5},{quality:0},{quality:6},{type:6},{extra:1}])
    bad({virtuals:[{...virtual,...patch}]})
  for(const patch of [{slot:0},{slot:5},{pos:-1},{pos:400},{pos:0.1},{id:'cb-wolf'},{id:'constructor'},{id:['net-shield']},
    {power:1},{id:'net-killer-ii',power:0},{id:'net-killer-vi',power:7},{extra:1}])
    bad({guards:[{...guard(),...patch}]})
  const upper={...newFortress(7),wall:10,name:'x'.repeat(80),notes:'x'.repeat(3000),ai:[5,4,5],
    skills:[{name:'x'.repeat(60),level:10}],files:[{slot:28,type:5,title:'x'.repeat(100)}],
    guards:[guard('net-killer-vi',28,399,6)],virtuals:[{slot:28,type:5,quality:5}]}
  const restored=readFortress(upper)
  assert.deepEqual(restored,upper)
  restored.guards[0].slot=1
  restored.cells[0]='wall'
  assert.equal(upper.guards[0].slot,28)
  assert.equal(upper.cells[0],'')
})
