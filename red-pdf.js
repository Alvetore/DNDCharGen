// Редактируемая копия полного листа Kr45n1y. Модуль и pdf-lib загружаются
// только для экспорта и печати. Проверяем точный шаблон до разбора PDF.
import {PDFDocument,PDFHexString,PDFString,PDFName,PDFCheckBox,PDFButton,PDFDict,PDFObjectCopier,PDFPage,
  pushGraphicsState,popGraphicsState,concatTransformationMatrix,drawObject} from './assets/pdf-lib.js'
import {codes,widths,digest,size} from './red-pdf-font.js'
import {pdfValues,fieldTitle} from './red-pdf-values.js'
import {gearNoteItems} from './red-pdf-gear.js'
import {copyField} from './red-pdf-pages.js'
import {fileDigest} from './local-file.js'

const name=PDFName.of
const hex=n=>n.toString(16).padStart(4,'0')
const message='Встроенный исходный файл листа повреждён. Обновите Кузницу и повторите попытку.'
export async function verifyForm(file){
  if(file?.size!==size)throw Error(message)
  if(!globalThis.crypto?.subtle)throw Error('Для проверки бланка откройте Кузницу через HTTPS или на localhost.')
  const data=await file.arrayBuffer()
  if(await fileDigest(data)!==digest)throw Error(message)
  return data
}

// Собираем только нужные страницы. Ссылки /P ведут обратно на страницу,
// а /Parent у виджета иногда ведёт на поле с другой страницы. Без разрыва
// этих связей копирование затянет в результат и исключённые части бланка.
async function assemble(data,pages){
  if(3+pages.weapons+pages.transport+pages.deck+pages.reference>150)
    throw Error('Слишком много страниц. Отключите дополнительные листы или сохраните героя в JSON.')
  const source=await PDFDocument.load(data,{updateMetadata:false})
  const doc=await PDFDocument.create({updateMetadata:false})
  const {context:ctx}=doc,fields=new Set(),root=doc.getForm().acroForm.dict
  const copier=PDFObjectCopier.for(source.context,ctx)
  const form=source.getForm().acroForm.dict
  for(const key of ['DA','DR'])root.set(name(key),copier.copy(form.get(name(key))))
  doc.catalog.set(name('Lang'),PDFString.of('ru-RU'))
  const counts=[1,1,+!pages.edge,+pages.edge,pages.weapons,pages.transport,pages.deck,pages.reference]
  for(const [index,count] of counts.entries()){
    if(!count)continue
    const page=source.getPage(index).node
    for(const entry of page.Annots()?.asArray()||[]){
      const widget=source.context.lookup(entry)
      widget.delete(name('P'))
      const parent=widget.lookup(name('Parent'))
      if(!parent)continue
      // Общими должны остаться только повторяющиеся характеристики стр. 1.
      // В бланке «Щит» брони и «Щит» в программах ошибочно объединены.
      const title=parent.lookup(name('T')).decodeText()
      if(index===0&&title!=='Щит')continue
      widget.delete(name('Parent'))
      for(const [key,value] of parent.entries()){
        if(key!==name('Kids')&&!widget.has(key))widget.set(key,value)
      }
      if(index===6&&title==='Щит')widget.set(name('T'),PDFHexString.fromText('Программа_Щит'))
    }
    for(let copy=0;copy<count;copy++){
      const node=copier.copy(page)
      const ref=ctx.register(node)
      doc.addPage(PDFPage.of(node,ref,doc))
      if(copy){
        // Копии используют тот же фон, но у каждой свои поля и объекты печати.
        node.set(name('Resources'),node.Resources().clone())
        node.set(name('Annots'),ctx.obj(node.Annots().asArray().map(entry=>{
          const widget=ctx.lookup(entry).clone()
          widget.set(name('T'),PDFHexString.fromText(copyField(widget.lookup(name('T')).decodeText(),copy)))
          return ctx.register(widget)
        })))
      }
      for(const entry of node.Annots()?.asArray()||[]){
        const widget=ctx.lookup(entry)
        widget.set(name('P'),ref)
        fields.add(widget.get(name('Parent'))||entry)
      }
    }
  }
  root.set(name('Fields'),ctx.obj([...fields]))
  return doc
}

// В бланке уже есть Futura с кириллицей, но /WinAnsiEncoding её не адресует.
// Даём тому же FontFile2 Unicode-карту для отображения, поиска и копирования.
function unicodeFont(ctx,form){
  const fonts=form.lookup(name('DR')).lookup(name('Font'))
  const descriptor=fonts.lookup(name('FuturaPT-Book')).get(name('FontDescriptor'))
  const descendant=ctx.register(ctx.obj({Type:'Font',Subtype:'CIDFontType2',BaseFont:'FuturaPT-Book',
    FontDescriptor:descriptor,CIDToGIDMap:'Identity',W:[0,widths],
    CIDSystemInfo:{Registry:PDFString.of('Adobe'),Ordering:PDFString.of('Identity'),Supplement:0}}))
  const map=new Map()
  for(const [letter,code] of Object.entries(codes))if(!map.has(code))map.set(code,letter.charCodeAt(0))
  const lines=Array.from(map,([g,u])=>'<'+hex(g)+'> <'+hex(u)+'>')
  let cmap='/CIDInit /ProcSet findresource begin\n12 dict begin\nbegincmap\n'+
    '/CIDSystemInfo << /Registry (Adobe) /Ordering (UCS) /Supplement 0 >> def\n'+
    '/CMapName /RED-UCS def\n/CMapType 2 def\n1 begincodespacerange\n<0000> <FFFF>\nendcodespacerange\n'
  while(lines.length){
    const block=lines.splice(0,100)
    cmap+=block.length+' beginbfchar\n'+block.join('\n')+'\nendbfchar\n'
  }
  cmap+='endcmap\nCMapName currentdict /CMap defineresource pop\nend\nend'
  const font=ctx.register(ctx.obj({Type:'Font',Subtype:'Type0',BaseFont:'FuturaPT-Book',Encoding:'Identity-H',
    DescendantFonts:[descendant],ToUnicode:ctx.register(ctx.flateStream(cmap))}))
  fonts.set(name('RedText'),font)
  return font
}
const glyph=c=>codes[c]??codes['?']
const width=s=>Array.from(s).reduce((sum,c)=>sum+widths[glyph(c)],0)/1000
const encode=s=>Array.from(s,c=>hex(glyph(c))).join('')
const tidy=s=>s.normalize('NFC').replace(/\r\n?/g,'\n').replace(/[^\S\n]/gu,' ').replace(/→/g,'>').trim()

// Сначала переносим по словам, затем делим очень длинные слова по символам.
function wrap(text,limit){
  const lines=[]
  for(const para of text.split('\n')){
    let line='',length=0
    for(const word of para.split(/ +/)){
      if(line&&length+width(' ')+width(word)>limit){
        lines.push(line)
        line=''
        length=0
      }
      for(const c of (line?' ':'')+word){
        const w=widths[glyph(c)]/1000
        if(length+w>limit&&line){lines.push(line);line='';length=0}
        line+=c
        length+=w
      }
    }
    lines.push(line)
  }
  return lines
}
function ellipsis(line,limit){
  if(width(line)<=limit)return line
  let s='',w=width('…')
  for(const c of line){
    w+=widths[glyph(c)]/1000
    if(w>limit)break
    s+=c
  }
  return s.trimEnd()+'…'
}
function fit(text,w,h,multi,compact){
  const max=Math.min(h*.78,multi?10:h>18?16:10)
  // Высота ячеек «Заметки» у снаряжения разная. Вмещаем две строки
  // в границы самой ячейки, не занимая место следующего предмета.
  const space=compact?Math.min(h,2*6.4):h-1
  const min=compact?space/2:6.5
  if(!multi){
    const line=text.replace(/\n+/g,' '),pt=Math.min(max,w/(width(line)||1))
    return pt<min?{pt:min,lines:[ellipsis(line,w/min)],more:true}:{pt,lines:[line]}
  }
  const longest=text.split(/\s+/).reduce((n,word)=>Math.max(n,width(word)),0)
  const start=Math.max(min,Math.min(max,w/(longest||1)))
  for(let pt=start;pt>=min;pt=Math.max(min,pt-.5)){
    const advance=compact?pt:pt*1.12
    const lines=wrap(text,w/pt),n=Math.max(1,Math.floor(space/advance))
    if(lines.length<=n)return {pt,lines,advance}
    if(pt===min){
      lines.length=n
      lines[n-1]=ellipsis(lines[n-1]+'…',w/pt)
      return {pt,lines,advance,more:true}
    }
  }
}
function draw(text,x,y,pt){
  return `BT /RedText ${pt.toFixed(2)} Tf ${x.toFixed(2)} ${y.toFixed(2)} Td <${encode(text)}> Tj ET\n`
}
// Светло-серые подписи впечатаны в сам лист, а не в подсказки формы.
// Оставляем под них место даже у длинных имён и многострочных записей.
const captionWidth={
  'Имя':24,'Роль':25,'Ролевой навык':41,'Броня_голова':28,'Броня_тело':23,'Щит':21,
  'Заметки_оружие_1':37,'Заметки_оружие_2':37,'Прозвище':48,'Жильё':32,'Аренда':33,'Образ_жизни':33,
  'Культурные_корни':53,'Личность':43,'Одежда_и_личный_стиль':73,'Причёска':43,
  'Главная_ценность':43,'Отношение_к_людям':52,'Самый_ценный_человек':65,'Самое_ценное_имущество':67,
  'Семейная_предыстория':63,'Окружение_в_детстве':52,'Семейный_кризис':45,'Жизненные_цели':54,
  'Навык_управления':84,'Навык_ремонта':72,'Тип_транспорта':22
}
function setText(ctx,field,font,value,extra,gearItem){
  const key=field.getName(),dict=field.acroField.dict
  const text=tidy(String(value))
  const widgets=field.acroField.getWidgets()
  const multi=!!gearItem||field.isMultiline?.()||widgets[0].getRectangle().height>=28||key==='Образ_жизни'||key==='Жильё'
  if(multi)field.enableMultiline()
  dict.set(name('V'),PDFHexString.fromText(String(value)))
  for(const w of widgets){
    const {width:W,height:H}=w.getRectangle()
    const baseKey=key.split(' (лист ')[0]
    const left=baseKey.startsWith('Названия_оружия_')?48:captionWidth[baseKey]||0
    const right=baseKey.startsWith('Название_транспорта')?48:baseKey==='Тип_транспорта 2'?23:0
    const top=key==='События_репутация'?21:multi&&H>40?11:0
    const {lines,pt,advance=0,more}=fit(text,W-left-right-3,H-top,multi,!!gearItem)
    if(more)extra.push((gearItem?'Снаряжение · '+gearItem:fieldTitle(key))+' · '+text)
    const align=key==='Роль'?2:w.dict.lookup(name('Q'))?.asNumber()??dict.lookup(name('Q'))?.asNumber()??0
    const base=multi&&H>30?H-top-pt:(H+advance*(lines.length-1))/2-pt*(gearItem ? .24 : .32)
    let stream='/Tx BMC\nq 0 g\n'
    lines.forEach((s,i)=>{
      const free=W-pt*width(s)
      stream+=draw(s,align===1?free/2:align===2?free-1.5-right:left+1.5,base-i*advance,pt)
    })
    const ref=ctx.register(ctx.flateStream(stream+'Q\nEMC',{Type:'XObject',Subtype:'Form',BBox:[0,0,W,H],
      Resources:{Font:{RedText:font}}}))
    const da=PDFString.of('/RedText '+pt.toFixed(2)+' Tf 0 g')
    dict.set(name('DA'),da)
    w.dict.set(name('DA'),da)
    w.dict.set(name('AP'),ctx.obj({N:ref}))
  }
}

function appendNotes(doc,font,title,rows){
  const {context:ctx}=doc,pt=11
  let y=0,stream=''
  function flush(){
    if(!stream)return
    const page=doc.addPage([612,792])
    page.node.set(name('Resources'),ctx.obj({Font:{RedText:font}}))
    page.node.set(name('Contents'),ctx.register(ctx.flateStream(stream+'Q\n')))
  }
  for(const text of rows){
    for(const line of wrap(tidy(text),530/pt)){
      if(y<42){
        flush()
        if(doc.getPageCount()>=150)throw Error('Слишком много записей для PDF. Сохраните героя в JSON.')
        stream='q\n0.78 0.1 0.08 rg 40 720 532 2 re f\n'+draw('Дополнение к листу',40,742,18)+
          draw(String(doc.getPageCount()+1),550,742,14)+'0 g\n'+draw(ellipsis(title,30),228,742,10)
        y=697
      }
      stream+=draw(line,40,y,pt)
      y-=14
    }
    y-=5
  }
  flush()
}
async function setPortrait(doc,image){
  // Включая WebP старых сохранений. На холст попадает только видимый портрет.
  const source=new Image()
  source.src=image
  await source.decode()
  const canvas=document.createElement('canvas')
  canvas.width=canvas.height=512
  const g=canvas.getContext('2d')
  g.fillStyle='white'
  g.fillRect(0,0,512,512)
  const scale=512/Math.max(source.naturalWidth,source.naturalHeight)
  const w=source.naturalWidth*scale,h=source.naturalHeight*scale
  g.drawImage(source,(512-w)/2,(512-h)/2,w,h)
  const jpg=await doc.embedJpg(canvas.toDataURL('image/jpeg',.92))
  const button=doc.getForm().getButton('Изображение1_af_image')
  button.setImage(jpg)
  const widget=button.acroField.getWidgets()[0]
  widget.dict.lookup(name('MK')).set(name('I'),widget.dict.lookup(name('AP')).get(name('N')))
}

function setCheck(ctx,field,checked){
  if(checked)field.check()
  else field.uncheck()
  // В исходном бланке галочка зависит от наличия ZapfDingbats в просмотрщике.
  const dict=field.acroField.dict
  const tick=ctx.register(ctx.flateStream('q 1 g 0 0 20 16 re f 0 G .5 .5 19 15 re S 2 w 4 8 m 8 4 l 16 12 l S Q',
    {Type:'XObject',Subtype:'Form',BBox:[0,0,20,16]}))
  const ap=dict.lookup(name('AP')),states=ap.lookup(name('N'))
  states.set(field.acroField.getOnValue(),tick)
  // На листе 207х в исходнике есть только рисунок отмеченного флажка.
  if(!states.has(name('Off')))states.set(name('Off'),ctx.register(ctx.flateStream('q Q',
    {Type:'XObject',Subtype:'Form',BBox:[0,0,20,16]})))
  ap.delete(name('D'))
}
// В этом бланке повторные виджеты и пустые поля без /AP. Обычный
// form.flatten() оставляет часть аннотаций. Печатаем каждый виджет по месту
// с его текущим оформлением, в том числе портрет и оба состояния флажков.
function printPages(doc){
  for(const page of doc.getPages()){
    const annotations=page.node.Annots()
    if(!annotations)continue
    for(const entry of annotations.asArray()){
      const widget=doc.context.lookup(entry)
      const normal=widget.lookup(name('AP'))?.get(name('N'))
      if(!normal)continue
      const ref=normal instanceof PDFDict?normal.get(widget.get(name('AS'))):normal
      const box=doc.context.lookup(ref).dict.lookup(name('BBox')).asRectangle()
      const rect=widget.lookup(name('Rect')).asRectangle()
      const key=page.node.newXObject('Field',ref)
      page.pushOperators(pushGraphicsState(),concatTransformationMatrix(
        rect.width/box.width,0,0,rect.height/box.height,rect.x,rect.y),drawObject(key),popGraphicsState())
    }
    page.node.delete(name('Annots'))
  }
  doc.catalog.delete(name('AcroForm'))
}
export async function fillSheet(hero,file,{print=false,pages}={}){
  const data=await verifyForm(file)
  const {values,extra,pages:plan}=pdfValues(hero,pages)
  const doc=await assemble(data,plan)
  const form=doc.getForm(),root=form.acroForm.dict
  const font=unicodeFont(doc.context,root)
  const gearNotes=gearNoteItems(values)
  // Стандартные скрипты исходника не учитывают бонусы листа.
  // Сохраняем редактируемые поля с рассчитанными значениями, без автопересчёта.
  for(const field of form.getFields()){
    const k=field.getName(),dict=field.acroField.dict
    dict.delete(name('AA'))
    dict.delete(name('DV'))
    for(const w of field.acroField.getWidgets())w.dict.delete(name('AA'))
    if(field instanceof PDFCheckBox){
      setCheck(doc.context,field,values[k])
    }else if(!(field instanceof PDFButton)){
      if(Object.hasOwn(values,k))setText(doc.context,field,font,values[k],extra,gearNotes.get(k))
      else if(dict.has(name('V')))setText(doc.context,field,font,'',extra)
    }
    delete values[k]
  }
  if(Object.keys(values).length)throw Error('Форма не содержит поле «'+Object.keys(values)[0]+'».')
  if(hero.portrait&&!hero.portraitHidden){
    try{await setPortrait(doc,hero.portrait)}
    catch{throw Error('Портрет не читается. Скройте его или выберите другое изображение.')}
  }
  appendNotes(doc,font,tidy(hero.name),extra)
  doc.setTitle((hero.name||'Персонаж')+' · Cyberpunk RED')
  if(print)printPages(doc)
  const bytes=await doc.save({updateFieldAppearances:false})
  return {bytes,pages:doc.getPageCount()}
}
