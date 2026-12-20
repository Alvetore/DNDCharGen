import {button,esc,nameOf} from './views.js'

async function template(){
  const response=await fetch(new URL('./assets/red-sheet.pdf',import.meta.url))
  if(!response.ok)throw Error('Не удалось загрузить встроенный бланк. Обновите Кузницу с подключением к сети.')
  return response.blob()
}

// Печатная копия остаётся доступна, если браузер запрещает вызов print()
// или открывает PDF только во внешнем просмотрщике.
function preview(modal,root,filename,bytes){
  const url=URL.createObjectURL(new Blob([bytes],{type:'application/pdf'}))
  modal.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})
  const viewer=navigator.pdfViewerEnabled!==false
  root.innerHTML=`<div class="row wrapRow">
    <a href="${url}" target="_blank" rel="noopener">Открыть PDF</a>
    <a href="${url}" download="${esc(filename)}">Скачать для печати</a></div>
    ${viewer?'<iframe title="Заполненный лист Cyberpunk RED"></iframe>':
      '<p>Откройте готовый PDF и выберите «Печать» в просмотрщике.</p>'}`
  const frame=root.querySelector('iframe')
  if(!frame)return
  frame.addEventListener('load',()=>{
    if(!modal.open||!frame.isConnected)return
    try{frame.contentWindow.print()}
    catch{frame.before('Чтобы напечатать лист, откройте PDF в отдельной вкладке.')}
  },{once:true})
  frame.src=url
}

export async function redPdfExport(hero,print,modal,show,deliver){
  const filename=nameOf(hero).replace(/[\\/:*?"<>|\u0000-\u001f]/g,'-')+' — Cyberpunk RED.pdf'
  const portrait=modal.querySelector('[data-red-portrait]')?.checked===false?'':hero.portrait
  show(print?'Печать · Cyberpunk RED':'Экспорт · Cyberpunk RED',
    '<div class="redPdf"><div role="status">Заполняю лист…</div></div>')
  const root=modal.querySelector('.redPdf')
  const active=()=>root.isConnected&&modal.open
  try{
    const [{fillSheet},file]=await Promise.all([import('./red-pdf.js'),template()])
    if(!active())return
    const {bytes,pages}=await fillSheet({...hero,portrait},file,{print})
    if(!active())return
    if(deliver(filename,bytes,pages,print))modal.close()
    else preview(modal,root,filename,bytes)
  }catch(error){
    if(!active())return
    root.querySelector('[role=status]').textContent=error.name==='Error'?error.message:
      'Не удалось подготовить PDF. Проверьте подключение и свободное место на устройстве.'
    root.insertAdjacentHTML('beforeend',button('export','Вернуться к экспорту','arrow-left','plain'))
  }
}
