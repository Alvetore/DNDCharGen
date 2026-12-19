// Локальные файлы пользователя хранятся отдельно от героев и офлайн-кеша.
export function localFile(database,digest,data){
  return new Promise((resolve,reject)=>{
    const req=indexedDB.open(database,1)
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

export async function fileDigest(bytes){
  const sha=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(sha),n=>n.toString(16).padStart(2,'0')).join('')
}
