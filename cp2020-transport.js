// Основная книга, с. 71, 113, 181. Модификатор типа добавляется при броске.
// Для стандартных автомобилей известна прочность, но броня зависит от комплектации.
const car={type:'car',skill:'driving'}
const motorcycle={type:'motorcycle',skill:'motorcycle'}
const truck={type:'truck',skill:'driving'}
const rotor={type:'rotor',skill:'pilotRotor'}
const plane={type:'other',skill:'pilotFixed'}
const machine={type:'other',skill:'heavyMachinery'}
const ground={type:'other',skill:'driving'}
const boat={type:'boat',skill:null}
const standardCar=(speed,type='car')=>({
  ...car,type,speed,sdp:50,hint:'Для типового автомобиля взяты 50 SDP. У бронированных версий до 20 SP, включая окна (с. 181).'
})

// С. 181–182. Примеры для ручного расчёта. Отсутствие значения SP не означает нулевую защиту.
export const vehicleExamples={
  car:['Автомобиль','car',0,50],osprey:['Bell Boeing V-22B Osprey','tilt',0,200],
  train:['МагЛев · вагон','other',null,80],bell:['Bell F-152 Aerogyro','rotor',null,40],
  av4:['AV-4','av4',40,100],av6:['AV-6','av6',40,100],av7:['AV-7','av7',null,50]
}

// В той же группе каталога продаются поездки и дооснащение. Выбираем только машины.
const models=new Map([
  ['g-scooter',{...motorcycle,speed:'80 км/ч'}],
  ['g-motorcycle',{...motorcycle,speed:'105 км/ч на электротяге, 225 км/ч на CHOOH2'}],
  ['g-city-car',standardCar('64 км/ч')],
  ['g-subcompact',standardCar('145 км/ч')],
  ['g-sedan',standardCar('145 км/ч')],
  ['g-sports-car',standardCar('340 км/ч','sport')],
  ['g-luxury-car',standardCar('145 км/ч')],
  ['g-toyo-omega',standardCar()],
  ['g-av-7',{type:'av7',skill:'pilotAV',sdp:vehicleExamples.av7[3]}],
  ['g-metrocar',standardCar()],
  ['g-avante',standardCar(undefined,'sport')],
  ['g-v-22f',{type:'tilt',skill:'pilotRotor'}],
  ['g-luxus-14',standardCar()],

  ['cb-countach',{type:'sport',skill:'driving'}],
  ['cb-bensen-cascade',{...ground,hint:'Требуется Вождение 8 или выше.'}],
  ['cb-bmw-9018s',car],
  ['cb-thundergod',{...motorcycle,sp:0}],
  ['cb-shiva',{...motorcycle,handling:5,hint:'Снижение сложности манёвра на 5 учтено как +5 к броску.'}],
  ['cb-pedicab',{type:'other',skill:null}],
  ['cb-ambunaught',ground],
  ['cb-arasaka-riot-viii',ground],
  ['cb-worker-bee',machine],
  ['cb-bell-spy-eye',{...rotor,handling:-2,hint:'Штраф −2 к проверке манёвра уже учтён.'}],
  ['cb-sikorsky-dragon',{...rotor,hint:'Броня до 90 SP. Уточните значение у Рефери.'}],
  ['cb-av-9',{type:'other',skill:'pilotAV'}],
  ['cb-punknaught',{type:'other',skill:null,hint:'На защищённых участках в среднем 20 SP, остальные открыты. Каждый отсек имеет 60–80 SDP.'}],

  ['uk-wyvern',{type:'tilt',skill:'pilotRotor'}],
  ['uk-titan',machine],
  ['uk-pursuit',car],
  ['uk-metro-2',car],
  ['uk-landrover',truck],
  ['uk-kestrel',rotor],
  ['uk-patrol-boat',boat],
  ['uk-goodyear',{type:'other',skill:'pilotDirigible'}],

  ['gw-bell',{...plane,handling:0,hint:'В карточке манёвренность 500. Это значение не добавляется к броску.'}],
  ['gw-cetaen',{...boat,handling:0,hint:'В карточке манёвренность 25. Это значение не добавляется к броску.'}],

  ['nw-twin-otter',plane],
  ['nw-wolverine',ground],
  ['nw-arctic-cat',ground],
  ['nw-skidoo',ground],
  ['nw-grizzly',truck],
  ['nw-mitsubishi',car],
  ['nw-ford',truck],
  ['nw-lincoln',car],
  ['nw-toyota',truck],
  ['nw-patrol',car],
  ['nw-ford-half',truck],
  ['nw-grader',machine]
])

// Порядок узлов у машин разный. Для сохранения повреждений нужен постоянный ключ.
const partIds=new Map([
  ['кузов','body'],['двигатель','engine'],['шины','tires'],['окна','windows'],
  ['кабина','cabin'],['гусеницы','tracks'],['рулевые полозья','skis'],
  ['лобовое стекло','windshield'],['ковш','bucket']
])
function points(value){
  if(typeof value==='string'&&/^\d+$/.test(value.trim()))value=Number(value)
  return Number.isSafeInteger(value)&&value>=0?value:null
}
const split=value=>typeof value==='string'?value.trim().split(/\s*\/\s*/):[]

function vehicleParts(labels,fields){
  const names=split(labels),sp=split(fields.SP),sdp=split(fields.SDP)
  if(names.length!==sp.length||names.length!==sdp.length)return []
  const parts=names.map((name,i)=>({id:partIds.get(name.toLowerCase()),name,sp:points(sp[i]),sdp:points(sdp[i])}))
  if(parts.some(part=>!part.id||part.sp===null||part.sdp===null))return []
  return new Set(parts.map(part=>part.id)).size===parts.length?parts:[]
}

export function vehicleProfile(item){
  if(item?.kind!=='gear'||item.group!=='Транспорт')return null
  const model=models.get(item.id)
  if(!model)return null
  const fields=item.fields??{},labels=fields['Узлы для SP и SDP']
  const modifier=String(fields.Манёвренность??'').trim().replace('−','-')
  const handling=model.handling??(/^[+-]?\d+$/.test(modifier)?Number(modifier):0)
  const speed=model.speed??fields.Скорость??''
  const sp=labels!=null?null:model.sp??points(fields.SP)
  const sdp=labels!=null?null:model.sdp??points(fields.SDP)
  const parts=labels!=null?vehicleParts(labels,fields):[]
  const note=[item.note,model.hint].filter(Boolean).join(' ')
  return {type:model.type,skill:model.skill,speed,handling,sp,sdp,parts,note}
}

export function vehicleSections(profile){
  if(!profile)return []
  return profile.parts?.length?profile.parts:[{id:'hull',name:'Корпус',sp:profile.sp,sdp:profile.sdp}]
}
