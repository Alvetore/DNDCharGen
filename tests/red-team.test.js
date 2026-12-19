import test from 'node:test'
import assert from 'node:assert/strict'
import {jobs,memberStats,readTeam,changeTeam} from '../red-team.js'
import {teamView} from '../red-team-views.js'
import {createRed,readRed} from '../red.js'

const manager=()=>({...createRed(),role:'exec'})
function change(h,key,value){
  let message
  const el=value===undefined?{dataset:{value:key}}:{dataset:{redTeam:key},value:String(value)}
  changeTeam(h,el,(_,groups,done)=>{
    assert.equal(groups[0].sides,6)
    assert.equal(groups[0].count,1)
    done(sides=>{assert.equal(sides,6);return 6})
  },text=>{message=text})
  return message
}

test('RED company has 30 stat rows with matching body, will and wound values',()=>{
  assert.equal(Object.keys(jobs).length,5)
  for(const job of Object.keys(jobs)){
    assert.equal(jobs[job].rows.length,6)
    for(let line=1;line<=6;line++){
      const {stats,hp,threshold}=memberStats({job,line})
      assert.equal(Object.values(stats).length,9)
      assert.ok(Object.values(stats).every(n=>Number.isInteger(n)&&n>=2&&n<=8))
      assert.equal(hp,10+5*Math.ceil((stats.ТЕЛО+stats.ВОЛЯ)/2))
      assert.equal(threshold,Math.ceil(hp/2))
    }
  }
  const {stats,hp,threshold}=memberStats({job:'guard',line:6})
  assert.deepEqual(stats,{ИНТ:5,РЕФ:7,ЛВК:7,ТЕХ:2,КРУТ:7,ВОЛЯ:6,СКО:5,ТЕЛО:7,ЭМП:4})
  assert.equal(hp,45)
  assert.equal(threshold,23)
})

test('RED team slots follow current rank and retain inaccessible members on reload',()=>{
  const h=manager()
  h.rank=9
  change(h,'job:2','tech')
  change(h,'line:2',1)
  change(h,'name:2','Скрепка')
  assert.deepEqual(h.team.slice(0,2),[null,null])
  for(const [rank,count] of [[2,0],[3,1],[4,1],[5,2],[8,2],[9,3],[10,3]]){
    h.rank=rank
    const html=teamView(h)
    assert.equal((html.match(/data-red-team="job:/g)||[]).length,count)
    assert.equal(html.includes('Скрепка'),count===3)
    if(count<3)change(h,'job:2','driver')
    assert.equal(h.team[2].job,'tech')
    assert.deepEqual(readRed(JSON.parse(JSON.stringify(h))),h)
  }
  h.role='solo'
  assert.equal(teamView(h),'')
  change(h,'name:2','Нельзя')
  assert.equal(readRed(h).team[2].name,'Скрепка')
})

test('RED team accepts manual or rolled stats, starting loyalty and loyalty checks',()=>{
  const h=manager()
  change(h,'job:0','guard')
  assert.equal(memberStats(h.team[0]),null)
  assert.equal(change(h,'check:0'),undefined)
  change(h,'line:0',2)
  change(h,'damage:0',49)
  change(h,'roll:0')
  assert.equal(h.team[0].line,6)
  assert.equal(h.team[0].damage,45)
  change(h,'start:0')
  assert.equal(h.team[0].loyalty,7)
  assert.match(change(h,'check:0'),/6.*7/)
  assert.equal(h.team[0].loyalty,7)
  for(const value of [-1,0,15]){
    change(h,'loyalty:0',value)
    assert.equal(readRed(h).team[0].loyalty,value)
    assert.match(teamView(h),value<=0?/предательства/:/выше 10/)
  }
  change(h,'name:0','"><img src=x>')
  change(h,'damage:0',5)
  const print=teamView(h,true)
  assert.match(print,/ПЗ 40 \/ 45/)
  assert.match(print,/&lt;img/)
  assert.doesNotMatch(print,/<input|<button|<select|<img|undefined|NaN/)
  assert.doesNotMatch(teamView(h),/<img/)
})

test('RED legacy team data and malformed member fields are handled safely',()=>{
  assert.deepEqual(readTeam(),[])
  const h=manager()
  change(h,'job:0','netrunner')
  assert.deepEqual(readTeam(h.team),h.team)
  for(const patch of [{job:'constructor'},{line:0,damage:1},{line:-1},{line:7},{loyalty:0.1},
    {name:'а'.repeat(71)},{damage:100},{damage:-1},{loyalty:'5'}]){
    assert.throws(()=>readTeam([{...h.team[0],...patch}]),/Cyberpunk RED/)
  }
  for(const raw of [null,{},'bad',[{}],[null,null,null,null]])assert.throws(()=>readTeam(raw),/Cyberpunk RED/)
})
