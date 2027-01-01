(function(root){
  'use strict';
  const open=()=>new Promise((resolve,reject)=>{if(!root.indexedDB)return reject(Error('当前浏览器不支持附件保存'));const request=root.indexedDB.open('merchant-followup-media-v1',1);request.onupgradeneeded=()=>request.result.createObjectStore('files');request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(Error('附件库无法读取'));});
  async function run(mode,action){const db=await open();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('files',mode),store=tx.objectStore('files');let value;action(store,v=>{value=v;});tx.oncomplete=()=>resolve(value);tx.onabort=tx.onerror=()=>reject(Error('附件保存失败，可能空间不足'));});}finally{db.close();}}
  root.MerchantFollowupMedia={put:files=>run('readwrite',store=>files.forEach(({id,file})=>store.put(file,id))),get:id=>run('readonly',(store,done)=>{store.get(id).onsuccess=e=>done(e.target.result);}),remove:ids=>run('readwrite',store=>ids.forEach(id=>store.delete(id)))};
})(window);
