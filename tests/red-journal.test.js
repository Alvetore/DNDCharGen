import test from 'node:test'
import assert from 'node:assert/strict'
import {calculateRed,createRed,readRed} from '../red.js'
import {editor,sheet} from '../red-views.js'
import {pdfValues} from '../red-pdf-values.js'
import {describeEvent,dossierNotes,importDossier,noteLimit,noteTemplates,readDossier,removeRecord} from '../red-journal.js'
import {journalContent,notePreview} from '../red-journal-views.js'

function oldSheet(){
  return {
    dossier:{
      contacts:[{id:'one',kind:'ally',name:'Рой',details:'Доки'},{id:'two',kind:'enemy',name:'Рой',details:'Крыша'}],
      missions:[{id:'run',title:'Ночной рейс',details:'До рассвета',done:false,contact:'one'}],
      timeline:[{id:'day',date:'23.12.2045',text:'Забрали груз'}],
      progress:[{at:800,delta:10,reason:'Переговоры'}]
    },
    session:'Прелюдия',
    journal:[
      {at:300,kind:'change',title:'Получили оплату',session:'Прелюдия',changes:[{resource:'cashEb',before:500,after:600}]},
      {at:200,kind:'roll',title:'Инициатива',session:'Прелюдия',roll:{id:'r',timestamp:200,type:'initiative',title:'Инициатива',
        total:12,summary:'РЕФ 6',d10Result:6,modifiers:[{name:'Действие',val:0}],explodedD10s:[]}}
    ]
  }
}
function red(){
  const h=createRed()
  h.notes='Общий дневник'
  h.dossier=importDossier(oldSheet())
  h.dossier.links=['one']
  h.dossier.entries=[{id:'a',title:'Встреча',text:'- [ ] Заехать к фиксеру',contacts:['one','two']}]
  return h
}

test('RED dossier reads the old contact, mission, timeline, progression and journal shapes without replaying transactions',()=>{
  const old=oldSheet(),h=red()
  const blank=createRed()
  delete blank.dossier
  assert.deepEqual(readRed(blank).dossier,readDossier())
  assert.deepEqual(importDossier({}),readDossier())
  const d=importDossier(old)
  assert.deepEqual(d,{...old.dossier,journal:old.journal,session:old.session,links:[],entries:[]})
  assert.match(describeEvent(d.journal[0]),/Наличные 500 → 600/)
  assert.match(describeEvent(d.journal[1]),/Инициатива · Итог 12 · РЕФ 6/)
  const copy=readRed(JSON.parse(JSON.stringify(h)))
  assert.deepEqual(copy,h)
  assert.deepEqual([copy.money,copy.ip],[blank.money,blank.ip])
  assert.match(journalContent(copy,'journal'),/Прелюдия/)
  assert.match(journalContent(copy,'timeline'),/Переговоры/)
  assert.doesNotMatch(journalContent(createRed(),'notes'),/Сессии/)
})

test('RED contacts keep links by id across renames and deletion detaches only the intended person',()=>{
  const h=red(),d=h.dossier
  d.contacts[0].name='Рич'
  const contact=journalContent(h,'contacts')
  assert.match(contact,/Личные записи/)
  assert.match(contact,/Встреча/)
  assert.match(contact,/Ночной рейс/)
  assert.match(journalContent(h,'missions'),/Рич/)
  assert.match(journalContent(h,'notes'),/Рич/)
  assert.ok(dossierNotes(h).includes('Встреча · Рич, Рой · - [ ] Заехать к фиксеру'))
  removeRecord(d,'contacts',0)
  assert.equal(d.missions[0].contact,undefined)
  assert.equal(d.missions[0].title,'Ночной рейс')
  assert.deepEqual(d.links,[])
  assert.deepEqual(d.entries[0].contacts,['two'])
  assert.deepEqual(readRed(h),h)
  assert.ok(dossierNotes(h).includes('Встреча · Рой · - [ ] Заехать к фиксеру'))
})

test('RED dossier validates links, duplicate identifiers, contact kinds and session archive details',()=>{
  for(const bad of [
    d=>d.contacts.push(d.contacts[0]),d=>d.contacts[0].kind='constructor',d=>d.missions[0].contact='unknown',
    d=>d.entries[0].contacts.push('one'),d=>d.links.push('other'),d=>d.timeline[0].text=null,
    d=>d.progress[0].delta=1.5,d=>d.journal[0].changes[0].resource='__proto__',d=>d.journal[1].roll.total=Infinity,
    d=>d.journal[1].roll.modifiers[0].val='1',d=>d.entries[0].text='x'.repeat(noteLimit+1)
  ]){
    const h=red()
    bad(h.dossier)
    assert.throws(()=>readRed(h),/Некорректные связи/)
  }
})

test('RED supports six note templates, escaped Markdown, checkboxes and linked notes in print and PDF',()=>{
  const h=red(),d=calculateRed(h)
  const templates=noteTemplates('23.12.2045')
  assert.deepEqual(Object.keys(templates),['session','contact','contract','list','loot','debt'])
  assert.match(templates.session[1],/23\.12\.2045/)
  const preview=notePreview('### **Крыша**\n- [x] Закрыть дверь\n- [ ] <img src=x>\n> Подождать\n---')
  assert.match(preview,/<strong>Крыша<\/strong>/)
  assert.match(preview,/data-task="1"[^>]+checked/)
  assert.doesNotMatch(preview,/<img /)
  h.dossier.contacts[0].details='</textarea><img src=x>'
  assert.doesNotMatch(journalContent(h,'contacts'),/<img /)
  assert.doesNotMatch(sheet(h,d,true),/<img /)
  assert.match(sheet(h,d,true),/Встреча · Рой, Рой/)
  assert.match(sheet(h,d),/data-action="redJournal"[^>]*data-value="contacts"/)
  assert.match(editor(h,d,{step:5}),/data-text="notes"[^>]+maxlength="100000"/)
  const pdf=pdfValues(h)
  assert.ok(pdf.values['Заметки'].includes(h.notes))
  assert.ok(pdf.extra.includes('Встреча · Рой, Рой · - [ ] Заехать к фиксеру'))
})
