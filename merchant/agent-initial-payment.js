(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./agent-cooperation-payment.js'):root.MerchantAgentCooperationPayment);if(typeof module==='object'&&module.exports)module.exports=api;else root.MerchantAgentInitialPayment=api;})(typeof window==='object'?window:globalThis,function(payment){
  'use strict';
  const money=value=>Number.isSafeInteger(value)&&value>=0&&value<=99999999999;
  const id=value=>typeof value==='string'&&value.length>0&&value.length<=128&&!/[\u0000-\u001f\u007f]/.test(value);
  const valid=payment.initialPaymentValid;
  function quote(agentId,mode,totalCents,availableCents){
    if(!id(agentId)||!['demo','live'].includes(mode)||!money(totalCents)||totalCents===0||!money(availableCents))throw Error('首期款余额或门店应付金额待核对');
    const creditCents=Math.min(totalCents,availableCents);return {schemaVersion:1,agentId,mode,totalCents,creditCents,cashCents:totalCents-creditCents};
  }
  function fullQuote(agentId,mode,totalCents,availableCents){
    const plan=quote(agentId,mode,totalCents,availableCents);if(availableCents<totalCents)throw Object.assign(Error('信用余额不足，无法支付，请选择其他支付方式。'),{code:'INSUFFICIENT_CREDIT'});return plan;
  }
  const actorValid=(actor,agentId)=>actor&&actor.accountType==='main'&&actor.organizationId===agentId&&['代理商','总管'].includes(actor.role)&&id(actor.accountId)&&typeof actor.name==='string'&&!!actor.name.trim()&&actor.name.length<=60&&typeof actor.position==='string'&&!!actor.position.trim()&&actor.position.length<=60&&!/[\u0000-\u001f\u007f]/.test(actor.name+actor.position);
  const paymentValid=(record,agentId,mode,businessId,amountCents)=>record&&id(agentId)&&typeof businessId==='string'&&businessId.length>0&&businessId.length<=160&&!/[\u0000-\u001f\u007f]/.test(businessId)&&['demo','live'].includes(mode)&&record.schemaVersion===1&&record.mode===mode&&record.businessId===businessId&&actorValid(record.actor,agentId)&&record.amountCents===amountCents&&money(amountCents)&&amountCents>0&&money(record.balanceBeforeCents)&&money(record.balanceAfterCents)&&record.balanceBeforeCents-record.balanceAfterCents===amountCents&&typeof record.paidAt==='string'&&Number.isFinite(Date.parse(record.paidAt));
  function paymentRecord(agentId,mode,businessId,amountCents,availableCents,actor,paidAt){
    fullQuote(agentId,mode,amountCents,availableCents);const record={schemaVersion:1,mode,businessId,actor:JSON.parse(JSON.stringify(actor)),amountCents,balanceBeforeCents:availableCents,balanceAfterCents:availableCents-amountCents,paidAt};if(!paymentValid(record,agentId,mode,businessId,amountCents))throw Error('信用支付人或余额回执不完整');return record;
  }
  const permissionIds=items=>Array.isArray(items)&&items.length<=500&&items.every(id)&&new Set(items).size===items.length;
  const permissionCanonical=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
  function permissionDefault(agentId,mode,ownerAccountId){
    const policy={schemaVersion:1,agentId,mode,ownerAccountId,revision:0,allowOthers:false,authorizedAccountIds:[],history:[]};if(!permissionValid(policy,agentId,mode))throw Error('信用支付权限归属待确认');return policy;
  }
  function permissionValid(policy,agentId,mode){
    if(!policy||policy.schemaVersion!==1||policy.agentId!==agentId||!id(agentId)||!['demo','live'].includes(mode)||policy.mode!==mode||!id(policy.ownerAccountId)||typeof policy.allowOthers!=='boolean'||!permissionIds(policy.authorizedAccountIds)||policy.authorizedAccountIds.includes(policy.ownerAccountId)||!policy.allowOthers&&policy.authorizedAccountIds.length||!Number.isSafeInteger(policy.revision)||policy.revision<0||!Array.isArray(policy.history)||policy.history.length!==policy.revision)return false;
    let previous=-Infinity;
    for(const [index,event]of policy.history.entries()){
      if(!event||event.revision!==index+1||typeof event.allowOthers!=='boolean'||!permissionIds(event.authorizedAccountIds)||event.authorizedAccountIds.includes(policy.ownerAccountId)||!event.allowOthers&&event.authorizedAccountIds.length||!actorValid(event.actor,agentId)||event.actor.accountId!==policy.ownerAccountId||typeof event.at!=='string'||!Number.isFinite(Date.parse(event.at))||Date.parse(event.at)<previous)return false;previous=Date.parse(event.at);
    }
    const last=policy.history.at(-1);return last?last.allowOthers===policy.allowOthers&&permissionCanonical(last.authorizedAccountIds)===permissionCanonical(policy.authorizedAccountIds):!policy.allowOthers&&policy.authorizedAccountIds.length===0;
  }
  function permissionDirectoryValid(administrators,agentId,ownerAccountId){return Array.isArray(administrators)&&administrators.length<=500&&new Set(administrators.map(item=>item?.accountId)).size===administrators.length&&administrators.every(item=>actorValid(item,agentId)&&item.accountId!==ownerAccountId&&['active','disabled'].includes(item.status)&&/^1\d{10}$/.test(item.phone));}
  function permissionAllowed(policy,actor,administrators){
    return !!(policy&&permissionValid(policy,actor?.organizationId,policy.mode)&&actorValid(actor,policy.agentId)&&permissionDirectoryValid(administrators,policy.agentId,policy.ownerAccountId)&&(actor.accountId===policy.ownerAccountId||policy.allowOthers&&policy.authorizedAccountIds.includes(actor.accountId)&&administrators.some(item=>item.accountId===actor.accountId&&item.status==='active')));
  }
  function permissionUpdate(policy,input,actor,administrators,now){
    if(!permissionValid(policy,actor?.organizationId,policy?.mode)||!actorValid(actor,policy.agentId)||actor.accountId!==policy.ownerAccountId)throw Error('只有老板本人可以修改信用支付授权');
    if(!permissionDirectoryValid(administrators,policy.agentId,policy.ownerAccountId)||typeof input?.allowOthers!=='boolean'||!permissionIds(input.authorizedAccountIds)||!input.allowOthers&&input.authorizedAccountIds.length||input.authorizedAccountIds.some(accountId=>!administrators.some(item=>item.accountId===accountId&&item.status==='active'))||input.allowOthers&&!input.authorizedAccountIds.length||typeof now!=='string'||!Number.isFinite(Date.parse(now)))throw Error('请选择本公司已开通的管理员后保存');
    const ids=[...input.authorizedAccountIds].sort();if(policy.allowOthers===input.allowOthers&&permissionCanonical([...policy.authorizedAccountIds].sort())===permissionCanonical(ids))return JSON.parse(JSON.stringify(policy));
    const next=JSON.parse(JSON.stringify(policy)),at=new Date(Math.max(Date.parse(now),Date.parse(policy.history.at(-1)?.at)||0)).toISOString();next.revision++;next.allowOthers=input.allowOthers;next.authorizedAccountIds=ids;next.history.push({revision:next.revision,allowOthers:input.allowOthers,authorizedAccountIds:[...ids],at,actor:JSON.parse(JSON.stringify(actor))});if(!permissionValid(next,policy.agentId,policy.mode))throw Error('信用支付授权内容无效');return next;
  }
  function permissionAssertUpdate(before,next){
    if(!permissionValid(next,before.agentId,before.mode)||next.ownerAccountId!==before.ownerAccountId||next.revision<before.revision||permissionCanonical(next.history.slice(0,before.history.length))!==permissionCanonical(before.history)||next.revision===before.revision&&permissionCanonical(next)!==permissionCanonical(before))throw Error('信用支付授权已更新，请重新核对');
  }
  const same=(a,b)=>valid(a)&&valid(b)&&['agentId','mode','totalCents','creditCents','cashCents'].every(key=>a[key]===b[key]);
  // Verified initial receipts and separately confirmed recurring prepayments grant credit.
  // Annual service fees and the extra-commission wallet never contribute.
  function sources(agentId,mode,agentApplications=[],prepayments=[]){
    if(!id(agentId)||!['demo','live'].includes(mode))throw Error('信用余额归属待核对');
    const ids=new Set(),rows=[];
    for(const app of agentApplications){
      if(app.authorization?.agentId!==agentId||app.status!=='approved'||app.demo!==(mode==='demo'))continue;
      if(!payment.valid(app))throw Error('首期款到账资料待核对');
      if(app.paymentFlowVersion!==1)continue;
      const receipt=payment.current(app);if(receipt?.status!=='confirmed')continue;
      if(ids.has(receipt.id))throw Error('首期款到账凭据重复');ids.add(receipt.id);
      rows.push({applicationId:app.id,orderId:receipt.id,amountCents:receipt.amountCents,paidAt:receipt.paidAt,channel:receipt.channel});
    }
    for(const entry of prepayments){
      if(entry.agentId!==agentId||entry.mode!==mode)continue;
      if(!prepaymentValid(entry))throw Error('信用预付款资料待核对');const order=payment.current(entry.payment);if(order?.status!=='confirmed')continue;
      if(ids.has(order.id))throw Error('预付款到账凭据重复');ids.add(order.id);rows.push({applicationId:entry.id,orderId:order.id,amountCents:order.amountCents,paidAt:order.paidAt,channel:order.channel,kind:'prepayment',label:entry.label});
    }
    return rows;
  }
  function balance(agentId,mode,agentApplications=[],storeApplications=[],invoices=[],exclude='',prepayments=[]){
    const creditedCents=sources(agentId,mode,agentApplications,prepayments).reduce((sum,item)=>sum+item.amountCents,0);let usedCents=0,reservedCents=0;
    const count=(plan,total,key,spent)=>{
      if(!plan)return;
      if(!valid(plan)||plan.totalCents!==total)throw Error('首期款抵扣记录不完整');
      if(plan.agentId!==agentId||plan.mode!==mode||key===exclude)return;
      if(spent)usedCents+=plan.creditCents;else reservedCents+=plan.creditCents;
    };
    for(const app of storeApplications){
      const order=app.paymentOrder,receipt=app.receipt;
      if(app.initialPayment&&!['closed','failed'].includes(order?.status))count(app.initialPayment,app.feeCents,'opening:'+app.id,receipt?.state==='confirmed');
    }
    for(const invoice of invoices){
      const order=payment.current(invoice.payment||{});if(invoice.kind!=='store')continue;if(invoice.initialCreditSettlement){count(invoice.initialCreditSettlement.initialPayment,invoice.amountCents,'renewal:'+invoice.id,true);continue;}if(!order||['closed','failed','replaced'].includes(order.status))continue;
      count(order.initialPayment,invoice.amountCents,'renewal:'+invoice.id,order.status==='confirmed'&&(order.channel!=='wechat'||!!invoice.review));
    }
    if(![creditedCents,usedCents,reservedCents].every(money)||usedCents+reservedCents>creditedCents)throw Error('首期款余额不足或抵扣记录待核对，请刷新');
    return {creditedCents,usedCents,reservedCents,availableCents:creditedCents-usedCents-reservedCents};
  }
  function prepaymentValid(entry){
    if(!entry||Object.keys(entry).sort().join(',')!=='agentId,createdAt,id,label,mode,payment,purpose'||!id(entry.id)||!id(entry.agentId)||!['demo','live'].includes(entry.mode)||entry.purpose!=='credit-prepayment'||typeof entry.label!=='string'||!entry.label.trim()||entry.label.length>80||/[\u0000-\u001f\u007f]/.test(entry.label)||typeof entry.createdAt!=='string'||!Number.isFinite(Date.parse(entry.createdAt)))return false;
    const app=entry.payment;return !!app&&app.id===entry.id&&app.inviteId==='agent-credit-prepayment'&&app.status==='pending'&&app.demo===(entry.mode==='demo')&&Number.isSafeInteger(app.version)&&app.version>=0&&app.paymentFlowVersion===1&&payment.valid(app)&&app.cooperationPayments.every(order=>order.channel!=='wechat'&&Date.parse(order.createdAt)>=Date.parse(entry.createdAt));
  }
  function prepayment(agentId,mode,recordId,label,now){
    const entry={id:recordId,agentId,mode,purpose:'credit-prepayment',label:label.trim(),createdAt:now,payment:{id:recordId,inviteId:'agent-credit-prepayment',status:'pending',demo:mode==='demo',version:0,paymentFlowVersion:1,cooperationPayments:[]}};
    if(!prepaymentValid(entry))throw Error('请核对预付款归属、说明及时间');return entry;
  }
  function assertPrepaymentUpdate(before,next){
    if(!prepaymentValid(next))throw Error('预付款回执不完整');if(!before)return;
    if(['id','agentId','mode','purpose','label','createdAt'].some(key=>before[key]!==next[key])||next.payment.version<before.payment.version||next.payment.version===before.payment.version&&JSON.stringify(next)!==JSON.stringify(before))throw Error('原预付款资料不能更改');payment.assertUpdate(before.payment,next.payment);
  }
  function prepaymentAction(entry,action,value,now){
    if(!prepaymentValid(entry)||entry.mode!=='demo'||!['create','proof','confirm','close'].includes(action))throw Error('当前预付款不能办理演示操作');
    if(action==='create'&&value.channel==='wechat')throw Error('请选择转账或扫码预付款方式');
    const next={...JSON.parse(JSON.stringify(entry)),payment:payment.demo(entry.payment,action,value,now)};assertPrepaymentUpdate(entry,next);return next;
  }
  return {permissionDefault,permissionValid,permissionDirectoryValid,permissionAllowed,permissionUpdate,permissionAssertUpdate,valid,quote,fullQuote,actorValid,paymentValid,paymentRecord,same,balance,sources,prepaymentValid,prepayment,assertPrepaymentUpdate,prepaymentAction};
});
