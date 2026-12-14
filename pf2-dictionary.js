// Optional user-supplied PF2R dictionary. Only the exact pinned archive may be inflated.
// The compressed ranges are calculated from that archive by tools/build-pf2.py.

import {pfGuide} from './pf2-base.js'

let links
function inline(text,paragraph,refs){
  if(!links){
    links=new Map()
    for(const entry of pfGuide.book.values())if(entry.pack){
      links.set(entry.pack+'.Item.'+entry.packName,entry)
      if(entry.key.startsWith('pf/db/'))links.set(entry.pack+'.Item.'+entry.key.slice(6),entry)
    }
  }
  for(const part of text.split(/(⟪\d+⟫)/g)){
    const token=part.match(/^⟪(\d+)⟫$/)
    const ref=token&&refs[Number(token[1])]
    if(!ref){paragraph.append(part);continue}
    const [target,label]=ref,entry=links.get(target)
    if(!entry){paragraph.append(label||'');continue}
    const button=document.createElement('button')
    button.className='readLink'
    button.type='button'
    button.dataset.action='read'
    button.dataset.value=entry.key
    button.textContent=label||entry.name
    paragraph.append(button)
  }
}
const digest='0e542323c3f6a5d58e9fec0e7179bafcdfb781b5d58e69706c60ecf0995fd8f8'
export const download='https://gitlab.com/gnuraco/pf2r/-/releases/2.2.3/downloads/pf2e-ru.zip'
function store(data){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open('forge24.pfDictionary',1)
    req.onupgradeneeded=()=>req.result.createObjectStore('files')
    req.onerror=()=>reject(req.error)
    req.onsuccess=()=>{
      const db=req.result
      const tx=db.transaction('files',data===undefined?'readonly':'readwrite')
      const table=tx.objectStore('files')
      const task=data===undefined?table.get(digest):data?table.put(data,digest):table.delete(digest)
      tx.oncomplete=()=>{db.close();resolve(task.result)}
      tx.onabort=()=>{db.close();reject(tx.error)}
    }
  })
}
async function verified(data){
  if(data?.size!==18741073)throw Error('Нужен оригинальный ZIP модуля PF2R 2.2.3.')
  const bytes=await data.arrayBuffer()
  const sha=await crypto.subtle.digest('SHA-256',bytes)
  if(Array.from(new Uint8Array(sha),n=>n.toString(16).padStart(2,'0')).join('')!==digest)
    throw Error('Контрольная сумма не совпадает. Скачайте исходный ZIP по ссылке выше.')
  return new Blob([bytes])
}
let archive,cache
function current(){
  return archive??=store().then(data=>data?verified(data):null)
}
export async function active(){
  return !!(await current())
}
export async function install(file){
  const next=file?await verified(file):null
  if(next)new DecompressionStream('deflate-raw')
  await store(next)
  archive=Promise.resolve(next)
  cache=null
}
function plain(text,refs){
  return text.replace(/@UUID\[Compendium\.pf2e\.([^\]\n]+)\](?:\{([^}]+)\})?/g,
      (_,id,label)=>'⟪'+(refs.push([id,label])-1)+'⟫')
    .replace(/<li\b[^>]*>/gi,'\n• ').replace(/<h[1-6]\b[^>]*>/gi,'\n§')
    .replace(/<span[^>]*class="(?:action-glyph|pf2-icon)"[^>]*>([123RFA])<\/span>/gi,
      (_,n)=>({1:'◆',2:'◆◆',3:'◆◆◆',R:'Реакция',F:'Свободное действие',A:'◆'}[n]||n))
    .replace(/<\/(?:p|li|tr|h\d)>|<br\s*\/?>|<hr\s*\/?>/gi,'\n').replace(/<\/t[dh]>/gi,' · ')
    .replace(/<[^>]*>/g,'').replace(/&nbsp;/g,' ').replace(/&amp;/g,'&').replace(/&quot;/g,'"')
    .replace(/@[\w.]+\[[^\]\n]*\]\{([^}]+)\}/g,'$1').replace(/@UUID\[[^\]]+\]/g,'')
    .replace(/@Damage\[([^\[\]]+)\[([^\]]+)\]\]/g,'$1 $2')
    .replace(/@(?:Check|Template|Damage|Trait|Unit)\[([^\]]+)\]/g,'$1')
    .replace(/\[\[\/(?:r|br|roll) ([^\]]+)\]\]/g,'$1').replace(/\{([^{}]+)\}/g,'$1')
    .split('\n').map(s=>s.trim()).filter(Boolean)
}
export async function localDescription(e,target){
  if(!target)return
  try{
    const {offsets}=await import('./pf2-atlas.js')
    if(!Object.hasOwn(offsets,e.pack))return
    const file=await current()
    if(!target.isConnected)return
    if(!file){
      if(e.hasText&&!document.getElementById('modal').open){
        const button=document.createElement('button')
        button.type='button'
        button.className='plain small'
        button.dataset.action='pfDictionary'
        button.textContent='Подключить описание из PF2R'
        target.replaceChildren(button)
      }
      return
    }
    if(cache?.pack!==e.pack){
      const stream=file.slice(...offsets[e.pack]).stream().pipeThrough(new DecompressionStream('deflate-raw'))
      cache={pack:e.pack,data:new Response(stream).json()}
    }
    const row=(await cache.data).entries[e.packName]
    if(!target.isConnected||!row)return
    const refs=[]
    const lines=[row.description,row.descriptionHazard,row.disable,row.routine,row.reset].filter(s=>typeof s==='string').flatMap(text=>plain(text,refs))
    if(!lines.length)return
    const heading=document.createElement('h4')
    heading.textContent='Личный словарь · PF2R'
    target.replaceChildren(heading)
    for(const text of lines){
      const p=document.createElement(text.startsWith('§')?'h4':'p')
      inline(text.replace(/^§/,''),p,refs)
      target.append(p)
    }
  }catch{
    if(target.isConnected)target.textContent='Личный словарь недоступен. Проверьте подключение файла в справочнике.'
  }
}
