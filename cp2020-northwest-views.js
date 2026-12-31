import {button,esc,icon,option,select} from './views.js'
import {nwPlaces,coldStages,coldEffects,snowmobileTrip} from './cp2020-northwest.js'
import {nwGear} from './cp2020-northwest-gear.js'

const places=[['','Место не выбрано'],...[...nwPlaces].map(([key,p])=>[key,p.name]).sort((a,b)=>a[1].localeCompare(b[1],'ru'))]
const read=(id,label)=>button('read',label,'book-open','plain cpRead','cp2020/northwest/'+id)
export function northwest(h,print=false){
  const place=nwPlaces.get(h.nwPlace)
  const cold=h.nwCold?'Стадия '+h.nwCold+' · '+coldEffects(h.nwCold).text:''
  if(print){
    if(!place&&!cold)return ''
    return `<div class="cpNorthPrint"><h4>Аляска${place?' · '+esc(place.name):''}</h4>${place?'<p>'+esc(place.brief)+'</p>':''}${cold?'<p>Холод · '+esc(cold)+'</p>':''}</div>`
  }
  return `<details data-cp-group="northwest" class="cpNorth"${place||cold?' open':''}>
    <summary>Северо-Западный проход · ${esc(place?.name||'Аляска')}${icon('chevron-down')}</summary>
    <div class="cpFields">
      ${select('nwPlace','Место на карте · раздатка 6',h.nwPlace,places)}
      ${place?`<div class="cpInset">${esc(place.brief)}${place.article!=='map'?read(place.article,'О месте'):''}</div>`:''}
      <div class="row wrapRow">${read('start','О приключении')}${read('map','Карта · указатель')}${read('winter','Что взять')}</div>
      ${button('cpSnowmobile','Снегоход и сани','compass')}
      ${select('nwCold','Состояние на холоде · по указанию Рефери',h.nwCold,coldStages.map(([s],i)=>[i,i?i+' · '+s:s]),true)}
      ${cold?`<div class="cpInset"><strong>${esc(cold)}</strong><p>Штрафы уже в листе. После лечения выберите «Без симптомов».</p></div>`:''}
      <div class="row wrapRow">${read('cold','Действие холода')}${read('optics','Кибернетика')}</div>
      ${button('cpNorthReferee','Рефери · спойлеры','book-marked')}
    </div></details>`
}

const models=nwGear.filter(item=>item.control!==undefined)
const signed=n=>n>0?'+'+n:String(n).replace('-','−')
export function snowmobile({show,modal}){
  show('Снегоход и сани',`<div class="cpFields nwTrip">
    <small>Нагрузка и контроль · с. 55–56</small>
    <label class="field"><span>Модель</span><select data-model>${models.map(m=>option(m.id,m.name,models[0].id)).join('')}</select></label>
    <div class="cpPair">
      <label class="field"><span>На снегоходе, фунты</span><input type="number" min="0" inputmode="numeric" value="0" data-load></label>
      <label class="field"><span>На санях, фунты</span><input type="number" min="0" inputmode="numeric" value="0" data-tow disabled></label>
    </div>
    <label class="euCheck"><input type="checkbox" data-sled>Буксирую самодельные сани</label>
    <div role="status" class="cpInset"></div>
    <small>Считайте людей и груз на снегоходе отдельно от груза на санях. 1 кг ≈ 2,2 фунта. За каждые полные 200 фунтов на машине −1. Сани дают −1 даже пустыми и ещё −1 за каждые полные 400 фунтов на них.</small>
    ${read('ride','О скорости и нагрузке')}
  </div>`)
  const root=modal.querySelector('.nwTrip'),result=root.querySelector('[role=status]')
  const tow=root.querySelector('[data-tow]'),sled=root.querySelector('[data-sled]')
  function update(){
    tow.disabled=!sled.checked
    const model=models.find(m=>m.id===root.querySelector('[data-model]').value)
    const trip=snowmobileTrip(model,root.querySelector('[data-load]').valueAsNumber,sled.checked?tow.valueAsNumber:null)
    if(!trip){result.textContent='Укажите нагрузку целым числом фунтов от нуля.';return}
    const limit=sled.checked?`Бездорожье · до ${trip.offRoad} миль/ч. Обледенелая дорога · до ${trip.ice} миль/ч.`:
      `На снегу или льду · до ${trip.ice} миль/ч.`
    result.innerHTML=`<strong>Контроль · ${signed(model.control)} − ${trip.penalty} = ${signed(trip.control)}</strong>
      <p>${limit} Безопасный манёвр · ${trip.safe} миль/ч.</p>
      <small>Штатно · экипаж ${model.fields.Экипаж}, пассажиры ${model.fields.Пассажиры}, груз ${model.fields.Груз}</small>`
  }
  root.oninput=update
  update()
}
