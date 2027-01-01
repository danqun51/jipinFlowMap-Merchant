(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MerchantEmployeeSettlement=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const categories=Object.freeze({experience:'充值类核销',opening:'开发店铺核销','agent-opening':'代理商开发核销',renewal:'店铺续费提成核销'});
  const copy=value=>JSON.parse(JSON.stringify(value));
  const text=(value,max=180)=>typeof value==='string'&&value===value.trim()&&!!value&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value);
  const at=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
  const canonical=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
  const key=source=>source.kind+':'+source.sourceId;
  function sourceValid(source,mode,organizationId='headquarters'){return source&&['demo','live'].includes(mode)&&source.mode===mode&&text(organizationId,128)&&source.organizationId===organizationId&&(organizationId==='headquarters'||['experience','opening','renewal'].includes(source.kind))&&Object.hasOwn(categories,source.kind)&&text(source.sourceId,160)&&text(source.accountId,128)&&text(source.staffName,60)&&text(source.targetId,160)&&text(source.targetName,100)&&text(source.description,300)&&Number.isSafeInteger(source.amountCents)&&source.amountCents>0&&source.amountCents<=99999999999&&Number.isSafeInteger(source.sourceVersion)&&source.sourceVersion>=0&&at(source.occurredAt);}
  function imageValid(image,mode){
    if(!image||!text(image.id,128)||!text(image.name,128)||!['image/png','image/jpeg','image/webp'].includes(image.mime)||!Number.isSafeInteger(image.bytes)||image.bytes<=0||image.bytes>1048576||typeof image.url!=='string')return false;
    if(mode==='demo')return image.url.length<=1450000&&new RegExp('^data:'+image.mime+';base64,[A-Za-z0-9+/]+={0,2}$').test(image.url);
    try{const url=new URL(image.url);return image.url.length<=4096&&url.protocol==='https:'&&!url.username&&!url.password;}catch(_){return false;}
  }
  const actorValid=(actor,organizationId='headquarters')=>actor&&text(organizationId,128)&&actor.organizationId===organizationId&&(organizationId==='headquarters'?['总部','总管'].includes(actor.role):actor.role==='代理商')&&text(actor.accountId,128)&&text(actor.name,60);
  const operationValid=(operation,source)=>operation===undefined||operation&&text(operation.id,200)&&['single','batch'].includes(operation.kind)&&(operation.kind!=='batch'||['experience','opening','renewal'].includes(source?.kind));
  function receiptValid(receipt,mode,organizationId='headquarters'){return receipt&&operationValid(receipt.operation,receipt.source)&&receipt.schemaVersion===1&&receipt.id==='settlement:'+key(receipt.source||{})&&receipt.mode===mode&&sourceValid(receipt.source,mode,organizationId)&&receipt.status==='paid'&&receipt.version===1&&actorValid(receipt.actor,organizationId)&&at(receipt.paidAt)&&Date.parse(receipt.paidAt)>=Date.parse(receipt.source.occurredAt)&&typeof receipt.reference==='string'&&receipt.reference.length<=120&&!/[\u0000-\u001f\u007f]/.test(receipt.reference)&&imageValid(receipt.screenshot,mode);}
  const empty=(mode,organizationId='headquarters')=>({schemaVersion:1,mode,...(organizationId==='headquarters'?{}:{organizationId}),receipts:[]});
  function valid(state,mode,organizationId='headquarters'){if(!state||!['demo','live'].includes(mode)||state.schemaVersion!==1||state.mode!==mode||!text(organizationId,128)||(organizationId==='headquarters'?state.organizationId!==undefined&&state.organizationId!=='headquarters':state.organizationId!==organizationId)||!Array.isArray(state.receipts)||state.receipts.length>20000)return false;const ids=new Set();if(!state.receipts.every(receipt=>receiptValid(receipt,mode,organizationId)&&!ids.has(receipt.id)&&!!ids.add(receipt.id)))return false;
    const operations=new Map();for(const receipt of state.receipts){if(!receipt.operation)continue;const id=receipt.operation.id,signature=canonical([receipt.operation.kind,receipt.source.kind,receipt.actor,receipt.paidAt,receipt.reference,receipt.screenshot]);if(operations.has(id)&&(receipt.operation.kind==='single'||operations.get(id)!==signature))return false;operations.set(id,signature);}return true;
  }
  function merge(state,receipts,mode,organizationId='headquarters'){
    if(!valid(state,mode,organizationId)||!Array.isArray(receipts))throw Error('员工核销记录读取失败');const next=copy(state),seen=new Set();
    for(const receipt of receipts){if(!receiptValid(receipt,mode,organizationId)||seen.has(receipt.id))throw Error('核销凭证或回执不完整');seen.add(receipt.id);const old=next.receipts.find(item=>item.id===receipt.id);if(old&&canonical(old)!==canonical(receipt))throw Error('已核销记录和付款截图不能覆盖');if(!old)next.receipts.push(copy(receipt));}
    if(!valid(next,mode,organizationId))throw Error('核销记录不完整');return next;
  }
  function confirm(state,source,screenshot,actor,reference='',now=new Date().toISOString(),organizationId='headquarters',operation){
    if(operation!==undefined&&(operation?.kind!=='single'||!operationValid(operation,source)||state?.receipts?.some(receipt=>receipt.operation?.id===operation.id)))throw Error('本次核销操作编号无效或已经使用');
    if(!valid(state,'demo',organizationId)||!sourceValid(source,'demo',organizationId)||!actorValid(actor,organizationId))throw Error('当前账号或业务记录不能办理核销');
    if(state.receipts.some(item=>key(item.source)===key(source)))throw Error('本笔业务已核销，请勿重复办理');
    const receipt={schemaVersion:1,id:'settlement:'+key(source),mode:'demo',source:copy(source),...(operation===undefined?{}:{operation:copy(operation)}),status:'paid',version:1,screenshot:copy(screenshot||null),actor:copy(actor),reference,paidAt:now};
    return{receipt,state:merge(state,[receipt],'demo',organizationId)};
  }
  function confirmBatch(state,sources,screenshot,actor,reference='',now=new Date().toISOString(),organizationId='headquarters',operation){
    if(operation!==undefined&&(operation?.kind!=='batch'||!operationValid(operation,{kind:'experience'})||state?.receipts?.some(receipt=>receipt.operation?.id===operation.id)))throw Error('本次批量核销编号无效或已经使用');
    if(!valid(state,'demo',organizationId)||!Array.isArray(sources)||!sources.length||sources.length>20000||!actorValid(actor,organizationId)||!imageValid(screenshot,'demo'))throw Error('请选择有效的核销记录并上传付款截图');
    const existing=new Set(state.receipts.map(receipt=>key(receipt.source))),seen=new Set();
    const receipts=sources.map(source=>{
      if(!sourceValid(source,'demo',organizationId)||!['experience','opening','renewal'].includes(source.kind)||source.kind!==sources[0].kind||seen.has(key(source)))throw Error('批量核销只能包含同一分类、不重复的本单位记录');
      if(existing.has(key(source)))throw Error('所选记录已有核销，请重新查询');seen.add(key(source));
      return{schemaVersion:1,id:'settlement:'+key(source),mode:'demo',source:copy(source),...(operation===undefined?{}:{operation:copy(operation)}),status:'paid',version:1,screenshot:copy(screenshot),actor:copy(actor),reference,paidAt:now};
    });
    return{receipts,state:merge(state,receipts,'demo',organizationId)};
  }
  function operations(state,mode,organizationId='headquarters',kind='experience',accountId=''){
    if(!valid(state,mode,organizationId)||!Object.hasOwn(categories,kind)||accountId&&!text(accountId,128))throw Error('核销操作记录读取失败');
    const groups=new Map();for(const receipt of state.receipts){if(receipt.source.kind!==kind||accountId&&receipt.source.accountId!==accountId)continue;const id=receipt.operation?'operation:'+receipt.operation.id:'receipt:'+receipt.id;let group=groups.get(id);if(!group){group={id,kind:receipt.operation?.kind||'record',at:receipt.paidAt,actor:copy(receipt.actor),reference:receipt.reference,screenshot:copy(receipt.screenshot),receipts:[],amountCents:0};groups.set(id,group);}group.receipts.push(copy(receipt));group.amountCents+=receipt.source.amountCents;}
    return [...groups.values()].sort((a,b)=>Date.parse(b.at)-Date.parse(a.at)||a.id.localeCompare(b.id));
  }
  return Object.freeze({categories,key,canonical,sourceValid,imageValid,receiptValid,empty,valid,merge,confirm,confirmBatch,operations});
});
