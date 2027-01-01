(function(root,factory){const api=factory(typeof module==='object'&&module.exports?require('./headquarters-staff.js'):root.MerchantHeadquartersStaff);if(typeof module==='object'&&module.exports)module.exports=api;else root.MerchantStoreRenewalCommission=api;})(typeof window==='object'?window:globalThis,function(staff){
  'use strict';
  const categories=Object.freeze({ordinary:'普通单店',large:'大型单店','chain-head':'连锁店','chain-branch':'分店'});
  const copy=value=>JSON.parse(JSON.stringify(value));
  const canonical=value=>JSON.stringify(value,(_key,item)=>item&&typeof item==='object'&&!Array.isArray(item)?Object.fromEntries(Object.keys(item).sort().map(key=>[key,item[key]])):item);
  const text=(value,max=160)=>typeof value==='string'&&value.trim()===value&&!!value&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value);
  const time=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
  const day=value=>typeof value==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(value)&&Number.isFinite(Date.parse(value+'T00:00:00Z'))&&new Date(value+'T00:00:00Z').toISOString().slice(0,10)===value;
  const role=organizationId=>organizationId==='headquarters'?'总部':'代理商';
  const actorValid=(actor,organizationId)=>actor?.organizationId===organizationId&&actor.role===role(organizationId)&&text(actor.accountId,128)&&text(actor.name,60);
  const ratesValid=(rates,method)=>!!rates&&Object.keys(rates).length===4&&Object.keys(categories).every(key=>Number.isSafeInteger(rates[key])&&rates[key]>=0&&rates[key]<=(method==='percentage'?10000:10000000));
  const empty=(mode,organizationId)=>({schemaVersion:1,mode,organizationId,policies:[]});
  function policyValid(policy,mode,organizationId){return !!policy&&policy.mode===mode&&policy.organizationId===organizationId&&text(policy.id)&&Number.isSafeInteger(policy.version)&&policy.version>0&&typeof policy.enabled==='boolean'&&['fixed','percentage'].includes(policy.method)&&ratesValid(policy.rates,policy.method)&&time(policy.effectiveAt)&&actorValid(policy.actor,organizationId)&&text(policy.note,200);}
  function valid(state,mode,organizationId){
    if(!state||state.schemaVersion!==1||!['demo','live'].includes(mode)||state.mode!==mode||!text(organizationId,128)||state.organizationId!==organizationId||!Array.isArray(state.policies)||state.policies.length>10000)return false;
    const ids=new Set();return state.policies.every((policy,index)=>policyValid(policy,mode,organizationId)&&policy.version===index+1&&!ids.has(policy.id)&&!!ids.add(policy.id)&&(!index||Date.parse(policy.effectiveAt)>Date.parse(state.policies[index-1].effectiveAt)));
  }
  function merge(state,policies){
    if(!valid(state,state?.mode,state?.organizationId)||!Array.isArray(policies))throw Error('续费提成标准读取失败');const next=copy(state),seen=new Set();
    for(const policy of policies){if(!policyValid(policy,state.mode,state.organizationId)||seen.has(policy.id))throw Error('续费提成回执与所属单位不匹配');seen.add(policy.id);const old=next.policies.find(item=>item.id===policy.id);if(old&&canonical(old)!==canonical(policy))throw Error('历史续费提成标准不能改写');if(!old)next.policies.push(copy(policy));}
    next.policies.sort((a,b)=>a.version-b.version);if(!valid(next,state.mode,state.organizationId))throw Error('续费提成版本或生效时间不匹配');return next;
  }
  function decimal(value){if(typeof value!=='string'||!/^(?:0|[1-9]\d{0,5})(?:\.\d{1,2})?$/.test(value))throw Error('请填写有效金额或比例，最多两位小数');const [whole,fraction='']=value.split('.');return Number(whole)*100+Number(fraction.padEnd(2,'0'));}
  function save(state,input,actor,now){
    if(!valid(state,state?.mode,state?.organizationId)||!actorValid(actor,state.organizationId)||!time(now)||typeof input?.enabled!=='boolean'||!['fixed','percentage'].includes(input.method))throw Error('仅本单位负责人可设置店铺续费提成');
    const last=state.policies.at(-1),rates=input.enabled?Object.fromEntries(Object.keys(categories).map(key=>[key,decimal(input.values?.[key])])):last?.rates||Object.fromEntries(Object.keys(categories).map(key=>[key,0]));
    const policy={id:input.id,mode:state.mode,organizationId:state.organizationId,version:(last?.version||0)+1,enabled:input.enabled,method:input.enabled?input.method:last?.method||input.method,rates,effectiveAt:new Date(Math.max(Date.parse(now),last?Date.parse(last.effectiveAt)+1:0)).toISOString(),actor:copy(actor),note:input.note||'调整店铺续费提成'};
    return{policy,state:merge(state,[policy])};
  }
  function employedAt(person,at,organizationId,mode){
    if(!staff.forOrganization(organizationId).validAccount(person,mode)||!time(at))return false;
    let active=false;for(const event of person.history){if(Date.parse(event.at)>Date.parse(at))break;if(event.action==='approve')active=true;if(['disable','reject'].includes(event.action))active=false;}return active;
  }
  function receiptValid(receipt,mode,organizationId){return !!receipt&&receipt.mode===mode&&receipt.organizationId===organizationId&&receipt.status==='confirmed'&&text(receipt.id,128)&&text(receipt.storeId,160)&&text(receipt.storeName,100)&&text(receipt.accountId,128)&&Object.hasOwn(categories,receipt.billingCategory)&&Number.isSafeInteger(receipt.amountCents)&&receipt.amountCents>0&&receipt.amountCents<=99999999999&&time(receipt.confirmedAt)&&day(receipt.startDate)&&day(receipt.endDate)&&receipt.endDate>=receipt.startDate;}
  function preview(state,receipts,people){
    if(!valid(state,state?.mode,state?.organizationId)||!Array.isArray(receipts)||!Array.isArray(people))throw Error('续费提成资料读取失败');const periods=new Set(),intervals=new Map(),ids=new Set(),records=[];
    for(const receipt of receipts){
      if(!receiptValid(receipt,state.mode,state.organizationId)||ids.has(receipt.id))throw Error('续费提成来源、金额或所属单位不匹配');ids.add(receipt.id);const period=receipt.storeId+':'+receipt.startDate,prior=intervals.get(receipt.storeId)||[];if(periods.has(period)||prior.some(item=>receipt.startDate<=item.endDate&&receipt.endDate>=item.startDate))throw Error('同一店铺同一续费年度不能重复计提');periods.add(period);intervals.set(receipt.storeId,[...prior,receipt]);
      const policy=state.policies.filter(item=>Date.parse(item.effectiveAt)<=Date.parse(receipt.confirmedAt)).at(-1),person=people.find(item=>item.accountId===receipt.accountId);if(!policy?.enabled)continue;if(!person||!staff.forOrganization(state.organizationId).validAccount(person,state.mode))throw Error('原开发员工的在职资料待同步核对');if(!employedAt(person,receipt.confirmedAt,state.organizationId,state.mode))continue;
      const rate=policy.rates[receipt.billingCategory],amountCents=policy.method==='fixed'?rate:Math.floor((receipt.amountCents*rate+5000)/10000);if(!amountCents)continue;
      records.push({policyId:policy.id,policyVersion:policy.version,billingCategory:receipt.billingCategory,basisCents:receipt.amountCents,receiptId:receipt.id,startDate:receipt.startDate,endDate:receipt.endDate,source:{mode:state.mode,organizationId:state.organizationId,kind:'renewal',sourceId:'renewal-commission:'+receipt.id,sourceVersion:0,accountId:person.accountId,staffName:person.name,targetId:receipt.storeId,targetName:receipt.storeName,description:'店铺续费提成 · '+receipt.startDate+' 至 '+receipt.endDate,amountCents,occurredAt:receipt.confirmedAt}});
    }return records;
  }
  return Object.freeze({categories,canonical,empty,policyValid,valid,merge,decimal,save,employedAt,receiptValid,preview});
});
