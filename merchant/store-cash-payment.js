(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./agent-cooperation-payment.js'):root.MerchantAgentCooperationPayment);if(typeof module==='object'&&module.exports)module.exports=api;else root.MerchantStoreCashPayment=api;})(typeof window==='object'?window:globalThis,function(payment){
  'use strict';
  const copy=value=>JSON.parse(JSON.stringify(value));
  const text=value=>typeof value==='string'&&!!value&&value.length<=128&&value.trim()===value&&!/[\u0000-\u001f\u007f]/.test(value);
  const time=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
  const canonical=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
  const same=(a,b)=>canonical(a)===canonical(b);
  const channels=['bank','wechat-qr','alipay-qr'];
  const statuses={unpaid:'未打款','proof-submitted':'已上传凭证，待收款方确认',confirmed:'收款成功',failed:'收款失败',closed:'已取消'};
  const proofLifetimeMs=3*24*60*60*1000;
  const proofExpired=(order,now=new Date().toISOString())=>!!order&&['proof-submitted','failed'].includes(order.status)&&time(order.submittedAt)&&time(now)&&Date.parse(now)>=Date.parse(order.submittedAt)+proofLifetimeMs;
  const failureReason=value=>typeof value==='string'&&value.trim()===value&&value.length>0&&value.length<=500&&!/[\u0000-\u001f\u007f]/.test(value);
  const date=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
  function renewalOfferValid(item){const offer=item?.renewalOffer;return offer===undefined||offer&&offer.schemaVersion===1&&(offer.requestedBy===undefined||offer.requestedBy&&text(offer.requestedBy.name)&&text(offer.requestedBy.accountId))&&(offer.sourceAt===undefined||time(offer.sourceAt))&&(offer.requestNote===undefined||typeof offer.requestNote==='string'&&offer.requestNote.length<=500)&&text(offer.id)&&text(offer.name)&&Number.isSafeInteger(offer.revision)&&offer.revision>0&&date(offer.previousEndDate)&&date(offer.startDate)&&date(offer.endDate)&&offer.startDate>offer.previousEndDate&&offer.endDate>=offer.startDate&&item.terms?.periodSchemaVersion===1&&item.terms.startDate===offer.startDate&&item.terms.endDate===offer.endDate&&item.partyId!=='headquarters';}
  function agreementValid(item){return item&&text(item.id)&&text(item.storeId)&&text(item.partyId)&&['demo','live'].includes(item.mode)&&item.status==='confirmed'&&renewalOfferValid(item)&&(item.terms?.method==='cash'||item.terms?.method==='goods'&&item.renewalOffer!==undefined)&&Number.isSafeInteger(item.terms.amountCents)&&item.terms.amountCents>0&&item.terms.amountCents<=100000000;}
  const current=state=>state?.orders?.at(-1)||null;
  const owner=(actor,partyId)=>actor&&text(actor.accountId)&&(partyId==='headquarters'?['总部','总管'].includes(actor.role)&&actor.organizationId==='headquarters':actor.role==='代理商'&&actor.organizationId===partyId);
  function valid(state,item){
    if(!agreementValid(item)||state?.schemaVersion!==1||state.agreementId!==item.id||state.storeId!==item.storeId||state.partyId!==item.partyId||state.mode!==item.mode||state.amountCents!==item.terms.amountCents||!Number.isSafeInteger(state.version)||state.version<0||!Array.isArray(state.orders)||state.orders.length>30)return false;
    const ids=new Set();let active=0;
    for(const order of state.orders){
      if(!order||!text(order.id)||ids.has(order.id)||!channels.includes(order.channel)||!Object.hasOwn(statuses,order.status)||order.amountCents!==state.amountCents||!Number.isSafeInteger(order.collectionVersion)||order.collectionVersion<0||order.collection?.kind!==order.channel||(order.channel==='bank'?!payment.bankValid(order.collection.bank,state.mode):!payment.imageValid(order.collection.code,state.mode))||!time(order.createdAt)||!time(order.updatedAt)||Date.parse(order.updatedAt)<Date.parse(order.createdAt)||!Number.isSafeInteger(order.version)||order.version<0||!Array.isArray(order.screenshots)||order.screenshots.length>1||!order.screenshots.every(image=>payment.proofImageValid(image,state.mode))||typeof order.reference!=='string'||order.reference.length>128||/[\u0000-\u001f\u007f]/.test(order.reference))return false;
      if(['unpaid','closed'].includes(order.status)&&(order.screenshots.length||order.submittedAt||order.receivedAt||order.confirmedBy))return false;
      if(['proof-submitted','confirmed','failed'].includes(order.status)&&(order.screenshots.length!==1||!time(order.submittedAt)||Date.parse(order.submittedAt)<Date.parse(order.createdAt)||Date.parse(order.submittedAt)>Date.parse(order.updatedAt)))return false;
      if(order.status==='proof-submitted'&&(order.receivedAt||order.confirmedBy))return false;
      if(order.status==='confirmed'&&(!time(order.receivedAt)||Date.parse(order.receivedAt)<Date.parse(order.submittedAt)||Date.parse(order.receivedAt)>Date.parse(order.updatedAt)||!owner(order.confirmedBy,state.partyId)))return false;
      if(order.status!=='failed'&&(order.failedAt||order.failedBy||order.failureReason))return false;
      if(order.status==='failed'&&(order.receivedAt||order.confirmedBy||!time(order.failedAt)||Date.parse(order.failedAt)<Date.parse(order.submittedAt)||Date.parse(order.failedAt)>Date.parse(order.updatedAt)||!owner(order.failedBy,state.partyId)||!failureReason(order.failureReason)))return false;
      ids.add(order.id);if(!['closed','failed'].includes(order.status))active++;
    }
    return active<=1&&(active===0||!['closed','failed'].includes(current(state)?.status));
  }
  const empty=item=>{if(!agreementValid(item))throw Error('请先确认店铺与收款方的现金合作金额');return{schemaVersion:1,agreementId:item.id,storeId:item.storeId,partyId:item.partyId,mode:item.mode,amountCents:item.terms.amountCents,version:0,orders:[]};};
  function assertUpdate(before,next,item){
    if(!valid(next,item))throw Error('店铺打款回执与合作对象或约定金额不匹配');if(!before)return;
    if(!valid(before,item)||['agreementId','storeId','partyId','mode','amountCents'].some(key=>before[key]!==next[key])||next.version<before.version||next.version===before.version&&!same(before,next)||next.orders.length<before.orders.length||next.orders.length>before.orders.length+1)throw Error('店铺打款记录已更新，原记录不能覆盖');
    for(let i=0;i<before.orders.length;i++){
      const a=before.orders[i],b=next.orders[i];
      if(!b||['id','channel','amountCents','collectionVersion','createdAt'].some(key=>a[key]!==b[key])||!same(a.collection,b.collection)||b.version<a.version||Date.parse(b.updatedAt)<Date.parse(a.updatedAt)||b.version===a.version&&!same(a,b))throw Error('原打款订单的收款方、金额或收款资料不能改写');
      if(!({unpaid:['unpaid','proof-submitted','closed'],'proof-submitted':['proof-submitted','confirmed','failed'],confirmed:['confirmed'],failed:['failed'],closed:['closed']})[a.status].includes(b.status)||['confirmed','closed','failed'].includes(a.status)&&!same(a,b)||a.status==='proof-submitted'&&(!same(a.screenshots,b.screenshots)||a.reference!==b.reference||a.submittedAt!==b.submittedAt))throw Error('已提交的付款凭证不能更改');
      if(a.status==='proof-submitted'&&b.status==='confirmed'&&proofExpired(a,b.receivedAt))throw Error('未审核凭据已满三天，不能确认收款，请标记打款失败');
    }
  }
  function demo(state,item,action,value={},now=new Date().toISOString()){
    if(item.mode!=='demo'||!valid(state,item)||!time(now))throw Error('当前合作不能办理演示付款');const next=copy(state),order=current(next),stamp=()=>{order.version++;order.updatedAt=now;};
    if(action==='create'){
      if(order&&!['closed','failed'].includes(order.status))throw Error('请先处理原打款订单');if(!text(value.id)||!channels.includes(value.channel)||!payment.configValid(value.config,'demo'))throw Error('收款资料或支付方式不完整');
      next.orders.push({id:value.id,channel:value.channel,amountCents:next.amountCents,collectionVersion:value.config.version,collection:payment.destination(value.config,value.channel),createdAt:now,updatedAt:now,version:0,status:'unpaid',screenshots:[],reference:''});
    }else if(action==='proof'){
      if(order?.status!=='unpaid'||!payment.proofImageValid(value.image,'demo'))throw Error('请先上传本次付款截图');order.status='proof-submitted';order.screenshots=[copy(value.image)];order.reference=value.reference||'';order.submittedAt=now;stamp();
    }else if(action==='close'){
      if(order?.status!=='unpaid')throw Error('已上传凭证或确认到账的订单不能取消');order.status='closed';stamp();
    }else if(action==='confirm'){
      if(order?.status!=='proof-submitted'||!owner(value.actor,item.partyId))throw Error('仅本次收款方可以核实到账');if(proofExpired(order,now))throw Error('未审核凭据已满三天，不能确认收款，请标记打款失败');order.status='confirmed';order.receivedAt=now;order.confirmedBy=copy(value.actor);stamp();
    }else if(action==='reject'){
      if(order?.status!=='proof-submitted'||!owner(value.actor,item.partyId))throw Error('仅本次收款方可以标记打款失败');if(!failureReason(value.reason))throw Error('请填写打款失败原因');order.status='failed';order.failedAt=now;order.failedBy=copy(value.actor);order.failureReason=value.reason;stamp();
    }else throw Error('无效店铺付款操作');
    next.version++;assertUpdate(state,next,item);return next;
  }
  return{renewalOfferValid,channels,statuses,proofLifetimeMs,proofExpired,agreementValid,valid,empty,current,owner,assertUpdate,demo};
});
