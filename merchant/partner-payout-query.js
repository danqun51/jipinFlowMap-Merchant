(function(root,factory){
  const api=factory(typeof module==='object'&&module.exports?require('./partner-commission-query.js'):root.MerchantPartnerCommissionQuery);
  if(typeof module==='object'&&module.exports)module.exports=api;else root.MerchantPartnerPayoutQuery=api;
})(typeof window==='object'?window:globalThis,function(base){
  'use strict';
  const levels=Object.freeze({direct:'直接有效下线',second:'二级有效下线'});
  const statuses=Object.freeze({active:'合作有效',trial:'体验中',unpaid:'未付款',terminated:'合作已停止'});
  const text=(value,max=160)=>typeof value==='string'&&!!value.trim()&&value===value.trim()&&value.length<=max&&!/[\u0000-\u001f\u007f]/.test(value);
  const effectiveAt=referral=>referral.effectiveAt||referral.paidOpening?.confirmedAt||null;
  const time=value=>typeof value==='string'&&Number.isFinite(Date.parse(value));
  const person=value=>value&&text(value.id)&&text(value.name,100)&&typeof value.phone==='string'&&value.phone.length<=30;
  const canonical=base.canonical,copy=value=>JSON.parse(JSON.stringify(value));
  function valid(snapshot,mode,storeId){
    if(!base.valid(snapshot,mode,storeId)||snapshot.referralSchemaVersion!==1||!Array.isArray(snapshot.referrals)||snapshot.referrals.length>20000)return false;
    const ids=new Map(),active=new Set(),branches=new Map();
    for(const item of snapshot.referrals){
      if(!item||!text(item.id)||ids.has(item.id)||!Number.isSafeInteger(item.version)||item.version<0||!text(item.beneficiaryId)||!person(item.partner)||item.partner.id===item.beneficiaryId||!item.shop||!text(item.shop.id)||!text(item.shop.name,100)||!Object.hasOwn(levels,item.level)||!Object.hasOwn(statuses,item.status)||!time(item.registeredAt)||Date.parse(item.registeredAt)>Date.parse(snapshot.asOf))return false;
      if(item.level==='direct'?item.via!==null:!item.via||!text(item.via.id)||!text(item.via.name,100)||[item.beneficiaryId,item.partner.id].includes(item.via.id))return false;
      const opening=item.paidOpening;
      if(opening!==null&&(!opening||!text(opening.id)||!time(opening.confirmedAt)||Date.parse(opening.confirmedAt)<Date.parse(item.registeredAt)||Date.parse(opening.confirmedAt)>Date.parse(snapshot.asOf)))return false;
      if(item.effectiveAt!==undefined&&(!opening||!time(item.effectiveAt)||Date.parse(item.effectiveAt)<Date.parse(opening.confirmedAt)||Date.parse(item.effectiveAt)>Date.parse(snapshot.asOf)))return false;
      if(item.status==='active'&&!opening||['trial','unpaid'].includes(item.status)&&opening!==null)return false;
      if(item.status==='active'){const personKey=item.beneficiaryId+'\0'+item.partner.id,branch=item.level+'\0'+(item.via?.id||'');if(branches.has(personKey)&&branches.get(personKey)!==branch)return false;branches.set(personKey,branch);const key=item.beneficiaryId+'\0'+item.partner.id+'\0'+item.shop.id;if(active.has(key))return false;active.add(key);}
      ids.set(item.id,item);
    }
    return snapshot.records.every(record=>record.referralId===null||(!record.payments.some(payment=>payment.payerId!=='headquarters')||!!record.funding)&&text(record.referralId)&&ids.has(record.referralId)&&ids.get(record.referralId).beneficiaryId===record.beneficiary.id&&Date.parse(record.earnedAt)>=Date.parse(ids.get(record.referralId).effectiveAt||ids.get(record.referralId).registeredAt));
  }
  function merge(before,next,mode,storeId){
    if(!valid(next,mode,storeId)||before&&!valid(before,mode,storeId))throw Error('下线店家与出款回执不完整');
    const result=base.merge(before,next,mode,storeId);
    for(const old of before?.referrals||[]){
      const item=next.referrals.find(item=>item.id===old.id);
      if(!item||item.version<old.version||['beneficiaryId','partner','shop','level','via','registeredAt'].some(key=>canonical(item[key])!==canonical(old[key]))||old.effectiveAt!==undefined&&item.effectiveAt!==old.effectiveAt||old.paidOpening!==null&&canonical(item.paidOpening)!==canonical(old.paidOpening)||item.version===old.version&&canonical(item)!==canonical(old))throw Error('不能改写出款对应的原下线、店家或开通凭据');
    }
    for(const old of before?.records||[]){const item=next.records.find(item=>item.id===old.id);if(item.referralId!==old.referralId)throw Error('不能更换历史出款的下线归属');}
    return result;
  }
  function query(snapshots,filters){
    const year=Number(filters.year);if(!Number.isInteger(year)||year<2000||year>2100||!text(filters.storeId)||!text(filters.partnerId))throw Error('请选择合伙人和有效支付年度');
    const stores=new Set(),receipts=new Set();for(const snapshot of snapshots){
      if(!valid(snapshot,snapshot.mode,snapshot.storeId)||stores.has(snapshot.storeId)||snapshot.mode!==snapshots[0].mode)throw Error('下线出款记录读取失败或店铺重复');stores.add(snapshot.storeId);
      for(const record of snapshot.records)for(const receipt of record.payments){const key=receipt.payerId+'\0'+receipt.id;if(receipts.has(key))throw Error('重复出款凭据，不能重复汇总');receipts.add(key);}
    }
    const source=snapshots.find(snapshot=>snapshot.storeId===filters.storeId);
    if(!source)return null;
    const reports=Object.fromEntries(Object.keys(levels).map(id=>[id,{level:id,peopleCount:0,shopCount:0,headquartersCents:0,agentCents:0,rows:[]}])) ,rows=new Map();
    for(const item of source.referrals.filter(item=>item.beneficiaryId===filters.partnerId)){
      const row={...copy(item),effectiveAt:effectiveAt(item),effective:item.status==='active'&&!!effectiveAt(item),headquartersCents:0,agentCents:0,paidCents:0,pendingCents:0,unconfirmedCount:0,records:[]};rows.set(item.id,row);reports[item.level].rows.push(row);
    }
    const commissions=base.query([source],{year,status:'all',storeId:filters.storeId,partnerId:filters.partnerId,query:''}),unattributed=[];
    for(const record of commissions.rows){const row=rows.get(record.referralId),payments=record.payments.filter(payment=>base.yearOf(payment.paidAt)===year);if(!row){if(payments.length)unattributed.push({...record,payments});continue;}
      if(record.pendingCents===null)row.unconfirmedCount++;else row.pendingCents+=record.pendingCents;
      row.paidCents+=payments.reduce((sum,payment)=>sum+payment.amountCents,0);
      row.records.push({...record,payments});for(const payment of payments){const key=payment.payerId==='headquarters'?'headquartersCents':'agentCents';row[key]+=payment.amountCents;reports[row.level][key]+=payment.amountCents;}
    }
    for(const report of Object.values(reports)){
      const effective=report.rows.filter(row=>row.effective);report.peopleCount=new Set(effective.map(row=>row.partner.id)).size;report.shopCount=new Set(effective.map(row=>row.shop.id)).size;
      report.rows.sort((a,b)=>Number(b.effective)-Number(a.effective)||a.partner.name.localeCompare(b.partner.name,'zh-CN')||a.id.localeCompare(b.id));
      for(const amount of [report.headquartersCents,report.agentCents,...report.rows.flatMap(row=>[row.headquartersCents,row.agentCents,row.pendingCents,row.paidCents])])if(!Number.isSafeInteger(amount))throw Error('出款汇总超出可处理范围');
    }
    return{year,asOf:source.asOf,complete:source.complete,levels:reports,unattributed};
  }
  // Standalone, clearly marked preview. It never creates payments or changes a wallet/relationship ledger.
  function demo(store,beneficiary,asOf=new Date().toISOString()){
    const year=base.yearOf(asOf),registeredAt=(year-1)+'-01-01T00:00:00Z',firstPayment=year+'-01-01T00:00:00+08:00',paidAt=Date.parse(firstPayment)>Date.parse(asOf)?asOf:firstPayment,referrals=[],records=[];
    for(const [level,count,headquartersCents,agentCents] of [['direct',25,600000,30000],['second',80,200000,100000]])for(let index=0;index<count;index++){
      const id='preview:'+beneficiary.id+':'+level+':'+index,partner={id:id+':partner',name:'演示'+(level==='direct'?'直接':'二级')+'店家'+String(index+1).padStart(2,'0'),phone:'138****'+String(1000+index)},shop={id:id+':shop',name:partner.name+'门店'},hq=Math.floor(headquartersCents/count)+(index<headquartersCents%count?1:0),extra=Math.floor(agentCents/count)+(index<agentCents%count?1:0),agentId=store.agentId||'preview-agent',agentName=store.agentName||'演示代理商';
      referrals.push({id,version:0,beneficiaryId:beneficiary.id,partner,shop,level,via:level==='second'?{id:'preview:'+beneficiary.id+':direct:'+(index%25)+':partner',name:'演示直接店家'+String(index%25+1).padStart(2,'0')}:null,status:'active',registeredAt,paidOpening:{id:id+':opening',confirmedAt:registeredAt},effectiveAt:registeredAt});
      records.push({id:id+':commission',businessId:id+':business',storeId:store.id,kind:level==='direct'?'firstYear':'secondary',beneficiary:copy(beneficiary),earnedAt:registeredAt,amountCents:hq+extra+(index===0?10000:0),funding:{headquartersCents:hq+(index===0?10000:0),agents:[{id:agentId,name:agentName,amountCents:extra}]},verification:'confirmed',version:1,referralId:id,payments:[{id:id+':hq',payerId:'headquarters',payerName:'总部',amountCents:hq,paidAt,reference:id+':HQ-DEMO',status:'confirmed'},{id:id+':agent',payerId:agentId,payerName:agentName,amountCents:extra,paidAt,reference:id+':AGENT-DEMO',status:'confirmed'}]});
    }
    return{schemaVersion:1,referralSchemaVersion:1,mode:'demo',storeId:store.id,asOf,complete:true,coveredKinds:['firstYear','renewal','secondary'],referrals,records};
  }
  return{levels,statuses,valid,merge,query,demo};
});
