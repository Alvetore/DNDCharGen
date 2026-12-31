import {button,esc,icon,option,select} from './views.js'
import {ncZones,ncSites,securityText} from './cp2020-nightcity.js'

export const zoneOptions=[...ncZones].map(([code,z])=>[code,code+' · '+z.name])
export const siteOptions=zone=>zone.sites.map(s=>[s.address,s.number+' · '+s.name])
export const cityRead=(id,label)=>button('read',label,'book-open','plain cpRead','cp2020/nightcity/'+id)
export function nightcity(h,print=false){
  const zone=ncZones.get(h.ncZone),site=ncSites.get(h.ncSite)
  const heading='Найт-Сити'+(zone?' · '+zone.name:'')
  const description=site?`<strong>${esc(site.address)} · ${esc(site.name)}</strong>
    <p>${esc(site.brief)}</p>Охрана · ${esc(securityText(site.security))} · с. ${site.page}`:esc(zone?.brief||'')
  if(print)return zone?`<div class="cpCityPrint"><h4>${esc(heading)}</h4>${description}</div>`:''
  return `<details data-cp-group="nightcity" class="cpCity"${zone?' open':''}>
    <summary>${esc(heading)}${icon('chevron-down')}</summary>
    <div class="cpFields">
      ${select('ncZone','Район',h.ncZone,[['','Район не выбран'],...zoneOptions])}
      ${zone?.sites.length?select('ncSite','Место на карте',h.ncSite,[['','Весь район'],...siteOptions(zone)]):''}
      ${zone?'<div class="cpInset">'+description+'</div>':''}
      <div class="row wrapRow">
        ${cityRead('map','Указатель')}
        ${zone?cityRead(zone.id,'О районе'):cityRead('entry','О городе')}
        ${site?cityRead(site.id,'О месте'):''}
        ${cityRead('security','Охрана')}
      </div>
      ${button('cpDataTerm','Дата Терм','search')}
      ${button('cpCityReferee','Рефери · спойлеры','book-marked')}
    </div>
  </details>`
}

export const citySelect=(key,label,rows,value=rows[0]?.[0])=>`<label class="field"><span>${esc(label)}</span>
  <select data-${key}>${rows.map(([k,name])=>option(k,name,value)).join('')}</select></label>`
export const cityRoll=(key,label,value='')=>`<button type="button" class="small" data-${key}="${esc(value)}">${icon('dices',16)}${esc(label)}</button>`
