import {button,esc,info} from './views.js'
import {sign} from './rules.js'
import {abilities,skills,skillStat} from './dnd-skills.js'
import {damageRoll,formula} from './dnd-dice.js'
import {summonImpact14,summonImpactForms14,summonImpactPlan14,trackKind14} from './dnd-14-summon-hits.js'
import {addTarget14,targetRule14} from './dnd-14-summon-targets.js'
import {conjuredName14} from './dnd-14-summon-data.js'

// A hit belongs to the last attack dialog, never to the saved creature.
const pending=new WeakMap()
const control=(key,label)=>button('conjuration14',label,'','small',key)
const check=(name,text)=>'<label class="attune row"><input type="checkbox" name="'+name+'">'+esc(text)+'</label>'
const mode=name=>'<label class="field">Бросок к20<select name="'+name+'"><option value="normal">Обычный</option>'+
  '<option value="adv">С преимуществом</option><option value="dis">С помехой</option></select></label>'
const threshold=(name,text)=>'<label class="field">'+text+'<input type="number" step="1" inputmode="numeric" min="0" max="99" name="'+name+'"></label>'
const form=(key,body,label)=>'<form class="stack">'+body+'<div role="alert"></div>'+control(key,label)+'</form>'
const familiar=g=>g.id==='find-familiar'
const steed=g=>g.id==='find-steed'
const sequence=(g,p)=>!familiar(g)&&p.multiSlots?.length>1?p.multiSlots:[]
const damageText=a=>a.damage+' '+a.type+(a.extra?' + '+a.extra.damage+' '+a.extra.type:'')
const attackText=a=>a.name+' '+sign(a.attack)+' · '+damageText(a)
const attackFields=i=>threshold('ac'+i,'КЗ цели, если известен')+mode('mode'+i)
const readThreshold=field=>field?.value===''&&!field.validity?.badInput?null:field?.valueAsNumber
const validTarget=n=>n===null||Number.isInteger(n)&&n>=0&&n<=99

function tests(g,p){
  const mods=p.scores.map(n=>Math.floor((n-10)/2))
  const initiative=g.creatures.length>1?'Инициатива группы':'Инициатива'
  return [
    {key:'initiative',label:initiative,bonus:mods[1]},
    ...abilities.map((name,i)=>({key:'save'+i,label:'Спасбросок · '+name,bonus:p.saves?.[i]??mods[i]})),
    ...abilities.map((name,i)=>({key:'stat'+i,label:'Проверка · '+name,bonus:mods[i]})),
    ...skills.map((name,i)=>({key:'skill'+i,label:name,bonus:p.skills?.[name]??mods[skillStat[name]]}))
  ]
}

export function summonRollMenu14(g,i,j,p,chain=false){
  if(g.hostile||g.dismissed||!p||g.creatures[j]?.form!==p.id)return ''
  const base='roll:'+i+':'+j+':'
  const options=tests(g,p).map(t=>'<option value="'+t.key+'">'+esc(t.label+' '+sign(t.bonus))+'</option>').join('')
  const group=g.creatures.length>1?'<small>Один бросок инициативы на всю группу с Ловкостью этого существа. Для разных видов согласуйте бонус с мастером.</small>':''
  const checks=group+form(base+'test','<label class="field">Проверка или спасбросок<select name="test">'+options+'</select></label>'+
    threshold('dc','Сл, если известна · кроме инициативы')+mode('mode'),'Бросить к20')
  const note=familiar(g)?'<small>Фамильяр может помочь союзнику. В пределах 100 футов от вас он может реакцией передать заклинание с дистанцией «Касание», используя ваш бонус атаки заклинанием.</small>':
    steed(g)?'<small>Управляемый скакун принимает инициативу всадника. Ему доступны Рывок, Отход и Уклонение. Самостоятельный скакун сохраняет свою инициативу.</small>':''
  if(familiar(g)&&!chain)return note+'<small>Обычный фамильяр не может атаковать.</small>'+checks
  if(g.creatures[j].targets?.some(r=>r.kind==='drain'))
    return note+'<small>Пока кровопийца держится, он не атакует.</small>'+checks
  if(!p.attacks.length)return note+checks
  const confirm=familiar(g)?check('replace','Я совершаю действие Атака и заменяю одну из своих атак атакой фамильяра. Он тратит реакцию.'):
    steed(g)?check('separate','Скакун действует самостоятельно'):''
  const weapons=p.attacks.map((a,k)=>{
    const spent=g.creatures[j].recharge&&summonImpact14(p.id,k)?.web
    return '<option value="'+k+'"'+(spent?' disabled':'')+'>'+esc(attackText(a))+(spent?' · перезарядка':'')+'</option>'
  }).join('')
  const single=form(base+'attack','<label class="field">Атака<select name="weapon">'+weapons+'</select></label>'+
    attackFields(0)+confirm,'Бросить атаку')
  const slots=sequence(g,p)
  const multi=slots.length?'<details><summary>Мультиатака · '+slots.length+'</summary>'+
    form(base+'multi',slots.map((index,k)=>'<b>'+(k+1)+'. '+esc(attackText(p.attacks[index]))+'</b>'+attackFields(k)).join('')+
      confirm,'Бросить мультиатаку')+'</details>':''
  const tail=p.id==='salamander'?form(base+'tail',check('held','Хвост уже удерживает эту цель'),
    'Хвост · урон без броска атаки'):''
  return note+single+tail+multi+'<details><summary>Инициатива, проверки и спасброски</summary>'+checks+'</details>'
}

function d20(label,bonus,mode){
  if(!['normal','adv','dis'].includes(mode))return
  const suffix=mode==='adv'?' · преимущество':mode==='dis'?' · помеха':''
  return {label:label+suffix,count:mode==='normal'?1:2,sides:20,bonus}
}
function outcome(group,dice,mode){
  const face=mode==='dis'?Math.min(...dice):Math.max(...dice)
  const total=face+group.bonus
  return {face,total,html:info(group.label,dice.join(' / ')+' '+sign(group.bonus)+' = '+total)}
}

function damagePlan(hits){
  const groups=[],parts=[]
  for(const {a,k,crit} of hits){
    for(const part of [a,a.extra]){
      if(!part)continue
      const label=(k+1)+'. '+a.name+' · '+part.type
      const roll=damageRoll(part.damage)
      if(roll){
        if(crit)roll.count*=2
        parts.push({label,roll,index:groups.length})
        groups.push({...roll,label})
      }else if(/^\d+$/.test(part.damage))parts.push({label,roll:{count:0,bonus:Number(part.damage)}})
    }
  }
  return {groups,show:values=>parts.map(({label,roll,index})=>{
    const dice=values[index]||[]
    const total=Math.max(0,dice.reduce((n,v)=>n+v,roll.bonus))
    return info(label,total)+(dice.length?'<small>'+esc(formula(roll))+' · Кости '+dice.join(' + ')+'</small>':'')
  }).join('')}
}

function signature14(h,group,i,j,chain){
  const row=group?.creatures[j]
  return row&&JSON.stringify([i,j,group.id,group.left,group.hostile,group.dismissed,group.level,group.choice,
    group.creatures.length,group.order,row.form,row.name,row.hp,row.temp,row.recharge,row.targets,
    h.focus?.id,h.focus?.level,h.path,h.choices?.pact,familiar(group)&&chain])
}

// Swallow is a separate action. Its bite uses the same damage and critical
// rules as other hits, without inflicting another grapple.
export function rememberSummonHit14(h,i,j,hit){
  pending.set(h,{signature:signature14(h,h.conjuration.groups[i],i,j,false),hits:[hit],op:'damage'})
}

export function summonRoll14(h,d,g,i,j,p,op,target,tools,chain=false){
  const t=g.creatures[j],fields=target?.form?.elements
  if(h.system!=='dnd5e14'||!d.classic||g.hostile||g.dismissed||!fields||!p||t?.form!==p.id||t.hp===0)return
  const attacking=op!=='test'
  if(attacking&&t.targets?.some(r=>r.kind==='drain'))return
  if(attacking&&familiar(g)&&(!chain||!d.canAct||d.sheep))return
  // Recalculation rebuilds groups. Accept an identical copy, but drop the
  // roll when a creature, its group, concentration or pact has changed.
  const signature=group=>signature14(h,group,i,j,chain)
  const before=signature(g),prior=pending.get(h)
  const live=()=>!target.disabled&&target.isConnected!==false&&h.system==='dnd5e14'&&
    pending.get(h)===prior&&(!g.left||h.focus?.id===g.id)&&signature(h.conjuration?.groups[i])===before
  if(!live())return
  const error=text=>{target.form.querySelector('[role=alert]').textContent=text}
  const title=t.name||p.name
  const ask=(label,groups,finish)=>{
    let used=false
    const resolve=next=>{
      if(used||!live())return
      used=true
      const values=groups.map(r=>Array.from({length:r.count},()=>next(r.sides)))
      if(values.some((dice,k)=>dice.some(v=>!Number.isInteger(v)||v<1||v>groups[k].sides)))return
      pending.delete(h)
      const html=finish(values)
      return tools.show(title+' · '+label,'<div class="stack featMenu14 summon14">'+html+
        control('edit:'+i+':'+j,'К действиям существа')+'</div>')
    }
    return groups.length?tools.askDice(title+' · '+label,groups,resolve):resolve()
  }
  if(op==='test'){
    const test=tests(g,p).find(test=>test.key===fields.test?.value)
    if(!test)return
    const mode=fields.mode?.value,group=d20(test.label,test.bonus,mode)
    if(!group)return
    const dc=test.key==='initiative'?null:readThreshold(fields.dc)
    if(!validTarget(dc))return error('Укажите целую Сл от 0 до 99 или оставьте поле пустым.')
    return ask(test.label,[group],([dice])=>{
      const result=outcome(group,dice,mode)
      return result.html+(dc===null?'':info('Сл '+dc,result.total>=dc?'Успех':'Провал'))
    })
  }
  const base='roll:'+i+':'+j+':'
  if(op==='tail'&&p.id==='salamander'){
    if(!fields.held?.checked)return error('Подтвердите захват этой цели хвостом.')
    const plan=damagePlan([{a:p.attacks[3],k:0}])
    return ask('Автоматическое попадание хвостом',plan.groups,plan.show)
  }
  const effects=(summary,remaining)=>{
    if(!remaining.length)return summary
    pending.set(h,{signature:signature(h.conjuration.groups[i]),remaining,summary})
    return summary+summonImpactForms14(p.id,remaining,base)
  }
  if(op==='impact'||op==='track'){
    const hit=prior?.remaining?.find(r=>String(r.k)===fields.impact?.value)
    if(!hit||prior.signature!==before)return
    const kind=trackKind14(p.id,hit.e),remaining=prior.remaining.filter(r=>r!==hit)
    const name=conjuredName14(kind==='grip'?fields.preyName?.value:fields.victim?.value)
    if(op==='track'&&(!kind||kind==='poison'))return
    const updated={form:p.id,targets:t.targets?.slice()}
    if(op==='track'||kind==='poison'&&name){
      const size=fields.preySize?.value
      const problem=addTarget14(updated,{kind,name,size:/^[0-5]$/.test(size)?Number(size):-1})
      if(problem)return error(problem)
    }
    const record=(html,asleep=false)=>{
      if(asleep)updated.targets.find(r=>r.kind===kind&&r.name===name).asleep=true
      h.conjuration.groups[i].creatures[j].targets=updated.targets
      tools.render?.()
      return effects(prior.summary+html+info(targetRule14(p.id,kind).label+' · записано',name),remaining)
    }
    if(op==='track')return ask('Цели',[],()=>record(''))
    const plan=summonImpactPlan14(p.id,hit,fields)
    if(plan.error)return error(plan.error)
    return ask(plan.label,plan.groups,values=>{
      const {html,result}=plan.resolve(values)
      if(kind==='poison'&&name&&!result.pass){
        const asleep=p.id==='couatl'||['sprite','pseudodragon'].includes(p.id)&&result.total<=hit.e.dc-5
        return record(html,asleep)
      }
      return effects(prior.summary+html,remaining)
    })
  }
  if(op==='damage'||op==='confirm'){
    if(!prior?.hits||prior.signature!==before||prior.op!==op)return
    const hits=prior.hits.filter(hit=>!hit.unknown||fields['hit'+hit.k]?.checked)
    if(!hits.length)return error('Отметьте хотя бы одно попадание.')
    const {groups,show}=damagePlan(hits)
    return ask(op==='damage'?'Урон до защит цели':'Попадание',groups,values=>effects(show(values),hits.filter(hit=>hit.e)))
  }
  if(op!=='attack'&&op!=='multi')return
  const index=fields.weapon?.value
  if(op==='attack'&&!/^\d+$/.test(index))return
  const slots=op==='multi'?sequence(g,p):[Number(index)]
  if(!slots.length||slots.some(k=>!p.attacks[k]))return
  const web=slots.some(k=>summonImpact14(p.id,k)?.web)
  if(web&&t.recharge)return
  if(familiar(g)&&!fields.replace?.checked)return error('Подтвердите замену атаки и реакцию фамильяра.')
  if(steed(g)&&!fields.separate?.checked)return error('Подтвердите самостоятельные действия скакуна.')
  const rows=slots.map((index,k)=>{
    const a=p.attacks[index],mode=fields['mode'+k]?.value,ac=readThreshold(fields['ac'+k])
    return {a,mode,ac,group:d20((k+1)+'. '+a.name,a.attack,mode)}
  })
  if(rows.some(r=>!r.group))return
  if(rows.some(r=>!validTarget(r.ac)))return error('Укажите целый КЗ от 0 до 99 или оставьте поле пустым.')
  return ask(op==='multi'?'Мультиатака':'Атака',rows.map(r=>r.group),values=>{
    if(web){
      h.conjuration.groups[i].creatures[j].recharge='spent'
      tools.render?.()
    }
    const hits=[]
    const result=rows.map(({a,mode,ac,group},k)=>{
      const {html,face,total}=outcome(group,values[k],mode)
      const crit=face===20,miss=face===1||!crit&&ac!==null&&total<ac
      const unknown=!crit&&!miss&&ac===null
      const status=crit?'Критическое попадание':miss?'Промах':unknown?'Сравните с КЗ цели':'Попадание'
      const e=summonImpact14(p.id,slots[k])
      if(!miss&&(a.damage!=='—'||e))hits.push({a,e,k,crit,unknown})
      return html+'<b>'+status+(ac===null?'':' · КЗ '+ac)+'</b>'+
        (e?.web?'<small>Паутина израсходована.</small>':'')+
        (!miss&&a.damage==='—'&&!e?'<small>При попадании · '+esc(a.type)+'</small>':'')
    }).join('')
    if(!hits.length)return result
    const damage=hits.some(hit=>hit.a.damage!=='—')
    if(!damage&&!hits.some(hit=>hit.unknown))return effects(result,hits)
    const action=damage?'damage':'confirm'
    pending.set(h,{signature:signature(h.conjuration.groups[i]),hits,op:action})
    const marks=hits.filter(hit=>hit.unknown).map(({a,k})=>check('hit'+k,'Попадание · '+(k+1)+'. '+a.name)).join('')
    return result+form(base+action,marks,damage?'Урон попаданий':'Подтвердить попадание')
  })
}
