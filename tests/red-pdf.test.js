import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createRed,calculateRed,createFromTemplate,roles,readRed} from '../red.js'
import {setLife} from '../red-lifepath.js'
import {changePurchase} from '../red-gear.js'
import {items} from '../red-market.js'
import {itemDescription} from '../red-descriptions.js'
import {improve,awardIP} from '../red-advancement.js'
import {pdfValues,fieldTitle} from '../red-pdf-values.js'
import {fillSheet,verifyForm} from '../red-pdf.js'
import {size} from '../red-pdf-font.js'
import {PDFDocument,PDFCheckBox,PDFName} from '../assets/pdf-lib.js'

const starter=role=>createFromTemplate({role,method:'street',rolls:[1]})

test('RED editable form records current values, previous careers, injury, IP and reputation without changing the hero',()=>{
  const h=starter('solo')
  h.name='Ртуть (Ёж)'
  h.damage=12
  h.spentLuck=1
  h.reputation=5
  h.reputationLog.events.push({level:5,before:0,text:'Дело в порту',coward:false})
  h.trauma.wounds['body.2']=false
  h.street.addicted.push('smash')
  assert.equal(awardIP(h,120),'')
  assert.equal(improve(h,'career','medtech'),'')
  const before=structuredClone(h),d=calculateRed(h)
  const {values:v}=pdfValues(h)
  assert.deepEqual(h,before)
  assert.equal(v['Прозвище'],h.name)
  assert.equal(v['Псевдонимы'],h.name)
  assert.deepEqual([v['Роль'],v['Ролевой навык'],v['Ролевой навык1']],['Медтех','Медицина',1])
  assert.match(v['Заметки'],/Соло · Боевое чутьё 4/)
  assert.equal(v['Спас'],d.gear.body+' − 1')
  assert.match(v['Критические травмы'],/Оторванная рука/)
  assert.match(v['Зависимости'],/Смэш/)
  assert.equal(v['ПЗ'],d.hp-12)
  assert.equal(v['ПЗ1'],d.hp)
  assert.equal(v['УДЧ1'],h.stats.УДЧ-1)
  assert.equal(v['УДЧ2'],h.stats.УДЧ)
  assert.deepEqual([v['ЭМП1'],v['ЭМП2'],v['Человечность'],v['Человечность1']],[3,5,36,50])
  assert.deepEqual([v['ОУ'],v['ОУ1']],[60,120])
  assert.equal(v['Репутация'],5)
  assert.match(v['События, влияющие на репутацию'],/Дело в порту/)
})
test('RED maps misnamed bases by row and carries chips, modifiers, additional specializations and martial styles',()=>{
  const h=createRed()
  h.money=50000
  for(const key of ['link','socket','skillChip.Драка','hybridMetalgear.body','agent'])assert.equal(changePurchase(h,key,1),'',key)
  h.life={region:2,language2:3}
  h.skillNames={'Наука':'Математика','science.1':'Оптика','science.2':'Экология','language.1':'Японский','area.1':'Хейвуд','area.2':'Пасифика','music.1':'Скрипка'}
  Object.assign(h.skills,{'science.1':3,'science.2':4,'language.1':1,'area.1':1,'area.2':2,'music.1':3,
    'Бюрократия':2,'Бухгалтерия':3,'Судоремонт':6,'Судовождение':3,'Фальсификация':1,'Фотография/видео':8,
    'Электроника/безопасность':5,'Боевые искусства (Каратэ)':4,'Боевые искусства (Дзюдо)':3})
  const d=calculateRed(h),{values:v,extra}=pdfValues(h)
  assert.equal(v['Драка'],3)
  assert.equal(v['ЛВК'],2)
  assert.equal(v['ОСН. Драка'],5)
  assert.equal(v['ОСН. Боевые искусства'],6)
  assert.match(v['Заметки'],/Каратэ/)
  assert.match(extra.join(' '),/Дзюдо/)
  assert.match(extra.join(' '),/Экология/)
  assert.equal(v['Язык11'],'Немецкий')
  assert.equal(v['Язык12'],'Японский')
  assert.equal(v['Наука12'],'Оптика')
  assert.equal(v['Знаток12'],'Хейвуд')
  assert.equal(v['Знаток 11'],'Пасифика')
  assert.equal(v['Игра на инструменте 12'],'Скрипка')
  assert.equal(v['ОСН.Язык3'],8)
  assert.equal(v['ОСН.Язык1'],10)
  assert.equal(v['ОСН.Язык2'],7)
  assert.equal(v['ОСН.Бюрократия'],8)
  assert.equal(v['ОСН.Судовождение'],6)
  assert.equal(v['ОСН.Электроника/без'],14)
  assert.equal(v['ОСН.фото'],11)
  assert.equal(v['ОСН.Поиск информации'],d.bases['Поиск информации'])
})
test('RED lifepath form follows visibility and the original nonsequential relationship fields',()=>{
  const h=createRed()
  h.life={friends:1,friend1:1,friend2:2,romances:2,romance2:4,enemies:3,
    enemy2Who:2,enemy2Why:1,enemy2Resources:7,enemy2Revenge:4,enemy3Who:0,enemy3Hurt:1,enemy3Revenge:2}
  const {values:v}=pdfValues(h)
  assert.match(v['Текст3'],/младший брат/)
  assert.equal(v['Текст4'],undefined)
  assert.equal(v['Текст7'],'Похищение')
  assert.equal(v['Текст19'],'Дальний родственник')
  assert.equal(v['Текст17'],'Потеря близкого')
  assert.match(v['Текст15'],/Босс банды/)
  assert.equal(v['Текст13'],'Подставить')
  assert.match(v['Текст20'],/Бывший друг\nПострадал враг/)
  assert.equal(v['Текст14'],'Ударить в спину')
  assert.equal(fieldTitle('Текст14'),'Противник 3 · Месть')
  assert.equal(fieldTitle('Текст41'),'Снаряжение · строка 1 · описание')
  assert.equal(fieldTitle('Текст104'),'Левая рука · строка 3 · описание')
  assert.equal(fieldTitle('Текст103'),'Левая рука · строка 4')
})
test('RED coffee and furnishings use inventory lines, while rifle rounds use the ammunition field',()=>{
  const h=createRed()
  for(const key of ['koffPops','koffPops','fireSafe','rushUsed','basic.rifle'])assert.equal(changePurchase(h,key,1),'')
  const {values:v}=pdfValues(h)
  assert.match(v['Текст21'],/Koff Pops/)
  assert.equal(v['Текст41'],'в запасе 20 шт. · '+itemDescription(items.get('koffPops')))
  assert.match(v['Текст22'],/сейф/)
  assert.match(v['Текст42'],/Огнестойкий корпус с 50 ПЗ/)
  assert.match(v['Текст23'],/RUSH/)
  assert.match(v['Боеприпасы'],/Винтовка/)
  assert.doesNotMatch(v['Боеприпасы'],/Koff/)
})
test('RED template identity is checked before parsing, portrait privacy survives native import',async()=>{
  for(const data of ['%PDF-1.7',new Uint8Array(size)])await assert.rejects(verifyForm(new Blob([data])),/исходный файл/)
  const h=createRed()
  h.portrait='data:image/png;base64,AAAA'
  h.portraitHidden=true
  assert.deepEqual(readRed(h),h)
  assert.throws(()=>readRed({...h,portraitHidden:'false'}))
})

{
  const file=new Blob([readFileSync(new URL('../assets/red-sheet.pdf',import.meta.url))])
  test('RED PDF keeps full descriptions next to item variants and prints long notes on a continuation page',async()=>{
    const h=createRed()
    for(const key of ['deck.normal','terror','torch'])assert.equal(changePurchase(h,key,1),'')
    const doc=await PDFDocument.load((await fillSheet(h,file)).bytes)
    const form=doc.getForm(),deck=items.get('deck.normal')
    assert.equal(form.getTextField('Текст41').getText(),deck.label+' · '+itemDescription(deck))
    const note=form.getTextField('Текст42')
    assert.ok(note.isMultiline())
    assert.equal(note.getText(),'доз 1 · '+itemDescription(items.get('terror')))
    assert.equal(form.getTextField('Текст43').getText(),itemDescription(items.get('torch')))
    assert.equal(doc.getPageCount(),4)
    const print=await fillSheet(h,file,{print:true})
    assert.equal(print.pages,doc.getPageCount())
  })
  test('RED print draws linked fields, checkbox states and continuation pages without interactive annotations',async()=>{
    const h=starter('solo')
    h.notes='Кириллица · '.repeat(400)
    const original=structuredClone(h)
    const {bytes,pages}=await fillSheet(h,file,{print:true})
    const doc=await PDFDocument.load(bytes)
    assert.ok(pages>3)
    assert.equal(doc.getPageCount(),pages)
    assert.equal(doc.catalog.has(PDFName.of('AcroForm')),false)
    const editable=await PDFDocument.load((await fillSheet(h,file)).bytes)
    assert.equal(editable.getPageCount(),pages)
    for(const [i,page] of doc.getPages().entries()){
      assert.equal(page.node.Annots()?.size()||0,0)
      const source=editable.getPage(i).node.Annots()
      if(!source)continue
      const expected=source.asArray().filter(ref=>editable.context.lookup(ref).has(PDFName.of('AP')))
      const objects=page.node.Resources().lookup(PDFName.of('XObject')).keys()
      assert.equal(objects.filter(key=>key.toString().startsWith('/Field-')).length,expected.length)
    }
    assert.deepEqual(h,original)
  })
  test('RED original AcroForm reopens with matching fields, linked widgets, appearances and checkboxes for all roles',async()=>{
    for(const id of Object.keys(roles)){
      const h=starter(id)
      h.name='ёж · Ёлка № 3'
      const {values}=pdfValues(h)
      const {bytes,pages}=await fillSheet(h,file)
      assert.equal(pages,3,id)
      const doc=await PDFDocument.load(bytes),form=doc.getForm()
      assert.equal(form.getFields().length,400)
      assert.equal(form.getFields().reduce((sum,f)=>sum+f.acroField.getWidgets().length,0),472)
      assert.equal(form.acroForm.dict.has(PDFName.of('CO')),false)
      for(const [key,value] of Object.entries(values)){
        const field=form.getField(key)
        if(field instanceof PDFCheckBox)assert.equal(field.isChecked(),value,key)
        else assert.equal(field.acroField.dict.lookup(PDFName.of('V')).decodeText(),String(value),key)
        for(const widget of field.acroField.getWidgets())assert.ok(widget.getAppearances()?.normal,key)
      }
    }
  })
  test('RED long notes remain editable and overflow to readable continuation pages without a hidden portrait',async()=>{
    const h=starter('solo')
    h.portrait='data:image/png;base64,AAAA'
    h.portraitHidden=true
    h.notes='Кириллица · '.repeat(400)+'конец'
    setLife(h,'fill',undefined,()=>1)
    const {bytes,pages}=await fillSheet(h,file)
    assert.ok(pages>3)
    const doc=await PDFDocument.load(bytes)
    assert.equal(doc.getForm().getTextField('Заметки').getText(),h.notes)
    assert.ok(!doc.getForm().getButton('Изображение1_af_image').acroField.dict.lookup(PDFName.of('MK')).has(PDFName.of('I')))
  })
}
