import {attributes,short,peoples,backgrounds,classes,general,armor,kit,skillFeats} from './pf2-data.js'
import {skillOptions,skillNote,moves,canAct,check,degrees,recoveryDC,limit} from './pf2.js'
import {esc,icon,button,ib,select,info,textField,editHero,nameOf,portrait,portraitChoices,standardPortrait,sprite,stepNav as nav} from './views.js'
import {sign} from './rules.js'

const labels=['Народ','Происхождение','Класс','Характеристики','Навыки','Черты','Снаряжение','Личность','Лист персонажа']
export const stepNav=active=>nav(active,labels,['scan-face','scroll-text','swords','chart-no-axes-column','award','stars','backpack','feather','file-text'])
const grid=body=>`<div class="fields two">${body}</div>`
const list=map=>Object.entries(map).map(([k,x])=>[k,x.name||x[0]])
const lines=items=>items.map(([name,text])=>info(name,text)).join('')
const tag=text=>`<span>${esc(text)}</span>`
const tags=items=>`<div class="tags">${items.filter(Boolean).map(tag).join('')}</div>`
const choice=(h,key,map,title)=>select(key,title,h[key],list(map))+info(map[h[key]][0],map[h[key]][1])
const level=h=>select('level','Уровень',h.level,[[1,'1 · Начало пути'],[2,'2 · Новые черты']],true)
const rogue=h=>h.profession==='rogue'
const stats=d=>`<div class="pfStats">${short.map((k,i)=>`<div title="${attributes[i]}"><small>${k}</small><b>${sign(d.mods[i])}</b></div>`).join('')}</div>`
function combat(h,d){
  return '<div class="combat">'+[['shield','КБ',d.ac],['heart','ПЗ',(d.hp-h.damage)+' / '+d.hp],['eye','Внимание',sign(d.perception)],['footprints','Скорость',d.speed+' фт.']].map(([ico,txt,value])=>
    `<div>${icon(ico)}<b>${value}</b><small>${txt}</small></div>`).join('')+'</div>'
}
export function summary(h,d){
  return `<div class="identity"><button class="portrait" data-action="edit" aria-label="Изменить портрет и имя">${portrait(h)}<em>${icon('image-plus',16)}</em></button>
    <button class="plain hero-name" data-action="edit"><span>${esc(nameOf(h))}</span>${icon('pencil',15)}</button>
    <p>${d.r.name}<i></i>${d.c.name}<i></i>${h.level} ур.</p></div>
    ${combat(h,d)}<div class="sideStats">${stats(d)}
    ${d.checks.slice(1,4).map(t=>`<div class="between prof"><span>${t.key}</span><b>${sign(t.bonus)}</b></div>`).join('')}
    ${button('step','Лист персонажа','scroll-text','primary wide',8)}</div>`
}
function folk(h,d){
  const r=d.r
  return `<div class="between speciesHeading"><h2>Выберите народ</h2>${portraitChoices(h)}</div>
    <div class="gallery pfGallery">${Object.entries(peoples).map(([k,x])=>
      `<button class="card" data-action="pfFolk" data-value="${k}" aria-pressed="${h.ancestry===k}">${standardPortrait(x.art,h.portraitStyle)}<strong>${x.name}</strong>${h.ancestry===k?'<i>'+icon('check',14)+'</i>':''}</button>`).join('')}</div>
    ${tags([r.small?'Маленький':'Средний',r.hp+' ПЗ народа',r.speed+' фт.',d.vision,r.languages])}
    ${grid(textField(h,'name','Имя героя','Без имени')+select('heritage','Родословная',h.heritage,list(r.heritages)))}
    ${lines([r.heritages[h.heritage]])}
    ${h.heritage==='versatile'?choice(h,'general',general,'Общая черта'):''}
    ${choice(h,'ancestryFeat',r.feats,'Черта народа')}
    ${h.ancestryFeat==='obsession'?textField(h,'lore','Тема Знания'):''}`
}
function background(h,d){
  const b=d.b
  return `<h2>Происхождение</h2><p>Чем вы занимались до приключений?</p><div class="pfOptions">${Object.entries(backgrounds).map(([id,o])=>
    `<button data-action="pfBackground" data-value="${id}" aria-pressed="${id===h.background}"><b>${o.name}</b><small>${o.skill} · ${o.options.map(i=>short[i]).join(' / ')}</small></button>`).join('')}</div>
    ${info('Обучение',b.skill+' и Знание · '+b.lore)}${info(b.feat,b.text)}
    <p>Одно повышение на выбор из двух и одно свободное. Их можно поменять на этапе «Характеристики».</p>`
}
function profession(h,d){
  return `<div class="between"><h2>Класс</h2>${level(h)}</div>
    <div class="pfOptions">${Object.entries(classes).map(([id,c])=>
      `<button data-action="pfClass" data-value="${id}" aria-pressed="${h.profession===id}"><span class="portrait">${sprite(id==='fighter'?2:9,'classes')}</span><b>${c.name}${id==='rogue'?' · вор':''}</b><small>${c.hp} ПЗ/ур. · ${c.keys.map(i=>short[i]).join(' / ')}</small></button>`).join('')}</div>
    <p class="muted">Смена класса заново подбирает повышения, черты класса и базовое снаряжение.</p>
    ${info('Эксперт',d.checks.slice(0,4).filter(x=>x.rank===2).map(x=>x.key).join(', ')+(rogue(h)?'':', атаки'))}
    ${rogue(h)?'':select('baseSkill','Навык воина',h.baseSkill,['Акробатика','Атлетика'])}
    ${lines(d.c.traits)}`
}
function boosts(h,d){
  const options=attributes.map((name,i)=>[i,name])
  const group=(key,label,available=options)=>h[key].map((v,i)=>select(key+'.'+i,label+' '+(i+1),v,available.filter(([n])=>n===v||!h[key].includes(n)),true)).join('')
  const r=d.r
  return `<h2>Повышения характеристик</h2>${stats(d)}
    <p>В каждой группе одна характеристика повышается только один раз. В разных группах повышения складываются.</p>
    <h3>${r.name}</h3>
    ${r.boosts?select('traditional','Повышения народа',Number(h.traditional),[[0,'Два свободных'],[1,r.boosts.map(i=>'+'+short[i]).join(', ')+' и −'+short[r.flaw]+' · одно свободное']],true):''}
    ${grid(group('folk','Свободное',options.filter(([i])=>!h.traditional||!r.boosts.includes(i))))}
    <h3>Происхождение · ${d.b.name}</h3>
    ${grid(select('origin.0','На выбор',h.origin[0],d.b.options.map(i=>options[i]),true)+select('origin.1','Свободное',h.origin[1],options.filter(([i])=>i!==h.origin[0]),true))}
    ${select('key','Ключевая характеристика · '+d.c.name,h.key,d.c.keys.map(i=>options[i]),true)}
    <h3>Четыре свободных повышения</h3>${grid(group('free','Повышение'))}`
}
function training(h,d){
  const {locked,available,count}=d.trainingInfo
  return `<h2>Обучение навыкам</h2>
    <p>Уже получены от происхождения, класса и родословной</p>${tags([...locked,'Знание · '+d.b.lore])}
    <p>Дополнительные навыки с учётом Интеллекта и замен совпавших навыков · ${count}</p>
    ${grid(h.trained.map((v,i)=>select('trained.'+i,'Навык '+(i+1),v,available.filter(x=>x===v||!h.trained.includes(x)))).join(''))}
    ${rogue(h)&&h.level===2?select('expert','2-й уровень · Эксперт',h.expert,[...locked,...h.trained]):''}
    ${info('Языки',d.r.languages)}${textField(h,'languages','Дополнительные языки · '+d.extraLanguages,'Запишите выбранные языки')}`
}
function feats(h,d){
  const options=skillOptions(h),all=d.c.feats
  const cls=(key,title,filter)=>choice(h,key,Object.fromEntries(Object.entries(all).filter(filter)),title)
  const skill=(key,title,items)=>select(key,title,h[key],items)+info(h[key],skillNote(h[key]))
  return `<div class="between"><h2>Черты</h2>${level(h)}</div>
    <p>Учитываются обучение и уровень. При смене навыков недоступную черту заменяет первая подходящая.</p>
    ${info('От народа',d.r.feats[h.ancestryFeat][0])}${info('От происхождения',d.b.feat)}
    ${cls('classFeat','1-й уровень · Черта класса',([,x])=>!x[2])}
    ${rogue(h)?skill('skillFeat','1-й уровень · Черта навыка',options):''}
    ${h.level===2?cls('secondFeat','2-й уровень · Черта класса',([k])=>k!==h.classFeat)+
      skill('secondSkill','2-й уровень · Черта навыка',options.filter(k=>!rogue(h)||k!==h.skillFeat))+
      (rogue(h)?button('step','Выбрать навык эксперта','award','small',4):''):'<p>На 2-м уровне откроются ещё одна черта класса и черта навыка.</p>'}`
}
const trainingGear=(h,d)=>tags([d.gold.toLocaleString('ru')+' зм осталось','Нагрузка '+d.bulk+' / '+(5+d.mods[0]),d.speed+' фт.','КБ '+d.ac])
const weapon=(h,d)=>d.w.name+' · 1к'+d.w.die+(d.dmg?sign(d.dmg):'')+(h.sneak?' + 1к6':'')
function gear(h,d){
  const options=map=>Object.entries(map).filter(([,x])=>!rogue(h)||!x.medium).map(([k,x])=>[k,x.name+' · '+(x.price/100).toLocaleString('ru')+' зм'])
  return `<h2>Снаряжение</h2><p>Стартовый бюджет 15 зм. Авторасчёт учитывает выбранные предметы из базового набора.</p>
    ${trainingGear(h,d)}
    ${grid(select('kit','Основная атака',h.kit,options(kit))+select('armor','Доспех',h.armor,options(armor)))}
    ${select('shield','Щит',Number(h.shield),[[0,'Без щита'],[1,'Стальной щит · 2 зм']],true)}
    ${info('Удар '+sign(d.baseAttack),weapon(h,d))}${info(d.a.name,'Бонус +'+d.a.bonus+(d.a.cap<99?' · Предел ЛОВ +'+d.a.cap:'')+(d.penalty?' · Штраф проверок −'+d.penalty:''))}
    ${textField(h,'equipment','Остальные предметы и монеты','Ручная запись вне авторасчёта',true)}`
}
const personal=h=>`<h2>Личность героя</h2>${editHero(h)}${textField(h,'player','Игрок')}${textField(h,'appearance','Внешность','',true)}${textField(h,'past','История','',true)}${textField(h,'notes','Заметки','',true)}`
export function editor(h,d,{step}){
  if(step===8)return sheet(h,d)
  const body=[folk,background,profession,boosts,training,feats,gear,personal][step](h,d)
  return `<div class="pfBuilder">${body}<div class="bottom between">
    ${step?button('step','Назад','chevron-left','plain',step-1):button('library','Мои герои','users-round','plain')}
    ${button('step',labels[step+1],'arrow-right','primary',step+1)}</div></div>`
}
export function sheetNav(h,d){
  const targets=[['top','Обзор','user'],['attacks','Ход','swords'],['resources','Здоровье','heart'],['skills','Навыки','award'],['features','Черты','stars'],['inventory','Снаряжение','backpack'],['notes','Заметки','feather']]
  const hp=d.hp-h.damage
  return `<div class="quickHp">
    ${ib('pfHP','minus','Потерять 1 ПЗ',-1,h.dead?'disabled':'')}
    ${button('jump',hp+'/'+d.hp+(h.temp?' +'+h.temp:''),'heart','plain','resources')}
    ${ib('pfHP','plus','Восстановить 1 ПЗ',1,h.dead||!h.damage?'disabled':'')}
    </div><div id="jumpLinks">${targets.map(([key,label,ico])=>button('jump',label,ico,'plain',key)).join('')}</div>`
}
const num=(h,k,name,max=99)=>`<label class="field"><span>${name}</span><input type="number" inputmode="numeric" min="${k==='manual'?0:1}" max="${max}" placeholder="Авто" data-pf-number="${k}" value="${h[k]||''}"></label>`
const unavailable=when=>when?'disabled':''
export function result(die,bonus,dc){
  const {grade,total,shift}=check(die,bonus,dc)
  return `<b class="degree${grade}">${degrees[grade]}</b> · ${die} ${sign(bonus)} = ${total} против ${dc}${shift?' · '+sign(shift)+' ступ.':''}`
}
function event(m){
  const roll=m.die?' · '+result(m.die,m.bonus,m.target):''
  const effect=m.id==='intimidating'&&m.damage?' · Испуг '+(check(m.die,m.bonus,m.target).grade===3?2:1):''
  return `<li>${moves[m.id].name}${roll}${m.damage?' · <strong>'+m.damage+' урона</strong>':''}${effect}</li>`
}
function turn(h,d){
  const left=d.left,down=h.damage===d.hp
  const action=id=>{
    const {name,cost,reaction}=moves[id]
    const shield=id==='raise',strike=id==='strike'
    const text=shield?(d.raised?'Щит поднят':'Поднять щит +2'):name+(strike?' '+sign(d.attack):reaction?' '+sign(d.baseAttack):'')
    return button('pfAct',(reaction?'↶':'◆'.repeat(cost))+' '+text,'',strike?'primary':'',id,unavailable(!canAct(h,d,id)))
  }
  return `<section data-part="attacks"><div class="between"><h3>Ход ${h.turn}</h3>
    <div class="pfPips" aria-label="Осталось действий — ${left}">${'◆'.repeat(left)}<span>${'◇'.repeat(3-left)}</span></div>
    ${button('pfReaction','Реакция '+Number(h.reaction)+'/1','','small','',`aria-pressed="${h.reaction}" ${unavailable(down)}`)}</div>
    <div class="pfNumbers">${num(h,'manual','Ваш к20',20)}${num(h,'target','КБ цели')}${num(h,'dc','СЛ проверки')}</div>
    <div class="between pfWeapon"><strong>${weapon(h,d)}</strong><small>Штраф ${d.map?'−'+d.map:'0'}</small></div>
    ${rogue(h)&&d.w.finesse?button('pfSneak','Скрытая атака · 1к6','','small','',`aria-pressed="${h.sneak}"`):''}
    <div class="pfMoves">${['strike',...(h.shield?['raise']:[]),'move','other',...d.classFeats.filter(k=>Object.hasOwn(moves,k)),'combat',...(rogue(h)?[]:['reactive'])].map(action).join('')}</div>
    <ol class="pfLog" aria-live="polite">${h.log.map(event).join('')}</ol>
    <div class="between">${button('pfUndo','Отменить','','plain','',unavailable(!h.log.length))}${button('pfNext','Следующий ход','arrow-right','small picked')}</div></section>`
}
const condition=(h,d)=>h.dead?'Погиб':h.dying?'При смерти '+h.dying+' / '+limit(h):h.damage===d.hp?'Без сознания':''
function health(h,d){
  const canBlock=h.profession==='fighter'&&d.raised&&h.reaction&&h.damage<d.hp
  return `<section data-part="resources">
    <div class="between"><h3>Здоровье · ${d.hp-h.damage}/${d.hp}</h3>${ib('pfState','pencil','Изменить здоровье и состояния')}</div>
    <div class="pfGauge"><i style="width:${100*(1-h.damage/d.hp)}%"></i></div>
    ${tags([condition(h,d),h.wounded&&'Ранение '+h.wounded,h.fear&&'Испуг '+h.fear,h.temp&&'Временные ПЗ '+h.temp])}
    ${h.dead?'':`<div class="pfHealth"><input id="hpAmount" type="number" inputmode="numeric" min="1" max="9999" aria-label="Количество ПЗ" placeholder="ПЗ">
      ${button('pfDamage','Урон','','danger') }${button('pfHeal','Лечение','','','',unavailable(!h.damage))}</div>
      <div class="row wrapRow pfFlags"><label><input id="pfCritical" type="checkbox"> Критический</label>${canBlock?'<label><input type="checkbox" id="pfBlock"> Блок щитом</label>':''}</div>
      ${h.dying?button('pfRecovery','Восстановление · СЛ '+recoveryDC(h),'dices','wide picked'):''}`}
    <div id="hpResult" role="status"></div>
    ${h.shield?info('Стальной щит',h.shieldHP+'/20 ПЗ · '+(!h.shieldHP?'уничтожен':h.shieldHP<=10?'сломан':d.raised?'поднят · КБ +2':'твёрдость 5')):''}
    ${info('Очки героя',h.heroPoints+'/3 · Опыт '+h.xp)}
    ${button('pfState','Состояния и опыт','','small wide')}</section>`
}
export function stateForm(h,d){
  const field=(k,label,v,max)=>`<label class="field"><span>${label}</span><input type="number" inputmode="numeric" name="${k}" min="0" max="${max}" value="${v}" required></label>`
  return `<form id="pfState">${grid(field('hp','Текущие ПЗ',d.hp-h.damage,d.hp)+field('temp','Временные ПЗ',h.temp,9999)+
    field('wounded','Ранение',h.wounded,9)+field('dying','При смерти',h.dead?limit(h):h.dying,limit(h))+
    field('fear','Испуг',h.fear,9)+field('heroPoints','Очки героя',h.heroPoints,3)+field('xp','Опыт',h.xp,99999)+
    (h.shield?field('shieldHP','ПЗ щита',h.shieldHP,20):''))}
    <p>Ручная правка. Положительные ПЗ снимут состояние «При смерти». При 0 ПЗ и значении ${limit(h)} герой погибает.</p>
    <button class="primary wide">Сохранить</button></form>`
}
function checks(h,d,paper){
  return `<section data-part="skills"><div class="between"><h3>Проверки</h3>${paper?'':ib('step','pencil','Выбрать навыки',4)}</div>
    ${stats(d)}${paper?'':`<p class="muted">Нажмите для броска · СЛ <span id="pfDC">${h.dc}</span></p>`}
    <div class="pfChecks">${d.checks.map(({key,rank,bonus,attr},i)=>
      `<button class="plain" data-action="pfCheck" data-value="${i}"><span>${esc(key)} ${attr!==undefined?'<small>'+short[attr]+'</small>':''}</span><small>${['—','Обучен','Эксперт'][rank]}</small><b>${sign(bonus)}</b></button>`).join('')}</div></section>`
}
export function sheet(h,d,paper=false){
  const edit=(title,n)=>`<div class="between"><h3>${title}</h3>${paper?'':ib('step','pencil','Изменить · '+title,n)}</div>`
  const profile=`<div class="sheetTop" data-part="top"><div class="profile"><div class="portrait">${portrait(h)}</div><div>
    <button class="plain hero-name" data-action="edit"><span>${esc(nameOf(h))}</span>${icon('pencil',15)}</button>
    <p>${d.r.name} · ${d.c.name}${rogue(h)?' (вор)':''} · ${h.level} ур.</p><small>${d.r.heritages[h.heritage][0]} · Происхождение — ${d.b.name}</small></div></div>
    ${combat(h,d)}<div class="passive"><div class="between"><span>СЛ класса</span><b>${d.dc}</b></div>
    <div class="between"><span>Очки героя</span><b>${h.heroPoints}/3</b></div><div class="between"><span>Опыт</span><b>${h.xp}</b></div></div></div>`
  const inventory=`<section data-part="inventory">${edit('Снаряжение',6)}
    ${info('Удар '+sign(d.baseAttack),weapon(h,d))}${info('Защита',d.a.name+(h.shield?' · Стальной щит '+h.shieldHP+'/20':''))}
    ${trainingGear(h,d)}${h.equipment?info('Прочее',h.equipment):''}</section>`
  const notes=`<section data-part="notes">${edit('Личность',7)}
    ${lines([['Игрок',h.player],['Зрение',d.vision],['Языки',[d.r.languages,h.languages].filter(Boolean).join(', ')],['Внешность',h.appearance],['История',h.past]].filter(([,v])=>v))}
    ${paper?info('Заметки',h.notes):textField(h,'notes','Заметки','',true)}</section>`
  const features=`<section data-part="features">${edit('Черты и умения',5)}${lines(d.features)}</section>`
  if(paper)return `<div class="sheet pfPaper"><h3>Pathfinder 2e · Remaster</h3>${profile}${info('Состояния',[condition(h,d),'Ранение '+h.wounded,'Испуг '+h.fear,'Временные ПЗ '+h.temp].filter(Boolean).join(' · '))}${inventory}${checks(h,d,true)}${features}${notes}</div>`
  return `<div class="sheet pfSheet">${profile}<div class="sheetColumns">${checks(h,d,false)}
    <div class="sheetColumn"><div class="sheetDuo">${turn(h,d)}${health(h,d)}</div><div class="sheetDuo">${features}<div class="sheetColumn">${inventory}${notes}</div></div></div></div></div>`
}
export const notice=`<details><summary>Pathfinder · ORC NOTICE ${icon('chevron-down')}</summary><p>This product is licensed under the ORC License held in the Library of Congress at TX 9-307-067 and available online at various locations including www.azoralaw.com/orclicense, www.gencon.com/orclicense and others. All warranties are disclaimed as set forth therein.</p><p>Attribution: This product is based on the following Licensed Material:</p><p>Pathfinder Player Core © 2023 Paizo Inc., Designed by Logan Bonner, Jason Bulmahn, Stephen Radney-MacFarland, and Mark Seifter. Authors: Alexander Augunas, Kate Baker, Logan Bonner, Jason Bulmahn, Carlos Cabrera, Calder CaDavid, James Case, Eleanor Ferron, Steven Hammond, Joan Hong, Vanessa Hoskins, James Jacobs, Jenny Jarzabski, Erik Keith, Dustin Knight, Lyz Liddell, Luis Loza, Patchen Mortimer, Dennis Muldoon, Stephen Radney-MacFarland, Mikhail Rekun, David N. Ross, Michael Sayre, Mark Seifter, Kendra Leigh Speedling, Mark Thompson, Clark Valentine, Andrew White, Landon Winkler, and Linda Zayas-Palmer.</p><p>Reserved Material: All trademarks, trade dress, artwork, characters and proper names, except to the extent included in Licensed Material. This notice covers only PF2e game mechanics and rules text. Software, unrelated D&D content and interface assets are not offered under the ORC License.</p><p>Expressly Designated Licensed Material: None in addition to the material licensed under the ORC License.</p><p>Pathfinder is a trademark of Paizo Inc. This independent project is not affiliated with or endorsed by Paizo Inc.</p></details>`
export function reference(h,d){
  const articles=new Map([
    ['Ход и реакция','В начале своего хода восстановите три действия и реакцию. Кнопка «Следующий ход» также убирает поднятый щит и уменьшает испуг на 1. Реакцию, использованную вне листа, можно отметить вручную.'],
    ['Броски и инициатива','Оставьте к20 пустым для автоматических бросков или укажите свой результат для всех проверок. В начале боя для инициативы обычно бросают Внимание. Ведущий может выбрать другой навык.'],
    ['Степени успеха','Результат не ниже СЛ даёт успех, превышение на 10 даёт критический успех. Ниже СЛ — провал, на 10 ниже или хуже — критический провал. Натуральные 20 и 1 сдвигают итог на одну ступень вверх или вниз.'],
    ['Штраф за последовательные атаки','Вторая атака в ход получает −5, следующие −10. Для быстрого оружия штрафы −4 и −8. «Другая атака» расходует действие и учитывает штраф без броска.'],
    ['Поднять щит','До начала следующего хода исправный стальной щит даёт +2 к КБ. При 10 ПЗ и ниже он сломан. Можно поправить ПЗ после ремонта в «Состояниях».'],
    ['При смерти','При падении до 0 ПЗ от обычного урона добавьте к ранению 1, от критического — 2. В начале своего хода нажмите «Восстановление». СЛ обычно равна 10 плюс значение состояния. При потере состояния увеличьте ранение на 1.'],
    ['Очки героя','Потратьте одно очко на переброс своей проверки и примите новый результат. Если при смерти состояние должно вырасти, можно потратить все оставшиеся очки, минимум одно, для стабилизации без увеличения ранения. Измените значения вручную.'],
    ['Уровень умения','Без обучения бонус умения равен 0. Обученный получает уровень +2, эксперт — уровень +4. Ситуативные бонусы и исключения из правил проверяйте с ведущим.'],
    ...d.features,
    ...Object.values(peoples).flatMap(p=>[...Object.values(p.heritages),...Object.values(p.feats)]),
    ...Object.values(backgrounds).map(b=>[b.feat,b.text]),
    ...Object.values(classes).flatMap(c=>[...c.traits,...Object.values(c.feats)]),
    ...Object.values(general),...Object.keys(skillFeats).map(k=>[k,skillNote(k)])
  ])
  return `<p>PF2e Remaster · краткие памятки Кузницы. <a href="https://pf2.ru/rules/player-core/playing-the-game" target="_blank" rel="noopener">Правила на PF2.ru ${icon('external-link',14)}</a></p>
    <input id="pfSearch" type="search" aria-label="Поиск по памяткам" placeholder="Поиск по памяткам" autocomplete="off">
    <div id="pfArticles">${[...articles].map(([title,text])=>`<details><summary>${esc(title)}${icon('chevron-down')}</summary><p>${esc(text)}</p></details>`).join('')}</div>
    <p id="pfEmpty" hidden>Ничего не найдено</p>${notice}`
}
export const systems=()=>`<div class="pfSystems">
  <button data-action="createDnd">${icon('swords',26)}<span><b>D&amp;D 5e24</b><small>Уровни 1–20 · 13 классов · Long Story Short</small></span>${icon('chevron-right')}</button>
  <button data-action="createPF">${icon('stars',26)}<span><b>Pathfinder 2e · Remaster</b><small>Уровни 1–2 · 8 народов · воин и плут-вор</small></span>${icon('chevron-right')}</button>
  </div><p>Система закрепляется за новым героем. Оба вида героев доступны в общей библиотеке.</p>`
