/* Persistent local data for established TaskMate sessions. */
(() => {
 'use strict';
 const MIME_EXT = {'image/jpeg':'jpg','image/png':'png','image/webp':'webp','image/heic':'heic','application/pdf':'pdf'};
 const photoBuckets = {'task-photo':'task-evidence','shift-photo':'shift-evidence','rack-photo':'shift-extra-evidence','map-photo':'shift-extra-evidence'};
 let opened;
 function db(){
  if(!opened) opened=new Promise((resolve,reject)=>{
   const request=indexedDB.open('taskmate-retail',1);
   request.onupgradeneeded=()=>{
    const queue=request.result.createObjectStore('queue',{keyPath:['owner','id']});
    queue.createIndex('owner','owner');
    request.result.createObjectStore('snapshot',{keyPath:'owner'});
   };
   request.onsuccess=()=>resolve(request.result);
   request.onerror=()=>reject(request.error);
  }).catch(error=>{opened=null;throw error});
  return opened;
 }
 async function run(store,mode,action){
  const connection=await db();
  return new Promise((resolve,reject)=>{
   const transaction=connection.transaction(store,mode);
   const request=action(transaction.objectStore(store));
   transaction.oncomplete=()=>resolve(request.result);
   transaction.onabort=()=>reject(transaction.error||request.error||Error('Penyimpanan lokal tidak tersedia.'));
   transaction.onerror=()=>reject(transaction.error||request.error);
  });
 }
 async function photoId(owner,workspace,kind,data,blob){
  const fingerprint=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
  const prefix=new TextEncoder().encode(JSON.stringify([owner,workspace,kind,data]));
  const bytes=new Uint8Array(prefix.length+fingerprint.byteLength);
  bytes.set(prefix);
  bytes.set(new Uint8Array(fingerprint),prefix.length);
  const hash=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)).slice(0,16);
  hash[6]=(hash[6]&15)|80;
  hash[8]=(hash[8]&63)|128;
  const hex=Array.from(hash,b=>b.toString(16).padStart(2,'0')).join('');
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
 }
 function upload(settings,token,item,progress){
  const bucket=photoBuckets[item.kind],ext=MIME_EXT[item.payload.mime];
  if(!bucket||!ext)throw Error('Berkas bukti tidak didukung.');
  const path=[item.workspace,item.owner,item.id+'.'+ext].map(encodeURIComponent).join('/');
  return new Promise((resolve,reject)=>{
   const xhr=new XMLHttpRequest();
   xhr.open('POST',settings.url+'/storage/v1/object/'+bucket+'/'+path);
   xhr.timeout=90000;
   xhr.setRequestHeader('Authorization','Bearer '+token);
   xhr.setRequestHeader('apikey',settings.key);
   xhr.setRequestHeader('Content-Type',item.payload.mime);
   xhr.setRequestHeader('x-upsert','false');
   xhr.upload.onprogress=e=>{if(e.lengthComputable)progress(Math.min(99,Math.round(e.loaded/e.total*100)))};
   xhr.onerror=xhr.ontimeout=()=>reject(Object.assign(Error('Sambungan upload putus.'),{transient:true}));
   xhr.onload=()=>{
    let body={};try{body=JSON.parse(xhr.responseText)}catch{}
    if((xhr.status>=200&&xhr.status<300)||xhr.status===409||String(body.statusCode)==='409'||body.error==='Duplicate')resolve();
    else reject(Object.assign(Error('Storage menolak upload ('+xhr.status+').'),{transient:[401,429].includes(xhr.status)||xhr.status>=500}));
   };
   xhr.send(item.blob);
  });
 }
 const libraries={xlsx:'vendor/xlsx.js',jspdf:'vendor/jspdf.js',fflate:'vendor/fflate.js'};
 const scripts=new Map();
 function library(name){
  if(window[name]||(name==='xlsx'&&window.XLSX))return Promise.resolve();
  if(!scripts.has(name)){
   scripts.set(name,new Promise((resolve,reject)=>{
    const script=document.createElement('script');
    script.src=libraries[name];
    script.onload=resolve;
    script.onerror=()=>{script.remove();reject(Error('Modul '+name+' gagal dimuat.'))};
    document.head.append(script);
   }).catch(error=>{scripts.delete(name);throw error}));
  }
  return scripts.get(name);
 }
 window.TaskMateRetail={
  library,photoId,upload,
  get:(owner,id)=>run('queue','readonly',store=>store.get([owner,id])),
  list:owner=>run('queue','readonly',store=>store.index('owner').getAll(owner)),
  put:item=>run('queue','readwrite',store=>store.put(item)),
  remove:(owner,id)=>run('queue','readwrite',store=>store.delete([owner,id])),
  getSnapshot:owner=>run('snapshot','readonly',store=>store.get(owner)),
  saveSnapshot:item=>run('snapshot','readwrite',store=>store.put(item)),
  removeSnapshot:owner=>run('snapshot','readwrite',store=>store.delete(owner)),
 };
})();
