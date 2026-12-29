import {button,esc,info,option} from './views.js'
import {patches,readContainer} from './dnd-item-containers.js'
import {waitTime} from './dnd-item-summons.js'

const field=(label,inside)=>'<label class="field">'+esc(label)+inside+'</label>'
const number=(key,label,value,max,min=0,step=1)=>field(label+' · до '+max,
  '<input type="number" required name="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'">')
const name=(key,label,value='')=>field(label,'<input maxlength="60" name="'+key+'" value="'+esc(value)+'">')
const toggle=(key,label,value)=>'<label class="row"><input type="checkbox" name="'+key+'" '+(value?'checked':'')+'>'+label+'</label>'
const form=body=>'<form class="stack" data-container-form>'+body+'</form>'
const row=body=>'<div class="row wrapRow">'+body+'</div>'
export function containerMenu(item){
  const r=item.containerRule,{kind}=r,s=readContainer(item.entry,item.container||{})
  const act=(key,label,disabled=false)=>button('containerEdit',label,'','small',item.id,'data-op="'+key+'"'+(disabled?' disabled':''))
  let body=''
  if(r.limits){
    const inputs=r.limits.map(([label,max],i)=>number('n'+i,label,s.values[i],max,0,
      r.pockets&&i%3!==2||['mend','devour'].includes(kind)?'any':1))
    let values=r.pockets?r.pockets.map(([label],i)=>{
      const people=s.values[3*i+2]
      return '<b>'+esc(label)+(people?' · воздуха на '+Math.floor(600/people)+' с.':'')+'</b>'+
        '<div class="fields">'+inputs.slice(i*3,i*3+3).join('')+'</div>'
    }).join(''):'<div class="fields">'+inputs.join('')+'</div>'
    if(kind==='mirror'){
      values+=toggle('on','Зеркало активно',s.on)+'<div class="fields">'+
        s.cells.map((v,i)=>name('cell'+i,'Камера '+(i+1),v)).join('')+'</div>'
      if(s.cells.every(Boolean)&&s.values[0])body+=act('release','Выбрать камеру для освобождения · к12')
    }
    if(kind==='climb')values+=toggle('knots','Завязаны узлы',s.knots)
    if(kind==='devour')body+=act('risk','Проверить втягивание · к100')
    if(s.elapsed!=null)values+='<small>До восстановления 1 хита · '+waitTime(50-s.elapsed)+'</small>'
    const notes=field(kind==='bind'?'Кого опутали':'Содержимое или заметка','<textarea rows="2" name="note" maxlength="600">'+esc(s.note)+'</textarea>')
    body+=form(values+notes+'<small>Меняются только записи этой вещи. Сохраните изменения перед броском.</small>'+act('save','Сохранить'))
  }
  if(kind==='clone'){
    if(s.clone)body+=s.left?info('Крышка заперта',waitTime(s.left)):act('end','Клон извлечён')
    else body+=act('grow',s.large?'Вернуть размер':'Увеличить ящик')+form(name('clone','Имя существа')+
      toggle('paid','Заклинание сотворено, порошок потрачен')+act('clone','Начать отсчёт 120 дней'))
  }
  if(kind==='illusion')body+=s.left==null?form(number('cards','Карт в колоде',34,34)+
    row(act('cards','Задать количество')+act('found','Находка · убрать 1к20 − 1'))):s.left?act('illusion','Вытянуть карту · к100'):'Карты закончились.'
  if(kind==='many'){
    if(!s.size)body+=form(field('Размер','<select name="size">'+option(13,'13 карт')+option(22,'22 карты')+'</select>')+
      row(act('setSize','Выбрать')+act('size','Определить размер · к100')))
    else if(s.bonus)body+=row(act('accept','Добавить '+s.bonus+' к числу карт')+act('decline',s.bonus===2?'Выбрать Преимущество':'Отказаться от карты'))
    else if(s.pending)body+=act('draw','Вытянуть карту · к100')
    else body+=form(number('count','Сколько карт вытянуть',1,10000,1)+act('declare','Объявить количество'))
  }
  if(kind==='robe'){
    if(!s.patches)body+=form(number('extra','Дополнительные заплаты',4,16,4)+row(act('chosen','Задать количество')+act('extras','Определить · 4к4')))
    else{
      if(s.extra)body+=form(field('Ещё выбрать · '+s.extra,'<select name="patch">'+patches.slice(6).map((p,i)=>option(i+6,p)).join('')+'</select>')+
        row(act('add','Добавить')+act('patch','Определить · к100')))
      if(s.patches.some(Boolean))body+=form(field('Готовые заплаты','<select name="patch">'+s.patches.map((n,i)=>n?option(i,patches[i]+' × '+n):'').join('')+'</select>')+
        act('tear',item.active?'Снять заплату':'Сначала наденьте мантию',!item.active))
    }
  }
  return '<div class="stack">'+(s.last?info('Последний результат',s.last):'')+'<b>'+esc(item.effect)+'</b><small>'+esc(r.note)+'</small>'+
    body+button('close','Готово','check','wide')+'</div>'
}
