import {button,esc,info} from './views.js'
import {castOutcome14} from './dnd-14-metamagic.js'
import {enchantmentName14} from './dnd-14-enchantment.js'
import {activeIllusion14} from './dnd-14-illusion.js'
import {wizardLevel14} from './dnd-14-tradition.js'
import {readSave14,saveFields14} from './dnd-14-summon-check.js'

// PHB 2014, ch. 11. Investigation is an ability check, independent of
// the initial save and of any saving throw caused by triggering a glyph.
const through='Предмет или существо прошли сквозь иллюзорный образ'
const copy={touch:through,success:'Наблюдатель видит сквозь образ и слышит пустой отзвук.'}
const disguise={touch:'Физический осмотр выявил несоответствие внешности',success:'Наблюдатель распознал маскировку.'}
const glyph={rune:true,success:'Руна обнаружена. Она по-прежнему действует.'}
const rules=new Map(Object.entries({
  'minor-illusion':{touch:through,success:'Для наблюдателя звук или образ становится едва различимым.'},
  'silent-image':{touch:through,success:'Наблюдатель видит сквозь образ.'},
  'disguise-self':disguise,
  'phantasmal-force':{confirm:'Цель провалила начальный спасбросок и находится под действием иллюзии',
    hint:'Цель тратит действие на проверку. Одного прикосновения недостаточно.',
    success:'Иллюзия для этой цели окончена.'},
  'major-image':{touch:through,success:'Наблюдатель видит сквозь образ. Остальные ощущения слабеют.'},
  'glyph-of-warding':glyph,
  'hallucinatory-terrain':{touch:'Различие местности очевидно на ощупь',hint:'Внимательно осмотрите местность.',
    success:'Поверх настоящей местности виден смутный образ.'},
  seeming:disguise,
  'programmed-illusion':{...copy,confirm:'Иллюзия сработала и сейчас воспринимается'},
  symbol:glyph,
  'project-image':copy
}))
export const investigationSpells14=new Set(rules.keys())
const phantasm='phantasmal-force'
const stat='Проверка Интеллекта (Расследование)'
const current=new WeakMap()
const check=(name,label)=>'<label class="attune row"><input type="checkbox" name="'+name+'">'+esc(label)+'</label>'
const input=(name,label)=>'<label class="field">'+label+'<input name="'+name+'" maxlength="60" required></label>'

function active(h,ctx){
  const {sourceId,spell,level}=ctx.cast
  if(h.system!=='dnd5e14'||castOutcome14(h,sourceId,spell,level)!==ctx.cast)return false
  if(ctx.rule.rune)return true
  const row=ctx.key?h.illusion?.casts.find(r=>r.key===ctx.key):{id:spell.id,level}
  return row?.id===spell.id&&row.level===level&&activeIllusion14(h,row)
}

const canTouch=(h,ctx)=>ctx.rule.touch&&!(ctx.key&&h.illusion?.casts.find(r=>r.key===ctx.key)?.mode==='sound')

function journal(h,ctx){
  const {cast,rows,rule,dc}=ctx,id=cast.spell.id
  const log=rows.map(({name,subject,pass,result},i)=>
    '<div'+(i===rows.length-1?' role="status"':'')+'>'+result+
    info(subject?name+' → '+subject:name,pass?rule.success:rule.rune?'Руна не найдена.':'Иллюзия не распознана.')+'</div>').join('')
  if(!active(h,ctx))return log+'<b>Заклинание завершено.</b>'
  const affected=id===phantasm
  const hint=rule.hint||(rule.rune?'Поиск не обезвреживает ловушку.':'Для проверки наблюдатель тратит действие на осмотр.')
  return log+'<form class="stack"><small>'+hint+'</small>'+
    input('observer',affected?'Имя или номер цели':'Имя или номер наблюдателя')+
    (id==='seeming'?input('subject','Кого осматривают'):'')+
    (rule.confirm?check('confirmed',rule.confirm):'')+
    (affected&&ctx.limit===2&&!rows.length?check('only','Вторая цель прошла начальный спасбросок'):'')+
    (canTouch(h,ctx)?check('touch',rule.touch+' · без броска'):'')+
    saveFields14(stat,dc)+'<div role="alert"></div>'+
    button('investigate14',rule.rune?'Искать руну':'Проверить иллюзию','','small','examine')+
    '<small>Укажите модификатор Расследования проверяющего. Журнал доступен до закрытия окна.</small></form>'
}
function panel(h,ctx){
  return '<div class="control14"><details'+(ctx.rows.length?' open':'')+'><summary>'+
    (ctx.rule.rune?'Обнаружение руны':'Распознавание иллюзии')+'</summary>'+
    '<div class="stack" data-investigate14>'+journal(h,ctx)+'</div></details></div>'
}

export function investigationMenu14(h,d,src,s,used){
  const rule=rules.get(s.id)
  if(!rule||!d.classic||h.system!=='dnd5e14')return ''
  const cast=castOutcome14(h,src.id,s,used)
  if(!cast||!Number.isInteger(src.dc)||src.dc<=0||src.dc>99)return ''
  let ctx=current.get(h)
  if(ctx?.cast!==cast){
    ctx={cast,rule,dc:src.dc,rows:[],limit:cast.meta==='twinned'?2:1}
    if(!rule.rune&&wizardLevel14(h,'illusion')){
      ctx.key=h.illusion?.casts.at(-1)?.key
      if(!ctx.key)return ''
    }
    current.set(h,ctx)
  }
  return active(h,ctx)?panel(h,ctx):''
}

export function investigationAction14(h,d,key,target,tools){
  const ctx=current.get(h),f=target?.form?.elements
  if(!ctx||!d.classic||!f||key!=='examine')return
  const {cast,rows,rule}=ctx,id=cast.spell.id,before=rows.length
  const fresh=()=>!target.disabled&&target.isConnected!==false&&current.get(h)===ctx&&rows.length===before&&active(h,ctx)
  if(!fresh())return
  const fail=text=>{target.form.querySelector('[role=alert]').textContent=text}
  const name=enchantmentName14(f.observer?.value)
  const subject=id==='seeming'?enchantmentName14(f.subject?.value):''
  if(!name||id==='seeming'&&!subject)return fail('Заполните имена до 60 знаков.')
  if(rule.confirm&&!f.confirmed?.checked)return fail('Подтвердите условия проверки.')
  const same=r=>r.name.toLowerCase()===name.toLowerCase()&&r.subject.toLowerCase()===subject.toLowerCase()
  if(rows.some(r=>r.pass&&same(r)))return fail('Этот наблюдатель уже распознал эффект.')
  if(id===phantasm&&!rows.some(same)&&new Set(rows.map(r=>r.name.toLowerCase())).size>=ctx.limit)
    return fail('Уже указаны все цели этой иллюзии.')
  const only=id===phantasm&&ctx.limit===2&&!rows.length&&f.only?.checked
  const record=(pass,result)=>{
    if(!fresh())return
    if(only)ctx.limit=1
    rows.push({name,subject,pass,result})
    if(id===phantasm&&pass&&rows.filter(r=>r.pass).length===ctx.limit){
      h.focus=null
      tools.render?.()
    }
    // Preserve the other controls, notably Seeming's initial saves.
    const host=target.closest?.('[data-investigate14]')
    if(!host)return tools.show(cast.spell.name,panel(h,ctx))
    host.innerHTML=journal(h,ctx)
    host.querySelector('[role=status]')?.scrollIntoView?.({block:'nearest'})
  }
  if(f.touch?.checked){
    if(!canTouch(h,ctx))return fail('Распознавание на ощупь недоступно.')
    return record(true,'<b>Физический осмотр · без броска</b>')
  }
  const test=readSave14(f,stat,ctx.dc)
  if(!test)return fail('Проверьте модификатор и режим броска.')
  return tools.askDice(cast.spell.name+' · '+name,[test.group],next=>{
    const result=test.resolve(next)
    if(result)return record(result.pass,result.html)
  })
}
