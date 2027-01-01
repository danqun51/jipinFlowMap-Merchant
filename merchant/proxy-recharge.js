(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.MerchantProxyRecharge=api;})(typeof window==='object'?window:globalThis,function(){
  'use strict';
  const copy=value=>JSON.parse(JSON.stringify(value));
  const text=(value,max=180)=>typeof value==='string'&&value===value.trim()&&!!value&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value);
  const date=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
  const canonical=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
  const actorValid=actor=>actor&&text(actor.accountId,128)&&text(actor.organizationId,128)&&text(actor.name,60)&&['main','business','manager','employee'].includes(actor.accountType);
  const sameActor=(left,right)=>left&&right&&['accountId','organizationId'].every(key=>left[key]===right[key]);
  const contextValid=(context,owner)=>context&&context.schemaVersion===1&&context.scene==='formal'&&context.customerTransferred===true&&date(context.confirmedAt)&&actorValid(context.confirmedBy)&&sameActor(context.confirmedBy,owner);
  const creditValid=(credit,order)=>credit&&credit.orderId===order.id&&credit.storeId===order.storeId&&credit.type===order.type&&credit.amountCents===order.amountCents&&credit.applied===true&&credit.account?.storeId===order.storeId&&credit.account.type===order.type&&Number.isSafeInteger(credit.account.balanceCents)&&credit.account.balanceCents>=0&&Number.isSafeInteger(credit.account.version)&&credit.account.version>=1;
  const sourceValid=source=>source&&source.schemaVersion===1&&['demo','live'].includes(source.mode)&&['experience','formal'].includes(source.scene)&&actorValid(source.owner)&&source.organizationId===source.owner.organizationId&&text(source.orderId,160)&&text(source.storeId,160)&&text(source.storeName,100)&&text(source.type,40)&&Number.isSafeInteger(source.amountCents)&&source.amountCents>0&&source.amountCents<=10000000&&date(source.paidAt)&&text(source.transactionId,160)&&Number.isSafeInteger(source.sourceVersion)&&source.sourceVersion>=0;
  const source=order=>{if(order?.status!=='success')throw Error('请先完成本笔充值付款，再确认店家已核销');const value={schemaVersion:1,mode:order.mode,scene:order.proxyContext?'formal':'experience',organizationId:order.owner?.organizationId,owner:copy(order.owner),orderId:order.id,storeId:order.storeId,storeName:order.storeName,type:order.type,amountCents:order.amountCents,paidAt:order.paidAt,transactionId:order.transactionId,sourceVersion:order.version};if(!sourceValid(value)||order.proxyContext&&(!contextValid(order.proxyContext,order.owner)||!creditValid(order.storeCredit,order)))throw Error('代充值付款或到账记录不完整');return value;};
  const sameSource=(a,b)=>sourceValid(a)&&sourceValid(b)&&canonical({...a,sourceVersion:0})===canonical({...b,sourceVersion:0});
  const key=value=>'merchant:'+value.orderId;
  const canReview=(actor,organizationId)=>actorValid(actor)&&actor.accountType==='main'&&actor.organizationId===organizationId&&(organizationId==='headquarters'?['总部','总管'].includes(actor.role):actor.role==='代理商');
  function recordValid(record,mode,organizationId){
    if(!record||record.schemaVersion!==1||record.id!==key(record.source||{})||!sourceValid(record.source)||record.source.mode!==mode||record.source.organizationId!==organizationId||record.reimbursementCents!==0||![1,2].includes(record.version)||!record.merchant||record.merchant.customerTransferred!==true||!actorValid(record.merchant.actor)||!sameActor(record.merchant.actor,record.source.owner)||!date(record.merchant.at)||Date.parse(record.merchant.at)<Date.parse(record.source.paidAt))return false;
    if(!record.finance)return record.version===1;
    return record.version===2&&record.finance.status==='confirmed'&&canReview(record.finance.actor,organizationId)&&date(record.finance.at)&&Date.parse(record.finance.at)>=Date.parse(record.merchant.at)&&typeof record.finance.note==='string'&&record.finance.note.length<=180&&!/[\u0000-\u001f\u007f]/.test(record.finance.note);
  }
  const empty=(mode,organizationId)=>({schemaVersion:1,mode,organizationId,records:[]});
  const valid=(state,mode,organizationId)=>state?.schemaVersion===1&&state.mode===mode&&['demo','live'].includes(mode)&&text(organizationId,128)&&state.organizationId===organizationId&&Array.isArray(state.records)&&state.records.length<=20000&&new Set(state.records.map(item=>item?.id)).size===state.records.length&&state.records.every(record=>recordValid(record,mode,organizationId));
  function merge(state,records,mode,organizationId){
    if(!valid(state,mode,organizationId)||!Array.isArray(records)||new Set(records.map(item=>item?.id)).size!==records.length)throw Error('代充值核对记录读取失败');const next=copy(state);
    for(const record of records){if(!recordValid(record,mode,organizationId))throw Error('代充值核对回执不完整');const index=next.records.findIndex(item=>item.id===record.id),before=next.records[index];if(before){if(canonical(before.source)!==canonical(record.source)||canonical(before.merchant)!==canonical(record.merchant)||record.version<before.version||record.version===before.version&&canonical(before)!==canonical(record)||before.finance&&canonical(before.finance)!==canonical(record.finance))throw Error('原店家核销、金额、归属及财务核对不能覆盖');next.records[index]=copy(record);}else next.records.push(copy(record));}
    return next;
  }
  function merchant(state,value,actor,now=new Date().toISOString()){
    if(!valid(state,value?.mode,value?.organizationId)||!sourceValid(value)||!actorValid(actor)||!sameActor(actor,value.owner))throw Error('仅原充值员工可确认本店本项目已收款');if(state.records.some(record=>record.id===key(value)))throw Error('本项目已确认店家核销，请勿重复操作');
    const record={schemaVersion:1,id:key(value),source:copy(value),version:1,reimbursementCents:0,merchant:{customerTransferred:true,at:now,actor:copy(actor)}};return {record,state:merge(state,[record],value.mode,value.organizationId)};
  }
  function confirm(state,recordId,expectedVersion,actor,note='',now=new Date().toISOString()){
    if(!valid(state,state?.mode,state?.organizationId)||!canReview(actor,state.organizationId))throw Error('当前账号无权核对该单位的代充值');const before=state.records.find(record=>record.id===recordId);if(!before||before.version!==expectedVersion||before.finance)throw Error('本笔代充值已核对或版本已变化');const record={...copy(before),version:2,finance:{status:'confirmed',at:now,actor:copy(actor),note}};return {record,state:merge(state,[record],state.mode,state.organizationId)};
  }
  return {copy,canonical,actorValid,sameActor,contextValid,creditValid,sourceValid,source,sameSource,key,canReview,recordValid,empty,valid,merge,merchant,confirm};
});
