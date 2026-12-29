// Item-specific settings are deliberately separate from personal notes.
// They belong to the physical item or replica, never to its catalogue entry.
const harper=['Личность Арфиста','Мировоззрение','Тип существа']
const options=new Map([
  ['Staff of Adornment',['Украсить посох','Держа посох, поместите до трёх Крошечных предметов весом до 1 фунта каждый. Они парят над навершием, пока посох у вас. Можно заставить их медленно вращаться.',['Первый предмет','Второй предмет','Третий предмет']]],
  ['Charlatan’s Die',['Выбрать грань','Выберите, что выпадет на этой к6. На обычные игровые броски предмет не влияет.',['Грань к6']]],
  ['Cloak of Many Fashions',['Изменить вид','Бонусное действие · меняются только стиль и цвет. Вес и свойства плаща прежние.',['Вид плаща']]],
  ['Shield of Expression',['Изменить выражение','Бонусное действие · выберите выражение лица на надетом щите или впишите своё.',['Выражение лица']]],
  ['Pipe of Smoke Monsters',['Выдохнуть дым','Магия · фигурка существа в кубе 1 фт. распадается за несколько секунд.',['Последний образ']]],
  ['Harper Pin',['Личность Арфиста','При настройке укажите, за кого вас принимает магия определения типа, местоположения и мировоззрения.',harper]],
  ['Silver Harper Pin',['Личность и мысли','При настройке выберите личность Арфиста. При чтении мыслей подмену можно заметить действием Изучение, Интеллект (Анализ) Сл 13.',[...harper,'Линия мыслей · до 25 слов']]],
  ['Talking Doll',['Научить фразам','Во время короткого отдыха держите куклу в 5 фт. Каждое условие должно сработать в 5 фт. от куклы. При потере настройки фразы исчезают.',
    Array.from({length:6},(_,i)=>['Фраза '+(i+1)+' · до 6 слов','Условие '+(i+1)]).flat()]],
  ["Elocutionist's Lexicon",['Вспомнить слово','Действие Магия · словарь открывается на нужном слове. Можно сохранить найденное слово и значение.',['Слово','Значение']]],
  ['Ensorcelled Missive',['Запечатать','Магия · без правильной фразы или жеста текст выглядит непонятным. Условие видно в файле героя, не записывайте реальные пароли.',['Условие вскрытия']]],
  ['Homeward Compass',['Указать ориентир','Магия · запомните текущее место или очистите поле, чтобы сбросить компас. На другом плане стрелка вращается произвольно.',['Место на текущем плане']]],
  ["Secret Keeper's Circlet",['Записать условие','При активации укажите событие. Если оно наступит за сутки, память об этом промежутке можно вернуть только Желанием. Лист не удаляет заметки.',['Условие забвения']]],
  ["Magewright's Gloves",['Рассчитать время','Для немагического изделия вы работаете за двоих. Укажите трудоёмкость в часах работы одного мастера.',['Инструменты','Трудоёмкость, ч.']]],
  ['Prosthetic Limb',['Выбрать конечность','Магия · закрепите или снимите протез. Пока вы живы, принудительно снять его нельзя.',['Заменённая конечность']]]
])
export const crafts=['алхимика','каллиграфа','картографа','пивовара','стеклодува','ювелира'].map(n=>'Инструменты '+n)
export function clearBondSettings({en},item){
  if(en==='Talking Doll'||en.endsWith('Harper Pin'))delete item.settings
}
function settings(en,values){
  const spec=options.get(en)
  if(!spec||!Array.isArray(values)||values.length!==spec[2].length||
    values.some(s=>typeof s!=='string'||s.length>180||/[\r\n]/.test(s)))return
  const rows=values.map(s=>s.trim())
  if(!rows.some(Boolean))return []
  const words=s=>s.split(/\s+/).length
  if(en==='Charlatan’s Die'&&!/^[1-6]$/.test(rows[0]))return
  if(en==="Magewright's Gloves"&&(!crafts.includes(rows[0])||!/^[1-9]\d{0,6}$/.test(rows[1])))return
  if(en==='Silver Harper Pin'&&words(rows[3])>25)return
  if(en.endsWith('Harper Pin')&&rows.slice(0,3).some(s=>!s))return
  if(en==='Talking Doll'&&rows.some((s,i)=>i%2?s&&!rows[i-1]:words(s)>6))return
  return rows
}
export function configureItem(entry,item,values){
  const rows=settings(entry.en,values)
  if(!rows)return false
  if(rows.length)item.settings=rows
  else delete item.settings
  return true
}
export function itemDetails(state,item){
  const en=state.entry.en,spec=options.get(en)
  if(!spec)return
  if(!state.attuned)clearBondSettings(state.entry,item)
  if(!state.active)return
  const [title,note,labels]=spec,values=item.settings||[]
  state.details={title,note,labels,values}
  const text=values.map((v,i)=>v&&labels[i].split(' · ')[0]+' · '+v).filter(Boolean)
  if(en==="Magewright's Gloves"&&values.length)text.push('В перчатках · '+Number(values[1])/2+' ч.')
  state.effect=text.join(' · ')||note
}
