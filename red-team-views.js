import {button,ib,icon,esc} from './views.js'
import {jobs,memberStats} from './red-team.js'
import {teammates} from './red-role-tables.js'

function status(member,data){
  if(!member)return ''
  let html=''
  if(member.loyalty!==null&&member.loyalty<=0)html+='<small class="redAlert">Риск предательства при лояльности 0 и ниже.</small>'
  if(member.loyalty>10)html+='<small>Между сессиями лояльность не выше 10.</small>'
  if(data){
    const {stats,hp,threshold}=data
    html+=`<small><b>ПЗ ${hp-member.damage} / ${hp}</b> · Тяжёлое ранение &lt; ${threshold} · Спасбросок от смерти ${stats.ТЕЛО}</small>
      <small>${Object.entries(stats).map(([key,n])=>key+' '+n).join(' · ')}</small>`
  }
  return html
}
export function updateMember(h,el){
  const [field,index]=el.dataset.redTeam.split(':')
  const row=el.closest('.redMember'),member=h.team[index]
  el.value=member[field]??''
  row.querySelector('.redMemberStatus').innerHTML=status(member,memberStats(member))
  row.querySelector('[data-value="check:'+index+'"]').disabled=member.loyalty===null
}
function memberView(member,i,print){
  if(print&&!member)return ''
  const job=jobs[member?.job],data=member&&memberStats(member)
  let body=''
  if(print){
    body=`<h4>${esc(member.name)||'Сотрудник '+(i+1)} · ${job.name}</h4>
      <small>Лояльность ${member.loyalty??'—'} · ХАР по к6 ${member.line||'—'}</small>`
  }else{
    const select=(key,choices,value)=>`<span class="select"><select data-red-team="${key}:${i}">
      <option disabled ${value?'':'selected'} value="">Выбрать</option>
      ${choices.map(([id,text])=>`<option value="${id}" ${value===id?'selected':''}>${text}</option>`).join('')}
      </select>${icon('chevron-down',15)}</span>`
    const field=(title,control)=>`<label class="field"><span>${title}</span>${control}</label>`
    const roll=(action,title)=>ib('redTeam','dices',title+' · сотрудник '+(i+1),action+':'+i)
    body=`<div class="fields">
      ${field('Сотрудник '+(i+1),select('job',Object.entries(jobs).map(([id,j])=>[id,j.name]),member?.job))}
      ${member?field('Имя',`<input data-red-team="name:${i}" data-team-name maxlength="70" value="${esc(member.name)}">`):''}
      </div>`
    if(member){
      body+=`<div class="fields">
        <div class="row">${field('ХАР по к6',select('line',[1,2,3,4,5,6].map(n=>[n,n]),member.line))}
        ${roll('roll','Бросить к6 для ХАР')}</div>
        <div class="row">${field('Лояльность',`<input type="number" step="1" data-red-team="loyalty:${i}" value="${member.loyalty??''}" placeholder="к6+1">`)}
        ${roll('start','Начальная лояльность, к6+1')}</div>
        </div><div class="fields">
        ${data?field('Полученный урон',`<input type="number" inputmode="numeric" min="0" max="${data.hp}" data-red-team="damage:${i}" value="${member.damage}">`):''}
        ${button('redTeam','Проверка лояльности','dices','small','check:'+i,member.loyalty===null?'disabled':'')}
        </div>`
    }
  }
  if(member)body+=`<div class="redMemberStatus">${status(member,data)}</div>`
  if(job)body+=`<small>${job.specialty}</small>`
  return `<section class="redMember">${body}</section>`
}

export function teamView(h,print=false){
  if(h.role!=='exec')return ''
  const team=Array.from({length:teammates(h.rank)},(_,i)=>memberView(h.team[i],i,print)).join('')
  if(!team)return ''
  return `<div class="redTeam">${team}<small>Компания выдаёт каждому лёгкий арморджек (ОС 11), очень тяжёлый пистолет и 50 патронов.</small></div>`
}
