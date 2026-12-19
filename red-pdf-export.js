import {localFile} from './local-file.js'
import {digest} from './red-pdf-font.js'
import {button,esc,nameOf} from './views.js'

const store=data=>localFile('forge24.redSheet',digest,data)
let temporary

export async function redPdfExport(hero,modal,show,save){
  const filename=nameOf(hero).replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-')+' — Cyberpunk RED.pdf'
  show('Оригинальный лист · RED',`<div class="redPdf">
    <p><strong>${esc(nameOf(hero))}</strong> · редактируемый PDF</p>
    <p>Выберите один раз пустой бланк «Чарник вертикальный заполняемый.pdf». Кузница запомнит его на этом устройстве. Файл останется у вас.</p>
    <input hidden type="file" accept=".pdf,application/pdf">
    <div role="status" aria-live="polite">Проверяю наличие бланка…</div>
    <div class="exportGrid"></div>
    <p>Поля сохранят значения на момент экспорта. Автопересчёт в PDF отключён. Если места мало, полные записи попадут на дополнительные страницы.</p>
    ${hero.portrait&&!hero.portraitHidden?'<label class="redRepTick"><input type="checkbox" checked>Добавить портрет на первую страницу</label>':''}
    ${button('export','Назад к экспорту','arrow-left','plain')}</div>`)
  const root=modal.querySelector('.redPdf'),input=root.querySelector('input[type=file]')
  const actions=root.querySelector('.exportGrid'),status=root.querySelector('[role=status]')
  let template=temporary
  const active=()=>root.isConnected&&modal.open
  function ready(msg){
    status.textContent=msg||(template?'Бланк подключён':'Бланк не подключён')
    actions.innerHTML=template?
      button('redSavePdf','Сохранить заполненный PDF','download','primary')+button('redDropPdf','Забыть бланк','trash-2','plain'):
      button('redPickPdf','Выбрать бланк PDF','upload','primary')
    actions.querySelector('button').focus({preventScroll:true})
  }
  async function run(label,job){
    if(!active())return
    status.textContent=label
    actions.replaceChildren()
    try{await job()}
    catch(e){if(active())ready(e.name==='Error'?e.message:'Не удалось обработать PDF. Проверьте файл и свободное место.')}
  }
  input.onchange=()=>{
    const file=input.files[0]
    input.value=''
    if(!file)return
    run('Проверяю бланк…',async()=>{
      const {verifyForm}=await import('./red-pdf.js')
      const data=await verifyForm(file)
      template=new Blob([data],{type:'application/pdf'})
      try{await store(template);temporary=null}
      catch{temporary=template}
      if(active())ready(temporary?'Бланк доступен до закрытия страницы. Локальное хранилище недоступно.':'')
    })
  }
  actions.onclick=e=>{
    const action=e.target.closest('button')?.dataset.action
    if(action==='redPickPdf')input.click()
    if(action==='redDropPdf')run('Удаляю локальную копию…',async()=>{
      if(!temporary)await store(null)
      temporary=template=null
      if(active())ready()
    })
    if(action==='redSavePdf')run('Заполняю лист…',async()=>{
      const {fillSheet}=await import('./red-pdf.js')
      const portrait=root.querySelector('[type=checkbox]')?.checked?hero.portrait:''
      const {bytes,pages}=await fillSheet({...hero,portrait},template)
      if(!active())return
      save(filename,bytes)
      ready('PDF сформирован · '+pages+' стр.')
    })
  }
  if(!template)try{template=await store()}catch{}
  if(active())ready(temporary?'Бланк доступен до закрытия страницы.':'')
}
