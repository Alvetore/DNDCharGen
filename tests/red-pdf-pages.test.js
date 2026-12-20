import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRed} from '../red.js'
import {changePurchase} from '../red-gear.js'
import {setEra} from '../red-edgerunner.js'
import {setChromeUpgrade} from '../red-edgerunner-cyber.js'
import {changeProgram,toggleDeckPort} from '../red-net.js'
import {programs} from '../red-net-data.js'
import {PDFDocument,PDFName} from '../assets/pdf-lib.js'
import {redPdfOptions} from '../red-pdf-export.js'
import {pdfValues} from '../red-pdf-values.js'
import {fillSheet} from '../red-pdf.js'

const file=new Blob([readFileSync(new URL('../assets/red-sheet.pdf',import.meta.url))])
const pdf=async(h,options)=>PDFDocument.load((await fillSheet(h,file,options)).bytes)
function buy(h,...keys){
  h.money=999999
  for(const key of keys)assert.equal(changePurchase(h,key,1),'',key)
}
test('RED empty optional sheets are opt-in and the 2070s form replaces the original even without implants',async()=>{
  const h=createRed()
  assert.doesNotMatch(redPdfOptions(h),/checked/)
  assert.equal(setEra(h,'edge'),'')
  const doc=await pdf(h,{pages:{weapons:true,transport:true,deck:true,reference:true}})
  assert.equal(doc.getPageCount(),7)
  const form=doc.getForm()
  assert.ok(!form.getCheckBox('ЕМК_Флажок 17').isChecked())
  assert.equal(form.getFieldMaybe('Флажок 11'),undefined)
  for(const key of ['Названия_оружия_1','Название_транспорта','Название_транспорта 2'])
    assert.equal(form.getTextField(key).getText(),undefined)
  assert.equal(doc.getPage(6).node.Annots(),undefined)
  assert.equal(setEra(h,'red'),'')
  assert.equal(pdfValues(h).pages.edge,false)
})

test('RED neuroport, built-in functions and chrome mods survive export and switching to the old era',async()=>{
  const h=createRed()
  assert.equal(setEra(h,'starter'),'')
  buy(h,'megaDisk','intraIce','intraIce','deckPort','arm.armL','mantis.armL','mantisMono','audio','hearing','berserkEdge')
  assert.equal(setChromeUpgrade(h,'mantis.armL:1','mantisMono'),'')
  h.edge.berserk=15
  assert.equal(setEra(h,'red'),'')
  const {values:v,pages}=pdfValues(h)
  assert.equal(pages.edge,true)
  assert.equal(pages.weapons,1)
  assert.match(v.Заметки,/Берсерк.*15/)
  assert.match(v.ЕМК_Данные_опция_левая_рука_1,/Мономолекулярное лезвие/)
  const doc=await pdf(h),form=doc.getForm()
  for(const box of [9,11,15,17])assert.ok(form.getCheckBox('ЕМК_Флажок '+box).isChecked())
  assert.equal(form.getTextField('ЕМК_Данные_опция_нейропорт_1').getText(),'слотов 5')
  assert.equal(form.getTextField('ЕМК_опция_кибераудио_1').getText(),'Усиленный слух')
  assert.equal(form.getTextField('ЕМК_Опция_нейролинк_1').getText(),'Мегадиск')
  assert.equal(form.getTextField('ЕМК_Опция_нейролинк_2').getText(),'Интра-ЛЁД ×2')
  assert.match(form.getTextField('ЕМК_Данные_опция_нейролинк_2').getText(),/СЛ 8/)
  const print=await pdf(h,{print:true})
  assert.equal(print.getPageCount(),doc.getPageCount())
  assert.equal(print.catalog.has(PDFName.of('AcroForm')),false)
  assert.ok(print.getPages().every(page=>!page.node.Annots()))
})

test('RED separate weapon and fleet pages have independent fields and keep the original range columns',async()=>{
  const h=createRed()
  h.role='nomad'
  h.rank=5
  h.fleet={slots:[{id:'car',damage:7,wear:2},{target:1,mod:'gun'},{target:1,mod:'glass'},
    {id:'gyro',damage:2,wear:0},{target:1,mod:'armor'}],active:1}
  buy(h,'assault.normal','pistol.normal','sniper.high','heavyBlade.high','shotgun.low')
  const before=structuredClone(h)
  const {pages,values:v}=pdfValues(h)
  assert.equal(pages.weapons,2)
  assert.equal(pages.transport,2)
  assert.match(redPdfOptions(h),/data-red-pdf-page="weapons" checked/)
  assert.match(v.Тип_оружия_1,/51–100 м · СЛ 15/)
  assert.deepEqual([1,2,3,4,5,6,7].map(i=>v[i+'_дистанция_оружия_1']),[17,16,15,13,20,25,30])
  assert.equal(v.Бронированное_шоссе,1)
  assert.equal(v.Пуленеробиваемое_стекло,1)
  assert.equal(v.Навык_оружия_транспорта_1,'Автоогонь')
  assert.equal(v.ПСП_1,43)
  assert.equal(v.ОС_транспорта_1,11)
  const doc=await pdf(h),form=doc.getForm()
  assert.equal(doc.getPageCount(),7)
  const fields=form.getFields()
  assert.equal(new Set(fields.map(f=>f.getName())).size,fields.length)
  for(const [index,key,expected] of [
    [3,'Названия_оружия_1',/Штурмовая винтовка/],[4,'Названия_оружия_1 (лист 2)',/Дробовик/],
    [5,'Название_транспорта',/Автомобиль/],[6,'Название_транспорта (лист 2)',/Гирокоптер/]
  ]){
    const field=form.getTextField(key)
    assert.match(field.getText(),expected)
    assert.equal(field.acroField.getWidgets()[0].P(),doc.getPage(index).ref)
  }
  const compact={weapons:false,transport:false}
  assert.equal((await pdf(h,{pages:compact})).getPageCount(),4)
  assert.match(pdfValues(h,compact).extra.join('\n'),/Дробовик.*низкое качество/)
  assert.deepEqual(h,before)
})

test('RED active deck tracks copies, hardware, dedicated slots and shield independently of body protection',async()=>{
  const h=createRed()
  h.role='netrunner'
  buy(h,'deck.fighter','shield','bodyweight')
  for(const id of ['shield','shield','hellhound','range'])assert.equal(changeProgram(h,id),'',id)
  const doc=await pdf(h),form=doc.getForm()
  assert.equal(form.getTextField('Щит').getText(),'Пуленепробиваемый щит')
  assert.equal(form.getTextField('Программа_Щит').getText(),'2')
  assert.equal(form.getTextField('Адская_гончая').getText(),'1')
  assert.equal(form.getTextField('Программы_1').getText(),'4')
  assert.equal(form.getTextField('Программы').getText(),'7')
  assert.equal(form.getTextField('Железо_1').getText(),'1')
  assert.equal(form.getTextField('Железо').getText(),'1')
  assert.equal(form.getTextField('Универсальные_слоты').getText(),'0')
  const keys=new Set(form.getFields().map(field=>field.getName()))
  for(const id of programs.keys()){
    h.net.loadout=[{id}]
    for(const key of Object.keys(pdfValues(h).values))assert.ok(keys.has(key),id+' / '+key)
  }
})

test('RED deck connected via neuroport reports both ranges and hardware in megadisks',()=>{
  const h=createRed()
  h.role='netrunner'
  assert.equal(setEra(h,'starter'),'')
  buy(h,'deck.normal','deckPort','megaDisk','megaDisk')
  assert.equal(toggleDeckPort(h),'')
  for(const id of ['shield','lock'])assert.equal(changeProgram(h,id),'',id)
  const {values:v}=pdfValues(h)
  assert.match(v['Тип_транспорта 2'],/Нейропорте.*20 м.*50 м.*Мегадиски 2\/2/)
  assert.equal(v.Железо,2)
  assert.equal(v.Железо_1,2)
  assert.equal(v.Программы_1,1)
  assert.equal(v.Программы,7)
})

test('RED single weapon with a mounted module automatically gets its own page',()=>{
  const h=createRed()
  buy(h,'assault.normal','extended.assault')
  assert.equal(pdfValues(h).pages.weapons,0)
  h.mounts['assault.normal:1']=['extended']
  assert.equal(pdfValues(h).pages.weapons,1)
  assert.match(pdfValues(h).values.Названия_оружия_1,/магазин 35/)
})
